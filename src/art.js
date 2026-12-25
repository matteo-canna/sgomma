// Disegni vettoriali condivisi da schermo e telefono.
import { newFaces } from './contenuti/index.js';

const svg = (body, vb = '0 0 64 64') => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const eyes = (y = 32, dx = 9, r = 4.2) => [-dx, dx].map((d) => `<circle cx="${32 + d}" cy="${y}" r="${r}" fill="#16181d"/><circle cx="${33.4 + d}" cy="${y - 1.5}" r="1.4" fill="#fff"/>`).join('');

export const FACES = {
  volpe: svg(`<path d="M10 6l14 12h16L54 6l2 24c0 16-12 28-24 28S8 46 8 30z" fill="#ff7a1f"/><path d="M8 34c8 0 16 4 24 12 8-8 16-12 24-12-1 14-12 24-24 24S9 48 8 34z" fill="#fff"/><path d="M14 13l8 7-8 4zM50 13l-8 7 8 4z" fill="#6b2a08"/>${eyes(33, 11)}<ellipse cx="32" cy="47" rx="4.5" ry="3.4" fill="#16181d"/>`),
  orso: svg(`<circle cx="14" cy="15" r="9" fill="#8a5636"/><circle cx="50" cy="15" r="9" fill="#8a5636"/><circle cx="14" cy="15" r="4.5" fill="#d9a27a"/><circle cx="50" cy="15" r="4.5" fill="#d9a27a"/><circle cx="32" cy="34" r="25" fill="#8a5636"/><ellipse cx="32" cy="43" rx="13" ry="10.5" fill="#e6bd98"/>${eyes(30, 10)}<ellipse cx="32" cy="38.5" rx="5" ry="3.6" fill="#16181d"/><path d="M27 46q5 5 10 0" stroke="#16181d" stroke-width="2.4" fill="none" stroke-linecap="round"/>`),
  rana: svg(`<circle cx="17" cy="17" r="12" fill="#37b34a"/><circle cx="47" cy="17" r="12" fill="#37b34a"/><ellipse cx="32" cy="38" rx="27" ry="21" fill="#37b34a"/><circle cx="17" cy="16" r="8" fill="#fff"/><circle cx="47" cy="16" r="8" fill="#fff"/><circle cx="18.5" cy="17" r="4.4" fill="#16181d"/><circle cx="45.5" cy="17" r="4.4" fill="#16181d"/><path d="M14 41q18 15 36 0" stroke="#14521f" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="12" cy="37" r="3.6" fill="#ff9d9d"/><circle cx="52" cy="37" r="3.6" fill="#ff9d9d"/>`),
  pinguino: svg(`<ellipse cx="32" cy="33" rx="25" ry="27" fill="#26324d"/><path d="M32 22c4-7 19-5 18 10-1 14-9 25-18 25S15 46 14 32c-1-15 14-17 18-10z" fill="#fff"/>${eyes(30, 8.5)}<path d="M24 38h16l-8 9z" fill="#ffae1a"/>`),
};

for (const [id, body] of Object.entries(newFaces)) FACES[id] = svg(body);

/** Macchie di vernice sullo schermo di un giocatore: ai lati, al centro resta uno spiraglio per guidare. */
export const SPLATS = (() => {
  // Curve morbide tra i punti medi: bordo irregolare ma tondo, più qualche schizzo.
  const blob = (x, y, r, c) => {
    const pts = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 6.283, q = r * (i % 2 ? 0.8 : 1.05 + ((i * 5) % 7) * 0.05); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
    const mid = (i) => { const [p, q] = [pts[i % 14], pts[(i + 1) % 14]]; return `${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`; };
    const drops = [0.7, 2.5, 4.4].map((a, i) => `<circle cx="${(x + Math.cos(a) * r * 1.45).toFixed(1)}" cy="${(y + Math.sin(a) * r * 1.45).toFixed(1)}" r="${(r * (0.1 + i * 0.05)).toFixed(1)}" fill="${c}"/>`).join('');
    return `<path d="M${mid(13)}${pts.map((p, i) => `Q${p.map((v) => v.toFixed(1)).join(' ')} ${mid(i)}`).join('')}z" fill="${c}"/>${drops}`;
  };
  return `<svg viewBox="0 0 160 100" preserveAspectRatio="none" aria-hidden="true">${blob(32, 40, 22, '#ff4fa0')}${blob(122, 30, 18, '#58d6ff')}${blob(62, 88, 13, '#ffd21f')}${blob(131, 68, 17, '#7ddb4a')}${blob(18, 80, 13, '#c98bff')}</svg>`;
})();

