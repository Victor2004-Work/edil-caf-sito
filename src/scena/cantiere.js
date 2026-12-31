// Oggetti di cantiere davanti alla casa: bancali che si svuotano, betoniera, sabbia, travi.

import { Quaternion, Vector3 } from 'three';
import { TIPO } from './materiale.js';
import { COL } from './casa.js';
import { caso } from './misure.js';

const giroY = (a) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a);

export function cantiere(kit) {
  const r = caso(311);
  const entra = -0.62;

  const bancale = (cx, cz, ang, fuori) => {
    const q = giroY(ang), c = Math.cos(ang), s = Math.sin(ang);
    const p = (x, y, z) => [cx + x * c + z * s, y, cz - x * s + z * c];
    const o = { rot: q, col: '#b0946c', mat: [TIPO.legno, 0.9], t: [entra, 0.12, fuori, 0.12], da: [0, 0.7, 0] };
    for (const z of [-0.42, 0, 0.42]) kit.metti('scatola', { ...o, pos: p(0, 0.05, z), dim: [1.2, 0.1, 0.1] });
    for (let i = 0; i < 6; i++) kit.metti('scatola', { ...o, pos: p(-0.52 + i * 0.208, 0.115, 0), dim: [0.13, 0.03, 0.98] });
    return { p, q };
  };

  // due bancali di blocchi: si svuotano mentre salgono i muri
  [[3.05, 5.75, 0.12, 0.08], [4.65, 5.45, -0.2, 0.42]].forEach(([x, z, a, t0]) => {
    const { p, q } = bancale(x, z, a, 3.06);
    let n = 0;
    const strati = 5, tot = strati * 9;
    for (let k = strati - 1; k >= 0; k--) {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const via = t0 + (n++ / tot) * 0.36;
        kit.metti('scatola', {
          pos: p(-0.4 + i * 0.4, 0.23 + k * 0.2, -0.32 + j * 0.32), dim: [0.39, 0.195, 0.31], rot: q, col: r() < 0.25 ? '#cf9272' : COL.laterizio, tono: 0.9 + r() * 0.2, seme: r() * 7,
          mat: [TIPO.mattone, 0.94], t: [entra + 0.04, 0.12, via, 0.09], da: [0, 0.75, -0.3], giro: [0.2, 0.5, 0],
        });
      }
    }
  });

  // travi per il tetto
  for (let i = 0; i < 9; i++) {
    const riga = i % 5, alto = Math.floor(i / 5);
    kit.metti('smusso', { pos: [-3.5 + r() * 0.12, 0.17 + alto * 0.16, 5.35 + riga * 0.15 + alto * 0.07], dim: [2.9, 0.14, 0.12], rot: giroY(0.03), col: COL.legno, tono: 0.9 + r() * 0.2, seme: r() * 5, mat: [TIPO.legno, 0.85], t: [entra + 0.05, 0.12, 0.98 + (9 - i) * 0.02, 0.09], da: [0, 0.9, -0.2] });
  }
  for (const x of [-4.5, -2.5]) kit.metti('scatola', { pos: [x, 0.05, 5.65], dim: [0.12, 0.1, 0.8], col: '#8c7350', mat: [TIPO.legno, 0.9], t: [entra, 0.1, 3.06, 0.1], da: [0, 0.3, 0] });

  // sabbia
  kit.metti('mucchio', { pos: [0.55, 0, 6.05], dim: [1.7, 0.72, 1.35], rot: giroY(0.4), col: '#c9b48c', mat: [TIPO.cemento, 0.98], seme: 2, t: [entra, 0.16, 3.1, 0.14], da: [0, -0.4, 0] });

  // betoniera
  const b = [-0.95, 5.95];
  const o = { t: [entra + 0.06, 0.14, 3.08, 0.12], da: [0, 0.8, 0] };
  const arancio = { ...o, col: COL.arancio, mat: [TIPO.liscio, 0.5, 0.1] }, scuro = { ...o, col: '#3b4048', mat: [TIPO.liscio, 0.6, 0.2] };
  const incl = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.62);
  kit.metti('tamburo', { ...arancio, pos: [b[0], 0.86, b[1]], dim: [0.86, 0.9, 0.86], rot: incl });
  for (const s of [-1, 1]) {
    kit.tubo([b[0] - 0.42, 0.06, b[1] + s * 0.42], [b[0], 0.8, b[1] + s * 0.45], 0.06, scuro);
    kit.tubo([b[0] + 0.42, 0.06, b[1] + s * 0.42], [b[0], 0.8, b[1] + s * 0.45], 0.06, scuro);
  }
  kit.tubo([b[0] - 0.42, 0.08, b[1] - 0.42], [b[0] - 0.42, 0.08, b[1] + 0.42], 0.06, scuro);
  kit.tubo([b[0] + 0.42, 0.08, b[1] - 0.42], [b[0] + 0.42, 0.08, b[1] + 0.42], 0.06, scuro);
  for (const s of [-1, 1]) kit.metti('tondo', { ...scuro, pos: [b[0] + 0.42, 0.17, b[1] + s * 0.5], dim: [0.34, 0.09, 0.34], rot: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2) });
}
