// 發布一個已經打好的 tag：node scripts/publish.mjs 1.1.2 [--site ../myopen] [--dry-run]
// 三個地方都從同一個 tag 產生：GitHub Release、main 分支（官方外掛目錄追蹤這裡）、myopen 網站。
// 同一個版本有多個 build 時，發布最新的 tag。中途失敗可以重跑，已完成的步驟會跳過。需要 git 和已登入的 gh。
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { ROOT, fail, git, isVersion, notes, readBuild, readVersion, run, show, tagOf, zipName } from './lib.mjs';

const args = process.argv.slice(2), v = args[0], tag = isVersion(v) ? tagOf(v) : '', dry = args.includes('--dry-run');
const site = resolve(ROOT, args.includes('--site') ? args[args.indexOf('--site') + 1] : '../myopen');
const repo = 'ry2050/myhome3d';
if (!isVersion(v)) fail('請給版本號，例如 node scripts/publish.mjs 1.1.2');
if (!tag) fail(`沒有 v${v} 的 tag，請先執行 node scripts/release.mjs ${v}`);
const commit = git('rev-list', '-n1', tag);
if (git('rev-parse', 'main') !== commit) fail(`main 不在 ${tag}`);
if (git('log', '--format=%h', 'develop..main')) fail('請先把 main 合回 develop');
const web = (...a) => run('git', a, { cwd: site });
if (!existsSync(join(site, '.git'))) fail(`找不到 myopen：${site}`);
if (web('branch', '--show-current') !== 'main') fail('myopen 要在 main 分支');
if (web('status', '--porcelain')) fail('myopen 還有沒提交的修改');

// 用 tag 的內容重新打包，不受目前資料夾裡的修改影響
const tmp = mkdtempSync(join(tmpdir(), 'myhome3d-')), src = join(tmp, 'src');
git('worktree', 'add', '--detach', src, tag);
try {
  if (`v${readVersion(src)}_b${readBuild(src)}` !== tag) fail(`${tag} 裡的版本是 v${readVersion(src)}_b${readBuild(src)}`);
  show('node', ['scripts/build.mjs'], { cwd: src });
  const file = zipName(v, readBuild(src)), zip = join(src, 'dist', file);

  if (!dry) web('pull', '--ff-only', 'origin', 'main');
  rmSync(join(site, 'myhome3d'), { recursive: true, force: true });
  cpSync(join(src, 'dist/site'), join(site, 'myhome3d'), { recursive: true });
  // 換掉 _redirects 裡 My Home 3D 那一段，其他網站的規則不動
  const rules = join(site, '_redirects'), old = existsSync(rules) ? readFileSync(rules, 'utf8') : '';
  const others = old.split('\n').filter((l) => !/^(# (?:My|New) Home 3D|\/(home3d|new-home-3d|myhome3d)([\/\s]|$))/.test(l)).join('\n').trimEnd();
  writeFileSync(rules, `${others}\n${readFileSync(join(src, 'site/redirects.txt'), 'utf8').replaceAll('{zip}', file)}`.trimStart());
  web('add', '-A', 'myhome3d', '_redirects');
  if (dry) { console.log(web('diff', '--cached', '--stat')); console.log('\n試跑完成，沒有推送。myopen 的變更還在暫存區'); }
  else {
    // 1. 原始碼、tag 一起推，不會只成功一半
    show('git', ['push', '--atomic', 'origin', 'main', 'develop', tag]);

    // 2. GitHub Release
    const gh = (...a) => run('gh', ['api', ...a]);
    let rel;
    try { rel = JSON.parse(run('gh', ['api', `repos/${repo}/releases/tags/${tag}`], { stdio: ['ignore', 'pipe', 'ignore'] })); } catch { /* 還沒有這一版 */ }
    if (!rel) {
      writeFileSync(join(tmp, 'notes.json'), JSON.stringify({ tag_name: tag, name: `My Home 3D ${tag}`, body: notes(v, src) }));
      rel = JSON.parse(gh('-X', 'POST', `repos/${repo}/releases`, '--input', join(tmp, 'notes.json')));
    }
    if (!rel.assets?.some((a) => a.name === file)) gh('-X', 'POST', `https://uploads.github.com/repos/${repo}/releases/${rel.id}/assets?name=${file}`, '-H', 'Content-Type: application/zip', '--input', zip);

    // 3. 網站，推上去後 Cloudflare Pages 自動部署
    if (web('status', '--porcelain')) web('commit', '-m', `feat: My Home 3D ${tag}`, '-m', `來源：${repo}@${commit.slice(0, 7)}`);
    show('git', ['push', 'origin', 'main'], { cwd: site });
    console.log(`\n${tag} 已發布：${rel.html_url}\nhttps://www.myopen.app/myhome3d/demo/（約一兩分鐘後生效）`);
  }
} finally { git('worktree', 'remove', '--force', src); rmSync(tmp, { recursive: true, force: true }); }
