import { loggia, reticolo, cantiere, bianco, acciaio, vetro } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ tint: { g: ['#bf925d', 0.55], d: ['#e6bb83', 0.6] }, seats: ['#ac2438', '#edcc54'] }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    fila(-38, -92, 12, 16, (s, i) => {
      loggia(s, 9, -1, 16, 11, '#993333');
      s.box(s.pannello('vetri'), 0, 18, 0, 19, 7, 16);
      s.box(bianco, 1, 22, 0, 22, 1, 16);
      s.box(i % 4 ? '#cec8b6' : '#b83335', 10, 18, -7, 2, 7, 2);
      reticolo(s, 11, 21, -6, 11, -1, 1.1, acciaio);
      s.box('#e2e4df', 16, 21, 0, 12, 0.4, 16).rotation.z = -0.09;
    });
    // Lucernari e fasce di colore dei padiglioni sui due lati del viale.
    for (const b of k.place.buildings) {
      if (b.x * k.place.f > -85 || b.x * k.place.f < -365 || Math.abs(b.z) > 176 || b.h < 12) continue;
      const s = sito(b.x * k.place.f, b.z, 26, false, false);
      if (!s) continue;
      const h = b.h;
      // Mantieni il volume cartografato sotto i lucernari.
      for (let i = 0; i < b.p.length; i++) {
        const [x, z] = b.p[i], [u, v] = b.p[(i + 1) % b.p.length], l = Math.hypot(u - x, v - z);
        if (l < 12 || Math.min(k.D(x, z), k.D(u, v), k.D((u + x) / 2, (v + z) / 2)) < k.wall + 6) continue;
        const a = Math.atan2((u - x) * k.place.f, v - z);
        for (let j = 0; j < Math.floor(l / 9); j++) {
          const t = (j + 0.5) * 9 / l, X = (x + (u - x) * t - b.x) * k.place.f, Z = z + (v - z) * t - b.z;
          s.box(s.pannello('vetri'), X, h * 0.6, Z, 0.9, h * 0.53, 8.7).rotation.y = a;
          s.box(bianco, X, h - 1, Z, 1.4, 1, 9).rotation.y = a;
        }
      }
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
