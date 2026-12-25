// Kart e pilota della grafica ricca. Avanti = +z; le ruote stanno dove le mette la simulazione.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CHARS } from '../characters.js';
import { bake, enrich, put, std, tint } from './base.js';
import { fox as foxModel, painted, piece } from './volpe.js';

const ball = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h), box = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 2, r), pill = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 12);
const egg = (m, x, y, z, a, b, c) => { const o = put(ball(1), m, x, y, z); o.scale.set(a, b, c); return o; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dark = std('#20232b', { roughness: 0.55 }), rubber = std('#24262c', { roughness: 0.9 }), leather = std('#2d2f3a', { roughness: 0.5 }), cream = std('#fff3dc', { roughness: 0.4 }), steel = std('#c9ced8', { metalness: 0.95, roughness: 0.24 }), gold = std('#ffc21a', { metalness: 0.7, roughness: 0.28 });
const head = std('#fff6d8', { emissive: '#fff0c0', emissiveIntensity: 1.6 }), tail = std('#ff2a2a', { emissive: '#ff1a1a', emissiveIntensity: 1.7 });
const skin = std('#ffffff', { vertexColors: true, roughness: 0.82 }), black = std('#15161b', { roughness: 0.25 }), white = std('#ffffff', { roughness: 0.3 });

function plate(n) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#fff3dc'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#16181d'; x.font = "104px 'Lilita One', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 72);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return std('#ffffff', { map: t, roughness: 0.4 });
}

function wheel(paint, wide) {
  paint = std(paint.color, { roughness: 0.4 }); const g = new THREE.Group(), k = wide ? 1.15 : 1;
  g.add(put(new THREE.LatheGeometry([[0.25, -0.2], [0.37, -0.23], [0.425, -0.17], [0.435, 0], [0.425, 0.17], [0.37, 0.23], [0.25, 0.2]].map(([r, y]) => new THREE.Vector2(r, y * k)), 22).rotateZ(Math.PI / 2), rubber));
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; for (const s of [1, -1]) g.add(put(new THREE.BoxGeometry(0.14 * k, 0.03, 0.07), rubber, 0.1 * s * k, Math.cos(a) * 0.437, Math.sin(a) * 0.437, [a, 0.35 * s, 0])); }
  for (const s of [1, -1]) {
    g.add(put(new THREE.TorusGeometry(0.255, 0.032, 6, 18).rotateY(Math.PI / 2), paint, 0.2 * s * k), put(new THREE.CylinderGeometry(0.235, 0.235, 0.03, 16).rotateZ(Math.PI / 2), dark, 0.15 * s * k), put(ball(0.085, 10, 6), gold, 0.2 * s * k));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.add(put(new THREE.BoxGeometry(0.05, 0.2, 0.07), cream, 0.185 * s * k, Math.cos(a) * 0.15, Math.sin(a) * 0.15, [a, 0, 0])); }
  }
  return bake(g);
}

