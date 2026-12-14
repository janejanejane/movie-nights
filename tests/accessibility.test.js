const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');

test('title and date inputs have associated labels', () => {
  assert.match(html, /<label[^>]*for="title"[^>]*>.*<\/label>/i, 'title input should have a label');
  assert.match(html, /<label[^>]*for="date"[^>]*>.*<\/label>/i, 'date input should have a label');
  assert.match(html, /<input[^>]*id="title"[^>]*>/i, 'title input should exist');
  assert.match(html, /<input[^>]*id="date"[^>]*>/i, 'date input should exist');
});

test('keyboard focus is visibly styled for form inputs', () => {
  assert.match(css, /#movie-form input:focus\s*\{[\s\S]*?outline\s*:/, 'form inputs should have a visible focus outline');
  assert.match(css, /#movie-form input:focus\s*\{[\s\S]*?outline-offset\s*:/, 'form input focus should have outline offset');
});
