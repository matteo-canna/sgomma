// Grafiche condivise da schermo e telefono: macchie di vernice e icone 3D degli oggetti (renderizzate in Blender).
import { img } from './img.js';

const itemImg = (id, alt, cls = 'item-ico') => `<img class="${cls}" src="${img(`item-${id}`)}" alt="${alt}" draggable="false">`;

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
  turbo: { name: 'Turbo', color: '#ffbe0b', svg: itemImg('turbo', 'Turbo') },
  banana: { name: 'Banana', color: '#ffd21f', svg: itemImg('banana', 'Banana') },
  razzo: { name: 'Razzo', color: '#ff3b30', svg: itemImg('razzo', 'Razzo') },
  scudo: { name: 'Scudo', color: '#2cc8ff', svg: itemImg('scudo', 'Scudo') },
  bomba: { name: 'Bomba', color: '#ff6b2b', svg: itemImg('bomba', 'Bomba') },
  fulmine: { name: 'Fulmine', color: '#ffd814', svg: itemImg('fulmine', 'Fulmine') },
  vernice: { name: 'Vernice', color: '#ff3898', svg: itemImg('vernice', 'Vernice') },
  pacco: { name: 'Pacco', color: '#ffae14', svg: itemImg('pacco', 'Pacco') },
  colla: { name: 'Colla', color: '#ff4fa0', svg: itemImg('colla', 'Colla') },
  capogiro: { name: 'Capogiro', color: '#b05cff', svg: itemImg('capogiro', 'Capogiro') },
  calamita: { name: 'Calamita', color: '#ff3b4e', svg: itemImg('calamita', 'Calamita') },
  soffio: { name: 'Soffio', color: '#38d2ff', svg: itemImg('soffio', 'Soffio') },
};

/** Icone 3D delle modalità speciali (Tieni la Corona, Patata Bollente). */
export const HATS = {
  crown: itemImg('corona', 'Corona', 'item-ico crown'),
  spud: itemImg('patata', 'Patata bollente', 'item-ico crown'),
};
