import { cantiere, bianco, acciaio, vetro } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#831937', '#f4e3c9'], tint: { d: ['#d3ad79', 0.44] } }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    // Batterie di proiettori inclinati verso il nastro di gara.
    for (let i = 0; i < 96; i++) {
      const d = k.L * i / 96, lato = i % 2 ? 1 : -1;
      const p = k.track.at(d, lato * k.place.f * 25), s = sito(p.x * k.place.f, p.z, 3, true);
      if (!s) continue;
      s.g.rotation.y = p.h * k.place.f;
      s.disco(acciaio, 0, 8, 0, 0.24, 19, 0.24);
      s.box(acciaio, 0, 17, 0, 0.6, 2.8, 5);
      for (const z of [-1.6, 0, 1.6]) s.box('#fffade', lato * 0.41, 17, z, 0.35, 2.2, 1.4).rotation.z = -lato * 0.25;
    }
    fila(45, -140, 18, 15, (s) => {
      s.box(acciaio, 0, 9, 0, 1, 26, 1);
      s.box('#842046', -8, 22, 0, 26, 1, 15);
      s.box('#fffade', -21, 22, 0, 0.5, 1, 15);
      s.trave(bianco, 0.4, [0, 12, 0], [-16, 22, 0]);
    });
    const stadio = sito(218, -281, 77);
    if (stadio) {
      stadio.disco('#92632b', 0, 8, 0, 65, 27, 65);
      for (let i = 0; i < 40; i++) {
        const a = Math.PI * i / 20;
        stadio.box(i % 2 ? '#f0be55' : '#c69032', 66 * Math.sin(a), 17, 66 * Math.cos(a), 11, 28, 2).rotation.set(0, a, 0);
        stadio.box('#fffade', 66 * Math.sin(a), 31, 66 * Math.cos(a), 11, 0.8, 2).rotation.y = a;
      }
    }
    for (let i = 0; i < 12; i++) {
      const s = sito(-110 + i * 22, -597 + k.rnd() * 54, 10);
      if (!s) continue;
      const h = 32 + k.rnd() * 69;
      s.box(vetro, 0, h / 2 - 4, 0, 12, h + 8, 12);
      for (let j = 0; j < h; j += 8) s.box('#fffade', 0, j, 0, 12.2, 0.45, 12.2);
    }
    fine();
  },
};
