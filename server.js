const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cookieParser = require('cookie-parser');
const { read, write, DATA_DIR } = require('./db');
const { hashPassword, verifyAccountPassword } = require('./auth');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const SESSION_COOKIE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const AUTH_RATE_WINDOW_MS = 15 * 60 * 1000;
const AUTH_RATE_LIMIT = 10;
const authAttempts = new Map();
const ACTIVITY_RETENTION_MS = 48 * 60 * 60 * 1000;
const POST_RETENTION_MS = 3 * 24 * 60 * 60 * 1000;
const STORY_RETENTION_MS = 24 * 60 * 60 * 1000;
const FILE_UPLOAD_LIMIT_BYTES = 12 * 1024 * 1024;
const SCHOOL_LEVELS = ['Primaire', 'CEM', 'Lycée'];
const PROGRAM_YEARS = {
  Primaire: ['1AP', '2AP', '3AP', '4AP', '5AP'],
  CEM: ['1AM', '2AM', '3AM', '4AM'],
  Lycée: ['1AS', '2AS', '3AS']
};
const USER_ID_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const ATTENDANCE_STATUSES = ['present', 'absent', 'late', 'excused'];

// ============ MIDDLEWARE ============
app.disable('x-powered-by');
if (process.env.KSELMA_TRUST_PROXY === '1') app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  next();
});
app.use(express.json({ limit: '20mb' }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.get(['/login', '/app'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============ UTILS ============
function validImageData(data, maxBytes) {
  if (typeof data !== 'string') return false;
  const match = data.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) return false;
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > maxBytes || buffer.toString('base64') !== match[2]) return false;
  if (match[1] === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (match[1] === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
}

function validStoryMedia(data) {
  if (validImageData(data, 8 * 1024 * 1024)) return data.slice(5, data.indexOf(';'));
  if (typeof data !== 'string') return null;
  const match = data.match(/^data:(video\/(?:mp4|webm));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) return null;
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > 8 * 1024 * 1024 || buffer.toString('base64') !== match[2]) return null;
  if (match[1] === 'video/mp4' && (buffer.length < 8 || buffer.toString('ascii', 4, 8) !== 'ftyp')) return null;
  if (match[1] === 'video/webm' && !buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return null;
  return match[1];
}

function validProgramFile(data) {
  if (validImageData(data, 8 * 1024 * 1024)) return 'image/' + data.slice(11, data.indexOf(';')).split('/')[1];
  if (typeof data !== 'string') return null;
  const match = data.match(/^data:application\/pdf;base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) return null;
  const buffer = Buffer.from(match[1], 'base64');
  if (!buffer.length || buffer.length > 8 * 1024 * 1024 || buffer.toString('base64') !== match[1] || buffer.toString('ascii', 0, 5) !== '%PDF-') return null;
  return 'application/pdf';
}

function canonicalProgramYear(schoolLevel, value) {
  if (typeof value !== 'string' || !PROGRAM_YEARS[schoolLevel]) return null;
  const normalized = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return PROGRAM_YEARS[schoolLevel].find(year => {
    const number = year[0];
    const code = year.toLowerCase();
    const levelName = { Primaire:'primaire', CEM:'cem', Lycée:'lycee' }[schoolLevel];
    return normalized === code ||
      normalized.includes(code) ||
      new RegExp(`^${number}(?:ere|er|e|eme)?(?:annee)?(?:${levelName})?$`).test(normalized);
  }) || null;
}

function getProgramYears(schoolLevel) {
  return PROGRAM_YEARS[schoolLevel] || [];
}

function generateShortUserId(usedIds) {
  let id;
  do {
    const bytes = crypto.randomBytes(8);
    id = Array.from(bytes, byte => USER_ID_ALPHABET[byte % USER_ID_ALPHABET.length]).join('');
  } while (usedIds.has(id));
  usedIds.add(id);
  return id;
}

function authRateKey(req) {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function limitAuthenticationAttempts(req, res, next) {
  const now = Date.now();
  const key = authRateKey(req);
  if (authAttempts.size >= 10000 && !authAttempts.has(key)) {
    for (const [client, attempt] of authAttempts) {
      if (now - attempt.startedAt >= AUTH_RATE_WINDOW_MS) authAttempts.delete(client);
    }
    if (authAttempts.size >= 10000) {
      res.setHeader('Retry-After', String(Math.ceil(AUTH_RATE_WINDOW_MS / 1000)));
      return res.status(429).json({ error: 'Too many authentication attempts. Try again later.' });
    }
  }
  let attempt = authAttempts.get(key);
  if (!attempt || now - attempt.startedAt >= AUTH_RATE_WINDOW_MS) {
    attempt = { startedAt: now, count: 0 };
    authAttempts.set(key, attempt);
  }
  if (attempt.count >= AUTH_RATE_LIMIT) {
    res.setHeader('Retry-After', String(Math.ceil((AUTH_RATE_WINDOW_MS - (now - attempt.startedAt)) / 1000)));
    return res.status(429).json({ error: 'Too many authentication attempts. Try again later.' });
  }
  attempt.count += 1;
  next();
}

function clearAuthenticationAttempts(req) {
  authAttempts.delete(authRateKey(req));
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function replaceUserIdReferences(value, idMap, changed) {
  if (typeof value === 'string') {
    if (!idMap.has(value)) return value;
    changed.value = true;
    return idMap.get(value);
  }
  if (Array.isArray(value)) return value.map(item => replaceUserIdReferences(item, idMap, changed));
  if (!value || typeof value !== 'object') return value;

  const updated = Object.create(null);
  for (const [key, item] of Object.entries(value)) {
    const updatedKey = idMap.get(key) || key;
    if (Object.prototype.hasOwnProperty.call(updated, updatedKey)) {
      throw new Error(`User ID migration would create a duplicate JSON key: ${updatedKey}`);
    }
    if (updatedKey !== key) changed.value = true;
    updated[updatedKey] = replaceUserIdReferences(item, idMap, changed);
  }
  return updated;
}

function writeJsonAtomically(filePath, data) {
  const temporaryPath = `${filePath}.tmp`;
  fs.writeFileSync(temporaryPath, JSON.stringify(data, null, 2));
  fs.renameSync(temporaryPath, filePath);
}

function migrateUserIds() {
  const dataDirectory = DATA_DIR;
  const migrationPath = path.join(dataDirectory, 'user-id-migration.json');
  let mapping;

  if (fs.existsSync(migrationPath)) {
    mapping = JSON.parse(fs.readFileSync(migrationPath, 'utf8'));
  } else {
    const users = read('db.json');
    const usedIds = new Set(users.map(user => String(user.id)));
    mapping = {};
    for (const user of users) {
      const oldId = String(user.id);
      if (oldId.length > 8) mapping[oldId] = generateShortUserId(usedIds);
    }
    if (!Object.keys(mapping).length) return;
    writeJsonAtomically(migrationPath, mapping);
  }

  const idMap = new Map(Object.entries(mapping));
  for (const fileName of fs.readdirSync(dataDirectory).filter(name => name.endsWith('.json') && name !== 'user-id-migration.json')) {
    const filePath = path.join(dataDirectory, fileName);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const changed = { value: false };
    const migratedData = replaceUserIdReferences(data, idMap, changed);
    if (changed.value) writeJsonAtomically(filePath, migratedData);
  }
  fs.unlinkSync(migrationPath);
}

function purgeExpiredSocialContent(now = Date.now()) {
  const posts = read('posts.json');
  const expiredPostIds = new Set(posts
    .filter(post => {
      const createdAt = Date.parse(post.created_at);
      return Number.isFinite(createdAt) && now - createdAt >= POST_RETENTION_MS;
    })
    .map(post => String(post.id)));
  if (expiredPostIds.size) {
    write('posts.json', posts.filter(post => !expiredPostIds.has(String(post.id))));
    write('comments.json', read('comments.json').filter(comment => !expiredPostIds.has(String(comment.post_id))));
  }

  const stories = read('stories.json');
  const activeStories = stories.filter(story => {
    const expiresAt = story.expires_at
      ? Date.parse(story.expires_at)
      : Date.parse(story.created_at) + STORY_RETENTION_MS;
    return Number.isFinite(expiresAt) && expiresAt > now;
  });
  if (activeStories.length !== stories.length) write('stories.json', activeStories);
}

function validTeacherFile(data, fileName, maxBytes = FILE_UPLOAD_LIMIT_BYTES) {
  if (typeof data !== 'string' || typeof fileName !== 'string' || !fileName.trim()) return null;
  const extension = path.extname(fileName).toLowerCase();
  const mimeByExtension = {
    '.pdf': ['application/pdf'],
    '.txt': ['text/plain'],
    '.csv': ['text/csv', 'application/csv', 'application/vnd.ms-excel'],
    '.mp4': ['video/mp4'],
    '.jpg': ['image/jpeg'],
    '.jpeg': ['image/jpeg'],
    '.png': ['image/png'],
    '.webp': ['image/webp'],
    '.doc': ['application/msword'],
    '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    '.js': ['text/javascript'],
    '.html': ['text/html'],
    '.htm': ['text/html'],
    '.css': ['text/css'],
    '.json': ['application/json']
  };
  const allowedMimes = mimeByExtension[extension];
  if (!allowedMimes) return null;
  const match = data.match(/^data:([^;,]+);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match || !allowedMimes.includes(match[1])) return null;
  if (['.jpg', '.jpeg', '.png', '.webp'].includes(extension) && !validImageData(data, maxBytes)) return null;
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > maxBytes || buffer.toString('base64') !== match[2]) return null;
  if (extension === '.pdf' && buffer.toString('ascii', 0, 5) !== '%PDF-') return null;
  if (extension === '.mp4' && (buffer.length < 8 || buffer.toString('ascii', 4, 8) !== 'ftyp')) return null;
  if (extension === '.doc' && !buffer.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))) return null;
  if (extension === '.docx' && (buffer.length < 4 || !buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])))) return null;
  if (['.txt', '.csv', '.js', '.html', '.htm', '.css', '.json'].includes(extension)) {
    const text = buffer.toString('utf8');
    if (text.includes('\0') || !Buffer.from(text, 'utf8').equals(buffer)) return null;
  }
  return extension === '.csv' ? 'text/csv' : mimeByExtension[extension][0];
}

