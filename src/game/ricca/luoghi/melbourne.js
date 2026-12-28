// Melbourne: il parco attorno al lago, le vele, i grattacieli dietro, il palazzo dello sport dal tetto curvo.
import { tools } from './comuni.js';
import { loggia, reticolo, bianco, acciaio, gara, circuito } from './codex-comuni.js';

const ambiente = {
  nome: 'MELBOURNE', luogo: 'ALBERT PARK', livrea: ['#1f4a3d', '#f1eee2', '#c2983a'], bandiera: ['#1d2f5c'],
  curve: [[0.062, 'CURVA 1'], [0.203, 'WHITEFORD'], [0.265, 'CURVA 5'], [0.349, 'LAKESIDE'], [0.415, 'MARINA'], [0.627, 'LAGO'], [0.78, 'CURVA 11'], [0.876, 'STEWART'], [0.901, 'ULTIMA CURVA']],
  ponti: [0.312, 0.735],
  seme: 203, alberi: 1250, altezza: 16, nuvolosita: 0.62, sole: [-0.5, 0.7, 0.5],
  filari: [[58, -150, 58, 190, 2], [-66, -150, -66, 170, 0]],
  cielo: ['#e2e6e2', '#86acc6', '#46799f'], suolo: ['#4b6334', '#6a8445', '#94a95f'],
  luce: { sun: ['#fff0d6', 3.66], fog: ['#cfdadd', 150, 860] },
  ricetta: { seats: ['#2c6350', '#c8a13f'], crowd: ['#c8a13f', '#2c6350', '#ebe6d8', '#33507a', '#a8443c'], runoff: '#6f7674', curb: ['#ebe8dd', '#a93038'], flags: ['#2c6350', '#c8a13f', '#ebe6d8', '#33507a'], wild: 2.2,
    casa: { muri: ['#ddd4c6', '#c5997e', '#b98972', '#e4e0d6', '#d0c5b4'], tetti: ['#946352', '#7e7974', '#a8715d'] }, tint: { g: ['#6a8745', 0.35] }, pool: { c: ['#5a98a0', '#24607a'], foam: 0.2, clear: 0.4 } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    // Logge verdi sui box, di fronte le vele chiare tese sopra i prati.
    fila(43 * lato, -88, 11, 16, (s) => loggia(s, -10 * lato, lato, 16, 11, '#2c6350'));
    fila(-46 * lato, -128, 9, 27, (s, i) => {
      for (const v of [-9, 9]) s.trave(acciaio, 0.3, [0, -2, v], [0, 21, v]);
      s.box(i % 2 ? '#dfe3da' : bianco, 5 * lato, 20.4, 0, 27, 0.35, 21).rotation.set(0.16 * (i % 2 ? 1 : -1), 0, 0.2 * lato);
      reticolo(s, 0, 19, 0, 17 * lato, 3.2, 1.2, acciaio);
    });
    yield;
    const { put, spot, P, D, rnd, THREE, scatter, std, moorings, place, wall, pick } = k, t = tools(k), { box, cyl, mat, white, glass, steel } = t;
    // il palazzo dello sport: tre onde di tetto chiaro sopra una vetrata
    t.raise(t.free(-69, 562, 26), 26, (g) => { g.add(put(box(62, 8, 30), glass, 0, 4, 0), put(box(63, 1.4, 31), mat('#d8dde0'), 0, 1, 0)); for (let i = -1; i <= 1; i++) g.add(put(cyl(14, 14, 33, 26, false).scale(1, 1, 0.42), white, i * 20.5, 7.6, 0, [Math.PI / 2, 0, 0])); for (let i = -4; i <= 4; i++) g.add(put(cyl(0.25, 0.25, 9, 8), steel, i * 7.4, 4.5, 16)); });
    yield; t.towers(-330, 770, 26, 210, { h: 120, flat: 0.45, seed: 11 }); yield;
    // vele e cigni neri sul lago, zampillo in mezzo
    const lake = moorings(place, P, D, { n: 34, gap: 16, out: [9, 60], rnd }), sail = new THREE.BufferGeometry(); sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.8, 0.2, 0, 8.6, 0, 0, 0.8, 3.6, 0, 0.8, -0.2, 0, 7.4, -0.1, 0, 0.8, -2.4], 3)); sail.computeVertexNormals();
    scatter(new THREE.SphereGeometry(1, 10, 6).scale(0.8, 0.45, 2.7), white, lake.map((q) => ({ ...q, y: 0.1 })), { cast: false }); scatter(sail, std('#ffffff', { side: THREE.DoubleSide, roughness: 0.6 }), lake.map((q) => ({ ...q, c: pick(['#ffffff', '#ffffff', '#ffd21f', '#e8483c', '#2f7fd0']) })), { cast: false });
    const swans = moorings(place, P, D, { n: 40, gap: 3, out: [3, 9], rnd, ok: (x, z) => D(x, z) < wall + 50 }); scatter(new THREE.SphereGeometry(0.55, 8, 6).scale(0.8, 0.7, 1.3), mat('#1c1d22'), swans.map((q) => ({ ...q, y: 0.1 })), { cast: false }); scatter(cyl(0.09, 0.12, 1.1, 6).translate(0, 0.9, 0.55), mat('#1c1d22'), swans, { cast: false });
    let mid = null; for (const q of lake) if (!mid || place.shore(q.x, q.z) > place.shore(mid.x, mid.z)) mid = q; if (mid) t.jets(Array.from({ length: 9 }, (_, i) => [mid.x + Math.cos(i * 0.785) * (i ? 3 : 0), mid.z + Math.sin(i * 0.785) * (i ? 3 : 0), i ? 7 : 22]));
    yield; // il villaggio dei tendoni bianchi nel parco
    const tents = []; for (let i = 0; i < 700 && tents.length < 46; i++) { const p = k.track.at(rnd() * k.L, (rnd() > 0.5 ? 1 : -1) * (wall + 14 + rnd() * 30)); if (P(p.x, p.z) > -0.3 || D(p.x, p.z) < wall + 11 || place.kind(p.x, p.z) === 'w' || k.taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 6)) continue; tents.push({ x: p.x, z: p.z, r: p.h }); k.taken.push({ x: p.x, z: p.z, r: 5 }); } scatter(cyl(0.1, 5, 3, 4).rotateY(Math.PI / 4).translate(0, 4.2, 0), white, tents); scatter(box(6.6, 2.7, 6.6).translate(0, 1.35, 0), mat('#e8eaec'), tents);
    yield* fine();
  },
};
