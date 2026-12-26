# My Home 3D

把平面圖交給 Claude 或 ChatGPT，變成可以走進去、換風格、搬家具的 3D 新家。

[![示範：三房兩廳的 3D 平面視角](site/images/plan.jpg)](https://www.myopen.app/myhome3d/)

**[打開示範](https://www.myopen.app/myhome3d/)**｜**[下載 Skill](https://www.myopen.app/myhome3d/downloads/my-home-3d.zip)**

## 用 ChatGPT 做自己的家

下載上方同一份 Skill ZIP，不必解壓或另外下載 Claude 外掛。可選以下方式：

- **安裝後重複使用**：若帳號有開放，在 [ChatGPT Skills](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) 選「新增 → 從電腦上傳」，選取 ZIP。通過平台審查並啟用後，在新對話附上平面圖，說「使用 my-home-3d，依這張圖製作可走動的 3D 新家」。
- **只在這次對話使用**：把 ZIP 和平面圖一起附上，貼下面這段話。這不會安裝 Skill。

> 請解壓附件，閱讀 my-home-3d/SKILL.md，照指示把平面圖做成可走動的 3D 新家。使用壓縮檔內建的 app/，不要重寫引擎。用 Node.js 執行 check.mjs 與 bundle.mjs，最後提供可下載的單檔 HTML。若無法執行，請說明缺少什麼。

兩種方式都需要能讀取檔案、執行 Node.js 和輸出檔案的環境。下載 HTML 後，用連網的瀏覽器開啟。

## 用 Claude 做自己的家

**免費的 Claude 帳號就能試。** 我們用免費帳號、Sonnet 5.6（Medium）在一般對話裡裝上 Skill，成功做出了 3D 新家。免費方案有用量限制。

1. **下載** [Skill 的 zip](https://www.myopen.app/myhome3d/downloads/my-home-3d.zip)，不用解壓縮。
2. **安裝**：在 Claude 的設定裡打開「程式碼執行與檔案建立」，再把 zip 上傳成自訂 Skill。詳細步驟看 [Claude 說明中心](https://support.claude.com/en/articles/12512180-use-skills-in-claude)。
3. **上傳平面圖**，說「用 my-home-3d 把這張平面圖做成 3D 新家」。Claude 會先列出每個房間的尺寸請你核對，確認後產生一個網頁檔，打開就能走進去。

最好用有尺寸標註的圖。還沒有平面圖的話，先用這張[範例平面圖](site/images/floor-plan.png)試試，它和示範是同一個格局。

## 可以做什麼

- 從上方看、跟著人物走，或用第一人稱走一圈，也能設定身高。
- 一鍵切換五種風格，換掛畫、牆色和地板。
- 搬動家具，輸入公分尺寸，看放不放得下、會不會擋路。
- 存成多份存檔，隨時載入比較。

## 限制

適合看格局、動線和配色，不是施工圖，訂家具前請現場丈量。目前不支援斜牆、挑高和樓中樓。

平面圖和住址是個人資料，分享前請拿掉建案名稱、門牌和戶別。

## 授權

[PolyForm Noncommercial 1.0.0](LICENSE)：個人和非商業用途免費，商業用途請先聯絡 support@myopen.app。做出來的網頁內含本專案的程式，適用相同授權。示範格局是虛構的。使用的 Three.js 是 MIT 授權。

製作過程看[這裡](https://www.myopen.app/myhome3d/process)，想參與開發請看[開發說明](docs_dev/DEVELOPMENT.md)。