function validMessageAttachment(attachment) {
  if (!attachment || typeof attachment.name !== 'string' || !attachment.name.trim()) return null;
  if (validImageData(attachment.data, FILE_UPLOAD_LIMIT_BYTES)) {
    const mime = attachment.data.slice(5, attachment.data.indexOf(';'));
    const extension = path.extname(attachment.name).toLowerCase();
    const matchingExtensions = { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'] };
    return matchingExtensions[mime]?.includes(extension) ? mime : null;
  }
  if (!['.pdf', '.txt', '.csv', '.mp4'].includes(path.extname(attachment.name).toLowerCase())) return null;
  return validTeacherFile(attachment.data, attachment.name);
}

function createSession(req, res, user) {
  const token = crypto.randomBytes(32).toString('hex');
  const createdAt = new Date();
  const sessions = read('sessions.json');
  sessions.push({
    token_hash: crypto.createHash('sha256').update(token).digest('hex'),
    user_id: user.id,
    created_at: createdAt.toISOString(),
    expires_at: new Date(createdAt.getTime() + SESSION_COOKIE_TTL_MS).toISOString()
  });
  write('sessions.json', sessions);
  setSessionCookie(req, res, token);
}

function setSessionCookie(req, res, token, maxAge = SESSION_COOKIE_TTL_MS) {
  res.cookie('sks_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,
    maxAge
  });
}

function getUser(req, res) {
  const token = req.cookies.sks_session;
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) return null;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const sessions = read('sessions.json');
  const sessionIndex = sessions.findIndex(item => item.token_hash === tokenHash);
  if (sessionIndex === -1) return null;
  const session = sessions[sessionIndex];
  let expiresAt = Date.parse(session.expires_at);
  if (session.expires_at === undefined) {
    expiresAt = Date.now() + SESSION_COOKIE_TTL_MS;
    session.expires_at = new Date(expiresAt).toISOString();
    write('sessions.json', sessions);
  }
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    write('sessions.json', sessions.filter(item => item.token_hash !== tokenHash));
    if (res) res.clearCookie('sks_session', { httpOnly: true, sameSite: 'lax', secure: req.secure });
    return null;
  }
  const user = read('db.json').find(item => item.id === session.user_id && item.status === 'active');
  if (!user) return null;
  if (res) setSessionCookie(req, res, token, Math.min(SESSION_COOKIE_TTL_MS, expiresAt - Date.now()));
  return makeUserResponse(user);
}

function invalidateAccountSessions(userId) {
  write('sessions.json', read('sessions.json').filter(session => String(session.user_id) !== String(userId)));
}

function makeUserResponse(user) {
  const name = user.full_name || user.displayName || user.email.split('@')[0];
  return {
    id: user.id,
    email: user.email,
    username: user.username || user.email.split('@')[0],
    displayName: name,
    full_name: name,
    role: user.role,
    schoolLevel: user.cycle || 'Primaire',
    className: user.class_name || 'Non défini',
    bio: user.bio || '',
    avatar: user.avatar || name[0].toUpperCase(),
    cover: user.cover || '',
    private: Boolean(user.private),
    mustChangePassword: Boolean(user.must_change_password)
  };
}

function makeCommunityUserResponse(user) {
  const account = makeUserResponse(user);
  return {
    id: account.id,
    username: account.username,
    displayName: account.displayName,
    schoolLevel: account.schoolLevel,
    className: account.className,
    bio: account.bio,
    avatar: account.avatar,
    cover: account.cover
  };
}

function canManageSchoolTools(user) {
  return user.role === 'admin' || user.role === 'teacher';
}

function isValidSchoolDate(value) {
  return typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}

function canManageStudentRecord(user, student) {
  return student?.status === 'active' &&
    student.role === 'student' &&
    (user.role === 'admin' || (user.role === 'teacher' && student.cycle === user.schoolLevel));
}

function recordActivity(userId) {
  const now = Date.now();
  const seenAt = new Date(now).toISOString();
  const presence = read('presence.json').filter(item => item.user_id !== userId);
  presence.push({ user_id: userId, last_seen_at: seenAt });
  write('presence.json', presence);

  const activity = read('activity.json').filter(item =>
    now - new Date(item.seen_at).getTime() <= ACTIVITY_RETENTION_MS
  );
  const previous = activity.reduce((latest, item) =>
    item.user_id === userId && new Date(item.seen_at).getTime() > latest
      ? new Date(item.seen_at).getTime()
      : latest, 0
  );
  if (now - previous >= 5 * 60 * 1000) activity.push({ user_id: userId, seen_at: seenAt });
  write('activity.json', activity);
}

app.use((req, res, next) => {
  if (!req.path.startsWith('/api/')) return next();
  if (['/api/auth/login', '/api/login', '/api/auth/register', '/api/register', '/api/session', '/api/logout', '/api/account/password'].includes(req.path)) return next();
  const user = getUser(req, res);
  if (user && user.mustChangePassword) return res.status(403).json({ error: 'Change your password before continuing.' });
  next();
});

// ============ LOGIN ============
app.post(['/api/auth/login', '/api/login'], limitAuthenticationAttempts, asyncRoute(async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const { email, username, password } = body;
  const loginEmail = email || username;
  if (typeof loginEmail !== 'string' || typeof password !== 'string' || !loginEmail || !password || password.length > 128) {
    return res.status(400).json({ error: 'Email ou mot de passe incorrect' });
  }
  
  const users = read('db.json');
  const identifier = loginEmail.trim().toLowerCase();
  const userIndex = users.findIndex(u =>
    u.email.toLowerCase() === identifier ||
    String(u.username || u.email.split('@')[0]).toLowerCase() === identifier
  );
  const user = users[userIndex];
  if (!user) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
  if (!await verifyAccountPassword(password, user)) {
    return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
  }
  if (user.status !== 'active') return res.status(403).json({ error: 'Compte désactivé' });
  if (typeof user.password === 'string') {
    user.password_hash = await hashPassword(password);
    delete user.password;
    write('db.json', users);
  }

  clearAuthenticationAttempts(req);
  recordActivity(user.id);
  const userResponse = makeUserResponse(user);
  createSession(req, res, user);
  res.json({ ok: true, role: user.role, redirect: '/', user: userResponse });
}));

// ============ REGISTER ============
app.post(['/api/auth/register', '/api/register'], limitAuthenticationAttempts, asyncRoute(async (req, res) => {
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const full_name = body.full_name || body.name;
  const { email, password, code, role, schoolLevel, schoolYear } = body;
  if (typeof full_name !== 'string' || !full_name.trim() || full_name.trim().length > 60 ||
      typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      email.trim().length > 254 || typeof code !== 'string') {
    return res.status(400).json({ error: 'Champs manquants' });
  }
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    return res.status(400).json({ error: 'Le mot de passe doit contenir entre 12 et 128 caractères.' });
  }
  if (role !== undefined && !['student', 'teacher'].includes(role)) {
    return res.status(400).json({ error: 'Type de compte invalide' });
  }
  if (schoolLevel !== undefined && !['Primaire', 'CEM', 'Lycée'].includes(schoolLevel)) {
    return res.status(400).json({ error: 'Niveau scolaire invalide' });
  }
  
  let users = read('db.json');
  if (users.some(u => u.email.toLowerCase() === email.trim().toLowerCase())) {
    return res.status(409).json({ error: 'Email déjà utilisé' });
  }
  
  let codesData = read('codes.json');
  const idx = codesData.codes.findIndex(c => c.code === code.toUpperCase().trim());
  if (idx === -1) return res.status(401).json({ error: 'Code invalide' });
  const c = codesData.codes[idx];
  if (c.used) return res.status(401).json({ error: 'Code déjà utilisé' });
  if (new Date(c.expires_at) < new Date()) return res.status(401).json({ error: 'Code expiré (48h)' });
  if (role && c.assigned_role !== role) {
    return res.status(401).json({ error: 'Ce code ne correspond pas au type de compte choisi.' });
  }
  if (schoolLevel && c.assigned_cycle && c.assigned_cycle !== schoolLevel) {
    return res.status(401).json({ error: 'Ce code ne correspond pas au niveau scolaire choisi.' });
  }
  const accountRole = c.assigned_role;
  const accountCycle = c.assigned_cycle || schoolLevel || null;
  if (accountRole === 'student' && !getProgramYears(accountCycle).includes(schoolYear)) {
    return res.status(400).json({ error: 'Choose a school year that belongs to the selected school level.' });
  }
  if (accountRole === 'student' && c.assigned_year && c.assigned_year !== schoolYear) {
    return res.status(401).json({ error: 'Ce code ne correspond pas à l’année scolaire choisie.' });
  }
  
  const passwordHash = await hashPassword(password);
  codesData.codes[idx].used = true;
  codesData.codes[idx].used_by = email;
  codesData.codes[idx].used_at = new Date().toISOString();
  write('codes.json', codesData);
  
  users.push({
    id: generateShortUserId(new Set(users.map(user => String(user.id)))),
    full_name: full_name.trim(),
    email: email.trim().toLowerCase(),
    password_hash: passwordHash,
    role: accountRole,
    cycle: accountCycle,
    school_year: accountRole === 'student' ? schoolYear : '',
    class_name: accountRole === 'student' ? schoolYear : '',
    status: 'active',
    created_at: new Date().toISOString()
  });
  write('db.json', users);
  clearAuthenticationAttempts(req);
  res.json({ ok: true });
}));

