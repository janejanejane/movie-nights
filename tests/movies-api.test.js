const test = require('node:test');
const assert = require('node:assert/strict');

function mockDb(rows = []) {
  return {
    rows: rows.map((r, i) => ({ id: r.id ?? i + 1, poster: '', ...r })),
    prepare(sql) {
      const db = this;
      const stmt = {
        bind(...args) { this._args = args; return this; },
        async all() {
          if (/SELECT .*FROM movies/i.test(sql)) {
            return { results: [...db.rows].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id)) };
          }
          return { results: [] };
        },
        async run() {
          if (/INSERT INTO movies/i.test(sql)) {
            const [title, date, poster] = this._args;
            const id = db.rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
            const row = { id, title, date, poster: poster || '' };
            db.rows.push(row);
            return { meta: { last_row_id: id, changes: 1 } };
          }
          if (/DELETE FROM movies/i.test(sql)) {
            const [id] = this._args;
            const before = db.rows.length;
            db.rows = db.rows.filter(r => String(r.id) !== String(id));
            return { meta: { changes: before - db.rows.length } };
          }
          return { meta: { changes: 0 } };
        }
      };
      return stmt;
    }
  };
}

test('demo GET /api/movies returns movies from D1 without auth', async () => {
  const { onRequest } = await import('../functions/api/movies.js');
  const env = { DB: mockDb([{ title: 'Alien', date: '2026-10-17', poster: '' }]), DEMO_MODE: 'true' };
  const res = await onRequest({ request: new Request('https://demo.example.com/api/movies'), env });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), [{ id: 1, title: 'Alien', date: '2026-10-17', poster: '' }]);
});

test('main GET /api/movies requires auth (read protected)', async () => {
  const { onRequest } = await import('../functions/api/movies.js');
  const env = { DB: mockDb([{ title: 'Alien', date: '2026-10-17', poster: '' }]), DEMO_MODE: 'false', APP_PASSWORD: 'secret' };
  const res = await onRequest({ request: new Request('https://main.example.com/api/movies'), env });
  assert.equal(res.status, 401);
});

test('demo POST /api/movies saves movie to D1', async () => {
  const { onRequest } = await import('../functions/api/movies.js');
  const db = mockDb([]);
  const env = { DB: db, DEMO_MODE: 'true' };
  const res = await onRequest({
    request: new Request('https://demo.example.com/api/movies', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Inception', date: '2026-11-07', poster: '' })
    }), env
  });
  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.title, 'Inception');
  assert.equal(db.rows.length, 1);
});

test('main POST /api/movies requires auth (write protected)', async () => {
  const { onRequest } = await import('../functions/api/movies.js');
  const env = { DB: mockDb([]), DEMO_MODE: 'false', APP_PASSWORD: 'secret' };
  const res = await onRequest({
    request: new Request('https://main.example.com/api/movies', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Inception', date: '2026-11-07', poster: '' })
    }), env
  });
  assert.equal(res.status, 401);
});

test('POST /api/movies rejects invalid date format', async () => {
  const { onRequest } = await import('../functions/api/movies.js');
  const db = mockDb([]);
  const env = { DB: db, DEMO_MODE: 'true' };
  const res = await onRequest({
    request: new Request('https://demo.example.com/api/movies', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Inception', date: 'not-a-date', poster: '' })
    }), env
  });
  assert.equal(res.status, 400);
  assert.equal(db.rows.length, 0);
});

test('POST /api/movies rejects oversized title and poster URL', async () => {
  const { onRequest } = await import('../functions/api/movies.js');
  const db = mockDb([]);
  const env = { DB: db, DEMO_MODE: 'true' };
  const longTitle = await onRequest({
    request: new Request('https://demo.example.com/api/movies', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'x'.repeat(201), date: '2026-11-07', poster: '' })
    }), env
  });
  assert.equal(longTitle.status, 400);
  const badPoster = await onRequest({
    request: new Request('https://demo.example.com/api/movies', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Ok', date: '2026-11-07', poster: 'javascript:alert(1)' })
    }), env
  });
  assert.equal(badPoster.status, 400);
  assert.equal(db.rows.length, 0);
});