/** Testa modellata da un'unica sfera: muso, guance e colori nascono dalla stessa superficie. */
function foxHead() {
  const g = new THREE.Group(), geo = ball(1, 56, 42), p = geo.attributes.position, v = new THREE.Vector3(), lobe = (d, x, y, z, w) => { const l = Math.hypot(x, y, z); return Math.exp(-(1 - (d.x * x + d.y * y + d.z * z) / l) * w); };
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const snout = lobe(v, 0, -0.26, 1, 11), cheek = lobe(v, 0.95, -0.32, 0.25, 9) + lobe(v, -0.95, -0.32, 0.25, 9), r = 0.56 + snout * 0.4 + cheek * 0.15 - lobe(v, 0, 0.3, 1, 8) * 0.03;
    p.setXYZ(i, v.x * r * 1.08, v.y * r * 0.96, v.z * r);
  }
  geo.computeVertexNormals();
  const orange = new THREE.Color('#ff7a1c'), deep = new THREE.Color('#e85a0a'), snow = new THREE.Color('#fff4e4');
  tint(geo, (q, c) => { const low = smooth(0.06, -0.1, q.y + Math.max(0, q.z - 0.2) * 0.12 - Math.abs(q.x) * 0.16), front = smooth(-0.12, 0.14, q.z); c.copy(orange).lerp(deep, smooth(0.1, 0.6, -q.z) * 0.5).lerp(snow, low * front); });
  g.add(put(geo, skin));
  for (const s of [1, -1]) {
    // Orecchie a goccia, scure in punta e chiare dentro.
    const ear = tint(new THREE.ConeGeometry(0.25, 0.62, 18, 6).scale(1, 1, 0.5), (q, c) => c.set('#ff7a1c').lerp(new THREE.Color('#2b1a14'), smooth(0.02, 0.2, q.y))); g.add(put(ear, skin, 0.33 * s, 0.63, -0.03, [-0.08, 0.2 * s, -0.27 * s]));
    g.add(put(new THREE.ConeGeometry(0.15, 0.4, 14).scale(1, 1, 0.4), std('#ffd9c4'), 0.33 * s, 0.57, 0.075, [-0.08, 0.2 * s, -0.27 * s]));
    const e = egg(white, 0.2 * s, 0.13, 0.475, 0.135, 0.17, 0.09); e.rotation.y = 0.32 * s; g.add(e, egg(std('#2f9d6a', { roughness: 0.25 }), 0.2 * s, 0.12, 0.54, 0.083, 0.115, 0.045), egg(black, 0.2 * s, 0.12, 0.57, 0.052, 0.082, 0.03), egg(std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.8 }), 0.225 * s, 0.17, 0.597, 0.022, 0.026, 0.012));
    g.add(put(pill(0.026, 0.13), std('#7a2e08'), 0.21 * s, 0.35, 0.5, [0.4, 0, 1.57 - 0.22 * s]));
  }
  g.add(egg(black, 0, -0.17, 0.95, 0.095, 0.07, 0.065), put(new THREE.TorusGeometry(0.13, 0.016, 6, 18, 2.2), std('#5a2210'), 0, -0.2, 0.8, [0.35, 0, Math.PI + 0.47]));
  // Occhialoni da corsa sulla fronte.
  const strap = put(new THREE.TorusGeometry(0.565, 0.042, 8, 40), dark, 0, 0.28, -0.02, [Math.PI / 2 - 0.16, 0, 0]); strap.scale.set(0.99, 0.95, 1.6); g.add(strap);
  for (const s of [1, -1]) g.add(put(new THREE.TorusGeometry(0.135, 0.035, 8, 22), steel, 0.155 * s, 0.4, 0.47, [-0.62, 0.22 * s, 0]), put(new THREE.CylinderGeometry(0.125, 0.125, 0.03, 20).rotateX(Math.PI / 2), std('#4bd0ff', { metalness: 0.5, roughness: 0.08 }), 0.155 * s, 0.4, 0.47, [-0.62, 0.22 * s, 0]));
  return bake(g);
}

function foxTail() {
  const geo = ball(1, 26, 26), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (1 - z) / 2, fat = 0.13 + 0.19 * Math.sin(Math.min(1, t * 1.12) * Math.PI) ** 0.8; p.setXYZ(i, x * fat, y * fat + t * t * 0.75, -t * 1.15); }
  geo.computeVertexNormals(); tint(geo, (q, c) => c.set('#ff7a1c').lerp(new THREE.Color('#fff4e4'), smooth(-0.78, -0.9, q.z)));
  const g = new THREE.Group(), m = put(geo, skin); m.castShadow = true; g.add(m); return g;
}

/** Il kart della volpe fatto in Blender: stessi agganci di quello semplice, così guida e animazioni non cambiano. */
function sculpted(k, c, hat, garage, sticker) {
  const metal = painted(c.color), { fur } = foxModel(), fixed = new THREE.Group();
  if (garage) fixed.add(enrich(garage)); else for (const s of [1, -1]) fixed.add(egg(head, 0.37 * s, 0.57, 1.985, 0.1, 0.1, 0.06));
  for (const s of [1, -1]) fixed.add(put(box(0.3, 0.11, 0.05, 0.02), tail, 0.78 * s, 0.58, -1.965));
  fixed.add(put(new THREE.PlaneGeometry(0.38, 0.38), plate(CHARS.indexOf(c) + 1), 0, 0.68, -1.912, [0, Math.PI, 0])); if (sticker) fixed.add(sticker);
  k.body.add(bake(fixed), piece('Motore', metal), piece('Corpo', fur)); if (!garage) k.body.add(piece('Scocca', metal));
  k.sw = new THREE.Group(); k.sw.position.set(0, 1.05, 0.5); k.sw.rotation.x = -0.8; k.sw.add(piece('Volante', metal));
  k.head = new THREE.Group(); k.head.position.set(0, 1.86, -0.25); k.head.add(piece('Testa', fur)); if (hat) k.head.add(enrich(hat));
  k.tail = new THREE.Group(); k.tail.position.set(0.3, 0.98, -0.95); k.tail.rotation.y = -0.75; k.tail.add(piece('Coda', fur));
  k.scarf = [0, 1].map((i) => { const g = new THREE.Group(); g.position.set(-0.1 - i * 0.12, 1.49, -0.64); g.add(piece('Sciarpa', fur, 0, 0, 0, [0, i ? 0.25 : -0.1, 0])); g.scale.setScalar(1 - i * 0.14); return g; });
  k.body.add(k.sw, k.head, k.tail, ...k.scarf);
  return () => { const g = new THREE.Group(); g.add(piece('Ruota', metal)); return g; };
}

