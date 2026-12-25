// 把示範格局畫成有尺寸標註的平面圖：node scripts/floor-plan.mjs
// 輸出 site/images/floor-plan.png 和英文版 site/images/en/floor-plan.png，讓還沒有平面圖的人拿來試 Skill。改過示範格局要重跑。需要 Google Chrome，路徑可用 CHROME 指定。
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, SKILL, fail, run } from './lib.mjs';

const TITLE = '三房兩廳兩衛 平面圖';
const SHIFT = { utility: [0, -45], dining: [40, 0], hall: [15, 0], bath: [0, -15], kid: [0, -15], ensuite: [15, -25], study: [0, 25], master: [0, 25] }; // 標籤避開門的弧線，公分
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chrome)) fail(`找不到 Chrome：${chrome}`);
const { rooms, walls } = await import(join(ROOT, SKILL, 'app/plan.js'));

const cm = (v) => Math.round(v * 100), out = [], add = (s) => out.push(s), INK = '#2b2b2b';
const indoor = rooms.filter((r) => !r.outdoor);
const X1 = Math.max(...indoor.map((r) => r.x1)), Z1 = Math.max(...indoor.map((r) => r.z1)), ZB = Math.max(...rooms.map((r) => r.z1));

// 陽台欄杆，畫在牆的下面
for (const r of rooms.filter((q) => q.outdoor)) add(`<rect x="${cm(r.x0)}" y="${cm(r.z0)}" width="${cm(r.x1 - r.x0)}" height="${cm(r.z1 - r.z0)}" fill="none" stroke="${INK}" stroke-width="5"/>`);
for (const w of walls) add(`<line x1="${cm(w.a[0])}" y1="${cm(w.a[1])}" x2="${cm(w.b[0])}" y2="${cm(w.b[1])}" stroke="${INK}" stroke-width="${cm(w.t)}" stroke-linecap="square"/>`);
for (const w of walls) {
  const horiz = w.a[1] === w.b[1], t = cm(w.t), P = (s, off = 0) => (horiz ? [cm(w.a[0] + s), cm(w.a[1]) + off] : [cm(w.a[0]) + off, cm(w.a[1] + s)]).join(' ');
  for (const o of w.openings) {
    const s = o.at, e = o.at + o.w, r = cm(o.w);
    add(`<path d="M${P(s)}L${P(e)}" stroke="#fff" stroke-width="${t + 2}"/>`);
    if (o.type === 'window' || o.type === 'slide') add(`<path d="M${P(s, -t / 2)}L${P(e, -t / 2)}L${P(e, t / 2)}L${P(s, t / 2)}ZM${P(s)}L${P(e)}" fill="#fff" stroke="${INK}" stroke-width="2"/>`);
    // 門軸在 at 那一端。和 3D 程式相同：橫牆往北開、直牆往東開，flip 相反
    if (o.type === 'door' || o.type === 'entry') { const k = (horiz ? -1 : 1) * (o.flip ? -1 : 1); add(`<path d="M${P(s)}L${P(s, k * r)}A${r} ${r} 0 0 ${(horiz ? k < 0 : k > 0) ? 1 : 0} ${P(e)}" fill="none" stroke="${INK}" stroke-width="2.5"/>`); }
    if (o.type === 'entry') add(`<text transform="translate(-22 ${cm(w.a[1] + s + o.w / 2)}) rotate(-90)" class="d">大門</text>`);
  }
}
for (const r of rooms) {
  const [sx, sy] = SHIFT[r.id] || [0, 0], x = cm((r.x0 + r.x1) / 2) + sx, y = cm((r.z0 + r.z1) / 2) + sy;
  add(`<text x="${x}" y="${y - 4}" class="n">${r.name}</text><text x="${x}" y="${y + 21}" class="d">${cm(r.x1 - r.x0)} × ${cm(r.z1 - r.z0)}</text>`);
}
// 四邊的尺寸線，取貼著那一側的房間
const uniq = (a) => [...new Set(a.map(cm))].sort((p, q) => p - q), pairs = (a) => a.slice(1).map((q, i) => [a[i], q]);
const across = (y, xs) => pairs(xs).forEach(([p, q]) => add(`<path d="M${p} ${y}H${q}M${p} ${y - 9}V${y + 9}M${q} ${y - 9}V${y + 9}" stroke="#777" stroke-width="1.5"/><text x="${(p + q) / 2}" y="${y - 9}" class="m">${q - p}</text>`));
const down = (x, ys) => pairs(ys).forEach(([p, q]) => add(`<path d="M${x} ${p}V${q}M${x - 9} ${p}H${x + 9}M${x - 9} ${q}H${x + 9}" stroke="#777" stroke-width="1.5"/><text transform="translate(${x - 9} ${(p + q) / 2}) rotate(-90)" class="m">${q - p}</text>`));
across(-95, uniq([0, X1])); across(-50, uniq(indoor.filter((r) => r.z0 === 0).flatMap((r) => [r.x0, r.x1])));
across(cm(ZB) + 50, uniq(indoor.filter((r) => r.z1 === Z1).flatMap((r) => [r.x0, r.x1])));
down(-65, uniq(rooms.filter((r) => r.x0 === 0).flatMap((r) => [r.z0, r.z1]))); down(cm(X1) + 65, uniq(indoor.filter((r) => r.x1 === X1).flatMap((r) => [r.z0, r.z1])));

