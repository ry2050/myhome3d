// 把 app 資料夾合成一個 HTML 檔，方便直接打開或發布：node bundle.mjs [app 資料夾] [輸出檔]
// three.js 從 jsDelivr 載入，所以開啟時需要網路。
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = resolve(process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), 'app')), out = resolve(process.argv[3] || 'my-home-3d.html');
const read = (f) => readFileSync(join(dir, f), 'utf8');
const files = ['vendor/RoundedBoxGeometry.js', 'vendor/RoomEnvironment.js', 'plan.js', 'catalog.js', 'furniture.js', 'person.js', 'i18n.js', 'app.js'];
const scene = read('plan.js').match(/export \* from '\.\/(scenes\/[\w.-]+\.js)'/); // plan.js 只指定格局檔，合成時直接放格局內容
if (!scene) throw new Error("plan.js 要有一行 export * from './scenes/檔名.js'");
const key = (f) => f.split('/').pop().replace('.js', '');
let code = "import * as THREE from 'three';\nconst M = { three: THREE };\n";
for (const f of files) {
  const names = [];
  const body = read(f === 'plan.js' ? scene[1] : f)
    .replace(/import \* as (\w+) from 'three';/g, (_, n) => (n === 'THREE' ? '' : `const ${n} = THREE;`))
    .replace(/import \{([^}]*)\} from '([^']+)';/g, (_, n, from) => `const {${n.replace(/\sas\s/g, ': ')}} = M[${JSON.stringify(key(from + '.js').replace('.js', ''))}];`)
    .replace(/export \{([^}]*)\};?/g, (_, n) => { names.push(...n.split(',').map((x) => x.trim()).filter(Boolean)); return ''; })
    .replace(/export (const|let|function|class) (\w+)/g, (_, k, n) => { names.push(n); return `${k} ${n}`; });
  code += `\n// ── ${f} ──\nM[${JSON.stringify(key(f))}] = (() => {\n${body}\nreturn { ${names.join(', ')} };\n})();\n`;
}
if (/^\s*(import|export) (?!\* as THREE)/m.test(code)) throw new Error('還有沒處理到的 import 或 export');
const html = read('index.html')
  .replace('<link rel="stylesheet" href="studio.css">', () => `<style>\n${read('studio.css')}</style>`)
  .replace('<script type="module" src="app.js"></script>', () => `<script type="module">\n${code.replace(/<\/script/gi, '<\\/script')}</script>`);
writeFileSync(out, html);
console.log(`${out}（${Math.round(html.length / 1024)} KB）`);
