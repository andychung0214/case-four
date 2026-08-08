# 貢獻指南

感謝協助改善 Case Four / 四格密令。請先理解本專案是純 HTML、CSS 與 Vanilla JavaScript 的靜態遊戲，首版多人僅限同一台裝置輪流對戰。

## 分支

- 新功能使用 `feature/xxx`。
- 錯誤修正使用 `fix/xxx`。
- 文件、工具或維護使用 `chore/xxx`。
- 分支名稱使用具體、可讀的英文短語；不要把個人機密或環境資訊放入分支名稱。

## 提交訊息

採用 Conventional Commits 1.0.0，提交描述必須使用 zh-TW：

```text
<type>[optional scope]: <zh-TW description>
```

常用類型包括 `feat`、`fix`、`docs`、`test`、`refactor`、`style`、`chore`。範例：

```text
docs: 完成遊戲交付與測試文件
fix(ui): 修正行動版輸入提示
```

若有不相容變更，請使用 `!` 或 `BREAKING CHANGE:` 明確說明影響。

## TDD 流程

新增功能或修正行為時遵循 Red–Green–Refactor：

1. 先在對應的 `tests/*.test.js` 寫出一個清楚描述行為的失敗測試。
2. 執行測試並確認紅燈是由缺少功能或錯誤行為造成。
3. 寫最小程式碼讓測試綠燈，再執行完整測試。
4. 只在綠燈後重構，並重新確認測試結果。

文件結構或靜態網站檔案的變更，也應在 `tests/static-structure.test.js` 補上存在性與必要內容斷言。

## 測試

提交前至少執行：

```bash
npm test
git diff --check
```

若變更涉及頁面流程，請依 [docs/TEST-PLAN.md](docs/TEST-PLAN.md) 啟動 `python -m http.server 4173`，並完成桌機、行動裝置與鍵盤流程檢查。

## 程式碼與文件風格

- JavaScript 使用 ES Modules、具語意的英文命名與小型純函式；避免把 DOM 操作混入核心規則。
- HTML 使用語意化元素、表單標籤與可存取狀態；CSS 維持 CSS Variable、RWD、`:focus-visible` 與減少動態效果。
- 中文文件、註解與 UI 文案使用繁體中文，並遵守專案的名詞翻譯規範。
- 不在首版文件或介面暗示跨裝置即時連線已存在；若未來加入，需先補充後端與同步設計。

## 無秘密規則

絕不提交 `.env`、憑證、Token、私人金鑰、密碼、真實私有網址或其他敏感資訊。若測試需要設定值，請使用公開的假資料、環境變數名稱範例或本機替身，並先檢查 `git diff` 與提交內容。
