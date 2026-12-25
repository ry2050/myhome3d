// 平面圖資料。單位：公尺。x 往東、z 往南，原點在西北角的牆中心。
// 換成自己家時，複製這個檔案再改：rooms、walls、baseItems 和 STYLES 裡的擺設。
// 這是示範格局（三房兩廳兩衛），不是任何真實建案。

export const WALL_H = 2.8;

export const rooms = [
  { id: 'living', name: '客廳', x0: 0, z0: 4.2, x1: 4.4, z1: 8.2, floor: 'wood' },
  { id: 'dining', name: '餐廳玄關', x0: 0, z0: 2.2, x1: 4.4, z1: 4.2, floor: 'wood' },
  { id: 'kitchen', name: '廚房', x0: 0, z0: 0, x1: 3, z1: 2.2, floor: 'tile' },
  { id: 'utility', name: '工作陽台', x0: 3, z0: 0, x1: 4.4, z1: 2.2, floor: 'tile' },
  { id: 'bath', name: '客浴', x0: 4.4, z0: 0, x1: 6.1, z1: 3, floor: 'tile' },
  { id: 'kid', name: '次臥', x0: 6.1, z0: 0, x1: 8.9, z1: 3, floor: 'wood' },
  { id: 'hall', name: '走道', x0: 4.4, z0: 3, x1: 8.9, z1: 4.1, floor: 'wood' },
  { id: 'study', name: '書房', x0: 4.4, z0: 4.1, x1: 7.2, z1: 8.2, floor: 'wood' },
  { id: 'master', name: '主臥', x0: 7.2, z0: 4.1, x1: 11, z1: 8.2, floor: 'wood' },
  { id: 'closet', name: '更衣間', x0: 8.9, z0: 2.3, x1: 11, z1: 4.1, floor: 'wood' },
  { id: 'ensuite', name: '主浴', x0: 8.9, z0: 0, x1: 11, z1: 2.3, floor: 'tile' },
  { id: 'balcony', name: '前陽台', x0: 0, z0: 8.2, x1: 4.4, z1: 9.5, floor: 'deck', outdoor: true },
];

// 牆：a → b 為牆中心線，t 為厚度。開口 at 從 a 端量起。
// type：door 門、entry 大門、window 窗、slide 落地窗、open 無門開口
export const walls = [
  { a: [0, 0], b: [11, 0], t: 0.18, openings: [
    { type: 'window', at: 0.9, w: 1.2, sill: 1.1, h: 1.1 },
    { type: 'window', at: 3.2, w: 1.0, sill: 1.0, h: 1.3 },
    { type: 'window', at: 4.95, w: 0.6, sill: 1.5, h: 0.7 },
    { type: 'window', at: 6.75, w: 1.5, sill: 0.95, h: 1.3 },
    { type: 'window', at: 9.7, w: 0.6, sill: 1.5, h: 0.7 },
  ] },
  { a: [11, 0], b: [11, 8.2], t: 0.18, openings: [{ type: 'window', at: 5.2, w: 1.5, sill: 0.9, h: 1.4 }] },
  { a: [0, 8.2], b: [11, 8.2], t: 0.18, openings: [
    { type: 'slide', at: 0.7, w: 3.0, sill: 0, h: 2.35 },
    { type: 'window', at: 5.0, w: 1.6, sill: 0.9, h: 1.4 },
    { type: 'window', at: 8.1, w: 2.0, sill: 0.6, h: 1.7 },
  ] },
  { a: [0, 0], b: [0, 8.2], t: 0.18, openings: [{ type: 'entry', at: 2.45, w: 1.0, sill: 0, h: 2.15 }] },
  { a: [0, 2.2], b: [4.4, 2.2], t: 0.12, openings: [{ type: 'open', at: 1.0, w: 1.8, sill: 0, h: 2.35 }] },
  { a: [3, 0], b: [3, 2.2], t: 0.12, openings: [{ type: 'door', at: 1.2, w: 0.75, sill: 0, h: 2.1 }] },
  { a: [4.4, 0], b: [4.4, 3], t: 0.12, openings: [] },
  { a: [4.4, 4.1], b: [4.4, 8.2], t: 0.12, openings: [] },
  { a: [4.4, 3], b: [8.9, 3], t: 0.12, openings: [
    { type: 'door', at: 0.88, w: 0.75, sill: 0, h: 2.1 },
    { type: 'door', at: 3.5, w: 0.85, sill: 0, h: 2.1 },
  ] },
  { a: [6.1, 0], b: [6.1, 3], t: 0.12, openings: [] },
  { a: [8.9, 0], b: [8.9, 4.1], t: 0.12, openings: [] },
  { a: [8.9, 2.3], b: [11, 2.3], t: 0.12, openings: [{ type: 'door', at: 0.45, w: 0.75, sill: 0, h: 2.1 }] },
  { a: [4.4, 4.1], b: [11, 4.1], t: 0.12, openings: [
    { type: 'door', at: 1.75, w: 0.85, sill: 0, h: 2.1, flip: true },
    { type: 'door', at: 3.4, w: 0.85, sill: 0, h: 2.1, flip: true },
    { type: 'open', at: 5.2, w: 0.9, sill: 0, h: 2.35 },
  ] },
  { a: [7.2, 4.1], b: [7.2, 8.2], t: 0.12, openings: [] },
];

