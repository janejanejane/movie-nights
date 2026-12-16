const test = require('node:test');
const assert = require('node:assert/strict');

test('GET /api/movie returns title/poster from OMDb using server key', async () => {
  const { onRequestGet } = await import('../functions/api/movie.js');
  const calls = [];
  const res = await onRequestGet({
    request: new Request('https://example.com/api/movie?title=inception'),
    env: { OMDB_API_KEY: 'SECRET' },
    fetch: async (url) => {
      calls.push(String(url));
      return new Response(JSON.stringify({ Response: 'True', Title: 'Inception', Poster: 'http://img/inception.jpg' }));
    }
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { title: 'Inception', poster: 'http://img/inception.jpg', found: true });
  assert.equal(calls.length, 1);
  assert.ok(calls[0].startsWith('https://www.omdbapi.com/?'));
  assert.ok(calls[0].includes('apikey=SECRET'));
  assert.ok(calls[0].includes('t=inception'));
  assert.ok(!calls[0].includes('example.com'));
});