// ============ ADMIN: CODES ============
app.post('/api/admin/codes', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const { assigned_role = 'student', assigned_cycle = null, label } = req.body;
  if (!['student','teacher'].includes(assigned_role)) return res.status(400).json({ error: 'Rôle invalide' });
  const now = new Date();
  const codesData = read('codes.json');
  let codeStr = 'KS-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  while (codesData.codes.some(c => c.code === codeStr)) codeStr = 'KS-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const newCode = {
    code: codeStr, label: label || `Code ${assigned_role}`,
    assigned_role, assigned_cycle,
    created_at: now.toISOString(),
    expires_at: new Date(now.getTime() + 48*3600*1000).toISOString(),
    used: false, used_by: null, used_at: null
  };
  codesData.codes.push(newCode);
  write('codes.json', codesData);
  res.json({ ok: true, code: newCode });
});

app.get('/api/admin/codes', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const codesData = read('codes.json');
  const now = new Date();
  codesData.codes = codesData.codes.filter(c => c.used || new Date(c.expires_at) >= now);
  write('codes.json', codesData);
  res.json(codesData.codes);
});

app.get('/api/admin/access-codes', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const codesData = read('codes.json');
  const now = new Date();
  codesData.codes = codesData.codes.filter(c => c.used || new Date(c.expires_at) >= now);
  write('codes.json', codesData);
  const formatted = codesData.codes.map(c => ({
    id: c.code,
    code_hint: c.code.slice(-4),
    school_level: c.assigned_cycle || 'Primaire',
    school_year: c.assigned_year || null,
    role: c.assigned_role,
    used_at: c.used ? c.used_at : null
  }));
  res.json({ codes: formatted });
});

app.post('/api/admin/access-codes', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const { schoolLevel, role, count } = req.body;
  const validLevels = ['Primaire', 'CEM', 'Lycée'];
  const quantity = Number(count || 1);
  if (!validLevels.includes(schoolLevel) || !['student', 'teacher'].includes(role) || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
    return res.status(400).json({ error: 'Invalid school level, account type, or code count.' });
  }
  if (role === 'student' && !getProgramYears(schoolLevel).includes(req.body.schoolYear)) {
    return res.status(400).json({ error: 'Choose a school year that belongs to the selected school level.' });
  }
  const codesData = read('codes.json');
  const generated = [];
  for (let i = 0; i < quantity; i++) {
    const now = new Date();
    let codeStr = 'KS-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    while (codesData.codes.some(c => c.code === codeStr)) codeStr = 'KS-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    codesData.codes.push({
      code: codeStr, label: `Code ${role}`,
      assigned_role: role, assigned_cycle: schoolLevel,
      assigned_year: role === 'student' ? req.body.schoolYear : null,
      created_at: now.toISOString(),
      expires_at: new Date(now.getTime() + 48*3600*1000).toISOString(),
      used: false, used_by: null, used_at: null
    });
    generated.push(codeStr);
  }
  write('codes.json', codesData);
  res.json({ ok: true, codes: generated });
});

app.delete('/api/admin/codes/:code', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const codesData = read('codes.json');
  const filtered = codesData.codes.filter(c => c.code !== req.params.code);
  if (filtered.length === codesData.codes.length) return res.status(404).json({ error: 'Code introuvable' });
  codesData.codes = filtered;
  write('codes.json', codesData);
  res.json({ ok: true });
});

// ============ ADMIN: USERS / ACCOUNTS ============
app.get('/api/admin/users', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  res.json(read('db.json').map(account => ({
    id: account.id,
    email: account.email,
    username: account.username || account.email.split('@')[0],
    avatar: account.avatar || (account.full_name || account.email || '?')[0].toUpperCase()
  })));
});

app.get('/api/admin/accounts', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const q = String(req.query.q || '').trim().toLowerCase().slice(0, 100);
  const level = String(req.query.level || '');
  const role = String(req.query.role || '');
  if (role && !['student', 'teacher'].includes(role)) return res.status(400).json({ error: 'Invalid account type.' });
  const allAccounts = read('db.json');
  let accounts = level ? allAccounts.filter(account => account.cycle === level) : allAccounts;
  if (role) accounts = accounts.filter(account => account.role === role);
  if (q) {
    accounts = accounts.filter(a => [a.full_name, a.email, a.username, a.id]
      .some(value => String(value || '').toLowerCase().includes(q)));
  }
  const activeAccountIds = new Set(allAccounts
    .filter(account => account.status === 'active')
    .map(account => String(account.id)));
  const storyUserIds = new Set(read('stories.json')
    .filter(story => activeAccountIds.has(String(story.user_id)) &&
      new Date(story.expires_at).getTime() > Date.now())
    .map(story => String(story.user_id)));
  const lastSeenByUser = new Map(read('presence.json')
    .map(item => [String(item.user_id), new Date(item.last_seen_at).getTime()]));
  const now = Date.now();
  res.json({ accounts: accounts.map(a => ({
    id: a.id,
    username: a.username || a.email.split('@')[0],
    email: a.email,
    avatar: a.avatar || (a.full_name || a.email || '?')[0].toUpperCase(),
    role: a.role,
    schoolLevel: a.cycle || null,
    schoolYear: a.school_year || '',
    className: a.class_name || '',
    active: a.status === 'active',
    online: a.status === 'active' && now - lastSeenByUser.get(String(a.id)) <= 90 * 1000,
    hasStory: storyUserIds.has(String(a.id))
  })) });
});

app.get('/api/admin/groups', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const users = read('db.json');
  const groups = read('conversations.json')
    .filter(item => item.type === 'group')
    .map(group => {
      const creator = users.find(account => String(account.id) === String(group.created_by));
      return {
        id: group.id,
        name: group.name,
        image: group.image_data || '',
        member_count: (group.participants || []).length,
        invited_count: (group.invited || []).length,
        created_by_name: creator?.full_name || 'Unknown',
        last_time: group.last_time || group.created_at
      };
    })
    .sort((a, b) => String(b.last_time || '').localeCompare(String(a.last_time || '')));
  res.json({ groups });
});

app.put('/api/admin/accounts/:id/school-level', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const { schoolLevel, schoolYear } = req.body;
  if (!SCHOOL_LEVELS.includes(schoolLevel) || !getProgramYears(schoolLevel).includes(schoolYear)) {
    return res.status(400).json({ error: 'Choose a valid school level and school year.' });
  }
  const users = read('db.json');
  const index = users.findIndex(account => String(account.id) === String(req.params.id));
  if (index === -1 || users[index].role !== 'student') {
    return res.status(404).json({ error: 'Student account not found.' });
  }
  users[index].cycle = schoolLevel;
  users[index].school_year = schoolYear;
  users[index].class_name = schoolYear;
  write('db.json', users);
  res.json({ ok: true });
});

app.get('/api/admin/dashboard', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const now = Date.now();
  const presence = read('presence.json');
  const accounts = read('db.json');
  const activeIds = new Set(accounts.filter(account => account.status === 'active').map(account => account.id));
  const lastSeen = new Map(presence.map(item => [item.user_id, new Date(item.last_seen_at).getTime()]));
  res.json({
    totalAccounts: accounts.length,
    activeNow: [...lastSeen].filter(([id, timestamp]) => activeIds.has(id) && now - timestamp <= 90 * 1000).length
  });
});

app.post('/api/presence/heartbeat', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  recordActivity(user.id);
  res.json({ ok: true });
});

