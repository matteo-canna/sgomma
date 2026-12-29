// I ritratti dei menù: il pilota sul suo kart, con la testa grande da cartone, fotografato una volta e poi tenuto.
// Il telefono scarica il kart in 3D solo per lo scatto: la foto resta nello scaffale del browser, e la volta dopo non si scarica più niente.
import * as THREE from 'three';
import { cleanLook } from '../../garage.js';
import { teamOf } from '../../colori.js';
import { load } from './modelli.js';
import { makeShowroom } from './vetrina.js';

const SHELF = 'sgomma-ritratti', EDITION = 1, REST = 9000; // `EDITION`: da aumentare quando cambiano i modelli o la posa, così si rifanno tutte
/** La posa: `head` quanto cresce la testa e di quanto si alza, `yaw` dove guarda il muso, `cam` e `at` la telecamera, `w` e `h` il foglio, `cut` quanto se ne tiene [sinistra, sopra, larghezza, altezza]. */
const KART = { head: [1.32, 0.6], yaw: -0.42, pitch: 0, long: 1, steer: 0.28, cam: [0, 4.45, 10.6], at: [0, 1.72, 0], w: 760, h: 860, cut: [46, 0, 636, 836] };
const MONO = { head: [2.05, 0.7], yaw: -0.55, pitch: 0.05, long: 0.8, steer: 0.35, cam: [0, 3.35, 10.9], at: [-0.1, 1.42, 0], w: 960, h: 820, cut: [92, 0, 700, 770] };
/** In sella: di tre quarti, piegati in curva. */
const MOTO = { head: [1.62, 0.6], yaw: -0.72, pitch: 0, long: 1, steer: 0.2, piega: -0.5, cam: [0, 2.35, 8.9], at: [0.3, 1.38, 0], w: 900, h: 900, cut: [90, 40, 770, 820] };
const HALO = [0.6, 0.93, 1.7, -0.35, 1.3]; // l'arco davanti alla faccia: larghezza, sotto, sopra, dietro, davanti

/** La scocca senza l'arco: nelle foto coprirebbe gli occhi. */
let bare = null;
function shave(mesh) {
  if (bare?.from !== mesh.geometry) {
    const g = mesh.geometry, p = g.attributes.position, near = g.index.array.subarray(0, g.cut ?? g.index.count), keep = [], [x, low, high, back, front] = HALO, mid = (f, i) => (f.call(p, near[i]) + f.call(p, near[i + 1]) + f.call(p, near[i + 2])) / 3;
    for (let i = 0; i < near.length; i += 3) { const y = mid(p.getY, i), z = mid(p.getZ, i); if (!(Math.abs(mid(p.getX, i)) < x && y > low && y < high && z > back && z < front)) keep.push(near[i], near[i + 1], near[i + 2]); }
    const o = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) o.setAttribute(name, a); o.setIndex(keep); o.cut = keep.length; bare = { from: g, geometry: o };
  }
  mesh.geometry = bare.geometry; mesh.onBeforeRender = () => {};
}

let room = null, sleep = 0, line = Promise.resolve();
async function shoot(char, look) {
  clearTimeout(sleep); const t = teamOf(look.color), moto = !!t?.moto, mono = !!t && !moto, o = moto ? MOTO : mono ? MONO : KART; await Promise.all([load(char), load(moto ? 'moto' : mono ? 'monoposto' : look.body ?? 'classico')]);
  room ??= makeShowroom(document.createElement('canvas'), { keep: true }); if (!await room.show(char, look)) return null;
  const k = room.kart, [big, up] = o.head; k.head.scale.setScalar(big); k.head.position.y = 1.86 + (big - 1) * up; k.head.rotation.set(0, 0.24, 0.08); k.blink = 9; for (let i = 0; i < 14; i++) k.feel?.('paura', 0.1); // occhi ben aperti
  if (moto && k.ride) for (let i = 0; i < 90; i++) k.ride({ v: 40, piega: o.piega, steer: o.piega, done: null }, 1 / 60, i / 60);
  if (mono) shave(k.body.children[0]); k.rotation.order = 'YXZ'; k.rotation.set(o.pitch, o.yaw, 0); k.scale.z = o.long; k.shadow.visible = false; for (const w of k.wheels) if (w.front) w.rotation.y = o.steer; k.roll?.();
  room.size(o.w, o.h, 1); room.cam.position.set(...o.cam); room.cam.lookAt(...o.at); room.renderer.render(room.stage, room.cam);
  const c = document.createElement('canvas'), [x, y, w, h] = o.cut; c.width = w; c.height = h; c.getContext('2d').drawImage(room.renderer.domElement, x, y, w, h, 0, 0, w, h);
  sleep = setTimeout(() => { room?.close(); room = null; }, REST); return new Promise((ok) => c.toBlob(ok, 'image/webp', 0.86));
}

const taken = new Map(), shelf = () => globalThis.caches?.open(SHELF).catch(() => null) ?? null;
const path = (char, look) => `/ritratti/${EDITION}-${encodeURIComponent([char, look.body, look.hat, look.sticker, look.color].map((x) => x ?? '').join('.'))}`;
/** C'è già la foto? Senza scaricare niente. */
export async function kept(char, from) { const at = path(char, cleanLook(from)); return taken.has(at) ? taken.get(at) : (await (await shelf())?.match(at).catch(() => null))?.blob().then(URL.createObjectURL) ?? null; }
/** L'indirizzo della foto, o null se la grafica 3D non c'è. `keep`: quante tenerne nello scaffale; le più vecchie si buttano. */
export function portrait(char, from, { keep = 24 } = {}) {
  const look = cleanLook(from), at = path(char, look); if (taken.has(at)) return taken.get(at);
  const job = (async () => {
    const box = await shelf(), had = await box?.match(at).catch(() => null); if (had) return URL.createObjectURL(await had.blob());
    const blob = await (line = line.then(() => shoot(char, look)).catch((e) => { console.warn('Ritratto non riuscito:', e.message); return null; })); if (!blob) { taken.delete(at); return null; }
    try { const old = await box.keys(); for (const k of old.slice(0, Math.max(0, old.length + 1 - keep))) await box.delete(k); await box.put(at, new Response(blob)); } catch { /* senza scaffale la foto vale finché la pagina è aperta */ }
    return URL.createObjectURL(blob);
  })(); taken.set(at, job); return job;
}
