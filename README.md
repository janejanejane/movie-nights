# Saturday Movie Nights

A minimal, dependency-free web app for tracking the movies you watch every Saturday. Movie data is stored in JSON, with new entries kept in the browser's local storage.

## Run locally

```bash
npm run serve
```

Open http://localhost:4173. The serve script uses Python 3's built-in HTTP server.

`movies.json` seeds the initial list. Additions and deletions are saved to local storage, and **Export JSON** downloads the current list as `movies.json`.

## Demo site

- Local demo data: open http://localhost:4173/index.html?demo=1 (or `?data=demo`). Demo mode uses `movies.demo.json` and separate `saturday-movies-demo` local storage.
- Deployed demo (Cloudflare): run `npx wrangler deploy --config wrangler.demo.toml`, then open the printed `*.workers.dev` URL (or your configured `demo.*` domain). A `demo.*` hostname also auto-enables demo mode.

### Poster images (optional)

Posters and corrected title capitalization come from OMDb. To enable them:

1. Get a free key at https://www.omdbapi.com/apikey.aspx
2. Copy `config.example.js` to `config.js`
3. Replace `YOUR_API_KEY_HERE` with your key

`config.js` is gitignored so keys are never committed. Without it the app still works, just without posters.

## Tests

- `npm test` — Node unit tests in `tests/*.test.js`
- `npm run cy:open` — interactive Cypress; run `npm run serve` first
- `npm run test:e2e` — headless Cypress specs in `cypress/e2e/*.cy.js`

Cypress specs include 600ms pauses between steps so you can watch them run; change the delay in `step()` at the top of `cypress/e2e/layout.cy.js`.

GitHub Actions runs both unit and Cypress E2E tests on push and pull requests (Node 22, Chrome).

## Agentic setup

`AGENTS.md` holds the repo rules for agents: work test-first, show tests for approval before touching app code, keep changes scoped, and never read or commit `config.js`. `opencode.json` loads those rules and denies access to `config.js`.

- `/practice <prompt>` — runs the TDD loop with a test approval gate (`.opencode/commands/practice.md`)
- `/review` — runs the read-only reviewer on the current changes (`.opencode/commands/review.md`)

`docs/exercises.md` lists short practice tasks, and `docs/tasks/TEMPLATE.md` is the template for custom tasks. Keep each task small enough to finish in one loop, and do not commit until you are satisfied with the diff.
