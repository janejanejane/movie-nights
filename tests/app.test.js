const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const appSource = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

function createElement(tag) {
  const el = {
    tagName: String(tag).toUpperCase(),
    children: [],
    className: '',
    textContent: '',
    hidden: false,
    type: '',
    value: '',
    src: '',
    alt: '',
    href: '',
    download: '',
    _listeners: {},
    appendChild(child) { this.children.push(child); child.parentNode = this; },
    addEventListener(type, fn) { (this._listeners[type] = this._listeners[type] || []).push(fn); },
    click() { (this._listeners.click || []).forEach(fn => fn({ preventDefault() {} })); },
    reset() { if (this._inputs) this._inputs.forEach(i => i.value = ''); }
  };
  Object.defineProperty(el, 'innerHTML', {
    get() { return this._innerHTML || ''; },
    set(v) { this._innerHTML = v; if (v === '') this.children = []; }
  });
  return el;
}

function setupContext(moviesJson = [], options = {}) {
  const elements = {
    'movie-form': Object.assign(createElement('form'), { _inputs: [] }),
    'movie-list': createElement('ul'),
    'empty-msg': createElement('p'),
    'export-btn': createElement('button'),
    'title': Object.assign(createElement('input'), { value: '' }),
    'date': Object.assign(createElement('input'), { value: '' })
  };
  elements['movie-form']._inputs = [elements['title'], elements['date']];

  const storage = new Map();
  const omdbKey = options.omdbKey || 'YOUR_API_KEY_HERE';
  const omdb = options.omdb || {};
  const context = {
    console,
    setTimeout,
    clearTimeout,
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL: () => {} },
    Blob: function(parts, opts) { this.parts = parts; this.opts = opts; },
    document: {
      getElementById: (id) => elements[id] || null,
      createElement: (tag) => createElement(tag)
    },
    localStorage: {
      getItem: (k) => storage.has(k) ? storage.get(k) : null,
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k)
    },
    fetch: async (url) => {
      const u = String(url);
      if (u.includes('movies.json')) {
        return { ok: true, json: async () => moviesJson };
      }
      if (u.includes('omdbapi.com')) {
        const m = u.match(/[?&]t=([^&]+)/);
        const t = m ? decodeURIComponent(m[1]).toLowerCase() : '';
        const data = omdb[t] || { Response: 'False', Error: 'Movie not found!' };
        return { ok: true, json: async () => data };
      }
      return { ok: false, json: async () => ({}) };
    },
    OMDB_API_KEY: omdbKey
  };
  context.window = context;
  context.globalThis = context;
  return { context, elements, storage };
}

function runApp(context) {
  // Prevent auto-execution side effects from immediately running before we can inspect if needed
  const source = appSource.replace(/\nloadMovies\(\);\s*$/, '\n;globalThis.__appLoaded = true; loadMovies();');
  vm.createContext(context);
  vm.runInContext(source, context);
  return context;
}

async function flush() {
  await new Promise(r => setTimeout(r, 0));
  await new Promise(r => setTimeout(r, 0));
}

test('empty state shows empty message when there are no movies', async () => {
  const { context, elements } = setupContext([]);
  runApp(context);
  await flush();
  assert.equal(elements['empty-msg'].hidden, false, 'empty message should be visible');
  assert.equal(elements['movie-list'].children.length, 0, 'movie list should be empty');
});

test('empty state hides empty message when movies exist', async () => {
  const { context, elements } = setupContext([
    { title: 'Alien', date: '2026-10-17' }
  ]);
  runApp(context);
  await flush();
  assert.equal(elements['empty-msg'].hidden, true, 'empty message should be hidden');
  assert.equal(elements['movie-list'].children.length, 1, 'movie list should have one item');
});

test('deleting last movie restores empty state visibility', async () => {
  const { context, elements } = setupContext([
    { title: 'Alien', date: '2026-10-17' }
  ]);
  runApp(context);
  await flush();
  const item = elements['movie-list'].children[0];
  const deleteBtn = item.children.find(c => c.className === 'delete-btn');
  assert.ok(deleteBtn, 'delete button should exist');
  deleteBtn.click();
  await flush();
  assert.equal(elements['movie-list'].children.length, 0, 'movie list should be empty after delete');
  assert.equal(elements['empty-msg'].hidden, false, 'empty message should be visible after deleting last movie');
});

test('saves OMDb title capitalization and poster instead of typed title', async () => {
  const { context, elements } = setupContext([], {
    omdbKey: 'testkey',
    omdb: {
      inception: { Response: 'True', Title: 'Inception', Poster: 'http://img/inception.jpg' }
    }
  });
  runApp(context);
  await flush();

  elements['title'].value = 'inception';
  elements['date'].value = '2026-11-07';
  const submit = (elements['movie-form']._listeners.submit || [])[0];
  assert.ok(submit, 'submit handler should exist');
  await submit({ preventDefault() {} });
  await flush();

  assert.equal(elements['movie-list'].children.length, 1);
  const item = elements['movie-list'].children[0];
  const info = item.children.find(c => c.className === 'movie-info');
  const text = info.children.find(c => c.className === 'movie-text');
  const titleSpan = text.children.find(c => c.className === 'movie-title');
  assert.equal(titleSpan.textContent, 'Inception');

  const saved = JSON.parse(context.localStorage.getItem('saturday-movies'));
  assert.equal(saved.length, 1);
  assert.equal(saved[0].title, 'Inception');
  assert.equal(saved[0].poster, 'http://img/inception.jpg');
});

test('backfill updates title capitalization from OMDb when poster missing', async () => {
  const { context } = setupContext(
    [{ title: 'the matrix', date: '2026-10-10' }],
    {
      omdbKey: 'testkey',
      omdb: {
        'the matrix': { Response: 'True', Title: 'The Matrix', Poster: 'http://img/matrix.jpg' }
      }
    }
  );
  runApp(context);
  await flush();
  await flush();

  const saved = JSON.parse(context.localStorage.getItem('saturday-movies'));
  assert.equal(saved[0].title, 'The Matrix');
  assert.equal(saved[0].poster, 'http://img/matrix.jpg');
});
