// Un solo materiale per tutti i pezzi. Il montaggio avviene nella scheda grafica:
// ogni pezzo conosce la sua posizione finale, da dove arriva, quando entra e quando esce.
// Cambiando il solo numero uT la casa si costruisce o si smonta.

import {
  MeshStandardMaterial, MeshDepthMaterial, DataTexture, RGBAFormat, UnsignedByteType,
  RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, DoubleSide, FrontSide, ShaderChunk,
} from 'three';
import { MX, MZ, COLMO, PENDENZA, OCCHIO, PORTICO, caso } from './misure.js';

export const comuni = {
  uT: { value: 0 },
  uRumore: { value: null },
  uSera: { value: 0 },
  uSmusso: { value: 0.018 },
  uAoDiretto: { value: 1 },
};

// Tipi di superficie, usati dal colore e dalla grana.
export const TIPO = { liscio: 0, cemento: 1, mattone: 2, legno: 3, coppo: 4, intonaco: 5, foglia: 6, vetro: 7, asse: 8 };

// Grana: quattro rumori morbidi e ripetibili in una sola immagine da 256 px.
export function creaRumore(n = 256) {
  const strati = [4, 8, 24, 64].map((celle, i) => {
    const r = caso(1000 + i * 77);
    const g = Float32Array.from({ length: celle * celle }, r);
    return (x, y) => {
      const fx = (x / n) * celle, fy = (y / n) * celle;
      const ix = Math.floor(fx), iy = Math.floor(fy);
      const tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const v = (a, b) => g[((b + celle) % celle) * celle + ((a + celle) % celle)];
      return (v(ix, iy) * (1 - sx) + v(ix + 1, iy) * sx) * (1 - sy)
        + (v(ix, iy + 1) * (1 - sx) + v(ix + 1, iy + 1) * sx) * sy;
    };
  });
  const fine = caso(5);
  const dati = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const [a, b, c, d] = strati.map((s) => s(x, y));
      const i = (y * n + x) * 4;
      dati[i] = 255 * (a * 0.55 + b * 0.3 + c * 0.15);
      dati[i + 1] = 255 * (c * 0.6 + d * 0.4);
      dati[i + 2] = 255 * (d * 0.6 + fine() * 0.4);
      dati[i + 3] = 255 * fine();
    }
  }
  const t = new DataTexture(dati, n, n, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

const f = (v) => Number(v).toFixed(4);

// Ombra ambientale calcolata dalla forma della casa: interni, gronda, terreno, portico.
export const GLSL_OMBRA = /* glsl */ `
uniform float uT;
uniform float uSera;
uniform float uAoDiretto;
float yFalda(float z) { return ${f(COLMO)} - ${f(PENDENZA)} * abs(z); }

float gDentro = 0.0; // 1 quando il punto è chiuso tra i muri
float ombraCasa(vec3 p, vec3 n) {
  vec2 q = abs(p.xz) - vec2(${f(MX)}, ${f(MZ)});
  float dentro = max(-max(q.x, q.y), 0.0);
  float fuori = length(max(q, 0.0));
  float muriT = smoothstep(0.05, 0.5, uT), muriP = smoothstep(0.45, 0.95, uT), tetto = smoothstep(1.2, 1.75, uT);
  float muri = p.y < 3.2 ? muriT : muriP;
  float coperto = p.y < 6.1 ? 1.0 : tetto * step(p.y, yFalda(p.z) + 0.02);
  float ao = 1.0 - coperto * mix(0.62, 0.84, muri) * smoothstep(0.0, mix(2.6, 1.2, muri), dentro - 0.02);
  gDentro = coperto * muri * smoothstep(0.05, 0.3, dentro);
  // sotto il tetto, all'esterno
  float sotto = yFalda(p.z) - p.y;
  ao *= 1.0 - tetto * 0.42 * step(-0.05, sotto) * exp(-max(sotto, 0.0) * 1.9) * step(dentro, 0.6);
  // vicino a terra
  float verticale = 1.0 - abs(n.y);
  ao *= 1.0 - 0.34 * verticale * exp(-max(p.y, 0.0) * 1.5);
  // facce rivolte in basso
  ao *= 1.0 - 0.42 * max(-n.y, 0.0);
  // sotto il portico
  float portico = smoothstep(3.45, 3.75, uT);
  float sp = smoothstep(${f(PORTICO.x1 + 0.9)}, ${f(PORTICO.x1 - 0.7)}, p.x) * step(0.0, p.z - ${f(MZ - 0.25)}) * smoothstep(3.95, 3.6, p.y + (p.z - ${f(MZ)}) * ${f(PORTICO.pendenza)});
  float prof = 1.0 - clamp((p.z - ${f(MZ)}) / ${f(PORTICO.fondo)}, 0.0, 1.0);
  ao *= 1.0 - portico * sp * (0.25 + 0.4 * prof);
  return clamp(ao, 0.035, 1.0);
}

// Luce calda della sera sotto il portico: la falda la ferma, il fianco aperto la lascia uscire.
vec3 lucePortico(vec3 p, vec3 n) {
  vec3 fonte = vec3(-0.15, 2.95, ${f(MZ + 0.55)});
  vec3 l = fonte - p;
  float d2 = dot(l, l);
  float davanti = smoothstep(${f(MZ - 0.32)}, ${f(MZ - 0.1)}, p.z);
  float lato = p.x > ${f(PORTICO.x1)} ? (${f(PORTICO.x1)} - fonte.x) / (p.x - fonte.x) : (p.x < ${f(PORTICO.x0)} ? (${f(PORTICO.x0)} - fonte.x) / (p.x - fonte.x) : 1.0);
  vec3 c = mix(fonte, p, lato);
  float sottoFalda = smoothstep(0.1, -0.12, c.y - (${f(PORTICO.altoMuro + 0.05)} - (c.z - ${f(MZ)}) * ${f(PORTICO.pendenza)}));
  return vec3(1.0, 0.58, 0.27) * (3.0 * uSera * davanti * sottoFalda * max(dot(n, normalize(l)), 0.0) / (0.4 + d2));
}
`;

const PARS_VERTICE = /* glsl */ `
attribute vec4 aTempo;
attribute vec3 aDa;
attribute vec3 aPerno;
attribute vec3 aGiro;
attribute vec4 aMat;
#ifdef SMUSSO
attribute vec3 aSm;
uniform float uSmusso;
#endif
uniform float uT;
varying vec3 vFin;
varying vec3 vNFin;
varying vec3 vLoc;
varying vec3 vMez;
varying vec4 vMat;

mat3 ruota(vec3 r) {
  float a = length(r);
  if (a < 1e-4) return mat3(1.0);
  vec3 k = r / a;
  float c = cos(a), s = sin(a), t = 1.0 - c;
  return mat3(
    t * k.x * k.x + c, t * k.x * k.y + s * k.z, t * k.x * k.z - s * k.y,
    t * k.x * k.y - s * k.z, t * k.y * k.y + c, t * k.y * k.z + s * k.x,
    t * k.x * k.z + s * k.y, t * k.y * k.z - s * k.x, t * k.z * k.z + c);
}
`;

const MONTAGGIO = /* glsl */ `
  vec3 cx = instanceMatrix[0].xyz, cy = instanceMatrix[1].xyz, cz = instanceMatrix[2].xyz;
  vec3 sc = vec3(length(cx), length(cy), length(cz));
  vec3 pl = position;
  #ifdef SMUSSO
  pl += aSm * min(uSmusso, 0.28 * min(sc.x, min(sc.y, sc.z))) / sc;
  #endif
  vec4 fin4 = instanceMatrix * vec4(pl, 1.0);
  float kIn = clamp((uT - aTempo.x) / aTempo.y, 0.0, 1.0);
  // durata d'uscita negativa: il pezzo non esce, ma ruota aprendosi in un secondo momento (persiane)
  float apre = step(aTempo.w, 0.0);
  // durata d'uscita oltre 10: il pezzo non rimpicciolisce, scivola dentro quello sotto (ponteggio)
  float tele = step(10.0, aTempo.w);
  float kOut = (1.0 - apre) * clamp((uT - aTempo.z) / max(aTempo.w - 10.0 * tele, 1e-4), 0.0, 1.0);
  float kApre = smoothstep(0.0, 1.0, (uT - aTempo.z) / max(-aTempo.w, 1e-4));
  float eIn = 1.0 - pow(1.0 - kIn, 3.0);
  float manca = max(1.0 - eIn, kOut * kOut * (3.0 - 2.0 * kOut));
  float quanto = mix(smoothstep(0.0, 0.3, kIn) * (1.0 - smoothstep(0.45, 1.0, kOut)), step(1e-5, kIn) * step(kOut, 0.99999), tele);
  mat3 giro = ruota(aGiro * mix(manca, 1.0 - kApre, apre));
  vec3 pw = mix(mix(aPerno, instanceMatrix[3].xyz, apre), fin4.xyz, quanto);
  pw = aPerno + giro * (pw - aPerno) + aDa * manca;
  vec4 mondo = vec4(pw, 1.0);
`;

const PARS_FRAMMENTO = /* glsl */ `
uniform sampler2D uRumore;
varying vec3 vFin;
varying vec3 vNFin;
varying vec3 vLoc;
varying vec3 vMez;
varying vec4 vMat;
float gAo = 1.0;
vec2 piana(vec3 p, vec3 n) {
  vec3 a = abs(n);
  return a.y > 0.72 ? p.xz : (a.x > a.z ? p.zy : p.xy);
}
`;

const COLORE = /* glsl */ `
  float tipo = floor(vMat.x + 0.5);
  float seme = vMat.w;
  vec2 pu = piana(vFin, normalize(vNFin));
  vec3 g1 = texture2D(uRumore, pu * 0.13 + seme * 0.37).rgb;
  vec3 g2 = texture2D(uRumore, pu * 0.71 + 0.31).rgb;
  float ruv = vMat.y;
  if (tipo == 1.0) {
    // cemento: chiazze larghe, righe dei casseri, punti fini
    float macchia = g1.r * 0.75 + g2.r * 0.35;
    float riga = abs(fract(pu.y * 2.5 + 0.02) - 0.5);
    float w = fwidth(pu.y * 2.5);
    riga = (1.0 - smoothstep(0.0, 0.035 + w, 0.5 - riga)) * (0.035 / (0.035 + w));
    diffuseColor.rgb *= 0.74 + 0.46 * macchia;
    diffuseColor.rgb *= 1.0 - 0.16 * riga * step(abs(vNFin.y), 0.5);
    diffuseColor.rgb *= 0.95 + 0.1 * g2.b;
  } else if (tipo == 2.0) {
    // laterizio: giunto scuro sul bordo del blocco e grana
    vec3 d = vMez - abs(vLoc);
    vec3 an = abs(normalize(vNFin));
    float bordo = an.y > 0.7 ? min(d.x, d.z) : (an.x > 0.7 ? min(d.y, vMez.x > vMez.z ? d.x : d.z) : min(d.x, d.y));
    bordo = min(min(d.x > 0.002 ? d.x : 9.0, d.y > 0.002 ? d.y : 9.0), d.z > 0.002 ? d.z : 9.0);
    float w = fwidth(bordo) * 0.9;
    float giunto = (1.0 - smoothstep(0.0, 0.014 + w, bordo)) * (0.014 / (0.014 + w * 0.55));
    diffuseColor.rgb *= 0.8 + 0.42 * g2.g;
    diffuseColor.rgb *= 1.0 - 0.52 * giunto;
  } else if (tipo == 3.0) {
    // legno: venature lungo il pezzo
    vec3 m = vMez;
    float lungo = m.x > m.y ? (m.x > m.z ? vLoc.x : vLoc.z) : (m.y > m.z ? vLoc.y : vLoc.z);
    float trav = m.x > m.y ? (m.x > m.z ? vLoc.z + vLoc.y : vLoc.x + vLoc.y) : (m.y > m.z ? vLoc.x + vLoc.z : vLoc.x + vLoc.y);
    vec3 v1 = texture2D(uRumore, vec2(lungo * 0.12 + seme, trav * 2.4 + seme * 3.0)).rgb;
    diffuseColor.rgb *= 0.78 + 0.34 * v1.g + 0.12 * v1.r;
  } else if (tipo == 4.0) {
    // coppo: più scuro verso il basso, macchie del cotto
    diffuseColor.rgb *= 0.84 + 0.28 * g2.g + 0.08 * g1.r;
    diffuseColor.rgb *= 1.0 - 0.22 * smoothstep(0.1, 0.5, vLoc.z / max(vMez.z * 2.0, 0.001));
  } else if (tipo == 5.0) {
    diffuseColor.rgb *= 0.93 + 0.1 * g1.r + 0.05 * g2.b;
  } else if (tipo == 6.0) {
    diffuseColor.rgb *= 0.7 + 0.6 * g2.g;
  } else if (tipo == 7.0) {
    diffuseColor.rgb = vec3(0.012, 0.016, 0.024);
  } else {
    diffuseColor.rgb *= 0.95 + 0.1 * g2.g;
  }
  gAo = ombraCasa(vFin, normalize(vNFin));
`;

// Il controluce non ha ombre proprie: dove la casa lo copre si spegne, altrimenti passerebbe attraverso i muri.
export const GLSL_LUCI = ShaderChunk.lights_fragment_begin.replace(
  /(vDirectionalShadowCoord\[ i \] \) : 1\.0;\s*)#endif/, '$1#else\n\t\tdirectLight.color *= gAo * (1.0 - gDentro);\n\t\t#endif');

// Dove la luce arriva poco è quella già rimbalzata sui materiali della casa: più calda.
export const GLSL_AO = /* glsl */ `
  reflectedLight.indirectDiffuse *= gAo * mix(vec3(1.5, 1.12, 0.82), vec3(1.0), smoothstep(0.1, 0.8, gAo));
  reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.84, 0.68) * gDentro * (0.035 + 0.13 * gAo);
  reflectedLight.indirectSpecular *= gAo;
  reflectedLight.directDiffuse *= mix(1.0, gAo, 0.35 * uAoDiretto);
  reflectedLight.directSpecular *= mix(1.0, gAo, 0.6);
`;

function applica(shader, opzioni) {
  Object.assign(shader.uniforms, {
    uT: comuni.uT, uRumore: comuni.uRumore, uSera: comuni.uSera, uSmusso: comuni.uSmusso, uAoDiretto: comuni.uAoDiretto,
  });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${PARS_VERTICE}`)
    .replace('#include <beginnormal_vertex>', MONTAGGIO)
    .replace('#include <defaultnormal_vertex>', /* glsl */ `
      vec3 nF = normalize(cx / sc.x * normal.x + cy / sc.y * normal.y + cz / sc.z * normal.z);
      vec3 transformedNormal = (viewMatrix * vec4(giro * nF, 0.0)).xyz;
      vFin = fin4.xyz;
      vNFin = nF;
      vLoc = pl * sc;
      vMez = sc * 0.5;
      vMat = aMat;
    `)
    .replace('#include <begin_vertex>', 'vec3 transformed = pl;')
    .replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * mondo;\ngl_Position = projectionMatrix * mvPosition;')
    .replace('#include <worldpos_vertex>', 'vec4 worldPosition = mondo;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${GLSL_OMBRA}\n${PARS_FRAMMENTO}`)
    .replace('#include <color_fragment>', `#include <color_fragment>\n${opzioni.taglio ?? ''}\n${COLORE}`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = ruv;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.z;')
    .replace('#include <emissivemap_fragment>', /* glsl */ `
      totalEmissiveRadiance += diffuseColor.rgb * lucePortico(vFin, normalize(vNFin));
      if (tipo == 7.0) {
        // vetro: riflesso del cielo e, di sera, luce calda dall'interno
        vec3 vis = normalize(vViewPosition);
        float fr = 0.05 + 0.75 * pow(1.0 - saturate(dot(vis, normal)), 4.0);
        vec3 rf = inverseTransformDirection(reflect(-vis, normal), viewMatrix);
        vec3 fuori = mix(vec3(0.10, 0.11, 0.13), vec3(0.42, 0.52, 0.72), smoothstep(-0.1, 0.7, rf.y + 0.25 * g1.r));
        fuori *= mix(1.0, 0.25, uSera);
        totalEmissiveRadiance += fuori * (0.22 + fr) * gAo;
        float acceso = seme > 0.5 ? smoothstep(seme, seme + 0.1, uT) : 0.0;
        float h = clamp(vLoc.y / max(vMez.y, 0.01) * 0.5 + 0.5, 0.0, 1.0);
        vec3 calda = mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.70, 0.36), smoothstep(0.0, 0.9, h));
        totalEmissiveRadiance += calda * acceso * (0.55 + 0.75 * h) * (0.9 + 0.2 * g2.g);
      }`)
    .replace('#include <lights_fragment_begin>', GLSL_LUCI)
    .replace('#include <aomap_fragment>', GLSL_AO);
}

// Taglio obliquo dei mattoni del timpano sotto la falda, con il foro tondo.
const TAGLIO_TIMPANO = /* glsl */ `
  if (vFin.y > yFalda(vFin.z) - 0.015) discard;
  if (distance(vec2(vFin.z, vFin.y), vec2(0.0, ${f(OCCHIO.v)})) < ${f(OCCHIO.r)}) discard;
`;

export function materialePezzi({ smusso = false, timpano = false, doppio = false } = {}) {
  const m = new MeshStandardMaterial({ color: 0xffffff, side: doppio ? DoubleSide : FrontSide });
  m.defines = { ...m.defines, ...(smusso ? { SMUSSO: '' } : {}) };
  m.onBeforeCompile = (s) => applica(s, { taglio: timpano ? TAGLIO_TIMPANO : '' });
  m.customProgramCacheKey = () => `pezzi-${smusso}-${timpano}-${doppio}`;
  return m;
}

export function profonditaPezzi({ smusso = false, doppio = false } = {}) {
  const m = new MeshDepthMaterial({ side: doppio ? DoubleSide : FrontSide });
  m.defines = { ...m.defines, ...(smusso ? { SMUSSO: '' } : {}) };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uT: comuni.uT, uSmusso: comuni.uSmusso });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PARS_VERTICE}`)
      .replace('#include <begin_vertex>', `${MONTAGGIO}\nvec3 transformed = pl;`)
      .replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * mondo;\ngl_Position = projectionMatrix * mvPosition;');
  };
  m.customProgramCacheKey = () => `prof-${smusso}-${doppio}`;
  return m;
}
