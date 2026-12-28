// Suzuka: il luna park accanto alla pista, con la grande ruota e le montagne russe; colline di pini.
import { tools } from './comuni.js';
export default {
  ricetta: (w, K) => ({ wood: { ...K.pines(620), near: 0.35 }, wild: 1.6, stands: 16, casa: { muri: ['#e8e2d6', '#d8d2c6', '#c9c4ba', '#f2efe8'], tetti: ['#4d5560', '#3f4a58', '#6b7078', '#56606a'] }, curb: ['#f6f4ee', '#d3202a'], astro: '#3f8a4c' }),
  *arredo(k) {
    const { put, THREE } = k, t = tools(k), { box, cyl, mat, white, steel, glass } = t;
    t.wheel(t.free(-42, -116, 24), 27, { rim: '#f4f4f2' }); yield;
    // montagne russe: binario rosso con un giro della morte e i cavalletti bianchi
    t.raise(t.free(40, -190, 34), 34, (g) => { const pts = [], n = 26; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push([Math.cos(a) * 32, 9 + 8 * Math.sin(a * 3 + 1) + 4 * Math.cos(a * 2), Math.sin(a) * 17]); } for (const o of [-0.7, 0.7]) g.add(t.pipe(pts.map(([x, y, z]) => [x * (1 + o / 32), y, z * (1 + o / 17)]), 0.22, mat('#d3202a', 0.4), 150, 6, true)); pts.forEach(([x, y, z], i) => { if (i % 1 === 0) g.add(put(cyl(0.22, 0.3, y, 6), white, x, y / 2, z)); }); g.add(put(new THREE.TorusGeometry(8, 0.24, 6, 40), mat('#2f7fd0', 0.4), 0, 9.2, 0), put(new THREE.TorusGeometry(8, 0.24, 6, 40), mat('#2f7fd0', 0.4), 0, 9.2, 1.4)); for (const s of [-1, 1]) g.add(put(cyl(0.3, 0.4, 14, 6), white, s * 9, 7, 0.7)); });
    yield; // giostra coi cavalli e torre delle sedie
    t.raise(t.free(-95, -170, 12), 12, (g) => { g.add(put(cyl(9, 9, 0.8, 26), mat('#e8c23a'), 0, 0.4, 0), put(cyl(0.6, 9.6, 4, 26), mat('#e85a9a', 0.5), 0, 8.4, 0), put(cyl(9.7, 9.7, 0.9, 26), white, 0, 6.2, 0), put(cyl(1.6, 1.6, 6, 14), mat('#f3d9a8'), 0, 3.4, 0), put(t.ball(0.8), mat('#e8c23a', 0.3, 0.6), 0, 10.8, 0)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.add(put(cyl(0.08, 0.08, 5.4, 5), mat('#e8c23a', 0.3, 0.6), Math.cos(a) * 7, 3.4, Math.sin(a) * 7), put(box(0.7, 1.1, 2), mat(['#ffffff', '#8fd0f0', '#f4b0c8'][i % 3]), Math.cos(a) * 7, 2.6, Math.sin(a) * 7, [0, -a, 0])); } });
    t.raise(t.free(-8, -247, 20), 20, (g) => { g.add(put(box(40, 22, 11), mat('#f0e8da'), 0, 11, 0), put(box(42, 1.2, 13), mat('#c8574a'), 0, 22.4, 0)); for (let f = 0; f < 6; f++) t.windows(g, 38, 3 + f * 3.4, 5.6, 11, 2.2, 1.9); g.add(put(box(14, 5, 8), glass, 0, 2.5, 8)); });
    t.raise(t.free(75, -110, 9), 9, (g) => { g.add(put(cyl(0.9, 1.1, 36, 12), mat('#2f7fd0', 0.4), 0, 18, 0), put(cyl(5, 3, 2, 18), mat('#f4c81e', 0.4), 0, 31, 0), put(cyl(0.1, 2.4, 4, 12), mat('#e8483c', 0.4), 0, 37.6, 0)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.add(put(cyl(0.05, 0.05, 12, 4), steel, Math.cos(a) * 6.4, 25, Math.sin(a) * 6.4), put(box(0.8, 0.9, 0.8), mat('#e8483c'), Math.cos(a) * 6.4, 18.8, Math.sin(a) * 6.4)); } });
  },
};
