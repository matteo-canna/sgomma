// Costruisce un mondo dalla sua ricetta (ricette.js): strada, suolo, acqua, arredi, tribune, cielo, aria. Solo aspetto: le misure sono quelle della pista.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RAMP } from '../sim.js';
import { CUT } from '../track.js';
import { buildStadium, rim } from './stadio.js';
import { PARTED, CLOCK, JOY, CLOTH, EDGE, HAZE, LEAVES, LIGHT, LUME, bake, colorMap, hook, layers, normalMap, put, seeded, std, tint } from './base.js';
import { lighten, load, makeCrowd } from './modelli.js';
import { atlasesOf, recipeOf } from './ricette.js';
import { AIR, CLIP, POOLS, roadLook, soilLook } from './suolo.js';
import { BANK, makeTerrain } from './terreno.js';
import { buildBridge, buildFlyover } from './bosco.js';
import { alberoSteps } from './albero.js';
import { formulaGate, formulaSet } from './formula.js';
import { buildCity, buildPools, buildWalls, houseLook, moorings, readPlace, soft, soilTint } from './luogo.js';
import { boxEPozze, nellaCorsia } from './corsia.js';
import { footShade, blocksF1, gridF1, kerbsF1, raceLine, strip, tarmacF1 } from './asfalto.js';
import { LUOGHI } from './luoghi/tutti.js';

const WIND = (k) => `float bend = max(0., transformed.y)*${k}; transformed.x += sin(uT*1.7+iw.x*.21+iw.z*.17)*bend; transformed.z += cos(uT*1.3+iw.z*.23)*bend*.6;`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (hex) => { const c = Number.parseInt(hex.slice(1), 16); return [c >> 16, (c >> 8) & 255, c & 255]; };

