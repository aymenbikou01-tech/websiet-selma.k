const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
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
  'calendar.json': [],
  'assignments.json': [],
  'grades.json': [],
  'attendance.json': [],
  'sessions.json': [],
  'presence.json': [],
  'activity.json': []
};

fs.mkdirSync(DATA_DIR, { recursive: true });

for (const [file, initialData] of Object.entries(DEFAULTS)) {
  const filePath = path.join(DATA_DIR, file);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).size === 0) {
    fs.writeFileSync(filePath, JSON.stringify(initialData, null, 2));
  }
}

function read(file) {
  const filePath = path.join(DATA_DIR, file);
  let data;

  try {
    data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    data = null;
  }

  const initialData = DEFAULTS[file];
  const isValidArray = Array.isArray(initialData) && Array.isArray(data);
  const isValidCodes = file === 'codes.json' &&
    data && !Array.isArray(data) && typeof data === 'object' &&
    Array.isArray(data.codes);
  const isValidObject = initialData && !Array.isArray(initialData) &&
    data && !Array.isArray(data) && typeof data === 'object';

  if (!isValidArray && !isValidCodes && !isValidObject) {
    fs.writeFileSync(filePath, JSON.stringify(initialData, null, 2));
    return initialData;
  }

  return data;
}

function write(file, data) {
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2));
}

const users = read('db.json');
if (!users.some(user => user.email.toLowerCase() === 'admin@gmail.com')) {
  users.push({
    id: 'admin-001',
    full_name: 'Administrateur',
    email: 'admin@gmail.com',
    password: 'admin123',
    username: 'admin',
    role: 'admin',
    cycle: null,
    status: 'active',
    created_at: new Date().toISOString()
  });
  write('db.json', users);
}

module.exports = { read, write };
