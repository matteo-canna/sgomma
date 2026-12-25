// Il Prato in grafica ricca: strada, erba, alberi, tribune, cielo. Solo aspetto: le misure sono quelle della pista.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RAMP } from '../sim.js';
import { CLOCK, bake, colorMap, hook, layers, normalMap, put, seeded, std, tint } from './base.js';

export const SUN = new THREE.Vector3(-0.55, 0.66, -0.5).normalize();
const WIND = (k) => `float bend = max(0., transformed.y)*${k}; transformed.x += sin(uT*1.7+iw.x*.21+iw.z*.17)*bend; transformed.z += cos(uT*1.3+iw.z*.23)*bend*.6;`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (hex) => { const c = Number.parseInt(hex.slice(1), 16); return [c >> 16, (c >> 8) & 255, c & 255]; };

/** Sezione [lato, altezza] trascinata lungo la pista. */
function loft(track, profile, tile, material, from = 0, to = track.length) {
  const n = Math.max(2, Math.round((to - from) / 1.4)), w = profile.length, pos = [], uv = [], ix = [], run = [0]; for (let j = 1; j < w; j++) run.push(run[j - 1] + Math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]));
  const reps = to - from > track.length - 1 ? Math.round(track.length / tile) / track.length : 1 / tile;
  for (let i = 0; i <= n; i++) { const d = from + ((to - from) * i) / n; profile.forEach(([lat, y], j) => { const p = track.at(d, lat); pos.push(p.x, y, p.z); uv.push(run[j] / run[w - 1], (d - from) * reps); }); if (i < n) for (let j = 0; j < w - 1; j++) { const k = i * w + j; ix.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  let up = 0; for (let i = 0; i < g.attributes.normal.count; i++) up += g.attributes.normal.getY(i); if (up < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; return m;
}

export function buildMeadow(track, T) {
  const group = new THREE.Group(), rnd = seeded(77), half = track.half, wall = track.wall, L = track.length, near = [];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < track.N; i++) { x0 = Math.min(x0, track.x[i]); x1 = Math.max(x1, track.x[i]); z0 = Math.min(z0, track.z[i]); z1 = Math.max(z1, track.z[i]); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, clear = (x, z, m) => { for (let i = 0; i < track.N; i += 5) if ((x - track.x[i]) ** 2 + (z - track.z[i]) ** 2 < m * m) return false; return true; };

  // Gli oggetti ripetuti si dividono in riquadri: quelli fuori vista non si disegnano.
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  function scatter(geo, material, list, { cell = 80, cast = true, reach = 0 } = {}) {
    const by = new Map(); for (const o of list) { const k = `${Math.floor(o.x / cell)},${Math.floor(o.z / cell)}`; if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
    for (const part of by.values()) {
      const m = new THREE.InstancedMesh(geo, material, part.length); m.castShadow = cast; m.receiveShadow = true;
      part.forEach((o, i) => { dummy.position.set(o.x, o.y ?? 0, o.z); dummy.rotation.set(o.rx ?? 0, o.r ?? 0, 0, 'YXZ'); dummy.scale.set(o.s ?? 1, o.sy ?? o.s ?? 1, o.s ?? 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (o.c) m.setColorAt(i, col.set(o.c)); });
      m.computeBoundingSphere(); group.add(m); if (reach) { m.reach = reach; near.push(m); }
    }
  }

  // ---------------------------------------------------------------- terreno
  const N = 512, fine = layers(N, [[8, 0.5], [32, 0.5], [96, 0.7], [200, 0.6]], 5), g1 = rgb('#5a8a3e'), g2 = rgb('#7dab52'), g3 = rgb('#a3c46c');
  const lawn = colorMap(N, (x, y, i) => { const v = 0.5 + fine[i] * 0.75; return v < 0.5 ? mix(g1, g2, Math.max(0, v * 2)) : mix(g2, g3, Math.min(1, (v - 0.5) * 1.6)); }), lawnN = normalMap(N, fine, 2.2);
  const lawnColor = (stripe) => `float big=n2(vW.xz*.018)*.6+n2(vW.xz*.06)*.4; diffuseColor.rgb*=mix(vec3(.74,.86,.7),vec3(1.16,1.1,.92),big);${stripe}`;
  const field = hook(std('#ffffff', { map: lawn.clone(), normalMap: lawnN.clone(), roughness: 0.95 }), { color: lawnColor(''), key: 'campo' }); field.map.repeat.set(200, 200); field.normalMap.repeat.set(200, 200); field.normalScale.set(0.5, 0.5);
  const land = put(new THREE.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), field, cx, -0.03, cz); land.receiveShadow = true; group.add(land);
  // Bordo rasato a strisce, come un campo curato.
  const verge = hook(std('#ffffff', { map: lawn, normalMap: lawnN, roughness: 0.95 }), { color: lawnColor('diffuseColor.rgb*=mix(1.02,1.26,smoothstep(-.12,.12,sin((vW.x+vW.z)*.62)));'), key: 'bordo' }); lawn.repeat.set(4, 1); lawnN.repeat.set(4, 1); verge.normalScale.set(0.4, 0.4);
  group.add(loft(track, [[-wall - 1, 0.005], [0, 0.005], [wall + 1, 0.005]], 9, verge));

  // ---------------------------------------------------------------- strada
  const M = 1024, coarse = layers(M, [[4, 0.5], [16, 0.35]], 21), grit = seeded(9), tar = rgb('#565a66'), worn = rgb('#6d717c');
  const road = colorMap(M, (x, y, i) => { const u = x / M, lane = Math.exp(-(((u - 0.29) / 0.09) ** 2)) + Math.exp(-(((u - 0.71) / 0.09) ** 2)); let c = mix(tar, worn, 0.45 + coarse[i]); const k = 1 - lane * 0.2 + (grit() - 0.5) * 0.17; c = c.map((v) => v * k); return c; });
  { // segnaletica consumata e rattoppi
    const x = road.ctx, r = seeded(3); x.globalAlpha = 0.06; x.fillStyle = '#23252c'; for (const [a, b, w, h] of [[150, 120, 190, 130], [640, 610, 230, 90], [420, 850, 120, 110]]) x.fillRect(a, b, w, h); x.globalAlpha = 0.35; x.strokeStyle = '#24262d'; x.lineWidth = 2.5;
    for (let i = 0; i < 7; i++) { let a = r() * M, b = r() * M; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 70; b += r() * 40; x.lineTo(a, b); } x.stroke(); }
    x.globalAlpha = 0.95; x.fillStyle = '#fbf6ea'; x.fillRect(26, 0, 22, M); x.fillRect(M - 48, 0, 22, M); x.fillRect(M / 2 - 11, 130, 22, 420); x.globalAlpha = 0.3; x.fillStyle = '#5c606b'; for (let i = 0; i < 700; i++) { const a = [26, M - 48, M / 2 - 11][i % 3] + r() * 22; x.fillRect(a, r() * M, 2 + r() * 5, 2 + r() * 5); }
  }
  const gritH = layers(256, [[64, 0.6], [120, 1]], 31), roadN = normalMap(256, gritH, 1.5); roadN.repeat.set(9, 8);
  const tarmac = hook(std('#ffffff', { map: road, normalMap: roadN, roughness: 0.78 }), { color: 'diffuseColor.rgb*=.88+.24*n2(vW.xz*.05);', key: 'asfalto' }); tarmac.normalScale.set(0.45, 0.45);
  group.add(loft(track, [[-half, 0.03], [half, 0.03]], 16, tarmac));
  const stripes = colorMap(128, (x, y) => { const d = Math.min(Math.abs(y - 64), y, 128 - y), k = 0.94 + grit() * 0.06; return (y < 64 ? [252, 248, 238] : [224, 42, 36]).map((v) => v * k * (d < 1 ? 0.7 : 1)); });
  for (const s of [-1, 1]) group.add(loft(track, [[half, 0.03], [half + 0.12, 0.1], [half + 0.8, 0.15], [half + 1.3, 0.12], [half + 1.42, 0.0]].map(([a, y]) => [a * s, y]), 4.4, std('#ffffff', { map: stripes, roughness: 0.45 })));

  // ---------------------------------------------------------------- barriere: gomme nelle curve, pannelli sui rettilinei
  const bent = (d) => { let m = 0; for (let k = -12; k <= 12; k += 4) m = Math.max(m, Math.abs(track.curv[(Math.floor((d + k) / track.step) + track.N * 2) % track.N])); return m > 0.0085; };
  const ads = document.createElement('canvas'); ads.width = 2048; ads.height = 128; { const x = ads.getContext('2d'), P = [['#e8372c', '#fff6e2', 'SGOMMA'], ['#ffd21f', '#16181d', 'TURBO!'], ['#2f7de1', '#ffffff', 'DIVANO GP'], ['#fff6e2', '#e8372c', 'PECORA CLUB']]; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "92px 'Lilita One', sans-serif"; P.forEach(([b, f, t], i) => { x.fillStyle = b; x.fillRect(i * 512, 0, 512, 128); x.fillStyle = f; x.fillText(t, i * 512 + 256, 70, 460); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(i * 512, 0, 4, 128); }); }
  const adT = new THREE.CanvasTexture(ads); adT.colorSpace = THREE.SRGBColorSpace; adT.anisotropy = 8; const adM = std('#ffffff', { map: adT, roughness: 0.4 }), rail = std('#f4f1e8', { roughness: 0.35 }), foot = std('#3a3f4b');
  const boards = [], rails = [], feet = [], tyres = [], box = new RoundedBoxGeometry(1, 1, 1, 2, 0.2);
  for (const s of [-1, 1]) {
    for (let d = 0, i = 0; d < L; d += 4, i++) if (!bent(d)) { const a = track.at(d, s * wall), b = track.at(d + 4, s * wall), len = Math.hypot(b.x - a.x, b.z - a.z), r = Math.atan2(b.x - a.x, b.z - a.z); boards.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, r, len, i: i % 4, lato: s }); feet.push({ x: a.x, z: a.z, y: 0.45, r }); }
    for (let d = 0, i = 0; d < L; d += 1.02, i++) if (bent(d)) { const p = track.at(d, s * wall); tyres.push({ x: p.x, z: p.z, r: rnd() * 6, c: (i >> 2) % 2 ? '#f7f2e6' : '#e0332a' }); }
  }
  for (let q = 0; q < 4; q++) for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(0.16, 0.95, 4.06), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (q + (i >= 4 && i < 8 ? uv.getX(i) : uv.getX(i))) / 4); scatter(g, adM, boards.filter((b) => b.i === q && b.lato === s).map((b) => ({ ...b, y: 0.62 })), { cell: 120 });
  }
  scatter(new THREE.CapsuleGeometry(0.11, 3.95, 4, 8).rotateX(Math.PI / 2), rail, boards.map((b) => ({ ...b, y: 1.14 })), { cell: 120 }); scatter(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 8), foot, feet, { cell: 120, cast: false });
  const stack = []; for (let k = 0; k < 3; k++) for (const [r, y] of [[0.41, 0.02], [0.54, 0.13], [0.52, 0.29]]) stack.push(new THREE.Vector2(r, y + k * 0.39)); stack.push(new THREE.Vector2(0.2, 1.1));
  scatter(new THREE.LatheGeometry(stack, 10), std('#ffffff', { roughness: 0.7 }), tyres, { cell: 70 });

  // ---------------------------------------------------------------- alberi, cespugli, erba alta, fiori
  const puff = (r, x, y, z, detail, seed) => { const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.11 * Math.sin(v.x * 4.1 / r + seed) * Math.cos(v.y * 3.7 / r + seed * 2) + 0.07 * Math.sin(v.z * 7 / r + seed); p.setXYZ(i, v.x * k + x, v.y * k * 0.92 + y, v.z * k + z); } return g.deleteAttribute('uv'); };
  const shade = (lo, hi, y0, y1) => (q, c) => { const t = Math.min(1, Math.max(0, (q.y - y0) / (y1 - y0))); c.set(lo).lerp(new THREE.Color(hi), t * t * 0.6 + t * 0.4); };
  const leaf = hook(std('#ffffff', { vertexColors: true, roughness: 0.85 }), { move: WIND('.012'), color: 'diffuseColor.rgb*=.8+.4*n2(vW.xy*1.7+vW.z);', key: 'foglie' }), bark = std('#7b5236', { roughness: 0.95 });
  const oak = tint(mergeGeometries([puff(2.3, 0, 5.4, 0, 2, 1), puff(1.6, 1.7, 4.6, 0.5, 1, 4), puff(1.5, -1.5, 4.7, -0.7, 1, 7), puff(1.45, 0.3, 4.4, -1.7, 1, 2), puff(1.4, -0.4, 4.5, 1.7, 1, 9), puff(1.5, 0.5, 7, 0.2, 2, 5)]), shade('#5d8f3c', '#ffffff', 3, 8.2));
  const cone = (r, h, y) => { const g = new THREE.ConeGeometry(r, h, 14, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), t = 0.5 - p.getY(i) / h, k = 1 + 0.1 * t * Math.sin(a * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i) + y - 0.35 * t * t * Math.cos(a * 7) * 0.6, p.getZ(i) * k); } g.computeVertexNormals(); return g.deleteAttribute('uv'); };
  const pine = tint(mergeGeometries([cone(2.35, 3.4, 3.5), cone(1.9, 3, 5.3), cone(1.4, 2.6, 7), cone(0.85, 2, 8.5)]), shade('#5b8a4a', '#ffffff', 1.8, 9.4));
  const trunk = new THREE.CylinderGeometry(0.26, 0.5, 4, 9, 3).translate(0, 1.9, 0), oaks = [], pines = [];
  const stands = [[34, 1], [34, -1]].map(([d, s]) => ({ d, s, ...track.at(d, s * (wall + 11)) })), free = (x, z, m) => clear(x, z, m) && stands.every((q) => Math.hypot(q.x - x, q.z - z) > 26);
  while (oaks.length + pines.length < 430) { const x = x0 - 130 + rnd() * (x1 - x0 + 260), z = z0 - 120 + rnd() * (z1 - z0 + 240); if (!free(x, z, wall + 6)) continue; const o = { x, z, s: 0.8 + rnd() * 0.75, r: rnd() * 6 }; o.sy = o.s * (0.9 + rnd() * 0.25); if (Math.sin(x * 0.021) + Math.cos(z * 0.027) > 0.35) pines.push({ ...o, c: ['#4c9560', '#418558', '#5aa468'][Math.floor(rnd() * 3)] }); else oaks.push({ ...o, c: ['#74b04e', '#629f48', '#8cbd58', '#6ba852', '#eba447', '#f4bccd'][Math.floor(rnd() * 4.5 + (rnd() > 0.94 ? 1 : 0))] }); }
  scatter(oak, leaf, oaks, { cell: 90 }); scatter(pine, leaf, pines, { cell: 90 }); scatter(trunk, bark, [...oaks, ...pines].map((o) => ({ ...o, c: null })), { cell: 90 });
  const shrubs = []; while (shrubs.length < 230) { const p = track.at(rnd() * L, (rnd() > 0.5 ? 1 : -1) * (wall + 2.6 + rnd() * 4)); if (free(p.x, p.z, wall + 1.8)) shrubs.push({ x: p.x, z: p.z, y: -0.1, s: 0.6 + rnd() * 0.7, r: rnd() * 6, c: ['#5fb544', '#78c44a', '#4fa845', '#ff9ec0'][Math.floor(rnd() * 3.5)] }); }
  scatter(tint(mergeGeometries([puff(0.95, 0, 0.7, 0, 2, 3), puff(0.7, 0.85, 0.5, 0.2, 1, 6), puff(0.65, -0.75, 0.5, -0.25, 1, 8)]), shade('#5a8a3c', '#ffffff', 0, 1.6)), leaf, shrubs);
  const blades = [], up = []; { const r = seeded(12); for (let b = 0; b < 6; b++) { const a = r() * 6.28, ox = Math.cos(a) * r() * 0.3, oz = Math.sin(a) * r() * 0.3, h = 0.65 + r() * 0.45, w = 0.045, lx = Math.cos(a) * 0.22, lz = Math.sin(a) * 0.22, px = -Math.sin(a) * w, pz = Math.cos(a) * w; blades.push(ox - px, 0, oz - pz, ox + px, 0, oz + pz, ox + lx, h, oz + lz, ox + px, 0, oz + pz, ox - px, 0, oz - pz, ox + lx, h, oz + lz); for (let v = 0; v < 6; v++) up.push(0, 1, 0); } }
  const tuft = new THREE.BufferGeometry(); tuft.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3)); tuft.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); tint(tuft, (q, c) => c.set(q.y > 0.1 ? '#ffffff' : '#a9c98a'));
  const bladeM = hook(new THREE.MeshLambertMaterial({ vertexColors: true }), { move: WIND('.13'), key: 'fili' }), tufts = [], daisies = [];
  for (let i = 0; i < 26000; i++) { const out = i % 5 < 2, lat = out ? wall + 0.5 + rnd() * 9 : half + 1.7 + rnd() * (wall - half - 2.2), p = track.at(rnd() * L, rnd() > 0.5 ? lat : -lat); if (out && !clear(p.x, p.z, wall)) continue; tufts.push({ x: p.x, z: p.z, r: rnd() * 6, s: out ? 0.65 + rnd() * 0.6 : 0.34 + rnd() * 0.24, c: ['#8bb85a', '#7aa84c', '#9cc468', '#6e9c46'][i & 3] }); if (i % 16 === 0) daisies.push({ x: p.x + 0.3, z: p.z, r: rnd() * 6, s: out ? 1 : 0.62, c: ['#ffffff', '#ffd84a', '#ff8fb8', '#ffffff'][(i >> 4) & 3] }); }
  scatter(tuft, bladeM, tufts, { cell: 34, cast: false, reach: 95 });
  const petals = tint(mergeGeometries([new THREE.CylinderGeometry(0.13, 0.05, 0.05, 6).translate(0, 0.5, 0), new THREE.CylinderGeometry(0.012, 0.012, 0.5, 4).translate(0, 0.25, 0)]), (q, c) => c.set(q.y > 0.44 ? '#ffffff' : '#5d9a3a'));
  scatter(petals, hook(new THREE.MeshLambertMaterial({ vertexColors: true }), { move: WIND('.1'), key: 'fiori' }), daisies, { cell: 34, cast: false, reach: 80 });

  // ---------------------------------------------------------------- orizzonte
  const dome = (seed, low) => { const g = new THREE.SphereGeometry(1, 40, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.1 * Math.sin(x * 4 + seed) * Math.cos(z * 3.3 + seed) + 0.03 * Math.sin(x * 11 + z * 9); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return tint(g, shade(low, '#ffffff', 0, 0.9)); };
  const far = Math.max(x1 - x0, z1 - z0) / 2 + 190, hills = [], peaks = [];
  for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283, r = far + rnd() * 80; hills.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, y: -6, s: 62 + rnd() * 50, sy: 26 + rnd() * 26, r: rnd() * 6, c: ['#82b45c', '#73a653', '#98c26a'][i % 3] }); }
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283 + 0.1, r = far + 210 + rnd() * 60; peaks.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, y: -8, s: 90 + rnd() * 60, sy: 75 + rnd() * 75, r: rnd() * 6, c: ['#8fb9e6', '#a3c7ee', '#86aee0'][i % 3] }); }
  const hillM = std('#ffffff', { vertexColors: true, roughness: 1 }); scatter(dome(2, '#8fb070'), hillM, hills, { cell: 400, cast: false }); scatter(dome(5, '#e2ecf6'), hillM, peaks, { cell: 400, cast: false });
  const cloudM = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#dbe8fb', emissiveIntensity: 0.55, fog: false }), puffs = [];
  for (let i = 0; i < 22; i++) { const a = rnd() * 6.283, r = 230 + rnd() * 420, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = 110 + rnd() * 70, big = 0.8 + rnd() * 0.9; for (let k = 0; k < 7; k++) { const t = k / 6 - 0.5, q = (1 - Math.abs(t) * 1.3) * 15 + 5; puffs.push({ x: x + Math.cos(a + 1.57) * t * 62 * big, z: z + Math.sin(a + 1.57) * t * 62 * big, y: y + q * 0.35 * big + rnd() * 3, s: q * big, sy: q * 0.72 * big }); } }
  scatter(new THREE.IcosahedronGeometry(1, 3), cloudM, puffs, { cell: 500, cast: false });

  // ---------------------------------------------------------------- partenza, tribune, tifosi, bandiere, mongolfiere
  const p0 = track.at(0), start = new THREE.Group(), gold = std('#ffcf1f', { roughness: 0.35 }), red = std('#e0332a', { roughness: 0.4 }), chalk = std('#fff6e2', { roughness: 0.5 }), slate = std('#2a2e39', { roughness: 0.5 });
  const face = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const checker = std('#ffffff', { roughness: 0.6, map: face(512, 128, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#1b1d23' : '#fbf8f0'; x.fillRect(i * 32, j * 32, 32, 32); } }) });
  const line = put(new THREE.PlaneGeometry(half * 2 - 0.9, 4.5).rotateX(-Math.PI / 2), checker, 0, 0.05, 0); line.receiveShadow = true;
  const sign = std('#ffffff', { roughness: 0.35, map: face(2048, 340, (x) => { x.fillStyle = '#ffd21f'; x.fillRect(0, 0, 2048, 340); for (const q of [0, 1]) for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) { x.fillStyle = '#16181d'; x.fillRect(q ? 2005.5 - i * 42.5 : i * 42.5, j * 42.5, 42.5, 42.5); } x.font = "270px 'Lilita One', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 34; x.lineJoin = 'round'; x.strokeStyle = '#16181d'; x.strokeText('SGOMMA', 1024, 184); x.fillStyle = '#ffffff'; x.fillText('SGOMMA', 1024, 184); }) });
  const span = half * 2 + 7, fixed = new THREE.Group(), bulb = std('#fff2c4', { emissive: '#ffe08a', emissiveIntensity: 2.4 });
  fixed.add(put(new RoundedBoxGeometry(span, 3.7, 1.1, 4, 0.3), slate, 0, 8.7, 0), put(new RoundedBoxGeometry(span + 0.5, 0.4, 1.4, 3, 0.18), red, 0, 10.6, 0), put(new RoundedBoxGeometry(span + 0.5, 0.4, 1.4, 3, 0.18), red, 0, 6.8, 0));
  for (const s of [1, -1]) { fixed.add(put(new THREE.PlaneGeometry(span - 0.5, 3.25), sign, 0, 8.7, 0.56 * s, [0, s > 0 ? 0 : Math.PI, 0])); for (const q of [-1, 1]) fixed.add(put(new THREE.CylinderGeometry(0.34, 0.34, 11, 18), chalk, s * (half + 2.6), 5.5, 0.85 * q), put(new THREE.SphereGeometry(0.5, 18, 14), gold, s * (half + 2.6), 11.2, 0.85 * q)); fixed.add(put(new RoundedBoxGeometry(1.7, 1, 3, 4, 0.2), red, s * (half + 2.6), 0.5, 0)); for (let y = 2; y < 6.5; y += 1.4) fixed.add(put(new THREE.CylinderGeometry(0.09, 0.09, 1.9, 8), slate, s * (half + 2.6), y, 0, [Math.PI / 4, 0, 0])); }
  for (let i = 0; i < 15; i++) for (const s of [1, -1]) fixed.add(put(new THREE.SphereGeometry(0.16, 10, 8), bulb, (i / 14 - 0.5) * span, 6.8, 0.74 * s));
  start.position.set(p0.x, 0, p0.z); start.rotation.y = p0.h; start.add(line, bake(fixed)); group.add(start);

  const fans = [], roofT = std('#ffffff', { side: THREE.DoubleSide, roughness: 0.6, map: face(512, 16, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#fff6e2' : '#e0332a'; x.fillRect(i * 32, 0, 32, 16); } }) });
  for (const q of stands) {
    const g = new THREE.Group(), W = 40; g.position.set(q.x, 0, q.z); g.rotation.y = q.h + (q.s > 0 ? Math.PI / 2 : -Math.PI / 2); g.updateMatrixWorld(); // davanti = verso la pista
    const parts = new THREE.Group();
    for (let i = 0; i < 6; i++) { parts.add(put(new THREE.BoxGeometry(W, 0.9 * (i + 1) + 0.6, 1.7), i % 2 ? slate : foot, 0, (0.9 * (i + 1) + 0.6) / 2, 4.3 - i * 1.7), put(new THREE.BoxGeometry(W, 0.16, 0.7), i % 2 ? red : gold, 0, 0.9 * (i + 1) + 0.68, 4.3 - i * 1.7));
      for (let f = 0; f < 33; f++) if (rnd() > 0.14) { const v = new THREE.Vector3((f / 32 - 0.5) * (W - 1.5) + (rnd() - 0.5) * 0.4, 0.9 * (i + 1) + 0.7, 4.2 - i * 1.7).applyMatrix4(g.matrixWorld); fans.push({ x: v.x, y: v.y, z: v.z, r: g.rotation.y + (rnd() - 0.5) * 0.8, s: 0.85 + rnd() * 0.25, c: ['#ff5a4a', '#ffd21f', '#3d8bff', '#4cc46a', '#ff8fc0', '#ffffff', '#ff8f2a'][Math.floor(rnd() * 7)] }); } }
    const top = put(new THREE.PlaneGeometry(W + 2, 12.5).rotateX(-Math.PI / 2), roofT, 0, 11.3, -0.6, [0.12, 0, 0]); parts.add(top, put(new THREE.BoxGeometry(W + 2, 0.5, 0.25), gold, 0, 10.5, 5.6), put(new THREE.BoxGeometry(W, 1.2, 0.2), adM, 0, 0.75, 5.35)); for (let i = 0; i < 5; i++) parts.add(put(new THREE.CylinderGeometry(0.16, 0.16, 11.5, 8), chalk, (i / 4 - 0.5) * W, 5.8, -5.4));
    g.add(bake(parts)); group.add(g);
  }
  const person = tint(mergeGeometries([new THREE.CapsuleGeometry(0.27, 0.45, 4, 9).translate(0, 0.5, 0), new THREE.SphereGeometry(0.24, 11, 8).translate(0, 1.18, 0), new THREE.CapsuleGeometry(0.075, 0.45, 3, 6).rotateZ(-0.5).translate(0.36, 1.05, 0), new THREE.CapsuleGeometry(0.075, 0.45, 3, 6).rotateZ(0.5).translate(-0.36, 1.05, 0)].map((g) => g.deleteAttribute('uv'))), (q, c) => c.set('#ffffff').multiplyScalar(0.75 + q.y * 0.22));
  scatter(person, hook(std('#ffffff', { vertexColors: true }), { move: 'transformed.y += abs(sin(uT*5.+iw.x*3.1+iw.z*2.3))*.32*step(.35,fract(iw.x*7.3+iw.z*3.7)); transformed.x += sin(uT*3.+iw.z*5.)*.06*transformed.y;', key: 'tifosi' }), fans, { cell: 60, cast: false });
  const cloth = hook(std('#ffffff', { side: THREE.DoubleSide, roughness: 0.7 }), { move: 'transformed.z += sin(uT*6.+transformed.x*2.6+iw.z)*.16*transformed.x;', key: 'bandiere' }), flags = [], masts = [];
  for (let d = -48, i = 0; d < 95; d += 11, i++) for (const s of [1, -1]) { const p = track.at(d, s * (wall + 2.2)); masts.push({ x: p.x, z: p.z, y: 3.6 }); flags.push({ x: p.x, z: p.z, y: 6.5, r: 0.6, c: ['#ffd21f', '#e0332a', '#3d8bff', '#ffffff'][i % 4] }); }
  scatter(new THREE.PlaneGeometry(2.6, 1.3, 10, 1).translate(1.3, 0, 0), cloth, flags); scatter(new THREE.CylinderGeometry(0.07, 0.09, 7.4, 8), chalk, masts);
  const balloons = [[70, 40, -40, '#ff5a4a'], [190, 62, 90, '#ffd21f'], [-90, 55, 60, '#3d8bff'], [150, 48, -260, '#ff8fc0'], [330, 70, -60, '#4cc46a']].map(([x, y, z, c], i) => {
    const g = new THREE.Group(), pr = [[0.02, -9.4], [1.6, -8.4], [4.4, -4.6], [6.6, 0.4], [6.9, 3], [5.6, 6], [3, 7.9], [0.02, 8.6]].map(([r, h]) => new THREE.Vector2(r, h)), skin = tint(new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(22), 32), (q, k) => k.set(Math.floor(((Math.atan2(q.z, q.x) + 3.1416) / 6.2832) * 16 + 0.001) % 2 ? c : '#fff6e2'));
    g.add(put(skin, std('#ffffff', { vertexColors: true, roughness: 0.55, side: THREE.DoubleSide })), put(new RoundedBoxGeometry(2, 1.5, 2, 3, 0.25), std('#a8703a'), 0, -12.2, 0)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(put(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5), foot, a * 0.9, -10.1, b * 0.9)); g.position.set(x, y, z); g.y0 = y; g.k = i; group.add(g); return g;
  });

  // ---------------------------------------------------------------- frecce, strisce turbo, rampe
  const tight = Math.max(0.011, 0.7 * Math.max(...track.curv.map(Math.abs))), bends = [[], []];
  for (let d = 0; d < L; d += 11) { const c = track.curv[Math.floor(d / track.step) % track.N]; if (Math.abs(c) < tight) continue; const p = track.at(d, -Math.sign(c) * (wall + 1.7)); bends[c > 0 ? 1 : 0].push({ x: p.x, z: p.z, y: 2.7, r: p.h + Math.PI + Math.sign(c) * 0.45 }); }
  bends.forEach((list, right) => { const tex = face(256, 256, (x) => { x.fillStyle = '#ffd21f'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#16181d'; x.lineWidth = 14; x.strokeRect(10, 10, 236, 236); x.lineWidth = 46; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); const a = right ? 92 : 164, b = right ? 172 : 84; x.moveTo(a, 58); x.lineTo(b, 128); x.lineTo(a, 198); x.stroke(); });
    scatter(new RoundedBoxGeometry(3.6, 2.9, 0.24, 3, 0.1), slate, list); scatter(new THREE.PlaneGeometry(3.4, 2.7).translate(0, 0, 0.13), std('#ffffff', { map: tex, roughness: 0.4, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25 }), list, { cast: false }); scatter(new THREE.CylinderGeometry(0.13, 0.13, 2.6, 8).translate(0, -2.2, 0), slate, list); });
  const arrows = (key) => { const m = std('#e8641a', { roughness: 0.4, emissive: '#ffffff' }); return hook2(m, key); };
  const lay = (d, lat, o) => { const p = track.at(d, lat), g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.h; g.add(...o); for (const m of o) { m.receiveShadow = true; } group.add(g); return g; };
  const flat = new THREE.PlaneGeometry(4.8, 5.4).rotateX(-Math.PI / 2).rotateY(Math.PI);
  for (const p of track.pads) lay(p.d, p.lat, [put(new RoundedBoxGeometry(5.1, 0.12, 5.7, 3, 0.05), slate, 0, 0.03, 0), put(flat, arrows('turbo'), 0, 0.1, 0)]);
  for (const r of track.ramps) {
    const wedge = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(RAMP.len, 0), new THREE.Vector2(RAMP.len, RAMP.h)]), { depth: r.w, bevelEnabled: false }).translate(0, 0, -r.w / 2).rotateY(-Math.PI / 2);
    const slope = Math.hypot(RAMP.len, RAMP.h), top = put(new THREE.PlaneGeometry(r.w - 0.7, slope).rotateX(-Math.PI / 2).rotateY(Math.PI), arrows('turbo'), 0, RAMP.h / 2 + 0.04, RAMP.len / 2, [-Math.atan2(RAMP.h, RAMP.len), 0, 0]), w = put(wedge, std('#e0332a', { side: THREE.DoubleSide, roughness: 0.45 })); w.castShadow = true;
    lay(r.d, r.lat, [w, top]);
  }

  return {
    group,
    tick(t) { CLOCK.value = t; for (const b of balloons) { b.position.y = b.y0 + Math.sin(t * 0.35 + b.k * 2) * 2.5; b.rotation.y = t * 0.05 + b.k; } },
    /** Erba e fiori si disegnano solo vicino a chi guarda. */
    around(p, on) { for (const m of near) m.visible = on && m.boundingSphere.center.distanceTo(p) < m.reach; },
  };
}

/** Frecce luminose che scorrono in avanti. */
function hook2(m, key) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = CLOCK; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vA=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vA; uniform float uT;').replace('#include <emissivemap_fragment>', 'float q=fract((vA.y+abs(vA.x-.5)*-.9)*3.-uT*1.6); float a=smoothstep(.45,.52,q)*smoothstep(1.,.93,q)*step(.09,vA.x)*step(vA.x,.91); totalEmissiveRadiance=mix(vec3(.16,.03,.0),vec3(1.5,.85,.08),a);');
  };
  m.customProgramCacheKey = () => key; return m;
}

/** Cielo: tre tinte, sole vero e alone caldo. */
export function makeSky() {
  return new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: SUN } }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform vec3 s; void main(){ vec3 d=normalize(p); float y=max(0.,d.y); vec3 c=mix(vec3(.62,.84,.97),vec3(.16,.50,.93),smoothstep(0.,.42,y)); c=mix(c,vec3(.05,.24,.72),smoothstep(.35,1.,y)); float m=max(0.,dot(d,s)); c+=vec3(1.,.78,.42)*(pow(m,6.)*.16+pow(m,60.)*.45)+vec3(1.,.93,.75)*smoothstep(.9988,.9994,m)*14.; gl_FragColor=vec4(c,1.); \n#include <colorspace_fragment>\n }`,
  }));
}
