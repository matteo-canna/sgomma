// I pianeti delle corse vere. Il pianeta Formula: un mondo di terra rossa, con canyon e altipiani, e sopra cinque autodromi veri visti dall'alto: prato, asfalto, cordoli, vie di fuga, tribune, box, torri faro.
// Quando si sceglie una pista il pianeta gira e porta davanti il suo autodromo. Attorno, un anello che è una pista, con le monoposto che ci corrono sopra. Tutto calcolato qui: nessun file da scaricare.
// Il pianeta Moto è suo fratello: colline verdi e oceano, tre circuiti, e un anello che sale e scende come un ottovolante, con le moto piegate all'interno.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js';
import SHAPES from './contenuti/tracciati.json' with { type: 'json' };
import SCUDERIE from './contenuti/scuderie.json' with { type: 'json' };
import SQUADRE from './contenuti/squadre.json' with { type: 'json' };
import { dress } from './pianeta-modello.js';

/** Il globo è un poco più piccolo degli altri, così l'anello ci sta. Anello: da dove a dove (in raggi del globo), quanto è inclinato, a che angolo sta il traguardo. */
export const FIT = 0.86, AIR = [1, 0.42, 0.26];
const RING = { from: 1.24, to: 1.48, tilt: 0.34, roll: -0.26, start: 0.86 }, CARS = 22;
/** I cinque posti degli autodromi [latitudine, longitudine] e le piste che ci stanno all'inizio. */
export const SPOTS = [[4, 0], [-6, 72], [6, 144], [-4, 216], [5, 288]], FIRST = ['monza', 'suzuka', 'interlagos', 'silverstone', 'spa'];
/** Gradi per ogni unità del disegno; raggio dell'altopiano in gradi; quota dell'altopiano; larghezza della strada in unità del disegno. */
const SIZE = 0.6, PARK = 34, TOP = 0.05, ROAD = 3.5;
const EDGE = 'vec3(.75,.2,.1)', R = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), dir = (lat, lon) => V(Math.cos(lat * R) * Math.sin(lon * R), Math.sin(lat * R), Math.cos(lat * R) * Math.cos(lon * R));
const mix = (a, b, k) => a + (b - a) * k, ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

/** Che cosa cambia da un pianeta all'altro: i posti dei circuiti, chi ci sta all'inizio, le squadre, l'anello (`onda`: quante salite e quanto alte), l'aria, il terreno. I colori del terreno sono lineari. */
const TEMI = {
  formula: { spots: SPOTS, first: FIRST, squadre: SCUDERIE, tilt: RING.tilt, roll: RING.roll, onda: [0, 0], air: AIR, edge: EDGE, nubi: 13, cordolo: 'vec3(.8,.015,.03)', bordo: 'vec3(.75,.02,.035)',
    mappa: `{float flat_=dot(normalize(vP),normalize(vN)),wall=smoothstep(.95,.8,flat_),n=nn(vP*9.)*.6+nn(vP*24.)*.4,s=vH*62.+nn(vP*5.)*1.5,sw=fwidth(s*.5),band=mix(smoothstep(.2,.8,abs(fract(s*.5)-.5)*2.),.5,smoothstep(.25,.7,sw));vec3 low=vec3(.17,.012,.016),mid=vec3(.46,.035,.03),top=vec3(.62,.052,.034);
        vec3 c=mix(low,mid,smoothstep(-.06,-.005,vH));c=mix(c,top,smoothstep(.02,.1,vH));c*=.74+n*.52;c=mix(c,mix(vec3(.25,.014,.018),vec3(.62,.09,.045),band),wall*.8);diffuseColor.rgb=c;}` },
  // Mare sotto quota zero, spiaggia chiara, colline a campi: verde, grano, vigne; sulle cime roccia, e scogliere dove il terreno strapiomba.
  moto: { spots: [[5, 0], [-5, 120], [7, 240]], first: ['mugello', 'phillipisland', 'portimao'], squadre: SQUADRE, tilt: 0.42, roll: 0.3, onda: [4, 0.05], air: [0.36, 0.72, 1], edge: 'vec3(.1,.42,.75)', nubi: 17, cordolo: 'vec3(.02,.16,.55)', bordo: 'vec3(.9,.45,.02)', mare: true,
    mappa: `{float flat_=dot(normalize(vP),normalize(vN)),wall=smoothstep(.95,.78,flat_),n=nn(vP*9.)*.6+nn(vP*24.)*.4,f=nn(vP*17.+nn(vP*5.)*2.),r=nn(vP*70.);
        vec3 mare=mix(vec3(.004,.05,.17),vec3(.012,.24,.34),smoothstep(-.05,-.012,vH)),riva=vec3(.62,.47,.24),verde=mix(vec3(.075,.21,.035),vec3(.16,.33,.05),n),grano=vec3(.5,.36,.09),bosco=vec3(.03,.11,.025),roccia=vec3(.36,.27,.18);
        vec3 c=mix(verde,grano,smoothstep(.58,.66,f)*.75);c=mix(c,bosco,smoothstep(.4,.32,f)*.8);c*=.8+r*.4;c=mix(riva,c,smoothstep(.0015,.008,vH));c=mix(c,roccia*(.75+r*.5),max(wall*.85,smoothstep(.09,.13,vH)));
        float onda=smoothstep(-.012,-.001,vH)*(.5+.5*sin(vH*1900.+nn(vP*30.)*6.));mare=mix(mare,vec3(.7,.86,.9),onda*.55*smoothstep(-.009,-.002,vH));c=mix(mare,c,step(.0,vH));diffuseColor.rgb=c;}` },
};
/** Luce comune: sole, ombra morbida, riflessi da studio fotografico (due pannelli luminosi) come sulla vernice di una macchina. */
const LIGHT = `uniform vec3 sun; uniform float t;
  vec3 studio(vec3 n, float gloss){ vec3 r=reflect(vec3(0.,0.,-1.),n); float a=smoothstep(.34,.4,r.y)*smoothstep(.72,.6,r.y)*smoothstep(.75,.3,abs(r.x+.25)),b=smoothstep(.05,.09,r.x)*smoothstep(.2,.14,r.x)*smoothstep(.9,.4,abs(r.y))*.35,f=pow(1.-max(n.z,0.),4.); return vec3(1.,.97,.95)*(a*.55+b)*gloss*(.35+.65*f)+vec3(1.,.62,.5)*f*gloss*.5; }
  float hot(vec3 n,float p){ return pow(max(dot(n,normalize(sun+vec3(0.,0.,1.))),0.),p); }`;
