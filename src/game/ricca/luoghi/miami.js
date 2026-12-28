// Miami: lo stadio con le quattro guglie e la grande tettoia, il finto porticciolo, palme e colori pastello.
import { tools } from './comuni.js';
import { loggia, bianco, acciaio, gara, circuito } from './codex-comuni.js';

const ambiente = {
  nome: 'MIAMI', luogo: 'FLORIDA', livrea: ['#17505a', '#f4eee4', '#c0587f'], bandiera: ['#f3efe6'],
  curve: [[0.038, 'CURVA 1'], [0.075, 'CURVA 3'], [0.205, 'CURVA 5'], [0.272, 'STADIO'], [0.552, 'CURVA 11'], [0.598, 'CHICANE'], [0.879, 'CURVA 17'], [0.925, 'ULTIMA CURVA']],
  ponti: [0.14, 0.73],
  seme: 305, alberi: 720, altezza: 13, palme: true, nuvolosita: 0.7, sole: [-0.5, 0.72, 0.48],
  filari: [[60, -170, 60, 200, 1], [-62, -170, -62, 200, 1]],
  cielo: ['#e6e6da', '#84b3ca', '#3f7fa8'], suolo: ['#536b3b', '#718a4b', '#99aa66'],
  luce: { sun: ['#fff0d4', 3.7], fog: ['#d3dedc', 160, 880] },
  ricetta: { seats: ['#2f8289', '#bf6483'], crowd: ['#2f8a8f', '#c56a8a', '#efe9dc', '#d9b852'], runoff: '#2b7c84', curb: ['#eeebe1', '#2b8a8c'], tyres: ['#bf6483', '#2f8a8c'], sausage: '#bf6483', wild: 5, stands: 14, tint: { p: ['#8a8d8b', 0.75] },
    casa: { muri: ['#edd7d9', '#d6e4df', '#ede3cb', '#edece9', '#edd0bd', '#d9dee6'], tetti: ['#c69377', '#dfdbd2', '#b9836a'], stile: ['terrazze', 'casa'] }, pool: { c: ['#4f9fa6', '#1f6580'], foam: 0.2, clear: 0.3 } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    // Terrazze bianche sopra i box e tende a vela, una verde acqua e una rosa.
    fila(41 * lato, -88, 11, 16, (s) => { loggia(s, -9 * lato, lato, 16, 11, '#2f8a8c'); s.box(bianco, -9 * lato, 17.2, 0, 22, 0.4, 16.2); });
    fila(-41 * lato, -120, 12, 20, (s, i) => {
      s.disco(acciaio, 0, 9, 0, 0.35, 24, 0.35);
      const c = ['#3f9196', '#ece7da', '#c97893'][i % 3];
      for (const v of [-1, 1]) s.box(c, 1.5 * lato, 18.2, v * 4.6, 19, 0.2, 9.8).rotation.set(v * 0.42, 0, 0.1 * lato);
    });
    yield;
    const { put, THREE, wall, L, track, D, P, rnd, pick, std, want } = k, t = tools(k), { box, cyl, mat, white, steel, glass } = t;
    t.raise(t.free(-99, -58, 48), 48, (g) => { const bowl = (r0, r1, y0, y1, m) => g.add(put(new THREE.CylinderGeometry(r1, r0, y1 - y0, 40, 1, true).scale(1, 1, 0.82), m, 0, (y0 + y1) / 2, 0)), D2 = (c, r = 0.8) => mat(c, r, 0, { side: THREE.DoubleSide }); bowl(43, 47, 0, 16, D2('#e6e2da')); bowl(24, 34, 1, 8, D2('#2f8f94')); bowl(35, 45, 9, 20, D2('#f07a3a')); g.add(put(cyl(24, 24, 0.6, 40).scale(1, 1, 0.82), mat('#4f9a3e', 1), 0, 0.6, 0)); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; g.add(put(box(1.4, 19, 2.6), white, Math.cos(a) * 47, 9.5, Math.sin(a) * 38.5, [0, -a, 0])); }
      const roof = new THREE.RingGeometry(29, 57, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2).scale(1.05, 1, 0.92); g.add(put(roof, D2('#f8f8f6', 0.5), 0, 29, 0)); for (const x of [-1, 1]) for (const z of [-1, 1]) { g.add(put(cyl(0.5, 1.3, 52, 10), white, x * 44, 26, z * 38)); for (const [e, f] of [[0.4, 0.9], [0.9, 0.4], [0.35, 0.35]]) g.add(t.pipe([[x * 44, 50, z * 38], [x * 42 * e, 29.2, z * 37 * f]], 0.16, steel, 2, 5)); } }, { r: 0.2, clear: 62 });
    yield; // il porticciolo per finta: un telo azzurro stampato con le barche appoggiate sopra
    let best = null; for (let f = 0.12; f < 0.95; f += 0.008) for (const s of [1, -1]) { const p = track.at(L * f, s * (wall + 17)); if (D(p.x, p.z) > wall + 14 && P(p.x, p.z) < -0.4 && k.taken.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > q.r + 19)) { const c = k.curve(L * f); if (!best || c > best.c) best = { ...p, c }; } }
    if (best) { t.raise([best.x, best.z], 20, (g) => { g.add(put(box(24, 0.5, 40), mat('#2fb8d8', 0.25), 0, 0.5, 0), put(box(2.4, 0.7, 40), mat('#d8b98a'), -11, 0.6, 0)); for (let i = -2; i <= 2; i++) g.add(put(box(18, 0.7, 1.3), mat('#d8b98a'), -1, 0.62, i * 9)); }, { r: best.h }); const c = Math.cos(best.h), s = Math.sin(best.h); want('formula', 'Yacht', [-13, -4.5, 4.5, 13].map((o, i) => ({ x: best.x + 2 * c + o * s, z: best.z - 2 * s + o * c, y: 0.8, r: best.h + Math.PI / 2, s: 0.75 + (i % 2) * 0.12, c: ['#ff5fa2', '#f6f6f3', '#12b5b0', '#1f3558'][i] })), { reach: 160, cast: false }); }
    yield; // la cabinovia che attraversa il parcheggio
    const A = t.free(-250, -150, 10), B = t.free(60, 160, 10); for (const p of [A, B]) t.raise(p, 7, (g) => g.add(put(cyl(1, 1.6, 24, 12), white, 0, 12, 0), put(box(12, 1.2, 1.2), mat('#ff5fa2'), 0, 24, 0)));
    // ombrelloni e lettini lungo le tribune
    const um = []; for (let i = 0; i < 900 && um.length < 90; i++) { const p = track.at(rnd() * L, (rnd() > 0.5 ? 1 : -1) * (wall + 6 + rnd() * 12)); if (D(p.x, p.z) < wall + 5 || P(p.x, p.z) > -0.3 || k.taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 2)) continue; um.push({ x: p.x, z: p.z, r: rnd() * 6, c: pick(['#ff5fa2', '#12b5b0', '#ffffff', '#ffd21f']) }); } k.scatter(cyl(0.05, 1.9, 0.8, 10).translate(0, 2.7, 0), std('#ffffff', { roughness: 0.7 }), um); k.scatter(cyl(0.05, 0.05, 2.6, 5).translate(0, 1.3, 0), white, um, { cast: false });
    yield* fine();
  },
};
