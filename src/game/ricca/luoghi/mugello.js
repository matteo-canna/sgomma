// Mugello: le colline di Scarperia. Casolari di pietra, filari di cipressi, vigne, il borgo con la torre, e i prati coperti di gente con le tende e i fumogeni.
import { anello, loggia, reticolo, gara, circuito } from './codex-comuni.js';
import { casolare, cipressi, fumogeni, prato, uccelli, vigna } from './moto-comuni.js';

const ambiente = {
  nome: 'MUGELLO', luogo: 'SCARPERIA', livrea: ['#7c1f24', '#f4ecd8', '#f0b52c'], bandiera: ['#2c7a48', '#f2efe4', '#c22f33'],
  curve: [[0.154, 'SAN DONATO'], [0.195, 'LUCO'], [0.216, 'POGGIO SECCO'], [0.295, 'MATERASSI'], [0.315, 'BORGO SAN LORENZO'], [0.386, 'CASANOVA'], [0.415, 'SAVELLI'], [0.469, 'ARRABBIATA 1'], [0.523, 'ARRABBIATA 2'], [0.593, 'SCARPERIA'], [0.614, 'PALAGIO'], [0.705, 'CORRENTAIO'], [0.772, 'BIONDETTI'], [0.867, 'BUCINE']],
  ponti: [0.255, 0.65],
  seme: 1914, alberi: 1500, altezza: 13, giri: 300, vicino: 74, fitto: 0.8, bosco: 0.38, nuvolosita: 0.55, sole: [-0.56, 0.5, 0.66],
  cielo: ['#f0e2c4', '#8fb6d2', '#3f78a8'], suolo: ['#5d7a35', '#7f9a47', '#a9b562'], righe: 0.12, asfalto: ['#3f3e3d', '#5b5957'],
  luce: { sun: ['#ffe6bd', 3.95], fog: ['#e2dcc4', 170, 900] },
  ricetta: { curb: ['#f1ede0', '#c4302f'], runoff: '#3f7d52', tyres: ['#2c7a48', '#f2efe4'], stands: 15, seats: ['#b8282c', '#e0b23a'], crowd: ['#f4d13a', '#c8262b', '#f3efe2', '#f4d13a', '#2f7a4c', '#2e4f8a'], flags: ['#2c7a48', '#f2efe4', '#c22f33', '#f4d13a'], wild: 2, tufts: { n: 19000, c: ['#86a04c', '#6f8f40', '#a3b05c', '#c0b566'] },
    tint: { f: ['#35502b', 0.6], g: ['#7d9a48', 0.4], o: ['#b7a95c', 0.5] }, casa: { muri: ['#e0c190', '#d6ad79', '#e8d2a8', '#c9a271'], tetti: ['#b1623f', '#a4583a', '#bd714c'], tegole: 1, stile: ['casa', 'pietra'] } },
};

