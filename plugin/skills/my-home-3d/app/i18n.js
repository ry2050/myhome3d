// 介面語言。index.html 的 <html lang="en"> 會顯示英文，其他值顯示中文。
// 沒有收錄的字照原樣顯示，所以格局檔的房間名稱可以直接寫英文。
export const EN = {
  // 固定的按鈕和說明
  '3D 房屋畫面': '3D view of the home', '正在蓋房子…': 'Building your home…', '怎麼做的': 'How it’s made',
  '視角': 'View', '平面': 'Plan', '跟著走': 'Follow', '第一人稱': 'First person', '俯視': 'Top', '尺寸': 'Sizes',
  '復原（⌘Z 或 Ctrl+Z）': 'Undo (⌘Z or Ctrl+Z)', '重做（⌘⇧Z 或 Ctrl+Shift+Z）': 'Redo (⌘⇧Z or Ctrl+Shift+Z)',
  '復原': 'Undo', '重做': 'Redo', '存檔與載入': 'Save and load', '存檔': 'Save',
  '動作': 'Action', '走路': 'Walk', '選家具': 'Select', '搬家具': 'Move', '量距離': 'Measure',
  '人物': 'Person', '男生': 'Man', '女生': 'Woman', '身高': 'Height', '風格': 'Style', '時間': 'Time', '編輯': 'Edit',
  '轉 90°': 'Turn 90°', '轉 15°': 'Turn 15°', '再放一個': 'Duplicate', '移除': 'Remove', '完成': 'Done',
  '空間': 'Room', '以牆中心線計算，不是權狀坪數': 'Measured between wall centre lines',
  '房內': 'In room', '家具': 'Add', '掛畫': 'Art', '配色': 'Colours', '關閉': 'Close',
  '存檔名稱': 'Save name', '新增存檔': 'Save as new',
  '可以存很多份，隨時載入比較。存檔只放在這台裝置的瀏覽器。要換裝置或傳給家人，請複製配置再到另一邊貼上。': 'Keep as many saves as you like and load any of them to compare. Saves stay in this browser on this device. To move one to another device or send it to someone, copy the layout and paste it there.',
  '配置文字': 'Layout text', '在這裡貼上配置': 'Paste a layout here', '複製目前配置': 'Copy current layout', '套用貼上的配置': 'Apply pasted layout',
  // 操作提示
  '點一個位置，從那裡開始走': 'Click a spot to start walking there',
  '點家具選取，再拖曳移動。拖空白處旋轉，滾輪縮放': 'Click furniture to select it, then drag. Drag empty space to rotate, scroll to zoom',
  '按住家具拖曳。拖空白處旋轉，滾輪縮放': 'Drag furniture to move it. Drag empty space to rotate, scroll to zoom',
  '點兩個位置，量中間的水平距離': 'Click two spots to measure the distance between them',
  '點哪裡就走到哪裡。拖曳轉頭，或用 W A S D': 'Click where you want to walk. Drag to look around, or use W A S D',
  '點家具，改尺寸、顏色或移除。拖曳轉頭': 'Click furniture to resize, recolour or remove it. Drag to look around',
  '按住家具拖曳。拖空白處轉頭': 'Drag furniture to move it. Drag empty space to look around',
  '點兩個位置量距離。拖曳轉頭': 'Click two spots to measure. Drag to look around',
  // 編輯家具
  '碰到牆了': 'Touching a wall', '和{0}重疊': 'Overlaps: {0}',
  '拖曳移動，圖上會標出和四周的距離': 'Drag to move. Distances to nearby walls and furniture are shown',
  '在下方換圖或改尺寸': 'Change the picture or size below', '選「搬家具」就能直接拖曳': 'Choose Move to drag it',
  '寬': 'W', '深': 'D', '高': 'H', '自訂顏色': 'Custom colour', '家具顏色': 'Furniture colour', '牆面顏色': 'Wall colour',
  '自己的圖': 'your picture', '移除{0}': 'Remove {0}', '{0}：{1}': '{0}: {1}',
  '房子是空的': 'The home is empty',
  '先載入一套預設家具，再慢慢改成自己的。每種風格的擺法不同，在畫面下方換風格也會換一套。': 'Load a default set of furniture, then make it your own. Each style has its own layout, so switching style below also changes the set.',
  '載入預設家具': 'Load default furniture', '載入預設家具（全屋）': 'Load default furniture (whole home)',
  '移除全部家具（全屋 {0} 件）': 'Remove all furniture ({0} items)',
  '這個空間還沒有家具，到「家具」加一件。': 'Nothing here yet. Add something from the Add tab.',
  '點一下就放進{0}，之後可以改成你想買的尺寸。': 'Click to place it in: {0}. You can then enter the size you plan to buy.',
  '點一張圖，換掉選取的畫。': 'Click a picture to replace the selected one.', '點一張圖，掛到{0}牆上。': 'Click a picture to hang it in: {0}.', '用自己的圖': 'Use your own',
  '{0}的牆': '{0}: walls', '{0}的地板': '{0}: floor', '全室內都用這個牆色': 'Use this wall colour everywhere',
  // 訊息
  '已移除全屋 {0} 件，按復原可以找回': 'Removed all {0} items. Undo brings them back',
  '已載入{0}風格的預設家具，按復原可以回到剛才的配置': 'Loaded the default {0} furniture. Undo returns to your layout',
  '換成{0}風格，按復原可以回到剛才的配置': 'Switched to {0}. Undo returns to your layout',
  '{0}放進{1}了，但{2}，請拖到別處': '{0} added to {1}, but it needs moving. {2}', '已把{0}放進{1}': '{0} added to {1}',
  '家具擋住通道，走不進{0}': 'Furniture blocks the way into: {0}', '這個檔案打不開，請換一張圖片': 'This file can’t be opened. Please try another picture',
  '還沒有存檔。取個名字，按「新增存檔」。': 'No saves yet. Enter a name and choose Save as new.', '{0} 件': '{0} items', '載入': 'Load', '覆蓋': 'Replace',
  '載入{0}': 'Load {0}', '用目前配置覆蓋{0}': 'Replace {0} with the current layout', '刪除{0}': 'Delete {0}', '未命名': 'Untitled',
  '瀏覽器空間不足，沒有存成功。請刪除舊存檔，或改用「複製目前配置」': 'Not saved: the browser is out of space. Delete old saves, or use Copy current layout',
  '已存成「{0}」': 'Saved as “{0}”', '已載入「{0}」，按復原可以回到剛才的配置': 'Loaded “{0}”. Undo returns to your layout',
  '已用目前配置覆蓋「{0}」': 'Replaced “{0}” with the current layout', '已刪除「{0}」': 'Deleted “{0}”', '已復原': 'Undone',
  '配置已複製': 'Layout copied', '已套用配置': 'Layout applied', '這段文字不是有效的配置，請重新複製一次': 'This isn’t a valid layout. Please copy it again',
  // 風格、掛畫、地板
  '原木': 'Natural wood', '極簡': 'Minimal', '濃彩': 'Maximalist', '中古': 'Mid-century', '在家工作': 'Home office',
  '日出': 'Sunrise', '拱形': 'Arches', '山丘': 'Hills', '葉影': 'Leaves', '花': 'Bloom', '線條': 'Lines', '留白': 'Blank space',
  '淺橡木': 'Light oak', '白橡木': 'Pale oak', '胡桃木': 'Walnut', '灰橡木': 'Grey oak', '人字拼': 'Herringbone', '灰石磚': 'Grey stone', '水磨石': 'Terrazzo',
  // 家具
  '沙發': 'Sofa', '單人椅': 'Armchair', '茶几': 'Coffee table', '電視櫃': 'TV stand', '地毯': 'Rug', '立燈': 'Floor lamp', '植栽': 'Plant',
  '餐桌': 'Dining table', '餐椅': 'Dining chair', '吊燈': 'Pendant lamp', '鞋櫃': 'Shoe cabinet', '水槽流理台': 'Sink counter', '爐台': 'Cooker counter', '冰箱': 'Fridge',
  '床': 'Bed', '床頭櫃': 'Bedside table', '衣櫃': 'Wardrobe', '斗櫃': 'Chest of drawers', '書桌': 'Desk', '辦公椅': 'Office chair', '書櫃': 'Bookcase', '窗簾': 'Curtains',
  '馬桶': 'Toilet', '洗手台': 'Washbasin', '淋浴間': 'Shower', '浴缸': 'Bath', '洗衣機': 'Washing machine',
  '餐廚': 'Kitchen & dining', '臥室': 'Bedroom', '收納': 'Storage', '軟裝': 'Soft furnishings', '衛浴': 'Bathroom',
  // 常見的房間名稱
  '客廳': 'Living room', '餐廳': 'Dining room', '餐廳玄關': 'Dining & entry', '玄關': 'Entry', '廚房': 'Kitchen', '工作陽台': 'Utility', '客浴': 'Bathroom', '浴室': 'Bathroom',
  '次臥': 'Bedroom 2', '走道': 'Hallway', '書房': 'Study', '主臥': 'Main bedroom', '更衣間': 'Walk-in closet', '主浴': 'Ensuite', '前陽台': 'Balcony', '陽台': 'Balcony',
};
export const en = typeof document !== 'undefined' && /^en/i.test(document.documentElement.lang);
// tr('文字') 或 tr`含有 ${變數} 的文字`
export function tr(s, ...v) {
  const key = typeof s === 'string' ? s : s.reduce((a, x, i) => `${a}{${i - 1}}${x}`);
  return (en && Object.hasOwn(EN, key) ? EN[key] : key).replace(/\{(\d)\}/g, (_, i) => v[i] ?? '');
}
// 把 index.html 裡的固定文字換成英文
export function translatePage(root = document.body) {
  if (!en) return;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (walk.nextNode()) { const n = walk.currentNode, k = n.data.trim(); if (Object.hasOwn(EN, k)) n.data = n.data.replace(k, () => EN[k]); }
  for (const e of root.querySelectorAll('[title],[aria-label],[placeholder]')) for (const a of ['title', 'aria-label', 'placeholder']) if (Object.hasOwn(EN, e.getAttribute(a) ?? '')) e.setAttribute(a, EN[e.getAttribute(a)]);
}
