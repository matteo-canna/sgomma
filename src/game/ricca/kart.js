// Kart e pilota della grafica ricca, fatti in Blender (modelli/kart.py e modelli/piloti.py). Avanti = +z; le ruote stanno dove le mette la simulazione.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CHARS } from '../characters.js';
import { CLOCK, enrich, put, std, tint } from './base.js';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import { stickerSvg } from '../../garage.js';
import { DARK, fuse, lighten, load, model, painted, painted9, piece } from './modelli.js';
import { hue, teamOf } from '../../colori.js';
import { mountMoto, number } from './moto.js';

/** Il kart di serie è «classico», che si scarica dal sito; le carrozzerie del garage montano ancora il telaio «kart». Finché classico non è arrivato si corre con quello. */
const wheels = (look) => { const t = teamOf(look?.color); return t && (t.moto ? 'moto' : 'monoposto'); }; // su che cosa si corre con questa livrea
const chassisOf = (look) => (wheels(look) && model(wheels(look)) ? wheels(look) : look?.body || !model('classico') ? 'kart' : 'classico'), PATIENCE = 1500;
/** Gli atlanti che servono a vestire questi kart: { char, look }. */
export const wardrobe = (karts) => [...new Set(['kart', ...karts.flatMap(({ char, look }) => [char, wheels(look) ?? look?.body, look?.hat && 'cappelli'])].filter(Boolean))];
export const dressReady = (karts) => Promise.all([...wardrobe(karts).map(load), karts.some((k) => !k.look?.body) && !model('classico') && Promise.race([load('classico'), new Promise((r) => setTimeout(r, PATIENCE))])]);
/** La rana ha gli occhi in cima alla testa: il cappello sta dietro, più piccolo. */
const FIT = { rana: { y: 0.2, z: -0.2, s: 0.78 }, squalo: { y: 0.1, z: 0.12, s: 0.8 }, unicorno: { y: 0.05, z: -0.05, s: 0.97 } };
const HATS = { coroncina: 'Coroncina', cilindro: 'Cilindro', elica: 'Berretto', cuoco: 'Cuoco', pirata: 'Pirata', mago: 'Mago', casco: 'Casco', fiore: 'Fiore' };
const NEAR = 30; // metri entro cui un kart si vede a dettaglio pieno, a schermo intero

/** Palpebre: tinta di ogni pilota e posto degli occhi, come in modelli/piloti.py. Una calotta sola per i due occhi, che gira sul loro asse. */
const LIDS = { volpe: ['#d9600f'], orso: ['#74401f'], rana: ['#2f9f42', 0.31, 0.4, 0.2, 1.05, 0.22], pinguino: ['#26365f', 0.205, 0.115, 0.395], leone: ['#e0a02a'], maiale: ['#f07ba6'], gatto: ['#8450dc', 0.215, 0.115, 0.42, 1.04], coniglio: ['#f0dfc8', 0.205, 0.115, 0.39], panda: ['#2b2f39'], elefante: ['#7f9fc6'], gufo: ['#a8632a', 0.215, 0.115, 0.42, 1.2, 0.22], camaleonte: ['#8fcb1c', 0.44, 0.15, 0.33, 0.8, 0.62], squalo: ['#3a6c8c', 0.33, 0.13, 0.33, 0.94, 0.5], unicorno: ['#eec4dc', 0.21, 0.13, 0.4], scimmia: ['#a8683c', 0.2, 0.12, 0.45], mucca: ['#e8c8b4'] }, lidGeo = new Map();
function lids(id) {
  const [tone, x = 0.215, y = 0.115, z = 0.42, k = 1, yaw = 0.3] = LIDS[id];
  if (!lidGeo.has(id)) lidGeo.set(id, mergeGeometries([1, -1].map((s) => new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.157 * k, 0.188 * k, 0.142 * k).rotateY(yaw * s).translate(x * s, 0, 0))));
  const o = new THREE.Mesh(lidGeo.get(id), std(tone, { roughness: 0.8 })); o.position.set(0, y, z); return o;
}
/** Quanto sono abbassate le palpebre (radianti): 0 = a riposo, sotto le ciglia già scolpite; 1,5 = chiuse. */
const MOODS = { calmo: 0, grinta: 0.3, botta: 1.5, festa: 1.15, paura: -0.5, stanco: 0.85 };

