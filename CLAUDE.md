# Sito di EDIL C.A.F.

Pagina unica in italiano per EDIL C.A.F., impresa edile di Pavia. È un biglietto da visita online per
privati e aziende della zona, aperto quasi sempre dal telefono: deve stupire nei primi secondi, dare
l'idea di un'impresa solida e portare ai contatti.

## Idea centrale

Scorrendo la pagina si costruisce una casa. Struttura in cemento con ponteggi, poi muri in mattoni,
tetto, finestre e intonaco, via i ponteggi, luci accese. Tornando su, tutto si smonta al contrario.

- Casa credibile per la provincia di Pavia: due piani, tetto a falde in coppi. Niente ville da scogliera.
- Deve sembrare un plastico d'architettura di qualità, non un videogioco né un insieme di cubi.
- I testi brevi compaiono dove la scena rallenta, **mai sopra la casa**. L'ultima scena mostra la casa
  finita accanto ai pulsanti per chiamare e scrivere.
- Stile cinematografico alla MotionSites: un solo soggetto, molto spazio vuoto, titoli grandi, parole
  che entrano da sfocate a nitide, menu piccolo a pillola. Si riprende lo stile, non si copiano codice,
  testi, immagini o video dei loro template.
- Meccanica presa dalla skill cinematic-scroll-websites, design **Haulpoint** (`freight-services-hero`):
  un lavoro portato a termine dall'inizio alla fine scorrendo, poi i servizi.

## Skill: reinstallale all'inizio di ogni sessione

Non sono nel repository. Dalla cartella del progetto:

```sh
npm install
npx -y skills add Motionsites-AI/cinematic-scroll --agent claude-code --copy -y
npx -y skills add pbakaus/impeccable --skill impeccable --agent claude-code --copy -y
npm i -D @playwright/cli@latest && npx playwright-cli install --skills=claude
```

Se una skill appena installata non è richiamabile, leggi il suo `SKILL.md` in `.claude/skills` e seguilo.

- **cinematic-scroll-websites** per ritmo, scorrimento e testi.
- **Impeccable** per rifinire. Il suo programma si scarica dalle release del progetto e può inviare dati:
  lancialo senza rete (`unshare -n`) o leggi prima che cosa fa il comando.
- **Playwright CLI** per provare il sito nel browser.
- Non usare Taste né frontend-design.
- Le regole di questo file valgono più di quelle delle skill.

Se Playwright non trova il browser, indica un Chromium già presente in `.playwright/cli.config.json`
(nelle sessioni cloud è `/opt/pw-browsers/chromium`; `chromiumSandbox: false` serve da utente root):

```json
{ "browser": { "launchOptions": { "executablePath": "/opt/pw-browsers/chromium", "chromiumSandbox": false } } }
```

## Contenuto della pagina

1. Scena della casa, con menu a pillola e pulsante per chiamare.
2. Servizi: costruzioni e ristrutturazioni, con poche foto di cantiere.
3. Chi siamo, breve.
4. Contatti: telefoni ed email da toccare, link alla mappa.
5. Piè di pagina: ragione sociale, indirizzo, P.IVA.

Sul telefono il pulsante per chiamare è sempre a portata di pollice.

Arriveranno dopo: la **galleria** con le foto vere dei cantieri, tra servizi e chi siamo, e il **form per i
preventivi**, tra chi siamo e contatti. Non realizzarli ora. Mai sezioni vuote o "in arrivo".

## Dati

- Nome: EDIL C.A.F. Costruzioni e Ristrutturazioni SNC
- Telefoni: 320 040 8144, 388 174 8800, 320 096 9329
- Email: edilcafcostruzioni@gmail.com
- Indirizzo: Via Francana 6/B, Pavia
- P.IVA e C.F.: 02737920187

Non inventare recensioni, numeri, anni di esperienza, certificazioni o lavori svolti.

## Identità

- È quella del biglietto da visita: blu notte, fasce diagonali arancio e grigio chiaro, titoli maiuscoli
  e robusti. Colori: blu notte `#1E2230`, arancio `#D4512B`, grigi `#5B605E` `#737877` `#8B908F`,
  grigio chiaro `#B0B4B4`.
