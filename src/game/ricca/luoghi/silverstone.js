import { cantiere, bianco, acciaio, boxVetrati } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#275c96', '#768b94'], tint: { o: ['#adba63', 0.5] } }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    // Ala spezzata sopra la vetrata dei box.
    fila(-44, -138, 14, 18, (s, i) => {
      boxVetrati(s, -1, 18, 14, '#263340');
      const picco = [6, 3, 8, 4, 5, 9, 4][i >> 1], segno = i % 2 ? -1 : 1;
      s.box(bianco, 6, 14 + picco / 2, 0, 25, 1, Math.hypot(18, picco)).rotation.x = -segno * Math.atan(picco / 18);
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
