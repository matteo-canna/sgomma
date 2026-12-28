import { loggia, reticolo, gara, circuito, bianco, acciaio } from './codex-comuni.js';

const ambiente = {
  curve: [[0.268, 'T1'], [0.306, 'T3'], [0.458, 'T4'], [0.509, 'T6'], [0.588, 'ESES'], [0.704, 'T11'], [0.838, 'T12'], [0.875, 'ESTADIO'], [0.944, 'PERALTADA']],
  ponti: [0.157, 0.397, 0.795],
  nome: 'MÉXICO', luogo: 'CDMX', livrea: ['#174239', '#efefe5', '#ac2932'], bandiera: ['#f0eee3'],
  seme: 322, alberi: 1460, altezza: 20, nuvolosita: 0.56, sole: [-0.39, 0.78, 0.46],
  filari: [[-64, 165, -49, 484, 2], [-260, 415, -416, 369, 1], [62, 30, 67, 493, 0]],
  cielo: ['#e8e4d7', '#8baec9', '#4873a2'], suolo: ['#46603a', '#667e47', '#93a75a'],
  luce: { sun: ['#fff0d6', 3.78], fog: ['#d3d5d4', 132, 705] },
  ricetta: { seats: ['#275348', '#9b3337'], crowd: ['#164a39', '#e7e4d3', '#ac2828', '#263c50', '#d2ab82'],
    tint: { f: ['#2b5938', 0.37] }, runoff: '#25805a' },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, insegna } = circuito(k, ambiente); yield;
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
      // Due ordini di gradinate, divisi dal ballatoio di servizio.
      for (let j = 0; j < 10; j++) {
        const h = 2 + 1.65 * j, z = -8 + j * 1.6;
        s.box(j === 5 ? bianco : '#274c45', 0, h, z, 14 + j * 0.3, 2, 1.8);
        s.box('#60706c', 0, h / 2 - 2, z, 14 + j * 0.3, h + 4, 1.5);
      }
      for (const ordine of [0, 1]) {
        const z = -4.8 + ordine * 8, y = 7.61 + ordine * 8.25;
        s.box(s.pannello('spalti'), 0, y, z, 14.65 + ordine, 0.32, 11.55).rotation.x = -0.8;
        s.box('#b0b3ac', -7.08, y, z, 0.72, 0.52, 11.58).rotation.x = -0.8;
        s.box('#e1e1db', -6.68, y + 1, z, 0.12, 0.17, 11.58).rotation.x = -0.8;
        for (let j = -2; j <= 2; j++) s.box(acciaio, -6.68, y + j * 1.65 + 0.45, z + j * 1.6, 0.13, 1.3, 0.13);
      }
      if (i % 4 === 2) bandiera(s, 0, 18.1, 7, 7.8);
      if (i % 3 === 1) insegna(s, 0, 10.1, -2.94, 10.35, 1.28, Math.PI);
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
      // Anelli e nervature diagonali sulla cupola di rame.
      for (let i = 0; i < 32; i++) {
        const p = (t, a) => [61.1 * Math.sin(t) * Math.sin(a), 10 + 26 * Math.cos(t), 61.1 * Math.sin(t) * Math.cos(a)];
        const a = i * Math.PI / 16;
        for (let j = 1; j <= 5; j++) {
          const t = j * Math.PI / 12;
          palazzo.trave('#dfa566', 0.25, p(t, a), p(t, a + Math.PI / 16));
          palazzo.trave('#e2aa73', 0.24, p(t, a), p(t + Math.PI / 12, a + Math.PI / 16));
        }
      }
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        for (let j = 0; j < 6; j++) {
          const punto = (t) => [61 * Math.sin(a) * Math.sin(t), 10 + 26 * Math.cos(t), 61 * Math.cos(a) * Math.sin(t)];
          palazzo.trave('#ecad74', 0.6, punto(j * Math.PI / 12), punto((j + 1) * Math.PI / 12));
        }
      }
    }
    yield* fine();
  },
};
