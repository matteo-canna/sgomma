// Attrezzi dei luoghi del pianeta Moto: prati in pendenza pieni di gente, tende e fumogeni, cipressi e filari, casolari, animali, uccelli.
// Come tutto il resto: le posizioni passano da `spot` (o da `track.at`), ogni cosa sta fuori dalle barriere, e alla fine diventa pochi disegni.

/** La macchia di colore di un fumogeno, morbida ai bordi. */
let soffio = null;
function sbuffo(T) {
  if (soffio) return soffio; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26) * 34, r = 26 - d * 0.32, g = x.createRadialGradient(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  return (soffio = new T.CanvasTexture(c));
}
/** Fumogeni: colonne di fumo colorato che salgono piano e si allargano. `list`: [x, z, colore] già nel gioco. */
export function fumogeni(k, list) {
  if (!list.length) return; const T = k.THREE, N = 13, g = new T.PlaneGeometry(1, 1), m = new T.MeshBasicMaterial({ map: sbuffo(T), transparent: true, depthWrite: false, opacity: 0.62, fog: true }), I = new T.InstancedMesh(g, m, list.length * N), o = new T.Object3D(), q = list.map(([x, z]) => k.ground(x, z));
  I.frustumCulled = false; I.renderOrder = 3; const seed = list.map((_, i) => i * 1.71), tinta = new T.Color(); list.forEach(([, , c], i) => { for (let j = 0; j < N; j++) I.setColorAt(i * N + j, tinta.set(c)); }); k.group.add(I);
  let occhio = null; I.onBeforeRender = (r, s, cam) => { occhio = cam.position; };
  k.beats.push((t) => list.forEach(([x, z], i) => { for (let j = 0; j < N; j++) { const f = (t * 0.085 + j / N + seed[i]) % 1, s = (1.2 + f * 8.5) * Math.min(1, f * 9) * (f > 0.8 ? (1 - f) * 5 : 1); o.position.set(x + f * 9 + Math.sin(f * 7 + seed[i]) * f * 2.4, q[i] + 0.8 + f * 9.5, z + f * 3.2 + Math.cos(f * 6 + j) * f * 1.6); if (occhio) o.rotation.set(0, Math.atan2(occhio.x - o.position.x, occhio.z - o.position.z), 0); o.rotateZ(j * 1.3 + f * 1.2); o.scale.setScalar(Math.max(0.001, s)); o.updateMatrix(); I.setMatrixAt(i * N + j, o.matrix); } I.instanceMatrix.needsUpdate = true; }));
}

/**
 * Un prato pieno di tifosi lungo la strada, da `da` ad `a` (frazioni di giro), dal lato `lato` (1 = destra). `file` quante file, `fitto` 0-1.
 * Gente seduta e in piedi, coperte, ombrelloni, tende, bandiere; restituisce i posti dei fumogeni.
 */
