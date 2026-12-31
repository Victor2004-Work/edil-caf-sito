// Raccoglie i pezzi della casa e li trasforma in poche chiamate di disegno.

import {
  BufferGeometry, BufferAttribute, BoxGeometry, CylinderGeometry, TorusGeometry, LatheGeometry, Vector2, InstancedMesh, InstancedBufferAttribute,
  Matrix4, Quaternion, Vector3, Euler, Color,
} from 'three';
import { materialePezzi, profonditaPezzi } from './materiale.js';
import { caso } from './misure.js';

const V = (a) => new Vector3(a[0], a[1], a[2]);
const _m = new Matrix4(), _q = new Quaternion(), _p = new Vector3(), _s = new Vector3(), _e = new Euler(), _c = new Color();

// Scatola con gli spigoli smussati: lo smusso ha misura costante, qualunque sia la scala.
function scatolaSmussata() {
  const pos = [], nor = [], sm = [], idx = [];
  const agg = (p, n, s) => { pos.push(...p); nor.push(...n); sm.push(...s); return pos.length / 3 - 1; };
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  // facce
  for (let asse = 0; asse < 3; asse++) {
    for (const lato of [-1, 1]) {
      const u = (asse + 1) % 3, v = (asse + 2) % 3;
      const n = [0, 0, 0]; n[asse] = lato;
      const ids = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
        const p = [0, 0, 0], s = [0, 0, 0];
        p[asse] = lato * 0.5; p[u] = a * 0.5; p[v] = b * 0.5;
        s[u] = -a; s[v] = -b;
        return agg(p, n, s);
      });
      if (lato > 0) quad(ids[0], ids[1], ids[2], ids[3]); else quad(ids[3], ids[2], ids[1], ids[0]);
    }
  }
  // spigoli
  const r = Math.SQRT1_2;
  for (let asse = 0; asse < 3; asse++) {
    const u = (asse + 1) % 3, v = (asse + 2) % 3;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const n = [0, 0, 0]; n[u] = a * r; n[v] = b * r;
      const mk = (lungo, primo) => {
        const p = [0, 0, 0], s = [0, 0, 0];
        p[asse] = lungo * 0.5; p[u] = a * 0.5; p[v] = b * 0.5;
        s[asse] = -lungo;
        if (primo) s[v] = -b; else s[u] = -a;
        return agg(p, n, s);
      };
      const A = mk(-1, true), B = mk(1, true), C = mk(1, false), D = mk(-1, false);
      if (a * b > 0) quad(A, D, C, B); else quad(A, B, C, D);
    }
  }
  // punte
  const t = 1 / Math.sqrt(3);
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) {
    const p = [a * 0.5, b * 0.5, c * 0.5], n = [a * t, b * t, c * t];
    const i = agg(p, n, [0, -b, -c]), j = agg(p, n, [-a, 0, -c]), k = agg(p, n, [-a, -b, 0]);
    if (a * b * c > 0) idx.push(i, j, k); else idx.push(i, k, j);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('aSm', new BufferAttribute(new Float32Array(sm), 3));
  g.setIndex(idx);
  return g;
}

// Coppo: mezzo tubo che si stringe verso monte (−z), con lo spessore visibile in punta.
function coppo(segmenti = 6) {
  const pos = [], nor = [], idx = [];
  const giu = 0.5, su = 0.41, spess = 0.09;
  for (let i = 0; i <= segmenti; i++) {
    const a = Math.PI * (i / segmenti), c = -Math.cos(a), s = Math.sin(a);
    pos.push(c * giu, s * giu * 0.86, 0.5, c * su, s * su * 0.86, -0.5);
    nor.push(c, s, 0.05, c, s, 0.05);
  }
  for (let i = 0; i < segmenti; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
  const base = pos.length / 3;
  for (let i = 0; i <= segmenti; i++) {
    const a = Math.PI * (i / segmenti), c = -Math.cos(a), s = Math.sin(a);
    pos.push(c * giu, s * giu * 0.86, 0.5, c * (giu - spess), s * (giu - spess) * 0.86, 0.5);
    nor.push(0, 0, 1, 0, 0, 1);
  }
  for (let i = 0; i < segmenti; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(idx);
  return g;
}

// Mucchio di sabbia: una campana un po' irregolare.
function mucchio() {
  const r = caso(9), anelli = 9, giri = 26, pos = [0, 1, 0], idx = [];
  for (let i = 1; i <= anelli; i++) {
    const k = i / anelli, h = Math.pow(Math.cos((k * Math.PI) / 2), 1.25);
    for (let j = 0; j < giri; j++) {
      const a = (j / giri) * Math.PI * 2, d = 0.5 * k * (1 + (r() - 0.5) * 0.07 + 0.06 * Math.sin(a * 3 + 1));
      pos.push(Math.cos(a) * d, h + (i < anelli ? (r() - 0.5) * 0.035 : 0), Math.sin(a) * d);
    }
  }
  for (let j = 0; j < giri; j++) {
    const n = (j + 1) % giri;
    idx.push(0, 1 + n, 1 + j);
    for (let i = 0; i < anelli - 1; i++) { const a = 1 + i * giri; idx.push(a + j, a + n, a + giri + j, a + n, a + giri + n, a + giri + j); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Tamburo della betoniera.
const tamburo = () => new LatheGeometry([[0.001, -0.5], [0.3, -0.49], [0.44, -0.34], [0.5, -0.12], [0.5, 0.06], [0.42, 0.26], [0.28, 0.48], [0.29, 0.5], [0.25, 0.5], [0.24, 0.44], [0.001, 0.2]].map(([x, y]) => new Vector2(x, y)), 22);

function spoglia(g) { g.deleteAttribute('uv'); return g; }

const FORME = {
  scatola: { geo: () => spoglia(new BoxGeometry(1, 1, 1)) },
  smusso: { geo: scatolaSmussata, opz: { smusso: true } },
  timpano: { geo: () => spoglia(new BoxGeometry(1, 1, 1)), opz: { timpano: true } },
  tubo: { geo: () => spoglia(new CylinderGeometry(0.5, 0.5, 1, 7, 1, true)) },
  tondo: { geo: () => spoglia(new CylinderGeometry(0.5, 0.5, 1, 20, 1, false)) },
  anello: { geo: () => spoglia(new TorusGeometry(0.5, 0.09, 8, 36)) },
  coppo: { geo: () => coppo(6) },
  foglia: { geo: foglia, opz: { doppio: true } },
  mucchio: { geo: mucchio },
  tamburo: { geo: () => spoglia(tamburo()) },
};

function foglia() {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0.62, 0, -0.42, 0, 0.12, 0.42, 0, 0.12, 0, -0.5, -0.1]), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0.3, 0.95, -0.5, 0.2, 0.84, 0.5, 0.2, 0.84, 0, -0.2, 0.97]), 3));
  g.setIndex([0, 1, 2, 1, 3, 2]);
  return g;
}

