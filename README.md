# Saturday Movie Nights

A minimal, dependency-free web app for tracking movies watched on Saturdays. No framework, no build step.

## Installation

Prereqs: Python 3 (for local serving). Node.js 22+ only needed for tests/Cypress.

```bash
git clone <your-repo-url>
cd movie-nights
npm install   # optional; only for tests/Cypress
```

No runtime dependencies. The app is static files (`index.html`, `styles.css`, `app.js`).

## Run locally

```bash
npm run serve
```

Open http://localhost:4173.

## Data flow

- **Seed data:** On load, `app.js` fetches `movies.json` (or `movies.demo.json` in demo mode).
- **Local changes:** Add/delete actions are saved to browser `localStorage` (`saturday-movies`, or `saturday-movies-demo` in demo mode).
- **Merge/render:** The app merges seed + local entries, dedupes by `date|title`, sorts (newest-first by default), and renders the list. List controls/export are hidden when there are no movies.
- **Filter/sort:** UI-only; they do not mutate stored data.
- **Export JSON:** Downloads the current merged list (sorted newest-first) as `movies.json`. Export is the way to turn local changes into a file you can commit/back up.
- **OMDb (optional):** New entries/missing posters are resolved via `/api/movie` (a Cloudflare Pages Function) which reads `OMDB_API_KEY` server-side; the key is never sent to the browser.
- **Persistence note:** `localStorage` is per-browser/device. Clearing site data or switching browser/device loses local-only entries unless exported.

## Demo site

- **Local demo:** http://localhost:4173/index.html?demo=1 (also `?data=demo`). Uses `movies.demo.json` + separate `saturday-movies-demo` storage.

## Deploy on git push

Uses your existing Wrangler config; Cloudflare deploys automatically on push.

1. Push this repo to GitHub.
2. Cloudflare dashboard → Workers & Pages → Create → import the GitHub repo.
3. Configure build/deploy:
   - Build command: _(none)_
   - Deploy command: `npx wrangler deploy` (main) or `npx wrangler deploy --config wrangler.demo.toml` (demo)
   - Production branch: `main` (or your default branch)
4. Add a custom subdomain (domain DNS must be on Cloudflare):
   - Worker → Settings → Domains & Routes → Add → Custom domain
   - Enter e.g. `movies.yourdomain.com` (Cloudflare creates DNS + SSL)
5. Push to the production branch to deploy. PR/preview branches can be configured in Cloudflare if desired.

Notes: `.assetsignore` excludes dev/test files from deploy. A `demo.*` hostname auto-enables demo mode.

## Poster images (optional)

Posters and corrected title capitalization come from OMDb via a server-side proxy (`functions/api/movie.js`), so the key is not exposed to clients.

1. Get a free key at https://www.omdbapi.com/apikey.aspx
2. Cloudflare dashboard → Workers & Pages → your project → Settings → Variables and Secrets → add `OMDB_API_KEY` (Secret).
3. Redeploy (push). No build step needed.

Without the secret set, the app works with no posters. For local dev with posters, run `npx wrangler pages dev .` (with `OMDB_API_KEY` in `.dev.vars`) instead of `npm run serve`.

## Tests

- `npm test` — Node unit tests (`tests/*.test.js`)
- `npm run test:e2e` — Cypress e2e (`cypress/e2e/*.cy.js`); start `npm run serve` first
- `npm run cy:open` — interactive Cypress

CI (`.github/workflows/test.yml`) runs unit + Cypress E2E on push/PR (Node 22, Chrome).

## Agentic setup

`AGENTS.md` contains repo rules for agents. `opencode.json` loads those rules and denies access to `config.js`.

- `/practice <prompt>` — TDD loop with test-approval gate (`.opencode/commands/practice.md`)
- `/review` — read-only review of current changes (`.opencode/commands/review.md`)

`docs/exercises.md` and `docs/tasks/TEMPLATE.md` provide small practice tasks.
