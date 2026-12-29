async function authToken(password) {
  const data = new TextEncoder().encode(String(password));
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestPost({ request, env }) {
  if (env.DEMO_MODE === 'true') {
    return Response.json({ ok: true });
  }
  const body = await request.json().catch(() => ({}));
  const password = String(body.password || '');
  const expected = env.APP_PASSWORD || '';
  if (!expected || password !== expected) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const token = await authToken(password);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      'content-type': 'application/json',
      'set-cookie': `mn_auth=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000`
    }
  });
}

export async function onRequestGet({ env }) {
  if (env.DEMO_MODE === 'true') return Response.json({ auth: false, demo: true });
  return Response.json({ auth: true, demo: false });
}
