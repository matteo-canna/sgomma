// Yas Marina: l'albergo a guscio di luci che scavalca la pista, il porto degli yacht, il grande tetto rosso, le tribune a vela.
import { tools } from './comuni.js';
import { anello, loggia, proiettori, bianco, acciaio, gara, circuito } from './codex-comuni.js';

const ambiente = {
  nome: 'YAS MARINA', luogo: 'ABU DHABI', livrea: ['#1f4257', '#f3ede0', '#3a88a6'], bandiera: ['#3f7d50', '#f1ede4', '#26282c'],
  curve: [[0.05, 'CURVA 1'], [0.138, 'CURVA 3'], [0.255, 'TORNANTE'], [0.481, 'CHICANE'], [0.682, 'CURVA 9'], [0.808, 'MARINA'], [0.845, 'HOTEL'], [0.941, 'ULTIMA CURVA']],
  ponti: [0.195, 0.375, 0.595],
  seme: 268, alberi: 760, altezza: 13, palme: true, righe: 0, giri: 520, vicino: 27, nuvolosita: 0.42, sole: [-0.62, 0.42, 0.66],
  filari: [[58, -190, 58, 210, 1], [-62, -190, -62, 210, 1], [40, 260, 230, 420, 1]],
  cielo: ['#f0c39c', '#a08fb4', '#46548c'], suolo: ['#ab9068', '#c0a67c', '#d1bb94'],
  luce: { sun: ['#ffcfa2', 3.86], hemi: ['#cdc6e6', '#a88f7e', 1.85], fog: ['#d3a795', 150, 860] },
  ricetta: { seats: ['#3a88a6', '#e4dfd2'], crowd: ['#ebe6d9', '#3a88a6', '#a83a42', '#3f7d50'], runoff: '#346f8c', curb: ['#ebe8dd', '#357ea2'], wild: 6, stands: 16, yachts: 0, quay: 5, tint: { p: ['#b1a48f', 0.8], g: ['#688248', 0.6] },
    casa: { muri: ['#f1f0ee', '#e9e1ee', '#dde6ee', '#eadfcf'], stile: ['terrazze', 'vetro'] }, pool: { c: ['#3f7f9c', '#1c4a6c'], foam: 0.15, clear: 0.25 } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    proiettori(k, sito);
    fila(43 * lato, -88, 11, 16, (s) => { loggia(s, -10 * lato, lato, 16, 11, '#3a88a6'); s.box('#fffade', -20.8 * lato, 16.4, 0, 0.3, 0.2, 16); });
    // Le grandi vele bianche sopra la tribuna, tese da un albero inclinato.
    fila(-43 * lato, -112, 9, 25, (s, i) => {
      anello(s, 7 * lato, 24, '#3a88a6', -lato);
      s.trave(acciaio, 0.5, [-10 * lato, 4, 0], [-3 * lato, 31, 0]);
      for (const v of [-1, 1]) { s.box(bianco, 5 * lato, 24.4, v * 6.1, 25, 0.3, 13).rotation.set(v * 0.34, 0, 0.12 * lato); s.trave(acciaio, 0.1, [-3 * lato, 31, 0], [17 * lato, 23.6, v * 11.6]); }
      if (i % 3 === 1) bandiera(s, -8 * lato, 25, 0, 7);
    });
    yield;
    const { put, THREE, wall, L, track, D, P, group, ground, moorings, place, want, rnd, pick, skip, taken, beats } = k, t = tools(k), { box, cyl, ball, mat, lume, white, glass, steel } = t;
    // l'albergo: due corpi ai lati, il ponte in alto, e sopra tutto una rete di rombi luminosi che cambia colore
    { let f = 0.904, b = 9; for (let q = 0.88; q < 0.935; q += 0.004) { const c = Math.max(k.curve(L * q - 20), k.curve(L * q), k.curve(L * q + 20)); if (c < b) { b = c; f = q; } } const c = track.at(L * f), g = new THREE.Group(), room = [1, -1].map((s) => { let r = wall + 3; while (r < wall + 34) { const p = track.at(L * f, s * (r + 1)); if (D(p.x, p.z) < r - 1) break; r += 1; } return s * Math.min(wall + 30, r - 4); });
      for (const x of room) { const s = Math.sign(x), w = Math.max(3, Math.abs(x) - wall - 4), X = s * (wall + 4 + w / 2); for (let y = 0; y < 5; y++) g.add(put(box(w, 3, 40 - y * 2), glass, X, 2 + y * 4, 0), put(box(w + 1.4, 0.9, 42 - y * 2), white, X, 4 + y * 4, 0)); } g.add(put(box(wall * 2 + 12, 5, 15), glass, 0, 14.4, 0), put(box(wall * 2 + 13, 0.9, 16.4), white, 0, 17.2, 0), put(box(wall * 2 + 13, 0.9, 16.4), white, 0, 11.6, 0));
      const net = new THREE.LineSegments(new THREE.WireframeGeometry((() => { const S = new THREE.PlaneGeometry(1, 1, 30, 16), p = S.attributes.position, W = Math.abs(room[0]) + Math.abs(room[1]) + 10, mid = (room[0] + room[1]) / 2; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) * 2; p.setXYZ(i, mid + u * W / 2, 25 - 15 * u * u * (0.75 + 0.25 * Math.sin(v * 3)) - 9 * v * v + 2.4 * Math.sin(u * 5 + v * 2), v * 30); } return S; })()), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })), hue = new THREE.Color(); beats.push((s) => { net.material.color.copy(hue.setHSL((s * 0.03) % 1, 0.65, 0.68)); });
      const o = k.bake(g); o.add(net); o.position.set(c.x, c.y, c.z); o.rotation.y = c.h; group.add(o); for (const x of room) for (const z of [-16, 0, 16]) { const p = track.at(L * f + z, x * 0.8); skip.push([p.x, p.z, 20]); taken.push({ x: p.x, z: p.z, r: 10 }); } }
    yield; // il porto
    const bob = 'transformed.y+=sin(uT*.9+iw.x)*.1;', port = moorings(place, P, D, { n: 70, gap: 10, out: [6, 18], rnd, ok: (x, z) => D(x, z) < wall + 130 }); want('formula', 'Yacht', port.map((q) => ({ ...q, y: 0.05, s: 0.6 + rnd() * 0.9, c: pick(['#f6f6f3', '#f6f6f3', '#1f3558', '#20242c']) })), { reach: 130, cast: false, move: bob });
    yield; // il grande tetto rosso a tre punte del parco dei divertimenti
    t.raise(t.free(560, 160, 62), 60, (g) => { const S = new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), p = S.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), q = 34 + 28 * Math.abs(Math.cos(a * 1.5)) ** 3; p.setXYZ(i, Math.cos(a) * r * q, 17 - r * r * 15, Math.sin(a) * r * q); } const n = S.toNonIndexed(); n.computeVertexNormals(); g.add(put(n, mat('#c81e28', 0.4, 0, { side: THREE.DoubleSide }), 0, 0, 0), put(cyl(6, 9, 14, 20), glass, 0, 8, 0)); }, { r: 0.4 });
    // torre col ristorante e vele d'ombra lungo il lungomare
    t.raise(t.free(17, -45, 9), 8, (g) => { g.add(put(cyl(2.4, 3.4, 44, 18), white, 0, 22, 0), put(cyl(9, 5, 5, 26), glass, 0, 45, 0), put(cyl(9.6, 9.6, 1, 26), lume('#7fd0ff', 1.6), 0, 48, 0), put(cyl(0.1, 0.5, 14, 6), steel, 0, 55, 0)); });
    const sails = []; for (let i = 0; i < 1600 && sails.length < 44; i++) { const p = track.at(rnd() * L, (rnd() > 0.5 ? 1 : -1) * (wall + 8 + rnd() * 12)); if (D(p.x, p.z) < wall + 7 || P(p.x, p.z) > -0.3 || taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 5)) continue; taken.push({ x: p.x, z: p.z, r: 5 }); sails.push({ x: p.x, z: p.z, r: p.h + rnd() }); } k.scatter(cyl(0.1, 5, 3.4, 4).translate(0, 6, 0), mat('#ffffff', 0.6, 0, { side: THREE.DoubleSide }), sails); k.scatter(cyl(0.14, 0.18, 7.4, 6).translate(0, 3.7, 0), steel, sails, { cast: false });
    yield* fine();
  },
};
