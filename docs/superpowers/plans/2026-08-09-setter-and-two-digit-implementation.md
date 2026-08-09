# 雙位數與第一位出題 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 將密碼長度擴充至 2–6 位，並讓輪流對戰由第一位玩家出題、第二位玩家開始猜測。

**Architecture:** 保留既有 Vanilla JavaScript 核心分層。規則引擎負責 2 位密碼的正規化、驗證與判分；遊戲局面新增 `setter` 與 `handoff`，由 `setSecret` 與 `beginGuessing` 進行明確狀態轉換；UI 以獨立出題表單與交接畫面呈現，秘密數字只留在記憶體。

**Tech Stack:** HTML、CSS、Vanilla JavaScript ES Modules、Node.js 內建測試執行器、localStorage。

## Global Constraints

- 技術限制：HTML、CSS、Vanilla JavaScript；不得使用 React、Angular、Vue、TypeScript、後端服務或大型遊戲引擎。
- 密碼長度固定支援 `2、3、4、5、6` 位，預設仍為 4 位。
- 單人模式由系統建立隨機密碼；輪流對戰由第一位玩家輸入密碼，玩家 2–4 依序猜測，第一位不參與猜測。
- `setter` 與 `handoff` 局面不得顯示秘密數字；秘密數字不得寫入 localStorage、網址或案件紀錄。
- 所有新增規則先寫失敗測試，再寫最小實作；每個任務完成後執行相關測試並建立 Conventional Commit。
- 中文文件與 UI 文案遵守專案 AGENTS.md 名詞翻譯規範。

---

### Task 1: 核心規則與出題局面

**Files:**
- Modify: `src/game-engine.js`
- Modify: `src/game-state.js`
- Test: `tests/game-engine.test.js`
- Test: `tests/game-state.test.js`

**Interfaces:**
- `normalizeSettings(input)` produces `{ length, allowDuplicates }` with supported lengths `[2, 3, 4, 5, 6]`.
- `createGame(settings, random)` produces a solo `playing` state or a versus `setter` state with `secret: null`.
- `setSecret(state, secret)` consumes a versus `setter` state and produces a `handoff` state with the validated secret and `currentPlayerIndex: 1`.
- `beginGuessing(state)` consumes a `handoff` state and produces a `playing` state without changing the secret.
- `submitGuess(state, guess, note)` consumes only `playing`; in versus mode it cycles player indices `1 → 2 → 3 → 1`, bounded by the configured player count.

- [ ] **Step 1: Write failing engine tests**

Add tests in `tests/game-engine.test.js` for `normalizeSettings({ length: 2 })`, `createSecret(2, false, ...)`, `validateGuess('01', { length: 2 })`, and `scoreGuess('01', '10')` returning `{ exact: 0, misplaced: 2 }`.

- [ ] **Step 2: Run engine tests and verify failure**

Run `node --test tests/game-engine.test.js`. Expected: the new 2-digit normalization test fails because the supported length list does not include 2.

- [ ] **Step 3: Write failing state tests**

Add tests in `tests/game-state.test.js` that assert:

```js
const state = createGame({ mode: 'versus', length: 2, allowDuplicates: false, players: ['甲', '乙', '丙'] });
assert.equal(state.phase, 'setter');
assert.equal(state.secret, null);
const handoff = setSecret(state, '01');
assert.equal(handoff.phase, 'handoff');
assert.equal(handoff.currentPlayerIndex, 1);
const playing = beginGuessing(handoff);
assert.equal(playing.phase, 'playing');
assert.equal(submitGuess(playing, '23').result.playerName, '乙');
```

Also test invalid setter input, rejecting `setSecret` outside `setter`, rejecting `beginGuessing` outside `handoff`, and player rotation `乙 → 丙 → 乙` without returning to `甲`.

- [ ] **Step 4: Run state tests and verify failure**

Run `node --test tests/game-state.test.js`. Expected: import or behavior failures because `setSecret`, `beginGuessing`, and the new phases do not yet exist.

- [ ] **Step 5: Implement the minimal core changes**

Update `SUPPORTED_LENGTHS` to `[2, 3, 4, 5, 6]`. Add the exported state transitions with explicit phase guards. Keep `secret: null` during `setter`; set `handoff` after validation; use a helper that advances only through player indices `1` to `players.length - 1` in versus mode.

- [ ] **Step 6: Run focused and full tests**

Run `node --test tests/game-engine.test.js tests/game-state.test.js`, then `npm test`. Expected: all existing and new tests pass.

- [ ] **Step 7: Commit the core change**

```powershell
git add src/game-engine.js src/game-state.js tests/game-engine.test.js tests/game-state.test.js
git commit -m "feat: 支援雙位數與玩家出題局面"
```

### Task 2: 出題、交接與 2 位設定介面

**Files:**
- Modify: `index.html`
- Modify: `src/ui.js`
- Modify: `src/main.js`
- Modify: `styles.css`
- Test: `tests/static-structure.test.js`
- Test: `tests/ui.test.js`

