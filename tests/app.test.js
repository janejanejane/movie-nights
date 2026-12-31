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
    get() { return this._innerHTML || this.children.map(c => c.textContent || '').join(''); },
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
    'list-controls': createElement('div'),
    'sort-btn': createElement('button'),
    'sort-status': createElement('span'),
    'filter-input': createElement('input'),
    'form-message': createElement('p'),
    'clear-btn': createElement('button'),
    'pagination': createElement('div'),
    'page-prev': createElement('button'),
    'page-status': createElement('span'),
    'page-next': createElement('button'),
    'title': Object.assign(createElement('input'), { value: '' }),
    'date': Object.assign(createElement('input'), { value: '' })
  };
  elements['movie-form']._inputs = [elements['title'], elements['date']];

  elements['login-panel'] = elements['login-panel'] || Object.assign(createElement('div'), { hidden: true });
  elements['login-form'] = elements['login-form'] || createElement('form');
  elements['login-password'] = elements['login-password'] || createElement('input');
  elements['app-main'] = elements['app-main'] || createElement('main');
  elements['smart-add-modal'] = elements['smart-add-modal'] || Object.assign(createElement('div'), { hidden: true });
  elements['smart-add-open'] = elements['smart-add-open'] || createElement('button');
  elements['smart-add-close'] = elements['smart-add-close'] || createElement('button');
  elements['ai-parse-form'] = elements['ai-parse-form'] || createElement('form');
  elements['ai-note'] = elements['ai-note'] || createElement('input');
  elements['ai-parse-btn'] = Object.assign(elements['ai-parse-btn'] || createElement('button'), {
    click() { (elements['ai-parse-form']._listeners.submit || []).forEach(fn => fn({ preventDefault() {} })); }
  });
  elements['ai-recommend-btn'] = elements['ai-recommend-btn'] || createElement('button');
  elements['ai-recommend-results'] = elements['ai-recommend-results'] || createElement('div');

  const storage = new Map();
  if (options.stored) storage.set('saturday-movies', JSON.stringify(options.stored));
  const movieApi = options.movieApi || {};
  const seed = options.apiMovies
    ? options.apiMovies
    : (options.stored ? { status: 200, body: options.stored.map((m, i) => ({ id: m.id ?? i + 1, poster: m.poster || '', ...m })) }
      : { status: 200, body: moviesJson.map((m, i) => ({ id: m.id ?? i + 1, poster: m.poster || '', ...m })) });
  const apiMovies = { status: seed.status, body: Array.isArray(seed.body) ? JSON.parse(JSON.stringify(seed.body)) : seed.body };
  const requests = [];
  const requestCalls = [];
  const aiParse = options.aiParse || { title: '', date: '', error: 'Could not parse note' };
  const aiRecommend = options.aiRecommend || [];
  const context = {
    console,
    setTimeout,
    clearTimeout,
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL: () => {} },
    URLSearchParams,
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
    fetch: async (url, init = {}) => {
      const u = String(url);
      requests.push(u);
      const method = ((init && init.method) || 'GET').toUpperCase();
      requestCalls.push({ url: u, method, body: init && init.body });
      if (u.includes('/api/movies')) {
        if (method === 'GET') {
          return { ok: apiMovies.status === 200, status: apiMovies.status, json: async () => apiMovies.body };
        }
        if (method === 'POST') {
          const body = JSON.parse((init && init.body) || '{}');
          const created = { id: (apiMovies.body.length || 0) + 1, poster: '', ...body };
          if (apiMovies.status === 200) apiMovies.body = [...apiMovies.body, created];
          return { ok: true, status: 201, json: async () => created };
        }
        if (method === 'DELETE') {
          return { ok: true, status: 200, json: async () => ({ ok: true }) };
        }
      }
      if (u.includes('movies.json')) {
        return { ok: true, json: async () => moviesJson };
      }
      if (u.includes('/api/movie')) {
        const m = u.match(/[?&]title=([^&]+)/);
        const t = m ? decodeURIComponent(m[1]).toLowerCase() : '';
        const data = movieApi[t] || { title: t, poster: '', found: false };
        return { ok: true, json: async () => data };
      }
      if (u.includes('/api/auth')) {
        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      }
      if (u.includes('/api/ai/parse')) {
        return { ok: true, status: 200, json: async () => aiParse };
      }
      if (u.includes('/api/ai/recommend')) {
        return { ok: true, status: 200, json: async () => aiRecommend };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    }
  };
  context.window = context;
  context.globalThis = context;
  return { context, elements, storage, requests, requestCalls };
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