app.post('/api/account/password', asyncRoute(async (req, res) => {
  const sessionUser = getUser(req);
  if (!sessionUser) return res.status(401).json({ error: 'Authentication required.' });
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const { currentPassword, newPassword } = body;
  if (typeof newPassword !== 'string' || newPassword.length < 12 || newPassword.length > 128) {
    return res.status(400).json({ error: 'New password must be between 12 and 128 characters.' });
  }
  if (currentPassword !== undefined && typeof currentPassword !== 'string') return res.status(400).json({ error: 'Current password must be text.' });
  const users = read('db.json');
  const index = users.findIndex(item => item.id === sessionUser.id);
  if (index === -1) return res.status(401).json({ error: 'Account no longer exists.' });
  const account = users[index];
  if (currentPassword && !await verifyAccountPassword(currentPassword, account)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }
  if (!account.must_change_password && !currentPassword) return res.status(400).json({ error: 'Enter your current password.' });
  if (await verifyAccountPassword(newPassword, account)) {
    return res.status(400).json({ error: 'Choose a password you have not used for this account.' });
  }

  account.password_hash = await hashPassword(newPassword);
  delete account.password;
  account.must_change_password = false;
  write('db.json', users);
  invalidateAccountSessions(account.id);
  const responseUser = makeUserResponse(account);
  createSession(req, res, account);
  res.json({ ok: true, user: responseUser });
}));

app.post('/api/account/email', asyncRoute(async (req, res) => {
  const sessionUser = getUser(req);
  if (!sessionUser) return res.status(401).json({ error: 'Authentication required.' });
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const { email, currentPassword } = body;
  if (typeof email !== 'string' || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  if (typeof currentPassword !== 'string' || !currentPassword) {
    return res.status(400).json({ error: 'Enter your current password.' });
  }
  const users = read('db.json');
  const index = users.findIndex(item => item.id === sessionUser.id);
  if (index === -1) return res.status(401).json({ error: 'Account no longer exists.' });
  const account = users[index];
  if (!await verifyAccountPassword(currentPassword, account)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (users.some((item, accountIndex) => accountIndex !== index && item.email.toLowerCase() === normalizedEmail)) {
    return res.status(409).json({ error: 'That email address is already in use.' });
  }
  if (account.email.toLowerCase() !== normalizedEmail) {
    account.email = normalizedEmail;
    write('db.json', users);
    invalidateAccountSessions(account.id);
    createSession(req, res, account);
  }
  res.json({ ok: true, user: makeUserResponse(account) });
}));

// ============ ANNOUNCEMENTS ============
app.get('/api/announcements', (req, res) => {
  if (!getUser(req, res)) return res.status(401).json({ error: 'Authentication required.' });
  res.json(read('announcements.json'));
});

app.post('/api/admin/announcements', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const { title, content, level } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Champs manquants' });
  const anns = read('announcements.json');
  anns.unshift({
    id: crypto.randomUUID(), title, content,
    level: level || "Toute l'école",
    created_at: new Date().toISOString(), created_by: user.email
  });
  write('announcements.json', anns);
  res.json({ ok: true });
});

// ============ SESSION ============
app.get('/api/session', (req, res) => res.json({ user: getUser(req, res) }));
app.post('/api/logout', (req, res) => {
  const token = req.cookies.sks_session;
  if (token && /^[a-f0-9]{64}$/i.test(token)) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    write('sessions.json', read('sessions.json').filter(session => session.token_hash !== tokenHash));
  }
  res.clearCookie('sks_session', { httpOnly: true, sameSite: 'lax', secure: req.secure });
  res.json({ ok: true });
});

// ============ FEED ============
app.get('/api/feed', (req, res) => {
  const user = getUser(req, res);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  purgeExpiredSocialContent();
  const posts = read('posts.json');
  const comments = read('comments.json');
  const postsWithMeta = posts.map(p => {
    const original = p.repost_of ? posts.find(candidate => candidate.id === p.repost_of) : null;
    return {
      ...p,
      original_text: original?.text || '',
      original_username: original?.username || '',
      original_avatar: original?.avatar || '',
      like_count: p.likes?.length || 0,
      comment_count: comments.filter(c => c.post_id === p.id).length,
      liked: user ? (p.likes || []).includes(user.id) : false
    };
  });
  res.json({ posts: postsWithMeta, comments });
});

app.post('/api/posts', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const { text, image } = req.body;
  const postText = typeof text === 'string' ? text.trim() : '';
  if (!postText && !image) return res.status(400).json({ error: 'Write something or attach an image before posting.' });
  if (postText.length > 2000) return res.status(400).json({ error: 'Post text must be 2000 characters or fewer.' });
  if (image && !validImageData(image, 8 * 1024 * 1024)) return res.status(400).json({ error: 'Post attachment must be a valid JPEG, PNG, or WebP image smaller than 8 MB.' });
  const posts = read('posts.json');
  const newPost = {
    id: crypto.randomUUID(),
    user_id: user.id,
    username: user.username,
    display_name: user.displayName,
    avatar: user.avatar,
    text: postText, image_data: image || null,
    created_at: new Date().toISOString(),
    likes: [], repost_of: null
  };
  posts.unshift(newPost);
  write('posts.json', posts);
  res.json({ ok: true, post: newPost });
});

app.post('/api/posts/:id/repost', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  purgeExpiredSocialContent();
  const posts = read('posts.json');
  const source = posts.find(post => post.id === req.params.id);
  if (!source) return res.status(404).json({ error: 'Post introuvable' });
  const original = source.repost_of
    ? posts.find(post => post.id === source.repost_of)
    : source;
  if (!original) return res.status(404).json({ error: 'Original post introuvable' });
  if (posts.some(post => String(post.user_id) === String(user.id) && post.repost_of === original.id)) {
    return res.status(409).json({ error: 'You already reposted this.' });
  }
  const repost = {
    id: crypto.randomUUID(),
    user_id: user.id,
    username: user.username,
    display_name: user.displayName,
    avatar: user.avatar,
    text: '',
    image_data: null,
    created_at: new Date().toISOString(),
    likes: [],
    repost_of: original.id
  };
  posts.unshift(repost);
  write('posts.json', posts);
  res.status(201).json({ ok: true, post: repost });
});

app.delete('/api/posts/:id', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  purgeExpiredSocialContent();
  const posts = read('posts.json');
  const post = posts.find(item => item.id === req.params.id);
  if (!post) return res.status(404).json({ error: 'Post introuvable' });
  if (String(post.user_id) !== String(user.id)) return res.status(403).json({ error: 'Vous ne pouvez supprimer que votre propre repost.' });
  if (!post.repost_of) return res.status(400).json({ error: 'Only reposts can be removed here.' });
  write('posts.json', posts.filter(item => item.id !== post.id));
  write('comments.json', read('comments.json').filter(comment => comment.post_id !== post.id));
  res.json({ ok: true });
});

app.post('/api/posts/:id/like', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  purgeExpiredSocialContent();
  const posts = read('posts.json');
  const post = posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: 'Post introuvable' });
  post.likes = post.likes || [];
  const idx = post.likes.indexOf(user.id);
  if (idx === -1) post.likes.push(user.id);
  else post.likes.splice(idx, 1);
  write('posts.json', posts);
  res.json({ ok: true, liked: idx === -1 });
});

app.post('/api/posts/:id/comment', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  purgeExpiredSocialContent();
  if (!read('posts.json').some(post => post.id === req.params.id)) {
    return res.status(404).json({ error: 'Post introuvable' });
  }
  const { text } = req.body;
  const comments = read('comments.json');
  comments.push({
    id: crypto.randomUUID(),
    post_id: req.params.id,
    user_id: user.id,
    username: user.username,
    text,
    created_at: new Date().toISOString()
  });
  write('comments.json', comments);
  res.json({ ok: true });
});

// ============ STORIES ============
app.get('/api/stories', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  purgeExpiredSocialContent();
  const allUsers = read('db.json').filter(account => account.status === 'active');
  const storyVisibleIds = new Set(allUsers
    .filter(account => user.role === 'admin' || account.cycle === user.schoolLevel)
    .map(account => account.id));
  const stories = read('stories.json').filter(story =>
    storyVisibleIds.has(story.user_id) && new Date(story.expires_at).getTime() > Date.now()
  );
  const profiles = allUsers.map(account => ({
    id: account.id,
    username: account.username || account.email.split('@')[0],
    displayName: account.full_name || account.email.split('@')[0],
    avatar: account.avatar || (account.full_name || account.email)[0].toUpperCase()
  }));
  res.json({ stories, users: profiles });
});

app.post('/api/stories', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  purgeExpiredSocialContent();
  const { media, caption } = req.body;
  const mediaType = validStoryMedia(media);
  if (!mediaType) return res.status(400).json({ error: 'Choose a valid JPEG, PNG, WebP, MP4, or WebM file smaller than 8 MB.' });
  if (typeof caption === 'string' && caption.length > 180) return res.status(400).json({ error: 'Story captions must be 180 characters or fewer.' });
  const stories = read('stories.json');
  stories.push({
    id: crypto.randomUUID(),
    user_id: user.id,
    username: user.username,
    media_data: media,
    media_type: mediaType,
    caption: caption || '',
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 24*3600*1000).toISOString()
  });
  write('stories.json', stories);
  res.json({ ok: true });
});

// ============ EXPLORE ============
app.get('/api/explore', (req, res) => {
  if (!getUser(req, res)) return res.status(401).json({ error: 'Authentication required.' });
  const { q } = req.query;
  let users = read('db.json').filter(user => user.status === 'active');
  if (q) {
    users = users.filter(u => 
      u.full_name.toLowerCase().includes(q.toLowerCase()) ||
      (u.username || '').toLowerCase().includes(q.toLowerCase())
    );
  }
  res.json({ users: users.map(makeCommunityUserResponse) });
});

