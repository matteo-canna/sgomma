// Un pianeta modellato in Blender: terreno con il suo rilievo, alberi, tronchi, strada, cascate e nuvole. I file stanno in src/pianeti/<id>/, solo json e webp perché le app installate rifiutano i .glb: vedi docs/progetto.md.
import * as THREE from 'three';

import { isFar, openWorld } from './game/ricca/scarica.js';

export const hasModel = (id) => isFar(`pianeta-${id}`); // si scarica dal sito, come le mappe: scripts/lontani.mjs

const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), shorts = (s) => new Int16Array(bytes(s).buffer);
const lin = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2), SUN = new THREE.Color('#fff0d8'), V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Le liste sono scritte una coordinata alla volta (così si comprimono meglio) e i triangoli come differenze. */
function unpack({ s = 1, v, c, u, i }, flat = false) {
  const q = shorts(v), n = q.length / 3, pos = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let k = 0; k < n * 3; k++) pos[(k % n) * 3 + Math.floor(k / n)] = q[k] / 32767 * s;
  const d = shorts(i), ix = new Uint32Array(d.length); for (let k = 0, sum = 0; k < d.length; k++) ix[k] = sum += d[k];
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  if (c) { const b = bytes(c), col = new Float32Array(n * 3), mark = new Float32Array(n); for (let k = 0; k < n; k++) { for (let j = 0; j < 3; j++) col[k * 3 + j] = lin[b[k + j * n]]; mark[k] = b[k + 3 * n]; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('mark', new THREE.BufferAttribute(mark, 1)); }
  if (u) { const b = bytes(u), uv = new Float32Array(n * 2); for (let k = 0; k < n; k++) { uv[k * 2] = b[k] / 255; uv[k * 2 + 1] = b[k + n] / 255; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  const out = flat ? g.toNonIndexed() : g; out.computeVertexNormals(); return out;
}
const picture = (data, name) => new Promise((ok, no) => { const i = new Image(), url = URL.createObjectURL(new Blob([data], { type: 'image/webp' })), end = (f) => () => { URL.revokeObjectURL(url); f(); }; i.onload = end(() => ok(i)); i.onerror = end(() => no(new Error(name))); i.src = url; });
/** Il rilievo è un'immagine in grigio: qui torna numeri, addolciti perché 256 grigi non facciano gradini. */
function relief(img, [lo, hi], wrap) {
  const w = img.width, h = img.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const p = x.getImageData(0, 0, w, h).data; let a = new Float32Array(w * h), b = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = lo + p[i * 4] / 255 * (hi - lo);
  const at = (i) => (wrap ? (i + w) % w : Math.min(w - 1, Math.max(0, i)));
  for (let pass = 0; pass < 2; pass++) { for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) b[y * w + i] = (a[y * w + at(i - 1)] + a[y * w + i] * 2 + a[y * w + at(i + 1)]) / 4; for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) a[y * w + i] = (b[Math.max(0, y - 1) * w + i] + b[y * w + i] * 2 + b[Math.min(h - 1, y + 1) * w + i]) / 4; }
  return (u, v) => { u = u * w - 0.5; v = v * h - 0.5; const i = Math.floor(u), j = Math.min(h - 2, Math.max(0, Math.floor(v))), f = u - i, g = Math.min(1, Math.max(0, v - j)), i0 = at(i), i1 = at(i + 1); return (a[j * w + i0] * (1 - f) + a[j * w + i1] * f) * (1 - g) + (a[(j + 1) * w + i0] * (1 - f) + a[(j + 1) * w + i1] * f) * g; };
}

/** Luce del giorno, notte e aria azzurra sul bordo: uguali per tutto quello che sta sul pianeta. */
const AIR = 'uniform vec3 uSun;varying vec3 vOff;', DUSK = `{vec3 D=normalize(vOff);float day=dot(D,uSun),lit=smoothstep(-.16,.3,day);vec3 low=mix(vec3(1.25,.72,.5),vec3(1.),smoothstep(-.05,.42,day));
  outgoingLight=outgoingLight*mix(vec3(.05,.075,.13),low,lit);float rim=pow(1.-clamp(D.z,0.,1.),4.);outgoingLight+=RIMC*rim*(smoothstep(-.35,.6,day)*.4+.02);}`;
