const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { after, test } = require('node:test');
const {
  hashPassword,
  verifyAccountPassword,
  verifyPassword
} = require('../auth');

const originalEnvironment = {
  dataDir: process.env.KSELMA_DATA_DIR,
  adminEmail: process.env.KSELMA_ADMIN_EMAIL,
  adminPassword: process.env.KSELMA_ADMIN_PASSWORD
};
const dataDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'kselma-security-test-'));
process.env.KSELMA_DATA_DIR = dataDirectory;
process.env.KSELMA_ADMIN_EMAIL = 'bootstrap-test@example.test';
process.env.KSELMA_ADMIN_PASSWORD = 'A-Secure-Test-Password-928!';
const { read, write } = require('../db');

after(() => {
  fs.rmSync(dataDirectory, { recursive: true, force: true });
  if (originalEnvironment.dataDir === undefined) delete process.env.KSELMA_DATA_DIR;
  else process.env.KSELMA_DATA_DIR = originalEnvironment.dataDir;
  if (originalEnvironment.adminEmail === undefined) delete process.env.KSELMA_ADMIN_EMAIL;
  else process.env.KSELMA_ADMIN_EMAIL = originalEnvironment.adminEmail;
  if (originalEnvironment.adminPassword === undefined) delete process.env.KSELMA_ADMIN_PASSWORD;
  else process.env.KSELMA_ADMIN_PASSWORD = originalEnvironment.adminPassword;
});

test('new passwords are salted, hashed, and verified', async () => {
  const password = 'Another-Strong-Password-852!';
  const encodedHash = await hashPassword(password);

  assert.match(encodedHash, /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
  assert.notEqual(encodedHash, await hashPassword(password));
  assert.equal(await verifyPassword(password, encodedHash), true);
  assert.equal(await verifyPassword('wrong-password', encodedHash), false);
  assert.equal(await verifyPassword(password, 'invalid-hash'), false);
});

test('legacy plaintext passwords remain verifiable for migration', async () => {
  assert.equal(await verifyAccountPassword('Existing-Password-1!', {
    password: 'Existing-Password-1!'
  }), true);
  assert.equal(await verifyAccountPassword('wrong-password', {
    password: 'Existing-Password-1!'
  }), false);
});

test('bootstrap admin is stored as a hash, never as plaintext', async () => {
  const [admin] = read('db.json');

  assert.equal(admin.email, 'bootstrap-test@example.test');
  assert.equal(Object.hasOwn(admin, 'password'), false);
  assert.match(admin.password_hash, /^scrypt\$/);
  assert.equal(await verifyAccountPassword('A-Secure-Test-Password-928!', admin), true);
});

test('atomic writes replace existing JSON data', () => {
  write('grades.json', [{ id: 'first' }]);
  write('grades.json', [{ id: 'second' }]);

  assert.deepEqual(read('grades.json'), [{ id: 'second' }]);
});

test('corrupt JSON is reported without replacing the original data', () => {
  const filePath = path.join(dataDirectory, 'attendance.json');
  const corruptContents = '{invalid json';
  fs.writeFileSync(filePath, corruptContents);

  assert.throws(() => read('attendance.json'), /refusing to replace existing data/i);
  assert.equal(fs.readFileSync(filePath, 'utf8'), corruptContents);
});

test('unexpected JSON shapes are reported without replacing the original data', () => {
  const filePath = path.join(dataDirectory, 'posts.json');
  const unexpectedContents = '{"unexpected":true}';
  fs.writeFileSync(filePath, unexpectedContents);

  assert.throws(() => read('posts.json'), /invalid data/i);
  assert.equal(fs.readFileSync(filePath, 'utf8'), unexpectedContents);
});
