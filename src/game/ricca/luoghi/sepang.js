import { loggia, cantiere, acciaio } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ wood: { ...w.wood, n: 660 }, tint: { g: ['#60a537', 0.52] }, seats: ['#175784', '#f3bd35'] }),
  arredo(k) {
    const { fila, fine } = cantiere(k);
    fila(-43, -100, 12, 16, (s) => loggia(s, 11, -1, 16, 11, '#007572'));
    // Due falde a foglia sullo stesso dorso fra i rettilinei.
    fila(29, -220, 21, 14, (s, i) => {
      s.disco(acciaio, 0, 9, 0, 0.85, 26, 0.85);
      for (const d of [-1, 1]) {
        // Membrana a sezione arcuata con bordo smerlato e nervature radiali.
        for (let j = -5; j <= 5; j++) {
          const z = j * 1.27, h = 22 - 0.105 * z * z, lung = 18 - 0.09 * z * z;
          const ala = s.box(i % 2 ? '#eee5c6' : '#fff6db', d * lung / 2, h, z, lung + 0.4, 0.33, 1.5);
          ala.rotation.set(Math.atan(0.21 * z), 0, d * 0.13);
          s.box('#578e91', d * lung, h + 1, z, 0.4, 0.62, 1.85).rotation.x = Math.atan(0.21 * z);
          if (!(j % 2)) s.trave(acciaio, 0.16, [0, 15, 0], [d * lung, h + 1, z]);
        }
        for (let j = 0; j < 3; j++) s.box(s.pannello('spalti'), d * (1 + 1.8 * j), 8.1 - j * 1.8, 0, 0.32, 3, 13.6).rotation.z = d * 0.78;
        s.trave(acciaio, 0.44, [0, 11, 0], [d * 16, 21.5, 0]);
        for (let j = 0; j < 6; j++) s.box(j % 2 ? '#21738c' : '#4187ab', d * (j + 0.5), 4.5 - j / 2, 0, 1.1, 6.4 - j, 14);
        s.box(acciaio, d * 3, 1, 0, 6, 6, 14);
      }
    });
    fine();
  },
};
