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

test('styles.css keeps the setter password input inside the shared full-width field rule', () => {
  const css = readProjectFile('styles.css');

  assert.match(css, /select,\s*input\[type="text"\],\s*input\[type="password"\],\s*textarea\s*\{\s*width:\s*100%/);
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

test('setup error exposes a programmatic focus target', () => {
  const html = readProjectFile('index.html');
  const ui = readProjectFile('src/ui.js');

  assert.match(html, /id="setup-error"[^>]*tabindex="-1"/);
  assert.match(ui, /id="setup-error"[^>]*tabindex="-1"/);
});

test('setup templates expose 2 through 6 digit length options', () => {
  const html = readProjectFile('index.html');
  const ui = readProjectFile('src/ui.js');

  for (const length of [2, 3, 4, 5, 6]) {
    assert.match(html, new RegExp(`name="length" value="${length}"`));
    assert.match(ui, new RegExp(`\\b${length}\\b`));
  }
});

test('main.js wires setter confirmation and handoff start through the core interfaces', () => {
  const main = readProjectFile('src/main.js');

  assert.match(main, /createGame,\s*setSecret,\s*beginGuessing,\s*submitGuess/);
  assert.match(main, /const secret = String\(new FormData\(form\)\.get\('secret'\) \|\| ''\);/);
  assert.match(main, /state:\s*setSecret\(model\.state,\s*secret\)/);
  assert.match(main, /render\('#begin-guessing-button'\)/);
  assert.match(main, /render\('#secret-input'\)/);
  assert.match(main, /target\.dataset\.action === 'begin-guessing'/);
  assert.match(main, /state:\s*beginGuessing\(model\.state\)/);
  assert.match(main, /render\('#guess-input'\)/);
});

test('guess input handler synchronizes the accessible digit-slot label', () => {
  const main = readProjectFile('src/main.js');
  const inputHandler = main.match(
    /if \(event\.target\.id === 'guess-input'\) \{([\s\S]*?)\n    \}\n    if \(event\.target\.id === 'note-input'/,
  )?.[1];

  assert.ok(inputHandler, 'guess-input input handler 應存在');
  assert.match(inputHandler, /syncInputDisplay\(\);/);
});

test('guess keydown leaves digit entry to the native input event', () => {
  const main = readProjectFile('src/main.js');
  const keydownHandler = main.match(
    /root\.addEventListener\('keydown', \(event\) => \{([\s\S]*?)\n  \}\);/,
  )?.[1];

  assert.ok(keydownHandler, 'keydown handler 應存在');
  assert.doesNotMatch(keydownHandler, /appendDigit\(event\.key\)/);
  assert.match(keydownHandler, /event\.key === 'Backspace'/);
});

test('styles.css keeps the latest result visible on narrow screens', () => {
  const css = readProjectFile('styles.css');

  assert.match(css, /\.latest-result\s*\{[\s\S]*position:\s*sticky/);
  assert.match(css, /\.latest-result__score/);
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

test('Task 4 delivery documents and static-site files are present', () => {
  for (const fileName of [
    'README.md',
    'docs/PLAN.md',
    'docs/ART-DIRECTION.md',
    'docs/TEST-PLAN.md',
    'CONTRIBUTING.md',
    'LICENSE',
    'robots.txt',
    'sitemap.xml',
  ]) {
    assert.equal(existsSync(join(projectRoot, fileName)), true, `${fileName} 應存在`);
  }
});

test('README covers the game rules, local play, commands, deployment, and limitations', () => {
  const readme = readProjectFile('README.md');

  for (const section of ['遊戲介紹', '核心特色', 'A／B 規則', '操作方式', '安裝與執行', '專案結構', '測試方式', '靜態網站部署', '已知限制', '授權']) {
    assert.match(readme, new RegExp(`^## .*${section}`, 'm'));
  }
  assert.match(readme, /A.*同數字同位置/);
  assert.match(readme, /B.*同數字不同位置/);
  assert.match(readme, /單人模式/);
  assert.match(readme, /同一台裝置輪流對戰/);
  assert.match(readme, /npm test/);
  assert.match(readme, /python -m http\.server 4173/);
  assert.match(readme, /example\.com\/case-four/);
  assert.match(readme, /跨裝置.*後端/);
});

test('Task 3 documents the setter flow and 2 through 6 digit options', () => {
  const readme = readProjectFile('README.md');
  const plan = readProjectFile('docs/PLAN.md');
  const testPlan = readProjectFile('docs/TEST-PLAN.md');
  const artDirection = readProjectFile('docs/ART-DIRECTION.md');
  const documentation = `${readme}\n${plan}\n${testPlan}\n${artDirection}`;

  assert.match(readme, /2、3、4、5、6/);
  assert.match(readme, /第一位/);
  assert.match(readme, /出題/);
  assert.match(readme, /交接/);
  assert.match(plan, /setter/);
  assert.match(artDirection, /handoff/);
  assert.match(documentation, /第一位.*不.*猜/s);
  assert.match(documentation, /密碼.*記憶體/);
});

test('project plan states scope, milestones, risks, and cross-device multiplayer boundary', () => {
  const plan = readProjectFile('docs/PLAN.md');

  for (const section of ['需求', '範圍', '非範圍', '使用者', '里程碑', '工作分解', '風險與緩解', '驗收條件']) {
    assert.match(plan, new RegExp(`^## .*${section}`, 'm'));
  }
  assert.match(plan, /跨裝置.*多人.*後端/);
  assert.match(plan, /不在首版/);
});

test('art direction defines options, the selected archive-room style, and visual constraints', () => {
  const artDirection = readProjectFile('docs/ART-DIRECTION.md');

  assert.match(artDirection, /類紙本推理檔案室/);
  assert.match(artDirection, /午夜數字電台/);
  assert.match(artDirection, /和紙數字簿/);
  assert.ok((artDirection.match(/#[0-9A-Fa-f]{6}\b/g) ?? []).length >= 4, '應至少列出 4 個 hex 色票');
  for (const keyword of ['字體策略', '版面', '元件', 'A／B 印章', 'RWD', '動畫原則', '禁止事項']) {
    assert.match(artDirection, new RegExp(keyword));
  }
  for (const forbiddenPattern of [/玻璃擬態/, /霓虹/, /巨大漸層/, /過度圓角/, /裝飾先於內容/]) {
    assert.match(artDirection, forbiddenPattern);
  }
});

test('test plan includes functional, manual, responsive, accessibility, and static-site checks', () => {
  const testPlan = readProjectFile('docs/TEST-PLAN.md');

  for (const section of ['功能測試', '手動測試', '桌機', '行動裝置', '無障礙', '靜態網站', '風險']) {
    assert.match(testPlan, new RegExp(`^## .*${section}`, 'm'));
  }
  assert.match(testPlan, /npm test/);
  assert.match(testPlan, /python -m http\.server 4173/);
  assert.match(testPlan, /http:\/\/127\.0\.0\.1:4173/);
  assert.match(testPlan, /瀏覽器/);
});

test('contributing guide and license document project rules', () => {
  const contributing = readProjectFile('CONTRIBUTING.md');
  const license = readProjectFile('LICENSE');

  assert.match(contributing, /feature\//);
  assert.match(contributing, /Conventional Commits/);
  assert.match(contributing, /zh-TW/);
  assert.match(contributing, /TDD|測試驅動/);
  assert.match(contributing, /秘密|憑證/);
  assert.match(license, /MIT License/);
  assert.match(license, /Case Four contributors/);
});

test('robots and sitemap provide replaceable deployment examples', () => {
  const robots = readProjectFile('robots.txt');
  const sitemap = readProjectFile('sitemap.xml');

  assert.match(robots, /Sitemap:\s*https:\/\/example\.com\/case-four\/sitemap\.xml/);
  assert.match(sitemap, /<urlset[^>]+>/);
  assert.match(sitemap, /<loc>https:\/\/example\.com\/case-four\/<\/loc>/);
});