const OUT = (c) => `gl_FragColor=vec4(pow(max(${c},0.),vec3(1./2.1)),1.);`;

/** Una monoposto minuscola: avanti = +z, lunga circa uno. `paint` dice dove va il colore della scuderia. */
function toy() {
  const part = (g, paint, c, x, y, z) => { g = g.toNonIndexed(); g.translate(x, y, z); g.deleteAttribute('uv'); const n = g.attributes.position.count, k = new Float32Array(n * 4); for (let i = 0; i < n; i++) k.set([...c, paint], i * 4); g.setAttribute('tone', new THREE.BufferAttribute(k, 4)); return g; }, D = [0.03, 0.032, 0.04], box = (w, h, l) => new THREE.BoxGeometry(w, h, l), nose = new THREE.CylinderGeometry(0.03, 0.095, 0.5, 6).rotateX(Math.PI / 2), wheel = () => new THREE.CylinderGeometry(0.105, 0.105, 0.1, 12).rotateZ(Math.PI / 2);
  return mergeGeometries([part(nose, 1, D, 0, 0.12, 0.27), part(box(0.17, 0.12, 0.4), 1, D, 0, 0.12, -0.12), part(box(0.42, 0.08, 0.3), 1, D, 0, 0.09, -0.1), part(box(0.09, 0.16, 0.26), 1, D, 0, 0.22, -0.2), part(new THREE.SphereGeometry(0.055, 8, 6), 0, [0.9, 0.9, 0.9], 0, 0.22, -0.02), part(box(0.5, 0.025, 0.12), 1, D, 0, 0.05, 0.5), part(box(0.4, 0.05, 0.1), 1, D, 0, 0.3, -0.47), part(box(0.02, 0.16, 0.14), 1, D, 0.2, 0.25, -0.47), part(box(0.02, 0.16, 0.14), 1, D, -0.2, 0.25, -0.47), ...[[0.21, 0.3], [-0.21, 0.3], [0.21, -0.34], [-0.21, -0.34]].map(([x, z]) => part(wheel(), 0, D, x, 0.105, z))]);
}

/** Una moto minuscola, già col suo pilota accucciato: avanti = +z, lunga circa uno. */
function motina() {
  const D = [0.03, 0.032, 0.04], part = (g, paint, c, x, y, z) => { g = g.index ? g.toNonIndexed() : g; g.translate(x, y, z); g.deleteAttribute('uv'); const n = g.attributes.position.count, k = new Float32Array(n * 4); for (let i = 0; i < n; i++) k.set([...c, paint], i * 4); g.setAttribute('tone', new THREE.BufferAttribute(k, 4)); return g; }, box = (w, h, l, rx = 0) => new THREE.BoxGeometry(w, h, l).rotateX(rx), ruota = () => new THREE.CylinderGeometry(0.165, 0.165, 0.09, 14).rotateZ(Math.PI / 2);
  return mergeGeometries([part(ruota(), 0, D, 0, 0.165, 0.36), part(ruota(), 0, D, 0, 0.165, -0.36), part(box(0.13, 0.24, 0.42, 0.12), 1, D, 0, 0.3, 0.04), part(new THREE.ConeGeometry(0.115, 0.3, 8).rotateX(Math.PI / 2 - 0.25), 1, D, 0, 0.45, 0.33), part(box(0.11, 0.08, 0.36, 0.22), 1, D, 0, 0.47, -0.34), part(box(0.07, 0.07, 0.3, -0.2), 0, [0.5, 0.5, 0.52], 0.1, 0.22, -0.28), part(box(0.17, 0.16, 0.34, -0.42), 0, [0.86, 0.86, 0.86], 0, 0.58, -0.06), part(box(0.27, 0.07, 0.2), 0, [0.86, 0.86, 0.86], 0, 0.5, 0.16), part(box(0.25, 0.1, 0.24, 0.5), 0, [0.86, 0.86, 0.86], 0, 0.42, -0.14), part(new THREE.SphereGeometry(0.1, 10, 8), 1, D, 0, 0.71, 0.12)]);
}

/** Dal disegno piatto di un autodromo alla sfera: x verso est, z verso sud, in unità del disegno; `h` in raggi sopra l'altopiano. Il centro sta in cima, in +Y. */
const onto = (x, z, h = 0, out = V(0, 0, 0)) => out.set(x * SIZE * R, 1, z * SIZE * R).normalize().multiplyScalar(1 + TOP + h);

