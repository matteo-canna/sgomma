// Suzuka: il luna park accanto alla pista, con la grande ruota e le montagne russe; colline di pini.
import { tools } from './comuni.js';
import { anello, loggia, reticolo, bianco, acciaio, gara, circuito } from './codex-comuni.js';

const ambiente = {
  nome: 'SUZUKA', luogo: 'MIE', livrea: ['#263650', '#f1ede2', '#a72c36'], bandiera: ['#f3f0e8'],
  curve: [[0.11, 'PRIMA CURVA'], [0.151, 'LE ESSE'], [0.233, 'CURVA 6'], [0.269, 'COLLINA'], [0.388, 'DEGNER'], [0.461, 'TORNANTE'], [0.637, 'SPOON'], [0.812, '130R'], [0.882, 'TRIANGOLO']],
  ponti: [0.675, 0.763],
  seme: 511, alberi: 1900, altezza: 15, abeti: true, misto: 1, ciliegi: true, giri: 900, vicino: 27, fitto: 1.3, bosco: 0.42, nuvolosita: 0.66, sole: [-0.4, 0.58, 0.71],
  filari: [[74, -190, 74, 190, 0], [-76, -190, -76, 190, 0], [66, 200, 40, 330, 0], [-60, -330, -30, -240, 0]],
  cielo: ['#e4e4dc', '#89abc2', '#4a769b'], suolo: ['#465d35', '#637d43', '#8b9f5a'],
  luce: { sun: ['#ffeed4', 3.62], fog: ['#d0d9da', 150, 840] },
  ricetta: { seats: ['#a72c36', '#dcd8cc'], crowd: ['#e9e5d9', '#a72c36', '#2f4a78', '#c9a848'], runoff: '#6d7278', curb: ['#ebe8dd', '#a93038'], wild: 1.6, stands: 16,
    casa: { muri: ['#e1dbcf', '#d4cec2', '#c7c2b8', '#eae6df'], tetti: ['#4d5560', '#3f4a58', '#6b7078', '#56606a'] } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    // Tribuna alta con la copertura bianca a onde, bordo blu.
    fila(43 * lato, -88, 11, 16, (s) => loggia(s, -10 * lato, lato, 16, 11, '#a72c36'));
    fila(-43 * lato, -106, 14, 15, (s, i) => {
      anello(s, 7 * lato, 15, '#263650', -lato);
      for (const v of [-1, 1]) s.box(bianco, 6 * lato, 23.4, v * 3.7, 26, 0.36, 7.8).rotation.x = v * 0.24;
      s.box('#2f4a78', 18.8 * lato, 23, 0, 0.5, 0.9, 15);
      reticolo(s, -6 * lato, 22.4, 7.4, 24 * lato, 0.6, 1.4, acciaio);
      if (i % 4 === 2) bandiera(s, -8 * lato, 22, 0, 6.5);
    });
    yield;
    const { put, THREE } = k, t = tools(k), { box, cyl, mat, white, steel, glass } = t;
    t.wheel(t.free(-42, -116, 24), 27, { rim: '#f4f4f2' }); yield;
    // montagne russe: binario rosso con un giro della morte e i cavalletti bianchi
    t.raise(t.free(40, -190, 34), 34, (g) => { const pts = [], n = 26; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push([Math.cos(a) * 32, 9 + 8 * Math.sin(a * 3 + 1) + 4 * Math.cos(a * 2), Math.sin(a) * 17]); } for (const o of [-0.7, 0.7]) g.add(t.pipe(pts.map(([x, y, z]) => [x * (1 + o / 32), y, z * (1 + o / 17)]), 0.22, mat('#d3202a', 0.4), 150, 6, true)); pts.forEach(([x, y, z], i) => { if (i % 1 === 0) g.add(put(cyl(0.22, 0.3, y, 6), white, x, y / 2, z)); }); g.add(put(new THREE.TorusGeometry(8, 0.24, 6, 40), mat('#2f7fd0', 0.4), 0, 9.2, 0), put(new THREE.TorusGeometry(8, 0.24, 6, 40), mat('#2f7fd0', 0.4), 0, 9.2, 1.4)); for (const s of [-1, 1]) g.add(put(cyl(0.3, 0.4, 14, 6), white, s * 9, 7, 0.7)); });
    yield; // giostra coi cavalli e torre delle sedie
    t.raise(t.free(-95, -170, 12), 12, (g) => { g.add(put(cyl(9, 9, 0.8, 26), mat('#e8c23a'), 0, 0.4, 0), put(cyl(0.6, 9.6, 4, 26), mat('#e85a9a', 0.5), 0, 8.4, 0), put(cyl(9.7, 9.7, 0.9, 26), white, 0, 6.2, 0), put(cyl(1.6, 1.6, 6, 14), mat('#f3d9a8'), 0, 3.4, 0), put(t.ball(0.8), mat('#e8c23a', 0.3, 0.6), 0, 10.8, 0)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.add(put(cyl(0.08, 0.08, 5.4, 5), mat('#e8c23a', 0.3, 0.6), Math.cos(a) * 7, 3.4, Math.sin(a) * 7), put(box(0.7, 1.1, 2), mat(['#ffffff', '#8fd0f0', '#f4b0c8'][i % 3]), Math.cos(a) * 7, 2.6, Math.sin(a) * 7, [0, -a, 0])); } });
    t.raise(t.free(-8, -247, 20), 20, (g) => { g.add(put(box(40, 22, 11), mat('#f0e8da'), 0, 11, 0), put(box(42, 1.2, 13), mat('#c8574a'), 0, 22.4, 0)); for (let f = 0; f < 6; f++) t.windows(g, 38, 3 + f * 3.4, 5.6, 11, 2.2, 1.9); g.add(put(box(14, 5, 8), glass, 0, 2.5, 8)); });
    t.raise(t.free(75, -110, 9), 9, (g) => { g.add(put(cyl(0.9, 1.1, 36, 12), mat('#2f7fd0', 0.4), 0, 18, 0), put(cyl(5, 3, 2, 18), mat('#f4c81e', 0.4), 0, 31, 0), put(cyl(0.1, 2.4, 4, 12), mat('#e8483c', 0.4), 0, 37.6, 0)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.add(put(cyl(0.05, 0.05, 12, 4), steel, Math.cos(a) * 6.4, 25, Math.sin(a) * 6.4), put(box(0.8, 0.9, 0.8), mat('#e8483c'), Math.cos(a) * 6.4, 18.8, Math.sin(a) * 6.4)); } });
    yield* fine();
  },
};
