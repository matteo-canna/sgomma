// Il kart in 3D sulla pedana, nel Profilo e nei risultati. I modelli si scaricano solo quando si apre il Profilo: chi gioca con i dati del telefono non li paga.
import { cleanLook } from '../garage.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
/** Da dove si guarda meglio il pezzo appena cambiato. */
const VIEWS = { char: 0.35, body: 0.75, hat: 0.35, sticker: 0.15 };

const PLATE = 40; // in fondo alla pedana c'è il nome: il kart gli sta sopra, non dietro
export function makeSpin(canvas, box, formula=false) {
  let room = null, asked = '', shown = null, on = false, frame = 0, yaw = 0.6, speed = 0, goal = null, hold = null, w = 0, h = 0, broken = false, before = 0, near = 1.12;
  function fit() { const r = box.getBoundingClientRect(), tall = Math.min(r.height - PLATE, r.width * 0.82); if (!r.width || tall < 20 || (r.width === w && tall === h)) return; w = r.width; h = tall; Object.assign(canvas.style, { top: 'auto', bottom: `${PLATE}px`, height: `${h}px` }); /* in una pagina alta resta in basso, sulla pedana */ room.size(w, h, Math.min(2, devicePixelRatio)); }
  function draw(now) {
    frame = 0; if (!on || !room || document.hidden) return; if (document.body.classList.contains('eco') && !hold && goal === null && now - before < 100) {
      frame = requestAnimationFrame(draw); return;
    }
    const dt = Math.min(0.05, (now - before) / 1000); before = now;
    if (goal !== null) { yaw += (goal - yaw) * Math.min(1, dt * 7); if (Math.abs(goal - yaw) < 0.01) goal = null; } else if (!hold) { speed += ((calm.matches ? 0 : 0.35) - speed) * Math.min(1, dt * 1.6); yaw += speed * dt; }
    fit(); room.render(yaw, now / 1000, near); frame = requestAnimationFrame(draw);
  }
  const wake = () => { if (on && room && !frame) { before = performance.now(); frame = requestAnimationFrame(draw); } };
  canvas.addEventListener('pointerdown', (e) => { hold = { x: e.clientX, at: e.timeStamp }; goal = null; speed = 0; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!hold) return; const d = (e.clientX - hold.x) * 0.011, dt = Math.max(1, e.timeStamp - hold.at) / 1000; yaw += d; speed = Math.max(-9, Math.min(9, d / dt)); hold = { x: e.clientX, at: e.timeStamp }; });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { hold = null; });
  canvas.addEventListener('webglcontextlost', () => { broken = true; room = null; canvas.hidden = true; });
  document.addEventListener('visibilitychange', wake);
  // La pedana cambia misura con la scheda aperta: si ridisegna subito, così il kart non si deforma.
  new ResizeObserver(() => { if (room && shown !== null && !canvas.hidden) { fit(); if (!frame) room.render(yaw, 0, near); } }).observe(box);
  return {
    ready: () => !!room && !canvas.hidden, shown: () => shown,
    /** Mostra il kart vestito; finché non è pronto resta la foto. */
    async show(char, look) {
      const style = formula ? look : cleanLook(look), key = char + JSON.stringify(style); if (broken) return; if (key === asked) { canvas.hidden = !room || shown === null; return; } asked = key;
      try {
        const { makeShowroom } = await import('../game/ricca/vetrina.js'); room ??= makeShowroom(canvas);
        if (await room.show(char, style)) { shown = char; near = formula ? .99 : /^mt-/.test(look?.color ?? '') ? 1.6 : 1.12; /* la moto è più piccola di un kart */ canvas.hidden = false; w = 0; fit(); room.render(yaw, 0, near); wake(); }
      } catch (e) { console.warn('Il garage resta con le foto:', e.message); broken = true; canvas.hidden = true; }
    },
    hide(yes) { if (yes) canvas.hidden = true; },
    face(kind) { const a = VIEWS[kind] ?? 0.6, turns = Math.round((yaw - a) / 6.2832); goal = a + turns * 6.2832; wake(); },
    /** Gira solo quando si vede: in gara il telefono pensa ai comandi. */
    awake(v) { on = v; if (v) wake(); else if (frame) { cancelAnimationFrame(frame); frame = 0; } },
  };
}
