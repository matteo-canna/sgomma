// Vita a bordo pista: nomi delle curve, passerelle, commissari, telecamere, maxischermi, prati coi tifosi, mezzi, dirigibile ed elicottero.
// Si accende con `curve` nella scheda `ambiente`: [[a che punto del giro (0-1), 'NOME'], ...]. Tutto si appoggia fuori dalle barriere e diventa pochi disegni.
import { spettatori } from './codex-comuni.js';

const RIGA = 160, LARGA = 1024;

export function* bordopista(k, p) {
  const T = k.THREE, { track, L, wall, put } = k, town = !!k.W.town, notte = !!k.W.night || !!k.W.faro, r = k.seeded(p.seme + 17), [scuro, chiaro, vivo] = p.livrea, tutto = new T.Group(), M = new Map();
  const mat = (c, o = {}) => { const q = c + JSON.stringify(o); if (!M.has(q)) M.set(q, k.std(c, { roughness: 0.7, ...o })); return M.get(q); }, luce = (c, n = 1.5) => mat(c, { emissive: c, emissiveIntensity: notte ? n : n * 0.45 });
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), acciaio = mat('#8a959d', { roughness: 0.5, metalness: 0.4 }), bianco = mat('#e6e4dc'), nero = mat('#23282e');
  const trave = (g, m, s, a, b) => { const u = new T.Vector3(...a), v = new T.Vector3(...b), d = v.clone().sub(u), o = put(box(s, d.length(), s), m); o.position.copy(u.add(v).multiplyScalar(0.5)); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.add(o); };
  const curva = (u) => track.curv[Math.round(u * track.N) % track.N], fuori = (u) => -Math.sign(curva(u) || 1), ponteVicino = (d, m) => track.bridges.some((b) => d > b.d0 - m && d < b.d1 + m);
  /** C'è posto per un oggetto di raggio `raggio`? Fuori dalla strada, all'asciutto, lontano da case e cose già messe. */
  const posto = (x, z, raggio, stretto = 1) => k.D(x, z) > wall + raggio + 2.15 && k.P(x, z) < -0.05 && !k.taken.some((v) => Math.hypot(v.x - x, v.z - z) < (v.r * 0.85 + raggio) * stretto) && !k.place.buildings.some((b) => Math.hypot(b.x - x, b.z - z) < Math.sqrt(b.area) * 0.62 + raggio);
  /** Posa un gruppo a `d` metri dal via e `lat` dal centro; prova anche un po' più in là. `verso`: il punto che guarda. */
  const posa = (d, lat, raggio, verso, fai, ala = 0) => {
    for (const [a, b] of [[0, 0], [0, 3], [8, 0], [-8, 0], [8, 4], [-8, 4], [16, 2], [-16, 2], [0, 7], [10, 7], [-10, 7]]) {
      const q = track.at(d + a, lat + Math.sign(lat) * b); if (ponteVicino((d + a + L) % L, raggio + 14) || !posto(q.x, q.z, raggio)) continue;
      const y = k.ground(q.x, q.z), v = track.at(verso, 0), giro = Math.atan2(v.x - q.x, v.z - q.z); if (ala && [-1, 1].some((e) => k.D(q.x + Math.cos(giro) * ala * e, q.z - Math.sin(giro) * ala * e) < wall + 2.5)) continue; // neanche le estremità passano sopra la strada
      const g = new T.Group(); g.position.set(q.x, y, q.z); g.rotation.y = giro; fai(g, Math.max(0, q.y - y)); tutto.add(g); k.taken.push({ x: q.x, z: q.z, r: raggio }); if (!town) k.skip.push([q.x, q.z, raggio]); return g;
    }
    return null;
  };

  // ---- le scritte: una riga per ogni nome, tutte su una tela sola
  const righe = [...new Set([p.nome, p.luogo, ...p.curve.map(([, n]) => n)])], alta = Math.max(1024, righe.length * RIGA);
  const scritte = k.face(LARGA, alta, (x) => { righe.forEach((t, i) => { const y = i * RIGA; x.fillStyle = i === 1 ? vivo : scuro; x.fillRect(0, y, LARGA, RIGA); x.save(); x.beginPath(); x.rect(0, y, LARGA, RIGA); x.clip(); x.fillStyle = i === 1 ? scuro : vivo; for (const u of [30, 84, 138]) { x.beginPath(); x.moveTo(u, y); x.lineTo(u + 34, y); x.lineTo(u - 6, y + RIGA); x.lineTo(u - 40, y + RIGA); x.fill(); } x.fillStyle = chiaro; x.fillRect(0, y + RIGA - 9, LARGA, 9); let s = 104; do x.font = `${s}px 'Folle', sans-serif`; while (x.measureText(t).width > LARGA - 250 && (s -= 4) > 40); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, LARGA / 2 + 70, y + RIGA / 2 - 2);
    // Riflesso sul bordo verniciato e rivetti alle estremità.
    const bordo = x.createLinearGradient(0, y, 0, y + RIGA);
    bordo.addColorStop(0, '#ffffff40');
    bordo.addColorStop(0.27, '#ffffff04');
    bordo.addColorStop(1, '#00000038');
    x.fillStyle = bordo;
    x.fillRect(0, y, LARGA, RIGA);
    for (const a of [15, LARGA - 15]) for (const b of [14, RIGA - 20]) {
      x.fillStyle = '#14191d';
      x.fillRect(a - 4, y + b - 3, 9, 9);
      x.fillStyle = '#b6bec2';
      x.fillRect(a - 3, y + b - 4, 7, 7);
    }
    x.restore(); }); });
  const carta = k.std('#ffffff', { map: scritte, roughness: 0.6, emissive: '#ffffff', emissiveMap: scritte, emissiveIntensity: notte ? 0.75 : 0.12 }); const fogli = new Map();
  /** Un pannello scritto, largo `w`, che guarda +z. */
  const targa = (g, testo, w, x, y, z, giro = 0) => { const i = Math.max(0, righe.indexOf(testo)), h = w * RIGA / LARGA, q = `${i}|${w}`; if (!fogli.has(q)) { const f = new T.PlaneGeometry(w, h), uv = f.attributes.uv; for (let j = 0; j < 4; j++) uv.setY(j, 1 - (i + (1 - uv.getY(j)) * 0.985 + 0.0075) * RIGA / alta); fogli.set(q, f); } g.add(put(fogli.get(q), carta, x + Math.sin(giro) * 0.13, y, z + Math.cos(giro) * 0.13, [0, giro, 0]), put(box(w + 0.3, h + 0.3, 0.2), nero, x, y, z, [0, giro, 0])); return h; };

  // ---- i nomi delle curve, in faccia a chi arriva
  for (const [u, nome] of p.curve) for (const [m, lato] of [[1, 1], [0.68, 1], [0.68, -1], [0.5, 1], [0.5, -1]]) { // se il cartello grande non ci sta, uno più piccolo; se no all'interno della curva
    const d = u * L, w = (town ? 13 : 17) * m; if (posa(d + 6, fuori(u) * lato * (wall + 5), 1.6, d - 60, (g, su) => { const y = su + 7.6; targa(g, nome, w, 0, y, 0); for (const e of [-0.36, 0.36]) g.add(put(box(0.24, y + 2, 0.24), acciaio, w * e, y / 2 - 1, -0.25)); }, w / 2 + 0.2)) break;
  }
  yield;
  // ---- commissari, telecamere, mezzi: uno per curva, a turno
  const pelle = ['#a8703f', '#d9b48a', '#5f4634', '#e6dccb'].map((c) => mat(c)), tuta = mat('#d5692b'), omino = (g, x, y, z, m = tuta) => g.add(put(box(0.62, 1.1, 0.42), m, x, y + 0.72, z), put(new T.SphereGeometry(0.36, 8, 6), pelle[Math.floor(r() * 4)], x, y + 1.56, z));
  p.curve.forEach(([u], i) => {
    const d = u * L, s = fuori(u);
    posa(d - 34, s * (wall + 5.2), 2.9, d - 60, (g, su) => { g.add(put(box(2.8, 2.7, 2.3), tuta, 0, su + 1.1, 0), put(box(3.3, 0.22, 2.8), bianco, 0, su + 2.6, 0), put(box(2.2, 0.9, 0.1), nero, 0, su + 1.7, 1.18), put(box(0.2, 5.6, 0.2), acciaio, 1.9, su + 2.6, 0.4), put(box(1.7, 1.25, 0.24), nero, 1.9, su + 5.2, 0.5), put(box(1.4, 0.95, 0.06), luce('#35c46a', 2), 1.9, su + 5.2, 0.65)); omino(g, -2.1, su, 0.9); omino(g, 0.4, su + 2.7, 0.2); });
    if (i % 2 === 0) posa(d + 24, s * (wall + 6.6), 2.9, d - 10, (g, su) => { // torre della telecamera
      const h = su + 8.4; for (const x of [-1.3, 1.3]) for (const z of [-1.3, 1.3]) g.add(put(box(0.16, h + 2, 0.16), acciaio, x, h / 2 - 1, z)); for (let y = su; y < h - 1; y += 2.7) for (const z of [-1.3, 1.3]) { trave(g, acciaio, 0.09, [-1.3, y, z], [1.3, y + 2.7, z]); trave(g, acciaio, 0.09, [z, y, 1.3], [z, y + 2.7, -1.3]); }
      g.add(put(box(3.4, 0.2, 3.4), nero, 0, h, 0), put(box(3.4, 0.9, 0.08), mat(vivo), 0, h + 0.55, 1.68), put(box(3.9, 0.16, 3.6), mat(chiaro), 0, h + 3.1, -0.1, [0.12, 0, 0]), put(box(0.7, 0.62, 1.5), nero, 0.2, h + 1.7, 0.7), put(box(0.16, 1.4, 0.16), acciaio, 0.2, h + 0.8, 0.5)); for (const x of [-1.6, 1.6]) g.add(put(box(0.1, 3, 0.1), acciaio, x, h + 1.5, -1.5)); omino(g, 0.1, h, -0.5, mat(scuro)); });
    else posa(d + 20, s * (wall + 6), i % 4 === 1 ? 5.6 : 3, d - 30, (g, su) => { // il mezzo che sposta le macchine ferme, o l'ambulanza
      const ruota = new T.CylinderGeometry(0.62, 0.62, 0.5, 12).rotateZ(Math.PI / 2); for (const x of [-1.15, 1.15]) for (const z of [-1.5, 1.6]) g.add(put(ruota, nero, x, su + 0.6, z)); if (i % 4 === 1) { const giallo = mat('#d9a62c'); g.add(put(box(2.1, 1.2, 4.9), giallo, 0, su + 1.4, 0), put(box(1.2, 1.6, 1.7), mat('#2b3a46', { roughness: 0.2 }), -0.4, su + 2.7, -0.6), put(box(0.42, 0.42, 7.4), giallo, 0.7, su + 3.6, 1.6, [-0.32, 0, 0]), put(box(1.5, 0.24, 0.9), nero, 0.7, su + 4.9, 5)); }
      else g.add(put(box(2.2, 2.3, 5), bianco, 0, su + 1.9, 0), put(box(2.24, 0.34, 5.02), mat('#c0392f'), 0, su + 1.6, 0), put(box(1.9, 0.9, 0.1), mat('#2b3a46', { roughness: 0.2 }), 0, su + 2.4, 2.5), put(box(1.6, 0.28, 0.4), luce('#4a8fff', 2), 0, su + 3.2, 1.4)); });
  });
  yield;
  // ---- passerelle sopra la pista, col nome del circuito e i tifosi che guardano giù
  for (const u of p.ponti ?? []) {
    // Se lì non ci sta (altra strada vicina, acqua, curva) si sposta un po' avanti o indietro.
    const X = wall + 5.4, piedi = (d) => [-1, 1].map((s) => track.at(d, s * X)), libero = (d) => k.curve(d) < 0.0035 && !ponteVicino(d, 40) && piedi(d).every((v) => k.D(v.x, v.z) > wall + 5.05 && k.P(v.x, v.z) < -0.05 && !k.taken.some((o) => Math.hypot(o.x - v.x, o.z - v.z) < o.r * 0.85 + 2)), d = [0, 12, -12, 24, -24, 36, -36, 50, -50, 65, -65, 80, -80].map((a) => (u * L + a + L) % L).find(libero); if (d === undefined) continue;
    const q = track.at(d), lati = piedi(d);
    const g = new T.Group(), Y = 10.6, W = X * 2 + 3.4, passo = W / 14; g.position.set(q.x, q.y, q.z); g.rotation.y = q.h;
    g.add(put(box(W, 0.5, 4.2), mat('#5b646b'), 0, Y, 0), put(box(W, 0.3, 0.3), mat(vivo), 0, Y + 3.1, -2), put(box(W, 0.3, 0.3), mat(vivo), 0, Y + 3.1, 2), put(box(W + 1, 0.18, 4.9), mat(chiaro), 0, Y + 4.4, 0)); for (const z of [-2, 2]) for (let i = 0; i < 14; i++) { const a = -W / 2 + i * passo; trave(g, acciaio, 0.14, [a, Y + (i % 2 ? 3 : 0.2), z], [a + passo, Y + (i % 2 ? 0.2 : 3), z]); if (i % 3 === 0) g.add(put(box(0.14, 4.3, 0.14), acciaio, a + 0.4, Y + 2.2, z)); }
    targa(g, p.nome, 15, 0, Y + 1.35, -2.3, Math.PI); for (const s of [-1, 1]) targa(g, p.luogo, 8.5, s * 12.4, Y + 0.9, -2.3, Math.PI); targa(g, p.nome, 15, 0, Y + 1.35, 2.3);
    for (const s of [-1, 1]) { const y0 = Math.min(0, k.ground(lati[(s + 1) / 2].x, lati[(s + 1) / 2].z) - q.y) - 1.5, h = Y + 4.2 - y0; g.add(put(box(3.4, h, 4.8), mat('#dcd8cc'), s * X, y0 + h / 2, 0), put(box(3.5, 0.9, 4.9), mat(scuro), s * X, Y + 4.2, 0), put(box(2, Y - 2, 0.1), mat('#30475a', { roughness: 0.2 }), s * X, Y / 2 + 0.6, -2.44)); k.taken.push({ x: lati[(s + 1) / 2].x, z: lati[(s + 1) / 2].z, r: 4 }); }
    // Telai dei vani scale, giunti d'appoggio e illuminazione del sottopasso.
    for (const s of [-1, 1]) {
      const x = s * X;
      for (let i = 0; i < 5; i++) {
        g.add(put(box(2.16, 0.12, 0.18), acciaio, x, 1.6 + i * 2.15, -2.54));
      }
      g.add(put(box(0.09, Y - 2, 0.15), acciaio, x, Y / 2 + 0.6, -2.54),
        put(box(3.7, 0.45, 5), mat(scuro), x, Y - 0.38, 0),
        put(box(3.7, 0.16, 5), mat(vivo), x, Y - 0.71, 0),
        put(box(W, 0.32, 0.26), acciaio, 0, Y - 0.4, s * 1.82));
      trave(g, acciaio, 0.42, [s * (X - 1), Y - 3.2, 0], [s * (X - 3.4), Y - 0.3, 0]);
      for (let i = -2; i <= 2; i++) {
        g.add(put(box(2.6, 0.09, 0.22), notte ? luce('#ffecca', 1.8) : bianco, i * W / 6, Y - 0.31, s * 1.32));
      }
    }
    for (let i = 0; i < 16; i++) omino(g, (r() - 0.5) * (W - 9), Y + 0.25, -1.1 + r() * 1.8, mat(k.W.crowd[Math.floor(r() * k.W.crowd.length)])); tutto.add(g);
  }
  yield;
  // ---- maxischermi: la pianta della pista e la classifica, girati verso i tifosi e chi arriva
  const quadro = k.face(1024, 576, (x) => {
    x.fillStyle = '#0d1420'; x.fillRect(0, 0, 1024, 576); x.fillStyle = scuro; x.fillRect(0, 0, 1024, 84); x.fillStyle = vivo; x.fillRect(0, 84, 1024, 8); x.fillStyle = chiaro; x.font = "58px 'Folle', sans-serif"; x.textBaseline = 'middle'; x.fillText(p.nome, 34, 46);
    let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (let i = 0; i < track.N; i++) { a = Math.min(a, track.x[i]); b = Math.max(b, track.x[i]); c = Math.min(c, track.z[i]); e = Math.max(e, track.z[i]); } const z = Math.min(470 / (b - a), 420 / (e - c)); for (const [w, t] of [[26, '#2a3a50'], [11, chiaro]]) { x.strokeStyle = t; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= track.N; i += 3) { const j = i % track.N; x.lineTo(740 - (track.x[j] - (a + b) / 2) * z, 338 - (track.z[j] - (c + e) / 2) * z); } x.closePath(); x.stroke(); }
    ['#e07a2c', '#3b6fc4', '#c23a40', '#2fae9a', '#d9b13c', '#8b94a0', '#7a4fb0'].forEach((t, i) => { const y = 118 + i * 62; x.fillStyle = '#1a2536'; x.fillRect(30, y, 390, 52); x.fillStyle = t; x.fillRect(30, y, 12, 52); x.fillStyle = '#ffffff'; x.font = "36px 'Folle', sans-serif"; x.fillText(String(i + 1), 62, y + 28); x.fillStyle = t; x.fillRect(110, y + 16, 130 + (i * 37) % 60, 20); x.fillStyle = '#aab6c6'; x.fillText(i ? `+${(i * 1.37).toFixed(1)}` : 'GIRO', 312, y + 28); });
    // Posizione del traguardo e dei punti indicati dai cartelli sul circuito.
    for (const u of [...p.curve.map(([u]) => u), 0]) {
      const j = Math.round(u * track.N) % track.N;
      const px = 740 - (track.x[j] - (a + b) / 2) * z;
      const py = 338 - (track.z[j] - (c + e) / 2) * z;
      x.fillStyle = u ? '#65caed' : '#ffcc48';
      x.beginPath();
      x.arc(px, py, u ? 8 : 13, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = '#00000024';
    for (let y = 0; y < 576; y += 4) x.fillRect(0, y, 1024, 1);
  });
  const vivoQuadro = k.std('#ffffff', { map: quadro, emissive: '#ffffff', emissiveMap: quadro, emissiveIntensity: notte ? 1.15 : 0.7, roughness: 0.4 });
  p.curve.filter((_, i) => i % 3 === 1).slice(0, 3).forEach(([u]) => { const d = u * L, s = fuori(u); posa(d + 34, s * (wall + 12), 8, d - 20, (g, su) => { const y = su + 9.6, w = town ? 11 : 14.5, h = w * 9 / 16; g.add(put(new T.PlaneGeometry(w, h), vivoQuadro, 0, y, 0.72), put(box(w + 0.7, h + 0.7, 1.3), nero, 0, y, 0), put(box(w + 0.7, 0.5, 1.5), mat(vivo), 0, y - h / 2 - 0.5, 0)); for (const x of [-w * 0.34, w * 0.34]) { g.add(put(box(0.7, y + 3, 0.7), acciaio, x, y / 2 - 1.6, -0.9)); trave(g, acciaio, 0.3, [x, -0.5, -4.4], [x, y, -0.9]); } g.add(put(box(w * 0.9, 1.2, 3), mat('#8f948f'), 0, su, -1)); }); });
  yield;
  // ---- prati in pendenza pieni di tifosi, dove c'è spazio
  if (!town) {
    const gente = spettatori(k, k.W.crowd), pezza = new T.PlaneGeometry(26, 10.4); { const uv = pezza.attributes.uv; for (let j = 0; j < 4; j++) uv.setY(j, uv.getY(j) * 0.42); } const terra = mat(p.suolo[0]);
    p.curve.forEach(([u], i) => { for (const [a, l] of [[58, 16], [-78, 16]]) { if ((i + (a > 0 ? 0 : 1)) % 2) continue; const d = u * L + a, s = fuori(u); posa(d, s * (wall + l), 15.6, d, (g, su) => { g.add(put(box(28, 5.4, 9.4), terra, 0, su + 0.4, -1.4, [0.5, 0, 0]), put(pezza, gente, 0, su + 3.3, -0.1, [-1.07, 0, 0]), put(box(27, 1, 0.14), mat(scuro), 0, su + 1.2, 5), put(box(27, 0.12, 0.2), bianco, 0, su + 1.75, 5)); for (let x = -12; x <= 12; x += 6) g.add(put(box(0.12, 1.9, 0.12), acciaio, x, su + 0.9, 5)); targa(g, i % 2 ? p.luogo : p.nome, 6.2, 0, su + 1.2, 5.05); for (const x of [-10.5, 9]) { const c = mat(x < 0 ? vivo : chiaro); g.add(put(new T.ConeGeometry(2.6, 1.3, 4).rotateY(Math.PI / 4), c, x, su + 9, -5.2), put(box(0.12, 4.6, 0.12), acciaio, x, su + 6.4, -5.2)); } }); } });
  }
  yield;
  k.group.add(k.bake(tutto)); yield;

  // ---- in cielo: il dirigibile gira largo, l'elicottero segue la pista
  const cielo = (fai) => { const g = new T.Group(); fai(g); const o = k.bake(g); k.group.add(o); return o; };
  const nave = cielo((g) => { g.add(put(new T.SphereGeometry(1, 28, 18).scale(4.6, 4.6, 15), mat(chiaro, { roughness: 0.45 }), 0, 0, 0), put(new T.SphereGeometry(1, 28, 6, 0, Math.PI * 2, 1.36, 0.42).scale(4.72, 4.72, 15.1), mat(vivo, { roughness: 0.45 }), 0, 0, 0), put(box(1.9, 1.7, 5), mat(scuro), 0, -5, 1), put(box(1.94, 0.6, 4), mat('#30475a', { roughness: 0.2 }), 0, -4.8, 1)); for (let a = 0; a < 4; a++) { const q = a * Math.PI / 2 + Math.PI / 4; g.add(put(box(0.3, 5, 4), mat(vivo), Math.sin(q) * 3.6, Math.cos(q) * 3.6, -12.4, [0, 0, -q])); } for (const s of [-1, 1]) targa(g, p.nome, 13, s * 4.75, 0.4, 0.5, s * Math.PI / 2); if (notte) g.add(put(box(0.5, 0.5, 0.5), luce('#ff4a3a', 3), 0, -6, 1)); });
  const raggio = Math.min(k.span * 0.3, 330); const vola = (t) => { const a = t * 0.017 + p.seme; nave.position.set(k.cx + Math.cos(a) * raggio, 118 + Math.sin(t * 0.21) * 3, k.cz + Math.sin(a) * raggio); nave.rotation.y = -a; }; vola(0); k.beats.push(vola);
  const mosca = cielo((g) => { const c = mat(scuro), v = mat('#30475a', { roughness: 0.15, metalness: 0.2 }); g.add(put(new T.SphereGeometry(1, 16, 12).scale(1.5, 1.45, 2.6), c, 0, 0, 0), put(new T.SphereGeometry(1, 14, 10).scale(1.32, 1.2, 1.6), v, 0, 0.12, 1.35), put(box(0.5, 0.6, 6), c, 0, 0.5, -4.6), put(box(0.16, 2, 1.1), mat(vivo), 0, 1.4, -7.4), put(box(0.3, 0.7, 0.3), acciaio, 0, 1.7, 0), put(new T.SphereGeometry(0.42, 10, 8), nero, 0.9, -1.3, 1.6)); for (const s of [-1, 1]) g.add(put(box(0.14, 0.14, 4.2), acciaio, s * 1.2, -2, 0.2), put(box(0.1, 1, 0.1), acciaio, s * 1.1, -1.5, 1), put(box(0.1, 1, 0.1), acciaio, s * 1.1, -1.5, -0.8)); });
  const pale = new T.Mesh(box(12, 0.06, 0.42), nero); pale.position.y = 2.1; mosca.add(pale); const disco = new T.Mesh(new T.CircleGeometry(6, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#8a939b', transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide })); disco.position.y = 2.12; mosca.add(disco);
  const segue = (t) => { const d = (t * 19 + 120) % L, a = track.at(d, 34), b = track.at(d + 26, 34), h = Math.atan2(b.x - a.x, b.z - a.z); mosca.position.set((a.x + b.x) / 2, Math.max(a.y, b.y) + 46 + Math.sin(t * 0.6) * 1.5, (a.z + b.z) / 2); mosca.rotation.set(0.12, h, Math.sin(t * 0.8) * 0.05); pale.rotation.y = t * 31; }; segue(0); k.beats.push(segue);
}
