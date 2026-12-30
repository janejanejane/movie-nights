import { isAuthorized, runAI, json } from './shared.js';

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function parseCandidate(raw) {
  const text = String(raw || '').trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const source = fenced ? fenced[1].trim() : text;
  const match = source.match(/\{[\s\S]*\}/);
  if (!match) return {};
  try {
    return JSON.parse(match[0]);
  } catch (_) {
    return {};
  }
}

export async function onRequestPost({ request, env }) {
  if (!(await isAuthorized(request, env))) return json({ error: 'Unauthorized' }, 401);
  const body = await request.json().catch(() => ({}));
  const text = cleanText(body.text);
  if (!text) return json({ error: 'text required' }, 400);
  if (!env.AI) return json({ error: 'AI unavailable' }, 503);

  const today = new Date().toISOString().slice(0, 10);
  const prompt = `Extract the movie title and watch date from this plain English note. Today is ${today}. Return ONLY JSON with keys title and date: {"title":"...","date":"YYYY-MM-DD"}. If no date is given, use ${today}. Interpret natural dates like "October 7th" using ${today} as the current year context. Note: ${text}`;

  console.log('[ai/parse] input:', text);
  try {
    const raw = await runAI(env, prompt);
    console.log('[ai/parse] raw:', raw);
    const parsed = parseCandidate(raw);
    const title = cleanText(parsed.title || parsed.movie || parsed.name);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.date || '')) ? String(parsed.date) : today;
    if (!title) {
      console.error('[ai/parse] could not parse title. raw:', raw);
      return json({ error: 'Could not parse title', details: `raw: ${String(raw)}` }, 422);
    }
    console.log('[ai/parse] parsed:', { title, date });
    return json({ title, date });
  } catch (err) {
    console.error('[ai/parse] error:', err);
    const details = err && err.stack ? err.stack : String(err);
    return json({ error: 'Could not parse note', details }, 422);
  }
}