// ============ PROFILES ============
app.get('/api/profiles/:id', (req, res) => {
  if (!getUser(req, res)) return res.status(401).json({ error: 'Authentication required.' });
  purgeExpiredSocialContent();
  const users = read('db.json');
  const user = users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Profil introuvable' });
  const allPosts = read('posts.json');
  const posts = allPosts.filter(p => p.user_id === user.id).map(post => {
    const original = post.repost_of ? allPosts.find(candidate => candidate.id === post.repost_of) : null;
    return {
      ...post,
      original_text: original?.text || '',
      original_username: original?.username || '',
      original_avatar: original?.avatar || ''
    };
  });
  res.json({ profile: makeCommunityUserResponse(user), posts });
});

app.put('/api/profile', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const users = read('db.json');
  const idx = users.findIndex(u => u.id === user.id);
  if (idx === -1) return res.status(404).json({ error: 'Profil introuvable' });
  const { displayName, username, bio, className, private: isPrivate, avatar, cover } = req.body;
  const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
  if (typeof displayName !== 'string' || !displayName.trim() || displayName.trim().length > 60) return res.status(400).json({ error: 'Display name must be between 1 and 60 characters.' });
  if (!/^[a-z0-9._-]{3,24}$/.test(normalizedUsername)) return res.status(400).json({ error: 'Username must be 3–24 characters and use letters, numbers, dots, hyphens, or underscores.' });
  if (users.some((account, accountIndex) => accountIndex !== idx && String(account.username || account.email.split('@')[0]).toLowerCase() === normalizedUsername)) {
    return res.status(409).json({ error: 'That username is already in use.' });
  }
  if (typeof bio !== 'string' || bio.length > 300) return res.status(400).json({ error: 'Biography must be 300 characters or fewer.' });
  if (typeof className !== 'string' || className.length > 50) return res.status(400).json({ error: 'Class or school year must be 50 characters or fewer.' });
  if (avatar && !validImageData(avatar, 5 * 1024 * 1024)) return res.status(400).json({ error: 'Profile image must be a valid JPEG, PNG, or WebP image smaller than 5 MB.' });
  if (cover && !validImageData(cover, 5 * 1024 * 1024)) return res.status(400).json({ error: 'Cover image must be a valid JPEG, PNG, or WebP image smaller than 5 MB.' });
  users[idx].full_name = displayName.trim();
  users[idx].username = normalizedUsername;
  users[idx].bio = bio;
  users[idx].class_name = className;
  users[idx].private = Boolean(isPrivate);
  if (avatar) users[idx].avatar = avatar;
  if (cover) users[idx].cover = cover;
  write('db.json', users);
  const userResponse = makeUserResponse(users[idx]);
  res.json({ ok: true, user: userResponse });
});

// ============ CONVERSATIONS ============
app.get('/api/conversations', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const allConversations = read('conversations.json');
  const convs = allConversations.filter(c =>
    (c.type === 'group' && user.role === 'admin') ||
    c.participants?.some(participantId => String(participantId) === String(user.id))
  );
  const users = read('db.json');
  const formatted = convs.map(c => {
    if (c.type === 'group') {
      return {
        id: c.id,
        type: 'group',
        display_name: c.name,
        username: '',
        avatar: c.image_data || (c.name || 'G').slice(0, 1).toUpperCase(),
        member_count: (c.participants || []).length,
        last_message: c.last_message || '',
        last_time: c.last_time || c.created_at
      };
    }
    const otherId = c.participants.find(p => p !== user.id);
    const other = users.find(u => u.id === otherId);
    return {
      id: c.id,
      type: 'direct',
      other_id: otherId,
      username: other ? other.email.split('@')[0] : '?',
      display_name: other ? other.full_name : '?',
      avatar: other ? other.full_name[0] : '?',
      last_message: c.last_message || '',
      last_time: c.last_time || c.created_at
    };
  });
  const invitations = allConversations
    .filter(c => c.type === 'group' && c.invited?.includes(user.id))
    .map(c => {
      const creator = users.find(account => account.id === c.created_by);
      return {
        id: c.id,
        name: c.name,
        image: c.image_data || '',
        invited_by: creator ? creator.full_name : 'A member'
      };
    });
  res.json({ conversations: formatted, invitations });
});

app.post('/api/conversations', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const { userId } = req.body;
  const convs = read('conversations.json');
  let conv = convs.find(c => c.type !== 'group' && c.participants?.includes(user.id) && c.participants?.includes(userId));
  if (!conv) {
    conv = {
      id: crypto.randomUUID(),
      participants: [user.id, userId],
      created_at: new Date().toISOString(),
      last_message: '',
      last_time: new Date().toISOString()
    };
    convs.push(conv);
    write('conversations.json', convs);
  }
  res.json({ conversationId: conv.id });
});

app.post('/api/groups', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const { name, image, memberIds } = req.body;
  const groupName = typeof name === 'string' ? name.trim() : '';
  if (!groupName || groupName.length > 50) {
    return res.status(400).json({ error: 'Group name must be between 1 and 50 characters.' });
  }
  if (!Array.isArray(memberIds) || memberIds.length < 1 || memberIds.length > 50) {
    return res.status(400).json({ error: 'Choose between 1 and 50 people to invite.' });
  }
  if (image && !validImageData(image, 5 * 1024 * 1024)) {
    return res.status(400).json({ error: 'Group image must be a valid JPEG, PNG, or WebP image smaller than 5 MB.' });
  }
  const uniqueMemberIds = [...new Set(memberIds.map(String))].filter(id => id !== String(user.id));
  if (!uniqueMemberIds.length || uniqueMemberIds.length !== new Set(memberIds.map(String)).size) {
    return res.status(400).json({ error: 'Choose at least one other account to invite.' });
  }
  const activeUsers = read('db.json').filter(account => account.status === 'active');
  if (uniqueMemberIds.some(id => !activeUsers.some(account => String(account.id) === id))) {
    return res.status(400).json({ error: 'One or more selected accounts are unavailable.' });
  }
  const now = new Date().toISOString();
  const group = {
    id: crypto.randomUUID(),
    type: 'group',
    name: groupName,
    image_data: image || null,
    created_by: user.id,
    participants: [user.id],
    invited: uniqueMemberIds,
    created_at: now,
    last_message: 'Group created',
    last_time: now
  };
  const conversations = read('conversations.json');
  conversations.push(group);
  write('conversations.json', conversations);
  res.status(201).json({ conversationId: group.id });
});

app.get('/api/groups/mine', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const users = read('db.json');
  const accountSummary = id => {
    const account = users.find(item => String(item.id) === String(id));
    return account ? { id: account.id, name: account.full_name, username: account.username || account.email.split('@')[0] } : null;
  };
  const groups = read('conversations.json')
    .filter(item => item.type === 'group' && String(item.created_by) === String(user.id))
    .map(group => ({
      id: group.id,
      name: group.name,
      image: group.image_data || '',
      members: (group.participants || []).map(accountSummary).filter(Boolean),
      invited: (group.invited || []).map(accountSummary).filter(Boolean)
    }));
  res.json({ groups });
});

app.get('/api/groups/:id', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const group = read('conversations.json').find(item =>
    item.id === req.params.id && item.type === 'group' && String(item.created_by) === String(user.id)
  );
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  const users = read('db.json');
  const accountSummary = id => {
    const account = users.find(item => String(item.id) === String(id));
    return account ? { id: account.id, name: account.full_name, username: account.username || account.email.split('@')[0] } : null;
  };
  res.json({
    group: {
      id: group.id,
      name: group.name,
      image: group.image_data || '',
      members: (group.participants || []).map(accountSummary).filter(Boolean),
      invited: (group.invited || []).map(accountSummary).filter(Boolean)
    }
  });
});

app.put('/api/groups/:id', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const conversations = read('conversations.json');
  const group = conversations.find(item =>
    item.id === req.params.id && item.type === 'group' && String(item.created_by) === String(user.id)
  );
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  const { name, image } = req.body;
  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 50) {
      return res.status(400).json({ error: 'Group name must be between 1 and 50 characters.' });
    }
    group.name = name.trim();
  }
  if (image !== undefined) {
    if (image !== null && !validImageData(image, 5 * 1024 * 1024)) {
      return res.status(400).json({ error: 'Group image must be a valid JPEG, PNG, or WebP image smaller than 5 MB.' });
    }
    group.image_data = image || null;
  }
  write('conversations.json', conversations);
  res.json({ ok: true });
});

app.post('/api/groups/:id/invitations', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const { memberIds } = req.body;
  if (!Array.isArray(memberIds) || memberIds.length < 1 || memberIds.length > 50) {
    return res.status(400).json({ error: 'Choose between 1 and 50 people to invite.' });
  }
  const conversations = read('conversations.json');
  const group = conversations.find(item =>
    item.id === req.params.id && item.type === 'group' && String(item.created_by) === String(user.id)
  );
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  const currentMembers = group.participants || [];
  const currentInvites = group.invited || [];
  const ids = [...new Set(memberIds.map(String))];
  if (ids.some(id => id === String(user.id) || currentMembers.some(memberId => String(memberId) === id) || currentInvites.some(invitedId => String(invitedId) === id))) {
    return res.status(400).json({ error: 'Some selected accounts are already in the group or have an invitation.' });
  }
  const activeUsers = read('db.json').filter(account => account.status === 'active');
  if (ids.some(id => !activeUsers.some(account => String(account.id) === id))) {
    return res.status(400).json({ error: 'One or more selected accounts are unavailable.' });
  }
  group.invited = [...currentInvites, ...ids];
  write('conversations.json', conversations);
  res.json({ ok: true, invitedCount: ids.length });
});

