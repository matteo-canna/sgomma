import { loggia, reticolo, cantiere, bianco, vetro } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#242f5b', '#d72835'], runoff: '#244789' }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    fila(-43, -87, 11, 16, (s) => loggia(s, 11, -1, 16, 11, '#1e3657'));
    // Torre a traliccio, passerella e cascata di tubi rossi dietro il palco.
    const s = sito(189, -33, 18);
    if (s) {
      s.libera();
      const rosso = '#dd1829';
      for (const x of [-3, 3]) for (const z of [-3, 3]) {
        s.trave(bianco, 0.44, [x, -4, z], [x, 54, z]);
        for (let y = 0; y < 54; y += 6) s.trave(bianco, 0.19, [x, y, z], [-x, y + 6, z]);
      }
      // Scala a rampe alternate e parapetto del belvedere.
      s.box(vetro, 0, 22, 0, 2, 51, 2);
      for (let j = 0; j < 20; j++) {
        const d = j % 2 ? -1 : 1;
        s.box(bianco, 0, j * 2.45 + 1.22, 1.9 * d, 5.9, 0.3, 1.5).rotation.z = d * 0.43;
        s.box(bianco, 2.6 * d, (j + 1) * 2.45, 0, 1.2, 0.32, 5.3);
      }
      s.box(s.pannello('vetri'), 0, 51, 0, 12, 3, 10);
      for (let j = -5; j <= 5; j++) s.box(bianco, j, 51, 5, 0.12, 3, 0.2);
      s.box(bianco, 0, 49, 0, 13, 1, 11);
      for (let i = -10; i <= 10; i++) {
        const x = i * 0.52, path = [[x, 55, 7], [x, 55, -3], [x, 53, -6], [x, 18, -6], [x * 1.4, 13, -7], [x * 2, 10, -13]];
        for (let j = 1; j < path.length; j++) s.trave(rosso, 0.22, path[j - 1], path[j]);
      }
      s.box('#292b35', 0, 2, -10, 21, 15, 7);
      reticolo(s, -11, 9, -14, 22, 0, 1.4, bianco);
      for (const x of [-10, 10]) {
        s.box('#1c2028', x, 5, -14, 1.5, 6, 1);
        for (let y = 3; y <= 7; y++) s.box('#45464b', x, y, -14.6, 1.4, 0.14, 0.2);
      }
      for (let j = -8; j <= 8; j++) {
        const a = j * 0.134, t = sito(189 + 41 * Math.sin(a), -43 - 41 * Math.cos(a), 6, true);
        if (!t) continue;
        t.g.rotation.y = -a * k.place.f;
        for (let i = 0; i < 5; i++) {
          t.box('#676666', 0, i * 0.42 - 1, 3 - i * 1.4, 5.5, 3 + i * 0.84, 1.5);
          t.box(i % 2 ? '#373e4c' : '#892832', 0, i * 0.84 + 0.8, 3 - i * 1.4, 5, 0.67, 1);
        }
      }
      s.box(rosso, 0, 9.6, -10, 23, 0.9, 8);
    }
    for (const [j, c] of ['#264ca0', bianco, '#da2938'].entries()) for (let i = 0; i < 32; i++) {
      const d = 254 + i * 3, p = k.track.at(d, (23 + j * 2) * k.place.f), f = sito(p.x * k.place.f, p.z, 2);
      if (f) f.box(c, 0, -0.22, 0, 2, 0.6, 3.2).rotation.y = p.h * k.place.f;
    }
    fine();
  },
};
