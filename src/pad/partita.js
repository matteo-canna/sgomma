// Prima della partita: che cosa si gioca, quale pianeta, chi è pronto. Decide il Mac: qui si mostra e si chiede.
import { MAPS, PLANETS, danger, howMany, mapsOf, planetById, traits } from '../game/pianeti.js';
import { SEATS, TEAMS, hue, teamOf } from '../colori.js';
import { img } from '../img.js';
import { GOMME } from '../game/weekend.js';
import { MINI } from '../game/series.js';
import { drawing } from '../tracciati.js';

const esc = (t) => { const e = document.createElement('i'); e.textContent = t; return e.innerHTML; };
const LATER = [['Sfida', 'pilota-volpe', 'pilota-panda'], ['Battaglia', 'hat-coroncina'], ['Tornei', 'coppa-campione'], ['Allenamento', 'hat-casco']]; // sul telefono per ora si sceglie solo il GP: il resto si vede, in grigio, con il suo disegno
/** I due bottoni delle gomme, uguali prima del GP e fra una gara e l'altra. */
export const gommeSeg = (f) => `<div class="gomme" role="group" aria-label="Gomme al via">${Object.entries(GOMME).map(([k, g]) => `<button type="button" data-k="${k}" aria-pressed="${f.gomma === k}"><i>${g.nome[0]}</i><span>${g.nome}<small>${k === 'morbida' ? 'Veloci, durano poco' : 'Più lente, durano di più'}</small></span></button>`).join('')}</div>`;
/** `act`: { send(messaggio), last(), look(pista), sky() } */
export function makeMatch(act) {
  const box = document.createElement('main'); box.id = 'match'; box.className = 'screen'; box.hidden = true;
  box.innerHTML = `<div id="matchBody"></div><div class="foot"><p role="status"></p><button type="button" class="go"></button></div>`;
  document.body.append(box); const body = box.querySelector('#matchBody'), foot = box.querySelector('.foot'), go = foot.querySelector('.go'), note = foot.querySelector('p');
  let drawn = '', st = null, near = null, shown = null; const all = (sel, job) => { for (const b of body.querySelectorAll(sel)) b.onclick = () => job(b.dataset.k); };
  /** `near`: il pianeta che guarda da vicino chi non comanda, mentre gli altri scelgono ancora. */
  const close = () => near ?? (st.step === 'pronti' ? st.gp.p : null);
  /** Toccare un pianeta lo vota. Chi comanda lo sceglie subito, gli altri ci si avvicinano. */
  function pick(id) { if (st.planets.mine !== id) act.send({ t: 'planet', k: id }); if (st.cap) return act.send({ t: 'confirm', k: id }); near = id; repaint(); act.sky(); }
  const crew = () => `<ul class="crew">${st.crew.map(([c, , s, on]) => `<li class="${!on ? 'away' : s === 2 ? 'boss' : s === 1 ? 'ok' : ''}${c === st.you.char ? ' me' : ''}" style="--c:${hue(c, st.tones?.[c]).color}"><span></span><em>${!on ? 'Scollegato' : s === 2 ? 'Comanda' : st.step !== 'pronti' ? '' : s === 1 ? 'Pronto' : 'Si prepara'}</em></li>`).join('')}</ul>`;
  const names = () => body.querySelectorAll('.crew span').forEach((e, i) => { e.textContent = st.crew[i][1]; });
  /** Sul pianeta delle monoposto ognuno sceglie la scuderia: due macchine a testa. */
  const garage = () => { const mine = teamOf(st.tones?.[st.you.char])?.id, used = {}; for (const [c] of st.crew) { const t = teamOf(st.tones?.[c])?.id; if (t) used[t] = (used[t] ?? 0) + 1; } return `<h3>La tua scuderia</h3><div class="teams" role="group" aria-label="La tua scuderia">${TEAMS.map((t) => `<button type="button" data-k="${t.id}" aria-pressed="${t.id === mine}"${t.id !== mine && used[t.id] >= SEATS ? ' disabled' : ''}><i style="background:linear-gradient(115deg,${t.c[0]} 0 46%,${t.c[1]} 46% 64%,${t.c[2]} 64% 86%,${t.c[5]} 86%)"></i><span>${t.nome}</span></button>`).join('')}</div>`; };
  /** Le gomme per la partenza: cerchio rosso le morbide, bianco le dure. */
  const tyres = () => (st.fine ? `<h3>Gomme al via</h3>${gommeSeg(st.fine)}` : '');
  /** Il pianeta si gira verso la pista della scheda accesa: quella toccata, o quella a cui si è arrivati scorrendo. */
  function show(id) { if (!id) return; shown = id; act.look(id); for (const li of body.querySelectorAll('.piste li')) { const on = li.dataset.k === id; li.classList.toggle('now', on); body.querySelector('.testo').children[[...li.parentNode.children].indexOf(li)]?.classList.toggle('now', on); } }
  const reached = (list) => list.children[Math.round(list.scrollLeft / Math.max(1, list.scrollWidth - list.clientWidth) * (list.children.length - 1))]; let still = 0;
  const reach = (li, behavior = 'auto') => { still = Date.now() + 700; li.parentNode.scrollTo({ left: li.offsetLeft + li.offsetWidth / 2 - li.parentNode.clientWidth / 2, behavior }); };
  /** Le schede delle piste si preparano una volta sola: dopo cambiano i segni, non la posizione. */
  function cards(p) {
    const maps = mapsOf(p), soon = Math.max(0, MAPS - maps.length);
    body.innerHTML = `<div class="nome"><h2></h2><p></p></div><span class="globe"></span><div class="giu"><ol class="piste" tabindex="0" aria-label="Le piste">${maps.map((m, i) => `<li data-k="${m.id}"><div class="veduta" style="background-image:url(${img(m.id)})">${drawing(m.id)}<small>${i + 1} di ${maps.length + soon}</small></div><h3></h3><p></p><button type="button" class="dentro" data-k="${m.id}"></button></li>`).join('')}${'<li class="soon"><div class="veduta"><b>?</b></div><h3>In arrivo</h3></li>'.repeat(soon)}</ol><p class="testo">${maps.map(() => '<span></span>').join('')}</p><div class="squadre"></div><div class="chi"></div></div>`;
    body.querySelector('h2').textContent = p.nome; maps.forEach((m, i) => { const li = body.querySelectorAll('.piste li')[i]; li.querySelector('h3').textContent = m.name; li.querySelector('p').textContent = traits(m).join(' · '); body.querySelectorAll('.testo span')[i].textContent = `${m.testo} ${danger(m)}.`; });
    const list = body.querySelector('.piste'); list.onscroll = () => { if (Date.now() < still) return; const k = reached(list)?.dataset.k; if (k && k !== shown) show(k); }; for (const li of list.children) li.addEventListener('click', (e) => { if (e.target.closest('button')) return; reach(li, 'smooth'); show(li.dataset.k); });
    all('.dentro', (k) => act.send({ t: 'map', k })); show(maps.some((m) => m.id === shown) ? shown : maps[0].id); reach(list.querySelector('.now'));
  }
  function world(p) {
    const maps = mapsOf(p), l = near ? maps.map((m) => m.id) : st.gp.l, count = l.length, edit = st.cap && !near && maps.length > 1; if (body.dataset.di !== p.id) { cards(p); body.dataset.di = p.id; }
    const line = body.querySelector('.nome p'); line.textContent = near ? howMany(p, 'pista', 'piste') : count ? `${count} ${count === 1 ? 'gara' : 'gare'}, una coppa` : st.cap ? 'Scegli le piste' : `${st.boss} sta scegliendo`;
    if (edit) { const b = document.createElement('button'); b.type = 'button'; b.className = 'every'; b.textContent = count ? 'Togli tutte' : 'Rimetti tutte'; b.onclick = () => act.send({ t: 'maps', k: !count }); line.append(b); if (maps.length > MINI) { const m = document.createElement('button'); m.type = 'button'; m.className = 'every'; m.textContent = st.gp.mini ? 'Pesca altre cinque' : 'Mini mondiale'; m.onclick = () => act.send({ t: 'mini' }); line.append(m); } }
    for (const li of body.querySelectorAll('.piste li[data-k]')) { const on = l.includes(li.dataset.k), b = li.querySelector('.dentro'); li.classList.toggle('fuori', !on); b.disabled = !edit; b.hidden = !edit && on; b.setAttribute('aria-pressed', on); b.textContent = on ? 'In gara' : 'Esclusa'; }
    const teams = body.querySelector('.squadre'), left = teams.querySelector('.teams')?.scrollLeft ?? 0; teams.innerHTML = p.monoposto && !near ? garage() + tyres() : ''; all('.gomme button', (k) => act.send({ t: 'gomma', k })); if (left) teams.querySelector('.teams').scrollLeft = left; all('.teams button', (k) => act.send({ t: 'team', k }));
    body.querySelector('.chi').innerHTML = near ? '' : crew(); names();
  }
  const STEPS = {
    scelta() {
      if (!st.cap) { body.innerHTML = `<h2></h2><p>Sta scegliendo che cosa si gioca. Può farlo anche chi è al Mac.</p>${crew()}`; body.firstChild.textContent = `Comanda ${st.boss}`; names(); return; }
      body.innerHTML = `<h1 class="sr">Che cosa si gioca?</h1><div class="kinds"><button type="button" data-k="gp" class="go gp"><i class="art"><canvas></canvas></i><span>GP<small>Un pianeta, una coppa</small></span></button>${LATER.map(([n, ...pics]) => `<button type="button" class="go" disabled><i class="art">${pics.map((x) => `<img src="${img(x)}" alt="">`).join('')}</i><span>${n}<small>Coming soon</small></span></button>`).join('')}</div>`;
      if (st.saved?.length) { const box2 = document.createElement('div'); box2.className = 'saved'; box2.append(...st.saved.map((c) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<b></b><span></span>'; b.firstChild.textContent = `Riprendi ${c.n}`; b.lastChild.textContent = `gara ${c.r} di ${c.of}`; b.onclick = () => act.send({ t: 'resume', k: c.id }); return b; })); body.insertBefore(box2, body.querySelector('.kinds')); }
      all('[data-k]', (k) => act.send({ t: 'kind', k }));
    },
    pianeti() {
      const { v, mine } = st.planets; foot.hidden = st.cap; go.hidden = true; note.textContent = st.cap ? '' : `Decide ${st.boss}, o chi è al Mac.`; if (near) return world(planetById(near));
      body.innerHTML = `<div class="planets">${PLANETS.map((p) => `<button type="button" data-k="${p.id}" aria-pressed="${mine === p.id}"><span><b></b><small></small></span></button>`).join('')}</div><p class="say"></p>`; body.querySelector('.say').textContent = st.cap ? 'Tocca un pianeta.' : mine ? `Hai votato ${planetById(mine).nome}.` : 'Tocca un pianeta per votarlo.';
      PLANETS.forEach((p, i) => { const b = body.querySelectorAll('.planets button')[i]; b.querySelector('b').textContent = p.nome; b.querySelector('small').textContent = v[p.id] ? `${v[p.id]} ${v[p.id] === 1 ? 'voto' : 'voti'}` : howMany(p, 'pista', 'piste'); }); all('.planets button', pick);
    },
    pronti() {
      const on = st.crew.filter((c) => c[3]), ready = on.filter((c) => c[2]).length, me = st.crew.find((c) => c[0] === st.you.char)?.[2], count = st.gp.l.length; world(planetById(st.gp.p));
      foot.hidden = false; go.hidden = false; go.disabled = st.cap && !count; go.classList.toggle('on', !st.cap && me === 1); go.textContent = st.cap ? 'Avanti' : me ? 'Sei pronto' : 'Pronto'; go.onclick = () => (st.cap ? act.last() : act.send({ t: 'ready' })); // chi comanda passa dall'ultima pagina: i computer e il via
      note.textContent = on.length < 2 ? '' : ready === on.length ? 'Tutti pronti' : `Pronti ${ready} su ${on.length}`; note.classList.toggle('all', on.length > 1 && ready === on.length);
    },
  };
  let since = 0;
  function repaint() {
    const key = JSON.stringify([near, st.step, st.cap, st.boss, st.crew, st.planets, st.gp, st.you.char, st.tones, st.fine, st.saved]); if (key === drawn) return; const view = close() ?? st.step, moved = box.dataset.vista !== view; drawn = key; if (moved) box.dataset.da = box.dataset.vista ?? '';
    const at = moved ? 0 : body.scrollTop; box.dataset.vista = view; box.dataset.step = close() ? 'pronti' : st.step; if (!close()) delete body.dataset.di; foot.hidden = true; go.classList.remove('on'); note.classList.remove('all'); STEPS[st.step](); body.scrollTop = at;
    if (moved) { since = Date.now(); box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); } else if (Date.now() - since > 1600) box.classList.remove('in'); // quello che si ridisegna dopo non rientra da capo
  }
  return {
    box, shut() { near = null; drawn = ''; },
    /** Si guarda un pianeta da vicino senza averlo scelto? E il modo di tornare a vederli tutti. */
    near: () => !!near, away() { near = null; repaint(); act.sky(); },
    /** Che cosa si guarda, per lo spazio dietro: il passo, il pianeta da vicino e la sua pista. */
    view: () => ({ at: st && close() ? 'pronti' : st?.step ?? 'attesa', planet: st && close(), map: shown }),
    paint(state) { if (state.step !== 'pianeti') near = null; st = state; repaint(); },
  };
}
