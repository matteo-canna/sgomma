// Spa: il bosco fitto delle Ardenne, la discesa e la salita dell'Eau Rouge, chalet, vecchi box e la foschia.
import { tools } from './comuni.js';
import { loggia, bianco, gara, circuito } from './codex-comuni.js';

const ambiente = {
  nome: 'SPA', luogo: 'ARDENNES', livrea: ['#25302d', '#efeadd', '#c29a2c'], bandiera: ['#1c1c1f'],
  seme: 731, alberi: 2600, altezza: 21, abeti: true, giri: 1500, vicino: 24, fitto: 1.6, nuvolosita: 0.96, sole: [-0.5, 0.5, 0.7],
  filari: [[60, -210, 62, 170, 1], [-70, -210, -72, 150, 2]],
  cielo: ['#dbe0de', '#93a9b4', '#5d7c92'], suolo: ['#39532f', '#547140', '#7b9358'],
  luce: { sun: ['#fbeeda', 2.95], fog: ['#c3ced0', 96, 640] },
  ricetta: { seats: ['#c29a2c', '#8f3034'], crowd: ['#cf6f2c', '#d3ab3a', '#a03338', '#262a2c', '#e2ded0'], runoff: '#6d7269', curb: ['#ebe8dd', '#a93038'], wild: 3, stands: 11, steep: [0.9, 0.95, 0.8],
    tint: { f: ['#24382a', 0.75], o: ['#738b4c', 0.3] }, casa: { muri: ['#ddd6c9', '#b5826f', '#cac0ae', '#e4e0d6'], tetti: ['#3f444c', '#4a4f58', '#57504c'] } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    // Box con il tetto d'ardesia a due falde, come le case della valle.
    fila(43 * lato, -88, 11, 16, (s, i) => {
      loggia(s, -10 * lato, lato, 16, 11, '#c29a2c');
      for (const v of [-1, 1]) s.box('#3b4249', -(10 + v * 5.4) * lato, 18.6, 0, 12.6, 0.5, 16.2).rotation.z = v * lato * 0.44;
      if (i % 3 === 1) s.box('#8d5a40', -13 * lato, 21, 2, 2.2, 6, 2.2);
      s.box(bianco, -20.8 * lato, 16, 0, 0.3, 0.5, 16);
    });
    yield;
    const { put, wall, L, track, D, P, rnd, taken, THREE, group } = k, t = tools(k), { box, cyl, mat, white, glass, steel } = t;
    // il vecchio albergo alla prima curva
    const at = track.at(L * 0.045, 0), side = [1, -1].map((s) => track.at(L * 0.045, s * (wall + 20))).sort((a, b) => D(b.x, b.z) - D(a.x, a.z))[0]; t.raise(t.free(side.x, side.z, 15, true), 16, (g) => { g.add(put(box(30, 11, 12), mat('#f1ece0', 0.9), 0, 5.5, 0), put(cyl(8.4, 8.4, 30, 3).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.62, 0.86), mat('#3f444c', 0.8), 0, 13.6, 0)); for (const y of [3, 7.6]) t.windows(g, 28, y, 6.1, 8, 1.7, 2.3); for (const x of [-9, 0, 9]) g.add(put(box(2.6, 2.8, 3), mat('#f1ece0', 0.9), x, 14, 4.6), put(box(1.4, 1.6, 0.2), glass, x, 14, 6.2)); g.add(put(box(12, 0.4, 4), mat('#c8202c'), 0, 4.2, 8)); });
    yield; // chalet di legno sulla collina
    const huts = []; for (let i = 0; i < 2500 && huts.length < 14; i++) { const p = track.at(L * (0.05 + rnd() * 0.35), (rnd() > 0.5 ? 1 : -1) * (wall + 14 + rnd() * 40)); if (D(p.x, p.z) < wall + 13 || P(p.x, p.z) > -0.3 || taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 9)) continue; huts.push([p.x, p.z]); taken.push({ x: p.x, z: p.z, r: 8 }); }
    for (const h of huts) t.raise(h, 8, (g) => { g.add(put(box(12, 5, 8), mat('#7a5236', 0.9), 0, 3, 0), put(box(12.4, 3, 0.3), glass, 0, 3.4, 4.1), put(cyl(5.2, 5.2, 13, 3).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.55, 0.95), mat('#4a4f58', 0.8), 0, 6.8, 0), put(box(13, 0.3, 4), mat('#a37a52'), 0, 1.6, 6)); });
    yield; // il ponte pedonale col nome del posto, prima della salita
    for (const f of [0.245, 0.61]) { const p = track.at(L * f), g = new THREE.Group(); if (k.curve(L * f) > 0.012) continue; g.add(put(box(wall * 2 + 9, 2.8, 3.2), mat('#2a2e36'), 0, 11.6, 0), put(box(wall * 2 + 9.2, 0.5, 3.6), mat('#ffd21f'), 0, 13.2, 0)); for (const s of [-1, 1]) g.add(put(box(3, 15, 4.4), mat('#b9bdc2'), s * (wall + 5), 5.4, 0)); const b = k.bake(g); b.position.set(p.x, p.y, p.z); b.rotation.y = p.h; group.add(b); }
    // spettatori nel bosco: tende colorate
    const tents = []; for (let i = 0; i < 3000 && tents.length < 90; i++) { const p = track.at(rnd() * L, (rnd() > 0.5 ? 1 : -1) * (wall + 7 + rnd() * 24)); if (D(p.x, p.z) < wall + 6 || P(p.x, p.z) > -0.3 || k.place.kind(p.x, p.z) === 'r' || taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 3)) continue; tents.push({ x: p.x, z: p.z, r: rnd() * 6, s: 0.8 + rnd() * 0.5, c: k.pick(['#e8762c', '#2f6fb8', '#3f8a4c', '#d3b23a', '#b8323a']) }); } k.scatter(cyl(1.9, 1.9, 4, 3).rotateX(-Math.PI / 2).translate(0, 0.9, 0), k.std('#ffffff', { roughness: 0.85 }), tents);
    yield* fine();
  },
};
