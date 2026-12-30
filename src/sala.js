// I kart veri schierati per l'arrivo e i premi, e il passaggio che copre i cambi di pista.
const GAP = 2.95, AHEAD = 21, FAR = 13.5; // metri: fra un kart e l'altro, oltre il traguardo, dalla telecamera
import { filmato, redraw } from './anteprima.js';
import { drawing } from './tracciati.js';
import { PODIO } from './game/scene.js';
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), painted = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));

/** `room()` dice quanto spazio lasciano libero i pannelli: { left, bottom } in punti dello schermo. */
export function makeHall(scene, plates, room, side, land = () => {}) {
  // Quando i pannelli cambiano misura l'inquadratura scivola, non salta.
  const follow = (ask) => {
    let free = null, goal = null, askedAt = -1, last = 0;
    return (t) => {
      if (!goal || t - askedAt > 0.3) { goal = ask(); askedAt = t; }
      const near = free && !calm.matches ? 1 - Math.exp((last - t) * 7) : 1, from = free ?? goal; last = t;
      return (free = { left: from.left + (goal.left - from.left) * near, bottom: from.bottom + (goal.bottom - from.bottom) * near });
    };
  };
  const moves = []; let race = null, across = 4, rows = 1; const space = follow(room);
  const place = (k, i) => {
    const back = Math.floor(i / across), here = Math.min(across, race.karts.length - back * across), q = (i % across - (here - 1) / 2) * (back > 1 && here > 1 ? Math.min(1.6, (across - 1) / (here - 1)) : 1), d = AHEAD - back * 5.2, p = race.track.at(d, -q * GAP), h = race.track.at(d).h - q * Math.min(0.27, 1 / across); // slot 0 a sinistra di chi guarda
    Object.assign(k, { x: p.x, z: p.z, ox: p.x, oz: p.z, h, oh: h, home: h, v: 0, y: 0, oy: 0, safe: 0, steer: 0 });
  };
  return {
    /** Mette in posa una gara che non parte. */
    lineUp(r) { race = r; const n = r.karts.length; rows = Math.ceil(n / 6); across = Math.ceil(n / rows); moves.length = 0; r.time = -9; r.events.length = 0; r.karts.forEach(place); },
    /** Il kart `i` arriva dall'alto (`join`) o fa una giravolta perché ha cambiato vestito. */
    move(i, join) { moves[i] = { join, at: performance.now(), down: false }; },
    tick(now) {
      race.karts.forEach((k, i) => {
        const m = moves[i], t = now / 1000; k.steer = 0.5 * Math.sin(t * 0.55 + i * 1.9) ** 3; if (calm.matches) { moves[i] = null; k.steer = 0; return; }
        if (!m) return; const s = (now - m.at) / 1000; let y = 0, turn = 0;
        if (m.party) { const f = (s % 1.5) / 1.5; y = Math.abs(Math.sin(s * 5.2)) * 0.9 * (s < 6 ? 1 : 0.4); turn = f < 0.5 && s < 6 ? (1 - (1 - f * 2) ** 3) * Math.PI * 2 : 0; if (!m.down) { m.down = true; land(k); } }
        else if (m.join) { const f = s / 0.5; y = f < 1 ? 7 * (1 - f * f) : 0.55 * Math.max(0, Math.sin((f - 1) * 5.4)) * (f < 1.6 ? 1 : 0); if (f >= 1 && !m.down) { m.down = true; land(k); } if (f > 1.7) moves[i] = null; }
        else { const f = Math.min(1, s / 0.75); y = 1.1 * Math.sin(f * Math.PI); turn = (1 - (1 - f) ** 3) * Math.PI * 2; if (f === 1) moves[i] = null; }
        k.y = k.oy = moves[i] ? y : 0; k.h = k.oh = k.home + (moves[i] ? turn : 0);
      });
    },
    pose(cam, t, w, h) {
      const free = space(t);
      const p = race.track.at(AHEAD), fx = Math.sin(p.h), fz = Math.cos(p.h), sway = calm.matches ? 0 : Math.sin(t * 0.21) * 0.7;
      const tall = Math.max((across * GAP + 2.5) / ((w - free.left) / w) / cam.aspect, [5.4, 7.4, 9.6][rows - 1] / ((h - free.bottom) / h));
      cam.fov = (Math.atan(tall / 2 / FAR) * 360) / Math.PI; cam.position.set(p.x + fx * FAR + fz * sway, [2.5, 5.6, 7.6][rows - 1], p.z + fz * FAR - fx * sway); cam.lookAt(p.x, 1.6, p.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      // Le ruote davanti cadono appena sopra la targhetta, qualunque sia la forma della finestra.
      const base = cam.position.clone().set(p.x + fx * 2.2, 0, p.z + fz * 2.2).project(cam), foot = ((1 - base.y) / 2) * h;
      cam.setViewOffset(w, h, -free.left / 2, foot - (h - free.bottom), w, h); cam.updateProjectionMatrix();
    },
    /** Il pilota `i` esulta: saltelli e giravolte finché non cambia premio. */
    cheer(i) { moves[i] = { party: true, at: performance.now(), down: false }; },
    /** Premiazione: si va incontro al kart `i`, con lo spazio in basso per la targa. */
    stage(i, plate) {
      let near = 1; // `plate()`: frazione di schermo coperta in basso dalla targa
      return (cam, t, w, h) => {
        const k = race.karts[i], a = k.home + (calm.matches ? 0.25 : Math.sin(t * 0.4) * 0.3), free = 1 - plate(), wide = Math.max(4.4 / (w / h), 4.1 / free); near += (0 - near) * (calm.matches ? 1 : 0.045);
        cam.fov = (Math.atan(wide / 2 / (8.5 + near * 5)) * 360) / Math.PI * (1 + near * 0.25); const d = 8.5 + near * 5; cam.position.set(k.x + Math.sin(a) * d, 2.4 + near * 1.6, k.z + Math.cos(a) * d); cam.lookAt(k.x, 1.75, k.z); cam.setViewOffset(w, h, 0, (h * plate()) / 2, w, h); cam.updateProjectionMatrix();
      };
    },
    /** Il podio di fine GP: di fronte, un po' dal basso, nello spazio che la classifica lascia libero. Si avvicina piano. */
    podio(track) {
      const beside = follow(side), p = track.at(PODIO), fx = Math.sin(p.h), fz = Math.cos(p.h); let from = null;
      return (cam, t, w, h) => {
        const { left, bottom } = beside(t); from ??= t; const vai = calm.matches ? 1 : 1 - Math.exp((from - t) * 0.55), d = 21 - 3.6 * vai, giro = calm.matches ? 0 : Math.sin((t - from) * 0.22) * 2.6, alto = 5.6 - 0.6 * vai, wide = Math.max(12 / ((w - left) / w) / (w / h), 8.6 / ((h - bottom) / h));
        cam.fov = (Math.atan(wide / 2 / 17.4) * 360) / Math.PI; cam.position.set(p.x + fx * d + fz * giro, (p.y ?? 0) + alto, p.z + fz * d - fx * giro); cam.lookAt(p.x, (p.y ?? 0) + 3.1, p.z); cam.setViewOffset(w, h, -left / 2, bottom / 2, w, h); cam.updateProjectionMatrix();
      };
    },
    /** Chi ha vinto, visto di faccia mentre continua a girare. */
    hero(i) {
      const beside = follow(side); let turn = null;
      return (cam, t, w, h) => {
        const { left, bottom } = beside(t), k = scene.model(i), want = k.rotation.y; turn = turn === null ? want : turn + Math.atan2(Math.sin(want - turn), Math.cos(want - turn)) * 0.06;
        const a = turn + (calm.matches ? 0.5 : 0.15 + Math.sin(t * 0.3) * 0.75), wide = Math.max(4.4 / ((w - left) / w) / (w / h), 3.9 / ((h - bottom) / h));
        cam.fov = (Math.atan(wide / 16) * 360) / Math.PI; cam.position.set(k.position.x + Math.sin(a) * 8, 2.3 + (k.low ?? 0), k.position.z + Math.cos(a) * 8); cam.lookAt(k.position.x, 1.3 + k.position.y, k.position.z);
        cam.setViewOffset(w, h, -left / 2, bottom / 2, w, h); cam.updateProjectionMatrix();
      };
    },
    /** Dopo il disegno: ogni targhetta segue il suo kart. */
    label(w, h) { for (const [i, el] of plates.entries()) { if (i >= race.karts.length) break; if (i >= across) { const [x, y] = scene.spot(i, 3.7, 0); el.style.transform = `translate(-50%,-100%) translate(${(x * w).toFixed(1)}px,${(y * h - (i >= across * 2 ? 16 : 0)).toFixed(1)}px)`; continue; } /* quelli dietro hanno la targhetta sopra la testa */ const [x, y] = scene.spot(i, 0, 2.2); el.style.transform = `translate(-50%,0) translate(${(x * w).toFixed(1)}px,${(y * h + 6).toFixed(1)}px)`; } },
  };
}

/** Dalla scelta alla pista: la cartolina della mappa si stacca, col suo video, e si allarga al centro sotto al nome; quando la gara è pronta il video riempie lo schermo e ci si ritrova dentro. */
export function makeCurtain(el, play = () => {}) {
  const big = el.querySelector('b'), small = el.querySelector('span'), shape = el.querySelector('div'), frame = el.querySelector('figure'), SHOW = 2600; let since = 0, showing = '';
  const write = (title, note, id) => { big.textContent = title; small.textContent = note; shape.innerHTML = id ? drawing(id, true) : ''; };
  const move = (steps, ms, easing) => frame.animate(steps, { duration: calm.matches ? 1 : ms, easing, fill: 'both' });
  /** Mette nel riquadro il video di una pista. `from`: il riquadro da cui parte; senza, cresce sul posto. */
  function film(id, from) {
    if (showing === id) return; showing = id; frame.hidden = !id; for (const a of frame.getAnimations()) a.cancel(); if (!id) { frame.innerHTML = ''; return; } redraw(frame, filmato(id)); since = performance.now(); const to = frame.getBoundingClientRect(); if (!to.width) return;
    const k = from ? from.width / to.width : 0.86, x = from ? from.left + from.width / 2 - to.left - to.width / 2 : 0, y = from ? from.top + from.height / 2 - to.top - to.height / 2 : 26; move([{ transform: `translate(${x}px,${y}px) scale(${k})`, opacity: from ? 1 : 0 }, { transform: 'none', opacity: 1 }], from ? 900 : 600, 'cubic-bezier(.3,.05,.15,1)');
  }
  return {
    async close(title = '', note = '', { id = '', from = null } = {}) { play('sipario'); el.hidden = false; el.className = ''; showing = ''; write(title, note, title ? id : ''); film(id, from); void el.offsetWidth; el.className = title ? 'in named' : 'in'; await wait(calm.matches ? 120 : from ? 950 : 420); },
    async title(title, note = '', id = '') { write(title, note, id); film(id); void el.offsetWidth; el.classList.add('named'); await painted(); },
    /** Cambia solo la riga piccola, senza ridisegnare il tracciato. */
    note(text) { small.textContent = text; },
    async open(hold = 700) {
      await painted(); await wait(Math.max(hold, showing ? SHOW - (performance.now() - since) : 0)); play('siparioapre'); el.classList.add('out');
      if (showing) { const r = frame.getBoundingClientRect(), k = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.02; move([{ transform: 'none' }, { transform: `translate(${innerWidth / 2 - r.left - r.width / 2}px,${innerHeight / 2 - r.top - r.height / 2}px) scale(${k})` }], 700, 'cubic-bezier(.6,0,.25,1)'); await wait(calm.matches ? 60 : 640); el.classList.add('via'); }
      await wait(calm.matches ? 120 : 620); el.hidden = true; el.className = ''; film('');
    },
  };
}