const frames = {}, lights = {};
const chassis = (base) => frames[base] ??= fuse([model(base).parts.Scocca, model(base).parts.Motore]);
/** Fari: metà distanza, altezza, avanti, raggio, spessore. Le carrozzerie del garage hanno i loro. */
const HEAD = { kart: [0.37, 0.57, 1.985, 0.1, 0.06], classico: [0.325, 0.545, 2.05, 0.066, 0.03] };
/** La monoposto: ruote [mezza carreggiata, avanti, altezza, larghezza, grandezza], testa del pilota, volante, targa, scarico. */
const MONO = { wheels: [[1.06, 1.95, 0.48, 0.8, 1], [1.03, -1.75, 0.49, 1.12, 1.02]], head: [0.62, 0.02, -0.06], sw: [0.88, 0.36, -0.5], tag: [0.86, -2.53, 0.56], jet: [0.0, 0.64, -2.5], flaps: { AlaDavanti: [0.235, 2.84, -0.42, 0.022], AlaDietro: [1.41, -2.965, -0.62] } }; // `flaps`: perno [altezza, avanti] quanto gira l'ala quando si apre e quanto si solleva, per non toccare quella fissa
/** Fari e fanalini in un solo pezzo, più accesi del bianco: fanno scattare il bagliore. */
const lamps = (garage, base) => {
  if (base === 'monoposto') return new THREE.Mesh(lights.mono ??= mergeGeometries([tint(new THREE.BoxGeometry(0.11, 0.13, 0.03).translate(0, 0.47, -2.5), (q, c) => c.setRGB(2.9, 0.08, 0.06)), ...[1, -1].map((s) => tint(new THREE.BoxGeometry(0.014, 0.24, 0.012).translate(0.673 * s, 1.09, -3.039), (q, c) => c.setRGB(2.4, 0.08, 0.06)))]), GLOW);
  const key = garage ? 'garage' : base, at = garage ? null : HEAD[base]; if (!lights[key]) {
    const list = []; for (const s of [1, -1]) { list.push(tint(new THREE.BoxGeometry(0.3, 0.11, 0.05).translate(0.78 * s, 0.58, -1.965), (q, c) => c.setRGB(2.6, 0.09, 0.07))); if (at) list.push(tint(new THREE.SphereGeometry(1, 14, 10).scale(at[3], at[3], at[4]).translate(at[0] * s, at[1], at[2]), (q, c) => c.setRGB(1.9, 1.75, 1.35))); }
    lights[key] = mergeGeometries(list);
  }
  return new THREE.Mesh(lights[key], GLOW);
};
const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true }), DIM = new THREE.MeshBasicMaterial({ vertexColors: true, color: '#241012' });
/** Il fanalino delle monoposto lampeggia mentre la batteria si ricarica, come sulle vere. */
export const blinkRear = (k, off) => { if (k.jet) k.glow.material = off ? DIM : GLOW; };

const plates = new Map();
function plate(n) {
  if (!plates.has(n)) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#fff3dc'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#16181d'; x.font = "104px 'Folle', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 72, 114);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; plates.set(n, std('#c9c4bc', { map: t, roughness: 0.6 })) /* non bianca: col sole addosso il numero si leggerebbe male */;
  }
  return plates.get(n);
}

