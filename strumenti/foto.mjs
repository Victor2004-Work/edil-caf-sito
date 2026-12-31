// Fotografa la pagina lungo lo scorrimento.  Uso: node strumenti/foto.mjs [s,s,s] [telefono,pc] [campioni] [dpr]
import { mkdir } from 'node:fs/promises';
import { servi, browser } from './server.mjs';

const punti = (process.argv[2] ?? '0,0.7,1.5,2.2,3,3.8,4.6,5.3,6,6.8,8').split(',').map(Number);
const quali = (process.argv[3] ?? 'telefono,pc').split(',');
const campioni = process.argv[4] ?? '6', dpr = process.argv[5] ?? '1';
const SCHERMO = { telefono: { width: 390, height: 844 }, corto: { width: 390, height: 664 }, piccolo: { width: 360, height: 640 }, pc: { width: 1440, height: 900 }, grande: { width: 1920, height: 1080 }, basso: { width: 1280, height: 640 }, tablet: { width: 820, height: 1180 } };

await mkdir('strumenti/uscita', { recursive: true });
const { url, chiudi } = await servi();
const b = await browser();
const avvisi = new Set();
const coda = quali.flatMap((q) => punti.map((s) => ({ q, s })));
const pagine = {};

async function apri(q) {
  const p = await b.newPage({ viewport: SCHERMO[q], deviceScaleFactor: +dpr });
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) avvisi.add(`${q}: ${m.text().slice(0, 600)}`); });
  p.on('pageerror', (e) => avvisi.add(`${q}: ${e.message}`));
  await p.goto(`${url}/?fermo&n=${campioni}&dpr=${dpr}`);
  await p.waitForFunction(() => window.__sito, null, { timeout: 60000 });
  return p;
}

async function lavora() {
  for (let v; (v = coda.shift());) {
    const p = pagine[v.q]?.pop() ?? await apri(v.q);
    await p.evaluate((s) => { const c = document.querySelector('.cantiere'), h = document.querySelector('.palco').clientHeight; scrollTo(0, c.offsetTop + s * h); }, v.s);
    await p.waitForTimeout(120);
    await p.waitForFunction(() => !window.__sito.stato().attivo, null, { timeout: 90000 }).catch(() => avvisi.add(`${v.q} ${v.s}: scena ancora in movimento`));
    await p.waitForTimeout(1300); // le ultime parole finiscono di entrare
    await p.screenshot({ path: `strumenti/uscita/${v.q}-${String(v.s).replace('.', '_')}.png` });
    (pagine[v.q] ??= []).push(p);
  }
}
await Promise.all([lavora(), lavora(), lavora(), lavora()]);
for (const a of avvisi) console.log('[avviso]', a);
await b.close(); chiudi();