export const ITEMS = {
  turbo: { name: 'Turbo', svg: svg('<path d="M36 4L12 37h15l-5 23 29-36H34z" fill="#ffd21f" stroke="#16181d" stroke-width="3.5" stroke-linejoin="round"/>') },
  olio: { name: 'Olio', svg: svg('<path d="M32 5c10 15 17 23 17 34a17 17 0 01-34 0C15 28 22 20 32 5z" fill="#5a3fb8" stroke="#16181d" stroke-width="3.5"/><path d="M23 39a9 9 0 008 9" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>') },
  razzo: { name: 'Razzo', svg: svg('<g transform="rotate(45 32 32)" stroke="#16181d" stroke-width="3.2" stroke-linejoin="round"><path d="M22 44l-9 9V38l9-7zM42 44l9 9V38l-9-7z" fill="#ffd21f"/><path d="M32 3c8 8 11 17 11 27v16H21V30C21 20 24 11 32 3z" fill="#ff4b3e"/><circle cx="32" cy="26" r="5.5" fill="#dff4ff"/><path d="M26 49h12l-6 12z" fill="#ff9d1f"/></g>') },
  scudo: { name: 'Scudo', svg: svg('<path d="M32 4l22 8v18c0 15-9 25-22 30C19 55 10 45 10 30V12z" fill="#58d6ff" stroke="#16181d" stroke-width="3.5" stroke-linejoin="round"/><path d="M32 13v37c-8-4-13-11-13-21V18z" fill="#fff" opacity=".7"/>') },
  bomba: { name: 'Bomba', svg: svg('<circle cx="28" cy="38" r="21" fill="#2a2f3b" stroke="#16181d" stroke-width="3.5"/><path d="M42 22q6-12 14-8" stroke="#8a5636" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M56 5l2 6 6 1-5 4 2 6-6-3-5 4 1-7-5-4 6-1z" fill="#ff9d1f"/><path d="M16 34a13 13 0 018-9" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/>') },
  fulmine: { name: 'Fulmine', svg: svg('<path d="M12 27a11 11 0 013-21 15 15 0 0127-1 12 12 0 0110 22z" fill="#7d8bb0" stroke="#16181d" stroke-width="3.5" stroke-linejoin="round"/><path d="M34 22L18 43h11l-5 18 22-25H34l6-14z" fill="#ffd21f" stroke="#16181d" stroke-width="3" stroke-linejoin="round"/>') },
  vernice: { name: 'Vernice', svg: svg('<path d="M32 6c5 0 5 8 10 9s10-5 13 0-5 8-4 13 9 6 7 12-10 1-13 5 1 13-5 14-6-9-11-10-10 6-14 2 4-9 2-14-11-5-10-11 9-3 13-7 6-13 12-13z" fill="#ff4fa0" stroke="#16181d" stroke-width="3.5" stroke-linejoin="round"/><circle cx="26" cy="27" r="4" fill="#fff"/>') },
  molla: { name: 'Molla', svg: svg(`<rect x='16' y='47' width='32' height='10' rx='4' fill='#94a3b8' stroke='#16181d' stroke-width='3.5'/><path d='M18 45l28-8' stroke='#16181d' stroke-width='11' stroke-linecap='round' fill='none'/><path d='M18 45l28-8' stroke='#ffd21f' stroke-width='4.5' stroke-linecap='round' fill='none'/><path d='M18 33l28-8' stroke='#16181d' stroke-width='11' stroke-linecap='round' fill='none'/><path d='M18 33l28-8' stroke='#ffd21f' stroke-width='4.5' stroke-linecap='round' fill='none'/><rect x='11' y='10' width='42' height='12' rx='5' fill='#ff4d5a' stroke='#16181d' stroke-width='3.5'/><path d='M18 15h16' stroke='#fff6e2' stroke-width='3' fill='none' stroke-linecap='round'/>`) },
  colla: { name: 'Colla', svg: svg(`<path d='M32 10c7 0 9 7 15 6 6-1 11 4 9 10-2 5 4 9 2 15-2 6-9 6-13 10-4 4-11 6-16 2-5-4-12-1-16-6-4-5 1-11-2-16-3-6 2-13 9-13 5 0 6-8 12-8z' fill='#ff5ea8' stroke='#16181d' stroke-width='3.5' stroke-linejoin='round'/><circle cx='12' cy='15' r='4.5' fill='#ff5ea8' stroke='#16181d' stroke-width='3.5'/><circle cx='54' cy='52' r='4' fill='#ff5ea8' stroke='#16181d' stroke-width='3.5'/><ellipse cx='26' cy='26' rx='6' ry='4' fill='#ffc2df'/><circle cx='39' cy='38' r='4.5' fill='#ffc2df'/><path d='M22 25a5 5 0 016-2' stroke='#fff6e2' stroke-width='2.8' fill='none' stroke-linecap='round'/>`) },
  capogiro: { name: 'Capogiro', svg: svg('<circle cx="32" cy="32" r="27" fill="#c98bff" stroke="#16181d" stroke-width="3.5"/><path d="M32 32c0-5 8-5 8 2s-10 10-16 4-3-19 8-20 19 8 17 18-9 15-17 15" stroke="#16181d" stroke-width="4.5" fill="none" stroke-linecap="round"/>') },
};
