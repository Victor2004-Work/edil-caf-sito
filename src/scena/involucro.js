// Intonaco (steso in diagonale con l'inclinazione del logo), terreno e giardino.

import {
  Shape, Path, ShapeGeometry, ExtrudeGeometry, BufferAttribute, Mesh, MeshStandardMaterial, ShaderMaterial,
  PlaneGeometry, Color, Quaternion, Vector3, Matrix4,
} from 'three';
import { comuni, GLSL_OMBRA, GLSL_AO, GLSL_LUCI, TIPO } from './materiale.js';
import { COL } from './casa.js';
import { L, P, MX, MZ, PLATEA, COLMO, FACCIATE, APERTURE, OCCHIO, PORTICO, LOGO, INTONACO, COPERTO, falda, punto, caso } from './misure.js';

const f4 = (v) => Number(v).toFixed(4);
const rgb = (c) => { const k = new Color(c); return `vec3(${f4(k.r)}, ${f4(k.g)}, ${f4(k.b)})`; };

/* ---------- intonaco ---------- */

function parete(nome) {
  const fc = FACCIATE[nome], sp = 0.03, y0 = PLATEA - 0.02;
  const s = new Shape();
  s.moveTo(-sp, y0); s.lineTo(fc.l + sp, y0); s.lineTo(fc.l + sp, falda(MZ + sp) - 0.01);
  if (fc.l === P) s.lineTo(fc.l / 2, COLMO - 0.01);
  s.lineTo(-sp, falda(MZ + sp) - 0.01); s.closePath();
  for (const a of APERTURE[nome]) {
    const b = new Path();
    b.moveTo(a.u0, a.v0); b.lineTo(a.u0, a.v1); b.lineTo(a.u1, a.v1); b.lineTo(a.u1, a.v0); b.closePath();
    s.holes.push(b);
  }
  if (fc.l === P) { const c = new Path(); c.absarc(P / 2, OCCHIO.v, OCCHIO.r, 0, Math.PI * 2, true); s.holes.push(c); }
  const g = new ShapeGeometry(s, 10);
  const pos = g.attributes.position, nor = g.attributes.normal, giro = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getY(i);
    const q = punto(fc, u, v, sp);
    pos.setXYZ(i, q[0], q[1], q[2]);
    nor.setXYZ(i, fc.n[0], 0, fc.n[1]);
    giro[i] = nome === 'fronte' ? u : nome === 'retro' ? u + 7 : L + u;
  }
  g.setAttribute('aS', new BufferAttribute(giro, 1));
  g.deleteAttribute('uv');
  return g;
}