test('loads movies from /api/movies and renders them', async () => {
  const { context, elements, requests } = setupContext([], {
    apiMovies: { status: 200, body: [{ id: 1, title: 'Alien', date: '2026-10-17', poster: '' }] }
  });
  runApp(context);
  await flush();
  assert.ok(requests.some(u => u.includes('/api/movies')));
  assert.equal(elements['movie-list'].children.length, 1);
});

test('shows login gate when /api/movies returns 401', async () => {
  const { context, elements } = setupContext([], {
    apiMovies: { status: 401, body: { error: 'Unauthorized' } }
  });
  runApp(context);
  await flush();
  assert.equal(elements['login-panel'].hidden, false);
  assert.equal(elements['movie-list'].children.length, 0);
});

test('smart-add parses note, auto-adds movie, closes modal, and clears note', async () => {
  const { context, elements, requests, requestCalls } = setupContext([], {
    aiParse: { title: 'Dune', date: '2026-11-21' },
    movieApi: { 'dune': { title: 'Dune', poster: '' } }
  });
  runApp(context);
  await flush();
  elements['smart-add-open'].click();
  assert.equal(elements['smart-add-modal'].hidden, false, 'modal should open');
  elements['ai-note'].value = 'watched Dune last Saturday';
  elements['ai-parse-btn'].click();
  await flush();
  assert.ok(requests.some(u => u.includes('/api/ai/parse')));
  assert.ok(requestCalls.some(c => c.url.includes('/api/movies') && c.method === 'POST'));
  assert.equal(elements['movie-list'].children.length, 1, 'movie should be added');
  const info = elements['movie-list'].children[0].children[0];
  const text = info.children.find(c => c.className === 'movie-text');
  assert.equal(text.children.find(c => c.className === 'movie-title').textContent, 'Dune');
  assert.equal(elements['smart-add-modal'].hidden, true, 'modal should close after parse');
  assert.equal(elements['ai-note'].value, '', 'smart-add note should clear');
  assert.equal(elements['title'].value, '', 'form title should reset after add');
});

test('smart-add close button hides modal and clears note', async () => {
  const { context, elements } = setupContext([]);
  runApp(context);
  await flush();
  elements['smart-add-open'].click();
  elements['ai-note'].value = 'watched Dune last Saturday';
  elements['smart-add-close'].click();
  await flush();
  assert.equal(elements['smart-add-modal'].hidden, true);
  assert.equal(elements['ai-note'].value, '');
  assert.equal(elements['title'].value, '');
});

