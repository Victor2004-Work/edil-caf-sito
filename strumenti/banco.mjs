// Guarda il modello in una fase e da un punto di vista: node strumenti/banco.mjs nome T az el [larghezza altezza] ...
import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { servi, browser } from './server.mjs';

const viste = JSON.parse(process.argv[2]);
await mkdir('strumenti/uscita', { recursive: true });
await build({ entryPoints: ['src/scena/scena.js'], outdir: 'strumenti/uscita', bundle: true, format: 'esm', target: 'es2022', logLevel: 'error' });
const { url, chiudi } = await servi();
const b = await browser();
const errori = new Set();
const coda = [...viste];
async function lavora() {
  for (let v; (v = coda.shift());) {
    const { nome, w = 1200, h = 800, dpr = 1, n = 24, ...stato } = v;
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    p.on('console', (m) => { if (!/GPU stall|404/.test(m.text())) errori.add(m.text().slice(0, 1500)); });
    p.on('pageerror', (e) => errori.add(e.message));
    await p.goto(`${url}/strumenti/banco.html?n=${n}`);
    await p.waitForFunction(() => window.pronto, null, { timeout: 60000 }).catch(() => errori.add('scena non pronta'));
    const info = await p.evaluate((o) => window.mostra(o), stato);
    await p.screenshot({ path: `strumenti/uscita/${nome}.png` });
    console.log(nome, JSON.stringify(info));
    await p.close();
  }
}
await Promise.all([lavora(), lavora(), lavora()]);
for (const e of errori) console.log('[pagina]', e);
await b.close(); chiudi();
