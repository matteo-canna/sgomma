// Pianeta Terra: ciò che rende mosse le sue piste. Salti, scorciatoie, cubi e slancio, in metri dal via; la strada sta in tracks.js.
// Il mondo modellato (modelli/albero, modelli/gola.py) legge da qui: se si sposta un salto o una scorciatoia va ricostruito.

/** `slancio`: quanto si va più forte che sulle altre piste, con sterzo e freno in proporzione. */
const SLANCIO = 1.28;
const cut = (length, from, to, more) => [{ from: from / length, to: to / length, ...more }];

export const TERRA = {
  albero: {
    slancio: SLANCIO, forma: 3,
    leaps: [
      { kind: 'radice', d: 318, skew: 0.22 }, { kind: 'radice', d: 344, skew: -0.16 }, { kind: 'radice', d: 370, skew: 0.1 },            // le radici grosse, prima del tronco caduto
      { kind: 'gradini', d: 448, len: 22, h: 1.2, n: 3 },                                            // giù per i gradini dentro il tronco
      { kind: 'pedana', d: 1700, lat: -8, w: 8 }, { kind: 'pedana', d: 1700, lat: 8, w: 8 },         // dal ramo alla chioma
      { kind: 'fossato', d: 2112, h: 1.4, gap: 12 },                                                 // il ramo spezzato
      { kind: 'fungo', d: 2440, lat: -7 }, { kind: 'fungo', d: 2462, lat: 6 }, { kind: 'fungo', d: 2486, lat: -3 },
      { kind: 'fossato', d: 3158, h: 1.5, gap: 13, acqua: true },                                                 // il ruscello
      { kind: 'radice', d: 70, cut: 0, h: 0.5, skew: 0.3 }, { kind: 'pedana', d: 128, cut: 0, w: 8, h: 1.3 },
    ],
    cuts: cut(3781.13, 3330, 3650, { side: -1, turn: [0.15, 0.55], half: 5.4, pads: [0.16, 0.78] }),            // il sentiero nel bosco
    cubi: [
      [150, 'fila', 7], [215, 'onda', 6, { a: 7 }], [285, 'punta', 7], [357, 'fila', 5], [420, 'anello', 8], [452, 'coda', 3, { lat: -7 }], [452, 'coda', 3, { lat: 7 }], [560, 'punta', 7], [620, 'scala', 6],
      [700, 'fila', 7], [760, 'onda', 7, { a: 7 }], [850, 'coda', 4, { lat: -8 }], [850, 'coda', 4, { lat: 8 }], [930, 'punta', 7], [1020, 'anello', 8], [1095, 'fila', 5],
      [1160, 'coda', 4, { lat: 4 }], [1230, 'scala', 5], [1300, 'fila', 5], [1380, 'onda', 6], [1450, 'punta', 5], [1530, 'fila', 5], [1590, 'coda', 4], [1660, 'punta', 7],
      [1724, 'fila', 3, { a: 3, lat: -8, y: 4 }], [1724, 'fila', 3, { a: 3, lat: 8, y: 4 }], [1790, 'anello', 10, { a: 8 }], [1850, 'fila', 9], [1930, 'onda', 8, { a: 9 }], [2010, 'scala', 7], [2075, 'punta', 5],
      [2140, 'fila', 5, { a: 3.6, y: 2.6 }], [2205, 'coda', 4, { lat: -5 }], [2205, 'coda', 4, { lat: 5 }], [2270, 'fila', 6], [2340, 'onda', 6], [2410, 'punta', 6],
      [2457, 'fila', 1, { lat: -7, y: 3.2 }], [2479, 'fila', 1, { lat: 6, y: 3.2 }], [2503, 'fila', 1, { lat: -3, y: 3.2 }], [2550, 'anello', 8], [2620, 'fila', 7], [2700, 'scala', 6], [2790, 'punta', 7], [2870, 'onda', 7],
      [2950, 'fila', 7], [3030, 'anello', 9, { a: 7 }], [3110, 'punta', 7], [3187, 'fila', 5, { a: 3.6, y: 2.6 }], [3250, 'coda', 4, { lat: 6 }], [3300, 'scala', 6],
      [3400, 'fila', 7], [3480, 'onda', 7, { a: 7 }], [3560, 'punta', 7], [3640, 'anello', 8], [3720, 'fila', 7],
      [44, 'coda', 2, { cut: 0 }], [152, 'fila', 1, { cut: 0, y: 3.8 }], [194, 'fila', 2, { a: 3, cut: 0 }],
    ],
  },
  gola: {
    slancio: SLANCIO, forma: 1,
    leaps: [
      { kind: 'pedana', d: 612, w: 12 },                                                             // in mezzo al ponte sospeso
      { kind: 'gradini', d: 1150, len: 22, h: 1.8, n: 3 },                                           // le cenge
      { kind: 'fossato', d: 1575, h: 1.5, gap: 13, acqua: true },                                                 // il guado
      { kind: 'radice', d: 1712, skew: -0.2 }, { kind: 'radice', d: 1738, skew: 0.14 }, { kind: 'radice', d: 1764, skew: -0.08 },         // tronchi portati dal fiume
      { kind: 'fossato', d: 2520, h: 1.5, gap: 13 },                                                 // il viadotto spezzato
      { kind: 'radice', d: 3655, skew: 0.18 }, { kind: 'radice', d: 3681, skew: -0.2 },
      { kind: 'fossato', d: 88, cut: 0, h: 1.3, gap: 10 },
    ],
    cuts: cut(3957.01, 2680, 3050, { side: -1, turn: [0.15, 0.55], half: 5.4, pads: [0.24, 0.82] }),            // il ponticello di tronchi
    cubi: [
      [120, 'punta', 7], [190, 'fila', 7], [255, 'onda', 7], [330, 'anello', 8], [410, 'scala', 6], [480, 'coda', 3, { lat: -5 }], [480, 'coda', 3, { lat: 5 }], [545, 'fila', 5],
      [636, 'fila', 3, { a: 3.4, y: 4 }], [690, 'punta', 5], [760, 'fila', 7], [830, 'onda', 7], [900, 'anello', 8], [970, 'scala', 6], [1040, 'fila', 7], [1100, 'punta', 7], [1155, 'coda', 3, { lat: -7 }], [1155, 'coda', 3, { lat: 7 }],
      [1250, 'fila', 7], [1310, 'onda', 7], [1385, 'fila', 5], [1450, 'anello', 8], [1520, 'punta', 7], [1604, 'fila', 5, { a: 3.6, y: 2.6 }], [1645, 'scala', 6], [1727, 'fila', 5], [1800, 'punta', 5], [1850, 'fila', 4],
      [1910, 'onda', 7], [1985, 'anello', 8], [2060, 'fila', 7], [2130, 'scala', 6], [2200, 'punta', 7], [2270, 'onda', 7], [2340, 'fila', 7], [2410, 'coda', 4, { lat: -5 }], [2410, 'coda', 4, { lat: 5 }], [2480, 'punta', 5],
      [2549, 'fila', 5, { a: 3.6, y: 2.6 }], [2600, 'fila', 5], [2640, 'onda', 6, { a: 5 }], [2730, 'scala', 5], [2800, 'fila', 5], [2870, 'anello', 8], [2940, 'fila', 7], [3000, 'punta', 7], [3080, 'onda', 6], [3160, 'fila', 5],
      [3230, 'scala', 5], [3310, 'coda', 4, { lat: -6 }], [3310, 'coda', 4, { lat: 6 }], [3390, 'fila', 7], [3450, 'punta', 7], [3520, 'fila', 5], [3600, 'onda', 6], [3668, 'fila', 5], [3720, 'anello', 8], [3790, 'punta', 7], [3860, 'fila', 7],
      [44, 'coda', 2, { cut: 0 }], [116, 'fila', 1, { cut: 0, y: 2.6 }], [198, 'fila', 2, { a: 3, cut: 0 }],
    ],
  },
};
