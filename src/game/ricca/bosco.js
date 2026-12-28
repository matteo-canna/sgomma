// Il legno della Foresta: il ponte a cavalletti sopra la gola e il tronco che rotola in mezzo alla strada.
import * as THREE from 'three';
import { bake, put, std } from './base.js';

/** Un trave tondo da `a` a `b`. */
function pole(a, b, r, m, r2 = r) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, a.distanceTo(b), 9), m); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); return o; }

/** Il ponte sta dove il terreno se ne va sotto la strada: bordi di assi, travi, cavalletti fino al fondo e due portali di tronchi. */
export function buildBridge(group, track, b, { loft, plank, raw, gate, bulb }) {
  const { half, wall } = track, board = plank('#9a6a3e', '#c08a54'), wood = std('#8a5c38', { roughness: 0.9 }), dark = std('#5f3f28', { roughness: 0.95 }), trim = std(gate.trim, { roughness: 0.5 }), a = b.d0 - 1, z = b.d1 + 1, deck = 1.5; board.side = THREE.DoubleSide;
  for (const s of [-1, 1]) group.add(loft(track, [[s * (half + 1.3), 0.02], [s * (wall + 1), 0.02]], 3.4, board, a, z), loft(track, [[s * (wall + 1), 0.02], [s * (wall + 1), -deck]], 3.4, board, a, z));
  group.add(loft(track, [[-wall - 1, -deck], [wall + 1, -deck]], 3.4, board, a, z));
  const parts = new THREE.Group(), at = (d, lat, y = 0) => { const p = track.at(d, lat); return new THREE.Vector3(p.x, p.y + y, p.z); }, base = (d, lat) => { const p = track.at(d, lat); return new THREE.Vector3(p.x, raw(p.x, p.z) - 0.6, p.z); };
  const n = Math.round((b.d1 - b.d0) / 11);
  for (let i = 0; i <= n; i++) { // cavalletti
    const d = b.d0 + ((b.d1 - b.d0) * i) / n, lats = [-wall + 1, -wall * 0.36, wall * 0.36, wall - 1], legs = lats.map((lat) => [at(d, lat, -deck), base(d, lat + Math.sign(lat) * 1.6)]).filter(([t, f]) => t.y - f.y > 1.4); if (legs.length < 2) continue;
    for (const [t, f] of legs) parts.add(pole(f, t, 0.62, wood, 0.5));
    parts.add(pole(at(d, -wall - 0.6, -deck - 0.35), at(d, wall + 0.6, -deck - 0.35), 0.42, dark));
    for (let j = 1; j < legs.length; j++) { const [t0, f0] = legs[j - 1], [t1, f1] = legs[j], deep = Math.min(t0.y - f0.y, t1.y - f1.y); if (deep < 5) continue; const lerp = (t, f, k) => t.clone().lerp(f, k); for (let k = 0, steps = Math.max(1, Math.round(deep / 7)); k < steps; k++) { const p = k / steps, q = (k + 1) / steps * 0.94; parts.add(pole(lerp(t0, f0, p), lerp(t1, f1, q), 0.2, dark), pole(lerp(t1, f1, p), lerp(t0, f0, q), 0.2, dark), pole(lerp(t0, f0, q), lerp(t1, f1, q), 0.26, wood)); } }
  }
  for (const d of [b.d0 - 3, b.d1 + 3]) { // portali
    const L = at(d, -wall - 0.9), R = at(d, wall + 0.9), top = Math.max(L.y, R.y) + 10.4, up = (p, y) => new THREE.Vector3(p.x, y, p.z), l = up(L, top), r = up(R, top), out = r.clone().sub(l).normalize();
    parts.add(pole(up(L, L.y - 1.5), up(L, top + 0.7), 0.78, wood, 0.6), pole(up(R, R.y - 1.5), up(R, top + 0.7), 0.78, wood, 0.6), pole(l.clone().addScaledVector(out, -2), r.clone().addScaledVector(out, 2), 0.6, wood), pole(up(l, top - 2.1), up(r, top - 2.1), 0.36, dark));
    for (let i = 1; i < 12; i++) { const p = l.clone().lerp(r, i / 12); parts.add(pole(up(p, top - 2.1), up(p, top), 0.16, dark)); if (i % 2) parts.add(pole(up(p, top - 3), up(p, top - 2.1), 0.05, dark), put(new THREE.SphereGeometry(0.36, 12, 9), bulb, p.x, top - 3.2, p.z)); }
    for (const p of [l, r]) parts.add(put(new THREE.ConeGeometry(1.15, 1.3, 10), trim, p.x, top + 1.2, p.z));
  }
  group.add(bake(parts));
}

