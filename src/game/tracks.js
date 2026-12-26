import { FIELD } from './campo.js';
import { newMoverNames, newTracks } from '../contenuti/index.js';

// Scorciatoie: tagliano l'interno di una curva fra due punti del giro (`from`, `to`), dal lato `side` (1 = destra). `pads`: strisce turbo, in frazioni del corridoio.
const CUTS = { giungla: [{ from: 0.354, to: 0.513, side: 1, pads: [0.3, 0.65] }], spiaggia: [{ from: 0.162, to: 0.268, side: -1, pads: [0.3, 0.65] }], circo: [{ from: 0.166, to: 0.256, side: -1 }], vulcano: [{ from: 0.323, to: 0.489, side: 1 }] };
// Le piste: punti della curva, tema e sorprese. `f` = frazione di giro, `lat` = metri a destra del centro.
export const TRACKS = [
  {
    id: 'prato', name: 'Prato', theme: 'prato', grip: 1, mover: 'pecora',
    points: [
      [0, -80], [0, 0], [0, 75], [28, 128], [84, 142], [130, 108], [128, 52], [100, 6], [118, -44],
      [172, -58], [226, -46], [262, -88], [244, -146], [186, -168], [130, -140], [82, -152], [44, -180], [10, -146],
    ],
    pads: [{ f: 0.27, lat: 4 }, { f: 0.77, lat: -3 }], ramps: [{ f: 0.525, lat: 0, w: 9 }], movers: [{ f: 0.3, amp: 6, speed: 0.7 }, { f: 0.68, amp: 7, speed: 0.6 }],
    cuts: [{ from: 0.744, to: 0.877, side: 1, pads: [0.26, 0.5, 0.74] }],
  },
  {
    id: 'deserto', name: 'Deserto', theme: 'deserto', grip: 1, mover: 'rotolacampo',
    points: [
      [0, -70], [0, 10], [0, 90], [34, 142], [92, 146], [132, 104], [126, 48], [150, 0], [206, -4], [240, 44], [290, 72],
      [338, 36], [344, -30], [306, -84], [240, -98], [180, -122], [120, -118], [70, -150], [16, -136],
    ],
    pads: [{ f: 0.1, lat: 0 }, { f: 0.455, lat: 5 }, { f: 0.455, lat: -5 }, { f: 0.72, lat: 0 }], ramps: [{ f: 0.31, lat: 3, w: 8 }, { f: 0.745, lat: 0, w: 10 }], movers: [{ f: 0.24, amp: 9, speed: 0.9 }, { f: 0.55, amp: 9, speed: 1.1 }, { f: 0.9, amp: 8, speed: 1 }],
    cuts: [{ from: 0.0885, to: 0.186, side: -1 }],
  },
  {
    id: 'ghiaccio', name: 'Ghiaccio', theme: 'ghiaccio', grip: 0.4, mover: 'palla',
    points: [
      [0, -90], [0, 0], [0, 84], [-36, 136], [-98, 140], [-138, 96], [-136, 34], [-176, -8], [-236, -6],
      [-280, -50], [-276, -116], [-222, -152], [-160, -136], [-108, -164], [-50, -186], [-8, -148],
    ],
    pads: [{ f: 0.1, lat: 5 }, { f: 0.1, lat: -5 }, { f: 0.485, lat: 0 }], ramps: [{ f: 0.795, lat: 0, w: 10 }], movers: [{ f: 0.22, amp: 8, speed: 0.8 }, { f: 0.43, amp: 8, speed: 0.9 }, { f: 0.66, amp: 9, speed: 1 }, { f: 0.9, amp: 7, speed: 0.7 }],
  },
  ...newTracks.map((t) => (CUTS[t.id] ? { ...t, cuts: CUTS[t.id] } : t)),
];
/** Come la telecronaca chiama gli ostacoli. */
export const MOVER_NAMES = { pecora: 'una pecora', rotolacampo: 'un rotolacampo', palla: 'una palla di neve', granchio: 'un granchio gigante', fantasma: 'un fantasmino', tizzone: 'un tizzone ardente', ...newMoverNames };
/** La stessa pista vista in altro modo: allo specchio (le curve si invertono) o di notte. */
export function variant(def, twist = '') {
  if (!twist) return def;
  const out = { ...def, base: def.id, id: def.id + twist };
  if (twist === '~notte') return ['notte', 'ghiaccio', 'formaggio'].includes(def.id) ? variant(def, '~specchio') : { ...out, name: `${def.name} di notte`, night: true };
  const flip = (l) => l.map((o) => ({ ...o, lat: -(o.lat ?? 0) })), cuts = def.cuts?.map((c) => ({ ...c, side: -c.side }));
  return { ...out, name: `${def.name} allo specchio`, points: def.points.map(([x, z]) => [-x, z]), pads: flip(def.pads), ramps: flip(def.ramps), movers: flip(def.movers), ...(cuts ? { cuts } : {}) };
}
/** Lo stadio del Kart-Calcio. Non è una pista: l'anello serve solo a schierare i kart in sala e sul podio. */
export const STADIUM = { id: 'campo', name: 'Stadio', theme: 'prato', grip: 1, mover: null, points: [[-15, -20], [-15, 0], [-15, 20], [-11, 32], [0, 37], [11, 32], [15, 20], [15, 0], [15, -20], [11, -32], [0, -37], [-11, -32]], pads: [], ramps: [], movers: [], arena: FIELD };
export const trackById = (id) => TRACKS.find((t) => t.id === id);
