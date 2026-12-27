// Prima della partita: che cosa si gioca, quale pianeta, chi è pronto. Decide il Mac: qui si mostra e si chiede.
import { FAMILIES, PLANETS, isSoon, howMany, mapsOf, planetById } from '../game/pianeti.js';
import { MODES } from '../game/modes.js';
import { SEATS, TEAMS, hue, teamOf } from '../colori.js';
import { holdable, openMaps } from '../schede.js';
import { ARENA, drawing } from '../tracciati.js';

const PERSON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.500"/><path d="M3.500 21c.6-5 4-7 8.500-7s7.900 2 8.500 7z"/></svg>', GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h9M18 6h3M3 12h3M12 12h9M3 18h10M19 18h2M12 6a3 3 0 106 0 3 3 0 10-6 0M6 12a3 3 0 106 0 3 3 0 10-6 0M13 18a3 3 0 106 0 3 3 0 10-6 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const esc = (t) => { const e = document.createElement('i'); e.textContent = t; return e.innerHTML; };
const soon = (k) => (isSoon(k) ? ' disabled' : ''), late = (k) => (isSoon(k) ? ' <small>Coming soon</small>' : ''); // quello che per ora non si gioca
/** `act`: { send(messaggio), profile(), prefs(), cups(), battle(), look(pista), swell(quanto) } */
export function makeMatch(act) {
  const box = document.createElement('main'); box.id = 'match'; box.className = 'screen'; box.hidden = true;
  box.innerHTML = `<header><button type="button" class="slab undo" aria-label="Indietro"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg></button><span></span><button type="button" class="slab" data-k="profile">${PERSON}Profilo</button><button type="button" class="slab" data-k="prefs">${GEAR}Impostazioni</button></header><div id="matchBody"></div><div class="foot"><p role="status"></p><button type="button" class="go"></button></div>`;
  document.body.append(box); const body = box.querySelector('#matchBody'), undo = box.querySelector('.undo'), foot = box.querySelector('.foot'), go = foot.querySelector('.go'), note = foot.querySelector('p');
  for (const b of box.querySelectorAll('header [data-k]')) b.onclick = () => act[b.dataset.k]();
  let drawn = '', st = null, closeMaps = null; const all = (sel, job) => { for (const b of body.querySelectorAll(sel)) b.onclick = () => job(b.dataset.k); };
  undo.onclick = () => act.send({ t: 'step', k: st.step === 'pronti' ? 'pianeti' : 'scelta' });
  const crew = () => `<ul class="crew">${st.crew.map(([c, , s, on]) => `<li class="${!on ? 'away' : s === 2 ? 'boss' : s === 1 ? 'ok' : ''}${c === st.you.char ? ' me' : ''}" style="--c:${hue(c, st.tones?.[c]).color}"><span></span><em>${!on ? 'Scollegato' : s === 2 ? 'Comanda' : st.step !== 'pronti' ? '' : s === 1 ? 'Pronto' : 'Si prepara'}</em></li>`).join('')}</ul>`;
  const names = () => body.querySelectorAll('.crew span').forEach((e, i) => { e.textContent = st.crew[i][1]; });
  /** Sul pianeta delle monoposto ognuno sceglie la scuderia: due macchine a testa. */
  const garage = () => { const mine = teamOf(st.tones?.[st.you.char])?.id, used = {}; for (const [c] of st.crew) { const t = teamOf(st.tones?.[c])?.id; if (t) used[t] = (used[t] ?? 0) + 1; } return `<h3 class="teamsTitle">La tua scuderia</h3><div class="teams" role="group" aria-label="La tua scuderia">${TEAMS.map((t) => `<button type="button" data-k="${t.id}" aria-pressed="${t.id === mine}"${t.id !== mine && used[t.id] >= SEATS ? ' disabled' : ''}><i style="background:linear-gradient(115deg,${t.c[0]} 0 46%,${t.c[1]} 46% 64%,${t.c[2]} 64% 86%,${t.c[5]} 86%)"></i><span>${t.nome}</span></button>`).join('')}</div>`; };
  /** Il pianeta si gira verso una pista; da solo le mostra tutte, una dopo l'altra. */
  let shown = null, hold = 0;
  function show(id) { if (!id) return; shown = id; act.look(id); const m = mapsOf(planetById(st.gp.p)).find((x) => x.id === id), p = body.querySelector('.point'); if (!p) return; p.firstChild.textContent = m.name; p.lastChild.textContent = `${String(m.km).replace('.', ',')} km, ${['', 'facile', 'media', 'difficile'][m.difficile]}`; p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); for (const b of body.querySelectorAll('.maps button')) b.classList.toggle('now', b.dataset.k === id); }
  setInterval(() => { const l = st?.gp?.l; if (box.hidden || document.hidden || st?.step !== 'pronti' || !l?.length || Date.now() < hold) return; show(l[(l.indexOf(shown) + 1) % l.length]); }, 2800);
  const STEPS = {
    scelta() {
      if (!st.cap) { body.innerHTML = `<h2></h2><p>Sta scegliendo che cosa si gioca. Può farlo anche chi è al Mac.</p>${crew()}`; body.firstChild.textContent = `Comanda ${st.boss}`; names(); return; }
      body.innerHTML = `<h1 class="sr">Che cosa si gioca?</h1><div class="kinds"><button type="button" data-k="gp" class="gp"><b>GP</b><small>Un pianeta, tutte le sue piste, una coppa</small></button><button type="button" data-k="singola"><b>Singola gara</b>${drawing('ciliegi', true)}</button><button type="button" data-k="battaglia"${soon('battaglia')}><b>Battaglia</b>${ARENA}${late('battaglia')}</button></div><div class="other">${FAMILIES.altre.map((k) => `<button type="button" data-k="${k}">${MODES[k].name}</button>`).join('')}<button type="button" data-k="cups"${soon('cups')}>Tornei${late('cups')}</button><button type="button" data-k="school"${soon('school')}>Allenamento${late('school')}</button></div>`;
      all('[data-k]', (k) => { if (k === 'cups') return act.cups(); if (k === 'school') return act.send({ t: 'school' }); if (k === 'battaglia') act.battle(); act.send({ t: 'kind', k }); });
    },
    pianeti() {
      const { v, mine, top } = st.planets; body.innerHTML = `<div class="planets">${PLANETS.map((p) => `<button type="button" data-k="${p.id}" aria-pressed="${mine === p.id}"><span><b></b><small></small></span></button>`).join('')}</div><p class="say"></p><p class="dim">Tieni premuto un pianeta per vedere le piste.</p>`; body.querySelector('.say').textContent = mine ? `Hai votato ${planetById(mine).nome}.` : 'Tocca un pianeta per votarlo.';
      PLANETS.forEach((p, i) => { const b = body.querySelectorAll('.planets button')[i]; b.querySelector('b').textContent = p.nome; b.querySelector('small').textContent = v[p.id] ? `${v[p.id]} ${v[p.id] === 1 ? 'voto' : 'voti'}` : howMany(p, 'pista', 'piste'); holdable(b, () => act.send({ t: 'planet', k: p.id }), () => { navigator.vibrate?.(20); closeMaps = openMaps(p); }); });
      foot.hidden = false; go.hidden = !st.cap; go.disabled = !top; go.textContent = top ? `Conferma ${planetById(top).nome}` : 'Aspetto i voti'; go.onclick = () => act.send({ t: 'confirm' }); note.textContent = st.cap ? '' : `Poi conferma ${st.boss}, o chi è al Mac.`;
    },
    pronti() {
      const p = planetById(st.gp.p), on = st.crew.filter((c) => c[3]), ready = on.filter((c) => c[2]).length, me = st.crew.find((c) => c[0] === st.you.char)?.[2], count = st.gp.l.length;
      body.innerHTML = `<div class="plan"><div><h2></h2><p class="dim">${!count ? (st.cap ? 'Scegli le piste' : `${esc(st.boss)} sta scegliendo`) : `${count} ${count === 1 ? 'gara' : 'gare'}, una coppa`}</p><p class="point"><b></b><small></small></p></div><button type="button" class="world" aria-label="Vedi le schede delle piste"><span class="globe"></span></button></div><div class="scroll" tabindex="0" role="region" aria-label="Piste e giocatori">${p.monoposto ? garage() : ''}<ol class="maps${p.mappe.length > 14 ? ' many' : ''}">${mapsOf(p).map((m) => { const at = st.gp.l.indexOf(m.id); return `<li><button type="button" data-k="${m.id}" aria-pressed="${at >= 0}"${st.cap ? '' : ' disabled'}>${drawing(m.id)}<span></span><em>${at < 0 ? '' : at + 1}</em></button></li>`; }).join('')}</ol>${st.cap ? `<button type="button" class="every">${count ? 'Togli tutte' : 'Rimetti tutte'}</button>` : ''}${crew()}</div>`;
      body.querySelector('h2').textContent = p.nome; body.querySelectorAll('.maps span').forEach((e, i) => { e.textContent = mapsOf(p)[i].name; }); names(); body.querySelector('.world').onclick = () => { closeMaps = openMaps(p); }; all('.teams button', (k) => act.send({ t: 'team', k })); all('.every', () => act.send({ t: 'maps', k: !count })); all('.maps button', (k) => { hold = Date.now() + 5000; act.send({ t: 'map', k }); show(k); }); show(st.gp.l.includes(shown) ? shown : st.gp.l[0]);
      foot.hidden = false; go.hidden = false; go.disabled = st.cap && !count; go.classList.toggle('on', !st.cap && me === 1); go.textContent = st.cap ? 'Inizia la partita' : me ? 'Sei pronto' : 'Pronto'; go.onclick = () => act.send({ t: st.cap ? 'start' : 'ready' });
      note.textContent = on.length < 2 ? '' : ready === on.length ? 'Tutti pronti' : `Pronti ${ready} su ${on.length}`; note.classList.toggle('all', on.length > 1 && ready === on.length);
    },
  };
  return {
    box, shut() { closeMaps?.(); closeMaps = null; },
    paint(state) {
      const moved = st?.step !== state.step; st = state; const key = JSON.stringify([st.step, st.cap, st.boss, st.crew, st.planets, st.gp, st.you.char, st.tones]); if (key === drawn) return; drawn = key;
      const at = moved ? 0 : (body.querySelector('.scroll') ?? body).scrollTop; box.dataset.step = st.step; undo.hidden = !st.cap || st.step === 'scelta'; foot.hidden = true; go.classList.remove('on'); note.classList.remove('all'); STEPS[st.step](); const roll = body.querySelector('.scroll') ?? body; roll.scrollTop = at; if (moved) { this.shut(); box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); }
    },
  };
}