- Le diagonali hanno l'inclinazione del logo, 330 in orizzontale ogni 430 in verticale: in CSS
  `skewX(37.5deg)`, cioè spostamento = altezza × 0,76744.
- Sui pulsanti con testo bianco usa `--arancio-tasto` (`#CB4A25`): sull'arancio puro il contrasto non basta.
- Logo: le forme dell'SVG non si toccano, nemmeno nell'icona del sito. Il nome sta accanto o sotto, mai
  sovrapposto. File: `assets/img/logo.svg`.

## Com'è fatto

Sito statico, senza framework. Si modifica `src/`, si pubblica quello che sta in `assets/` e `index.html`.

| File | Che cosa contiene |
|---|---|
| `index.html`, `assets/css/stile.css` | testi e aspetto; senza la classe `anima` si vede la versione ferma |
| `src/regia.js` | la regia: a ogni tappa dello scorrimento, fase della casa, camera, posizione, fasce |
| `src/pagina.js` | scorrimento morbido, testi parola per parola, qualità che si adatta al dispositivo |
| `src/scena/misure.js` | misure della casa in metri e tempi delle fasi |
| `src/scena/casa.js`, `ponteggio.js`, `cantiere.js`, `involucro.js` | i pezzi: casa, ponteggi, cantiere, intonaco e giardino |
| `src/scena/pezzi.js`, `materiale.js` | come si montano i pezzi e come si colorano, nella scheda grafica |
| `src/scena/scena.js` | luci, inquadratura automatica, rifinitura a scena ferma |

- Un solo numero `T` muove tutto: −1,1→0 struttura e ponteggi, 0→1 muri, 1→2 tetto, 2→3 finestre e
  intonaco, 3→4 via i ponteggi, portico e giardino, 4→5 persiane e luci. Ogni pezzo ha il suo tempo di
  entrata e di uscita (`t: [inizio, durata, uscita, durata uscita]`), quindi tornare indietro è automatico.
- L'inquadratura calcola da sola la distanza perché la casa stia nel rettangolo di `spazioCasa()`: per
  spostarla o ingrandirla si cambia quello, non la camera.
- I testi hanno `data-da` e `data-a`: le tappe tra cui restano visibili. Una tappa dura `--passo` schermate.

## Comandi

```sh
npm run build        # src/ → assets/js/   (da rifare e includere nel commit dopo ogni modifica a src/)
npm run sviluppo     # come sopra, a ogni salvataggio, con server su http://localhost:4173
npm run controlla    # controlli automatici: testi mai sopra la casa o tagliati, avanti e indietro, gesti, riserve
npm run foto -- 0,4.6,8 telefono,pc 14 2    # foto alle tappe indicate, in strumenti/uscita/
npm run ferma        # rigenera assets/img/casa-finita.webp (dopo ogni modifica alla casa finita)
```

## Foto

- Solo licenza gratuita per uso commerciale (Pexels, Unsplash). Niente immagini da Google o da altre imprese.
- Scaricate nel repository e ottimizzate, nessun collegamento a siti esterni. Autore, link e licenza in
  `CREDITI.md`.
- Credibili per l'Italia, senza marchi leggibili né volti in primo piano.
- Sono immagini d'atmosfera: mai presentarle come lavori di EDIL C.A.F.
- Le pagine di Pexels e Unsplash bloccano i programmi automatici: non aggirare il blocco. Trova le foto con
  una ricerca web e scaricale da `images.pexels.com/photos/ID/pexels-photo-ID.jpeg`.

## Verifica prima di consegnare

- `npm run controlla`, poi guarda la pagina con Playwright a 390 e 1440 px in ogni momento dello scorrimento,
  anche tornando indietro: nessuno schermo vuoto, nessun testo sopra la casa o tagliato.
- Scorrimento fluido su un telefono medio: se serve, alleggerisci la scena.
- Con animazioni ridotte o senza 3D si vede l'immagine della casa finita e tutti i contenuti si leggono.
- Link telefonici, email, mappa, errori in console.
- Correggi i problemi gravi trovati da Impeccable.

## Pubblicazione

GitHub Pages di questo repository, da ramo `main`, cartella principale. Lavora solo qui: non toccare altri
repository e non riusarne codice, file, dati o link.
