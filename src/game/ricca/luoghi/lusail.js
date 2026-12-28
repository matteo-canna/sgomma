import { loggia, reticolo, anello, cantiere, bianco, acciaio, vetro } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#831937', '#f4e3c9'], tint: { d: ['#d3ad79', 0.44] } }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    fila(-43, -95, 12, 16, (s) => {
      loggia(s, 11, -1, 16, 11, '#7b1d3f');
      s.box('#fffade', 22, 15, 0, 0.5, 0.21, 16);
    });
    // Batterie di proiettori inclinati verso il nastro di gara.
    for (let i = 0; i < 96; i++) {
      const d = k.L * i / 96, lato = i % 2 ? 1 : -1;
      const p = k.track.at(d, lato * k.place.f * 25), s = sito(p.x * k.place.f, p.z, 3, true);
      if (!s) continue;
      s.g.rotation.y = p.h * k.place.f;
      s.disco(acciaio, 0, 8, 0, 0.24, 19, 0.24);
      s.box(acciaio, 0, 17, 0, 0.6, 2.8, 5);
      for (const z of [-1.6, 0, 1.6]) s.box('#fffade', -lato * 0.41, 17, z, 0.35, 2.2, 1.4).rotation.z = -lato * 0.25;
    }
    fila(45, -140, 18, 15, (s) => {
      anello(s, -9, 15, '#831937');
      reticolo(s, 0, 21.6, 0, -28, 0, 1.4, bianco);
      for (let j = -6; j <= 6; j += 3) {
        s.box('#fffade', -14, 21.4, j, 27, 0.18, 0.23);
        s.box('#c3b4af', -24, 22, j, 9, 0.7, 3);
      }
      s.box('#fffade', -28.5, 22, 0, 0.25, 0.35, 15);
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
        const punto = (t, y) => [67.5 * Math.sin(t), y, 67.5 * Math.cos(t)];
        for (const d of [-1, 1]) for (const y of [4, 17]) {
          stadio.trave('#ffe2a0', 0.38, punto(a, y), punto(a + d * Math.PI / 20, y + 13));
        }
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