app.delete('/api/groups/:id', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const conversations = read('conversations.json');
  const group = conversations.find(item =>
    item.id === req.params.id && item.type === 'group' && String(item.created_by) === String(user.id)
  );
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  write('conversations.json', conversations.filter(item => item.id !== group.id));
  write('messages.json', read('messages.json').filter(message => message.conversation_id !== group.id));
  res.json({ ok: true });
});

app.post('/api/groups/:id/accept', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const conversations = read('conversations.json');
  const group = conversations.find(item =>
    item.id === req.params.id && item.type === 'group' && item.invited?.includes(user.id)
  );
  if (!group) return res.status(404).json({ error: 'Group invitation not found.' });
  group.invited = group.invited.filter(id => id !== user.id);
  if (!group.participants.includes(user.id)) group.participants.push(user.id);
  write('conversations.json', conversations);
  res.json({ ok: true });
});

app.post('/api/groups/:id/decline', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const conversations = read('conversations.json');
  const group = conversations.find(item =>
    item.id === req.params.id && item.type === 'group' && item.invited?.includes(user.id)
  );
  if (!group) return res.status(404).json({ error: 'Group invitation not found.' });
  group.invited = group.invited.filter(id => id !== user.id);
  write('conversations.json', conversations);
  res.json({ ok: true });
});

app.get('/api/conversations/:id/messages', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const conversation = read('conversations.json').find(item => item.id === req.params.id);
  const canAccess = conversation && (
    conversation.participants?.some(participantId => String(participantId) === String(user.id)) ||
    (conversation.type === 'group' && user.role === 'admin')
  );
  if (!canAccess) return res.status(404).json({ error: 'Conversation introuvable' });
  let messages = read('messages.json').filter(m => m.conversation_id === req.params.id);
  if (conversation.type === 'group') {
    const users = read('db.json');
    messages = messages.map(message => {
      const sender = users.find(account => account.id === message.sender_id);
      return { ...message, sender_name: sender ? sender.full_name : 'A member' };
    });
  }
  res.json({ messages: messages.map(({ attachment_data, ...message }) => message) });
});

app.post('/api/conversations/:id/messages', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const convs = read('conversations.json');
  const conv = convs.find(item => item.id === req.params.id);
  const canAccess = conv && (
    conv.participants?.some(participantId => String(participantId) === String(user.id)) ||
    (conv.type === 'group' && user.role === 'admin')
  );
  if (!canAccess) return res.status(404).json({ error: 'Conversation introuvable' });
  const { text, attachment } = req.body;
  const messageText = typeof text === 'string' ? text.trim() : '';
  if (messageText.length > 2000) return res.status(400).json({ error: 'Message text must be 2000 characters or fewer.' });
  if (!messageText && !attachment) return res.status(400).json({ error: 'Write a message or attach a file first.' });
  const attachmentMime = attachment ? validMessageAttachment(attachment) : null;
  if (attachment && !attachmentMime) {
    return res.status(400).json({ error: 'Attachments must be valid images, PDF, TXT, CSV, or MP4 files smaller than 12 MB.' });
  }
  const messages = read('messages.json');
  messages.push({
    id: crypto.randomUUID(),
    conversation_id: req.params.id,
    sender_id: user.id,
    text: messageText,
    image_data: null,
    attachment_data: attachment?.data || null,
    file_name: attachment ? path.basename(attachment.name).replace(/[\r\n"]/g, '').slice(0, 180) : null,
    file_mime: attachmentMime,
    created_at: new Date().toISOString()
  });
  write('messages.json', messages);
  conv.last_message = messageText || `📎 ${path.basename(attachment.name).slice(0, 80)}`;
  conv.last_time = new Date().toISOString();
  write('conversations.json', convs);
  res.json({ ok: true });
});

app.get('/api/conversations/:conversationId/messages/:messageId/file', (req, res) => {
  const user = getUser(req, res);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const conversation = read('conversations.json').find(item =>
    String(item.id) === String(req.params.conversationId) && (
      item.participants?.some(participantId => String(participantId) === String(user.id)) ||
      (item.type === 'group' && user.role === 'admin')
    )
  );
  if (!conversation) return res.status(404).json({ error: 'Conversation introuvable' });
  const message = read('messages.json').find(item =>
    String(item.id) === String(req.params.messageId) && String(item.conversation_id) === String(conversation.id)
  );
  if (!message) return res.status(404).json({ error: 'File not found.' });
  const data = message.attachment_data || message.image_data;
  if (!data) return res.status(404).json({ error: 'File not found.' });
  const mime = message.file_mime || data.slice(5, data.indexOf(';'));
  const fileName = path.basename(message.file_name || 'attachment').replace(/[\r\n"]/g, '');
  const inline = req.query.inline === '1' && (mime.startsWith('image/') || mime === 'video/mp4');
  res.setHeader('Content-Type', mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename="${fileName}"`);
  res.send(Buffer.from(data.split(',')[1], 'base64'));
});

// ============ NOTIFICATIONS ============
app.get('/api/notifications', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const notifs = read('notifications.json').filter(n => n.user_id === user.id);
  res.json({ notifications: notifs });
});

app.post('/api/notifications/read', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const notifs = read('notifications.json');
  notifs.forEach(n => { if (n.user_id === user.id) n.is_read = true; });
  write('notifications.json', notifs);
  res.json({ ok: true });
});

// ============ TEACHER FILE LIBRARY ============
app.get('/api/teacher/files', (req, res) => {
  const user = getUser(req, res);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (user.role !== 'teacher') return res.status(403).json({ error: 'Teachers only.' });
  const files = read('teacher-files.json')
    .filter(file => String(file.owner_id) === String(user.id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map(({ file_data, ...file }) => file);
  res.json({ files });
});

app.post('/api/teacher/files', (req, res) => {
  const user = getUser(req, res);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (user.role !== 'teacher') return res.status(403).json({ error: 'Teachers only.' });
  const { title, subject, file, fileName } = req.body;
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) {
    return res.status(400).json({ error: 'File title must be between 1 and 120 characters.' });
  }
  if (typeof subject !== 'string' || !subject.trim() || subject.trim().length > 80) {
    return res.status(400).json({ error: 'Subject must be between 1 and 80 characters.' });
  }
  const mime = validTeacherFile(file, fileName);
  if (!mime) return res.status(400).json({ error: 'Choose a supported file smaller than 12 MB.' });
  const files = read('teacher-files.json');
  files.push({
    id: crypto.randomUUID(),
    owner_id: user.id,
    title: title.trim(),
    subject: subject.trim(),
    file_name: path.basename(fileName).replace(/[\r\n"]/g, '').slice(0, 180),
    mime,
    file_data: file,
    created_at: new Date().toISOString()
  });
  write('teacher-files.json', files);
  res.json({ ok: true });
});

app.get('/api/teacher/files/:id/file', (req, res) => {
  const user = getUser(req, res);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (user.role !== 'teacher') return res.status(403).json({ error: 'Teachers only.' });
  const file = read('teacher-files.json').find(item =>
    String(item.id) === String(req.params.id) && String(item.owner_id) === String(user.id)
  );
  if (!file) return res.status(404).json({ error: 'File not found.' });
  const buffer = Buffer.from(file.file_data.split(',')[1], 'base64');
  res.setHeader('Content-Type', file.mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `attachment; filename="${path.basename(file.file_name).replace(/[\r\n"]/g, '')}"`);
  res.send(buffer);
});

app.delete('/api/teacher/files/:id', (req, res) => {
  const user = getUser(req, res);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (user.role !== 'teacher') return res.status(403).json({ error: 'Teachers only.' });
  const files = read('teacher-files.json');
  const filtered = files.filter(file =>
    String(file.id) !== String(req.params.id) || String(file.owner_id) !== String(user.id)
  );
  if (filtered.length === files.length) return res.status(404).json({ error: 'File not found.' });
  write('teacher-files.json', filtered);
  res.json({ ok: true });
});

// ============ PROGRAMS ============
app.get('/api/programs', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  let programs = read('programs.json');
  if (user.role !== 'admin') {
    programs = programs.filter(p => String(p.recipient_id) === String(user.id));
  }
  const accounts = new Map(read('db.json').map(account => [String(account.id), account]));
  const senderFilter = String(req.query.sender || '');
  if (senderFilter && !['admin', 'teacher'].includes(senderFilter)) {
    return res.status(400).json({ error: 'Choose a valid sender type.' });
  }
  const visiblePrograms = programs.filter(program => {
    const senderRole = program.sender_role || accounts.get(String(program.sender_id))?.role;
    return !senderFilter || senderRole === senderFilter;
  });
  res.json({ programs: visiblePrograms.map(({ file_data, ...program }) => {
    const sender = accounts.get(String(program.sender_id));
    const senderRole = program.sender_role || sender?.role || 'admin';
    return {
      ...program,
      sender_role: senderRole,
      sender_name: program.sender_name || sender?.full_name || sender?.username || 'K.SELMA',
      ...(user.role === 'admin' ? {
        recipient_name: accounts.get(String(program.recipient_id))?.full_name ||
          accounts.get(String(program.recipient_id))?.username || String(program.recipient_id)
      } : {})
    };
  }) });
});

