import { cantiere, bianco, acciaio, boxVetrati } from './codex-comuni.js';

export default {
  ricetta: (w) => ({ wild: 0.8, tint: { g: ['#c5ad62', 0.42], o: ['#cd944a', 0.48] }, wood: { ...w.wood, n: 440 } }),
  arredo(k) {
    const { fila, fine } = cantiere(k);
    // Le travi rosse a pettine reggono la copertura della tribuna.
    fila(42, -122, 16, 15, (s) => {
      s.box(bianco, -9, 21, 0, 28, 0.8, 15.1).rotation.z = -0.13;
      for (const z of [-6, 1]) {
        s.trave(acciaio, 0.55, [0, -6, z], [0, 25, z]);
        s.trave('#b83229', 0.42, [-22, 23, z], [0, 25, z]);
        s.trave('#b83229', 0.38, [-20, 22, z], [0, 15, z]);
      }
    });
    fila(-42, -80, 10, 16, (s) => boxVetrati(s, -1, 16, 15, '#cf382a'));
    fine();
  },
};
