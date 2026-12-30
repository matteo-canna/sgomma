import { sicurezza } from './ricca/sicurezza.js';
import * as THREE from 'three';
import { CHARS } from './characters.js';
import { newHeads } from '../contenuti/index.js';
import { GLUE, MAX_KARTS, SLIDE, SPIN } from './sim.js';
import { makeLog } from './ricca/bosco.js';
import { CARS, LUME, RIM, hook, makeFinish, std } from './ricca/base.js';
import { makeAtmosphere, on } from './ricca/atmosfera.js';
import { LEVELS, makeStopwatch, pixelRatio } from './quality.js';
import { blinkRear, dress, dressReady, ghost, spirit, torch, wardrobe } from './ricca/kart.js';
import { DARK, VIEW, load, model, piece } from './ricca/modelli.js';
import { spud as spudProto, bomb as bombProto, crown as crownProto, glueMats, peel as peelProto, rocket as rocketProto, star as starMesh } from './ricca/oggetti.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makeEffects } from './ricca/effetti.js';
import { makeCrew } from './ricca/corsia.js';
import { makeGuida, makeSicura } from './ricca/pista.js';
import { makeMonete } from './ricca/moneta.js';
import { makePodio } from './ricca/podio.js';
import { avanti } from './weekend.js';
import { volt } from './ricca/elettrica.js';
import { worldSteps, makeSky } from './ricca/mondo.js';
import { atlasesOf } from './ricca/ricette.js';
import { makeBall } from './ricca/stadio.js';
import { hue } from '../colori.js';

/** Metri oltre il traguardo a cui sta il podio. */
export const PODIO = 24;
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


