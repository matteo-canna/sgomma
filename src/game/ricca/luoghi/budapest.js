import { anello, loggia, reticolo, cantiere, bianco, acciaio, boxVetrati } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#526271', '#eee9d9'], tint: { g: ['#d3b16a', 0.4] } }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    fila(-43, -154, 15, 16, (s) => {
      boxVetrati(s, -1, 16, 17, bianco);
      loggia(s, 11, -1, 16, 12, '#525b5f');
      for (let z = -7; z < 8; z += 2) s.box(bianco, 22, 14, z, 1, 5, 0.24).rotation.y = -0.42;
      s.box(bianco, 10, 17.6, 0, 31, 1.2, 16);
    });
    fila(44, -135, 14, 16, (s) => {
      anello(s, -8, 16, '#333e44');
      reticolo(s, 0, 21.4, 0, -27, 0, 1.6, bianco);
      s.box('#454947', -25, 21.8, 0, 7, 0.6, 16);
      s.box(bianco, -28, 22, 0, 0.4, 1.2, 16);
      s.box(acciaio, 0, 9, 0, 1, 26, 2);
      s.box(bianco, -8, 22, 0, 27, 1, 16);
      s.trave(acciaio, 0.55, [0, 12, 0], [-17, 22, 0]);
    });
    // Pubblico sui pendii esterni della conca.
    for (let i = 0; i < 600; i++) {
      const p = k.track.at(k.L * (0.73 + k.rnd() * 0.21), (55 + k.rnd() * 24) * k.place.f);
      const s = sito(p.x * k.place.f, p.z, 0.5, true);
      if (!s) continue;
      s.box(k.pick(k.W.crowd), 0, 0.55, 0, 0.58, 1.5, 0.5);
      s.disco('#c28b61', 0, 1.5, 0, 0.24, 0.42, 0.24);
    }
    fine();
  },
};
