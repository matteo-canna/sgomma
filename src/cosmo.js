// Lo spazio dietro all'interfaccia, su Mac e telefono: il pianeta in primo piano da una schermata all'altra si sposta invece di sparire; gli altri gli stanno accanto, o fuori dallo schermo.
import { makePlanets } from './pianeta3d.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const slow = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2), fall = (t) => t ** 3.4, mix = (a, b, k) => a + (b - a) * k;

/** Il riquadro di un elemento quando sta fermo: le schede entrano scivolando, e misurarle a metà strada sposterebbe la finestra. */
export function still(el) { if (!el) return null; let left = 0, top = 0; for (let e = el; e; e = e.offsetParent) { left += e.offsetLeft - (e === el ? 0 : e.scrollLeft); top += e.offsetTop - (e === el ? 0 : e.scrollTop); } return { left, top, width: el.offsetWidth, height: el.offsetHeight }; }
/** I pianeti da scegliere: ognuno sta dentro al suo pulsante. */
export function spots(sel) { const more = {}; for (const b of document.querySelectorAll(sel)) { const s = still(b); if (s.width) more[b.dataset.k] = { x: s.left + s.width / 2, y: s.top + s.height / 2, r: Math.min(s.width, s.height) / 2 }; } return more; }
/** Un nome lungo si scrive più piccolo: deve stare in una riga. */
export function entitle(cosmo, name) { if (cosmo.name.textContent === name) return; cosmo.name.textContent = name; cosmo.name.style.setProperty('--n', Math.max(4, name.length)); }
/**
 * Un piccolo sistema solare: il sole al centro e un'orbita per ogni pianeta del gioco, dal primo della lista, il più vicino. Un pianeta nuovo ci entra da solo.
 * `box`: () => { x, y, rx, r } = il centro, mezza larghezza dell'orbita più grande e raggio del sole.
 */
export const solar = (box) => Object.assign((t = 0, ids = []) => {
  const { x, y, rx, r } = box(), n = ids.length, tilt = -0.16, rings = ids.map((_, i) => { const k = rx * (n > 1 ? 0.5 + 0.5 * i / (n - 1) : 1); return { rx: k, ry: k * 0.36, tilt }; });
  const more = Object.fromEntries(ids.map((id, i) => { const o = rings[i], a = 0.5 + i * 2.4 + t * 0.3 * (rx / o.rx) ** 1.5, c = Math.cos(a) * o.rx, s = Math.sin(a) * o.ry, near = Math.sin(a); return [id, { x: x + c * Math.cos(tilt) - s * Math.sin(tilt), y: y + c * Math.sin(tilt) + s * Math.cos(tilt), z: near * o.rx, r: r * (1.2 + near * 0.3) / Math.max(1, n / 3) ** 0.5 }]; }));
  return { more, sun: { x, y, r, rings } };
}, { live: true });
/**
 * `box`: dove mettere lo spazio, dietro a tutto. Una schermata è una funzione che restituisce { x, y, r, clip, more }:
 * centro e raggio del pianeta in primo piano, `more` quelli degli altri per nome (chi non c'è aspetta fuori dallo schermo), in punti, e la finestra da cui si vede [sinistra, sopra, larghezza, altezza, angoli]. Si richiama quando cambia la finestra.
 * `rest`: quando è vero il disegno si ferma, per lasciare la grafica a chi ci sta sopra.
 */
