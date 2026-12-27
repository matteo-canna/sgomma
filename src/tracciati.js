// Il disegno di ogni pista visto dall'alto, come una linea sola. Le forme sono ricavate dalle piste vere (test/pianeti.test.js controlla che combacino).
import SHAPES from './contenuti/tracciati.json' with { type: 'json' };

/** La linea chiusa di una pista, in un riquadro di 120 per 120. */
export const outline = (id) => { const p = SHAPES[id]; if (!p) return ''; let d = ''; for (let i = 0; i < p.length; i += 2) d += `${i ? 'L' : 'M'}${p[i] + 60} ${p[i + 1] + 60}`; return `${d}Z`; };
/** `runs`: una luce percorre il giro. */
export const drawing = (id, runs = false) => `<svg class="shape" viewBox="0 0 120 120" aria-hidden="true"><path d="${outline(id)}"/>${runs ? `<path class="run" pathLength="100" d="${outline(id)}"/>` : ''}</svg>`;
/** L'arena: due archi che si rincorrono. */
export const ARENA = '<svg class="arena" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="30"/><g><path d="M50 4A46 46 0 0196 50"/><circle cx="96" cy="50" r="2.6"/></g><g><path d="M50 80A30 30 0 0120 50"/><circle cx="20" cy="50" r="2.6"/></g><circle cx="50" cy="50" r="3"/></svg>';