export function prato(k, sito, bandiera, { da, a, lato, file = 7, da_m = 6, fitto = 0.6, tende = 0.5, fumo = [], seme = 5, coperte = ['#d9513b', '#f0c43c', '#3e7fc0', '#efe9dc', '#5aa35f'] }) {
  const r = k.seeded(seme), { track, L, wall, fans, W } = k, f = k.place.f, fumi = [], s = lato * (track.flipped ? -1 : 1), libero = (x, z, m) => k.D(x, z) > wall + m && k.P(x, z) < -0.1 && !k.taken.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (q.r + 1) ** 2);
  for (let d = da * L; d < a * L; d += 1.18) for (let j = 0; j < file; j++) {
    if (r() > fitto * (1 - j / file * 0.45)) continue; const p = track.at(d + r() * 1.2, s * (wall + da_m + j * 1.9 + r() * 1.1)); if (!libero(p.x, p.z, da_m - 1)) continue; const giu = r() < 0.42; // chi sta seduto spunta meno dall'erba
    fans.push({ x: p.x, y: giu ? -0.28 : 0.02, z: p.z, r: k.toRoad(p.x, p.z) + (r() - 0.5) * 0.9, s: 0.8 + r() * 0.24, c: W.crowd[Math.floor(r() * W.crowd.length)] });
  }
  for (let d = da * L + 5; d < a * L - 4; d += 7.5 + r() * 9) {
    const q = track.at(d, s * (wall + da_m + 2 + r() * file * 1.5)), t = sito(q.x * f, q.z, 0.4, false, false); if (!t) continue; t.g.rotation.y = r() * 3; const c = coperte[Math.floor(r() * coperte.length)]; t.box(c, 0, 0.09, 0, 2.1, 0.08, 1.7); if (r() < 0.5) t.box('#c8442f', 0.7, 0.32, 0.3, 0.7, 0.45, 0.45); // coperta e frigorifero
    if (r() < 0.45) { t.trave('#d8d5ca', 0.045, [0.2, 0, -0.4], [0.2, 2.5, -0.4]); for (let i = 0; i < 6; i++) { const e = i / 6 * Math.PI * 2, b = t.box(i % 2 ? '#f4efe2' : c, 0.2 + Math.cos(e) * 0.72, 2.42, -0.4 + Math.sin(e) * 0.72, 1.5, 0.07, 1); b.rotation.set(0, -e, -0.34); } }
  }
  for (let d = da * L + 8; d < a * L - 6; d += 13 + r() * 15) {
    const q = track.at(d, s * (wall + da_m + file * 1.9 + 4 + r() * 9)); if (r() < tende) tenda(sito(q.x * f, q.z, 3, true), k, r); const b = track.at(d + 5, s * (wall + da_m + file * 1.9 + 1.5)), t = sito(b.x * f, b.z, 0.6, false, false); if (t && r() < 0.7) bandiera(t, 0, 0, 0, 5.5 + r() * 2.5);
  }
  for (const [u, c] of fumo) { const q = track.at((da + (a - da) * u) * L, s * (wall + da_m + 3)); if (libero(q.x, q.z, 2)) fumi.push([q.x, q.z, c]); }
  return fumi;
}
/** Una tenda da campeggio a due falde, col sopratetto, i paletti e i tiranti. */
function tenda(s, k, r) {
  if (!s) return; s.g.rotation.y = r() * Math.PI; const c = ['#d86a2c', '#3f7f6a', '#3b62a8', '#c9b23a', '#a83a3f', '#6d7f3c'][Math.floor(r() * 6)], n = 0.85 + r() * 0.5, b = s.box; s.g.scale.y = n;
  for (const e of [-1, 1]) { b(c, e * 0.78, 1.02, 0, 0.07, 2.45, 3.6).rotation.z = e * 0.68; b('#efe9da', e * 0.88, 1.16, 0, 0.05, 2.1, 2.9).rotation.z = e * 0.68; }
  b('#2f3a36', 0, 0.72, 1.62, 1.6, 1.3, 0.06); b('#efe9da', 0, 1.98, 0, 0.12, 0.08, 4); for (const e of [-1, 1]) s.trave('#d8d5ca', 0.02, [0, 1.95, e * 1.8], [0, 0, e * 3]);
}

