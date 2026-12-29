const test = require('node:test');
const assert = require('node:assert/strict');

test('POST /api/auth sets auth cookie for correct password', async () => {
  const { onRequestPost } = await import('../functions/api/auth.js');
  const res = await onRequestPost({
    request: new Request('https://main.example.com/api/auth', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: 'secret' })
    }),
    env: { APP_PASSWORD: 'secret', DEMO_MODE: 'false' }
  });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('set-cookie') || '', /mn_auth=/);
});

test('POST /api/auth rejects wrong password', async () => {
  const { onRequestPost } = await import('../functions/api/auth.js');
  const res = await onRequestPost({
    request: new Request('https://main.example.com/api/auth', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: 'nope' })
    }),
    env: { APP_PASSWORD: 'secret', DEMO_MODE: 'false' }
  });
  assert.equal(res.status, 401);
});