/** La terra da sola: altipiani a gradini, canyon, pietraie. */
function relief() {
  const noise = new ImprovedNoise(), f = (p, s, o) => noise.noise(p.x * s + o, p.y * s + o * 1.7, p.z * s - o) * 1.6, fbm = (p, s, o) => f(p, s, o) + f(p, s * 2.1, o + 5) * 0.5 + f(p, s * 4.3, o + 11) * 0.25;
  return (p) => { const n = f(p, 2.3, 3.7) + f(p, 5.2, 8.7) * 0.38, w = f(p, 10, 31) * 0.035, step = ease(-0.08, 0.0, n + w) * 0.03 + ease(0.26, 0.33, n + w) * 0.036 + ease(0.62, 0.69, n + w) * 0.04, cut = 1 - Math.abs(fbm(p, 1.7, 21.3)), canyon = ease(0.88, 0.96, cut) * 0.05; return step - canyon - 0.01 + f(p, 12, 7) * 0.0035 + f(p, 30, 2) * 0.0012; };
}
/** Il giro di una pista come punti [x, z], tutti alla stessa distanza. */
const lapOf = (id, n) => { const s = SHAPES[id], v = []; for (let i = 0; i < s.length; i += 2) v.push(V(s[i], 0, s[i + 1])); return new THREE.CatmullRomCurve3(v, true).getSpacedPoints(n).slice(0, n).map((p) => [p.x, p.z]); };
const within = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [d, e] = pts[j]; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };

