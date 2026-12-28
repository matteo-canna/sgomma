// Singapore di notte: l'albergo a tre torri con la nave in cima, la ruota illuminata, il fiore di loto, le due cupole a riccio, il ponte bianco, gli alberi di luce.
import { tools } from './comuni.js';
import { anello, loggia, proiettori, reticolo, bianco, gara, circuito } from './codex-comuni.js';

const ambiente = {
  nome: 'SINGAPORE', luogo: 'MARINA BAY', livrea: ['#3b2430', '#f3ede2', '#a92c3a'], bandiera: ['#b4283a', '#f1ede4'],
  curve: [[0.065, 'SHEARES'], [0.174, 'CURVA 5'], [0.348, 'MEMORIAL'], [0.426, 'PADANG'], [0.522, 'CURVA 10'], [0.596, 'ANDERSON'], [0.705, 'CURVA 14'], [0.857, 'ESPLANADE'], [0.931, 'ULTIMA CURVA']],
  ponti: [0.235, 0.655, 0.805],
  seme: 154, alberi: 620, altezza: 13, palme: true, righe: 0,
  cielo: ['#343a58', '#181f3a', '#080e1d'], suolo: ['#5b5e63', '#6d7075', '#7f8286'], asfalto: ['#3e4148', '#62636a'],
  luce: { sun: ['#edeef6', 3.6], hemi: ['#c6d0e4', '#72748a', 1.95], fog: ['#222842', 140, 760], env: 0.7 },
  ricetta: { seats: ['#a92c3a', '#d9d4c8'], crowd: ['#a92c3a', '#e9e4d8', '#cfae48', '#3f5f86'], runoff: '#5f6166', wild: 4, stands: 11, yachts: 0, glow: 2.8, curb: ['#ebe8dd', '#a93038'], tint: { p: ['#6d7077', 0.85], g: ['#3b613c', 0.6], f: ['#2a452e', 0.6] },
    casa: { niente: true, stile: ['terrazze', 'vetro', 'pietra'], muri: ['#e0e2e3', '#eae0d0', '#d3d7db', '#f3f2f0'], vetroDa: 34, vetri: ['#aebfce', '#97adc2', '#c4d0d9', '#8fa4b7'] }, pool: { c: ['#23486e', '#0c1c38'], foam: 0.1, clear: 0.1, dance: 0.3 } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    proiettori(k, sito, 84);
    fila(41 * lato, -88, 11, 16, (s) => { loggia(s, -9 * lato, lato, 16, 11, '#a92c3a'); s.box(bianco, -9 * lato, 16.9, 0, 21, 0.4, 16.1); s.box('#fffade', -20.6 * lato, 16.6, 0, 0.3, 0.2, 16); });
    yield;
    const { put, THREE, wall, L, track, D, P, group, place } = k, t = tools(k), { box, cyl, ball, mat, lume, white, glass, steel } = t;
    // tre torri che si allargano in basso e la terrazza a forma di nave
    t.raise(t.free(397, -452, 44, false), 46, (g) => { for (const x of [-31, 0, 31]) { for (const s of [-1, 1]) g.add(t.pipe([[x, 0, s * 13], [x, 24, s * 7.5], [x, 72, s * 3.4]], 0.1, white, 4, 4)); for (let f = 0; f < 24; f++) { const y = 2 + f * 3, e = 1 - f / 24, d = 7.4 + e * e * 15; g.add(put(box(19, 2.1, d), glass, x, y, 0), put(box(19.4, 0.55, d + 0.5), f % 2 ? white : lume('#ffe4b4', 1.1), x, y + 1.35, 0)); } g.add(put(box(1, 73, 9), white, x - 9.7, 36.5, 0), put(box(1, 73, 9), white, x + 9.7, 36.5, 0)); } const deck = new THREE.SphereGeometry(1, 36, 10).scale(58, 3.2, 8.4); g.add(put(deck, white, 6, 77, 0), put(new THREE.TorusGeometry(1, 0.014, 5, 60).rotateX(Math.PI / 2).scale(58.4, 20, 8.7), lume('#bfe6ff', 2), 6, 78, 0)); for (let i = -8; i <= 9; i++) g.add(put(cyl(0.1, 1.8, 3.4, 7), mat('#3f8f48'), 6 + i * 5.6, 81.6, (i % 2) * 2.4)); }, { r: k.toRoad(...k.spot(397, -452)) });
    yield; t.wheel(t.free(90, -128, 26), 38, { light: '#7fb4ff', n: 28 }); yield;
    // il museo a fiore di loto
    t.raise(t.free(340, -280, 20), 20, (g) => { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, h = 13 + 8 * Math.abs(Math.sin(a * 0.5 + 0.6)); const p = new THREE.SphereGeometry(1, 12, 10, 0, 6.3, 0, 1.75).scale(4, h, 2.6); g.add(put(p, white, Math.cos(a) * 9.5, 3, Math.sin(a) * 9.5, [Math.sin(a) * 0.62, -a, -Math.cos(a) * 0.62, 'XYZ'])); } g.add(put(cyl(7, 4, 7, 24), white, 0, 3.4, 0), put(cyl(19, 19, 0.5, 40), lume('#c89cff', 1.2), 0, 0.5, 0)); });
    // i due teatri a cupola spinosa
    for (const [x, z] of [[574, -42], [545, -88]]) t.raise(t.free(x, z, 19), 19, (g) => { g.add(put(ball(1, 30, 14, 0, 6.3, 0, 1.57).scale(20, 13, 15), lume('#e8c27a', 0.45), 0, 0, 0)); for (let j = 1; j < 9; j++) for (let i = 0; i < 26; i++) { const b = j / 9 * 1.5, a = (i + (j % 2) / 2) / 26 * 6.283; g.add(put(cyl(0.02, 1.15, 1.9, 4), mat('#d9dde2', 0.35, 0.6), Math.cos(a) * Math.cos(b) * 20.3, Math.sin(b) * 13.2, Math.sin(a) * Math.cos(b) * 15.3, [Math.sin(a) * (1.2 - b), 0, -Math.cos(a) * (1.2 - b)])); } });
    yield; // il ponte bianco a tre archi sopra la strada
    { const c = track.at(L * 0.588), g = new THREE.Group(); for (const s of [-1, 1]) { for (let q = -1; q <= 1; q++) g.add(t.pipe(Array.from({ length: 9 }, (_, i) => { const u = i / 8 * 2 - 1; return [s * (wall + 3.4), 2 + 10 * (1 - u * u), q * 27 + u * 13.5]; }), 0.7, white, 20, 8)); for (let z = -40; z <= 40; z += 4.5) { const u = ((z + 13.5 + 81) % 27) / 13.5 - 1, h = 10 * (1 - u * u); g.add(put(cyl(0.16, 0.16, h + 2, 5), white, s * (wall + 3.4), h / 2 + 1, z)); } g.add(put(box(0.8, 2, 82), white, s * (wall + 3.4), 1, 0)); for (const z of [-40.5, -13.5, 13.5, 40.5]) g.add(put(box(2.6, 9, 3), mat('#e8e4da'), s * (wall + 3.4), 3.4, z), put(ball(0.8, 10, 8), lume('#ffe8b8', 2), s * (wall + 3.4), 8.8, z)); } const b = k.bake(g); b.position.set(c.x, c.y, c.z); b.rotation.y = c.h; if (k.curve(L * 0.588) < 0.012 && D(track.at(L * 0.588 + 40, wall + 4).x, track.at(L * 0.588 + 40, wall + 4).z) > wall + 2) group.add(b); }
    yield; // gli alberi di luce dei giardini
    const [gx, gz] = [300, -560]; for (let i = 0; i < 9; i++) t.raise(t.free(gx + Math.cos(i * 2.4) * (14 + i * 7), gz + Math.sin(i * 2.4) * (10 + i * 5), 9), 8, (g) => { const h = 22 + (i * 7) % 15; g.add(put(cyl(1.4, 2.4, h, 12), mat('#7a3f8a'), 0, h / 2, 0)); for (let q = 0; q < 16; q++) { const a = q / 16 * 6.283; g.add(t.pipe([[Math.cos(a) * 1.6, h * 0.62, Math.sin(a) * 1.6], [Math.cos(a) * 3, h * 0.88, Math.sin(a) * 3], [Math.cos(a) * 9, h + 2, Math.sin(a) * 9]], 0.17, lume(i % 2 ? '#c86cff' : '#5cc8ff', 1.8), 8, 4)); } g.add(put(new THREE.TorusGeometry(9, 0.2, 5, 30).rotateX(Math.PI / 2), lume('#ff7ac8', 2), 0, h + 2, 0)); });
    // barche con le lanterne nella baia
    const b = k.moorings(place, P, D, { n: 26, gap: 14, out: [10, 60], rnd: k.rnd, ok: (x, z) => D(x, z) < 220 }); k.scatter(ball(1, 10, 6).scale(1.2, 0.6, 3.8), mat('#5a3a28'), b, { cast: false }); k.scatter(box(1.7, 1.3, 4).translate(0, 1.2, 0), lume('#ffb45a', 1.5), b, { cast: false });
    yield* fine();
  },
};
