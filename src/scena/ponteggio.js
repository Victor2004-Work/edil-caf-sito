// Ponteggio a telai su tre lati. Sale dal basso nell'apertura; a lavoro finito rientra a telescopio,
// un piano dentro quello sotto, dall'alto verso terra.

import { TIPO } from './materiale.js';
import { COL } from './casa.js';
import { L, P, MX, MZ, caso } from './misure.js';

const INTERNO = 0.3, ESTERNO = 1.05, PIANO = 1.95, LIVELLI = 3, DISCESA = 0.12;

export function ponteggio(kit) {
  const r = caso(91);
  const lati = [
    { o: [-MX - ESTERNO, MZ], du: [1, 0], n: [0, 1], l: L + 2 * ESTERNO, campi: 6, giro: 0 },
    { o: [MX, MZ], du: [0, -1], n: [1, 0], l: P, campi: 4, giro: 0.6 },
    { o: [-MX, -MZ], du: [0, 1], n: [-1, 0], l: P, campi: 4, giro: 0.2 },
  ];
  for (const f of lati) {
    const p = (u, v, d) => [f.o[0] + f.du[0] * u + f.n[0] * d, v, f.o[1] + f.du[1] * u + f.n[1] * d];
    const passo = f.l / f.campi;
    // i piani alti scendono interi; quello a terra si ritira verso il suolo
    const moto = (liv, u, aTerra = liv === 0) => {
      const k = u / f.l;
      const entra = -0.8 + liv * 0.19 + k * 0.1 + f.giro * 0.1;
      const esce = 2.98 + (LIVELLI - liv) * DISCESA + k * 0.08 + f.giro * 0.08;
      return aTerra
        ? { t: [entra, 0.17, esce, DISCESA], da: [0, 0, 0] }
        : { t: [entra, 0.17, esce, 10 + DISCESA], da: [0, -PIANO, 0] };
    };
    const telaio = (o) => ({ col: COL.arancio, mat: [TIPO.liscio, 0.5, 0.15], ...o });
    const zinco = (o) => ({ col: COL.zinco, mat: [TIPO.liscio, 0.42, 0.45], ...o });
    const suolo = (u, d) => p(u, 0, d);

    for (let i = 0; i <= f.campi; i++) {
      const u = i * passo;
      for (let liv = 0; liv < LIVELLI; liv++) {
        const y0 = liv * PIANO + 0.04, y1 = (liv + 1) * PIANO + 0.02, m = moto(liv, u);
        const giu = (d) => (liv ? {} : { perno: suolo(u, d) });
        kit.tubo(p(u, y0, ESTERNO), p(u, y1, ESTERNO), 0.06, telaio({ ...m, ...giu(ESTERNO) }));
        kit.tubo(p(u, y0, INTERNO), p(u, y1, INTERNO), 0.06, telaio({ ...m, ...giu(INTERNO) }));
        kit.tubo(p(u, y1 - 0.06, INTERNO), p(u, y1 - 0.06, ESTERNO), 0.055, telaio({ ...m, ...giu((INTERNO + ESTERNO) / 2) }));
        kit.tubo(p(u, y1 - 0.42, INTERNO), p(u, y1 - 0.08, INTERNO + 0.32), 0.035, telaio({ ...m, ...giu(INTERNO) }));
        kit.tubo(p(u, y1 - 0.42, ESTERNO), p(u, y1 - 0.08, ESTERNO - 0.32), 0.035, telaio({ ...m, ...giu(ESTERNO) }));
      }
      // montante del parapetto in sommità e basetta a terra
      kit.tubo(p(u, LIVELLI * PIANO, ESTERNO), p(u, LIVELLI * PIANO + 1.08, ESTERNO), 0.055, telaio(moto(LIVELLI, u)));
      for (const d of [INTERNO, ESTERNO]) {
        const [x, , z] = suolo(u, d);
        kit.metti('scatola', zinco({ pos: [x, 0.02, z], dim: [0.17, 0.04, 0.17], ...moto(0, u) }));
      }
    }
    for (let i = 0; i < f.campi; i++) {
      const u0 = i * passo, u1 = u0 + passo, um = (u0 + u1) / 2;
      const asse = f.du[0] !== 0;
      for (let liv = 1; liv <= LIVELLI; liv++) {
        const y = liv * PIANO;
        // il primo impalcato arriva a terra e lì sparisce
        const m = liv === 1 ? { ...moto(1, um, true), da: [0, -PIANO + 0.05, 0] } : moto(liv, um);
        for (const d of [INTERNO + 0.2, ESTERNO - 0.2]) {
          const [x, , z] = p(um, 0, d);
          kit.metti('scatola', {
            pos: [x, y, z], dim: asse ? [passo - 0.04, 0.05, 0.35] : [0.35, 0.05, passo - 0.04], col: '#a3937a', tono: 0.85 + r() * 0.3, mat: [TIPO.legno, 0.85], seme: r() * 6, ...m,
          });
        }
        kit.tubo(p(u0, y + 0.5, ESTERNO), p(u1, y + 0.5, ESTERNO), 0.042, zinco(m));
        kit.tubo(p(u0, y + 0.98, ESTERNO), p(u1, y + 0.98, ESTERNO), 0.042, zinco(m));
        const [x, , z] = p(um, 0, ESTERNO - 0.02);
        kit.metti('scatola', { pos: [x, y + 0.11, z], dim: asse ? [passo - 0.05, 0.14, 0.025] : [0.025, 0.14, passo - 0.05], col: '#b7ab92', mat: [TIPO.legno, 0.8], seme: r() * 6, ...m });
      }
      // controventi, uno ogni due campi
      if (i % 2 === 0) {
        for (let liv = 0; liv < LIVELLI; liv++) {
          const su = liv % 2 === 0;
          kit.tubo(p(su ? u0 : u1, liv * PIANO + 0.1, ESTERNO + 0.03), p(su ? u1 : u0, (liv + 1) * PIANO, ESTERNO + 0.03), 0.04, zinco({ ...moto(liv, um), ...(liv ? {} : { perno: suolo(um, ESTERNO) }) }));
        }
      }
    }
  }
}
