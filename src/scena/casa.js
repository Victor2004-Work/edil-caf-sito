// La casa: ogni funzione aggiunge al kit i pezzi di una lavorazione, con i suoi tempi.

import { Quaternion, Vector3 } from 'three';
import { TIPO } from './materiale.js';
import {
  L, P, MX, MZ, MURO, PLATEA, SOLAIO1, SOLAIO2, CORSO, BLOCCO, PENDENZA, COLMO, SPORTO_X, SPORTO_Z,
  FACCIATE, PILASTRI, CAMPATE, APERTURE, OCCHIO, PORTICO, INTONACO, COPERTO, ordineIntonaco, falda, punto, caso,
} from './misure.js';

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);
const giroY = (a) => new Quaternion().setFromAxisAngle(Y, a);
const giroX = (a) => new Quaternion().setFromAxisAngle(X, a);
const mix = (a, b, k) => a + (b - a) * k;

export const COL = {
  cemento: '#b3b3ae', ferro: '#7a4f3b', laterizio: '#c27f5f', legno: '#c09a70',
  legnoScuro: '#866146', rame: '#80573f', pietra: '#aaa69e', intonaco: '#f1e2c4', cornice: '#f8f4ea',
  persiana: '#3c5848', telaio: '#efe9dd', arancio: '#d4512b', zinco: '#b4b8b8', porta: '#6e4527',
};

const lunga = (f) => f.l === L;
// Orientamento di un pezzo appoggiato a una facciata: x lungo il muro, z verso fuori.
const versoFacciata = (f) => giroY(Math.atan2(f.n[0], f.n[1]));

/* ---------- struttura grezza ---------- */

export function struttura(kit) {
  const c = (seme, opz) => ({ col: COL.cemento, mat: [TIPO.cemento, 0.92, 0], seme, ...opz });
  const lastra = (y0, y1, bordo, t, seme) => kit.metti('smusso', c(seme, {
    pos: [0, (y0 + y1) / 2, 0], dim: [L + bordo * 2, y1 - y0, P + bordo * 2], t: bordo ? t : [...t, COPERTO, 0.001], da: [0, 1.1, 0],
  }));
  lastra(0, PLATEA, 0.1, [-1.05, 0.14], 1);
  // i solai rientrano di un filo: il bordo resta visibile tra i mattoni senza sfarfallare
  lastra(SOLAIO1.y0, SOLAIO1.y1, 0, [-0.78, 0.2], 2);
  lastra(SOLAIO2.y0, SOLAIO2.y1, 0, [-0.5, 0.2], 3);

  const colonne = [];
  for (const x of PILASTRI.lunga) for (const z of PILASTRI.corta) colonne.push([x - MX, z - MZ]);
  colonne.forEach(([x, z], i) => {
    const ritardo = i * 0.008;
    const alto = (y0, y1, t0) => kit.metti('smusso', c(i * 1.7 + y0, {
      pos: [x, (y0 + y1) / 2, z], dim: [MURO, y1 - y0, MURO], t: [t0 + ritardo, 0.16, COPERTO, 0.001], da: [0, 0.9, 0],
    }));
    alto(PLATEA, SOLAIO1.y0, -0.95);
    alto(SOLAIO1.y1, SOLAIO2.y0, -0.66);
    // ferri di ripresa in cima ai pilastri
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      kit.tubo([x + a * 0.09, SOLAIO2.y1 - 0.02, z + b * 0.09], [x + a * 0.09, SOLAIO2.y1 + 0.62 + (i % 3) * 0.05, z + b * 0.09], 0.032,
        { col: COL.ferro, mat: [TIPO.liscio, 0.7, 0.4], t: [-0.3 + ritardo, 0.12, 0.86 + ritardo, 0.08], da: [0, 0.4, 0] });
    }
  });

  // cordolo sopra i muri lunghi
  for (const s of [-1, 1]) {
    kit.metti('smusso', c(20 + s, { pos: [0, 6.34, s * (MZ - 0.15)], dim: [L - 0.6, 0.32, 0.3], t: [0.82, 0.12, COPERTO, 0.001], da: [0, 0.8, 0] }));
  }

  // scala interna
  const gradini = 15, salita = (SOLAIO1.y1 - PLATEA) / gradini;
  for (let i = 0; i < gradini; i++) {
    kit.metti('scatola', c(40 + i, {
      pos: [-0.6 + i * 0.27, PLATEA + salita * (i + 0.5), -1.75], dim: [0.29, salita, 1.0], t: [-0.74 + i * 0.012, 0.1, COPERTO, 0.001], da: [0, 0.5, 0], tono: 0.92,
    }));
  }
  const inc = Math.atan2(salita, 0.27), lung = Math.hypot(salita, 0.27) * gradini;
  kit.metti('scatola', c(60, {
    pos: [-0.6 + 7 * 0.27, PLATEA + salita * 7 - 0.14, -1.75], dim: [lung, 0.16, 1.0], rot: [0, 0, inc], t: [-0.76, 0.12, COPERTO, 0.001], da: [0, 0.5, 0], tono: 0.9,
  }));

  // puntelli sotto i solai: se ne vanno quando partono i muri
  const r = caso(11);
  for (const [y0, y1, t0, via] of [[PLATEA, SOLAIO1.y0, -0.6, 0.12], [SOLAIO1.y1, SOLAIO2.y0, -0.34, 0.5]]) {
    for (const x of [-2.75, -1.95, 0, 2.0, 2.75]) for (const z of [-1.75, 0.95, 1.9, 2.75]) {
      if (z < -1 && y0 < 1 && x > -1.4 && x < 3.4) continue;
      const rit = r() * 0.1;
      const o = { t: [t0 + rit, 0.12, via + rit, 0.1], da: [0, 0.4, 0] };
      const px = x + (r() - 0.5) * 0.1, pz = z + (r() - 0.5) * 0.1;
      kit.tubo([px, y0, pz], [px, y0 + 1.6, pz], 0.075, { ...o, col: COL.arancio, mat: [TIPO.liscio, 0.55, 0.1] });
      kit.tubo([px, y0 + 1.6, pz], [px, y1, pz], 0.052, { ...o, col: COL.zinco, mat: [TIPO.liscio, 0.45, 0.6] });
      kit.metti('scatola', { ...o, pos: [px, y1 - 0.07, pz], dim: [0.9, 0.12, 0.1], col: '#c9a56b', mat: [TIPO.legno, 0.85], seme: rit * 9 });
    }
  }
}

