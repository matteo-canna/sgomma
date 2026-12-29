// I 23 circuiti del pianeta Formula: la ricetta di ognuno (luce, terreno, alberi o palazzi, mare, notte) e l'arredo da corsa che hanno in comune.
import * as THREE from 'three';
import { bake, put, std } from './base.js';
import { LUOGHI } from './luoghi/tutti.js';

const DRY = ['#8f9a4a', '#a3a854', '#7c8a42'];
const LAWN = { kind: 'erba', c: ['#4f8a38', '#6fa648', '#93bd5e'], lo: [0.8, 0.9, 0.74], hi: [1.12, 1.08, 0.92], dry: [1.2, 1.08, 0.74], stripe: 0.16 }, PARCHED = { kind: 'erba', c: ['#8c8a48', '#a9a25a', '#c6b873'], lo: [0.86, 0.88, 0.76], hi: [1.1, 1.05, 0.92], dry: [1.14, 0.98, 0.72], stripe: 0.1 }, SAND = { kind: 'sabbia', c: ['#d9b984', '#e8cd9b', '#f4e0b6'], lo: [0.9, 0.86, 0.82], hi: [1.06, 1.03, 1], dry: [1, 0.92, 0.82], stripe: 0 }, PAVED = { kind: 'erba', c: ['#6f7378', '#83878c', '#979a9d'], lo: [0.9, 0.9, 0.92], hi: [1.06, 1.05, 1.04], dry: [1.04, 1.02, 0.98], stripe: 0 };
const TUFT = { n: 14000, c: ['#7fb04c', '#6e9f42', '#8fbc5a', '#649338'] };
/** Ore del giorno: sole, luce, cielo. */
const NOON = { sun: [-0.5, 0.72, 0.48], light: { hemi: ['#d2e8ff', '#a8a890', 1.05], sun: ['#fff0d2', 3.9], env: 0.62, fog: ['#cfe4f2', 200, 980], floor: '#9a9a86' }, sky: { low: '#d6ecfa', mid: '#6db6f2', high: '#2f7bd6', halo: '#fff2d0' }, luce: { rim: ['#fff4d8', 1.3], glow: '#fff4d8', mist: 0.1, rays: 0.35, disc: 0.0014 } };
const GREY = { sun: [-0.45, 0.66, 0.6], light: { hemi: ['#d8e2ec', '#a3a698', 1.35], sun: ['#fff3e2', 2.7], env: 0.7, fog: ['#ccd6de', 150, 860], floor: '#94968c' }, sky: { low: '#dde5ea', mid: '#a3bcd0', high: '#6f93b8', halo: '#f6f2e6' }, luce: { rim: ['#f4f4ee', 1], glow: '#f2f0e4', mist: 0.22, rays: 0.2 } };
const GOLD = { sun: [-0.62, 0.36, 0.7], light: { hemi: ['#d4deff', '#c09a68', 1.05], sun: ['#ffd9a0', 4.4], env: 0.58, fog: ['#f0d6b0', 190, 960], floor: '#ab9068' }, sky: { low: '#ffe2b4', mid: '#8fbce8', high: '#3f78c8', halo: '#ffd08a' }, luce: { rim: ['#ffd28a', 2.1], glow: '#ffdca0', mist: 0.24, rays: 0.7, disc: 0.0022 } };
const DUSK = { sun: [-0.62, 0.42, 0.66], light: { hemi: ['#cdc8f4', '#b08c7c', 2.0], sun: ['#ffc090', 4.2], env: 0.75, fog: ['#d99a8c', 170, 900], floor: '#7f6660' }, sky: { low: '#ffb07a', mid: '#a584c0', high: '#3a4a9a', halo: '#ffa860' }, luce: { rim: ['#ffb070', 2.6], glow: '#ffba80', mist: 0.3, rays: 0.8, disc: 0.003 }, glow: 2.2 };
/** Di notte la pista è illuminata a giorno dai fari: la luce viene dall'alto, il cielo resta nero. */
const NIGHT = { night: true, faro: true, sun: [-0.22, 0.94, 0.26], light: { hemi: ['#c6d2f2', '#74778c', 2.1], sun: ['#f2f6ff', 4.3], env: 0.75, fog: ['#1c2340', 160, 820], floor: '#3a3e52' }, sky: { low: '#2c3260', mid: '#151a3c', high: '#070a1c', halo: '#8fa0e0', stars: 0.7, moon: 1 }, luce: { rim: ['#cfe0ff', 1.8], glow: '#9fb0e8', mist: 0.16 }, glow: 2.8, adGlow: 0.6, clouds: null };
const RED = ['#f6f4ee', '#d3202a'], TOWN = { town: true, atlas: ['formula'], ground: PAVED, soil: ['#85888c', '#9a9da0'], tufts: null, runoff: '#8f8d88' };

