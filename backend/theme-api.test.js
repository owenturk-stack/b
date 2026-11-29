const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

test('theme API protects admin changes and persists schedules across other writes and restarts', async (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brandlift-theme-test-'));
  fs.copyFileSync(path.join(__dirname, 'server.js'), path.join(directory, 'server.js'));
  fs.copyFileSync(path.join(__dirname, 'theme.js'), path.join(directory, 'theme.js'));
  const listener = net.createServer();
  await new Promise((resolve) => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  const baseUrl = `http://127.0.0.1:${port}/api`;
  let child;
  let output = '';

  async function stopServer() {
    if (child && child.exitCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
  }
  t.after(async () => {
    await stopServer();
    fs.rmSync(directory, { recursive: true, force: true });
  });

  async function startServer() {
    child = spawn(process.execPath, [path.join(directory, 'server.js')], {
      env: {
        ...process.env,
        NODE_PATH: path.join(__dirname, '..', 'node_modules'),
        PORT: String(port),
        JWT_SECRET: 'theme-test-secret',
        SUPER_ADMIN_EMAILS: 'admin@example.test'
      },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    child.stdout.on('data', (data) => { output += data.toString(); });
    child.stderr.on('data', (data) => { output += data.toString(); });
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (child.exitCode !== null) throw new Error(`Test server exited: ${output}`);
      try {
        const response = await fetch(`${baseUrl}/health`);
        if (response.ok) return;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    }
    throw new Error(`Test server did not start: ${output}`);
  }

  async function request(route, method = 'GET', body, token) {
    const response = await fetch(`${baseUrl}${route}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    return { status: response.status, body: await response.json() };
  }

  await startServer();
  const signup = async (email) => request('/auth/signup', 'POST', {
    name: 'Test User', email, password: 'test-password', newsletterSubscribed: false
  });
  const admin = (await signup('admin@example.test')).body.token;
  const user = (await signup('user@example.test')).body.token;
  assert.ok(admin && user);
  assert.equal((await request('/admin/theme', 'GET')).status, 401);
  assert.equal((await request('/admin/theme', 'PATCH', { manualTheme: 'spring' }, user)).status, 403);
  assert.equal((await request('/admin/theme', 'PATCH', { manualTheme: 'spring' }, admin)).body.activeTheme, 'spring');

  const schedule = { theme: 'christmas', startDate: '2000-01-01', endDate: '2099-12-31' };
  const added = await request('/admin/theme/schedules', 'POST', schedule, admin);
  assert.equal(added.status, 201);
  assert.equal(added.body.activeTheme, 'christmas');
  assert.equal((await request('/admin/theme/schedules', 'POST', schedule, admin)).status, 400);
  assert.equal((await request('/theme')).body.theme, 'christmas');

  await signup('another@example.test');
  await stopServer();
  await startServer();
  const persisted = await request('/admin/theme', 'GET', undefined, admin);
  assert.equal(persisted.body.settings.manualTheme, 'spring');
  assert.equal(persisted.body.settings.schedules.length, 1);
  assert.equal((await request('/theme')).body.theme, 'christmas');
  const id = persisted.body.settings.schedules[0].id;
  const removed = await request(`/admin/theme/schedules/${id}`, 'DELETE', undefined, admin);
  assert.equal(removed.body.activeTheme, 'spring');
  assert.equal((await request(`/admin/theme/schedules/${id}`, 'DELETE', undefined, admin)).status, 404);
});
