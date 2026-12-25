// Kart e pilota della grafica ricca, fatti in Blender (modelli/kart.py e modelli/piloti.py). Avanti = +z; le ruote stanno dove le mette la simulazione.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CHARS } from '../characters.js';
import { bake, enrich, put, std, tint } from './base.js';
import { DARK, fuse, lighten, load, model, painted, piece } from './modelli.js';

export const dressReady = (ids) => Promise.all(['kart', ...ids].map(load));
const NEAR = 30; // metri entro cui un kart si vede a dettaglio pieno, a schermo intero

let frame = null, lights = null;
const chassis = () => frame ??= fuse([model('kart').parts.Scocca, model('kart').parts.Motore]);
/** Fari e fanalini in un solo pezzo, più accesi del bianco: fanno scattare il bagliore. */
const lamps = (garage) => {
  lights ??= [true, false].map((all) => {
    const list = []; for (const s of [1, -1]) { list.push(tint(new THREE.BoxGeometry(0.3, 0.11, 0.05).translate(0.78 * s, 0.58, -1.965), (q, c) => c.setRGB(2.6, 0.09, 0.07))); if (all) list.push(tint(new THREE.SphereGeometry(1, 14, 10).scale(0.1, 0.1, 0.06).translate(0.37 * s, 0.57, 1.985), (q, c) => c.setRGB(1.9, 1.75, 1.35))); }
    return mergeGeometries(list);
  });
  return new THREE.Mesh(lights[garage ? 1 : 0], GLOW);
};
const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });

const plates = new Map();
function plate(n) {
  if (!plates.has(n)) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#fff3dc'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#16181d'; x.font = "104px 'Lilita One', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 64, 72);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; plates.set(n, std('#ffffff', { map: t, roughness: 0.4 }));
  }
  return plates.get(n);
}

const flameGeo = [[0.23, 1.5], [0.12, 0.9]].map(([r, l]) => new THREE.ConeGeometry(r, l, 14, 1, true).translate(0, l / 2, 0));
const flameMat = [['#ff7a12', 3], ['#fff0a0', 5]].map(([col, hot]) => new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(hot), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));

/** Veste un kart già montato; scudo, stelle e molla rimangono. Finché i modelli non ci sono, tiene le forme semplici. */
export function dress(k, id, { hat, garage, sticker }) {
  k.shadow.material.opacity = 0.55;
  const driver = model(id); if (!model('kart') || !driver) return enrich(k);
  const c = CHARS.find((x) => x.id === id), metal = painted(c.color), { parts, plain: fur } = driver, own = model('kart').parts;
  k.body.clear(); for (const w of k.wheels) k.remove(w); k.wheels.length = 0; for (const s of k.sparks) k.remove(s); k.sparks.length = 0;
  const add = (o, dark = false) => { o.castShadow = dark; return o; };
  k.body.add(add(piece(garage ? own.Motore : chassis(), metal, NEAR), true), add(piece(parts.Corpo, fur, NEAR), true), lamps(garage), add(put(new THREE.PlaneGeometry(0.38, 0.38), plate(CHARS.indexOf(c) + 1), 0, 0.68, -1.912, [0, Math.PI, 0])));
  if (garage) k.body.add(bake(enrich(garage))); if (sticker) k.body.add(enrich(sticker));
  k.sw = new THREE.Group(); k.sw.position.set(0, 1.05, 0.5); k.sw.rotation.x = -0.8; k.sw.add(add(piece(own.Volante, metal, NEAR)));
  k.head = new THREE.Group(); k.head.position.set(0, 1.86, -0.25); k.head.add(add(piece(parts.Testa, fur, NEAR), true)); if (hat) k.head.add(bake(enrich(hat)));
  k.tail = null; if (parts.Coda) { k.tail = new THREE.Group(); k.tail.position.set(0.3, 0.98, -0.95); k.tail.rotation.y = -0.75; k.tail.add(add(piece(parts.Coda, fur, NEAR), true)); k.body.add(k.tail); }
  k.scarf = [0, 1].map((i) => { const g = new THREE.Group(); g.position.set(-0.1 - i * 0.12, 1.49, -0.64); g.add(add(piece(parts.Sciarpa, fur, NEAR, 0, 0, 0, [0, i ? 0.25 : -0.1, 0]))); g.scale.setScalar(1 - i * 0.14); return g; });
  k.body.add(k.sw, k.head, ...k.scarf);
  // Le quattro ruote sono un disegno solo: `roll` ne aggiorna le posizioni a ogni fotogramma.
  const rim = own.Ruota, four = new THREE.InstancedMesh(rim, painted(c.color, true), 4); four.customDepthMaterial = DARK.plain; lighten(four, NEAR); four.frustumCulled = false; four.castShadow = four.receiveShadow = true; four.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (const [x, z] of [[1, 1.2], [-1, 1.2], [1.08, -1.1], [-1.08, -1.1]]) { const w = new THREE.Object3D(), back = z < 0; w.position.set(x, back ? 0.47 : 0.43, z); if (back) w.scale.setScalar(1.09); w.spin = new THREE.Object3D(); w.front = !back; w.y0 = w.position.y; k.wheels.push(w); }
  const m = new THREE.Matrix4();
  k.roll = () => { k.wheels.forEach((w, i) => { w.updateMatrix(); w.spin.updateMatrix(); four.setMatrixAt(i, m.multiplyMatrices(w.matrix, w.spin.matrix)); }); four.instanceMatrix.needsUpdate = true; }; k.roll(); k.add(four);
  // Fiamme a due strati, abbastanza accese da far scattare il bagliore.
  k.flames = [1, -1].flatMap((s) => flameGeo.map((g, i) => { const f = put(g, flameMat[i], 0.5 * s, 0.99, -2.08, [-Math.PI / 2 - 0.2, 0, 0]); f.visible = false; k.body.add(f); return f; }));
  k.rich = true; return k;
}
