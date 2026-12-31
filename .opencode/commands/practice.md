---
description: Practice TDD on a small task with a test approval gate
agent: build
---

Task: $ARGUMENTS

1. Restate the task, confirm a logged ticket exists in `docs/tasks/` (or a referenced issue; log it first if missing), and list 2-4 acceptance criteria.
2. Write the test(s) first: a Node test in `tests/*.test.js` and/or a Cypress spec in `cypress/e2e/*.cy.js`. Use descriptive names.
3. Show the complete test code and a plain-English explanation of what it checks. Then STOP and ask: "Approve test?" Do not create or edit any app source file, and do not run implementation, until the user explicitly approves. If the user asks for changes, revise only the test and show it again.
4. After approval, run the new test(s) and confirm they fail for the expected reason. Report the failure briefly.
5. Make the smallest app-code change that makes them pass.
6. Run `npm test`. Start `npm run serve` in the background, run `npm run test:e2e`, then stop the server. Fix only what is needed to get both green.
7. Call the `reviewer` subagent on the diff. Fix its valid findings and re-run both suites.
8. Show the final diff and a short summary. Do not commit.

Keep changes scoped to the task and never touch `config.js`.
