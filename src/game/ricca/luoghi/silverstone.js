import { loggia, reticolo, cantiere, bianco, acciaio, boxVetrati } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#275c96', '#768b94'], tint: { o: ['#adba63', 0.5] } }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    // Ala spezzata sopra la vetrata dei box.
    fila(-44, -138, 14, 18, (s, i) => {
      boxVetrati(s, -1, 18, 14, '#263340');
      // I garage comuni terminano prima delle logge.
      if ((i < 4 || i > 11) && k.D(...k.spot(-33, -138 + i * 18)) > k.wall + 15) {
        s.box('#495057', 11, 3, 0, 13, 14, 18);
        s.box(s.pannello('vetri'), 17.6, 8, 0, 0.4, 3.2, 18);
        for (const z of [-18 / 4, 18 / 4]) {
          s.box('#252e36', 17.6, 2, z, 0.45, 6, 18 / 2 - 0.6);
          for (let j = 0; j < 5; j++) s.box(acciaio, 17.9, j + 0.4, z, 0.15, 0.12, 18 / 2 - 0.6);
        }
      }
      loggia(s, 12, -1, 18, 11, '#38434c');
      const picco = [3, 4, 6, 5, 7, 10, 5][i >> 1], segno = i % 2 ? -1 : 1;
      const angolo = -segno * Math.atan(picco / 18);
      for (const x of [19, 25, 27]) s.box(x === 27 ? bianco : '#25313a', x, 15 + picco / 2, 0, 0.44, 1.5, Math.hypot(18, picco)).rotation.x = angolo;
      reticolo(s, 1, 14.5 + picco, 8.8 * segno, 26, 0, 1.4, acciaio);
      for (let j = 0; j < 6; j++) {
        const h = picco * (j + 0.5) / 6;
        s.box(j % 2 ? '#435868' : '#354b59', 20, 15 + h / 2, (j - 2.5) * 3 * segno, 0.6, h, 3);
      }
      s.box(bianco, 10, 15 + picco / 2, 0, 34, 1, Math.hypot(18, picco)).rotation.x = -segno * Math.atan(picco / 18);
      for (const x of [0, 12]) s.trave(acciaio, 0.38, [0, 12, 0], [x, 14 + picco, 9 * segno]);
    });
    for (const [x, z] of [[-315, 235], [-190, -310], [-650, -490], [-60, 98]]) {
      for (let i = 0; i < 48; i++) {
        const s = sito(x + i % 8 * 8, z + Math.floor(i / 8) * 7, 4, true);
        if (s) for (const d of [-1, 1]) s.box(['#33507a', '#eb6633', '#dbd8bb'][i % 3], d, 0.8, 0, 3.7, 0.15, 4).rotation.z = -d * 0.88;
      }
    }
    fine();
  },
};
