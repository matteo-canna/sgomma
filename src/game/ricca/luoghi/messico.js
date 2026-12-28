import { cantiere, bianco, acciaio } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#145348', '#e55537'], tint: { f: ['#22613a', 0.4] } }),
  arredo(k) {
    const { sito, fine } = cantiere(k);
    // Anello aperto ai varchi di ingresso e di uscita dello stadio.
    for (let i = 0; i < 36; i++) {
      const a = i * Math.PI / 18, s = sito(-67 + 87 * Math.sin(a), -110 + 99 * Math.cos(a), 13);
      if (!s) continue;
      s.libera(); s.g.rotation.y = a;
      s.box(acciaio, 0, 7, 7, 15, 23, 3);
      for (let j = 0; j < 10; j++) {
        s.box(j === 5 ? bianco : '#286552', 0, 2 + 1.65 * j, -8 + j * 1.6, 14 + j * 0.3, 2, 1.8);
        for (let f = 0; f < 12; f++) if (k.rnd() > 0.15) s.box(k.pick(k.W.crowd), (f - 5.5) * 1.1, 3.5 + 1.65 * j, -8 + j * 1.6, 0.8, 1.2, 0.7);
      }
      if (!(i % 4)) {
        s.disco(acciaio, 0, 14, 7, 0.5, 37, 0.5);
        s.box('#fffade', 0, 32, 7, 9, 3, 1);
      }
    }
    const palazzo = sito(-117, -373, 63);
    if (palazzo) {
      palazzo.libera(); palazzo.disco('#bd9777', 0, 2, 0, 60, 16, 60);
      palazzo.cupola('#bb6637', 0, 10, 0, 61, 26, 61);
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        for (let j = 0; j < 6; j++) {
          const punto = (t) => [61 * Math.sin(a) * Math.sin(t), 10 + 26 * Math.cos(t), 61 * Math.cos(a) * Math.sin(t)];
          palazzo.trave('#ecad74', 0.6, punto(j * Math.PI / 12), punto((j + 1) * Math.PI / 12));
        }
      }
    }
    fine();
  },
};
