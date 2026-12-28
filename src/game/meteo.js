// Il tempo sopra i circuiti del pianeta Formula. Ogni gara ha il suo cielo, che cambia mentre si corre. Nuvole e tramonto sono solo aspetto; quanto è bagnato, invece, conta: lo legge weekend.js.
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/**
 * Per ogni cielo, com'è a `p` (0 = via, 1 = arrivo): `cloud` ombre di nuvole, `grey` cielo coperto, `gold` luce del tramonto, `rain` quanto piove, `wet` quanto è bagnato. Tutto da 0 a 1.
 */
export const SKIES = {
  sereno: () => ({ cloud: 0.55 }),
  nuvole: (p) => ({ cloud: 0.95, grey: 0.16 + 0.2 * ease(0.1, 0.4, p) * ease(0.95, 0.6, p) }),
  tramonto: (p) => ({ cloud: 0.4 * (1 - p), gold: ease(0.04, 0.95, p) }),
  pioggia: () => ({ grey: 1, rain: 0.85, wet: 1 }),
  temporale: (p) => ({ cloud: 0.9 * ease(0.34, 0.1, p), grey: ease(0.08, 0.34, p), rain: ease(0.3, 0.46, p), wet: ease(0.32, 0.6, p) }),
  schiarita: (p) => ({ cloud: 0.8 * ease(0.45, 0.8, p), grey: ease(0.72, 0.36, p), rain: 0.8 * ease(0.42, 0.24, p), wet: 1 - 0.85 * ease(0.36, 0.95, p) }),
};
const NONE = { cloud: 0, grey: 0, gold: 0, rain: 0, wet: 0 };
export const skyAt = (name, p) => ({ ...NONE, ...(SKIES[name] ?? SKIES.sereno)(Math.min(1, Math.max(0, p))) });
/** Dove non piove: i circuiti nel deserto. */
const DRY = new Set(['lusail', 'yasmarina']);
/** Quante volte su cento esce ogni cielo. Di notte niente ombre di nuvole né tramonto; chi è già al tramonto non ci torna. */
export function skiesFor(id, { night = false, late = false } = {}) {
  const w = night ? { sereno: 70, pioggia: 18, temporale: 6, schiarita: 6 } : { sereno: 26, nuvole: 22, tramonto: late ? 0 : 18, pioggia: 12, temporale: 12, schiarita: 10 };
  if (DRY.has(id)) for (const k of ['pioggia', 'temporale', 'schiarita']) delete w[k]; return w;
}
/** Sceglie il cielo di una gara, diverso da quello della gara prima. */
export function pickSky(id, opts, last = null, rng = Math.random) {
  const w = Object.entries(skiesFor(id, opts)).filter(([k, n]) => n > 0 && (k !== last || k === 'sereno')); let r = rng() * w.reduce((s, [, n]) => s + n, 0); for (const [k, n] of w) if ((r -= n) < 0) return k; return 'sereno';
}
