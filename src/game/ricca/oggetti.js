// Gli oggetti che volano, rotolano e brillano in gara: un disegno solo per ciascuno, più la fiamma.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { put, std, tint } from './base.js';
import { load, painted, piece } from './modelli.js';

const paint = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12, ...o });
const colored = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo; return tint(g, (q, c) => c.set(hex)); };
const hot = (hex, k, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), ...o });
const flame = (hex, k) => hot(hex, k, { transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
const cast = (m) => { m.castShadow = true; return m; };

const body = paint('#ffffff', { vertexColors: true }), fire = [[0.3, 1.7, flame('#ff7a12', 3)], [0.16, 1.05, flame('#fff0a0', 5)]];
let rocketGeo, bombGeo;
/** Razzo: naso verso z positivo. */
export function rocket() {
  rocketGeo ??= (() => {
    const shell = (list, hex) => colored(new THREE.LatheGeometry(list.map(([r, y]) => new THREE.Vector2(r, y)), 20), hex), fin = new THREE.Shape([[0, 0], [0.62, -0.42], [0.62, -0.8], [0, -0.52]].map(([x, y]) => new THREE.Vector2(x, y)));
    const wing = new THREE.ExtrudeGeometry(fin, { depth: 0.07, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }).translate(0.3, -0.25, -0.035);
    return mergeGeometries([
      shell([[0.26, -0.95], [0.4, -0.7], [0.46, -0.1], [0.44, 0.35]], '#f2382c'), shell([[0.44, 0.35], [0.455, 0.37], [0.42, 0.5], [0.41, 0.52]], '#ffd21f'), shell([[0.41, 0.52], [0.33, 0.85], [0.19, 1.15], [0.06, 1.33], [0, 1.37]], '#fff6e2'), shell([[0, -0.9], [0.2, -0.9], [0.3, -1.12], [0.24, -1.12], [0.16, -0.96]], '#3a3f4b'),
      ...[0, 1, 2, 3].map((i) => colored(wing.clone().rotateY((i * Math.PI) / 2 + 0.785), '#ffd21f')), ...[1, -1].map((s) => colored(new THREE.SphereGeometry(0.13, 12, 8).scale(1, 1, 0.5).translate(0, 0.12, 0.44 * s), '#bfe9ff')),
    ]).rotateX(Math.PI / 2);
  })();
  const o = new THREE.Group(); o.add(cast(new THREE.Mesh(rocketGeo, body)), ...fire.map(([r, l, m]) => put(new THREE.ConeGeometry(r, l, 12, 1, true).translate(0, l / 2, 0), m, 0, 0, -1.08, [-Math.PI / 2, 0, 0]))); return o;
}
/** Bomba con la miccia accesa. */
export function bomb() {
  bombGeo ??= mergeGeometries([
    colored(new THREE.SphereGeometry(0.75, 26, 20), '#1b1d26'), colored(new THREE.CylinderGeometry(0.25, 0.29, 0.26, 16).translate(0, 0.79, 0), '#a8adba'), colored(new THREE.TorusGeometry(0.752, 0.06, 8, 30).rotateX(Math.PI / 2), '#f2382c'),
    colored(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.88, 0], [0.04, 1.08, 0], [0.2, 1.2, 0.03], [0.34, 1.16, 0.05]].map((p) => new THREE.Vector3(...p))), 10, 0.055, 7), '#d9b98a'),
  ]);
  const g = new THREE.Group(); g.add(cast(new THREE.Mesh(bombGeo, body)), g.fuse = put(new THREE.OctahedronGeometry(0.2), hot('#ffb23a', 4), 0.36, 1.17, 0.05)); return g;
}

const five = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, r = i % 2 ? 0.4 : 0.93; return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r); }));
const starGeo = new THREE.ExtrudeGeometry(five, { depth: 0.08, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.2, bevelSegments: 4, curveSegments: 1 }).translate(0, 0, -0.04);
const starMats = [paint('#ffc414', { emissive: '#7a4d00', roughness: 0.25, metalness: 0.25 }), paint('#ff6a1a', { emissive: '#8a2600', roughness: 0.25, metalness: 0.25 })];
export function star(s) { const m = cast(put(starGeo, starMats[s.punti === 3 ? 1 : 0], s.x, 1.5, s.z)); m.size = s.punti === 3 ? 1.45 : 0.95; return m; }

