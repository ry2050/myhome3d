// 檢查 plan.js 指定的格局：node check.mjs [app 資料夾]
// 找出房間重疊、門窗超出牆面、家具卡牆、走不進去的房間，並列出尺寸表給使用者核對。
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdtempSync, copyFileSync, cpSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const dir = resolve(process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), 'app'));
const tmp = mkdtempSync(join(tmpdir(), 'plan-')); // 複製成 ES module 再讀，不受外層 package.json 影響
writeFileSync(join(tmp, 'package.json'), '{"type":"module"}');
for (const f of ['plan.js', 'catalog.js']) copyFileSync(join(dir, f), join(tmp, f));
cpSync(join(dir, 'scenes'), join(tmp, 'scenes'), { recursive: true });
const { rooms, walls, baseItems, STYLES } = await import(pathToFileURL(join(tmp, 'plan.js')));
const { CATALOG } = await import(pathToFileURL(join(tmp, 'catalog.js')));

const err = [], warn = [], E = 0.005;
const ids = new Set();
for (const r of rooms) {
  if (ids.has(r.id)) err.push(`房間 id 重複：${r.id}`); ids.add(r.id);
  if (!(r.x1 > r.x0 && r.z1 > r.z0)) err.push(`${r.name} 的座標順序不對，x1、z1 要大於 x0、z0`);
  if (!['wood', 'tile', 'deck'].includes(r.floor)) err.push(`${r.name} 的 floor 只能是 wood、tile 或 deck`);
}
rooms.forEach((a, i) => rooms.slice(i + 1).forEach((b) => {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), d = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
  if (w > E && d > E) err.push(`${a.name} 和 ${b.name} 重疊 ${w.toFixed(2)} × ${d.toFixed(2)} m`);
}));
const solids = [];
walls.forEach((w, i) => {
  const n = `第 ${i + 1} 道牆 (${w.a}) → (${w.b})`, horiz = w.a[1] === w.b[1], vert = w.a[0] === w.b[0];
  if (horiz === vert) return err.push(`${n} 必須是水平或垂直，斜牆目前不支援`);
  const k = horiz ? 0 : 1, len = w.b[k] - w.a[k], fixed = w.a[1 - k];
  if (len <= 0) return err.push(`${n} 的 a 要在 b 的西邊或北邊`);
  const add = (s0, s1) => s1 > s0 && solids.push(horiz ? [w.a[0] + s0, w.a[0] + s1, fixed - w.t / 2, fixed + w.t / 2] : [fixed - w.t / 2, fixed + w.t / 2, w.a[1] + s0, w.a[1] + s1]);
  let p = -w.t / 2;
  for (const o of [...w.openings].sort((a, b) => a.at - b.at)) {
    if (!['door', 'entry', 'window', 'slide', 'open'].includes(o.type)) err.push(`${n} 有不認得的開口 ${o.type}`);
    if (o.at < 0 || o.at + o.w > len + E) err.push(`${n} 的 ${o.type}（at ${o.at}, w ${o.w}）超出牆長 ${len.toFixed(2)}`);
    if (o.at < p - E) err.push(`${n} 的開口互相重疊（at ${o.at}）`);
    if (o.sill + o.h > 2.8) err.push(`${n} 的 ${o.type} 高過天花板`);
    add(p, o.at); if (o.type === 'window' || o.type === 'entry') add(o.at, o.at + o.w); if (o.type === 'slide') add(o.at, o.at + o.w / 2);
    p = o.at + o.w;
  }
  add(p, len + w.t / 2);
});
const min = (k) => Math.min(...rooms.map((r) => r[k])), max = (k) => Math.max(...rooms.map((r) => r[k]));
const X0 = min('x0'), Z0 = min('z0'), GS = 0.1, W = Math.ceil((max('x1') - X0) / GS), H = Math.ceil((max('z1') - Z0) / GS);
// 室內外交界一定要有牆，否則房子會開洞
const inside = (x, z) => rooms.find((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
const onWall = (x, z) => walls.some((w) => w.a[1] === w.b[1] ? Math.abs(z - w.a[1]) < 0.06 && x > w.a[0] - 0.1 && x < w.b[0] + 0.1 : Math.abs(x - w.a[0]) < 0.06 && z > w.a[1] - 0.1 && z < w.b[1] + 0.1);
for (const r of rooms.filter((q) => !q.outdoor)) for (const [dx, dz, name] of [[0, -1, '北'], [0, 1, '南'], [-1, 0, '西'], [1, 0, '東']]) {
  let miss = 0; const L = dx ? r.z1 - r.z0 : r.x1 - r.x0;
  for (let s = 0.1; s < L; s += 0.1) { const x = dx ? (dx > 0 ? r.x1 : r.x0) : r.x0 + s, z = dz ? (dz > 0 ? r.z1 : r.z0) : r.z0 + s, o = inside(x + dx * 0.05, z + dz * 0.05); if ((!o || o.outdoor) && !onWall(x, z)) miss += 0.1; }
  if (miss > 0.15) err.push(`${r.name} 的${name}側有 ${miss.toFixed(1)} m 對外但沒有牆`);
}
const size = (i) => { const c = CATALOG[i.type], w = i.w || c.w, d = i.d || c.d, a = i.r * Math.PI / 180, q = (w * Math.abs(Math.cos(a)) + d * Math.abs(Math.sin(a))) / 2, v = (w * Math.abs(Math.sin(a)) + d * Math.abs(Math.cos(a))) / 2; return [i.x - q, i.x + q, i.z - v, i.z + v]; };
const hit = (a, b, m) => a[0] < b[1] - m && a[1] > b[0] + m && a[2] < b[3] - m && a[3] > b[2] + m;
const seat = (i) => ['chair', 'office'].includes(i.type);
for (const [key, s] of Object.entries(STYLES)) {
  const all = [...baseItems, ...s.living, ...s.study], bad = all.filter((i) => !CATALOG[i.type]);
  for (const i of bad) err.push(`${s.name}：目錄裡沒有家具 ${i.type}`);
  const items = all.filter((i) => CATALOG[i.type] && !CATALOG[i.type].flat && !CATALOG[i.type].high), at = (i) => `${CATALOG[i.type].name} (${i.x}, ${i.z})`;
  items.forEach((i, n) => {
    if (!inside(i.x, i.z)) err.push(`${s.name}：${at(i)} 在房子外面`);
    if (solids.some((q) => hit(size(i), q, 0.03))) warn.push(`${s.name}：${at(i)} 卡到牆`);
    items.slice(n + 1).forEach((j) => { if (!(seat(i) || seat(j)) && hit(size(i), size(j), 0.02)) warn.push(`${s.name}：${at(i)} 和 ${at(j)} 重疊`); });
  });
  const obs = [...solids, ...items.map(size)], free = new Uint8Array(W * H), seen = new Int32Array(W * H);
  const xz = (i) => [X0 + (i % W + 0.5) * GS, Z0 + (Math.floor(i / W) + 0.5) * GS];
  for (let i = 0; i < free.length; i++) { const [x, z] = xz(i); free[i] = inside(x, z) && !obs.some((q) => x > q[0] - 0.19 && x < q[1] + 0.19 && z > q[2] - 0.19 && z < q[3] + 0.19) ? 1 : 0; }
  let best = [], n = 0;
  for (let a = 0; a < free.length; a++) { if (!free[a] || seen[a]) continue; const q = [a]; seen[a] = ++n; for (let k = 0; k < q.length; k++) { const i = q[k], c = i % W; for (const j of [c ? i - 1 : -1, c < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < free.length && free[j] && !seen[j]) { seen[j] = n; q.push(j); } } if (q.length > best.length) best = q; }
  const ok = new Set(best.map((i) => inside(...xz(i))).filter(Boolean).map((r) => r.id)), no = rooms.filter((r) => !ok.has(r.id));
  if (no.length) warn.push(`${s.name}：走不進 ${no.map((r) => r.name).join('、')}（門太窄、沒有門，或家具擋路）`);
}
console.log('房間            寬 × 深 (m)     面積');
let sum = 0; for (const r of rooms) { const w = r.x1 - r.x0, d = r.z1 - r.z0; if (!r.outdoor) sum += w * d; console.log(`${r.name.padEnd(8, '　')} ${w.toFixed(2)} × ${d.toFixed(2)}   ${(w * d).toFixed(1)} m²（${(w * d * 0.3025).toFixed(1)} 坪）`); }
console.log(`室內合計 ${sum.toFixed(1)} m²（${(sum * 0.3025).toFixed(1)} 坪），以牆中心線計算\n`);
for (const e of err) console.log('錯誤：' + e); for (const w of warn) console.log('注意：' + w);
console.log(err.length || warn.length ? `${err.length} 個錯誤，${warn.length} 個注意` : '檢查通過');
process.exit(err.length ? 1 : 0);
