// Genera l'immagine della casa finita per chi non vede la scena 3D.  Uso: node strumenti/ferma.mjs
import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { servi, browser } from './server.mjs';

const LARGA = 1200, ALTA = 860;
await mkdir('strumenti/uscita', { recursive: true });
await build({ entryPoints: ['src/scena/scena.js'], outdir: 'strumenti/uscita', bundle: true, format: 'esm', target: 'es2022', logLevel: 'error' });
const { url, chiudi } = await servi();
const b = await browser();
const p = await b.newPage({ viewport: { width: LARGA / 2, height: ALTA / 2 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => console.log('[errore]', e.message));
await p.goto(`${url}/strumenti/banco.html?n=48`);
await p.waitForFunction(() => window.pronto, null, { timeout: 60000 });
const dati = await p.evaluate(async ({ w, h }) => {
  window.s.scena.getObjectByName('ombra').visible = false; // ai bordi della foto si vedrebbe il taglio
  window.mostra({ T: 5, az: 0.5, el: 0.115, sera: 1, fine: true, rett: { x: w * 0.13, y: h * 0.04, w: w * 0.73, h: h * 0.9, ax: 0.5, ay: 0 } });
  window.s.raffina();
  const f = await new Promise((ok) => window.s.renderer.domElement.toBlob(ok, 'image/webp', 0.84));
  return [...new Uint8Array(await f.arrayBuffer())];
}, { w: LARGA / 2, h: ALTA / 2 });
await mkdir('assets/img', { recursive: true });
await writeFile('assets/img/casa-finita.webp', Buffer.from(dati));
console.log(`assets/img/casa-finita.webp ${(dati.length / 1024).toFixed(0)} KB`);
await b.close(); chiudi();
