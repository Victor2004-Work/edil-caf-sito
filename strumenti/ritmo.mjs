// Quanto lavoro fa il processore a ogni fotogramma mentre si scorre, simulando un telefono lento.
// La scheda grafica vera non si può misurare qui: il numero utile è il tempo di script.
// Uso: node strumenti/ritmo.mjs [rallentamento]
import { servi, browser } from './server.mjs';

const lento = +(process.argv[2] ?? 6);
const { url, chiudi } = await servi();
const b = await browser();
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await p.addInitScript(() => {
  window.durate = []; window.lunghi = [];
  const vero = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => vero((t) => { const a = performance.now(); f(t); window.durate.push(performance.now() - a); });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.lunghi.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
});
const cdp = await p.context().newCDPSession(p);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: lento });
const t0 = Date.now();
await p.goto(`${url}/?n=0&dpr=0.4&ombre=256`);
await p.waitForFunction(() => document.documentElement.classList.contains('pronta'), null, { timeout: 60000 });
const pronta = Date.now() - t0;
const esito = await p.evaluate(async () => {
  const carico = [...window.lunghi];
  await new Promise((ok) => setTimeout(ok, 600));
  window.durate.length = 0;
  const H = innerHeight, passi = 90;
  for (let i = 0; i <= passi; i++) { scrollTo(0, (i / passi) * (document.documentElement.scrollHeight - H)); await new Promise((ok) => setTimeout(ok, 16)); }
  await new Promise((ok) => setTimeout(ok, 500));
  const d = [...window.durate].sort((a, b) => a - b), q = (k) => d[Math.min(d.length - 1, Math.floor(d.length * k))];
  return { fotogrammi: d.length, mediana: q(0.5), p95: q(0.95), massimo: d.at(-1), carico };
});
console.log(`processore rallentato ${lento} volte: scena pronta in ${(pronta / 1000).toFixed(1)} s (di cui 0,9 s di attesa voluta), compiti lunghi al caricamento ${esito.carico.join(', ') || 'nessuno'} ms`);
console.log(`script per fotogramma: mediana ${esito.mediana.toFixed(1)} ms, 95% sotto ${esito.p95.toFixed(1)} ms, massimo ${esito.massimo.toFixed(1)} ms su ${esito.fotogrammi} fotogrammi (a 60 al secondo ce ne stanno 16,7)`);
await b.close(); chiudi();
