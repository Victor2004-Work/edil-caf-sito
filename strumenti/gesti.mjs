// Prova i gesti di chi usa il sito: menu, tastiera, collegamenti, rotazione del telefono, computer troppo lento.
// Uso: node strumenti/gesti.mjs
import { servi, browser } from './server.mjs';

const { url, chiudi } = await servi();
const b = await browser();
const esiti = [];
const dice = (nome, ok, info = '') => (ok || (process.exitCode = 1), esiti.push(`${ok ? 'ok ' : 'NO '} ${nome}${ok ? '' : ` → ${JSON.stringify(info)}`}`));
const pronta = (p) => p.waitForFunction(() => document.documentElement.classList.contains('pronta'), null, { timeout: 60000 });
const prova = `${url}/?n=0&dpr=0.4&ombre=256`;
const apri = async (opzioni) => { const c = await b.newContext(opzioni), p = await c.newPage(); p.errori = []; p.on('pageerror', (e) => p.errori.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.errori.push(m.text())); return p; };
const TEL = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

await Promise.all([
  (async () => {
    const p = await apri(TEL);
    await p.addInitScript(() => {
      window.titolo = [];
      const leggi = () => { const w = document.body && document.querySelector('h1 .parola:last-child'); if (w) window.titolo.push(+getComputedStyle(w).opacity); if (performance.now() < 4000) setTimeout(leggi, 30); };
      leggi();
    });
    await p.goto(prova); await pronta(p);
    await p.waitForFunction(() => window.titolo.at(-1) === 1, null, { timeout: 10000 }).catch(() => {});
    const titolo = await p.evaluate(() => window.titolo);
    dice('il titolo iniziale entra da sfocato a nitido', titolo[0] < 0.2 && titolo.at(-1) === 1, titolo.slice(0, 12));
    const collegamenti = await p.evaluate(() => [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')));
    dice('collegamenti telefono ed email giusti', collegamenti.filter((h) => h === 'tel:+393200408144').length === 3 && collegamenti.filter((h) => h === 'mailto:edilcafcostruzioni@gmail.com').length === 2 && collegamenti.every((h) => /^(#contatti|#inizio|tel:\+39|mailto:)/.test(h)), collegamenti);
    const barra = await p.evaluate(() => { const r = document.querySelector('.barra .pieno').getBoundingClientRect(); return { alto: r.height, sotto: innerHeight - r.bottom, largo: r.width }; });
    dice('pulsante per chiamare grande e in basso', barra.alto >= 56 && barra.sotto <= 24 && barra.largo > 300, barra);
    await p.tap('.pillola nav a');
    await p.waitForFunction(() => document.querySelector('.fine').classList.contains('si') && document.documentElement.classList.contains('finale'), null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(1300);
    const fine = await p.evaluate(() => { const v = document.querySelector('.barra .vuoto').getBoundingClientRect(), t = [...document.querySelectorAll('.fine .parola')].every((e) => +getComputedStyle(e).opacity === 1); return { scrivi: v.width, destra: v.right, t, si: document.querySelector('.fine').classList.contains('si') }; });
    dice('"Contatti" porta alla scena finale con Chiama e Scrivi', fine.si && fine.t && fine.scrivi > 80 && fine.destra <= 390, fine);
    // telefono girato a metà strada
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight * 0.45));
    await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(700);
    const steso = await p.evaluate(() => ({ stretto: document.documentElement.classList.contains('stretto'), tela: document.querySelector('.tela').width / innerWidth, largo: document.documentElement.scrollWidth }));
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(700);
    const dritto = await p.evaluate(() => ({ stretto: document.documentElement.classList.contains('stretto'), largo: document.documentElement.scrollWidth }));
    dice('girando il telefono la scena si adatta', !steso.stretto && Math.abs(steso.tela - 0.4) < 0.02 && steso.largo <= 844 && dritto.stretto && dritto.largo <= 390, { steso, dritto });
    dice('nessun errore (telefono)', !p.errori.length, p.errori);
  })(),
  (async () => {
    const p = await apri({ viewport: { width: 1440, height: 900 } });
    await p.goto(prova); await pronta(p);
    const visti = [];
    for (let i = 0; i < 5; i++) { await p.keyboard.press('Tab'); visti.push(await p.evaluate(() => document.activeElement.textContent.trim().slice(0, 24))); }
    dice('col Tab non si finisce sui pulsanti nascosti', visti.slice(0, 4).join('|') === "Vai ai contatti|EDIL C.A.F.|Contatti|Chiama 320 040 8144" && !/Scrivi/.test(visti[4]), visti);
    await p.evaluate(() => { document.activeElement.blur(); document.querySelector('.salta').focus(); });
    const salta = await p.evaluate(() => document.querySelector('.salta').getBoundingClientRect().top);
    await p.waitForTimeout(50);
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    const dopo = await p.evaluate(() => ({ su: document.activeElement.getAttribute('href'), dentro: !!document.activeElement.closest('.fine'), si: document.querySelector('.fine').classList.contains('si') }));
    dice('"Vai ai contatti" da tastiera porta sul numero', dopo.su === 'tel:+393200408144' && dopo.dentro && dopo.si && salta >= 0, { ...dopo, salta });
    // giù e su con la rotella: i testi entrano ed escono, la scena torna all'inizio
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(700);
    const passaggi = new Set();
    for (const verso of [1, -1]) for (let i = 0; i < 24; i++) { await p.mouse.wheel(0, verso * 250); await p.waitForTimeout(70); passaggi.add(`${verso > 0 ? 'giù' : 'su'} ${await p.evaluate(() => document.querySelector('.battuta.si h1, .battuta.si h2')?.textContent ?? '-')}`); }
    await p.waitForTimeout(900);
    const inizio = await p.evaluate(() => ({ y: scrollY, titolo: document.querySelector('.battuta.si h1')?.textContent }));
    dice('scendendo e risalendo i testi si alternano in tutti e due i versi', ['Su i muri', 'Poi il tetto', 'Finestre e intonaco', 'Via i ponteggi'].every((t) => passaggi.has(`giù ${t}`) && passaggi.has(`su ${t}`)) && inizio.y === 0 && !!inizio.titolo, { passaggi: [...passaggi], inizio });
    dice('nessun errore (computer)', !p.errori.length, p.errori);
  })(),
  (async () => {
    // senza scheda grafica questa pagina a 2880x1800 è troppo pesante: deve ripiegare da sola
    const p = await apri({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    await p.goto(url);
    await p.waitForFunction(() => !document.documentElement.classList.contains('anima') || document.documentElement.classList.contains('pronta'), null, { timeout: 60000 });
    const ferma = await p.evaluate(() => ({ anima: document.documentElement.classList.contains('anima'), foto: document.querySelector('.ferma').getBoundingClientRect().height > 100 }));
    dice('computer senza scheda grafica: versione ferma con la foto', !ferma.anima && ferma.foto, ferma);
  })(),
]);
console.log(esiti.join('\n'));
await b.close(); chiudi();