/** Il disegno di un cipresso: una fiamma scura, fitta, con la luce da un lato. */
function cipressoSkin(k) {
  const r = k.seeded(411), T = k.THREE, map = k.face(256, 512, (x) => {
    x.fillStyle = '#4a3b2a'; x.fillRect(121, 430, 14, 82); const toni = ['#141f16', '#1b2a1b', '#243722', '#31482a', '#415c33', '#56713d', '#6f8a4a'];
    for (let i = 0; i < 15000; i++) { const t = r(), y = 8 + t * 470, larga = 78 * Math.sin(Math.min(1, t * 1.25 + 0.03) * Math.PI * 0.56) * (t > 0.86 ? 1 - (t - 0.86) * 3.4 : 1), a = (r() + r() - 1) * larga * 1.05, luce = 2.3 + a / larga * 1.9 + (0.5 - t) * 1.3 + r() * 1.7; x.fillStyle = toni[Math.max(0, Math.min(6, Math.floor(luce)))]; const h = 5 + r() * 13; x.fillRect(128 + a, y - h * 0.5, 1.6 + r() * 3.2, h); }
  }); return new T.MeshBasicMaterial({ map, alphaTest: 0.45, side: T.DoubleSide, color: '#eef0dc' });
}
/** Filari di cipressi: `filari` = [x, z, x2, z2, passo], `soli` = [x, z]; `alti` metri. */
export function cipressi(k, sito, { filari = [], soli = [], alti = 13, alberi = null, seme = 77 }) {
  const m = cipressoSkin(k), piano = new k.THREE.PlaneGeometry(), r = k.seeded(seme), uno = (x, z) => { const h = alti * (0.78 + r() * 0.42), s = sito(x, z, h * 0.13, true); if (!s) return; alberi?.push([s.g.position.x, z, h * 0.3, h]); const a = r() * 3; for (const e of [a, a + Math.PI / 2]) { const o = k.put(piano, m, 0, h * 0.485, 0); o.scale.set(h * 0.31, h, 1); o.rotation.y = e; s.g.add(o); } };
  for (const [x, z, u, v, passo = 7] of filari) { const n = Math.max(1, Math.round(Math.hypot(u - x, v - z) / passo)); for (let i = 0; i <= n; i++) uno(x + (u - x) * i / n, z + (v - z) * i / n); } for (const [x, z] of soli) uno(x, z);
}
/** Una vigna: file di pali e tralci. `x, z` il centro, `giro` il verso, `file` quante, `lunga` metri. */
export function vigna(k, sito, x, z, { file = 9, lunga = 46, passo = 3.4, giro = 0, foglia = ['#6f8a3a', '#82994a', '#5d7a34'] } = {}) {
  const r = k.seeded(Math.round(x * 3 + z)), c = Math.cos(giro), n = Math.sin(giro); for (let i = 0; i < file; i++) for (let j = 0; j < lunga / 4.6; j++) { const a = (i - (file - 1) / 2) * passo, b = (j - lunga / 9.2) * 4.6, s = sito(x + a * c + b * n, z - a * n + b * c, 1.6, false, false); if (!s) continue; s.g.rotation.y = giro * k.place.f; s.box(foglia[Math.floor(r() * 3)], 0, 1.05, 0, 0.62 + r() * 0.3, 0.95 + r() * 0.35, 4.4); s.box('#6a543c', 0, 0.8, 2.2, 0.12, 1.75, 0.12); }
}

