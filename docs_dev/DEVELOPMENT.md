# 開發說明

使用方式請看 [README](../README.md)。

## 目錄

這個 repo 是唯一的原始碼。網站 [myopen](https://github.com/ry2050/myopen) 的 `myhome3d/` 只放發布出去的成品，不要在那邊改。下面的路徑都從 repo 根目錄算起。

| 路徑 | 用途 |
|---|---|
| [plugin/](../plugin/) | Claude 外掛，安裝的人只會拿到這個資料夾 |
| [plugin/.claude-plugin/plugin.json](../plugin/.claude-plugin/plugin.json) | 版本號的正本 |
| [plugin/skills/my-home-3d/SKILL.md](../plugin/skills/my-home-3d/SKILL.md) | Skill 說明，Claude 和 ChatGPT 共用 |
| [plugin/skills/my-home-3d/check.mjs](../plugin/skills/my-home-3d/check.mjs) | 檢查格局 |
| [plugin/skills/my-home-3d/bundle.mjs](../plugin/skills/my-home-3d/bundle.mjs) | 把 3D 程式合成一個 HTML 檔 |
| [plugin/skills/my-home-3d/app/](../plugin/skills/my-home-3d/app/) | 3D 程式，外掛和網站 demo 共用 |
| [plugin/skills/my-home-3d/app/plan.js](../plugin/skills/my-home-3d/app/plan.js) | 指定目前用哪個格局 |
| [plugin/skills/my-home-3d/app/scenes/](../plugin/skills/my-home-3d/app/scenes/) | 格局，一檔一個 |
| [prompts/zh-hant.md](../prompts/zh-hant.md) | 不裝 Skill 時可以直接貼的提示詞 |
| [site/process.html](../site/process.html) | 網站的製作過程頁 |
| [site/images/](../site/images/) | 網站截圖和範例平面圖 |
| [site/README.md](../site/README.md) | 發布到 myopen 的 `myhome3d/README.md` |
| [site/redirects.txt](../site/redirects.txt) | 網站的轉址規則 |
| [site/vendor/](../site/vendor/) | 網站 demo 用的 Three.js |
| [scripts/](../scripts/) | 打包、進版、發布 |
| [docs_dev/](./) | 各版待辦 |
| [CHANGELOG.md](../CHANGELOG.md) | 更新紀錄 |
| [BUILD](../BUILD) | build 的正本 |
| `dist/` | 打包結果，不進 git。Skill 在 `dist/my-home-3d_v<版本>_b<build>.zip`，網站在 `dist/site/` |

## 開發

需要 Node.js 18 以上，沒有其他相依套件。

```
node scripts/serve.mjs                          # 開 http://localhost:8000/，不快取，重新整理就是最新的
                                                # 打包後的網站在 http://localhost:8000/dist/site/demo/
node plugin/skills/my-home-3d/check.mjs        # 檢查格局
node scripts/floor-plan.mjs                     # 改過示範格局後，重畫範例平面圖（需要 Chrome）
node scripts/build.mjs                          # 產生 dist/，Skill zip 檔名帶版本和 build
```

## 共用 Skill ZIP

建置需要 zip、unzip。只封裝 `plugin/skills/my-home-3d/`，保留 `my-home-3d/SKILL.md`，不要打包外層的 `skills/` 或 `.claude-plugin/`。進版和發布都會呼叫 build，由 `scripts/check-skill-zip.mjs` 在暫存目錄解壓成品，檢查目錄、說明與授權，用包內工具檢查範例、合成 HTML。網站下載和 GitHub Release 使用同一份 ZIP。

平台驗收需另做：同一份 ZIP 分別在 Claude 安裝、ChatGPT Skills 安裝、ChatGPT 新對話直接附檔（不啟用已安裝版本）。搭配範例圖確認產生的 HTML 可以切換第一人稱；再改一個房名，確認輸出確實套用新格局。離線檢查不能取代平台上傳審查。

## 進版與發布

- `develop`：日常開發。推送後不影響網站和外掛。
- `main`：只放正式版，官方外掛目錄追蹤這個分支。
- 版本號是 `1.1.1`，每次提交另有 build，格式 `YYMMDDNN`，記在 [BUILD](../BUILD)，取各分支最大的值再加 1，並顯示在網頁左上角。tag 是 `v1.1.1_b26122501`。

| 時機 | 指令 |
|---|---|
| 每次提交前 | `node scripts/bump.mjs`，提交訊息結尾加上 `(b26122501)` |
| 開始準備新版 | `node scripts/prepare.mjs 1.1.2`：升版本號、開新的待辦檔、結轉未完成項目並封版舊檔 |
| 急修正式版 | 在 `main` 執行 `node scripts/prepare.mjs 1.1.2`、修正、`node scripts/release.mjs 1.1.2`，馬上合回 `develop` 後再發布 |
| 進版 | `node scripts/release.mjs 1.1.2`：檢查、打包、移動 `main`、打 tag，只動本機 |
| 同版本再發布 | `node scripts/release.mjs 1.1.1 --same-version`：版本號不變，用新的 build 打新的 tag。上架官方目錄後少用，外掛靠版本號判斷要不要更新 |
| 發布 | `node scripts/publish.mjs 1.1.2`：從 tag 重新打包，更新 GitHub Release、`main` 和 [myopen](https://github.com/ry2050/myopen) 網站 |

`scripts/publish.mjs` 預設 myopen 在隔壁資料夾 `../myopen`，可以用 `--site` 指定，加 `--dry-run` 試跑。GitHub Release 的說明取自 [CHANGELOG.md](../CHANGELOG.md)。
