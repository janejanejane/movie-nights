import { onRequestGet as movieGet } from './functions/api/movie.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/movie') {
      return movieGet({ request, env });
    }
    return env.ASSETS.fetch(request);
  }
};
