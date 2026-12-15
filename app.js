const search = (typeof window !== "undefined" && window.location && window.location.search) || "";
const hostname = (typeof window !== "undefined" && window.location && window.location.hostname) || "";
const params = new URLSearchParams(search);
const isDemo = params.get("demo") === "1" || params.get("data") === "demo" || hostname.startsWith("demo.");
const STORAGE_KEY = isDemo ? "saturday-movies-demo" : "saturday-movies";
const DATA_FILE = isDemo ? "movies.demo.json" : "movies.json";

const form = document.getElementById("movie-form");
const list = document.getElementById("movie-list");
const emptyMsg = document.getElementById("empty-msg");
const exportBtn = document.getElementById("export-btn");
const listControls = document.getElementById("list-controls");
const sortBtn = document.getElementById("sort-btn");
const sortStatus = document.getElementById("sort-status");
const filterInput = document.getElementById("filter-input");
const formMessage = document.getElementById("form-message");
const clearBtn = document.getElementById("clear-btn");

let movies = [];
let newestFirst = true;
let titleFilter = "";

async function fetchMovieInfo(title) {
  const fallback = { title, poster: "", found: false };
  if (typeof OMDB_API_KEY === "undefined" || !OMDB_API_KEY || OMDB_API_KEY === "YOUR_API_KEY_HERE") {
    return fallback;
  }
  try {
    const res = await fetch(
      `https://www.omdbapi.com/?apikey=${OMDB_API_KEY}&t=${encodeURIComponent(title)}`
    );
    const data = await res.json();
    if (data && data.Response !== "False") {
      return {
        title: data.Title || title,
        poster: data.Poster && data.Poster !== "N/A" ? data.Poster : "",
        found: true
      };
    }
  } catch (_) {}
  return fallback;
}

async function loadMovies() {
  let base = [];
  try {
    const res = await fetch(DATA_FILE);
    if (res.ok) base = await res.json();
  } catch (_) {}

  let local = [];
  try {
    local = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch (_) {}

  const merged = [];
  const seen = new Set();
  for (const m of [...base, ...local]) {
    if (!m || !m.title || !m.date) continue;
    const key = `${m.date}|${m.title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push({ date: m.date, title: m.title, poster: m.poster || "" });
  }
  movies = merged;
  render();
  backfillPosters();
}

async function backfillPosters() {
  let changed = false;
  for (const movie of movies) {
    if (movie.poster) continue;
    const info = await fetchMovieInfo(movie.title);
    if (info.found) {
      if (movie.title !== info.title || (info.poster && movie.poster !== info.poster)) {
        changed = true;
      }
      movie.title = info.title;
      if (info.poster) movie.poster = info.poster;
    }
  }
  if (changed) {
    saveMovies();
    render();
  }
}

function saveMovies() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orderMovies(movies, true)));
}

function orderMovies(moviesToSort, newestFirstOrder) {
  return [...moviesToSort].sort((a, b) =>
    newestFirstOrder ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)
  );
}

function filterMoviesByTitle(moviesToFilter, query) {
  const normalized = String(query || "").trim().toLowerCase();
  if (!normalized) return [...moviesToFilter];
  return moviesToFilter.filter((movie) => String(movie.title || "").toLowerCase().includes(normalized));
}

function hasDuplicateMovie(moviesList, title, date) {
  const normalizedTitle = String(title || "").trim().toLowerCase();
  return moviesList.some((movie) => movie.date === date && movie.title.toLowerCase() === normalizedTitle);
}

function render() {
  const visible = filterMoviesByTitle(orderMovies(movies, newestFirst), titleFilter);
  list.innerHTML = "";
  exportBtn.hidden = movies.length === 0;
  listControls.hidden = movies.length === 0;
  emptyMsg.hidden = visible.length !== 0;
  emptyMsg.textContent = movies.length === 0 ? "No movies yet." : "No movies match your filter.";
  sortBtn.textContent = newestFirst ? "Oldest first" : "Newest first";
  sortStatus.textContent = newestFirst ? "Showing: Newest first" : "Showing: Oldest first";

  for (const movie of visible) {
    const li = document.createElement("li");
    li.className = "movie-item";

    const info = document.createElement("div");
    info.className = "movie-info";

    if (movie.poster) {
      const img = document.createElement("img");
      img.className = "movie-poster";
      img.src = movie.poster;
      img.alt = "";
      info.appendChild(img);
    }

    const text = document.createElement("div");
    text.className = "movie-text";

    const title = document.createElement("span");
    title.className = "movie-title";
    title.textContent = movie.title;

    const date = document.createElement("span");
    date.className = "movie-date";
    date.textContent = movie.date;

    text.appendChild(title);
    text.appendChild(date);
    info.appendChild(text);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "delete-btn";
    del.textContent = "Delete";
    del.addEventListener("click", () => {
      movies = movies.filter((m) => m !== movie);
      saveMovies();
      render();
    });

    li.appendChild(info);
    li.appendChild(del);
    list.appendChild(li);
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("title").value.trim();
  const date = document.getElementById("date").value;
  if (!title || !date) return;

  if (hasDuplicateMovie(movies, title, date)) {
    formMessage.textContent = "This movie is already in your list for that date.";
    formMessage.hidden = false;
    return;
  }

  const info = await fetchMovieInfo(title);
  const movie = { title: info.title, date, poster: info.poster };
  movies.push(movie);
  saveMovies();
  render();
  form.reset();
  formMessage.textContent = "";
  formMessage.hidden = true;
});

filterInput.addEventListener("input", (e) => {
  titleFilter = e.target.value;
  render();
});

clearBtn.addEventListener("click", () => {
  if (!confirm("Remove all movies?")) return;
  movies = [];
  saveMovies();
  render();
});

sortBtn.addEventListener("click", () => {
  newestFirst = !newestFirst;
  render();
});

exportBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(orderMovies(movies, true), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "movies.json";
  a.click();
  URL.revokeObjectURL(url);
});

loadMovies();
