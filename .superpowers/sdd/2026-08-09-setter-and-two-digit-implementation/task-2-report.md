# Task 2 實作報告

## 任務摘要

依 brief 完成玩家出題、裝置交接，以及 2 位數設定介面更新，並維持既有單人、猜測輸入、數字鍵盤、備註、重新開始與結案流程。

## 變更檔案

- `index.html`
- `src/ui.js`
- `src/main.js`
- `styles.css`
- `tests/static-structure.test.js`
- `tests/ui.test.js`

## TDD 執行紀錄

### 1. 先補失敗測試

新增測試涵蓋：

- setup 長度選項需顯示 `2, 3, 4, 5, 6`
- `main.js` 需匯入並呼叫 `setSecret`、`beginGuessing`
- `renderApp` 需正確輸出 `setter-form`
- `renderApp` 需正確輸出 `handoff-panel`
- `getStatusMessage` 需提供 setter / handoff 文案

### 2. Red 驗證

執行：

```bash
node --test 'F:\Codex\Projects\case-four\tests\static-structure.test.js' 'F:\Codex\Projects\case-four\tests\ui.test.js'
```

結果：

- 25 個測試中 6 個失敗
- 失敗原因符合預期，集中於：
  - 缺少 2 位長度選項
  - 缺少 setter / handoff UI
  - `main.js` 尚未串接 `setSecret` / `beginGuessing`

### 3. 最小實作

- setup 靜態與動態模板補上 2 位選項
- `renderGame` 新增 setter / handoff 畫面分支
- `main.js` 串接 `setSecret`、`beginGuessing`
- setter 送出成功後清空輸入並聚焦開始按鈕
- setter 驗證失敗時保留原始輸入並聚焦 `#secret-input`
- handoff 開始後聚焦 `#guess-input`
- 補齊 setter / handoff 視覺樣式

### 4. Green 驗證

再次執行：

```bash
node --test 'F:\Codex\Projects\case-four\tests\static-structure.test.js' 'F:\Codex\Projects\case-four\tests\ui.test.js'
```

結果：

- 25 / 25 通過

## 完整測試

執行：

```bash
npm test
```

結果：

- 69 / 69 通過

## 自我檢查

- 變更範圍限制在 brief 指定檔案與本報告
- 未修改核心 `src/game-state.js`
- 未新增相依套件
- handoff 畫面未輸出密碼值
- setter 輸入保留原始字串交由核心規則驗證

## 注意事項 / Concerns

- 目前以 Node 測試驗證結構與轉場，尚未額外做瀏覽器手動檢視；若後續要交付 UI 品質，建議補一次實機焦點流程與行動裝置排版檢查。

---

## Review Fix Round 1：setter 密碼欄位全寬樣式

### 問題

- `src/ui.js` 的 `#secret-input` 使用 `type="password"`
- `styles.css` 原本只讓 `input[type="text"]` 參與共用全寬欄位樣式
- 造成 setter 密碼欄位可能退回瀏覽器預設寬度與內距，影響 archive-room 響應式版面

### 這次變更檔案

- `tests/static-structure.test.js`
- `styles.css`

### TDD 與驗證命令

1. 先補回歸測試後執行：

```bash
node --test 'F:\Codex\Projects\case-four\tests\static-structure.test.js'
```

結果：

- 19 個測試中 1 個失敗
- 新增的 CSS 回歸斷言失敗，確認 `input[type="password"]` 尚未納入共用全寬規則

2. 最小修正後再次執行：

```bash
node --test 'F:\Codex\Projects\case-four\tests\static-structure.test.js'
```

結果：

- 19 / 19 通過

3. 完整驗證：

```bash
npm test
```

結果：

- 70 / 70 通過

### 修正內容

- 將 `input[type="password"]` 納入與文字欄位相同的共用寬度規則
- 同步納入相同內距規則，避免視覺與互動尺寸不一致

### 結果

- setter 密碼欄位重新受共用全寬表單樣式保護
- 已有 UI 功能與全量測試未受影響
