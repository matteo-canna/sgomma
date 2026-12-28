import { loggia, reticolo, gara, circuito, bianco, acciaio, vetro } from './codex-comuni.js';

const ambiente = {
  curve: [[0.041, 'T1'], [0.255, 'T5'], [0.333, 'T7'], [0.445, 'T9'], [0.49, 'T10'], [0.654, 'LA MONUMENTAL'], [0.749, 'T15'], [0.848, 'T18'], [0.93, 'T22']],
  ponti: [0.154, 0.54, 0.97],
  nome: 'MADRID', luogo: 'ESPAÑA', livrea: ['#232f43', '#ece7d9', '#ae2c39'],
  bandiera: ['#aa242d', '#edbd36', '#edbd36', '#aa242d'], seme: 295, alberi: 320, altezza: 11,
  nuvolosita: 0.24, pini: true, sole: [-0.73, 0.51, 0.45], righe: 0.045,
  filari: [[-95, 190, -415, 198, 1], [-49, -225, -317, -267, 1]],
  cielo: ['#efe1ca', '#84aace', '#3871a8'], suolo: ['#907341', '#ac9159', '#c4ae79'],
  luce: { sun: ['#ffe6c3', 3.69], fog: ['#e1d6c6', 160, 990] },
  ricetta: { look: (b) => ({
    style: b.h >= 15 || (b.area > 650 && Math.abs(b.z) < 190) ? 'vetro' : b.area > 1500 ? 'capannone' : 'casa',
    c: b.h >= 15 ? '#b7c8ce' : '#cbbfb1', roof: 'piatto', rc: '#989a9a',
  }), tint: { g: ['#a79057', 0.46], d: ['#c5a36d', 0.54] }, seats: ['#ac293c', '#d2ad54'], runoff: '#64676a' },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, insegna } = circuito(k, ambiente); yield;
    fila(-38, -92, 12, 16, (s, i) => {
      loggia(s, 9, -1, 16, 11, '#993333');
      s.box(s.pannello('vetri'), 0, 18, 0, 19, 7, 16);
      s.box(bianco, 1, 22, 0, 22, 1, 16);
      s.box(i % 4 ? '#cec8b6' : '#b83335', 10, 18, -7, 2, 7, 2);
      reticolo(s, 11, 21, -6, 11, -1, 1.1, acciaio);
      s.box('#e2e4df', 16, 21, 0, 12, 0.4, 16).rotation.z = -0.09;
    });
    // Lucernari e fasce di colore dei padiglioni sui due lati del viale.
    for (const b of k.place.buildings) {
      if (b.x * k.place.f > -85 || b.x * k.place.f < -365 || Math.abs(b.z) > 176 || b.h < 12) continue;
      const s = sito(b.x * k.place.f, b.z, 26, false, false);
      if (!s) continue;
      const h = b.h;
      // Mantieni il volume cartografato sotto i lucernari.
      for (let i = 0; i < b.p.length; i++) {
        const [x, z] = b.p[i], [u, v] = b.p[(i + 1) % b.p.length], l = Math.hypot(u - x, v - z);
        if (l < 12 || Math.min(k.D(x, z), k.D(u, v), k.D((u + x) / 2, (v + z) / 2)) < k.wall + 6) continue;
        const a = Math.atan2((u - x) * k.place.f, v - z);
        for (let j = 0; j < Math.floor(l / 9); j++) {
          const t = (j + 0.5) * 9 / l, X = (x + (u - x) * t - b.x) * k.place.f, Z = z + (v - z) * t - b.z;
          s.box(s.pannello('vetri'), X, h * 0.6, Z, 0.9, h * 0.53, 8.7).rotation.y = a;
          s.box(bianco, X, h - 1, Z, 1.4, 1, 9).rotation.y = a;
          s.box('#354553', X, h * 0.34, Z, 1.45, 0.55, 9).rotation.y = a;
          s.box(j % 4 === 0 ? '#a82f39' : '#b6b9b8', X, h * 0.46, Z, 1.66, h * 1.13, 0.58).rotation.y = a;
          if (j % 4 === 0) {
            s.box('#283846', X, 1.3, Z, 1.41, 5.3, 7.5).rotation.y = a;
            s.box('#d1d1cb', X, 4.1, Z, 6, 0.39, 8.6).rotation.y = a;
          }
        }
      }
      for (let j = -2; j <= 2; j++) {
        s.box(vetro, 7 * j, h + 1, 0, 4, 2, 30);
        s.box(bianco, 7 * j, h + 2, 0, 4, 0.4, 30).rotation.z = 0.22;
      }
    }
    // Quattro profili differenti nello skyline.
    [111, 106, 98, 102].forEach((h, i) => {
      const s = sito(-225 - i * 42, -415 + 14 * i, 16);
      if (!s) return;
      s.box(s.pannello('vetri'), 0, h / 2 - 4, 0, 18, h + 8, 16);
      for (let y = 7; y < h; y += 4) s.box(acciaio, 0, y, 0, 18.4, 0.5, 16.4);
      if (!i) for (const x of [-9, 9]) s.box(bianco, x, h / 2, 0, 3, h + 18, 19);
      s.box(bianco, 0, h + (i ? 0 : 9), 0, 21, 2, 19);
    });

    // Ingresso nord del centro congressi. Il portico a lame scandisce l'asse dei padiglioni.
    const nord = sito(-352, 16, 22);
    if (nord) {
      nord.libera(); nord.g.rotation.y = -0.087 * k.place.f;
      const b = nord.box;
      b('#e5dfce', 0, 6, 0, 27, 24, 86);
      b(nord.pannello('vetri'), -13, 9.5, 0, 2.4, 17.4, 86);
      for (let z = -42; z <= 42; z += 2) b(z % 8 ? '#bcbfc3' : '#9a2437', -14.4, 10, z, 2, 17.4, 0.37).rotation.y = -0.5;
      b(bianco, 0, 18.6, 0, 30, 1.24, 88);
      for (const y of [5.5, 19.2]) b(bianco, -16, y, 0, 4.6, 0.69, 60);
      for (const z of [-25, -12, 0, 12, 25]) b('#565e68', -17, 1, z, 0.55, 9, 0.55);
      insegna(nord, -15.67, 13, 0, 28, 3.36, -Math.PI / 2);
    }
    // Pennoni all'ingresso del quartiere fieristico.
    for (let i = 0; i < 13; i++) {
      const s = sito(-98 - 15 * i, -175, 3, true);
      if (s) bandiera(s, 0, -0.5, 0, 11.6 + i % 2);
    }
    yield* fine();
  },
};