/* ---------- muri in mattoni ---------- */

const GIRO_MURI = { fronte: 0, destra: L, retro: L + P, sinistra: 2 * L + P };
const PERIMETRO = 2 * (L + P);

function togli(pezzi, a, b) {
  const out = [];
  for (const [x0, x1] of pezzi) {
    if (b <= x0 || a >= x1) { out.push([x0, x1]); continue; }
    if (a > x0) out.push([x0, a]);
    if (b < x1) out.push([b, x1]);
  }
  return out.filter(([x0, x1]) => x1 - x0 > 0.06);
}

export function muri(kit) {
  const r = caso(7);
  const coloreMattone = () => {
    const k = r();
    return k < 0.14 ? '#ab694c' : k < 0.32 ? '#cf9272' : k < 0.38 ? '#d8aa88' : COL.laterizio;
  };
  const mattone = (forma, f, u0, u1, v0, fuori, t0) => {
    const uc = (u0 + u1) / 2;
    r();
    kit.metti(forma, {
      pos: punto(f, uc, v0 + CORSO / 2, fuori - MURO / 2),
      dim: [u1 - u0, CORSO, MURO], rot: versoFacciata(f),
      col: coloreMattone(), tono: 0.88 + r() * 0.24, seme: r() * 7,
      mat: [TIPO.mattone, 0.94, 0],
      t: [t0, 0.075, COPERTO, 0.001],
      da: [f.du[0] * 0.75 + f.n[0] * 0.42, 0.34 + r() * 0.2, f.du[1] * 0.75 + f.n[1] * 0.42],
      giro: [f.n[0] * (0.5 + r() * 0.5), 0.5 * (r() - 0.3), f.n[1] * (0.5 + r() * 0.5)],
    });
  };

  for (const [nome, f] of Object.entries(FACCIATE)) {
    const campate = CAMPATE[lunga(f) ? 'lunga' : 'corta'];
    for (const [base, corsi, inizio, fine] of [[PLATEA, 14, 0.02, 0.44], [SOLAIO1.y1, 13, 0.4, 0.82]]) {
      for (let k = 0; k < corsi; k++) {
        const v0 = base + k * CORSO, v1 = v0 + CORSO;
        for (const [a, b] of campate) {
          for (let u = a - (k % 2 ? BLOCCO / 2 : 0); u < b - 0.01; u += BLOCCO) {
            let pezzi = [[Math.max(u, a), Math.min(u + BLOCCO, b)]];
            for (const ap of APERTURE[nome]) {
              if (v0 < ap.v1 - 0.01 && v1 > ap.v0 + 0.01) pezzi = togli(pezzi, ap.u0, ap.u1);
              if (Math.abs(v0 - ap.v1) < 0.02) pezzi = togli(pezzi, ap.u0 - 0.2, ap.u1 + 0.2);
            }
            for (const [u0, u1] of pezzi) {
              const giro = (GIRO_MURI[nome] + (u0 + u1) / 2) / PERIMETRO;
              mattone('scatola', f, u0, u1, v0, 0, mix(inizio, fine, (k + giro) / corsi));
            }
          }
        }
      }
    }
    // architravi
    for (const ap of APERTURE[nome]) {
      const terra = ap.v1 < 3;
      const k = terra ? 12 / 14 : 12 / 13;
      const t0 = mix(terra ? 0.02 : 0.4, terra ? 0.44 : 0.82, k) + 0.01;
      kit.metti('smusso', {
        pos: punto(f, (ap.u0 + ap.u1) / 2, ap.v1 + CORSO / 2, -MURO / 2 + 0.004), dim: [ap.u1 - ap.u0 + 0.4, CORSO, MURO], rot: versoFacciata(f),
        col: COL.cemento, mat: [TIPO.cemento, 0.9], seme: ap.u0, t: [t0, 0.1, COPERTO, 0.001], da: [f.n[0] * 0.3, 0.7, f.n[1] * 0.3],
      });
    }
    // timpani, tagliati in obliquo dalla falda
    if (!lunga(f)) {
      const corsi = Math.ceil((COLMO - SOLAIO2.y1) / CORSO);
      for (let k = 0; k < corsi; k++) {
        const v0 = SOLAIO2.y1 + k * CORSO;
        const mezza = Math.min(P / 2, (COLMO - v0) / PENDENZA);
        const a = P / 2 - mezza, b = P / 2 + mezza;
        const u00 = -0.1 - (k % 2 ? BLOCCO / 2 : 0);
        for (let u = u00; u < P; u += BLOCCO) {
          const u0 = Math.max(u, a), u1 = Math.min(u + BLOCCO, b);
          if (u1 - u0 < 0.05) continue;
          mattone('timpano', f, u0, u1, v0, 0, mix(0.78, 0.92, (k + (u0 / P)) / corsi));
        }
      }
    }
  }
}

