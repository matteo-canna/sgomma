import { cantiere, bianco, acciaio, vetro } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ tint: { g: ['#bf925d', 0.55], d: ['#e6bb83', 0.6] }, seats: ['#ac2438', '#edcc54'] }),
  arredo(k) {
    const { sito, fine } = cantiere(k);
    // Lucernari e fasce di colore dei padiglioni sui due lati del viale.
    for (const b of k.place.buildings) {
      if (b.x * k.place.f > -85 || b.x * k.place.f < -365 || Math.abs(b.z) > 176 || b.h < 12) continue;
      const s = sito(b.x * k.place.f, b.z, 26);
      if (!s) continue;
      const h = b.h;
      s.box('#c5c6bb', 0, h / 2 - 2, 0, 38, h + 4, 33);
      for (let j = -2; j <= 2; j++) {
        s.box(vetro, 7 * j, h + 1, 0, 4, 2, 30);
        s.box(bianco, 7 * j, h + 2, 0, 4, 0.4, 30).rotation.z = 0.22;
      }
    }
    // Quattro profili differenti nello skyline.
    [111, 106, 98, 102].forEach((h, i) => {
      const s = sito(-225 - i * 42, -415 + 14 * i, 16);
      if (!s) return;
      s.box(vetro, 0, h / 2 - 4, 0, 18, h + 8, 16);
      for (let y = 7; y < h; y += 4) s.box(acciaio, 0, y, 0, 18.4, 0.5, 16.4);
      if (!i) for (const x of [-9, 9]) s.box(bianco, x, h / 2, 0, 3, h + 18, 19);
      s.box(bianco, 0, h + (i ? 0 : 9), 0, 21, 2, 19);
    });
    fine();
  },
};
