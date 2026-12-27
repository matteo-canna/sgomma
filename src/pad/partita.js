// Prima della partita: che cosa si gioca, quale pianeta, chi è pronto. Decide il Mac: qui si mostra e si chiede.
import './partita.css';
import { FAMILIES, PLANETS, lengths, mapsOf, planetArt, planetById } from '../game/pianeti.js';
import { MODES } from '../game/modes.js';
import { hue } from '../colori.js';
import { holdable, openMaps } from '../schede.js';
import { FACES } from '../volti.js';
import { img } from '../img.js';

const PERSON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.500"/><path d="M3.500 21c.6-5 4-7 8.500-7s7.900 2 8.500 7z"/></svg>', GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h9M18 6h3M3 12h3M12 12h9M3 18h10M19 18h2M12 6a3 3 0 106 0 3 3 0 10-6 0M6 12a3 3 0 106 0 3 3 0 10-6 0M13 18a3 3 0 106 0 3 3 0 10-6 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const esc = (t) => { const e = document.createElement('i'); e.textContent = t; return e.innerHTML; };
/** `act`: { send(messaggio), profile(), prefs(), cups(), battle() } */
export function makeMatch(act) {
  const box = document.createElement('main'); box.id = 'match'; box.className = 'screen'; box.hidden = true;
  box.innerHTML = `<header><button type="button" class="slab undo" aria-label="Indietro"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg></button><span></span><button type="button" class="slab" data-k="profile">${PERSON}Profilo</button><button type="button" class="slab" data-k="prefs">${GEAR}Impostazioni</button></header><div id="matchBody"></div><div class="foot"><p role="status"></p><button type="button" class="go"></button></div>`;
  document.body.append(box); const body = box.querySelector('#matchBody'), undo = box.querySelector('.undo'), foot = box.querySelector('.foot'), go = foot.querySelector('.go'), note = foot.querySelector('p');
  for (const b of box.querySelectorAll('header [data-k]')) b.onclick = () => act[b.dataset.k]();
  let drawn = '', st = null, closeMaps = null; const all = (sel, job) => { for (const b of body.querySelectorAll(sel)) b.onclick = () => job(b.dataset.k); };
  undo.onclick = () => act.send({ t: 'step', k: st.step === 'pronti' ? 'pianeti' : 'scelta' });
  const crew = () => `<ul class="crew">${st.crew.map(([c, , s, on]) => `<li class="${!on ? 'away' : s === 2 ? 'boss' : s === 1 ? 'ok' : ''}${c === st.you.char ? ' me' : ''}" style="--c:${hue(c, st.tones?.[c]).color}">${FACES[c]}<span></span><em>${!on ? 'Scollegato' : s === 2 ? 'Comanda' : st.step !== 'pronti' ? '' : s === 1 ? 'Pronto!' : 'Si prepara'}</em></li>`).join('')}</ul>`;
  const names = () => body.querySelectorAll('.crew span').forEach((e, i) => { e.textContent = st.crew[i][1]; });
  const STEPS = {
    scelta() {
      if (!st.cap) { body.innerHTML = `<h2></h2><p>Sta scegliendo che cosa si gioca. Può farlo anche chi è al Mac.</p>${crew()}`; body.firstChild.textContent = `Comanda ${st.boss}`; names(); return; }
      body.innerHTML = `<h2>Che cosa si gioca?</h2><div class="kinds"><button type="button" data-k="gp" class="gp"><i>${planetArt(PLANETS[0])}</i><span><b>GP</b><small>Un pianeta, più gare, una coppa</small></span></button><button type="button" data-k="singola" style="background-image:url(${img('modo-gara')})"><span><b>Singola gara</b><small>Una pista, chi arriva primo vince</small></span></button><button type="button" data-k="battaglia" style="background-image:url(${img('modo-corona')})"><span><b>Battaglia</b><small>Corona, stelle, patata e pallone</small></span></button></div><div class="other"><h3>Altre modalità</h3>${FAMILIES.altre.map((k) => `<button type="button" class="slab" data-k="${k}">${MODES[k].name}</button>`).join('')}<button type="button" class="slab" data-k="cups">Tornei</button><button type="button" class="slab" data-k="school">Allenamento</button></div>`;
      all('[data-k]', (k) => { if (k === 'cups') return act.cups(); if (k === 'school') return act.send({ t: 'school' }); if (k === 'battaglia') act.battle(); act.send({ t: 'kind', k }); });
    },
    pianeti() {
      const { v, mine, top } = st.planets; body.innerHTML = `<h2>Vota il pianeta</h2><div class="planets">${PLANETS.map((p) => `<button type="button" aria-pressed="${mine === p.id}" class="${top === p.id ? 'top' : ''}"><i>${planetArt(p)}</i><span><b></b><small></small>${v[p.id] ? `<u>${v[p.id]} ${v[p.id] === 1 ? 'voto' : 'voti'}</u>` : ''}</span></button>`).join('')}<div class="soon"><span><b>Altri pianeti</b><small>In arrivo</small></span></div></div><p>Tieni premuto un pianeta per vedere le sue mappe.</p>`;
      PLANETS.forEach((p, i) => { const b = body.querySelectorAll('.planets button')[i]; b.querySelector('b').textContent = p.nome; b.querySelector('small').textContent = p.testo; holdable(b, () => act.send({ t: 'planet', k: p.id }), () => { navigator.vibrate?.(20); closeMaps = openMaps(p); }); });
      foot.hidden = false; go.hidden = !st.cap; go.disabled = !top; go.textContent = top ? `Conferma ${planetById(top).nome}` : 'Aspetto i voti'; go.onclick = () => act.send({ t: 'confirm' }); note.textContent = st.cap ? '' : `Poi conferma ${st.boss}, o chi è al Mac.`;
    },
    pronti() {
      const p = planetById(st.gp.p), on = st.crew.filter((c) => c[3]), ready = on.filter((c) => c[2]).length, me = st.crew.find((c) => c[0] === st.you.char)?.[2], count = st.gp.l.length;
      body.innerHTML = `<button type="button" class="world" aria-label="Vedi le schede delle mappe"><i>${planetArt(p)}</i><b></b></button>${st.cap ? `<div class="seg" role="group" aria-label="Quante gare">${lengths(p).map((n) => `<button type="button" data-k="${n}" aria-pressed="${!st.gp.io && n === st.gp.l.length}">${n === p.mappe.length ? 'Tutte' : `${n} gare`}</button>`).join('')}<button type="button" data-k="0" aria-pressed="${st.gp.io}">Scelgo io</button></div>` : ''}<p class="tally">${!count ? (st.cap ? 'Tocca le mappe nell\'ordine che vuoi.' : `${esc(st.boss)} sta scegliendo le mappe`) : `${count} ${count === 1 ? 'gara' : 'gare'}${st.cap ? '. Tocca le mappe per cambiarle.' : ', nell\'ordine dei numeri'}`}</p><ol class="maps">${mapsOf(p).map((m) => { const at = st.gp.l.indexOf(m.id); return `<li><button type="button" data-k="${m.id}" aria-pressed="${at >= 0}"${st.cap ? '' : ' disabled'} style="background-image:url(${img(m.id)})"><span></span>${at < 0 ? '' : `<b>${at + 1}</b>`}</button></li>`; }).join('')}</ol><h3>In partita: ${st.crew.length}</h3>${crew()}`;
      body.querySelector('.world b').textContent = p.nome; body.querySelectorAll('.maps span').forEach((e, i) => { e.textContent = mapsOf(p)[i].name; }); names(); body.querySelector('.world').onclick = () => { closeMaps = openMaps(p); }; all('.seg button', (k) => act.send({ t: 'races', k: Number(k) })); all('.maps button', (k) => act.send({ t: 'map', k }));
      foot.hidden = false; go.hidden = false; go.disabled = st.cap && !count; go.classList.toggle('on', !st.cap && me === 1); go.textContent = st.cap ? 'Inizia la partita' : me ? 'Pronto!' : 'Pronto'; go.onclick = () => act.send({ t: st.cap ? 'start' : 'ready' });
      note.textContent = on.length < 2 ? '' : ready === on.length ? 'Tutti pronti!' : `Pronti ${ready} su ${on.length}`; note.classList.toggle('all', on.length > 1 && ready === on.length);
    },
  };
  return {
    box, shut() { closeMaps?.(); closeMaps = null; },
    paint(state) {
      const moved = st?.step !== state.step; st = state; const key = JSON.stringify([st.step, st.cap, st.boss, st.crew, st.planets, st.gp, st.you.char, st.tones]); if (key === drawn) return; drawn = key;
      const at = moved ? 0 : body.scrollTop; undo.hidden = !st.cap || st.step === 'scelta'; foot.hidden = true; go.classList.remove('on'); note.classList.remove('all'); STEPS[st.step](); body.scrollTop = at; if (moved) this.shut();
    },
  };
}