// L'adesivo: due sui parafanghi, che si vedono sempre da dietro, e uno sul muso, steso sulla forma della carrozzeria.
const fender = [1, -1].map((s) => {
  const g = new THREE.PlaneGeometry(0.46, 0.46, 2, 8), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const a = 0.62 + p.getY(i) / 0.625, x = p.getX(i); p.setXYZ(i, 1.06 * s - x, 0.47 + 0.627 * Math.sin(a), -1.1 - 0.627 * Math.cos(a)); n.setXYZ(i, 0, Math.sin(a), -Math.cos(a)); }
  return g;
});
/** Dove guarda il muso di ogni carrozzeria: punto, inclinazione all'indietro, misura. */
const SNOUT = { monoposto: [.86, 1.35, 1.42, .42], classico: [0.8, 1.45, 1.25, 0.44], kart: [0.84, 1.42, 1.25, 0.46], vasca: [0.62, 1.88, 0.1, 0.5], scarpa: [0.68, 1.86, 0.75, 0.42], razzino: [1.12, 1.24, 1.2, 0.42], barca: null, divano: [0.68, 1.98, 0.05, 0.5], carrello: [0.92, 2.04, 0, 0.42] };
const noses = new Map(), stickers = new Map();
function nose(body, g) {
  if (!noses.has(body)) {
    const at = SNOUT[body]; let d = null;
    if (body === 'carrello') d = new THREE.PlaneGeometry(at[3], at[3]).translate(0, at[0], at[1]);
    else if (at) { const near = new THREE.BufferGeometry(); near.attributes = g.attributes; near.setIndex(new THREE.BufferAttribute(g.index.array.slice(0, g.cut), 1)); d = new DecalGeometry(new THREE.Mesh(near), new THREE.Vector3(0, at[0], at[1]), new THREE.Euler(-at[2], 0, 0), new THREE.Vector3(at[3], at[3], 0.5)); }
    noses.set(body, d);
  }
  return noses.get(body);
}
function decal(id) {
  if (!stickers.has(id)) { const map = new THREE.TextureLoader().load(`data:image/svg+xml,${encodeURIComponent(stickerSvg(id, 256))}`); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; stickers.set(id, new THREE.MeshStandardMaterial({ map, roughness: 0.35, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); }
  return stickers.get(id);
}

const whirlGeo = new THREE.CircleGeometry(0.312, 28); let whirl = null;
/** Un cerchio che gira forte: anelli sfumati di metallo scuro attorno al dado. */
function whirlSkin() {
  if (whirl) return whirl; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (const [r, a] of [[64, 'rgba(22,24,29,.96)'], [60, 'rgba(70,75,84,.95)'], [55, 'rgba(38,41,48,.95)'], [44, 'rgba(52,56,64,.94)'], [33, 'rgba(34,37,43,.95)'], [22, 'rgba(58,62,70,.96)'], [12, 'rgba(24,26,31,1)'], [6, 'rgba(150,156,166,1)']]) { const g = x.createRadialGradient(64, 64, Math.max(0, r - 9), 64, 64, r); g.addColorStop(0, a); g.addColorStop(1, a.replace(/,[\d.]+\)$/, ',0.55)')); x.fillStyle = g; x.beginPath(); x.arc(64, 64, r, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (whirl = std('#ffffff', { map: t, transparent: true, depthWrite: false, roughness: 0.4, metalness: 0.3 }));
}
const plaque = new THREE.PlaneGeometry(0.38, 0.38);
const flameGeo = [[0.23, 1.5], [0.12, 0.9]].map(([r, l]) => new THREE.ConeGeometry(r, l, 14, 1, true).translate(0, l / 2, 0));
const flameMat = [['#ff7a12', 3], ['#fff0a0', 5]].map(([col, hot]) => new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(hot), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }));

/** Fiamme del turbo: nucleo quasi bianco, bordo che sfuma, coda che trema, e la loro luce per terra. Coprono un poco lo sfondo, così si vedono anche sulle strade chiare. Vanno messe dopo `dress`. */
let fire = null;
export function torch(k) {
  if (!k.rich) return;
  fire ??= {
    jet: new THREE.SphereGeometry(1, 18, 14).scale(0.3, 1.05, 0.3).translate(0, 0.95, 0), pool: new THREE.PlaneGeometry(4.6, 5.6).rotateX(-Math.PI / 2),
    hot: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: CLOCK },
      vertexShader: 'varying vec3 n,e,ax; varying float l; uniform float uT; void main(){ l=clamp(position.y/2.,0.,1.); ax=(modelViewMatrix*vec4(0.,1.,0.,0.)).xyz; vec3 p=position; p.xz*=mix(1.2,.45,l); float w=l*l*.16; p.x+=sin(uT*47.-l*9.+modelMatrix[3].x)*w; p.z+=cos(uT*39.-l*8.)*w; vec4 q=modelViewMatrix*vec4(p,1.); n=normalMatrix*normal; e=-q.xyz; gl_Position=projectionMatrix*q; }',
      fragmentShader: 'varying vec3 n,e,ax; varying float l; uniform float uT; void main(){ vec3 E=normalize(e); float c=abs(dot(normalize(n),E)),u=dot(normalize(ax),E),o=mix(1.-l*l,c,u*u),b=.86+.14*sin(l*26.-uT*70.),h=c*sqrt(c)*o*b; vec3 k=mix(vec3(1.7,.42,.03),vec3(3.,1.35,.2),smoothstep(.02,.25,h)); k=mix(k,vec3(4.2,3.5,2.3),smoothstep(.25,.6,h)); float A=smoothstep(.08,.5,c)*pow(max(o,0.),.6); gl_FragColor=vec4(k*A,A*.8); }' }),
    warm: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: CLOCK }, vertexShader: 'varying vec2 p; void main(){ p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 p; uniform float uT; void main(){ float a=max(0.,1.-dot(p,p)); gl_FragColor=vec4(vec3(1.,.36,.07)*a*a*(.42+.07*sin(uT*53.)),1.); }' }),
  };
  for (const f of k.flames) k.body.remove(f);
  k.flames = [1, -1].map((s) => { const f = put(fire.jet, fire.hot, k.jet ? 0.1 * s : 0.5 * s, k.jet ? k.jet[1] : 0.99, k.jet ? k.jet[2] : -2.06, [-Math.PI / 2 - 0.12, 0, 0]); k.body.add(f); return f; });
  const g = put(fire.pool, fire.warm, 0, 0.02, k.jet ? -2.6 : -3); k.shadow.add(g); k.flames.push(g); // appesa all'ombra: resta a terra anche nei salti
  for (const f of k.flames) f.visible = false;
}

