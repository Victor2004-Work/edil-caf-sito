// Tutti i controlli in una volta.  Uso: npm run controlla
import { spawn } from 'node:child_process';

const lancia = (...parti) => new Promise((fatto) => {
  const p = spawn('node', parti);
  let testo = '';
  for (const c of [p.stdout, p.stderr]) c.on('data', (d) => (testo += d));
  p.on('close', (codice) => { process.stdout.write(testo); fatto(codice === 0); });
});

const esiti = await Promise.all([
  lancia('strumenti/controlla.mjs', 'telefono,corto,steso,stretto', '0.25'),
  lancia('strumenti/controlla.mjs', 'pc,tablet,basso,piccolo', '0.25'),
  lancia('strumenti/ripieghi.mjs'),
]);
esiti.push(await lancia('strumenti/gesti.mjs')); // da solo, perché misura tempi veri
console.log(esiti.every(Boolean) ? '\nTutto a posto.' : '\nCi sono problemi: vedi sopra.');
process.exitCode = esiti.every(Boolean) ? 0 : 1;
