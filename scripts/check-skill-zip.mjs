// 驗證實際發給使用者的 ZIP，不從 repo 載入引擎或補檔。
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from './lib.mjs';

export function checkSkillZip(zip) {
  const name = 'my-home-3d';
  const entries = run('unzip', ['-Z1', zip]).split('\n');
  if (entries.some(p => !p.startsWith(name + '/') || p.split('/').includes('..')) ||
      entries.filter(p => p.endsWith('/SKILL.md')).length !== 1 ||
      !entries.includes(name + '/SKILL.md')) {
    throw new Error('共用 ZIP 必須只有一個 my-home-3d/ 根目錄，內含唯一的 SKILL.md');
  }
  const tmp = mkdtempSync(join(tmpdir(), 'home3d-skill-'));
  try {
    run('unzip', ['-q', zip, '-d', tmp]);
    const cwd = join(tmp, name);
    const header = readFileSync(join(cwd, 'SKILL.md'), 'utf8').split(/^---\s*$/m);
    if (header[0] !== '' || header.length < 3 || !/^name: my-home-3d\s*$/m.test(header[1]) ||
        !/^description: [^\s].*/m.test(header[1])) throw new Error('SKILL.md 缺少正確的名稱或描述');
    for (const f of ['LICENSE', 'app/vendor/THREE-LICENSE']) {
      if (!readFileSync(join(cwd, f)).length) throw new Error(f + ' 不可為空');
    }
    const opt = { cwd, env: { ...process.env, TMPDIR: tmp } };
    run(process.execPath, ['check.mjs', 'app'], opt);
    run(process.execPath, ['bundle.mjs', 'app', 'home.html'], opt);
    const html = readFileSync(join(cwd, 'home.html'), 'utf8');
    if (!html.includes('Required Notice:') || !html.includes('new THREE.WebGLRenderer') ||
        html.includes('src="app.js"') || html.includes('href="studio.css"')) {
      throw new Error('ZIP 內的工具未產生含授權與內建引擎的單檔 HTML');
    }
    console.log('共用 Skill ZIP：目錄、說明、授權、格局檢查與 HTML 合成通過');
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
