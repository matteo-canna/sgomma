// Lo stadio del Kart-Calcio: prato a strisce, linee, sponde gonfiabili, porte con la rete e il pallone gigante.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { BALL, FIELD, PADS } from '../campo.js';
import { put, std } from './base.js';

const TEAM = ['#ffd21f', '#3d8bff'];
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/** Punti lungo il bordo del campo, uno ogni `step` metri circa: { x, z, r } con `r` = direzione del bordo. */
export function rim(step, out = 0) {
  const { L, W, R } = FIELD, a = W - R, b = L - R, q = R + out, arc = (q * Math.PI) / 2, sides = [[2 * b, (s) => [W + out, -b + s, 0]], [arc, (s) => { const t = s / q; return [a + Math.cos(t) * q, b + Math.sin(t) * q, -t]; }], [2 * a, (s) => [a - s, L + out, -Math.PI / 2]], [arc, (s) => { const t = s / q; return [-a - Math.sin(t) * q, b + Math.cos(t) * q, -Math.PI / 2 - t]; }]], half = sides.reduce((n, [l]) => n + l, 0), n = Math.round(half / step), list = [];
  for (let i = 0; i < n * 2; i++) { let s = ((i % n) + 0.5) * (half / n), k = 0; while (s > sides[k][0]) s -= sides[k++][0]; const [x, z, r] = sides[k][1](s), f = i < n ? 1 : -1; list.push({ x: x * f, z: z * f, r, s: half / n }); }
  return list;
}

