// 開始準備新版本：node scripts/prepare.mjs 1.1.2
// 升版本號、開新的待辦檔並結轉未完成項目、在 CHANGELOG 加上新段落。只改檔案，不提交。
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SKILL, fail, git, isVersion, newer, pageVersion, readVersion, tagOf } from './lib.mjs';

const v = process.argv[2], old = readVersion();
if (!isVersion(v)) fail('請給版本號，例如 node scripts/prepare.mjs 1.1.2');
if (git('branch', '--show-current') !== 'develop') fail('要在 develop 分支');
if (git('status', '--porcelain')) fail('還有沒提交的修改');
if (!newer(v, old)) fail(`${v} 要比目前的 ${old} 大`);
if (!tagOf(old)) fail(`目前的 ${old} 還沒發布`);

const edit = (f, fn) => { const p = join(ROOT, f); writeFileSync(p, fn(readFileSync(p, 'utf8'))); };
edit('plugin/.claude-plugin/plugin.json', (s) => s.replace(/("version": )"[^"]+"/, `$1"${v}"`));
edit(`${SKILL}/app/index.html`, (s) => s.replace(/<small>v[\d.]+<\/small>/, `<small>v${v}</small>`));
if (readVersion() !== v || pageVersion() !== v) fail('版本號沒有寫入成功');
edit('CHANGELOG.md', (s) => s.replace('\n## ', `\n## ${v}\n\n## `));

const todo = (x) => join(ROOT, `docs_dev/TODO_v${x}.md`);
const left = existsSync(todo(old)) ? readFileSync(todo(old), 'utf8').split('\n').filter((l) => l.startsWith('- [ ]')) : [];
writeFileSync(todo(v), `# TODO v${v}\n\n這份文件會隨 repo 公開，不要寫個人資料。\n\n${left.length ? `## 從 v${old} 結轉\n\n${left.join('\n')}\n\n` : ''}## 這一版\n\n`);
console.log(`已開始準備 v${v}。docs_dev/TODO_v${old}.md 封版，不再修改`);