/** Il disegno di un autodromo visto dall'alto, su una tela: prato rasato a strisce, ghiaia nelle curve, asfalto coi cordoli. */
function drawPark(id, size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), span = Math.tan(PARK * R) / (SIZE * R), k = size / 2 / span, rnd = dice(id.length * 977 + id.charCodeAt(0) * 31 + id.charCodeAt(1)), pts = lapOf(id, 420);
  const N = pts.length, at = (i) => pts[((i % N) + N) % N], turn = pts.map((_, i) => { const a = at(i - 5), b = at(i), d = at(i + 5), u = Math.atan2(b[1] - a[1], b[0] - a[0]), w = Math.atan2(d[1] - b[1], d[0] - b[0]); return Math.atan2(Math.sin(w - u), Math.cos(w - u)); }), side = (i) => { const a = at(i - 2), b = at(i + 2), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const line = (from = 0, to = N) => { x.beginPath(); for (let i = from; i <= to; i++) { const [a, b] = at(i); i === from ? x.moveTo(a, b) : x.lineTo(a, b); } if (to - from >= N) x.closePath(); };
  x.translate(size / 2, size / 2); x.scale(k, k); x.lineJoin = x.lineCap = 'round';
  // Il parco: verde dentro al circuito e attorno, che sfuma nella terra rossa.
  x.save(); x.shadowColor = '#4f8f3a'; x.shadowBlur = 6 * k; x.strokeStyle = '#5a9a42'; x.lineWidth = 15; line(); x.stroke(); x.stroke(); x.restore(); x.fillStyle = '#5a9a42'; line(); x.fill(); x.lineWidth = 14; x.strokeStyle = '#5a9a42'; x.stroke();
  x.save(); x.globalCompositeOperation = 'source-atop'; x.rotate(0.5); for (let i = -30; i < 30; i++) if (i % 2) { x.fillStyle = 'rgb(255 255 160/.13)'; x.fillRect(-span * 1.5, i * 3.2, span * 3, 3.2); } x.rotate(-0.5); for (let i = 0; i < 260; i++) { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * span; x.fillStyle = rnd() > 0.5 ? 'rgb(30 74 30/.16)' : 'rgb(190 210 90/.14)'; x.beginPath(); x.ellipse(Math.cos(a) * q, Math.sin(a) * q, 1 + rnd() * 5, 1 + rnd() * 3, rnd() * 3, 0, 7); x.fill(); } x.restore();
  // Ghiaia e vie di fuga: all'esterno di ogni curva vera.
  for (let i = 0; i < N; i += 2) if (Math.abs(turn[i]) > 0.2) { const [nx, ny] = side(i), out = -Math.sign(turn[i]), [a, b] = at(i); x.fillStyle = '#d9c08c'; x.beginPath(); x.arc(a + nx * out * 4.4, b + ny * out * 4.4, 2.3, 0, 7); x.fill(); }
  for (let i = 0; i < N; i += 2) if (Math.abs(turn[i]) > 0.2) { const [nx, ny] = side(i), out = -Math.sign(turn[i]), [a, b] = at(i); x.fillStyle = 'rgb(160 128 80/.35)'; for (let j = 0; j < 3; j++) x.fillRect(a + nx * out * (3.4 + rnd() * 3) + rnd() - 0.5, b + ny * out * (3.4 + rnd() * 3) + rnd() - 0.5, 0.28, 0.28); }
  // Cordoli rossi e bianchi nelle curve, asfalto, righe, traiettoria gommata.
  x.lineCap = 'butt'; x.strokeStyle = '#f4f2ec'; x.lineWidth = ROAD + 0.55; line(); x.stroke();
  for (let i = 0; i < N; i++) if (Math.abs(turn[i]) > 0.1) { x.strokeStyle = Math.floor(i / 2) % 2 ? '#e01f2c' : '#ffffff'; x.lineWidth = ROAD + 1.7; line(i, i + 1); x.stroke(); }
  x.strokeStyle = '#3a3d45'; x.lineWidth = ROAD; line(); x.stroke(); x.strokeStyle = 'rgb(20 21 26/.4)'; x.lineWidth = 1.1; line(); x.stroke(); x.strokeStyle = 'rgb(255 255 255/.6)'; x.lineWidth = 0.16; x.setLineDash([1.4, 2]); line(); x.stroke(); x.setLineDash([]);
  { const [a, b] = at(0), [nx, ny] = side(0); x.save(); x.translate(a, b); x.rotate(Math.atan2(ny, nx)); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { x.fillStyle = (i + j) % 2 ? '#101216' : '#ffffff'; x.fillRect(-ROAD / 2 + i * ROAD / 8, -0.65 + j * 0.44, ROAD / 8, 0.44); } x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, pts, turn, side, span, rnd };
}
/** Un pezzo di modello colorato vertice per vertice. */
const tinted = (g, color) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, box = (w, h, d, x, y, z, c) => tinted(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
/** I modelli, in unità del disegno: davanti = +z, piedi a zero. */
const MODELS = {
  tribuna() { const rnd = dice(5), list = [], crowd = ['#ffffff', '#e0222e', '#ffd21f', '#2f7bff', '#ff8a1f', '#f4f2ec']; for (let i = 0; i < 5; i++) { list.push(box(8, 0.6, 0.7, 0, 0.3 + i * 0.45, -i * 0.7, i % 2 ? '#c9ced8' : '#aab1bd')); for (let j = 0; j < 14; j++) if (rnd() > 0.12) list.push(box(0.34, 0.42, 0.3, -3.6 + j * 0.555, 0.8 + i * 0.45, -i * 0.7, crowd[Math.floor(rnd() * 6)])); } list.push(box(8.4, 0.2, 3.6, 0, 4.1, -1.7, '#f6f7fa'), box(8.4, 0.34, 0.2, 0, 4.0, 0.1, '#e0222e')); for (const s of [-1, 0, 1]) list.push(box(0.2, 4, 0.2, s * 3.9, 2, -3.2, '#7d8590')); return mergeGeometries(list); },
  box() { const list = [box(20, 1.9, 2.6, 0, 0.95, 0, '#f2f4f7'), box(20.4, 0.3, 3.1, 0, 2.0, 0.2, '#e0222e'), box(12, 1.2, 1.9, 0, 2.7, -0.2, '#dfe5ec'), box(12, 0.5, 0.1, 0, 2.75, 0.78, '#27405e'), box(2.2, 3.4, 2, 8.4, 3, -0.2, '#f2f4f7'), box(2.3, 0.7, 2.1, 8.4, 3.9, -0.2, '#27405e')]; for (let i = 0; i < 11; i++) list.push(box(1.2, 1.25, 0.1, -9 + i * 1.75, 0.64, 1.31, '#1b1e25')); return mergeGeometries(list); },
  faro() { return mergeGeometries([box(0.28, 8, 0.28, 0, 4, 0, '#9aa2ae'), box(2.3, 1.2, 0.3, 0, 8.3, 0, '#dfe5ec')]); },
  luce() { return mergeGeometries([box(2, 0.9, 0.12, 0, 8.3, 0.24, '#fff3c4')]); },
  portale() { const list = [box(0.45, 3.8, 0.45, -ROAD * 0.75, 1.9, 0, '#e8ebf0'), box(0.45, 3.8, 0.45, ROAD * 0.75, 1.9, 0, '#e8ebf0'), box(ROAD * 1.7, 1.1, 0.5, 0, 3.8, 0, '#16181d')]; for (let i = 0; i < 6; i++) list.push(box(0.5, 0.5, 0.06, -1.6 + i * 0.64, 3.8, 0.29, i % 2 ? '#ffffff' : '#e0222e')); return mergeGeometries(list); },
  pino() { return mergeGeometries([tinted(new THREE.CylinderGeometry(0.16, 0.2, 0.8, 5).translate(0, 0.4, 0), '#6b4a30'), tinted(new THREE.ConeGeometry(1.05, 2, 7).translate(0, 1.6, 0), '#ffffff'), tinted(new THREE.ConeGeometry(0.78, 1.7, 7).translate(0, 2.7, 0), '#ffffff')]); },
  tondo() { return mergeGeometries([tinted(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 5).translate(0, 0.45, 0), '#6b4a30'), tinted(new THREE.IcosahedronGeometry(1.15, 1).translate(0, 1.8, 0), '#ffffff')]); },
  nube() { return mergeGeometries([[0, 0, 0, 1], [1.05, -0.12, 0.1, 0.72], [-1, -0.1, -0.05, 0.78], [0.35, 0.45, -0.2, 0.7], [1.8, -0.25, 0, 0.42]].map(([x, y, z, r]) => tinted(new THREE.IcosahedronGeometry(r, 2).translate(x, y, z), '#ffffff'))); },
};

