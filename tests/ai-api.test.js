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

test('POST /api/ai/parse handles plain English and fenced JSON with movie key', async () => {
  const { onRequestPost } = await import('../functions/api/ai/parse.js');
  const logs = [];
  const origLog = console.log;
  console.log = (...args) => logs.push(args.join(' '));
  try {
    const env = {
      AI: { run: async () => ({ response: '```json\n{"movie":"Bambi","date":"2026-10-07"}\n```' }) },
      DEMO_MODE: 'true'
    };
    const res = await onRequestPost({
      request: new Request('https://example.com/api/ai/parse', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: '  watched   bambi   on October 7th  ' })
      }), env
    });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { title: 'Bambi', date: '2026-10-07' });
    assert.ok(logs.some((line) => line.includes('[ai/parse]') && line.includes('input')));
    assert.ok(logs.some((line) => line.includes('[ai/parse]') && line.includes('raw')));
  } finally {
    console.log = origLog;
  }
});

test('POST /api/ai/parse logs raw response and returns 422 with debug details when title cannot be parsed', async () => {
  const { onRequestPost } = await import('../functions/api/ai/parse.js');
  const errors = [];
  const origError = console.error;
  console.error = (...args) => errors.push(args.map(String).join(' '));
  try {
    const env = {
      AI: { run: async () => ({ response: '{"date":"2026-10-07"}' }) },
      DEMO_MODE: 'true'
    };
    const res = await onRequestPost({
      request: new Request('https://example.com/api/ai/parse', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: 'watched bambi on October 7th' })
      }), env
    });
    assert.equal(res.status, 422);
    const body = await res.json();
    assert.equal(body.error, 'Could not parse title');
    assert.match(String(body.details), /"date":"2026-10-07"/);
    assert.ok(errors.some((line) => line.includes('[ai/parse]') && line.includes('title') && line.includes('raw')));
  } finally {
    console.error = origError;
  }
});

test('POST /api/ai/parse handles object AI response payload', async () => {
  const { onRequestPost } = await import('../functions/api/ai/parse.js');
  const env = {
    AI: { run: async () => ({ response: { movie: 'Bambi', date: '2026-10-07' } }) },
    DEMO_MODE: 'true'
  };
  const res = await onRequestPost({
    request: new Request('https://example.com/api/ai/parse', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'watched bambi on October 7th' })
    }), env
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { title: 'Bambi', date: '2026-10-07' });
});

test('POST /api/ai/parse includes stringified raw object in details when title missing', async () => {
  const { onRequestPost } = await import('../functions/api/ai/parse.js');
  const env = {
    AI: { run: async () => ({ response: { date: '2026-10-07' } }) },
    DEMO_MODE: 'true'
  };
  const res = await onRequestPost({
    request: new Request('https://example.com/api/ai/parse', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'watched bambi on October 7th' })
    }), env
  });
  assert.equal(res.status, 422);
  const body = await res.json();
  assert.equal(body.error, 'Could not parse title');
  assert.match(String(body.details), /"date":"2026-10-07"/);
  assert.doesNotMatch(String(body.details), /\[object Object\]/);
});

test('POST /api/ai/parse logs full error and returns 422 with stack details when AI throws', async () => {
  const { onRequestPost } = await import('../functions/api/ai/parse.js');
  const errors = [];
  const origError = console.error;
  console.error = (...args) => errors.push(args);
  try {
    const boom = new Error('boom');
    const env = { AI: { run: async () => { throw boom; } }, DEMO_MODE: 'true' };
    const res = await onRequestPost({
      request: new Request('https://example.com/api/ai/parse', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: 'watched bambi on October 7th' })
      }), env
    });
    assert.equal(res.status, 422);
    const body = await res.json();
    assert.equal(body.error, 'Could not parse note');
    assert.match(String(body.details), /boom/);
    assert.ok(errors.some((args) => args.some((v) => v && String(v.stack || v).includes('boom'))));
  } finally {
    console.error = origError;
  }
});
