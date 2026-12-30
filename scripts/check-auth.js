const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { spawnSync } = require('node:child_process');

const base = new URL(process.env.API_BASE_URL || 'http://localhost:3000');
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) {
  throw new Error('Run the acceptance check against the local practice API.');
}

// Pass headers and bodies through stdin so credentials stay out of process arguments.
function call(method, path, expected, { body, authorization } = {}) {
  const config = [
    'url = ' + JSON.stringify(new URL(path, base).href),
    'request = ' + method,
    'header = "Content-Type: application/json"'
  ];
  if (body) config.push('data = ' + JSON.stringify(JSON.stringify(body)));
  if (authorization) config.push('header = ' + JSON.stringify('Authorization: ' + authorization));
  const run = spawnSync(process.platform === 'win32' ? 'curl.exe' : 'curl',
    ['-q', '-i', '-sS', '--max-time', '20', '--noproxy', '*', '-K', '-'],
    { input: config.join('\n'), encoding: 'utf8' });
  if (run.error || run.status !== 0) throw new Error('curl could not reach the practice API');
  const [head, ...rest] = run.stdout.split(/\r?\n\r?\n/);
  const status = Number(head.split(' ')[1]);
  assert.equal(status, expected, method + ' ' + path + ' returned ' + status);
  console.log(method, path, status);
  const raw = rest.join('\n\n').trim();
  if (status === 204) assert.equal(raw, '');
  return raw ? JSON.parse(raw) : null;
}

const email = 'flyrank-' + randomUUID() + '@example.com';
const password = 'Aa1!' + randomBytes(18).toString('hex');
const body = { email, password };
assert.equal(call('GET', '/public/info', 200).message, 'Welcome stranger! This info is public.');
for (const path of ['/auth/signup', '/auth/login']) {
  assert.equal(call('POST', path, 400, { body: { email } }).error, 'Email and password are required');
}
const user = call('POST', '/auth/signup', 201, { body });
assert.equal(user.email, email);
assert.equal(call('POST', '/auth/login', 401, { body: { email, password: password + 'x' } }).error,
  'Invalid login credentials');
const session = call('POST', '/auth/login', 200, { body });
assert.ok(session.access_token && session.refresh_token);
const authorization = 'Bearer ' + session.access_token;
const parts = session.access_token.split('.');
assert.equal(parts.length, 3);
parts[2] = (parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1);
for (const [method, path] of [
  ['GET', '/protected/profile'], ['GET', '/protected/dashboard'], ['POST', '/auth/logout']
]) {
  for (const malformed of [undefined, 'Basic abc', 'Bearer', 'Bearer one two']) {
    assert.equal(call(method, path, 401, { authorization: malformed }).error, 'Access token required');
  }
  assert.equal(call(method, path, 401, { authorization: 'Bearer ' + parts.join('.') }).error,
    'Invalid or expired token');
}
const profile = call('GET', '/protected/profile', 200, { authorization });
assert.deepEqual(Object.keys(profile).sort(), ['created_at', 'email', 'id']);
assert.equal(profile.id, user.id);
assert.equal(profile.email, email);
assert.ok(Number.isFinite(Date.parse(profile.created_at)));
assert.equal(call('GET', '/protected/dashboard', 200, { authorization }).user_id, user.id);
call('POST', '/auth/logout', 204, { authorization });
