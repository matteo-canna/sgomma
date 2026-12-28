// Monaco: il tunnel, il Casinò, il porto con gli yacht, la piscina, il palazzo sulla Rocca, la cappella della prima curva.
import { loggia, gara, circuito } from './codex-comuni.js';

const ambiente = {
  nome: 'MONACO', luogo: 'PORT HERCULE', livrea: ['#7a2430', '#f3ecdf', '#a92a36'], bandiera: ['#b3212f', '#f3efe6'],
  curve: [[0.07, 'SAINTE-DÉVOTE'], [0.251, 'MASSENET'], [0.292, 'CASINÒ'], [0.369, 'MIRABEAU'], [0.398, 'TORNANTE'], [0.727, 'TABAC'], [0.834, 'PISCINE'], [0.882, 'RASCASSE']],
  ponti: [0.17, 0.66],
  seme: 416, alberi: 260, altezza: 11, palme: true, nuvolosita: 0.34, sole: [-0.5, 0.72, 0.48],
  cielo: ['#e6e4d8', '#86b0cb', '#3f78a6'], suolo: ['#8d8779', '#a19a8a', '#b4ac9b'],
  luce: { sun: ['#ffeed2', 3.72], fog: ['#d5dcdb', 190, 940] },
  ricetta: {
    seats: ['#8f2f3a', '#d9cfb9'], crowd: ['#a92a36', '#efe9dc', '#2f4862', '#d8b45a'], wild: 6, ramp: 13, verde: 0.85, stands: 9, quay: 3, runoff: '#6d6c6a', yachts: 0, walls: { c: '#c0b398' }, astro: null, tyres: ['#9c2a35', '#e6e2d6'], curb: ['#ece8dc', '#a92a36'],
    casa: { niente: true, tegole: 0.45, vetroDa: 58, alto: 'terrazze', vetri: ['#e3dbcc', '#ddd2bf', '#e7e1d6'], stile: ['riviera', 'riviera', 'terrazze'], muri: ['#e4d4b4', '#e2c89e', '#ddb894', '#e7dec9', '#e1c2a6', '#e5d9c0', '#dbac91', '#eae4d5'], tetti: ['#b67354', '#ac6850', '#c1815c'] },
    tint: { p: ['#a39b8b', 0.85], f: ['#374c30', 0.7], m: ['#bdb6a8', 1], g: ['#5f7c44', 0.5] }, pool: { c: ['#4f8f9f', '#1f5570'], foam: 0.2, clear: 0.4 },
  },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    // I piani sopra i box, stretti fra la strada e il porto.
    fila(43 * lato, -84, 11, 16, (s, i) => { loggia(s, 6 * -lato, lato, 16, 9.6, '#8f2f3a'); if (i % 3 === 1) bandiera(s, 0, 13.6, 0, 6); });
    yield;
    const { THREE, track, group, ground, P, D, std, put, bake, spot, want, taken, skip, wall, half, L, rnd, pick, scatter, moorings, place } = k, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n);
    const cream = std('#f3e3c0', { roughness: 0.8 }), stone = std('#d9c7a2', { roughness: 0.9 }), pale = std('#fbf6ea', { roughness: 0.6 }), glass = std('#23394a', { roughness: 0.12, metalness: 0.3 }), copper = std('#6fa58f', { roughness: 0.6 }), gold = std('#dcae4a', { roughness: 0.3, metalness: 0.7 }), dark = std('#3b3f45', { roughness: 0.6 }), red = std('#c8202c', { roughness: 0.6 });

    // ---- il tunnel: chiuso verso la collina, a pilastri verso il mare
    const T0 = L * 0.468, T1 = L * 0.572, m = track.at((T0 + T1) / 2, wall + 30), sea = P(m.x, m.z) > P(track.at((T0 + T1) / 2, -wall - 30).x, track.at((T0 + T1) / 2, -wall - 30).z) ? 1 : -1, H = 8.6, w = wall + 0.9;
    k.bare = (d) => d > T0 - 6 && d < T1 + 6;
    { const n = Math.ceil((T1 - T0) / 4), strip = (pts, mat, cast = true) => { const pos = [], ix = []; for (let i = 0; i <= n; i++) { const d = T0 + (T1 - T0) * i / n; for (const [lat, y] of pts) { const q = track.at(d, lat), c = track.at(d, 0); pos.push(q.x, c.y + y, q.z); } if (i < n) for (let j = 0; j < pts.length - 1; j++) { const a = i * pts.length + j; ix.push(a, a + 1, a + pts.length, a + 1, a + pts.length + 1, a + pts.length); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };
      const inside = std('#b9b2a2', { roughness: 0.75, side: THREE.DoubleSide }), roof = std('#8f8b80', { roughness: 0.9, side: THREE.DoubleSide }), lamp = new THREE.MeshBasicMaterial({ color: '#ffd89a', side: THREE.DoubleSide }), green = std('#5d8a44', { roughness: 1, side: THREE.DoubleSide });
      strip([[-sea * w, -0.5], [-sea * w, 6.4], [-sea * (w - 2.2), H - 0.5], [-sea * 4, H], [sea * 4, H], [sea * (w - 1), H - 0.3], [sea * w, H - 1.4]], inside); strip([[sea * w, -0.5], [sea * w, 1.5], [sea * (w + 0.6), 1.5], [sea * (w + 0.6), -3]], inside); strip([[sea * w, H - 1.4], [sea * (w + 1.6), H - 1.4], [sea * (w + 1.6), H + 2.1], [sea * (w + 1.2), H + 2.1], [sea * (w + 1.2), H + 1.2], [-sea * (w + 16), H + 1.2], [-sea * (w + 16), H - 4]], roof); strip([[sea * (w - 1), H + 1.35], [-sea * (w + 15), H + 1.5]], green, false);
      for (const s of [-1, 1]) for (const [a, b] of [[3.1, 3.6]]) strip([[s * a, H - 0.12], [s * b, H - 0.12]], lamp, false);
      const pil = []; for (let d = T0 + 3; d < T1 - 1; d += 7.5) { const q = track.at(d, sea * (w + 0.35)); pil.push({ x: q.x, z: q.z, road: track.at(d).y, y: 0, r: q.h, s: 1 }); } scatter(box(0.9, H, 1.3).translate(0, H / 2 - 0.4, 0), inside, pil); const bush = []; for (let d = T0 + 5; d < T1 - 4; d += 5) for (const o of [2, 7, 13]) { const q = track.at(d, -sea * (w - 8 + o)); bush.push({ x: q.x, z: q.z, road: track.at(d).y + H + 2.6, y: 0, r: rnd() * 6, s: 0.8 + rnd() * 0.7, c: pick(['#5f8f45', '#6fa04e', '#4c7a3a']) }); } scatter(new THREE.IcosahedronGeometry(1.5, 1), std('#ffffff', { roughness: 1, flatShading: true }), bush);
      for (const d of [T0, T1]) { const q = track.at(d), g = new THREE.Group(), f = box(1.2, H + 1.6, 1.6); g.position.set(q.x, q.y, q.z); g.rotation.y = q.h; g.add(put(f, stone, -(w + 0.5), H / 2 + 0.3, 0), put(f, stone, w + 0.5, H / 2 + 0.3, 0), put(box(w * 2 + 2.4, 2.6, 1.6), stone, 0, H + 1.2, 0), put(box(w * 2 + 3, 0.4, 2.1), pale, 0, H + 2.6, 0)); const b = bake(g); b.position.copy(g.position); b.rotation.copy(g.rotation); group.add(b); }
      for (let d = T0; d < T1; d += 14) for (const o of [0, 14]) { const q = track.at(d, -sea * (wall + o)); taken.push({ x: q.x, z: q.z, r: 11 }); } }
    yield;

    const raise = (x, z, r, make, clear) => { const g = new THREE.Group(); make(g); const b = bake(g); b.position.set(x, ground(x, z) - 0.2, z); b.rotation.y = r; group.add(b); skip.push([x, z, clear]); taken.push({ x, z, r: clear }); };
    const windows = (g, w0, y, z, n, w1, h1, mat = glass) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w0 / n; g.add(put(box(w1, h1, 0.2), mat, x, y, z), put(box(w1 + 0.5, 0.25, 0.4), pale, x, y + h1 / 2 + 0.15, z)); } };
    // ---- il Casinò: facciata crema, due torrette con le cupole verdi, orologio e pensilina
    { const c = track.at(L * 0.278, 0), [ax, az] = spot(-616, 446), away = Math.hypot(ax - c.x, az - c.z) || 1, q = Math.max(wall + 20, away), x = c.x + (ax - c.x) / away * q, z = c.z + (az - c.z) / away * q; raise(x, z, k.toRoad(x, z), (g) => {
      g.add(put(box(44, 13, 22), cream, 0, 6.5, -4), put(box(46, 0.9, 24), pale, 0, 13.2, -4), put(box(46, 0.5, 24), pale, 0, 7, -4), put(box(16, 16, 6), cream, 0, 8, 7), put(box(17, 1, 7), pale, 0, 16.2, 7), put(box(12, 6, 3), copper, 0, 18.6, 4)); windows(g, 42, 3.6, 7.2, 9, 2.4, 4.6); windows(g, 42, 10, 7.2, 9, 2.1, 3.4); windows(g, 14, 4, 10.2, 3, 3, 6); windows(g, 14, 12, 10.2, 3, 2.4, 3.6);
      for (const s of [-1, 1]) { g.add(put(box(7.5, 22, 7.5), cream, s * 13.5, 11, 6), put(box(8.4, 0.8, 8.4), pale, s * 13.5, 22.2, 6), put(box(6, 4.6, 6), cream, s * 13.5, 24.6, 6), put(box(7, 0.6, 7), pale, s * 13.5, 27, 6), put(new THREE.SphereGeometry(3.2, 18, 10, 0, 6.3, 0, 1.6).scale(1, 1.35, 1), copper, s * 13.5, 27.2, 6), put(cyl(0.12, 0.3, 4, 8), gold, s * 13.5, 33, 6)); windows(g, 4, 17, 9.9, 1, 2.6, 5); g.children.slice(-2).forEach((o) => { o.position.x += s * 13.5; }); }
      g.add(put(cyl(1.7, 1.7, 0.4, 24), pale, 0, 19, 7.6, [Math.PI / 2, 0, 0]), put(cyl(1.4, 1.4, 0.5, 24), gold, 0, 19, 7.6, [Math.PI / 2, 0, 0]), put(new THREE.SphereGeometry(6, 20, 8, 0, 6.3, 0, 1.3).scale(1.5, 0.7, 0.8), copper, 0, 13.4, -6), put(box(13, 0.4, 5), dark, 0, 5.4, 12.6)); for (const s of [-6, -2, 2, 6]) g.add(put(cyl(0.18, 0.18, 5.4, 8), gold, s, 2.7, 14.8)); }, 30);
      // la piazza: aiuola tonda con la fontana
      const f = track.at(L * 0.278, (((ax - c.x) * -Math.cos(c.h) + (az - c.z) * Math.sin(c.h)) > 0 ? -1 : 1) * (wall + 15)); if (D(f.x, f.z) > wall + 12) raise(f.x, f.z, 0, (g) => g.add(put(cyl(11, 11, 0.5, 40), pale, 0, 0.2, 0), put(cyl(10.4, 10.4, 0.6, 40), std('#5f9a45', { roughness: 1 }), 0, 0.22, 0), put(cyl(4, 4.2, 1, 32), stone, 0, 0.5, 0), put(cyl(3.6, 3.6, 1, 32), std('#4cb4d4', { roughness: 0.1 }), 0, 0.56, 0), put(cyl(0.5, 0.8, 2.4, 14), stone, 0, 1.4, 0), put(new THREE.SphereGeometry(1.5, 20, 14), std('#dfe8ee', { roughness: 0.08, metalness: 0.95 }), 0, 3.6, 0)), 12); }
    yield;
    // ---- la cappella della prima curva, nel vallone
    { let b = null; for (const s of [1, -1]) for (let f = 0.075; f < 0.12; f += 0.004) { const p = track.at(L * f, s * (wall + 11)); if (D(p.x, p.z) > wall + 9.5 && P(p.x, p.z) < -0.2 && (!b || ground(p.x, p.z) > b.g)) b = { ...p, g: ground(p.x, p.z) }; } if (b) raise(b.x, b.z, k.toRoad(b.x, b.z), (g) => { g.add(put(box(7, 8, 12), cream, 0, 4, -2), put(cyl(0.01, 5.6, 3.6, 4).rotateY(Math.PI / 4).scale(0.95, 1, 1.6), std('#b5623e', { roughness: 0.85 }), 0, 9.7, -2), put(box(3.2, 15, 3.2), cream, 0, 7.5, 5), put(box(3.8, 0.4, 3.8), pale, 0, 15, 5), put(cyl(0.01, 2.6, 4.2, 4).rotateY(Math.PI / 4), std('#b5623e', { roughness: 0.85 }), 0, 17.2, 5), put(box(2, 3.4, 0.3), red, 0, 1.8, 6.7), put(cyl(1, 1, 0.3, 18), glass, 0, 8.4, 6.7, [Math.PI / 2, 0, 0]), put(box(1.2, 2.4, 3.6), dark, 0, 12.4, 5)); }, 10); }
    // ---- la Rocca e il palazzo del principe: mura merlate e torri
    { const [x, z] = spot(133, -412); raise(x, z, k.toRoad(x, z), (g) => { const T = (px, pz, r, h) => { g.add(put(box(r, h, r), stone, px, h / 2, pz)); for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) g.add(put(box(r / 5, 1.6, 0.9), stone, px + i * r * 0.38, h + 0.8, pz + s * (r / 2 - 0.4)), put(box(0.9, 1.6, r / 5), stone, px + s * (r / 2 - 0.4), h + 0.8, pz + i * r * 0.38)); }; g.add(put(box(96, 15, 20), std('#f0dcb4', { roughness: 0.85 }), 0, 7.5, 0), put(box(98, 0.8, 21), pale, 0, 15.2, 0)); windows(g, 90, 10, 10.1, 16, 2, 3.4); windows(g, 90, 4.6, 10.1, 16, 1.8, 2.8); T(-46, 4, 11, 24); T(46, 4, 11, 24); T(-14, -4, 9, 28); T(18, -4, 9, 25); g.add(put(cyl(0.12, 0.16, 12, 6), pale, -14, 35, -4), put(box(4.4, 1.5, 0.08), red, -11.7, 40, -4), put(box(4.4, 1.5, 0.08), pale, -11.7, 38.5, -4)); g.scale.y = 1.15; }, 54); }
    yield;
    // ---- il porto: file di yacht ai moli, i più grandi in fondo
    const HULL = ['#f6f6f3', '#f6f6f3', '#1f3558', '#e8ebf0', '#20242c', '#f6f6f3', '#7a1f28'], port = moorings(place, P, D, { n: 150, gap: 7.5, out: [6, 15], rnd, ok: (x, z) => D(x, z) < 260 }), big = moorings(place, P, D, { n: 16, gap: 34, out: [17, 34], rnd, ok: (x, z) => D(x, z) < 330 && port.length > 0 }); const bob = 'transformed.y+=sin(uT*.9+iw.x)*.1;';
    want('formula', 'Yacht', port.filter((q) => !big.some((b) => Math.hypot(b.x - q.x, b.z - q.z) < 17)).map((q) => ({ ...q, y: 0.05, s: 0.55 + rnd() * 0.4, c: pick(HULL) })), { reach: 90, max: 170, cast: false, move: bob }); want('formula', 'Yacht', big.map((q) => ({ ...q, y: 0.1, s: 1.7 + rnd() * 0.9, c: pick(HULL) })), { reach: 260, cast: false, move: bob });
    const masts = moorings(place, P, D, { n: 60, gap: 6, out: [6, 20], rnd, ok: (x, z) => D(x, z) < 240 && !port.some((q) => Math.hypot(q.x - x, q.z - z) < 5) }); scatter(cyl(0.05, 0.09, 13, 5).translate(0, 6.5, 0), pale, masts, { cast: false, reach: 260, cell: 700 }); scatter(new THREE.SphereGeometry(1, 10, 6).scale(1.1, 0.7, 3.6), pale, masts, { cast: false, reach: 260, cell: 700 });
    // ---- la piscina olimpica fra la strada e il porto, col trampolino e i ponti blu
    { let b = null; for (let f = 0.7; f < 0.93; f += 0.004) for (const s of [1, -1]) { const p = track.at(L * f, s * (wall + 13)), d = D(p.x, p.z); if (P(p.x, p.z) < -0.05 && d > wall + 10 && (!b || d > b.d)) b = { ...p, d }; } if (b) raise(b.x, b.z, b.h, (g) => { g.add(put(box(19, 0.6, 42), std('#e9e2d2', { roughness: 0.85 }), 0, 0.3, 0), put(box(12, 0.62, 30), std('#2fb4de', { roughness: 0.06, emissive: '#0a5f80', emissiveIntensity: 0.4 }), 0, 0.33, 0), put(box(0.5, 9, 0.5), pale, 0, 4.5, 17.5), put(box(1.6, 0.25, 5), std('#1f7fc8'), 0, 8.8, 15.6), put(box(1.6, 0.25, 4), std('#1f7fc8'), 0, 5, 15.8)); for (let i = -2; i <= 2; i++) g.add(put(box(0.12, 0.64, 29.6), std(i % 2 ? '#d3202a' : '#f6f6f3'), i * 2.1, 0.345, 0)); }, 14); }
    yield* fine();
  },
};
