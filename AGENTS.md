# My Home 3D｜Codex 開發指南

本檔適用於整個儲存庫。用繁體中文溝通、撰寫文件與提交訊息。本檔和 `CLAUDE.md` 是同一套規則，分別給 Codex 和 Claude Code 讀；改了共用規則，兩份要一起更新。開始工作前先用 `git status -sb` 確認分支與未提交變更，不要覆蓋使用者或其他工作階段的修改。

## 專案位置

- 開發與發布流程見 `docs_dev/DEVELOPMENT.md`。版本號以 `plugin/.claude-plugin/plugin.json` 為準，建置編號以根目錄的 `BUILD` 為準。
- Skill 位於 `plugin/skills/my-home-3d/`。下文的 `app/` 指該目錄下的 `app/`，是外掛和網站示範共用的 3D 程式。
- 修改原始碼，不直接編輯 `dist/` 或已上架的示範。公開網址為 https://www.myopen.app/myhome3d/ 。外部 myopen 專案中的 `myhome3d/` 與 `_redirects` 的 My Home 3D 段落由發布腳本產生；轉址請改本專案的 `site/redirects.txt`。

## 日常開發與提交

- 日常開發用 `develop`，`main` 只放正式版，急修例外。每批工作做完並驗證後，可以直接在本機提交，不必再問。只有使用者明確要求才改版本號、進版、推送或發布，提交不代表可以推送。
- 每批工作完成後，提交前更新 `docs_dev/TODO_v<版本>.md` 和 `CHANGELOG.md`。兩份文件都會公開。
- 每版待辦從 `#1` 起編，新增項目用最大號碼加一，引用時帶版本，例如 `v1.1.2 #3`。完成後原地打勾，不移動、不改號。結轉時由 `prepare.mjs` 重新編號、標記「原 v1.1.1 #N」並封存舊版待辦。
- 每次手動提交前執行 `node scripts/bump.mjs`，純文件提交也一樣。一起提交腳本更新的 `BUILD` 和 `plugin/skills/my-home-3d/app/index.html`，不要手動改左上角的建置標示。只暫存本次工作涉及的變更。
- 提交類型用 `feat:`、`fix:`、`docs:`、`chore:`、`merge:`；`release:` 只由 `release.mjs` 產生。有對應待辦時附上版本與編號，首行結尾加 `(b<build>)`，例如 `fix: 修正存檔 v1.1.2 #3 (b26122601)`。
- 提交的作者和提交者都用 `Robert Yang <robert@myopen.app>`，這是本機 Git 的既有設定。提交前用 `git config user.name` 和 `git config user.email` 確認；不符時改用 `git -c user.name='Robert Yang' -c user.email='robert@myopen.app' commit`，不要修改 Git 設定。
- 手動提交的訊息最後空一行，加上一行 `Co-Authored-By: Codex (實際模型名稱) <noreply@openai.com>`。不要寫成 Claude。`release.mjs` 和 `publish.mjs` 產生的提交維持腳本原樣。
- 署名中的「實際模型名稱」必須換成本次工作使用的完整模型名稱（含版本），以當前工具或工作階段明示的資訊為準。無法確認時先停止提交並詢問使用者，不得猜測、沿用上次的模型或照抄占位文字。工具已自動署名時，核對並修正原行，不要重複加註。
- 提交後用 `git log -1 --format=fuller` 確認作者、首行及署名中的模型名稱。格式範本：

  ```text
  fix: 修正存檔 v1.1.2 #3 (b26122601)

  Co-Authored-By: Codex (實際模型名稱) <noreply@openai.com>
  ```

- 提交訊息、標籤和 PR 說明不得包含 `Claude-Session`、Codex 工作階段識別碼或對話網址。推送前檢查所有待推送提交；如有上述資訊，先停止，確認清理方式並移除後才推送。

## 驗證與公開資料

從儲存庫根目錄執行指令，使用 Node.js 18 以上。依變更範圍驗證，回報實際結果；無法執行的檢查要說明原因。

- 修改格局：執行 `node plugin/skills/my-home-3d/check.mjs`。修改示範格局後，用 `node scripts/floor-plan.mjs` 重畫範例平面圖（需要 Chrome）。
- 修改 `app/`：執行 `node scripts/serve.mjs`，開啟 http://localhost:8000/ ，在桌機與手機寬度下實際操作受影響的功能，不只檢查畫面或程式碼。
- 檢查打包：執行 `node scripts/build.mjs`。修改外掛時另執行 `claude plugin validate ./plugin`。建置腳本只涵蓋部分官方目錄規則。
- `plugin/` 內每個檔案必須小於 256 KiB，不放壓縮過的程式碼、ZIP 或符號連結。
- 根目錄、`plugin/`、`plugin/skills/my-home-3d/` 三處的 `LICENSE` 內容必須一致。保留各處的 `vendor/THREE-LICENSE`。
- 不將真實平面圖、建案名、門牌、戶別或個人資料放入儲存庫，包含測試素材及截圖。過去的提交也可能公開。

## 準備版本、進版與發布

以下指令中的版本號請替換成使用者指定的版本。

1. **準備版本**：使用者說「準備 v1.1.2」時，執行 `node scripts/prepare.mjs 1.1.2`。
2. **進版（僅本機）**：執行 `node scripts/release.mjs 1.1.2`。若使用者指定版本不變、只更新 build，加上 `--same-version` 產生新標籤。已發布的標籤不得重打或移動。完成後請使用者檢視 `dist/site/demo/`，不要自行發布。
3. **發布（公開）**：只有使用者明確要求「發布」才執行 `node scripts/publish.mjs 1.1.2`。若尚未進版，先進版，等使用者確認示範後再發布。一般推送也須取得使用者明確指示。

## 正式版急修

1. 切到 `main`，待使用者指定版本後執行 `node scripts/prepare.mjs <版本>`。只開本次急修待辦，不結轉、不封版。
2. 修正、測試、提交，依上述規則進版。
3. 進版後立即把 `main` 合回 `develop`，再等使用者指示發布。合併時版本號取較大者；若 `develop` 準備中的版本與急修版相同，先詢問使用者要改成哪一版。

## 平行開發與合併

- 多個工作階段同時開發時，各自從 `develop` 建立獨立分支與 Git worktree，完成後合回 `develop`。只用 `git add` 暫存自己修改的檔案。
- 合併時先解決衝突，再執行 `node scripts/bump.mjs`。腳本會取本機及已抓取的遠端分支中最大的 build 加一。
- 保留雙方的更新紀錄與待辦內容。待辦編號衝突時，後合併的一方改用新號碼。
