import { loggia, reticolo, cantiere, bianco, acciaio, vetro, boxVetrati } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#166ba0', '#eeb925'], tint: { g: ['#70a24a', 0.5] }, pool: { c: ['#529896', '#205773'] } }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    // Moduli sfalsati secondo la quota dei box.
    fila(-44, -142, 15, 14, (s, i) => {
      boxVetrati(s, -1, 14, 14, '#335f9e');
      // I garage comuni terminano prima delle logge.
      if (i < 4 || i > 12) {
        s.box('#495057', 11, 3, 0, 13, 14, 14);
        s.box(s.pannello('vetri'), 17.6, 8, 0, 0.4, 3.2, 14);
        for (const z of [-14 / 4, 14 / 4]) {
          s.box('#252e36', 17.6, 2, z, 0.45, 6, 14 / 2 - 0.6);
          for (let j = 0; j < 5; j++) s.box(acciaio, 17.9, j + 0.4, z, 0.15, 0.12, 14 / 2 - 0.6);
        }
      }
      loggia(s, 12, -1, 14, 11, '#285580');
      s.box(bianco, 11, 15.6, 0, 32, 0.8, 14);
      s.box('#25754b', 27, 15.3, 0, 0.35, 1.1, 14);
      s.box('#edbf34', 27.1, 15.8, 0, 0.35, 0.28, 14);
      reticolo(s, 3, 15, 0, 24, 0, 1.2, acciaio);
    });
    // Mattoni a vista, intonaci pastello e riserve d'acqua sui tetti.
    for (const [x, z] of [[-98, -169], [-125, 68], [405, 86], [409, -318]]) {
      for (let j = 0; j < 84; j++) {
        const a = x + j % 12 * 10, b = z + Math.floor(j / 12) * 10;
        if (a > -64 && a < 0 && b > -164 && b < 90) continue;
        if (k.place.kind(a * k.place.f, b) === 'f') continue;
        const s = sito(a, b, 5.8, true);
        if (!s) continue;
        const torre = j % 29 === 0, h = torre ? 48 : 4 + Math.floor(k.rnd() * 3) * 3;
        s.box(torre ? bianco : k.pick(['#bb6f55', '#edcc96', '#c18762', '#eee2cf', '#86b4bd']), 0, h / 2 - 3, 0, 8, h + 6, 8);
        for (let y = h - 1.5; y > 0; y -= 3) s.box(vetro, 0, y, 0, 8.2, 1.2, 5);
        s.box(acciaio, 0, h, 0, 8.5, 0.4, 8.5);
        if (torre) for (let y = 4; y < h; y += 3) {
          s.box(bianco, 0, y, 0, 9, 0.32, 9);
          s.box(s.pannello('vetri'), 0, y + 1.4, 0, 8.3, 1.7, 8.3);
        }
        else {
          s.box(vetro, 0, h - 1.6, 0, 5, 1.25, 8.22);
          s.box('#aa6045', 0, h + 0.25, 0, 8.6, 0.24, 8.5).rotation.x = 0.045;
        }
        if (j % 4 === 0) s.disco('#36709d', 1, h + 0.8, 1, 1, 1.5, 1);
      }
    }
    fine();
  },
};