const area = indoor.reduce((n, r) => n + (r.x1 - r.x0) * (r.z1 - r.z0), 0), nx = cm(X1) - 40, ny = cm(Z1) + 48;
['單位：公分，尺寸為牆中心線', `室內 ${area.toFixed(1)} m²（${(area / 3.305785).toFixed(1)} 坪），不含前陽台`, '示範用虛構格局'].forEach((s, i) => add(`<text x="520" y="${ny + i * 29}" class="s">${s}</text>`));
add(`<path d="M${nx} -155l12 34-12-8-12 8z" fill="${INK}"/><text x="${nx}" y="-163" class="m">北</text><text x="0" y="-140" class="n" style="text-anchor:start;font-size:30px">${TITLE}</text>`);

// 英文版：房間名稱用介面的字典，其他句子寫在這裡
const { EN } = await import(join(ROOT, SKILL, 'app/i18n.js'));
const WORDS = { ...EN, [TITLE]: 'Three-bedroom floor plan', '大門': 'Entrance', '北': 'N', '單位：公分，尺寸為牆中心線': 'Units: cm, wall centre to wall centre', '示範用虛構格局': 'Fictional plan for demonstration' };
const english = (t) => WORDS[t] || t.replace(/^室內 ([\d.]+) m².*$/, (_, a) => `Indoor ${a} m² (${Math.round(a * 10.764)} sq ft), excluding balcony`);
const svg = { '': out.join(''), 'en/': out.join('').replace(/>([^<>]*[\u4e00-\u9fff][^<>]*)</g, (_, t) => { const e = english(t); if (/[\u4e00-\u9fff]/.test(e)) fail(`平面圖缺少英文：${t}`); return `>${e}<`; }) };

const W = cm(X1) + 220, H = cm(ZB) + 270;
mkdirSync(join(ROOT, 'site/images/en'), { recursive: true });
for (const [dir, body] of Object.entries(svg)) {
  const tmp = mkdtempSync(join(tmpdir(), 'floor-plan-')), png = join(ROOT, 'site/images', dir, 'floor-plan.png');
  try {
    writeFileSync(join(tmp, 'plan.html'), `<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0}text{font-family:"PingFang TC","Noto Sans TC",sans-serif;text-anchor:middle;fill:${INK}}.n{font-size:25px;font-weight:600}.d{font-size:19px;fill:#555}.m{font-size:18px;fill:#555}.s{font-size:18px;text-anchor:start;fill:#555}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -195 ${W} ${H}" width="${W}" height="${H}" style="display:block;background:#fff">${body}</svg>`);
    run(chrome, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1.5', `--window-size=${W},${H}`, `--user-data-dir=${join(tmp, 'chrome')}`, `--screenshot=${png}`, `file://${join(tmp, 'plan.html')}`], { stdio: ['ignore', 'pipe', 'ignore'], timeout: 45000 });
  } finally { rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); }
  console.log(`已產生 site/images/${dir}floor-plan.png（${W * 1.5} × ${H * 1.5}）`);
}
