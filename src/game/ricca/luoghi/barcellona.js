import { anello, reticolo, loggia, gara, circuito, bianco, acciaio, boxVetrati } from './codex-comuni.js';

const ambiente = {
  curve: [[0.158, 'T1'], [0.219, 'T3'], [0.351, 'T4'], [0.434, 'T5'], [0.522, 'T7'], [0.597, 'T9'], [0.728, 'T10'], [0.803, 'T12'], [0.904, 'CATALUNYA']],
  ponti: [0.105, 0.682, 0.968],
  nome: 'BARCELONA', luogo: 'CATALUNYA', livrea: ['#28343f', '#fff6e6', '#ac362c'],
  bandiera: ['#ffcc39', '#be2c26', '#ffcc39', '#be2c26', '#ffcc39', '#be2c26', '#ffcc39', '#be2c26', '#ffcc39'],
  seme: 119, alberi: 1290, altezza: 14, pini: true, nuvolosita: 0.37,
  filari: [[-132, 587, 35, 505, 1], [49, 146, 50, 397, 1], [-258, 370, -269, 260, 1]],
  cielo: ['#eee1ca', '#83afcf', '#326ca5'], suolo: ['#777442', '#969151', '#b6a566'],
  sole: [-0.62, 0.58, 0.54], luce: { sun: ['#ffe6c0', 3.91], fog: ['#dbd6c6', 160, 780] },
  ricetta: { seats: ['#b0372d', '#c29874'], runoff: '#843a34', tint: { g: ['#b6ad62', 0.33], o: ['#bc844b', 0.48] } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, insegna } = circuito(k, ambiente); yield;
    // Le travi rosse a pettine reggono la copertura della tribuna.
    fila(42, -122, 16, 15, (s, i) => {
      anello(s, -6, 15, '#963535');
      if (i % 3 === 1) bandiera(s, 0, 24.7, -6, 5.7);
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

    // Torre di controllo a più piani e corona in aggetto in fondo ai box.
    const torre = sito(-41, 89, 11);
    if (torre) {
      torre.libera();
      const b = torre.box;
      b('#b5b4aa', 0, 4, 0, 16, 16, 15);
      for (let j = 0; j < 3; j++) {
        b(torre.pannello('vetri'), 1 + j, 13 + 3.4 * j, 0, 19, 3.5, 17);
        b(bianco, 1 + j, 14.7 + 3.4 * j, 0, 20.6, 0.38, 18);
      }
      b('#b32c27', 2, 22.09, 0, 24, 0.95, 19);
      insegna(torre, 5, 18.73, -8.62, 13.7, 1.78, Math.PI);
      bandiera(torre, 4, 22.4, 0, 7);
    }
    // Spalti scoperti del tratto in discesa, intervallati dai pini a ombrello.
    for (const [x, z, a] of [[-247, 535, 1.87], [-260, 504, 1.87], [-269, 473, 1.87], [-72, 560, 3.1], [-40, 558, 3.1]]) {
      const s = sito(x, z, 16, true);
      if (!s) continue;
      s.g.rotation.y = a * k.place.f;
      s.box('#62594f', 0, 1, 0, 31, 5, 14);
      s.box(s.pannello('spalti'), 0, 6.6, 0, 31, 1.2, 17).rotation.x = 0.49;
      for (const u of [-15, 0, 15]) s.box(bianco, u, 7.2, 0, 0.87, 0.35, 17).rotation.x = 0.49;
      s.box('#973733', 0, 2.25, 7.4, 31, 1.28, 0.35);
      bandiera(s, -13, -1, -6, 17);
    }
    yield* fine();
  },
};