/* ---------- tetto ---------- */

const coloreCoppo = (k) => (k < 0.16 ? '#96604b' : k < 0.4 ? '#c39275' : k < 0.52 ? '#a97058' : k < 0.58 ? '#d0ad92' : '#b57b60');

const ANG = Math.atan(PENDENZA), CO = Math.cos(ANG), SI = Math.sin(ANG);
const LUNGO_FALDA = (MZ + SPORTO_Z) / CO;
const LARGO_TETTO = L + 2 * SPORTO_X;
const falde = (lato, x, s, h) => [x, COLMO - s * SI + h * CO, lato * (s * CO + h * SI)];
const versoFalda = (lato, extra = 0) => (lato > 0 ? giroX(ANG + extra) : giroY(Math.PI).multiply(giroX(ANG + extra)));

export function tetto(kit) {
  const r = caso(21);
  const legno = (o) => ({ col: COL.legno, mat: [TIPO.legno, 0.8], seme: r() * 5, ...o });

  // travi: colmo e due terzere, poi i travetti
  kit.metti('smusso', legno({ pos: [0, COLMO - 0.17, 0], dim: [LARGO_TETTO - 0.1, 0.3, 0.2], t: [0.98, 0.13], da: [0, 1.6, 0], col: COL.legnoScuro }));
  for (const s of [-1, 1]) {
    kit.metti('smusso', legno({ pos: [0, falda(1.9) - 0.14, s * 1.9], dim: [LARGO_TETTO - 0.1, 0.24, 0.18], t: [1.02 + (s > 0 ? 0.02 : 0), 0.13], da: [0, 1.6, 0], col: COL.legnoScuro }));
    kit.metti('smusso', legno({ pos: [0, falda(MZ - 0.12) - 0.05, s * (MZ - 0.12)], dim: [LARGO_TETTO - 0.1, 0.12, 0.16], t: [1.0, 0.13], da: [0, 1.2, 0], col: COL.legnoScuro }));
    const n = 17;
    for (let i = 0; i < n; i++) {
      const x = -LARGO_TETTO / 2 + 0.08 + (i * (LARGO_TETTO - 0.16)) / (n - 1);
      kit.metti('smusso', legno({
        pos: falde(s, x, LUNGO_FALDA / 2, 0.07), dim: [0.09, 0.14, LUNGO_FALDA], rot: versoFalda(s),
        t: [1.08 + i * 0.011 + (s > 0 ? 0 : 0.02), 0.11], da: [0.25, 1.1, s * 0.35], giro: [0, 0, 0.25],
      }));
    }
    // tavolato, dalla gronda al colmo
    const tav = 20, passo = LUNGO_FALDA / tav;
    for (let j = 0; j < tav; j++) {
      const sg = LUNGO_FALDA - (j + 0.5) * passo;
      const giunto = (j % 3 - 1) * 1.1;
      for (const [x0, x1] of [[-LARGO_TETTO / 2, giunto], [giunto, LARGO_TETTO / 2]]) {
        kit.metti('scatola', legno({
          pos: falde(s, (x0 + x1) / 2, sg, 0.155), dim: [x1 - x0 - 0.01, 0.03, passo - 0.012], rot: versoFalda(s), tono: 0.86 + r() * 0.3,
          t: [1.26 + j * 0.0085 + (x0 < giunto - 3 ? 0 : 0.006), 0.075], da: [(x0 < 0 ? -1 : 1) * 0.9, 0.75, 0], col: '#c99a66',
        }));
      }
    }
    // coppi
    const file = 12, passoFila = LUNGO_FALDA / file, colonne = 36, passoCol = LARGO_TETTO / colonne;
    for (let j = 0; j < file; j++) {
      const sg = LUNGO_FALDA - (j + 0.5) * passoFila;
      const t0 = 1.45 + j * 0.029;
      kit.metti('scatola', {
        pos: falde(s, 0, sg, 0.19), dim: [LARGO_TETTO, 0.03, passoFila + 0.02], rot: versoFalda(s), col: '#6f4636', mat: [TIPO.mattone, 0.95],
        t: [t0, 0.05], da: [0, 0.25, s * 0.1],
      });
      for (let i = 0; i < colonne; i++) {
        const x = -LARGO_TETTO / 2 + (i + 0.5) * passoCol;
        const k = r();
        const col = coloreCoppo(k);
        kit.metti('coppo', {
          pos: falde(s, x + (r() - 0.5) * 0.012, sg + 0.02, 0.215), dim: [0.232, 0.232, passoFila + 0.09],
          rot: versoFalda(s, -0.05 + (r() - 0.5) * 0.02), col, tono: 0.9 + r() * 0.22, seme: r() * 5, mat: [TIPO.coppo, 0.86],
          t: [t0 + (s > 0 ? i : colonne - i) * 0.0011 + r() * 0.006, 0.07], da: [(r() - 0.5) * 0.5, 0.75 + r() * 0.35, s * 0.35], giro: [0.5 * (r() - 0.5), 0.6 * (r() - 0.5), 0.8 * (r() - 0.5)],
        });
      }
    }
    // canale di gronda
    kit.tubo([-LARGO_TETTO / 2 - 0.02, falda(MZ + SPORTO_Z) + 0.1, s * (MZ + SPORTO_Z + 0.07)], [LARGO_TETTO / 2 + 0.02, falda(MZ + SPORTO_Z) + 0.1, s * (MZ + SPORTO_Z + 0.07)], 0.15,
      { col: COL.rame, mat: [TIPO.liscio, 0.5, 0.3], t: [1.84, 0.1], da: [0, -0.25, s * 0.7] });
    // mantovane sui timpani
    for (const lx of [-1, 1]) {
      kit.metti('smusso', legno({
        pos: falde(s, lx * (LARGO_TETTO / 2 + 0.015), LUNGO_FALDA / 2, 0.1), dim: [0.035, 0.24, LUNGO_FALDA + 0.02], rot: versoFalda(s), col: COL.legnoScuro,
        t: [1.4, 0.1], da: [lx * 0.8, 0.2, 0],
      }));
    }
  }
  // coppi di colmo
  const nColmo = 25;
  for (let i = 0; i < nColmo; i++) {
    const x = -LARGO_TETTO / 2 + ((i + 0.5) * LARGO_TETTO) / nColmo;
    kit.metti('coppo', {
      pos: [x, COLMO + 0.225, 0], dim: [0.36, 0.3, LARGO_TETTO / nColmo + 0.08], rot: giroY(Math.PI / 2).multiply(giroX(-0.05)),
      col: r() < 0.3 ? '#c39275' : '#ad7459', tono: 0.92 + r() * 0.2, seme: r() * 5, mat: [TIPO.coppo, 0.86], t: [1.82 + i * 0.0032, 0.07], da: [0.2, 0.8, 0], giro: [0, 0, 0.4],
    });
  }
  camino(kit);
}

