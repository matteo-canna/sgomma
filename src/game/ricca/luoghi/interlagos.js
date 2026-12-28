import { loggia, reticolo, gara, circuito, bianco, acciaio, vetro, boxVetrati } from './codex-comuni.js';

const ambiente = {
  curve: [[0.079, 'S DO SENNA'], [0.153, 'CURVA DO SOL'], [0.328, 'DESCIDA DO LAGO'], [0.495, 'FERRADURA'], [0.541, 'LARANJINHA'], [0.569, 'PINHEIRINHO'], [0.634, 'BICO DE PATO'], [0.676, 'MERGULHO'], [0.773, 'JUNÇÃO'], [0.843, 'SUBIDA DOS BOXES']],
  ponti: [0.257, 0.43, 0.965],
  nome: 'INTERLAGOS', luogo: 'SÃO PAULO', livrea: ['#104a41', '#edeadd', '#325781'],
  bandiera: ['#168047'], seme: 388, alberi: 1160, altezza: 17, nuvolosita: 0.88,
  filari: [[435, 145, 475, -184, 1], [51, -367, 161, -463, 0], [186, 276, 350, 176, 2]],
  cielo: ['#e1e2d9', '#8baac1', '#5179a2'], suolo: ['#465b2e', '#687e3d', '#88a454'],
  luce: { sun: ['#ffedd4', 3.78], fog: ['#c7cfd1', 140, 733] },
  ricetta: { seats: ['#245b86', '#ddb540'], runoff: '#367451', curb: ['#dcbf38', '#32754c'],
    crowd: ['#174963', '#e7cc45', '#efda66', '#e3e3de', '#30724d'], tint: { g: ['#638345', 0.37] },
    pool: { c: ['#529896', '#205773'] } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera } = circuito(k, ambiente); yield;
    // Moduli sfalsati secondo la quota dei box.
    fila(-44, -142, 15, 14, (s, i) => {
      if (i % 3 === 1) bandiera(s, 4, 15.8, 0, 6);
      boxVetrati(s, -1, 14, 14, '#335f9e');
      // I garage comuni terminano prima delle logge.
      if (i < 4 || i > 12) {
        s.box('#495057', 11, 3, 0, 13, 14, 14);
        s.box(s.pannello('vetri'), 17.6, 8, 0, 0.4, 3.2, 14);
        for (const z of [-14 / 4, 14 / 4]) {
          s.box('#252e36', 17.6, 2, z, 0.45, 6, 14 / 2 - 0.6);
          for (let j = 0; j < 5; j++) s.box(acciaio, 17.9, j + 0.4, z, 0.15, 0.12, 14 / 2 - 0.6);
        }
      }
      loggia(s, 12, -1, 14, 11, '#285580');
      s.box(bianco, 11, 15.6, 0, 32, 0.8, 14);
      s.box('#25754b', 27, 15.3, 0, 0.35, 1.1, 14);
      s.box('#edbf34', 27.1, 15.8, 0, 0.35, 0.28, 14);
      reticolo(s, 3, 15, 0, 24, 0, 1.2, acciaio);
    });
    // Mattoni a vista, intonaci pastello e riserve d'acqua sui tetti.
    for (const [x, z] of [[-98, -169], [-125, 68], [405, 86], [409, -318]]) {
      for (let j = 0; j < 84; j++) {
        const a = x + j % 12 * 10, b = z + Math.floor(j / 12) * 10;
        if (a > -64 && a < 0 && b > -164 && b < 90) continue;
        if (k.place.kind(a * k.place.f, b) === 'f') continue;
        const s = sito(a, b, 5.8, true);
        if (!s) continue;
        const torre = j % 29 === 0, h = torre ? 48 : 4 + Math.floor(k.rnd() * 3) * 3;
        s.box(torre ? bianco : k.pick(['#bb6f55', '#edcc96', '#c18762', '#eee2cf', '#86b4bd']), 0, h / 2 - 3, 0, 8, h + 6, 8);
        for (let y = h - 1.5; y > 0; y -= 3) s.box(s.pannello('vetri'), 0, y, 0, 8.2, 1.24, 5.7);
        s.box(acciaio, 0, h, 0, 8.5, 0.4, 8.5);
        if (torre) for (let y = 4; y < h; y += 3) {
          s.box(bianco, 0, y, 0, 9, 0.32, 9);
          s.box(s.pannello('vetri'), 0, y + 1.4, 0, 8.3, 1.7, 8.3);
        }
        else {
          s.box(vetro, 0, h - 1.6, 0, 5, 1.25, 8.22);
          s.box('#aa6045', 0, h + 0.25, 0, 8.6, 0.24, 8.5).rotation.x = 0.045;
        }
        if (!torre && j % 3 === 0) {
          s.box('#6e4a35', 0, h + 0.81, 1, 0.13, 1.9, 0.13);
          s.disco('#c4bcb2', 0, h + 1.7, 1, 0.91, 0.19, 0.91).rotation.z = 0.93;
          s.box('#93563c', -3, h + 0.77, -2, 1.13, 1.55, 1.18);
        }
        if (j % 4 === 0) s.disco('#36709d', 1, h + 0.8, 1, 1, 1.5, 1);
      }
    }

    // Volumi a gradoni lungo la salita, sopra il muretto esterno.
    for (let j = 0; j < 8; j++) {
      const q = k.track.at(k.L - 102 - j * 24.5, -46 * k.place.f);
      const s = sito(q.x * k.place.f, q.z, 12, true);
      if (!s) continue;
      s.g.rotation.y = q.h;
      const b = s.box;
      b('#535e63', 1, 0.7, 0, 14, 8.5, 23.8);
      b(s.pannello('spalti'), 0, 7.8, 0, 16, 0.55, 23.5).rotation.z = 0.54;
      for (const z of [-11.5, 11.5]) {
        b(acciaio, 6, 6, z, 0.38, 17.6, 0.4);
        b('#c0c4c6', 0, 8, z, 16.3, 0.6, 0.93).rotation.z = 0.54;
      }
      b('#365d48', -7.2, 3.3, 0, 0.55, 1.9, 23.5);
      b('#efc745', -7.5, 4.1, 0, 0.19, 0.32, 23.5);
      if (j % 2 === 0) bandiera(s, 6, 14.7, -11.5, 5.1);
    }
    // Profili residenziali sullo sfondo oltre il bacino.
    const r = k.seeded(1288);
    for (const [x, z] of [[455, 51], [474, -47], [231, -544], [0, 298]]) {
      for (let j = 0; j < 6; j++) {
        const s = sito(x + j * 18, z + r() * 35, 10.2, true);
        if (!s) continue;
        const h = Math.round(7 + r() * 12) * 3;
        s.box(s.pannello('vetri'), 0, h / 2 - 3, 0, 13, h + 6, 12);
        for (let y = 3; y <= h; y += 3) s.box('#d3cdc1', 0, y, 0, 14.54, 0.56, 12.35);
        for (const v of [-5, 5]) s.box('#ad9b89', 0, h / 2, v, 14.1, h + 2, 1.52);
        s.box('#bdbaae', 1, h + 1.25, 0, 8, 3, 7);
      }
    }
    // I quartieri continuano oltre il limite di dettaglio della cartografia.
    // Una sola facciata con finestre, balconi, ombra degli aggetti e tende.
    const carta = k.face(384, 512, (c) => {
      const rett = (t, u, v, w, h) => { c.fillStyle = t; c.fillRect(u, v, w, h); };
      rett('#c4b8aa', 0, 0, 384, 512);
      for (let j = 0; j < 12; j++) {
        const y = j * 42;
        rett('#776b60', 0, y, 384, 6);
        for (let i = 0; i < 8; i++) {
          const x = i * 48;
          const t = ['#54646c', '#9c978b', '#64574e', '#e7dcba', '#263546'][Math.floor(r() * 5)];
          rett('#4f5557', x + 7, y + 7, 34, 26);
          rett(t, x + 9, y + 11, 30, 21);
          rett('#cfcdc8', x + 23, y + 11, 1, 21);
        }
        rett('#ded4c7', 0, y + 34, 384, 7);
        rett('#ede6d9', 34, y, 49, 42);
        rett('#a6988c', 305, y, 47, 42);
      }
    });
    const facciate = ['#e1cfc3', '#e3e3da', '#dbc699', '#bd9280'].map((c) => k.std(c, { map: carta }));
    for (const [x, z, a] of [[-189, 262, 1.36], [83, 370, 1.6], [528, 212, 0.04], [525, -79, 0.13],
      [381, -566, 1.7], [47, -525, 1.2], [-209, -190, -0.02]]) {
      for (let j = 0; j < 24; j++) {
        const d = (j - 12) * 21, u = x + d * Math.sin(a) + 52 * r(), v = z + d * Math.cos(a) + 58 * r();
        if (k.place.kind(u * k.place.f, v) === 'f') continue;
        const s = sito(u, v, 11, true);
        if (!s) continue;
        const h = 15 + Math.floor(r() ** 2 * 22) * 3, w = 12 + r() * 6;
        s.g.rotation.y = (a + r() * 0.31) * k.place.f;
        s.box(facciate[j % 4], 0, h / 2 - 3, 0, w, h + 6, 12);
        s.box('#cac0b2', 0, h, 0, w + 0.6, 0.73, 12.52);
        s.box('#b1a99e', 2, h + 1.2, 0, 6, 3.2, 8);
        if (j % 4 === 1) s.box('#756f6b', 1, h + 5, 0, 0.29, 9.2, 0.29);
      }
    }
    yield* fine();
  },
};
