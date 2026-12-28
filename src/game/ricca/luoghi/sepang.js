import { cantiere, bianco, acciaio } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ wood: { ...w.wood, n: 660 }, tint: { g: ['#60a537', 0.52] }, seats: ['#175784', '#f3bd35'] }),
  arredo(k) {
    const { fila, fine } = cantiere(k);
    // Due falde a foglia sullo stesso dorso fra i rettilinei.
    fila(29, -220, 21, 14, (s, i) => {
      s.disco(acciaio, 0, 9, 0, 0.85, 26, 0.85);
      for (const d of [-1, 1]) {
        const ala = s.cupola(i % 2 ? '#f5f2d8' : bianco, d * 8, 20, 0, 10, 4, 8);
        ala.rotation.z = d * 0.18;
        s.trave(acciaio, 0.44, [0, 11, 0], [d * 16, 21.5, 0]);
        for (let j = 0; j < 6; j++) s.box(j % 2 ? '#21738c' : '#4187ab', d * (j + 0.5), 7 - j, 0, 1.1, 1.4, 14);
        s.box(acciaio, d * 3, 1, 0, 6, 6, 14);
      }
    });
    fine();
  },
};
