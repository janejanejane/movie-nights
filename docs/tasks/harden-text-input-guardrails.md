# Harden text input guardrails

## Goal
Reduce prompt-injection risk and malicious/malformed text input abuse across UI and API endpoints.

## Acceptance criteria
- Text fields enforce reasonable max lengths in UI and server-side validation.
- Movie API validates `title`/`date`/`poster` format and length; rejects malformed or oversized input.
- AI parse/recommend endpoints reject oversized input and use prompt-injection-resistant prompting (treat user content as untrusted data, not instructions).
- API error responses do not leak internal stack traces or raw model output to clients; server still logs full errors.
- Existing functionality continues to work for valid inputs.

## Edge cases
- Empty/whitespace-only fields.
- Very long note/title/password.
- Invalid date format or impossible-looking date strings.
- AI response includes prompt-injection text; endpoint should still only return parsed title/date JSON.
- Non-string JSON values.

## Out of scope
- Rate limiting / WAF / bot management infrastructure.
- Full auth redesign.
- New dependencies.
