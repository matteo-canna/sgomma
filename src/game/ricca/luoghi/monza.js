// Monza: il parco dagli alberi altissimi, la vecchia sopraelevata di cemento, il podio sospeso sul rettilineo, la villa.
import { tools } from './comuni.js';
import { anello, loggia, reticolo, bianco, gara, circuito } from './codex-comuni.js';

const ambiente = {
  nome: 'MONZA', luogo: 'BRIANZA', livrea: ['#1f4634', '#f2ecdd', '#a32a30'], bandiera: ['#1f7a4b'],
  curve: [[0.103, 'PRIMA VARIANTE'], [0.177, 'CURVA GRANDE'], [0.311, 'ROGGIA'], [0.386, 'LESMO 1'], [0.441, 'LESMO 2'], [0.622, 'ASCARI'], [0.838, 'PARABOLICA']],
  ponti: [0.26, 0.54, 0.75],
  seme: 622, alberi: 2200, altezza: 20, giri: 1100, vicino: 28, fitto: 1.35, bosco: 0.36, nuvolosita: 0.4, sole: [-0.5, 0.46, 0.73],
  filari: [[66, -230, 66, 330, 2], [-74, -230, -74, 330, 2], [84, -230, 84, 330, 0]],
  cielo: ['#ecdfc6', '#8badc4', '#44789f'], suolo: ['#4a6132', '#687f43', '#93a05c'],
  luce: { sun: ['#ffe2ba', 3.86], fog: ['#dcd5c2', 150, 820] },
  ricetta: { seats: ['#a32a30', '#2f6a4a'], crowd: ['#ac262e', '#ac262e', '#cfa93c', '#ebe5d6', '#2f6a4a'], runoff: '#6f726a', curb: ['#ebe8dd', '#a93038'], flags: ['#ac262e', '#ebe5d6', '#2f6a4a', '#cfa93c'], wild: 3, stands: 24,
    tint: { f: ['#31482a', 0.6] }, casa: { muri: ['#e2d0ad', '#dfc59b', '#e7dbc3', '#d8b492'], tetti: ['#b27154', '#a96850', '#be7b5c'], tegole: 0.7, stile: ['riviera', 'casa'] } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    // Il secondo ordine della tribuna, con la pensilina sottile di cemento e le nervature.
    fila(43 * lato, -88, 11, 16, (s) => loggia(s, -10 * lato, lato, 16, 11, '#8f2f33'));
    fila(-43 * lato, -122, 16, 15, (s, i) => {
      anello(s, 7 * lato, 15, '#8f2f33', -lato);
      s.box('#cfc8b8', 6 * lato, 21.8, 0, 25, 0.42, 15).rotation.z = 0.07 * lato;
      s.box('#8f2f33', 18.4 * lato, 22.6, 0, 0.4, 1.1, 15);
      reticolo(s, -5 * lato, 20.9, 0, 22 * lato, 1.5, 1.1, '#6d7672');
      s.trave('#aca596', 0.42, [-8 * lato, 9, 0], [-5 * lato, 21, 0]);
      if (i % 4 === 1) bandiera(s, -6 * lato, 21.4, 0, 6.5);
    });
    yield;
    const { put, THREE, wall, L, track, D, P, group, ground, std, taken, skip } = k, t = tools(k), { box, cyl, mat, white, glass, steel } = t;
    // la sopraelevata: una curva di cemento inclinata come un muro, consumata dal tempo, con i paletti e l'erba nelle crepe
    const lastre = k.face(512, 512, (x) => { const r = k.seeded(88); x.fillStyle = '#b5b1a5'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? '#8f8b7f24' : '#d2cec024'; x.fillRect(r() * 512, r() * 512, 1 + r() * 5, 1 + r() * 5); } for (let i = 0; i < 8; i++) { x.fillStyle = ['#a39f9330', '#c4c0b330'][i % 2]; x.fillRect((i % 4) * 128, i > 3 ? 256 : 0, 128, 256); } for (let i = 0; i < 70; i++) { const a = r() * 512, h = 60 + r() * 330, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3f3d3666'); g.addColorStop(1, '#3f3d3600'); x.fillStyle = g; x.fillRect(a, 0, 2 + r() * 12, h); } x.fillStyle = '#59564dcc'; for (let i = 0; i < 4; i++) x.fillRect(i * 128, 0, 3, 512); x.fillRect(0, 255, 512, 4); for (let i = 0; i < 46; i++) { x.fillStyle = ['#4f6a35', '#6a7f42', '#3f5a2c'][i % 3]; x.fillRect(Math.floor(r() * 4) * 128 + r() * 6 - 2, r() * 512, 3 + r() * 5, 5 + r() * 16); } }); lastre.wrapS = lastre.wrapT = THREE.RepeatWrapping;
    const cem = std('#ffffff', { map: lastre, roughness: 0.95, side: THREE.DoubleSide }), VV = [0, 0.2, 0.42, 0.62, 0.86, 0.88, 1.4], arcs = [[-303, 625, 1], [-440, -72, -1]];
    for (const [ax, az, dir] of arcs) { const [mx, mz] = k.spot(ax, az), n = 70, R = 105, a0 = Math.atan2(mx - k.cx, mz - k.cz), ox = mx - Math.sin(a0) * (R - 34), oz = mz - Math.cos(a0) * (R - 34); let run = []; const flush = () => { if (run.length > 7) { const pos = [], ix = [], uv = [], S = [[0, 0.1], [4, 0.7], [8, 2.6], [11, 5.6], [13, 9], [13.6, 9.2], [13.9, -1]]; run.forEach(([a, y], i) => { S.forEach(([o, h], j) => { uv.push(a * R / 26, 1 - VV[j]); const x = ox + Math.sin(a) * (R + o), z = oz + Math.cos(a) * (R + o), e = Math.min(1, i / 5, (run.length - 1 - i) / 5); pos.push(x, y + h * e + 0.1, z); }); if (i < run.length - 1) for (let j = 0; j < 6; j++) { const q = i * 7 + j; ix.push(q, q + 1, q + 7, q + 1, q + 8, q + 7); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const o = new THREE.Mesh(g, cem); o.castShadow = o.receiveShadow = true; group.add(o); const posts = run.filter((_, i) => i % 2 === 0 && i > 5 && i < run.length - 6).map(([a, y]) => ({ x: ox + Math.sin(a) * (R + 13.5), z: oz + Math.cos(a) * (R + 13.5), road: y + 9, y: 0, r: a })); k.scatter(box(0.14, 1.4, 0.14).translate(0, 0.7, 0), mat('#8a8f94'), posts, { cast: false }); k.scatter(box(5.4, 0.35, 0.12).translate(0, 1.1, 0), mat('#b9bec4', 0.5, 0.4), posts, { cast: false }); for (const [a] of run) for (const o2 of [0, 13]) { const x = ox + Math.sin(a) * (R + o2), z = oz + Math.cos(a) * (R + o2); taken.push({ x, z, r: 7 }); skip.push([x, z, 9]); } } run = []; };
      for (let i = 0; i <= n; i++) { const a = a0 + (i / n - 0.5) * 2.5, bad = [0, 7, 14].some((o) => { const x = ox + Math.sin(a) * (R + o), z = oz + Math.cos(a) * (R + o); return D(x, z) < wall + 5 || P(x, z) > -0.2; }); if (bad) flush(); else run.push([a, Math.max(ground(ox + Math.sin(a) * R, oz + Math.cos(a) * R), ground(ox + Math.sin(a) * (R + 13), oz + Math.cos(a) * (R + 13)))]); } flush(); yield; }
    // il podio: una passerella a freccia sospesa sopra la corsia, davanti alla palazzina
    { const s = [1, -1].sort((a, b) => D(track.at(18, b * (wall + 24)).x, track.at(18, b * (wall + 24)).z) - D(track.at(18, a * (wall + 24)).x, track.at(18, a * (wall + 24)).z))[0], p = track.at(30, s * (wall + 2.2)), g = new THREE.Group(); g.add(put(box(1.6, 12, 1.6), white, 0, 6, 1), put(box(1.6, 12, 1.6), white, 9, 6, 1), put(cyl(7, 7, 1, 3).scale(1.25, 1, 1), mat('#d3202a'), 4.5, 12.2, 3), put(box(14, 1.3, 0.2), white, 4.5, 13.4, -0.4), put(box(5, 4, 0.4), mat('#f6f6f2'), 4.5, 15.4, 0)); const b = k.bake(g); b.position.set(p.x, p.y, p.z); b.rotation.y = p.h + (s > 0 ? Math.PI / 2 : -Math.PI / 2); group.add(b); }
    // la villa con le due ali, in fondo al parco
    t.raise(t.free(120, 330, 34), 34, (g) => { const c = mat('#f3e6c4', 0.85), r = mat('#a5553a', 0.85); g.add(put(box(52, 14, 13), c, 0, 7, 0), put(box(54, 1, 15), white, 0, 14.2, 0), put(box(50, 2.4, 10), r, 0, 15.4, 0)); for (const s of [-1, 1]) g.add(put(box(12, 10, 30), c, s * 30, 5, 13), put(box(13, 2, 28), r, s * 30, 11, 13)); for (const y of [3.6, 8.4, 12]) t.windows(g, 50, y, 6.6, 13, 1.7, y > 11 ? 1.4 : 2.8); g.add(put(cyl(8, 8, 0.6, 30), mat('#5f9a45', 1), 0, 0.5, 20), put(cyl(3, 3, 1, 24), mat('#4cb4d4', 0.1), 0, 0.7, 20)); });
    yield* fine();
  },
};
