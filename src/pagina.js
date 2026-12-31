// Pagina: scorrimento, testi, menu. La scena 3D si carica dopo il primo disegno.

import { TAPPE, scenaA, taglioFasce } from './regia.js';

const radice = document.documentElement;
const palco = document.querySelector('.palco');
const corsa = document.querySelector('.cantiere');
const tela = document.querySelector('.tela');
const fasce = document.querySelector('.fasce');
const battute = [...document.querySelectorAll('.battuta')].map((el) => ({ el, da: +el.dataset.da, a: +el.dataset.a, dentro: null }));
const parametri = new URLSearchParams(location.search);
const fermo = parametri.has('fermo'); // per le foto di controllo: niente inseguimento morbido
const largo = matchMedia('(min-width: 600px) and (min-aspect-ratio: 21/20)'); // stessa regola in stile.css

radice.classList.toggle('stretto', !largo.matches);
const passo = parseFloat(getComputedStyle(radice).getPropertyValue('--passo')) || 1; // schermate per ogni tappa

// Il primo titolo parte nascosto prima di essere diviso in parole: solo così entra da sfocato a nitido.
if (radice.classList.contains('anima')) battute[0].el.classList.remove('si');

// Ogni parola in uno span, così può entrare per conto suo.
for (const { el } of battute) {
  let i = 0;
  for (const t of el.querySelectorAll('[data-parole]')) {
    const giro = document.createTreeWalker(t, NodeFilter.SHOW_TEXT), righe = [];
    while (giro.nextNode()) righe.push(giro.currentNode);
    for (const n of righe) {
      n.replaceWith(...n.textContent.split(/(\s+)/).filter(Boolean).map((p) => {
        if (!p.trim()) return ' ';
        const s = document.createElement('span');
        s.className = 'parola';
        s.style.setProperty('--i', i++);
        s.textContent = p;
        return s;
      }));
    }
  }
  for (const b of el.querySelectorAll('[data-dopo]')) b.style.setProperty('--i', i + 1);
}

const metro = document.createElement('div');
metro.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:100svh;visibility:hidden;pointer-events:none';
document.body.append(metro);

const spazio = { W: 0, H: 0, Htela: 0, stretto: false, testo: 0 };
let meta = 0, s = 0, scena = null, intro = 0, prima = 0, attivo = false, ferma = 0, chiave = '';

function misura() {
  const W = palco.clientWidth, Htela = palco.clientHeight, H = Math.min(metro.offsetHeight || Htela, Htela);
  const nuova = W !== spazio.W || Htela !== spazio.Htela;
  spazio.stretto = !largo.matches;
  radice.classList.toggle('stretto', spazio.stretto);
  Object.assign(spazio, { W, H, Htela });
  // in piedi il testo sta in alto: la casa comincia dove finisce il più lungo
  spazio.testo = spazio.stretto ? Math.max(...battute.map(({ el }) => el.offsetTop + el.offsetHeight)) : 0;
  // sul telefono le fasce finiscono sopra il pulsante fisso, con un taglio piano
  fasce.style.setProperty('--fondo', spazio.stretto ? `${Htela - H + 88}px` : '0px');
  chiave = '';
  // la barra degli indirizzi che va e viene non deve ricreare la tela a ogni scatto
  if (scena && nuova) scena.ridimensiona(W, Htela, definizione.dpr);
}

const leggi = () => {
  const r = corsa.getBoundingClientRect();
  return Math.min(TAPPE, Math.max(0, -r.top / (spazio.Htela * passo)));
};

function testi() {
  for (const b of battute) {
    const dentro = s >= b.da && s <= b.a;
    if (dentro === b.dentro) continue;
    b.dentro = dentro;
    b.el.classList.toggle('si', dentro);
    if (b.el.querySelector('a')) b.el.inert = !dentro; // i pulsanti nascosti non si raggiungono col Tab
  }
  radice.classList.toggle('finale', s > TAPPE - 0.85);
}

const morbido = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

// Se il telefono fatica, la scena in movimento si disegna un po' meno definita.
// Se abbassarla non serve (per esempio col risparmio energetico, che limita i fotogrammi) si torna come prima.
const definizione = { dpr: 1, prima: 0, tempoPrima: 0, basta: fermo, tempi: [] };
function fluidita(dt) {
  const d = definizione;
  if (d.basta) return;
  d.tempi.push(dt);
  if (d.tempi.length < 24) return;
  const mediana = d.tempi.sort((a, b) => a - b)[12];
  d.tempi = [];
  if (mediana < 21) return;
  if (d.tempoPrima && mediana > d.tempoPrima * 0.9) { d.dpr = d.prima; d.basta = true; }
  else if (d.dpr <= 1) { d.basta = true; return; }
  else { d.prima = d.dpr; d.tempoPrima = mediana; d.dpr = Math.max(1, d.dpr * 0.78); }
  scena.ridimensiona(spazio.W, spazio.Htela, d.dpr);
  chiave = '';
}