const PLACES = {
  melbourne: { ...NOON, ground: LAWN, pool: { look: 'acqua', n: 0.6, scale: 0.0095, away: 16, c: ['#5fb4c8', '#1f6f96'], foam: 0.2, clear: 0.4 }, crowd: ['#ffd21f', '#1f8f4a', '#ffffff', '#f2b51f'], seats: ['#1f8f4a', '#ffd21f'] },
  shanghai: { ...GREY, ground: LAWN, crowd: ['#e8372c', '#ffd21f', '#ffffff'], seats: ['#e8372c', '#f0b429'] },
  suzuka: { ...NOON, sun: [-0.4, 0.58, 0.71], ground: LAWN, crowd: ['#ffffff', '#d3202a', '#1f3f9a'], seats: ['#d3202a', '#f4f4f0'] },
  miami: { ...NOON, ...TOWN, ground: { ...LAWN, stripe: 0.2 }, soil: ['#d8c39a', '#e6d4ae'], curb: ['#f8f8f4', '#12b5b0'], tyres: ['#ff5fa2', '#12b5b0'], runoff: '#12a8b8', crowd: ['#12b5b0', '#ff5fa2', '#ffffff', '#ffd21f'], seats: ['#12b5b0', '#ff5fa2'] },
  montreal: { ...NOON, ground: LAWN, pool: { look: 'acqua', sea: 60, c: ['#5aa7c4', '#1c5f8c'], foam: 0.3, clear: 0.3 }, crowd: ['#d3202a', '#ffffff', '#1f4fa8'], seats: ['#d3202a', '#ffffff'] },
  monaco: { ...NOON, ...TOWN, coast: [0.62, -0.78, 0.2], yachts: 26, crowd: ['#d3202a', '#ffffff', '#ffd21f'], seats: ['#d3202a', '#f4f4f0'], tent: ['#d3202a', '#ffffff'] },
  barcellona: { ...GOLD, ground: PARCHED, tufts: { n: 9000, c: DRY.concat('#b3ac5c') }, crowd: ['#d3202a', '#ffc72b', '#ffffff'], seats: ['#ffc72b', '#d3202a'] },
  spielberg: { ...NOON, ground: LAWN, crowd: ['#ff7a1a', '#1f3f8a', '#d3202a', '#ffffff'], seats: ['#1f3f8a', '#ff7a1a'] },
  silverstone: { ...GREY, ground: LAWN, curb: ['#f6f4ee', '#2458c0'], crowd: ['#1f3f9a', '#d3202a', '#ffffff', '#ff8000'], seats: ['#1f3f9a', '#d3202a'] },
  spa: { ...GREY, sun: [-0.5, 0.5, 0.7], ground: { ...LAWN, c: ['#3f7436', '#588d44', '#7aa858'] }, crowd: ['#ff8000', '#ffd21f', '#d3202a', '#111318'], seats: ['#ffd21f', '#d3202a'] },
  budapest: { ...GOLD, ground: PARCHED, tufts: { n: 9000, c: DRY.concat('#b3ac5c') }, crowd: ['#ff8000', '#d3202a', '#2f8f4a', '#ffffff'], seats: ['#2f8f4a', '#d3202a'] },
  zandvoort: { ...NOON, ground: SAND, soil: ['#d8bd86', '#e8d2a0'], tufts: { n: 16000, c: ['#9cae5a', '#8a9e4e', '#b0bc6c', '#7d9146'] }, coast: [-0.95, 0.3, 0.72], crowd: ['#ff7a00', '#ff8f1f', '#ff6a00', '#ffffff'], seats: ['#ff7a00', '#1f3f9a'], flags: ['#ff7a00', '#ffffff', '#1f3f9a', '#d3202a'] },
  monza: { ...GOLD, sun: [-0.5, 0.46, 0.73], ground: LAWN, crowd: ['#e0101c', '#e0101c', '#ffd21f', '#ffffff'], seats: ['#e0101c', '#1f8f4a'], flags: ['#e0101c', '#ffffff', '#1f8f4a', '#ffd21f'] },
  madrid: { ...GOLD, ...TOWN, ground: PARCHED, curb: ['#f6f4ee', '#d3202a'], crowd: ['#d3202a', '#ffc72b', '#ffffff'], seats: ['#d3202a', '#ffc72b'] },
  baku: { ...NOON, sun: [-0.6, 0.5, 0.62], ...TOWN, coast: [0.92, -0.38, 0.5], crowd: ['#1f9fc8', '#d3202a', '#2f8f4a', '#ffffff'], seats: ['#1f9fc8', '#d3202a'] },
  sepang: { ...GREY, light: { ...GREY.light, sun: ['#fff0d4', 3.2] }, ground: LAWN, crowd: ['#ffd21f', '#d3202a', '#1f3f9a', '#ffffff'], seats: ['#ffd21f', '#1f3f9a'] },
  singapore: { ...NIGHT, ...TOWN, coast: [0.2, -0.98, 0.7], crowd: ['#d3202a', '#ffffff', '#ffd21f'], seats: ['#d3202a', '#ffffff'] },
  austin: { ...NOON, ground: PARCHED, tufts: { n: 9000, c: DRY.concat('#b3ac5c') }, curb: ['#f6f4ee', '#c81f2f'], runoff: '#24407c', crowd: ['#c81f2f', '#ffffff', '#24407c'], seats: ['#c81f2f', '#24407c'] },
  messico: { ...NOON, ground: LAWN, curb: ['#f6f4ee', '#1f8f4a'], runoff: '#1f8f5a', crowd: ['#1f8f4a', '#ffffff', '#d3202a', '#ff5fa2'], seats: ['#1f8f4a', '#d3202a'], standsMore: 5 },
  interlagos: { ...NOON, sun: [-0.55, 0.52, 0.65], ground: { ...LAWN, c: ['#4a8a34', '#66a344', '#8abb58'] }, curb: ['#ffd21f', '#1f8f4a'], crowd: ['#ffd21f', '#1f8f4a', '#ffffff', '#1f4fa8'], seats: ['#ffd21f', '#1f8f4a'] },
  lasvegas: { ...NIGHT, ...TOWN, glow: 3.4, curb: ['#f6f4ee', '#b01fd0'], tyres: ['#ffd21f', '#b01fd0'], crowd: ['#ffd21f', '#ff5fa2', '#ffffff', '#b01fd0'], seats: ['#b01fd0', '#ffd21f'] },
  lusail: { ...NIGHT, ground: { ...SAND, c: ['#b89a6e', '#caae82', '#dcc49a'] }, soil: ['#a88a60', '#bca074'], curb: ['#f6f4ee', '#7a1f3a'], runoff: '#7a1f3a', tufts: null, crowd: ['#7a1f3a', '#ffffff', '#ffd21f'], seats: ['#7a1f3a', '#ffffff'] },
  yasmarina: { ...DUSK, faro: true, ground: { ...SAND, c: ['#cfae80', '#dfc296', '#ecd4ac'] }, soil: ['#c4a274', '#d6b88a'], curb: ['#f6f4ee', '#1f7fd0'], runoff: '#1f7fd0', coast: [0.3, -0.95, 0.55], yachts: 18, tufts: null, crowd: ['#ffffff', '#1f7fd0', '#d3202a', '#1f8f4a'], seats: ['#1f7fd0', '#ffffff'] },
  // Il pianeta Moto: vie di fuga larghe, cordoli bassi, prati pieni di gente.
  mugello: { ...GOLD, sun: [-0.56, 0.5, 0.66], moto: true, ground: LAWN, crowd: ['#ffd21f', '#e0101c', '#ffffff', '#1f8f4a', '#ffd21f'], seats: ['#e0101c', '#ffd21f'], flags: ['#1f8f4a', '#ffffff', '#e0101c', '#ffd21f'] },
  phillipisland: { ...NOON, sun: [0.42, 0.62, 0.66], moto: true, ground: { ...PARCHED, c: ['#7d8b42', '#a3a552', '#c4b86c'] }, pool: { look: 'acqua', sea: 60, c: ['#3f9fc4', '#0f4f86'], foam: 0.55, clear: 0.3 }, tufts: { n: 17000, c: ['#a9a455', '#8c9a4a', '#c2b56b', '#7f8f45'] }, crowd: ['#ffd21f', '#1f8f4a', '#ffffff', '#1f3f9a'], seats: ['#1f3f9a', '#ffd21f'], flags: ['#1f3f9a', '#ffd21f', '#1f8f4a', '#ffffff'] },
  portimao: { ...GOLD, sun: [-0.62, 0.52, 0.58], moto: true, ground: PARCHED, tufts: { n: 11000, c: DRY.concat('#b3ac5c') }, crowd: ['#d3202a', '#1f8f4a', '#ffd21f', '#ffffff'], seats: ['#1f8f4a', '#d3202a'], flags: ['#1f8f4a', '#d3202a', '#ffd21f', '#ffffff'] },
};
const BASE = { ground: LAWN, tufts: TUFT, soil: ['#b99a68', '#cdb084'], road: { kind: 'asfalto', c: ['#5c5c5e', '#747476'], line: '#f8f6ee', rough: 0.82, plain: true }, curb: RED, tyres: ['#f4f2ea', '#d3202a'], gate: { beam: '#1a1d24', trim: '#d3202a', post: '#e8ebf0', ball: '#c8ccd4' }, tent: ['#d3202a', '#ffffff'], flags: ['#d3202a', '#ffffff', '#1d4fd8', '#ffd21f'], balloons: null, dust: ['#b99a63', '#7a8a55'], glow: 0.9, runoff: '#9b9ea2', marks: [], rings: [], f1: true };
/** Fra i palazzi c'è molta ombra: la luce del cielo conta di più. */
const lift = (w) => (w.town && !w.night ? { ...w, light: { ...w.light, hemi: [...w.light.hemi.slice(0, 2), 1.75], env: 0.8 } } : w);
/** Il tono di ogni circuito nell'immagine finale: [ombre, luci, quanto colore, quanto contrasto]; le prime due sono rosso, verde e blu attorno a 1. */
const TONO = {
  melbourne: [[0.97, 1, 1.05], [1.03, 1.02, 0.96], 1.06, 0.08], shanghai: [[1.02, 0.98, 1.03], [1.03, 1, 0.97], 0.98, 0.12], suzuka: [[1, 0.98, 1.06], [1.05, 0.99, 1.01], 1.05, 0.1], miami: [[0.96, 1, 1.09], [1.05, 0.99, 1.03], 1.14, 0.08], montreal: [[0.96, 0.99, 1.07], [1.03, 1.02, 0.98], 1.04, 0.1], monaco: [[0.95, 1, 1.08], [1.06, 1.01, 0.94], 1.08, 0.1],
  barcellona: [[1.02, 0.98, 1], [1.06, 1.01, 0.92], 1.04, 0.1], spielberg: [[0.96, 1.02, 1.04], [1.02, 1.03, 0.97], 1.1, 0.08], silverstone: [[0.97, 1, 1.05], [1, 1.01, 1], 0.98, 0.12], spa: [[0.94, 1.01, 1.05], [0.99, 1.02, 1], 0.96, 0.16], budapest: [[1.03, 0.98, 0.97], [1.07, 1.01, 0.9], 1.04, 0.1], zandvoort: [[0.98, 1, 1.05], [1.05, 1.02, 0.95], 1.05, 0.08],
  monza: [[1, 0.99, 1.02], [1.06, 1.02, 0.92], 1.08, 0.12], madrid: [[1.03, 0.98, 0.99], [1.07, 1, 0.92], 1.04, 0.12], baku: [[0.98, 0.99, 1.06], [1.06, 1.01, 0.93], 1.03, 0.12], sepang: [[0.95, 1.03, 1.01], [1.01, 1.03, 0.96], 1.1, 0.12], singapore: [[0.94, 1.01, 1.12], [1.05, 0.99, 1], 1.1, 0.16], austin: [[1.03, 0.98, 1], [1.07, 1, 0.93], 1.06, 0.12],
  messico: [[1.03, 0.97, 1.03], [1.05, 1.02, 0.94], 1.12, 0.1], interlagos: [[0.96, 1.03, 1], [1.04, 1.03, 0.92], 1.12, 0.1], lasvegas: [[1.03, 0.94, 1.14], [1.06, 0.98, 1.03], 1.16, 0.18], lusail: [[1.02, 0.97, 1.08], [1.06, 1.01, 0.94], 1.04, 0.16], yasmarina: [[1.03, 0.95, 1.1], [1.08, 1, 0.93], 1.1, 0.14],
  mugello: [[1, 0.99, 1.02], [1.06, 1.02, 0.92], 1.08, 0.12], phillipisland: [[0.95, 1, 1.08], [1.04, 1.02, 0.95], 1.08, 0.1], portimao: [[1.02, 0.98, 1.01], [1.06, 1.01, 0.92], 1.06, 0.12],
};
export const FORMULA = Object.fromEntries(Object.entries(PLACES).map(([id, r]) => { const w0 = { ...BASE, ...r, luogo: true }; return [id, { ...lift({ ...w0, ...LUOGHI[id].ricetta(w0) }), id, tinta: TONO[id], atlas: ['formula'] }]; }));

