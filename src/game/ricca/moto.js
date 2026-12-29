// La moto e chi la guida (modelli/moto.py). Un disegno solo per moto, con tredici pezzi snodati: sterzo, ruote, forcellone, busto, braccia e gambe.
// Qui si decide dove sta ogni pezzo a ogni fotogramma: ci si piega attorno al punto in cui la gomma tocca terra, ci si sporge all'interno col ginocchio giù, ci si accuccia sul dritto,
// si alza la ruota davanti in uscita e quella dietro in staccata, si cade e si risale. Avanti = +z, alto = +y; la destra di chi guida è -x.
import * as THREE from 'three';
import { std } from './base.js';
import { lighten, model, painted9 } from './modelli.js';
import { MOTO, inclinata } from '../moto.js';

/** Posti fissi, gli stessi di modelli/moto.py: [alto, avanti]. */
const FRONT = [0.45, 1.07], REAR = [0.48, -1.06], PIVOT = [0.63, -0.2], HEAD = [1.38, 0.63], RAKE = Math.atan2(HEAD[1] - FRONT[1], HEAD[0] - FRONT[0]);
/** Lunghezza di braccio, avambraccio, coscia e stinco; dove stanno spalle e collo nel busto; dove stanno mani e piedi sulla moto. */
const ARM = [0.4, 0.4], LEG = [0.58, 0.565], SHOULDER = [0.215, 0.5], NECK = 0.62, HAND = [0.4, 1.285, 0.6], FOOT = [0.3, 0.71, -0.5], HIP = [0.12, -0.04, 0.03];
/** Il profilo delle gomme: mezza larghezza e quanto è bombata. Serve a tenerle a terra anche tutte piegate. */
const TYRE = [0.13, 0.115];
/** A tutta piega sullo schermo ci si inclina un filo meno dei gradi veri: con la testa così grande toccherebbe terra. */
const VISTA = 0.96;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (now, to, rate, dt) => now + (to - now) * (1 - Math.exp(-rate * dt));
export const NEAR = 24, SCALE = 0.62; // `NEAR`: metri entro cui si vede il modello pieno; `SCALE`: la testa rispetto a quella sul kart

/** I pezzi, nell'ordine degli ossi. `flip`: specchiato per il lato destro. */
const BONES = [['Carena', 'corpo'], ['Telaio', 'corpo'], ['Forcella', 'sterzo'], ['RuotaA', 'davanti'], ['Forcellone', 'braccio'], ['RuotaP', 'dietro'], ['Busto', 'busto'],
  ...[1, -1].flatMap((s) => [['Braccio', 'omero', s], ['Avambraccio', 'polso', s], ['Coscia', 'coscia', s], ['Stinco', 'stinco', s]])];
const NAMES = ['corpo', 'sterzo', 'davanti', 'braccio', 'dietro', 'busto', 'omero1', 'polso1', 'coscia1', 'stinco1', 'omero-1', 'polso-1', 'coscia-1', 'stinco-1'];
let whole = null;
/** Tutti i pezzi in una forma sola: ogni punto sa a quale osso è attaccato. */
function body() {
  if (whole) return whole; const parts = model('moto').parts, list = BONES.map(([n, b, s]) => ({ g: parts[n], bone: NAMES.indexOf(b + (s ?? '')), flip: s === -1 })), count = list.reduce((a, x) => a + x.g.attributes.position.count, 0), g = new THREE.BufferGeometry();
  for (const [name, k] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(count * k); let at = 0; for (const { g: p, flip } of list) { const from = p.attributes[name].array; a.set(from, at); if (flip && k === 3) for (let i = 0; i < from.length; i += 3) a[at + i] = -from[i]; at += from.length; } g.setAttribute(name, new THREE.BufferAttribute(a, k)); }
  const si = new Uint16Array(count * 4), sw = new Float32Array(count * 4); { let at = 0; for (const { g: p, bone } of list) for (let i = 0; i < p.attributes.position.count; i++, at++) { si[at * 4] = bone; sw[at * 4] = 1; } } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const ix = []; for (const low of [false, true]) { let base = 0; for (const { g: p, flip } of list) { const a = p.index.array, to = low ? a.length : p.cut; for (let i = low ? p.cut : 0; i < to; i += 3) ix.push(a[i] + base, a[i + (flip ? 2 : 1)] + base, a[i + (flip ? 1 : 2)] + base); base += p.attributes.position.count; } if (!low) g.cut = ix.length; }
  g.setIndex(ix); return (whole = g);
}
const DARK = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
let screen = null; const smoked = () => (screen ??= new THREE.MeshPhysicalMaterial({ color: '#0d1420', roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.62, side: THREE.DoubleSide }));

