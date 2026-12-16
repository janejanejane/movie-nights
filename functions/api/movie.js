export async function onRequestGet({ request, env, fetch: fetchImpl }) {
  const url = new URL(request.url);
  const title = (url.searchParams.get('title') || '').trim();
  const fallback = { title, poster: '', found: false };
  if (!title) return Response.json(fallback);

  const apiKey = env && env.OMDB_API_KEY;
  if (!apiKey) return Response.json(fallback);

  const doFetch = fetchImpl || fetch;
  try {
    const res = await doFetch(
      `https://www.omdbapi.com/?apikey=${encodeURIComponent(apiKey)}&t=${encodeURIComponent(title)}`
    );
    const data = await res.json();
    if (data && data.Response !== 'False') {
      return Response.json({
        title: data.Title || title,
        poster: data.Poster && data.Poster !== 'N/A' ? data.Poster : '',
        found: true
      });
    }
  } catch (_) {}
  return Response.json(fallback);
}
