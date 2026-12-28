import { loggia, reticolo, cantiere, bianco, acciaio } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ seats: ['#145348', '#e55537'], tint: { f: ['#22613a', 0.4] } }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    fila(-42, -80, 10, 16, (s) => loggia(s, 10, -1, 16, 11, '#1d6453'));
    // Anello aperto ai varchi di ingresso e di uscita dello stadio.
    for (let i = 0; i < 36; i++) {
      const a = i * Math.PI / 18, s = sito(-67 + 87 * Math.sin(a), -110 + 99 * Math.cos(a), 13);
      if (!s) continue;
      s.libera(); s.g.rotation.y = a * k.place.f;
      // Ballatoio, passaggi di servizio, parapetti e fascia della tribuna.
      s.box('#30383e', 0, 9.6, -1.6, 16, 1, 2);
      s.box(i % 3 === 0 ? '#b53032' : '#165947', 0, 10.1, -2.7, 16, 1.4, 0.2);
      s.box(bianco, 0, 11, -2.7, 16, 0.15, 0.19);
      s.box(s.pannello('spalti'), 0, 19.5, 6, 17, 3.4, 0.6);
      for (const x of [-6.6, 6.6]) {
        s.trave(acciaio, 0.24, [x, -2, -8], [x, 17, 7]);
        s.trave(bianco, 0.09, [x, 4, -8], [x, 19, 6]);
      }
      if (!(i % 3)) {
        reticolo(s, -8, 22, 6, 16, 0, 1, acciaio);
        for (const x of [-7, 7]) s.box(acciaio, x, 20, 7, 0.36, 4, 2);
        s.box('#ece8dc', 0, 22, 4, 17, 0.4, 7);
      }
      s.box(acciaio, 0, 7, 7, 15, 23, 3);
      for (let j = 0; j < 10; j++) {
        s.box(j === 5 ? bianco : '#286552', 0, 2 + 1.65 * j, -8 + j * 1.6, 14 + j * 0.3, 2, 1.8);
        for (let f = 0; f < 12; f++) if (k.rnd() > 0.15) s.box(k.pick(k.W.crowd), (f - 5.5) * 1.1, 3.5 + 1.65 * j, -8 + j * 1.6, 0.8, 1.2, 0.7);
      }
      if (!(i % 4)) {
        s.disco(acciaio, 0, 14, 7, 0.5, 37, 0.5);
        s.box('#242d34', 0, 32, 7, 9, 3, 1);
        for (let x = -4; x <= 4; x++) for (const y of [31.3, 32.6]) s.box('#fffade', x, y, 6.4, 0.8, 1, 0.4);
      }
    }
    const palazzo = sito(-117, -373, 63);
    if (palazzo) {
      palazzo.libera(); palazzo.disco('#bd9777', 0, 2, 0, 60, 16, 60);
      palazzo.cupola('#bb6637', 0, 10, 0, 61, 26, 61);
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        for (let j = 0; j < 6; j++) {
          const punto = (t) => [61 * Math.sin(a) * Math.sin(t), 10 + 26 * Math.cos(t), 61 * Math.cos(a) * Math.sin(t)];
          palazzo.trave('#ecad74', 0.6, punto(j * Math.PI / 12), punto((j + 1) * Math.PI / 12));
        }
      }
    }
    fine();
  },
};