app.get('/api/programs/years', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (!['admin', 'teacher'].includes(user.role)) return res.status(403).json({ error: 'Only administrators and teachers can send program messages.' });
  const schoolLevel = user.role === 'teacher' ? user.schoolLevel : String(req.query.level || '');
  if (!SCHOOL_LEVELS.includes(schoolLevel)) return res.status(400).json({ error: 'Choose a valid school level.' });
  res.json({ schoolLevel, years: getProgramYears(schoolLevel) });
});

app.post('/api/programs', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const { recipientId, title, file, fileName } = req.body;
  const recipient = read('db.json').find(account => String(account.id) === String(recipientId) && account.status === 'active');
  const mime = validProgramFile(file);
  if (!recipient || recipient.role !== 'student') return res.status(404).json({ error: 'Active student recipient not found.' });
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) return res.status(400).json({ error: 'Document title must be between 1 and 100 characters.' });
  if (!mime) return res.status(400).json({ error: 'Choose a valid PDF, JPEG, PNG, or WebP file smaller than 8 MB.' });
  if (typeof fileName !== 'string' || !fileName.trim()) return res.status(400).json({ error: 'A document filename is required.' });
  const programs = read('programs.json');
  programs.push({
    id: crypto.randomUUID(),
    recipient_id: recipient.id,
    sender_id: user.id,
    sender_role: user.role,
    sender_name: user.displayName,
    title: title.trim(),
    content: '',
    file_data: file,
    file_name: path.basename(fileName).replace(/[\r\n"]/g, '').slice(0, 180),
    mime,
    created_at: new Date().toISOString()
  });
  write('programs.json', programs);
  res.json({ ok: true });
});

app.post('/api/programs/bulk', (req, res) => {
  const user = getUser(req);
  if (!user || !['admin', 'teacher'].includes(user.role)) return res.status(403).json({ error: 'Only administrators and teachers can send program messages.' });
  const { schoolLevel:requestedLevel, schoolYear, title, content, file, fileName } = req.body;
  const schoolLevel = user.role === 'teacher' ? user.schoolLevel : requestedLevel;
  if (!SCHOOL_LEVELS.includes(schoolLevel)) return res.status(400).json({ error: 'Choose a valid school level.' });
  if (user.role === 'teacher' && requestedLevel && requestedLevel !== user.schoolLevel) {
    return res.status(403).json({ error: 'Teachers can only send to students in their own school level.' });
  }
  if (typeof schoolYear !== 'string' || !schoolYear.trim() || schoolYear.trim().length > 50) {
    return res.status(400).json({ error: 'Choose a valid school year.' });
  }
  const selectedSchoolYear = canonicalProgramYear(schoolLevel, schoolYear);
  if (!selectedSchoolYear) return res.status(400).json({ error: 'Choose a school year that belongs to the selected school level.' });
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) {
    return res.status(400).json({ error: 'Document title must be between 1 and 100 characters.' });
  }
  if (content !== undefined && (typeof content !== 'string' || content.length > 5000)) {
    return res.status(400).json({ error: 'Message text must be 5,000 characters or fewer.' });
  }
  const messageText = typeof content === 'string' ? content.trim() : '';
  const mime = file ? validProgramFile(file) : null;
  if (file && !mime) {
    return res.status(400).json({ error: 'Choose a valid PDF, JPEG, PNG, or WebP file smaller than 8 MB.' });
  }
  if (file && (typeof fileName !== 'string' || !fileName.trim())) {
    return res.status(400).json({ error: 'A filename is required for the attachment.' });
  }
  if (!file && !messageText) {
    return res.status(400).json({ error: 'Write a message or attach a PDF or image.' });
  }
  const recipients = new Map();
  for (const account of read('db.json')) {
    if (account.status === 'active' && account.role === 'student' &&
        account.cycle === schoolLevel &&
        canonicalProgramYear(schoolLevel, account.school_year || account.class_name) === selectedSchoolYear) {
      recipients.set(String(account.id), account);
    }
  }
  if (!recipients.size) return res.status(404).json({ error: 'No active students were found in this school year.' });
  const programs = read('programs.json');
  const createdAt = new Date().toISOString();
  const safeFileName = file ? path.basename(fileName).replace(/[\r\n"]/g, '').slice(0, 180) : null;
  for (const recipient of recipients.values()) {
    programs.push({
      id: crypto.randomUUID(),
      recipient_id: recipient.id,
      sender_id: user.id,
      sender_role: user.role,
      sender_name: user.displayName,
      title: title.trim(),
      content: messageText,
      school_level: schoolLevel,
      school_year: selectedSchoolYear,
      file_data: file || null,
      file_name: file ? safeFileName : null,
      mime: mime || 'text/plain',
      created_at: createdAt
    });
  }
  write('programs.json', programs);
  res.json({ ok: true, recipientCount: recipients.size, schoolLevel, schoolYear: selectedSchoolYear });
});

app.get('/api/programs/:id/file', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  const programs = read('programs.json');
  const program = programs.find(p => p.id === req.params.id);
  if (!program) return res.status(404).json({ error: 'Introuvable' });
  if (user.role !== 'admin' && String(program.recipient_id) !== String(user.id) && String(program.sender_id) !== String(user.id)) return res.status(403).json({ error: 'This document is not assigned to your account.' });
  if (!program.file_data) return res.status(404).json({ error: 'This program message has no file attachment.' });
  const base64Data = program.file_data.split(',')[1];
  const buffer = Buffer.from(base64Data, 'base64');
  res.setHeader('Content-Type', program.mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `inline; filename="${path.basename(program.file_name).replace(/[\r\n"]/g, '')}"`);
  res.send(buffer);
});

app.delete('/api/programs/:id', (req, res) => {
  const user = getUser(req, res);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const programs = read('programs.json');
  const filtered = programs.filter(program => String(program.id) !== String(req.params.id));
  if (filtered.length === programs.length) return res.status(404).json({ error: 'Document not found.' });
  write('programs.json', filtered);
  res.json({ ok: true });
});

// ============ SCHOOL TOOLS ============
app.get('/api/school/calendar', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  const events = read('calendar.json')
    .filter(event => event.level === 'all' || event.level === user.schoolLevel || user.role === 'admin')
    .sort((a, b) => a.date.localeCompare(b.date) || (a.start_time || '').localeCompare(b.start_time || ''));
  res.json({ events });
});

app.post('/api/school/calendar', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (!canManageSchoolTools(user)) return res.status(403).json({ error: 'Only administrators and teachers can manage school events.' });
  const { title, description, date, startTime, endTime, level } = req.body;
  const selectedLevel = level || user.schoolLevel;
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) {
    return res.status(400).json({ error: 'Event title must be between 1 and 100 characters.' });
  }
  if (typeof description !== 'string' || description.length > 1000) {
    return res.status(400).json({ error: 'Event details must be 1000 characters or fewer.' });
  }
  if (!isValidSchoolDate(date)) return res.status(400).json({ error: 'Choose a valid event date.' });
  if (startTime !== undefined && startTime !== '' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
    return res.status(400).json({ error: 'Choose a valid event start time.' });
  }
  if (endTime !== undefined && endTime !== '' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime)) {
    return res.status(400).json({ error: 'Choose a valid event end time.' });
  }
  if (startTime && endTime && endTime <= startTime) {
    return res.status(400).json({ error: 'Event end time must be after its start time.' });
  }
  if (selectedLevel !== 'all' && !SCHOOL_LEVELS.includes(selectedLevel)) {
    return res.status(400).json({ error: 'Choose a valid school level.' });
  }
  if (selectedLevel === 'all' && user.role !== 'admin') {
    return res.status(403).json({ error: 'Only administrators can create school-wide events.' });
  }
  if (user.role === 'teacher' && selectedLevel !== user.schoolLevel) {
    return res.status(403).json({ error: 'Teachers can only manage events for their school level.' });
  }
  const events = read('calendar.json');
  const event = {
    id: crypto.randomUUID(),
    title: title.trim(),
    description: description.trim(),
    date,
    start_time: startTime || '',
    end_time: endTime || '',
    level: selectedLevel,
    created_by: user.id,
    created_at: new Date().toISOString()
  };
  events.push(event);
  write('calendar.json', events);
  res.status(201).json({ ok: true, event });
});

app.delete('/api/school/calendar/:id', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (!canManageSchoolTools(user)) return res.status(403).json({ error: 'Only administrators and teachers can manage school events.' });
  const events = read('calendar.json');
  const event = events.find(item => item.id === req.params.id);
  if (!event) return res.status(404).json({ error: 'School event not found.' });
  if (user.role === 'teacher' && event.level !== user.schoolLevel) {
    return res.status(403).json({ error: 'Teachers can only manage events for their school level.' });
  }
  write('calendar.json', events.filter(item => item.id !== event.id));
  res.json({ ok: true });
});

