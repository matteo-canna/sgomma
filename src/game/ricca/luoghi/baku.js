// Baku: le mura della città vecchia, la Torre della Vergine, il palazzo del governo ad archi, le tre torri a fiamma, il lungomare.
import { tools } from './comuni.js';
import { loggia, bianco, gara, circuito } from './codex-comuni.js';

const ambiente = {
  nome: 'BAKU', luogo: 'CASPIAN', livrea: ['#1f4b5c', '#f2ebdc', '#a8333b'], bandiera: ['#2f8fb0', '#b22a38', '#3f8a55'],
  curve: [[0.044, 'CURVA 1'], [0.099, 'CURVA 2'], [0.251, 'CURVA 3'], [0.287, 'CURVA 4'], [0.414, 'CASTELLO'], [0.538, 'CURVA 13'], [0.614, 'CURVA 15'], [0.665, 'CURVA 16']],
  ponti: [0.17, 0.82],
  seme: 640, alberi: 520, altezza: 12, nuvolosita: 0.36, sole: [-0.6, 0.5, 0.62],
  cielo: ['#ebe2cc', '#8ab0c4', '#457a9f'], suolo: ['#8a8171', '#9f9584', '#b3a996'],
  luce: { sun: ['#ffe8c6', 3.78], fog: ['#dcd8ca', 180, 930] },
  ricetta: { seats: ['#2f7f97', '#a8333b'], crowd: ['#2f7f97', '#a8333b', '#3f7d50', '#ebe5d6'], runoff: '#706d66', wild: 4, verde: 0.25, ramp: 24, stands: 9, walls: { c: '#c4ae84' }, yachts: 0, curb: ['#ebe8dd', '#38809e'], tyres: ['#38809e', '#e6e2d6'],
    tint: { p: ['#9d937f', 0.85], g: ['#688248', 0.55] }, casa: { niente: true, stile: ['pietra', 'pietra', 'terrazze'], muri: ['#ddcca9', '#d6c095', '#e2d6bb', '#d2b78d', '#dbc7a3'], tegole: 0.12, vetroDa: 52, vetri: ['#a9bfca', '#bccad0', '#97b0bd'] }, pool: { c: ['#4f8f9f', '#1f566f'], foam: 0.2, clear: 0.3 } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    fila(41 * lato, -88, 11, 16, (s, i) => { loggia(s, -9 * lato, lato, 16, 11, '#2f7f97'); s.box(bianco, -9 * lato, 16.6, 0, 21, 0.4, 16.1); if (i % 3 === 1) bandiera(s, -6 * lato, 16.6, 0, 6.5); });
    yield;
    const { put, THREE, wall, L, track, D, P, ground, std, taken, skip, group } = k, t = tools(k), { box, cyl, mat, white, glass, steel } = t, sand = mat('#d9b982', 0.95), sand2 = mat('#c4a068', 0.95);
    // la Torre della Vergine: cilindro di pietra a fasce con lo sperone
    t.raise(t.free(-74, -773, 14), 14, (g) => { for (let i = 0; i < 14; i++) g.add(put(cyl(9 - i * 0.06, 9.1 - i * 0.06, 2.1, 30), i % 2 ? sand2 : sand, 0, 1 + i * 2.05, 0)); g.add(put(box(7, 28, 6), sand, 9.4, 14, 0), put(cyl(3, 3, 28, 16), sand, 13, 14, 0), put(cyl(8.6, 8.6, 1, 30), sand2, 0, 29.4, 0)); for (let i = 0; i < 7; i++) g.add(put(box(0.6, 1.8, 0.4), glass, -2 + (i % 3) * 2, 5 + i * 3.3, 8.8)); });
    yield; // le mura merlate lungo la salita del castello, dalla parte interna del giro
    { const f0 = 0.44, f1 = 0.6, walls = [], tops = [], cx = -190 * k.place.f, cz = -800; for (let d = L * f0; d < L * f1; d += 4) { const s = [1, -1].sort((a, b) => Math.hypot(track.at(d, a * 30).x - cx, track.at(d, a * 30).z - cz) - Math.hypot(track.at(d, b * 30).x - cx, track.at(d, b * 30).z - cz))[0], p = track.at(d, s * (wall + 3.4)); if (D(p.x, p.z) < wall + 2.6) continue; walls.push({ x: p.x, z: p.z, road: p.y - 1, y: 0, r: p.h }); for (const q of [-1.3, 0.7]) { const e = track.at(d + q, s * (wall + 3.4)); tops.push({ x: e.x, z: e.z, road: p.y + 9.9, y: 0, r: p.h }); } taken.push({ x: p.x, z: p.z, r: 4 }); if (Math.round((d - L * f0) / 4) % 9 === 4) { const w = track.at(d, s * (wall + 7.6)); if (D(w.x, w.z) > wall + 7) t.raise([w.x, w.z], 7, (g) => { g.add(put(cyl(4.4, 4.9, 15, 20), sand, 0, 6.5, 0)); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.add(put(box(1.5, 1.7, 0.9), sand, Math.cos(a) * 4, 14.8, Math.sin(a) * 4, [0, -a + Math.PI / 2, 0])); } }); } } const rough = std('#d9b982', { roughness: 0.95 }); k.scatter(box(1.6, 11, 4.3).translate(0, 5.5, 0), rough, walls); k.scatter(box(1.7, 1.5, 1.15).translate(0, 0.7, 0), rough, tops); k.bare = (d) => d > L * f0 - 10 && d < L * f1 + 10; }
    yield; // il palazzo del governo: archi, colonnati e torri a gradoni
    t.raise(t.free(108, -44, 32), 34, (g) => { const c = mat('#ecd2a0', 0.85), s = mat('#d6b57c', 0.85); const wing = (x, w, h, z = 0) => { g.add(put(box(w, h, 16), c, x, h / 2, z), put(box(w + 1.4, 1.1, 17.4), s, x, h, z)); const n = Math.round(w / 5.2); for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * w / n; g.add(put(box(2.8, 6, 0.4), glass, X, 4, z + 8), put(cyl(1.4, 1.4, 0.4, 16), glass, X, 7, z + 8, [Math.PI / 2, 0, 0])); for (let y = 11; y < h - 2; y += 4) g.add(put(box(1.8, 2.4, 0.3), glass, X, y, z + 8)); } }; wing(0, 30, 30, 2); wing(-30, 32, 20); wing(30, 32, 20); for (const x of [-46, 46, -14, 14]) { const h = Math.abs(x) > 20 ? 28 : 36; g.add(put(box(9, h, 11), c, x, h / 2, 2), put(box(7, 5, 8), s, x, h + 2.4, 2), put(box(4.6, 4, 5), c, x, h + 6.6, 2)); } });
    yield; // le tre fiamme di vetro in cima alla collina
    for (const [dx, dz, h] of [[0, 0, 150], [36, 16, 128], [-30, 22, 118]]) t.raise(t.free(-235 + dx, -1130 + dz, 20), 15, (g) => { const pr = [[11, 0], [15, h * 0.22], [14.5, h * 0.45], [10, h * 0.7], [4.6, h * 0.9], [0.1, h]].map(([r, y]) => new THREE.Vector2(r, y)), G = new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(20), 22), p = G.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * 0.62 + (p.getY(i) / h) ** 2 * 11); G.computeVertexNormals(); g.add(put(G, mat('#4f8fb4', 0.12, 0.55), 0, 0, 0)); for (let y = 8; y < h * 0.8; y += 9) g.add(put(new THREE.TorusGeometry(1, 0.03, 4, 26).rotateX(Math.PI / 2), mat('#c4dcea', 0.3, 0.4), 0, y, 0)); }, { r: 0.5, y: 0 });
    // lungomare: lampioni bianchi e panchine d'acqua
    const l = []; for (let d = L * 0.72; d < L * 0.985; d += 17) for (const s of [1, -1]) { const p = track.at(d, s * (wall + 4)); if (D(p.x, p.z) > wall + 3 && P(p.x, p.z) < -0.1) l.push({ x: p.x, z: p.z, r: p.h }); } k.scatter(cyl(0.12, 0.2, 7, 8).translate(0, 3.5, 0), white, l, { cast: false }); k.scatter(t.ball(0.55, 10, 8).translate(0, 7.3, 0), t.lume('#fff2d0', 1), l, { cast: false });
    yield* fine();
  },
};
