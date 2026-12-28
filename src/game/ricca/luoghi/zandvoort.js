import { cantiere, bianco } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ crowd: ['#ff6500', '#ff8000', '#f3540d', '#faf5e8'], seats: ['#f46819', '#eb8931'], tint: { d: ['#eed39f', 0.6], s: ['#94a058', 0.6], g: ['#8fa65a', 0.5] } }),
  arredo(k) {
    const { sito, fine } = cantiere(k);
    // Cordoni di sabbia con ciuffi di sparto sul crinale.
    for (let i = 0; i < 165; i++) {
      const d = k.L * (0.13 + 0.78 * k.rnd()), p = k.track.at(d, k.place.f * (i % 2 ? 1 : -1) * (38 + k.rnd() * 42));
      const s = sito(p.x * k.place.f, p.z, 14, true);
      if (!s) continue;
      const h = 4 + k.rnd() * 2.5;
      s.cupola('#b9b473', 0, -2.4, 0, 14, h, 11);
      for (let j = 0; j < 42; j++) {
        const x = k.rnd() * 18 - 9, z = k.rnd() * 12 - 6, y = h * Math.sqrt(1 - (x / 14) ** 2 - (z / 11) ** 2);
        s.box(j % 3 ? '#91a252' : '#c6b875', x, y - 2, z, 0.16, 1.3, 0.28).rotation.z = 0.3 + k.rnd() * 0.35;
      }
    }
    for (let i = 0; i < 7; i++) {
      const s = sito(122 + i * 19, -370, 10);
      if (!s) continue;
      const h = 21 + i % 3 * 6;
      s.libera(); s.box('#dfd2bd', 0, h / 2 - 3, 0, 14, h + 6, 12);
      for (let y = 4; y <= h; y += 3) s.box(bianco, -6, y, 0, 5, 0.5, 13);
    }
    fine();
  },
};
