// End-to-end API check against a running server: npm run smoke
// Set ADMIN_EMAIL / ADMIN_PASSWORD (after seeding) to also test admin access.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const assert = require('assert/strict');

const BASE = process.env.API_URL || `http://localhost:${process.env.PORT || 5000}/api/v1`;
let passed = 0;

async function call(method, url, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + url, { method, headers, body: form || (body && JSON.stringify(body)) });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers };
}
function check(name, actual, expected) {
  assert.equal(actual, expected, `${name}: expected ${expected}, got ${actual}`);
  passed += 1;
  console.log(`ok - ${name}`);
}
const fileForm = (bytes, type, name) => {
  const form = new FormData();
  form.append('file', new Blob([bytes], { type }), name);
  return form;
};

(async () => {
  const email = `smoke${Date.now()}@example.com`;
  const password = 'smoke-test-password';
  const signup = await call('POST', '/auth/signup', { body: { name: 'Smoke Test', email, password, role: 'admin' } });
  check('signup returns 201', signup.status, 201);
  check('signup cannot self-assign admin', signup.data.user.role, 'member');
  check('no password data in response', /password/i.test(JSON.stringify(signup.data)), false);
  check('cookie is HttpOnly', /HttpOnly/i.test(signup.headers.get('set-cookie')), true);
  const token = signup.data.token;
  check('duplicate email returns 409', (await call('POST', '/auth/signup', { body: { name: 'Again', email, password } })).status, 409);
  const bad = await call('POST', '/auth/login', { body: { email, password: 'wrong-password' } });
  check('bad login returns 401', bad.status, 401);
  check('bad login message', bad.data.message, 'Invalid email or password');
  check('login returns 200', (await call('POST', '/auth/login', { body: { email, password } })).status, 200);
  check('me returns 200', (await call('GET', '/auth/me', { token })).status, 200);
  check('tasks need auth', (await call('GET', '/tasks')).status, 401);
  check('member gets 403 on admin API', (await call('GET', '/admin/users', { token })).status, 403);

  check('short title returns 400', (await call('POST', '/tasks', { token, body: { title: 'ab' } })).status, 400);
  check('long title returns 400', (await call('POST', '/tasks', { token, body: { title: 'a'.repeat(121) } })).status, 400);
  const created = await call('POST', '/tasks', {
    token,
    body: { title: 'Smoke task', description: 'Check the zebra pipeline.', priority: 'high', dueDate: '2026-12-05' },
  });
  check('create returns 201', created.status, 201);
  const id = created.data.task.id;
  check('update returns 200', (await call('PATCH', `/tasks/${id}`, { token, body: { status: 'doing' } })).status, 200);
  const filtered = await call('GET', '/tasks?status=doing&priority=high', { token });
  check('filters find the task', filtered.data.tasks.some((t) => t.id === id), true);
  check('unknown id returns 404', (await call('GET', '/tasks/000000000000000000000000', { token })).status, 404);

  const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(64)]);
  const upload = await call('POST', `/tasks/${id}/attachments`, { token, form: fileForm(png, 'image/png', 'report.png') });
  check('PNG upload returns 201', upload.status, 201);
  const fileId = upload.data.task.attachments[0].id;
  check('download returns 200', (await call('GET', `/tasks/${id}/attachments/${fileId}`, { token })).status, 200);
  check('text file rejected', (await call('POST', `/tasks/${id}/attachments`, { token, form: fileForm('hi', 'text/plain', 'a.txt') })).status, 400);
  check('fake PNG rejected', (await call('POST', `/tasks/${id}/attachments`, { token, form: fileForm('hi', 'image/png', 'a.png') })).status, 400);
  const big = Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024)]);
  check('file over 5 MB rejected', (await call('POST', `/tasks/${id}/attachments`, { token, form: fileForm(big, 'image/png', 'big.png') })).status, 400);
  const removed = await call('DELETE', `/tasks/${id}/attachments/${fileId}`, { token });
  check('attachment removed', removed.data.task.attachments.length, 0);

  check('summary returns 200', (await call('POST', `/tasks/${id}/summary`, { token })).status, 200);
  const asked = await call('POST', `/tasks/${id}/ask`, { token, body: { question: 'zebra pipeline?' } });
  check('answer cites a source', asked.data.sources.length > 0, true);
  check('activity returns 200', (await call('GET', '/activity', { token })).status, 200);
  check('delete returns 200', (await call('DELETE', `/tasks/${id}`, { token })).status, 200);
  check('deleted task returns 404', (await call('GET', `/tasks/${id}`, { token })).status, 404);

  if (process.env.ADMIN_PASSWORD) {
    const admin = await call('POST', '/auth/login', {
      body: { email: process.env.ADMIN_EMAIL || 'admin@pulseworks.dev', password: process.env.ADMIN_PASSWORD },
    });
    const users = await call('GET', '/admin/users?page=1&limit=1', { token: admin.data.token });
    check('admin lists users', users.status, 200);
    check('admin list is paginated', users.data.users.length, 1);
  }
  check('logout returns 200', (await call('POST', '/auth/logout', { token })).status, 200);
  check('old token rejected after logout', (await call('GET', '/auth/me', { token })).status, 401);
  console.log(`\n${passed} checks passed`);
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
