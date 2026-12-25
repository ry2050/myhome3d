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
// 版本號的正本是 plugin.json；網頁左上角的版號由 prepare.mjs 一起寫入
export const readVersion = (root = ROOT) => JSON.parse(readFileSync(join(root, 'plugin/.claude-plugin/plugin.json'), 'utf8')).version;
export const pageVersion = (root = ROOT) => readFileSync(join(root, SKILL, 'app/index.html'), 'utf8').match(/<small>v([\d.]+)<\/small>/)?.[1];
export const notes = (v, root = ROOT) => readFileSync(join(root, 'CHANGELOG.md'), 'utf8').split(/^## /m).find((s) => s.startsWith(v + ' ') || s.startsWith(v + '\n'))?.split('\n').slice(1).join('\n').trim();

// build：台北日期 YYMMDD 加當天流水號 NN，從所有分支最大的值往下編
export const readBuild = (root = ROOT) => readFileSync(join(root, 'BUILD'), 'utf8').trim();
export const writeBuild = (b) => writeFileSync(join(ROOT, 'BUILD'), b + '\n');
export const nextBuild = () => {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: '2-digit', month: '2-digit', day: '2-digit' }).format(new Date()).replace(/\D/g, '');
  const refs = git('for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes').split('\n').filter(Boolean);
  const used = refs.map((r) => { try { return run('git', ['show', `${r}:BUILD`], { stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } });
  const now = [readBuild(), ...used].filter((b) => /^\d{8}$/.test(b)).sort().at(-1) || '';
  if (now.slice(0, 6) > day) fail(`BUILD 是 ${now}，比今天 ${day} 還晚`);
  if (now === day + '99') fail('今天的流水號用完了');
  return now.startsWith(day) ? String(Number(now) + 1) : day + '01';
};
export const tagOf = (v) => git('tag', '-l', `v${v}_b*`).split('\n')[0];
