const test = require('node:test');
const assert = require('node:assert/strict');

test('POST /api/ai/parse extracts title and date from natural language', async () => {
  const { onRequestPost } = await import('../functions/api/ai/parse.js');
  const env = {
    AI: { run: async () => ({ response: '{"title":"Dune","date":"2026-11-21"}' }) },
    DEMO_MODE: 'true'
  };
  const res = await onRequestPost({
    request: new Request('https://example.com/api/ai/parse', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'watched Dune last Saturday' })
    }), env
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { title: 'Dune', date: '2026-11-21' });
});

test('POST /api/ai/recommend returns 3 titled picks with reasons', async () => {
  const { onRequestPost } = await import('../functions/api/ai/recommend.js');
  const env = {
    AI: { run: async () => ({ response: '["Blade Runner|sci-fi classic","Arrival|denis villeneuve","Dune|Arrival"]' }) },
    DEMO_MODE: 'true'
  };
  const res = await onRequestPost({
    request: new Request('https://example.com/api/ai/recommend', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ titles: ['Dune', 'Arrival'] })
    }), env
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.length, 3);
  assert.ok(body.every(p => p.title && p.reason));
});