**Interfaces:**
- Setup length choices render `[2, 3, 4, 5, 6]` in both the static shell and dynamic setup template.
- `renderGame` renders a `setter-form` for `setter`, a `handoff-panel` for `handoff`, and the existing `guess-form` for `playing`.
- `main.js` handles `setter-form` with `setSecret`, handles `data-action="begin-guessing"` with `beginGuessing`, and focuses `#secret-input`, `#begin-guessing-button`, or `#guess-input` after each transition.

- [ ] **Step 1: Write failing UI/static tests**

Add assertions that both HTML templates contain a 2-digit option; `src/ui.js` contains `secret-input`, `handoff-panel`, and `begin-guessing-button`; and `src/main.js` imports and invokes `setSecret` and `beginGuessing` with focus targets.

- [ ] **Step 2: Run UI/static tests and verify failure**

Run `node --test tests/static-structure.test.js tests/ui.test.js`. Expected: the new selectors and imports are missing.

- [ ] **Step 3: Implement the setup and setter rendering**

Add the 2-digit option. Render the setter form with `type="password"`, `inputmode="numeric"`, a dynamic `maxlength`, accessible error text, and a submit button. Render the handoff panel without the secret value and identify the next player by name.

- [ ] **Step 4: Implement event handling**

Handle `setter-form` submission in `main.js`, preserve the raw input so core validation reports non-digit input, call `setSecret`, clear the input after success, and render/focus the handoff button. Handle the handoff button by calling `beginGuessing` and focusing the guess input. Keep restart behavior returning to setup.

- [ ] **Step 5: Add focused styles**

Style the setter and handoff panels using the existing paper archive palette, preserve `:focus-visible`, touch target sizing, responsive layout, and reduced-motion behavior. Do not add a new visual theme or dependency.

- [ ] **Step 6: Run focused and full tests**

Run `node --test tests/static-structure.test.js tests/ui.test.js`, then `npm test`. Expected: all tests pass and no existing setup, guess, or focus behavior regresses.

- [ ] **Step 7: Commit the interface change**

```powershell
git add index.html src/ui.js src/main.js styles.css tests/static-structure.test.js tests/ui.test.js
git commit -m "feat: 建立玩家出題與交接畫面"
```

### Task 3: 文件、驗收測試與瀏覽器驗證

**Files:**
- Modify: `README.md`
- Modify: `docs/PLAN.md`
- Modify: `docs/TEST-PLAN.md`
- Modify: `docs/ART-DIRECTION.md`
- Test: `tests/static-structure.test.js`

**Interfaces:**
- README and project plan describe 2–6 digit length selection and first-player setter flow.
- Test plan includes setter validation, handoff privacy, player-2 start, and mobile checks.
- Art direction documents the setter and handoff components within the existing archive-room style.

- [ ] **Step 1: Write failing documentation assertions**

Extend `tests/static-structure.test.js` to require `2、3、4、5、6`, `第一位`, `出題`, `交接`, `setter`, and `handoff` in the relevant files.

- [ ] **Step 2: Run documentation tests and verify failure**

Run `node --test tests/static-structure.test.js`. Expected: the new documentation assertions fail before the documents are updated.

- [ ] **Step 3: Update delivery documents**

Document the new scope, operation sequence, privacy boundary, acceptance checklist, and known limitation that first-player setter mode remains same-device pass-and-play.

- [ ] **Step 4: Run full verification**

Run `npm test`, `git diff --check`, and a no-match scan for credential/private-key patterns. Start a static server and verify `/`, `/index.html`, `/styles.css`, `/src/main.js`, `/robots.txt`, and `/sitemap.xml` return HTTP 200.

- [ ] **Step 5: Verify in the browser**

Use the browser to verify:

1. Setup shows 2–6 options.
2. Versus mode enters the setter form.
3. Invalid setter input shows an error and keeps the secret field focused.
4. Valid setter input shows a handoff screen without the secret text.
5. Guessing starts with player 2 and rotates without player 1.
6. A 2-digit winning guess reaches the finished screen.
7. Mobile viewport has no horizontal overflow and no console errors.

- [ ] **Step 6: Commit the documents and verification coverage**

```powershell
git add README.md docs/PLAN.md docs/TEST-PLAN.md docs/ART-DIRECTION.md tests/static-structure.test.js
git commit -m "docs: 補充出題流程與雙位數驗收"
```

### Task 4: Review、提交與推送

**Files:**
- Review: complete branch diff from the feature base commit through `HEAD`
- Modify only if the reviewer identifies a Critical or Important issue

- [ ] **Step 1: Run the final test and status checks**

Run `npm test`, `git diff --check`, `git status --short --branch`, and inspect the latest commit list.

- [ ] **Step 2: Request a whole-branch code review**

Review the new phases, secret privacy, two-digit support, UI focus, mobile behavior, documentation consistency, and static-site constraints. Fix and re-review any Critical or Important finding.

- [ ] **Step 3: Display push target**

Show the exact `origin` URL, current branch, and latest commit before any push.

- [ ] **Step 4: Push the branch**

```powershell
git push -u origin feature/case-four
```

- [ ] **Step 5: Verify remote alignment**

Run `git status --short --branch` and `git ls-remote --heads origin feature/case-four`; the remote commit must match local `HEAD`.
