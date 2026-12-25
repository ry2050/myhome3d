// 本機預覽：node scripts/serve.mjs [埠號，預設 8000]
// 不讓瀏覽器快取，重新整理一定拿到最新的檔案。只接受本機連線。
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';
import { ROOT, SKILL } from './lib.mjs';

const port = Number(process.argv[2]) || 8000, APP = `/${SKILL}/app/`;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.zip': 'application/zip' };
createServer(async (req, res) => {
  const send = (code, body, head = {}) => { res.writeHead(code, { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8', ...head }); res.end(body); };
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path === '/') return send(302, '', { Location: APP });
    let file = join(ROOT, path);
    if (!file.startsWith(ROOT + sep) || path.split('/').some((p) => p.startsWith('.'))) return send(404, '找不到檔案');
    if ((await stat(file)).isDirectory()) { if (!path.endsWith('/')) return send(302, '', { Location: path + '/' }); file = join(file, 'index.html'); }
    send(200, await readFile(file), { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
  } catch { send(404, '找不到檔案'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/`));