export class Kit {
  constructor() { this.liste = {}; }

  // pos, dim: posizione del centro e misure. rot: angoli XYZ oppure Quaternion.
  // t: [inizio, durata, uscita, durata uscita].
  metti(forma, { pos, dim = [1, 1, 1], rot, col = '#ffffff', tono = 1, t = [-9, 1], da = [0, 0, 0], perno, giro = [0, 0, 0], mat = [0, 0.8, 0], seme = 0 }) {
    // pezzi con vite simili finiscono nello stesso gruppo: fuori dal suo tempo il gruppo non si disegna affatto
    const esce = t[2] !== undefined && t[3] > 0 ? t[2] + (t[3] % 10) : Infinity;
    const chiave = `${forma} ${t[0] < 1.1 ? 'prima' : t[0] < 3.3 ? 'durante' : 'dopo'} ${esce === Infinity ? 'resta' : esce < 2.95 ? 'coperto' : 'via'}`;
    const l = (this.liste[chiave] ??= { forma, da: Infinity, a: -Infinity, m: [], c: [], t: [], d: [], p: [], g: [], a_: [], n: 0 });
    l.da = Math.min(l.da, t[0]);
    l.a = Math.max(l.a, esce);
    if (rot instanceof Quaternion) _q.copy(rot);
    else if (rot) _q.setFromEuler(_e.set(rot[0], rot[1], rot[2]));
    else _q.identity();
    _m.compose(_p.set(...pos), _q, _s.set(...dim));
    l.m.push(..._m.elements);
    _c.set(col).multiplyScalar(tono);
    l.c.push(_c.r, _c.g, _c.b);
    l.t.push(t[0], Math.max(t[1], 1e-4), t[2] ?? 99, t[3] ?? 1);
    l.d.push(...da);
    l.p.push(...(perno ?? pos));
    l.g.push(...giro);
    l.a_.push(mat[0], mat[1], mat[2] ?? 0, seme);
    l.n++;
  }

  // Tubo fra due punti.
  tubo(a, b, diametro, opz) {
    const A = V(a), B = V(b), dir = B.clone().sub(A), lung = dir.length();
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
    const c = A.add(B).multiplyScalar(0.5);
    this.metti('tubo', { ...opz, pos: [c.x, c.y, c.z], dim: [diametro, lung, diametro], rot: q });
  }

  costruisci(gruppo) {
    const mesh = [];
    const materiali = {};
    for (const [nome, l] of Object.entries(this.liste)) {
      const { geo, opz = {} } = FORME[l.forma];
      const [materiale, profondita] = (materiali[l.forma] ??= [materialePezzi(opz), profonditaPezzi(opz)]);
      const g = geo();
      const inst = (arr, n) => new InstancedBufferAttribute(new Float32Array(arr), n);
      g.setAttribute('aTempo', inst(l.t, 4));
      g.setAttribute('aDa', inst(l.d, 3));
      g.setAttribute('aPerno', inst(l.p, 3));
      g.setAttribute('aGiro', inst(l.g, 3));
      g.setAttribute('aMat', inst(l.a_, 4));
      const m = new InstancedMesh(g, materiale, l.n);
      m.instanceMatrix = inst(l.m, 16);
      m.instanceColor = inst(l.c, 3);
      m.customDepthMaterial = profondita;
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      m.name = nome;
      m.userData = { da: l.da, a: l.a };
      gruppo.add(m);
      mesh.push(m);
    }
    this.liste = {};
    return mesh;
  }
}
