# My Home 3D

把平面圖交給 Claude 或 ChatGPT，變成可以走進去、換風格、搬家具的 3D 新家。

[![示範：三房兩廳的 3D 平面視角](site/images/plan.jpg)](https://www.myopen.app/myhome3d/)

**[打開示範](https://www.myopen.app/myhome3d/)**｜**[下載 Skill](https://www.myopen.app/myhome3d/downloads/my-home-3d.zip)**

## 做自己的家

**不用安裝，用網頁版的 Claude 或 ChatGPT 對話就可以。**

1. **下載** [Skill 的 zip](https://www.myopen.app/myhome3d/downloads/my-home-3d.zip)，不用解壓縮。
2. **附上檔案**：打開網頁版的 [Claude](https://claude.ai/) 或 [ChatGPT](https://chatgpt.com/)，開一個新對話，把 zip 和平面圖附在同一則訊息。照片或截圖都可以，最好有尺寸標註。
3. **說一句話**：「用 my-home-3d skill 把這張平面圖做成 3D 新家」。如果先列出尺寸請你核對，確認後就會產生可以互動的網頁。

對話要能執行程式和產生檔案。用 Claude 時，先在設定裡打開「程式碼執行與檔案建立」。如果拿到的是 HTML 檔，下載後用瀏覽器打開，需要連網。

還沒有平面圖的話，先用這張[範例平面圖](site/images/floor-plan.png)試試，它和示範是同一個格局。

如果 AI 沒有照 zip 裡的說明做，改貼這段：

> 請解壓附件，閱讀 my-home-3d/SKILL.md，照指示把平面圖做成可走動的 3D 新家。使用壓縮檔內建的 app/，不要重寫引擎。用 Node.js 執行 check.mjs 與 bundle.mjs，最後提供可下載的單檔 HTML。若無法執行，請說明缺少什麼。

### 常用的話，安裝成 Skill

安裝一次，之後只要附上平面圖。用的是同一個 zip。

- **Claude**：把 zip 上傳成自訂 Skill，步驟看 [Claude 說明中心](https://support.claude.com/en/articles/12512180-use-skills-in-claude)。免費帳號也能用，我們用 Sonnet 5.6（Medium）試做成功。免費方案有用量限制。
- **ChatGPT**：帳號有開放 [Skills](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) 時，選「新增 → 從電腦上傳」，選取 zip，通過平台審查並啟用後就能用。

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