/** Il borgo in fondo alla valle: mura, case addossate, chiesa e la torre merlata del palazzo. */
function borgo(k, sito) {
  const r = k.seeded(1306), muri = ['#e0c190', '#d0a878', '#e6d0a8', '#c79c6b', '#dcb68a'], tetti = ['#b1623f', '#a4583a', '#bd714c'];
  for (let i = 0; i < 46; i++) { const a = i * 2.4, d = 9 + Math.sqrt(i) * 10.5, s = sito(402 + Math.cos(a) * d, -300 + Math.sin(a) * d * 0.8, 5, false); if (!s) continue; s.g.rotation.y = r() * 0.5 + (i % 2) * Math.PI / 2; const w = 8 + r() * 6, h = 7 + r() * 7 + Math.max(0, 34 - d) * 0.2, f = 7 + r() * 3, b = s.box, c = muri[i % 5], t = tetti[i % 3]; b(c, 0, h / 2 - 1.5, 0, w, h + 3, f); for (const e of [-1, 1]) b(t, 0, h + f * 0.1, e * f * 0.26, w + 0.9, 0.3, f * 0.58).rotation.x = e * 0.38; for (let u = -1; u <= 1; u++) for (let y = 2.4; y < h - 1; y += 3.1) { b('#3b3530', u * w * 0.3, y, f / 2 + 0.03, 1, 1.5, 0.12); b('#e9dcc2', u * w * 0.3, y - 0.85, f / 2 + 0.08, 1.3, 0.14, 0.24); } }
  const p = sito(398, -302, 12, false); if (p) { p.g.rotation.y = 0.5; const b = p.box, c = '#cda676', m = '#b98f63'; b(c, 0, 9, 0, 22, 22, 15); b(c, -7, 24, 2, 7.5, 44, 7.5); for (const [u, w, y, n, l] of [[0, 0, 20.6, 8, 22], [-7, 2, 46.4, 3, 8.6]]) for (let i = 0; i <= n; i++) for (const e of [-1, 1]) { const q = -l / 2 + l * i / n, z = l > 10 ? 7.5 : l / 2; b(m, u + q, y, w + e * z, l / n * 0.55, 1.7, 0.7); b(m, u + e * l / 2, y, w + (l > 10 ? q * 0.68 : q), 0.7, 1.7, l / n * 0.5); } b(m, -7, 45, 2, 9.2, 1.1, 9.2); for (const y of [14, 22, 30, 38]) b('#3a2f28', -7, y, 5.82, 1.1, 2.2, 0.14); for (let u = -1; u < 4; u++) b('#3a2f28', u * 3 + 1, 12, 7.56, 1.5, 3, 0.14); b('#3a2f28', 2, 1.8, 7.56, 3.4, 5, 0.16); b('#f0ead8', -7, 41.6, 5.86, 3, 3, 0.14); }
  const ch = sito(440, -330, 9, false); if (ch) { const b = ch.box; b('#ead8b4', 0, 6, 0, 11, 14, 20); for (const e of [-1, 1]) b('#b1623f', e * 2.9, 14, 0, 6.6, 0.35, 21).rotation.z = -e * 0.42; b('#d9bd8e', 8, 13, -6, 5, 28, 5); const c = k.put(new k.THREE.ConeGeometry(4, 5, 4).rotateY(Math.PI / 4), k.std('#a4583a', { roughness: 0.9 }), 8, 29.4, -6); ch.g.add(c); ch.disco('#3a2f28', 0, 9, 10.05, 1.5, 0.14, 1.5).rotation.x = Math.PI / 2; }
}

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    // La tribuna centrale: due ordini di gradoni e una pensilina bianca a sbalzo, retta da puntoni rossi.
    fila(-43 * lato, -118, 15, 16, (s, i) => {
      anello(s, 7 * lato, 16, '#a3282c', -lato); const b = s.box; b('#f1ece0', 5.5 * lato, 23.6, 0, 27, 0.5, 16).rotation.z = 0.1 * lato; b('#c4302f', 19 * lato, 25, 0, 0.5, 1.3, 16); b('#ddd5c3', 5.5 * lato, 23.1, 0, 26, 0.16, 16).rotation.z = 0.1 * lato;
      s.trave('#b8282c', 0.4, [-9 * lato, 6, 0], [-5 * lato, 22.6, 0]); s.trave('#b8282c', 0.3, [-8 * lato, 12, 0], [9 * lato, 23.4, 0]); reticolo(s, -6 * lato, 21.6, 0, 22 * lato, 1.7, 1.2, '#8b3a34'); if (i % 3 === 1) bandiera(s, -6 * lato, 23.4, 0, 7.5);
    }); yield;
    // I box: la terrazza col parapetto, e in fondo la torre di controllo a tamburo.
    fila(43 * lato, -88, 11, 16, (s) => { loggia(s, -10 * lato, lato, 16, 11, '#a3282c'); s.box('#e8dfca', -6 * lato, 15.4, 0, 12, 0.4, 16); });
    { const s = sito(47 * lato, 104, 9); if (s) { s.libera(); s.disco('#e9e2d2', 0, 11, 0, 5, 26, 5); for (const y of [7, 13, 19]) s.disco('#7c1f24', 0, y, 0, 5.12, 0.5, 5.12); s.disco(s.pannello('vetri'), 0, 26.6, 0, 7.4, 4.6, 7.4); s.disco('#f4efe2', 0, 29.3, 0, 8.6, 0.8, 8.6); s.disco('#f4efe2', 0, 24, 0, 8, 0.7, 8); s.disco('#7c1f24', 0, 30, 0, 6, 0.8, 6); s.trave('#c9ccce', 0.14, [0, 30, 0], [0, 42, 0]); bandiera(s, 3, 30, 0, 9); } } yield;

    // I prati: qui la gente arriva il giovedì, pianta la tenda e non se ne va più.
    const fumi = []; for (const q of [
      { da: 0.128, a: 0.182, lato: -1, file: 11, fitto: 0.72, seme: 11, fumo: [[0.3, '#ffd21f'], [0.62, '#e2322f']] }, { da: 0.284, a: 0.33, lato: 1, file: 8, fitto: 0.62, seme: 12, fumo: [[0.5, '#ffd21f']] }, { da: 0.366, a: 0.398, lato: -1, file: 10, fitto: 0.76, seme: 13, fumo: [[0.45, '#e2322f']] }, { da: 0.4, a: 0.44, lato: 1, file: 8, fitto: 0.66, seme: 14, fumo: [[0.6, '#ffd21f']] },
      { da: 0.448, a: 0.546, lato: -1, file: 12, fitto: 0.74, seme: 15, fumo: [[0.22, '#ffd21f'], [0.55, '#2f9a55'], [0.8, '#e2322f']] }, { da: 0.676, a: 0.735, lato: -1, file: 9, fitto: 0.7, seme: 16, fumo: [[0.5, '#ffd21f']] }, { da: 0.842, a: 0.91, lato: 1, file: 11, fitto: 0.74, seme: 17, fumo: [[0.35, '#e2322f'], [0.7, '#ffd21f']] },
    ]) { fumi.push(...prato(k, sito, bandiera, q)); yield; } fumogeni(k, fumi);

    // La campagna: casolari sulle colline, con la strada bianca dei cipressi, le vigne e gli ulivi.
    const case_ = [[258, -128, -1.35], [300, 118, -1.7, '#e3c79a'], [212, 300, -2.2, '#d9b07c'], [-268, 236, 1.2, '#e6cfa3'], [-232, -352, 0.7], [120, -505, 0.1, '#d9b07c'], [330, -60, -1.2, '#e8d2a8'], [-330, 60, 1.5, '#dcb988']]; for (const [i, [x, z, giro, muro]] of case_.entries()) { casolare(k, sito, x, z, { giro, muro, torre: i % 3 !== 1, s: 1.02 + (i % 3) * 0.12, tetto: ['#b1623f', '#a85a3b', '#ba6d48'][i % 3] }); yield; }
    const alberi = []; cipressi(k, sito, { alberi, alti: 14, filari: [[246, -108, 176, -20, 7], [254, -104, 184, -14, 7], [288, 132, 214, 176, 7], [294, 142, 220, 187, 7], [204, 318, 150, 384, 7], [213, 324, 160, 391, 7], [-256, 252, -208, 318, 7], [-248, 246, -200, 310, 7], [-222, -340, -160, -300, 7], [105, -490, 60, -440, 7], [360, -260, 330, -80, 8], [370, -258, 341, -82, 8], [330, 190, 410, 150, 8]], soli: [[270, -142], [246, -146], [312, 102], [289, 100], [226, 288], [199, 292], [-282, 226], [-256, 222], [-245, -366], [-218, -364], [343, -74], [318, -72], [420, -262], [386, -254], [452, -300]] }); yield;
    for (const [x, z, giro, file, lunga] of [[232, -196, 0.5, 10, 52], [318, 190, -0.4, 11, 56], [176, 232, 0.9, 8, 44], [-292, 300, 0.7, 9, 46], [368, 20, 0.2, 12, 60], [-286, -398, 0.4, 9, 46], [40, -510, 1.2, 8, 40]]) { vigna(k, sito, x, z, { giro, file, lunga }); yield; }
    borgo(k, sito); yield;
    // Balle di fieno sui campi tagliati.
    { const r = k.seeded(66); for (let i = 0; i < 44; i++) { const s = sito(180 + r() * 260, -210 + r() * 560, 1.6, true); if (!s) continue; s.g.rotation.y = r() * 3; s.disco('#d9b85e', 0, 1.15, 0, 1.2, 1.9, 1.2).rotation.z = Math.PI / 2; s.disco('#c29c48', 0, 1.15, 0, 0.75, 1.94, 0.75).rotation.z = Math.PI / 2; } }
    uccelli(k, [[200, -40, 34, 60, 9], [-140, 240, 30, 46, 7], [90, -420, 32, 40, 6]], { c: '#2c3036', ala: 0.8 });
    yield* fine();
  },
};
