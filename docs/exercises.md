# Agentic engineering exercises

Pick a task, confirm a logged ticket exists in `docs/tasks/` (or a referenced issue; log it first if missing), run `/practice <prompt>`, read the test the agent writes, approve it, and let the loop finish. Verify with `npm test`, `npm run test:e2e` (with `npm run serve` running), and `git diff`. Never commit unless explicitly asked.

## 1. Sort toggle

Prompt: `/practice Add a button that toggles the movie list between newest-first and oldest-first order.`

Acceptance criteria:
- A button labeled "Newest first" / "Oldest first" toggles the displayed order.
- The stored data is not changed by toggling.
- A unit test covers the ordering helper and a Cypress spec checks both visible orders.

## 2. Title filter

Prompt: `/practice Add a case-insensitive title filter input above the movie list.`

Acceptance criteria:
- Typing filters the visible movies to titles containing the query.
- Clearing the input restores the full list.
- Unit tests cover the filter helper; a Cypress spec types, filters, and clears.

## 3. Duplicate prevention

Prompt: `/practice Prevent adding a movie with the same title and date twice.`

Acceptance criteria:
- Adding the same title and date twice leaves one entry.
- A brief message tells the user the movie is already present.
- A unit test covers the duplicate check and a Cypress spec adds twice and asserts one row.

## 4. Clear all with confirm

Prompt: `/practice Add a Clear all button that removes every movie only after confirmation.`

Acceptance criteria:
- Confirming removes all movies and shows the empty state.
- Cancelling leaves the list unchanged.
- Unit tests stub `confirm`; a Cypress spec covers confirm and cancel.

## 5. Accessible form labels

Prompt: `/practice Add accessible labels and keyboard focus styles to the title and date inputs.`

Acceptance criteria:
- Each input has a `<label>` associated by `for`/`id`.
- Keyboard focus is visibly styled.
- A Cypress spec checks label associations and tab focus order.

## Adding your own task

Copy `docs/tasks/TEMPLATE.md` to `docs/tasks/<name>.md`, fill in every section, then run `/practice @docs/tasks/<name>.md`. Keep tasks small enough to finish in one loop.