function fotogramma(ora) {
  const dt = Math.min(64, ora - prima || 16);
  prima = ora;
  meta = leggi();
  s += (meta - s) * (fermo ? 1 : 1 - Math.exp(-dt / 120));
  if (Math.abs(meta - s) < 0.0004) s = meta;
  testi();
  const q = scenaA(s, spazio);
  // le fasce restano dietro la casa e salgono con lei
  fasce.style.setProperty('--cx', `${(q.rett.x + q.rett.w / 2).toFixed(1)}px`);
  fasce.style.setProperty('--taglio', `${taglioFasce(s, spazio).toFixed(1)}px`);

  let lavora = s !== meta;
  if (scena) {
    if (intro < 1) { intro = Math.min(1, intro + dt / 2600); lavora = true; }
    if (intro < 1) { const k = morbido(intro); q.T = -1.1 + (q.T + 1.1) * k; q.az += (1 - k) * 0.5; }
    const k = `${q.T.toFixed(5)}|${q.az.toFixed(5)}|${q.rett.x.toFixed(2)}|${q.rett.y.toFixed(1)}|${spazio.W}|${spazio.Htela}`;
    if (k !== chiave) {
      if (chiave) fluidita(dt);
      chiave = k;
      Object.assign(scena.stato, q);
      scena.disegna();
      ferma = ora;
      lavora = true;
    } else if (ora - ferma > 90) {
      definizione.tempi = [];
      lavora = scena.raffina() || lavora;
    } else lavora = true;
  }
  if (lavora) requestAnimationFrame(fotogramma);
  else attivo = false;
}
function sveglia() {
  if (attivo) return;
  attivo = true;
  prima = performance.now();
  requestAnimationFrame(fotogramma);
}

const quota = (tappa) => corsa.offsetTop + tappa * passo * spazio.Htela;

function vaiAiContatti(e) {
  if (!radice.classList.contains('anima')) return;
  e?.preventDefault();
  const tastiera = e?.detail === 0;
  scrollTo({ top: quota(TAPPE), behavior: e && !tastiera ? 'smooth' : 'instant' });
  if (!tastiera) return;
  // da tastiera si arriva subito e il fuoco passa sul primo contatto
  s = meta = leggi();
  testi();
  sveglia();
  [...document.querySelectorAll('.fine a, .barra a')].find((a) => a.getClientRects().length)?.focus({ preventScroll: true });
}

// Senza animazioni o senza 3D la pagina resta com'è scritta nell'HTML: testi in fila e foto della casa finita.
function versioneFerma() {
  radice.classList.remove('anima', 'pronta');
  for (const b of battute) { b.el.inert = false; b.el.classList.add('si'); }
  removeEventListener('scroll', sveglia);
}

async function avvia() {
  radice.classList.add('divisa');
  misura();
  document.fonts?.ready.then(() => { misura(); sveglia(); });
  addEventListener('resize', () => { misura(); sveglia(); });
  addEventListener('scroll', sveglia, { passive: true });
  document.querySelectorAll('a[href="#contatti"]').forEach((a) => a.addEventListener('click', vaiAiContatti));
  if (location.hash === '#contatti') vaiAiContatti();
  s = meta = leggi();
  sveglia();
  const inizio = performance.now();
  try {
    const { creaScena } = await import('./scena.js');
    const piccolo = Math.min(screen.width, screen.height) < 600;
    definizione.dpr = Math.min(devicePixelRatio || 1, +(parametri.get('dpr') ?? 2));
    const nuova = creaScena(tela, { ombre: +(parametri.get('ombre') ?? (piccolo ? 1536 : 2048)), campioni: +(parametri.get('n') ?? (piccolo ? 32 : 48)) });
    nuova.ridimensiona(spazio.W, spazio.Htela, definizione.dpr);
    Object.assign(nuova.stato, scenaA(s, spazio));
    const costo = await nuova.prepara();
    if (costo > 250 && !parametri.has('dpr')) throw new Error(`dispositivo troppo lento (${Math.round(costo)} ms a fotogramma)`);
    // il logo ha il tempo di comporsi prima che parta la costruzione
    const resta = 900 - (performance.now() - inizio);
    if (resta > 0) await new Promise((ok) => setTimeout(ok, resta));
    scena = nuova;
    intro = s > 0.05 || fermo ? 1 : 0;
    radice.classList.add('pronta');
    // se il telefono libera la memoria grafica si aspetta che la restituisca, altrimenti versione ferma
    let attesa = 0;
    tela.addEventListener('webglcontextlost', () => { radice.classList.remove('pronta'); attesa = setTimeout(versioneFerma, 4000); });
    tela.addEventListener('webglcontextrestored', () => { clearTimeout(attesa); radice.classList.add('pronta'); chiave = ''; sveglia(); });
    sveglia();
    if (fermo) window.__sito = { scena, definizione, vai: (tappa) => scrollTo(0, quota(tappa)), stato: () => ({ s, meta, intro, attivo, ...spazio }) };
  } catch (e) {
    console.warn('Scena 3D non disponibile, resta la versione ferma.', e);
    versioneFerma();
  }
}

if (radice.classList.contains('anima')) avvia();
else versioneFerma();
