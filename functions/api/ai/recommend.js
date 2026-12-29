import { isAuthorized, runAI, json } from './shared.js';

function parsePicks(raw) {
  let lines;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) lines = parsed.map(String);
  } catch (_) {}
  if (!lines) lines = raw.split('\n');
  return lines.map((l) => l.trim()).filter(Boolean).slice(0, 3).map((line) => {
    const [title, ...reason] = line.split('|');
    return {
      title: String(title || '').replace(/^[\d.\-"'\s]+/, '').trim(),
      reason: reason.join('|').trim()
    };
  }).filter((p) => p.title && p.reason);
}

export async function onRequestPost({ request, env }) {
  if (!(await isAuthorized(request, env))) return json({ error: 'Unauthorized' }, 401);
  const body = await request.json().catch(() => ({}));
  const titles = Array.isArray(body.titles) ? body.titles.filter(Boolean).slice(0, 25) : [];
  if (!env.AI) return json({ error: 'AI unavailable' }, 503);

  const prompt = `Given these watched movies: ${titles.join(', ') || 'none'}. Recommend 3 other movies with a short reason each. Reply with ONLY 3 lines in the format Title|short reason (no numbering, no extra text).`;

  try {
    const raw = await runAI(env, prompt);
    return json(parsePicks(raw));
  } catch (_) {
    return json({ error: 'Could not generate recommendations' }, 422);
  }
}