/** Il triangolo di muro sotto a un tetto a due falde: largo `f`, alto `h`, nel piano della facciata di fianco. */
export function timpano(k, f, h, spesso = 0.24) { const T = k.THREE, t = new T.Shape(); t.moveTo(-f / 2, 0); t.lineTo(f / 2, 0); t.lineTo(0, h); t.closePath(); return new T.ExtrudeGeometry(t, { depth: spesso, bevelEnabled: false }).translate(0, 0, -spesso / 2).rotateY(Math.PI / 2); }
/** Un casolare di pietra e intonaco: corpo, ala più bassa, tetti di coppi a due falde, torretta, archi, persiane, camino. */
export function casolare(k, sito, x, z, { giro = 0, muro = '#dcb988', ala = '#cfa873', tetto = '#b1623f', torre = true, s: scala = 1 } = {}) {
  const s = sito(x, z, 13 * scala); if (!s) return null; s.libera(); s.g.rotation.y = giro * k.place.f; s.g.scale.multiplyScalar(scala); const b = s.box, tinte = {}, scuro = '#8d4a30', pietra = '#a08d74', persiana = '#4d6a45';
  /** Un corpo con tetto a due falde: centro, misure, colore. */
  const corpo = (c, u, w, larga, alta, fonda) => {
    b(c, u, alta / 2 - 1, w, larga, alta + 2, fonda); b(pietra, u, 0.1, w, larga + 0.3, 2.2, fonda + 0.3); const p = 0.42, l = fonda / 2 / Math.cos(p) + 0.7; for (const e of [-1, 1]) { b(tetto, u, alta + fonda / 4 * Math.tan(p) + 0.12, w + e * fonda / 4 * 1.04, larga + 1.1, 0.34, l).rotation.x = e * p; for (let i = 0; i < larga / 1.5; i++) b(scuro, u - larga / 2 + 0.75 + i * 1.5, alta + fonda / 4 * Math.tan(p) + 0.32, w + e * fonda / 4 * 1.04, 0.2, 0.1, l).rotation.x = e * p; } b(scuro, u, alta + fonda / 2 * Math.tan(p) + 0.24, w, larga + 1.1, 0.36, 0.5);
    const punta = timpano(k, fonda, fonda / 2 * Math.tan(p)), intonaco = (tinte[c] ??= k.std(c)); for (const e of [-1, 1]) s.g.add(k.put(punta, intonaco, u + e * (larga / 2 - 0.12), alta - 0.02, w));
  };
  const finestra = (u, y, w, fronte = 1) => { b('#2b2f33', u, y, w + 0.06 * fronte, 1, 1.5, 0.14); b('#e9dcc2', u, y - 0.86, w + 0.12 * fronte, 1.4, 0.16, 0.3); for (const e of [-1, 1]) b(persiana, u + e * 0.82, y, w + 0.14 * fronte, 0.56, 1.6, 0.1); };
  corpo(muro, 0, 0, 14, 8, 9); corpo(ala, 11, 1, 9, 5, 7.4);
  for (const u of [-4.8, -1.6, 1.6, 4.8]) for (const y of [2.6, 6.2]) if (!(y < 3 && Math.abs(u) < 2)) finestra(u, y, 4.5); for (const u of [-4.8, 0, 4.8]) finestra(u, 6, -4.5, -1);
  for (const u of [8.8, 11, 13.2]) { b('#3a2f28', u, 1.7, 4.72, 1.6, 3.4, 0.12); s.disco('#3a2f28', u, 3.4, 4.72, 0.8, 0.12, 0.8).rotation.x = Math.PI / 2; b(pietra, u + 1.1, 1.7, 4.86, 0.5, 3.8, 0.5); } b('#5b3b28', 0, 1.4, 4.56, 1.7, 2.9, 0.16); b(pietra, 0, 3, 4.62, 2.3, 0.4, 0.3);
  if (torre) { b(muro, -4.4, 6, -0.6, 4.6, 12, 4.6); for (const e of [-1, 1]) { b('#3a2f28', -4.4 + e * 0.8, 10.3, 1.74, 0.8, 1.3, 0.12); b('#3a2f28', -4.4, 10.3, -0.6 + e * 0.8, 4.72, 1.3, 0.8); } const c = new k.THREE.ConeGeometry(3.75, 1.9, 4).rotateY(Math.PI / 4), o = k.put(c, k.std(tetto, { roughness: 0.9 }), -4.4, 12.95, -0.6); s.g.add(o); b(scuro, -4.4, 12.05, -0.6, 5.3, 0.24, 5.3); }
  b(muro, 4, 10.6, 1.2, 0.9, 2.4, 0.9); b(scuro, 4, 11.9, 1.2, 1.2, 0.2, 1.2); b('#b7a487', 2, 0.06, 8, 18, 0.12, 6); // camino e aia
  for (const u of [-6, 7.2]) { s.disco('#b5653f', u, 0.6, 6.2, 0.5, 1, 0.5); const o = k.put(new k.THREE.IcosahedronGeometry(0.75, 1), k.std('#4f7a35', { roughness: 1 }), u, 1.6, 6.2); s.g.add(o); } return s;
}

