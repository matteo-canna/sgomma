import * as THREE from 'three';
import { CHARS } from './characters.js';
import { newHeads } from '../contenuti/index.js';
import shapes from '../contenuti/garage-forme.json' with { type: 'json' };
import { stickerSvg } from '../garage.js';
import { GLUE } from './sim.js';
import { LUME, hook, makeFinish, std } from './ricca/base.js';
import { pixelRatio } from './quality.js';
import { dress, dressReady } from './ricca/kart.js';
import { DARK, VIEW, load, model, piece } from './ricca/modelli.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makeEffects } from './ricca/effetti.js';
import { buildWorld, makeSky } from './ricca/mondo.js';
import { atlasesOf } from './ricca/ricette.js';

const mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; };
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Monta un oggetto dalle forme semplici consegnate come dati. */
export function fromShapes(list, color) {
  const g = new THREE.Group(), deg = Math.PI / 180;
  const make = { sfera: (r) => new THREE.SphereGeometry(r, 18, 14), scatola: (w, h, d) => new THREE.BoxGeometry(w, h, d), cilindro: (a, b, h) => new THREE.CylinderGeometry(a, b, h, 16), cono: (r, h) => new THREE.ConeGeometry(r, h, 16), anello: (r, t) => new THREE.TorusGeometry(r, t, 8, 22) };
  for (const f of list) { const m = mesh(make[f.tipo](...f.misure), mat(f.colore === '#kart00' ? color : f.colore), ...f.posizione); if (f.rotazione) m.rotation.set(...f.rotazione.map((v) => v * deg)); g.add(m); }
  return g;
}

function animalHead(id) {
  if (newHeads[id]) return fromShapes(newHeads[id]);
  const g = new THREE.Group(), S = (r) => new THREE.SphereGeometry(r, 18, 14), black = mat('#16181d'), white = mat('#ffffff');
  const eye = (x, y, z, r = 0.09) => g.add(mesh(S(r), black, x, y, z), mesh(S(r), black, -x, y, z));
  const pair = (geo, m, x, y, z, f) => { for (const s of [1, -1]) { const o = mesh(geo, m, x * s, y, z); f?.(o, s); g.add(o); } };
  if (id === 'volpe') {
    const o = mat('#ff7a1f'); g.add(mesh(S(0.56), o));
    pair(new THREE.ConeGeometry(0.22, 0.55, 4), o, 0.34, 0.58, 0, (e, s) => { e.rotation.z = -0.25 * s; });
    const nose = mesh(new THREE.ConeGeometry(0.3, 0.6, 14), white, 0, -0.12, 0.6); nose.rotation.x = Math.PI / 2; g.add(nose, mesh(S(0.1), black, 0, -0.12, 0.9)); eye(0.22, 0.1, 0.5);
  } else if (id === 'orso') {
    const o = mat('#8a5636'); g.add(mesh(S(0.62), o)); pair(S(0.21), o, 0.46, 0.46, 0);
    const m = mesh(S(0.3), mat('#e6bd98'), 0, -0.14, 0.46); g.add(m, mesh(S(0.11), black, 0, -0.03, 0.76)); eye(0.24, 0.12, 0.55);
  } else if (id === 'rana') {
    const o = mat('#37b34a'), h = mesh(S(0.62), o); h.scale.set(1.1, 0.8, 1); g.add(h); pair(S(0.26), o, 0.33, 0.45, 0.1); pair(S(0.2), white, 0.33, 0.5, 0.2); eye(0.33, 0.52, 0.38, 0.1);
    const mouth = mesh(new THREE.TorusGeometry(0.34, 0.035, 6, 20, Math.PI), mat('#14521f'), 0, -0.02, 0.5); mouth.rotation.z = Math.PI; g.add(mouth);
  } else {
    g.add(mesh(S(0.58), mat('#26324d'))); pair(S(0.33), white, 0.19, 0, 0.32); eye(0.2, 0.08, 0.64);
    const b = mesh(new THREE.ConeGeometry(0.16, 0.42, 4), mat('#ffae1a'), 0, -0.12, 0.76); b.rotation.x = Math.PI / 2; g.add(b);
  }
  return g;
}

const stickers = new Map();
function stickerMat(id) {
  if (!stickers.has(id)) { const map = new THREE.TextureLoader().load(`data:image/svg+xml,${encodeURIComponent(stickerSvg(id))}`); map.colorSpace = THREE.SRGBColorSpace; stickers.set(id, new THREE.MeshLambertMaterial({ map, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide })); }
  return stickers.get(id);
}

