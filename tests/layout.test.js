const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

function getBlock(selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(esc + '\\s*\\{([\\s\\S]*?)\\}', 'm');
  const m = css.match(re);
  return m ? m[1] : null;
}

function getMediaBlock(query) {
  const esc = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('@media\\s*\\(' + esc + '\\)\\s*\\{([\\s\\S]*?)\\n\\}', 'm');
  const m = css.match(re);
  return m ? m[1] : null;
}

function hasDecl(block, prop, value) {
  if (!block) return false;
  const re = new RegExp(prop + '\\s*:\\s*' + value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*;', 'i');
  return re.test(block);
}

test('HTML has form and empty message panels', () => {
  assert.match(html, /class="form-panel"/);
  assert.match(html, /class="list-panel"/);
  assert.match(html, /id="movie-form"/);
  assert.match(html, /id="movie-list"/);
  assert.match(html, /id="empty-msg"[^>]*class="empty"/);
});

test('export button is in the list panel, not the header', () => {
  const header = html.match(/<header\b[\s\S]*?<\/header>/)[0];
  const listPanel = html.match(/<section class="list-panel">[\s\S]*?<\/section>/)[0];
  assert.ok(!header.includes('id="export-btn"'), 'export button should not be in the header');
  assert.ok(listPanel.includes('id="export-btn"'), 'export button should be in the list panel');
});

test('form panel is vertically centered like the empty state container', () => {
  const formPanel = getBlock('.form-panel');
  assert.ok(formPanel, '.form-panel block missing');
  assert.ok(hasDecl(formPanel, 'display', 'flex'), 'form-panel should be flex');
  assert.ok(hasDecl(formPanel, 'align-items', 'center'), 'form-panel should center vertically');
  assert.ok(hasDecl(formPanel, 'justify-content', 'center'), 'form-panel should center horizontally');
});

test('list panel centers content so empty message aligns with form', () => {
  const listPanel = getBlock('.list-panel');
  assert.ok(listPanel, '.list-panel block missing');
  assert.ok(hasDecl(listPanel, 'display', 'flex'), 'list-panel should be flex');
  assert.ok(hasDecl(listPanel, 'align-items', 'center'), 'list-panel should center vertically');
  assert.ok(hasDecl(listPanel, 'align-self', 'stretch'), 'list-panel should stretch to match form column height');
});

test('empty message has no offset margin', () => {
  const empty = getBlock('.empty');
  assert.ok(empty, '.empty block missing');
  assert.ok(hasDecl(empty, 'margin', '0'), 'empty message should have zero margin');
  assert.ok(!/margin-top/.test(empty), 'empty message should not have margin-top offset');
});

test('movie list takes full width and stays top-aligned when populated', () => {
  const list = getBlock('#movie-list');
  assert.ok(list, '#movie-list block missing');
  assert.ok(hasDecl(list, 'width', '100%'), 'movie list should span panel width');
  assert.ok(hasDecl(list, 'align-self', 'flex-start'), 'movie list should align to top when shown');
});

test('layout uses two columns on larger pages', () => {
  const layout = getBlock('.layout');
  assert.ok(layout, '.layout block missing');
  assert.ok(hasDecl(layout, 'display', 'grid'), 'layout should be grid');
  assert.ok(hasDecl(layout, 'grid-template-columns', '1fr 1fr'), 'layout should be two columns');
  assert.ok(/min-height\s*:\s*calc\(100vh\s*-\s*90px\)/.test(layout), 'layout should fill viewport height for vertical centering');
});

test('layout adapts for smaller page sizes', () => {
  const media = getMediaBlock('max-width: 800px');
  assert.ok(media, 'media query for small screens missing');
  assert.match(media, /\.layout\s*\{[\s\S]*?grid-template-columns\s*:\s*1fr\s*;/, 'small screens should use single column');
  assert.match(media, /\.layout\s*\{[\s\S]*?min-height\s*:\s*auto\s*;/, 'small screens should not force viewport height');
});

test('list controls and export button are hidden when the hidden attribute is present', () => {
  assert.match(css, /\.list-controls\[hidden\]\s*,\s*#export-btn\[hidden\]\s*\{[\s\S]*?display\s*:\s*none\s*;/, 'hidden controls and export button should not be displayed');
});