// Salti e scorciatoie di una pista del Pianeta Terra come li vede il gioco, per chi modella il mondo: node modelli/salti.mjs <pista>
import { makeTrack } from '../src/game/track.js';
import { trackById } from '../src/game/tracks.js';
import { firma } from '../src/game/salti.js';
const t = makeTrack(trackById(process.argv[2])), r = (v) => Math.round(v * 1e4) / 1e4;
const cuts = t.cuts.map((c) => { // un campione al metro, anche un po' prima e dopo; `y` a sinistra, al centro e a destra: ai due capi segue la strada
  const rows = []; let i = t.find(c.at(-8).x, c.at(-8).z, c.d0); for (let s = -8; s <= c.len + 8.001; s += (c.len + 16) / Math.round(c.len + 16)) { const p = c.at(s); i = t.find(p.x, p.z, c.d0 + (c.d1 - c.d0) * Math.max(0, Math.min(1, s / c.len))); rows.push([s, p.x, p.z, p.h, ...[-c.half, 0, c.half].map((n) => t.over(i, p.x - p.fz * n, p.z + p.fx * n))].map(r)); }
  return { d0: c.d0, d1: c.d1, side: c.side, len: c.len, half: c.half, clean: c.clean, pads: c.pads, rows };
});
process.stdout.write(JSON.stringify({ firma: firma(t), length: t.length, leaps: t.leaps.map(({ kind, d, lat, w, cut, len, skew, r: ray, h, pts, pit, acqua }) => ({ kind, d, lat, w, cut, len, skew, r: ray ?? null, h, pts: pts ?? null, pit: pit ?? null, acqua: !!acqua })), cuts }));
