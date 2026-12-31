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
const pagination = document.getElementById("pagination");
const pagePrev = document.getElementById("page-prev");
const pageStatus = document.getElementById("page-status");
const pageNext = document.getElementById("page-next");

const PAGE_SIZE = 3;
let movies = [];
let newestFirst = true;
let titleFilter = "";
let currentPage = 1;
let totalPages = 1;
let useApi = false;
let authRequired = false;

async function fetchMovieInfo(title) {
  const fallback = { title, poster: "", found: false };
  try {
    const res = await fetch(`/api/movie?title=${encodeURIComponent(title)}`);
    const data = await res.json();
    if (data && data.found) {
      return {
        title: data.title || title,
        poster: data.poster || "",
        found: true
      };
    }
  } catch (_) {}
  return fallback;
}

async function loadMovies() {
  // Prefer server API (D1). Falls back to static JSON + localStorage for offline/static mode.
  try {
    const res = await fetch("/api/movies");
    if (res.status === 401) {
      authRequired = true;
      useApi = true;
      const panel = document.getElementById("login-panel");
      const main = document.getElementById("app-main");
      if (panel) panel.hidden = false;
      if (main) main.hidden = true;
      movies = [];
      render();
      return;
    }
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        useApi = true;
        authRequired = false;
        const panel = document.getElementById("login-panel");
        const main = document.getElementById("app-main");
        if (panel) panel.hidden = true;
        if (main) main.hidden = false;
        movies = data.map((m) => ({ id: m.id, date: m.date, title: m.title, poster: m.poster || "" }));
        render();
        backfillPosters();
        return;
      }
    }
  } catch (_) {}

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
    merged.push({ id: m.id, date: m.date, title: m.title, poster: m.poster || "" });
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

const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = document.getElementById("login-password").value;
    const message = document.getElementById("login-message");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password })
      });
      if (!res.ok) {
        message.textContent = "Wrong password.";
        message.hidden = false;
        return;
      }
      message.hidden = true;
      await loadMovies();
    } catch (_) {
      message.textContent = "Could not sign in.";
      message.hidden = false;
    }
  });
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

async function addMovie(title, date) {
  if (hasDuplicateMovie(movies, title, date)) {
    formMessage.textContent = "This movie is already in your list for that date.";
    formMessage.hidden = false;
    return false;
  }

  const info = await fetchMovieInfo(title);
  const movie = { title: info.title, date, poster: info.poster };
  if (useApi) {
    try {
      const res = await fetch("/api/movies", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: movie.title, date: movie.date, poster: movie.poster })
      });
      if (res.ok) {
        const created = await res.json();
        if (created && created.id != null) movie.id = created.id;
      }
    } catch (_) {}
  }
  movies.push(movie);
  currentPage = 1;
  saveMovies();
  render();
  form.reset();
  formMessage.textContent = "";
  formMessage.hidden = true;
  return true;
}

function render() {
  const visible = filterMoviesByTitle(orderMovies(movies, newestFirst), titleFilter);
  totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  currentPage = Math.min(Math.max(1, currentPage), totalPages);
  const pageItems = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  list.innerHTML = "";
  exportBtn.hidden = movies.length === 0;
  listControls.hidden = movies.length === 0;
  if (aiRecommendBtn) aiRecommendBtn.hidden = movies.length === 0;
  emptyMsg.hidden = visible.length !== 0;
  emptyMsg.textContent = movies.length === 0 ? "No movies yet." : "No movies match your filter.";
  sortBtn.textContent = newestFirst ? "Oldest first" : "Newest first";
  sortStatus.textContent = newestFirst ? "Showing: Newest first" : "Showing: Oldest first";
  pagination.hidden = totalPages <= 1;
  pageStatus.textContent = `Page ${currentPage} of ${totalPages}`;
  pagePrev.disabled = currentPage <= 1;
  pageNext.disabled = currentPage >= totalPages;

  for (const movie of pageItems) {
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
    del.addEventListener("click", async () => {
      if (useApi && movie.id != null) {
        try { await fetch(`/api/movies?id=${encodeURIComponent(movie.id)}`, { method: "DELETE" }); } catch (_) {}
      }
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
  await addMovie(title, date);
});

filterInput.addEventListener("input", (e) => {
  titleFilter = e.target.value;
  currentPage = 1;
  render();
});

clearBtn.addEventListener("click", async () => {
  if (!confirm("Remove all movies?")) return;
  if (useApi) {
    await Promise.all(movies.filter((m) => m.id != null).map((m) =>
      fetch(`/api/movies?id=${encodeURIComponent(m.id)}`, { method: "DELETE" }).catch(() => {})
    ));
  }
  movies = [];
  currentPage = 1;
  saveMovies();
  render();
});

sortBtn.addEventListener("click", () => {
  newestFirst = !newestFirst;
  currentPage = 1;
  render();
});

pagePrev.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage -= 1;
    render();
  }
});

pageNext.addEventListener("click", () => {
  if (currentPage < totalPages) {
    currentPage += 1;
    render();
  }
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

const smartAddModal = document.getElementById("smart-add-modal");
const smartAddOpen = document.getElementById("smart-add-open");
const smartAddClose = document.getElementById("smart-add-close");
const aiNote = document.getElementById("ai-note");
function closeSmartAdd() {
  if (smartAddModal) smartAddModal.hidden = true;
  if (aiNote) aiNote.value = "";
}
if (smartAddOpen && smartAddModal) {
  smartAddOpen.addEventListener("click", () => { smartAddModal.hidden = false; });
}
if (smartAddClose && smartAddModal) {
  smartAddClose.addEventListener("click", closeSmartAdd);
}

const aiParseForm = document.getElementById("ai-parse-form");
if (aiParseForm) {
  aiParseForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = document.getElementById("ai-note").value.replace(/\s+/g, " ").trim();
    if (!text) return;
    try {
      console.log("[smart-add] request:", text);
      const res = await fetch("/api/ai/parse", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text })
      });
      const data = await res.json().catch(() => ({}));
      console.log("[smart-add] response:", res.status, data);
      if (!res.ok || !data.title) {
        const base = data.error || "Could not parse note.";
        const details = data.details ? `\n${data.details}` : "";
        formMessage.textContent = `${base}${details}`;
        formMessage.hidden = false;
        return;
      }
      const added = await addMovie(String(data.title).trim(), data.date || "");
      if (added) closeSmartAdd();
    } catch (err) {
      console.error("[smart-add] error:", err);
      const details = err && err.stack ? err.stack : String(err);
      formMessage.textContent = `Could not parse note.\n${details}`;
      formMessage.hidden = false;
    }
  });
}

const aiRecommendBtn = document.getElementById("ai-recommend-btn");
if (aiRecommendBtn) {
  aiRecommendBtn.addEventListener("click", async () => {
    const results = document.getElementById("ai-recommend-results");
    results.textContent = "Thinking...";
    try {
      const res = await fetch("/api/ai/recommend", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ titles: movies.map((m) => m.title) })
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data)) {
        results.textContent = data.error || "No recommendations right now.";
        return;
      }
      results.innerHTML = "";
      for (const pick of data) {
        const p = document.createElement("p");
        p.textContent = `${pick.title} — ${pick.reason}`;
        results.appendChild(p);
      }
      if (!data.length) results.textContent = "No recommendations right now.";
    } catch (_) {
      results.textContent = "No recommendations right now.";
    }
  });
}

loadMovies();