test('smart-add shows safe parse error when parse fails (no raw leak)', async () => {
  const { context, elements } = setupContext([], {
    aiParse: { error: 'Could not parse title', details: 'raw: {"date":"2026-10-07"}' }
  });
  runApp(context);
  await flush();
  elements['smart-add-open'].click();
  assert.equal(elements['smart-add-modal'].hidden, false);
  elements['ai-note'].value = 'watched bambi on October 7th';
  elements['ai-parse-btn'].click();
  await flush();
  const msg = elements['form-message'];
  assert.equal(msg.hidden, false);
  assert.equal(msg.textContent, 'Could not parse title');
  assert.doesNotMatch(msg.textContent, /raw:|stack|\{/);
});

test('paginates the movie list to at most 3 items per page', async () => {
  const { context, elements } = setupContext([
    { title: 'Movie 1', date: '2026-10-01' },
    { title: 'Movie 2', date: '2026-10-02' },
    { title: 'Movie 3', date: '2026-10-03' },
    { title: 'Movie 4', date: '2026-10-04' }
  ]);
  runApp(context);
  await flush();

  const titles = () => elements['movie-list'].children.map((li) => {
    const info = li.children.find(c => c.className === 'movie-info');
    return info.children.find(c => c.className === 'movie-text').children.find(c => c.className === 'movie-title').textContent;
  });

  assert.deepEqual(titles(), ['Movie 4', 'Movie 3', 'Movie 2'], 'first page shows the 3 newest movies');
  assert.equal(elements['page-status'].textContent, 'Page 1 of 2');
  assert.equal(elements['page-prev'].disabled, true);
  assert.equal(elements['page-next'].disabled, false);

  elements['page-next'].click();
  assert.deepEqual(titles(), ['Movie 1'], 'second page shows the remaining movie');
  assert.equal(elements['page-status'].textContent, 'Page 2 of 2');
  assert.equal(elements['page-prev'].disabled, false);
  assert.equal(elements['page-next'].disabled, true);

  elements['page-prev'].click();
  assert.deepEqual(titles(), ['Movie 4', 'Movie 3', 'Movie 2'], 'returning to first page restores the 3 newest movies');
  assert.equal(elements['page-status'].textContent, 'Page 1 of 2');
});

test('recommend button renders picks from /api/ai/recommend', async () => {
  const { context, elements } = setupContext([{ id: 1, title: 'Dune', date: '2026-11-21', poster: '' }], {
    aiRecommend: [{ title: 'Arrival', reason: 'same director' }]
  });
  runApp(context);
  await flush();
  elements['ai-recommend-btn'].click();
  await flush();
  assert.match(elements['ai-recommend-results'].innerHTML, /Arrival/);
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

test('saves OMDb title capitalization and poster via /api/movie (no key in browser)', async () => {
  const { context, elements, requests } = setupContext([], {
    movieApi: { inception: { title: 'Inception', poster: 'http://img/inception.jpg', found: true } }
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
  assert.ok(requests.some(u => u.includes('/api/movie?') && u.includes('title=inception')));
  assert.ok(!requests.some(u => u.includes('omdbapi.com')));
});

test('backfill updates title/poster via /api/movie when poster missing', async () => {
  const { context } = setupContext(
    [{ title: 'the matrix', date: '2026-10-10' }],
    { movieApi: { 'the matrix': { title: 'The Matrix', poster: 'http://img/matrix.jpg', found: true } } }
  );
  runApp(context);
  await flush();
  await flush();

  const saved = JSON.parse(context.localStorage.getItem('saturday-movies'));
  assert.equal(saved[0].title, 'The Matrix');
  assert.equal(saved[0].poster, 'http://img/matrix.jpg');
});

test('orderMovies sorts by date in the requested direction without mutating its input', async () => {
  const { context } = setupContext();
  runApp(context);
  await flush();

  const movies = [
    { title: 'Middle', date: '2026-10-10' },
    { title: 'Newest', date: '2026-11-07' },
    { title: 'Oldest', date: '2026-09-05' }
  ];
  const originalTitles = movies.map(m => m.title);

  assert.deepEqual(
    [...context.orderMovies(movies, true)].map(m => m.title),
    ['Newest', 'Middle', 'Oldest'],
    'newest-first sort should put the latest date first'
  );
  assert.deepEqual(
    [...context.orderMovies(movies, false)].map(m => m.title),
    ['Oldest', 'Middle', 'Newest'],
    'oldest-first sort should put the earliest date first'
  );
  assert.deepEqual(movies.map(m => m.title), originalTitles, 'input order should not change');
});

test('sort button toggles displayed order and label without changing stored movies', async () => {
  const stored = [
    { title: 'Middle', date: '2026-10-10' },
    { title: 'Newest', date: '2026-11-07' },
    { title: 'Oldest', date: '2026-09-05' }
  ];
  const storedBefore = JSON.stringify(stored);
  const { context, elements } = setupContext([], { stored });
  runApp(context);
  await flush();

  const button = elements['sort-btn'];
  const status = elements['sort-status'];
  assert.ok(button, 'sort button should exist');
  assert.ok(status, 'sort status should exist');

  const displayedTitles = () => elements['movie-list'].children.map(item => {
    const info = item.children.find(c => c.className === 'movie-info');
    const text = info.children.find(c => c.className === 'movie-text');
    return text.children.find(c => c.className === 'movie-title').textContent;
  });

  assert.equal(button.textContent, 'Oldest first', 'initial label should be opposite of the newest-first list');
  assert.equal(status.textContent, 'Showing: Newest first', 'initial status should show the newest-first order');
  assert.deepEqual(displayedTitles(), ['Newest', 'Middle', 'Oldest'], 'initial list should be newest-first');
  assert.equal(context.localStorage.getItem('saturday-movies'), storedBefore, 'stored movies should start unchanged');

  button.click();
  assert.equal(button.textContent, 'Newest first', 'label should be opposite of the oldest-first list');
  assert.equal(status.textContent, 'Showing: Oldest first', 'status should show the oldest-first order');
  assert.deepEqual(displayedTitles(), ['Oldest', 'Middle', 'Newest'], 'list should toggle to oldest-first');
  assert.equal(context.localStorage.getItem('saturday-movies'), storedBefore, 'toggling should not change stored movies');

  button.click();
  assert.equal(button.textContent, 'Oldest first', 'label should be opposite of the newest-first list after the second click');
  assert.equal(status.textContent, 'Showing: Newest first', 'status should show the newest-first order after the second click');
  assert.deepEqual(displayedTitles(), ['Newest', 'Middle', 'Oldest'], 'second click should sort newest-first');
  assert.equal(context.localStorage.getItem('saturday-movies'), storedBefore, 'second click should not change stored movies');
});

test('filterMoviesByTitle returns case-insensitive title matches without mutating its input', async () => {
  const { context } = setupContext();
  runApp(context);
  await flush();

  const movies = [
    { title: 'The Matrix', date: '2026-10-10' },
    { title: 'Inception', date: '2026-11-07' },
    { title: 'Interstellar', date: '2026-09-05' }
  ];
  const originalTitles = movies.map(m => m.title);

  assert.deepEqual(
    [...context.filterMoviesByTitle(movies, 'in')].map(m => m.title),
    ['Inception', 'Interstellar'],
    'filter should match titles case-insensitively'
  );
  assert.deepEqual(
    [...context.filterMoviesByTitle(movies, '')].map(m => m.title),
    ['The Matrix', 'Inception', 'Interstellar'],
    'empty filter should return all movies'
  );
  assert.deepEqual(
    [...context.filterMoviesByTitle(movies, '   ')].map(m => m.title),
    ['The Matrix', 'Inception', 'Interstellar'],
    'whitespace-only filter should return all movies'
  );
  assert.deepEqual(
    [...context.filterMoviesByTitle(movies, 'zzz')].map(m => m.title),
    [],
    'filter should return no movies when nothing matches'
  );
  assert.deepEqual(movies.map(m => m.title), originalTitles, 'filter should not mutate input');
});

test('title filter input narrows visible movies and clearing restores the full list', async () => {
  const stored = [
    { title: 'The Matrix', date: '2026-10-10' },
    { title: 'Inception', date: '2026-11-07' },
    { title: 'Interstellar', date: '2026-09-05' }
  ];
  const storedBefore = JSON.stringify(stored);
  const { context, elements } = setupContext([], { stored });
  runApp(context);
  await flush();

  const filterInput = elements['filter-input'];
  assert.ok(filterInput, 'filter input should exist');

  const displayedTitles = () => elements['movie-list'].children.map(item => {
    const info = item.children.find(c => c.className === 'movie-info');
    const text = info.children.find(c => c.className === 'movie-text');
    return text.children.find(c => c.className === 'movie-title').textContent;
  });

  assert.deepEqual(displayedTitles(), ['Inception', 'The Matrix', 'Interstellar'], 'all movies should be visible initially');

  filterInput.value = 'in';
  (filterInput._listeners.input || []).forEach(fn => fn({ target: filterInput }));
  assert.deepEqual(displayedTitles(), ['Inception', 'Interstellar'], 'filter should narrow visible movies');
  assert.equal(context.localStorage.getItem('saturday-movies'), storedBefore, 'filtering should not change stored movies');

  filterInput.value = 'zzz';
  (filterInput._listeners.input || []).forEach(fn => fn({ target: filterInput }));
  assert.deepEqual(displayedTitles(), [], 'no matches should hide every movie');
  assert.equal(elements['empty-msg'].hidden, false, 'empty message should show when no movies match');
  assert.equal(elements['empty-msg'].textContent, 'No movies match your filter.', 'empty message should explain the filter');
  assert.equal(context.localStorage.getItem('saturday-movies'), storedBefore, 'no-match filtering should not change stored movies');

  filterInput.value = '';
  (filterInput._listeners.input || []).forEach(fn => fn({ target: filterInput }));
  assert.deepEqual(displayedTitles(), ['Inception', 'The Matrix', 'Interstellar'], 'clearing filter should restore full list');
  assert.equal(context.localStorage.getItem('saturday-movies'), storedBefore, 'clearing filter should not change stored movies');
});

test('hasDuplicateMovie detects same title and date case-insensitively', async () => {
  const { context } = setupContext();
  runApp(context);
  await flush();

  const movies = [
    { title: 'Inception', date: '2026-11-07' },
    { title: 'The Matrix', date: '2026-10-10' }
  ];

  assert.equal(context.hasDuplicateMovie(movies, 'inception', '2026-11-07'), true, 'same title and date should be a duplicate');
  assert.equal(context.hasDuplicateMovie(movies, 'Inception', '2026-11-08'), false, 'same title on a different date should not be a duplicate');
  assert.equal(context.hasDuplicateMovie(movies, 'Alien', '2026-11-07'), false, 'different title on same date should not be a duplicate');
});

test('submitting the same title and date twice leaves one entry and shows a message', async () => {
  const { context, elements } = setupContext([], {
    omdbKey: 'testkey',
    omdb: {
      inception: { Response: 'True', Title: 'Inception', Poster: 'http://img/inception.jpg' }
    }
  });
  runApp(context);
  await flush();

  const submit = (elements['movie-form']._listeners.submit || [])[0];
  assert.ok(submit, 'submit handler should exist');

  elements['title'].value = 'inception';
  elements['date'].value = '2026-11-07';
  await submit({ preventDefault() {} });
  await flush();

  elements['title'].value = 'Inception';
  elements['date'].value = '2026-11-07';
  await submit({ preventDefault() {} });
  await flush();

  assert.equal(elements['movie-list'].children.length, 1, 'duplicate submission should leave one movie');
  const saved = JSON.parse(context.localStorage.getItem('saturday-movies'));
  assert.equal(saved.length, 1, 'duplicate submission should not be stored twice');
  assert.equal(elements['form-message'].textContent, 'This movie is already in your list for that date.');
  assert.equal(elements['form-message'].hidden, false, 'duplicate message should be visible');
});

test('clear button removes all movies only when confirmed', async () => {
  const stored = [
    { title: 'Inception', date: '2026-11-07' },
    { title: 'The Matrix', date: '2026-10-10' }
  ];
  const storedBefore = JSON.stringify(stored);
  let confirms = 0;
  const { context, elements } = setupContext([], { stored });
  context.confirm = () => { confirms += 1; return false; };
  runApp(context);
  await flush();

  const clearBtn = elements['clear-btn'];
  assert.ok(clearBtn, 'clear button should exist');

  clearBtn.click();
  await flush();
  assert.equal(confirms, 1, 'clear should ask for confirmation');
  assert.equal(elements['movie-list'].children.length, 2, 'cancel should leave list unchanged');
  assert.equal(context.localStorage.getItem('saturday-movies'), storedBefore, 'cancel should not change stored movies');

  context.confirm = () => { confirms += 1; return true; };
  clearBtn.click();
  await flush();
  assert.equal(confirms, 2, 'clear should ask for confirmation again');
  assert.equal(elements['movie-list'].children.length, 0, 'confirm should remove all movies');
  assert.equal(elements['empty-msg'].hidden, false, 'confirm should show empty state');
  assert.equal(context.localStorage.getItem('saturday-movies'), JSON.stringify([]), 'confirm should persist empty list');
});

test('list controls are hidden when there are no movies and shown when movies exist', async () => {
  const { context, elements } = setupContext([], { stored: [] });
  runApp(context);
  await flush();

  const controls = elements['list-controls'];
  assert.ok(controls, 'list controls should exist');
  assert.equal(controls.hidden, true, 'controls should be hidden when there are no movies');

  elements['title'].value = 'Inception';
  elements['date'].value = '2026-11-07';
  const submit = (elements['movie-form']._listeners.submit || [])[0];
  await submit({ preventDefault() {} });
  await flush();
  assert.equal(controls.hidden, false, 'controls should show when a movie exists');

  elements['filter-input'].value = 'zzz';
  (elements['filter-input']._listeners.input || []).forEach(fn => fn({ target: elements['filter-input'] }));
  assert.equal(controls.hidden, false, 'controls should stay visible when filter hides all matches');
});

test('export button is hidden when there are no movies and shown when movies exist', async () => {
  const { context, elements } = setupContext([], { stored: [] });
  runApp(context);
  await flush();

  const exportBtn = elements['export-btn'];
  assert.ok(exportBtn, 'export button should exist');
  assert.equal(exportBtn.hidden, true, 'export button should be hidden when there are no movies');

  elements['title'].value = 'Inception';
  elements['date'].value = '2026-11-07';
  const submit = (elements['movie-form']._listeners.submit || [])[0];
  await submit({ preventDefault() {} });
  await flush();
  assert.equal(exportBtn.hidden, false, 'export button should show when a movie exists');

  elements['filter-input'].value = 'zzz';
  (elements['filter-input']._listeners.input || []).forEach(fn => fn({ target: elements['filter-input'] }));
  assert.equal(exportBtn.hidden, false, 'export button should stay visible when filter hides all matches');
});

test('recommend button is hidden when there are no movies and shown when movies exist', async () => {
  const { context, elements } = setupContext([], { stored: [] });
  runApp(context);
  await flush();

  const btn = elements['ai-recommend-btn'];
  assert.ok(btn, 'recommend button should exist');
  assert.equal(btn.hidden, true, 'recommend button should be hidden when there are no movies');

  elements['title'].value = 'Inception';
  elements['date'].value = '2026-11-07';
  const submit = (elements['movie-form']._listeners.submit || [])[0];
  await submit({ preventDefault() {} });
  await flush();
  assert.equal(btn.hidden, false, 'recommend button should show when a movie exists');

  const del = elements['movie-list'].children[0].children.find(c => c.className === 'delete-btn');
  del.click();
  await flush();
  assert.equal(btn.hidden, true, 'recommend button should hide again after last movie is deleted');
});

test('submitting a movie posts to /api/movies when API is available', async () => {
  const { context, elements, requestCalls } = setupContext([], {
    apiMovies: { status: 200, body: [] },
    movieApi: { inception: { title: 'Inception', poster: 'http://img/inception.jpg', found: true } }
  });
  runApp(context);
  await flush();

  elements['title'].value = 'Inception';
  elements['date'].value = '2026-11-07';
  const submit = (elements['movie-form']._listeners.submit || [])[0];
  await submit({ preventDefault() {} });
  await flush();

  const post = requestCalls.find(c => c.url.includes('/api/movies') && c.method === 'POST');
  assert.ok(post, 'should POST to /api/movies');
  const body = JSON.parse(post.body);
  assert.equal(body.title, 'Inception');
  assert.equal(body.date, '2026-11-07');
  assert.equal(body.poster, 'http://img/inception.jpg');
});

test('deleting a movie sends DELETE /api/movies?id=... when API is available', async () => {
  const stored = [{ id: 42, title: 'Inception', date: '2026-11-07', poster: '' }];
  const { context, elements, requestCalls } = setupContext([], { apiMovies: { status: 200, body: stored } });
  runApp(context);
  await flush();

  elements['movie-list'].children[0].children[1].click();
  await flush();

  const del = requestCalls.find(c => c.url.includes('/api/movies') && c.method === 'DELETE');
  assert.ok(del, 'should DELETE /api/movies');
  assert.ok(del.url.includes('id=42'), 'should include movie id');
});

test('clear sends DELETE for each movie when API is available and confirmed', async () => {
  const stored = [
    { id: 1, title: 'Inception', date: '2026-11-07', poster: '' },
    { id: 2, title: 'The Matrix', date: '2026-10-10', poster: '' }
  ];
  const { context, elements, requestCalls } = setupContext([], { apiMovies: { status: 200, body: stored } });
  context.confirm = () => true;
  runApp(context);
  await flush();

  elements['clear-btn'].click();
  await flush();

  const deletes = requestCalls.filter(c => c.url.includes('/api/movies') && c.method === 'DELETE');
  assert.equal(deletes.length, 2, 'should delete each movie');
  assert.ok(deletes.some(c => c.url.includes('id=1')));
  assert.ok(deletes.some(c => c.url.includes('id=2')));
});
