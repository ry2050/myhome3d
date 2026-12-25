// 從目前的檔案產生成品：node scripts/build.mjs
//   dist/my-home-3d_v<版本>_b<build>.zip  可上傳到 Claude 的 Skill
//   dist/site/            網站檔案，發布時整包放到 myopen/myhome3d/
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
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
  if (statSync(f).size >= 256 * 1024) fail(`${p} 超過 256 KiB，官方目錄會轉人工審查`);
  if (!/^[\w./-]+$/.test(p) || p.includes('.DS_Store')) fail(`${p} 不能放在外掛裡`);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(site, 'downloads'), { recursive: true });
const zip = zipName(v, b); // 只有檔名帶版本，裡面的資料夾要和 Skill 同名
run('zip', ['-qrX', join(dist, zip), 'my-home-3d'], { cwd: join(ROOT, SKILL, '..') });

for (const f of ['README.md', 'process.html', 'process.css', 'images', 'video']) cpSync(join(ROOT, 'site', f), join(site, f), { recursive: true });
cpSync(join(dist, zip), join(site, 'downloads', zip));
// 網頁和 README 裡寫的 my-home-3d.zip 換成這一版的檔名。舊的固定網址由 redirects.txt 轉到最新檔案
for (const f of ['process.html', 'README.md']) { const s = readFileSync(join(site, f), 'utf8'); if (!s.includes('downloads/my-home-3d.zip')) fail(`${f} 找不到下載連結`); writeFileSync(join(site, f), s.replaceAll('my-home-3d.zip', zip)); }

// demo 和外掛是同一份程式，只差三處：Three.js 改由自己的網站提供、存檔位置獨立、檔案網址帶版號
cpSync(join(ROOT, SKILL, 'app'), demo, { recursive: true });
cpSync(join(ROOT, 'site/vendor'), join(demo, 'vendor'), { recursive: true });
const edit = (f, ...rules) => {
  let s = readFileSync(join(demo, f), 'utf8');
  for (const [a, b] of rules) { const n = s.replace(a, b); if (n === s) fail(`${f} 找不到 ${a}，demo 沒有改到`); s = n; }
  writeFileSync(join(demo, f), s);
};
const q = `?v${v}_b${b}`; // 網站讓瀏覽器快取 4 小時，網址帶版號才能馬上看到新版
edit('index.html', [/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\/build\//, './vendor/'], ['"studio.css"', `"studio.css${q}"`], ['"app.js"', `"app.js${q}"`]);
edit('app.js', [/'home3d-' \+ k/g, "'home3d-demo-v1-' + k"], [/from '(\.\/(?:plan|catalog|furniture|person)\.js)'/g, `from '$1${q}'`]);
edit('furniture.js', [/from '(\.\/catalog\.js)'/, `from '$1${q}'`]);
edit('plan.js', [/from '(\.\/scenes\/[\w.-]+\.js)'/, `from '$1${q}'`]);
console.log(`\n已產生 v${v} (b${b})：dist/${zip}、dist/site/`);
