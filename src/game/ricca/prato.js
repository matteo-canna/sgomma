// Il Prato in grafica ricca: strada, erba, alberi, tribune, cielo. Solo aspetto: le misure sono quelle della pista.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RAMP } from '../sim.js';
import { CLOCK, bake, colorMap, hook, layers, normalMap, put, seeded, std, tint } from './base.js';
import { load, makeCrowd } from './modelli.js';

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
  const field = hook(std('#ffffff', { map: lawn.clone(), normalMap: lawnN.clone(), roughness: 0.95 }), { color: lawnColor('float away=smoothstep(25.,90.,distance(vW,cameraPosition)),wide=n2(vW.xz*.035),tuft=n2(vW.xz*.13+7.); diffuseColor.rgb*=1.+away*((wide-.5)*.5+(tuft-.5)*.22); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.32,1.14,.72),away*smoothstep(.58,.85,n2(vW.xz*.022+31.)));'), key: 'campo' }); field.map.repeat.set(200, 200); field.normalMap.repeat.set(200, 200); field.normalScale.set(0.5, 0.5);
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
  const dust = layers(256, [[6, 0.6], [24, 0.6], [70, 0.7]], 63), soil = colorMap(256, (x, y, i) => mix(rgb('#b98d57'), rgb('#dcb67e'), Math.min(1, Math.max(0, 0.5 + dust[i])))), soilM = hook(std('#ffffff', { map: soil, normalMap: normalMap(256, dust, 2.4), roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { color: 'float edge=abs(vMapUv.x-.5)*2.; float ragged=n2(vW.xz*1.6)*.55+n2(vW.xz*5.)*.25; diffuseColor.a*=smoothstep(1.,.62,edge+ragged*.6);', key: 'terra' });
  for (const s of [-1, 1]) { const m = loft(track, [[(half - 0.2) * s, 0.02], [(half + 1.6) * s, 0.02], [(half + 3.4) * s, 0.02]], 5, soilM); m.renderOrder = -1; group.add(m); }
  const stripes = colorMap(128, (x, y) => { const d = Math.min(Math.abs(y - 64), y, 128 - y), k = 0.94 + grit() * 0.06; return (y < 64 ? [252, 248, 238] : [224, 42, 36]).map((v) => v * k * (d < 1 ? 0.7 : 1)); });
  for (const s of [-1, 1]) group.add(loft(track, [[half, 0.03], [half + 0.12, 0.1], [half + 0.8, 0.15], [half + 1.3, 0.12], [half + 1.42, 0.0]].map(([a, y]) => [a * s, y]), 4.4, std('#ffffff', { map: stripes, roughness: 0.45 })));

  // ---------------------------------------------------------------- barriere: gomme nelle curve, pannelli sui rettilinei
  const bent = (d) => { let m = 0; for (let k = -12; k <= 12; k += 4) m = Math.max(m, Math.abs(track.curv[(Math.floor((d + k) / track.step) + track.N * 2) % track.N])); return m > 0.0085; };
  const ads = document.createElement('canvas'); ads.width = 2048; ads.height = 160; { const x = ads.getContext('2d'), P = [['#e8372c', '#fff6e2', 'SGOMMA'], ['#ffd21f', '#16181d', 'TURBO!'], ['#2f7de1', '#ffffff', 'DIVANO GP'], ['#fff6e2', '#e8372c', 'PECORA CLUB']]; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "92px 'Lilita One', sans-serif"; P.forEach(([b, f, t], i) => { x.fillStyle = b; x.fillRect(i * 512, 0, 512, 128); x.fillStyle = f; x.fillText(t, i * 512 + 256, 70, 460); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(i * 512, 0, 4, 128); }); x.fillStyle = '#ffffff'; x.fillRect(0, 128, 2048, 32); }
  const adT = new THREE.CanvasTexture(ads); adT.colorSpace = THREE.SRGBColorSpace; adT.anisotropy = 8; const adM = std('#ffffff', { map: adT, roughness: 0.4 }), panel = std('#ffffff', { map: adT, vertexColors: true, roughness: 0.4 });
  // Pannello, tubo e paletto diventano un pezzo unico ogni 60 metri: un disegno solo per tratto. La riga bianca in fondo alla texture serve alle tinte unite.
  const tyres = [], stretch = new Map(), white = (g, c) => { const n = g.attributes.position.count, k = new THREE.Color(c); for (let i = 0; i < n; i++) g.attributes.uv.setXY(i, 0.5, 0.08); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [k.r, k.g, k.b]).flat(), 3)); return g.index ? g.toNonIndexed() : g; };
  const pipeG = white(new THREE.CylinderGeometry(0.11, 0.11, 4.06, 8, 1, true).rotateX(Math.PI / 2).translate(0, 1.14, 0), '#f6f2e8'), baseG = white(new THREE.BoxGeometry(0.3, 0.16, 4.06).translate(0, 0.1, 0), '#3a3f4b'), postG = white(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 6, 1, true).translate(0, 0.5, -2), '#3a3f4b'), pose = new THREE.Object3D();
  const boardG = [0, 1, 2, 3].map((q) => { const g = new THREE.BoxGeometry(0.16, 0.86, 4.06), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, i < 8 ? (q + uv.getX(i)) / 4 : (q + 0.02) / 4, i < 8 ? 0.2 + uv.getY(i) * 0.8 : 0.6); g.translate(0, 0.62, 0); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3)); return g.toNonIndexed(); });
  for (const s of [-1, 1]) {
    for (let d = 0, i = 0, step = L / Math.round(L / 4); d < L - 1; d += step, i++) if (!bent(d)) { const a = track.at(d, s * wall), b = track.at(d + step, s * wall); pose.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2); pose.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); pose.updateMatrix(); const k = `${s},${Math.floor(d / 60)}`; if (!stretch.has(k)) stretch.set(k, []); stretch.get(k).push(...[boardG[i % 4], pipeG, baseG, postG].map((g) => g.clone().applyMatrix4(pose.matrix))); }
    for (let d = 0, i = 0; d < L; d += 1.02, i++) if (bent(d)) { const p = track.at(d, s * wall); tyres.push({ x: p.x, z: p.z, r: rnd() * 6, c: (i >> 2) % 2 ? '#fbf6ea' : '#e5352b' }); }
  }
  for (const list of stretch.values()) { const m = new THREE.Mesh(mergeGeometries(list), panel); m.castShadow = m.receiveShadow = true; group.add(m); }

  // ---------------------------------------------------------------- alberi, cespugli, erba alta, fiori
  const shade = (lo, hi, y0, y1) => (q, c) => { const t = Math.min(1, Math.max(0, (q.y - y0) / (y1 - y0))); c.set(lo).lerp(new THREE.Color(hi), t * t * 0.6 + t * 0.4); };
  const crowd = makeCrowd(group), pick = (list) => list[Math.floor(rnd() * list.length)], GREENS = ['#79c043', '#69b03f', '#8fd04c', '#5fa83c', '#82c84a'], ODD = ['#ffb03b', '#ff9fc0', '#ffd24a'], trees = { Quercia: [], Pioppo: [], Pino: [] };
  const stands = [[34, 1], [34, -1]].map(([d, s]) => ({ d, s, ...track.at(d, s * (wall + 11)) })), free = (x, z, m) => clear(x, z, m) && stands.every((q) => Math.hypot(q.x - x, q.z - z) > 26);
  for (let n = 0; n < 430;) { const x = x0 - 130 + rnd() * (x1 - x0 + 260), z = z0 - 120 + rnd() * (z1 - z0 + 240); if (!free(x, z, wall + 6)) continue; n++; const o = { x, y: -0.05, z, s: 0.8 + rnd() * 0.65, r: rnd() * 6 }; o.sy = o.s * (0.9 + rnd() * 0.25); if (Math.sin(x * 0.021) + Math.cos(z * 0.027) > 0.35) trees.Pino.push({ ...o, c: pick(['#4fa564', '#439259', '#5fb56b']) }); else trees[rnd() > 0.72 ? 'Pioppo' : 'Quercia'].push({ ...o, c: rnd() > 0.93 ? pick(ODD) : pick(GREENS) }); }
  const shrubs = [], rocks = []; while (shrubs.length < 250) { const p = track.at(rnd() * L, (rnd() > 0.5 ? 1 : -1) * (wall + 2.6 + rnd() * 5)); if (free(p.x, p.z, wall + 1.8)) { shrubs.push({ x: p.x, z: p.z, s: 0.55 + rnd() * 0.65, r: rnd() * 6, c: rnd() > 0.85 ? pick(ODD) : pick(GREENS) }); if (shrubs.length % 4 === 0) rocks.push({ x: p.x + 1.6, z: p.z + 1.1, s: 0.45 + rnd() * 0.8, r: rnd() * 6 }); } }
  const blades = [], up = []; { const r = seeded(12); for (let b = 0; b < 6; b++) { const a = r() * 6.28, ox = Math.cos(a) * r() * 0.3, oz = Math.sin(a) * r() * 0.3, h = 0.65 + r() * 0.45, w = 0.045, lx = Math.cos(a) * 0.22, lz = Math.sin(a) * 0.22, px = -Math.sin(a) * w, pz = Math.cos(a) * w; blades.push(ox - px, 0, oz - pz, ox + px, 0, oz + pz, ox + lx, h, oz + lz, ox + px, 0, oz + pz, ox - px, 0, oz - pz, ox + lx, h, oz + lz); for (let v = 0; v < 6; v++) up.push(0, 1, 0); } }
  const tuft = new THREE.BufferGeometry(); tuft.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3)); tuft.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); tint(tuft, (q, c) => c.set(q.y > 0.1 ? '#ffffff' : '#a9c98a'));
  const bladeM = hook(new THREE.MeshLambertMaterial({ vertexColors: true }), { move: WIND('.13'), key: 'fili' }), tufts = [], daisies = [];
  for (let i = 0; i < 26000; i++) { const out = i % 5 < 2, lat = out ? wall + 0.5 + rnd() * 9 : half + 1.7 + rnd() * (wall - half - 2.2), p = track.at(rnd() * L, rnd() > 0.5 ? lat : -lat); if (out && !clear(p.x, p.z, wall)) continue; tufts.push({ x: p.x, z: p.z, r: rnd() * 6, s: out ? 0.65 + rnd() * 0.6 : 0.34 + rnd() * 0.24, c: ['#8bb85a', '#7aa84c', '#9cc468', '#6e9c46'][i & 3] }); if (i % 15 === 0) daisies.push({ x: p.x + 0.3, z: p.z, r: rnd() * 6, s: out ? 1.35 : 0.8 + rnd() * 0.35, c: ['#ffffff', '#ffd84a', '#ff8fb8', '#ffffff'][(i >> 4) & 3] }); }
  scatter(tuft, bladeM, tufts, { cell: 34, cast: false, reach: 95 });
  const bunch = []; { const r = seeded(41), leaf = new THREE.Color('#5d9a3a'), white = new THREE.Color('#ffffff'), sunny = new THREE.Color('#ffcf2a'); const paint = (g, c, own) => { g = g.toNonIndexed(); const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(new Float32Array(n).fill(own), 1)); g.deleteAttribute('uv'); return g; };
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + r(), d = i ? 0.16 + r() * 0.14 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.36 + r() * 0.22, disc = new THREE.CircleGeometry(0.15, 10), q = disc.attributes.position; for (let j = 1; j < q.count; j++) if (j % 2) q.setXYZ(j, q.getX(j) * 0.52, q.getY(j) * 0.52, -0.01); else q.setZ(j, 0.03);
      const tilt = (g) => g.rotateX(-Math.PI / 2 + 0.35).rotateY(a).translate(x, h, z); bunch.push(paint(tilt(disc), white, 0), paint(tilt(new THREE.ConeGeometry(0.052, 0.04, 6).rotateX(Math.PI / 2).translate(0, 0, 0.03)), sunny, 1), paint(new THREE.CylinderGeometry(0.012, 0.014, h, 3, 1, true).translate(x, h / 2, z), leaf, 1), paint(new THREE.ConeGeometry(0.05, 0.34, 3, 1, true).scale(1, 1, 0.3).rotateZ(0.7).rotateY(a + 1).translate(x + 0.06, 0.13, z), leaf, 1));
    } }
  const petalM = hook(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { move: WIND('.1'), key: 'fiori' }), wind = petalM.onBeforeCompile;
  petalM.onBeforeCompile = (q) => { wind(q); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float own;').replace('#include <color_vertex>', '#include <color_vertex>\n if (own > .5) vColor.rgb = color.rgb;'); };
  scatter(mergeGeometries(bunch), petalM, daisies, { cell: 34, cast: false, reach: 85 });

  // ---------------------------------------------------------------- orizzonte
  const dome = (seed, low) => { const g = new THREE.SphereGeometry(1, 40, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.1 * Math.sin(x * 4 + seed) * Math.cos(z * 3.3 + seed) + 0.03 * Math.sin(x * 11 + z * 9); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return tint(g, shade(low, '#ffffff', 0, 0.9)); };
  const far = Math.max(x1 - x0, z1 - z0) / 2 + 190, hills = [], peaks = [];
  for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283, r = far + rnd() * 80; hills.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, y: -6, s: 62 + rnd() * 50, sy: 26 + rnd() * 26, r: rnd() * 6, c: ['#82b45c', '#73a653', '#98c26a'][i % 3] }); }
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283 + 0.1, r = far + 210 + rnd() * 60; peaks.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, y: -8, s: 90 + rnd() * 60, sy: 75 + rnd() * 75, r: rnd() * 6, c: ['#8fb9e6', '#a3c7ee', '#86aee0'][i % 3] }); }
  const hillM = std('#ffffff', { vertexColors: true, roughness: 1 }); scatter(dome(2, '#8fb070'), hillM, hills, { cell: 400, cast: false }); scatter(dome(5, '#e2ecf6'), hillM, peaks, { cell: 400, cast: false });
  const puffs = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + rnd() * 0.2, q = 330 + rnd() * 330, s = 0.75 + rnd() * 1.0; puffs.push({ x: cx + Math.cos(a) * q, z: cz + Math.sin(a) * q, y: 74 + rnd() * 95, s, r: -a + 1.57 + (rnd() - 0.5) * 0.6 }); }
  // Boschetti sulle colline: solo modelli leggeri, ma danno la misura della distanza.
  const woods = { Quercia: [], Pino: [] }; for (const h of hills) for (let j = 0; j < 9; j++) { const a = Math.atan2(cz - h.z, cx - h.x) + (rnd() - 0.5) * 2.4, q = 0.35 + rnd() * 0.42, y = h.y + h.sy * Math.sqrt(1 - q * q) * 0.97; woods[(h.r * 10 | 0) % 2 ? 'Pino' : 'Quercia'].push({ x: h.x + Math.cos(a) * q * h.s, z: h.z + Math.sin(a) * q * h.s, y: y - 1.2, s: 1 + rnd() * 0.7, r: rnd() * 6, c: pick(['#5c9e46', '#6bab4a', '#4f9152']) }); }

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

  const adBits = [0, 1, 2, 3].map((i) => { const t = adT.clone(); t.repeat.set(0.25, 0.8); t.offset.set(i / 4, 0.2); return std('#ffffff', { map: t, roughness: 0.4 }); });
  const fans = [], roofT = std('#ffffff', { side: THREE.DoubleSide, roughness: 0.6, map: face(512, 16, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#fff6e2' : '#e0332a'; x.fillRect(i * 32, 0, 32, 16); } }) });
  // Tribune di legno con il tendone a strisce, come a una fiera di paese.
  const grain = layers(256, [[3, 0.3], [90, 0.5]], 77), plank = (hex, hex2) => { const a = rgb(hex), b = rgb(hex2); return std('#ffffff', { roughness: 0.85, map: colorMap(256, (x, y) => { const row = Math.floor(y / 32), g = grain[((y * 5) % 256) * 256 + ((x >> 3) + row * 37) % 256], c = mix(a, b, Math.min(1, Math.max(0, 0.5 + g + ((row * 7) % 5 - 2) * 0.11))); return y % 32 < 2 ? c.map((v) => v * 0.45) : c; }) }); };
  const oakW = plank('#a8693a', '#cf9257'), seatW = plank('#c98a4e', '#ecb87a'), canvas = (geo, bend) => { const g = geo, q = g.attributes.position; for (let i = 0; i < q.count; i++) bend(q, i); g.computeVertexNormals(); return g; };
  for (const q of stands) {
    const g = new THREE.Group(), W = 40, parts = new THREE.Group(); g.position.set(q.x, 0, q.z); g.rotation.y = q.h + (q.s > 0 ? Math.PI / 2 : -Math.PI / 2); g.updateMatrixWorld(); // davanti = verso la pista
    for (let i = 0; i < 6; i++) { const h = 0.9 * (i + 1) + 0.6, z = 4.3 - i * 1.7; parts.add(put(new THREE.BoxGeometry(W, h, 1.7), oakW, 0, h / 2, z), put(new RoundedBoxGeometry(W + 0.3, 0.18, 0.85, 2, 0.06), seatW, 0, h + 0.08, z + 0.35));
      for (let f = 0; f < 33; f++) if (rnd() > 0.12) { const v = new THREE.Vector3((f / 32 - 0.5) * (W - 1.5) + (rnd() - 0.5) * 0.4, h + 0.14, z + 0.2).applyMatrix4(g.matrixWorld); fans.push({ x: v.x, y: v.y, z: v.z, r: g.rotation.y + (rnd() - 0.5) * 0.8, s: 0.95 + rnd() * 0.3, c: ['#ff5a4a', '#ffd21f', '#3d8bff', '#4cc46a', '#ff8fc0', '#ffffff', '#ff8f2a'][Math.floor(rnd() * 7)] }); } }
    const arch = (z) => 11 + Math.cos((z / 6.6) * 1.35) * 1.9, top = canvas(new THREE.PlaneGeometry(W + 3, 13.2, 32, 8).rotateX(-Math.PI / 2), (p, i) => p.setY(i, arch(p.getZ(i)) - 0.22 * Math.sin(((p.getX(i) / (W + 3) + 0.5) * 8 % 1) * Math.PI)));
    parts.add(put(top, roofT, 0, 0, -0.6)); for (const z of [6.6, -6.6]) parts.add(put(canvas(new THREE.PlaneGeometry(W + 3, 1.1, 128, 1), (p, i) => { if (p.getY(i) < 0) p.setY(i, 0.1 - 0.62 * Math.abs(Math.sin((p.getX(i) / (W + 3) + 0.5) * 16 * Math.PI))); }), roofT, 0, arch(6.6) - 0.35, -0.6 + z));
    for (let i = 0; i < 5; i++) for (const z of [5.7, -6.7]) parts.add(put(new THREE.CylinderGeometry(0.17, 0.17, 11.6, 10), chalk, (i / 4 - 0.5) * W, 5.8, z), put(new THREE.SphereGeometry(0.3, 10, 8), gold, (i / 4 - 0.5) * W, 11.7, z));
    parts.add(put(new RoundedBoxGeometry(W + 0.4, 0.2, 0.35, 2, 0.08), seatW, 0, 1.55, 5.45), put(new THREE.BoxGeometry(W, 1.15, 0.16), oakW, 0, 0.7, 5.35)); for (let i = 0; i < 9; i++) parts.add(put(new THREE.BoxGeometry(4.2, 0.95, 0.06), adBits[i % 4], (i - 4) * 4.4, 0.78, 5.46));
    g.add(bake(parts)); group.add(g);
  }
  const cheer = { move: 'transformed.y += abs(sin(uT*5.+iw.x*3.1+iw.z*2.3))*.32*step(.35,fract(iw.x*7.3+iw.z*3.7)); transformed.x += sin(uT*3.+iw.z*5.)*.06*transformed.y;', key: 'tifosi', mask: true };
  // Tutto ciò che si ripete arriva dai modelli di Blender, appena caricati.
  Promise.all([load('natura'), load('folla')]).then(([n, f]) => {
    if (n) {
      const P = n.parts, leaf = hook(new THREE.MeshStandardMaterial({ ...n.skin, envMapIntensity: 0.8 }), { move: WIND('.011'), color: 'diffuseColor.rgb*=1.+.55*texture2D(roughnessMap,vRoughnessMapUv).r;', key: 'natura', mask: true }), plain = new THREE.MeshStandardMaterial(n.skin), sky = new THREE.MeshLambertMaterial({ map: n.skin.map, emissive: '#cfdef5', emissiveIntensity: 0.62, fog: false });
      crowd.add(P.Quercia, leaf, trees.Quercia, { reach: 62 }); crowd.add(P.Pioppo, leaf, trees.Pioppo, { reach: 62 }); crowd.add(P.Pino, leaf, trees.Pino, { reach: 62 }); crowd.add(P.Cespuglio, leaf, shrubs, { reach: 42, max: 230 }); crowd.add(P.Sasso, plain, rocks, { reach: 35, max: 180 }); crowd.add(P.Nuvola, sky, puffs, { reach: 1e5, cast: false }); crowd.add(P.Quercia, leaf, woods.Quercia, { reach: 1, cast: false }); crowd.add(P.Pino, leaf, woods.Pino, { reach: 1, cast: false });
    }
    if (f) {
      const P = f.parts; crowd.add(P.Gomme, hook(new THREE.MeshStandardMaterial(f.skin), { key: 'gomme', mask: true }), tyres, { reach: 34, max: 420 });
      const happy = hook(new THREE.MeshStandardMaterial(f.skin), cheer); ['Orsetto', 'Coniglietto', 'Micio'].forEach((name, i) => crowd.add(P[name], happy, fans.filter((_, j) => j % 3 === i), { reach: 40, max: 260, cast: false }));
    }
  });
  const cloth = hook(std('#ffffff', { side: THREE.DoubleSide, roughness: 0.7 }), { move: 'transformed.z += sin(uT*6.+transformed.x*2.6+iw.z)*.16*transformed.x;', key: 'bandiere' }), flags = [], masts = [];
  for (let d = -48, i = 0; d < 95; d += 11, i++) for (const s of [1, -1]) { const p = track.at(d, s * (wall + 2.2)); masts.push({ x: p.x, z: p.z, y: 3.6 }); flags.push({ x: p.x, z: p.z, y: 6.5, r: 0.6, c: ['#ffd21f', '#e0332a', '#3d8bff', '#ffffff'][i % 4] }); }
  scatter(new THREE.PlaneGeometry(2.6, 1.3, 10, 1).translate(1.3, 0, 0), cloth, flags); scatter(new THREE.CylinderGeometry(0.07, 0.09, 7.4, 8), chalk, masts);
  const balloons = [[70, 40, -40, '#ff5a4a'], [190, 62, 90, '#ffd21f'], [-90, 55, 60, '#3d8bff'], [150, 48, -260, '#ff8fc0'], [330, 70, -60, '#4cc46a']].map(([x, y, z, c], i) => {
    const g = new THREE.Group(), pr = [[0.02, -9.4], [1.6, -8.4], [4.4, -4.6], [6.6, 0.4], [6.9, 3], [5.6, 6], [3, 7.9], [0.02, 8.6]].map(([r, h]) => new THREE.Vector2(r, h)), skin = tint(new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(22), 32), (q, k) => k.set(Math.floor(((Math.atan2(q.z, q.x) + 3.1416) / 6.2832) * 16 + 0.001) % 2 ? c : '#fff6e2'));
    const all = new THREE.Group(); all.add(put(skin, std('#ffffff', { vertexColors: true, roughness: 0.55 })), put(new RoundedBoxGeometry(2, 1.5, 2, 3, 0.25), std('#a8703a'), 0, -12.2, 0)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) all.add(put(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5), slate, a * 0.9, -10.1, b * 0.9)); g.add(bake(all)); g.traverse((o) => { o.castShadow = false; }); g.position.set(x, y, z); g.y0 = y; g.k = i; group.add(g); return g;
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
    group, crowd,
    tick(t) { CLOCK.value = t; for (const b of balloons) { b.position.y = b.y0 + Math.sin(t * 0.35 + b.k * 2) * 2.5; b.rotation.y = t * 0.05 + b.k; } },
    /** Erba e fiori si disegnano solo vicino a chi guarda. */
    around(view, cam, dark, on) { for (const m of near) m.visible = on && m.boundingSphere.center.distanceTo(cam.position) < m.reach; crowd.aim(view, cam, dark, 54); },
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