export function intonaco(gruppo) {
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.94 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uT: comuni.uT, uRumore: comuni.uRumore, uSera: comuni.uSera, uAoDiretto: comuni.uAoDiretto });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aS;\nvarying float vS;\nvarying vec3 vFin;\nvarying vec3 vNFin;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS; vFin = position; vNFin = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_OMBRA}\nuniform sampler2D uRumore;\nvarying float vS;\nvarying vec3 vFin;\nvarying vec3 vNFin;\nfloat gAo; float gUmido;`)
      .replace('#include <color_fragment>', /* glsl */ `
        vec2 pu = abs(vNFin.x) > 0.5 ? vFin.zy : vFin.xy;
        vec3 g1 = texture2D(uRumore, pu * 0.11).rgb;
        vec3 g2 = texture2D(uRumore, pu * 0.9 + 0.4).rgb;
        float fronte = (uT - ${f4(INTONACO.da)}) / ${f4(INTONACO.a - INTONACO.da)};
        float ordine = (vS + (vFin.y - 0.3) * ${f4(LOGO)}) / ${f4(INTONACO.lungo)};
        float oltre = (fronte - ordine) * ${f4(INTONACO.lungo)} + (g1.g - 0.5) * 0.35 + (g2.g - 0.5) * 0.1;
        if (oltre < 0.0) discard;
        gUmido = 1.0 - smoothstep(0.1, 4.5, oltre);
        float bordo = 1.0 - smoothstep(0.0, 0.07, oltre);
        vec3 tinta = ${rgb(COL.intonaco)} * (0.93 + 0.11 * g1.r + 0.05 * (g2.b - 0.5));
        float zoccolo = 1.0 - smoothstep(0.90, 0.92, vFin.y);
        tinta = mix(tinta, ${rgb('#aca598')} * (0.82 + 0.32 * g2.g), zoccolo);
        tinta *= mix(vec3(1.0), vec3(0.70, 0.67, 0.64), gUmido);
        tinta *= 1.0 - 0.35 * bordo;
        diffuseColor.rgb *= tinta;
        gAo = ombraCasa(vFin, vNFin);
      `)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.55, gUmido);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * lucePortico(vFin, vNFin);')
      .replace('#include <lights_fragment_begin>', GLSL_LUCI)
      .replace('#include <aomap_fragment>', GLSL_AO);
  };
  for (const nome of Object.keys(FACCIATE)) {
    const mesh = new Mesh(parete(nome), m);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.name = 'intonaco';
    mesh.userData = { da: INTONACO.da, a: Infinity, ombraDa: COPERTO };
    gruppo.add(mesh);
  }
}

/* ---------- terreno ---------- */

export const PIANO = { x0: -6.0, x1: 6.0, z0: -5.3, z1: 7.0, spess: 0.34 };

export function terreno(gruppo) {
  const { x0, x1, z0, z1, spess } = PIANO, r = 0.35, sm = 0.03;
  const s = new Shape();
  const a0 = x0 + sm, a1 = x1 - sm, b0 = -z1 + sm, b1 = -z0 - sm;
  s.moveTo(a0 + r, b0); s.lineTo(a1 - r, b0); s.absarc(a1 - r, b0 + r, r, -Math.PI / 2, 0, false);
  s.lineTo(a1, b1 - r); s.absarc(a1 - r, b1 - r, r, 0, Math.PI / 2, false);
  s.lineTo(a0 + r, b1); s.absarc(a0 + r, b1 - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(a0, b0 + r); s.absarc(a0 + r, b0 + r, r, Math.PI, Math.PI * 1.5, false);
  const g = new ExtrudeGeometry(s, { depth: spess - 2 * sm, bevelEnabled: true, bevelThickness: sm, bevelSize: sm, bevelSegments: 2, curveSegments: 6 });
  g.applyMatrix4(new Matrix4().makeRotationX(-Math.PI / 2));
  g.translate(0, -spess + sm, 0);
  g.deleteAttribute('uv');

  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uT: comuni.uT, uRumore: comuni.uRumore, uSera: comuni.uSera, uAoDiretto: comuni.uAoDiretto });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFin;\nvarying vec3 vNFin;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFin = position; vNFin = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLSL_OMBRA}\nuniform sampler2D uRumore;\nvarying vec3 vFin;\nvarying vec3 vNFin;\nfloat gAo; vec3 gPozza;
        float rett(vec2 p, vec2 a, vec2 b) { vec2 c = (a + b) * 0.5, h = (b - a) * 0.5; vec2 q = abs(p - c) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
        float pozza(vec2 p, vec2 c, vec2 n, float t) {
          vec2 d = p - c; float avanti = dot(d, n), lato = dot(d, vec2(-n.y, n.x));
          return step(0.0, avanti) * exp(-avanti * 0.62) * exp(-pow(lato / (0.75 + avanti * 0.55), 2.0)) * smoothstep(t, t + 0.12, uT);
        }`)
      .replace('#include <color_fragment>', /* glsl */ `
        vec2 p = vFin.xz;
        vec3 g1 = texture2D(uRumore, p * 0.09).rgb;
        vec3 g2 = texture2D(uRumore, p * 0.43 + 0.2).rgb;
        vec3 g3 = texture2D(uRumore, p * 1.7 + 0.6).rgb;
        float casa = rett(p, vec2(${f4(-MX)}, ${f4(-MZ)}), vec2(${f4(MX)}, ${f4(MZ)}));
        // cantiere: terra battuta
        vec3 terra = mix(${rgb('#8d8375')}, ${rgb('#a89d8c')}, g1.r) * (0.78 + 0.3 * g2.g + 0.2 * g3.b);
        // giardino: prato, marciapiede attorno alla casa, vialetto in ghiaia
        vec3 prato = mix(${rgb('#66774a')}, ${rgb('#8a9860')}, g1.r * 0.6 + g2.g * 0.5) * (0.72 + 0.5 * g3.g);
        vec3 pietra = ${rgb('#b5ada0')} * (0.84 + 0.2 * g2.g + 0.12 * g3.b);
        vec3 ghiaia = mix(${rgb('#a99f90')}, ${rgb('#d0c7b8')}, g3.b) * (0.8 + 0.3 * g3.g);
        float portico = rett(p, vec2(${f4(PORTICO.x0 - 0.15)}, ${f4(MZ)}), vec2(${f4(PORTICO.x1 + 0.15)}, ${f4(MZ + PORTICO.fondo + 0.3)}));
        float bordoMarc = min(casa - 0.72, portico - 0.45);
        float vialetto = rett(p, vec2(-1.0, ${f4(MZ + 1.0)}), vec2(0.7, 9.0));
        float fg = fwidth(p.x) + fwidth(p.y);
        vec3 giardino = mix(ghiaia, prato, smoothstep(0.0, 0.05 + fg, vialetto + (g3.g - 0.5) * 0.08));
        giardino = mix(pietra, giardino, smoothstep(0.0, 0.02 + fg, bordoMarc));
        giardino *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.05 + fg, abs(bordoMarc))) * step(0.0, vialetto);
        float onda = (uT - 3.5) / 0.42 * 8.5 - max(casa, 0.0) + (g1.r - 0.5) * 2.2 + (g2.g - 0.5) * 0.8;
        vec3 suolo = mix(terra, giardino, smoothstep(0.0, 0.35, onda));
        float sopra = step(0.5, vNFin.y);
        vec3 fianco = mix(${rgb('#3a4257')}, ${rgb('#38455c')}, uSera); // di sera la luce calda lo farebbe virare al viola
        diffuseColor.rgb *= mix(fianco, suolo, sopra);
        // contatto con la casa e con il portico
        float muri = smoothstep(0.02, 0.35, uT);
        float ev = max(casa - 0.1, 0.0);
        gAo = 1.0 - smoothstep(-1.02, -0.84, uT) * mix(0.38, 0.62, muri) * exp(-ev * 1.15);
        gAo *= 1.0 - 0.5 * smoothstep(3.5, 3.8, uT) * step(portico, 1.2) * exp(-max(portico, 0.0) * 1.6);
        gAo = mix(1.0, gAo, sopra);
        gPozza = vec3(1.0, 0.55, 0.22) * sopra * uSera * (
          0.95 * pozza(p, vec2(2.7, ${f4(MZ)}), vec2(0.0, 1.0), 4.6) + 0.55 * pozza(p, vec2(2.7, ${f4(MZ)}), vec2(0.0, 1.0), 4.7)
          + 0.95 * pozza(p, vec2(${f4(MX)}, 1.75), vec2(1.0, 0.0), 4.5) + 0.5 * pozza(p, vec2(${f4(MX)}, -1.75), vec2(1.0, 0.0), 4.64)
          + 1.5 * step(0.0, p.y - ${f4(MZ)}) * exp(-max(rett(p, vec2(-3.9, ${f4(MZ)}), vec2(1.1, ${f4(MZ + PORTICO.fondo)})), 0.0) * 0.85) * smoothstep(4.2, 4.4, uT));
      `)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.42, 0.96, step(0.5, vNFin.y));')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * gPozza;')
      .replace('#include <lights_fragment_begin>', GLSL_LUCI)
      .replace('#include <aomap_fragment>', GLSL_AO);
  };
  const mesh = new Mesh(g, m);
  mesh.receiveShadow = true;
  mesh.name = 'terreno';
  gruppo.add(mesh);

  // ombra morbida del plastico sul fondo dello studio
  const ombra = new Mesh(new PlaneGeometry(40, 40), new ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(position.x, -0.345, -position.y, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vP;
      void main() {
        vec2 c = vec2(${f4((x0 + x1) / 2)}, ${f4(-(z0 + z1) / 2)}), h = vec2(${f4((x1 - x0) / 2)}, ${f4((z1 - z0) / 2)}) - 0.8;
        vec2 q = abs(vP - c - vec2(0.7, 0.9)) - h;
        float d = length(max(q, 0.0));
        float a = 0.62 * exp(-d * 0.62) * smoothstep(9.0, 3.0, d);
        gl_FragColor = vec4(0.0, 0.0, 0.0, a);
      }`,
  }));
  ombra.frustumCulled = false;
  ombra.renderOrder = -1;
  ombra.name = 'ombra';
  gruppo.add(ombra);
}

/* ---------- giardino ---------- */

export function giardino(kit) {
  const r = caso(77);
  const su = new Vector3(0, 0, 1);
  const chioma = (cx, cz, alto, raggio, n, forma, t0, tinte, base, foglia) => {
    for (let i = 0; i < n; i++) {
      const h = (i + r()) / n;
      const prof = forma(h) * raggio;
      const a = i * 2.39996 + r() * 0.8;
      const d = prof * (0.62 + 0.38 * Math.sqrt(r()));
      const x = Math.cos(a) * d, z = Math.sin(a) * d, y = base + h * (alto - base);
      const n3 = new Vector3(x, prof * 0.55 + 0.12, z).normalize();
      const q = new Quaternion().setFromUnitVectors(su, n3).multiply(new Quaternion().setFromAxisAngle(su, (r() - 0.5) * 1.6));
      const g = foglia * (0.75 + r() * 0.6);
      kit.metti('foglia', {
        pos: [cx + x, y, cz + z], dim: [g, g * 1.35, g], rot: q, col: tinte[Math.floor(r() * tinte.length)], tono: 0.62 + 0.5 * h * (0.75 + r() * 0.5),
        mat: [TIPO.foglia, 0.9], seme: r() * 9, t: [t0 + h * 0.16 + r() * 0.03, 0.12], da: [x * -0.4, -0.7, z * -0.4],
      });
    }
  };
  // pioppi cipressini, tipici della pianura
  const verdi = ['#6b8044', '#7b8f4c', '#5b7040', '#8a9a56'];
  const pioppo = (h) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.22 + h * 0.78)), 0.62) * (1 - h * 0.45);
  for (const [x, z, h, t0] of [[5.15, -4.35, 7.9, 3.6], [3.55, -4.6, 6.9, 3.64], [5.22, -2.75, 6.2, 3.68]]) {
    kit.tubo([x, 0, z], [x, h * 0.4, z], 0.16, { col: '#6b5a48', mat: [TIPO.legno, 0.9], t: [t0 - 0.04, 0.1], da: [0, -0.8, 0] });
    chioma(x, z, h, 0.72, 1900, pioppo, t0, verdi, 0.45, 0.15);
  }
  // siepe e cespugli
  const tonda = (h) => Math.sin(Math.PI * (0.12 + h * 0.85));
  const cespugli = [[5.3, 2.9, 0.75], [5.4, 0.1, 0.6], [5.3, -1.0, 0.7], [2.5, 5.3, 0.62], [4.7, 4.9, 0.8], [-5.2, 4.6, 0.72], [-5.3, 2.6, 0.62], [3.6, 5.0, 0.5], [5.05, -3.7, 1.05]];
  cespugli.forEach(([x, z, h], i) => chioma(x, z, h, h * 0.66, 420, tonda, 3.72 + i * 0.012, ['#5d7540', '#6f8649', '#4f663a'], 0.03, 0.085));
}
