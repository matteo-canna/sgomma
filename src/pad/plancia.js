// La plancia del telecomando: quadrante dello sterzo, oggetti che girano, semaforo, scintille.
// Qui c'è solo ciò che si vede; i comandi stanno in main.js.
import { ITEMS } from '../art.js';
import { dash } from '../game/guida.js';

const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const STAR = '<svg viewBox="0 0 64 64"><path d="M4 32h56" stroke="#fff" stroke-width="4"/></svg>';
const PUFF = '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="12" fill="none" stroke="#fff" stroke-width="3"/></svg>';
const SPLAT = '<svg class="splat" viewBox="0 0 64 64"><path d="M30 6c7 0 6 9 12 9s10-6 14-1-5 9-3 14 10 6 7 13-10 1-14 5 0 12-7 13-6-9-12-10-11 7-16 1 5-9 3-14-11-6-8-13 10-1 13-5 3-12 11-12z" fill="#ff4fa3"/></svg>';
const HATS = {
  crown: '<svg viewBox="0 0 64 56"><path d="M6 50V16l14 12L32 6l12 22 14-12v34z" fill="#ffd21f" stroke="#16181d" stroke-width="5" stroke-linejoin="round"/></svg>',
  spud: '<svg viewBox="0 0 64 60"><path d="M14 34C10 18 24 7 38 10s18 16 14 28-16 16-26 13S16 42 14 34z" fill="#d09a55" stroke="#16181d" stroke-width="5"/><path d="M26 26h1M40 22h1M36 38h1" stroke="#6b4423" stroke-width="7" stroke-linecap="round"/></svg>',
};
const GOOD = new Set(['pickup', 'boost', 'land', 'push', 'crown', 'star', 'steal', 'regalo', 'block', 'tow', 'verde', 'viola']), BAD = new Set(['hit', 'crownlost', 'starlost', 'robbed', 'blown', 'dispetto']);

