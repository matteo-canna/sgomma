import { anello, reticolo, loggia, gara, circuito, bianco, acciaio } from './codex-comuni.js';

const ambiente = {
  curve: [[0.05, 'T1'], [0.1, 'T3'], [0.224, 'T6'], [0.299, 'T7'], [0.365, 'T8'], [0.407, 'T9'], [0.527, 'T12'], [0.569, 'T13'], [0.809, 'T14'], [0.88, 'T16']],
  ponti: [0.158, 0.465, 0.706],
  nome: 'SHANGHAI', luogo: 'JIADING', livrea: ['#202f43', '#ecebe6', '#a32836'], bandiera: ['#cd2634'],
  seme: 115, alberi: 940, altezza: 16, nuvolosita: 0.88,
  filari: [[-25, -346, -26, -140, 2], [173, -457, 183, -29, 1], [-299, 203, -141, 161, 2]],
  cielo: ['#e1e3df', '#8caabd', '#567e99'], suolo: ['#52603a', '#74864d', '#a3a967'],
  luce: { sun: ['#fff0d7', 3.08], fog: ['#d3dadd', 125, 620] },
  ricetta: { seats: ['#993444', '#e4af53'], crowd: ['#b52e39', '#476179', '#eee2d0', '#e7ac4e'], runoff: '#628b78' },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, insegna } = circuito(k, ambiente); yield;
    // Due gallerie sospese, con fascia continua di vetro.
    for (const z of [-112, 46]) {
      const a = sito(-44, z, 10), b = sito(44, z, 10);
      if (!a || !b) continue;
      const h = Math.max(a.y, b.y, ...[-9, 0, 9].map((d) => k.track.at(z + d).y)) + 25;
      for (const s of [a, b]) {
        const t = h - s.y;
        s.libera(); s.box(acciaio, 0, t / 2 - 3, 0, 7, t + 6, 14);
        s.box('#ba242e', 0, t - 3, 0, 8, 2, 15);
      }
      const base = h - a.y;
      insegna(a, 44, base + 2.55, -8.37, 28, 3.48, Math.PI);
      for (let x = 7; x < 88; x += 16) bandiera(a, x, base + 6.4, -6.8, 5);
      // Costole sotto il ponte e diagonali sulle due vetrate.
      for (let x = 0; x <= 88; x += 4) {
        a.box('#364754', x, base - 0.58, 0, 0.32, 0.65, 17);
        for (const z of [-8, 8]) a.trave(bianco, 0.16, [x, base, z], [x + 4, base + 6, z]);
      }
      for (const z of [-7, 7]) a.box('#b52b31', 44, base - 0.83, z, 95, 0.24, 0.42);
      a.box(a.pannello('vetri'), 44, h - a.y + 3, 0, 96, 6, 15);
      for (const y of [0, 6]) a.box(bianco, 44, h - a.y + y, 0, 98, 1, 18);
      for (let x = 0; x < 90; x += 4) a.box(acciaio, x, h - a.y + 3, 0, 0.3, 6, 15.4);
    }
    fila(-42, -88, 9, 16, (s) => loggia(s, 10, -1, 16, 11, '#b02a34'));
    fila(49, -93, 9, 17, (s) => {
      anello(s, -13, 17, '#ab2735');
      reticolo(s, 0, 23.8, 0, -31, -1, 1.5, bianco);
      s.box('#495e69', -15, 23.8, 0, 32, 0.55, 17);
      s.box(bianco, -31, 23.9, 0, 0.6, 1.2, 17);
      for (let j = -6; j <= 6; j += 3) s.box(acciaio, -15, 23.45, j, 31, 0.2, 0.15);
      s.disco(acciaio, 0, 10, 0, 1, 29, 1);
      s.cupola(bianco, -9, 24, 0, 23, 3, 12);
      for (const z of [-5, 5]) s.trave(acciaio, 0.4, [0, 12, 0], [-24, 24, z]);
    });

    // Lesene sui due nuclei scala e fasce vetrate sotto le gallerie.
    for (const z of [-112, 46]) for (const d of [-1, 1]) {
      const s = sito(44 * d, z, 9);
      if (!s) continue;
      const b = s.box;
      b(s.pannello('vetri'), -3.64 * d, 11, 0, 0.41, 22, 12);
      for (let y = 4; y <= 20; y += 4) b('#bcc6ce', -4 * d, y, 0, 0.8, 0.24, 13);
      for (const v of [-6.5, 6.5]) b('#475666', -4 * d, 9, v, 1.13, 26, 1);
    }
    // Dischi a loto sopra le tribune del tornante alla fine del lungo rettilineo.
    for (const [x, z, ang] of [[-2, -456, 0.14], [24, -457, 0.14], [50, -455, 0.14], [76, -451, 0.14], [102, -447, 0.14]]) {
      const s = sito(x, z, 13, true);
      if (!s) continue;
      s.g.rotation.y = -ang * k.place.f;
      s.box('#495057', 0, 1.8, 0, 26, 6.6, 11);
      s.box(s.pannello('spalti'), 0, 7.3, 0, 25.4, 0.4, 14.5).rotation.x = 0.55;
      s.disco(acciaio, 0, 8, -5, 0.55, 20, 0.55);
      s.cupola('#e5e6db', 0, 17.8, -2, 14, 2.4, 12);
      for (let j = 0; j < 10; j++) {
        const a = j * Math.PI / 5;
        s.trave(bianco, 0.18, [0, 14, -5], [13 * Math.sin(a), 18.4, 11 * Math.cos(a) - 2]);
      }
    }
    yield* fine();
  },
};
