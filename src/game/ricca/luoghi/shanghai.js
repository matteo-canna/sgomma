import { cantiere, bianco, acciaio, vetro } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#bf2439', '#ecae44'], runoff: '#81ae96' }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    // Due gallerie sospese, con fascia continua di vetro.
    for (const z of [-112, 62]) {
      const a = sito(-44, z, 10), b = sito(44, z, 10);
      if (!a || !b) continue;
      const h = Math.max(a.y, b.y, ...[-9, 0, 9].map((d) => k.track.at(z + d).y)) + 25;
      for (const s of [a, b]) {
        const t = h - s.y;
        s.libera(); s.box(acciaio, 0, t / 2 - 3, 0, 7, t + 6, 14);
        s.box('#ba242e', 0, t - 3, 0, 8, 2, 15);
      }
      a.box(vetro, 44, h - a.y + 3, 0, 96, 6, 15);
      for (const y of [0, 6]) a.box(bianco, 44, h - a.y + y, 0, 98, 1, 18);
      for (let x = 0; x < 90; x += 4) a.box(acciaio, x, h - a.y + 3, 0, 0.3, 6, 15.4);
    }
    fila(49, -93, 9, 17, (s) => {
      s.disco(acciaio, 0, 10, 0, 1, 29, 1);
      s.cupola(bianco, -9, 24, 0, 23, 3, 12);
      for (const z of [-5, 5]) s.trave(acciaio, 0.4, [0, 12, 0], [-24, 24, z]);
    });
    fine();
  },
};
