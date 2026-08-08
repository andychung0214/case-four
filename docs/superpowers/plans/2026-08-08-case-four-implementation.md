# 四格密令 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立可直接由靜態網站託管的「四格密令」猜數字遊戲，支援可調整位數、A／B 推理紀錄、單人模式與同一裝置輪流對戰。

**Architecture:** 使用原生 ES Modules 將遊戲規則、局面轉換、偏好儲存與 DOM 呈現分離。`game-engine.js` 不依賴 DOM，`game-state.js` 只接收不可變局面並回傳新局面，`ui.js` 負責語意化畫面，`main.js` 負責事件協調；瀏覽器只儲存偏好與最佳成績，不儲存未完成密碼。

**Tech Stack:** HTML5、CSS3、Vanilla JavaScript ES Modules、Node.js 內建 `node:test`、Web Audio API（可選）。

## Global Constraints

- 僅使用 HTML、CSS、Vanilla JavaScript；不得使用 React、Angular、Vue、TypeScript、後端服務或大型遊戲引擎。
- 首版多人模式為同一台裝置輪流遊玩；不得宣稱已支援跨裝置即時同步。
- 密碼長度支援 3、4、5、6 位，預設 4 位；允許玩家切換是否允許重複數字。
- A 代表同數字同位置，B 代表同數字不同位置；重複數字必須以可配對數量計算。
- 支援桌機鍵盤與行動觸控；觸控目標至少 44px，並提供可見鍵盤焦點。
- 中文文件、註解與 UI 文案遵守專案名詞翻譯規範；程式碼命名使用具語意英文。
- 不讀取、輸出、提交或推送 `.env`、憑證、Token 或私人金鑰。
- Commit 使用 Conventional Commits，描述使用 zh-TW，例如 `feat: 建立猜數字核心規則`。
- 每個工作單位都先寫可失敗的測試，執行命令確認紅燈，再寫最小實作並確認綠燈。

## File Map

- Create: `package.json` — Node 內建測試指令與 ES Module 設定。
- Create: `.gitignore` — 忽略依賴、快取、測試輸出與本機設定。
- Create: `index.html` — SEO、設定畫面、遊戲容器與語意化區塊。
- Create: `styles.css` — 案件紀錄簿視覺、RWD、動畫與無障礙狀態。
- Create: `src/game-engine.js` — 密碼建立、猜測驗證與 A／B 計算。
- Create: `src/game-state.js` — 建立局面、提交猜測、輪流玩家與勝負轉換。
- Create: `src/storage.js` — 偏好與最佳紀錄的安全儲存與讀取。
- Create: `src/ui.js` — 畫面模板、純格式化函式與 DOM 呈現。
- Create: `src/audio.js` — 不阻塞遊戲的短音效控制。
- Create: `src/main.js` — 事件註冊、表單流程與畫面協調。
- Create: `tests/game-engine.test.js` — 規則單元測試。
- Create: `tests/game-state.test.js` — 局面與輪流對戰測試。
- Create: `tests/storage.test.js` — 儲存介面測試。
- Create: `tests/ui.test.js` — UI 純格式化函式測試。
- Create: `tests/static-structure.test.js` — HTML、CSS、模組與必要文案靜態檢查。
- Create: `README.md`, `docs/PLAN.md`, `docs/ART-DIRECTION.md`, `docs/TEST-PLAN.md`, `CONTRIBUTING.md`, `LICENSE` — 交付文件。

---

### Task 1: 建立測試基礎與猜數字核心規則

**Files:**
- Create: `package.json`
- Create: `.gitignore`
- Create: `src/game-engine.js`
- Test: `tests/game-engine.test.js`

**Interfaces:**
- Produces `normalizeSettings(input) -> Settings`，將 `length` 限制為 3、4、5、6，將 `allowDuplicates` 轉為布林值。
- Produces `createSecret(length, allowDuplicates, random = Math.random) -> string`。
- Produces `validateGuess(guess, settings) -> { valid: boolean, error?: string }`。
- Produces `scoreGuess(secret, guess) -> { exact: number, misplaced: number }`。

