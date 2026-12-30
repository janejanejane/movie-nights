# Smart add auto-adds and clears input

## Goal
Make Smart add apply the parsed movie immediately and reset its input when closed.

## Acceptance criteria
- Successful smart-add parse auto-adds the movie (same as Add flow) and closes modal.
- Smart-add text input is cleared when modal closes (after success or Close/cancel).
- Error cases keep/show message as today; no duplicate add.

## Edge cases
- Parse succeeds but add fails/duplicates
- Close button with typed text
- Empty/whitespace input

## Out of scope
- New dependencies
- Visual redesign
