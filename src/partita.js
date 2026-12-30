// Sul Mac: i passi prima di una partita. Il Mac comanda quanto il primo telefono collegato. Il pianeta sta dietro, in cosmo.js.
import { MODI, PLANETS, danger, howMany, isSoon, mapsOf, planetById } from './game/pianeti.js';
import { drawing } from './tracciati.js';
import { MINI } from './game/series.js';
import { filmato, redraw } from './anteprima.js';
import { img } from './img.js';

const total = (n) => (n ? `${n} ${n === 1 ? 'gara' : 'gare'}, una coppa` : 'Nessuna pista scelta');
/** `act`: { kind(k), step(k), confirm(id), maps(tutte), map(id), mini(), start(), school(), cups(), point(id | null) } */
export function makeParty(box, act) {
  let shown = '', step = ''; const on = (sel, job) => { for (const b of box.querySelectorAll(sel)) b.onclick = () => job(b.dataset.k, b); }, text = (sel, t) => { box.querySelector(sel).textContent = t; };
  return function paint(s) {
    const key = JSON.stringify(s); if (key === shown) return; shown = key; const had = box.contains(document.activeElement) ? document.activeElement.dataset.k : null, moved = step !== s.step; box.dataset.step = step = s.step;
    if (s.step === 'scelta') {
      box.innerHTML = `<div class="kinds">${MODI.map((m) => `<button type="button" data-k="${m.k}"${isSoon(m.k) ? ' disabled' : ''}><b>${m.nome}</b><small>${isSoon(m.k) ? 'In arrivo' : m.testo}</small>${m.chi ? `<img src="${img(`volto-${m.chi}`)}" alt="">` : '<canvas></canvas>'}</button>`).join('')}</div><p class="chi"></p>`;
      text('.chi', `Scegliete da qui, o dal telefono di ${s.boss}`); on('.kinds button', (k) => (act[k] ?? act.kind)(k));
    } else if (s.step === 'pianeti') {
      const idle = planetById(s.mira)?.testo ?? `Cliccate un pianeta, o sceglietelo dal telefono di ${s.boss}`;
      box.innerHTML = `<div class="planets">${PLANETS.map((p) => `<button type="button" data-k="${p.id}" aria-pressed="${s.mira === p.id}"><span><b></b><small></small></span></button>`).join('')}</div><p class="about"></p><div class="act"><button type="button" class="slab" data-k="scelta">Indietro</button></div>`;
      PLANETS.forEach((p, i) => { const b = box.querySelectorAll('.planets button')[i]; b.querySelector('b').textContent = p.nome; b.querySelector('small').textContent = howMany(p, 'pista', 'piste'); b.onpointerenter = b.onfocus = () => text('.about', p.testo); b.onpointerleave = b.onblur = () => text('.about', idle); });
      text('.about', idle); on('.planets button', act.confirm); on('.act .slab', act.step);
    } else if (s.step === 'pronti') {
      const p = planetById(s.gp.p), maps = mapsOf(p), l = s.gp.l, ready = s.crew.filter((c) => c.pronto || c.boss).length, way = s.gp.mini ? 'mini' : l.length === maps.length ? 'tutte' : 'io';
      redraw(box, `<header><h2></h2><p>${total(l.length)}</p></header>${maps.length > 1 ? `<div class="scelte" role="group" aria-label="Quante piste"><button type="button" data-k="tutte" aria-pressed="${way === 'tutte'}">Tutte</button>${maps.length > MINI ? `<button type="button" data-k="mini" aria-pressed="${way === 'mini'}">${way === 'mini' ? 'Altre cinque' : 'Mini mondiale'}</button>` : ''}<button type="button" data-k="io" aria-pressed="${way === 'io'}">Scelgo io</button></div>` : ''}<ol class="album${maps.length === 1 ? ' sola' : maps.length < 5 ? ' poche' : ''}">${maps.map((m) => `<li><button type="button" data-k="${m.id}" aria-pressed="${l.includes(m.id)}">${filmato(m.id, { small: maps.length > 4 })}${drawing(m.id)}<em>${maps.length > 1 && l.includes(m.id) ? l.indexOf(m.id) + 1 : ''}</em><span></span></button></li>`).join('')}</ol><p class="testo"></p><div class="act"><button type="button" class="go"${l.length ? '' : ' disabled'}>Inizia la partita</button><button type="button" class="slab" data-k="pianeti">Indietro</button><p></p></div>`);
      text('h2', p.nome); if (maps.length === 1) text('.testo', `${maps[0].testo} ${danger(maps[0])}.`); box.querySelectorAll('ol span').forEach((e, i) => { e.textContent = maps[i].name; }); on('.scelte button', (k) => (k === 'mini' ? act.mini() : act.maps(k === 'tutte'))); on('ol button', act.map); box.querySelector('.go').onclick = act.start; on('.act .slab', act.step);
      text('.act p', s.crew.length < 2 ? `oppure dal telefono di ${s.boss}` : ready === s.crew.length ? 'Tutti pronti' : `Pronti ${ready} su ${s.crew.length}`);
      for (const b of box.querySelectorAll('ol button')) { b.onpointerenter = () => act.point(b.dataset.k); b.onpointerleave = () => act.point(null); }
    }
    if (moved) { box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); }
    if (had) box.querySelector(`[data-k="${had}"]`)?.focus({ preventScroll: true });
  };
}