- [ ] **Step 1: 建立測試套件與第一個失敗測試**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreGuess } from '../src/game-engine.js';

test('scoreGuess counts exact and misplaced digits', () => {
  assert.deepEqual(scoreGuess('4271', '1724'), { exact: 0, misplaced: 4 });
});
```

建立 `package.json`：

```json
{
  "name": "case-four",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test tests/*.test.js" }
}
```

- [ ] **Step 2: 執行紅燈測試**

Run: `npm test`

Expected: FAIL，原因是 `src/game-engine.js` 尚未提供 `scoreGuess`，不是測試語法錯誤。

- [ ] **Step 3: 補齊核心測試案例**

在同一測試檔加入以下行為：

```js
test('scoreGuess reports all exact digits as a win', () => {
  assert.deepEqual(scoreGuess('0123', '0123'), { exact: 4, misplaced: 0 });
});

test('scoreGuess handles repeated digits without double counting', () => {
  assert.deepEqual(scoreGuess('1122', '1211'), { exact: 1, misplaced: 2 });
});

test('validateGuess rejects wrong length and duplicate digits', () => {
  assert.equal(validateGuess('123', { length: 4, allowDuplicates: false }).valid, false);
  assert.equal(validateGuess('1123', { length: 4, allowDuplicates: false }).valid, false);
  assert.equal(validateGuess('1123', { length: 4, allowDuplicates: true }).valid, true);
});

test('createSecret returns the requested length and unique digits', () => {
  const values = [0.01, 0.12, 0.23, 0.34];
  const random = () => values.shift();
  const secret = createSecret(4, false, random);
  assert.equal(secret.length, 4);
  assert.equal(new Set(secret).size, 4);
});
```

- [ ] **Step 4: 執行紅燈並確認失敗原因**

Run: `npm test -- tests/game-engine.test.js`

Expected: FAIL on missing named exports or missing behavior from `game-engine.js`.

- [ ] **Step 5: 以最小實作讓核心測試通過**

Implement `scoreGuess` with one exact-position pass and one frequency-map pass for remaining digits. Implement `validateGuess` with string、位數、數字字元與重複檢查；`createSecret` 使用可注入的亂數函式並在不允許重複時重抽。

- [ ] **Step 6: 執行綠燈與重構檢查**

Run: `npm test -- tests/game-engine.test.js`

Expected: PASS，所有核心規則測試通過且無警告；只在綠燈後抽出共用常數與小函式。

- [ ] **Step 7: 提交核心規則里程碑**

```bash
git add package.json .gitignore src/game-engine.js tests/game-engine.test.js
git commit -m "feat: 建立猜數字核心規則"
```

### Task 2: 建立局面轉換與安全儲存

**Files:**
- Create: `src/game-state.js`
- Create: `src/storage.js`
- Test: `tests/game-state.test.js`
- Test: `tests/storage.test.js`

**Interfaces:**
- Produces `createGame(settings, random = Math.random) -> GameState`。
- Produces `submitGuess(state, guess, note = '') -> { state: GameState, result: GuessRecord }`；非法猜測以 `throw Error` 拒絕，不修改原局面。
- Produces `loadPreferences(storage) -> Preferences`、`savePreferences(storage, preferences) -> void`。
- Produces `loadBestScore(storage) -> number | null`、`saveBestScore(storage, score) -> void`。

- [ ] **Step 1: 先寫局面與儲存的失敗測試**

```js
test('submitGuess advances the active player after a non-winning guess', () => {
  const state = createGame({ length: 3, allowDuplicates: false, mode: 'versus', players: ['甲', '乙'] }, () => 0.01);
  const result = submitGuess(state, '234', '排除 2');
  assert.equal(result.result.exact, 0);
  assert.equal(result.state.currentPlayerIndex, 1);
  assert.equal(result.state.guesses[0].note, '排除 2');
  assert.equal(state.guesses.length, 0);
});

test('submitGuess ends the game and records the winner on an all-exact guess', () => {
  const state = createGame({ length: 3, allowDuplicates: false, mode: 'solo', players: ['我'] }, () => 0.01);
  const result = submitGuess(state, '012');
  assert.equal(result.state.phase, 'finished');
  assert.equal(result.state.winner, '我');
});
```

- [ ] **Step 2: 執行紅燈測試**

Run: `npm test -- tests/game-state.test.js tests/storage.test.js`

Expected: FAIL because `game-state.js` and `storage.js` do not yet export the requested functions.

- [ ] **Step 3: 補齊邊界測試**

加入：輪流模式 2–4 位玩家循環、結束後拒絕再次提交、非法猜測不新增紀錄、備註長度裁切、壞 JSON 回復預設偏好、`localStorage` 讀寫例外不讓遊戲崩潰、最佳成績只保留較少猜測數。

- [ ] **Step 4: 執行紅燈確認測試確實捕捉缺口**

Run: `npm test -- tests/game-state.test.js tests/storage.test.js`

Expected: FAIL 在缺少局面轉換、玩家切換或儲存保護的斷言上。

- [ ] **Step 5: 寫最小狀態與儲存實作**

`createGame` 產生不含公開答案的可用局面；`submitGuess` 以 `scoreGuess` 建立新的 `GuessRecord`，只在勝利時切換 `phase` 為 `finished`，並以新物件回傳。儲存函式以注入的儲存介面工作，所有 JSON 解析與寫入都用 `try/catch` 保護。

- [ ] **Step 6: 執行全部核心測試**

Run: `npm test -- tests/game-engine.test.js tests/game-state.test.js tests/storage.test.js`

Expected: PASS，核心規則、局面與儲存測試全數通過。

- [ ] **Step 7: 提交局面里程碑**

```bash
git add src/game-state.js src/storage.js tests/game-state.test.js tests/storage.test.js
git commit -m "feat: 建立遊戲局面與紀錄儲存"
```

### Task 3: 建立案件紀錄簿介面與 RWD 視覺

**Files:**
- Create: `index.html`
- Create: `styles.css`
- Create: `src/ui.js`
- Create: `src/audio.js`
- Create: `src/main.js`
- Test: `tests/ui.test.js`
- Test: `tests/static-structure.test.js`

**Interfaces:**
- Produces `formatScore(record) -> string`、`formatTurnLabel(state) -> string`、`getStatusMessage(state) -> string`。
- Produces `renderApp(root, model) -> void`，只依 `model` 產生設定、遊戲中或完成畫面。
- `main.js` 使用事件委派連接 `createGame`、`submitGuess`、儲存與 `renderApp`；不得在 UI 直接修改遊戲狀態。

- [ ] **Step 1: 先寫 UI 格式化與靜態結構測試**

```js
test('formatScore uses the A/B vocabulary users see', () => {
  assert.equal(formatScore({ exact: 2, misplaced: 1 }), '2A 1B');
});

test('static page exposes setup, game log, and live status regions', () => {
  const html = readFileSync('index.html', 'utf8');
  assert.match(html, /id="setup-view"/);
  assert.match(html, /id="game-view"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /建立案件/);
});
```

- [ ] **Step 2: 執行紅燈測試**

Run: `npm test -- tests/ui.test.js tests/static-structure.test.js`

Expected: FAIL because the UI modules and `index.html` do not yet exist.

- [ ] **Step 3: 建立語意化 HTML 與 UI 渲染骨架**

加入設定表單、模式選擇、位數選擇、重複數字開關、玩家名稱欄位、數字鍵盤、目前玩家、A／B 紀錄表、備註欄、狀態訊息與完成區。HTML 內加入 title、description、Open Graph 基本標籤與無 JavaScript 提示。

- [ ] **Step 4: 建立 CSS 設計代碼與 RWD**

使用「案件紙張」底色、墨黑文字、朱印紅、靛青和鉛筆灰；以窄幅單寬字作為資料標籤、無襯線字作為閱讀文字。桌機採雙欄，平板縮為主欄優先，手機改為單欄並讓鍵盤按鈕滿寬排列；動畫只使用短促的紙張滑入與結果印章，遵守 `prefers-reduced-motion`。

- [ ] **Step 5: 建立純格式化函式與 DOM 呈現**

`ui.js` 先輸出可讀文字，再以 class 提供 A／B 視覺提示；紀錄表同時保留欄位標題與 `aria-label`。`audio.js` 只在使用者點擊後建立 AudioContext，任何錯誤都回傳安全空值。

- [ ] **Step 6: 連接主流程並執行紅燈測試**

`main.js` 註冊設定表單、數字鍵盤、實體鍵盤、Enter、退格、重新開始與備註提交；驗證失敗時把訊息放在對應表單的 `aria-live` 區域。Run: `npm test -- tests/ui.test.js tests/static-structure.test.js`，Expected: 先確認靜態與格式化測試均會因缺少實作而失敗，再完成最小實作。

- [ ] **Step 7: 執行綠燈與靜態檢查**

Run: `npm test`

Expected: PASS，所有規則、狀態、儲存、UI 格式化與靜態結構測試通過；另執行 `git diff --check` 確認沒有空白錯誤。

- [ ] **Step 8: 提交可玩介面里程碑**

```bash
git add index.html styles.css src/ui.js src/audio.js src/main.js tests/ui.test.js tests/static-structure.test.js
git commit -m "feat: 建立四格密令遊戲介面"
```

### Task 4: 完成交付文件與靜態網站說明

**Files:**
- Create: `README.md`
- Create: `docs/PLAN.md`
- Create: `docs/ART-DIRECTION.md`
- Create: `docs/TEST-PLAN.md`
- Create: `CONTRIBUTING.md`
- Create: `LICENSE`
- Create: `robots.txt`
- Create: `sitemap.xml`
- Test: `tests/static-structure.test.js`

**Interfaces:**
- README 明確描述遊戲、功能、操作、安裝執行、專案結構、測試、靜態網站、限制與授權。
- `docs/PLAN.md` 包含需求、範圍、里程碑、工作分解、風險與驗收條件。
- `docs/ART-DIRECTION.md` 列出至少三種視覺風格選擇，明確標註採用的「類紙本推理檔案室」與色票、字體、元件、動畫及禁止事項。
- `docs/TEST-PLAN.md` 包含功能、手動、行動裝置與無障礙檢查清單。

- [ ] **Step 1: 先增加文件存在與必要章節測試**

```js
for (const file of ['README.md', 'docs/PLAN.md', 'docs/ART-DIRECTION.md', 'docs/TEST-PLAN.md', 'CONTRIBUTING.md', 'LICENSE']) {
  test(`${file} exists`, () => assert.equal(existsSync(file), true));
}
```

- [ ] **Step 2: 執行紅燈確認缺少文件**

Run: `npm test -- tests/static-structure.test.js`

Expected: FAIL，至少一個交付文件尚未建立。

- [ ] **Step 3: 撰寫完整文件**

文件使用繁體中文並遵守名詞翻譯規範；README 提供 `python -m http.server 4173` 與 `npm test`；限制中明確標示同一裝置多人與跨裝置連線的差異；不放置任何憑證或外部私有連結。

- [ ] **Step 4: 補齊靜態網站檔案與測試斷言**

加入可替換的 `sitemap.xml` 網址說明與 `robots.txt`，並測試 HTML 使用正確模組入口、CSS 與文件連結存在。

- [ ] **Step 5: 執行完整測試與文件檢查**

Run: `npm test; git diff --check`

Expected: PASS，文件存在檢查與全部自動化測試通過，沒有空白錯誤。

- [ ] **Step 6: 提交文件里程碑**

```bash
git add README.md docs/PLAN.md docs/ART-DIRECTION.md docs/TEST-PLAN.md CONTRIBUTING.md LICENSE robots.txt sitemap.xml tests/static-structure.test.js
git commit -m "docs: 完成遊戲交付與測試文件"
```

### Task 5: 驗證完整流程與瀏覽器互動

**Files:**
- Modify: `src/main.js`, `src/ui.js`, `styles.css` only when verification exposes a reproducible defect.
- Test: existing `tests/*.test.js` and browser manual checklist in `docs/TEST-PLAN.md`.

**Interfaces:**
- Browser verification target: `http://127.0.0.1:4173/` served from the project root.
- Acceptance flow: 建立 4 位不重複的單人案件 → 輸入猜測 → 看到 A／B 紀錄 → 以正確答案完成 → 重新建立輪流案件 → 兩位玩家交替提交。

- [ ] **Step 1: 執行完整自動化測試**

Run: `npm test`

Expected: PASS，輸出 0 failures；若失敗，先以失敗案例建立修正測試，再修改程式碼。

- [ ] **Step 2: 啟動本機靜態伺服器**

Run from project root: `python -m http.server 4173`

Expected: `http://127.0.0.1:4173/` 可取得 `index.html`；不使用 `file://` 直接開啟 ES Modules。

- [ ] **Step 3: 以瀏覽器執行桌機流程**

檢查設定建立、數字鍵盤、實體鍵盤、Enter、退格、A／B 紀錄、備註、完成畫面與重新開始；記錄實際可見結果與任何修正。

- [ ] **Step 4: 以瀏覽器執行行動與無障礙流程**

使用窄視窗檢查單欄排版、44px 觸控目標、焦點順序、讀屏文字、錯誤提示與減少動態效果；確認 A／B 不只依賴顏色。

- [ ] **Step 5: 執行最終差異、秘密與 Git 檢查**

Run: `git status --short; git diff --check; rg -n "\.env|token|api[_-]?key|secret[_-]?key|BEGIN (RSA|OPENSSH|PRIVATE)" -g '!docs/superpowers/specs/**' -g '!docs/superpowers/plans/**' .`

Expected: 工作目錄只包含預期檔案；差異沒有空白錯誤；秘密掃描沒有命中。

- [ ] **Step 6: 提交驗證修正**

若瀏覽器驗證找到缺陷，先補一個可重現測試，再提交：

```bash
git add path/to/fix.js path/to/regression.test.js
git commit -m "fix: 修正瀏覽器流程問題"
```

### Task 6: 程式碼審查、完成分支與推送

**Files:**
- Review: entire repository and commits since `1b8e6d8`.

- [ ] **Step 1: 建立審查資料並請求程式碼審查**

依 `superpowers:requesting-code-review` 產生 base/head SHA 與審查摘要，檢查需求覆蓋、規則正確性、手機可用性、無障礙、憑證安全與 Git 差異。Critical／Important 問題必須修正並重新驗證。

- [ ] **Step 2: 執行完成前驗證**

依 `superpowers:verification-before-completion` 重新執行 `npm test`、`git diff --check`、秘密掃描與瀏覽器核心流程；沒有新鮮證據時不得聲稱完成。

- [ ] **Step 3: 顯示推送資訊**

先執行 `git remote -v`、`git branch --show-current` 與 `git log -1 --oneline`，在執行 `git push` 前向使用者顯示 remote、branch 與 commit。若沒有 remote，明確回報無法推送的外部條件，不讀取或猜測任何認證資訊。

- [ ] **Step 4: 推送初始提交與功能分支**

在 remote 已存在且使用者確認推送目標後執行：

```bash
git push -u origin feature/case-four
```

- [ ] **Step 5: 使用 finishing-a-development-branch 完成整合選項**

依技能要求先重新執行完整測試，再顯示「合併、推送並建立 PR、保留分支」選項；不得自行刪除工作成果或強制推送。

## Plan Self-Review

- Spec coverage: Task 1 覆蓋 A／B 與設定，Task 2 覆蓋多人局面與儲存，Task 3 覆蓋介面、RWD、音效與無障礙，Task 4 覆蓋所有交付文件與靜態網站，Task 5 覆蓋瀏覽器驗證，Task 6 覆蓋審查、秘密與 Git 推送。
- Placeholder scan: 本計畫不使用 TBD、TODO 或未定義的函式名稱；修正命令使用具體的 `path/to/fix.js` 與 `path/to/regression.test.js` 形式。
- Type consistency: `scoreGuess` 使用 `exact/misplaced`，UI 使用同名欄位；`GameState` 使用 `phase/currentPlayerIndex/guesses/winner`，所有後續任務均依此介面。
- Scope check: 跨裝置連線、帳號、排行榜、聊天與後端均明確排除；首版只保留能由靜態網站完成的多人輪流體驗。
