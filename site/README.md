# My Home 3D

用 Claude 或 ChatGPT 把平面圖變成可以走進去、可以編輯的 3D 網頁。

- 打開示範：https://www.myopen.app/myhome3d/demo/
- 製作過程與 Skill 下載：https://www.myopen.app/myhome3d/process
- English: [demo](https://www.myopen.app/myhome3d/demo/en), [how it’s made and skill download](https://www.myopen.app/myhome3d/process.en)

這個資料夾是發布出來的網站成品，不是開發用的原始碼，每次發布都會整個覆蓋，請不要直接修改。Skill 的說明、檢查和合成工具都在下載的 zip 裡。

| 檔案 | 用途 |
|---|---|
| `demo/` | 示範網頁，只放最新的正式版，版本顯示在左上角 |
| `process.html`、`process.en.html`、`process.css`、`images/`、`video/` | 中英文製作過程頁、截圖和示範影片 |
| `downloads/my-home-3d.zip` | Claude / ChatGPT 共用 Skill，可安裝或在 ChatGPT 對話中和圖檔一起附上 |

`/myhome3d/` 會打開 `demo/`，舊網址 `/new-home-3d/` 和 `/home3d/` 會自動轉過來，規則在根目錄的 `_redirects`。

示範格局是虛構的。My Home 3D 採用 [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0)，商業用途請聯絡 support@myopen.app。`demo/vendor/` 是 Three.js 0.180.0（MIT，見 `demo/vendor/THREE-LICENSE`）。
