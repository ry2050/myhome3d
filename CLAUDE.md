# My Home 3D 開發規則

- `AGENTS.md` 是同一套規則，給 ChatGPT（Codex）讀。改了共用規則，兩份要一起更新；提交署名各用各的。
- 用繁體中文溝通和寫提交訊息，類型用 `feat:`、`fix:`、`docs:`、`chore:`、`merge:`；`release:` 只由 `release.mjs` 產生。有對應待辦時寫上編號，例如 `fix: 修正存檔 v1.1.2 #3 (b26122601)`。
- 分支和版本規則與 GBee 相同。在 `develop` 開發，`main` 只放正式版。正式版要急修時在 `main` 修，步驟見下方〈急修〉。
- 每次提交前執行 `node scripts/bump.mjs`，純文件也算。它會改 `BUILD` 和 `app/index.html` 左上角的標示，兩個檔案一起提交；不要手動改標示。提交訊息第一行結尾加上 `(b<build>)`。
- 手動提交的訊息最後空一行，加上一行 `Co-Authored-By: Claude Code (實際模型名稱) <noreply@anthropic.com>`。`release.mjs` 和 `publish.mjs` 產生的提交維持腳本原樣。
- 署名中的「實際模型名稱」必須換成本次工作使用的完整模型名稱（含版本），以當前工具或工作階段明示的資訊為準。無法確認時先停止提交並詢問使用者，不得猜測、沿用上次的模型或照抄占位文字。工具已自動署名時，核對並修正原行，不要重複加註。
- 提交後用 `git log -1 --format=fuller` 確認作者、首行及署名中的模型名稱。
- 提交訊息、tag 和 PR 說明都不可放 `Claude-Session` 或 Claude 對話網址。push 前先查要推送的提交，有就先移除再推送。
- 版本號只有使用者明確要求才改。使用者說「準備 v1.1.2」時執行 `scripts/prepare.mjs`。平常修改不動已上架的 demo。
- 「進版」和「發布」是兩件事。說「進版」只執行 `scripts/release.mjs`，只動本機，做完請使用者看過 `dist/site/demo/`。使用者明確說「發布」才執行 `scripts/publish.mjs`，這一步會公開；還沒進版就先進版，給使用者確認後再發布。
- 使用者要求時才 push。已發布的 tag 不重打、不移動。使用者說版本不變、只改 build 時，進版加 `--same-version`，會打新的 tag。
- 待辦從 `#1` 起編號，引用時帶版本（`v1.1.2 #3`）。做完留在原位打勾，號碼不變；新項目接著最大的號碼。結轉到下一版時重新編號並標「原 v1.1.1 #N」，舊檔封版，由 `prepare.mjs` 處理。
- 每批工作做完，更新 `docs_dev/TODO_v<版本>.md` 和 `CHANGELOG.md` 再提交。這兩份都會公開。
- 不可放進 repo：真實平面圖、建案名、門牌、戶別、個人資料。公開後，過去的提交也看得到。
- `plugin/` 要符合官方目錄規則：單檔小於 256 KiB、不放壓縮過的程式、不放 zip、不放 symlink。`scripts/build.mjs` 會檢查一部分，另外用 `claude plugin validate ./plugin`。
- `LICENSE` 有三份，內容要相同：根目錄、`plugin/`、Skill 資料夾。各 `vendor/THREE-LICENSE` 要保留。
- 改 `app/` 後，桌機和手機寬度都要實際開起來操作過。
- 對外網址是 `www.myopen.app/myhome3d/`。myopen 的 `myhome3d/` 和 `_redirects` 裡 My Home 3D 那一段由發布腳本產生，不手動修改；轉址規則改 `site/redirects.txt`。

## 急修

1. 切到 `main`，使用者指定版本號後執行 `node scripts/prepare.mjs <版本>`。在 `main` 只開這次急修的待辦檔，不結轉、不封版。
2. 修正、測試、提交，照上面的規則進版。
3. 進版後馬上把 `main` 合回 `develop`，再等使用者說發布。
4. 合併時版本號取較大的。`develop` 準備中的版本如果和急修版相同，先問使用者要改成哪一版。

## 平行開發與合併

- 多個 session 同時改程式時，各用自己的 git worktree 和分支，從 `develop` 開，做完合回 `develop`。只 `git add` 自己改的檔案。
- 合併時解完衝突再執行 `node scripts/bump.mjs`，它會取本機和已抓取的遠端分支中最大的 build 再加 1。
- `CHANGELOG.md` 和待辦檔兩邊的內容都留。待辦編號重複時，後合併的一方改用新號碼。
