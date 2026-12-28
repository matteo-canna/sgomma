import { cantiere, bianco, vetro } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#242f5b', '#d72835'], runoff: '#244789' }),
  arredo(k) {
    const { sito, fine } = cantiere(k);
    // Torre a traliccio, passerella e cascata di tubi rossi dietro il palco.
    const s = sito(189, -33, 18);
    if (s) {
      s.libera(); k.skip.push([...k.spot(183, -11.5), 12]); // la torre com'è nei dati: qui c'è quella vera
      const rosso = '#dd1829';
      for (const x of [-3, 3]) for (const z of [-3, 3]) {
        s.trave(bianco, 0.44, [x, -4, z], [x, 54, z]);
        for (let y = 0; y < 54; y += 6) s.trave(bianco, 0.19, [x, y, z], [-x, y + 6, z]);
      }
      s.box(vetro, 0, 51, 0, 12, 3, 10);
      s.box(bianco, 0, 49, 0, 13, 1, 11);
      for (let i = -10; i <= 10; i++) {
        const x = i * 0.52, path = [[x, 55, 7], [x, 55, -3], [x, 53, -6], [x, 18, -6], [x * 1.4, 13, -7], [x * 2, 10, -13]];
        for (let j = 1; j < path.length; j++) s.trave(rosso, 0.22, path[j - 1], path[j]);
      }
      s.box('#292b35', 0, 2, -10, 21, 15, 7);
      s.box(rosso, 0, 9.6, -10, 23, 0.9, 8);
    }
    for (const [j, c] of ['#264ca0', bianco, '#da2938'].entries()) for (let i = 0; i < 32; i++) {
      const d = 254 + i * 3, p = k.track.at(d, (23 + j * 2) * k.place.f), f = sito(p.x * k.place.f, p.z, 2);
      if (f) f.box(c, 0, -0.22, 0, 2, 0.6, 3.2).rotation.y = p.h * k.place.f;
    }
    fine();
  },
};