/** Rete di protezione: un disegno solo ripetuto lungo la pista. */
let net = null;
function netSkin() {
  if (net) return net; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.clearRect(0, 0, 256, 256); x.strokeStyle = '#aeb4bd'; x.lineWidth = 2; for (let i = -256; i < 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.moveTo(i + 256, 0); x.lineTo(i, 256); x.stroke(); } x.fillStyle = '#7d838e'; x.fillRect(0, 0, 8, 256); for (const y of [2, 124, 248]) x.fillRect(0, y, 256, 6);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (net = std('#ffffff', { map: t, transparent: true, opacity: 0.8, alphaTest: 0.1, depthWrite: false, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 }));
}
const sign = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/**
 * L'arredo da corsa: tribune, box, reti, palazzi, torri faro, vie di fuga, cartelli dei metri, portale con i semafori.
 * `kit`: gli strumenti di mondo.js. Restituisce i tifosi da sedere: { x, y, z, r, s, c }.
 */
export function formulaSet({ place, track, W, want, group, loft, D, P, taken, ground, rnd, pick, curve, scatter, runs, town }) {
  const { half, wall } = track, L = track.length, fans = [], fits = (x, z, r, gap = 2.5) => D(x, z) > wall + r + gap && P(x, z) < -0.1 && taken.every((q) => (q.x - x) ** 2 + (q.z - z) ** 2 > (q.r + r) ** 2), under = (d) => track.bridges.some((b) => d > b.d0 - 30 && d < b.d1 + 30);
  // Un edificio largo `w` e profondo `h`, con il davanti a `lat` metri dal centro: è dritto anche dove la strada curva, quindi si prova il suo rettangolo vero contro tutta la pista.
  const room = (d, s, lat, w, h) => { const o = track.at(d, s * (lat + h / 2)), fx = Math.sin(o.h), fz = Math.cos(o.h), ox = -fz * s, oz = fx * s; for (let a = -4; a <= 4; a++) for (const b of [-0.5, 0, 0.5]) { const x = o.x + fx * a / 8 * w + ox * b * h, z = o.z + fz * a / 8 * w + oz * b * h; if (D(x, z) < wall + 1.6 || P(x, z) > -0.1) return false; } return !under(d) && taken.every((q) => Math.hypot(q.x - o.x, q.z - o.z) > q.r + Math.max(w, h) * 0.45); };
  const face = (d, s, lat) => { const p = track.at(d, s * lat); return { x: p.x, z: p.z, r: p.h + (s > 0 ? Math.PI / 2 : -Math.PI / 2) }; };
  const stand = (d, s, i) => { const k = town ? 0.8 : 1, lat = wall + (town ? 2 : 3) + 7.1 * k; if (!room(d, s, wall + (town ? 2 : 3), 37.4 * k, 14 * k)) return false; const o = face(d, s, lat); taken.push({ x: o.x, z: o.z, r: 17 * k }); want('formula', 'Tribuna', [{ ...o, s: k, c: W.seats[i % W.seats.length] }], { reach: 130 });
    const g = ground(o.x, o.z), c = Math.cos(o.r), n = Math.sin(o.r); for (let row = 0; row < 9; row++) for (let q = 0; q < 30; q++) if (rnd() > 0.16) { const x = (-17 + q * 1.17 + rnd() * 0.3) * k, y = (1.2 + 0.744 * (row + 1) + 0.2) * k, z = (5.04 - 1.02 * row - 0.25) * k; fans.push({ x: o.x + x * c + z * n, y, z: o.z - x * n + z * c, r: o.r + (rnd() - 0.5) * 0.6, s: 0.8 * k + rnd() * 0.2, c: pick(W.crowd), g }); } return true; };
  // Il rettilineo di partenza: box da una parte, tribune dall'altra.
  const free = (s) => [-78, -40, 0, 40, 78].filter((d) => room(d, s, wall + 3, 37, 14)).length, pit = free(track.box) >= 4 ? track.box : -track.box /* la corsia box della gara sta dalla parte di track.box: qui torna in tutte le piste */; let n = 0;
  const garages = []; for (let d = -76; d <= 78; d += 30.5) if (room(d, pit, wall + 3, 30, 14.5)) { const o = face(d, pit, wall + 11.6); garages.push({ ...o, c: W.seats[garages.length % W.seats.length] }); taken.push({ x: o.x, z: o.z, r: 15 }); const v = face(d, pit, wall + 30); if (fits(v.x, v.z, 8)) want('formula', 'Motorhome', [{ ...v, r: v.r + Math.PI / 2, c: pick(W.crowd) }], { reach: 70 }); } want('formula', 'Box', garages, { reach: 130 });
  for (const d of [0, -40, 40, -80, 80, 120]) if (n < 6 && stand(d, -pit, n)) n++;
  // Le altre tribune: fuori dalle curve più strette, dove si vedono i sorpassi.
  const done = []; for (const q of place?.stands ?? []) { if (n >= 24) break; const d = q.u * L; if (d < 100 || d > L - 100 || done.some((o) => Math.abs(o - d) < 34)) continue; for (const e of [0, 12, -12]) if (stand(d + e, q.s, n)) { n++; done.push(d); break; } } // prima quelle vere
  const spots = []; for (let d = 130; d < L - 130; d += 12) spots.push([Math.max(curve(d - 8), curve(d), curve(d + 8)), d]); spots.sort((a, b) => b[0] - a[0]);
  for (const [, d] of spots) { if (n >= (W.stands ?? 13) + (W.standsMore ?? 0)) break; if (done.some((q) => Math.abs(q - d) < 60)) continue; const s = -Math.sign(track.curv[Math.floor(d / track.step) % track.N]) || 1; for (const e of [30, -34, 0]) if (stand(d + e, s, n)) { n++; done.push(d); break; } }
  if (W.yachts) { const list = []; for (let i = 0; i < 4000 && list.length < W.yachts; i++) { const p = track.at(rnd() * L, (rnd() > 0.5 ? 1 : -1) * (wall + 20 + rnd() * 110)); if (P(p.x, p.z) < 0.35 || D(p.x, p.z) < wall + 16 || list.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 17)) continue; list.push({ x: p.x, z: p.z, y: 0.1, r: 0.4 + (rnd() - 0.5) * 0.3, s: 0.8 + rnd() * 0.7, c: pick(['#1f3f6a', '#8a1f2a', '#e8ebf0', '#20242c']) }); } want('formula', 'Yacht', list, { reach: 120, cast: false, move: 'transformed.y+=sin(uT*.9+iw.x)*.12;' }); }
  if (W.faro) { const list = []; for (let d = 20, i = 0; d < L - 10; d += 44, i++) { const s = i % 2 ? 1 : -1, o = face(d, s, wall + 2.6); if (!under(d) && D(o.x, o.z) > wall + 1) list.push({ ...o, r: o.r + Math.PI * 0, s: 1 }); } want('formula', 'Faro', list, { reach: 90 }); }
  // Reti: in città ovunque, altrove davanti al pubblico.
  const mesh = netSkin(), fence = (s, a, b) => group.add(loft(track, [[s * (wall + 0.5), 1.1], [s * (wall + 0.5), 4.2], [s * (wall - 0.35), 5.1]], 4, mesh, a, b, 4)); for (const s of [1, -1]) if (town) { for (let d = 0; d < L; d += 480) fence(s, d, Math.min(L, d + 480)); } else { fence(s, -100, 130); for (const d of done) if (d > 180 && d < L - 160) fence(s, d - 45, d + 50); }
  // Vie di fuga: ghiaia o asfalto colorato fuori dalle curve.
  const area = W.runoff && std(W.runoff, { roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), gravel = std('#c9b58c', { roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); area.userData.shadeless = gravel.userData.shadeless = false;
  if (town) for (const s of [1, -1]) group.add(loft(track, [[s * (half + 0.2), 0.022], [s * (wall + 0.4), 0.022]], 6, area)); else for (const [a, b, side] of runs) { group.add(loft(track, [[-side * (half + 1.2), 0.03], [-side * (half + 3), 0.03]], 6, area, a, b)); group.add(loft(track, [[-side * (half + 3), 0.028], [-side * (wall - 0.1), 0.028]], 6, gravel, a, b)); }
  // Cartelli dei metri prima delle curve strette.
  for (const [k, m] of [['150', 62], ['100', 42], ['50', 22]]) { const list = runs.filter(([a, , , tight]) => tight && a > 90 && !under(a - m + 12)).map(([a, , side]) => { const p = track.at(a - m + 12, -side * (wall - 0.9)); return { x: p.x, z: p.z, y: 1.5, r: p.h + Math.PI }; }); if (list.length) { scatter(new THREE.PlaneGeometry(1.7, 1.15), std('#ffffff', { side: THREE.DoubleSide, roughness: 0.5, map: sign(256, 172, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 172); x.strokeStyle = '#d3202a'; x.lineWidth = 12; x.strokeRect(6, 6, 244, 160); x.fillStyle = '#111318'; x.font = "700 104px 'Saira Variable', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k, 128, 92); }) }), list, { cast: false }); scatter(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6).translate(0, -0.75 - 0.0, 0), std('#3a3e47'), list, { cast: false }); } }
  return fans.map(({ g: _, ...o }) => o);
}

/** Il portale di partenza: traliccio, scritta e cinque semafori rossi. */
export function formulaGate(track, W) {
  const { half } = track, w = half * 2 + 6, g = new THREE.Group(), dark = std(W.gate.beam, { roughness: 0.5, metalness: 0.4 }), steel = std('#aab0ba', { roughness: 0.4, metalness: 0.6 }), red = std('#ff2a1a', { emissive: '#ff2010', emissiveIntensity: 2.6 });
  const T = sign(2048, 256, (x) => { x.fillStyle = '#14161c'; x.fillRect(0, 0, 2048, 256); x.fillStyle = W.seats[0]; x.fillRect(0, 226, 2048, 30); x.fillStyle = '#ffffff'; x.font = "700 170px 'Saira Variable', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(track.name.toUpperCase(), 1024, 122, 1500); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.fillRect(i * 32, j * 56, 32, 56); x.fillRect(2016 - i * 32, j * 56, 32, 56); } }), board = std('#ffffff', { map: T, roughness: 0.4, ...(W.night ? { emissive: '#ffffff', emissiveMap: T, emissiveIntensity: 0.7 } : {}) });
  g.add(put(new THREE.BoxGeometry(w, 2.2, 0.7), dark, 0, 8.4, 0)); for (const s of [1, -1]) g.add(put(new THREE.PlaneGeometry(w - 0.4, 2), board, 0, 8.4, 0.37 * s, [0, s > 0 ? 0 : Math.PI, 0]));
  for (const s of [1, -1]) for (const q of [-0.6, 0.6]) { g.add(put(new THREE.CylinderGeometry(0.16, 0.16, 9.6, 8), steel, s * (half + 2.2), 4.8, q)); for (let y = 0.8; y < 8; y += 1.2) g.add(put(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 5), steel, s * (half + 2.2), y + 0.4, 0, [q > 0 ? 0.8 : -0.8, 0, 0])); }
  for (let i = -2; i <= 2; i++) for (const s of [1, -1]) { g.add(put(new THREE.BoxGeometry(0.95, 1.5, 0.3), dark, i * 1.25, 6.5, 0.3 * s)); for (const y of [6.85, 6.2]) g.add(put(new THREE.SphereGeometry(0.24, 12, 8), red, i * 1.25, y, 0.44 * s)); }
  const all = bake(g); all.traverse((o) => { if (o.material === board || o.material === red) o.material.userData.shadeless = true; }); return all;
}