/** Copia di un materiale che si dirada a puntini avvicinandosi a chi guarda: sotto i quattro metri si comincia a vedere attraverso. */
const veils = new WeakMap(), spirits = new WeakMap();
/** `spirit`: puntini fissi, per il kart trasparente del record. */
function veil(m, spirit = false) {
  if (m.isShaderMaterial || m.isSpriteMaterial) return null;
  const kept = spirit ? spirits : veils; if (!kept.has(m)) {
    const v = m.clone(), key = m.customProgramCacheKey();
    v.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n { float zV=1./gl_FragCoord.w; if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>' + (spirit ? '.42*smoothstep(3.,9.,zV)' : '(.3+.7*smoothstep(1.9,4.2,zV))*smoothstep(.5,1.6,zV)') + ') discard; }'); if (spirit) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,vec3(.55,.85,1.)*(.35+dot(outgoingLight,vec3(.33))),.55);\n#include <opaque_fragment>'); };
    v.customProgramCacheKey = () => `velo-${spirit}-${key}`; kept.set(m, v);
  }
  return kept.get(m);
}
/** Veste da fantasma del record: trasparente, azzurrino, senza ombra. */
export function spirit(k) { k.traverse((o) => { if (!o.material) return; const v = veil(o.material, true); o.castShadow = false; if (v) o.material = v; else o.visible = false; }); k.shadow.visible = false; return k; }
/** Mette il velo a un kart che sta per coprire la visuale; restituisce la funzione che lo toglie. Il kart resta visibile, e la sua ombra pure. */
export function ghost(k) {
  const was = []; k.traverse((o) => { if (!o.material) return; const v = veil(o.material); was.push([o, o.material, o.visible]); if (v) o.material = v; else o.visible = false; });
  return () => { for (const [o, m, seen] of was) { o.material = m; o.visible = seen; } };
}

/** Solo la testa di un pilota, col suo cappello: per chi sta in piedi, sul podio. Vuole il modello già caricato. */
export function makeHead(id, look = {}, play = false) {
  const driver = model(id), g = new THREE.Group(); if (!driver) return null; const add = (o) => { o.castShadow = true; return o; }; g.add(add(piece(driver.parts.Testa, driver.plain, NEAR))); g.lids = lids(id); g.add(g.lids); g.lids.visible = false; // occhi ben aperti, come a riposo
  const hats = look.hat ? model('cappelli') : null; if (hats) { const felt = painted(hue(id, look.color).color, false, 'cappelli'), worn = new THREE.Group(), fit = FIT[id]; worn.add(add(piece(hats.parts[HATS[look.hat]], felt, NEAR))); if (play && look.hat === 'elica') { g.prop = piece(hats.parts.Elica, felt, NEAR, 0, 0.95, 0); worn.add(g.prop); } if (fit) { worn.position.set(0, fit.y, fit.z); worn.scale.setScalar(fit.s); } g.add(worn); }
  return g;
}

