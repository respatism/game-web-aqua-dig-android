// Server lokal kecil: buka alamat Wi-Fi yang tercetak dari HP di jaringan yang sama.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('./dist', import.meta.url))), port = Number(process.env.PORT) || 8080;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
export function serve(path = '') {
  createServer(async (q, s) => {
    try {
      let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
      const f = normalize(join(root, p)); if (!f.startsWith(root + sep)) throw 0;
      const d = await readFile(f); s.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(d);
    } catch { s.writeHead(404).end('Tidak ditemukan'); }
  }).listen(port, '0.0.0.0', () => {
    console.log(`\n  Di komputer ini : http://localhost:${port}/${path}`);
    for (const l of Object.values(networkInterfaces()).flat()) if (l && l.family === 'IPv4' && !l.internal) console.log(`  Di HP (Wi-Fi)   : http://${l.address}:${port}/${path}`);
    console.log('\n  Tekan Ctrl+C untuk berhenti.\n');
  });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) serve(process.argv[2]);