let blob;
export function makeKart(id, look = {}) {
  const c = CHARS.find((x) => x.id === id), root = new THREE.Group(), body = new THREE.Group(), paint = mat(c.color), dark = mat('#22252d'), trim = mat(c.dark);
  const nose = mesh(new THREE.CylinderGeometry(0.45, 0.78, 1.5, 4, 1), paint, 0, 0.5, 1.25); nose.rotation.set(Math.PI / 2, Math.PI / 4, 0, 'YXZ'); nose.rotation.set(Math.PI / 2, 0, 0); nose.geometry.rotateY(Math.PI / 4); nose.scale.z = 0.5;
  // La carrozzeria scelta nel garage prende il posto di quella di serie; sedile, ruote e volante restano.
  if (look.body) body.add(fromShapes(shapes.carrozzerie[look.body], c.color));
  else body.add(mesh(new THREE.BoxGeometry(1.35, 0.34, 2.7), paint, 0, 0.42, 0), nose, mesh(new THREE.BoxGeometry(2.0, 0.2, 0.42), trim, 0, 0.34, 1.95), mesh(new THREE.BoxGeometry(1.95, 0.32, 0.95), trim, 0, 0.45, 0.05));
  // L'adesivo sta sullo schienale: è il lato che si vede sempre, da dietro.
  if (look.sticker) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), stickerMat(look.sticker)); const rear = new THREE.Box3().setFromObject(body).min.z; p.position.set(0, 0.98, Math.min(-1.62, rear - 0.03)); p.rotation.y = Math.PI; body.add(p); }
  body.add(
    mesh(new THREE.BoxGeometry(1.05, 0.85, 0.22), dark, 0, 0.95, -0.85), mesh(new THREE.BoxGeometry(1.2, 0.5, 0.7), dark, 0, 0.72, -1.25),
  );
  const wheelGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.4, 16).rotateZ(Math.PI / 2), hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.44, 8).rotateZ(Math.PI / 2), hub = mat('#fff6e2'), wheels = [];
  for (const [x, z] of [[1, 1.2], [-1, 1.2], [1.05, -1.1], [-1.05, -1.1]]) { const w = new THREE.Group(); w.position.set(x, 0.43, z); const spin = new THREE.Group(); spin.add(mesh(wheelGeo, dark), mesh(hubGeo, hub)); w.add(spin); w.spin = spin; w.front = z > 0; wheels.push(w); root.add(w); }
  for (const x of [0.38, -0.38]) { const e = mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.6, 10), mat('#b9bec9'), x, 0.85, -1.65); e.rotation.x = -1.2; body.add(e); }
  const sw = mesh(new THREE.TorusGeometry(0.27, 0.05, 8, 18), dark, 0, 1.05, 0.55); sw.rotation.x = -0.9; body.add(sw);
  const torso = mesh(new THREE.CapsuleGeometry(0.38, 0.35, 6, 14), paint, 0, 1.05, -0.3), head = animalHead(id); head.position.set(0, 1.85, -0.25); if (look.hat) head.add(fromShapes(shapes.cappelli[look.hat], c.color));
  for (const s of [1, -1]) { const arm = mesh(new THREE.CapsuleGeometry(0.1, 0.5, 4, 8), paint, 0.36 * s, 1.12, 0.15); arm.rotation.set(1.35, 0, 0.22 * s); body.add(arm); }
  body.add(torso, head);
  const flames = [0.38, -0.38].map((x) => { const f = mesh(new THREE.ConeGeometry(0.24, 1.3, 10), new THREE.MeshBasicMaterial({ color: '#ffb21a' }), x, 0.95, -2.4); f.rotation.x = -Math.PI / 2; f.visible = false; body.add(f); return f; });
  const sparks = [1, -1].map((s) => { const p = mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: '#5fd0ff' }), 1.15 * s, 0.25, -1.6); p.visible = false; root.add(p); return p; });
  blob ??= canvasTexture(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false })); shadow.position.y = 0.07;
  const bubble = mesh(new THREE.SphereGeometry(2.35, 24, 16), new THREE.MeshPhongMaterial({ color: '#58d6ff', emissive: '#1a6f99', transparent: true, opacity: 0.32, shininess: 120, depthWrite: false }), 0, 1.2, 0); bubble.visible = false;
  const stars = new THREE.Group(); stars.position.y = 3.05; stars.visible = false;
  for (let i = 0; i < 4; i++) stars.add(mesh(new THREE.OctahedronGeometry(0.24), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffd21f' : '#c98bff' }), Math.cos(i * 1.571) * 0.95, 0, Math.sin(i * 1.571) * 0.95));
  // Molla sotto il kart durante il salto; colla rosa sotto le ruote di chi è rallentato.
  const spring = new THREE.Group(); spring.visible = false;
  for (let i = 0; i < 5; i++) { const r = mesh(new THREE.TorusGeometry(0.62, 0.11, 8, 20), mat(i === 4 ? '#ff4d5a' : '#ffd21f'), 0, -0.12 - i * 0.3, 0); r.rotation.set(Math.PI / 2 + 0.16, 0, 0); spring.add(r); }
  const goo = mesh(new THREE.CircleGeometry(1.9, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5ea8' }), 0, 0.1, 0); goo.visible = false;
  root.add(body, shadow, bubble, stars, spring, goo);
  Object.assign(root, { shadow, bubble, stars, spring, goo, body, wheels, sw, head, flames, sparks });
  const back = look.sticker ? mesh(new THREE.PlaneGeometry(0.8, 0.8), stickerMat(look.sticker), 0, 1.02, -1.7) : null; if (back) back.rotation.y = Math.PI;
  return dress(root, id, { hat: look.hat ? fromShapes(shapes.cappelli[look.hat], c.color) : null, garage: look.body ? fromShapes(shapes.carrozzerie[look.body], c.color) : null, sticker: back });
}

/** Macchia di colla: bordo a gocce scuro, rosa sopra, riflessi chiari. Raggio come nella simulazione. */
const GLUE_MATS = ['#c22a72', '#ff5ea8', '#ffc2df'].map((color) => new THREE.MeshBasicMaterial({ color }));
let glueGeo;
function glueProto() {
  glueGeo ??= [GLUE + 0.25, GLUE - 0.15].map((r) => {
    const s = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, q = r * (0.93 + 0.07 * Math.sin(a * 7)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
  });
  const g = new THREE.Group(); glueGeo.forEach((geo, i) => g.add(mesh(geo, GLUE_MATS[i], 0, i * 0.02, 0)));
  for (const [x, z, r] of [[-1.6, 1.2, 0.75], [1.3, -1.7, 0.55], [1.9, 1.5, 0.35], [-0.4, -2.6, 0.3]]) g.add(mesh(new THREE.CircleGeometry(r, 16).rotateX(-Math.PI / 2), GLUE_MATS[2], x, 0.04, z));
  return g;
}

export function makeScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let detail = 1.5;
  const setQuality = (q) => { detail = q; };
  const stage = new THREE.Scene(), haze = new THREE.Color(), finish = makeFinish(renderer), effects = makeEffects(), sky = makeSky();
  stage.background = haze; stage.fog = new THREE.Fog(haze, 150, 760);
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); stage.add(hemi, sun, sun.target, sky, effects.group);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 20, far: 330 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.5;

  // Ogni pista si costruisce la prima volta che serve; se ne tengono due, così la memoria della scheda grafica non cresce per tutta la serata.
  const worlds = new Map(), airs = new Map(); let world = null; for (const id of ['kart', 'natura', 'folla']) load(id);
  function setTrack(track) {
    let next = worlds.get(track.id); worlds.delete(track.id); next ??= buildWorld(track); worlds.set(track.id, next);
    if (next !== world) { if (world) stage.remove(world.group); stage.add(next.group); world = next; }
    for (const [id, w] of worlds) if (worlds.size > 2 && w !== world) { w.drop(); worlds.delete(id); }
    const W = world.W, L = W.light, key = W.id + !!W.night; sky.set(W); effects.reset(W.dust);
    if (!airs.has(key)) { // la luce del cielo di questo mondo, riflessa da vernice e acqua
      const little = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), dome = makeSky().set({ ...W, sky: { ...W.sky, stars: 0 } }), floor = new THREE.Mesh(new THREE.CircleGeometry(800, 24).rotateX(-Math.PI / 2).translate(0, -30, 0), new THREE.MeshBasicMaterial({ color: L.floor }));
      little.add(dome, floor); airs.set(key, pm.fromScene(little, 0.02, 1, 1000).texture); pm.dispose(); for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
    }
    stage.environment = airs.get(key); stage.environmentIntensity = L.env; hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.set(L.sun[0]); sun.intensity = L.sun[1];
    haze.set(L.fog[0]); stage.fog.color.copy(haze); stage.fog.near = L.fog[1]; stage.fog.far = L.fog[2];
  }
  /** Scarica in anticipo i modelli di una pista (per esempio quella che sta vincendo il voto). */
  const prepare = (track) => { for (const id of atlasesOf(track)) load(id); };
  /** Le ombre coprono la zona davanti a chi guarda, a scatti di un punto per non tremare. */
  const ahead = new THREE.Vector3();
  function aimShadow(cam) {
    const res = detail > 1 ? 2048 : 1024; if (sun.shadow.mapSize.x !== res) { sun.shadow.mapSize.set(res, res); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    cam.getWorldDirection(ahead).setY(0).normalize().multiplyScalar(36).add(cam.position).setY(0); const step = 104 / res * 4; ahead.set(Math.round(ahead.x / step) * step, 0, Math.round(ahead.z / step) * step);
    sun.target.position.copy(ahead); sun.position.copy(ahead).addScaledVector(world.sun, 170); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  }

  // Oggetti in gara
  const boxTex = canvasTexture(128, 128, (x) => { x.fillStyle = '#ffd21f'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#fff6e2'; x.lineWidth = 12; x.strokeRect(6, 6, 116, 116); x.fillStyle = '#16181d'; x.font = "96px 'Lilita One', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 64, 70); });
  const oilGeo = new THREE.CircleGeometry(1.9, 22).rotateX(-Math.PI / 2), oilMat = new THREE.MeshPhongMaterial({ color: '#3a2a7a', shininess: 140, specular: '#c9b8ff' });
  const rocketProto = () => { const g = new THREE.Group(), b = mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.5, 12), mat('#ff4b3e')), n = mesh(new THREE.ConeGeometry(0.42, 0.8, 12), mat('#fff6e2'), 0, 1.15, 0), f = mesh(new THREE.ConeGeometry(0.34, 1.3, 10), new THREE.MeshBasicMaterial({ color: '#ffb21a' }), 0, -1.35, 0); f.rotation.x = Math.PI; g.add(b, n, f); g.rotation.x = Math.PI / 2; const o = new THREE.Group(); o.add(g); return o; };

  const bombProto = () => { const g = new THREE.Group(), dark = mat('#16181d'); g.add(mesh(new THREE.SphereGeometry(0.75, 18, 14), dark), mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 10), mat('#8b909c'), 0, 0.8, 0), g.fuse = mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: '#ffd21f' }), 0, 1.15, 0)); return g; };
  // Chi attraversa la pista: modello, e raggio se rotola.
  const MOVERS = { pecora: ['folla', 'Pecora'], rotolacampo: ['deserto', 'Rotolacampo', 1.35], palla: ['ghiaccio', 'Palla', 1.5], granchio: ['spiaggia', 'Granchio'], fantasma: ['notte', 'Fantasma'], tizzone: ['vulcano', 'Tizzone'], oca: ['ciliegi', 'Oca'], totem: ['giungla', 'Totem'], papera: ['sapone', 'Papera'], zucca: ['autunno', 'Zucca'] }, coats = new Map();
  function makeMover(id) {
    const [atlas, name, r] = MOVERS[id], g = new THREE.Group(), to = r ? g.roll = new THREE.Group() : g; if (r) { g.roll.position.y = r; g.add(g.roll); }
    load(atlas).then((m) => { if (!m) return; if (!coats.has(atlas)) coats.set(atlas, hook(new THREE.MeshStandardMaterial(m.skin), { color: LUME(2), key: 'ostacolo' })); const o = piece(m.parts[name], coats.get(atlas), 34); o.castShadow = true; to.add(o); });
    return g;
  }

  // Segno sopra il compagno di squadra: lo vede solo l'altro. Giallo tondo, blu a rombo.
  const badges = ['#ffd21f', '#3d8bff'].map((c, i) => new THREE.SpriteMaterial({ map: canvasTexture(128, 128, (x) => {
    x.lineWidth = 10; x.strokeStyle = '#16181d'; x.fillStyle = c; x.beginPath();
    if (i) { x.moveTo(64, 6); x.lineTo(110, 50); x.lineTo(64, 94); x.lineTo(18, 50); x.closePath(); } else x.arc(64, 50, 40, 0, 7);
    x.fill(); x.stroke(); x.beginPath(); x.moveTo(44, 98); x.lineTo(84, 98); x.lineTo(64, 122); x.closePath(); x.fillStyle = '#fff6e2'; x.fill(); x.lineWidth = 6; x.stroke();
  }), depthTest: false, transparent: true }));

  // Corona, stelle e segni degli oggetti nuovi
  const gold = mat('#ffd21f', { emissive: '#7a5c00' }), pinkGem = mat('#ff4d8d', { emissive: '#5a0f2c' });
  const crownProto = () => {
    const g = new THREE.Group(), s = new THREE.Shape([[-1, 0], [-1.1, 1.15], [-0.52, 0.62], [0, 1.4], [0.52, 0.62], [1.1, 1.15], [1, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
    const plate = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false }).translate(0, 0, -0.09);
    for (let i = 0; i < 3; i++) { const m = mesh(plate, gold); m.rotation.y = (i * Math.PI) / 3; g.add(m); }
    g.add(mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.34, 18), gold, 0, 0.12, 0)); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; g.add(mesh(new THREE.SphereGeometry(0.17, 10, 8), pinkGem, Math.cos(a) * 1.05, 1.3, Math.sin(a) * 1.05)); }
    return g;
  };
  const beam = mesh(new THREE.CylinderGeometry(0.9, 0.9, 46, 14, 1, true).translate(0, 23, 0), new THREE.MeshBasicMaterial({ color: '#ffe36b', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const crown = new THREE.Group(); crown.top = crownProto(); crown.add(crown.top, beam); crown.visible = false; stage.add(crown);
  const starShape = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, r = i % 2 ? 0.46 : 1; return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r); }));
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.26, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 1 }).translate(0, 0, -0.13), starMats = [gold, mat('#ff7a1f', { emissive: '#7a2c00' })];
  const starMesh = (s) => { const m = mesh(starGeo, starMats[s.punti === 3 ? 1 : 0], s.x, 1.5, s.z); m.size = s.punti === 3 ? 1.55 : 0.95; return m; };
  const ringGeo = new THREE.TorusGeometry(1, 0.13, 8, 36).rotateX(Math.PI / 2);
  const ropeGeo = new THREE.CylinderGeometry(0.1, 0.1, 1, 8).rotateX(Math.PI / 2), ropeMat = new THREE.MeshBasicMaterial({ color: '#ff3b4e' });

  // Scatole: tutte in un disegno solo.
  const crateGeo = new RoundedBoxGeometry(1.9, 1.9, 1.9, 4, 0.3), crateMat = new THREE.MeshPhysicalMaterial({ map: boxTex, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, emissive: '#ffb300', emissiveMap: boxTex, emissiveIntensity: 0.35 }); let crates = null; const cratePose = new THREE.Object3D();
  function makeCrates(n) {
    const o = new THREE.InstancedMesh(crateGeo, crateMat, n); o.castShadow = true; o.customDepthMaterial = DARK.plain; o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return o;
  }
  let karts = [], movers = [], race = null;
  const live = new Map(), booms = [];
  const cams = Array.from({ length: 4 }, () => Object.assign(new THREE.PerspectiveCamera(68, 1, 0.3, 1000), { fresh: true, yaw: 0 }));

  // Di notte ogni kart illumina la strada davanti a sé.
  let ray = null;
  const headlights = () => {
    ray ??= [new THREE.PlaneGeometry(15, 28).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0.085, 15), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, map: canvasTexture(128, 192, (x, w, h) => {
      const d = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let l = 0; const far = 1 - j / h; for (const s of [-1, 1]) { const at = 64 + s * (9 + far * 13), wide = 7 + far * 26; l += Math.exp(-(((i - at) / wide) ** 2)); } l *= Math.min(1, far * 9) * Math.max(0, 1 - far) ** 1.1 * Math.min(1, i / 14, (w - i) / 14); d.data.set([255, 232, 178, Math.min(255, l * 215)], (j * w + i) * 4); } x.putImageData(d, 0, 0);
    }) })]; return new THREE.Mesh(...ray);
  };
  function buildKarts() {
    for (const o of karts) stage.remove(o);
    karts = race.karts.map((k) => { const m = makeKart(k.char, k.look); if (world.W.night) m.add(headlights()); if (k.team !== null) { m.badge = new THREE.Sprite(badges[k.team]); m.badge.scale.setScalar(1.5); m.badge.position.y = 3.9; m.badge.visible = false; m.add(m.badge); } stage.add(m); return m; });
  }
  /** Chi è già in pista cambia vestito appena i modelli sono pronti. */
  function fetchKarts() { const ids = [...new Set(race.karts.map((k) => k.char))], mine = race; if (![...ids, 'kart'].every(model)) dressReady(ids).then(() => { if (race === mine) buildKarts(); }); }
  function setRace(r) {
    race = r;
    for (const o of [...movers, ...live.values()]) stage.remove(o);
    live.clear(); setTrack(r.track);
    fetchKarts(); buildKarts();
    if (crates) { stage.remove(crates); crates.dispose(); } stage.add(crates = makeCrates(r.boxes.length));
    movers = r.movers.map(() => { const m = makeMover(r.track.mover); stage.add(m); return m; });
    cams.forEach((c) => { c.fresh = true; });
  }
  const lerpA = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

  function sync(alpha, dt, t) {
    race.karts.forEach((k, i) => {
      const m = karts[i]; m.position.set(k.ox + (k.x - k.ox) * alpha, k.oy + (k.y - k.oy) * alpha, k.oz + (k.z - k.oz) * alpha);
      m.scale.setScalar(m.scale.x + ((k.small > 0 ? 0.5 : 1) * race.fx.scala - m.scale.x) * 0.18);
      m.shadow.position.y = 0.07 - m.position.y / m.scale.x;
      m.body.rotation.x += ((k.y > 0 ? -k.vy * 0.03 : 0) - m.body.rotation.x) * 0.25;
      m.bubble.visible = k.shield > 1.5 || (k.shield > 0 && Math.sin(t * 25) > 0); m.bubble.scale.setScalar(1 + Math.sin(t * 5) * 0.03);
      m.stars.visible = k.dizzy > 0; m.stars.rotation.y = t * 5;
      m.spring.visible = k.leap > 0; m.spring.scale.y = Math.min(1, m.position.y / 1.6);
      m.goo.visible = k.glued > 0 && k.y < 0.5; m.goo.scale.setScalar(0.6 + k.glued * 0.3);
      const head = lerpA(k.oh, k.h, alpha); m.head0 = head;
      m.rotation.y = head - k.drift * 0.32 + (k.spin > 0 ? (1.1 - k.spin) * 11.4 : 0);
      m.body.rotation.z += (k.steer * 0.1 * Math.min(1, k.v / 20) - m.body.rotation.z) * 0.2;
      m.body.position.y = Math.abs(k.v) > 1 ? Math.sin(t * 38 + i) * (k.off ? 0.09 : 0.018) : Math.sin(t * 24 + i) * 0.012;
      for (const w of m.wheels) { w.spin.rotation.x += (k.v / 0.43) * dt; if (w.front) w.rotation.y = -k.steer * 0.42; }
      m.sw.rotation.z = -k.steer * 1.4; m.head.rotation.y = -k.steer * 0.4;
      for (const f of m.flames) { f.visible = k.boost > 0; f.scale.setScalar(0.8 + Math.random() * 0.5); }
      for (const s of m.sparks) { s.visible = k.drift !== 0 && Math.random() > 0.25; s.material.color.set(k.charge > 1.7 ? '#ff9d1f' : k.charge > 0.75 ? '#ffd21f' : '#5fd0ff'); s.scale.setScalar(0.5 + Math.random()); s.rotation.set(Math.random() * 6, Math.random() * 6, 0); }
      m.visible = !(k.safe > 0 && k.spin <= 0 && Math.sin(t * 40) > 0.4);
      if (m.rich) { // sospensioni, coda e sciarpa
        const v = Math.min(1, Math.abs(k.v) / 30); m.shadow.visible = m.position.y < 7;
        m.wheels.forEach((w, j) => { w.position.y = w.y0 + (k.y > 0.4 ? -0.1 : Math.sin(t * 31 + j * 2.1 + i) * (k.off ? 0.06 : 0.008) * v); });
        m.head.rotation.z = k.steer * 0.13; m.head.position.y = 1.86 + Math.sin(t * 6 + i) * 0.012;
        m.roll(); if (m.tail) { m.tail.rotation.y = -0.75 + Math.sin(t * (3 + v * 6)) * 0.16 + k.steer * 0.35; m.tail.rotation.x = Math.sin(t * 4.3) * 0.08 - v * 0.12; } m.scarf.forEach((g, j) => { g.rotation.x = 0.95 + v * 0.5 + Math.sin(t * 15 + j * 1.7) * 0.16 * (0.3 + v); g.rotation.z = Math.sin(t * 9 + j) * 0.15; });
      }
    });
    race.boxes.forEach((b, i) => { cratePose.position.set(b.x, 1.5 + Math.sin(t * 2.4 + i) * 0.18, b.z); cratePose.rotation.set(0.35, t * 1.6 + i, 0); cratePose.scale.setScalar(b.off <= 0 ? 1 : 0); cratePose.updateMatrix(); crates.setMatrixAt(i, cratePose.matrix); }); crates.instanceMatrix.needsUpdate = true;
    const seen = new Set();
    for (const s of [...(race.stars ?? []), ...(race.loose ?? [])]) {
      if (s.off > 0) continue; seen.add(s.id); if (!live.has(s.id)) { const m = starMesh(s); stage.add(m); live.set(s.id, m); }
      const m = live.get(s.id); m.rotation.y = t * 2.4 + s.d; m.position.y = 1.5 + Math.sin(t * 3 + s.d) * 0.16; m.scale.setScalar(m.size * (s.life < 2.5 && Math.sin(t * 22) > 0 ? 0.6 : 1));
    }
    crown.visible = !!race.crown;
    if (race.crown) { const c = race.crown, m = c.holder === null ? null : karts[c.holder]; crown.position.set(m ? m.position.x : c.x, 0, m ? m.position.z : c.z); crown.top.position.y = m ? m.position.y + 2.55 * m.scale.x : 1.1 + Math.sin(t * 3) * 0.2; crown.top.rotation.y = m ? m.rotation.y : t * 2; crown.top.scale.setScalar(m ? 0.62 * m.scale.x : 1.3); }
    race.karts.forEach((k, i) => {
      if (k.prey === null || k.pull <= 0) return; const id = `traino${i}`; seen.add(id); if (!live.has(id)) { const m = mesh(ropeGeo, ropeMat); stage.add(m); live.set(id, m); }
      const a = karts[i].position, b = karts[k.prey].position, m = live.get(id); m.position.set((a.x + b.x) / 2, 1 + (a.y + b.y) / 2, (a.z + b.z) / 2); m.lookAt(b.x, 1 + b.y, b.z); m.scale.set(1 + Math.sin(t * 40) * 0.5, 1 + Math.sin(t * 40) * 0.5, Math.max(0.1, a.distanceTo(b)));
    });
    for (const o of race.oils) { seen.add(o.id); if (!live.has(o.id)) { const m = mesh(oilGeo, oilMat, o.x, 0.08, o.z); stage.add(m); live.set(o.id, m); } }
    for (const o of race.glues) { seen.add(o.id); if (!live.has(o.id)) { const m = glueProto(); m.position.set(o.x, 0.06, o.z); m.rotation.y = o.id; stage.add(m); live.set(o.id, m); } live.get(o.id).scale.setScalar(Math.min(1, o.life / 0.6, (14 - o.life) / 0.25 + 0.15)); }
    for (const r of race.rockets) { seen.add(r.id); if (!live.has(r.id)) { const m = rocketProto(); stage.add(m); live.set(r.id, m); } const m = live.get(r.id); m.position.set(r.x, 0.95, r.z); m.rotation.y = r.h; }
    for (const b of race.bombs) { seen.add(b.id); if (!live.has(b.id)) { const m = bombProto(); stage.add(m); live.set(b.id, m); } const m = live.get(b.id); m.position.set(b.x, b.y, b.z); m.rotation.x += dt * 5; m.fuse.scale.setScalar(0.7 + Math.random()); m.scale.setScalar(b.life < 0.4 ? 1.25 + Math.sin(t * 50) * 0.2 : 1); }
    race.movers.forEach((o, i) => { const m = movers[i]; m.position.set(o.x, m.roll ? 0 : Math.abs(Math.sin(t * 7 + i)) * 0.25, o.z); m.rotation.y = o.h - (Math.PI / 2) * o.dir; if (m.roll) m.roll.rotation.x = (o.lat * o.dir) / 1.4; });
    for (const [id, m] of live) if (!seen.has(id)) { stage.remove(m); live.delete(id); }
    for (let i = booms.length - 1; i >= 0; i--) { const b = booms[i]; b.life -= dt; b.scale.setScalar(1 + (0.45 - b.life) * b.grow); b.material.opacity = Math.max(0, b.life / 0.45); if (b.life <= 0) { stage.remove(b); booms.splice(i, 1); } }
  }
  function boom(x, z, big) { effects.burst(x, z, big); shake = big ? 0.5 : 0.25; const b = mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffb21a', transparent: true }), x, 0.4, z); b.life = 0.45; b.grow = big ? 27 : 13; booms.push(b); stage.add(b); }

  /** Onda d'aria del Soffio. */
  function gust(x, z) { for (const [i, c] of ['#7dd3fc', '#ffffff'].entries()) { const b = mesh(ringGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true }), x, 0.7 + i * 0.7, z); b.life = 0.45; b.grow = 19 - i * 4; booms.push(b); stage.add(b); } }

  let shake = 0;
  /** `high`: riquadro piccolo (tre o quattro giocatori), la telecamera sale per vedere oltre il kart. */
  function chase(cam, slot, dt, high) {
    const k = race.karts[slot], m = karts[slot], aim = k.drift ? m.head0 - k.drift * 0.12 : m.head0;
    if (cam.fresh) { cam.yaw = aim; cam.fresh = false; }
    cam.yaw = lerpA(cam.yaw, aim, 1 - Math.exp(-6.5 * dt));
    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), back = (high ? 8.8 : 7.6) + k.v * 0.03;
    const lift = m.position.y * 0.55;
    cam.position.set(m.position.x - fx * back, (high ? 5.9 : 4.0) + lift, m.position.z - fz * back);
    { const j = shake * 0.35 + (k.off && k.v > 10 ? 0.03 : 0); cam.position.x += (Math.random() - 0.5) * j; cam.position.y += (Math.random() - 0.5) * j; }
    cam.lookAt(m.position.x + fx * 5, 1.5 + lift, m.position.z + fz * 5);
    const fov = (cam.aspect < 1.2 ? 74 : 64) + (k.boost > 0 ? 11 : 0); cam.fov += (fov - cam.fov) * (1 - Math.exp(-6 * dt)); cam.updateProjectionMatrix();
  }
  function orbit(cam, t, on) {
    const k = karts[on ?? Math.floor(t / 9) % 4], a = t * 0.16; cam.fov = 52;
    cam.position.set(k.position.x + Math.sin(a) * 14, 5.5, k.position.z + Math.cos(a) * 14); cam.lookAt(k.position.x, 1, k.position.z); cam.updateProjectionMatrix();
  }

  /** views: [{ slot, x, y, w, h }] in frazioni di schermo, y dall'alto; slot null = panoramica. */
  function render(views, dt, t) {
    const w = canvas.clientWidth, hh = canvas.clientHeight, size = renderer.getSize(new THREE.Vector2()), q = pixelRatio(detail, w, hh, views.length, devicePixelRatio);
    if (Math.abs(renderer.getPixelRatio() - q) > 0.001) renderer.setPixelRatio(q);
    if (size.x !== w || size.y !== hh) renderer.setSize(w, hh, false);
    world.tick(t); effects.tick(dt, race, karts); shake = Math.max(0, shake - dt * 1.4); finish.size(Math.round(w * q), Math.round(hh * q)); finish.glow = detail > 0.7; renderer.setScissorTest(false);
    views.forEach((v, i) => {
      const cam = cams[i], pw = Math.round(v.w * w), ph = Math.round(v.h * hh), px = Math.round(v.x * w), py = Math.round((1 - v.y - v.h) * hh);
      cam.aspect = pw / ph; if (v.slot === null) orbit(cam, t, v.on); else chase(cam, v.slot, dt, v.h < 1);
      sky.position.copy(cam.position);
      // Chi segue da vicino non deve coprire la visuale.
      const shown = karts.map((m) => m.visible); karts.forEach((m, j) => { if (j !== v.slot && m.position.distanceTo(cam.position) < 5.5) m.visible = false; if (m.badge) m.badge.visible = v.slot !== null && j !== v.slot && race.karts[j].team === race.karts[v.slot].team; });
      const metre = (ph * q) / (2 * Math.tan((cam.fov * Math.PI) / 360)); cam.updateMatrixWorld(); VIEW.k = Math.min(1, Math.max(0.45, v.h * hh / 800)); aimShadow(cam); world.around(i, cam, sun.target.position, detail > 0.9, metre); effects.lens(metre);
      finish.view(Math.round(px * q), Math.round(py * q), Math.round(pw * q), Math.round(ph * q)); renderer.render(stage, cam);
      karts.forEach((m, j) => { m.visible = shown[j]; });
    });
    finish.show(views.length);
  }
  return { setRace, setQuality, prepare, get world() { return world; }, sync, render, boom, gust, renderer, stage, sun };
}
