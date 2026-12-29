import { onRequestGet as movieGet } from './functions/api/movie.js';
import { onRequest as moviesRequest } from './functions/api/movies.js';
import { onRequestPost as authPost, onRequestGet as authGet } from './functions/api/auth.js';
import { onRequestPost as aiParsePost } from './functions/api/ai/parse.js';
import { onRequestPost as aiRecommendPost } from './functions/api/ai/recommend.js';
import { isAuthorized } from './functions/api/ai/shared.js';

const LOGIN_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Saturday Movie Nights — Sign in</title>
  <style>
    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
      font-family: system-ui, -apple-system, sans-serif;
      background: radial-gradient(circle at 15% 10%, #3a1c71 0%, transparent 45%),
        radial-gradient(circle at 85% 20%, #c2185b33 0%, transparent 40%),
        linear-gradient(135deg, #17123a 0%, #0b0920 100%);
      color: #f7f5ff; }
    #login-form { width: 100%; max-width: 360px; display: flex; flex-direction: column; gap: 0.85rem;
      background: linear-gradient(160deg, #2c2266, #221b52); padding: 1.5rem; border-radius: 16px;
      border: 1px solid #4a3f8f; box-shadow: 0 12px 32px rgba(5,3,20,0.45); }
    label { font-weight: 600; font-size: 0.9rem; color: #b9b2e0; }
    input, button { font: inherit; padding: 0.7rem 0.85rem; border-radius: 8px; }
    input { border: 1px solid #4a3f8f; background: #0b0920; color: #f7f5ff; }
    input:focus { outline: 2px solid #ff5a36; outline-offset: 1px; }
    button { border: none; background: linear-gradient(90deg, #ff5a36, #ffb02e); color: #fff;
      font-weight: 700; cursor: pointer; box-shadow: 0 4px 14px rgba(255,90,54,0.45);
      transition: transform 0.15s ease, box-shadow 0.15s ease; }
    button:hover { transform: translateY(-2px); box-shadow: 0 8px 22px rgba(255,90,54,0.45); }
    .form-message { margin: 0; color: #ff8a72; }
    h1 { margin: 0 0 0.5rem; font-size: 1.4rem;
      background: linear-gradient(90deg, #ffb02e, #ff5a36);
      -webkit-background-clip: text; background-clip: text; color: transparent; }
  </style>
</head>
<body>
  <form id="login-form">
    <h1>Saturday Movie Nights</h1>
    <label for="login-password">Password</label>
    <input type="password" id="login-password" required>
    <button type="submit">Unlock</button>
    <p id="login-message" class="form-message" hidden></p>
  </form>
  <script>
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const password = document.getElementById('login-password').value;
      const message = document.getElementById('login-message');
      const res = await fetch('/api/auth', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password })
      });
      if (!res.ok) { message.textContent = 'Wrong password.'; message.hidden = false; return; }
      window.location.reload();
    });
  </script>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/movie') {
      return movieGet({ request, env });
    }
    if (url.pathname === '/api/movies') {
      return moviesRequest({ request, env });
    }
    if (url.pathname === '/api/auth') {
      return request.method.toUpperCase() === 'POST'
        ? authPost({ request, env })
        : authGet({ request, env });
    }
    if (url.pathname === '/api/ai/parse') {
      return aiParsePost({ request, env });
    }
    if (url.pathname === '/api/ai/recommend') {
      return aiRecommendPost({ request, env });
    }
    if (env.DEMO_MODE !== 'true' && !(await isAuthorized(request, env))) {
      return new Response(LOGIN_PAGE, {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' }
      });
    }
    return env.ASSETS.fetch(request);
  }
};