/** `gl`: chi disegna. Restituisce { body, extra, update, pick, thin }: `body` gira col pianeta, `extra` (l'anello) resta inclinato. */
export function makeFormula(gl, { fine, light, tema = 'formula' }) {
  const TEMA = TEMI[tema], { spots: SPOTS, first: FIRST, edge: EDGE, onda: [ONDE, ALTA] } = TEMA, sale = (g) => Math.sin(g * ONDE) * ALTA, ondula = (geo) => { if (!ONDE) return geo; const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + sale(Math.atan2(p.getX(i), p.getZ(i)))); geo.computeVertexNormals(); return geo; };
  const uni = { uSun: { value: light }, uMid: { value: V(0, 0, 0) }, uT: { value: 0 }, sun: { value: light }, t: { value: 0 }, tilt: { value: V(0, 1, 0) }, center: { value: V(0, 0, 0) }, big: { value: 1 } }, body = new THREE.Group(), extra = new THREE.Group(), spots = SPOTS.map(([a, o]) => dir(a, o)), trees = [], clouds = new THREE.Group();
  // L'ombra dell'anello su tutto ciò che sta a terra: si calcola, non si disegna.
  const RINGED = `{vec3 qq=vOff/big;float td=-dot(qq,tilt)/(dot(uSun,tilt)+1e-4);float dd=length(qq+uSun*td);outgoingLight*=1.-.45*step(0.,td)*smoothstep(${RING.from - 0.03},${RING.from + 0.03},dd)*smoothstep(${RING.to + 0.03},${RING.to - 0.03},dd);}`, skin = (m, more = {}) => dress(m, uni, { ...more, edge: EDGE, head: `uniform vec3 tilt;uniform float big;${more.head ?? ''}`, end: `${more.end ?? ''}${RINGED}` });
  // La terra rossa. Attorno a ogni circuito il terreno si spiana e resta un altopiano della sua stessa forma: `level` lo rifà quando su un posto cambia la pista.
  let level = () => {};
  { const w = fine ? 340 : 180, h = fine ? 190 : 100, g = new THREE.SphereGeometry(1, w, h), p = g.attributes.position, high = relief(), q = V(0, 0, 0), wild = new Float32Array(p.count), k = new Float32Array(p.count), rest = new Float32Array(p.array.length); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i).normalize(); q.toArray(rest, i * 3); k[i] = wild[i] = high(q); }
    g.setAttribute('high', new THREE.BufferAttribute(k, 1)); const zone = SPOTS.map(([lat, lon], n) => { const c = spots[n], e = V(Math.cos(lon * R), 0, -Math.sin(lon * R)), u = V(0, 0, 0).crossVectors(c, e), list = []; for (let i = 0; i < p.count; i++) { q.fromArray(rest, i * 3); const d = q.dot(c); if (d > Math.cos(PARK * R + 0.12)) list.push(i, q.dot(e) / d / (SIZE * R), -q.dot(u) / d / (SIZE * R)); } return list; });
    level = (n, id) => { const pts = lapOf(id, 130), z = zone[n]; for (let j = 0; j < z.length; j += 3) { const i = z[j], x = z[j + 1], y = z[j + 2]; let d = 1e9; for (const [a, b] of pts) d = Math.min(d, (a - x) ** 2 + (b - y) ** 2); d = Math.sqrt(d); const on = d < 9 || within(pts, x, y) ? 1 : ease(12.5, 9, d), low = ease(24, 12, d) * (1 - on); k[i] = mix(mix(wild[i], Math.min(wild[i], 0.006), low * 0.75), TOP - 0.002, on); } settle(); };
    const settle = () => { for (let i = 0; i < p.count; i++) { const a = 1 + (TEMA.mare ? Math.max(k[i], 0) : k[i]); p.setXYZ(i, rest[i * 3] * a, rest[i * 3 + 1] * a, rest[i * 3 + 2] * a); } p.needsUpdate = g.attributes.high.needsUpdate = true; g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j <= h; j++) { const a = j * (w + 1), b = a + w; q.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, q.x, q.y, q.z); n.setXYZ(b, q.x, q.y, q.z); } }; // in fondo, la cucitura della sfera
    const m = new THREE.Mesh(g, skin(new THREE.MeshLambertMaterial(), { vhead: 'attribute float high;varying float vH;varying vec3 vP,vN;', vert: 'vH=high;vP=position;vN=normal;', head: `varying float vH;varying vec3 vP,vN;float hh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`,
      // Piani di sabbia rossa, pareti a strati, fondo dei canyon scuro. I colori sono lineari.
      map: TEMA.mappa })); m.castShadow = m.receiveShadow = true; body.add(m); }

  // Gli autodromi: un tappeto disegnato e gli edifici attorno. Si costruiscono quando servono e si tengono da parte.
  const parts = {}, piece = (n) => parts[n] ??= MODELS[n](), solid = skin(new THREE.MeshLambertMaterial({ vertexColors: true })), bulbs = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1bf').multiplyScalar(1.5) }), built = new Map();
  const carpet = (() => { const rings = fine ? 26 : 16, seg = fine ? 72 : 48, span = Math.tan(PARK * R) / (SIZE * R), pos = [], uv = [], ix = [], q = V(0, 0, 0); for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, r = i / rings * span, x = Math.cos(a) * r, z = Math.sin(a) * r; onto(x, z, 0.0012, q); pos.push(q.x, q.y, q.z); uv.push(0.5 + x / span / 2, 0.5 - z / span / 2); } for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
  const M = new THREE.Matrix4(), X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), O = V(0, 0, 0), T = V(0, 0, 0), tone = new THREE.Color(), U = SIZE * R; // `U`: raggi per unità del disegno
  function build(id) {
    if (built.has(id)) return built.get(id);
    const g = new THREE.Group(), { t, pts, turn, side, span, rnd } = drawPark(id, fine ? 1024 : 768), N = pts.length, floor = new THREE.Mesh(carpet, skin(new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))); floor.receiveShadow = true; floor.renderOrder = 1; g.add(floor);
    const clear = (x, z, skip = -99, near = 18) => { let d = 1e9; for (let i = 0; i < N; i += 2) { const gap = Math.min(Math.abs(i - skip), N - Math.abs(i - skip)); if (skip >= 0 && gap < near) continue; d = Math.min(d, Math.hypot(pts[i][0] - x, pts[i][1] - z)); } return d; }, taken = [], free = (x, z, r) => taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > q + r), lists = {};
    /** Mette un modello in (x, z), rivolto verso (fx, fz). */
    const put = (name, x, z, fx, fz, s = 1, c = null) => { onto(x, z, 0, O); Y.copy(O).normalize(); onto(x + fx, z + fz, 0, T); Z.copy(T).sub(O).normalize(); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); (lists[name] ??= []).push([new THREE.Matrix4().makeBasis(X, Y, Z).scale(T.set(U * s, U * s, U * s)).setPosition(O), c]); };
    { // il rettilineo del via: box da una parte, tribuna grande dall'altra, portale di traverso
      const [a, b] = pts[0], [nx, ny] = side(0), k = clear(a + nx * 6, b + ny * 6, 0, 40) > clear(a - nx * 6, b - ny * 6, 0, 40) ? 1 : -1, d = pts[4], l = Math.hypot(d[0] - a, d[1] - b); put('portale', a, b, (d[0] - a) / l, (d[1] - b) / l); put('box', a + nx * k * 5.2, b + ny * k * 5.2, -nx * k, -ny * k, 0.92); taken.push([a + nx * k * 5.2, b + ny * k * 5.2, 9]);
    }
    // Tribune: dove la strada è dritta, dalla parte libera.
    for (let i = 14, n = 0; i < N && n < 9; i += 7) { const [a, b] = pts[i], [nx, ny] = side(i); if (Math.abs(turn[i]) > 0.09) continue; for (const k of [1, -1]) { const x = a + nx * k * 4.6, z = b + ny * k * 4.6; if (Math.hypot(x, z) > span * 0.9 || clear(x + nx * k * 2, z + ny * k * 2, i, 16) < 6 || !free(x, z, 6)) continue; put('tribuna', x, z, -nx * k, -ny * k, 0.95); taken.push([x, z, 5]); n++; break; } }
    for (let i = 20; i < N; i += 30) { const [a, b] = pts[i], [nx, ny] = side(i); for (const k of [1, -1]) { const x = a + nx * k * 3.9, z = b + ny * k * 3.9; if (clear(x, z, i, 8) < 3.4 || !free(x, z, 1.5)) continue; put('faro', x, z, -nx * k, -ny * k); put('luce', x, z, -nx * k, -ny * k); taken.push([x, z, 1]); break; } }
    const GREEN = ['#2f7a3a', '#3c8a3e', '#266a38', '#4f9a44']; for (let i = 0, n = 0; i < 1500 && n < (fine ? 190 : 100); i++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()) * span * 0.93, x = Math.cos(a) * q, z = Math.sin(a) * q, d = clear(x, z); if (d < 4.6 || d > 13 || !free(x, z, 1.4)) continue; const u = rnd() * 6.28; put(rnd() > 0.45 ? 'pino' : 'tondo', x, z, Math.cos(u), Math.sin(u), 0.85 + rnd() * 0.75, GREEN[Math.floor(rnd() * 4)]); n++; }
    for (const [name, list] of Object.entries(lists)) { const m = new THREE.InstancedMesh(piece(name), name === 'luce' ? bulbs : solid, list.length); list.forEach(([w, c], i) => { m.setMatrixAt(i, w); if (c) m.setColorAt(i, tone.set(c)); }); m.castShadow = name !== 'luce'; m.receiveShadow = name !== 'luce'; m.frustumCulled = false; if (name === 'pino' || name === 'tondo') trees.push(m); g.add(m); }
    // Due vetture seguono la stessa polilinea usata per disegnare la loro pista.
    if (fine && tema==='formula') {
      const road = pts.map(([a,b])=>onto(a,b,.002,V(0,0,0)));
      const pair = [0xffc900,0xf54732].map(color=>{
        const m = new THREE.Mesh(mini,new THREE.MeshLambertMaterial({color}));
        m.scale.setScalar(.046); g.add(m); return m;
      });
      g.userData.giro = time => pair.forEach((m,j)=>{
        const lap = time*(.052+j*.004)+j*.34, d = (lap-Math.floor(lap))*N, a = Math.floor(d)%N;
        m.position.lerpVectors(road[a],road[(a+1)%N],d-a);
        Y.copy(m.position).normalize(); Z.copy(road[(a+2)%N]).sub(m.position).normalize();
        X.crossVectors(Y,Z).normalize(); Z.crossVectors(X,Y); m.quaternion.setFromRotationMatrix(M.makeBasis(X,Y,Z));
      });
    }
    built.set(id, g); return g;
  }
  const slots = SPOTS.map(([lat, lon], i) => { const c = spots[i], e = V(Math.cos(lon * R), 0, -Math.sin(lon * R)), g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.makeBasis(e, c, V(0, 0, 0).crossVectors(e, c)); body.add(g); return { g, id: null }; }), fill = (i, id) => { const s = slots[i]; if (s.id === id) return; s.g.clear(); s.id = id; s.g.add(build(id)); level(i, id); };
  const mini = toy();
  FIRST.forEach((id, i) => fill(i, id));
  // Nuvole basse, piccole e bianche, come su Pianeta Terra.
  { const rnd = dice(77), m = new THREE.InstancedMesh(piece('nube'), dress(new THREE.MeshLambertMaterial({ vertexColors: true }), uni, { edge: EDGE }), fine ? TEMA.nubi : 8); for (let i = 0; i < m.count; i++) { const s = SPOTS[i % SPOTS.length], p = dir((i % 2 ? 1 : -1) * (30 + rnd() * 26), s[1] + 36 + (rnd() - 0.5) * 60); Y.copy(p); X.set(-p.z, 0, p.x).normalize(); Z.crossVectors(X, Y); const k = 0.026 + rnd() * 0.022; m.setMatrixAt(i, M.makeBasis(X, Y, Z).scale(T.set(k, k * 0.8, k)).setPosition(p.multiplyScalar(1.13 + rnd() * 0.03))); } m.castShadow = true; m.frustumCulled = false; clouds.add(m); body.add(clouds); }

  // L'anello: asfalto, cordoli ai bordi, riga tratteggiata, traguardo.
  const ring = ondula(new THREE.RingGeometry(RING.from, RING.to, fine ? 220 : 130, 1).rotateX(-Math.PI / 2)), wall = ondula(new THREE.CylinderGeometry(RING.to, RING.to, 0.022, fine ? 220 : 130, 1, true)), under = ondula(new THREE.CylinderGeometry(RING.from, RING.from, 0.022, fine ? 160 : 100, 1, true)), SHADE = `float shade(vec3 w){vec3 q=(w-center)/big;float s=dot(q,sun);return s<0.?smoothstep(.93,1.03,length(q-sun*s)):1.;}`;
  const FLAT = 'varying vec3 p,n,w;void main(){p=position;n=normalize(normalMatrix*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
  extra.add(new THREE.Mesh(ring, new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, vertexShader: FLAT, fragmentShader: `varying vec3 p,n,w;uniform vec3 center;uniform float big;${LIGHT}${SHADE}
    void main(){float r=(length(p.xz)-${RING.from})/${(RING.to - RING.from).toFixed(3)},g=atan(p.x,p.z),a=abs(r-.5)*2.;vec3 N=normalize(n);if(N.z<0.)N=-N;float l=abs(dot(normalize(n),sun)),s=shade(w);
    vec3 c=vec3(.052,.055,.066)*(.9+.2*sin(r*60.));c=mix(c,vec3(.1,.1,.11),smoothstep(.5,.1,abs(r-.34)*6.)*.35);float K=step(.5,fract(g*14.));c=mix(c,vec3(.9),smoothstep(.79,.8,a)*(1.-step(.835,a)));c=mix(c,mix(vec3(.88),${TEMA.cordolo},K),step(.86,a));
    c=mix(c,vec3(.8),step(abs(r-.5),.012)*step(.5,fract(g*9.)));float z=step(abs(g-${RING.start}),.035);c=mix(c,vec3(step(.5,fract(floor(r*10.)*.5+floor((g-${RING.start}+.035)/.0175)*.5))),z*step(a,.78));
    vec3 o=c*(l*1.5*s+.05)+vec3(1.,.9,.8)*pow(max(dot(N,normalize(sun+vec3(0.,0.,1.))),0.),24.)*.12*s;${OUT('o')}}` })));
  for (const g of [wall, under]) extra.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, vertexShader: FLAT, fragmentShader: `varying vec3 p,n,w;uniform vec3 center;uniform float big;${LIGHT}${SHADE}void main(){float g=atan(p.x,p.z),k=floor(g*9.);vec3 c=mix(${TEMA.bordo},mix(vec3(.85),vec3(.03),step(.5,fract(k*.5))),step(.34,fract(k*.3333)));float l=max(dot(normalize(n)*sign(normalize(n).z),sun),0.);c=c*(l*1.2*shade(w)+.06);${OUT('c')}}` })));
  // Le monoposto e la loro scia di luce.
  const lit = { uniforms: uni, vertexShader: 'attribute vec4 tone;varying vec4 k;varying vec3 n,w,c;void main(){k=tone;c=instanceColor;mat4 M=modelMatrix*instanceMatrix;n=normalize(mat3(M)*normal);vec4 q=M*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: `varying vec4 k;varying vec3 n,w,c;uniform vec3 center;uniform float big;${LIGHT}${SHADE}void main(){vec3 N=normalize(n),b=mix(k.rgb,c,k.a);float s=shade(w);vec3 o=b*(max(dot(N,sun),0.)*1.6*s+.2)+hot(N,40.)*.6*s*k.a;${OUT('o')}}` };
  const cars = new THREE.InstancedMesh(tema === 'moto' ? motina() : toy(), new THREE.ShaderMaterial(lit), CARS), arc = 0.26, tail = new THREE.PlaneGeometry(1, 1, 1, 12).rotateX(-Math.PI / 2), tails = new THREE.InstancedMesh(tail, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 v;varying vec3 c;void main(){v=uv;c=instanceColor;float g=instanceMatrix[3].x-uv.y*${arc},r=instanceMatrix[3].z+(uv.x-.5)*.03;gl_Position=projectionMatrix*modelViewMatrix*vec4(sin(g)*r,.012+sin(g*${ONDE.toFixed(1)})*${ALTA.toFixed(3)},cos(g)*r,1.);}`, fragmentShader: 'varying vec2 v;varying vec3 c;void main(){float a=smoothstep(0.,.5,v.x)*smoothstep(1.,.5,v.x)*pow(1.-v.y,2.);gl_FragColor=vec4((c*1.3+vec3(.35))*a,1.);}' }), CARS);
  for (const m of [cars, tails]) { m.frustumCulled = false; for (let i = 0; i < CARS; i++) { const team = TEMA.squadre[i % TEMA.squadre.length]; tone.set(team.hud ?? team.c[0]); m.setColorAt(i, tone); } } extra.add(cars, tails);
  // L'arco del traguardo, col semaforo.
  const mid = (RING.from + RING.to) / 2, wide = RING.to - RING.from, gate = new THREE.Group(), post = (w, h, d, x, y, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); b.position.set(x, y, 0); gate.add(b); }; post(0.012, 0.12, 0.012, -wide * 0.55, 0.06, '#c9ced6'); post(0.012, 0.12, 0.012, wide * 0.55, 0.06, '#8b919b'); post(wide * 1.16, 0.034, 0.016, 0, 0.13, '#15171c'); const lamps = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.0105, 12), new THREE.MeshBasicMaterial({ color: '#ff2a1c' })); m.position.set((i - 2) * 0.034, 0.13, 0.009); gate.add(m); return m; }); gate.position.set(Math.sin(RING.start) * mid, sale(RING.start), Math.cos(RING.start) * mid); gate.rotation.y = RING.start - Math.PI / 2; extra.add(gate); // di traverso alla pista, col semaforo verso chi arriva
  extra.rotation.set(TEMA.tilt, 0, TEMA.roll, 'ZXY');
  // Piccoli gruppi di luci lungo le strade fuori dagli autodromi.
  if (fine && tema==='formula') {
    const rnd=dice(321), pos=[];
    for (let i=0;i<15;i++) {
      const lat=(i%2 ? 1 : -1)*(32+rnd()*17), lon=i*137;
      for(let j=0;j<24;j++) {
        const p=dir(lat+(j%4)*1.3+rnd()*.4,lon+Math.floor(j/4)*1.5+rnd()*.4).multiplyScalar(1+TOP+.006);
        pos.push(p.x,p.y,p.z);
      }
    }
    const dots=new THREE.BufferGeometry();
    dots.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    body.add(new THREE.Points(dots,new THREE.PointsMaterial({color:'#ffdf9a',size:1.55,sizeAttenuation:false})));
  }
  // Un aereo sorvola i cinque autodromi con le luci di navigazione accese.
  const volo = new THREE.Group(), aereo = new THREE.Group();
  volo.rotation.z = .66; body.add(volo); volo.add(aereo);
  const metal = new THREE.MeshLambertMaterial({color:0xf5faff});
  for (const [w,h,d,z] of [[.023,.024,.15,0],[.17,.008,.031,0],[.067,.008,.021,-.061],[.01,.04,.027,-.058]]) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),metal);
    part.position.z=z; aereo.add(part);
  }
  const luci = new THREE.MeshBasicMaterial({color:0xff5d27});
  for(const x of [-.085,.085]) { const lamp = new THREE.Mesh(new THREE.SphereGeometry(.006,5,4),luci); lamp.position.x=x; aereo.add(lamp); }
  const stella = new THREE.Mesh(new THREE.ConeGeometry(.004,.39,6),new THREE.MeshBasicMaterial({color:0xffefd4,transparent:true}));
  stella.rotation.z = -1.26; extra.add(stella);
  volo.visible = tema==='formula';
  const pose = new THREE.Object3D(); pose.rotation.order = 'YXZ'; const run = Array.from({ length: CARS }, (_, i) => ({ g: -(i / CARS) * 3.6 - 0.2 - ((i * 0.7548) % 1) * 0.12, v: 0.34 + ((i * 0.618) % 1) * 0.05, r: mid + (i % 2 ? 0.032 : -0.03) })), up = V(0, 1, 0); let front = 0;
  return {
    body, extra, fit: FIT, air: TEMA.air, places: Object.fromEntries(SPOTS.map((p, i) => [i, p])),
    /** Porta davanti l'autodromo di `id`: se è già su un posto si va lì, altrimenti nasce sul prossimo, che adesso è di lato. Restituisce [latitudine, longitudine]. */
    pick(id) { let i = slots.findIndex((s) => s.id === id); if (i < 0) { i = (front + 1) % SPOTS.length; fill(i, id); } front = i; return SPOTS[i]; },
    /** Il computer fatica: metà degli alberi. */ thin() { for (const m of trees) m.count = Math.ceil(m.instanceMatrix.count / 2); },
    update(t, at, r) {
      uni.t.value = uni.uT.value = t; uni.center.value.copy(at); uni.uMid.value.copy(at); uni.big.value = r; clouds.rotation.y = t * 0.012; extra.updateMatrixWorld(); uni.tilt.value.copy(up.set(0, 1, 0)).transformDirection(extra.matrixWorld);
      run.forEach((c, i) => { const g = c.g + t * c.v, s = 0.15; pose.position.set(Math.sin(g) * c.r, 0.004 + sale(g), Math.cos(g) * c.r); pose.rotation.set(ONDE ? -Math.atan(Math.cos(g * ONDE) * ONDE * ALTA / c.r) : 0, g + Math.PI / 2, tema === 'moto' ? -0.62 - Math.sin(t * 0.9 + i) * 0.16 : 0); pose.scale.setScalar(tema === 'moto' ? 0.17 : s); pose.updateMatrix(); cars.setMatrixAt(i, pose.matrix); pose.position.set(g - 0.03, 0, c.r); pose.rotation.set(0, 0, 0); pose.scale.setScalar(1); pose.updateMatrix(); tails.setMatrixAt(i, pose.matrix); }); cars.instanceMatrix.needsUpdate = tails.instanceMatrix.needsUpdate = true;
      const a = t*.21;
      aereo.position.set(1.18*Math.cos(a),0,1.18*Math.sin(a)); aereo.rotation.set(0,-a,-Math.PI/2,'YXZ');
      luci.color.set(Math.sin(t*7)>.3 ? 0xffefd7 : 0xe02315);
      const streak = (t%12)/1.6;
      stella.visible = tema==="formula" && streak<1;
      if (stella.visible) { stella.position.set(2.8-5.6*streak,1.85-streak,-.65); stella.material.opacity=Math.sin(streak*Math.PI); }
      for (const s of slots) s.g.children[0]?.userData.giro?.(t);
      const k = t % 7; lamps.forEach((m, i) => m.material.color.set(k > i * 0.7 && k < 4.6 ? '#ff2a1c' : '#3a0f0c'));
    },
  };
}
