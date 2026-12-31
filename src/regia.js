// Regia: che cosa succede a ogni punto dello scorrimento.
// s si misura in tappe, da 0 a 8 (quanto è lunga una tappa lo dice --passo in stile.css). Dove la curva di T è quasi piatta la scena rallenta e compare il testo.

export const TAPPE = 8;

// [s, avanzamento della casa]
const TEMPO = [
  [0, 0], [0.25, 0.01], [1.2, 0.52], [1.8, 0.565], [2.75, 1.635], [3.35, 1.685], [4.3, 2.505], [4.9, 2.545],
  [5.75, 3.24], [6.3, 3.29], [7.3, 4.75], [7.65, 5], [8, 5],
];

// Giro della camera attorno alla casa (radianti) e altezza dello sguardo.
const GIRO = [[0, 0.62], [1.5, -0.46], [3.05, -0.3], [4.6, 0.5], [6.0, 0.24], [7.5, 0.5], [8, 0.53]];
const ALTEZZA = [[0, 0.12], [1.5, 0.17], [3.05, 0.4], [4.6, 0.14], [6.0, 0.15], [7.5, 0.115], [8, 0.11]];
const SERA = [[0, 0], [6.6, 0], [7.5, 1], [8, 1]];

// Computer: dove sta la casa (1 = a destra, 0 = a sinistra). Telefono: quanto ci si avvicina.
const LATO = [[0, 1], [0.35, 1], [1.2, 0], [1.85, 0], [2.7, 1], [3.4, 1], [4.2, 0], [4.95, 0], [5.65, 1], [8, 1]];
const VICINO = [[0, 1.16], [1.5, 1.22], [3.05, 1.08], [4.6, 1.16], [6.0, 1.08], [7.5, 1.06], [8, 1.06]];

// Fasce diagonali: quanto sono salite dietro la casa (0 = a terra, 1 = oltre il colmo).
const FASCE = [[0, 0], [0.3, 0.02], [1.5, 0.42], [3.05, 0.8], [4.6, 0.9], [6, 0.9], [7.4, 1], [8, 1]];

// Curva morbida che passa per tutti i punti senza mai superarli né tornare indietro.
function curva(p) {
  const n = p.length, m = new Array(n).fill(0), d = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return (s) => {
    if (s <= p[0][0]) return p[0][1];
    if (s >= p[n - 1][0]) return p[n - 1][1];
    let i = 0;
    while (s > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (s - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

const tempo = curva(TEMPO), giro = curva(GIRO), altezza = curva(ALTEZZA), sera = curva(SERA), lato = curva(LATO), vicino = curva(VICINO), fasce = curva(FASCE);
const mix = (a, b, k) => a + (b - a) * k;

// Spazio riservato alla casa, in pixel. I testi stanno sempre fuori da qui.
// W, H: larghezza e altezza visibile certa; testo: dove finisce il testo più lungo (solo in piedi).
export function spazioCasa(s, { W, H, stretto, testo }) {
  if (stretto) {
    const alto = Math.max(H * 0.375, testo + 14), fondo = H - 84;
    const w = Math.min(W, 620) * 0.94 * vicino(s), h = fondo - alto;
    return { x: (W - w) / 2, y: alto, w, h, ax: 0.5, ay: 0.46 };
  }
  const k = lato(s), w = W * 0.53, y = Math.max(H * 0.11, 70);
  return { x: mix(W * 0.015, W * 0.46, k), y, w, h: Math.min(H * 0.82, H - y - 12), ax: 0.5, ay: 0.55 };
}

export function scenaA(s, spazio) {
  return { T: tempo(s), az: giro(s), el: altezza(s), sera: sera(s), rett: spazioCasa(s, spazio) };
}

// Punto in cui sono tagliate le fasce, dall'alto: partono da terra e salgono dietro la casa.
export function taglioFasce(s, { H, Htela, stretto, testo }) {
  return mix(Htela * (stretto ? 0.74 : 0.7), stretto ? Math.max(H * 0.365, testo + 16) : Htela * 0.09, fasce(s));
}
