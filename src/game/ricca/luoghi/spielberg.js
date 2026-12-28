// Spielberg: prati di montagna, malghe, mucche, il toro di ferro sotto l'arco e le Alpi.
import { tools } from './comuni.js';
import { anello, loggia, reticolo, bianco, acciaio, gara, circuito } from './codex-comuni.js';

const ambiente = {
  nome: 'SPIELBERG', luogo: 'STEIERMARK', livrea: ['#28384e', '#f0ebdf', '#b5542f'], bandiera: ['#b02a35', '#f1ede4', '#b02a35'],
  curve: [[0.076, 'CURVA 1'], [0.297, 'CURVA 3'], [0.482, 'CURVA 4'], [0.595, 'CURVA 6'], [0.667, 'CURVA 7'], [0.847, 'RINDT'], [0.897, 'ULTIMA CURVA']],
  ponti: [0.19, 0.39, 0.78],
  seme: 927, alberi: 1700, altezza: 18, abeti: true, giri: 620, vicino: 34, nuvolosita: 0.6, sole: [-0.5, 0.66, 0.56],
  filari: [[78, -170, 80, 190, 1], [-88, -170, -88, 190, 2]],
  cielo: ['#e3e6e0', '#86aac4', '#43749c'], suolo: ['#48662f', '#67873f', '#90a956'],
  luce: { sun: ['#fff0d6', 3.74], fog: ['#ced9da', 170, 900] },
  ricetta: { seats: ['#b5542f', '#33486a'], crowd: ['#c8642f', '#33486a', '#a62b33', '#ebe6d8'], runoff: '#6c7170', curb: ['#ebe8dd', '#a93038'], wild: 1.5, stands: 14, steep: [0.98, 1.02, 0.9],
    tint: { o: ['#7c974a', 0.35], p: null }, casa: { muri: ['#e7e0d3', '#e1d8c6', '#edece9'], tetti: ['#735140', '#835c4b', '#644e43'] } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    // Copertura d'acciaio brunito con le travi in vista, davanti alle montagne.
    fila(43 * lato, -88, 11, 16, (s) => { loggia(s, -10 * lato, lato, 16, 11, '#b5542f'); s.box('#3c4650', -8 * lato, 17, 0, 24, 0.5, 16.1).rotation.z = -0.06 * lato; });
    fila(-43 * lato, -112, 14, 16, (s, i) => {
      anello(s, 7 * lato, 16, '#b5542f', -lato);
      s.box('#7d4a34', 5 * lato, 23, 0, 25, 0.45, 16).rotation.z = -0.1 * lato;
      reticolo(s, -7 * lato, 23.6, 0, 24 * lato, -2.4, 1.5, acciaio);
      s.trave('#5f4336', 0.4, [-9 * lato, 6, 0], [-7 * lato, 24, 0]);
      if (i % 4 === 1) bandiera(s, -8 * lato, 24, 0, 6.5); s.box(bianco, 17.4 * lato, 21.6, 0, 0.3, 0.6, 16);
    });
    yield;
    const { put, THREE, wall, L, track, D, P, rnd, scatter, std, ground, taken } = k, t = tools(k), { box, cyl, ball, mat, white, steel } = t, rust = mat('#a4552c', 0.75, 0.35), rust2 = mat('#7d3f22', 0.8, 0.3);
    t.raise(t.free(-224, 200, 26), 26, (g) => { g.add(t.pipe([[-24, 0, 0], [-19, 20, 0], [0, 30, 0], [19, 20, 0], [24, 0, 0]], 1.3, steel, 40, 10)); // il toro: corpo, gobba, testa bassa, corna, zampe
      g.add(put(ball(4.6, 20, 14).scale(1.75, 1, 0.9), rust, 0, 11, 0), put(ball(4.4, 18, 12), rust, 4.6, 12.6, 0), put(ball(2.6, 16, 12).scale(1.25, 1, 0.9), rust2, 10.4, 10.2, 0), put(ball(1.4, 12, 8), rust, 12.9, 9.1, 0)); for (const s of [-1, 1]) g.add(t.pipe([[10, 12, s * 1.6], [10.8, 13.6, s * 3.6], [13.2, 15, s * 3.8]], 0.4, white, 12, 6), t.pipe([[5.4, 9, s * 2.4], [6.8, 5, s * 2.6], [5.8, 0, s * 2.6]], 0.95, rust2, 8, 8), t.pipe([[-5.8, 9.4, s * 2.4], [-7.4, 5, s * 2.6], [-6.2, 0, s * 2.6]], 1.05, rust2, 8, 8)); g.add(t.pipe([[-7.6, 13, 0], [-11, 15.6, 0.6], [-12, 11, 1.2]], 0.28, rust2, 14, 5)); g.add(put(cyl(17, 19, 1.4, 34), mat('#d8d2c4', 0.9), 0, 0.5, 0)); }, { r: k.toRoad(-224 * k.place.f, 200) + 0.5 });
    yield; // malghe col balcone fiorito
    const huts = []; for (let i = 0; i < 2500 && huts.length < 17; i++) { const p = track.at(rnd() * L, (rnd() > 0.5 ? 1 : -1) * (wall + 26 + rnd() * 90)); if (D(p.x, p.z) < wall + 24 || P(p.x, p.z) > -0.3 || huts.some((q) => Math.hypot(q[0] - p.x, q[1] - p.z) < 44) || taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 9)) continue; huts.push([p.x, p.z]); }
    for (const [i, h] of huts.entries()) { t.raise(h, 8, (g) => { const wood = mat('#8a5a36', 0.85); g.add(put(box(11, 3.4, 8.4), mat('#f6efe2', 0.9), 0, 1.7, 0), put(box(11.4, 3.2, 8.8), wood, 0, 5, 0), put(cyl(5.2, 5.2, 11, 3).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.5, 0.96), wood, 0, 7.4, 0)); for (const s of [-1, 1]) g.add(put(box(13.4, 0.4, 6.6), mat('#6b4634', 0.9), 0, 8.2, s * 2.75, [s * 0.52, 0, 0])); g.add(put(box(11.6, 0.9, 0.3), mat('#6b4028'), 0, 4, 5.4), put(box(11.4, 0.4, 0.5), mat(i % 2 ? '#e8364a' : '#f06fa0'), 0, 4.6, 5.45)); t.windows(g, 10, 1.9, 4.3, 3, 1.3, 1.3); t.windows(g, 10, 5.4, 4.5, 3, 1.2, 1.2); g.add(put(box(0.9, 2, 0.9), mat('#cfc6b6'), 3, 10, -1)); }); if (i % 4 === 3) yield; }
    // le mucche al pascolo
    const cows = []; for (let i = 0; i < 4000 && cows.length < 60; i++) { const p = track.at(rnd() * L, (rnd() > 0.5 ? 1 : -1) * (wall + 8 + rnd() * 50)), c = k.place.kind(p.x, p.z); if (D(p.x, p.z) < wall + 6 || c === 'f' || P(p.x, p.z) > -0.3 || taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 3)) continue; for (let q = 0; q < 4; q++) cows.push({ x: p.x + rnd() * 9 - 4.5, z: p.z + rnd() * 9 - 4.5, r: rnd() * 6, c: ['#f4f0e8', '#8a5430', '#f4f0e8', '#3a2a22'][q] }); } scatter(ball(1, 10, 8).scale(0.62, 0.66, 1.25).translate(0, 1.35, 0), std('#ffffff', { roughness: 0.9 }), cows.filter((q) => D(q.x, q.z) > wall + 4)); scatter(ball(0.42, 8, 6).scale(0.8, 0.9, 1.2).translate(0, 1.65, 1.45), std('#ffffff', { roughness: 0.9 }), cows.filter((q) => D(q.x, q.z) > wall + 4), { cast: false }); scatter(box(0.7, 0.9, 1.5).translate(0, 0.45, 0), mat('#5a4030'), cows.filter((q) => D(q.x, q.z) > wall + 4), { cast: false });
    // staccionate
    const pales = []; for (const s of [1, -1]) for (let d = 60; d < L - 60; d += 3) if (Math.sin(d * 0.011 + s) > 0.25) { const p = track.at(d, s * (wall + 7)); if (D(p.x, p.z) > wall + 6 && taken.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > q.r)) pales.push({ x: p.x, z: p.z, r: p.h }); } const f = new THREE.Group(); scatter(box(0.16, 1.3, 0.16).translate(0, 0.65, 0), mat('#8a6a48', 0.95), pales, { cast: false }); scatter(box(0.08, 0.16, 3.05).translate(0, 1.05, 1.5), mat('#9a7a54', 0.95), pales, { cast: false }); scatter(box(0.08, 0.16, 3.05).translate(0, 0.6, 1.5), mat('#9a7a54', 0.95), pales, { cast: false });
    yield* fine();
  },
};
