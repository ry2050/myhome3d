# New Home 3D

Turn a floor plan (photo, screenshot, PDF or sketch) into a 3D home you can walk through in the browser. Switch between five decorating styles, move and resize furniture in centimetres, hang pictures, and change wall colours and floors. The page interface is in Traditional Chinese.

把平面圖變成可以走進去的 3D 網頁：換風格、搬家具、掛畫、改牆色，也能輸入真實家具尺寸看放不放得下。

## How to use

Attach a floor plan, ideally one with dimensions, and say "make a 3D home from this floor plan" or「用這張平面圖做 3D 新家」. Claude lists each room's size for you to confirm, checks the layout, and gives you a single HTML file. After that you edit everything on the page yourself.

## What it needs

- Node.js, to run two small scripts: `check.mjs` checks the layout and `bundle.mjs` builds the HTML file. Neither uses the network, and they write only to a temporary folder and the output file.
- An internet connection when you open the page. It loads Three.js 0.180.0 from cdn.jsdelivr.net and fonts from Google Fonts.

## Privacy

The plugin has no server, account or analytics. The page keeps saved layouts in your browser only. Claude reads the floor plan you attach like any other file in your conversation.

## Limits

It is for judging layout, walking space and colours, and is not a construction drawing. Measure on site before ordering furniture. Angled walls, split levels and double-height rooms are not supported.

Free for personal and other noncommercial use under the PolyForm Noncommercial License 1.0.0, see `LICENSE`. Pages it generates contain this code and carry the same terms. For commercial use, such as client projects, contact support@myopen.app. The Three.js example code in the `vendor` folder is MIT, see `THREE-LICENSE` there.
