// Controllo automatico della scena, avanti e indietro lungo lo scorrimento:
// - nessuna parola sopra la casa, tagliata, sotto il menu o sotto il pulsante fisso
// - contrasto dei testi con ciò che hanno dietro, casa sempre visibile (nessuno schermo vuoto)
// - tornando su la scena è identica a quella dell'andata; nessun errore in console
// Uso: node strumenti/controlla.mjs [telefono,pc,...] [passo]
import { servi, browser } from './server.mjs';

const VISTE = {
  telefono: { width: 390, height: 844 }, pc: { width: 1440, height: 900 },
  corto: { width: 390, height: 664 }, piccolo: { width: 360, height: 640 }, stretto: { width: 320, height: 568 }, alto: { width: 430, height: 932 },
  tablet: { width: 820, height: 1180 }, steso: { width: 844, height: 390 }, stesino: { width: 667, height: 375 }, basso: { width: 1280, height: 640 }, grande: { width: 1920, height: 1080 },
};
const quali = (process.argv[2] ?? 'telefono,pc').split(',');
const passo = +(process.argv[3] ?? 0.1);
const { url, chiudi } = await servi();
const b = await browser();

async function controlla(q) {
  const guai = [], p = await b.newPage({ viewport: VISTE[q], deviceScaleFactor: 1 });
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|KHR_parallel/.test(m.text())) guai.push(`console: ${m.text().slice(0, 300)}`); });
  p.on('pageerror', (e) => guai.push(`errore: ${e.message}`));
  await p.goto(`${url}/?fermo&n=0&dpr=0.5&ombre=256`);
  await p.waitForFunction(() => window.__sito, null, { timeout: 60000 });
  const esito = await p.evaluate(async ({ passo }) => {
    const guai = [], impronte = {}, H = document.querySelector('.palco').clientHeight, corsa = document.querySelector('.cantiere');
    const tela = document.querySelector('.tela'), radice = document.documentElement, { scena, stato } = window.__sito;
    const aspetta = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    const copia = Object.assign(document.createElement('canvas'), { width: tela.width, height: tela.height }), c = copia.getContext('2d', { willReadFrequently: true });
    // si copia il disegno appena fatto dalla pagina, senza rifarlo
    const vero = scena.disegna;
    scena.disegna = () => { vero(); c.clearRect(0, 0, copia.width, copia.height); c.drawImage(tela, 0, 0); };
    scena.disegna();
    const rett = (e) => e.getBoundingClientRect();
    const incrocia = (a, b, m = 0) => a.left < b.right + m && a.right > b.left - m && a.top < b.bottom + m && a.bottom > b.top - m;
    const lum = (r, g, b) => { const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    let minimo = 1, contrastoMin = 99, vicino = 1e9;
    const giro = [];
    for (let s = 0; s <= 8.0001; s += passo) giro.push(+s.toFixed(3));
    for (const [verso, serie] of [['giù', giro], ['su', [...giro].reverse()]]) {
      for (const s of serie) {
        scrollTo(0, corsa.offsetTop + s * H);
        await aspetta();
        const qui = stato().s;
        if (Math.abs(qui - s) > 0.01) guai.push(`${verso} ${s}: la pagina è a ${qui}`);
        const px = c.getImageData(0, 0, copia.width, copia.height).data;
        // impronta e superficie occupata dalla casa
        let pieni = 0, somma = 0;
        for (let i = 3; i < px.length; i += 4 * 7) if (px[i] > 200) { pieni++; somma = (somma * 31 + px[i - 3] + px[i - 2] * 3 + px[i - 1] * 7) % 1e9; }
        const quota = pieni / (px.length / 28);
        minimo = Math.min(minimo, quota);
        if (quota < 0.08) guai.push(`${verso} ${s}: casa quasi assente (${(quota * 100).toFixed(1)}%)`);
        if (verso === 'giù') impronte[s] = somma; else if (impronte[s] !== somma) guai.push(`su ${s}: la scena non è uguale all'andata`);
        if (radice.scrollWidth > innerWidth) guai.push(`${verso} ${s}: scorrimento orizzontale`);

        const attiva = document.querySelector('.battuta.si');
        if (!attiva) continue;
        const menu = rett(document.querySelector('.pillola')), barra = rett(document.querySelector('.barra'));
        const fasce = [...document.querySelectorAll('.fasce i')].map((f) => {
          // geometria esatta della fascia: rettangolo inclinato e tagliato in alto e in basso
          const st = getComputedStyle(f), taglio = st.clipPath.match(/inset\(([^)]+)\)/)[1].split(' ').map(parseFloat), m = new DOMMatrix(st.transform);
          return { x: f.offsetLeft + m.e, l: f.offsetWidth, k: m.c, cy: H / 2, y0: taglio[0], y1: H - (taglio[2] ?? taglio[0]) };
        });
        for (const e of attiva.querySelectorAll('.parola, .tasto')) {
          if (!e.getClientRects().length) continue;
          const st = getComputedStyle(e), r0 = rett(e);
          // la parola entra spostata in basso di 0,3 em: si misura la posizione finale
          const dy = st.transform === 'none' ? 0 : new DOMMatrix(st.transform).f;
          const r = { left: r0.left, right: r0.right, top: r0.top - dy, bottom: r0.bottom - dy };
          const nome = `${verso} ${s} «${e.textContent.trim()}»`;
          if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) guai.push(`${nome}: tagliato`);
          if (incrocia(r, menu)) guai.push(`${nome}: sotto il menu`);
          if (barra.height && incrocia(r, barra)) guai.push(`${nome}: sotto il pulsante fisso`);
          // casa dietro al testo (con 4 px di margine)
          let sopra = 0;
          const k = copia.width / tela.clientWidth;
          for (let y = Math.max(0, Math.floor((r.top - 4) * k)); y < Math.min(copia.height, (r.bottom + 4) * k); y += 2) {
            for (let x = Math.max(0, Math.floor((r.left - 4) * k)); x < Math.min(copia.width, (r.right + 4) * k); x += 2) if (px[(y * copia.width + x) * 4 + 3] > 225) sopra++;
          }
          if (sopra > 0) guai.push(`${nome}: sopra la casa (${sopra} punti)`);
          for (const f of fasce) for (const y of [r.top, (r.top + r.bottom) / 2, r.bottom]) {
            if (y < f.y0 || y > f.y1) continue;
            const x0 = f.x + (y - f.cy) * f.k, x1 = x0 + f.l;
            if (r.left < x1 && r.right > x0) { guai.push(`${nome}: sopra una fascia`); break; }
            vicino = Math.min(vicino, Math.abs(r.left - x1), Math.abs(r.right - x0));
          }
        }
      }
    }
    // contrasto: testi sul punto più chiaro del fondo, pulsanti sul loro colore
    const L = (h) => { const [r, g, b] = h.match(/\w\w/g).map((v) => parseInt(v, 16)); return lum(r, g, b); };
    const cr = (a, b) => (Math.max(L(a), L(b)) + 0.05) / (Math.min(L(a), L(b)) + 0.05);
    contrastoMin = { titoli: cr('f5f6f6', '2b3145'), righe: cr('d3d6d6', '2b3145'), pulsante: cr('ffffff', 'cb4a25'), menu: cr('f5f6f6', '2a3042') };
    return { guai, minimo, contrastoMin, vicino };
  }, { passo });
  await p.close();
  const tutti = [...new Set([...guai, ...esito.guai])];
  console.log(`${q} ${VISTE[q].width}x${VISTE[q].height}: ${tutti.length ? `${tutti.length} problemi` : 'tutto a posto'} · casa mai sotto il ${(esito.minimo * 100).toFixed(0)}% dello schermo · testo più vicino a una fascia ${esito.vicino > 1e8 ? '-' : esito.vicino.toFixed(0) + ' px'} · contrasti ${Object.entries(esito.contrastoMin).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
  for (const g of tutti.slice(0, 14)) console.log('   -', g);
  if (tutti.length > 14) console.log(`   … e altri ${tutti.length - 14}`);
}
const coda = [...quali];
await Promise.all([0, 1, 2, 3].map(async () => { for (let q; (q = coda.shift());) await controlla(q); }));
await b.close(); chiudi();
