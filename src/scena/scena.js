// Motore della scena: luci, inquadratura, disegno solo quando serve.

import {
  WebGLRenderer, Scene, PerspectiveCamera, DirectionalLight, HemisphereLight, Color, Vector3, Group,
  PCFShadowMap, NeutralToneMapping, SRGBColorSpace, WebGLRenderTarget, HalfFloatType, NearestFilter, ShaderMaterial,
  Mesh, BufferGeometry, BufferAttribute, OrthographicCamera, AdditiveBlending, CustomBlending, OneFactor, NoBlending,
} from 'three';
import { comuni, creaRumore, TIPO } from './materiale.js';
import { Kit } from './pezzi.js';
import { struttura, muri, tetto, serramenti, finiture, portico, COL } from './casa.js';
import { ponteggio } from './ponteggio.js';
import { cantiere } from './cantiere.js';
import { intonaco, terreno, giardino } from './involucro.js';
import { punto, FACCIATE, MX, MZ } from './misure.js';
import { Quaternion } from 'three';

const mix = (a, b, k) => a + (b - a) * k;
const liscio = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

export function creaScena(canvas, { ombre = 2048, campioni: totale = 48 } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  comuni.uRumore.value = creaRumore();

  const scena = new Scene();
  const gruppo = new Group();
  scena.add(gruppo);

  const kit = new Kit();
  struttura(kit);
  muri(kit);
  tetto(kit);
  const vetri = [];
  serramenti(kit, vetri);
  for (const v of vetri) {
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(v.f.n[0], v.f.n[1]));
    kit.metti('scatola', { pos: punto(v.f, (v.u0 + v.u1) / 2, (v.v0 + v.v1) / 2, v.fuori), dim: [v.u1 - v.u0, v.v1 - v.v0, 0.02], rot: q, col: '#ffffff', mat: [TIPO.vetro, 0.12, 0], t: v.t, da: v.da, seme: v.acceso });
  }
  finiture(kit);
  portico(kit);
  ponteggio(kit);
  cantiere(kit);
  giardino(kit);
  kit.costruisci(gruppo);
  intonaco(gruppo);
  terreno(gruppo);

  // Luce principale da sinistra in alto, cielo morbido, controluce freddo da dietro.
  const sole = new DirectionalLight('#fff0df', 3.3);
  sole.position.set(-8.5, 13, 11.5);
  sole.target.position.set(0, 2.6, 0.8);
  sole.castShadow = true;
  sole.shadow.mapSize.set(ombre, ombre);
  Object.assign(sole.shadow.camera, { left: -10.2, right: 10.2, top: 9.2, bottom: -8.2, near: 4, far: 36 });
  sole.shadow.bias = -0.0004;
  sole.shadow.normalBias = 0.035;
  sole.shadow.radius = 2.2;
  const cielo = new HemisphereLight('#d3dcee', '#a3968a', 1.75);
  const contro = new DirectionalLight('#9fb6e6', 1.1);
  contro.position.set(9, 7, -9);
  scena.add(sole, sole.target, cielo, contro);

  const posSole = sole.position.clone();
  const camera = new PerspectiveCamera(20, 1, 5, 90);
  const stato = { T: 0, az: 0.6, el: 0.2, rett: null, sera: 0 };
  let W = 1, H = 1;

  const cGiorno = new Color('#fff0df'), cSera = new Color('#ffd0a6');
  const iGiorno = new Color('#d3dcee'), iSera = new Color('#93a6dc');

  function luci(sera) {
    comuni.uSera.value = sera;
    sole.color.lerpColors(cGiorno, cSera, sera);
    sole.intensity = mix(3.3, 1.75, sera);
    cielo.color.lerpColors(iGiorno, iSera, sera);
    cielo.intensity = mix(1.75, 1.15, sera);
    contro.intensity = mix(1.0, 1.0, sera);
  }

  /* ---------- inquadratura ---------- */

  // Sagoma della casa: col ponteggio è più larga, a lavoro finito conta il portico.
  function sagoma(T) {
    const k = liscio(3.2, 3.6, T), pr = liscio(3.4, 3.7, T), su = liscio(0.62, 0.98, T);
    const bx = mix(5.3, 4.86, k), bz = mix(4.75, 4.4, k), sx = mix(5.3, 4.45, k), sz = mix(4.75, 3.85, k);
    const p = [];
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        p.push([a * sx, 0, b * sz], [a * bx, mix(7.0, 6.5, k), b * bz]);
      }
      p.push([a * 4.86, mix(7.0, 8.5, su), 0]);
    }
    p.push([2.75, mix(7.0, 9.05, su), -1.5], [2.0, mix(7.0, 9.05, su), -0.8]);
    const z = mix(4.75, 6.4, pr);
    p.push([-4.4, 0, z], [1.7, 0, z], [-4.4, mix(4, 3.1, pr), z], [1.7, mix(4, 3.1, pr), z]);
    return p;
  }

  const dir = new Vector3(), des = new Vector3(), su = new Vector3(), mira = new Vector3(0, 3.6, 0.6), t = new Vector3();

  function proietta(punti, d, F) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const px = [];
    for (const p of punti) {
      t.set(p[0], p[1], p[2]).sub(mira);
      const k = F / (d - t.dot(dir)), x = t.dot(des) * k, y = t.dot(su) * k;
      px.push([x, y]);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { x0, x1, y0, y1, px };
  }

  let ultima = null;
  function inquadra() {
    const { az, el, T } = stato;
    const r = stato.rett ?? { x: 0, y: 0, w: W, h: H };
    dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    des.set(Math.cos(az), 0, -Math.sin(az));
    su.crossVectors(dir, des);
    const F = H / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const punti = sagoma(T);
    // si riparte sempre dallo stesso punto: a parità di scorrimento l'inquadratura è identica, avanti e indietro
    let d = 34, b;
    for (let i = 0; i < 9; i++) {
      b = proietta(punti, d, F);
      d *= Math.max((b.x1 - b.x0) / r.w, (b.y1 - b.y0) / r.h);
      d = Math.min(400, Math.max(16, d));
    }
    b = proietta(punti, d, F);
    camera.position.copy(mira).addScaledVector(dir, d);
    camera.up.set(0, 1, 0);
    camera.lookAt(mira);
    camera.near = Math.max(1, d - 15);
    camera.far = d + 22;
    camera.aspect = W / H;
    const ax = r.ax ?? 0.5, ay = r.ay ?? 0.5;
    const largo = b.x1 - b.x0, alto = b.y1 - b.y0;
    const vx = r.x + (r.w - largo) * ax, vy = r.y + (r.h - alto) * ay;
    const ox = W / 2 + b.x0 - vx, oy = H / 2 - b.y1 - vy;
    camera.setViewOffset(W, H, ox, oy, W, H);
    ultima = { punti: b.px.map(([x, y]) => [W / 2 + x - ox, H / 2 - y - oy]), x: vx, y: vy, w: largo, h: alto };
  }

  function ridimensiona(w, h, dpr = window.devicePixelRatio || 1) {
    W = w; H = h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
  }

  // Ogni gruppo di pezzi si disegna solo quando può vedersi.
  function presenti(T) {
    for (const m of gruppo.children) {
      const { da, a, ombraDa } = m.userData;
      if (da !== undefined) m.visible = T >= da && T <= a;
      if (ombraDa !== undefined) m.castShadow = T >= ombraDa;
    }
  }

  let ombreT = null;
  function disegna() {
    comuni.uT.value = stato.T;
    presenti(stato.T);
    comuni.uAoDiretto.value = 1;
    luci(stato.sera);
    sole.position.copy(posSole);
    inquadra();
    if (ombreT !== stato.T) { renderer.shadowMap.needsUpdate = true; ombreT = stato.T; }
    renderer.render(scena, camera);
    fatti = -BASE;
  }

  /* ---------- rifinitura a scena ferma ----------
     Quando nulla si muove si sommano molti fotogrammi, ognuno con la luce in un punto diverso:
     metà sul sole (ombre sfumate), metà sulla volta del cielo (ombra ambientale vera).
     Il risultato entra in dissolvenza su quello di prima, così la luce si assesta senza scatti. */

  const tri = new BufferGeometry();
  tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const camPiatta = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const VS = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const matSomma = new ShaderMaterial({
    uniforms: { t: { value: null } }, vertexShader: VS, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main() { gl_FragColor = texture2D(t, vUv); }',
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor, depthTest: false, depthWrite: false, transparent: true,
  });
  const matMostra = new ShaderMaterial({
    uniforms: { t: { value: null }, n: { value: 1 }, b: { value: null }, nb: { value: 1 }, k: { value: 0 } }, vertexShader: VS,
    fragmentShader: /* glsl */ `
      uniform sampler2D t, b; uniform float n, nb, k; varying vec2 vUv;
      void main() {
        vec4 c = mix(texture2D(b, vUv) / nb, texture2D(t, vUv) / n, k);
        gl_FragColor = vec4(c.rgb / max(c.a, 1e-4), c.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb *= c.a;
      }`,
    blending: NoBlending, depthTest: false, depthWrite: false,
  });
  const quadro = new Mesh(tri, matSomma);
  quadro.frustumCulled = false;
  const scenaPiatta = new Scene();
  scenaPiatta.add(quadro);
  const BASE = 4; // fotogrammi di partenza: la luce in movimento, solo coi bordi puliti
  let rtCampione = null, rtSomma = null, rtBase = null, fatti = -BASE;

  function bersagli() {
    const w = renderer.domElement.width, h = renderer.domElement.height;
    if (rtCampione && rtCampione.width === w && rtCampione.height === h) return;
    rtCampione?.dispose(); rtSomma?.dispose(); rtBase?.dispose();
    const o = { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter };
    rtCampione = new WebGLRenderTarget(w, h, { ...o, depthBuffer: true });
    rtSomma = new WebGLRenderTarget(w, h, { ...o, depthBuffer: false });
    rtBase = new WebGLRenderTarget(w, h, { ...o, depthBuffer: false });
  }

  // Disegna la scena spostata di una frazione di pixel e la somma nel bersaglio.
  function somma(dove, i, pulisci) {
    const jx = ((i * 0.754877) % 1) - 0.5, jy = ((i * 0.569840) % 1) - 0.5;
    const v = camera.view, ox = v.offsetX, oy = v.offsetY, d = renderer.getPixelRatio();
    camera.setViewOffset(W, H, ox + jx / d, oy + jy / d, W, H);
    renderer.setRenderTarget(rtCampione);
    renderer.clear();
    renderer.render(scena, camera);
    camera.setViewOffset(W, H, ox, oy, W, H);
    renderer.setRenderTarget(dove);
    renderer.autoClear = pulisci;
    quadro.material = matSomma; matSomma.uniforms.t.value = rtCampione.texture;
    renderer.render(scenaPiatta, camPiatta);
    renderer.autoClear = true;
    renderer.setRenderTarget(null);
  }

  const asseA = new Vector3(), asseB = new Vector3(), dirS = new Vector3();
  function raffina() {
    if (fatti >= totale || totale < 2) return false;
    bersagli();
    luci(stato.sera);
    if (fatti < 0) {
      comuni.uAoDiretto.value = 1;
      somma(rtBase, fatti + BASE, fatti === -BASE);
      fatti++;
      return true;
    }
    const i = fatti, perCielo = i % 2 === 1, j = i >> 1, meta = totale / 2;
    comuni.uAoDiretto.value = 0;
    const oro = 2.399963, cSky = cielo.color.clone(), iSky = cielo.intensity, cSun = sole.color.clone(), iSun = sole.intensity;
    if (!perCielo) {
      // sole: disco luminoso di circa 5 gradi di raggio
      const r = Math.sqrt((j + 0.5) / meta) * 1.7, a = j * oro;
      dirS.copy(posSole).sub(sole.target.position).normalize();
      asseA.set(0, 1, 0).cross(dirS).normalize(); asseB.crossVectors(dirS, asseA);
      sole.position.copy(posSole).addScaledVector(asseA, Math.cos(a) * r).addScaledVector(asseB, Math.sin(a) * r);
      sole.intensity = iSun * 2;
    } else {
      // cielo: direzioni uniformi sulla semisfera
      const y = (((j * 0.618034) % 1) * 0.94 + 0.06), a = j * oro + 0.7, rr = Math.sqrt(1 - y * y), D = 19;
      sole.position.set(Math.cos(a) * rr * D, y * D, Math.sin(a) * rr * D).add(sole.target.position);
      sole.color.copy(cSky);
      sole.intensity = iSky * 2 * 2;
    }
    cielo.color.set(0x000000); // il cielo ora arriva dai campioni; resta il rimbalzo dal basso
    renderer.shadowMap.needsUpdate = true;
    somma(rtSomma, i, i === 0);
    cielo.color.copy(cSky); sole.color.copy(cSun); sole.intensity = iSun; sole.position.copy(posSole);
    ombreT = null;
    fatti++;
    if (fatti % 2 === 0 || fatti >= totale) {
      const u = matMostra.uniforms;
      quadro.material = matMostra;
      u.t.value = rtSomma.texture; u.n.value = fatti; u.b.value = rtBase.texture; u.nb.value = BASE; u.k.value = liscio(0, totale, fatti);
      renderer.render(scenaPiatta, camPiatta);
    }
    return true;
  }

  // Compila i materiali senza bloccare la pagina, poi disegna e cronometra un fotogramma di prova.
  async function prepara() {
    comuni.uT.value = stato.T;
    inquadra();
    await renderer.compileAsync(scena, camera);
    // un giro con tutto presente, così i dati sono già nella scheda grafica quando servono
    for (const m of gruppo.children) m.visible = true;
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scena, camera);
    ombreT = null;
    disegna();
    // quanto ci mette davvero un fotogramma: chi lo chiede decide se la scena è sostenibile
    const gl = renderer.getContext(), punto = new Uint8Array(4), aspetta = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, punto);
    aspetta();
    const t0 = performance.now();
    ombreT = null;
    disegna();
    aspetta();
    return performance.now() - t0;
  }

  return { renderer, scena, camera, stato, ridimensiona, disegna, raffina, prepara, sagoma: () => ultima, luci: { sole, cielo, contro } };
}
