// Servidor local do protótipo: node ferramentas/srv.mjs e abra http://localhost:4173
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const aqui = path.dirname(fileURLToPath(import.meta.url)), raizes = [path.join(aqui, '../prototipo'), aqui];
const tipos = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = raizes.map(r => path.join(r, p)).find((f, i) => f.startsWith(path.normalize(raizes[i] + path.sep)) && fs.existsSync(f) && fs.statSync(f).isFile());
  if (!f) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(s);
}).listen(4173, '127.0.0.1');
