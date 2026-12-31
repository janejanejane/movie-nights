const MAX_TITLE_LENGTH = 200;
const MAX_POSTER_LENGTH = 500;

async function authToken(password) {
  const data = new TextEncoder().encode(String(password));
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function getCookie(request, name) {
  const cookie = request.headers.get('Cookie') || '';
  for (const part of cookie.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return '';
}

async function isAuthorized(request, env) {
  if (env.DEMO_MODE === 'true') return true;
  const password = env.APP_PASSWORD || '';
  if (!password) return false;
  const token = await authToken(password);
  const cookie = getCookie(request, 'mn_auth');
  if (cookie && cookie === token) return true;
  const auth = request.headers.get('Authorization') || '';
  if (auth === `Bearer ${password}`) return true;
  return false;
}

function json(data, status = 200) {
  return Response.json(data, { status });
}

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function isValidPoster(value) {
  if (!value) return true;
  if (value.length > MAX_POSTER_LENGTH) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function onRequest({ request, env }) {
  if (!(await isAuthorized(request, env))) {
    return json({ error: 'Unauthorized' }, 401);
  }

  const method = request.method.toUpperCase();

  if (method === 'GET') {
    const { results } = await env.DB.prepare(
      'SELECT id, title, date, poster FROM movies ORDER BY date DESC, id DESC'
    ).all();
    return json(results || []);
  }

  if (method === 'POST') {
    const body = await request.json().catch(() => ({}));
    const title = cleanText(body.title);
    const date = cleanText(body.date);
    const poster = cleanText(body.poster);
    if (!title || !date) return json({ error: 'title and date required' }, 400);
    if (title.length > MAX_TITLE_LENGTH) return json({ error: 'title too long' }, 400);
    if (!isValidDate(date)) return json({ error: 'invalid date' }, 400);
    if (!isValidPoster(poster)) return json({ error: 'invalid poster' }, 400);
    const result = await env.DB.prepare(
      'INSERT INTO movies (title, date, poster) VALUES (?, ?, ?)'
    ).bind(title, date, poster).run();
    const id = result && result.meta ? result.meta.last_row_id : undefined;
    return json({ id, title, date, poster }, 201);
  }

  if (method === 'DELETE') {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id) return json({ error: 'id required' }, 400);
    await env.DB.prepare('DELETE FROM movies WHERE id = ?').bind(id).run();
    return json({ ok: true });
  }

  return json({ error: 'Method not allowed' }, 405);
}
