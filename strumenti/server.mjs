// Piccolo server locale e browser di prova, condivisi dagli altri strumenti.
import http from 'node:http';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };

export function servi(porta = 0) {
  return new Promise((ok) => {
    const s = http.createServer(async (q, r) => {
      const f = path.join(process.cwd(), decodeURIComponent(new URL(q.url, 'http://x').pathname));
      try {
        const b = await readFile(f.endsWith('/') ? `${f}index.html` : f);
        r.writeHead(200, { 'content-type': TIPI[path.extname(f)] ?? (f.endsWith('/') ? TIPI['.html'] : 'application/octet-stream') });
        r.end(b);
      } catch { r.writeHead(404); r.end(); }
    }).listen(porta, '127.0.0.1', () => ok({ chiudi: () => s.close(), url: `http://127.0.0.1:${s.address().port}` }));
  });
}

// Nelle sessioni cloud il browser è già installato qui; altrove Playwright usa il suo.
const FISSO = '/opt/pw-browsers/chromium';
export const browser = () => chromium.launch({
  executablePath: existsSync(FISSO) ? FISSO : undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
