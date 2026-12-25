# New Home 3D

把平面圖變成可以走進去的 3D 網頁：換風格、搬家具、掛畫、改牆色，也能輸入真實家具尺寸看放不放得下。

- 打開示範：https://www.myopen.app/myhome3d/demo/
- 製作過程與 Skill 下載：https://www.myopen.app/myhome3d/process
- 範例平面圖：[site/images/floor-plan.png](site/images/floor-plan.png)，和示範同一個格局，可以直接拿來試 Skill

## 目錄

```
plugin/                      Claude 外掛，安裝的人只會拿到這個資料夾
  .claude-plugin/plugin.json 版本號的正本
  skills/new-home-3d/        Skill：說明、檢查、合成工具
    app/                     3D 程式
      plan.js                指定目前用哪個格局
      scenes/                格局，一檔一個
prompts/                     不裝 Skill 時可以直接貼的提示詞
site/                        網站的製作過程頁、截圖，和 demo 用的 Three.js
scripts/                     打包、進版、發布
docs_dev/                    各版待辦
dist/                        打包結果，不進 git
```

## 開發

需要 Node.js 18 以上，沒有其他相依套件。

```
node scripts/serve.mjs                          # 開 http://localhost:8000/，不快取，重新整理就是最新的
node plugin/skills/new-home-3d/check.mjs        # 檢查格局
node scripts/floor-plan.mjs                     # 改過示範格局後，重畫範例平面圖（需要 Chrome）
node scripts/build.mjs                          # 產生 dist/，Skill zip 檔名帶版本和 build
```

## 進版與發布

- `develop`：日常開發。推送後不影響網站和外掛。
- `main`：只放正式版，官方外掛目錄追蹤這個分支。
- 版本號是 `1.1.1`，每次提交另有 build，格式 `YYMMDDNN`，記在 `BUILD`，取各分支最大的值再加 1，並顯示在網頁左上角。tag 是 `v1.1.1_b26122501`。

| 時機 | 指令 |
|---|---|
| 每次提交前 | `node scripts/bump.mjs`，提交訊息結尾加上 `(b26122501)` |
| 開始準備新版 | `node scripts/prepare.mjs 1.1.2`：升版本號、開新的待辦檔、結轉未完成項目並封版舊檔 |
| 急修正式版 | 在 `main` 執行 `prepare.mjs`、修正、`release.mjs`，馬上合回 `develop` 後再發布 |
| 進版 | `node scripts/release.mjs 1.1.2`：檢查、打包、移動 `main`、打 tag，只動本機 |
| 同版本再發布 | `node scripts/release.mjs 1.1.1 --same-version`：版本號不變，用新的 build 打新的 tag。上架官方目錄後少用，外掛靠版本號判斷要不要更新 |
| 發布 | `node scripts/publish.mjs 1.1.2`：從 tag 重新打包，更新 GitHub Release、`main` 和 [myopen](https://github.com/ry2050/myopen) 網站 |

`publish.mjs` 預設 myopen 在隔壁資料夾 `../myopen`，可以用 `--site` 指定，加 `--dry-run` 試跑。GitHub Release 的說明取自 `CHANGELOG.md`。

## 授權

[PolyForm Noncommercial 1.0.0](LICENSE)：個人和非商業用途可以免費使用、修改和分享，商業用途要先取得同意，請聯絡 support@myopen.app。做出來的網頁內含本專案的程式，適用相同授權。示範格局是虛構的。Three.js 0.180.0 是 MIT，見各 `vendor/THREE-LICENSE`。