export function makeShow(stage, $, say = () => {}) {
  const rim = $('rim'), hub = $('hub'), rail = $('rail'), fill = rail.children[0], knob = rail.children[1], slot = $('item');
  const volante = $('volante'), leds = [...volante.querySelectorAll('.leds path')]; let marcia = 'N';
  const cell = $('boost'), ring = cell.querySelector('.ring').lastElementChild; let charge = 1;
  let gas = false, dazed = false, turbo = 0, lastPos = 0, item, rolling = null, hat = '', locked = 0, reach = 0;
  const pace = () => stage.classList.toggle('fast', performance.now() < turbo);
  const again = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };
  /** Scintille da un punto del telecomando: x e y in frazioni. */
  function burst(svg, x, y, n = 9) {
    if (CALM) return; const w = stage.clientWidth, h = stage.clientHeight;
    for (let i = 0; i < n; i++) {
      const box = document.createElement('div'); box.innerHTML = svg; const el = box.firstChild; el.style.left = `${x * w}px`; el.style.top = `${y * h}px`; $('bits').append(el);
      const a = (i / n) * 6.283 + Math.random() * 0.5, r = h * (0.32 + Math.random() * 0.3), k = 0.6 + Math.random() * 0.8;
      el.animate([{ transform: `scale(${k * 0.3})`, opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) scale(${k}) rotate(${200 * (i % 2 ? 1 : -1)}deg)`, opacity: 1, offset: 0.7 }, { transform: `translate(${Math.cos(a) * r * 1.15}px,${Math.sin(a) * r * 1.15 + h * 0.08}px) scale(0) rotate(${280 * (i % 2 ? 1 : -1)}deg)`, opacity: 0 }], { duration: 620 + Math.random() * 260, easing: 'cubic-bezier(.15,.7,.4,1)' }).onfinish = () => el.remove();
    }
  }
  const heart = () => (stage.classList.contains('swap') ? 0.76 : 0.24), show = (k) => { slot.children[1].innerHTML = ITEMS[k]?.svg ?? ''; };
  return {
    steer(s) {
      if (stage.classList.contains('pure')) volante.style.transform = `rotate(${s * (stage.classList.contains('moto') ? 38 : 82)}deg)`; else rim.style.transform = `rotate(${s * 110}deg)`;
      reach ||= rail.clientWidth / 2; fill.style.transform = `scaleX(${s})`; knob.style.transform = `translateX(${s * reach}px)`;
      const full = Math.abs(s) > 0.985 ? Math.sign(s) : 0; if (full !== locked) { locked = full; rail.classList.toggle('full', !!full); if (full) navigator.vibrate?.(8); }
    },
    /** Lo schermo ha cambiato misura. */
    resize() { reach = 0; },
    pedals(g, b) { if (g !== gas) { gas = g; stage.classList.toggle('driving', g); pace(); } stage.classList.toggle('braking', b); },
    dizzy(on) { if (on !== dazed) { dazed = on; stage.classList.toggle('dizzy', on); pace(); } },
    place(text, n) {
      const el = $('pos'); if (el.textContent !== text) el.textContent = text; el.classList.toggle('wait', text.length > 4);
      if (n && lastPos && n !== lastPos) { el.classList.remove('up', 'down'); again(el, n < lastPos ? 'up' : 'down'); if (n < lastPos) say('up'); if (n === 1) burst(STAR, heart(), 0.2, 7); } lastPos = n;
    },
    wear(k) { if (k !== hat) { hat = k; $('hat').innerHTML = HATS[k] ?? ''; } },
    item(k, roll) {
      slot.classList.toggle('roll', !!roll); slot.classList.toggle('full', !!k && !roll); slot.classList.toggle('ready', !!k && !roll);
      // Mentre gira si vedono passare gli oggetti, come sul Mac.
      if (roll && !rolling) { const all = Object.keys(ITEMS); let i = Math.floor(Math.random() * all.length); show(all[i]); rolling = setInterval(() => show(all[++i % all.length]), 90); item = undefined; }
      if (!roll && rolling) { clearInterval(rolling); rolling = null; }
      if (!roll && k !== item) { if (k) say('ready'); item = k; show(k); slot.lastElementChild.textContent = k ? ITEMS[k].name : ''; }
    },
    lights(k) {
      const box = $('lights'); if (k[0] === 'l') { box.hidden = false; box.classList.remove('via'); [...box.children].forEach((l, i) => l.classList.toggle('red', i < Number(k[1]))); return; }
      if (k === 'via') { again(box, 'via'); setTimeout(() => { box.hidden = true; }, 1100); return; }
      box.hidden = false; box.classList.remove('via'); const lit = 4 - Number(k[1]); [...box.children].forEach((l, i) => l.classList.toggle('red', i < lit));
    },
    /** Il cruscotto sul volante da corsa: velocità in metri al secondo. */
    speed(v) { const d = dash(v); $('kmh').textContent = d.kmh; if (d.gear !== marcia) { marcia = d.gear; $('marcia').textContent = marcia; } const n = Math.round(d.rev * leds.length); leds.forEach((l, i) => l.classList.toggle('on', i < n)); },
    /** Batteria del boost: `v` 0-1, `on` = si sta usando, `back` = si sta ricaricando. */
    battery(v, on, back) {
      if (v !== charge) { charge = v; ring.style.strokeDashoffset = 100 - v * 100; cell.querySelector('b').textContent = (v * 5).toFixed(1).replace('.', ','); } cell.classList.toggle('back', !!back && !on); cell.classList.toggle('out', !on && v < 0.05); cell.classList.toggle('full', v >= 1);
      if (on !== stage.classList.contains('elec')) { stage.classList.toggle('elec', on); if (on) say('elettrico'); }
    },
    get charge() { return charge; },
    clear() { $('lights').hidden = true; stage.classList.remove('elec'); this.battery(1, false, false); this.speed(0); $('bits').replaceChildren(); stage.classList.remove('turbo'); lastPos = 0; },
    react(k) {
      if (k === 'boost' || k === 'push' || k === 'land') { again(stage, 'turbo'); const ms = k === 'land' ? 600 : 1400; turbo = performance.now() + ms; pace(); setTimeout(() => { pace(); if (performance.now() >= turbo) stage.classList.remove('turbo'); }, ms + 20); }
      if (BAD.has(k)) { hub.classList.remove('yay'); again(hub, 'ouch'); burst(PUFF, heart(), 0.5, 7); }
      if (GOOD.has(k)) { hub.classList.remove('ouch'); again(hub, 'yay'); }
      if (['star', 'crown', 'steal', 'regalo', 'boost', 'verde', 'viola'].includes(k)) burst(STAR, heart(), 0.5);
      if (k === 'bump') { again(hub, 'knock'); burst(STAR, heart(), 0.5, 4); }
      if (k === 'shrink') again(hub, 'tiny');
      if (k === 'glue') { stage.classList.add('glued'); setTimeout(() => stage.classList.remove('glued'), 1800); }
      if (k === 'paint') for (const [x, y, z] of [[0.12, 0.3, 1], [0.38, 0.22, 0.8], [0.3, 0.8, 1.15]]) { const box = document.createElement('div'); box.innerHTML = SPLAT; const el = box.firstChild; el.style.left = `${(heart() > 0.5 ? 1 - x : x) * 100}%`; el.style.top = `${y * 100}%`; $('bits').append(el); const end = () => el.remove(); if (CALM) setTimeout(end, 1200); else el.animate([{ transform: 'scale(0)', opacity: 1 }, { transform: `scale(${z * 1.2})`, opacity: 1, offset: 0.06 }, { transform: `scale(${z})`, opacity: 1, offset: 0.6 }, { transform: `scale(${z}) translateY(14%)`, opacity: 0 }], { duration: 2400, easing: 'ease-out' }).onfinish = end; }
    },
  };
}
