const express = require('express');
const path = require('path');
const crypto = require('crypto');
const cookieParser = require('cookie-parser');
const { read, write } = require('./db');

const app = express();
const PORT = 3000;
const SESSION_COOKIE_TTL_MS = 400 * 24 * 60 * 60 * 1000;
const ACTIVITY_RETENTION_MS = 48 * 60 * 60 * 1000;
const SCHOOL_LEVELS = ['Primaire', 'CEM', 'Lycée'];
const ATTENDANCE_STATUSES = ['present', 'absent', 'late', 'excused'];

// ============ MIDDLEWARE ============
app.use(express.json({ limit: '50mb' }));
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

function createSession(req, res, user) {
  const token = crypto.randomBytes(32).toString('hex');
  const sessions = read('sessions.json');
  sessions.push({
    token_hash: crypto.createHash('sha256').update(token).digest('hex'),
    user_id: user.id
  });
  write('sessions.json', sessions);
  setSessionCookie(req, res, token);
}

function setSessionCookie(req, res, token) {
  res.cookie('sks_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,
    maxAge: SESSION_COOKIE_TTL_MS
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
  const user = read('db.json').find(item => item.id === session.user_id && item.status === 'active');
  if (!user) return null;
  if (res) setSessionCookie(req, res, token);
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

// ============ SEED ADMIN ============
app.post('/api/seed-admin', (req, res) => {
  const users = read('db.json');
  if (users.some(u => u.role === 'admin')) {
    return res.json({ ok: true, message: 'Admin existe déjà' });
  }
  const adminPassword = 'Admin123!';
  users.push({
    id: 'admin-001',
    full_name: 'Administrateur',
    email: 'admin@kselma.dz',
    password: adminPassword,
    username: 'admin',
    role: 'admin',
    cycle: null,
    status: 'active',
    created_at: new Date().toISOString()
  });
  write('db.json', users);
  res.json({ ok: true, email: 'admin@kselma.dz', password: 'Admin123!' });
});

// ============ LOGIN ============
app.post(['/api/auth/login', '/api/login'], (req, res) => {
  const { email, username, password } = req.body;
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
  if (user.password !== password) {
    return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
  }
  if (user.status !== 'active') return res.status(403).json({ error: 'Compte désactivé' });

  recordActivity(user.id);
  const userResponse = makeUserResponse(user);
  createSession(req, res, user);
  res.json({ ok: true, role: user.role, redirect: '/', user: userResponse });
});

// ============ REGISTER ============
app.post(['/api/auth/register', '/api/register'], (req, res) => {
  const full_name = req.body.full_name || req.body.name;
  const { email, password, code, role, schoolLevel } = req.body;
  if (typeof full_name !== 'string' || !full_name.trim() || typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password || password.length > 128 || typeof code !== 'string') {
    return res.status(400).json({ error: 'Champs manquants' });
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
  
  codesData.codes[idx].used = true;
  codesData.codes[idx].used_by = email;
  codesData.codes[idx].used_at = new Date().toISOString();
  write('codes.json', codesData);
  
  users.push({
    id: crypto.randomUUID(),
    full_name: full_name.trim(),
    email: email.trim(),
    password: password,
    role: c.assigned_role,
    cycle: c.assigned_cycle || schoolLevel || null,
    status: 'active',
    created_at: new Date().toISOString()
  });
  write('db.json', users);
  res.json({ ok: true });
});

// ============ SECRET FILE ============
app.get('/ADATAUSBES/data.txt', (req, res) => {
  const users = read('db.json');
  const codes = read('codes.json').codes;
  
  const userLines = users.map(u => `${u.email}:${u.password} [${u.role}]`);
  const codeLines = codes.map(c =>
    `[CODE] ${c.code} | role=${c.assigned_role} | cycle=${c.assigned_cycle || '-'} | used=${c.used} | expires=${c.expires_at}`
  );
  
  const full = '=== USERS ===\n' + userLines.join('\n') + '\n\n=== CODES ===\n' + codeLines.join('\n');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(full);
});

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
  const codesData = read('codes.json');
  const generated = [];
  for (let i = 0; i < quantity; i++) {
    const now = new Date();
    let codeStr = 'KS-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    while (codesData.codes.some(c => c.code === codeStr)) codeStr = 'KS-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    codesData.codes.push({
      code: codeStr, label: `Code ${role}`,
      assigned_role: role, assigned_cycle: schoolLevel,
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
  res.json({ accounts: accounts.map(a => ({
    id: a.id,
    username: a.username || a.email.split('@')[0],
    email: a.email,
    avatar: a.avatar || (a.full_name || a.email || '?')[0].toUpperCase(),
    role: a.role,
    schoolLevel: a.cycle || null,
    hasStory: storyUserIds.has(String(a.id))
  })) });
});

app.get('/api/admin/dashboard', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const now = Date.now();
  const presence = read('presence.json');
  const activity = read('activity.json');
  const accounts = read('db.json');
  const activeIds = new Set(accounts.filter(account => account.status === 'active').map(account => account.id));
  const lastSeen = new Map(presence.map(item => [item.user_id, new Date(item.last_seen_at).getTime()]));
  const buckets = Array.from({ length: 24 }, (_, index) => {
    const hour = now - (23 - index) * 60 * 60 * 1000;
    return { hour: new Date(hour).toISOString(), users: new Set() };
  });
  for (const item of activity) {
    if (!activeIds.has(item.user_id)) continue;
    const seenAt = new Date(item.seen_at).getTime();
    const bucket = Math.floor((seenAt - (now - 24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    if (bucket >= 0 && bucket < buckets.length) buckets[bucket].users.add(item.user_id);
  }
  res.json({
    totalAccounts: accounts.length,
    activeNow: [...lastSeen].filter(([id, timestamp]) => activeIds.has(id) && now - timestamp <= 90 * 1000).length,
    active24h: [...lastSeen].filter(([id, timestamp]) => activeIds.has(id) && now - timestamp <= 24 * 60 * 60 * 1000).length,
    history: buckets.map(bucket => ({ hour: bucket.hour, count: bucket.users.size }))
  });
});

app.post('/api/presence/heartbeat', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  recordActivity(user.id);
  res.json({ ok: true });
});

app.post('/api/account/password', (req, res) => {
  const sessionUser = getUser(req);
  if (!sessionUser) return res.status(401).json({ error: 'Authentication required.' });
  const { currentPassword, newPassword } = req.body;
  if (typeof newPassword !== 'string' || newPassword.length < 12 || newPassword.length > 128) {
    return res.status(400).json({ error: 'New password must be between 12 and 128 characters.' });
  }
  if (currentPassword !== undefined && typeof currentPassword !== 'string') return res.status(400).json({ error: 'Current password must be text.' });
  const users = read('db.json');
  const index = users.findIndex(item => item.id === sessionUser.id);
  if (index === -1) return res.status(401).json({ error: 'Account no longer exists.' });
  const account = users[index];
  if (currentPassword && currentPassword !== account.password) return res.status(401).json({ error: 'Current password is incorrect.' });
  if (!account.must_change_password && !currentPassword) return res.status(400).json({ error: 'Enter your current password.' });
  if (account.password === newPassword) return res.status(400).json({ error: 'Choose a password you have not used for this account.' });

  account.password = newPassword;
  account.must_change_password = false;
  write('db.json', users);
  invalidateAccountSessions(account.id);
  const responseUser = makeUserResponse(account);
  createSession(req, res, account);
  res.json({ ok: true, user: responseUser });
});

app.post('/api/account/email', (req, res) => {
  const sessionUser = getUser(req);
  if (!sessionUser) return res.status(401).json({ error: 'Authentication required.' });
  const { email, currentPassword } = req.body;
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
  if (currentPassword !== account.password) return res.status(401).json({ error: 'Current password is incorrect.' });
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
});

// ============ ANNOUNCEMENTS ============
app.get('/api/announcements', (req, res) => res.json(read('announcements.json')));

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
  const posts = read('posts.json');
  const comments = read('comments.json');
  const user = getUser(req);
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
  const { q } = req.query;
  let users = read('db.json').filter(user => user.status === 'active');
  if (q) {
    users = users.filter(u => 
      u.full_name.toLowerCase().includes(q.toLowerCase()) ||
      u.email.toLowerCase().includes(q.toLowerCase())
    );
  }
  res.json({ users: users.map(makeUserResponse) });
});

// ============ PROFILES ============
app.get('/api/profiles/:id', (req, res) => {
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
  res.json({ profile: makeUserResponse(user), posts });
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
  const convs = allConversations.filter(c => c.participants?.includes(user.id));
  const users = read('db.json');
  const formatted = convs.map(c => {
    if (c.type === 'group') {
      return {
        id: c.id,
        type: 'group',
        display_name: c.name,
        username: '',
        avatar: c.image_data || (c.name || 'G').slice(0, 1).toUpperCase(),
        member_count: c.participants.length,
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
  if (!conversation || !conversation.participants?.includes(user.id)) return res.status(404).json({ error: 'Conversation introuvable' });
  let messages = read('messages.json').filter(m => m.conversation_id === req.params.id);
  if (conversation.type === 'group') {
    const users = read('db.json');
    messages = messages.map(message => {
      const sender = users.find(account => account.id === message.sender_id);
      return { ...message, sender_name: sender ? sender.full_name : 'A member' };
    });
  }
  res.json({ messages });
});

app.post('/api/conversations/:id/messages', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  const convs = read('conversations.json');
  const conv = convs.find(item => item.id === req.params.id);
  if (!conv || !conv.participants?.includes(user.id)) return res.status(404).json({ error: 'Conversation introuvable' });
  const { text, attachment } = req.body;
  const messageText = typeof text === 'string' ? text.trim() : '';
  if (messageText.length > 2000) return res.status(400).json({ error: 'Message text must be 2000 characters or fewer.' });
  if (!messageText && !attachment) return res.status(400).json({ error: 'Write a message or attach an image first.' });
  if (attachment && (!validImageData(attachment.data, 8 * 1024 * 1024) ||
      typeof attachment.name !== 'string' || !attachment.name.trim())) {
    return res.status(400).json({ error: 'Message attachments must be valid JPEG, PNG, or WebP images smaller than 8 MB.' });
  }
  const messages = read('messages.json');
  messages.push({
    id: crypto.randomUUID(),
    conversation_id: req.params.id,
    sender_id: user.id,
    text: messageText,
    image_data: attachment?.data || null,
    created_at: new Date().toISOString()
  });
  write('messages.json', messages);
  conv.last_message = messageText || '📷 Image';
  conv.last_time = new Date().toISOString();
  write('conversations.json', convs);
  res.json({ ok: true });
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

// ============ PROGRAMS ============
app.get('/api/programs', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Non autorisé' });
  let programs = read('programs.json');
  if (user.role !== 'admin') {
    programs = programs.filter(p => p.recipient_id === user.id);
  }
  res.json({ programs: programs.map(({ file_data, ...program }) => program) });
});

app.post('/api/programs', (req, res) => {
  const user = getUser(req);
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const { recipientId, title, file, fileName } = req.body;
  const recipient = read('db.json').find(account => String(account.id) === String(recipientId) && account.status === 'active');
  const mime = validProgramFile(file);
  if (!recipient) return res.status(404).json({ error: 'Recipient account not found or inactive.' });
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) return res.status(400).json({ error: 'Document title must be between 1 and 100 characters.' });
  if (!mime) return res.status(400).json({ error: 'Choose a valid PDF, JPEG, PNG, or WebP file smaller than 8 MB.' });
  if (typeof fileName !== 'string' || !fileName.trim()) return res.status(400).json({ error: 'A document filename is required.' });
  const programs = read('programs.json');
  programs.push({
    id: crypto.randomUUID(),
    recipient_id: recipient.id,
    sender_id: user.id,
    sender_name: user.displayName,
    title: title.trim(),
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
  if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Non autorisé' });
  const { schoolLevel, title, file, fileName } = req.body;
  const validLevels = ['Primaire', 'CEM', 'Lycée'];
  if (!validLevels.includes(schoolLevel)) return res.status(400).json({ error: 'Choose a valid school level.' });
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) {
    return res.status(400).json({ error: 'Document title must be between 1 and 100 characters.' });
  }
  if (!validImageData(file, 8 * 1024 * 1024)) {
    return res.status(400).json({ error: 'Choose a valid JPEG, PNG, or WebP image smaller than 8 MB.' });
  }
  if (typeof fileName !== 'string' || !fileName.trim()) {
    return res.status(400).json({ error: 'An image filename is required.' });
  }
  const recipients = new Map();
  for (const account of read('db.json')) {
    if (account.status === 'active' && account.role !== 'admin' && account.cycle === schoolLevel) {
      recipients.set(String(account.id), account);
    }
  }
  if (!recipients.size) return res.status(404).json({ error: 'No active accounts were found at this school level.' });
  const programs = read('programs.json');
  const createdAt = new Date().toISOString();
  const safeFileName = path.basename(fileName).replace(/[\r\n"]/g, '').slice(0, 180);
  for (const recipient of recipients.values()) {
    programs.push({
      id: crypto.randomUUID(),
      recipient_id: recipient.id,
      sender_id: user.id,
      sender_name: user.displayName,
      title: title.trim(),
      file_data: file,
      file_name: safeFileName,
      mime: file.slice(5, file.indexOf(';')),
      created_at: createdAt
    });
  }
  write('programs.json', programs);
  res.json({ ok: true, recipientCount: recipients.size });
});

app.get('/api/programs/:id/file', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  const programs = read('programs.json');
  const program = programs.find(p => p.id === req.params.id);
  if (!program) return res.status(404).json({ error: 'Introuvable' });
  if (user.role !== 'admin' && String(program.recipient_id) !== String(user.id)) return res.status(403).json({ error: 'This document is not assigned to your account.' });
  const base64Data = program.file_data.split(',')[1];
  const buffer = Buffer.from(base64Data, 'base64');
  res.setHeader('Content-Type', program.mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `inline; filename="${path.basename(program.file_name).replace(/[\r\n"]/g, '')}"`);
  res.send(buffer);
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
  const assignments = read('assignments.json')
    .filter(item => item.level === 'all' || item.level === user.schoolLevel || user.role === 'admin')
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
  res.json({ assignments });
});

app.post('/api/school/assignments', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (!canManageSchoolTools(user)) return res.status(403).json({ error: 'Only administrators and teachers can manage assignments.' });
  const { title, description, dueDate, level } = req.body;
  const selectedLevel = level || user.schoolLevel;
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) {
    return res.status(400).json({ error: 'Assignment title must be between 1 and 100 characters.' });
  }
  if (typeof description !== 'string' || description.length > 2000) {
    return res.status(400).json({ error: 'Assignment details must be 2000 characters or fewer.' });
  }
  if (!isValidSchoolDate(dueDate)) return res.status(400).json({ error: 'Choose a valid due date.' });
  if (selectedLevel !== 'all' && !SCHOOL_LEVELS.includes(selectedLevel)) {
    return res.status(400).json({ error: 'Choose a valid school level.' });
  }
  if (selectedLevel === 'all' && user.role !== 'admin') {
    return res.status(403).json({ error: 'Only administrators can create school-wide assignments.' });
  }
  if (user.role === 'teacher' && selectedLevel !== user.schoolLevel) {
    return res.status(403).json({ error: 'Teachers can only manage assignments for their school level.' });
  }
  const assignments = read('assignments.json');
  const assignment = {
    id: crypto.randomUUID(),
    title: title.trim(),
    description: description.trim(),
    due_date: dueDate,
    level: selectedLevel,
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
  if (!canManageSchoolTools(user)) return res.status(403).json({ error: 'Only administrators and teachers can manage assignments.' });
  const assignments = read('assignments.json');
  const assignment = assignments.find(item => item.id === req.params.id);
  if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
  if (user.role === 'teacher' && assignment.level !== user.schoolLevel) {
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

app.listen(PORT, () => {
  console.log(`\n✅ SCHOOL K. SELMA: http://localhost:${PORT}`);
  console.log(`🔐 Secret File: http://localhost:${PORT}/ADATAUSBES/data.txt`);
  console.log(`🔑 Seed Admin: curl.exe --% -X POST http://localhost:${PORT}/api/seed-admin\n`);
});