function camino(kit) {
  const x = 2.35, z = -1.15, base = falda(z) - 0.25;
  const o = { t: [1.36, 0.1], da: [0, 1.2, 0] };
  const corsi = 6;
  for (let k = 0; k < corsi; k++) {
    kit.metti('smusso', { pos: [x, base + (k + 0.5) * 0.24, z], dim: [0.62, 0.235, 0.62], col: k % 2 ? '#b57657' : '#bd8063', mat: [TIPO.mattone, 0.94], seme: k, t: [1.34 + k * 0.012, 0.08], da: [0, 0.9, 0], giro: [0, 0.5, 0] });
  }
  const top = base + corsi * 0.24;
  kit.metti('smusso', { ...o, t: [1.44, 0.08], pos: [x, top + 0.04, z], dim: [0.8, 0.08, 0.8], col: COL.cemento, mat: [TIPO.cemento, 0.9] });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    kit.metti('smusso', { ...o, t: [1.46, 0.08], pos: [x + a * 0.25, top + 0.19, z + b * 0.25], dim: [0.13, 0.22, 0.13], col: COL.laterizio, mat: [TIPO.mattone, 0.94] });
  }
  for (const s of [-1, 1]) {
    kit.metti('smusso', { ...o, t: [1.5, 0.08], pos: [x, top + 0.39, z + s * 0.2], dim: [0.84, 0.05, 0.5], rot: [s * 0.42, 0, 0], col: '#a97058', mat: [TIPO.coppo, 0.9] });
  }
}

