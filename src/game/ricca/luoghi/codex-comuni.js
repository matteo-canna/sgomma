// Coordinate locali in metri. L'origine è sul terreno, anche nelle varianti riflesse.
export function cantiere(k) {
  const T = k.THREE, gruppo = new T.Group(), colori = new Map(), cubo = new T.BoxGeometry(), tubo = new T.CylinderGeometry(1, 1, 1, 8);
  const asse = new T.Vector3(0, 1, 0), verso = k.place.f;
  function sito(x, z, r, libero = false, riserva = true) {
    const [a, b] = k.spot(x, z);
    if (k.D(a, b) <= k.wall + 3 + r || k.P(a, b) > 0) return;
    if (libero && k.taken.some((p) => Math.hypot(p.x - a, p.z - b) < r + p.r)) return;
    if (riserva) k.taken.push({ x: a, z: b, r });
    const g = new T.Group(), y = k.ground(a, b);
    g.position.set(a, y, b); g.scale.x = verso; gruppo.add(g);
    function pezzo(geo, c, u, v, w, sx, sy, sz) {
      if (c.isMaterial) colori.set(c, c);
      if (!colori.has(c)) colori.set(c, k.std(c, c === '#fffade' ? { emissive: c, emissiveIntensity: 1.6 } : {}));
      const m = k.put(geo, colori.get(c), u, v, w); m.scale.set(sx, sy, sz); g.add(m); return m;
    }
    const box = (...args) => pezzo(cubo, ...args);
    function trave(c, r, p, q) {
      const d = new T.Vector3(...q).sub(new T.Vector3(...p)), centro = p.map((v, i) => (v + q[i]) / 2);
      pezzo(tubo, c, ...centro, r, d.length(), r).quaternion.setFromUnitVectors(asse, d.normalize());
    }
    return { g, y, box, trave, pannello: (tipo) => pannello(k, colori, tipo), disco: (...args) => pezzo(tubo, ...args),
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

// Riflessi del cielo e dei solai, giunti, tende interne e pubblico in lontananza.
function pannello(k, materiali, tipo) {
  if (materiali.has(tipo)) return materiali.get(tipo);
  const r = k.seeded(279), notte = k.W.night;
  const map = k.face(512, 128, (ctx) => {
    const rect = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    rect('#192630', 0, 0, 512, 128);
    if (tipo === 'spalti') {
      for (let j = 0; j < 4; j++) for (let i = 0; i < 24; i++) {
        const x = i * 21 + r() * 5, y = j * 31 + r() * 6;
        rect(k.W.seats[j % 2], x, y + 15, 19, 16);
        if (r() < 0.1) continue;
        rect(k.W.crowd[Math.floor(r() * k.W.crowd.length)], x + 1, y + 10, 16, 16);
        rect(r() > 0.5 ? '#b37650' : '#f5bc95', x + 5, y + 2, 9, 9);
        rect(r() > 0.4 ? '#332626' : '#ece5d1', x + 4, y, 11, 5);
      }
    } else {
      for (let i = 0; i < 8; i++) {
        const x = i * 64, g = ctx.createLinearGradient(0, 0, 0, 128);
        const luce = notte && r() > 0.35;
        g.addColorStop(0, luce ? '#fff1cf' : '#405460');
        g.addColorStop(0.43, luce ? '#f5c892' : '#89aabc');
        g.addColorStop(0.49, luce ? '#996e46' : '#354758');
        g.addColorStop(1, '#172636');
        rect(g, x + 2, 3, 60, 122);
        rect('rgba(10,24,39,' + r() * 0.4 + ')', x, 0, 64, 128);
        rect('#c2cbd0', x, 0, 2, 128);
        rect('#deded2', x + 9, 20, 42, 2);
        rect('#263742', x, 88, 64, 4);
      }
    }
  });
  const m = k.std('#ffffff', { map, roughness: tipo === 'spalti' ? 0.9 : 0.22,
    ...(notte ? { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.52 } : {}) });
  materiali.set(tipo, m);
  return m;
}

// Logge sopra le autorimesse, con balconata continua e parapetto arretrato.
export function loggia(s, x, lato, passo, y, bordo) {
  const b = s.box, f = x - lato * 9;
  for (const z of [-passo * 0.46, passo * 0.46]) b(acciaio, x + lato * 5, y / 2 - 2, z, 0.9, y + 4, 1);
  b('#394552', x, y - 0.6, 0, 17, 1.1, passo);
  b(s.pannello('vetri'), x, y + 2, 0, 18, 4, passo);
  for (const h of [y, y + 4]) b(bianco, x - lato, h, 0, 20.2, 0.34, passo);
  b(bordo, f - lato * 2, y + 0.45, 0, 0.26, 0.85, passo);
  b(acciaio, f - lato * 2, y + 1.28, 0, 0.1, 0.1, passo);
  for (let z = -passo / 2; z < passo / 2; z += passo / 6) {
    b(acciaio, f - lato * 2, y + 1, z, 0.09, 0.65, 0.09);
    b('#344454', f, y + 2, z, 0.28, 4, 0.14);
  }
}

// Secondo ordine dietro le tribune del motore. I gradoni salgono verso l'esterno.
export function anello(s, x, passo, colore, lato = 1) {
  const b = s.box;
  b('#545b61', x + 5 * lato, 4, 0, 10, 14, passo);
  for (let i = 0; i < 3; i++) {
    const u = x + lato * i * 3, h = 11 + i * 2.2;
    b('#404650', u + lato * 2.5, h - 0.45, 0, 3.6, 2.9, passo);
    b(s.pannello('spalti'), u, h + 1, 0, 0.3, 3.55, passo - 1).rotation.z = -lato * 0.94;
    b(bianco, u, h + 1, passo / 2 - 0.5, 0.4, 3.6, 1).rotation.z = -lato * 0.94;
  }
  b(colore, x - lato, 10.6, 0, 0.5, 1.5, passo);
  b(bianco, x - lato, 11.6, 0, 0.15, 0.12, passo);
}

// Tre correnti e diagonali leggibili dal basso.
export function reticolo(s, x, y, z, dx, dy, h, colore) {
  const p = (i, v) => [x + dx * i / 10, y + dy * i / 10 - v * h, z];
  for (const v of [0, 1]) s.trave(colore, 0.14, p(0, v), p(10, v));
  for (let i = 0; i < 10; i++) s.trave(colore, 0.085, p(i, i % 2), p(i + 1, 1 - i % 2));
}