function grass() {
  const { L, W, R, G } = FIELD, M = 6, w = (W + M) * 2, h = (L + 14) * 2, k = 2048 / h;
  const tex = canvas(Math.round(w * k), 2048, (x, cw, ch) => {
    x.scale(k, k); x.translate(w / 2, h / 2); x.beginPath(); x.roundRect(-W - 3, -L - 3, W * 2 + 6, L * 2 + 6, R + 3); for (const s of [1, -1]) x.rect(-G - 1.5, s > 0 ? L - 1 : -L - FIELD.D - 2, G * 2 + 3, FIELD.D + 3); x.save(); x.clip('nonzero');
    for (let i = -7; i < 7; i++) { x.fillStyle = i & 1 ? '#5fae45' : '#74c353'; x.fillRect(-W - 4, i * 9.2, W * 2 + 8, 9.3); }
    // Fili d'erba: migliaia di trattini, così da vicino non sembra plastica.
    for (let i = 0; i < 26000; i++) { const g = Math.random(); x.fillStyle = g > 0.5 ? `rgba(190,235,130,${(g - 0.5) * 0.34})` : `rgba(20,70,20,${(0.5 - g) * 0.34})`; x.fillRect((Math.random() - 0.5) * (W * 2 + 8), (Math.random() - 0.5) * h, 0.09, 0.25 + Math.random() * 0.5); }
    x.strokeStyle = 'rgba(255,255,255,.93)'; x.fillStyle = 'rgba(255,255,255,.93)'; x.lineWidth = 0.55; const line = (f) => { x.beginPath(); f(); x.stroke(); };
    line(() => x.roundRect(-W + 1.6, -L + 0.3, W * 2 - 3.2, L * 2 - 0.6, R - 1.4)); line(() => { x.moveTo(-W + 1.6, 0); x.lineTo(W - 1.6, 0); }); line(() => x.arc(0, 0, 11, 0, 7)); x.beginPath(); x.arc(0, 0, 0.9, 0, 7); x.fill();
    for (const s of [1, -1]) { x.fillStyle = s > 0 ? 'rgba(61,139,255,.24)' : 'rgba(255,210,31,.3)'; x.fillRect(-G - 5, s > 0 ? L - 15 : -L, (G + 5) * 2, 15); line(() => x.rect(-G - 5, s > 0 ? L - 15 : -L, (G + 5) * 2, 15)); line(() => x.arc(0, s * (L - 15), 6, s > 0 ? Math.PI : 0, s > 0 ? Math.PI * 2 : Math.PI)); }
    x.restore();
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), std('#ffffff', { map: tex, roughness: 0.92, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.position.y = 0.03; m.receiveShadow = true; m.renderOrder = -1; return m;
}

/** Tutto ciò che sta fermo. Restituisce anche le bandierine da far sventolare. */
export function buildStadium(group) {
  const { L, G, D, H, post } = FIELD; group.add(grass());
  // Sponde: cuscini gonfiabili a colori alterni, interrotti davanti alle porte.
  const pads = rim(4.1, 0.75).filter((p) => !(Math.abs(p.x) < G + 1.6 && Math.abs(p.z) > L)), tones = ['#ff5a4a', '#fff6e2', '#3d8bff', '#ffd21f'], pillow = new THREE.InstancedMesh(new RoundedBoxGeometry(1.3, 1.7, 1, 4, 0.42), std('#ffffff', { roughness: 0.32 }), pads.length), o = new THREE.Object3D(), c = new THREE.Color();
  pads.forEach((p, i) => { o.position.set(p.x, 0.8, p.z); o.rotation.set(0, p.r, 0); o.scale.set(1, 1, p.s + 0.12); o.updateMatrix(); pillow.setMatrixAt(i, o.matrix); pillow.setColorAt(i, c.set(tones[i % 4])); }); pillow.castShadow = pillow.receiveShadow = true; pillow.computeBoundingSphere(); group.add(pillow);
  // Porte: pali bianchi, base e traversa col colore di chi la difende, rete a maglie.
  const mesh = canvas(64, 64, (x) => { x.strokeStyle = '#ffffff'; x.lineWidth = 7; x.strokeRect(0, 0, 64, 64); }); mesh.wrapS = mesh.wrapT = THREE.RepeatWrapping;
  const netM = new THREE.MeshLambertMaterial({ map: mesh, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, opacity: 0.8 }), net = (w, h) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h); return g; };
  for (const s of [1, -1]) {
    const team = s > 0 ? 1 : 0, tone = std(TEAM[team], { roughness: 0.3 }), white = std('#ffffff', { roughness: 0.3 }), g = new THREE.Group(), tube = (a, b, r, m) => { const d = new THREE.Vector3().subVectors(b, a), t = put(new THREE.CylinderGeometry(r, r, d.length(), 16), m); t.position.addVectors(a, b).multiplyScalar(0.5); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); t.castShadow = true; g.add(t); }, V = (x, y, z) => new THREE.Vector3(x, y, z), top = 3.2;
    for (const q of [1, -1]) { tube(V(q * G, 0, 0), V(q * G, H, 0), post, white); tube(V(q * G, 0, 0), V(q * G, 2.2, 0), post + 0.12, tone); tube(V(q * G, H, 0), V(q * G, H, top), 0.16, tone); tube(V(q * G, H, top), V(q * G, 0, D), 0.16, tone); tube(V(q * G, 0.15, 0), V(q * G, 0.15, D), 0.16, tone); g.add(put(new THREE.SphereGeometry(post + 0.14, 16, 12), tone, q * G, H, 0)); }
    tube(V(-G, H, 0), V(G, H, 0), post, tone); tube(V(-G, H, top), V(G, H, top), 0.16, tone); tube(V(-G, 0.15, D), V(G, 0.15, D), 0.16, tone);
    const slope = Math.hypot(H, D - top); g.add(put(net(G * 2, top), netM, 0, H, top / 2, [-Math.PI / 2, 0, 0]), put(net(G * 2, slope), netM, 0, H / 2, (top + D) / 2, [-Math.atan2(D - top, H), 0, 0]));
    const flank = new THREE.ShapeGeometry(new THREE.Shape([[0, 0], [D, 0], [top, H], [0, H]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateY(-Math.PI / 2); for (const q of [1, -1]) g.add(put(flank, netM, q * G, 0, 0));
    g.position.z = s * L; if (s < 0) g.rotation.y = Math.PI; group.add(g);
  }
  // Strisce turbo lungo le fasce.
  const arrow = canvas(128, 128, (x) => { x.fillStyle = '#e8641a'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#fff3c4'; x.lineWidth = 17; x.lineCap = x.lineJoin = 'round'; for (const y of [38, 78, 118]) { x.beginPath(); x.moveTo(30, y); x.lineTo(64, y - 28); x.lineTo(98, y); x.stroke(); } }), glow = std('#ffffff', { map: arrow, emissive: '#ffffff', emissiveMap: arrow, emissiveIntensity: 0.55, roughness: 0.6 });
  for (const [x, z, h] of PADS) { const g = new THREE.Group(); g.add(put(new RoundedBoxGeometry(5.1, 0.12, 5.9, 3, 0.05), std('#2a2d38'), 0, 0.05, 0), put(new THREE.PlaneGeometry(4.7, 5.5).rotateX(-Math.PI / 2).rotateY(Math.PI), glow, 0, 0.13, 0)); g.position.set(x, 0, z); g.rotation.y = h; group.add(g); }
}

let skin = null;
/** Pallone classico: 12 pentagoni neri e 20 esagoni bianchi, calcolati sulla sfera così non ci sono giunture. */
function leather() {
  if (skin) return skin; const f = (1 + Math.sqrt(5)) / 2, P = [], X = []; for (const a of [1, -1]) for (const b of [f, -f]) P.push([0, a, b], [a, b, 0], [b, 0, a]); for (const a of [1, -1]) for (const b of [1, -1]) { for (const c of [1, -1]) X.push([a, b, c]); X.push([0, a / f, b * f], [a / f, b * f, 0], [a * f, 0, b / f]); }
  const all = [...P.map((p) => [p, 0.968]), ...X.map((p) => [p, 1])].map(([[x, y, z], k]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, k]; }), W = 768, HH = 384;
  return (skin = canvas(W, HH, (c) => {
    const img = c.createImageData(W, HH); for (let j = 0; j < HH; j++) { const v = ((j + 0.5) / HH) * Math.PI, sy = Math.sin(v), y = Math.cos(v); for (let i = 0; i < W; i++) {
      const u = (i / W) * Math.PI * 2, x = -Math.cos(u) * sy, z = Math.sin(u) * sy; let a = -9, b = -9, who = 0; for (let n = 0; n < 32; n++) { const q = all[n], d = Math.acos(Math.min(1, x * q[0] + y * q[1] + z * q[2])) * (2 - q[3] * 1) * -1; if (d > a) { b = a; a = d; who = n; } else if (d > b) b = d; }
      const seam = Math.min(1, (a - b) / 0.03), dark = who < 12, t = dark ? [30, 33, 44] : [252, 250, 244], g = dark ? 1 : 0.45 + 0.55 * seam; img.data.set([t[0] * g, t[1] * g, t[2] * g, 255], (j * W + i) * 4); } }
    c.putImageData(img, 0, 0);
  }));
}
/** Il pallone con l'ombra tonda sotto: quando è in volo dice dove cadrà. */
export function makeBall() {
  const g = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(BALL, 40, 28), new THREE.MeshPhysicalMaterial({ map: leather(), roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.25 })); ball.castShadow = true;
  const spot = canvas(128, 128, (x) => { const r = x.createRadialGradient(64, 64, 8, 64, 64, 62); r.addColorStop(0, 'rgba(10,20,10,.6)'); r.addColorStop(0.7, 'rgba(10,20,10,.32)'); r.addColorStop(1, 'rgba(10,20,10,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); });
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(BALL * 2.7, BALL * 2.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: spot, transparent: true, depthWrite: false })); shade.position.y = 0.09;
  const ring = new THREE.Mesh(new THREE.RingGeometry(BALL * 1.05, BALL * 1.25, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); ring.position.y = 0.1;
  g.add(ball, shade, ring); const axis = new THREE.Vector3(), turn = new THREE.Quaternion();
  return Object.assign(g, { ball, shade, ring, /** Rotola nel verso in cui va. */ roll(vx, vz, dt) { const v = Math.hypot(vx, vz); if (v < 0.05) return; axis.set(vz / v, 0, -vx / v); ball.quaternion.premultiply(turn.setFromAxisAngle(axis, (v / BALL) * dt)); } });
}