/* ---------- serramenti ---------- */

export function serramenti(kit, vetri) {
  const r = caso(33);
  Object.entries(FACCIATE).forEach(([nome, f]) => {
    const q = versoFacciata(f);
    APERTURE[nome].forEach((ap, i) => {
      const t0 = 2.0 + (ap.v0 > 3 ? 0.1 : 0) + i * 0.018 + (nome === 'destra' || nome === 'sinistra' ? 0.05 : 0);
      const entra = { t: [t0, 0.13], da: [f.n[0] * 1.1, 0.1, f.n[1] * 1.1] };
      const bx = (u0, u1, v0, v1, fuori, sp, o) => kit.metti('smusso', {
        pos: punto(f, (u0 + u1) / 2, (v0 + v1) / 2, fuori), dim: [u1 - u0, v1 - v0, sp], rot: q, col: COL.telaio, mat: [TIPO.liscio, 0.55], ...entra, ...o,
      });
      const { u0, u1, v0, v1 } = ap, dentro = -0.15, c = (u0 + u1) / 2;
      const vetro = (a, b, y0, y1) => vetri.push({ f, u0: a, u1: b, v0: y0, v1: y1, fuori: dentro - 0.01, t: entra.t, da: entra.da, acceso: accensione(nome, ap, i) });

      // telaio fisso
      bx(u0, u0 + 0.07, v0, v1, dentro, 0.1); bx(u1 - 0.07, u1, v0, v1, dentro, 0.1);
      bx(u0, u1, v1 - 0.07, v1, dentro, 0.1);
      if (ap.tipo === 'porta') {
        const legno = { col: COL.porta, mat: [TIPO.legno, 0.6], seme: 3 };
        const alto = v0 + 2.08;
        bx(u0, u1, alto, alto + 0.07, dentro, 0.1);
        bx(u0 + 0.07, u1 - 0.07, v0, alto, dentro - 0.02, 0.05, legno);
        for (const [a, b] of [[u0 + 0.16, c - 0.06], [c + 0.06, u1 - 0.16]]) {
          for (const [y0, y1] of [[0.18, 0.85], [0.98, 1.92]]) bx(a, b, v0 + y0, v0 + y1, dentro + 0.012, 0.03, { ...legno, tono: 0.86 });
        }
        bx(c + 0.41, c + 0.45, v0 + 0.95, v0 + 1.15, dentro + 0.06, 0.04, { col: '#d8c9a4', mat: [TIPO.liscio, 0.3, 0.8] });
        vetro(u0 + 0.07, u1 - 0.07, alto + 0.07, v1 - 0.07);
      } else {
        bx(u0, u1, v0, v0 + 0.08, dentro, 0.1);
        bx(c - 0.055, c + 0.055, v0, v1, dentro + 0.01, 0.1);
        for (const [a, b] of [[u0 + 0.07, c - 0.055], [c + 0.055, u1 - 0.07]]) {
          bx(a, a + 0.045, v0 + 0.08, v1 - 0.07, dentro + 0.005, 0.08); bx(b - 0.045, b, v0 + 0.08, v1 - 0.07, dentro + 0.005, 0.08);
          bx(a, b, v0 + 0.62 * (v1 - v0), v0 + 0.62 * (v1 - v0) + 0.035, dentro + 0.005, 0.06);
        }
        vetro(u0 + 0.07, u1 - 0.07, v0 + 0.08, v1 - 0.07);
      }

      // spallette intonacate, davanzale, cornice
      const tI = mix(INTONACO.da, INTONACO.a, ordineIntonaco(nome, c, v1)) + 0.005;
      const into = (o) => ({ t: [tI, 0.08], da: [0, 0, 0], col: COL.intonaco, mat: [TIPO.intonaco, 0.95], ...o });
      const profondo = 0.13;
      kit.metti('scatola', into({ pos: punto(f, u0 + 0.006, (v0 + v1) / 2, 0.03 - profondo / 2), dim: [0.024, v1 - v0, profondo], rot: q }));
      kit.metti('scatola', into({ pos: punto(f, u1 - 0.006, (v0 + v1) / 2, 0.03 - profondo / 2), dim: [0.024, v1 - v0, profondo], rot: q }));
      kit.metti('scatola', into({ pos: punto(f, c, v1 - 0.006, 0.03 - profondo / 2), dim: [u1 - u0, 0.024, profondo], rot: q }));
      const corn = (a, b, y0, y1, o) => bx(a, b, y0, y1, 0.045, 0.05, { t: [tI + 0.1, 0.1], da: [f.n[0] * 0.5, 0.1, f.n[1] * 0.5], col: COL.cornice, mat: [TIPO.intonaco, 0.9], ...o });
      corn(u0 - 0.13, u0, v0, v1); corn(u1, u1 + 0.13, v0, v1); corn(u0 - 0.13, u1 + 0.13, v1, v1 + 0.14);
      if (ap.v0 > PLATEA + 0.1 && ap.v0 !== SOLAIO1.y1) {
        bx(u0 - 0.17, u1 + 0.17, v0 - 0.07, v0, 0.0, 0.26, { t: [tI + 0.1, 0.1], da: [f.n[0] * 0.5, 0.1, f.n[1] * 0.5], col: COL.pietra, mat: [TIPO.cemento, 0.7], seme: i });
      } else {
        bx(u0 - 0.06, u1 + 0.06, v0 - 0.02, v0 + 0.02, 0.0, 0.3, { t: [tI + 0.1, 0.1], col: COL.pietra, mat: [TIPO.cemento, 0.7], seme: i });
      }

      if (ap.tipo !== 'porta') persiane(kit, f, q, ap, nome, i, r);
    });
  });
}

