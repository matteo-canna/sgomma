import { anello, reticolo, loggia, cantiere, bianco, acciaio, boxVetrati } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ wild: 0.8, tint: { g: ['#c5ad62', 0.42], o: ['#cd944a', 0.48] }, wood: { ...w.wood, n: 440 } }),
  arredo(k) {
    const { fila, fine } = cantiere(k);
    // Le travi rosse a pettine reggono la copertura della tribuna.
    fila(42, -122, 16, 15, (s, i) => {
      anello(s, -6, 15, '#963535');
      const punta = -25 + 0.045 * (i - 7.5) ** 2;
      reticolo(s, 0, 19.3, -6, punta, 3.4, 1.2, '#97332b');
      s.box('#363f45', punta, 22.8, 0, 0.6, 1.2, 15);
      s.box(bianco, punta + 2, 23, 0, 5, 0.48, 15).rotation.z = -0.13;
      for (let j = -6; j <= 6; j += 3) s.box(acciaio, -11, 20.7, j, 23, 0.4, 0.23).rotation.z = -0.13;
      s.box(bianco, -9, 21, 0, 28, 0.8, 15.1).rotation.z = -0.13;
      for (const z of [-6, 1]) {
        s.trave(acciaio, 0.55, [0, -6, z], [0, 25, z]);
        s.trave('#b83229', 0.42, [-22, 23, z], [0, 25, z]);
        s.trave('#b83229', 0.38, [-20, 22, z], [0, 15, z]);
      }
    });
    fila(-42, -80, 10, 16, (s) => {
      boxVetrati(s, -1, 16, 15, '#cf382a');
      loggia(s, 10, -1, 16, 11, '#cf382a');
    });
    fine();
  },
};
