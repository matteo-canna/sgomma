import { anello, loggia, gara, circuito, bianco } from './codex-comuni.js';

const ambiente = {
  curve: [[0.125, 'TARZANBOCHT'], [0.181, 'GERLACH'], [0.227, 'HUGENHOLTZ'], [0.366, 'SCHEIVLAK'], [0.514, 'MASTERS'], [0.625, 'BOCHT 10'], [0.759, 'HANS ERNST'], [0.861, 'BOCHT 13'], [0.933, 'ARIE LUYENDYK']],
  ponti: [0.068, 0.395, 0.73],
  nome: 'ZANDVOORT', luogo: 'NEDERLAND', livrea: ['#2b3541', '#f7f0e2', '#c65216'], lato: 1,
  bandiera: ['#b42d34', '#ebe9de', '#294a8d'], seme: 916, alberi: 320, altezza: 8, cespugli: true,
  nuvolosita: 0.91, sole: [-0.64, 0.62, 0.45], righe: 0,
  cielo: ['#e1e3df', '#8eb3ce', '#426f9b'], suolo: ['#a79362', '#c2b47d', '#dbca9e'],
  luce: { sun: ['#fff0dd', 3.53], fog: ['#c5d3d9', 90, 634] },
  ricetta: { crowd: ['#d95611', '#ff831a', '#e55e0d', '#ee6d27', '#faf5e8'], seats: ['#e36a1d', '#f08832'],
    tint: { d: ['#e4ce9d', 0.65], s: ['#929643', 0.52] }, runoff: '#665f55', tyres: ['#303335', '#dedcd3'] },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera } = circuito(k, ambiente); yield;
    fila(43, -86, 11, 16, (s) => loggia(s, -11, 1, 16, 11, '#353a40'));
    fila(-44, -88, 8, 15, (s) => anello(s, 8, 15, '#f27121', -1));
    // Dorsali irregolari, più ripide sul lato sottovento. I ciuffi seguono la quota della sabbia.
    const r = k.seeded(887), T = k.THREE;
    const sabbia = k.std(bianco, { vertexColors: true });
    const erba = ['#7a823c', '#b3ad68', '#8e954b'].map((c) => k.std(c, { side: T.DoubleSide }));
    const filo = new T.PlaneGeometry(0.13, 1.17);
    for (let i = 0; i < 220; i++) {
      const d = k.L * (0.066 + 0.86 * r()), lato = i % 2 ? 1 : -1;
      const p = k.track.at(d, k.place.f * lato * (41 + r() * 36));
      const s = sito(p.x * k.place.f, p.z, 16, true);
      if (!s) continue;
      s.g.rotation.y = p.h;
      const h = 5.2 + r() * 6, fase = 5 * r();
      const quota = (x, z) => -3.2 + h * Math.max(0, 1 - (x / 13) ** 2 - (z / 16) ** 2) ** 1.42 *
        (1 + 0.17 * Math.sin(fase + z * 0.42) + 0.23 * x / 11);
      const g = new T.PlaneGeometry(26, 32, 11, 13).rotateX(-Math.PI / 2);
      const pos = g.attributes.position, colori = [], c = new T.Color();
      for (let j = 0; j < pos.count; j++) {
        const raggio = Math.hypot(pos.getX(j) / 13, pos.getZ(j) / 16);
        const x = pos.getX(j) / Math.max(1, raggio), z = pos.getZ(j) / Math.max(1, raggio);
        const bordo = k.ground(p.x + x * k.place.f * Math.cos(p.h) + z * Math.sin(p.h),
          p.z + z * Math.cos(p.h) - x * k.place.f * Math.sin(p.h)) - s.y;
        const y = quota(x, z) + Math.min(1, Math.max(0, (raggio - 0.63) * 3)) * Math.min(0, bordo);
        pos.setXYZ(j, x, y, z);
        c.set(y > 1.8 && r() > 0.33 ? '#99934c' : '#d2b579').multiplyScalar(0.73 + r() * 0.38);
        colori.push(c.r, c.g, c.b);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(colori, 3)); g.computeVertexNormals();
      s.g.add(k.put(g, sabbia, 0, 0, 0));
      for (let j = 0; j < 25; j++) {
        const x = r() * 13 - 6.5, z = r() * 17 - 8.5, y = quota(x, z);
        if (y < 0.4) continue;
        for (const a of [-0.47, 0.13, 0.65]) {
          const m = k.put(filo, erba[j % 3], x + a * 0.34, y + 0.23, z);
          m.rotation.set(0, j, -a); s.g.add(m);
        }
      }
      if (i % 4 === 0) bandiera(s, 0, quota(0, 0) - 1, 0, 7.3);
      if (i % 12 === 0) yield;
    }
    for (let i = 0; i < 7; i++) {
      const s = sito(122 + i * 19, -370, 10);
      if (!s) continue;
      const h = 21 + i % 3 * 6;
      s.libera(); s.box('#dfd2bd', 0, h / 2 - 3, 0, 14, h + 6, 12);
      for (let y = 4; y <= h; y += 3) {
        s.box(s.pannello('vetri'), 0, y - 1.4, 0, 14.2, 2.4, 12.2);
        s.box(bianco, -6, y, 0, 5, 0.5, 13);
        s.box('#687483', -8.4, y + 0.7, 0, 0.13, 0.95, 13);
      }
    }

    // Staccionate di legno lungo i sentieri fra le dune.
    for (let i = 0; i < 46; i++) {
      const q = k.track.at(k.L * 0.1 + i * 42, -26 * k.place.f);
      const s = sito(q.x * k.place.f, q.z, 5.1, true);
      if (!s) continue;
      s.g.rotation.y = q.h;
      for (const z of [-4.6, -2.3, 0, 2.3, 4.6]) s.box('#867551', 0, 0.35, z, 0.17, 2.8, 0.15);
      for (const y of [0.85, 1.44]) s.box('#ae936e', 0, y, 0, 0.09, 0.15, 9.5);
    }
    yield* fine();
  },
};