// Quando si accende ogni finestra (0 = resta spenta).
function accensione(nome, ap, i) {
  const ordine = { fronte: [4.42, 4.3, 4.62, 4.55, 4.7, 0], destra: [4.5, 0, 4.76, 4.64], retro: [4.5, 4.5, 4.6, 4.6], sinistra: [4.46, 4.6, 0, 4.68] };
  return ordine[nome][i] ?? 0;
}

function persiane(kit, f, q, ap, nome, indice, r) {
  const { u0, u1, v0, v1 } = ap, c = (u0 + u1) / 2, alto = v1 - v0, largo = c - u0 - 0.008;
  const tMonta = 2.9 + (ap.v0 > 3 ? 0.03 : 0) + indice * 0.006;
  const tApre = 4.06 + indice * 0.035 + (nome === 'destra' || nome === 'sinistra' ? 0.05 : 0);
  for (const lato of [-1, 1]) {
    // cardine sul bordo del vano; la posa finale è l'anta aperta contro il muro
    const uh = lato < 0 ? u0 : u1;
    const perno = punto(f, uh, 0, 0.085);
    const verso = lato; // aperta: verso l'esterno del vano
    const base = {
      rot: q, col: COL.persiana, mat: [TIPO.liscio, 0.62], perno,
      t: [tMonta, 0.1, tApre, -0.42], da: [f.n[0] * 0.6, 0, f.n[1] * 0.6],
      giro: [0, lato * -(Math.PI - 0.0), 0],
    };
    const pz = (a, b, y0, y1, sp, forma = 'scatola', o = {}) => {
      const ua = uh + verso * a, ub = uh + verso * b;
      kit.metti(forma, { ...base, pos: punto(f, (ua + ub) / 2, (y0 + y1) / 2, 0.1), dim: [Math.abs(ub - ua), y1 - y0, sp], ...o });
    };
    pz(0.01, 0.075, v0 + 0.01, v1 - 0.01, 0.045, 'smusso'); pz(largo - 0.065, largo, v0 + 0.01, v1 - 0.01, 0.045, 'smusso');
    for (const y of [v0 + 0.01, v0 + alto * 0.5 - 0.04, v1 - 0.09]) pz(0.075, largo - 0.065, y, y + 0.08, 0.042, 'smusso');
    const meta = v0 + alto * 0.5;
    for (const [y0, y1] of [[v0 + 0.09, meta - 0.04], [meta + 0.04, v1 - 0.09]]) {
      const n = Math.round((y1 - y0) / 0.088), passo = (y1 - y0) / n;
      for (let k = 0; k < n; k++) {
        const y = y0 + (k + 0.5) * passo;
        pz(0.07, largo - 0.06, y - passo * 0.56, y + passo * 0.56, 0.013, 'scatola', { rot: q.clone().multiply(giroX(0.4)), tono: 0.94 });
      }
    }
  }
}

