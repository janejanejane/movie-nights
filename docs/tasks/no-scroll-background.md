# No vertical scroll on the initial background view

## Goal
Remove the unexpected vertical scrollbar introduced by the background/attribution change so the initial page fits in the viewport.

## Acceptance criteria
- On desktop and mobile viewports with no movies, the document does not scroll vertically.
- The Unsplash attribution remains visible without pushing content past the viewport.
- Test coverage: e2e viewport height check and layout CSS check for attribution positioning.

## Edge cases
- List grows with many movies and needs scrolling to reach older entries.
- Small mobile viewports where the two-column layout collapses to one column.

## Out of scope
- Deployment
- New dependencies
- Visual redesign