let blob;
export /** Le stesse forme servono a tutti i kart, gara dopo gara: si creano una volta sola. */
const shapes = new Map(), once = (key, make) => shapes.get(key) ?? shapes.set(key, make()).get(key);
function makeKart(id, look = {}) {
  const c = hue(id, look.color), root = new THREE.Group(), body = new THREE.Group(), paint = mat(c.color), dark = mat('#22252d'), trim = mat(c.dark);
  const nose = mesh(new THREE.CylinderGeometry(0.45, 0.78, 1.5, 4, 1), paint, 0, 0.5, 1.25); nose.rotation.set(Math.PI / 2, Math.PI / 4, 0, 'YXZ'); nose.rotation.set(Math.PI / 2, 0, 0); nose.geometry.rotateY(Math.PI / 4); nose.scale.z = 0.5;
  body.add(mesh(new THREE.BoxGeometry(1.35, 0.34, 2.7), paint, 0, 0.42, 0), nose, mesh(new THREE.BoxGeometry(2.0, 0.2, 0.42), trim, 0, 0.34, 1.95), mesh(new THREE.BoxGeometry(1.95, 0.32, 0.95), trim, 0, 0.45, 0.05));
  body.add(
    mesh(new THREE.BoxGeometry(1.05, 0.85, 0.22), dark, 0, 0.95, -0.85), mesh(new THREE.BoxGeometry(1.2, 0.5, 0.7), dark, 0, 0.72, -1.25),
  );
  const wheelGeo = once('CylinderGeometry0.43, 0.43, 0.4, 16', () => new THREE.CylinderGeometry(0.43, 0.43, 0.4, 16).rotateZ(Math.PI / 2)), hubGeo = once('CylinderGeometry0.2, 0.2, 0.44, 8', () => new THREE.CylinderGeometry(0.2, 0.2, 0.44, 8).rotateZ(Math.PI / 2)), hub = mat('#fff6e2'), wheels = [];
  for (const [x, z] of [[1, 1.2], [-1, 1.2], [1.05, -1.1], [-1.05, -1.1]]) { const w = new THREE.Group(); w.position.set(x, 0.43, z); const spin = new THREE.Group(); spin.add(mesh(wheelGeo, dark), mesh(hubGeo, hub)); w.add(spin); w.spin = spin; w.front = z > 0; wheels.push(w); root.add(w); }
  for (const x of [0.38, -0.38]) { const e = mesh(once('CylinderGeometry0.11, 0.14, 0.6, 10', () => new THREE.CylinderGeometry(0.11, 0.14, 0.6, 10)), mat('#b9bec9'), x, 0.85, -1.65); e.rotation.x = -1.2; body.add(e); }
  const sw = mesh(once('TorusGeometry0.27, 0.05, 8, 18', () => new THREE.TorusGeometry(0.27, 0.05, 8, 18)), dark, 0, 1.05, 0.55); sw.rotation.x = -0.9; body.add(sw);
  const torso = mesh(once('CapsuleGeometry0.38, 0.35, 6, 14', () => new THREE.CapsuleGeometry(0.38, 0.35, 6, 14)), paint, 0, 1.05, -0.3), head = animalHead(id); head.position.set(0, 1.85, -0.25);
  for (const s of [1, -1]) { const arm = mesh(once('CapsuleGeometry0.1, 0.5, 4, 8', () => new THREE.CapsuleGeometry(0.1, 0.5, 4, 8)), paint, 0.36 * s, 1.12, 0.15); arm.rotation.set(1.35, 0, 0.22 * s); body.add(arm); }
  body.add(torso, head);
  const flames = [0.38, -0.38].map((x) => { const f = mesh(once('ConeGeometry0.24, 1.3, 10', () => new THREE.ConeGeometry(0.24, 1.3, 10)), new THREE.MeshBasicMaterial({ color: '#ffb21a' }), x, 0.95, -2.4); f.rotation.x = -Math.PI / 2; f.visible = false; body.add(f); return f; });
  const sparks = [1, -1].map((s) => { const p = mesh(once('OctahedronGeometry0.28', () => new THREE.OctahedronGeometry(0.28)), new THREE.MeshBasicMaterial({ color: '#5fd0ff' }), 1.15 * s, 0.25, -1.6); p.visible = false; root.add(p); return p; });
  blob ??= canvasTexture(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const shadow = new THREE.Mesh(once('PlaneGeometry3.6, 5', () => new THREE.PlaneGeometry(3.6, 5).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false })); shadow.position.y = 0.07;
  const bubble = mesh(once('SphereGeometry2.35, 24, 16', () => new THREE.SphereGeometry(2.35, 24, 16)), new THREE.MeshPhongMaterial({ color: '#58d6ff', emissive: '#1a6f99', transparent: true, opacity: 0.32, shininess: 120, depthWrite: false }), 0, 1.2, 0); bubble.visible = false;
  const stars = new THREE.Group(); stars.position.y = 3.05; stars.visible = false;
  for (let i = 0; i < 4; i++) stars.add(mesh(once('OctahedronGeometry0.24', () => new THREE.OctahedronGeometry(0.24)), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffd21f' : '#c98bff' }), Math.cos(i * 1.571) * 0.95, 0, Math.sin(i * 1.571) * 0.95));
  // Colla rosa sotto le ruote di chi è rallentato.
  const goo = mesh(once('CircleGeometry1.9, 20', () => new THREE.CircleGeometry(1.9, 20).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#ff5ea8' }), 0, 0.1, 0); goo.visible = false;
  root.add(body, shadow, bubble, stars, goo);
  Object.assign(root, { shadow, bubble, stars, goo, body, wheels, sw, head, flames, sparks });
  return dress(root, id, look);
}

/** Macchia di colla: bordo a gocce scuro, rosa sopra, riflessi chiari. Raggio come nella simulazione. */
let glueGeo;
function glueProto() {
  glueGeo ??= [GLUE + 0.25, GLUE - 0.15].map((r) => {
    const s = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, q = r * (0.93 + 0.07 * Math.sin(a * 7)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
  });
  const g = new THREE.Group(); glueGeo.forEach((geo, i) => g.add(mesh(geo, glueMats[i], 0, i * 0.02, 0)));
  for (const [x, z, r] of [[-1.6, 1.2, 0.75], [1.3, -1.7, 0.55], [1.9, 1.5, 0.35], [-0.4, -2.6, 0.3]]) g.add(mesh(new THREE.CircleGeometry(r, 16).rotateX(-Math.PI / 2), glueMats[2], x, 0.04, z));
  return g;
}

export function makeScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, powerPreference: 'high-performance' }); // i contorni li liscia `finish`: qui arriva l'immagine pronta
  let detail = 1.5;
  let share = 1; const setQuality = (q, l = 1) => { detail = q; share = l; }, clock = makeStopwatch(renderer.getContext());
  const stage = new THREE.Scene(), haze = new THREE.Color(), finish = makeFinish(renderer), effects = makeEffects(), sky = makeSky();
  stage.matrixWorldAutoUpdate = false; stage.background = haze; stage.fog = new THREE.Fog(haze, 150, 760);
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); stage.add(hemi, sun, sun.target, sky, effects.group);
  const crew = makeCrew(stage), weather = makeAtmosphere({ sun, hemi, stage, haze, sky }), roomy = renderer.capabilities.maxTextureSize >= 8192;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 20, far: 330 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.5;

  // Ogni pista si costruisce la prima volta che serve; se ne tengono due, così la memoria della scheda grafica non cresce per tutta la serata.
  const worlds = new Map(), airs = new Map(), rim = new THREE.Color(0); let world = null; for (const id of ['kart', 'natura', 'folla']) load(id);
  const pending = new Map(); // mondi a metà: { steps }
  function finishWorld(track) { const p = pending.get(track.id) ?? worldSteps(track); pending.delete(track.id); for (;;) { const s = p.next(); if (s.done) return s.value; } }
  const breath = () => new Promise((ok) => requestAnimationFrame(ok));
  /** Prepara il mondo di una pista un pezzetto per fotogramma, così sigla, telefoni e tendina non si fermano mai. */
  async function ready(track, budget = 9) {
    if (!worlds.has(track.id)) {
      if (!pending.has(track.id)) pending.set(track.id, worldSteps(track)); const steps = pending.get(track.id);
      for (;;) { const from = performance.now(); let s; do { if (pending.get(track.id) !== steps) return; s = steps.next(); } while (!s.done && performance.now() - from < budget); if (s.done) { pending.delete(track.id); worlds.set(track.id, s.value); break; } await breath(); }
    }
    const w = worlds.get(track.id); await Promise.race([w.arrived, new Promise((ok) => setTimeout(ok, w.patience ?? 4000))]); await breath();
    // I programmi della scheda grafica si preparano in parallelo, dove il browser lo permette.
    if (renderer.extensions.has('KHR_parallel_shader_compile') && worlds.get(track.id) === w) await Promise.race([renderer.compileAsync(w.group, cams[0], stage), new Promise((ok) => setTimeout(ok, 2500))]).catch(() => {});
  }
  function setTrack(track) {
    let next = worlds.get(track.id); worlds.delete(track.id); next ??= finishWorld(track); worlds.set(track.id, next);
    if (next !== world) { if (world) stage.remove(world.group); stage.add(next.group); world = next; }
    for (const [id, w] of worlds) if (worlds.size > 2 && w !== world) { w.drop(); worlds.delete(id); }
    const W = world.W, L = W.light, key = W.id + !!W.night; rim.set(W.luce.rim[0]).multiplyScalar(W.luce.rim[1]); sky.set(W); effects.reset(W.dust, W.luce.smoke);
    if (!airs.has(key)) { // la luce del cielo di questo mondo, riflessa da vernice e acqua
      const little = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), dome = makeSky().set({ ...W, sky: { ...W.sky, stars: 0 } }), floor = new THREE.Mesh(new THREE.CircleGeometry(800, 24).rotateX(-Math.PI / 2).translate(0, -30, 0), new THREE.MeshBasicMaterial({ color: L.floor }));
      little.add(dome, floor); airs.set(key, pm.fromScene(little, 0.02, 1, 1000).texture); pm.dispose(); for (const o of [dome, floor]) { o.geometry.dispose(); o.material.dispose(); }
    }
    // Lo stesso cielo via via più coperto (di notte: via via più lampioni che si specchiano): lo riflettono le macchine e la strada bagnata.
    if (W.f1 && !airs.has(`${key}~3`)) for (const n of [1, 2, 3]) {
      const k = n / 3, little = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), tone = (a, b) => `#${new THREE.Color(a).lerp(new THREE.Color(b), W.night ? 0 : k).getHexString()}`, S = W.sky;
      little.add(makeSky().set({ ...W, luce: { ...W.luce, disc: 0, rays: (W.luce.rays ?? 0) * (1 - k) }, sky: { ...S, low: tone(S.low, '#b2bcc5'), mid: tone(S.mid, '#8c99a6'), high: tone(S.high, '#6b7a89'), halo: tone(S.halo, '#c8d0d8') } }), new THREE.Mesh(new THREE.CircleGeometry(800, 24).rotateX(-Math.PI / 2).translate(0, -30, 0), new THREE.MeshBasicMaterial({ color: W.night ? '#1a1d26' : '#7d8284' })));
      if (W.night) for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, o = new THREE.Mesh(new THREE.PlaneGeometry(i % 3 ? 16 : 34, i % 3 ? 26 : 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(['#fff1d6', '#ffb45e', '#8fc4ff'][i % 3]).multiplyScalar((i % 3 ? 5 : 15) * k), side: THREE.DoubleSide, fog: false })); o.position.set(Math.cos(a) * 300, i % 3 ? 34 : 95, Math.sin(a) * 300); o.lookAt(0, 0, 0); little.add(o); }
      airs.set(`${key}~${n}`, pm.fromScene(little, 0.01, 1, 1000).texture); pm.dispose(); little.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    }
    for (const c of cams) { c.far = ['albero', 'gola', 'abisso', 'cuore'].includes(track.theme) ? 1900 : 1000; c.updateProjectionMatrix(); } // il Grande albero si vede da lontano
    stage.environment = airs.get(key); stage.environmentIntensity = L.env; hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2]; sun.color.set(L.sun[0]); sun.intensity = L.sun[1]; sky.visible = true;
    haze.set(L.fog[0]); stage.fog.color.copy(haze); stage.fog.near = L.fog[1]; stage.fog.far = L.fog[2]; weather.set(world, race?.sky, [airs.get(key), ...[1, 2, 3].map((n) => airs.get(`${key}~${n}`) ?? airs.get(key))]);
  }
  /** Scarica in anticipo i modelli di una pista (per esempio quella che sta vincendo il voto). */
  const prepare = (track) => Promise.all(atlasesOf(track).map(load));
  /** Le ombre coprono la zona davanti a chi guarda, a scatti di un punto per non tremare. */
  const ahead = new THREE.Vector3();
  // Chi è nascosto in un riquadro perché copre la visuale fa ombra lo stesso: qui la scelta di che cosa si vede è già fatta.
  const hidden = [], aimLight = sun.shadow.updateMatrices.bind(sun.shadow); sun.shadow.updateMatrices = (...a) => { for (const m of hidden) m.visible = true; aimLight(...a); };
  /** Restituisce falso se vanno bene le ombre appena fatte per il riquadro prima (`again`): alla griglia i kart sono tutti lì. */
  let dim = false; // in tantissimi riquadri le ombre vere si spengono: resta quella tonda sotto ai kart
  let reach = 52; // mezza misura della zona con le ombre
  function aimShadow(cam, small, again, none = false, far = false) {
    if (none) { if (dim) return false; dim = true; sun.target.position.set(0, -4000, 0); sun.position.set(0, -3830, 1); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); return true; }
    if (dim) { dim = false; again = false; }
    const half = reach = small ? 38 : far ? 88 : 52, box = sun.shadow.camera; if (box.right !== half) { Object.assign(box, { left: -half, right: half, top: half, bottom: -half }); box.updateProjectionMatrix(); } // nei riquadri piccoli le ombre lontane non si leggono
    const res = far ? 4096 : detail > 1 ? 2048 : 1024; // col doppio dei punti si va più lontano e le ombre sono anche più nitide
    if (sun.shadow.mapSize.x !== res) { sun.shadow.mapSize.set(res, res); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    cam.getWorldDirection(ahead).setY(0).normalize().multiplyScalar(half * 0.69).add(cam.position); const step = (half * 2) / res * 4, up = race?.track.flat === false ? Math.round((cam.position.y - 4.5) / 3) * 3 : 0; ahead.set(Math.round(ahead.x / step) * step, up, Math.round(ahead.z / step) * step);
    if (again && ahead.distanceTo(sun.target.position) < half * 0.3) return false;
    sun.target.position.copy(ahead); sun.position.copy(ahead).addScaledVector(world.sun, 170); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); return true;
  }

  // Oggetti in gara
  const boxTex = canvasTexture(128, 128, (x) => { x.fillStyle = '#ffd21f'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#fff6e2'; x.lineWidth = 12; x.strokeRect(6, 6, 116, 116); x.fillStyle = '#16181d'; x.font = "96px 'Folle', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 64, 70); });
  // Chi attraversa la pista: modello, e raggio se rotola.
  const MOVERS = { pecora: ['folla', 'Pecora'], rotolacampo: ['deserto', 'Rotolacampo', 1.35], palla: ['ghiaccio', 'Palla', 1.5], granchio: ['spiaggia', 'Granchio'], fantasma: ['notte', 'Fantasma'], tizzone: ['vulcano', 'Tizzone'], oca: ['ciliegi', 'Oca'], totem: ['giungla', 'Totem'], papera: ['sapone', 'Papera'], zucca: ['autunno', 'Zucca'], budino: ['merenda', 'Budino'], topo: ['formaggio', 'Topo'], birillo: ['circo', 'Birillo'] }, coats = new Map();
  function makeMover(id) {
    if (world.mobile) return world.mobile(id);
    if (id === 'tronco') { const g = new THREE.Group(); g.r = 0.92; g.roll = new THREE.Group(); g.roll.position.y = g.r; g.roll.add(makeLog(g.r, 3.5)); g.add(g.roll); return g; }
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

  /** Sul pianeta Formula il segno sopra al compagno ha il colore della scuderia. */
  const segni = new Map(), segno = (tone) => segni.get(tone) ?? segni.set(tone, new THREE.SpriteMaterial({ map: canvasTexture(128, 128, (x) => { x.lineJoin = 'round'; x.beginPath(); x.moveTo(20, 22); x.lineTo(108, 22); x.lineTo(108, 60); x.lineTo(64, 112); x.lineTo(20, 60); x.closePath(); x.fillStyle = tone; x.fill(); x.lineWidth = 11; x.strokeStyle = '#0b0d11'; x.stroke(); x.lineWidth = 5; x.strokeStyle = '#ffffff'; x.stroke(); }), depthTest: false, transparent: true })).get(tone);

  // Corona, stelle e segni degli oggetti nuovi
  const crown = crownProto(); crown.visible = false; stage.add(crown);
  const ringGeo = new THREE.TorusGeometry(1, 0.13, 8, 36).rotateX(Math.PI / 2);
  const ropeGeo = new THREE.CylinderGeometry(0.1, 0.1, 1, 8).rotateX(Math.PI / 2), ropeMat = new THREE.MeshBasicMaterial({ color: '#ff3b4e' });

  // Scatole: tutte in un disegno solo.
  const crateGeo = new RoundedBoxGeometry(1.9, 1.9, 1.9, 2, 0.3), crateMat = new THREE.MeshPhysicalMaterial({ map: boxTex, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, emissive: '#ffb300', emissiveMap: boxTex, emissiveIntensity: 0.35 }); let crates = null, soldi = null; const cratePose = new THREE.Object3D();
  function makeCrates(n) {
    const o = new THREE.InstancedMesh(crateGeo, crateMat, Math.max(1, n)); o.visible = n > 0; // il posto in più serve solo alla prova generale: non si vede
    o.castShadow = true; o.customDepthMaterial = DARK.plain; o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return o;
  }
  // Scia: nastri d'aria tesi fra chi sta davanti e chi segue. Un disegno solo per tutti.
  const WISPS = [[-1.75, 0.6], [1.75, 0.6], [-1.35, 1.9], [1.35, 1.9]], TAIL = 3, wakeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { t: { value: 0 } },
    vertexShader: 'attribute float power; varying vec3 v; void main(){ v=vec3(uv,power); vec3 p=position; p.x*=.6+uv.y*.8; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(p,1.); }',
    fragmentShader: 'varying vec3 v; uniform float t; void main(){ float l=fract(v.y*2.+t*2.6), d=smoothstep(0.,.25,l)*smoothstep(1.,.55,l), e=smoothstep(0.,.5,v.x)*smoothstep(1.,.5,v.x), a=v.z*e*(.4+.6*d)*smoothstep(0.,.12,v.y)*smoothstep(1.,.8,v.y); if(a<.01) discard; gl_FragColor=vec4(mix(vec3(.45,.8,1.),vec3(1.15),d),a); }' });
  const wakes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.5, 1, 1, 6).rotateX(-Math.PI / 2), wakeMat, MAX_KARTS * 4), wakePower = new THREE.InstancedBufferAttribute(new Float32Array(MAX_KARTS * 4), 1).setUsage(THREE.DynamicDrawUsage), wakePose = new THREE.Object3D();
  wakes.geometry.setAttribute('power', wakePower); wakes.instanceMatrix.setUsage(THREE.DynamicDrawUsage); wakes.frustumCulled = false; wakes.renderOrder = 4; wakes.visible = false; stage.add(wakes);
  function drawWakes(t) {
    let n = 0; wakeMat.uniforms.t.value = t % 100;
    race.karts.forEach((k, i) => {
      if (k.wake === null || k.tow < 0.05) return; const a = karts[k.wake].home, b = karts[i].home, yaw = Math.atan2(a.x - b.x, a.z - b.z), long = Math.hypot(a.x - b.x, a.z - b.z); if (long > 24) return;
      const due = !!race.moto; for (const [lato, su] of WISPS) { const side = due ? lato * 0.42 : lato, up = due ? su * 0.8 + 0.2 : su; wakePose.position.set((a.x + b.x) / 2 - Math.cos(yaw) * side - Math.sin(yaw) * TAIL / 2, up + (a.y + b.y) / 2, (a.z + b.z) / 2 + Math.sin(yaw) * side - Math.cos(yaw) * TAIL / 2); wakePose.rotation.set(Math.atan2(a.y - b.y, long), yaw + Math.PI, 0, 'YXZ'); wakePose.scale.set(due ? 0.42 : 1, 1, long + TAIL); wakePose.updateMatrix(); wakes.setMatrixAt(n, wakePose.matrix); wakePower.setX(n++, k.tow); }
    });
    wakes.count = n || 1; wakes.visible = n > 0; // mai zero: così la prova generale la disegna davvero
    if (n) wakes.instanceMatrix.needsUpdate = wakePower.needsUpdate = true;
  }
  let karts = [], movers = [], race = null, ball = null, boxY = [];
  // Sulle piste con i saliscendi la simulazione ragiona in altezza dalla strada: qui si aggiunge la quota. `o` ricorda dov'era, così la ricerca costa niente.
  /** `d`: metri di strada di ciò che si appoggia, per scegliere il piano giusto dove la pista passa sopra sé stessa. `bare`: senza i salti, che per i kart li sa già la gara. */
  /** Un kart spostato di colpo (replay, ripartenza) può finire vicino a dov'era ma su un altro piano: si ricomincia a cercare da `d`. In gara lo scarto non passa i 60 m, in fondo a una scorciatoia. */
  function hop(m, d) { const T = race.track, n = T.N; if (m.gt === T && Math.abs((((d / T.step - m.gi) % n) + n * 1.5) % n - n / 2) > 90) m.gt = null; }
  function foot(o, x, z, d, bare = false) { const T = race.track; if (T.flat) return 0; if (o.gt !== T || Math.abs(T.x[o.gi] - x) + Math.abs(T.z[o.gi] - z) > 60) { o.gt = T; o.gi = T.find(x, z, d); } else o.gi = T.locate(x, z, o.gi); return bare ? T.over(o.gi, x, z) : T.top(o.gi, x, z); }
  /** Appoggia `m` sulla strada, inclinato come lei; `y` = quanto sta sopra, `r` = verso dove guarda. */
  function settle(m, x, y, z, r, d) { m.position.set(x, foot(m, x, z, d) + y, z); const [a, b] = race.track.flat ? [0, 0] : race.track.lean(m.gi, r, x, z); m.rotation.set(a, r, b, 'YXZ'); }
  const live = new Map(), booms = [];
  const cams = Array.from({ length: MAX_KARTS }, () => Object.assign(new THREE.PerspectiveCamera(68, 1, 0.3, 1000), { fresh: true, yaw: 0 }));

  // Di notte ogni kart illumina la strada davanti a sé.
  let ray = null;
  const headlights = () => {
    ray ??= [new THREE.PlaneGeometry(15, 28).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, 14).rotateX(-0.02).translate(0, 0.085, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, map: canvasTexture(128, 192, (x, w, h) => {
      const d = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let l = 0; const far = 1 - j / h; for (const s of [-1, 1]) { const at = 64 + s * (9 + far * 13), wide = 7 + far * 26; l += Math.exp(-(((i - at) / wide) ** 2)); } l *= Math.min(1, far * 9) * Math.max(0, 1 - far) ** 1.1 * Math.min(1, i / 14, (w - i) / 14); d.data.set([255, 232, 178, Math.min(255, l * 215)], (j * w + i) * 4); } x.putImageData(d, 0, 0);
    }) })]; return new THREE.Mesh(...ray);
  };
  function buildKarts() {
    for (const o of karts) stage.remove(o);
    karts = race.karts.map((k) => { const m = makeKart(k.char, k.look); if (world.W.night && !world.W.f1) m.add(headlights()); torch(m); if (k.team !== null) { m.badge = new THREE.Sprite(badges[k.team]); m.badge.scale.setScalar(1.5); m.badge.position.y = 3.9; m.badge.visible = false; m.add(m.badge); } else if (k.scuderia && race.karts.some((o) => o !== k && o.scuderia === k.scuderia)) { m.badge = new THREE.Sprite(segno(hue(k.char, k.look?.color).color)); m.badge.scale.setScalar(1.25); m.badge.position.y = 3.3; m.badge.visible = false; m.add(m.badge); } m.home = new THREE.Vector3(); m.volt = volt(hue(k.char, k.look?.color).color); stage.add(m); return m; });
  }
  /** Il kart trasparente del record: `who` = { char, look }, o null per toglierlo. */
  let phantom = null, phantomFor = 0;
  function setPhantom(who) { const mine = ++phantomFor; if (phantom) stage.remove(phantom); phantom = null; if (!who) return; dressReady([who]).then(() => { if (mine !== phantomFor) return; phantom = spirit(makeKart(who.char, who.look)); phantom.visible = false; stage.add(phantom); }); }
  function movePhantom(p) { if (!phantom) return; phantom.visible = !!p && !karts.some((m) => (m.position.x - p.x) ** 2 + (m.position.z - p.z) ** 2 < 4); if (p) { settle(phantom, p.x, p.y, p.z, p.h); for (const w of phantom.wheels) w.spin.rotation.x += 0.4; if (phantom.ride) { const now = performance.now() / 1000, dt = Math.min(0.1, Math.max(0.001, now - (phantom.quando ?? now))), gira = Math.atan2(Math.sin((phantom.verso ?? p.h) - p.h), Math.cos((phantom.verso ?? p.h) - p.h)) / dt; phantom.quando = now; phantom.verso = p.h; phantom.piega = (phantom.piega ?? 0) + (Math.max(-1, Math.min(1, gira * 1.2)) - (phantom.piega ?? 0)) * Math.min(1, dt * 7); phantom.ride({ v: 42, piega: phantom.piega, done: null }, dt, now); } phantom.roll?.(); } }
  // La linea di guida (una per pista, accesa solo nei riquadri di chi la vuole), la safety car e il podio.
  let guida = null, sicura = null, podio = null;
  function linea(slot) { const k = slot === null ? null : race.karts[slot], vuole = !!k?.aid?.line && race.pure && !k.auto; if (vuole && !guida) stage.add((guida = makeGuida(race.track)).mesh); guida?.segui(vuole ? k : null, !!world.W.night); }
  function drawSicura(now, dt, t) {
    const s = race.sicura; if (!s) { if (sicura) sicura.visible = false; return; } if (!sicura) stage.add(sicura = makeSicura()); sicura.visible = true;
    settle(sicura, s.ox + (s.x - s.ox) * now, 0, s.oz + (s.z - s.oz) * now, s.h); sicura.tick(t, s.v, dt, s.fase === 'rientra');
  }
  /** Mette in scena il podio: `list` = i primi tre [{ char, look }]; null lo toglie. Le macchine della gara si nascondono: resta quella di chi ha vinto. */
  async function premia(list, nome = '') {
    if (podio) stage.remove(podio.group); podio = null; if (!list?.length) return null; const mine = podio = { group: new THREE.Group(), at: 0, tick: () => [] }; stage.add(mine.group);
    await dressReady(list); if (podio !== mine) return null; const auto = makeKart(list[0].char, list[0].look); for (const o of [auto.head, auto.busto, auto.tail, ...(auto.scarf ?? [])]) if (o) o.visible = false; for (const o of [auto.bubble, auto.stars, auto.goo, ...auto.flames, ...auto.sparks]) o.visible = false; auto.parcheggia?.(); auto.roll?.();
    const g = makePodio(list, { nome, auto }), p = race.track.at(PODIO); g.position.set(p.x, p.y, p.z); g.rotation.y = p.h; mine.group.add(g); mine.at = performance.now(); mine.tick = g.tick; return mine;
  }
  /** Chi è già in pista cambia vestito appena i modelli sono pronti. */
  function fetchKarts() { const mine = race; if (!wardrobe(race.karts).every(model)) dressReady(race.karts).then(() => { if (race === mine) buildKarts(); }); }
  function setRace(r) {
    race = r;
    for (const o of [...movers, ...live.values()]) stage.remove(o);
    live.clear(); setTrack(r.track); premia(null); if (guida) { stage.remove(guida.mesh); guida.drop(); guida = null; } if (sicura) sicura.visible = false;
    fetchKarts(); buildKarts();
    if (crates) { stage.remove(crates); crates.dispose(); } stage.add(crates = makeCrates(r.boxes.length)); boxY = r.boxes.map((b) => (b.y ? foot({}, b.x, b.z, b.d, true) + b.y - 1.5 : foot({}, b.x, b.z, b.d)));
    if (soldi) { stage.remove(soldi); soldi.dispose(); } stage.add(soldi = makeMonete(r.monete, r.monete.map((m) => foot({}, m.x, m.z, m.d))));
    movers = r.movers.map(() => { const m = makeMover(r.track.mover); stage.add(m); return m; });
    if (r.ball) stage.add(ball ??= makeBall()); else if (ball) stage.remove(ball);
    cams.forEach((c) => { c.fresh = true; c.slope = c.bank = undefined; }); fast.length = 0;
    Promise.all([world.arrived, dressReady(r.karts), prepare(r.track)]).then(() => { if (race === r) untried = true; });
  }
  /**
   * Prova generale: un fotogramma minuscolo con tutto acceso, anche ciò che apparirà solo in gara (oggetti, scudo,
   * turbo, scoppi). La scheda grafica prepara qui i suoi programmi, altrimenti il primo razzo farebbe uno scatto.
   */
  let untried = false, props = null, turn = 0; const fast = [], own = [];
  function rehearse() {
    props ??= new THREE.Group().add(rocketProto(), bombProto(), starMesh({ punti: 1, x: 0, z: 0 }), starMesh({ punti: 3, x: 0, z: 0 }), peelProto(), glueProto(), spudProto(), mesh(ropeGeo, ropeMat), mesh(ringGeo, new THREE.MeshBasicMaterial({ transparent: true })));
    stage.add(props); world.around(0, cams[0], sun.target.position, true, 1); const was = []; // gli oggetti ripetuti nascono al primo sguardo
    stage.traverse((o) => { if (o.isLight) return; was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    stage.updateMatrixWorld(); finish.view(0, 0, 8, 8); renderer.render(stage, cams[0]);
    const bare = karts.map(ghost); renderer.render(stage, cams[0]); for (const f of bare) f(); // anche i kart velati
    world.warm?.(renderer, stage, cams[0]); // e ciò che si vede riflesso nelle pozzanghere
    for (const [o, seen, cull] of was) { o.visible = seen; o.frustumCulled = cull; } stage.remove(props);
  }
  /** Quanto fa festa la tribuna: si alza quando passa il gruppo, esplode all'arrivo. */
  const toKart = new THREE.Vector3(), gaze = new THREE.Vector3();
  let joy = 0; function cheerFor(dt) { if (race.ball) { const want = race.play === 'goal' || race.ended !== null ? 1 : Math.abs(race.ball.z) > 30 ? 0.6 : 0.25; joy += (want - joy) * (1 - Math.exp(-dt * 4)); return joy; } const L = race.track.length, near = race.karts.filter((k) => { const d = ((k.dist % L) + L) % L; return k.v > 12 && (d > L - 45 || d < 75); }).length, want = race.karts.some((k) => k.done !== null) && race.time > 0 ? 1 : near ? 0.45 + near * 0.12 : 0; joy += (want - joy) * (1 - Math.exp(-dt * 3)); return joy; }
  const lerpA = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

  /** Che faccia fa adesso: colpito, impaurito dal razzo o dalla patata, grintoso col turbo, felice all'arrivo. E guarda chi gli passa accanto. */
  function emote(m, k, i, dt, t) {
    let beside = 0, near = 40; race.karts.forEach((o, j) => { if (j === i || m.spinning) return; const dx = karts[j].position.x - m.position.x, dz = karts[j].position.z - m.position.z, d = dx * dx + dz * dz; if (d < near && d > 1) { const side = Math.sin(m.rotation.y) * dz - Math.cos(m.rotation.y) * dx, ahead = Math.sin(m.rotation.y) * dx + Math.cos(m.rotation.y) * dz; if (ahead > -2.5) { near = d; beside = Math.max(-1, Math.min(1, -side / 3)) * 0.75; } } });
    const won = k.done !== null && race.time > 0, hot = race.spuds?.some((s) => s.holder === i), chased = race.rockets.some((r) => r.target === i);
    const mood = k.spin > 0 || k.cry > t ? 'botta' : won ? (k.place <= 2 ? 'festa' : 'stanco') : hot || chased || k.dizzy > 0 ? 'paura' : k.boost > 0 || k.elec || k.tow > 0.5 || k.drift ? 'grinta' : 'calmo';
    m.feel(mood, dt, beside); m.head.rotation.y += m.look;
    const happy = won && k.place === 1, shaky = mood === 'paura' ? Math.sin(t * 42) * 0.035 : 0; m.head.rotation.x = mood === 'grinta' ? 0.12 : mood === 'botta' ? -0.25 + Math.sin(t * 19) * 0.2 : happy ? Math.sin(t * 11) * 0.22 : won && k.place === race.karts.length ? 0.3 : 0; m.head.rotation.z += shaky;
    const bounce = happy ? Math.abs(Math.sin(t * 8)) * 0.12 : 0, squash = k.y > 0.5 ? 0.07 : 0; m.head.scale.set(1 - squash * 0.5, 1 + squash + bounce, 1 - squash * 0.5);
  }
  /** Il kart è elastico: si schiaccia quando atterra o prende una botta, si accuccia dietro quando accelera e davanti quando frena. */
  function springy(m, k, up, dt) {
    if (!on('molla')) { if (m.spring) { m.spring = null; m.body.scale.setScalar(1); m.lean = 0; } return; }
    const s = m.spring ??= { y: 1, v: 0, x: 0, was: 0, speed: k.v, acc: 0, elec: false }, d = Math.min(0.033, dt); if (s.was > 0.3 && up <= 0.02) s.v -= 2.4; s.was = up;
    s.acc += (Math.max(-60, Math.min(40, (k.v - s.speed) / Math.max(0.004, dt))) - s.acc) * (1 - Math.exp(-dt * 7)); s.speed = k.v; if (k.elec && !s.elec) s.v -= 1.3; s.elec = !!k.elec;
    s.v += (-324 * (s.y - 1) - 16.2 * s.v) * d; s.y = Math.max(0.8, Math.min(1.2, s.y + s.v * d)); s.x *= Math.exp(-d * 9); const w = 1 / Math.sqrt(s.y); m.body.scale.set(w * (1 - s.x), s.y, w * (1 + s.x * 0.4)); m.lean = Math.max(-0.05, Math.min(0.075, -s.acc * 0.0017)) - (k.elec ? 0.018 : 0);
  }
  /** `ahead`: passi disegnati in anticipo. Uno solo toglie il ritardo dell'interpolazione: il kart si vede dov'è, non dov'era un fotogramma fa. */
  let servizio;
  function sync(now, dt, t, ahead = 0) {
    if (race.rottami && !servizio) servizio = sicurezza(stage);
    servizio?.(race);
    race.karts.forEach((k, i) => {
      const alpha = ahead && k.spin <= 0 && Math.abs(k.x - k.ox) + Math.abs(k.z - k.oz) < 3 ? now + ahead : now;
      hop(karts[i], k.dist); const m = karts[i], X = k.ox + (k.x - k.ox) * alpha, Z = k.oz + (k.z - k.oz) * alpha, up = m.up = Math.max(0, k.oy + (k.y - k.oy) * alpha), road = foot(m, X, Z, k.dist, true), swell = (k.osu ?? 0) + ((k.su ?? 0) - (k.osu ?? 0)) * alpha, low = m.low = road + swell; m.high = road + (swell + up) * 0.55; m.position.set(X, low + up, Z);
      m.scale.setScalar(m.scale.x + ((k.small > 0 ? 0.5 : 1) * race.fx.scala * (k.own?.scala ?? 1) - m.scale.x) * 0.18);
      { const h = on('ombra') ? Math.min(8, up) : 0; m.shadow.position.y = 0.07 - up / m.scale.x; m.shadow.scale.set(1 + 0.14 * h, 1, (m.shadow.z0 ??= m.shadow.scale.z) * (1 + 0.14 * h)); m.shadow.material.opacity = 0.55 * Math.exp(-0.22 * h); } // più si vola alti, più l'ombra è larga e chiara
      springy(m, k, up, dt); m.jack = (m.jack ?? 0) + ((k.box?.fase === 'fermo' ? 0.2 : 0) - (m.jack ?? 0)) * Math.min(1, dt * 12); m.position.y += m.jack; // ai box la macchina sale sui cavalletti
      m.body.rotation.x += ((k.y > 0 ? -k.vy * 0.03 : (m.lean ?? 0) - Math.atan(k.pend || 0)) - m.body.rotation.x) * 0.25;
      m.bubble.visible = k.shield > 1.5 || (k.shield > 0 && Math.sin(t * 25) > 0); m.bubble.scale.setScalar(1 + Math.sin(t * 5) * 0.03);
      m.stars.visible = k.dizzy > 0; m.stars.rotation.y = t * 5;
      m.goo.visible = k.glued > 0 && k.y < 0.5; m.goo.scale.setScalar(0.6 + k.glued * 0.3);
      const head = lerpA(k.oh, k.h, alpha); m.head0 = head;
      m.slide = (m.slide ?? 0) + (k.drift * 0.34 - (m.slide ?? 0)) * 0.16;
      // Colpito: una capriola in avanti e un giro su sé stesso, attorno al centro del kart e non alle ruote.
      const roll = k.spin > 0 && !k.caduta ? 1 - k.spin / SPIN : 0, flip = roll * roll * (3 - 2 * roll) * Math.PI * 2, mid = 0.95 * m.scale.x; if (!race.track.flat) { const [a, b] = race.track.lean(m.gi, head - m.slide, X, Z), soft = m.lx === undefined ? 1 : 1 - Math.exp(-14 * dt); m.lx = (m.lx ?? 0) + (a - (m.lx ?? 0)) * soft; m.lz = (m.lz ?? 0) + (b - (m.lz ?? 0)) * soft; } m.rotation.set(flip + (m.lx ?? 0), head - m.slide + flip, m.lz ?? 0, 'YXZ'); m.home.copy(m.position); m.shadow.visible = !flip;
      if (flip) { const f = Math.sin(flip) * mid; m.position.x -= Math.sin(m.rotation.y) * f; m.position.z -= Math.cos(m.rotation.y) * f; m.position.y += mid * (1 - Math.cos(flip)) + Math.sin(roll * Math.PI) * 1.5; }
      m.body.rotation.z += (k.steer * 0.1 * Math.min(1, k.v / 20) - (k.nudge ?? 0) * 0.3 - m.body.rotation.z) * 0.2;
      m.body.position.y = Math.abs(k.v) > 1 ? Math.sin(t * 38 + i) * (k.off ? 0.09 : 0.018) : Math.sin(t * 24 + i) * 0.012;
      for (const w of m.wheels) { w.spin.rotation.x += (k.v / 0.43) * dt; if (w.front) w.rotation.y = -k.steer * 0.42; }
      m.sw.rotation.z = -k.steer * 1.4; m.head.rotation.y = -k.steer * 0.4;
      if (m.spread) { m.spread(k.elec ? 1 : 0, dt); for (const g of m.flaps) g.rotation.z = (k.danno || 0)*.09; blinkRear(m, k.refill > 0 && Math.sin(t * 34) > 0); }
      for (const f of m.flames) { f.visible = k.boost > 0; f.scale.setScalar(0.8 + Math.random() * 0.5); }
      for (const s of m.sparks) { s.visible = k.drift !== 0 && Math.random() > 0.25; s.material.color.set(k.charge > SLIDE.huge ? '#c65cff' : k.charge > SLIDE.big ? '#ff9d1f' : k.charge > SLIDE.small ? '#ffd21f' : '#5fd0ff'); s.scale.setScalar(0.5 + Math.random()); s.rotation.set(Math.random() * 6, Math.random() * 6, 0); }
      m.visible = !(k.safe > 0 && k.spin <= 0 && Math.sin(t * 40) > 0.4);
      if (m.rich) { // sospensioni, coda e sciarpa
        const v = Math.min(1, Math.abs(k.v) / 30); m.shadow.visible = !flip && up < (on('ombra') ? 12 : 7); m.whirl?.(on('ruote') ? Math.abs(k.v) : 0);
        m.wheels.forEach((w, j) => { w.position.y = w.y0 + (k.y > 0.4 ? -0.1 : Math.sin(t * 31 + j * 2.1 + i) * (k.off ? 0.06 : 0.008) * v); });
        m.head.rotation.z = k.steer * 0.13; emote(m, k, i, dt, t); if (m.prop) m.prop.rotation.y = t * (3 + v * 40); m.head.position.y = 1.86 + Math.sin(t * 6 + i) * 0.012 + (k.done !== null && k.place === 1 ? Math.abs(Math.sin(t * 8)) * 0.07 : 0);
        if (m.ride) { m.body.rotation.set(0, 0, 0); m.ride(k, dt, t, i); }
        m.roll(); if (m.tail) { m.tail.rotation.y = -0.75 + Math.sin(t * (3 + v * 6)) * 0.16 + k.steer * 0.35; m.tail.rotation.x = Math.sin(t * 4.3) * 0.08 - v * 0.12; } m.scarf.forEach((g, j) => { g.rotation.x = 0.95 + v * 0.5 + Math.sin(t * 15 + j * 1.7) * 0.16 * (0.3 + v); g.rotation.z = Math.sin(t * 9 + j) * 0.15; });
      }
    });
    // I cubi lontani da chi gioca non si disegnano: su qualche pista sono centinaia.
    const who = race.boxes.length > 60 ? race.karts.filter((k) => k.human) : [], eyes = who.length ? who : race.karts; let many = 0;
    race.boxes.forEach((b, i) => { if (race.boxes.length > 60 && !eyes.some((k) => (k.x - b.x) ** 2 + (k.z - b.z) ** 2 < 62500)) return; cratePose.position.set(b.x, boxY[i] + 1.5 + Math.sin(t * 2.4 + i) * 0.18, b.z); cratePose.rotation.set(0.35, t * 1.6 + i, 0); cratePose.scale.setScalar(b.off <= 0 ? 1 : 0); cratePose.updateMatrix(); crates.setMatrixAt(many++, cratePose.matrix); }); crates.count = Math.max(1, many); if (!many) { cratePose.scale.setScalar(0); cratePose.updateMatrix(); crates.setMatrixAt(0, cratePose.matrix); } crates.instanceMatrix.needsUpdate = true;
    if (soldi.visible) soldi.tick(t, race.karts.some((k) => k.human) ? race.karts.filter((k) => k.human) : race.karts);
    if (race.pure) drawSicura(now, dt, t); if (podio) for (const m of karts) m.visible = false;
    drawWakes(t); crew.tick(race, dt, t, (k) => hue(k.char, k.look?.color).color);
    const seen = new Set();
    for (const s of [...(race.stars ?? []), ...(race.loose ?? [])]) {
      if (s.off > 0) continue; seen.add(s.id); if (!live.has(s.id)) { const m = starMesh(s); m.low = foot({}, s.x, s.z, s.d); stage.add(m); live.set(s.id, m); }
      const m = live.get(s.id); m.rotation.y = t * 2.4 + s.d; m.position.y = m.low + 1.5 + Math.sin(t * 3 + s.d) * 0.16; m.scale.setScalar(m.size * (s.life < 2.5 && Math.sin(t * 22) > 0 ? 0.6 : 1));
    }
    if (race.ball) { // il pallone rotola nel verso in cui va; il cerchio a terra si accende quando è in volo
      const b = race.ball; ball.ball.position.set(b.ox + (b.x - b.ox) * now, b.oy + (b.y - b.oy) * now, b.oz + (b.z - b.oz) * now); ball.roll(b.vx, b.vz, dt); const p = ball.ball.position, up = Math.max(0, p.y - 2.1);
      ball.shade.position.set(p.x, 0.09, p.z); ball.shade.scale.setScalar(1 + up * 0.05); ball.ring.position.set(p.x, 0.1, p.z); ball.ring.material.opacity = Math.min(0.85, up * 0.4); ball.ring.scale.setScalar(1 + Math.sin(t * 9) * 0.05);
      if (Math.hypot(b.vx, b.vz) > 30) effects.trail(p.x, p.y, p.z, b.from === null ? '#ffffff' : race.karts[b.from].team ? '#5aa2ff' : '#ffd84a', dt);
    }
    crown.visible = !!race.crown;
    if (race.crown) { const c = race.crown, m = c.holder === null ? null : karts[c.holder]; crown.position.set(m ? m.position.x : c.x, m ? m.low : foot(crown, c.x, c.z, c.d), m ? m.position.z : c.z); crown.top.position.y = m ? m.up + 2.55 * m.scale.x : 1.1 + Math.sin(t * 3) * 0.2; crown.top.rotation.y = m ? m.rotation.y : t * 2; crown.top.scale.setScalar(m ? 0.62 * m.scale.x : 1.3); crown.beam.position.y = crown.top.position.y + (m ? 1.1 * m.scale.x : 1.9); }
    race.karts.forEach((k, i) => {
      if (k.prey === null || k.pull <= 0) return; const id = `traino${i}`; seen.add(id); if (!live.has(id)) { const m = mesh(ropeGeo, ropeMat); stage.add(m); live.set(id, m); }
      const a = karts[i].position, b = karts[k.prey].position, m = live.get(id); m.position.set((a.x + b.x) / 2, 1 + (a.y + b.y) / 2, (a.z + b.z) / 2); m.lookAt(b.x, 1 + b.y, b.z); m.scale.set(1 + Math.sin(t * 40) * 0.5, 1 + Math.sin(t * 40) * 0.5, Math.max(0.1, a.distanceTo(b)));
    });
    // La patata bollente sta sopra la testa di chi l'ha: più la miccia è corta, più pulsa.
    for (const s of race.spuds ?? []) {
      if (s.holder === null) continue; const id = `patata${s.id}`, k = karts[s.holder]; seen.add(id); if (!live.has(id)) { const m = spudProto(); stage.add(m); live.set(id, m); }
      const m = live.get(id), hurry = Math.max(0, 1 - s.fuse / 7), beat = Math.sin(t * (6 + hurry * 26)); m.position.set(k.position.x, k.position.y + 3.15 * k.scale.x + Math.abs(Math.sin(t * 7)) * 0.16, k.position.z); m.rotation.set(Math.sin(t * 5) * 0.16, t * 2, Math.cos(t * 4) * 0.16); m.scale.setScalar(1 + beat * 0.05 + hurry * (0.25 + beat * 0.13)); m.skin.emissiveIntensity = 0.02 + hurry ** 2 * (0.5 + beat * 0.45); effects.steam(m.position.x, m.position.y + 0.75, m.position.z, dt, hurry);
    }
    for (const o of race.peels) { seen.add(o.id); if (!live.has(o.id)) { const m = peelProto(); settle(m, o.x, 0.04, o.z, o.id * 2.4, o.d); stage.add(m); live.set(o.id, m); } live.get(o.id).scale.setScalar(Math.min(1.12, 0.3 + (45 - o.life) * 4, o.life * 2)); }
    for (const o of race.glues) { seen.add(o.id); if (!live.has(o.id)) { const m = glueProto(); settle(m, o.x, 0.06, o.z, o.id, o.d); stage.add(m); live.set(o.id, m); } live.get(o.id).scale.setScalar(Math.min(1, o.life / 0.6, (14 - o.life) / 0.25 + 0.15)); }
    for (const r of race.rockets) { seen.add(r.id); if (!live.has(r.id)) { const m = rocketProto(); stage.add(m); live.set(r.id, m); } settle(live.get(r.id), r.x, 0.95, r.z, r.h, r.d); }
    for (const b of race.bombs) { seen.add(b.id); if (!live.has(b.id)) { const m = bombProto(); stage.add(m); live.set(b.id, m); } const m = live.get(b.id); m.position.set(b.x, foot(m, b.x, b.z, b.d) + b.y, b.z); m.rotation.y = b.id; m.fuse.scale.setScalar(0.7 + Math.random()); m.scale.setScalar(b.life < 1.3 ? 1.2 + Math.sin(t * 34) * 0.2 : 1); }
    // Il Pacco Finto è una scatola vera a testa in giù che gira al contrario: chi guarda bene se ne accorge.
    for (const o of race.fakes) { seen.add(o.id); if (!live.has(o.id)) { const m = new THREE.Mesh(crateGeo, crateMat); m.castShadow = true; m.pop = 0; stage.add(m); live.set(o.id, m); } const m = live.get(o.id); m.pop = Math.min(1, m.pop + dt * 5); m.position.set(o.x, foot(m, o.x, o.z, o.d) + 1.5 + Math.sin(t * 2.4 + o.id) * 0.18, o.z); m.rotation.set(Math.PI + 0.35, t * 1.6 + o.id, 0); m.scale.setScalar(m.pop * Math.min(1, o.life * 2)); }
    race.movers.forEach((o, i) => { const m = movers[i]; settle(m, o.x, m.roll ? 0 : Math.abs(Math.sin(t * 7 + i)) * 0.25, o.z, o.h - (Math.PI / 2) * o.dir, o.d); if (m.roll) m.roll.rotation.x = (o.lat * o.dir) / (m.r ?? 1.4); });
    for (const [id, m] of live) if (!seen.has(id)) { stage.remove(m); live.delete(id); }
    for (let i = booms.length - 1; i >= 0; i--) { const b = booms[i]; b.life -= dt; b.scale.setScalar(1 + (0.45 - b.life) * b.grow); b.material.opacity = Math.max(0, b.life / 0.45); if (b.life <= 0) { stage.remove(b); booms.splice(i, 1); } }
  }
  const clash = (x, z, n, d) => { const low = foot({}, x, z, d); effects.clash(x, z, n, low); for (const m of karts) if (Math.abs((m.low ?? 0) - low) < 5 && (m.position.x - x) ** 2 + (m.position.z - z) ** 2 < 12) { m.jolt = Math.min(1, (m.jolt ?? 0) + n / 24); if (m.spring && on('molla')) m.spring.x = Math.min(0.09, n / 160); } };
  const splash = (x, z, d) => effects.splash(x, z, race.track.mare ?? foot({}, x, z, d));
  const confetti = (x, y, z, n, d) => effects.confetti(x, y, z, n, foot({}, x, z, d));
  function boom(x, z, big, d) { const low = foot({}, x, z, d); effects.burst(x, z, big, low); shake = big ? 0.5 : 0.25; const b = mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffb21a', transparent: true }), x, low + 0.4, z); b.life = 0.45; b.grow = big ? 27 : 13; booms.push(b); stage.add(b); }

  /** Onda d'aria del Soffio. */
  function gust(x, z, d) { const low = foot({}, x, z, d); for (const [i, c] of ['#7dd3fc', '#ffffff'].entries()) { const b = mesh(ringGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true }), x, low + 0.7 + i * 0.7, z); b.life = 0.45; b.grow = 19 - i * 4; booms.push(b); stage.add(b); } }

  let shake = 0;
  /** `high`: riquadro piccolo (tre o quattro giocatori), la telecamera sale per vedere oltre il kart. */
  function chase(cam, slot, dt, high) {
    const k = race.karts[slot], m = karts[slot], aim = k.drift ? m.head0 - k.drift * 0.12 : m.head0;
    if (cam.fresh) { cam.yaw = aim; cam.fresh = false; }
    // Allo stadio la vista si gira un po' verso il pallone, senza togliere di vista dove si va.
    let want = aim; if (race.ball && race.ended === null) { const p = ball.ball.position, q = Math.atan2(p.x - m.home.x, p.z - m.home.z) - aim, off = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(off) < 1.9) want = aim + Math.max(-0.42, Math.min(0.42, off * 0.45)); }
    cam.yaw = lerpA(cam.yaw, want, 1 - Math.exp(-(race.ball ? 6 : 8) * dt));
    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), back = (high ? 8.8 : m.two ? 6.3 : 7.6) + k.v * 0.03 + (race.ball ? 2 : 0);
    // In salita si guarda verso la cima, in discesa verso il fondo; sulle curve inclinate anche l'orizzonte si piega un po'.
    let up = 0; if (!race.track.flat) { const [a, b] = race.track.lean(m.gi, cam.yaw, m.home.x, m.home.z), soft = cam.slope === undefined ? 1 : 1 - Math.exp(-5 * dt); cam.slope = (cam.slope ?? 0) + (-a - (cam.slope ?? 0)) * soft; cam.bank = (cam.bank ?? 0) + (b - (cam.bank ?? 0)) * soft; up = cam.slope; }
    const at = m.home, lift = m.high; // sui salti la camera sale solo per metà: si vede il kart che vola
    cam.position.set(at.x - fx * back, (high ? 5.9 : m.two ? 3.3 : 4.0) + lift - up * back * 0.7 + (race.ball ? 0.9 : 0), at.z - fz * back);
    // Si guarda un poco dentro la curva che arriva, così la corda si vede prima; la botta è una scossa morbida che si spegne da sola.
    let peek = 0; m.jolt = Math.max(0, (m.jolt ?? 0) - dt * 1.8);
    if (on('sguardo')) { const T = race.track, c = k.done === null ? T.curv[(k.idx + Math.round((16 + Math.abs(k.v) * 0.42) / T.step)) % T.N] : 0, to = Math.max(-1, Math.min(1, c * 70)) * 0.62 + k.steer * 0.2; cam.peek = (cam.peek ?? 0) + (to - (cam.peek ?? 0)) * (1 - Math.exp(-dt * 3)); peek = cam.peek; const j = m.jolt * m.jolt + (k.off && k.v > 10 ? 0.12 : 0) + shake * shake, t = performance.now() / 1000; cam.position.x += (Math.sin(t * 47) + Math.sin(t * 71 + 1)) * 0.055 * j; cam.position.y += (Math.sin(t * 53 + 2) + Math.sin(t * 83)) * 0.045 * j; cam.roll = Math.sin(t * 39 + 4) * 0.012 * j; }
    else { cam.peek = 0; cam.roll = 0; const j = shake * 0.35 + (k.off && k.v > 10 ? 0.03 : 0); cam.position.x += (Math.random() - 0.5) * j; cam.position.y += (Math.random() - 0.5) * j; }
    (cam.userData.pace ??= new THREE.Vector3()).set(Math.sin(k.dir ?? m.head0) * k.v, 0, Math.cos(k.dir ?? m.head0) * k.v);
    cam.lookAt(at.x + fx * 5 - fz * peek, 1.5 + lift + up * 5, at.z + fz * 5 + fx * peek); if (cam.roll) cam.rotateZ(cam.roll); if (m.two) cam.rotateZ(-(m.bike.roll ?? 0) * (k.caduta ? 0.05 : 0.13)); if (!race.track.flat) cam.rotateZ(-cam.bank * 0.45); // in piega si piega un poco anche l'orizzonte
    const fov = (cam.aspect < 1.2 ? 74 : 64) + (k.boost > 0 ? 11 : k.elec ? 12 : k.tow * 5); cam.fov += (fov - cam.fov) * (1 - Math.exp(-6 * dt)); cam.updateProjectionMatrix();
  }
  /** Dove cade sullo schermo il punto `ahead` metri davanti al kart `i`, in frazioni della vista. */
  const aimed = new THREE.Vector3(), spot = (i, y = 0, ahead = 0) => { const o = race.karts[i], q = aimed.set(o.x + Math.sin(o.home ?? o.h) * ahead, (karts[i].low ?? 0) + y, o.z + Math.cos(o.home ?? o.h) * ahead).project(cams[0]); return [(q.x + 1) / 2, (1 - q.y) / 2]; };
  /** Regia dello stadio: dalla tribuna, segue il pallone. */
  function tribune(cam) { const p = ball.ball.position; cam.fov = 46; cam.position.set(44, 27, p.z * 0.45); cam.lookAt(p.x * 0.75, 0.5, p.z * 0.85); cam.updateProjectionMatrix(); }
  function orbit(cam, t, on) {
    const k = karts[on ?? Math.floor(t / 9) % karts.length], low = k.low ?? 0, a = t * 0.16; cam.fov = 52;
    cam.position.set(k.position.x + Math.sin(a) * 14, 5.5 + low, k.position.z + Math.cos(a) * 14); cam.lookAt(k.position.x, 1 + low, k.position.z); cam.updateProjectionMatrix();
  }

  /** Ciò che si aggiunge a un riquadro nell'immagine finale: velocità ai bordi, sole nell'obiettivo, sfondo sfocato quando si guarda qualcuno (`star`) fermi. */
  function extras(v, i, cam, pw, ph, metre, many) {
    if (v.slot !== null && many <= 4) { const k = race.karts[v.slot], m = karts[v.slot], to = on('velocita') && k.done === null ? (k.elec ? 1 : k.tow * 0.3) : 0; m.hurry = (m.hurry ?? 0) + (to - (m.hurry ?? 0)) * 0.12; if (m.hurry > 0.02) finish.rush(i, v.x + v.w / 2, 1 - v.y - v.h / 2, v.w / 2, v.h / 2, m.hurry); }
    if (many > 1) return;
    if (on('lente') && !world.W.night && weather.now.grey < 0.5) { const front = cam.getWorldDirection(gaze).dot(world.sun); if (front > 0.2) { toKart.copy(cam.position).addScaledVector(world.sun, 500).project(cam); const off = Math.max(Math.abs(toKart.x), Math.abs(toKart.y)); finish.flare(toKart.x * 0.5 + 0.5, toKart.y * 0.5 + 0.5, (1 - THREE.MathUtils.smoothstep(off, 0.85, 1.05)) * (1 - weather.now.grey * 2) * 0.9); } }
    if (v.pose && v.star !== undefined && on('sfocato') && karts[v.star]?.visible) {
      const m = karts[v.star]; cam.getWorldDirection(gaze).setY(0).normalize(); const far = toKart.copy(cam.position).addScaledVector(gaze, 1e4).project(cam).y; toKart.copy(m.position).project(cam); const foot = toKart.y;
      const parts = []; for (const x of v.film ? karts.filter((q) => q.visible) : [m]) x.traverse((o) => { if (o !== x.shadow && (o.isMesh || o.isInstancedMesh)) { o.layers.enable(3); parts.push(o); } }); // nel replay restano nitide tutte le macchine
      const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; finish.shape(stage, cam); renderer.shadowMap.autoUpdate = auto; for (const o of parts) o.layers.disable(3);
      finish.focus(foot * 0.5 + 0.5, far * 0.5 + 0.5, v.film ? 0.6 : 1);
    }
  }

  /** views: [{ slot, x, y, w, h }] in frazioni di schermo, y dall'alto; slot null = panoramica, `pose` = inquadratura decisa da chi chiama. */
  function render(views, dt, t) {
    const w = canvas.clientWidth, hh = canvas.clientHeight, size = renderer.getSize(new THREE.Vector2()), sharp = pixelRatio(LEVELS[0], w, hh, views.length, devicePixelRatio), q = Math.min(sharp, pixelRatio(detail, w, hh, views.length, devicePixelRatio));
    // La tela resta alla misura piena: cambia solo la scena, che poi si ingrandisce.
    if (Math.abs(renderer.getPixelRatio() - sharp) > 0.001) renderer.setPixelRatio(sharp); clock.start();
    if (size.x !== w || size.y !== hh) renderer.setSize(w, hh, false);
    world.tick(t, cheerFor(dt)); effects.tick(dt, race, karts, world.W); shake = Math.max(0, shake - dt * 1.4); finish.size(Math.round(w * q), Math.round(hh * q)); finish.glow = detail > 0.7; renderer.setScissorTest(false);
    weather.tick(dt, avanti(race)); finish.mood(on('tinta') ? world.W.tinta : null); finish.now = t; finish.calm(); finish.flare(0, 0, 0); finish.focus(0, 1, 0);
    { let n = 0; for (const [i, k] of race.karts.entries()) if (n < 8 && on('erba') && !race.track.arena && Math.abs(k.lat) > race.track.half - 1.5) CARS.value[n++].set(karts[i].position.x, karts[i].position.z, Math.min(1, 0.35 + Math.abs(k.v) / 14)); for (; n < 8; n++) CARS.value[n].z = 0; }
    RIM.value.copy(rim); if (untried) { untried = false; rehearse(); }
    stage.updateMatrixWorld(); turn++; // una volta sola, non per ogni riquadro
    views.forEach((v, i) => {
      const cam = cams[i], pw = Math.round(v.w * w), ph = Math.round(v.h * hh), px = Math.round(v.x * w), py = Math.round((1 - v.y - v.h) * hh);
      cam.aspect = pw / ph; if (cam.view?.enabled) cam.clearViewOffset(); if (v.pose) v.pose(cam, t, pw, ph); else if (v.slot === null) (race.ball ? tribune(cam) : orbit(cam, t, v.on)); else chase(cam, v.slot, dt, v.h < 1);
      sky.position.copy(cam.position); sky.updateMatrixWorld(); if (race.pure) linea(v.slot);
      // Chi segue da vicino non deve coprire la visuale: in gara si vede in trasparenza, nelle panoramiche non si disegna.
      const many = views.length > 4; if (many) cam.getWorldDirection(gaze); const shown = karts.map((m) => m.visible), veiled = []; karts.forEach((m, j) => { const far = m.position.distanceTo(cam.position); if (many && j !== v.slot && m.visible && (far > 170 || (far > 6 && toKart.subVectors(m.position, cam.position).dot(gaze) < 0))) { m.visible = false; hidden.push(m); } if (m.specks) for (const o of m.specks) o.visible = !many || far < 100 * VIEW.k; if (j !== v.slot && m.visible) { if (v.slot === null) { if (far < 5.5) { m.visible = false; hidden.push(m); } } else if (far < 10) veiled.push(m); } if (m.trifles) for (const o of m.trifles) o.visible = far < 34 * VIEW.k; if (m.badge) m.badge.visible = far > 10 && v.slot !== null && j !== v.slot && (!!race.ball || (race.karts[j].scuderia ? race.karts[j].scuderia === race.karts[v.slot].scuderia : race.karts[j].team === race.karts[v.slot].team)); });
      const metre = (ph * q) / (2 * Math.tan((cam.fov * Math.PI) / 360)); cam.updateMatrixWorld(); const crowded = views.length > 6; VIEW.k = Math.min(1, Math.max(views.length > 12 ? 0.17 : crowded ? 0.22 : many ? 0.32 : 0.45, v.h * hh / (views.length > 2 ? 1000 : 800))) * Math.min(1, 0.35 + detail * 0.434) * share; VIEW.tiny = (2.8 - detail) / share ** 2; VIEW.dark = detail > 0.7 && !many; const fresh = aimShadow(cam, views.length > 2, i > 0, many, roomy && views.length < 3 && detail > 1.2 && on('lontane')); renderer.shadowMap.autoUpdate = fresh; world.aria?.({ stage, sun, hemi, haze, sky }, i, cam, dt); world.around(i, cam, fresh && !many ? sun.target.position : null, detail > 0.9 && !crowded, metre, views.length > 2 && (many ? (i + turn) % 4 !== 0 : (i + turn) % 2 === 0) && v.slot !== null && fast[i] === v.slot && own[i] === fresh, reach + 4); fast[i] = v.slot; own[i] = fresh; effects.lens(metre); world.mirror?.(renderer, stage, cam, views.length < 3 && detail > 0.9); if (!i) finish.beam(world.W.luce.shafts, world.sun, cam, views.length);
      extras(v, i, cam, pw, ph, metre, views.length);
      finish.view(Math.round(px * q), Math.round(py * q), Math.round(pw * q), Math.round(ph * q)); for (const [n, m] of veiled.entries()) veiled[n] = ghost(m); renderer.render(stage, cam); for (const f of veiled) f();
      karts.forEach((m, j) => { m.visible = shown[j]; }); hidden.length = 0;
    });
    renderer.shadowMap.autoUpdate = true;
    RIM.value.set(0); finish.show(views.length, q / sharp); clock.stop(); // ritratti e garage restano con la loro luce
  }
  return { premia, podio: (calma) => podio?.tick((performance.now() - podio.at) / 1000, calma) ?? [], setRace, setQuality, prepare, ready, spot, model: (i) => karts[i], get world() { return world; }, sync, render, gpu: clock.read, weather: weather.now, boom, gust, confetti, clash, splash, cade: (i) => { karts[i].jolt = 1.35; }, setPhantom, movePhantom, cam: (i) => cams[i], renderer, stage, sun };
}
