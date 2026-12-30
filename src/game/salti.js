// I salti: pedane, radici, gradini, fossati e funghi. Ognuno è un profilo di altezze sopra la strada: lo stesso che usa la gara e che modella il mondo.

/** Curva che passa per i punti dati, dritta fra uno e l'altro. */
const line = (pts, s) => { if (s <= pts[0][0] || s >= pts.at(-1)[0]) return 0; let k = 1; while (pts[k][0] < s) k++; const [a, p] = pts[k - 1], [b, q] = pts[k]; return p + (q - p) * (s - a) / (b - a || 1); };
/**
 * `pts`: altezza sopra la strada metro per metro. `lips`: dove si stacca. `kick`: quanta velocità diventa salto, `most`: al massimo quanti m/s in su. `pit`: il fondo del fossato, dove si rallenta.
 * `skew`: di quanto è di sbieco, metri in avanti per ogni metro di lato. `w`: quanto è largo da bordo a bordo; senza, prende tutta la strada.
 */
const KINDS = {
  /** Pedana di assi: si vola lontano. */
  pedana: ({ h = 1.6, len = 9 }) => ({ h, pts: [[0, 0], [len, h], [len + 0.02, 0]], lips: [len], kick: 0.2, most: 11.5 }),
  /** Radice o tronco di traverso: un balzo corto. */
  radice: ({ h = 0.6, len = 4.4 }) => ({ h, pts: Array.from({ length: 9 }, (_, i) => [len * i / 8, h * Math.sin(Math.PI * i / 8) ** 0.6]), lips: [len / 2], kick: 0.06, most: 3.6 }),
  /** Gradini in discesa: fra uno e l'altro si corre in piano, poi si cade. */
  gradini: ({ h = 1.4, len = 24, n = 3 }) => ({ h, pts: Array.from({ length: n }, (_, i) => [[len * i + (i ? 0.02 : 0), 0], [len * (i + 1), h]]).flat().concat([[len * n + 0.02, 0]]), lips: Array.from({ length: n }, (_, i) => len * (i + 1)), kick: 0, most: 0 }),
  /** Fossato fra due argini: chi arriva veloce lo salta, chi va piano ci scende dentro e rallenta. */
  fossato: ({ h = 1.4, up = 18, gap = 11, to = 1.1, down = 18 }) => ({ h, pts: [[0, 0], [up, h], [up + 0.02, 0], [up + gap - 3.4, 0], [up + gap, to], [up + gap + down, 0]], lips: [up], kick: 0.12, most: 8, pit: [up + 0.02, up + gap - 2.6] }),
  /** Cappello di fungo: rimbalza. */
  fungo: ({ h = 1, r = 3.6 }) => ({ r, h, len: r * 2, lips: [r], kick: 0.17, most: 9.5 }),
  /** Soffio d'acqua o di vapore da un foro nella strada: manda più in alto di tutto. */
  getto: ({ h = 0.4, r = 3.4 }) => ({ r, h, len: r * 2, lips: [r], kick: 0.3, most: 15 }),
  /** Come un getto, ma erutta a tempo: `ritmo` = ogni quanti secondi e per quanti. Da spento è solo un dosso. */
  geyser: ({ h = 0.4, r = 3.6, ritmo = [4.2, 2.3] }) => ({ r, h, ritmo, len: r * 2, lips: [r], kick: 0.32, most: 15.5 }),
};
/** Stesso salto, altro aspetto: lo sa solo chi modella il mondo. */
Object.assign(KINDS, { conchiglia: KINDS.fungo, tentacolo: KINDS.radice, vertebra: ({ h = 0.45, len = 5 }) => KINDS.radice({ h, len }) });
/** Un geyser erutta in questo momento? `t` = secondi di gara: quelli vicini vanno uno dopo l'altro. */
export const erutta = (l, t) => { const [ogni, per] = l.ritmo, q = ((t - l.d * 0.031) % ogni + ogni) % ogni; return q < per; };
/** Un salto pronto da usare: `len` metri di strada, `at(s, x)` = altezza a `s` metri dall'inizio e `x` metri dal suo centro. */
export function makeLeap(o) {
  const q = KINDS[o.kind](o), len = q.len ?? q.pts.at(-1)[0], w = q.r ? q.r * 2 : o.w ?? null, skew = o.skew ?? 0;
  return { ...o, ...q, len, w, skew, lat: o.lat ?? 0, at: q.r ? (s, x) => { const e = ((s - q.r) ** 2 + x * x) / (q.r * q.r); return e >= 1 ? 0 : q.h * (1 - e) ** 0.6; } : (s) => line(q.pts, s) };
}
/** Riassunto di salti e scorciatoie: il mondo modellato se lo porta dietro, così una prova dice se è rimasto indietro. */
export const firma = (t) => [...t.leaps.map((l) => [l.kind, l.cut ?? '-', l.d, l.lat, l.w ?? '-', l.skew, l.len.toFixed(1), l.h].join(' ')), ...t.cuts.map((c) => ['scorciatoia', c.side, c.half, ...[c.d0, c.d1, c.len].map((v) => v.toFixed(0))].join(' '))].join('|');
