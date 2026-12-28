// Montréal: l'isola nel fiume, la cupola geodetica, il casinò, i blocchi abitati sulla riva, il ponte di ferro e il centro città.
import { tools } from './comuni.js';
import { boxVetrati, bianco, gara, circuito } from './codex-comuni.js';

const ambiente = {
  nome: 'MONTRÉAL', luogo: 'NOTRE-DAME', livrea: ['#26364a', '#f1ede2', '#a62b33'], bandiera: ['#f3f0e8'],
  curve: [[0.114, 'CURVA 1'], [0.275, 'CURVA 3'], [0.326, 'CONCORDE'], [0.5, 'CURVA 8'], [0.651, "L'ÉPINGLE"], [0.927, 'IL MURO DEI CAMPIONI']],
  ponti: [0.41, 0.8],
  seme: 808, alberi: 1700, altezza: 16, giri: 760, vicino: 26, fitto: 1.3, bosco: 0.4, nuvolosita: 0.72, sole: [-0.5, 0.68, 0.52],
  filari: [[56, -210, 58, 210, 0], [-58, -210, -58, 230, 2]],
  cielo: ['#e1e5e2', '#88aac2', '#46749a'], suolo: ['#4a6235', '#688245', '#8fa45c'],
  luce: { sun: ['#fff0d8', 3.6], fog: ['#ced8da', 150, 850] },
  ricetta: { seats: ['#a62b33', '#d9d4c6'], crowd: ['#a62b33', '#ebe6d8', '#33507a', '#c9a848'], runoff: '#6f7472', curb: ['#ebe8dd', '#a93038'], wild: 2, quay: 5, stands: 15,
    casa: { muri: ['#c59981', '#b98873', '#d9d2c5', '#cac3b7'] }, pool: { c: ['#568f9c', '#205872'], foam: 0.25 } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    // Il palazzo dei box: vetro e doghe di legno sotto una pensilina sottile.
    fila(43 * lato, -88, 11, 16, (s, i) => {
      boxVetrati(s, lato, 16, 16, '#a62b33');
      for (let v = -7; v <= 7; v += 2) s.box('#a27a55', -5.7 * lato, 13.6, v, 0.35, 5.4, 0.9);
      s.box('#8d6a4a', -3 * lato, 17.4, 0, 21, 0.6, 16.1); s.box(bianco, -13.4 * lato, 17.4, 0, 0.3, 0.8, 16.1);
      if (i % 3 === 1) bandiera(s, 3 * lato, 17.6, 0, 6.5);
    });
    yield;
    const { put, THREE, P, D, wall, track, L } = k, t = tools(k), { box, cyl, mat, white, steel, glass } = t;
    t.raise(t.free(-223, -900, 34), 30, (g) => { const I = new THREE.IcosahedronGeometry(28, 4), e = new THREE.EdgesGeometry(I, 0.5), a = e.attributes.position; for (let i = 0; i < a.count; i += 2) { const p = new THREE.Vector3().fromBufferAttribute(a, i), q = new THREE.Vector3().fromBufferAttribute(a, i + 1); if (p.y < -14 && q.y < -14) continue; const m = p.clone().add(q).multiplyScalar(0.5), d = q.clone().sub(p), c = put(cyl(0.16, 0.16, d.length(), 3, true), steel, m.x, m.y + 15, m.z); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(c); } g.add(put(box(24, 9, 18), white, 0, 6, 0), put(box(16, 8, 14), glass, 0, 14.5, 0), put(box(20, 1, 16), white, 0, 19, 0)); });
    yield; // il casinò: alette bianche a ventaglio e corpo dorato
    t.raise(t.free(-64, -287, 24), 24, (g) => { g.add(put(cyl(15, 17, 20, 24), mat('#e8dcc0'), 0, 10, 0), put(cyl(11, 14, 6, 24), glass, 0, 23, 0)); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; g.add(put(box(0.7, 24, 5), white, Math.cos(a) * 17.6, 12, Math.sin(a) * 17.6, [0, -a + Math.PI / 2, 0])); } g.add(put(box(26, 9, 14), mat('#d9b45a', 0.35, 0.5), 24, 4.5, 0)); });
    yield; // case-scatola impilate sull'altra riva
    const [hx, hz] = [150, -560], cubes = []; { const r = k.seeded(8); for (let i = 0; i < 70; i++) { const u = r() * 90 - 45, f = Math.floor(r() * r() * 7); cubes.push([u, f, r() * 14 - 7]); } } t.raise(t.free(hx, hz, 40), 40, (g) => { for (const [u, f, v] of cubes) g.add(put(box(10, 4.4, 7), mat('#cfc6b6', 0.9), Math.round(u / 5) * 5, 2.4 + f * 4.5, Math.round(v / 4) * 4), put(box(4, 2, 0.2), glass, Math.round(u / 5) * 5, 2.6 + f * 4.5, Math.round(v / 4) * 4 + 3.6)); });
    t.towers(330, -330, 24, 170, { h: 105, flat: 1.1, seed: 4 }); yield;
    // il ponte di travi verdi sopra il fiume, sullo sfondo
    { let b = null; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, x = k.cx + Math.cos(a) * k.span * 0.42, z = k.cz + Math.sin(a) * k.span * 0.42; if (P(x, z) > 0.6) { let n = 0; for (let q = -90; q <= 90; q += 15) if (P(x + Math.sin(a) * q, z - Math.cos(a) * q) > 0.3) n++; if (!b || n > b.n) b = { x, z, a, n }; } } if (b) t.raise([b.x, b.z], 14, (g) => { const m = mat('#5d8f86', 0.6, 0.3); g.add(put(box(230, 1.4, 9), mat('#8d9296'), 0, 15, 0)); for (const z of [-4.4, 4.4]) for (let i = -10; i < 10; i++) { const h = 9 + 9 * Math.abs(Math.cos(i / 10 * Math.PI)), x = i * 11.5; g.add(put(box(0.7, h, 0.7), m, x, 15 + h / 2, z), t.pipe([[x, 15, z], [x + 11.5, 15 + h, z]], 0.3, m, 2, 4), t.pipe([[x, 15 + h, z], [x + 11.5, 15 + 9 + 9 * Math.abs(Math.cos((i + 1) / 10 * Math.PI)), z]], 0.4, m, 2, 4)); } for (const x of [-92, -30, 30, 92]) g.add(put(box(5, 17, 11), mat('#b8b2a6'), x, 6, 0)); }, { r: b.a + Math.PI / 2, flat: 0 }); }
    // canoe sul bacino
    const row = k.moorings(k.place, P, D, { n: 26, gap: 12, out: [8, 40], rnd: k.rnd, ok: (x, z) => D(x, z) < wall + 90 }); k.scatter(t.ball(1, 10, 6).scale(0.35, 0.3, 4.6), mat('#ffffff', 0.4), row.map((q, i) => ({ ...q, y: 0.15, c: ['#e8483c', '#ffffff', '#f4c81e', '#2f7fd0'][i % 4] })), { cast: false });
    yield* fine();
  },
};
