// 開始準備新版本：node scripts/prepare.mjs 1.1.2
// 升版本號、開新的待辦檔並結轉未完成項目、在 CHANGELOG 加上新段落。只改檔案，不提交。
// 平常在 develop 執行。急修時在 main 執行：只開這次的待辦檔，不結轉、不封版。
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SKILL, fail, git, isVersion, newer, pageVersion, readVersion, tagOf } from './lib.mjs';

const v = process.argv[2], old = readVersion(), branch = git('branch', '--show-current');
if (!isVersion(v)) fail('請給版本號，例如 node scripts/prepare.mjs 1.1.2');
if (!['develop', 'main'].includes(branch)) fail('要在 develop 分支，急修時在 main 分支');
if (git('status', '--porcelain')) fail('還有沒提交的修改');
if (!newer(v, old)) fail(`${v} 要比目前的 ${old} 大`);
if (!tagOf(old)) fail(`目前的 ${old} 還沒發布`);
if (tagOf(v)) fail(`${tagOf(v)} 已經存在`);

const hotfix = branch === 'main', todo = (x) => join(ROOT, `docs_dev/TODO_v${x}.md`);
if (existsSync(todo(v))) fail(`docs_dev/TODO_v${v}.md 已經存在`);
const left = !hotfix && existsSync(todo(old)) ? readFileSync(todo(old), 'utf8').split('\n').filter((l) => l.startsWith('- [ ]')) : [];
const moved = left.map((l, i) => {
  const m = l.match(/^- \[ \] #(\d+) (.+?)(（原 v[\d.]+ #\d+）)?$/);
  if (!m) fail(`待辦沒有編號：${l}`);
  return { from: m[1], to: i + 1, line: `- [ ] #${i + 1} ${m[2]}（原 v${old} #${m[1]}）` };
});

const edit = (f, fn) => { const p = join(ROOT, f); writeFileSync(p, fn(readFileSync(p, 'utf8'))); };
edit('plugin/.claude-plugin/plugin.json', (s) => s.replace(/("version": )"[^"]+"/, `$1"${v}"`));
edit(`${SKILL}/app/index.html`, (s) => s.replace(/<small>v[\d.]+<\/small>/, `<small>v${v}</small>`));
if (readVersion() !== v || pageVersion() !== v) fail('版本號沒有寫入成功');
edit('CHANGELOG.md', (s) => s.replace('\n## ', `\n## ${v}\n\n## `));

writeFileSync(todo(v), `# TODO v${v}\n\n這份文件會隨 repo 公開，不要寫個人資料。\n\n${moved.length ? `## 從 v${old} 結轉\n\n${moved.map((x) => x.line).join('\n')}\n\n` : ''}## 這一版\n\n`);
if (hotfix) {
  console.log(`已在 main 開始準備急修 v${v}。進版後馬上把 main 合回 develop`);
  const dev = JSON.parse(git('show', 'develop:plugin/.claude-plugin/plugin.json')).version;
  if (!newer(dev, v) && dev !== old) console.log(`注意：develop 準備中的版本是 ${dev}，合回後要改成比 ${v} 大的版本`);
} else {
  if (existsSync(todo(old))) edit(`docs_dev/TODO_v${old}.md`, (s) => `> ⛔ 已封版，不再修改。${moved.length ? `未完成項目結轉到 [v${v}](TODO_v${v}.md)：${moved.map((x) => `#${x.from} → #${x.to}`).join('、')}` : '沒有未完成項目。'}\n\n${s}`);
  console.log(`已開始準備 v${v}。docs_dev/TODO_v${old}.md 已封版`);
}
