import { loggia, gara, circuito, acciaio } from './codex-comuni.js';

const ambiente = {
  curve: [[0.07, 'T1'], [0.092, 'T2'], [0.23, 'T4'], [0.291, 'T5'], [0.339, 'T6'], [0.413, 'T7'], [0.517, 'T9'], [0.578, 'T11'], [0.643, 'T12'], [0.7, 'T14'], [0.878, 'T15']],
  ponti: [0.036, 0.195, 0.79],
  nome: 'SEPANG', luogo: 'MALAYSIA', livrea: ['#104948', '#ebe9df', '#1d6874'], bandiera: ['#f2ede1'],
  seme: 826, alberi: 1450, altezza: 18, nuvolosita: 1.06, palme: true, sole: [-0.44, 0.74, 0.56],
  filari: [[-266, 134, -285, -140, 1], [233, 70, 221, -174, 1], [44, -476, -110, -424, 1]],
  cielo: ['#dfe2db', '#8daebf', '#517b93'], suolo: ['#375931', '#608342', '#839b53'],
  luce: { sun: ['#fff0d4', 3.36], fog: ['#c7d1cd', 111, 640] },
  ricetta: { tint: { g: ['#679640', 0.36] }, seats: ['#185784', '#ddb849'], runoff: '#638966' },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, insegna } = circuito(k, ambiente); yield;
    fila(-43, -100, 12, 16, (s) => loggia(s, 11, -1, 16, 11, '#007572'));
    const membrana = k.std('#eee8da', { side: k.THREE.DoubleSide, roughness: 0.84 });
    // Due falde a foglia sullo stesso dorso fra i rettilinei.
    fila(29, -220, 21, 14, (s, i) => {
      s.disco(acciaio, 0, 9, 0, 0.85, 26, 0.85);
      for (const d of [-1, 1]) {
        // Il bordo è una parabola. Irrigidimenti e telo usano esattamente lo stesso profilo.
        const punto = (t, z) => [d * t * (19.5 - z * z * 0.095), 20.2 + t * 3.5 - 0.4 * Math.sin(t * Math.PI) - z * z * (0.055 + t * 0.047), z];
        const ala = new k.THREE.PlaneGeometry(1, 14, 5, 14);
        const pos = ala.attributes.position;
        for (let j = 0; j < pos.count; j++) pos.setXYZ(j, ...punto(pos.getX(j) + 0.5, pos.getY(j)));
        ala.computeVertexNormals();
        s.g.add(k.put(ala, membrana, 0, 0, 0));
        for (let z = -7; z < 7; z += 2) {
          s.trave('#548787', 0.29, punto(1, z), punto(1, z + 2));
          s.trave('#c4c6bf', 0.11, punto(0, z), punto(1, z));
          if (z % 4 === 1 || z === -7) s.trave('#647575', 0.17, [0, 14, 0], punto(0.94, z));
        }
        if (d === -1 && i % 4 === 0) bandiera(s, 0, 20, 0, 6.4);
        for (let j = 0; j < 3; j++) s.box(s.pannello('spalti'), d * (1 + 1.8 * j), 8.1 - j * 1.8, 0, 0.32, 3, 13.6).rotation.z = d * 0.78;
        s.trave(acciaio, 0.44, [0, 11, 0], [d * 16, 21.5, 0]);
        for (let j = 0; j < 6; j++) s.box(j % 2 ? '#21738c' : '#4187ab', d * (j + 0.5), 4.5 - j / 2, 0, 1.1, 6.4 - j, 14);
        s.box(acciaio, d * 3, 1, 0, 6, 6, 14);
      }
    });

    // Padiglioni d'ingresso, con facciate vetrate e tetti a farfalla.
    for (const x of [40, 64]) {
      const s = sito(x, 249, 15);
      if (!s) continue;
      s.libera();
      s.box('#365967', 0, 2.7, 0, 22, 10, 23);
      s.box(s.pannello('vetri'), 0, 6.6, 0, 23, 5.8, 24);
      for (const d of [-1, 1]) {
        s.box('#c6d5d4', d * 6, 10, 0, 13, 0.39, 31).rotation.z = d * 0.19;
        for (const z of [-12, 0, 12]) s.box(acciaio, d * 11.6, 5, z, 0.39, 12, 0.36);
      }
      insegna(s, 0, 6.5, -12.2, 17, 2.1, Math.PI);
    }
    yield* fine();
  },
};
