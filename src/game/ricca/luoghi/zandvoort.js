import { anello, loggia, cantiere, bianco } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ crowd: ['#ff6500', '#ff8000', '#f3540d', '#faf5e8'], seats: ['#f46819', '#eb8931'], tint: { d: ['#eed39f', 0.6] } }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    fila(43, -86, 11, 16, (s) => loggia(s, -11, 1, 16, 11, '#353a40'));
    fila(-44, -88, 8, 15, (s) => anello(s, 8, 15, '#f27121', -1));
    // Cordoni di sabbia con ciuffi di sparto sul crinale.
    for (let i = 0; i < 165; i++) {
      const d = k.L * (0.13 + 0.78 * k.rnd()), p = k.track.at(d, k.place.f * (i % 2 ? 1 : -1) * (38 + k.rnd() * 42));
      const s = sito(p.x * k.place.f, p.z, 14, true);
      if (!s) continue;
      const h = 6 + k.rnd() * 6;
      s.cupola('#dec58e', 0, -3, 0, 14, h, 11);
      for (let j = 0; j < 25; j++) {
        const x = k.rnd() * 18 - 9, z = k.rnd() * 12 - 6, y = h * Math.sqrt(1 - (x / 14) ** 2 - (z / 11) ** 2);
        for (const d of [-1, 1]) s.box(d < 0 ? '#848647' : '#c9bc80', x + d * 0.19, y - 2.77, z, 0.09, 1.16, 0.12).rotation.z = d * 0.55;
        s.box(j % 3 ? '#91a252' : '#c6b875', x, y - 2.6, z, 0.16, 1.5, 0.28).rotation.z = 0.3 + k.rnd() * 0.35;
      }
    }
    for (let i = 0; i < 7; i++) {
      const s = sito(122 + i * 19, -370, 10);
      if (!s) continue;
      const h = 21 + i % 3 * 6;
      s.libera(); s.box('#dfd2bd', 0, h / 2 - 3, 0, 14, h + 6, 12);
      for (let y = 4; y <= h; y += 3) {
        s.box(s.pannello('vetri'), 0, y - 1.4, 0, 14.2, 2.4, 12.2);
        s.box(bianco, -6, y, 0, 5, 0.5, 13);
        s.box('#687483', -8.4, y + 0.7, 0, 0.13, 0.95, 13);
      }
    }
    fine();
  },
};
