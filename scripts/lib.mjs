import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SKILL = 'plugin/skills/new-home-3d';
export const run = (cmd, args, opt = {}) => (execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', ...opt }) || '').trim();
export const show = (cmd, args, opt = {}) => run(cmd, args, { stdio: 'inherit', ...opt });
export const git = (...a) => run('git', a);
export const fail = (m) => { console.error('停止：' + m); process.exit(1); };
export const isVersion = (v) => /^\d+\.\d+\.\d+$/.test(v || '');
export const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
// 版本號的正本是 plugin.json，build 的正本是 BUILD；網頁左上角的「v1.1.1 (b26122501)」由 prepare.mjs 和 bump.mjs 一起寫入
export const PAGE = `${SKILL}/app/index.html`;
const LABEL = /<small>v([\d.]+) \(b(\d{8})\)<\/small>/, page = (root) => readFileSync(join(root, PAGE), 'utf8');
export const readVersion = (root = ROOT) => JSON.parse(readFileSync(join(root, 'plugin/.claude-plugin/plugin.json'), 'utf8')).version;
export const pageVersion = (root = ROOT) => page(root).match(LABEL)?.[1];
export const pageBuild = (root = ROOT) => page(root).match(LABEL)?.[2];
export const writeLabel = (v, b) => { const s = page(ROOT); if (!LABEL.test(s)) fail('index.html 找不到左上角的版本標示'); writeFileSync(join(ROOT, PAGE), s.replace(LABEL, `<small>v${v} (b${b})</small>`)); };
export const notes = (v, root = ROOT) => readFileSync(join(root, 'CHANGELOG.md'), 'utf8').split(/^## /m).find((s) => s.startsWith(v + ' ') || s.startsWith(v + '\n'))?.split('\n').slice(1).join('\n').trim();

// build：台北日期 YYMMDD 加當天流水號 NN，從所有分支最大的值往下編
export const readBuild = (root = ROOT) => readFileSync(join(root, 'BUILD'), 'utf8').trim();
export const writeBuild = (b) => { writeLabel(readVersion(), b); writeFileSync(join(ROOT, 'BUILD'), b + '\n'); };
export const nextBuild = () => {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: '2-digit', month: '2-digit', day: '2-digit' }).format(new Date()).replace(/\D/g, '');
  const refs = git('for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes').split('\n').filter(Boolean);
  const used = refs.map((r) => { try { return run('git', ['show', `${r}:BUILD`], { stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } });
  const now = [readBuild(), ...used].filter((b) => /^\d{8}$/.test(b)).sort().at(-1) || '';
  if (now.slice(0, 6) > day) fail(`BUILD 是 ${now}，比今天 ${day} 還晚`);
  if (now === day + '99') fail('今天的流水號用完了');
  return now.startsWith(day) ? String(Number(now) + 1) : day + '01';
};
// 同一個版本可以用新的 build 再發布，取最新的那個 tag
export const tagOf = (v) => git('tag', '-l', `v${v}_b*`).split('\n').sort().at(-1);
// 下載檔名都帶版本和 build，下載的人才知道自己拿到哪一版
export const zipName = (v, b) => `new-home-3d_v${v}_b${b}.zip`;
