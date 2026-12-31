// Prova le versioni di riserva: animazioni ridotte, niente 3D, script bloccati, memoria grafica persa.
// Uso: node strumenti/ripieghi.mjs   (foto intere in strumenti/uscita/riserva-*.png)
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { servi, browser } from './server.mjs';

await mkdir('strumenti/uscita', { recursive: true });
const { url, chiudi } = await servi();
const TEL = { width: 390, height: 844 }, PC = { width: 1440, height: 900 };
const b = await browser();
const senza3d = await chromium.launch({ executablePath: existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--disable-3d-apis', '--disable-gpu'] });

async function ferma(nome, quale, opzioni) {
  const c = await quale.newContext(opzioni), p = await c.newPage(), errori = [], richieste = [];
  p.on('pageerror', (e) => errori.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
  p.on('request', (r) => richieste.push(r.url()));
  await p.goto(url, { waitUntil: 'networkidle' });
  const esito = await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 40)); }
    scrollTo(0, 0);
    const img = document.querySelector('.ferma'), vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && +s.opacity === 1 && s.visibility === 'visible'; };
    return {
      animata: document.documentElement.classList.contains('anima'), foto: vis(img) && img.naturalWidth > 0,
      nascosti: [...document.querySelectorAll('h1, h2, .battuta p, .parola, .barra a, .azioni a')].filter((e) => !vis(e) && !e.closest('.barra, .invito')).map((e) => e.textContent.trim()),
      traboccano: [...document.querySelectorAll('h1, h2, p, a')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && !e.classList.contains('salta') && (r.left < -1 || r.right > innerWidth + 1); }).map((e) => e.textContent.trim()),
      alta: document.body.scrollHeight,
    };
  });
  await p.screenshot({ path: `strumenti/uscita/riserva-${nome}.png`, fullPage: true });
  const ok = !esito.animata && esito.foto && !esito.nascosti.length && !esito.traboccano.length && !errori.length && !richieste.some((r) => /scena\.js/.test(r));
  console.log(`${nome}: ${ok ? 'a posto' : 'DA VEDERE'} · alta ${esito.alta}px`, ok ? '' : JSON.stringify({ ...esito, errori, richieste: richieste.map((r) => r.split('/').pop()) }));
  await c.close();
}

// Memoria grafica persa e restituita, poi persa per sempre.
async function memoria() {
  const p = await b.newPage({ viewport: TEL }), errori = [];
  p.on('pageerror', (e) => errori.push(e.message));
  await p.goto(`${url}/?fermo&n=0&dpr=0.5&ombre=256`);
  await p.waitForFunction(() => window.__sito);
  await p.evaluate(() => window.__sito.vai(3));
  await p.waitForTimeout(300);
  const conta = () => p.evaluate(() => { const { scena } = window.__sito, t = document.querySelector('.tela'); scena.disegna(); const c = Object.assign(document.createElement('canvas'), { width: 200, height: 400 }), x = c.getContext('2d'); x.drawImage(t, 0, 0, 200, 400); return x.getImageData(0, 0, 200, 400).data.filter((v, i) => i % 4 === 3 && v > 200).length; });
  const prima = await conta();
  await p.evaluate(() => { window.perdi = window.__sito.scena.renderer.getContext().getExtension('WEBGL_lose_context'); window.perdi.loseContext(); });
  await p.waitForTimeout(400);
  const durante = await p.evaluate(() => document.documentElement.className);
  await p.evaluate(() => window.perdi.restoreContext());
  await p.waitForTimeout(1200);
  const dopo = await conta(), poi = await p.evaluate(() => document.documentElement.className);
  await p.evaluate(() => window.perdi.loseContext());
  await p.waitForTimeout(4600);
  const infine = await p.evaluate(() => ({ classi: document.documentElement.className, foto: document.querySelector('.ferma').getBoundingClientRect().height > 100 }));
  const ok = prima > 1000 && Math.abs(dopo - prima) < prima * 0.05 && /pronta/.test(poi) && !/anima/.test(infine.classi) && infine.foto && !errori.length;
  if (!ok) process.exitCode = 1;
  console.log(`memoria grafica: ${ok ? 'a posto (torna la scena, o la foto se non torna)' : 'DA VEDERE ' + JSON.stringify({ prima, durante, dopo, poi, infine, errori })}`);
  await p.close();
}

await Promise.all([
  ferma('ridotte-telefono', b, { viewport: TEL, reducedMotion: 'reduce' }),
  ferma('ridotte-pc', b, { viewport: PC, reducedMotion: 'reduce' }),
  ferma('senza3d-telefono', senza3d, { viewport: TEL }),
  memoria(),
]);
await b.close(); await senza3d.close(); chiudi();
