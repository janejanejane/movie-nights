# Repository instructions

## What this is
A small vanilla HTML/CSS/JS app for tracking movies watched on Saturdays.
No framework, no build step, no new dependencies unless explicitly requested.

## Commands
- `npm run serve` — serve at http://localhost:4173 (Python 3)
- `npm test` — Node unit tests in `tests/*.test.js`
- `npm run test:e2e` — headless Cypress specs in `cypress/e2e/*.cy.js` (start `npm run serve` first)
- `npm run cy:open` — interactive Cypress (start `npm run serve` first)

## Rules
- Before fixing an issue, confirm a logged ticket exists in `docs/tasks/` (or a referenced issue); log it first if missing.
- Work test-first (TDD). Write the test before implementation.
- Show the complete test to the user with a plain-English explanation, then
  wait for explicit approval before writing or editing app code.
- Keep changes small and scoped to the requested task.
- Use descriptive test names (`test(...)`, `it(...)`) so tests are readable.
- Run `npm test` and `npm run test:e2e` after implementation; both must pass.
- Cypress 16: use `cy.env()` for secrets and `Cypress.expose()` for public
  config. Never use `Cypress.env()`.
- Do not swallow errors; when catching, log the full error (including stack) for debugging.
- `config.js` holds a private OMDb key. Never read, print, edit, or commit it.
  Use `config.example.js` for placeholders.
- Never commit unless explicitly asked.

## Definition of done
Tests pass, no unrelated changes, no secrets in the diff, short summary.