/** Sezione [lato, altezza] trascinata lungo la pista. */
function loft(track, profile, tile, material, from = 0, to = track.length, across = 0) { // `across`: metri che fanno una larghezza intera della trama
  const n = Math.max(2, Math.round((to - from) / 1.4)), w = profile.length, pos = [], uv = [], ix = [], run = [0]; for (let j = 1; j < w; j++) run.push(run[j - 1] + Math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]));
  const reps = to - from > track.length - 1 ? Math.round(track.length / tile) / track.length : 1 / tile;
  for (let i = 0; i <= n; i++) { const d = from + ((to - from) * i) / n; profile.forEach(([lat, y], j) => { const p = track.at(d, lat); pos.push(p.x, y + p.y, p.z); uv.push(run[j] / (across || run[w - 1]), (d - from) * reps); }); if (i < n) for (let j = 0; j < w - 1; j++) { const k = i * w + j; ix.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  let up = 0; for (let i = 0; i < g.attributes.normal.count; i++) up += g.attributes.normal.getY(i); if (up < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; return m;
}

/** Quanto dista la pista da ogni punto, su una griglia: serve a spargere gli arredi e a decidere dove c'è acqua. */
function* survey(track, cx, cz, span) {
  const n = track.N > 2200 ? 260 : 200, d = new Float32Array(n * n), who = new Uint16Array(n * n), over = track.bridges.filter((b) => b.over), up = (k) => over.some((b) => k * track.step > b.d0 && k * track.step < b.d1), d2 = over.length ? new Float32Array(n * n) : d, at = (i) => (i / (n - 1) - 0.5) * span;
  for (let j = 0; j < n; j++) { if (j % 10 === 9) yield; for (let i = 0; i < n; i++) { let m = 1e9, m2 = 1e9; const x = cx + at(i), z = cz + at(j); for (let k = 0; k < track.N; k += 5) { const q = (x - track.x[k]) ** 2 + (z - track.z[k]) ** 2; if (q < m) m = q; if (q < m2 && !(over.length && up(k))) { m2 = q; who[j * n + i] = k; } } d[j * n + i] = Math.sqrt(m); if (over.length) d2[j * n + i] = Math.sqrt(m2); } }
  const read = (a) => (x, z) => { const u = ((x - cx) / span + 0.5) * (n - 1), v = ((z - cz) / span + 0.5) * (n - 1), i = Math.min(n - 2, Math.max(0, Math.floor(u))), j = Math.min(n - 2, Math.max(0, Math.floor(v))), f = Math.min(1, Math.max(0, u - i)), g = Math.min(1, Math.max(0, v - j)), k = j * n + i; return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + n] * (1 - f) + a[k + n + 1] * f) * g; };
  const base = { n, read, dist: read(d), d, who, at }; return over.length ? { ...base, low: { ...base, d: d2, dist: read(d2) } } : base; // `low`: come se il sovrappasso non ci fosse, per il terreno
}
/** Le curve di un circuito: [inizio, fine, verso, stretta]. Lì stanno i cordoli, la ghiaia e i cartelli. */
function cornersOf(track) {
  const out = [], L = track.length, c = (d) => track.curv[((Math.round(d / track.step) % track.N) + track.N) % track.N]; let from = null, sum = 0, top = 0;
  for (let d = 0; d <= L; d += 2) { const v = c(d), on = Math.abs(v) > 0.0055 && (from === null || Math.sign(v) === Math.sign(sum)); if (on) { from ??= d; sum += v; top = Math.max(top, Math.abs(v)); } if ((!on || d + 2 > L) && from !== null) { if (d - from > 10) out.push([Math.max(0, from - 10), Math.min(L, d + 12), Math.sign(sum), top > 0.021]); from = null; sum = top = 0; } }
  return out;
}
/** Rumore morbido sul piano, fra 0 e 1. */
function field2(seed) { const r = seeded(seed), t = Float32Array.from({ length: 4096 }, r), q = (i, j) => t[((j & 63) << 6) | (i & 63)], e = (v) => v * v * (3 - 2 * v); return (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = e(x - i), v = e(z - j); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; }

/** Costruisce il mondo a piccoli passi: chi chiama può lasciare respirare il gioco fra un passo e l'altro. Il valore finale è il mondo. */
export function* worldSteps(track) {
  if (track.theme === 'albero' || track.theme === 'gola') return yield* alberoSteps(track);
  const A = track.arena, W = recipeOf(track), group = new THREE.Group(), rnd = seeded(77), half = track.half, wall = track.wall, L = track.length, near = [], beats = [], pick = (list) => list[Math.floor(rnd() * list.length)], SUN = new THREE.Vector3(...W.sun).normalize(), v3 = (a) => `vec3(${a.map((v) => v.toFixed(3)).join(',')})`;
  // Luce propria di ogni mondo: contorni accesi, foglie e stoffa in controluce, foschia verso il sole. I colori viaggiano a parte, così i mondi usano gli stessi programmi.
  const T0 = W.luce, waves = T0.waves ?? 1, lamp = { lRim: { value: new THREE.Color(T0.rim[0]).multiplyScalar(T0.rim[1]) }, lSun: { value: SUN }, lGlow: { value: new THREE.Color(T0.glow) }, lMist: { value: T0.mist } };
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < track.N; i++) { x0 = Math.min(x0, track.x[i]); x1 = Math.max(x1, track.x[i]); z0 = Math.min(z0, track.z[i]); z1 = Math.max(z1, track.z[i]); }
  if (A) { x0 = -A.W - 12; x1 = A.W + 12; z0 = -A.L - 12; z1 = A.L + 12; } // lo stadio è più largo del suo anello
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, reach = Math.max(x1 - x0, z1 - z0), span = reach + 300, real = W.luogo ? readPlace(track) : null, land2 = yield* survey(track, cx, cz, span), D = land2.dist, face = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  yield;
  // ---------------------------------------------------------------- acqua, lava, ghiaccio: una mappa sola, positiva dove si è dentro
  const COAST = { look: 'acqua', c: ['#4fb4cc', '#135f94'], foam: 0.35, clear: 0.35 }, pool = real ? (real.hasWater ? { ...COAST, ...W.pool } : null) : W.pool ?? (W.coast ? COAST : null), vn = field2(track.name.length + 11); let P = () => -1, wet = null, lake = null;
  if (pool && (real || !track.bridges.length)) {
    const [ce, cn, co] = W.coast ?? [0, 0, 0], ca = Math.cos(track.north), cs = Math.sin(track.north), sx = -(ce * ca - cn * cs) * (track.flipped ? -1 : 1), sz = ce * cs + cn * ca; // il mare da una parte sola: direzione vera (est, nord) e quanto è lontano dal centro
    const low = (x, z) => { let s = 0, w = 0; for (let q = 0; q < track.N; q += 24) { const e = 1 / ((x - track.x[q]) ** 2 + (z - track.z[q]) ** 2 + 60) ** 2; s += e * track.hy[q]; w += e; } return s / w; }; // i laghetti in cima a una collina non si scavano
    const a = new Float32Array(land2.d.length), n = land2.n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = cx + land2.at(i), z = cz + land2.at(j), d = land2.d[j * n + i], w = vn(x * 0.03, z * 0.03) - 0.5; a[j * n + i] = real ? Math.min(real.shore(x, z) / 16, (d - wall - (W.quay ?? 4)) / 8, real.big(x, z) ? 9 : (3.4 - low(x, z)) / 2) : W.coast ? Math.min((((x - cx) * sx + (z - cz) * sz) - co * reach * 0.5 - w * 30) / 34, (d - wall - 12) / 18) : pool.sea ? Math.min((d - (track.flat ? pool.sea : pool.sea + 6) - w * 26) / 34, (d - wall - 14) / 20) : Math.min((vn(x * pool.scale, z * pool.scale) * 0.8 + vn(x * pool.scale * 2.7, z * pool.scale * 2.7) * 0.2 - pool.n) * 4, (d - wall - (track.flat ? pool.away : Math.max(18, pool.away))) / 14, (span * 0.47 - Math.max(Math.abs(x - cx), Math.abs(z - cz))) / 20, ...track.cuts.map((c) => { const [m, q] = track.along(c, x, z); return m < -14 || m > c.len + 14 ? 9 : (Math.abs(q) - (track.flat ? 7 : 20)) / 10; }), ...(A ? [Math.max(Math.abs(x) - 62, Math.abs(z) - 74) / 10] : [])); }
    P = land2.read(a); lake = a; wet = new THREE.DataTexture(Uint16Array.from(a, (v) => THREE.DataUtils.toHalfFloat(Math.max(-4, Math.min(4, v)))), n, n, THREE.RedFormat, THREE.HalfFloatType); wet.magFilter = wet.minFilter = THREE.LinearFilter; wet.needsUpdate = true;
  }

  // Piste con i saliscendi: il terreno ha una sua forma e tutto ciò che sta per terra ci si appoggia. Sulle altre `ground` è zero.
  const hills = track.flat ? null : yield* makeTerrain(track, land2.low ?? land2, vn, { cx, cz, span, real, ramp: W.ramp, calm: real ? [] : [1, -1].map((s) => ({ ...track.at(34, s * (wall + 11)), r: 30 })), lake, steep: real ? W.steep ?? [1.08, 0.98, 0.86] : W.ground.kind === 'erba' ? undefined : W.ground.kind === 'neve' ? [0.84, 0.9, 1.02] : [0.88, 0.8, 0.78] }), ground = hills?.ground ?? (() => 0), rest = (list) => (hills ? list.map((o) => ({ ...o, y: (o.y ?? 0) + (o.road ?? ground(o.x, o.z)) })) /* `road`: quota già nota, sul sovrappasso */ : list);
  if (hills?.wet) { P = land2.read(hills.wet); wet = new THREE.DataTexture(Uint16Array.from(hills.wet, (v) => THREE.DataUtils.toHalfFloat(Math.max(-4, Math.min(4, v)))), land2.n, land2.n, THREE.RedFormat, THREE.HalfFloatType); wet.magFilter = wet.minFilter = THREE.LinearFilter; wet.needsUpdate = true; }

  // Gli oggetti ripetuti si dividono in riquadri: quelli fuori vista non si disegnano.
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  // Celle larghe: per oggetti da pochi triangoli un disegno in meno vale più di qualche triangolo fuori vista.
  function scatter(geo, material, list, { cell = 240, cast = true, reach: far = 0 } = {}) {
    const by = new Map(); for (const o of rest(list)) { const k = `${Math.floor(o.x / cell)},${Math.floor(o.z / cell)}`; if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
    for (const part of by.values()) {
      const m = new THREE.InstancedMesh(geo, material, part.length); m.castShadow = cast; m.receiveShadow = true;
      part.forEach((o, i) => { dummy.position.set(o.x, o.y ?? 0, o.z); dummy.rotation.set(o.rx ?? 0, o.r ?? 0, o.rz ?? 0, 'YXZ'); dummy.scale.set(o.s ?? 1, o.sy ?? o.s ?? 1, o.s ?? 1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (o.c) m.setColorAt(i, col.set(o.c)); });
      m.computeBoundingSphere(); group.add(m); if (far) { m.reach = far; near.push(m); }
    }
  }

  yield;
  // ---------------------------------------------------------------- suolo
  const G = W.ground, soil0 = yield* soilLook(G), lawnColor = (more) => `float big=n2(vW.xz*.018)*.6+n2(vW.xz*.06)*.4; diffuseColor.rgb*=mix(${v3(G.lo)},${v3(G.hi)},big);${more}`, tone0 = real ? soilTint(real, W.tint) : null, TONE = real ? `vec4 tn=texture2D(toneT,(vW.xz-toneAt.xy)/toneAt.z); float tb=length(max(abs((vW.xz-toneAt.xy)/toneAt.z-.5)-.49,0.)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(tn.rgb*tn.rgb,vec3(.10,.17,.06),${(W.verde ?? 0).toFixed(2)}*smoothstep(.46,.6,n2(vW.xz*.055)+.25*n2(vW.xz*.31)-.12))*(.86+.4*dot(diffuseColor.rgb,vec3(1.2))+.3*(n2(vW.xz*.4)-.5)),tn.a*smoothstep(.02,0.,tb));` : '', water = pool ? POOLS[pool.look](pool) : null;
  const field = hook(std('#ffffff', { map: soil0.map.clone(), normalMap: soil0.normal.clone(), roughness: G.rough ?? 0.95, vertexColors: !!hills }), { head: LIGHT + (real ? 'uniform sampler2D toneT; uniform vec3 toneAt;' : '') + (water ? 'uniform sampler2D pool; uniform vec3 poolAt;' : ''), uniforms: { ...lamp, toneT: { value: tone0?.map }, toneAt: { value: tone0?.at }, pool: { value: wet }, poolAt: { value: new THREE.Vector3(cx, cz, span) } }, haze: HAZE, late: (T0.dunes ? 'vec2 dq=vW.xz*.075; float d0=n2(dq)+.4*n2(dq*3.1); vec2 dg=vec2(n2(dq+vec2(.12,0.))+.4*n2((dq+vec2(.12,0.))*3.1),n2(dq+vec2(0.,.12))+.4*n2((dq+vec2(0.,.12))*3.1))-d0; normal=normalize(normal-(viewMatrix*vec4(dg.x,0.,dg.y,0.)).xyz*1.1);' : '') + (water?.late ?? ''),
    color: lawnColor(`float away=smoothstep(25.,90.,distance(vW,cameraPosition)),wide=n2(vW.xz*.035),tuft=n2(vW.xz*.13+7.); diffuseColor.rgb*=1.+away*((wide-.5)*.5+(tuft-.5)*.22); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*${v3(G.dry)},away*smoothstep(.58,.85,n2(vW.xz*.022+31.)));${soil0.extra}${TONE}${water?.color ?? ''}`), key: `campo-${W.id}-${!!W.night}` }); field.map.repeat.set(200, 200); field.normalMap.repeat.set(200, 200); field.normalScale.setScalar(soil0.bump * waves);
  // Due soli triangoli da 2600 metri: l'arrotondamento della profondità può portarli sopra la strada. A tasselli non succede.
  const land = hills ? new THREE.Mesh(hills.geometry, field) : put(new THREE.PlaneGeometry(2600, 2600, 16, 16).rotateX(-Math.PI / 2), field, cx, -0.03, cz); if (!hills) land.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = (v * 2600) / 1800; }); land.receiveShadow = true; group.add(land);
  const verge = hook(std('#ffffff', { map: soil0.map, normalMap: soil0.normal, roughness: G.rough ?? 0.95 }), { color: lawnColor(`${G.stripe ? `diffuseColor.rgb*=mix(${(1.14 - G.stripe).toFixed(2)},${(1.14 + G.stripe).toFixed(2)},smoothstep(-.12,.12,sin((vW.x+vW.z)*.62)));` : 'diffuseColor.rgb*=1.06;'}${soil0.extra}`), head: LIGHT, uniforms: lamp, haze: HAZE, key: `bordo-${W.id}` }); soil0.map.repeat.set(4, 1); soil0.normal.repeat.set(4, 1); verge.normalScale.setScalar(soil0.bump * 0.8 * waves);
  // Sul ponte niente erba: i bordi si fermano prima e ricominciano dopo.
  const spans = []; { let from = 0; for (const b of track.bridges) { spans.push([from, b.d0]); from = b.d1; } spans.push(track.bridges.length ? [from - L, 0] : [0, L]); } if (track.bridges.length) { spans[0][0] = spans.pop()[0]; }
  // Fra due tratti vicini a quote diverse la scarpata si accorcia: non deve mai finire sull'altra strada.
  const racing0 = !!W.f1, shoulder = (s, a, b) => { const g = strip(track, a, b, (d) => { let q = 10; while (q > 0.6) { const p = track.at(d, s * (wall + 1 + q)); if (D(p.x, p.z) >= wall + 0.8) break; q -= 0.8; } const e = track.at(d, s * (wall + 1 + q)), foot = Math.min(-6, hills.raw(e.x, e.z) - e.y - 2.5); /* il piede entra sempre nel terreno */ return [[half - 0.4, 0.005], [wall + 1, 0.005], [wall + 1 + Math.min(6, q * 0.6), -1.8], [wall + 1 + q, foot]].map(([o, y]) => [o * s, y]); }, 9, 1.4), uv = g.attributes.uv, U = [0, 0.09, 0.19, 0.27]; for (let i = 0; i < uv.count; i++) uv.setX(i, U[i % 4]); const o = new THREE.Mesh(g, verge); o.receiveShadow = true; return o; };
  // Con i saliscendi l'erba si ferma al bordo: sotto l'asfalto, nelle curve inclinate, ne spunterebbe fuori a strisce.
  if (!A) for (const [a, b] of spans) { if (hills && racing0) for (const s of [-1, 1]) group.add(shoulder(s, a, b)); else if (hills) for (const s of [-1, 1]) group.add(loft(track, [[s * (half - 0.4), 0.005], ...BANK.map(([q, y]) => [s * (wall + 1 + q), y])], 9, verge, a, b, wall * 2 + 24)); else group.add(loft(track, [[-wall - 1, 0.005], [0, 0.005], [wall + 1, 0.005]], 9, verge, a, b)); }

  yield;
  // ---------------------------------------------------------------- strada
  const way = yield* roadLook({ ...W.road, wide: track.wide }), racing = W.f1 ? raceLine(track) : null, tarmac = racing ? tarmacF1(track, W, way, { LIGHT, HAZE, lamp, line: racing }) : hook(std('#ffffff', { map: way.map, normalMap: way.normal, roughness: W.road.rough }), { color: `diffuseColor.rgb*=.88+.24*n2(vW.xz*.05);${W.road.glow ? `float ln=step(.025,vMapUv.x)*step(vMapUv.x,.047)+step(.953,vMapUv.x)*step(vMapUv.x,.975)+step(.489,vMapUv.x)*step(vMapUv.x,.511)*step(.46,fract(vMapUv.y))*step(fract(vMapUv.y),.873); totalEmissiveRadiance+=diffuseColor.rgb*ln*${W.road.glow.toFixed(2)};` : ''}`, head: LIGHT, uniforms: lamp, haze: HAZE, late: way.late ?? '', key: `strada-${W.road.kind}-${W.road.glow ?? 0}` }); if (!racing) tarmac.normalScale.setScalar(way.bump);
  if (A) buildStadium(group); else group.add(loft(track, [[-half, 0.03], [half, 0.03]], 16, tarmac));
  const dust = layers(256, [[6, 0.6], [24, 0.6], [70, 0.7]], 63), earth = W.soil.map(rgb), soil = colorMap(256, (x, y, i) => mix(earth[0], earth[1], CLIP(0.5 + dust[i]))), soilM = hook(std('#ffffff', { map: soil, normalMap: normalMap(256, dust, 2.4), roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { color: 'float edge=abs(vMapUv.x-.5)*2.; float ragged=n2(vW.xz*1.6)*.55+n2(vW.xz*5.)*.25; diffuseColor.a*=smoothstep(1.,.62,edge+ragged*.6);', key: 'terra' });
  if (!A) for (const s of [-1, 1]) for (const [a, b] of spans) { const m = loft(track, [[(half - 0.2) * s, 0.02], [(half + 1.6) * s, 0.02], [(half + 3.4) * s, 0.02]], 5, soilM, a, b); m.renderOrder = -1; group.add(m); }
  const grit = seeded(9), pair = W.curb.map(rgb), stripes = colorMap(128, (x, y) => { const d = Math.min(Math.abs(y - 64), y, 128 - y), k = 0.94 + grit() * 0.06; return pair[y < 64 ? 0 : 1].map((v) => v * k * (d < 1 ? 0.7 : 1)); }), curbM = std('#ffffff', { map: stripes, roughness: 0.6, ...(W.road.glow > 1 ? { emissive: '#ffffff', emissiveMap: stripes, emissiveIntensity: 0.35 } : {}) });
  const bows = W.f1 ? cornersOf(track) : null; if (racing) { kerbsF1(group, track, W, bows, racing); footShade(group, track, spans); } else if (!A) for (const s of [-1, 1]) for (const [ka, kb] of [[0, L]]) group.add(loft(track, [[half, 0.03], [half + 0.12, 0.1], [half + 0.8, 0.15], [half + 1.3, 0.12], [half + 1.42, 0.0]].map(([a, y]) => [a * s, y]), 4.4, curbM, ka, kb));

  yield;
  // ---------------------------------------------------------------- barriere: gomme nelle curve, pannelli sui rettilinei
  const curve = (d) => Math.abs(track.curv[(Math.floor(d / track.step) + track.N * 2) % track.N]), bent = (d) => { let m = 0; for (let k = -12; k <= 12; k += 4) m = Math.max(m, curve(d + k)); return m > 0.0085; };
  const adT = face(2048, 160, (x) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "92px 'Folle', sans-serif"; W.ads.forEach(([b, f, t], i) => { x.fillStyle = b; x.fillRect(i * 512, 0, 512, 128); x.fillStyle = f; x.fillText(t, i * 512 + 256, 70, 460); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(i * 512, 0, 4, 128); }); x.fillStyle = '#ffffff'; x.fillRect(0, 128, 2048, 32); });
  const lit = W.adGlow ? { emissive: '#ffffff', emissiveIntensity: W.adGlow } : {}, panel = std('#ffffff', { map: adT, vertexColors: true, roughness: 0.4, ...(W.adGlow ? { ...lit, emissiveMap: adT } : {}) });
  // Pannello, tubo e paletto diventano un pezzo unico ogni 120 metri: un disegno solo per tratto. La riga bianca in fondo alla texture serve alle tinte unite.
  const tyres = [], stretch = new Map(), solid = (g, c) => { const n = g.attributes.position.count, k = new THREE.Color(c); for (let i = 0; i < n; i++) g.attributes.uv.setXY(i, 0.5, 0.08); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [k.r, k.g, k.b]).flat(), 3)); return g.index ? g.toNonIndexed() : g; };
  const pipeG = solid(new THREE.CylinderGeometry(0.11, 0.11, 4.06, 8, 1, true).rotateX(Math.PI / 2).translate(0, 1.14, 0), W.gate.post), baseG = solid(new THREE.BoxGeometry(0.3, 0.16, 4.06).translate(0, 0.1, 0), W.gate.beam), postG = solid(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 6, 1, true).translate(0, 0.5, -2), W.gate.beam), pose = new THREE.Object3D();
  const boardG = [0, 1, 2, 3].map((q) => { const g = new THREE.BoxGeometry(0.16, 0.86, 4.06), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, i < 8 ? (q + uv.getX(i)) / 4 : (q + 0.02) / 4, i < 8 ? 0.2 + uv.getY(i) * 0.8 : 0.6); g.translate(0, 0.62, 0); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3)); return g.toNonIndexed(); });
  for (const s of A ? [] : [-1, 1]) {
    yield;
    for (let d = 0, i = 0, step = L / Math.round(L / 4); d < L - 1; d += step, i++) if (!bent(d) && !track.inCut(track.at(d + step / 2, s * wall).x, track.at(d + step / 2, s * wall).z, 1.2)) { const a = track.at(d, s * wall), b = track.at(d + step, s * wall); pose.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); pose.rotation.set(-Math.atan2(b.y - a.y, step), Math.atan2(b.x - a.x, b.z - a.z), 0, 'YXZ'); pose.updateMatrix(); const k = `${s},${Math.floor(d / 120)}`; if (!stretch.has(k)) stretch.set(k, []); stretch.get(k).push(...[boardG[i % 4], pipeG, baseG, postG].map((g) => g.clone().applyMatrix4(pose.matrix))); }
    if (W.f1) { const list = []; for (let d = 0, step = L / Math.round(L / 2); d < L - 1; d += step) if (bent(d)) { const a = track.at(d, s * (wall + 0.25)), b = track.at(d + step, s * (wall + 0.25)); list.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, road: (a.y + b.y) / 2, y: track.flat ? 0 : -0.02, r: Math.atan2(b.x - a.x, b.z - a.z), rx: -Math.atan2(b.y - a.y, step), s: 1 }); } blocksF1(track, W, list, scatter); continue; }
    for (let d = 0, i = 0; d < L; d += 1.02, i++) if (bent(d)) { const p = track.at(d, s * wall); if (!track.inCut(p.x, p.z, 0.4)) tyres.push({ x: p.x, z: p.z, ...(track.bridges.some((b) => b.over && d > b.d0 - 6 && d < b.d1 + 6) ? { road: p.y } : {}), r: rnd() * 6, c: W.tyres[(i >> 2) % 2] }); }
  }
  for (const list of stretch.values()) { yield; const m = new THREE.Mesh(mergeGeometries(list), panel); m.castShadow = m.receiveShadow = true; group.add(m); }

  yield;
  // ---------------------------------------------------------------- arredi: chi prende posto per primo tiene lontani gli altri
  const crowd = makeCrowd(group); crowd.slant = { x: SUN.x / SUN.y, z: SUN.z / SUN.y }; const jobs = [], want = (a, p, list, o) => { if (list.length) { let done = null; jobs.push({ a, p, o, get list() { return (done ??= o?.sky ? list : rest(list)); } }); } /* si legge alla fine: le scorciatoie aggiungono gomme dopo */ }, own = W.atlas?.[0] ?? 'natura', tone = (q) => (q.c ? (q.odd && rnd() > 0.93 ? pick(q.odd) : pick(q.c)) : null);
  const stands = W.f1 ? [] : A ? [-21, 21].flatMap((z) => [1, -1].map((s) => ({ s, x: -s * (A.W + 11), z, h: 0 }))) : [[34, 1], [34, -1]].map(([d, s]) => ({ d, s, ...track.at(d, s * (wall + 11)) })), taken = A ? [{ x: 0, z: 0, r: 70 }] : stands.map((q) => ({ x: q.x, z: q.z, r: 23 })), open = (x, z, m) => D(x, z) > m && !track.inCut(x, z, 3.4) && P(x, z) < -0.12 && taken.every((q) => (q.x - x) ** 2 + (q.z - z) ** 2 > (q.r + 3) ** 2);
  const toRoad = (x, z) => { let b = 0, m = 1e9; for (let i = 0; i < track.N; i += 4) { const d = (x - track.x[i]) ** 2 + (z - track.z[i]) ** 2; if (d < m) { m = d; b = i; } } return Math.atan2(track.x[b] - x, track.z[b] - z); };
  // Archi sopra la strada, dove è dritta e nessun altro tratto passa vicino.
  if (W.arches && !A) for (let i = 0, last = -99, made = 0; i < 200 && made < W.arches.n; i++) { const d = 90 + i * ((L - 120) / 200), a = track.at(d); if (d - last < L / (W.arches.n + 1) || [-16, -8, 0, 8, 16].some((k) => curve(d + k) > 0.006) || track.ramps.some((r) => Math.abs(r.d - d) < 22)) continue; const legs = [1, -1].map((s) => track.at(d, s * (wall + 3))); if (legs.some((q) => D(q.x, q.z) < wall + 2 || P(q.x, q.z) > -0.1)) continue; last = d; made++; taken.push(...legs.map((q) => ({ x: q.x, z: q.z, r: 5 }))); want(own, W.arches.p, [{ x: a.x, z: a.z, r: a.h, s: W.arches.s * Math.max(1, (wall + 3) / 19), sy: (W.arches.sy ?? W.arches.s) * Math.max(1, (wall + 3) / 21) }], { reach: 150 }); }
  const formula = W.f1 ? formulaSet({ place: real, track, W, want, group, loft, D, P, taken, ground, rnd, pick, curve, scatter, runs: bows, town: !!W.town }) : null; if (W.f1) boxEPozze({ group, track, W, beats });
  if (real) { // i luoghi famosi prima, poi la città vera attorno
    const kit = { THREE, track, W, place: real, group, D, P, ground, taken, want, scatter, loft, rnd, pick, std, put, hook, bake, face, seeded, beats, lamp, wall, half, L, cx, cz, span, spot: real.spot, toRoad, curve, runs: bows, moorings, LIGHT, HAZE, skip: [], fans: formula ?? [], bare: () => false }, job = LUOGHI[track.theme].arredo(kit); if (job?.next) yield* job; yield;
    if (W.walls !== false && hills) buildWalls({ track, ground, D, loft, group, wall, bare: kit.bare, ...W.walls }); buildPools({ place: real, group, ground, D, wall });
    const look = W.look ?? houseLook(W.casa); group.add(yield* buildCity({ place: real, look, ground, D, wall, night: !!W.night, glow: W.glow, only: (b) => !kit.skip.some(([x, z, r]) => Math.hypot(b.x - x, b.z - z) < r) && taken.every((q) => Math.hypot(q.x - b.x, q.z - b.z) > q.r * 0.7 + Math.min(16, Math.sqrt(b.area) * 0.4)) })); yield;
    for (const b of real.buildings) taken.push({ x: b.x, z: b.z, r: Math.sqrt(b.area) * 0.62 });
  }
  for (const m of W.marks) for (let q = 0; q < m.n; q++) { // Punti di riferimento: vicini alla pista, uno per zona.
    let best = null; for (let i = 0; i < 260; i++) { const p = track.at(L * ((q + 0.15 + 0.7 * rnd()) / m.n), (rnd() > 0.5 ? 1 : -1) * (wall + m.r + 1 + rnd() * 26)); if (D(p.x, p.z) < wall + m.r || P(p.x, p.z) > -0.1 || track.inCut(p.x, p.z, m.r + 2) || taken.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < t.r + m.r + 2)) continue; if (!best || D(p.x, p.z) < best.d) best = { x: p.x, z: p.z, d: D(p.x, p.z) }; }
    if (!best) continue; taken.push({ x: best.x, z: best.z, r: m.r }); const r = toRoad(best.x, best.z), o = { x: best.x, z: best.z, y: -0.05, r, s: m.s, c: m.c ? m.c[q % m.c.length] : null }; want(m.a ?? own, m.p, [o], { reach: 160 }); if (m.spin) want(m.a ?? own, m.spin.p, [o], { spin: m.spin });
  }
  yield;
  { // Il bosco: ogni posto va a uno degli arredi, secondo il peso e le macchie.
    const kinds = W.wood.of, lists = kinds.map(() => []), edge = W.wood.spread ?? 130; let guard = 0;
    for (let n = 0; n < W.wood.n && guard < (real ? 400000 : 60000); guard++) {
      const by = W.wood.near && rnd() < W.wood.near ? track.at(rnd() * L, (rnd() > 0.5 ? 1 : -1) * (wall + 6 + rnd() * 30)) : null; // `near`: quanti stanno a ridosso della strada
      const x = by ? by.x : x0 - edge + rnd() * (x1 - x0 + edge * 2), z = by ? by.z : z0 - edge + rnd() * (z1 - z0 + edge * 2); if (!open(x, z, wall + 6)) continue; if (real) { const c = real.kind(x, z); if (rnd() > (c === 'f' ? 1 : c === 's' ? 0.2 : c === 'g' ? 0.1 : c === 'p' || c === 'm' || c === 't' || c === 'd' || c === 'w' ? 0.004 : 0.03) * (W.wild ?? 1)) continue; }
      const w = kinds.map((k) => k.w * (k.grove ? Math.max(0, vn(x * 0.017 + k.grove * 9, z * 0.017) - 0.6) * 5 : 1)); let t = rnd() * w.reduce((a, b) => a + b, 0), i = 0; while (i < w.length - 1 && (t -= w[i]) > 0) i++; const k = kinds[i]; n++; if (k.out && D(x, z) < wall + 6 + k.out) continue;
      const s = k.s ?? [0.8, 0.65], q = s[0] + rnd() * s[1]; lists[i].push({ x, y: -0.05, z, s: q, sy: q * (0.9 + rnd() * 0.25), r: k.lean ? toRoad(x, z) - Math.PI / 2 + (rnd() - 0.5) : rnd() * 6, c: tone(k) });
    }
    if (real && kinds.length) for (const t of real.trees) if (open(t.x, t.z, wall + 2.5)) { const i = Math.floor(rnd() * kinds.length), k = kinds[i], q = (k.s?.[0] ?? 0.8) + rnd() * (k.s?.[1] ?? 0.5); lists[i].push({ x: t.x, z: t.z, y: -0.05, s: q, r: rnd() * 6, c: tone(k) }); }
    kinds.forEach((k, i) => want(k.a ?? own, k.p, lists[i], { reach: 62, wind: k.a === 'natura' || k.wind }));
  }
  yield;
  for (const k of W.edge) { // Lungo le barriere.
    const list = []; for (let i = 0; list.length < k.n && i < k.n * 9; i++) { const p = track.at(rnd() * L, (rnd() > 0.5 ? 1 : -1) * (wall + 2.6 + (k.out ?? 0) + rnd() * 5)); if (!open(p.x, p.z, wall + 1.8 + (k.out ?? 0))) continue; const s = k.s[0] + rnd() * k.s[1]; list.push({ x: p.x, z: p.z, s, r: k.face ? toRoad(p.x, p.z) + (rnd() - 0.5) * 0.7 : rnd() * 6, c: tone(k) }); }
    want(k.a ?? own, k.p, list, { reach: 40, max: 230, wind: k.wind });
  }
  if (W.fence) { const list = []; for (const s of [1, -1]) for (let d = 60; d < L - 30; d += 2.85) if (vn(d * 0.02, s * 7) > 0.5) { const p = track.at(d, s * (wall + 9)); if (open(p.x, p.z, wall + 8)) list.push({ x: p.x, z: p.z, r: p.h + Math.PI / 2 }); } want(own, W.fence, list, { reach: 45, max: 240 }); }
  if (W.sea) { const list = []; for (let i = 0; list.length < W.sea.n && i < 900; i++) { const a = rnd() * 6.283, q = reach * (0.35 + rnd() * 0.75), x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q; if (P(x, z) > 0.75) list.push({ x, z, y: -0.35, r: rnd() * 6, s: W.sea.s[0] + rnd() * W.sea.s[1], c: pick(W.sea.c) }); } want(own, W.sea.p, list, { reach: 90, cast: false, move: 'transformed.y+=sin(uT*1.1+iw.x)*.12; transformed.x+=transformed.y*sin(uT*.9+iw.z)*.05;' }); }
  if (W.float) { const list = Array.from({ length: W.float.n }, () => { const p = track.at(rnd() * L, (rnd() - 0.5) * 150); return { x: p.x, z: p.z, y: W.float.y[0] + rnd() * (W.float.y[1] - W.float.y[0]), r: rnd() * 6, s: W.float.s[0] + rnd() * W.float.s[1] }; }); want(W.float.a, W.float.p, list, { reach: 40, cast: false, move: 'transformed.y+=sin(uT*.5+iw.x)*1.3; transformed.x+=sin(uT*.31+iw.z)*1.1;' }); }
  if (W.lamps) { // Lampioni e la loro luce per terra.
    const list = []; for (let d = 14, i = 0; d < L - 8; d += 23, i++) { const s = i % 2 ? 1 : -1, p = track.at(d, s * (wall + 0.9)); if (D(p.x, p.z) > wall - 1) list.push({ x: p.x, z: p.z, r: p.h, s: 1.35, d }); } want('notte', 'Lampione', list, { reach: 55 });
    const spot = face(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, 'rgba(255,196,110,.85)'); g.addColorStop(0.35, 'rgba(255,176,90,.4)'); g.addColorStop(1, 'rgba(255,160,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }), m = new THREE.MeshBasicMaterial({ map: spot, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.42 });
    scatter(new THREE.PlaneGeometry(21, 21).rotateX(-Math.PI / 2), m, list.map((o) => { const [rx, rz] = track.flat ? [0, 0] : track.lean(Math.round(o.d / track.step) % track.N, o.r); return { x: o.x, z: o.z, y: track.flat ? 0.075 : 0.16, r: track.flat ? 0 : o.r, rx, rz }; }), { cell: 1e4, cast: false });
  }

  yield;
  // ---------------------------------------------------------------- erba alta, fiori, foglie cadute
  if (W.tufts) {
    const T = W.tufts, blades = [], up = []; { const r = seeded(12); for (let b = 0; b < 6; b++) { const a = r() * 6.28, ox = Math.cos(a) * r() * 0.3, oz = Math.sin(a) * r() * 0.3, h = 0.65 + r() * 0.45, w = 0.045, lx = Math.cos(a) * 0.22, lz = Math.sin(a) * 0.22, px = -Math.sin(a) * w, pz = Math.cos(a) * w; blades.push(ox - px, 0, oz - pz, ox + px, 0, oz + pz, ox + lx, h, oz + lz, ox + px, 0, oz + pz, ox - px, 0, oz - pz, ox + lx, h, oz + lz); for (let v = 0; v < 6; v++) up.push(0, 1, 0); } }
    const tuft = new THREE.BufferGeometry(); tuft.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3)); tuft.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); tint(tuft, (q, c) => c.set(q.y > 0.1 ? '#ffffff' : '#a9c98a'));
    const bladeM = hook(new THREE.MeshLambertMaterial({ vertexColors: true }), { move: WIND('.13') + (W.f1 ? PARTED : ''), key: `fili${W.f1 ? '-f1' : ''}` }), tufts = [], daisies = [];
    for (let i = 0, n = T.n ?? 26000; i < n; i++) { const out = i % 5 < 2, lat = out ? wall + 0.5 + rnd() * 9 : half + 1.7 + rnd() * (wall - half - 2.2), td = rnd() * L, ts = rnd() > 0.5 ? 1 : -1, p = track.at(td, lat * ts); if ((W.f1 && !track.moto && !out && ts === track.box && nellaCorsia(track, td)) || (hills?.onBridge(td) && !out) || track.inCut(p.x, p.z) || (out && (D(p.x, p.z) < wall || P(p.x, p.z) > -0.1))) continue; tufts.push({ x: p.x, z: p.z, r: rnd() * 6, s: out ? 0.65 + rnd() * 0.6 : 0.34 + rnd() * 0.24, c: T.c[i & 3] }); if (T.flowers && i % 15 === 0) daisies.push({ x: p.x + 0.3, z: p.z, r: rnd() * 6, s: out ? 1.35 : 0.8 + rnd() * 0.35, c: T.flowers[(i >> 4) & 3] }); }
    scatter(tuft, bladeM, tufts, { cell: 34, cast: false, reach: 95 });
    if (daisies.length) scatter(posy(), petals(), daisies, { cell: 34, cast: false, reach: 85 });
  }
  yield;
  if (W.litter) { // Foglie e petali a terra, anche sulla strada.
    const { n, c, s } = W.litter, leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, 0.12, 0.8, 0, 0, -0.9, 0.5, 0, 0, 0, 0, -0.9, 0, 0.12, 0.8], 3)); leaf.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
    const list = []; for (let i = 0; i < n; i++) { const q = rnd(), lat = (q < 0.35 ? rnd() * half : half + 1 + rnd() * 13) * (rnd() > 0.5 ? 1 : -1), p = track.at(rnd() * L, lat); if (Math.abs(lat) > wall && (D(p.x, p.z) < wall || P(p.x, p.z) > -0.1)) continue; list.push({ x: p.x, z: p.z, y: 0.05, r: rnd() * 6, s: s * (1.3 + rnd()), c: pick(c) }); }
    scatter(leaf, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), list, { cell: 34, cast: false, reach: 70 });
  }

  yield;
  // ---------------------------------------------------------------- orizzonte
  const shade = (lo, hi, y0, y1) => (q, c) => { const t = CLIP((q.y - y0) / (y1 - y0)); c.set(lo).lerp(new THREE.Color(hi), t * t * 0.6 + t * 0.4); }, dome = (seed, low) => { const g = new THREE.SphereGeometry(1, 30, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.1 * Math.sin(x * 4 + seed) * Math.cos(z * 3.3 + seed) + 0.03 * Math.sin(x * 11 + z * 9); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return tint(g, shade(low, '#ffffff', 0, 0.9)); }, hillM = std('#ffffff', { vertexColors: true, roughness: 1 });
  const far = reach / 2 + 190, h0 = track.at(0).h, big = W.horizon;
  yield;
  for (const R of W.rings) {
    const list = []; for (let i = 0; i < R.n; i++) { const a = (i / R.n) * 6.283 + (R.dome === 5 ? 0.1 : 0), q = far + R.far[0] + rnd() * R.far[1]; list.push({ x: cx + Math.cos(a) * q, z: cz + Math.sin(a) * q, y: R.y, s: R.s[0] + rnd() * R.s[1], sy: R.sy[0] + rnd() * R.sy[1], r: rnd() * 6, c: R.c ? R.c[i % R.c.length] : null }); }
    const free = big ? list.filter((o) => { const q = Math.atan2(o.x - cx, o.z - cz) - h0 - big.dir; return Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) > 0.42 || Math.hypot(o.x - cx, o.z - cz) < far + big.far - 90; }) : list;
    if (R.p) want(own, R.p, free, { reach: 400, cast: false }); else scatter(dome(R.dome, R.low), hillM, free, { cell: 800, cast: false });
    // Boschetti sulle colline: solo modelli leggeri, ma danno la misura della distanza.
    if (R.trees) { const woods = [[], []]; for (const h of free) for (let j = 0; j < 9; j++) { const a = Math.atan2(cz - h.z, cx - h.x) + (rnd() - 0.5) * 2.4, q = 0.35 + rnd() * 0.42, y = h.y + h.sy * Math.sqrt(1 - q * q) * 0.97; woods[(h.r * 10 | 0) % 2].push({ x: h.x + Math.cos(a) * q * h.s, z: h.z + Math.sin(a) * q * h.s, y: y - 1.2, s: 1 + rnd() * 0.7, r: rnd() * 6, c: pick(R.tc) }); } R.trees.forEach((p, i) => want(['Quercia', 'Pioppo', 'Pino'].includes(p) ? 'natura' : p === 'Palma' ? 'spiaggia' : own, p, woods[1 - i], { reach: 1, cast: false, wind: true })); }
  }
  if (big) want(own, big.p, [{ x: cx + Math.sin(h0 + big.dir) * (far + big.far), z: cz + Math.cos(h0 + big.dir) * (far + big.far), y: -8, s: big.s, r: 1 }], { reach: 1e5, cast: false, clear: !!big.clear });
  if (W.clouds) { const puffs = []; for (let i = 0; i < W.clouds.n; i++) { const a = (i / W.clouds.n) * 6.283 + rnd() * 0.2, q = 330 + rnd() * 330; puffs.push({ x: cx + Math.cos(a) * q, z: cz + Math.sin(a) * q, y: 74 + rnd() * 95, s: 0.75 + rnd(), r: -a + 1.57 + (rnd() - 0.5) * 0.6, c: W.clouds.c ? pick(W.clouds.c) : null }); } want('natura', 'Nuvola', puffs, { sky: true }); }

  yield;
  // ---------------------------------------------------------------- partenza, tribune, tifosi, bandiere, mongolfiere
  const p0 = track.at(0), start = new THREE.Group(), gold = std(W.gate.ball, { roughness: 0.35 }), red = std(W.gate.trim, { roughness: 0.4 }), chalk = std(W.gate.post, { roughness: 0.5 }), slate = std(W.gate.beam, { roughness: 0.5 });
  const checker = std('#ffffff', { roughness: 0.6, map: face(512, 128, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#1b1d23' : '#fbf8f0'; x.fillRect(i * 32, j * 32, 32, 32); } }) });
  const line = put(new THREE.PlaneGeometry(half * 2 - 0.9, 4.5).rotateX(-Math.PI / 2), checker, 0, 0.05, 0); line.receiveShadow = true;
  const signT = face(2048, 340, (x) => { x.fillStyle = '#ffd21f'; x.fillRect(0, 0, 2048, 340); for (const q of [0, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) { x.fillStyle = '#16181d'; x.fillRect(q ? 2005.5 - i * 42.5 : i * 42.5, j * 42.5, 42.5, 42.5); } x.font = "212px 'Folle', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 30; x.lineJoin = 'round'; x.strokeStyle = '#16181d'; { const q = 24.5 / (half * 2 + 6.5); x.setTransform(q, 0, 0, 1, 1024 * (1 - q), 0); } x.strokeText('FORMULA FOLLE', 1024, 182); x.fillStyle = '#ffffff'; x.fillText('FORMULA FOLLE', 1024, 182); }), sign = std('#ffffff', { roughness: 0.35, map: signT, ...(W.night ? { emissive: '#ffffff', emissiveMap: signT, emissiveIntensity: 0.7 } : {}) });
  const width = half * 2 + 7, fixed = new THREE.Group(), bulb = std('#fff2c4', { emissive: '#ffe08a', emissiveIntensity: 2.4 });
  fixed.add(put(new RoundedBoxGeometry(width, 3.7, 1.1, 4, 0.3), slate, 0, 8.7, 0), put(new RoundedBoxGeometry(width + 0.5, 0.4, 1.4, 3, 0.18), red, 0, 10.6, 0), put(new RoundedBoxGeometry(width + 0.5, 0.4, 1.4, 3, 0.18), red, 0, 6.8, 0));
  for (const s of [1, -1]) { fixed.add(put(new THREE.PlaneGeometry(width - 0.5, 3.25), sign, 0, 8.7, 0.56 * s, [0, s > 0 ? 0 : Math.PI, 0])); for (const q of [-1, 1]) fixed.add(put(new THREE.CylinderGeometry(0.34, 0.34, 11, 18), chalk, s * (half + 2.6), 5.5, 0.85 * q), put(new THREE.SphereGeometry(0.5, 18, 14), gold, s * (half + 2.6), 11.2, 0.85 * q)); fixed.add(put(new RoundedBoxGeometry(1.7, 1, 3, 4, 0.2), red, s * (half + 2.6), 0.5, 0)); for (let y = 2; y < 6.5; y += 1.4) fixed.add(put(new THREE.CylinderGeometry(0.09, 0.09, 1.9, 8), slate, s * (half + 2.6), y, 0, [Math.PI / 4, 0, 0])); }
  for (let i = 0; i < 15; i++) for (const s of [1, -1]) fixed.add(put(new THREE.SphereGeometry(0.16, 10, 8), bulb, (i / 14 - 0.5) * width, 6.8, 0.74 * s));
  start.position.set(p0.x, 0, p0.z); start.rotation.y = p0.h; if (!A) { start.add(line, W.f1 ? formulaGate(track, W) : bake(fixed)); group.add(start); }

  // Cartelloni sotto le tribune: un materiale solo, il pezzo d'immagine è scritto nelle coordinate.
  const adPlain = std('#ffffff', { map: adT, roughness: 0.4 }), adBoard = (i) => { const b = new THREE.BoxGeometry(4.2, 0.95, 0.06), uv = b.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setXY(n, (uv.getX(n) + i) / 4, uv.getY(n) * 0.8 + 0.2); return b; };
  for (const m of [adPlain, sign, bulb]) m.userData.shadeless = true;
  yield;
  const fans = formula ?? [], roofT = std('#ffffff', { side: THREE.DoubleSide, roughness: 0.6, map: face(512, 16, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = W.tent[(i + 1) % 2]; x.fillRect(i * 32, 0, 32, 16); } }) });
  hook(roofT, { head: LIGHT, uniforms: lamp, late: CLOTH, key: 'tendone' });
  // Tribune di legno con il tendone a strisce, come a una fiera di paese.
  const grain = layers(256, [[3, 0.3], [90, 0.5]], 77), plank = (hex, hex2) => { const a = rgb(hex), b = rgb(hex2); return std('#ffffff', { roughness: 0.85, map: colorMap(256, (x, y) => { const row = Math.floor(y / 32), g = grain[((y * 5) % 256) * 256 + ((x >> 3) + row * 37) % 256], c = mix(a, b, CLIP(0.5 + g + ((row * 7) % 5 - 2) * 0.11)); return y % 32 < 2 ? c.map((v) => v * 0.45) : c; }) }); };
  yield;
  const oakW = plank('#a8693a', '#cf9257'), seatW = plank('#c98a4e', '#ecb87a'), canvas = (geo, bend) => { const g = geo, q = g.attributes.position; for (let i = 0; i < q.count; i++) bend(q, i); g.computeVertexNormals(); return g; };
  yield;
  for (const q of stands) {
    const g = new THREE.Group(), B = 40, parts = new THREE.Group(); g.position.set(q.x, 0, q.z); g.rotation.y = q.h + (q.s > 0 ? Math.PI / 2 : -Math.PI / 2); g.updateMatrixWorld(); // davanti = verso la pista
    for (let i = 0; i < 6; i++) { const h = 0.9 * (i + 1) + 0.6, z = 4.3 - i * 1.7; parts.add(put(new THREE.BoxGeometry(B, h, 1.7), oakW, 0, h / 2, z), put(new RoundedBoxGeometry(B + 0.3, 0.18, 0.85, 2, 0.06), seatW, 0, h + 0.08, z + 0.35));
      for (let f = 0; f < 33; f++) if (rnd() > 0.12) { const v = new THREE.Vector3((f / 32 - 0.5) * (B - 1.5) + (rnd() - 0.5) * 0.4, h + 0.14, z + 0.2).applyMatrix4(g.matrixWorld); fans.push({ x: v.x, y: v.y, z: v.z, r: g.rotation.y + (rnd() - 0.5) * 0.8, s: 0.95 + rnd() * 0.3, c: pick(['#ff5a4a', '#ffd21f', '#3d8bff', '#4cc46a', '#ff8fc0', '#ffffff', '#ff8f2a']) }); } }
    const arch = (z) => 11 + Math.cos((z / 6.6) * 1.35) * 1.9, top = canvas(new THREE.PlaneGeometry(B + 3, 13.2, 32, 8).rotateX(-Math.PI / 2), (p, i) => p.setY(i, arch(p.getZ(i)) - 0.22 * Math.sin(((p.getX(i) / (B + 3) + 0.5) * 8 % 1) * Math.PI)));
    parts.add(put(top, roofT, 0, 0, -0.6)); for (const z of [6.6, -6.6]) parts.add(put(canvas(new THREE.PlaneGeometry(B + 3, 1.1, 128, 1), (p, i) => { if (p.getY(i) < 0) p.setY(i, 0.1 - 0.62 * Math.abs(Math.sin((p.getX(i) / (B + 3) + 0.5) * 16 * Math.PI))); }), roofT, 0, arch(6.6) - 0.35, -0.6 + z));
    for (let i = 0; i < 5; i++) for (const z of [5.7, -6.7]) parts.add(put(new THREE.CylinderGeometry(0.17, 0.17, 11.6, 10), chalk, (i / 4 - 0.5) * B, 5.8, z), put(new THREE.SphereGeometry(0.3, 10, 8), W.night ? bulb : gold, (i / 4 - 0.5) * B, 11.7, z));
    parts.add(put(new RoundedBoxGeometry(B + 0.4, 0.2, 0.35, 2, 0.08), seatW, 0, 1.55, 5.45), put(new THREE.BoxGeometry(B, 1.15, 0.16), oakW, 0, 0.7, 5.35)); for (let i = 0; i < 9; i++) parts.add(put(adBoard(i % 4), adPlain, (i - 4) * 4.4, 0.78, 5.46));
    g.add(bake(parts)); group.add(g);
  }
  const CHEER = 'float up=step(fract(iw.x*7.3+iw.z*3.7),.35+.65*uJoy); transformed.y += abs(sin(uT*(5.+3.*uJoy)+iw.x*3.1*(1.-.6*uJoy)+iw.z*2.3*(1.-.6*uJoy)))*(.32+.55*uJoy)*up; transformed.x += sin(uT*3.+iw.z*5.)*(.06+.1*uJoy)*transformed.y;';
  want('folla', 'Gomme', tyres, { reach: 34, max: 420 }); ['Orsetto', 'Coniglietto', 'Micio'].forEach((name, i) => want('folla', name, fans.filter((_, j) => j % 3 === i), { reach: 40, max: 260, cast: false, move: CHEER }));

  // Tutto ciò che si ripete arriva dai modelli di Blender, appena caricati. Un materiale per atlante e per movimento.
  let gone = false; const puffs = [], skins = new Map(), skinOf = (a, m, o) => {
    if (o.sky) { const q = new THREE.MeshLambertMaterial({ map: m.skin.map, emissive: W.clouds.emissive, emissiveIntensity: 0.62, fog: false }); puffs.push(q); return q; }
    const move = o.move ?? (o.wind ? WIND('.011') : ''), key = `${a}|${move}|${!!o.wind}|${!!o.clear}`; if (!skins.has(key)) skins.set(key, hook(new THREE.MeshStandardMaterial({ ...m.skin, fog: !o.clear, envMapIntensity: a === 'natura' ? 0.8 : 1, side: move && a !== 'folla' ? THREE.DoubleSide : THREE.FrontSide }), { move, color: `${a === 'natura' ? 'diffuseColor.rgb*=1.+.55*texture2D(roughnessMap,vRoughnessMapUv).r;' : ''}${T0.ember && a === own ? 'diffuseColor.rgb*=mix(vec3(1.),vec3(.8,.6,.5),smoothstep(.02,.14,diffuseColor.r-diffuseColor.g));' : ''}${LUME(W.glow)}`, head: LIGHT, uniforms: lamp, late: EDGE('lRim') + (o.wind ? LEAVES : ''), haze: HAZE, key: `arredo-${a === 'natura'}-${W.glow}-${move}-${!!o.wind}-${!!T0.ember && a === own}`, mask: true })); if (T0.relief && a === own) skins.get(key).normalScale = m.skin.normalScale.clone().multiplyScalar(T0.relief); return skins.get(key);
  };
  const place = (a, m) => { if (!m || gone) return; for (const j of jobs) if (j.a === a) { const g = m.parts[j.p]; if (!g) { console.warn('Manca il modello', a, j.p); continue; }
    if (j.o.spin) { const q = j.list[0], o = lighten(put(g, m.plain, 0, 0, 0), 120), hub = new THREE.Group(); hub.position.set(q.x, hills ? q.y : 0, q.z); hub.rotation.y = q.r; o.position.set(0, j.o.spin.y * q.s, j.o.spin.z * q.s); o.scale.setScalar(q.s); o.castShadow = true; hub.add(o); group.add(hub); beats.push((t) => { o.rotation.z = t * 0.5; }); continue; }
    crowd.add(g, skinOf(a, m, j.o), j.list, j.o.sky ? { reach: 1e5, cast: false } : j.o); } };
  const arrived = Promise.all(atlasesOf(track).map((a) => load(a).then((m) => place(a, m))));

  const cloth = hook(std('#ffffff', { side: THREE.DoubleSide, roughness: 0.7 }), { head: LIGHT, uniforms: lamp, late: CLOTH, move: 'transformed.z += sin(uT*6.+transformed.x*2.6+iw.z)*.16*transformed.x;', key: 'bandiere' }), flags = [], masts = [];
  if (A) rim(11, 3.2).filter((p) => Math.abs(p.x) > A.G + 3 || Math.abs(p.z) < A.L).forEach((p, i) => { masts.push({ x: p.x, z: p.z, y: 3.6 }); flags.push({ x: p.x, z: p.z, y: 6.5, r: 0.6, c: W.flags[i % 4] }); });
  else for (let d = -48, i = 0; d < 95; d += 11, i++) for (const s of [1, -1]) { const p = track.at(d, s * (wall + 2.2)); masts.push({ x: p.x, z: p.z, y: 3.6 }); flags.push({ x: p.x, z: p.z, y: 6.5, r: 0.6, c: W.flags[i % 4] }); }
  scatter(new THREE.PlaneGeometry(2.6, 1.3, 10, 1).translate(1.3, 0, 0), cloth, flags); scatter(new THREE.CylinderGeometry(0.07, 0.09, 7.4, 8), chalk, masts);
  (W.balloons ? [[-58, 40, -22], [62, 62, 108], [-218, 55, 78], [22, 48, -242], [202, 70, -42]] : []).forEach(([x, y, z], i) => {
    const c = W.balloons[i], g = new THREE.Group(), pr = [[0.02, -9.4], [1.6, -8.4], [4.4, -4.6], [6.6, 0.4], [6.9, 3], [5.6, 6], [3, 7.9], [0.02, 8.6]].map(([r, h]) => new THREE.Vector2(r, h)), skin = tint(new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(22), 32), (q, k) => k.set(Math.floor(((Math.atan2(q.z, q.x) + 3.1416) / 6.2832) * 16 + 0.001) % 2 ? c : '#fff6e2'));
    const all = new THREE.Group(); all.add(put(skin, std('#ffffff', { vertexColors: true, roughness: 0.55 })), put(new RoundedBoxGeometry(2, 1.5, 2, 3, 0.25), std('#a8703a'), 0, -12.2, 0)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) all.add(put(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 5), slate, a * 0.9, -10.1, b * 0.9)); g.add(bake(all)); g.traverse((o) => { o.castShadow = false; }); g.position.set(cx + x, y, cz + z); group.add(g);
    beats.push((t) => { g.position.y = y + Math.sin(t * 0.35 + i * 2) * 2.5; g.rotation.y = t * 0.05 + i; });
  });

  yield;
  for (const b of track.bridges) if (b.over) buildFlyover(group, track, b, { loft, raw: hills.raw, clear: land2.low.dist, low: wall }); else buildBridge(group, track, b, { loft, plank, raw: hills.raw, gate: W.gate, bulb });

  yield;
  // ---------------------------------------------------------------- scorciatoie: sentiero battuto, gomme ai lati, un cartello verde all'ingresso
  for (const c of track.cuts) {
    const at = (s, n) => ({ x: c.x + c.fx * s - c.fz * n, z: c.z + c.fz * s + c.fx * n }), high = (s, n) => { const p = at(s, n); return ground(p.x, p.z); }, pos = [], uv = [], ix = [], m = Math.ceil(c.len / 2), w = CUT.half + 0.5;
    for (let i = 0; i <= m; i++) for (const n of [-w, 0, w]) { const p = at((i / m) * c.len, n); pos.push(p.x, 0.05 + (hills ? high((i / m) * c.len, n) : 0), p.z); uv.push(n / w / 2 + 0.5, (i / m) * c.len / 8); if (i < m && n < w) { const k = i * 3 + (n < 0 ? 0 : 1); ix.push(k, k + 3, k + 1, k + 1, k + 3, k + 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix);
    const trail = hook(std('#ffffff', { map: soil, normalMap: soilM.normalMap, roughness: 1, side: THREE.DoubleSide, transparent: true, depthWrite: false }), { head: LIGHT, uniforms: lamp, haze: HAZE, color: 'float q=abs(vMapUv.x-.5)*2.,rag=n2(vW.xz*1.4)*.35; float rut=smoothstep(.16,.04,abs(q-.3)); diffuseColor.rgb*=mix(1.12,.72,rut)*(.9+.25*n2(vW.xz*.8)); diffuseColor.a*=smoothstep(1.1,.7,q+rag);', key: 'sentiero' }), o = new THREE.Mesh(g, trail); o.receiveShadow = true; o.renderOrder = -1; group.add(o);
    if (hills) { // le sponde del sentiero: prima in piano, poi giù fin dentro il terreno
      const pos = [], uv = [], ix = [], rows = [[-13, -5], [-6.4, -0.5], [-4.6, 0], [4.6, 0], [6.4, -0.5], [13, -5]], m = Math.ceil(c.len / 2.5);
      for (let i = 0; i <= m; i++) rows.forEach(([n, y], j) => { const s = (i / m) * c.len, p = at(s, n), y0 = high(s, Math.max(-4.6, Math.min(4.6, n))); pos.push(p.x, y0 + y + 0.01, p.z); uv.push(j / 5, s / 9); if (i < m && j < 5) { const k = i * 6 + j; ix.push(k, k + 6, k + 1, k + 1, k + 6, k + 7); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(8) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); g.computeVertexNormals(); }
      const o = new THREE.Mesh(g, verge); o.receiveShadow = true; group.add(o);
    }
    for (let s = 0; s <= c.len; s += 1.9) for (const q of [-1, 1]) { const p = at(s, q * (w + 0.5 + 2.6 * Math.max(0, (14 - s) / 14))); if (D(p.x, p.z) > half + 3.2) tyres.push({ x: p.x, z: p.z, r: rnd() * 6, s: 0.72, c: W.tyres[Math.floor(s / 8) % 2] }); }
    const arrow = face(256, 256, (x) => { x.fillStyle = '#2fae5a'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#fff6e2'; x.lineWidth = 16; x.strokeRect(12, 12, 232, 232); x.fillStyle = '#fff6e2'; x.beginPath(); x.moveTo(128, 40); x.lineTo(212, 128); x.lineTo(158, 128); x.lineTo(158, 214); x.lineTo(98, 214); x.lineTo(98, 128); x.lineTo(44, 128); x.closePath(); x.fill(); }), gate = at(9, 0), h = c.h + Math.PI;
    const posts = [-1, 1].map((q) => ({ ...at(9, q * (w + 0.7)), y: 2.2 })); scatter(new THREE.CylinderGeometry(0.16, 0.2, 4.6, 8), chalk, posts); scatter(new RoundedBoxGeometry(w * 2 + 2.6, 1.5, 0.3, 3, 0.12), std('#2fae5a', { roughness: 0.5 }), [{ ...gate, y: 4.9, r: h }]);
    scatter(new THREE.PlaneGeometry(1.35, 1.35).translate(0, 0, 0.17), std('#ffffff', { map: arrow, roughness: 0.5, emissive: '#ffffff', emissiveMap: arrow, emissiveIntensity: W.night ? 0.7 : 0.2 }), [-1, 0, 1].map((q) => ({ ...at(9, q * 2.6), y: 4.9, r: h })), { cast: false });
  }
  yield;

  // ---------------------------------------------------------------- frecce, strisce turbo, rampe
  const tight = Math.max(0.011, 0.7 * Math.max(...track.curv.map(Math.abs))), bends = [[], []];
  for (let d = A || W.f1 ? L : 0; d < L; d += 11) { const c = track.curv[Math.floor(d / track.step) % track.N]; if (Math.abs(c) < tight) continue; const p = track.at(d, -Math.sign(c) * (wall + 1.7)); bends[c > 0 ? 1 : 0].push({ x: p.x, z: p.z, y: 2.7, r: p.h + Math.PI + Math.sign(c) * 0.45 }); }
  bends.forEach((list, right) => { if (!list.length) return; const tex = face(256, 256, (x) => { x.fillStyle = '#ffd21f'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#16181d'; x.lineWidth = 14; x.strokeRect(10, 10, 236, 236); x.lineWidth = 46; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); const a = right ? 92 : 164, b = right ? 172 : 84; x.moveTo(a, 58); x.lineTo(b, 128); x.lineTo(a, 198); x.stroke(); });
    scatter(new RoundedBoxGeometry(3.6, 2.9, 0.24, 3, 0.1), slate, list); scatter(new THREE.PlaneGeometry(3.4, 2.7).translate(0, 0, 0.13), std('#ffffff', { map: tex, roughness: 0.4, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: W.night ? 0.8 : 0.25 }), list, { cast: false }); scatter(new THREE.CylinderGeometry(0.13, 0.13, 2.6, 8).translate(0, -2.2, 0), slate, list); });
  const arrows = () => hook2(std('#e8641a', { roughness: 0.65, emissive: '#ffffff' }), W.night ? 1 : 0.55), lay = (d, lat, o) => { const p = track.at(d, lat), g = new THREE.Group(); g.position.set(p.x, p.y, p.z); const [lx, lz] = track.flat ? [0, 0] : track.lean(Math.round(d / track.step) % track.N, p.h); g.rotation.set(lx, p.h, lz, 'YXZ'); g.add(...o); for (const m of o) m.receiveShadow = true; group.add(g); };
  const flat = new THREE.PlaneGeometry(4.8, 5.4).rotateX(-Math.PI / 2).rotateY(Math.PI);
  for (const p of track.pads) lay(p.d, p.lat, [put(new RoundedBoxGeometry(5.1, 0.12, 5.7, 3, 0.05), slate, 0, 0.03, 0), put(flat, arrows(), 0, 0.1, 0)]);
  for (const c of track.cuts) for (const f of c.pads) { const s = c.len * f, g = new THREE.Group(); g.position.set(c.x + c.fx * s, hills ? ground(c.x + c.fx * s, c.z + c.fz * s) : 0, c.z + c.fz * s); g.rotation.set(hills ? track.lean(track.find(g.position.x, g.position.z), c.h, g.position.x, g.position.z)[0] : 0, c.h, 0, 'YXZ'); const o = [put(new RoundedBoxGeometry(CUT.padWide * 2 + 0.3, 0.12, 5.7, 3, 0.05), slate, 0, 0.05, 0), put(new THREE.PlaneGeometry(CUT.padWide * 2, 5.4).rotateX(-Math.PI / 2).rotateY(Math.PI), arrows(), 0, 0.12, 0)]; for (const m of o) m.receiveShadow = true; g.add(...o); group.add(g); }
  for (const r of track.ramps) {
    const wedge = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(RAMP.len, 0), new THREE.Vector2(RAMP.len, RAMP.h)]), { depth: r.w, bevelEnabled: false }).translate(0, 0, -r.w / 2).rotateY(-Math.PI / 2);
    const slope = Math.hypot(RAMP.len, RAMP.h), top = put(new THREE.PlaneGeometry(r.w - 0.7, slope).rotateX(-Math.PI / 2).rotateY(Math.PI), arrows(), 0, RAMP.h / 2 + 0.04, RAMP.len / 2, [-Math.atan2(RAMP.h, RAMP.len), 0, 0]), w = put(wedge, std(W.gate.trim, { side: THREE.DoubleSide, roughness: 0.45 })); w.castShadow = true; lay(r.d, r.lat, [w, top]);
  }

  yield;
  // ---------------------------------------------------------------- aria: neve, petali, scintille, bolle
  const air = W.air ? AIR(W.air, W.night) : null; if (air) group.add(air.mesh);
  if (W.bubbles) { const list = Array.from({ length: W.bubbles }, () => { const p = track.at(rnd() * L, (rnd() > 0.5 ? 1 : -1) * (12 + rnd() * 50)); return { x: p.x, z: p.z, y: 3 + rnd() * 22, s: 0.5 + rnd() * rnd() * 2.6 }; }); scatter(new THREE.SphereGeometry(1, 20, 14), bubbleSkin(), list, { cell: 120, cast: false }); }

  return {
    group, crowd, W, sun: SUN, arrived, ground, lamp, puffs,
    tick(t, joy = 0) { CLOCK.value = t; JOY.value = joy; for (const f of beats) f(t); },
    /** Erba e fiori si disegnano solo vicino a chi guarda. `px`: quanti punti di schermo fa un metro a un metro. */
    around(view, cam, dark, on, px, lazy = false, half = 56) { for (const m of near) m.visible = on && m.boundingSphere.center.distanceTo(cam.position) < m.reach; crowd.aim(view, cam, dark, half, px, lazy); air?.look(cam.position, px); },
    /** Libera la memoria della scheda grafica; gli atlanti dei modelli restano per la prossima volta. */
    drop() { gone = true; const kept = new Set(); for (const a of atlasesOf(track)) load(a).then((m) => m && Object.values(m.skin).forEach((v) => kept.add(v))).catch(() => {}); Promise.resolve().then(() => group.traverse((o) => { if (!o.geometry) return; o.geometry.dispose(); o.dispose?.(); for (const m of [o.material].flat()) { for (const v of Object.values(m)) if (v?.isTexture && !v.userData.atlas) v.dispose(); m.dispose(); } })); wet?.dispose(); },
  };
}

/** Mazzetto di fiori: i petali prendono la tinta dell'oggetto, il resto tiene la sua. */
function posy() {
  const bunch = [], r = seeded(41), leaf = new THREE.Color('#5d9a3a'), white = new THREE.Color('#ffffff'), sunny = new THREE.Color('#ffcf2a'), paint = (g, c, own) => { g = g.toNonIndexed(); const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(new Float32Array(n).fill(own), 1)); g.deleteAttribute('uv'); return g; };
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + r(), d = i ? 0.16 + r() * 0.14 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.36 + r() * 0.22, disc = new THREE.CircleGeometry(0.15, 10), q = disc.attributes.position; for (let j = 1; j < q.count; j++) if (j % 2) q.setXYZ(j, q.getX(j) * 0.52, q.getY(j) * 0.52, -0.01); else q.setZ(j, 0.03);
    const tilt = (g) => g.rotateX(-Math.PI / 2 + 0.35).rotateY(a).translate(x, h, z); bunch.push(paint(tilt(disc), white, 0), paint(tilt(new THREE.ConeGeometry(0.052, 0.04, 6).rotateX(Math.PI / 2).translate(0, 0, 0.03)), sunny, 1), paint(new THREE.CylinderGeometry(0.012, 0.014, h, 3, 1, true).translate(x, h / 2, z), leaf, 1), paint(new THREE.ConeGeometry(0.05, 0.34, 3, 1, true).scale(1, 1, 0.3).rotateZ(0.7).rotateY(a + 1).translate(x + 0.06, 0.13, z), leaf, 1));
  }
  return mergeGeometries(bunch);
}
function petals() { const m = hook(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { move: WIND('.1'), key: 'fiori' }), wind = m.onBeforeCompile; m.onBeforeCompile = (q) => { wind(q); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float own;').replace('#include <color_vertex>', '#include <color_vertex>\n if (own > .5) vColor.rgb = color.rgb;'); }; return m; }
/** Bolle di sapone: arcobaleno sul bordo, quasi niente al centro. */
const bubbleSkin = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: CLOCK }, vertexShader: 'varying vec3 n,e,w; uniform float uT; void main(){ vec3 i=instanceMatrix[3].xyz; vec3 q=position; q.x*=1.+.04*sin(uT*2.+i.x); q.y*=1.-.04*sin(uT*2.+i.x); vec4 p=instanceMatrix*vec4(q,1.); p.x+=sin(uT*.4+i.z)*1.6; p.y+=sin(uT*.6+i.x)*1.5; w=p.xyz; vec4 v=viewMatrix*p; n=normalMatrix*normal; e=-v.xyz; gl_Position=projectionMatrix*v; }', fragmentShader: 'varying vec3 n,e,w; uniform float uT; void main(){ float f=1.-abs(dot(normalize(n),normalize(e))); vec3 r=.55+.45*cos(6.28*(f*1.4+w.y*.12+uT*.05+vec3(0.,.33,.67))); vec3 h=normalize(n+vec3(-.35,-.6,0.)); float s=smoothstep(.93,.985,dot(normalize(n),normalize(vec3(-.4,.55,.75)))); gl_FragColor=vec4(mix(vec3(1.),r,.75)+s*2.,.08+.62*f*f*f+s*.8); }' });

/** Frecce luminose che scorrono in avanti. */
function hook2(m, k) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = CLOCK; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vA=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vA; uniform float uT;').replace('#include <emissivemap_fragment>', 'float q=fract((vA.y+abs(vA.x-.5)*-.9)*3.-uT*1.6); float a=smoothstep(.45,.52,q)*smoothstep(1.,.93,q)*step(.09,vA.x)*step(vA.x,.91); totalEmissiveRadiance=mix(vec3(.16,.03,.0),vec3(1.5,.85,.08)*' + k.toFixed(2) + ',a);');
  };
  m.customProgramCacheKey = () => `turbo${k}`; return m;
}