export function makeCosmo(box, { map = 2048, most = 1.5, fine = true, rest = () => false } = {}) {
  const win = document.createElement('div'), canvas = document.createElement('canvas'), name = document.createElement('p'); win.className = 'cosmo'; win.setAttribute('aria-hidden', 'true'); name.className = 'behind'; win.append(name, canvas); box.prepend(win);
  const planet = makePlanets(canvas, { map, fine }), { at, ids } = planet, full = () => [0, 0, innerWidth, innerHeight, 0], copy = () => Object.fromEntries(ids.map((id) => [id, { ...at[id] }])); let who = ids[0];
  const where = (f) => { const o = f(time, ids), r = Math.max(1, o.r ?? 1), main = ids.indexOf(who); return { sun: o.sun, at: Object.fromEntries(ids.map((id, i) => [id, i === main && !o.sun ? { x: o.x, y: o.y, r } : o.more?.[id] ?? { x: i < main ? -1.4 * r : innerWidth + 1.4 * r, y: o.y, r }])), clip: o.clip ?? full() }; };
  let place = () => ({ x: innerWidth / 2, y: innerHeight / 2, r: innerHeight / 3 }), from = null, to = null, k = 1, sec = 1, curve = slow, clip = full(), cut = '', on = false, asked = 0, last = 0, swell = 1, wide = 1, grow = 0, time = 0, arrive = () => {};
  function fit() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2); planet.resize(w, h, Math.min(dpr, most, 2200 / Math.max(w, h)));
    to = where(place); if (k >= 1) set(to); if (to.sun) planet.sun(to.sun);
  }
  function set(o) { for (const id of ids) Object.assign(at[id], { z: 0 }, o.at[id]); clip = o.clip; }
  function draw(now) {
    asked = 0; if (!on || document.hidden) return; const real = (now - last) / 1000 || 0, dt = Math.min(0.05, real); last = now; if (k >= 1 && !grow && rest()) return ask(); // coperto da una finestra: resta fermo l'ultimo disegno
    if (place.live && !calm.matches) { time += dt; to = where(place); if (k >= 1) set(to); } // qui i pianeti si muovono: l'arrivo si ricalcola a ogni immagine
    if (k < 1) {
      k = Math.min(1, k + Math.min(0.3, real) / sec); const e = curve(k), c = slow(Math.min(1, k * 1.15)); for (const id of ids) { const a = from.at[id], b = to.at[id]; at[id].x = mix(a.x, b.x, e); at[id].y = mix(a.y, b.y, e); at[id].z = mix(a.z ?? 0, b.z ?? 0, e); at[id].r = Math.exp(mix(Math.log(a.r), Math.log(b.r), e)); } clip = from.clip.map((v, i) => mix(v, to.clip[i], c)); if (k >= 1) arrive();
    }
    wide += (swell - wide) * (1 - Math.exp(-dt * 7)); const r = at[who].r; at[who].r = r * wide;
    const [x, y, w, h, a] = clip, s = `inset(${y.toFixed(1)}px ${(innerWidth - x - w).toFixed(1)}px ${(innerHeight - y - h).toFixed(1)}px ${x.toFixed(1)}px round ${a.toFixed(1)}px)`; if (s !== cut) win.style.clipPath = cut = s;
    planet.frame(calm.matches && !grow ? 0 : dt); at[who].r = r; grow = Math.max(0, grow - 1); ask();
  }
  const ask = () => { if (on && !asked) asked = requestAnimationFrame(draw); };
  addEventListener('resize', fit); document.addEventListener('visibilitychange', () => { last = performance.now(); ask(); }); fit(); set(to);
  return {
    win, name,
    /** Si sposta alla schermata. `id`: il pianeta in primo piano. `snap`: senza movimento. `dive`: ci si tuffa. Restituisce una promessa: è arrivato. */
    go(f, { id = who, snap = false, dive = false, time: secs = 1.15, speed = 4, stars = 1 } = {}) {
      place = f; if (at[id]) who = id; from = { at: copy(), clip }; to = where(f); planet.sun(to.sun, snap); curve = dive ? fall : slow; sec = secs; swell = 1; planet.speed(speed); planet.stars(stars); arrive(); grow = 60;
      if (snap || calm.matches || !on) { k = 1; set(to); ask(); return Promise.resolve(); } k = 0; ask(); return new Promise((ok) => { arrive = ok; });
    },
    /** Porta una pista davanti; senza nome il pianeta gira da solo. */
    look(id) { planet.look(id); grow = 60; },
    /** Il pianeta si gonfia un poco: qualcuno sta puntando la sua scheda. */
    swell(v) { swell = v; },
    /** Acceso o spento: da spento non disegna nulla. */
    awake(v) { if (v === on) return; on = v; win.hidden = !v; last = performance.now(); if (v) { fit(); ask(); } else { k = 1; arrive(); } },
    /** Disegna il pianeta su un'altra immagine: serve alla cartolina. */
    print(x, o) { const was = copy(); planet.sun(null, true); planet.resize(o.w, o.h, 1); for (const id of ids) Object.assign(at[id], id === who ? { x: o.x, y: o.y, r: o.r, z: 0 } : { x: -2 * o.r, y: 0, r: o.r, z: 0 }); planet.frame(0); x.drawImage(canvas, 0, 0, o.w, o.h); for (const id of ids) Object.assign(at[id], was[id]); fit(); planet.sun(to.sun, true); ask(); },
    get on() { return on; },
  };
}
