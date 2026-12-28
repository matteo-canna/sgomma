// I dintorni veri di un circuito: edifici, acqua, boschi, colline e montagne presi dai dati aperti (© OpenStreetMap, Overture Maps) e portati nella scala del gioco da modelli/luoghi/.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { colorMap, normalMap, seeded } from './base.js';

const data = import.meta.glob('../../contenuti/luoghi/*.json', { eager: true, import: 'default' });
const S = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); }, cache = new Map();

/** Legge i dati di un posto. Tutto in coordinate della pista; `null` se quel posto non ha dati. */
export function readPlace(track) {
  const raw = data[`../../contenuti/luoghi/${track.theme}.json`]; if (!raw) return null; const key = `${track.theme}|${!!track.flipped}`; if (cache.has(key)) return cache.get(key);
  const f = track.flipped ? -1 : 1, [ox, oz, cell, n] = raw.griglia, kind = new Uint8Array(n * n); { let i = 0; for (const [, c, q] of raw.suolo.matchAll(/([a-z.])(\d*)/g)) { const m = +(q || 1); kind.fill(c.charCodeAt(0), i, i + m); i += m; } }
  const at = (x, z) => { const i = Math.round((x * f - ox) / cell), j = Math.round((z - oz) / cell); return i < 0 || j < 0 || i >= n || j >= n ? null : String.fromCharCode(kind[j * n + i]); };
  // Quanto manca alla riva, in metri: positivo dentro l'acqua.
  const far = (test) => { const d = new Float32Array(n * n); for (let k = 0; k < n * n; k++) d[k] = test(kind[k]) ? 0 : 1e4; const go = (i, j, a, b) => { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < n && q < n) d[j * n + i] = Math.min(d[j * n + i], d[q * n + p] + (a && b ? 1.414 : 1)); }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { go(i, j, -1, 0); go(i, j, 0, -1); go(i, j, -1, -1); go(i, j, 1, -1); } for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) { go(i, j, 1, 0); go(i, j, 0, 1); go(i, j, 1, 1); go(i, j, -1, 1); } return d; };
  const W = 119, out = far((k) => k === W), inn = far((k) => k !== W), sea = out.map((v, k) => (inn[k] - v) * cell), hasWater = kind.includes(W);
  const bil = (a, m, x, z, c, x0, z0) => { const u = Math.min(m - 1.001, Math.max(0, (x - x0) / c)), v = Math.min(m - 1.001, Math.max(0, (z - z0) / c)), i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, k = j * m + i; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + m] * (1 - p) + a[k + m + 1] * p) * q; };
  const [kq, b64] = raw.quote, hs = Float32Array.from(atob(b64), (c) => ((c.charCodeAt(0) << 24) >> 24) * kq), span = cell * (n - 1), mid = [ox + span / 2, oz + span / 2], KM = [1, 1.6, 2.5, 4, 6.5, 10, 15];
  const place = {
    raw, n, cell, span, scale: raw.scala, kind: at, hasWater, f,
    shore: (x, z) => bil(sea, n, x * f, z, cell, ox, oz),
    /** Quanto il terreno vero sta sopra (o sotto) la strada lì vicino. */
    rise: (x, z) => bil(hs, 48, x * f, z, span / 47, ox, oz),
    /** Le montagne all'orizzonte: la stessa altezza sull'orizzonte che hanno dal vero. */
    ridge(x, z) { const dx = x * f - mid[0], dz = z - mid[1], r = Math.hypot(dx, dz), a = ((Math.atan2(dx, dz) / (2 * Math.PI) + 1) % 1) * 72, i = Math.floor(a) % 72, j = (i + 1) % 72, p = a - Math.floor(a), r0 = span * 0.5, t = Math.min(1, Math.max(0, (r - r0) / Math.max(120, 900 - r0))) * 6, k = Math.min(5, Math.floor(t)), q = t - k, H = raw.orizzonte, h = (c) => (H[i][c] * (1 - p) + H[j][c] * p) / (KM[c] * 1000); return (h(k) * (1 - q) + h(k + 1) * q) * r * 1.15; },
    trees: raw.alberi.map(([x, z]) => ({ x: x * f, z })), pools: raw.piscine.map(([x, z, s]) => ({ x: x * f, z, s })), stands: raw.tribune.map(([u, s, w, d]) => ({ u, s: s * f, w, d })),
    /** Punto dato nelle coordinate del file (utile per i luoghi famosi): vale anche per la pista allo specchio. */
    spot: (x, z) => [x * f, z],
  };
  place.buildings = raw.edifici.map(([c, h, ...v]) => { const p = []; let x = 0, z = 0; for (let i = 0; i < v.length; i += 2) { x += v[i]; z += v[i + 1]; p.push([(x / 2) * f, z / 2]); } if (f < 0) p.reverse(); const mx = p.reduce((a, q) => a + q[0], 0) / p.length, mz = p.reduce((a, q) => a + q[1], 0) / p.length; let area = 0; p.forEach((q, i) => { const o = p[(i + 1) % p.length]; area += q[0] * o[1] - o[0] * q[1]; }); return { c, h, p, x: mx, z: mz, area: Math.abs(area) / 2 }; });
  cache.set(key, place); return place;
}