// 家具：x、z 是中心點，r 是角度（0 面向南、90 面向東、-90 面向西、180 面向北）
const I = (type, x, z, r = 0, o = {}) => ({ type, x, z, r, ...o });

export const baseItems = [
  I('table', 2.9, 3.25, 0, { w: 1.4, d: 0.8 }),
  I('chair', 2.55, 2.68, 0), I('chair', 3.25, 2.68, 0),
  I('chair', 2.55, 3.84, 180), I('chair', 3.25, 3.84, 180),
  I('pendant', 2.9, 3.25), I('shoes', 0.29, 4.02, 90),
  I('sink', 1.17, 0.4, 0), I('hob', 0.4, 1.4, 90), I('fridge', 2.6, 0.44, 0),
  I('washer', 3.4, 0.42, 0), I('plant', 4.12, 0.36, 0, { w: 0.35, d: 0.35, h: 0.7 }),
  I('shower', 5.25, 0.55, 0), I('toilet', 4.83, 1.5, 90), I('vanity', 4.71, 2.35, 90),
  I('bed', 7.2, 0.76, 90, { w: 1.2, d: 2.0 }), I('nightstand', 6.38, 1.62, 90, { w: 0.4, d: 0.4 }),
  I('wardrobe', 6.47, 2.4, 90, { w: 1.0 }), I('desk', 8.52, 1.25, -90, { w: 1.2, d: 0.58 }),
  I('chair', 7.98, 1.25, 90), I('curtain', 7.5, 0.13, 0, { w: 1.8 }),
  I('art', 6.17, 0.76, 90, { w: 0.6, h: 0.45, art: 'hills' }),
  I('bath', 9.95, 0.48, 0), I('toilet', 10.55, 1.42, -90), I('vanity', 9.21, 1.35, 90, { w: 0.85 }),
  I('wardrobe', 10.6, 3.2, -90, { w: 1.6 }),
  I('rug', 8.95, 6.4, 90, { w: 2.5, d: 2.3 }), I('bed', 8.35, 6.4, 90, { w: 1.65, d: 2.1 }),
  I('nightstand', 7.5, 5.32, 90), I('nightstand', 7.5, 7.48, 90),
  I('dresser', 10.67, 7.4, -90), I('lounge', 10.25, 5.75, -110),
  I('curtain', 9.1, 8.06, 180, { w: 2.4 }), I('art', 7.27, 6.4, 90, { w: 1.1, h: 0.7, art: 'arches' }),
  I('art', 8.83, 3.55, -90, { w: 0.5, h: 0.7, art: 'leaf' }),
  I('plant', 0.4, 9.12, 0, { h: 0.9 }), I('plant', 4.0, 9.12, 0, { h: 1.2 }),
  I('lounge', 1.35, 8.88, 160, { w: 0.65, d: 0.68 }),
];

