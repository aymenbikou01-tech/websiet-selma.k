const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { hashPasswordSync } = require('./auth');

const DATA_DIR = process.env.KSELMA_DATA_DIR
  ? path.resolve(process.env.KSELMA_DATA_DIR)
  : path.join(__dirname, 'data');
const DEFAULTS = {
  'db.json': [],
  'codes.json': { codes: [] },
  'announcements.json': [],
  'posts.json': [],
  'stories.json': [],
  'comments.json': [],
  'conversations.json': [],
  'messages.json': [],
  'notifications.json': [],
  'programs.json': [],
  'teacher-files.json': [],
  'calendar.json': [],
  'assignments.json': [],
  'grades.json': [],
  'attendance.json': [],
  'sessions.json': [],
  'presence.json': [],
  'activity.json': []
};

function hasExpectedShape(file, data) {
  const initialData = DEFAULTS[file];
  if (Array.isArray(initialData)) return Array.isArray(data);
  if (!data || Array.isArray(data) || typeof data !== 'object') return false;
  return file !== 'codes.json' || Array.isArray(data.codes);
}

function write(file, data) {
  if (!Object.prototype.hasOwnProperty.call(DEFAULTS, file)) {
    throw new Error(`Unknown data file: ${file}`);
  }
  if (!hasExpectedShape(file, data)) throw new Error(`Invalid data shape for ${file}`);

  const filePath = path.join(DATA_DIR, file);
  const temporaryPath = path.join(DATA_DIR, `.${file}.${process.pid}.${crypto.randomUUID()}.tmp`);
  const serialized = JSON.stringify(data, null, 2);
  if (serialized === undefined) throw new Error(`Could not serialize data for ${file}`);

  try {
    fs.writeFileSync(temporaryPath, serialized, { flag: 'wx' });
    fs.renameSync(temporaryPath, filePath);
  } catch (error) {
    if (fs.existsSync(temporaryPath)) fs.unlinkSync(temporaryPath);
    throw error;
  }
}

fs.mkdirSync(DATA_DIR, { recursive: true });

for (const [file, initialData] of Object.entries(DEFAULTS)) {
  const filePath = path.join(DATA_DIR, file);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).size === 0) {
    write(file, initialData);
  }
}

function read(file) {
  if (!Object.prototype.hasOwnProperty.call(DEFAULTS, file)) {
    throw new Error(`Unknown data file: ${file}`);
  }

  const filePath = path.join(DATA_DIR, file);
  let data;
  try {
    data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch (error) {
    throw new Error(`Could not read ${filePath}; refusing to replace existing data: ${error.message}`);
  }
  if (!hasExpectedShape(file, data)) {
    throw new Error(`Invalid data in ${filePath}; refusing to replace existing data.`);
  }
  return data;
}

function createShortUserId(users) {
  const usedIds = new Set(users.map(user => String(user.id)));
  let id;
  do {
    id = crypto.randomBytes(6).toString('base64').replace(/[^A-Za-z0-9]/g, '').slice(0, 8);
  } while (id.length !== 8 || usedIds.has(id));
  return id;
}

const users = read('db.json');
if (!users.some(user => user.role === 'admin')) {
  const email = process.env.KSELMA_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.KSELMA_ADMIN_PASSWORD;
  if (email || password) {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== 'string' || password.length < 12 || password.length > 128) {
      throw new Error('Set a valid KSELMA_ADMIN_EMAIL and a 12–128 character KSELMA_ADMIN_PASSWORD to bootstrap the first admin.');
    }
    if (users.some(user =>
      user.email?.toLowerCase() === email ||
      String(user.username || '').toLowerCase() === 'admin'
    )) {
      throw new Error('The configured bootstrap admin email or username is already in use.');
    }
    users.push({
      id: createShortUserId(users),
      full_name: 'Administrateur',
      email,
      password_hash: hashPasswordSync(password),
      username: 'admin',
      role: 'admin',
      cycle: null,
      status: 'active',
      created_at: new Date().toISOString()
    });
    write('db.json', users);
  } else {
    console.warn('No administrator account exists. Configure KSELMA_ADMIN_EMAIL and KSELMA_ADMIN_PASSWORD before first startup.');
  }
}

module.exports = { read, write, DATA_DIR };