/** Sostituisce carrozzeria, ruote e pilota di un kart già montato; il resto (scudo, stelle, molla) rimane. */
export function dress(k, id, look, { oldHead, hat, garage, sticker }) {
  const c = CHARS.find((x) => x.id === id), paint = new THREE.MeshPhysicalMaterial({ color: c.color, roughness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 0.6 }), trim = std(c.dark, { roughness: 0.42 }), fender = std(c.color), fixed = new THREE.Group();
  k.body.clear(); for (const w of k.wheels) k.remove(w); k.wheels.length = 0;
  const made = id === 'volpe' && foxModel() ? sculpted(k, c, hat, garage, sticker) : null;
  if (!made) {
  if (garage) { fixed.add(garage); enrich(garage); }
  else {
    fixed.add(put(box(1.45, 0.16, 3.2, 0.07), dark, 0, 0.3, 0.05), egg(paint, 0, 0.47, 1.3, 0.64, 0.33, 1.02), egg(cream, 0, 0.482, 1.3, 0.17, 0.333, 1.025), put(box(1.75, 0.11, 0.55, 0.05), trim, 0, 0.33, 1.95), put(pill(0.12, 1.55), cream, 0, 0.38, 2.28, [0, 0, Math.PI / 2]));
    for (const s of [1, -1]) {
      fixed.add(put(box(0.52, 0.4, 1.4, 0.17), paint, 0.74 * s, 0.5, 0.02), put(box(0.04, 0.09, 1.05, 0.02), cream, 1.0 * s, 0.55, 0.02), put(box(0.34, 0.2, 0.08, 0.04), dark, 0.76 * s, 0.52, 0.71), egg(head, 0.37 * s, 0.56, 1.92, 0.12, 0.1, 0.09), put(new THREE.TorusGeometry(0.115, 0.025, 8, 18), steel, 0.37 * s, 0.56, 1.95));
      for (const [r, inner] of [[0.6, false], [0.57, true]]) { const f = new THREE.CylinderGeometry(r, r, 0.54, 12, 1, true, 0.8, 1.45).rotateZ(Math.PI / 2); if (inner) { const q = f.index.array; for (let i = 0; i < q.length; i += 3) [q[i], q[i + 1]] = [q[i + 1], q[i]]; f.computeVertexNormals(); } fixed.add(put(f, fender, 1.05 * s, 0.46, -1.1)); }
      fixed.add(put(new THREE.TorusGeometry(0.585, 0.03, 6, 12, 1.45).rotateY(Math.PI / 2).rotateX(0.89), trim, 1.32 * s, 0.46, -1.1));
      fixed.add(put(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 10).rotateZ(Math.PI / 2), steel, 0.72 * s, 0.43, 1.2));
    }
  }
  // Motore, scarichi e targa: è il lato che si guarda per tutta la gara.
  fixed.add(put(box(1.0, 0.98, 0.2, 0.09), leather, 0, 0.98, -0.76, [-0.12, 0, 0]), put(box(0.72, 0.62, 0.06, 0.03), paint, 0, 1.03, -0.885, [-0.12, 0, 0]), put(box(1.02, 0.36, 0.72, 0.08), dark, 0, 0.62, -1.3));
  for (let i = 0; i < 5; i++) fixed.add(put(box(0.74 - i * 0.03, 0.035, 0.5, 0.015), steel, 0, 0.83 + i * 0.062, -1.28));
  fixed.add(put(pill(0.11, 1.75), trim, 0, 0.33, -1.98, [0, 0, Math.PI / 2]), put(box(0.62, 0.46, 0.06, 0.03), cream, 0, 0.69, -1.86), put(new THREE.PlaneGeometry(0.4, 0.4), plate(CHARS.indexOf(c) + 1), 0, 0.69, -1.895, [0, Math.PI, 0]));
  for (const s of [1, -1]) {
    const curve = new THREE.CatmullRomCurve3([[0.3, 0.75, -1.2], [0.52, 0.8, -1.45], [0.5, 0.86, -1.75], [0.5, 0.98, -2.05]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z)));
    fixed.add(put(new THREE.TubeGeometry(curve, 16, 0.085, 12), steel), put(new THREE.TorusGeometry(0.105, 0.032, 8, 18), steel, 0.5 * s, 0.98, -2.05, [-0.35, 0, 0]), put(new THREE.CircleGeometry(0.1, 16), black, 0.5 * s, 0.975, -2.045, [-0.35, Math.PI, 0]), put(box(0.3, 0.12, 0.07, 0.03), tail, 0.78 * s, 0.6, -1.9));
  }
  fixed.add(put(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 8), steel, 0, 0.86, 0.72, [-0.75, 0, 0]));
  if (sticker) fixed.add(sticker);
  // Pilota: tuta, sciarpa, guanti sul volante.
  const fox = id === 'volpe', suit = std(c.color, { roughness: 0.7 }), torso = put(pill(0.36, 0.34), suit, 0, 1.03, -0.32); torso.scale.set(1.02, 1, 0.86);
  fixed.add(torso, put(box(0.2, 0.62, 0.05, 0.02), cream, 0, 1.08, -0.02));
  for (const s of [1, -1]) fixed.add(put(pill(0.105, 0.42), suit, 0.4 * s, 1.14, 0.04, [1.25, 0, 0.3 * s]), egg(cream, 0.28 * s, 1.08, 0.4, 0.13, 0.12, 0.13));
  fixed.add(put(new THREE.TorusGeometry(0.27, 0.095, 10, 24), fox ? std('#2fb7c9') : cream, 0, 1.44, -0.29, [Math.PI / 2, 0, 0]));
  k.body.add(bake(fixed));
  k.sw = new THREE.Group(); k.sw.position.set(0, 1.05, 0.5); k.sw.rotation.x = -0.8; k.sw.add(put(new THREE.TorusGeometry(0.27, 0.045, 10, 26), dark), put(box(0.46, 0.06, 0.03, 0.012), steel), put(ball(0.07, 12, 10), gold)); k.body.add(k.sw);
  k.head = new THREE.Group(); k.head.position.set(0, 1.86, -0.25); k.head.add(fox ? foxHead() : enrich(oldHead)); if (hat) k.head.add(enrich(hat)); k.body.add(k.head);
  k.tail = null;
  if (fox) {
    k.tail = foxTail(); k.tail.position.set(0.3, 0.98, -0.95); k.tail.rotation.y = -0.75; k.tail.scale.setScalar(0.92); k.body.add(k.tail);
    k.scarf = [0, 1].map((i) => { const g = new THREE.Group(); g.position.set(-0.12 - i * 0.14, 1.53, -0.52); const m = put(new THREE.PlaneGeometry(0.17, 0.75, 1, 6).translate(0, -0.375, 0), std('#2fb7c9', { side: THREE.DoubleSide })); m.castShadow = true; g.add(m); k.body.add(g); return g; });
  }
  }
  for (const [x, z] of [[1, 1.2], [-1, 1.2], [1.08, -1.1], [-1.08, -1.1]]) { const w = new THREE.Group(), back = z < 0; w.position.set(x, back ? 0.47 : 0.43, z); w.spin = made ? made() : wheel(paint, back); if (back) w.scale.setScalar(1.09); w.add(w.spin); w.front = !back; w.y0 = w.position.y; k.wheels.push(w); k.add(w); }
  // Fiamme a due strati, abbastanza accese da far scattare il bagliore.
  k.flames = [1, -1].flatMap((s) => [['#ff7a12', 0.23, 1.5, 3], ['#fff0a0', 0.12, 0.9, 5]].map(([col, r, l, hot]) => { const f = put(new THREE.ConeGeometry(r, l, 14, 1, true).translate(0, l / 2, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(hot), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0.5 * s, 0.99, -2.08, [-Math.PI / 2 - 0.2, 0, 0]); f.visible = false; k.body.add(f); return f; }));
  for (const s of k.sparks) k.remove(s); k.sparks.length = 0;
  k.shadow.material.opacity = 0.55; k.rich = true;
  k.traverse((o) => { if (o.isMesh && !o.material.transparent && !o.material.isMeshBasicMaterial) o.castShadow = true; });
  return k;
}