/** Colori del terreno vero: una trama grande quanto il posto. Il quarto valore dice quanto copre il fondo della ricetta. */
export function soilTint(place, tones = {}) {
  const T = { f: ['#33502a', 0.55], s: ['#7c8550', 0.5], g: null, d: ['#dcc592', 0.85], r: ['#a39a8c', 0.75], p: ['#8f9194', 0.85], o: ['#a89f5c', 0.55], t: ['#4f9a4c', 0.7], m: ['#a8a39a', 0.95], ...tones }, { n } = place, px = new Uint8Array(n * n * 4), c = new THREE.Color(), [ox, oz, cell] = place.raw.griglia;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const t = T[place.kind((ox + i * cell) * place.f, oz + j * cell)], k = (j * n + (place.f < 0 ? n - 1 - i : i)) * 4; if (!t) { px.set([128, 128, 128, 0], k); continue; } c.set(t[0]); px.set([c.r * 255, c.g * 255, c.b * 255, t[1] * 255].map(Math.round), k); }
  const t = new THREE.DataTexture(px, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const x0 = place.f < 0 ? -(ox + place.span) : ox; return { map: t, at: new THREE.Vector3(x0, oz, place.span) };
}

// ------------------------------------------------------------------ facciate: quattro campate per quattro piani, 14 x 12,8 metri
const rgb = (h) => { const c = Number.parseInt(h.slice(1), 16); return [c >> 16, (c >> 8) & 255, c & 255]; };
const FACES = {
  // riviera: finestre alte con le persiane, balconcini con la ringhiera
  riviera: (u, v, i, j) => { const w = Math.abs(u - 0.5) < 0.13 && v > 0.22 && v < 0.8, s = !w && Math.abs(u - 0.5) < 0.27 && v > 0.2 && v < 0.82, b = (i + j) % 2 === 0 && v > 0.1 && v < 0.36 && Math.abs(u - 0.5) < 0.36; if (b && (v < 0.13 || v > 0.33 || (u * 40) % 1 < 0.3)) return ['#4a4d52', 1.3]; if (w) return ['glass', 0.1]; if (s) return [(v * 26) % 1 < 0.35 ? '#4f6f63' : '#6c8d80', 0.9]; if (Math.abs(u - 0.5) < 0.3 && v > 0.8 && v < 0.86) return ['#ffffff', 1.2]; return [v < 0.045 ? '#e9e5dc' : '#ffffff', v < 0.045 ? 1.1 : 0.7]; },
  // terrazze: palazzo moderno con i balconi continui e i parapetti di vetro
  terrazze: (u, v) => { if (v < 0.1) return ['#ffffff', 1.6]; if (v < 0.36) return [u % 0.25 < 0.012 ? '#c9d2d6' : '#8fa9b2', 1.2]; if (v > 0.92) return ['#c9c9c6', 0.5]; if (u < 0.05 || u > 0.95) return ['#e8e6e0', 0.9]; return Math.abs(u - 0.5) < 0.02 ? ['#d9dadb', 0.4] : ['glass', 0.1]; },
  vetro: (u, v) => (v < 0.07 || u % 0.5 < 0.035 ? ['#aeb9c2', 0.8] : v < 0.24 ? ['#5d7688', 0.45] : ['glass', 0.35]),
  casa: (u, v, i) => (Math.abs(u - 0.5) < 0.2 && v > 0.32 && v < 0.78 && i % 2 === 0 ? (Math.abs(u - 0.5) < 0.012 || Math.abs(v - 0.55) < 0.015 || Math.abs(u - 0.5) > 0.18 || v < 0.35 || v > 0.75 ? ['#f7f7f4', 0.8] : ['glass', 0.1]) : ['#ffffff', 0.6]),
  // pietra: arcate e cornici, come i palazzi di Baku o delle vecchie capitali
  pietra: (u, v) => { const r = Math.hypot((u - 0.5) / 0.2, Math.max(0, v - 0.62) / 0.17); if (Math.abs(u - 0.5) < 0.2 && v > 0.16 && (v < 0.62 || r < 1)) return Math.abs(u - 0.5) < 0.015 || Math.abs(v - 0.5) < 0.015 ? ['#e6dcc8', 0.3] : ['glass', 0.1]; if (Math.hypot((u - 0.5) / 0.27, Math.max(0, v - 0.62) / 0.24) < 1 && v > 0.12) return ['#fffaf0', 1.1]; if (v < 0.06 || v > 0.95) return ['#fff6e4', 1.4]; return [(v * 12) % 1 < 0.09 ? '#d9cfba' : '#ffffff', (v * 12) % 1 < 0.09 ? 0.45 : 0.7]; },
  capannone: (u, v, i, j) => (j === 2 && v > 0.3 && v < 0.75 ? ['glass', 0.3] : [(u * 9) % 1 < 0.12 ? '#cfd4d8' : '#ffffff', (u * 9) % 1 < 0.12 ? 0.35 : 0.75]),
};
const skins = new Map();
function skin(style, night, glow) {
  const key = `${style}|${night}|${glow}`; if (skins.has(key)) return skins.get(key); const N = 512, r = seeded(style.length * 7 + 3), lit = Array.from({ length: 64 }, () => r()), h = new Float32Array(N * N), grit = seeded(4), F = FACES[style], on = night ? 0.55 : 0.1, lamp = new Uint8Array(N * N);
  const map = colorMap(N, (x, y, k) => { const Y = N - 1 - y, i = x >> 7, j = Y >> 7, u = ((x & 127) + 0.5) / 128, v = ((Y & 127) + 0.5) / 128, [c, e] = F(u, v, i, j); h[k] = e; if (c === 'glass') { const own2 = lit[j * 4 + i + (u > 0.5 ? 16 : 0)], yes = own2 < on; lamp[k] = yes ? 1 : 0; const g = 0.75 + 0.5 * v + (own2 - 0.5) * 0.25; return yes ? [255, 214, 150] : [38 * g, 58 * g, 78 * g]; } const q = 0.95 + grit() * 0.05 - (v < 0.16 && style !== 'vetro' ? 0.03 : 0); return rgb(c).map((t) => t * q); });
  const rough = colorMap(N, (x, y, k) => { const g = h[k] <= 0.36 && style !== 'casa' ? 60 : h[k] < 0.15 ? 60 : 215; return [0, g, 0]; }); rough.colorSpace = THREE.NoColorSpace;
  const glowT = colorMap(N, (x, y, k) => (lamp[k] ? [255, 200, 130] : [0, 0, 0])), m = new THREE.MeshStandardMaterial({ map, normalMap: normalMap(N, h, 2.2), roughnessMap: rough, roughness: 1, vertexColors: true, emissive: '#ffffff', emissiveMap: glowT, emissiveIntensity: night ? 0.9 * glow : 0.35, envMapIntensity: 1.1 });
  skins.set(key, m); return m;
}
let roofM = null;

