# Sito di EDIL C.A.F.

Pagina unica in italiano per EDIL C.A.F., impresa edile di Pavia. È un biglietto da visita online:
chi la apre, quasi sempre dal telefono, deve pensare "impresa edile solida e seria" e trovare i contatti.

## Skill: reinstallale all'inizio di ogni sessione

Non sono nel repository. Dalla cartella del progetto:

```sh
npx -y skills add Leonxlnx/taste-skill --skill design-taste-frontend --agent claude-code --copy -y
npx -y skills add pbakaus/impeccable --skill impeccable --agent claude-code --copy -y
npm i -D @playwright/cli@latest && npx playwright-cli install --skills=claude
```

Se una skill appena installata non è richiamabile, leggi il suo `SKILL.md` in `.claude/skills` e seguilo.

- **Taste** per progettare e creare.
- **Impeccable** (critique, audit, polish) per rifinire.
- **Playwright CLI** per provare il sito nel browser.
- Non usare la skill `frontend-design`: si sovrappone a Taste.
- Le regole di questo file valgono più di quelle delle skill. Per esempio Taste chiede almeno otto
  sezioni: qui le sezioni sono quelle elencate sotto.
- Lo scanner di skills.sh segnala rischi su Taste e Impeccable: guarda che cosa fa uno script prima
  di lanciarlo e non aprire i siti elencati nei loro cataloghi.

Di norma Playwright CLI trova il browser da solo. Se non lo trova, indica un Chromium già presente nel
sistema in `.playwright/cli.config.json` (nelle sessioni cloud è `/opt/pw-browsers/chromium`;
`chromiumSandbox: false` serve quando si lavora da utente root):

```json
{ "browser": { "launchOptions": { "executablePath": "/opt/pw-browsers/chromium", "chromiumSandbox": false } } }
```

## Contenuto della pagina

1. Apertura a tutto schermo ambientata in cantiere: logo, frase chiara su cosa fa l'impresa, pulsante per contattarla.
2. Servizi: costruzioni e ristrutturazioni, con immagini.
3. Chi siamo, breve.
4. Contatti: telefoni ed email da toccare, link alla mappa.
5. Piè di pagina: ragione sociale, indirizzo, P.IVA.

Sul telefono il pulsante per chiamare è sempre a portata di pollice.

Arriveranno dopo, quindi non realizzarli ora: form per i preventivi e galleria con le foto vere dei
cantieri. La pagina va organizzata per accoglierli senza rifarla. Mai sezioni vuote o "in arrivo".

## Dati

- Nome: EDIL C.A.F. Costruzioni e Ristrutturazioni SNC
- Telefoni: 320 040 8144, 388 174 8800, 320 096 9329
- Email: edilcafcostruzioni@gmail.com
- Indirizzo: Via Francana 6/B, Pavia
- P.IVA e C.F.: 02737920187

Non inventare recensioni, numeri, anni di esperienza, certificazioni o lavori svolti.

## Stile

- Moderno, semplice, robusto. Riprende il biglietto da visita: fondo blu notte, fasce diagonali
  arancio e grigio chiaro, titoli maiuscoli e robusti, trama di mattoni appena accennata.
- Colori di partenza: blu notte `#1E2230`, arancio `#D4512B`, grigi `#5B605E` `#737877` `#8B908F`,
  grigio chiaro `#B0B4B4`.
- Le diagonali hanno l'inclinazione del logo: 330 in orizzontale ogni 430 in verticale (52,5°).
  In CSS lo spostamento orizzontale è `altezza * 0.76744`.
- Testi sempre ben leggibili, anche sopra le foto.
- Logo: le forme finali dell'SVG non si toccano, nemmeno nell'icona del sito. Il nome sta accanto o
  sotto, mai sovrapposto.

## Foto, video, animazioni

- Solo materiale con licenza gratuita per uso commerciale (Pexels, Unsplash). Niente immagini da
  Google o da siti di altre imprese.
- File scaricati nel repository e ottimizzati, nessun collegamento a siti esterni. Autore, link e
  licenza di ognuno in `CREDITI.md`.
- Coerenti per luce e colore, credibili per l'Italia, senza marchi leggibili né volti in primo piano.
- Sono immagini d'atmosfera: mai presentarle come lavori di EDIL C.A.F.
- Le pagine di ricerca di Pexels e Unsplash bloccano i programmi automatici. Trova le foto con una
  ricerca web e scaricale da `images.pexels.com/photos/ID/pexels-photo-ID.jpeg`; per i video usa
  `www.pexels.com/download/video/ID/`.
- Animazioni poche, fluide, a tema costruzione, mai d'intralcio a lettura e scorrimento. Con le
  animazioni ridotte sul dispositivo si vede una foto al posto del video.
- Primo caricamento da telefono sotto 1,5 MB, video escluso. Il video parte dopo e pesa al massimo 3 MB.

## Verifica prima di consegnare

- Playwright a 390 px e 1440 px, scorrendo tutta la pagina.
- Link telefonici, email, mappa, leggibilità sulle foto, versione con animazioni ridotte, peso.
- Correggi i problemi gravi trovati da Impeccable.

## Pubblicazione

GitHub Pages di questo repository. Lavora solo qui: non toccare altri repository e non riusarne
codice, file, dati o link.