const livingBase = [
  I('rug', 1.95, 6.2, 90, { w: 2.8, d: 2.0 }), I('sofa', 0.6, 6.2, 90), I('coffee', 1.85, 6.2, 90),
  I('tv', 4.1, 6.2, -90), I('lounge', 1.35, 4.72, 0), I('lamp', 0.38, 7.72),
  I('plant', 3.95, 7.72, 0, { h: 1.5 }), I('curtain', 2.2, 8.04, 180, { w: 3.4 }),
  I('art', 0.1, 6.2, 90, { w: 1.3, h: 0.85, art: 'sun' }),
];
const studyBase = [
  I('shelf', 4.65, 5.05, 90), I('desk', 4.8, 6.75, 90), I('office', 5.42, 6.75, -90),
  I('sofa', 6.65, 6.9, -90, { w: 1.7, d: 0.85 }), I('curtain', 5.8, 8.06, 180, { w: 2.0 }),
  I('art', 7.13, 6.9, -90, { w: 0.8, h: 0.6, art: 'lines' }), I('lamp', 6.85, 5.8),
];

// 風格：材質顏色 + 客廳與書房的擺法
export const STYLES = {
  wood: {
    name: '原木', wall: '#f1ece2', accent: '#d9cdb8', floor: 'oak', tile: '#d9d6cf',
    wood: '#c49a6c', dark: '#6d4c33', fabric: '#cfc6b6', fabric2: '#8c9a7b', bed: '#f4f0e8', metal: '#3b3a38',
    rug: ['#e6dccb', '#c8b797', 'border'], cabinet: '#ece6da', top: '#e9e5dd',
    living: livingBase, study: studyBase,
  },
  min: {
    name: '極簡', wall: '#f4f4f2', accent: '#e4e4e1', floor: 'pale', tile: '#e2e2e0',
    wood: '#d8c8b0', dark: '#4a4a4a', fabric: '#dcdcd8', fabric2: '#a9aaa8', bed: '#fafafa', metal: '#1f1f1f',
    rug: ['#ebebe7', '#dcdcd7', 'plain'], cabinet: '#f6f6f4', top: '#cfcfcc',
    living: [
      I('rug', 1.95, 6.2, 90, { w: 2.8, d: 2.0 }), I('sofa', 0.6, 6.2, 90, { w: 2.4 }),
      I('coffee', 1.9, 6.2, 90, { w: 0.8, d: 0.8, form: 'round' }), I('tv', 4.1, 6.2, -90, { w: 2.2 }),
      I('curtain', 2.2, 8.04, 180, { w: 3.4 }), I('art', 0.1, 6.2, 90, { w: 1.0, h: 1.0, art: 'mono' }),
      I('plant', 3.95, 7.72, 0, { h: 1.3 }),
    ],
    study: [
      I('desk', 5.0, 6.75, 90, { w: 1.6, d: 0.7 }), I('office', 5.68, 6.75, -90), I('shelf', 4.65, 5.05, 90, { h: 1.2 }),
      I('curtain', 5.8, 8.06, 180, { w: 2.0 }), I('art', 7.13, 6.6, -90, { w: 0.7, h: 0.9, art: 'mono' }),
    ],
  },
  maxi: {
    name: '濃彩', wall: '#e9ddc4', accent: '#1f5d57', floor: 'walnut', tile: '#c9b79a',
    wood: '#8a4f2d', dark: '#3a2118', fabric: '#1f6b52', fabric2: '#d9622b', bed: '#f1d9b4', metal: '#b48a3c',
    rug: ['#a63a28', '#e9b44c', 'bloom'], cabinet: '#2f6f69', top: '#efe3cf', accentRooms: ['study', 'dining', 'kid'],
    living: [
      I('rug', 1.95, 6.2, 90, { w: 3.0, d: 2.2 }), I('sofa', 0.6, 6.2, 90), I('coffee', 1.85, 6.2, 90, { w: 0.9, d: 0.9, form: 'round' }),
      I('lounge', 1.35, 4.72, 0), I('lounge', 2.75, 6.7, 180, { color: '#c98a1b' }), I('shelf', 4.15, 5.0, -90, { w: 1.4 }),
      I('tv', 4.1, 6.65, -90, { w: 1.6 }), I('lamp', 0.38, 7.72), I('plant', 3.95, 7.75, 0, { h: 1.9 }), I('plant', 0.36, 4.75, 0, { h: 1.1 }),
      I('curtain', 2.2, 8.04, 180, { w: 3.4 }),
      I('art', 0.1, 5.55, 90, { w: 0.6, h: 0.8, art: 'sun' }), I('art', 0.1, 6.3, 90, { w: 0.7, h: 0.9, art: 'bloom' }), I('art', 0.1, 7.02, 90, { w: 0.55, h: 0.7, art: 'arches' }),
    ],
    study: [
      I('rug', 5.8, 6.4, 0, { w: 1.7, d: 2.4 }), I('shelf', 4.65, 5.05, 90, { w: 1.4 }), I('desk', 4.8, 6.75, 90), I('office', 5.42, 6.75, -90),
      I('sofa', 6.65, 6.9, -90, { w: 1.7, d: 0.85, color: '#d9622b' }), I('curtain', 5.8, 8.06, 180, { w: 2.0 }), I('plant', 4.7, 7.8, 0, { h: 1.4 }),
      I('art', 7.13, 6.5, -90, { w: 0.6, h: 0.8, art: 'leaf' }), I('art', 7.13, 7.25, -90, { w: 0.6, h: 0.8, art: 'bloom' }), I('lamp', 6.85, 5.75),
    ],
  },
  mid: {
    name: '中古', wall: '#efe6d6', accent: '#c7a26b', floor: 'herring', tile: '#cfc5b2',
    wood: '#9a5b32', dark: '#4b2b1a', fabric: '#b5602f', fabric2: '#3f6470', bed: '#f3ead9', metal: '#a88443',
    rug: ['#e8d5b0', '#c0622f', 'arcs'], cabinet: '#a5683c', top: '#efe8da', legs: true,
    living: [
      I('rug', 1.95, 6.2, 90, { w: 2.8, d: 2.0 }), I('sofa', 0.6, 6.2, 90), I('coffee', 1.85, 6.2, 90, { w: 1.1, d: 0.6, form: 'oval' }),
      I('tv', 4.1, 6.2, -90, { w: 1.7 }), I('lounge', 1.35, 4.72, 0), I('lounge', 2.75, 6.7, 180), I('lamp', 0.38, 7.72),
      I('plant', 3.95, 5.0, 0, { h: 1.6 }), I('curtain', 2.2, 8.04, 180, { w: 3.4 }), I('art', 0.1, 6.2, 90, { w: 1.4, h: 0.8, art: 'arches' }),
    ],
    study: studyBase,
  },
  work: {
    name: '在家工作', wall: '#eef0ee', accent: '#b9c6c4', floor: 'grey', tile: '#d3d6d5',
    wood: '#b58d62', dark: '#33383a', fabric: '#6f8086', fabric2: '#c8a15a', bed: '#f1f3f2', metal: '#2a2e30',
    rug: ['#c9d0cf', '#9fadab', 'lines'], cabinet: '#e5e9e8', top: '#c7cccb',
    living: [
      I('rug', 1.95, 6.6, 90, { w: 2.4, d: 1.9 }), I('sofa', 0.6, 6.6, 90, { w: 1.9 }), I('coffee', 1.8, 6.6, 90, { w: 0.8 }),
      I('desk', 4.02, 6.3, -90, { w: 2.2, d: 0.65 }), I('office', 3.35, 5.8, 90), I('office', 3.35, 6.8, 90),
      I('shelf', 0.25, 5.1, 90, { w: 1.0 }), I('lamp', 0.38, 7.85), I('plant', 3.95, 7.75, 0, { h: 1.4 }),
      I('curtain', 2.2, 8.04, 180, { w: 3.4 }), I('art', 0.1, 6.6, 90, { w: 1.1, h: 0.7, art: 'lines' }),
    ],
    study: [
      I('desk', 4.82, 5.35, 90, { w: 1.5, d: 0.7 }), I('office', 5.5, 5.35, -90), I('desk', 4.82, 7.1, 90, { w: 1.5, d: 0.7 }), I('office', 5.5, 7.1, -90),
      I('shelf', 6.98, 6.0, -90, { w: 1.5 }), I('shelf', 6.98, 7.45, -90, { w: 1.2 }), I('curtain', 5.8, 8.06, 180, { w: 2.0 }),
    ],
  },
};
