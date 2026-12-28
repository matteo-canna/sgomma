import { anello, loggia, reticolo, gara, circuito, bianco, acciaio, boxVetrati } from './codex-comuni.js';

const ambiente = {
  curve: [[0.098, 'T1'], [0.199, 'T2'], [0.235, 'T3'], [0.348, 'T4'], [0.407, 'T5'], [0.48, 'T6'], [0.53, 'T8'], [0.652, 'T11'], [0.747, 'T12'], [0.81, 'T13'], [0.864, 'T14']],
  ponti: [0.045, 0.287, 0.706],
  nome: 'BUDAPEST', luogo: 'MOGYORÓD', livrea: ['#303c43', '#ecebe4', '#225d4b'],
  bandiera: ['#b52e39', '#f4eee1', '#39714b'],
  seme: 328, alberi: 1540, altezza: 17, nuvolosita: 0.54, sole: [-0.62, 0.56, 0.57],
  filari: [[-23, -246, -47, -320, 1], [-310, -400, -105, -399, 0], [-490, 153, -280, 150, 2]],
  cielo: ['#eee1ca', '#94b0cb', '#547caa'], suolo: ['#736e36', '#898c4a', '#b0a15e'],
  luce: { sun: ['#ffe3bd', 3.92], fog: ['#dcd5c7', 145, 790] },
  ricetta: { seats: ['#526271', '#eee9d9'], runoff: '#637e66', tint: { g: ['#bfaa5b', 0.3] } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, insegna } = circuito(k, ambiente); yield;
    fila(-43, -154, 15, 16, (s) => {
      boxVetrati(s, -1, 16, 17, bianco);
      loggia(s, 11, -1, 16, 12, '#525b5f');
      for (let z = -7; z < 8; z += 2) s.box(bianco, 22, 14, z, 1, 5, 0.24).rotation.y = -0.42;
      s.box(bianco, 10, 17.6, 0, 31, 1.2, 16);
    });
    fila(44, -135, 14, 16, (s, i) => {
      if (i % 3 === 0) bandiera(s, 0, 21.6, 0, 6);
      anello(s, -8, 16, '#333e44');
      reticolo(s, 0, 21.4, 0, -27, 0, 1.6, bianco);
      s.box('#454947', -25, 21.8, 0, 7, 0.6, 16);
      s.box(bianco, -28, 22, 0, 0.4, 1.2, 16);
      s.box(acciaio, 0, 9, 0, 1, 26, 2);
      s.box(bianco, -8, 22, 0, 27, 1, 16);
      s.trave(acciaio, 0.55, [0, 12, 0], [-17, 22, 0]);
    });
    // Terrazze sulla collina naturale tra l'ultima curva e il traguardo.
    const r = k.seeded(913), tela = k.std('#e6e2d7');
    const gazebo = new k.THREE.ConeGeometry(4.5, 1.65, 4).rotateY(Math.PI / 4);
    for (let i = 0; i < 38; i++) {
      const d = k.L * 0.723 + i * 18;
      const q = k.track.at(d, (i % 3 ? 55 : 78) * k.place.f);
      const s = sito(q.x * k.place.f, q.z, 8.6, true);
      if (!s) continue;
      s.g.rotation.y = q.h;
      for (let j = 0; j < 3; j++) {
        const x = 4 - 3.4 * j, h = 0.8 + j * 1.32;
        s.box('#696b39', x, h / 2 - 1.6, 0, 3.6, h + 3.2, 16);
        s.box(s.pannello('spalti'), x, h + 0.61, 0, 3.64, 0.38, 15.8).rotation.z = -0.37;
      }
      if (r() < 0.43) {
        for (const z of [-3, 3]) for (const x of [-7, -1]) s.box(acciaio, x, 3.2, z, 0.12, 6.7, 0.12);
        s.g.add(k.put(gazebo, tela, -4, 7.27, 0));
      } else bandiera(s, -3, 3.3, -6, 6);
    }
    const ponte = sito(-41, -32, 9);
    if (ponte) {
      const b = ponte.box;
      b(ponte.pannello('vetri'), 2, 19.7, 0, 19, 5.2, 27);
      for (const y of [17.7, 22.6]) b(bianco, 4, y, 0, 23, 0.48, 30);
      for (let i = -13; i < 14; i += 2) b(bianco, 12.2, 20, i, 0.22, 4.8, 0.25);
      insegna(ponte, 12.55, 20, 0, 18, 2.2, Math.PI / 2);
    }
    yield* fine();
  },
};
