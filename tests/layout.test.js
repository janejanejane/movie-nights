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

test('login panel and app main are hidden when the hidden attribute is present', () => {
  assert.match(css, /\[hidden\]\s*\{[\s\S]*?display\s*:\s*none\s*!important\s*;/, 'elements with hidden attribute must override display:flex/grid');
  assert.match(html, /id="login-panel"[^>]*hidden/, 'login panel should start hidden');
});

test('active theme uses a vivid accent and animated button feedback', () => {
  const root = getBlock(':root');
  assert.ok(root, ':root block missing');
  const accent = root.match(/--accent\s*:\s*(#[0-9a-f]{3,8})/i);
  assert.ok(accent, 'accent color should be defined');
  const hex = accent[1].slice(1);
  const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex.slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16), g = parseInt(full.slice(2, 4), 16), b = parseInt(full.slice(4, 6), 16);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  assert.ok((max - min) / max >= 0.6, 'accent should be vivid, not muted');
  assert.match(css, /(?:^|\n)button\s*\{[^}]*transition\s*:/m, 'buttons should transition on interaction');
  assert.match(css, /(?:body|\.page-header)\s*\{[\s\S]*?gradient\s*\(/, 'theme should use a gradient backdrop');
});

test('smart-add modal form fills its parent width', () => {
  const block = getBlock('#ai-parse-form');
  assert.ok(block, '#ai-parse-form block missing');
  assert.ok(hasDecl(block, 'width', '100%'), 'modal form should fill parent width');
  assert.ok(!/max-width/.test(block), 'modal form should not cap its width');
});

test('filter controls keep label and input on one centered row', () => {
  const block = getBlock('.filter-controls');
  assert.ok(block, '.filter-controls block missing');
  assert.ok(hasDecl(block, 'flex-wrap', 'nowrap'), 'filter controls should not wrap label and input onto separate rows');
  assert.ok(hasDecl(block, 'align-items', 'center'), 'filter label and input should be vertically centered');
});

test('filter label and input keep a stable aligned width', () => {
  const label = getBlock('.filter-controls label');
  assert.ok(label, '.filter-controls label block missing');
  assert.ok(hasDecl(label, 'flex-shrink', '0'), 'filter label should not shrink');
  assert.ok(hasDecl(label, 'white-space', 'nowrap'), 'filter label should stay on one line');

  const input = css.match(/(?:^|\n)\.filter-controls input\s*\{([\s\S]*?)\}/)?.[1];
  assert.ok(input, '.filter-controls input block missing');
  assert.ok(hasDecl(input, 'width', '10rem'), 'filter input should be 10rem instead of 100%');
  assert.ok(hasDecl(input, 'flex', '0 1 10rem'), 'filter input should shrink only when needed');
});

test('body uses the Corina Rainer background photo', () => {
  const body = getBlock('body');
  assert.ok(body, 'body block missing');
  assert.match(body, /background-image\s*:[^;]*url\(['"]?background\.jpg['"]?\)/, 'body should use the local background photo');
  assert.ok(hasDecl(body, 'background-size', 'cover'), 'background photo should cover the viewport');
  assert.ok(hasDecl(body, 'background-attachment', 'fixed'), 'background photo should stay fixed while scrolling');
});

test('page includes the exact Unsplash attribution', () => {
  assert.match(
    html,
    /Photo by <a href="https:\/\/unsplash\.com\/@corina_rainer_\?utm_source=unsplash&amp;utm_medium=referral&amp;utm_content=creditCopyText">Corina Rainer<\/a> on <a href="https:\/\/unsplash\.com\/photos\/white-rice-on-red-tray-P2wLo_PzHjU\?utm_source=unsplash&amp;utm_medium=referral&amp;utm_content=creditCopyText">Unsplash<\/a>/,
    'exact requested attribution should be present'
  );
});

test('photo attribution is positioned without adding page height', () => {
  const credit = getBlock('.photo-credit');
  assert.ok(credit, '.photo-credit block missing');
  assert.ok(hasDecl(credit, 'position', 'fixed'), 'photo credit should be fixed so it does not add document height');
  assert.ok(hasDecl(credit, 'bottom', '0.5rem'), 'photo credit should sit at the bottom of the viewport');
});