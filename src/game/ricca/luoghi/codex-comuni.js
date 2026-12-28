// Coordinate locali in metri. L'origine è sul terreno, anche nelle varianti riflesse.
export function cantiere(k) {
  const T = k.THREE, gruppo = new T.Group(), colori = new Map(), cubo = new T.BoxGeometry(), tubo = new T.CylinderGeometry(1, 1, 1, 8);
  const asse = new T.Vector3(0, 1, 0), verso = k.place.f;
  function sito(x, z, r, libero = false) {
    const [a, b] = k.spot(x, z);
    if (k.D(a, b) <= k.wall + 3 + r || k.P(a, b) > 0) return;
    if (libero && k.taken.some((p) => Math.hypot(p.x - a, p.z - b) < r + p.r)) return;
    k.taken.push({ x: a, z: b, r });
    const g = new T.Group(), y = k.ground(a, b);
    g.position.set(a, y, b); g.scale.x = verso; gruppo.add(g);
    function pezzo(geo, c, u, v, w, sx, sy, sz) {
      if (!colori.has(c)) colori.set(c, k.std(c, c === '#fffade' ? { emissive: c, emissiveIntensity: 1.6 } : {}));
      const m = k.put(geo, colori.get(c), u, v, w); m.scale.set(sx, sy, sz); g.add(m); return m;
    }
    const box = (...args) => pezzo(cubo, ...args);
    function trave(c, r, p, q) {
      const d = new T.Vector3(...q).sub(new T.Vector3(...p)), centro = p.map((v, i) => (v + q[i]) / 2);
      pezzo(tubo, c, ...centro, r, d.length(), r).quaternion.setFromUnitVectors(asse, d.normalize());
    }
    return { g, y, box, trave, disco: (...args) => pezzo(tubo, ...args),
      cupola: (...args) => pezzo(new T.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), ...args),
      libera: () => k.skip.push([a, b, r]) };
  }
  // Piedi oltre gli spalti comuni, mensole a sbalzo verso il rettilineo.
  function fila(x, z, n, passo, crea) {
    for (let i = 0; i < n; i++) {
      const s = sito(x, z + i * passo, passo / 2);
      if (s) { s.libera(); crea(s, i); }
    }
  }
  function fine() {
    // bake appiattisce le matrici: ripristina il verso delle facce riflesse.
    const all = k.bake(gruppo);
    if (verso < 0) all.traverse((m) => {
      if (!m.isMesh) return;
      const geo = m.geometry, indici = [];
      for (let i = 0; i < geo.attributes.position.count; i += 3) indici.push(i, i + 2, i + 1);
      geo.setIndex(indici);
    });
    k.group.add(all);
  }
  return { sito, fila, fine };
}

export const bianco = '#edf1ee', acciaio = '#778795', vetro = '#284960';
export function boxVetrati(s, lato, passo, h, colore) {
  const b = s.box;
  b(acciaio, 0, h / 2 - 2, 0, 10, h + 4, passo);
  for (const y of [h - 6, h - 2]) {
    b(vetro, 0, y, 0, 10.2, 3.5, passo);
    b(colore, 0, y + 1.75, 0, 11, 0.45, passo);
  }
  for (let z = -passo / 2; z < passo / 2; z += 3) b(bianco, -5.2 * lato, h - 4, z, 0.28, 8, 0.22);
}