/* ---------- finiture esterne: marcapiano, occhio, pluviali ---------- */

export function finiture(kit) {
  Object.entries(FACCIATE).forEach(([nome, f]) => {
    const q = versoFacciata(f);
    const da = [f.n[0] * 0.5, 0, f.n[1] * 0.5];
    kit.metti('smusso', { pos: punto(f, f.l / 2, 3.42, 0.05), dim: [f.l + 0.16, 0.13, 0.06], rot: q, col: COL.cornice, mat: [TIPO.intonaco, 0.9], t: [2.84, 0.12], da });
    if (!lunga(f)) {
      kit.metti('anello', { pos: punto(f, P / 2, OCCHIO.v, 0.04), dim: [OCCHIO.r * 2 + 0.1, OCCHIO.r * 2 + 0.1, 0.55], rot: q, col: COL.cornice, mat: [TIPO.intonaco, 0.9], t: [2.82, 0.12], da });
      kit.metti('tondo', { pos: punto(f, P / 2, OCCHIO.v, -0.16), dim: [OCCHIO.r * 2 + 0.3, 0.02, OCCHIO.r * 2 + 0.3], rot: q.clone().multiply(giroX(Math.PI / 2)), col: '#8d8f8c', mat: [TIPO.cemento, 0.9], t: [2.05, 0.1], da });
      kit.metti('tondo', { pos: punto(f, P / 2, OCCHIO.v, -0.12), dim: [OCCHIO.r * 2 + 0.02, 0.03, OCCHIO.r * 2 + 0.02], rot: q.clone().multiply(giroX(Math.PI / 2)), col: '#1c2430', mat: [TIPO.vetro, 0.2], t: [2.1, 0.1], da });
      kit.metti('smusso', { pos: punto(f, P / 2, OCCHIO.v, -0.09), dim: [0.05, OCCHIO.r * 2, 0.05], rot: q, col: COL.telaio, t: [2.1, 0.1], da });
      kit.metti('smusso', { pos: punto(f, P / 2, OCCHIO.v, -0.09), dim: [OCCHIO.r * 2, 0.05, 0.05], rot: q, col: COL.telaio, t: [2.1, 0.1], da });
    }
  });
  // pluviali in rame
  const yG = falda(MZ + SPORTO_Z) + 0.06;
  for (const [x, s] of [[4.0, 1], [-4.0, 1], [4.0, -1], [-4.0, -1]]) {
    const o = { col: COL.rame, mat: [TIPO.liscio, 0.5, 0.3], t: [3.5, 0.12], da: [0, 0.2, s * 0.6] };
    const fondo = s > 0 && x < 0 ? 4.0 : 0.05;
    kit.tubo([x, yG, s * (MZ + SPORTO_Z + 0.07)], [x, yG - 0.42, s * (MZ + 0.1)], 0.095, o);
    kit.tubo([x, yG - 0.4, s * (MZ + 0.1)], [x, fondo, s * (MZ + 0.1)], 0.095, o);
  }
}

/* ---------- portico ---------- */