const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), K = new THREE.Vector3(), v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Mette un pezzo lungo il suo -y da `a` verso `b`; `hint` = dove guarda il suo davanti. */
function limb(out, a, b, hint) { Y.subVectors(a, b).normalize(); Z.copy(hint).addScaledVector(Y, -hint.dot(Y)).normalize(); X.crossVectors(Y, Z); out.makeBasis(X, Y, Z).setPosition(a); }
/** Il gomito o il ginocchio: fra `a` e `b`, piegato verso `pole`. */
function joint(out, a, b, [l0, l1], pole) {
  U.subVectors(b, a); const r = Math.min(U.length(), (l0 + l1) * 0.999); U.normalize(); const k = (l0 * l0 - l1 * l1 + r * r) / (2 * r), h = Math.sqrt(Math.max(0, l0 * l0 - k * k)); W.copy(pole).addScaledVector(U, -pole.dot(U)).normalize();
  return out.copy(a).addScaledVector(U, k).addScaledVector(W, h);
}

/** Costruisce moto e pilota dentro `k.body`. Restituisce la testa in `crew`, da vestire, e `k.ride` che muove tutto. */
export function mountMoto(k, team) {
  const nodes = NAMES.map(() => { const o = new THREE.Bone(); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; return o; }), at = Object.fromEntries(NAMES.map((n, i) => [n, nodes[i].matrixWorld]));
  const skin = new THREE.SkinnedMesh(body(), painted9(team, false, 'moto')); skin.bindMode = 'detached'; skin.bind(new THREE.Skeleton(nodes, nodes.map(() => new THREE.Matrix4())), new THREE.Matrix4()); skin.normalizeSkinWeights = () => {};
  skin.boundingSphere = new THREE.Sphere(v3(0, 0.95, 0), 2.6); skin.boundingBox = new THREE.Box3(v3(-2, 0, -2), v3(2, 3, 2)); skin.castShadow = skin.receiveShadow = true; skin.customDepthMaterial = DARK; lighten(skin, NEAR);
  const glass = new THREE.Mesh(model('moto').parts.Plexi, smoked()); glass.matrixAutoUpdate = false; lighten(glass, NEAR); const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.03, 0.014), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 0.08, 0.05) })); lamp.matrixAutoUpdate = false;
  const crew = new THREE.Group(), back = new THREE.Group(); crew.matrixAutoUpdate = back.matrixAutoUpdate = false; k.body.add(skin, glass, lamp, crew, back);
  // Da fermi in posa, finché nessuno la muove: dritta, un piede a terra.
  const p = { L: 0, hang: 0, tuck: 0, brake: 0, up: 0, stop: 1, dangle: 0, side: 1, sale: 0, roll: 0, spinA: 0, spinP: 0, steer: 0, down: 0, dive: 0, head: 0, bump: 0 };
  const tilt = new THREE.Matrix4(), pitch = new THREE.Matrix4(), bike = new THREE.Matrix4(), rider = new THREE.Matrix4(), m = new THREE.Matrix4(), q = new THREE.Matrix4(), e = new THREE.Euler();
  const hip = v3(), up = v3(), sh = v3(), hand = v3(), el = v3(), h0 = v3(), foot = v3(), kn = v3(), hint = v3(), pole = v3(), fwd = v3(), neck = v3(), side = v3(), end = v3();
  const turnAt = (out, y, z, rx, ry = 0) => out.makeTranslation(0, y, z).multiply(q.makeRotationFromEuler(e.set(rx, ry, 0, 'XYZ'))).multiply(q.makeTranslation(0, -y, -z));

  const nulla = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Rimette tutti i pezzi al loro posto secondo `p`. */
  function pose() {
    // La moto: piega attorno alla gomma, impennata attorno alla ruota dietro, staccata attorno a quella davanti.
    const a = p.roll, [w, r] = TYRE, lift = Math.hypot(w * Math.sin(a), r * Math.cos(a)) - r * Math.cos(a); tilt.makeRotationZ(a).setPosition(0, lift + p.down * 0.1, 0);
    pitch.identity(); if (p.sale > 0.001) turnAt(pitch, 0, REAR[1], -p.sale * 0.62); else if (p.dive > 0.001) turnAt(pitch, 0, FRONT[1], p.dive * 0.075); bike.multiplyMatrices(tilt, pitch); at.corpo.copy(bike);
    // Lo sterzo gira attorno alla canna della forcella, che è inclinata.
    m.makeTranslation(0, HEAD[0], HEAD[1]).multiply(q.makeRotationX(-RAKE)).multiply(q.makeRotationY(-p.steer)).multiply(q.makeRotationX(RAKE)).multiply(q.makeTranslation(0, -HEAD[0] + p.dive * 0.045 - p.bump * 0.012, -HEAD[1])); at.sterzo.multiplyMatrices(bike, m); at.davanti.copy(at.sterzo).multiply(q.makeTranslation(0, FRONT[0], FRONT[1])).multiply(q.makeRotationX(p.spinA));
    turnAt(m, ...PIVOT, -0.02 * p.bump - 0.02 * p.sale); at.braccio.multiplyMatrices(bike, m); at.dietro.copy(at.braccio).multiply(q.makeTranslation(0, ...REAR)).multiply(q.makeRotationX(p.spinP));
    glass.matrix.copy(bike); lamp.matrix.copy(bike).multiply(q.makeTranslation(0, 1.476, -1.462));
    // Il pilota. `H` = quanto si sporge e da che parte (+ destra); in frenata si tira su, sul dritto si accuccia.
    rider.copy(bike); if (p.down) { const f = p.down, t = p.tumble ?? 0; rider.makeTranslation(-p.side * 0.9 * f, 0.02 + 0.16 * f, -1.15 * f).multiply(q.makeRotationFromEuler(e.set(-0.5 * f + t * 0.5, t * 0.7, t, 'YXZ'))).multiply(q.makeTranslation(0, -1.1 * f, 0.2 * f)); }
    const H = p.hang, A = Math.abs(H), S = H < 0 ? 1 : -1, chest = 1.0 + p.tuck * 0.2 - p.brake * 0.36 - p.stop * 0.32 - p.up * 0.9 + A * 0.06;
    hip.set(S * 0.27 * A, 1.36 - A * 0.05 - p.tuck * 0.02, -0.5 - p.tuck * 0.12 + p.brake * 0.07 + A * 0.03); const roll = S * -(0.34 * A), yaw = S * 0.2 * A; // il busto scende verso l'interno della curva
    up.set(Math.sin(-roll) * 0.9, Math.cos(chest) * Math.cos(roll), Math.sin(chest)).normalize(); fwd.set(Math.sin(yaw), -Math.sin(chest), Math.cos(chest)).normalize(); limb(m, hip, end.copy(hip).sub(up), fwd); at.busto.multiplyMatrices(rider, m); side.setFromMatrixColumn(m, 0); neck.copy(hip).addScaledVector(up, NECK);
    for (const s of [1, -1]) {
      const inn = s === S ? A : 0, out = s === S ? 0 : A, out1 = p.dangle > 0.01 && s === p.side ? p.dangle : 0, ground = p.stop && s === 1 ? p.stop : 0;
      sh.copy(hip).addScaledVector(up, SHOULDER[1]).addScaledVector(side, SHOULDER[0] * s); hand.set(HAND[0] * s, HAND[1], HAND[2]);
      if (p.wave && s === -1) hand.lerp(end.set(-0.62 + Math.sin(p.wave * 9) * 0.12, 2.35, 0.1), p.up); // chi vince saluta
      joint(el, sh, hand, ARM, pole.set((0.9 + inn * 0.3) * s, -0.55 - inn * 0.35 + p.tuck * 0.25, -0.5)); limb(m, sh, el, hint.set(0, 0, 1)); at[`omero${s}`].multiplyMatrices(rider, m); limb(m, el, hand, hint.set(0.1 * s, 0.9, 0.35)); at[`polso${s}`].multiplyMatrices(rider, m);
      h0.copy(hip).addScaledVector(side, HIP[0] * s).add(end.set(0, HIP[1], HIP[2])); foot.set(FOOT[0] * s, FOOT[1] + 0.03, FOOT[2]);
      if (out1) foot.lerp(end.set(0.62 * s, 0.36, 0.42), out1); if (ground) foot.lerp(end.set(0.56 * s, 0.12, -0.28), ground); // la gamba fuori in staccata; il piede a terra da fermi
      // Il ginocchio interno si apre e scende fino all'asfalto; quello esterno stringe il serbatoio.
      pole.set((0.35 + inn * 1.6 - out * 0.32 + out1 * 0.5 + ground * 0.3) * s, 0.35 - inn * 0.55, 1 - inn * 0.45); joint(kn, h0, foot, LEG, pole); limb(m, h0, kn, hint.set(inn * 0.5 * s, 0.6, 1)); at[`coscia${s}`].multiplyMatrices(rider, m);
      limb(m, kn, end.copy(foot).add(hint.set(0, -0.03, -0.06 * (1 - ground))), hint.set((0.12 + inn * 0.35) * s, 0.35, 1)); at[`stinco${s}`].multiplyMatrices(rider, m); if (inn > 0.75) (p.knee ??= v3()).copy(kn).applyMatrix4(rider); else if (s === S) p.knee = null;
    }
    // La testa guarda sempre avanti, e in curva resta quasi dritta.
    m.makeRotationFromEuler(e.set(0.16 * p.tuck + 0.05 - p.up * 0.05, -S * A * 0.3, 0, 'YXZ')); const level = p.down ? 0 : 1; q.makeRotationZ(-a * 0.5 * level); m.premultiply(q); neck.z -= p.tuck * 0.07; m.setPosition(neck); m.multiply(q.makeScale(SCALE, SCALE, SCALE)).multiply(q.makeTranslation(0, -1.86 + 0.52, 0.25)); crew.matrix.multiplyMatrices(rider, m);
    if (p.vuota) for (const n of NAMES.slice(5)) at[n].copy(nulla); // parcheggiata: in sella non c'è nessuno
    back.matrix.copy(at.busto).multiply(q.makeTranslation(0, 0.03, -0.12)).multiply(q.makeScale(0.52, 0.52, 0.52)); for (const o of [glass, lamp, crew, back]) o.matrixWorldNeedsUpdate = true;
  }
  pose();
  /** Parcheggiata sul cavalletto, senza nessuno sopra. */
  k.parcheggia = () => { p.vuota = true; p.stop = 0; p.roll = -0.2; p.steer = 0.35; crew.visible = back.visible = false; pose(); };
  k.bike = p; k.crew = crew; k.rump = back; k.skin = skin; k.lampada = lamp; k.pose = pose; k.bodyMatrix = () => bike;
  /** Un fotogramma: `o` è la moto della simulazione, `dt` secondi, `t` orologio, `won` se ha già vinto e saluta. */
  k.ride = (o, dt, t, i = 0) => {
    const v = Math.abs(o.v), fast = clamp(v / 14, 0, 1), giu = o.caduta;
    p.L = giu ? 0 : inclinata(o); const verso = Math.sign(p.L) || p.side;
    if (giu) { p.down = ease(p.down, 1, 9, dt); p.side = giu.lato > 0 ? 1 : -1; p.roll = ease(p.roll, p.side * 1.46, 9, dt); p.tumble = (p.tumble ?? 0) + dt * Math.min(9, v * 0.5) * p.side; p.sale = p.dive = 0; p.steer = ease(p.steer, 0.5 * p.side, 5, dt); }
    else { if (p.down) { p.down = 0; p.tumble = 0; p.roll = 0; } p.roll = ease(p.roll, p.L * VISTA - (o.nudge ?? 0) * 0.16, 20, dt); }
    p.hang = ease(p.hang, giu ? 0 : clamp(p.L * 1.25, -1, 1), 7.5, dt); p.stop = ease(p.stop, v < 2.5 && !giu ? 1 : 0, 6, dt); const dritto = 1 - Math.min(1, Math.abs(p.L) * 2.4), festa = o.done !== null && o.place <= 3;
    p.up = ease(p.up, festa && dritto > 0.5 ? 1 : 0, 3, dt); p.wave = festa ? t : 0; p.brake = ease(p.brake, (o.frena ?? 0) * (1 - Math.abs(p.L) * 0.5), 8, dt); p.tuck = ease(p.tuck, clamp((v - 26) / 14, 0, 1) * dritto * (1 - (o.frena ?? 0)) * (festa ? 0 : 1), 5, dt);
    // In staccata si toglie il piede dalla parte in cui si sta per girare.
    if ((o.frena ?? 0) > 0.5 && v > 20 && Math.abs(p.L) < 0.35) { p.lato ??= (o.verso ?? verso) > 0 ? -1 : 1; p.side = p.lato; p.dangle = ease(p.dangle, 1, 6, dt); } else { p.dangle = ease(p.dangle, 0, 7, dt); if (p.dangle < 0.05) p.lato = null; if (!giu && Math.abs(p.L) > 0.2) p.side = verso > 0 ? -1 : 1; }
    p.sale = giu ? 0 : ease(p.sale, o.sale ?? 0, 9, dt); p.dive = giu ? 0 : ease(p.dive, (o.frena ?? 0) * clamp((v - 8) / 20, 0, 1) * dritto, 9, dt); if (!giu) p.steer = ease(p.steer, (o.steer ?? 0) * (0.4 * (1 - fast) + 0.05) - (o.nudge ?? 0) * 0.12 + (o.off ? Math.sin(t * 27 + i) * 0.07 * fast : 0), 14, dt);
    p.bump = Math.sin(t * 31 + i * 2.1) * (o.off ? 1.6 : 0.25) * fast; p.spinA += ((o.v * (1 - p.sale * 0.4)) / 0.45) * dt; p.spinP += (o.v / 0.48 + (o.apre ?? 0) * 6) * dt; pose();
  };
  return { crew, back };
}
/** Il numero sul cupolino, steso sulla carena. */
const numbers = new Map();
export function number(n, tone) {
  const key = `${n}|${tone}`; if (!numbers.has(key)) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = "96px 'Folle', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#111419'; x.strokeText(n, 64, 70); x.fillStyle = tone; x.fillText(n, 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; numbers.set(key, std('#ffffff', { map: t, transparent: true, depthWrite: false, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  }
  return numbers.get(key);
}
