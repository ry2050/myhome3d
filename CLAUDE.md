# New Home 3D 開發規則

- 用繁體中文溝通和寫提交訊息，格式 `feat:`、`fix:`、`docs:`。
- 分支和版本規則與 GBee 相同。在 `develop` 開發，`main` 只放正式版。正式版要急修時在 `main` 修，打 tag 後馬上合回 `develop`。
- 每次提交前執行 `node scripts/bump.mjs`，純文件也算。提交訊息第一行結尾加上 `(b<build>)`。
- 版本號只有使用者明確要求才改。使用者說「準備 v1.1.2」時執行 `scripts/prepare.mjs`；說「進版」或「發布」時才執行 `scripts/release.mjs` 和 `scripts/publish.mjs`。平常修改不動已上架的 demo。
- 使用者要求時才 push。已發布的 tag 不重打、不移動。
- 每批工作做完，更新 `docs_dev/TODO_v<版本>.md` 和 `CHANGELOG.md` 再提交。這兩份都會公開。
- 不可放進 repo：真實平面圖、建案名、門牌、戶別、個人資料。公開後，過去的提交也看得到。
- `plugin/` 要符合官方目錄規則：單檔小於 256 KiB、不放壓縮過的程式、不放 zip、不放 symlink。`scripts/build.mjs` 會檢查一部分，另外用 `claude plugin validate ./plugin`。
- `LICENSE` 有三份，內容要相同：根目錄、`plugin/`、Skill 資料夾。各 `vendor/THREE-LICENSE` 要保留。
- 改 `app/` 後，桌機和手機寬度都要實際開起來操作過。
- myopen 的 `new-home-3d/` 由發布腳本產生，不手動修改。