/** Corona della modalità: lo stesso modello del garage, più grande, con il fascio di luce che parte da sopra. */
export function crown() {
  const g = new THREE.Group(), top = g.top = new THREE.Group(), c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), l = x.createLinearGradient(0, 0, 0, 128);
  l.addColorStop(0, 'rgb(255 214 80/0)'); l.addColorStop(0.9, 'rgb(255 214 80/.5)'); l.addColorStop(1, 'rgb(255 214 80/0)'); x.fillStyle = l; x.fillRect(0, 0, 4, 128); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  g.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.6, 26, 18, 1, true).translate(0, 13, 0), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true, fog: false }));
  g.add(top, g.beam);
  load('cappelli').then((m) => { if (!m) return; const geo = m.parts.Coroncina; geo.computeBoundingBox(); const b = geo.boundingBox, k = 2.1 / (b.max.x - b.min.x), o = cast(piece(geo, painted('#d6263f', false, 'cappelli'), 60, 0, -b.min.y * k, -((b.max.z + b.min.z) / 2) * k)); o.scale.setScalar(k); top.add(o); });
  return g;
}

/** Buccia di banana: quattro strisce che ricadono dal picciolo, gialle fuori e crema dentro. */
function strip(turn, long) {
  const N = 12, M = 4, pos = [], col = [], ix = [], skin = new THREE.Color('#ffcf1a'), tip = new THREE.Color('#6b4a12'), pulp = new THREE.Color('#fff1bd'), c = new THREE.Color();
  for (const inner of [0, 1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const u = i / N, w = (j / M) * 2 - 1, r = 0.14 + long * u ** 1.25, y = 0.12 + 0.98 * (1 - u) ** 1.9 + 0.16 * Math.max(0, u - 0.8) * 5 * u, half = 0.13 + 0.36 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.08)) * (1 - u * 0.35), a = turn + w * 0.1;
    pos.push(Math.sin(a) * r + Math.cos(turn) * w * half, y - w * w * 0.12 - inner * 0.05, Math.cos(a) * r - Math.sin(turn) * w * half);
    c.copy(inner ? pulp : skin); if (u > 0.86) c.lerp(tip, (u - 0.86) * 6); col.push(c.r, c.g, c.b);
  }
  for (const inner of [0, 1]) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = inner * (N + 1) * (M + 1) + i * (M + 1) + j, q = k + M + 1; ix.push(...(inner ? [k, k + 1, q, k + 1, q + 1, q] : [k, q, k + 1, k + 1, q, q + 1])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
let peelGeo = null; const peelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide, emissive: '#5a3c00', emissiveIntensity: 0.35 });
export function peel() {
  peelGeo ??= mergeGeometries([...[[0.3, 1.45], [1.9, 1.3], [3.4, 1.5], [4.95, 1.28]].map((q) => strip(...q).toNonIndexed()), colored(new THREE.CylinderGeometry(0.1, 0.17, 0.42, 9).rotateZ(0.22).translate(-0.04, 1.2, 0).deleteAttribute('uv'), '#8a6a1c')]);
  return cast(new THREE.Mesh(peelGeo, peelMat));
}
export const glueMats = [new THREE.MeshBasicMaterial({ color: '#c22a72' }), paint('#ff4f9e', { roughness: 0.12, emissive: '#5a0f35' }), new THREE.MeshBasicMaterial({ color: '#ffe3f0' })];

/** Patata bollente: bitorzoluta, con gli occhi scuri. `skin` è il materiale da scaldare. */
let tuber = null;
export function spud() {
  if (!tuber) {
    tuber = new THREE.SphereGeometry(0.62, 26, 20); const p = tuber.attributes.position, v = new THREE.Vector3(), eyes = [[0.5, 0.5, 0.7], [-0.8, 0.2, 0.4], [0.2, -0.4, -0.9], [0.9, -0.1, -0.2], [-0.4, 0.7, -0.5], [-0.3, -0.3, 0.9]].map((e) => new THREE.Vector3(...e).normalize()), c = new Float32Array(p.count * 3), k = new THREE.Color();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(), near = Math.max(...eyes.map((e) => e.dot(n))); v.multiplyScalar(1 + 0.07 * Math.sin(n.x * 5 + 1) * Math.cos(n.y * 4) + 0.05 * Math.sin(n.z * 7) - 0.1 * Math.max(0, (near - 0.95) / 0.05)); p.setXYZ(i, v.x * 0.86, v.y * 0.8, v.z * 1.22); k.set(near > 0.965 ? '#6b4423' : '#d09a55').offsetHSL(0, 0, 0.03 * Math.sin(n.x * 17 + n.y * 13)); k.toArray(c, i * 3); }
    tuber.setAttribute('color', new THREE.BufferAttribute(c, 3)); tuber.computeVertexNormals();
  }
  const skin = std('#ffffff', { vertexColors: true, roughness: 0.8, emissive: '#ff4a12', emissiveIntensity: 0.3 }), g = new THREE.Group(), m = new THREE.Mesh(tuber, skin); m.castShadow = true; g.add(m); g.skin = skin; return g;
}