/** Gli occhi: si stringono, si chiudono, si voltano verso chi passa. */
function faces(k) {
  k.look = 0; k.mood = 'calmo'; k.feel = (mood, dt, side = 0) => {
    k.blink -= dt; if (k.blink < -0.13) k.blink = 1.6 + Math.random() * 3.4; const to = k.blink < 0 ? 1.5 : MOODS[mood] ?? 0, f = 1 - Math.exp(-dt * (k.blink < 0 || mood === 'botta' ? 38 : 13)); k.lids.rotation.x += (to - 0.55 - k.lids.rotation.x) * f; k.lids.visible = k.lids.rotation.x > -0.5; k.look += (side - k.look) * (1 - Math.exp(-dt * 7)); k.mood = mood;
  };
}
/** Il numero sul cupolino, steso sulla sua curva. */
let brow = null;
function browOf(g) { if (!brow) { const near = new THREE.BufferGeometry(); near.attributes = g.attributes; near.setIndex(new THREE.BufferAttribute(g.index.array.slice(0, g.cut), 1)); brow = new DecalGeometry(new THREE.Mesh(near), new THREE.Vector3(0, 1.4, 1.27), new THREE.Euler(-1.02, 0, 0), new THREE.Vector3(0.2, 0.2, 0.2)); } return brow; }
/** Veste una moto: il pilota in sella è lo stesso del kart, con la tuta della squadra. I pezzi li muove moto.js. */
function dressMoto(k, id, look, driver) {
  const team = teamOf(look.color), own = model('moto').parts; k.body.clear(); for (const w of k.wheels) k.remove(w); k.wheels.length = 0; for (const s of k.sparks) k.remove(s); k.sparks.length = 0;
  k.two = true; k.busto = null; k.flaps = []; k.jet = null; k.sw = new THREE.Group(); k.scarf = []; k.whirl = null; k.open = 0; k.spread = () => {};
  const { crew, back } = mountMoto(k, team); k.head = makeHead(id, look, true); k.head.position.set(0, 1.86, -0.25); k.lids = k.head.lids; k.prop = k.head.prop ?? null; k.blink = 1 + Math.random() * 3; faces(k); crew.add(k.head); for (const o of k.head.children) o.castShadow = o !== k.lids;
  k.tail = null; if (driver.parts.Coda) { k.tail = new THREE.Group(); k.tail.rotation.y = -0.75; const o = piece(driver.parts.Coda, driver.plain, NEAR); o.castShadow = true; k.tail.add(o); back.add(k.tail); }
  const tag = new THREE.Mesh(browOf(own.Carena), number(CHARS.findIndex((x) => x.id === id) + 1, team.c[5] === team.c[0] ? '#ffffff' : team.c[5])); tag.matrixAutoUpdate = false; k.body.add(tag); const pose = k.pose; k.roll = () => { pose(); tag.matrix.copy(k.bodyMatrix()); tag.matrixWorldNeedsUpdate = true; };
  k.flames = []; k.shadow.scale.set(0.62, 1, 0.92); k.shadow.z0 = 0.92; k.glow = k.lampada; k.trifles = [k.lids, tag]; k.specks = [k.lampada]; k.roll(); k.rich = true; return k;
}

/** Veste un kart già montato; scudo e stelle rimangono. Finché i modelli non ci sono, tiene le forme semplici. */
function livrea(team, cfg) {
  if (!cfg || cfg.livrea === 'classica') return team;
  const c = [...team.c], notte = cfg.livrea === 'notte';
  c[0] = notte ? '#102039' : '#f6bc42'; c[1] = notte ? '#17faca' : '#fff1b1'; c[3] = team.c[0];
  return {id:team.id+'-'+cfg.livrea,c};
}

