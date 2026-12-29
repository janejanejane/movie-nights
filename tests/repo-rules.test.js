const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('AGENTS.md gates issue fixes on a logged ticket', () => {
  const agents = fs.readFileSync('AGENTS.md', 'utf8');
  assert.ok(
    agents.includes('Before fixing an issue, confirm a logged ticket exists in `docs/tasks/` (or a referenced issue); log it first if missing.'),
    'AGENTS.md should require a logged ticket before issue fixes'
  );
});