export function portico(kit) {
  const r = caso(55);
  const { x0, x1, fondo, altoMuro, pendenza, sporto } = PORTICO;
  const ang = Math.atan(pendenza), co = Math.cos(ang), si = Math.sin(ang);
  const giu = (z) => altoMuro - pendenza * (z - MZ);
  const lung = (fondo + sporto) / co, xm = (x0 + x1) / 2, larg = x1 - x0;
  const incl = (s, h) => [altoMuro - s * si + h * co, MZ + s * co + h * si];

  // pavimento e gradino
  kit.metti('smusso', { pos: [xm, 0.12, MZ + fondo / 2 + 0.12], dim: [larg + 0.2, 0.24, fondo + 0.24], col: '#b3aca0', mat: [TIPO.cemento, 0.85], seme: 4, t: [3.38, 0.12], da: [0, 0.5, 0.2] });

  // pilastri in mattoni a vista
  const zp = MZ + fondo - 0.24;
  const altoPil = giu(zp) - 0.34;
  [x0 + 0.24, xm, x1 - 0.24].forEach((x, i) => {
    const corsi = 24, h = (altoPil - 0.24) / corsi;
    for (let k = 0; k < corsi; k++) {
      for (const m of [-1, 1]) {
        const lungo = k % 2 === 0;
        kit.metti('scatola', {
          pos: [x + (lungo ? m * 0.1 : 0), 0.24 + (k + 0.5) * h, zp + (lungo ? 0 : m * 0.1)], dim: lungo ? [0.2, h, 0.4] : [0.4, h, 0.2],
          col: r() < 0.3 ? '#ab6d53' : '#bd8063', tono: 0.92 + r() * 0.18, seme: r() * 5, mat: [TIPO.mattone, 0.94],
          t: [3.42 + i * 0.02 + k * 0.0034, 0.06], da: [m * 0.3, 0.55, 0.1], giro: [0, 0.7 * m, 0],
        });
      }
    }
    kit.metti('smusso', { pos: [x, altoPil + 0.03, zp], dim: [0.48, 0.06, 0.48], col: COL.pietra, mat: [TIPO.cemento, 0.8], t: [3.52, 0.08], da: [0, 0.5, 0] });
  });
  const legno = (o) => ({ col: COL.legno, mat: [TIPO.legno, 0.8], seme: r() * 5, ...o });
  kit.metti('smusso', legno({ pos: [xm, altoPil + 0.19, zp], dim: [larg + 0.1, 0.26, 0.2], col: COL.legnoScuro, t: [3.54, 0.1], da: [0, 0.8, 0.3] }));
  kit.metti('smusso', legno({ pos: [xm, giu(MZ + 0.08) - 0.08, MZ + 0.1], dim: [larg, 0.18, 0.12], col: COL.legnoScuro, t: [3.54, 0.1], da: [0, 0.8, 0.3] }));
  const n = 10;
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.05 + (i * (larg - 0.1)) / (n - 1);
    const [y, z] = incl(lung / 2, 0.055);
    kit.metti('smusso', legno({ pos: [x, y, z], dim: [0.08, 0.11, lung], rot: giroX(ang), t: [3.58 + i * 0.007, 0.08], da: [0.2, 0.8, 0.3] }));
  }
  for (let j = 0; j < 12; j++) {
    const [y, z] = incl(lung - (j + 0.5) * (lung / 12), 0.125);
    kit.metti('scatola', legno({ pos: [xm, y, z], dim: [larg + 0.12, 0.028, lung / 12 - 0.01], rot: giroX(ang), tono: 0.86 + r() * 0.3, col: '#c99a66', t: [3.64 + j * 0.005, 0.06], da: [0.5, 0.6, 0] }));
  }
  const file = 7, passo = lung / file, colonne = 22, pc = (larg + 0.12) / colonne;
  for (let j = 0; j < file; j++) {
    const sg = lung - (j + 0.5) * passo, t0 = 3.71 + j * 0.018;
    const [yb, zb] = incl(sg, 0.155);
    kit.metti('scatola', { pos: [xm, yb, zb], dim: [larg + 0.12, 0.03, passo + 0.02], rot: giroX(ang), col: '#6f4636', mat: [TIPO.mattone, 0.95], t: [t0, 0.04], da: [0, 0.2, 0.1] });
    for (let i = 0; i < colonne; i++) {
      const [y, z] = incl(sg + 0.02, 0.18);
      const k = r();
      kit.metti('coppo', {
        pos: [x0 - 0.06 + (i + 0.5) * pc, y, z], dim: [0.232, 0.232, passo + 0.09], rot: giroX(ang - 0.05), col: coloreCoppo(k), tono: 0.9 + r() * 0.22,
        seme: r() * 5, mat: [TIPO.coppo, 0.86], t: [t0 + i * 0.0012 + r() * 0.004, 0.06], da: [(r() - 0.5) * 0.4, 0.7, 0.4], giro: [0.4 * (r() - 0.5), 0.5 * (r() - 0.5), 0.6 * (r() - 0.5)],
      });
    }
  }
  const [yg, zg] = incl(lung, 0.1);
  kit.tubo([x0 - 0.1, yg, zg + 0.05], [x1 + 0.1, yg, zg + 0.05], 0.12, { col: COL.rame, mat: [TIPO.liscio, 0.5, 0.3], t: [3.86, 0.08], da: [0, -0.1, 0.5] });
  // scossalina contro il muro
  kit.metti('smusso', { pos: [xm, altoMuro + 0.27, MZ + 0.09], dim: [larg + 0.16, 0.12, 0.14], col: COL.rame, mat: [TIPO.liscio, 0.45, 0.5], t: [3.87, 0.08], da: [0, 0.4, 0.3] });
  // lampada
  kit.metti('smusso', { pos: [-0.15, 2.98, MZ + 0.14], dim: [0.14, 0.24, 0.14], col: '#2b2f36', mat: [TIPO.liscio, 0.5, 0.4], t: [3.9, 0.06], da: [0, 0, 0.3] });
}
