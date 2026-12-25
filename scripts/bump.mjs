// 每次提交前執行：node scripts/bump.mjs
// build 是台北日期 YYMMDD 加當天流水號 NN，不沿用、不跳號，也不和其他分支重複。
// 會改兩個檔案：BUILD 和網頁左上角的標示，要一起提交。
import { nextBuild, writeBuild } from './lib.mjs';
const b = nextBuild();
writeBuild(b);
console.log(`build ${b}，提交訊息結尾加上 (b${b})`);