app.get('/api/school/assignments', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (!['student', 'teacher'].includes(user.role)) return res.status(403).json({ error: 'Assignments are available to teachers and students only.' });
  const assignments = read('assignments.json')
    .filter(item => item.level === 'all' || item.level === user.schoolLevel)
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .map(({ image_data, image_mime, ...assignment }) => ({ ...assignment, has_image: Boolean(image_data && image_mime) }));
  res.json({ assignments });
});

app.get('/api/school/assignments/:id/image', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (!['student', 'teacher'].includes(user.role)) return res.status(403).json({ error: 'Assignments are available to teachers and students only.' });
  const assignment = read('assignments.json').find(item => String(item.id) === String(req.params.id));
  if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
  if (assignment.level !== 'all' && assignment.level !== user.schoolLevel) {
    return res.status(403).json({ error: 'This homework is not available to your school level.' });
  }
  if (!assignment.image_data || !assignment.image_mime) return res.status(404).json({ error: 'Homework image not found.' });
  res.setHeader('Content-Type', assignment.image_mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Disposition', 'inline');
  res.send(Buffer.from(assignment.image_data.split(',')[1], 'base64'));
});

app.post('/api/school/assignments', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (user.role !== 'teacher') return res.status(403).json({ error: 'Only teachers can send image homework.' });
  const { title, description, dueDate, level, image } = req.body;
  const selectedLevel = level || user.schoolLevel;
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) {
    return res.status(400).json({ error: 'Assignment title must be between 1 and 100 characters.' });
  }
  if (typeof description !== 'string' || description.length > 2000) {
    return res.status(400).json({ error: 'Assignment details must be 2000 characters or fewer.' });
  }
  if (!validImageData(image, 8 * 1024 * 1024)) {
    return res.status(400).json({ error: 'Choose a valid JPEG, PNG, or WebP homework image smaller than 8 MB.' });
  }
  if (!isValidSchoolDate(dueDate)) return res.status(400).json({ error: 'Choose a valid due date.' });
  if (selectedLevel !== 'all' && !SCHOOL_LEVELS.includes(selectedLevel)) {
    return res.status(400).json({ error: 'Choose a valid school level.' });
  }
  if (selectedLevel !== user.schoolLevel) {
    return res.status(403).json({ error: 'Teachers can only manage assignments for their school level.' });
  }
  const assignments = read('assignments.json');
  const assignment = {
    id: crypto.randomUUID(),
    title: title.trim(),
    description: description.trim(),
    due_date: dueDate,
    level: selectedLevel,
    image_data: image,
    image_mime: image.slice(5, image.indexOf(';')),
    created_by: user.id,
    created_at: new Date().toISOString()
  };
  assignments.push(assignment);
  write('assignments.json', assignments);
  res.status(201).json({ ok: true, assignment });
});

app.delete('/api/school/assignments/:id', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (user.role !== 'teacher') return res.status(403).json({ error: 'Only teachers can manage homework.' });
  const assignments = read('assignments.json');
  const assignment = assignments.find(item => item.id === req.params.id);
  if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
  if (assignment.level !== user.schoolLevel) {
    return res.status(403).json({ error: 'Teachers can only manage assignments for their school level.' });
  }
  write('assignments.json', assignments.filter(item => item.id !== assignment.id));
  res.json({ ok: true });
});

app.get('/api/school/records', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (user.role !== 'student' && !canManageSchoolTools(user)) {
    return res.status(403).json({ error: 'Your account cannot access school records.' });
  }
  const accounts = read('db.json').filter(account =>
    account.status === 'active' &&
    account.role === 'student' &&
    (user.role === 'admin' || account.cycle === user.schoolLevel)
  );
  const visibleStudentIds = new Set(
    user.role === 'student' ? [String(user.id)] : accounts.map(account => String(account.id))
  );
  const students = user.role === 'student' ? [] : accounts.map(account => ({
    id: account.id,
    username: account.username || account.email.split('@')[0],
    displayName: account.full_name || account.email.split('@')[0],
    className: account.class_name || '',
    schoolLevel: account.cycle || ''
  }));
  const grades = read('grades.json')
    .filter(item => visibleStudentIds.has(String(item.student_id)))
    .sort((a, b) => b.date.localeCompare(a.date));
  const attendance = read('attendance.json')
    .filter(item => visibleStudentIds.has(String(item.student_id)))
    .sort((a, b) => b.date.localeCompare(a.date));
  res.json({ students, grades, attendance });
});

app.post('/api/school/grades', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (!canManageSchoolTools(user)) return res.status(403).json({ error: 'Only administrators and teachers can manage grades.' });
  const { studentId, subject, assessment, score, maximum, date } = req.body;
  const student = read('db.json').find(account => String(account.id) === String(studentId));
  if (!canManageStudentRecord(user, student)) return res.status(404).json({ error: 'Student not found in your school scope.' });
  if (typeof subject !== 'string' || !subject.trim() || subject.trim().length > 60) {
    return res.status(400).json({ error: 'Subject must be between 1 and 60 characters.' });
  }
  if (typeof assessment !== 'string' || !assessment.trim() || assessment.trim().length > 100) {
    return res.status(400).json({ error: 'Assessment name must be between 1 and 100 characters.' });
  }
  if (typeof score !== 'number' || typeof maximum !== 'number' ||
      !Number.isFinite(score) || !Number.isFinite(maximum) ||
      maximum <= 0 || score < 0 || score > maximum) {
    return res.status(400).json({ error: 'Enter a valid score between zero and the maximum score.' });
  }
  if (!isValidSchoolDate(date)) return res.status(400).json({ error: 'Choose a valid assessment date.' });
  const grades = read('grades.json');
  const grade = {
    id: crypto.randomUUID(),
    student_id: student.id,
    subject: subject.trim(),
    assessment: assessment.trim(),
    score,
    maximum,
    date,
    created_by: user.id,
    created_at: new Date().toISOString()
  };
  grades.push(grade);
  write('grades.json', grades);
  res.status(201).json({ ok: true, grade });
});

app.delete('/api/school/grades/:id', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (!canManageSchoolTools(user)) return res.status(403).json({ error: 'Only administrators and teachers can manage grades.' });
  const grades = read('grades.json');
  const grade = grades.find(item => item.id === req.params.id);
  if (!grade) return res.status(404).json({ error: 'Grade not found.' });
  const student = read('db.json').find(account => String(account.id) === String(grade.student_id));
  if (!canManageStudentRecord(user, student)) return res.status(403).json({ error: 'You cannot manage this student record.' });
  write('grades.json', grades.filter(item => item.id !== grade.id));
  res.json({ ok: true });
});

app.post('/api/school/attendance', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (!canManageSchoolTools(user)) return res.status(403).json({ error: 'Only administrators and teachers can manage attendance.' });
  const { studentId, date, status, note } = req.body;
  const student = read('db.json').find(account => String(account.id) === String(studentId));
  if (!canManageStudentRecord(user, student)) return res.status(404).json({ error: 'Student not found in your school scope.' });
  if (!isValidSchoolDate(date)) return res.status(400).json({ error: 'Choose a valid attendance date.' });
  if (!ATTENDANCE_STATUSES.includes(status)) return res.status(400).json({ error: 'Choose a valid attendance status.' });
  if (note !== undefined && (typeof note !== 'string' || note.length > 240)) {
    return res.status(400).json({ error: 'Attendance notes must be 240 characters or fewer.' });
  }
  const attendance = read('attendance.json');
  let record = attendance.find(item =>
    String(item.student_id) === String(student.id) && item.date === date
  );
  if (record) {
    record.status = status;
    record.note = (note || '').trim();
    record.recorded_by = user.id;
    record.updated_at = new Date().toISOString();
  } else {
    record = {
      id: crypto.randomUUID(),
      student_id: student.id,
      date,
      status,
      note: (note || '').trim(),
      recorded_by: user.id,
      created_at: new Date().toISOString()
    };
    attendance.push(record);
  }
  write('attendance.json', attendance);
  res.status(201).json({ ok: true, attendance: record });
});

app.delete('/api/school/attendance/:id', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (!canManageSchoolTools(user)) return res.status(403).json({ error: 'Only administrators and teachers can manage attendance.' });
  const attendance = read('attendance.json');
  const record = attendance.find(item => item.id === req.params.id);
  if (!record) return res.status(404).json({ error: 'Attendance record not found.' });
  const student = read('db.json').find(account => String(account.id) === String(record.student_id));
  if (!canManageStudentRecord(user, student)) return res.status(403).json({ error: 'You cannot manage this student record.' });
  write('attendance.json', attendance.filter(item => item.id !== record.id));
  res.json({ ok: true });
});

// ============ SPA FALLBACK ============
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  console.error('Request failed:', error);
  const status = error.status === 413 ? 413 : 500;
  const message = status === 413 ? 'Request body is too large.' : 'An unexpected server error occurred.';
  res.status(status).json({ error: message });
});

migrateUserIds();
purgeExpiredSocialContent();
const socialContentCleanup = setInterval(purgeExpiredSocialContent, 60 * 1000);
socialContentCleanup.unref();

app.listen(PORT, () => {
  console.log(`\n✅ SCHOOL K. SELMA: http://localhost:${PORT}`);
  console.log('\nConfigure KSELMA_ADMIN_EMAIL and KSELMA_ADMIN_PASSWORD before first startup when no admin exists.\n');
});