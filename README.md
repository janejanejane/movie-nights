# Saturday Movie Nights

A full-stack app for tracking movies watched on Saturdays: vanilla HTML/CSS/JS frontend on Cloudflare Workers + D1 + Workers AI + OMDb. No framework, no build step.

## Architecture

- `worker.js` — single Worker: routes `/api/*` to handlers, gates all non-demo page/asset requests behind auth, otherwise serves static assets.
- `functions/api/movies.js` — D1 CRUD (`GET/POST/DELETE /api/movies`).
- `functions/api/auth.js` — password login (`POST /api/auth`) setting an `HttpOnly`, `Secure` `mn_auth` cookie (SHA-256 of `APP_PASSWORD`).
- `functions/api/movie.js` — OMDb proxy; reads `OMDB_API_KEY` server-side so the key never reaches the browser.
- `functions/api/ai/shared.js` — shared Workers AI runner; normalizes string or object model responses.
- `functions/api/ai/parse.js` — “Smart add” parse endpoint: natural-language note → `{title, date}` via Workers AI; returns debug details on failure. (The Smart add UI auto-adds on success and clears the note.)
- `functions/api/ai/recommend.js` — “Recommend next”: 3 picks with reasons from your watch history via Workers AI.
- `background.jpg` — background photo by Corina Rainer on Unsplash (attribution shown in the fixed footer).
- `migrations/0001_create_movies.sql` — D1 `movies` table.

## Setup on Cloudflare (one-time)

1. Create two D1 databases:
   ```bash
   npx wrangler d1 create movie-nights
   npx wrangler d1 create movie-nights-demo
   ```
2. Put each `database_id` into `wrangler.toml` (`movie-nights`) and `wrangler.demo.toml` (`movie-nights-demo`) replacing `REPLACE_WITH_MAIN_D1_ID` / `REPLACE_WITH_DEMO_D1_ID`.
3. Apply the migration to both:
   ```bash
   npx wrangler d1 execute movie-nights --remote --file=migrations/0001_create_movies.sql
   npx wrangler d1 execute movie-nights-demo --remote --file=migrations/0001_create_movies.sql
   ```
4. Set secrets on main (`movie-nights`):
   ```bash
   npx wrangler secret put APP_PASSWORD
   npx wrangler secret put OMDB_API_KEY
   ```
   Set `OMDB_API_KEY` on demo (`movie-nights-demo`) too:
   ```bash
   npx wrangler secret put OMDB_API_KEY --config wrangler.demo.toml
   ```
   (Or add them in dashboard → Workers & Pages → your project → Settings → Variables and Secrets.)
5. Deploy:
   ```bash
   npx wrangler deploy
   npx wrangler deploy --config wrangler.demo.toml
   ```

`DEMO_MODE` (`"false"` main / `"true"` demo) is set via `[vars]`. `[ai] binding = "AI"` provides Workers AI (no external AI key/subscription).

## Protection model

- **Main (`movie-nights`):** unauthenticated visitors get only a login page — no app HTML, JS, or data is served. After `POST /api/auth`, the `mn_auth` cookie unlocks the app and `/api/*`. All read and write endpoints require auth.
- **Demo (`movie-nights-demo`):** public, no password, own persistent D1 database; `DEMO_MODE="true"` skips auth. A `demo.*` hostname also auto-enables demo mode in local/static mode.

## Run locally

- Static mode (no API, localStorage fallback): `npm run serve` → http://localhost:4173, or http://localhost:4173/index.html?demo=1 for demo.
- Full-stack mode (D1, OMDb, AI, auth): `npx wrangler dev` with `.dev.vars` (gitignored):
  ```env
  APP_PASSWORD=your_password
  OMDB_API_KEY=your_omdb_key
  ```
  Local D1 is created automatically by Wrangler; apply migration with `--local`:
  ```bash
  npx wrangler d1 execute movie-nights --local --file=migrations/0001_create_movies.sql
  ```

## Deploy on git push

1. Push this repo to GitHub.
2. Cloudflare dashboard → Workers & Pages → Create → import the GitHub repo.
3. Configure: Build command _(none)_; Deploy command `npx wrangler deploy` (main) or `npx wrangler deploy --config wrangler.demo.toml` (demo); production branch `main`.
4. Add a custom subdomain (domain DNS must be on Cloudflare): Worker → Settings → Domains & Routes → Add → Custom domain.
5. Push to deploy. `.assetsignore` excludes dev/test/backend source files from asset upload.

## Tests

- `npm test` — Node unit tests (`tests/*.test.js`)
- `npm run test:e2e` — Cypress e2e (`cypress/e2e/*.cy.js`); start `npm run serve` first
- `npm run cy:open` — interactive Cypress

CI (`.github/workflows/ci.yml`) runs unit + Cypress E2E on push/PR (Node 22, Chrome).

## Agentic setup

`AGENTS.md` contains repo rules for agents. `opencode.json` loads those rules and denies access to `config.js`.

- `/practice <prompt>` — TDD loop with test-approval gate (`.opencode/commands/practice.md`)
- `/review` — read-only review of current changes (`.opencode/commands/review.md`)

`docs/exercises.md` and `docs/tasks/TEMPLATE.md` provide small practice tasks; confirm a logged ticket in `docs/tasks/` (or a referenced issue) before fixing an issue.
