import { anello, reticolo, loggia, cantiere, bianco, acciaio } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#bf2439', '#ecae44'], runoff: '#81ae96' }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    // Due gallerie sospese, con fascia continua di vetro.
    for (const z of [-112, 46]) {
      const a = sito(-44, z, 10), b = sito(44, z, 10);
      if (!a || !b) continue;
      const h = Math.max(a.y, b.y, ...[-9, 0, 9].map((d) => k.track.at(z + d).y)) + 25;
      for (const s of [a, b]) {
        const t = h - s.y;
        s.libera(); s.box(acciaio, 0, t / 2 - 3, 0, 7, t + 6, 14);
        s.box('#ba242e', 0, t - 3, 0, 8, 2, 15);
      }
      const base = h - a.y;
      // Costole sotto il ponte e diagonali sulle due vetrate.
      for (let x = 0; x <= 88; x += 4) {
        a.box('#364754', x, base - 0.58, 0, 0.32, 0.65, 17);
        for (const z of [-8, 8]) a.trave(bianco, 0.16, [x, base, z], [x + 4, base + 6, z]);
      }
      for (const z of [-7, 7]) a.box('#b52b31', 44, base - 0.83, z, 95, 0.24, 0.42);
      a.box(a.pannello('vetri'), 44, h - a.y + 3, 0, 96, 6, 15);
      for (const y of [0, 6]) a.box(bianco, 44, h - a.y + y, 0, 98, 1, 18);
      for (let x = 0; x < 90; x += 4) a.box(acciaio, x, h - a.y + 3, 0, 0.3, 6, 15.4);
    }
    fila(-42, -88, 9, 16, (s) => loggia(s, 10, -1, 16, 11, '#b02a34'));
    fila(49, -93, 9, 17, (s) => {
      anello(s, -13, 17, '#ab2735');
      reticolo(s, 0, 23.8, 0, -31, -1, 1.5, bianco);
      s.box('#495e69', -15, 23.8, 0, 32, 0.55, 17);
      s.box(bianco, -31, 23.9, 0, 0.6, 1.2, 17);
      for (let j = -6; j <= 6; j += 3) s.box(acciaio, -15, 23.45, j, 31, 0.2, 0.15);
      s.disco(acciaio, 0, 10, 0, 1, 29, 1);
      s.cupola(bianco, -9, 24, 0, 23, 3, 12);
      for (const z of [-5, 5]) s.trave(acciaio, 0.4, [0, 12, 0], [-24, 24, z]);
    });
    fine();
  },
};