/**
 * Alza gli edifici veri. `look(b)` decide per ognuno { style, c (colore del muro), roof ('piatto' | 'tegole' | 'lamiera'), rc (colore del tetto), h, skip }.
 * Quelli vicini alla pista hanno anche i balconi in rilievo. Restituisce un gruppo già diviso in riquadri.
 */
export function buildCity({ place, look, ground, D, wall, night = false, glow = 1, only = () => true }) {
  const group = new THREE.Group(), by = new Map(), col = new THREE.Color(), r = seeded(31), CELL = 260;
  const bag = (key) => { if (!by.has(key)) by.set(key, { pos: [], nor: [], uv: [], col: [], ix: [] }); return by.get(key); };
  const quad = (b, p, n, uv, c) => { const k = b.pos.length / 3; for (let i = 0; i < 4; i++) { b.pos.push(...p[i]); b.nor.push(...n); b.uv.push(...uv[i]); b.col.push(c.r, c.g, c.b); } b.ix.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (const b of place.buildings) {
    if (!only(b)) continue; const L = look(b, r); if (!L || L.skip) continue; const cell = `${Math.floor(b.x / CELL)},${Math.floor(b.z / CELL)}`, wallB = bag(`${L.style}|${cell}`), top = bag(`tetto|${cell}`), h = L.h ?? b.h, p = b.p, n = p.length;
    let y0 = Infinity, y9 = -Infinity; for (const [x, z] of p) { const y = ground(x, z); y0 = Math.min(y0, y); y9 = Math.max(y9, y); } const Y = Math.max(y9 + 2.5, (y0 + y9) / 2 + h), base = y0 - 1.5; let ccw = 0; p.forEach((q, i) => { const o = p[(i + 1) % n]; ccw += q[0] * o[1] - o[0] * q[1]; }); const sg = ccw > 0 ? 1 : -1, near = D(b.x, b.z) < wall + 62; col.set(L.c); const wc = col.clone(), rc = new THREE.Color(L.rc ?? '#b9b6ae'), trim = wc.clone().lerp(new THREE.Color('#ffffff'), 0.55), off = Math.floor(r() * 4) / 4;
    const floors = Math.max(1, Math.round((Y - base - 1.5) / 3.2)), fh = (Y - base) / floors;
    for (let i = 0; i < n; i++) {
      const a = p[i], c = p[(i + 1) % n], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.3) continue; const nx = (dz / l) * sg, nz = (-dx / l) * sg, bays = Math.max(1, Math.round(l / 3.5)) / 4, [s, e] = sg > 0 ? [c, a] : [a, c];
      quad(wallB, [[s[0], base, s[1]], [e[0], base, e[1]], [e[0], Y, e[1]], [s[0], Y, s[1]]], [nx, 0, nz], [[off, 0], [off + bays, 0], [off + bays, floors / 4], [off, floors / 4]], wc);
      // cornicione
      if (L.style !== 'vetro') { const o = 0.35, q = 0.5, S0 = [s[0] + nx * o, s[1] + nz * o], E0 = [e[0] + nx * o, e[1] + nz * o]; quad(top, [[S0[0], Y - q, S0[1]], [E0[0], Y - q, E0[1]], [E0[0], Y + 0.3, E0[1]], [S0[0], Y + 0.3, S0[1]]], [nx, 0, nz], [[0, 0], [1, 0], [1, 1], [0, 1]], trim); quad(top, [[S0[0], Y + 0.3, S0[1]], [E0[0], Y + 0.3, E0[1]], [e[0], Y + 0.3, e[1]], [s[0], Y + 0.3, s[1]]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], trim); }
      // balconi in rilievo sulle facciate vicine
      if (near && l > 5 && floors > 2 && (L.style === 'terrazze' || L.style === 'riviera')) { const deep = L.style === 'terrazze' ? 1.25 : 0.8; for (let f = 1; f < floors; f++) { const spans = L.style === 'terrazze' ? [[0.04, 0.96]] : Array.from({ length: Math.round(bays * 4) }, (_, k) => (((k + f) % 2 ? null : [(k + 0.12) / (bays * 4), (k + 0.88) / (bays * 4)]))).filter(Boolean).slice(0, 8); for (const [u0, u1] of spans) { const at = (u, d) => [s[0] + (e[0] - s[0]) * u + nx * d, s[1] + (e[1] - s[1]) * u + nz * d], A = at(u0, 0), B = at(u1, 0), C = at(u1, deep), E = at(u0, deep), y = base + f * fh; quad(top, [[E[0], y, E[1]], [C[0], y, C[1]], [B[0], y, B[1]], [A[0], y, A[1]]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], trim); quad(top, [[E[0], y - 0.22, E[1]], [C[0], y - 0.22, C[1]], [C[0], y + 0.05, C[1]], [E[0], y + 0.05, E[1]]], [nx, 0, nz], [[0, 0], [1, 0], [1, 1], [0, 1]], trim); quad(top, [[A[0], y - 0.22, A[1]], [B[0], y - 0.22, B[1]], [C[0], y - 0.22, C[1]], [E[0], y - 0.22, E[1]]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], trim); } } }
    }
    // tetto: a falde se piccolo e semplice, altrimenti piatto col parapetto
    const ring = p.map((q) => new THREE.Vector2(q[0], q[1])), k0 = top.pos.length / 3;
    if (L.roof === 'tegole' && n <= 8 && b.area < 900) { const rise = Math.min(4.2, Math.sqrt(b.area) * 0.2); for (let i = 0; i < n; i++) { const a = p[i], c = p[(i + 1) % n], [s, e] = sg > 0 ? [c, a] : [a, c], v1 = new THREE.Vector3(e[0] - s[0], 0, e[1] - s[1]), v2 = new THREE.Vector3(b.x - s[0], rise, b.z - s[1]), N = v1.cross(v2).normalize(), k = top.pos.length / 3; if (N.y < 0) N.negate(); for (const q of [[s[0], Y + 0.3, s[1]], [e[0], Y + 0.3, e[1]], [b.x, Y + 0.3 + rise, b.z]]) { top.pos.push(...q); top.nor.push(N.x, N.y, N.z); top.uv.push(0, 0); top.col.push(rc.r, rc.g, rc.b); } top.ix.push(k, k + 1, k + 2); } }
    else { for (const q of p) { top.pos.push(q[0], Y + 0.12, q[1]); top.nor.push(0, 1, 0); top.uv.push(0, 0); top.col.push(rc.r, rc.g, rc.b); } for (const t of THREE.ShapeUtils.triangulateShape(ring, [])) top.ix.push(...(sg > 0 ? [t[0], t[2], t[1]] : t).map((q) => q + k0)); }
  }
  roofM ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  for (const [key, b] of by) { if (!b.ix.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); g.setIndex(b.ix); const style = key.split('|')[0], m = new THREE.Mesh(g, style === 'tetto' ? roofM : skin(style, night, glow)); m.castShadow = m.receiveShadow = true; group.add(m); }
  return group;
}
/** Aspetto di serie degli edifici: dal tipo e dall'altezza. Una ricetta può dare `casa: { muri, tetti, stile, alto, tegole }`. */
export const houseLook = (H = {}) => (b, r) => {
  const pick = (a) => a[Math.floor(r() * a.length)], tall = b.h > (H.vetroDa ?? 48), small = b.c === 'h' || (b.area < 150 && b.h < 11), hall = b.c === 'i' || b.c === 'r' || b.c === 's' || (b.area > 1800 && b.h < 14 && !H.niente);
  if (tall) return { style: H.alto ?? 'vetro', c: pick(H.vetri ?? ['#e8f0f6', '#cfdce6', '#dfe6ea', '#c2d2de']), roof: 'piatto', rc: '#8f959b' };
  if (hall) return { style: 'capannone', c: pick(H.capannoni ?? ['#f2f3f2', '#dfe3e6', '#cfd6da', '#e8e4da']), roof: 'lamiera', rc: pick(['#b9c0c6', '#d5d8da', '#a4adb5']) };
  if (small) return { style: 'casa', c: pick(H.muri ?? ['#f3ece0', '#e8ddca', '#f7f5f0', '#d9c8b0', '#c9896a']), roof: 'tegole', rc: pick(H.tetti ?? ['#a5553a', '#8a4a38', '#6b5a50', '#9c6248']) };
  return { style: typeof H.stile === 'function' ? H.stile(b, r) : pick(H.stile ?? ['terrazze', 'casa', 'terrazze']), c: pick(H.muri ?? ['#f3ece0', '#efe3cc', '#ffffff', '#e4dccd']), roof: H.tegole && r() < H.tegole ? 'tegole' : 'piatto', rc: H.tegole ? pick(H.tetti ?? ['#a5553a', '#b0603f']) : pick(['#b9b6ae', '#a8a9a8', '#c9c4b8']) };
};
export { S as soft, mergeGeometries };
