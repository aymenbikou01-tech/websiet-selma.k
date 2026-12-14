const assert = require('node:assert/strict');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { after, test } = require('node:test');

async function getAvailablePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => {
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', resolve);
  });
  const { port } = listener.address();
  await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
  return port;
}

test('server protects community data and migrates legacy credentials on login', async t => {
  const workspace = path.join(__dirname, '..');
  const testDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'kselma-server-test-'));
  const dataDirectory = path.join(testDirectory, 'data');
  fs.mkdirSync(dataDirectory);
  const legacyPassword = 'Legacy-Smoke-Password-123!';
  fs.writeFileSync(path.join(dataDirectory, 'db.json'), JSON.stringify([{
    id: 'legacy01',
    full_name: 'Smoke Admin',
    email: 'smoke@example.test',
    password: legacyPassword,
    username: 'smoke',
    role: 'admin',
    status: 'active'
  }]));
  const port = await getAvailablePort();
  const child = spawn(process.execPath, ['server.js'], {
    cwd: workspace,
    env: {
      ...process.env,
      KSELMA_DATA_DIR: dataDirectory,
      KSELMA_ADMIN_EMAIL: '',
      KSELMA_ADMIN_PASSWORD: '',
      PORT: String(port)
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let output = '';
  child.stdout.on('data', chunk => { output += chunk; });
  child.stderr.on('data', chunk => { output += chunk; });
  t.after(async () => {
    if (child.exitCode === null) {
      child.kill();
      await new Promise(resolve => {
        child.once('exit', resolve);
        setTimeout(resolve, 2000);
      });
    }
    fs.rmSync(testDirectory, { recursive: true, force: true });
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let attempt = 0; attempt < 40 && !ready; attempt += 1) {
    if (child.exitCode !== null) break;
    try {
      const response = await fetch(`${baseUrl}/api/session`, { signal: AbortSignal.timeout(500) });
      ready = response.status === 200;
    } catch {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  assert.equal(ready, true, `Server failed to start: ${output}`);

  for (const route of ['/api/announcements', '/api/feed', '/api/explore', '/api/profiles/legacy01']) {
    const response = await fetch(`${baseUrl}${route}`);
    assert.equal(response.status, 401, `${route} should require authentication`);
  }

  const loginResponse = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'smoke@example.test', password: legacyPassword })
  });
  assert.equal(loginResponse.status, 200);
  const login = await loginResponse.json();
  assert.equal(login.user.role, 'admin');
  assert.equal(Object.hasOwn(login.user, 'password'), false);

  const storedUser = JSON.parse(fs.readFileSync(path.join(dataDirectory, 'db.json'), 'utf8'))[0];
  assert.equal(Object.hasOwn(storedUser, 'password'), false);
  assert.match(storedUser.password_hash, /^scrypt\$/);
  const cookie = loginResponse.headers.get('set-cookie')?.split(';')[0];
  assert.match(cookie || '', /^sks_session=/);

  const feedResponse = await fetch(`${baseUrl}/api/feed`, { headers: { cookie } });
  assert.equal(feedResponse.status, 200);
  assert.equal(feedResponse.headers.get('x-content-type-options'), 'nosniff');
  const sessionsPath = path.join(dataDirectory, 'sessions.json');
  const [session] = JSON.parse(fs.readFileSync(sessionsPath, 'utf8'));
  const expiration = Date.parse(session.expires_at);
  assert.ok(expiration > Date.now());
  assert.ok(expiration <= Date.now() + 30 * 24 * 60 * 60 * 1000);
  fs.writeFileSync(sessionsPath, JSON.stringify([{ ...session, expires_at: new Date(0).toISOString() }]));
  const expiredFeed = await fetch(`${baseUrl}/api/feed`, { headers: { cookie } });
  assert.equal(expiredFeed.status, 401);
  assert.deepEqual(JSON.parse(fs.readFileSync(sessionsPath, 'utf8')), []);

  const invalidLogin = JSON.stringify({ email: 'smoke@example.test', password: 'wrong-password' });
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const response = await fetch(`${baseUrl}/api/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: invalidLogin
    });
    assert.equal(response.status, 401);
  }
  const rateLimitedLogin = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: invalidLogin
  });
  assert.equal(rateLimitedLogin.status, 429);

  const removedExport = await fetch(`${baseUrl}/ADATAUSBES/data.txt`);
  const removedExportBody = await removedExport.text();
  assert.equal(removedExportBody.includes(legacyPassword), false);
  assert.equal(removedExportBody.includes('=== USERS ==='), false);
});