export function dress(mat, uni, { head = '', vhead = '', vert = '', map = '', end = '', edge = 'vec3(.2,.42,.8)' } = {}) { // `edge`: il colore dell'aria sul bordo
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 uMid;varying vec3 vOff;${vhead}`).replace('#include <project_vertex>', `#include <project_vertex>\nvOff=mvPosition.xyz-uMid;${vert}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${AIR}${head}`).replace('#include <opaque_fragment>', `${end}${DUSK.replace('RIMC', edge)}\n#include <opaque_fragment>`); if (map) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', map);
  }; mat.customProgramCacheKey = () => vhead + vert + map + end + head + edge; return mat;
}

/** Carica il pianeta. `fine`: tutto il dettaglio (Mac); altrimenti metà bosco e un terreno più semplice (telefono). */
export async function loadModel(id, gl, { fine = true } = {}) {
  const all = await openWorld(`pianeta-${id}`), d = JSON.parse(new TextDecoder().decode(all['pianeta.json'])), spots = [d.mappa, ...(d.altre ?? [])], names = spots.map((_, i) => (i ? [`mappa-${i + 1}`, `rilievo-${i + 1}`] : ['mappa', 'rilievo-mappa'])), [land, high, ...pics] = await Promise.all(['terra', 'rilievo', ...names.flat()].map((n) => picture(all[`${n}.webp`], n)));
  const body = new THREE.Group(), clouds = new THREE.Group(), uni = { uSun: { value: V(0, 0, 1) }, uMid: { value: V(0, 0, 0) }, uT: { value: 0 } }, trees = [];
  const tex = (img, repeat) => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
  // Ogni mappa sta su un quadrato teso sulla sfera: B il suo centro, E e N l'est e il nord. `mappa` è la prima, `altre` quelle venute dopo, che le stanno sopra dove si toccano.
  const zones = spots.map(([lat, lon, span], i) => { const la = lat * Math.PI / 180, lo = lon * Math.PI / 180, B = V(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)), E = V(Math.cos(lo), 0, -Math.sin(lo)), N = B.clone().cross(E); Object.assign(uni, { [`uNear${i}`]: { value: tex(pics[i * 2]) }, [`uB${i}`]: { value: B }, [`uE${i}`]: { value: E }, [`uN${i}`]: { value: N } }); return { B, E, N, span, end: Math.cos(span * 0.97), close: relief(pics[i * 2 + 1], d.alto, false) }; }), over = [...zones].reverse();
  uni.uLand = { value: tex(land, true) }; const far = relief(high, d.alto, true), ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const height = (x, y, z) => {
    let h = 0, left = 1; for (const { B, E, N, span, end, close } of over) { const c = Math.min(1, x * B.x + y * B.y + z * B.z); if (c <= end) continue; const r = Math.acos(c), w = 1 - ease(span * 0.84, span * 0.97, r), a = x * E.x + y * E.y + z * E.z, b = x * N.x + y * N.y + z * N.z, q = r / Math.max(1e-6, Math.hypot(a, b)) / span; h += left * w * close(0.5 + a * q / 2, 0.5 - b * q / 2); left *= 1 - w; if (left <= 0) return h; }
    return h + left * far(Math.atan2(x, z) / (2 * Math.PI) + 0.5, 0.5 - Math.asin(y) / Math.PI);
  };

  // Terreno: un cubo gonfiato a sfera, con i punti più fitti intorno alle mappe (se sono più d'una, attorno al punto in mezzo).
  { const B = zones.reduce((s, q) => s.add(q.B), V(0, 0, 0)).normalize(), E = V(B.z, 0, -B.x).normalize(), N = B.clone().cross(E); const n = fine ? 150 : 72, side = n + 1, pos = new Float32Array(6 * side * side * 3), nor = new Float32Array(pos.length), ix = new Uint32Array(6 * n * n * 6), p = V(), q = V(), t = V(), u = V(), w = V(), a = V(), b = V(), e = 0.0045; let k = 0, m = 0;
    for (let f = 0; f < 6; f++) { const s = f % 2 ? -1 : 1, base = k; w.copy([B, E, N][f >> 1]).multiplyScalar(s); t.copy([E, N, B][f >> 1]); u.copy(w).cross(t);
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) {
        p.copy(w).addScaledVector(t, Math.tan((i / n - 0.5) * Math.PI / 2)).addScaledVector(u, Math.tan((j / n - 0.5) * Math.PI / 2)).normalize();
        const c = Math.min(1, Math.max(-1, p.dot(B))), r0 = Math.acos(c), r1 = r0 - 0.42 * Math.sin(r0), sn = Math.sin(r0); if (sn > 1e-5) p.addScaledVector(B, -c).multiplyScalar(Math.sin(r1) / sn).addScaledVector(B, Math.cos(r1)).normalize();
        const h = height(p.x, p.y, p.z); a.set(-p.z, 0.02, p.x + 1e-4).cross(p).normalize(); b.copy(p).cross(a); q.copy(p).addScaledVector(a, e).normalize(); const ha = (height(q.x, q.y, q.z) - h) / e; q.copy(p).addScaledVector(b, e).normalize(); const hb = (height(q.x, q.y, q.z) - h) / e;
        q.copy(p).addScaledVector(a, -ha).addScaledVector(b, -hb).normalize().toArray(nor, k * 3); p.multiplyScalar(1 + h).toArray(pos, k * 3);
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = base + j * side + i; ix.set([o, o + 1, o + side + 1, o, o + side + 1, o + side], m); m += 6; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    const skin = `uniform sampler2D uLand;${zones.map((_, i) => `uniform sampler2D uNear${i};uniform vec3 uB${i},uE${i},uN${i};`).join('')}uniform float uT;varying vec3 vP;
      vec3 skin(vec3 p){float x=atan(p.x,p.z)*.15915494+.5,x2=fract(x+.5)-.5;x=fwidth(x)<=fwidth(x2)+1e-5?x:x2;vec3 a=texture2D(uLand,vec2(x,asin(clamp(p.y,-1.,1.))*.31830989+.5)).rgb;float r;vec2 c;
      ${zones.map(({ span }, i) => `r=acos(clamp(dot(p,uB${i}),-1.,1.));c=vec2(dot(p,uE${i}),dot(p,uN${i}));c*=r/max(length(c),1e-5);a=mix(texture2D(uNear${i},.5+c/${(2 * span).toFixed(4)}).rgb,a,smoothstep(${(span * 0.84).toFixed(4)},${(span * 0.97).toFixed(4)},r));`).join('\n      ')}return a;}`;
    const paint = { vhead: 'varying vec3 vP;', vert: 'vP=position;', head: skin, map: 'diffuseColor.rgb=skin(normalize(vP));' };
    const ground = new THREE.Mesh(g, dress(new THREE.MeshLambertMaterial(), uni, paint)); ground.receiveShadow = ground.castShadow = true; body.add(ground);
    const sea = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 72), dress(new THREE.MeshLambertMaterial(), uni, { ...paint, end: `{vec3 n=normalize(vOff),w=normalize(vP)*70.;n=normalize(n+.03*vec3(sin(w.x+uT*1.1+sin(w.y*1.7)),sin(w.y*1.3-uT*.9+sin(w.z*1.4)),0.));vec3 R=reflect(-uSun,n);outgoingLight+=vec3(1.,.9,.74)*(pow(max(R.z,0.),38.)*.5+pow(max(R.z,0.),260.)*.8);}` })); sea.receiveShadow = true; body.add(sea); }

  // Alberi, chiome, montagne, funghi e nuvole: un modello solo per tipo, ripetuto.
  const leafy = `if(vMark>.99){vec3 c=floor(vLeaf*190.);float h=fract(sin(dot(c,vec3(12.98,78.23,37.72)))*43758.5);outgoingLight*=.8+.42*h;}`, up = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Quaternion(), S = V(), O = V(), col = new THREE.Color();
  const wood = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }), own = dress(m, uni, { vhead: 'attribute float mark;varying float vMark;varying vec3 vLeaf;', vert: `vMark=mark>254.5?1.:mark>253.5?.6:mark>252.5?.4:0.;vec4 lp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nlp=instanceMatrix*lp;\n#endif\nvLeaf=lp.xyz;`, head: 'varying float vMark;varying vec3 vLeaf;', end: `${leafy}if(vMark>.35&&vMark<.45)outgoingLight+=diffuseColor.rgb*.16;` }), was = own.onBeforeCompile; own.onBeforeCompile = (s) => { was(s); s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor=vec4(color,1.);\n#ifdef USE_INSTANCING_COLOR\nif(mark>253.5)vColor.rgb*=instanceColor;\n#endif'); }; return own; }, bark = wood();
  for (const [kind, packed] of Object.entries(d.posti)) {
    const r = shorts(packed), n = r.length / 9, g = unpack(d.modelli[kind], kind === 'monte'), sky = [], floor = []; for (let i = 0; i < n; i++) (Math.hypot(r[i], r[i + n], r[i + 2 * n]) / 32767 * 1.7 > 1.1 && kind === 'nube' ? sky : floor).push(i);
    for (const list of [floor, sky]) { if (!list.length) continue; const wild = kind in { tondo: 1, nuvola: 1, ombrello: 1, alto: 1 }, m = new THREE.InstancedMesh(g, bark, list.length);
      list.forEach((i, k) => { const at = (j) => r[i + j * n] / 32767; O.set(at(0), at(1), at(2)).multiplyScalar(1.7); Q.setFromUnitVectors(up, S.copy(O).normalize()); Y.setFromAxisAngle(up, at(3) * 2 * Math.PI); m.setMatrixAt(k, M.compose(O, Q.multiply(Y), S.set(at(4) / 2, at(5) / 2, at(4) / 2))); m.setColorAt(k, col.setRGB(lin[r[i + 6 * n]], lin[r[i + 7 * n]], lin[r[i + 8 * n]])); });
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (list === sky) { m.receiveShadow = false; clouds.add(m); } else body.add(m); if (wild) { trees.push(m); if (!fine) m.count = Math.ceil(list.length * 0.55); } }
  }
  const solid = wood(); solid.side = THREE.DoubleSide; const fixed = new THREE.Mesh(unpack(d.fissi), solid); fixed.castShadow = fixed.receiveShadow = true; body.add(fixed);
  // Cascate: strisce chiare che scendono.
  const falls = new THREE.Mesh(unpack(d.cascate), dress(new THREE.MeshLambertMaterial({ color: '#9fdcec', side: THREE.DoubleSide }), uni, { vhead: 'varying vec2 vF;', vert: 'vF=uv;', head: 'varying vec2 vF;uniform float uT;', end: 'float st=sin(vF.x*22.+sin(vF.x*9.)*2.)*.5+.5,mv=sin((vF.y*1.6+uT*.4+st*.6)*6.283)*.5+.5;outgoingLight=mix(outgoingLight,vec3(.86,.95,1.)*(.12+.88*smoothstep(-.1,.3,dot(normalize(vOff),uSun))),max(.18+.5*st*(.45+.55*mv),smoothstep(.22,.0,vF.y)));' })); body.add(falls);
  // Lanterne: si accendono quando la loro parte di pianeta va in ombra.
  const lamp = shorts(d.luci), ln = lamp.length / 3, lp = new Float32Array(ln * 3); for (let i = 0; i < ln * 3; i++) lp[(i % ln) * 3 + Math.floor(i / ln)] = lamp[i] / 32767 * 1.7; const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); const size = { value: 1 };
  const lamps = new THREE.Points(lg, new THREE.ShaderMaterial({ uniforms: { uSun: uni.uSun, uMid: uni.uMid, size }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform vec3 uSun,uMid;uniform float size;varying float a;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 d=normalize(p.xyz-uMid);a=1.-smoothstep(-.12,.24,dot(d,uSun));gl_Position=projectionMatrix*p;gl_PointSize=size*(.4+.6*a);}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float g=exp(-d*d*5.)*.55+exp(-d*d*42.);gl_FragColor=vec4(vec3(1.,.66,.28)*g*a*(1.-smoothstep(.8,1.,d)),1.);}' })); lamps.frustumCulled = false; body.add(lamps); body.add(clouds);
  return { body, /** `r`: raggio in punti, `k`: pixel per punto. */ update(t, sun, mid, r, k) { uni.uT.value = t; uni.uSun.value.copy(sun); uni.uMid.value.copy(mid); clouds.rotation.y = -t * 0.008; size.value = Math.min(90, r * k * 0.055); }, /** Metà alberi, per i computer lenti. */ thin() { for (const m of trees) m.count = Math.ceil(m.count / 2); } };
}
export const DAYLIGHT = SUN;
