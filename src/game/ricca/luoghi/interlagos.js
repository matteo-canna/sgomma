import { cantiere, bianco, acciaio, vetro, boxVetrati } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#166ba0', '#eeb925'], tint: { g: ['#70a24a', 0.5] }, pool: { c: ['#529896', '#205773'] } }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    // Moduli sfalsati secondo la quota dei box.
    fila(44, -142, 15, 14, (s) => {
      boxVetrati(s, 1, 14, 14, '#335f9e');
      s.box(bianco, -5, 14.6, 0, 21, 0.8, 14);
    });
    // Mattoni a vista, intonaci pastello e riserve d'acqua sui tetti.
    for (const [x, z] of [[-98, -169], [-125, 68], [405, 86], [409, -318]]) {
      for (let j = 0; j < 84; j++) {
        const a = x + j % 12 * 10, b = z + Math.floor(j / 12) * 10;
        if (k.place.kind(a * k.place.f, b) === 'f') continue;
        const s = sito(a, b, 5.8, true);
        if (!s) continue;
        const torre = j % 29 === 0, h = torre ? 48 : 4 + Math.floor(k.rnd() * 3) * 3;
        s.box(torre ? bianco : k.pick(['#bb6f55', '#edcc96', '#c18762', '#eee2cf', '#86b4bd']), 0, h / 2 - 3, 0, 8, h + 6, 8);
        for (let y = h - 1.5; y > 0; y -= 3) s.box(vetro, 0, y, 0, 8.2, 1.2, 5);
        s.box(acciaio, 0, h, 0, 8.5, 0.4, 8.5);
        if (j % 4 === 0) s.disco('#36709d', 1, h + 0.8, 1, 1, 1.5, 1);
      }
    }
    fine();
  },
};
