// Prepara i file del sito a partire dai sorgenti in src/.  Uso: npm run build  (oppure: npm run sviluppo)
import { build, context } from 'esbuild';

const comuni = { outdir: 'assets/js', bundle: true, minify: true, format: 'esm', target: ['es2020', 'safari15'], legalComments: 'none', logLevel: 'info' };
// la scena resta un file a parte, caricato dopo il primo disegno della pagina
const pagina = { ...comuni, entryPoints: ['src/pagina.js'], external: ['./scena.js'] };
const scena = { ...comuni, entryPoints: ['src/scena/scena.js'], banner: { js: '/* Contiene three.js, © three.js authors, licenza MIT: vedi LICENZA-three.txt */' } };

if (process.argv.includes('--guarda')) {
  const c = await Promise.all([context(pagina), context(scena)]);
  await Promise.all(c.map((x) => x.watch()));
  const s = await c[0].serve({ servedir: '.', port: 4173 });
  console.log(`Sito in prova su http://localhost:${s.port}`);
} else {
  await Promise.all([build(pagina), build(scena)]);
}
