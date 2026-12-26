// 從目前的檔案產生成品：node scripts/build.mjs
//   dist/my-home-3d_v<版本>_b<build>.zip  Claude / ChatGPT 共用 Skill
//   dist/site/            網站檔案，發布時整包放到 myopen/myhome3d/
import { checkSkillZip } from './check-skill-zip.mjs';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, lstatSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SKILL, fail, pageBuild, pageVersion, readBuild, readVersion, run, show, zipName } from './lib.mjs';

const v = readVersion(), b = readBuild(), dist = join(ROOT, 'dist'), site = join(dist, 'site'), demo = join(site, 'demo');
if (pageVersion() !== v) fail(`plugin.json 是 ${v}，網頁左上角是 ${pageVersion()}，兩者要一致`);
if (pageBuild() !== b) fail(`BUILD 是 ${b}，網頁左上角是 ${pageBuild()}，請執行 node scripts/bump.mjs`);
show('node', [`${SKILL}/check.mjs`]);

const lic = (d) => readFileSync(join(ROOT, d, 'LICENSE'), 'utf8');
if (lic('.') !== lic('plugin') || lic('.') !== lic(SKILL)) fail('三份 LICENSE 內容不一致');

// 官方目錄的限制：非圖片檔不到 256 KiB、檔名只能用英數和 . - _
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
for (const f of walk(join(ROOT, 'plugin'))) {
  const p = f.slice(ROOT.length + 1);
  const stat = lstatSync(f);
  if (stat.isSymbolicLink()) fail(p + ' 不可為符號連結');
  if (stat.size >= 256 * 1024) fail(`${p} 超過 256 KiB，官方目錄會轉人工審查`);
  if (!/^[\w./-]+$/.test(p) || p.includes('.DS_Store')) fail(`${p} 不能放在外掛裡`);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(site, 'downloads'), { recursive: true });
const zip = zipName(v, b); // 只有檔名帶版本，裡面的資料夾要和 Skill 同名
run('zip', ['-qrX', join(dist, zip), 'my-home-3d'], { cwd: join(ROOT, SKILL, '..') });

checkSkillZip(join(dist, zip));

for (const f of ['README.md', 'process.html', 'process.en.html', 'process.css', 'images', 'video']) cpSync(join(ROOT, 'site', f), join(site, f), { recursive: true });
cpSync(join(dist, zip), join(site, 'downloads', zip));
// 網頁和 README 裡寫的 my-home-3d.zip 換成這一版的檔名。舊的固定網址由 redirects.txt 轉到最新檔案
for (const f of ['process.html', 'process.en.html', 'README.md']) { const s = readFileSync(join(site, f), 'utf8'); if (!s.includes('downloads/my-home-3d.zip')) fail(`${f} 找不到下載連結`); writeFileSync(join(site, f), s.replaceAll('my-home-3d.zip', zip)); }

// demo 和外掛是同一份程式，只差四處：Three.js 改由自己的網站提供、存檔位置獨立、檔案網址帶版號、說明頁連結有文字
cpSync(join(ROOT, SKILL, 'app'), demo, { recursive: true });
cpSync(join(ROOT, 'site/vendor'), join(demo, 'vendor'), { recursive: true });
const edit = (f, ...rules) => {
  let s = readFileSync(join(demo, f), 'utf8');
  for (const [a, b] of rules) { const n = s.replace(a, b); if (n === s) fail(`${f} 找不到 ${a}，demo 沒有改到`); s = n; }
  writeFileSync(join(demo, f), s);
};
const q = `?v${v}_b${b}`; // 網站讓瀏覽器快取 4 小時，網址帶版號才能馬上看到新版
for (const f of ['process.html', 'process.en.html']) edit(`../${f}`, ['"process.css"', `"process.css${q}"`]);
edit('index.html', ['</svg></a></div>', '</svg><span>怎麼做的</span></a></div>'], [/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/build\//, './vendor/'], ['"studio.css"', `"studio.css${q}"`], ['"app.js"', `"app.js${q}"`]);
edit('app.js', [/'home3d-' \+ k/g, "'home3d-demo-v1-' + k"], [/from '(\.\/(?:plan|catalog|furniture|person|i18n)\.js)'/g, `from '$1${q}'`]);
edit('furniture.js', [/from '(\.\/catalog\.js)'/, `from '$1${q}'`]);
edit('plan.js', [/from '(\.\/scenes\/[\w.-]+\.js)'/, `from '$1${q}'`]);
// 英文示範：demo/en.html 和中文版共用同一套程式，只有這一頁的文字和語言設定不同
const { EN } = await import('data:text/javascript,' + encodeURIComponent(readFileSync(join(demo, 'i18n.js'), 'utf8'))), cjk = /[\u4e00-\u9fff]/;
const page = readFileSync(join(demo, 'index.html'), 'utf8')
  .replace('<html lang="zh-Hant">', '<html lang="en">')
  .replace(/(<meta name="description" content=")[^"]*/, '$1Turn a floor plan into a 3D home you can walk through. Switch styles, move furniture, hang art and repaint walls, and enter real furniture sizes to see if they fit. Made with Claude, source available.')
  .replace(', in Traditional Chinese', '').replace('/myhome3d/process"', '/myhome3d/process.en"')
  .replace(/>([^<>]+)</g, (m, s) => (EN[s.trim()] ? `>${s.replace(s.trim(), EN[s.trim()])}<` : m))
  .replace(/(title|aria-label|placeholder)="([^"]+)"/g, (m, a, s) => (EN[s] ? `${a}="${EN[s]}"` : m));
if (cjk.test(page)) fail(`demo/en.html 還有中文：${page.split('\n').find((l) => cjk.test(l)).trim().slice(0, 120)}`);
writeFileSync(join(demo, 'en.html'), page);
// 介面、家具、房間的每一句中文都要有英文
const names = ['catalog.js', 'furniture.js', 'scenes/3-bedroom.js'].flatMap((f) => [...readFileSync(join(demo, f), 'utf8').replace(/\/\/.*$/gm, '').matchAll(/'([^'\n]*[\u4e00-\u9fff][^'\n]*)'/g)].map((m) => m[1]));
const said = readFileSync(join(demo, 'app.js'), 'utf8'), lines = [...said.matchAll(/\btr\('([^']+)'\)/g)].map((m) => m[1]);
for (const m of said.matchAll(/\btr`((?:[^`$]|\$\{(?:[^{}]|\{[^{}]*\})*\})*)`/g)) { let n = 0; lines.push(m[1].replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, () => `{${n++}}`)); }
const lost = [...new Set([...names, ...lines])].filter((k) => !Object.hasOwn(EN, k));
if (lost.length) fail(`i18n.js 缺少英文：${lost.join('、')}`);

console.log(`\n已產生 v${v} (b${b})：dist/${zip}、dist/site/`);
