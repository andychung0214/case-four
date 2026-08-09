# Task 1 報告：核心規則與出題局面

## 完成摘要

- 已在 `src/game-engine.js` 支援雙位數設定，允許長度 `[2, 3, 4, 5, 6]`。
- 已在 `src/game-state.js` 建立對戰出題流程：`setter → handoff → playing`。
- 已限制對戰猜題輪替只在出題者以外的玩家之間進行。
- 已維持單人模式由系統隨機建立密碼、`currentPlayerIndex` 維持 `0` 的既有行為。

## 變更檔案

- `src/game-engine.js`
- `src/game-state.js`
- `tests/game-engine.test.js`
- `tests/game-state.test.js`

## 規則實作內容

### `src/game-engine.js`

- 將 `SUPPORTED_LENGTHS` 從 `[3, 4, 5, 6]` 擴充為 `[2, 3, 4, 5, 6]`。
- 保留預設長度 `4` 與既有驗證/計分邏輯。

### `src/game-state.js`

- `createGame(settings, random)`
  - 單人模式：維持 `phase: 'playing'`、隨機建立 `secret`、`currentPlayerIndex: 0`。
  - 對戰模式：改為 `phase: 'setter'`、`secret: null`、`currentPlayerIndex: 0`。
- 新增 `setSecret(state, secret)`
  - 僅接受 `versus` 且 `phase === 'setter'`。
  - 使用 `validateGuess` 驗證密碼格式。
  - 成功後回傳 `phase: 'handoff'`，並將 `currentPlayerIndex` 切到 `1`。
- 新增 `beginGuessing(state)`
  - 僅接受 `phase === 'handoff'`。
  - 回傳 `phase: 'playing'`，且不修改已驗證的 `secret`。
- `submitGuess(state, guess, note)`
  - 仍僅接受 `phase === 'playing'`。
  - 對戰模式輪替改為只在索引 `1..最後一位玩家` 之間循環，不回到出題者索引 `0`。
- 新增 `cloneGuesses()` 協助維持不可變資料結構。

## TDD 過程

### 1. 先寫失敗測試

新增/調整的測試重點如下：

- `tests/game-engine.test.js`
  - `normalizeSettings` 支援雙位數長度 `2`
  - `createSecret` 可建立雙位數隨機密碼
  - `validateGuess` 接受雙位數合法猜測
  - `scoreGuess('01', '10')` 應回傳 `{ exact: 0, misplaced: 2 }`
- `tests/game-state.test.js`
  - 對戰建立後為 `setter` 且 `secret: null`
  - `setSecret` / `beginGuessing` 完成 `setter → handoff → playing`
  - 非法出題輸入被拒絕且不改變原始狀態
  - phase guard 阻擋錯誤操作
  - 對戰輪替為 `乙 → 丙 → 乙`，不回到 `甲`

### 2. 驗證紅燈

執行命令：

```bash
node --test tests/game-engine.test.js tests/game-state.test.js
```

第一次結果：

- 失敗，符合預期。
- 主要失敗原因：
  - `normalizeSettings({ length: 2 })` 仍回傳長度 `4`
  - 雙位數 `validateGuess` 未通過
  - 雙位數 `createSecret` 無法建立
  - `game-state.js` 尚未匯出 `beginGuessing`

### 3. 最小實作

- 只修改 brief 指定的核心規則檔案：
  - `src/game-engine.js`
  - `src/game-state.js`

### 4. 驗證綠燈（focused）

執行命令：

```bash
node --test tests/game-engine.test.js tests/game-state.test.js
```

結果：

- `35` 個測試全部通過
- `35 passed, 0 failed`

### 5. 驗證綠燈（full）

執行命令：

```bash
npm test
```

結果：

- `64` 個測試全部通過
- `64 passed, 0 failed`

## Self-review

- 已確認僅修改 task scope 內的 production/test 檔案，外加本報告。
- 已確認對戰模式不再於 `createGame()` 階段建立密碼。
- 已確認 `handoff` 階段保留 `setSecret()` 驗證後的密碼內容。
- 已確認單人模式既有隨機密碼與玩家索引 `0` 行為不受影響。
- 已確認對戰猜測輪替不會回到出題者。

## Concerns

- 本 task 依 brief 僅修改核心規則與狀態，尚未調整 `src/main.js` 或 UI 流程去驅動 `setter` / `handoff` 新階段；如果後續 Task 2/3 會接 UI，需以新匯出的 `setSecret()` 與 `beginGuessing()` 串接畫面流程。
