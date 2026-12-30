const { test, after, before } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const express = require('express');
const { authRoutes } = require('../auth');
const spec = require('../openapi.json');

let server;
let url;
let calls = [];
const user = { id: 'user-a', email: 'a@example.com', created_at: '2026-01-01', private: true };
const auth = {
  getUser: async token => {
    calls.push(['getUser', token]);
    if (token === 'offline') return { data: {}, error: { status: 503 } };
    return { data: { user: token === 'valid' ? user : null }, error: null };
  },
  admin: { signOut: async (...args) => { calls.push(['signOut', ...args]); return { error: null }; } }
};
before(async () => {
  const app = express();
  app.use(express.json(), authRoutes(() => auth));
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port;
});
after(() => new Promise(resolve => server.close(resolve)));

test('public info and invalid credentials input need no provider', async () => {
  assert.equal((await fetch(url + '/public/info')).status, 200);
  for (const path of ['/auth/signup', '/auth/login']) {
    for (const body of [{}, { email: 'a@example.com', password: '  ' }, { password: 'test' }]) {
      const result = await fetch(url + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      });
      assert.equal(result.status, 400);
      assert.ok((await result.json()).error);
    }
  }
});

for (const [method, path] of [
  ['GET', '/protected/profile'], ['GET', '/protected/dashboard'], ['POST', '/auth/logout']
]) {
  test(method + ' ' + path + ' uses the documented verification guard', async () => {
    assert.deepEqual(spec.paths[path][method.toLowerCase()].security, [{ bearerAuth: [] }]);
    for (const header of ['', 'Basic valid', 'Bearer', 'Bearer valid extra', 'Bearer valid,extra']) {
      calls = [];
      const result = await fetch(url + path, { method, headers: { Authorization: header } });
      assert.equal(result.status, 401);
      assert.deepEqual(await result.json(), { error: 'Access token required' });
      assert.deepEqual(calls, []);
    }
    for (const [token, status] of [['invalid', 401], ['offline', 503], ['valid', method === 'POST' ? 204 : 200]]) {
      calls = [];
      const result = await fetch(url + path, { method, headers: { Authorization: 'Bearer ' + token } });
      assert.equal(result.status, status);
      const expected = [['getUser', token]];
      if (status === 204) {
        expected.push(['signOut', 'valid', 'local']);
        assert.equal(await result.text(), '');
      } else if (status === 200 && path === '/protected/profile') {
        assert.deepEqual(await result.json(), { id: user.id, email: user.email, created_at: user.created_at });
      }
      assert.deepEqual(calls, expected);
    }
  });
}
