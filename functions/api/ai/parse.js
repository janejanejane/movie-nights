import { isAuthorized, runAI, json } from './shared.js';

export async function onRequestPost({ request, env }) {
  if (!(await isAuthorized(request, env))) return json({ error: 'Unauthorized' }, 401);
  const body = await request.json().catch(() => ({}));
  const text = String(body.text || '').trim();
  if (!text) return json({ error: 'text required' }, 400);
  if (!env.AI) return json({ error: 'AI unavailable' }, 503);

  const today = new Date().toISOString().slice(0, 10);
  const prompt = `Extract a movie title and a date (YYYY-MM-DD) from this note. Today is ${today}. Return ONLY JSON: {"title":"...","date":"YYYY-MM-DD"}. If no date is given, use ${today}. Note: ${text}`;

  try {
    const raw = await runAI(env, prompt);
    const match = raw.match(/\{[\s\S]*\}/);
    const parsed = match ? JSON.parse(match[0]) : {};
    const title = String(parsed.title || '').trim();
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.date || '')) ? String(parsed.date) : today;
    if (!title) return json({ error: 'Could not parse title' }, 422);
    return json({ title, date });
  } catch (_) {
    return json({ error: 'Could not parse note' }, 422);
  }
}