export function dress(k, id, look = {}) {
  k.shadow.material.opacity = 0.55;
  const driver = model(id), base = chassisOf(look); if (!model(base) || !driver) return enrich(k);
  if (base === 'moto') return dressMoto(k, id, look, driver);
  if (base === 'monoposto') look = { ...look, body: null, sticker: null }; const suit = look.body ? model(look.body) : null, hats = look.hat ? model('cappelli') : null, garage = suit?.parts.Scocca;
  const c = hue(id, look.color), mono = base === 'monoposto', team = mono ? livrea(teamOf(look.color),look.formula) : null, metal = mono ? painted9(team) : painted(c.color, false, base), { parts, plain: fur } = driver, own = model(base).parts;
  k.body.clear(); for (const w of k.wheels) k.remove(w); k.wheels.length = 0; for (const s of k.sparks) k.remove(s); k.sparks.length = 0;
  const add = (o, dark = false) => { o.castShadow = dark; return o; };
  const glow = lamps(garage, base), tag = add(put(plaque, plate((mono && look.formula?.numero) || CHARS.findIndex((x) => x.id === id) + 1), 0, mono ? MONO.tag[0] : 0.68, mono ? MONO.tag[1] : -1.912, [mono ? 0.1 : 0, Math.PI, 0])); if (mono) tag.scale.setScalar(MONO.tag[2]);
  k.body.add(add(piece(garage ? own.Motore : chassis(base), metal, NEAR), true), glow, tag); k.busto = mono ? null : add(piece(parts.Corpo, fur, NEAR), true); if (k.busto) k.body.add(k.busto); // nella monoposto il pilota è scolpito con la tuta
  // Le ali mobili: due pezzi col loro perno, che `spread` apre (1) e chiude (0). Con un modello scaricato prima che ci fossero, restano com'erano.
  k.flaps = mono ? Object.entries(MONO.flaps).filter(([n]) => own[n]).map(([n, [y, z, turn, lift = 0]]) => { const g = new THREE.Group(); g.position.set(0, y, z); g.add(add(piece(own[n], metal, NEAR, 0, -y, -z), true)); g.turn = turn; g.lift = lift; g.y0 = y; k.body.add(g); return g; }) : [];
  k.open = 0; k.spread = (to, dt) => { k.open += (to - k.open) * (1 - Math.exp(-dt * (to ? 15 : 11))); for (const g of k.flaps) { g.rotation.x = g.turn * k.open; g.position.y = g.y0 + g.lift * k.open; } };
  if (garage) k.body.add(add(piece(garage, painted(c.color, false, look.body), NEAR), true));
  if (mono && look.formula && look.formula.stemma !== 'nessuno') {
    k.body.add(new THREE.Mesh(nose('monoposto',own.Scocca),decal(look.formula.stemma)));
  }
  if (look.sticker) for (const g of [...fender, nose(garage ? look.body : base, garage ?? own.Scocca)]) if (g) { const o = new THREE.Mesh(g, decal(look.sticker)); o.receiveShadow = true; k.body.add(o); }
  k.sw = new THREE.Group(); k.sw.position.set(0, mono ? MONO.sw[0] : 1.05, mono ? MONO.sw[1] : 0.5); k.sw.rotation.x = mono ? MONO.sw[2] : -0.8; k.sw.add(add(piece(own.Volante, metal, NEAR)));
  k.head = new THREE.Group(); k.head.position.set(0, 1.86, -0.25); k.head.add(add(piece(parts.Testa, fur, NEAR), true)); k.lids = lids(id); k.head.add(k.lids); k.blink = 1 + Math.random() * 3;
  faces(k);

  k.prop = null; if (hats) {
    const colore = mono && look.formula?.casco;
    const felt = painted(colore==='bianco' ? '#fffdf0' : colore==='nero' ? '#182139' : c.color, false, 'cappelli'), worn = new THREE.Group(), fit = FIT[id]; worn.add(add(piece(hats.parts[HATS[look.hat]], felt, NEAR), true));
    if (look.hat === 'elica') { k.prop = piece(hats.parts.Elica, felt, NEAR, 0, 0.95, 0); worn.add(k.prop); }
    if (fit) { worn.position.set(0, fit.y, fit.z); worn.scale.setScalar(fit.s); } k.head.add(worn);
  }
  k.tail = null; if (parts.Coda && !mono) { k.tail = new THREE.Group(); k.tail.position.set(0.3, 0.98, -0.95); k.tail.rotation.y = -0.75; k.tail.add(add(piece(parts.Coda, fur, NEAR), true)); k.body.add(k.tail); }
  k.scarf = (mono ? [] : [0, 1]).map((i) => { const g = new THREE.Group(); g.position.set(-0.1 - i * 0.12, 1.49, -0.64); g.add(add(piece(parts.Sciarpa, fur, NEAR, 0, 0, 0, [0, i ? 0.25 : -0.1, 0]))); g.scale.setScalar(1 - i * 0.14); return g; });
  const crew = new THREE.Group(); crew.add(k.head); if (mono) { crew.scale.setScalar(MONO.head[0]); crew.position.set(0, MONO.head[1], MONO.head[2]); } k.body.add(k.sw, crew, ...k.scarf); k.shadow.scale.z = mono ? 1.35 : 1;
  // Le quattro ruote sono un disegno solo: `roll` ne aggiorna le posizioni a ogni fotogramma.
  const rim = own.Ruota, four = new THREE.InstancedMesh(rim, mono ? painted9(team, true) : painted(c.color, true, base), 4); four.customDepthMaterial = DARK.plain; lighten(four, NEAR); four.frustumCulled = false; four.castShadow = four.receiveShadow = true; four.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (mono) for (const [i, [x, z, y, wide, big]] of MONO.wheels.entries()) for (const s of [1, -1]) { const w = new THREE.Object3D(); w.position.set(x * s, y, z); w.scale.set(wide, big, big); w.spin = new THREE.Object3D(); w.front = !i; w.y0 = y; k.wheels.push(w); }
  else for (const [x, z] of [[1, 1.2], [-1, 1.2], [1.08, -1.1], [-1.08, -1.1]]) { const w = new THREE.Object3D(), back = z < 0; w.position.set(x, back ? 0.47 : 0.43, z); if (back) w.scale.setScalar(1.09); w.spin = new THREE.Object3D(); w.front = !back; w.y0 = w.position.y; k.wheels.push(w); }
  const m = new THREE.Matrix4();
  // Da lanciati i raggi dei cerchi non si distinguono più: davanti a ogni ruota compare un disco sfumato, sempre più pieno.
  const discs = mono ? new THREE.InstancedMesh(whirlGeo, whirlSkin().clone(), 4) : null, out = new THREE.Matrix4(); if (discs) { discs.frustumCulled = false; discs.count = 0; discs.instanceMatrix.setUsage(THREE.DynamicDrawUsage); k.add(discs); }
  k.whirl = discs && ((v) => { const a = Math.min(1, Math.max(0, (v - 15) / 20)); discs.count = a > 0.03 ? 4 : 0; discs.material.opacity = a * 0.95; });
  k.roll = () => { k.wheels.forEach((w, i) => { w.updateMatrix(); w.spin.updateMatrix(); four.setMatrixAt(i, m.multiplyMatrices(w.matrix, w.spin.matrix)); if (discs?.count) discs.setMatrixAt(i, m.multiplyMatrices(w.matrix, out.makeRotationY(Math.sign(w.position.x) * Math.PI / 2).setPosition(Math.sign(w.position.x) * 0.214, 0, 0))); }); four.instanceMatrix.needsUpdate = true; if (discs?.count) discs.instanceMatrix.needsUpdate = true; }; k.roll(); k.add(four);
  // Fiamme a due strati, abbastanza accese da far scattare il bagliore.
  k.jet = mono ? MONO.jet : null; k.flames = [1, -1].flatMap((s) => flameGeo.map((g, i) => { const f = put(g, flameMat[i], 0.5 * s, 0.99, -2.08, [-Math.PI / 2 - 0.2, 0, 0]); f.visible = false; k.body.add(f); return f; }));
  k.trifles = [k.sw, k.lids, ...k.scarf, ...(discs ? [discs] : [])]; k.glow = glow; k.specks = [glow, tag]; // dettagli che nei riquadri piccoli si vedono solo da vicino
  k.rich = true; return k;
}
