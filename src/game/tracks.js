import { FIELD } from './campo.js';
import { newMoverNames, newTracks } from '../contenuti/index.js';
import FORMULA from '../contenuti/formula.json' with { type: 'json' };
import MOTO from '../contenuti/moto.json' with { type: 'json' };

// Scorciatoie: tagliano l'interno di una curva fra due punti del giro (`from`, `to`), dal lato `side` (1 = destra). `pads`: strisce turbo, in frazioni del corridoio.
const CUTS = { giungla: [{ from: 0.354, to: 0.513, side: 1, pads: [0.3, 0.65] }], spiaggia: [{ from: 0.162, to: 0.268, side: -1, pads: [0.3, 0.65] }], circo: [{ from: 0.166, to: 0.256, side: -1 }], vulcano: [{ from: 0.323, to: 0.489, side: 1 }] };
/**
 * Tutte le piste hanno la taglia della Foresta: strada larga, saliscendi, curve inclinate. Qui c'è il carattere di ognuna.
 * `size`: quanto si allunga il tracciato; `soft`: quanto si ammorbidiscono le curve (meno = più strette); `waves` = [esse, metri di lato]; `hills` = [frazione di giro, quota].
 */
const GRAND = {
  prato: { size: 1.32, hills: [[0, 0], [0.1, 0], [0.25, 7], [0.4, 2], [0.56, 10], [0.71, 3], [0.87, 0]] },                                       // colline dolci
  deserto: { size: 1.2, hills: [[0, 0], [0.1, 0], [0.22, 8], [0.33, 2], [0.45, 11], [0.57, 4], [0.71, 12], [0.87, 0]] },                         // dune, una dopo l'altra
  ghiaccio: { size: 1.36, hills: [[0, 0], [0.1, 0], [0.36, 13], [0.6, 14], [0.88, 0]] },                                                         // si sale piano, poi una lunga discesa
  spiaggia: { size: 1.3, soft: 12, waves: [6, 21], hills: [[0, 0], [0.11, 0], [0.27, 6], [0.42, 1], [0.57, 8], [0.72, 3], [0.88, 0]] },            // scogliere basse sul mare
  notte: { size: 1.26, soft: 14, waves: [6, 17], hills: [[0, 0], [0.1, 0], [0.3, 12], [0.44, 6], [0.64, 15], [0.87, 0]] },
  vulcano: { size: 1.24, soft: 14, waves: [6, 12], hills: [[0, 0], [0.1, 0], [0.32, 9], [0.5, 18], [0.66, 16], [0.88, 0]] },                       // si sale fino al cratere
  ciliegi: { size: 1.3, soft: 12, waves: [6, 22], hills: [[0, 0], [0.1, 0], [0.3, 8], [0.5, 13], [0.7, 5], [0.88, 0]] },
  giungla: { size: 1.3, soft: 14, waves: [6, 12], hills: [[0, 0], [0.1, 0], [0.22, 8], [0.36, 3], [0.53, 13], [0.7, 6], [0.88, 0]] },
  sapone: { size: 1.28, soft: 14, waves: [5, 24], hills: [[0, 0], [0.1, 0], [0.3, 7], [0.48, 3], [0.67, 10], [0.88, 0]] },
  autunno: { size: 1.24, soft: 14, waves: [6, 18], hills: [[0, 0], [0.1, 0], [0.21, 9], [0.35, 3], [0.51, 15], [0.68, 8], [0.88, 0]] },
  merenda: { size: 1.38, soft: 12, waves: [6, 21], hills: [[0, 0], [0.1, 0], [0.28, 11], [0.46, 11], [0.62, 3], [0.75, 8], [0.89, 0]] },            // strati di torta
  formaggio: { size: 1.32, hills: [[0, 0], [0.1, 0], [0.22, 8], [0.35, 2], [0.5, 12], [0.64, 5], [0.76, 9], [0.89, 0]] },                         // crateri
  circo: { size: 1.26, soft: 14, waves: [6, 18], hills: [[0, 0], [0.1, 0], [0.26, 9], [0.41, 3], [0.56, 12], [0.71, 5], [0.88, 0]] },
};
/** Porta una pista alla taglia nuova: ciò che stava di lato si allarga con la strada. */
function grand(def) {
  const g = GRAND[def.id]; if (!g) return def; const { size, ...rest } = g, W = 1.6, r = (v) => Math.round(v * W * 10) / 10;
  return { ...def, half: 16, wall: 21, pace: 1.1, bank: 9, ...rest, points: def.points.map(([x, z]) => [x * size, z * size]), pads: def.pads.map((o) => ({ ...o, lat: r(o.lat) })), ramps: def.ramps.map((o) => ({ ...o, lat: r(o.lat), w: r(o.w) })), movers: def.movers.map((o) => ({ ...o, amp: Math.min(13, r(o.amp)), speed: o.speed * 0.75, ...(o.lat ? { lat: r(o.lat) } : {}) })) };
}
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
    // Pista larga, con saliscendi, curve inclinate e un ponte sopra la gola. `half` = mezza strada, `wall` = barriera, `hills` = [frazione di giro, quota], `bank` = quanto si inclinano le curve, `pace` = quanto si corre di più.
    id: 'foresta', name: 'Foresta', theme: 'foresta', grip: 1, mover: 'tronco', half: 16, wall: 21, pace: 1.1, bank: 9,
    points: [
      [0, -110], [0, -40], [0, 40], [2, 110], [34, 164], [92, 176], [140, 140], [150, 78], [186, 32], [246, 34], [282, 84], [330, 124],
      [386, 104], [402, 44], [390, -20], [360, -80], [300, -112], [220, -112], [150, -112], [104, -142], [76, -196], [28, -206], [2, -168],
    ],
    hills: [[0, 0], [0.09, 0], [0.24, 10], [0.33, 5], [0.46, 17], [0.7, 17], [0.86, 0]], bridges: [{ from: 0.572, to: 0.637, deep: 18, lake: [318, 4, 32] }],
    pads: [{ f: 0.3, lat: 6 }, { f: 0.612, lat: -8 }, { f: 0.612, lat: 8 }], ramps: [{ f: 0.745, lat: 0, w: 16 }], movers: [{ f: 0.12, amp: 12, speed: 0.6 }, { f: 0.835, amp: 12, speed: 0.7 }],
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
].map(grand);
/** Le piste degli altri pianeti: si corrono solo dal loro GP. `start`: metri da togliere davanti, perché la linea stia dov'è nel disegno. */
export const PLANET_TRACKS = [
  {"id":"albero","name":"Grande albero","theme":"albero","half":20,"wall":24.5,"pace":1.1,"bank":9,"soft":16,"glide":22,"points":[[0,0],[0,60],[0,125],[22,200],[90,245],[170,240],[225,232],[280,235],[350,232],[420,215],[495,190],[556,128],[572,50],[556,-30],[506,-78],[456,-70],[432,-20],[423.3,47.6],[411.1,71.1],[387.6,83.3],[351.7,73.7],[336,40],[351.7,6.3],[387.6,-3.3],[418.1,18],[421.3,55],[398.6,79.9],[360,88],[290,100],[241,140],[231,205],[218,275],[170,322],[95,310],[62,245],[90,180],[150,130],[202.5,75],[225,5],[260,-60],[335,-98],[415,-122],[490,-108],[555,-62],[622,-78],[642,-150],[598,-222],[522,-262],[430,-262],[355,-232],[285,-205],[215,-215],[145,-248],[75,-258],[18,-215],[0,-150],[0,-75]],"pads":[{"f":0.0344,"lat":-6},{"f":0.0344,"lat":6},{"f":0.1388,"lat":0},{"f":0.2116,"lat":-6},{"f":0.2116,"lat":6},{"f":0.2645,"lat":0},{"f":0.4258,"lat":0},{"f":0.5065,"lat":-9},{"f":0.5065,"lat":9},{"f":0.5818,"lat":0},{"f":0.7194,"lat":0},{"f":0.8622,"lat":0}],"ramps":[],"movers":[],"grip":1,"hills":[[0,0],[0.0333,0],[0.054,2],[0.0754,6],[0.0965,9],[0.1111,8],[0.1259,4],[0.1444,0],[0.1634,-4],[0.1841,-6],[0.2071,-5],[0.2282,-2],[0.2497,0],[0.2679,1],[0.2814,2],[0.2962,4],[0.3142,7],[0.3211,10],[0.3282,13],[0.338,17],[0.3478,21],[0.3576,25],[0.3674,29],[0.3771,33],[0.3869,37],[0.3959,41],[0.4062,45],[0.425,48],[0.4417,50],[0.4591,51],[0.4779,52],[0.4956,52],[0.5155,50],[0.5348,46],[0.5533,42],[0.5739,37],[0.594,32],[0.6133,28],[0.6329,25],[0.6551,23],[0.6771,21],[0.6972,19],[0.7181,17],[0.7363,14],[0.7559,10],[0.7781,5],[0.8008,1],[0.8252,0],[0.8463,0],[0.8662,1],[0.885,3],[0.9053,3],[0.9241,1],[0.9429,0],[0.9804,0]],"widths":[[0,20,22.6],[0.0333,20,22.6],[0.054,18,22.5],[0.0754,17,21.5],[0.0965,13.5,15],[0.1111,12.5,14],[0.1259,13,14.5],[0.1444,17,18.8],[0.1634,19,20.8],[0.1841,18,19.8],[0.2071,16,17.8],[0.2282,16,17.8],[0.2497,16,20.5],[0.2679,15,19.5],[0.2814,13.5,15],[0.2962,13,14.5],[0.3959,13,14.5],[0.4062,13,14.6],[0.425,12.5,14.1],[0.4417,13.5,15.1],[0.4591,17,19.8],[0.4779,22,24.8],[0.4956,24,26.8],[0.5155,22,24.8],[0.5348,17,19.8],[0.5533,14,15.6],[0.5739,13,14.6],[0.594,13,14.6],[0.6133,15,16.8],[0.6329,17,18.8],[0.6771,17,18.8],[0.6972,16,17.8],[0.7181,16,17.8],[0.7363,17,18.8],[0.7559,17,18.8],[0.7781,19,23.5],[0.8008,21,25.5],[0.8252,21,25.5],[0.8463,16,20.5],[0.8662,15.5,20],[0.885,18,22.5],[0.9053,21,25.5],[0.9241,20,24.5],[0.9429,20,22.6],[0.9804,20,22.6]],"lands":[[0,"terra"],[0.0965,"legno"],[0.1444,"pietra"],[0.2497,"terra"],[0.2814,"legno"],[0.4062,"corteccia"],[0.4591,"foglie"],[0.5533,"corteccia"],[0.6133,"funghi"],[0.7781,"terra"]],"forma":2,"falls":[0.1547]},
  // La gola: sei incroci uno sopra l'altro e sei strettoie (`lanes`). Il canyon attorno lo costruisce modelli/gola.py: se cambia una misura qui, va rifatto.
  {"id":"gola","name":"La gola","theme":"gola","grip":1,"mover":null,"start":55,"half":17,"wall":21,"pace":1.1,"bank":9,"soft":20,"points":[[0,33],[0,100],[2,166],[33,232],[100,271],[183,262],[254,212],[291,139],[304,50],[305,-41],[325,-124],[390,-173],[465,-149],[495,-78],[457,-12],[382,12],[304,10],[224,3],[158,25],[138,86],[178,139],[249,138],[332,116],[423,113],[515,100],[596,125],[634,196],[613,274],[540,312],[457,299],[405,241],[390,158],[390,75],[397,-17],[402,-108],[407,-207],[390,-290],[324,-340],[241,-315],[179,-262],[125,-232],[58,-249],[50,-315],[116,-357],[191,-324],[224,-249],[199,-174],[136,-136],[66,-108],[17,-50]],"hills":[[0,0],[0.0329,0],[0.1415,28],[0.1769,28],[0.2477,18],[0.2729,17],[0.374,-6.5],[0.4524,-6.5],[0.6116,40],[0.6571,40],[0.7076,41.5],[0.7405,41.5],[0.8163,25],[0.8415,22],[0.93,0]],"lanes":[[0,0.0291,20,25],[0.978,1,20,25],[0.1327,0.1883,11,12.2],[0.3993,0.4296,12,14],[0.4675,0.4877,11.5,13.5],[0.6166,0.7152,13,14.2],[0.8036,0.834,12.5,15],[0.8845,0.9047,12,14]],"pads":[{"f":0.0278,"lat":6},{"f":0.0278,"lat":-6},{"f":0.1478,"lat":0},{"f":0.2388,"lat":6},{"f":0.2388,"lat":-6},{"f":0.3172,"lat":5},{"f":0.3172,"lat":-5},{"f":0.4271,"lat":0},{"f":0.5193,"lat":6},{"f":0.5193,"lat":-6},{"f":0.628,"lat":0},{"f":0.6785,"lat":5},{"f":0.6785,"lat":-5},{"f":0.7761,"lat":0},{"f":0.8554,"lat":5},{"f":0.8554,"lat":-5},{"f":0.9464,"lat":0}],"ramps":[],"movers":[]},
  ...FORMULA, // i circuiti del pianeta Formula: li scrive scripts/formula.mjs
  ...MOTO, // quelli del pianeta Moto: scripts/moto.mjs
];
/** Come la telecronaca chiama gli ostacoli. */
export const MOVER_NAMES = { pecora: 'una pecora', rotolacampo: 'un rotolacampo', palla: 'una palla di neve', granchio: 'un granchio gigante', fantasma: 'un fantasmino', tizzone: 'un tizzone ardente', tronco: 'un tronco che rotola', ...newMoverNames };
/** Come si corre una pista: nel GP sempre normale. Fuori dal GP, se è già fra le ultime corse, torna diversa: allo specchio, poi di notte. */
export const twistFor = (id, played, gp = false) => (gp ? '' : ['', '~specchio', '~notte'][played.filter((x) => x === id).length % 3]);
/** La stessa pista vista in altro modo: allo specchio (le curve si invertono) o di notte. */
export function variant(def, twist = '') {
  if (!twist) return def;
  const out = { ...def, base: def.id, id: def.id + twist };
  if (twist === '~notte') return ['notte', 'ghiaccio', 'formaggio', 'foresta'].includes(def.id) ? variant(def, '~specchio') : { ...out, name: `${def.name} di notte`, night: true };
  const flip = (l) => l.map((o) => ({ ...o, lat: -(o.lat ?? 0) })), cuts = def.cuts?.map((c) => ({ ...c, side: -c.side }));
  return { ...out, flipped: !def.flipped, name: `${def.name} allo specchio`, points: def.points.map(([x, z]) => [-x, z]), pads: flip(def.pads), ramps: flip(def.ramps), movers: flip(def.movers), ...(def.waves ? { waves: [def.waves[0], -def.waves[1]] } : {}), ...(cuts ? { cuts } : {}), ...(def.bridges ? { bridges: def.bridges.map((b) => ({ ...b, ...(b.lake ? { lake: [-b.lake[0], b.lake[1], b.lake[2]] } : {}) })) } : {}) };
}
/** Lo stadio del Kart-Calcio. Non è una pista: l'anello serve solo a schierare i kart in sala e sul podio. */
export const STADIUM = { id: 'campo', name: 'Stadio', theme: 'prato', grip: 1, mover: null, points: [[-15, -20], [-15, 0], [-15, 20], [-11, 32], [0, 37], [11, 32], [15, 20], [15, 0], [15, -20], [11, -32], [0, -37], [-11, -32]], pads: [], ramps: [], movers: [], arena: FIELD };
export const trackById = (id) => TRACKS.find((t) => t.id === id) ?? PLANET_TRACKS.find((t) => t.id === id);
