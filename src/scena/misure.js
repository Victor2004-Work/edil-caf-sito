// Misure della casa in metri. x = larghezza della facciata, y = altezza, z = verso chi guarda.
// Il tempo della scena (T) è un numero solo: ogni capitolo dura 1.

export const L = 8.4; // larghezza della facciata
export const P = 7.3; // profondità
export const MX = L / 2;
export const MZ = P / 2;
export const MURO = 0.3;

export const PLATEA = 0.3; // piano del pavimento a terra
export const SOLAIO1 = { y0: 3.1, y1: 3.34 };
export const SOLAIO2 = { y0: 5.94, y1: 6.18 };
export const CORSO = 0.2; // altezza di un corso di mattoni, giunto compreso
export const BLOCCO = 0.4; // lunghezza di un blocco

// Tetto a due falde con il colmo lungo x.
export const PENDENZA = 0.42;
export const COLMO = 6.52 + PENDENZA * MZ;
export const SPORTO_Z = 0.65;
export const SPORTO_X = 0.55;
export const falda = (z) => COLMO - PENDENZA * Math.abs(z);

// Inclinazione delle diagonali del logo: 330 in orizzontale ogni 430 in verticale.
export const LOGO = 330 / 430;

// Capitoli della scena (valore di T a lavoro finito).
export const T = { intro: -1.1, grezzo: 0, muri: 1, tetto: 2, intonaco: 3, ponteggi: 4, luci: 5 };

// Stesura dell'intonaco: da quando a quando, e metri percorsi dalla diagonale.
export const INTONACO = { da: 2.4, a: 2.84, lungo: 22 };
// Da qui in poi struttura e mattoni sono del tutto coperti: escono dal disegno, l'ombra la fa l'intonaco.
export const COPERTO = INTONACO.a + 0.03;
export function ordineIntonaco(nome, u, v) {
  const s = nome === 'fronte' ? u : nome === 'retro' ? u + 7 : L + u;
  return Math.min(1, Math.max(0, (s + (v - 0.3) * LOGO) / INTONACO.lungo));
}

// Facciate viste da fuori: u corre da sinistra a destra, v è l'altezza.
export const FACCIATE = {
  fronte: { o: [-MX, MZ], du: [1, 0], n: [0, 1], l: L },
  destra: { o: [MX, MZ], du: [0, -1], n: [1, 0], l: P },
  retro: { o: [MX, -MZ], du: [-1, 0], n: [0, -1], l: L },
  sinistra: { o: [-MX, -MZ], du: [0, 1], n: [-1, 0], l: P },
};

// Punto del mondo da coordinate di facciata; `fuori` è la distanza dal filo muro.
export function punto(f, u, v, fuori = 0) {
  return [f.o[0] + f.du[0] * u + f.n[0] * fuori, v, f.o[1] + f.du[1] * u + f.n[1] * fuori];
}

// Pilastri (in u) e campate che restano da chiudere con i mattoni.
export const PILASTRI = {
  lunga: [0.15, 2.85, 5.55, 8.25],
  corta: [0.15, 3.65, 7.15],
};
export const CAMPATE = {
  lunga: [[0.3, 2.7], [3.0, 5.4], [5.7, 8.1]],
  corta: [[0.3, 3.5], [3.8, 7.0]],
};

const TERRA = PLATEA;
const PRIMO = SOLAIO1.y1;
const fin = (u0, u1, base, da, a, tipo) => ({ u0, u1, v0: base + da, v1: base + a, tipo });

// Aperture: finestre alte 1,40 e porte alte 2,40.
export const APERTURE = {
  fronte: [
    fin(0.9, 2.1, TERRA, 1.0, 2.4, 'finestra'),
    fin(3.6, 4.8, TERRA, 0, 2.4, 'porta'),
    fin(6.3, 7.5, TERRA, 1.0, 2.4, 'finestra'),
    fin(0.9, 2.1, PRIMO, 1.0, 2.4, 'finestra'),
    fin(3.6, 4.8, PRIMO, 1.0, 2.4, 'finestra'),
    fin(6.3, 7.5, PRIMO, 1.0, 2.4, 'finestra'),
  ],
  destra: [
    fin(1.3, 2.5, TERRA, 1.0, 2.4, 'finestra'),
    fin(4.8, 6.0, TERRA, 1.0, 2.4, 'finestra'),
    fin(1.3, 2.5, PRIMO, 1.0, 2.4, 'finestra'),
    fin(4.8, 6.0, PRIMO, 1.0, 2.4, 'finestra'),
  ],
  retro: [
    fin(0.9, 2.1, TERRA, 1.0, 2.4, 'finestra'),
    fin(6.3, 7.5, TERRA, 0, 2.4, 'portafinestra'),
    fin(0.9, 2.1, PRIMO, 1.0, 2.4, 'finestra'),
    fin(6.3, 7.5, PRIMO, 1.0, 2.4, 'finestra'),
  ],
  sinistra: [
    fin(1.3, 2.5, TERRA, 1.0, 2.4, 'finestra'),
    fin(4.8, 6.0, TERRA, 1.0, 2.4, 'finestra'),
    fin(1.3, 2.5, PRIMO, 1.0, 2.4, 'finestra'),
    fin(4.8, 6.0, PRIMO, 1.0, 2.4, 'finestra'),
  ],
};

export const OCCHIO = { v: 7.06, r: 0.3 }; // finestrella tonda nel timpano

// Portico davanti alle prime due campate.
export const PORTICO = { x0: -MX, x1: 1.5, fondo: 2.25, altoMuro: 3.86, pendenza: 0.36, sporto: 0.4 };

// Numeri pseudo-casuali ripetibili: la scena è sempre identica.
export function caso(seme) {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
