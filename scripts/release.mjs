// 進版（只動本機，還沒公開任何東西）：node scripts/release.mjs 1.1.2
// 檢查、打包、提交、把 main 移到這個 commit、打 tag v<版本>_b<build>。
// 同一個版本要用新的 build 再發布一次：加 --same-version。已經打過的 tag 不會移動。
// 平常在 develop 執行。急修時可以在 main 執行，完成後要把 main 合回 develop。
import { PAGE, ROOT, fail, git, nextBuild, notes, pageVersion, readVersion, show, tagOf, writeBuild } from './lib.mjs';

const v = process.argv[2], branch = git('branch', '--show-current');
if (!v || v !== readVersion() || v !== pageVersion()) fail(`目前準備中的版本是 ${readVersion()}，請明確寫出同一個版本號`);
if (!['develop', 'main'].includes(branch)) fail('要在 develop 或 main 分支進版');
if (git('status', '--porcelain')) fail('還有沒提交的修改');
if (tagOf(v) && !process.argv.includes('--same-version')) fail(`${tagOf(v)} 已經存在。請先 prepare 下一版；確定要用同一個版本、新的 build 再發布，就加 --same-version`);
if (!notes(v)) fail(`CHANGELOG.md 的「## ${v}」還沒有內容`);
const hasMain = git('branch', '--list', 'main');
if (branch === 'develop' && hasMain && git('log', '--format=%h', 'develop..main')) fail('main 有 develop 沒有的提交，請先把 main 合回 develop');

const b = nextBuild(), tag = `v${v}_b${b}`;
show('node', ['scripts/build.mjs']); // 有問題就停在這裡，還沒改任何東西
writeBuild(b);
show('node', ['scripts/build.mjs']);
git('add', 'BUILD', PAGE);
git('commit', '-m', `release: v${v} (b${b})`);
if (branch === 'develop') git('branch', '-f', 'main', 'HEAD');
git('tag', '-a', tag, '-m', `New Home 3D ${tag}`);
console.log(`\n${tag} 已在本機準備好。確認 dist/site/demo/ 沒問題後，執行 node scripts/publish.mjs ${v}`);
if (branch === 'main') console.log('這次在 main 進版，請馬上把 main 合回 develop');
