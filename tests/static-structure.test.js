import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const readProjectFile = (fileName) => readFileSync(join(projectRoot, fileName), 'utf8');

test('index.html exposes setup and game views with accessible page structure', () => {
  const html = readProjectFile('index.html');

  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /name="description"/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /id="setup-view"/);
  assert.match(html, /id="game-view"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /<label\b/);
  assert.match(html, /type="module"/);
  assert.match(html, /建立案件/);
  assert.match(html, /每一筆猜測，都是一份證據/);
  assert.match(html, /inputmode="numeric"/);
  assert.match(html, /maxlength="80"/);
});

test('styles.css includes responsive, focus, touch, and reduced-motion rules', () => {
  const css = readProjectFile('styles.css');

  assert.match(css, /@media\s*\([^)]*max-width/);
  assert.match(css, /prefers-reduced-motion\s*:\s*reduce/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /min-height\s*:\s*44px/);
});

test('main.js imports the state, storage, UI, and audio modules', () => {
  const main = readProjectFile('src/main.js');

  for (const moduleName of ['game-state.js', 'storage.js', 'ui.js', 'audio.js']) {
    assert.match(main, new RegExp(`from ['"]\\./${moduleName}['"]`));
  }
});

test('finished screen exposes the focus target used by main.js', () => {
  const ui = readProjectFile('src/ui.js');
  const main = readProjectFile('src/main.js');

  assert.match(ui, /<button[^>]*id="new-game-button"[^>]*data-action="new-game"/);
  assert.match(main, /#new-game-button/);
});

test('guess input handler synchronizes the accessible digit-slot label', () => {
  const main = readProjectFile('src/main.js');
  const inputHandler = main.match(
    /if \(event\.target\.id === 'guess-input'\) \{([\s\S]*?)\n    \}\n    if \(event\.target\.id === 'note-input'/,
  )?.[1];

  assert.ok(inputHandler, 'guess-input input handler 應存在');
  assert.match(inputHandler, /syncInputDisplay\(\);/);
});

test('keypad actions return focus to the guess input', () => {
  const main = readProjectFile('src/main.js');
  const clickHandler = main.match(
    /root\.addEventListener\('click', \(event\) => \{([\s\S]*?)\n  \}\);\n\n  render\(\);/,
  )?.[1];

  assert.ok(clickHandler, 'click handler 應存在');
  for (const actionPattern of [
    /if \(target\.dataset\.digit\) \{[\s\S]*?focusElement\(root, '#guess-input'\);[\s\S]*?return;/,
    /if \(target\.dataset\.action === 'backspace'\) \{[\s\S]*?focusElement\(root, '#guess-input'\);[\s\S]*?return;/,
    /if \(target\.dataset\.action === 'clear-input'\) \{[\s\S]*?focusElement\(root, '#guess-input'\);[\s\S]*?return;/,
  ]) {
    assert.match(clickHandler, actionPattern);
  }
});

test('guess input paths preserve non-digit characters for core validation', () => {
  const main = readProjectFile('src/main.js');

  assert.match(main, /model\.input = guess\.slice\(0, model\.state\.settings\.length\);/);
  assert.match(main, /model\.input = event\.target\.value\.slice\(0, limit\);/);
  assert.doesNotMatch(main, /model\.input = guess\.replace\(\/\[\^0-9\]\//);
  assert.doesNotMatch(main, /model\.input = event\.target\.value\.replace\(\/\[\^0-9\]\//);
});

test('Task 3 production files are present', () => {
  for (const fileName of [
    'index.html',
    'styles.css',
    'src/ui.js',
    'src/audio.js',
    'src/main.js',
  ]) {
    assert.equal(existsSync(join(projectRoot, fileName)), true, `${fileName} 應存在`);
  }
});