/** Il sovrappasso dei circuiti: soletta di cemento, muretti e piloni che scendono ai lati della strada di sotto. `clear(x, z)`: metri dal centro della strada più bassa. */
export function buildFlyover(group, track, b, { loft, raw, clear, low }) {
  const { half, wall } = track, slab = std('#a9abad', { roughness: 0.9, side: THREE.DoubleSide }), under = std('#8b8e92', { roughness: 0.95, side: THREE.DoubleSide }), a = b.d0 - 2, z = b.d1 + 2, deck = 1.3, parts = new THREE.Group();
  for (const s of [-1, 1]) group.add(loft(track, [[s * (half + 1.2), 0.02], [s * (wall + 1.2), 0.02]], 6, slab, a, z), loft(track, [[s * (wall + 1.2), 0.9], [s * (wall + 1.2), -deck]], 6, slab, a, z), loft(track, [[s * (wall + 0.8), 0.9], [s * (wall + 1.2), 0.9]], 6, slab, a, z)); group.add(loft(track, [[-wall - 1.2, -deck], [wall + 1.2, -deck]], 6, under, a, z));
  for (let d = b.d0; d <= b.d1; d += 5) for (const lat of [-wall + 1, 0, wall - 1]) { const p = track.at(d, lat), q = clear(p.x, p.z); if (q < low + 1.6 || q > low + 7) continue; const y = raw(p.x, p.z) - 6, h = p.y - deck - y; if (h > 6.5) parts.add(put(new THREE.CylinderGeometry(0.9, 0.9, h, 14), under, p.x, y + h / 2, p.z)); }
  if (parts.children.length) group.add(bake(parts));
}

let log = null;
/** Un tronco lungo `long` metri, sdraiato sull'asse x: corteccia, anelli sulle due teste, un paio di monconi. */
export function makeLog(r, long) {
  if (!log) {
    const face = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const bark = std('#ffffff', { roughness: 0.95, map: face(128, 256, (x, w, h) => { x.fillStyle = '#7a5233'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const a = (i * 47) % w, b = (i * 89) % h, l = 24 + ((i * 31) % 60); x.fillStyle = ['#573821', '#8f6340', '#67452b', '#a3764d'][i % 4]; x.fillRect(a, b, 2 + (i % 4), l); } x.fillStyle = '#5f8f3e'; for (let i = 0; i < 16; i++) { x.globalAlpha = 0.75; x.beginPath(); x.ellipse((i * 53) % w, (i * 97) % h, 7 + (i % 5) * 2, 14 + (i % 4) * 5, 0, 0, 7); x.fill(); } }) });
    const rings = std('#ffffff', { roughness: 0.8, map: face(128, 128, (x) => { x.fillStyle = '#e0b67c'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#a8743f'; x.lineWidth = 2.4; for (let q = 7; q < 62; q += 8) { x.beginPath(); x.arc(64 + (q % 3), 64, q, 0, 7); x.stroke(); } x.strokeStyle = '#5d3c22'; x.lineWidth = 7; x.beginPath(); x.arc(64, 64, 61, 0, 7); x.stroke(); }) });
    const g = new THREE.Group(); g.add(put(new THREE.CylinderGeometry(r, r * 1.06, long, 18, 1, true), bark, 0, 0, 0, [0, 0, Math.PI / 2])); for (const s of [1, -1]) g.add(put(new THREE.CircleGeometry(s > 0 ? r * 1.06 : r, 18), rings, s * long / 2, 0, 0, [0, (s * Math.PI) / 2, 0]));
    for (const [x, a] of [[-long * 0.22, 0.6], [long * 0.27, 3.4]]) g.add(put(new THREE.CylinderGeometry(0.13, 0.2, 0.55, 8).translate(0, r + 0.1, 0), bark, x, 0, 0, [a, 0, 0]));
    log = bake(g);
  }
  return log.clone();
}