/** Cielo di una ricetta: tre tinte, sole o luna, alone, stelle, aurora. */
export function makeSky() {
  const u = { s: { value: new THREE.Vector3(0, 1, 0) }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, h: { value: new THREE.Color() }, stars: { value: 0 }, moon: { value: 0 }, aurora: { value: 0 }, rays: { value: 0 }, disc: { value: 0 }, uT: CLOCK };
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform vec3 s,a,b,c,h; uniform float stars,moon,aurora,rays,disc,uT;
      float h3(vec3 q){ q=fract(q*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec3 d=normalize(p); float y=max(0.,d.y); vec3 k=mix(a,b,smoothstep(0.,.42,y)); k=mix(k,c,smoothstep(.35,1.,y)); float m=max(0.,dot(d,s));
        if(stars>0.){ vec3 q=d*150.,i=floor(q); float r=h3(i); k+=stars*step(.9955,r)*smoothstep(.42,0.,length(fract(q)-.5))*(1.6+1.2*sin(uT*(1.+r*3.)+r*900.))*smoothstep(.02,.25,y)*mix(vec3(1.,.9,.75),vec3(.75,.88,1.),fract(r*777.)); }
        if(aurora>0.){ float x=atan(d.x,d.z); for(int j=0;j<3;j++){ float f=float(j),e=.20+.08*f+.05*sin(x*3.+f*2.+uT*.12)+.03*sin(x*7.-uT*.2+f); float v=smoothstep(0.,.02,d.y-e)*exp(-max(0.,d.y-e)*(9.+f*3.)); v*=.55+.45*sin(x*38.+sin(x*9.+uT*.3)*4.+f*9.); v*=smoothstep(.1,.7,.5+.5*sin(x*1.7+f*1.9+uT*.05)); k+=aurora*v*mix(vec3(.12,1.,.55),vec3(.55,.25,1.),smoothstep(0.,.22,d.y-e))*.75; } }
        if(moon>0.){ float t=smoothstep(.9972,.9976,m); vec3 q=(d-s)*40.; float g=.82+.18*sin(q.x*5.+sin(q.y*4.))*cos(q.y*6.); k=mix(k,vec3(1.75,1.7,1.5)*g,t); k+=h*(pow(m,24.)*.16+pow(m,300.)*.35)*(1.-t); }
        else { vec3 r=normalize(cross(vec3(0.,1.,0.),s)),q=cross(s,r); float w=atan(dot(d,q),dot(d,r)),b=.5+.25*sin(w*9.+uT*.05)+.17*sin(w*17.-uT*.07+1.3)+.08*sin(w*31.+uT*.04); // grande sole velato e raggi che ne escono
          k+=h*(pow(m,5.)*.22+pow(m,40.)*.4+smoothstep(.45,.95,b)*pow(m,14.)*smoothstep(1.,.985,m)*.38*rays)+mix(vec3(1.,.93,.75),h,.4)*smoothstep(disc,disc+.0009,m)*5.; }
        gl_FragColor=vec4(k,1.); \n#include <colorspace_fragment>\n }`,
  }));
  m.set = (W) => { u.s.value.set(...W.sun).normalize(); u.a.value.set(W.sky.low); u.b.value.set(W.sky.mid); u.c.value.set(W.sky.high); u.h.value.set(W.sky.halo); u.stars.value = W.sky.stars ?? 0; u.moon.value = W.sky.moon ?? 0; u.aurora.value = W.sky.aurora ?? 0; u.rays.value = W.luce.rays ?? 0; u.disc.value = 1 - (W.luce.disc ?? 0.0012); return m; };
  return m;
}
