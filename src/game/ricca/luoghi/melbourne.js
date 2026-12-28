// Melbourne: il parco attorno al lago, le vele, i grattacieli dietro, il palazzo dello sport dal tetto curvo.
import { tools } from './comuni.js';
export default {
  ricetta: (w, K) => ({ wood: { ...K.oak(520, ['#5f9040', '#74a24a', '#4f8038', '#86a858']), near: 0.3 }, wild: 2.2, casa: { muri: ['#e9dfd0', '#c98f6e', '#b87a5e', '#f3efe6', '#d8cbb8'], tetti: ['#8a4f3c', '#6f6a66', '#a3604a'] }, curb: ['#f4f2ec', '#c9202a'], runoff: '#8d9094', astro: '#3f8a4c', flags: ['#1f8f4a', '#ffd21f', '#ffffff', '#1f3f8a'], tint: { g: ['#6f9c46', 0.35] } }),
  *arredo(k) {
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
  },
};