/** Uccelli che girano in cerchio e battono le ali. `list`: [x, z, quota, raggio, quanti]; `c` il colore. */
export function uccelli(k, list, { c = '#f4f5f2', ala = 1.1 } = {}) {
  const T = k.THREE, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.42, 0, 0, -0.34, ala, 0.02, -0.12, 0, 0, 0.42, -ala, 0.02, -0.12, 0, 0, -0.34, 0.13, 0, 0.1, -0.13, 0, 0.1, 0, 0.05, -0.7], 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Array(9).fill([0, 1, 0]).flat(), 3));
  const n = list.reduce((a, q) => a + q[4], 0), tempo = { value: 0 }, m = new T.MeshLambertMaterial({ color: c, side: T.DoubleSide, emissive: c, emissiveIntensity: 0.25 }); m.onBeforeCompile = (s) => { s.uniforms.tempo = tempo; s.vertexShader = `uniform float tempo;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += abs(position.x)*sin(tempo*7.+instanceMatrix[3].x*.7+float(gl_InstanceID)*1.9)*.55*smoothstep(-.3,.6,sin(tempo*.6+float(gl_InstanceID)*1.3));'); };
  const I = new T.InstancedMesh(g, m, n), o = new T.Object3D(); I.frustumCulled = false; k.group.add(I); k.beats.push((t) => { tempo.value = t; let j = 0; for (const [x, z, y, R, q] of list) for (let i = 0; i < q; i++, j++) { const v = 0.16 + (i % 5) * 0.022, a = t * v * (i % 2 ? 1 : -1) + i * 2.399, e = R * (0.45 + 0.55 * ((i * 0.618) % 1)); o.position.set(x + Math.cos(a) * e, y + Math.sin(t * 0.5 + i) * 1.6 + (i % 4) * 1.3, z + Math.sin(a) * e); o.rotation.set(0, -a + (i % 2 ? 0 : Math.PI), i % 2 ? -0.28 : 0.28); o.updateMatrix(); I.setMatrixAt(j, o.matrix); } I.instanceMatrix.needsUpdate = true; });
}

/** Una pala eolica che gira. `x, z` nei dati, `h` metri al mozzo, `verso` dove guarda. */
export function pale(k, list) {
  const T = k.THREE, bianco = k.std('#eef0ee', { roughness: 0.5 }), lama = new T.BufferGeometry(); { const p = [], q = [[0, 0.2], [0.12, 0.62], [0.4, 0.42], [1, 0.08]]; for (let i = 0; i < 3; i++) { const [a, w] = q[i], [b, v] = q[i + 1]; for (const e of [1, -1]) { const z = 0.05 * e; const c = [[-w * 0.3, a, z], [w * 0.7, a, z], [v * 0.7, b, z], [-v * 0.3, b, z]]; for (const j of e > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) p.push(...c[j]); } } lama.setAttribute('position', new T.Float32BufferAttribute(p, 3)); lama.computeVertexNormals(); }
  for (const [x, z, h, verso = 0.5, giri = 1] of list) {
    const [a, b] = k.spot(x, z), y = k.ground(a, b), g = new T.Group(); if (k.D(a, b) < k.wall + 30) continue; g.add(k.put(new T.CylinderGeometry(h * 0.016, h * 0.032, h, 14).translate(0, h / 2, 0), bianco), k.put(new T.CapsuleGeometry(h * 0.026, h * 0.06, 4, 10).rotateX(Math.PI / 2), bianco, 0, h, h * 0.01)); const fermo = k.bake(g); fermo.position.set(a, y - 1, b); fermo.rotation.y = verso; k.group.add(fermo);
    const rotore = new T.Group(); for (let i = 0; i < 3; i++) { const o = k.put(lama, bianco); o.scale.set(h * 0.085, h * 0.6, h * 0.1); o.rotation.z = i * Math.PI * 2 / 3; rotore.add(o); } rotore.add(k.put(new T.SphereGeometry(h * 0.028, 12, 8), bianco)); const r = k.bake(rotore); r.position.set(a + Math.sin(verso) * h * 0.075, y - 1 + h, b + Math.cos(verso) * h * 0.075); r.rotation.order = 'YXZ'; r.rotation.y = verso; k.group.add(r); k.beats.push((t) => { r.rotation.z = -t * 0.9 * giri + x; }); k.taken.push({ x: a, z: b, r: 4 });
  }
}
/** Un animale fatto di forme morbide: `pezzi` = [colore, x, y, z, larghezza, altezza, profondità, inclinazione]. Una forma sola, coi colori nei punti. */
export function animale(k, pezzi) {
  const T = k.THREE, pos = [], nor = [], col = [], c = new T.Color(), m = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), n3 = new T.Matrix3(), v = new T.Vector3(), ball = new T.SphereGeometry(1, 10, 8).toNonIndexed();
  for (const [tinta, x, y, z, a, b, d, rx = 0, rz = 0] of pezzi) { m.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(rx, 0, rz)), new T.Vector3(a, b, d)); n3.getNormalMatrix(m); c.set(tinta); const P = ball.attributes.position, N = ball.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); } }
  const g = new T.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new T.Float32BufferAttribute(a, 3)); return g;
}
/** Un branco: `list` = [x, z, verso, misura] nel gioco. `muove(o, t, i, posto)` sposta ogni animale. */
export function branco(k, geometria, list, muove) {
  const T = k.THREE, I = new T.InstancedMesh(geometria, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), list.length), o = new T.Object3D(), y = list.map(([x, z]) => k.ground(x, z)); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; if (!list.length) return;
  const metti = (t) => { list.forEach(([x, z, r, s], i) => { o.position.set(x, y[i], z); o.rotation.set(0, r, 0); o.scale.setScalar(s); muove?.(o, t, i); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.instanceMatrix.needsUpdate = true; }; metti(0); k.group.add(I); if (muove) k.beats.push(metti);
}
