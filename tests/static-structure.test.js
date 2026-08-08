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
