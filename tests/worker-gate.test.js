const test = require('node:test');
const assert = require('node:assert/strict');

test('main site serves login page for unauthenticated asset requests', async () => {
  const { default: worker } = await import('../worker.js');
  const env = {
    DEMO_MODE: 'false', APP_PASSWORD: 'secret',
    ASSETS: { fetch: async () => new Response('SECRET_APP_HTML') }
  };
  const res = await worker.fetch(new Request('https://main.example.com/index.html'), env);
  const body = await res.text();
  assert.equal(body.includes('SECRET_APP_HTML'), false, 'app shell must not be served without auth');
  assert.match(body, /login-password/);
});

test('main site serves app assets with valid auth cookie', async () => {
  const { default: worker } = await import('../worker.js');
  const env = {
    DEMO_MODE: 'false', APP_PASSWORD: 'secret',
    ASSETS: { fetch: async () => new Response('SECRET_APP_HTML') }
  };
  const crypto = require('node:crypto');
  const token = crypto.createHash('sha256').update('secret').digest('hex');
  const res = await worker.fetch(new Request('https://main.example.com/index.html', {
    headers: { Cookie: `mn_auth=${token}` }
  }), env);
  assert.equal(await res.text(), 'SECRET_APP_HTML');
});

test('demo site serves app assets without auth', async () => {
  const { default: worker } = await import('../worker.js');
  const env = {
    DEMO_MODE: 'true',
    ASSETS: { fetch: async () => new Response('DEMO_APP_HTML') }
  };
  const res = await worker.fetch(new Request('https://demo.example.com/index.html'), env);
  assert.equal(await res.text(), 'DEMO_APP_HTML');
});
