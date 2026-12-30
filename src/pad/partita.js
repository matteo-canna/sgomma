// Prima della partita: che cosa si gioca, quale pianeta, chi è pronto. Decide il Mac: qui si mostra e si chiede.
import { guida, titoloSerie } from '../paddock.js';
import { PLANETS, danger, howMany, mapsOf, planetById, traits } from '../game/pianeti.js';
import { SEATS, hue, teamOf, teamsOf } from '../colori.js';
import { img } from '../img.js';
import { GOMME } from '../game/weekend.js';
import { MINI } from '../game/series.js';
import { drawing } from '../tracciati.js';
import { quando } from '../quando.js';

const esc = (t) => { const e = document.createElement('i'); e.textContent = t; return e.innerHTML; };
const LATER = [['Sfida', 'coniglio', 'Dal Mac'], ['Battaglia', 'leone', 'In arrivo'], ['Tornei', 'unicorno', 'In arrivo'], ['Allenamento', 'gufo', 'In arrivo']]; // sul telefono per ora si sceglie solo il GP: il resto si vede, in grigio, con un pilota che aspetta
/** I due bottoni delle gomme, uguali prima del GP e fra una gara e l'altra. */
export const gommeSeg = (f) => `<div class="gomme" role="group" aria-label="Gomme al via">${Object.entries(GOMME).filter(([k])=>!f.moto || k!=='intermedia').map(([k, g]) => `<button type="button" data-k="${k}" aria-pressed="${f.gomma === k}"><i>${g.nome[0]}</i><span>${g.nome}<small>${f.moto ? (k === 'morbida' ? 'Forti subito, cedono alla fine' : 'Sempre uguali, fino in fondo') : k === 'morbida' ? 'Veloci' : k==='intermedia' ? 'Pioggia' : 'Resistenti'}</small></span></button>`).join('')}</div>`;
/** `act`: { send(messaggio), last(), sky(), photo(img, look) = mette il ritratto di chi gioca, vestito com'è o con `look` } */
export function makeMatch(act) {
  const box = document.createElement('main'); box.id = 'match'; box.className = 'screen'; box.hidden = true;
  box.innerHTML = `<div id="matchBody"></div><div class="foot"><p role="status"></p><button type="button" class="go"></button></div>`;
  document.body.append(box); const body = box.querySelector('#matchBody'), foot = box.querySelector('.foot'), go = foot.querySelector('.go'), note = foot.querySelector('p');
  let drawn = '', st = null, near = null, picked = null, page = null; const all = (sel, job) => { for (const b of body.querySelectorAll(sel)) b.onclick = () => job(b.dataset.k); };
  /** `near`: il pianeta che guarda da vicino chi non comanda, mentre gli altri scelgono ancora. */
  const close = () => near ?? (st.step === 'pronti' ? st.gp.p : null);
  /** Toccare un pianeta lo vota. A chi comanda si accende, e si parte con la targa in basso; gli altri ci si avvicinano. */
  function pick(id) { if (st.planets.mine !== id) act.send({ t: 'planet', k: id }); if (st.cap) picked = id; else near = id; repaint(); act.sky(); }
  /** Chi comanda vede prima le piste e poi, dove ci sono le scuderie, la sua macchina; gli altri il contrario. */
  const leaf = (p) => (near || !p.monoposto ? 'piste' : page ?? (st.cap ? 'piste' : 'auto'));
  function turnTo(k) { page = k; repaint(); act.sky(); }
  const crew = () => `<ul class="crew">${st.crew.map(([c, , s, on]) => `<li class="${!on ? 'away' : s === 2 ? 'boss' : s === 1 ? 'ok' : ''}${c === st.you.char ? ' me' : ''}" style="--c:${hue(c, st.tones?.[c]).color}"><span></span><em>${!on ? 'Scollegato' : s === 2 ? 'Comanda' : st.step !== 'pronti' ? '' : s === 1 ? 'Pronto' : 'Si prepara'}</em></li>`).join('')}</ul>`;
  const names = () => body.querySelectorAll('.crew span').forEach((e, i) => { e.textContent = st.crew[i][1]; });
  /** Sul pianeta delle monoposto ognuno sceglie la scuderia, su quello delle moto la squadra: due posti a testa. */
  const due = () => !!planetById(close())?.moto, garage = (mine) => { const nome = due() ? 'La tua squadra' : 'La tua scuderia'; const used = {}; for (const [c] of st.crew) { const t = teamOf(st.tones?.[c])?.id; if (t) used[t] = (used[t] ?? 0) + 1; } return `<h3>${nome}</h3><div class="teams" role="group" aria-label="${nome}">${teamsOf(planetById(close())).map((t) => `<button type="button" data-k="${t.id}" aria-label="${esc(t.nome)}" aria-pressed="${t.id === mine?.id}"${t.id !== mine?.id && used[t.id] >= SEATS ? ' disabled' : ''} style="background:linear-gradient(100deg,${t.c[0]} 0 44%,${t.c[1]} 44% 66%,${t.c[2]} 66% 84%,${t.c[5]} 84%)"></button>`).join('')}</div>`; };
  /** Le gomme per la partenza: cerchio rosso le morbide, bianco le dure. */
  const tyres = () => (st.fine ? `<h3>Gomme al via</h3>${gommeSeg(st.fine)}` : '');
  /** Le cartoline delle piste, dentro al vetro. Si preparano una volta sola: dopo cambiano i numeri, non la posizione. */
  function cards(p) {
    const maps = mapsOf(p); body.innerHTML = `<div class="nome"><h2></h2><p></p></div><div class="vetrata"><div class="seg quali-piste" role="group" aria-label="Quante piste"><button type="button" data-k="tutte">Tutte</button><button type="button" data-k="mini"></button><button type="button" data-k="io">Scelgo io</button></div><ol class="album${maps.length === 1 ? ' sola' : ''}" tabindex="0" aria-label="Le piste">${maps.map((m) => `<li><button type="button" data-k="${m.id}" style="background-image:url(${img(m.id)})">${drawing(m.id)}<i></i><span><b></b><small></small></span></button></li>`).join('')}</ol><p class="testo"></p></div><div class="chi"></div>`;
    body.querySelector('h2').textContent = p.nome; if (maps.length === 1) body.querySelector('.testo').textContent = `${maps[0].testo} ${danger(maps[0])}.`;
    maps.forEach((m, i) => { const b = body.querySelectorAll('.album button')[i]; b.querySelector('b').textContent = m.name; b.querySelector('small').textContent = traits(m).join(', ').toLowerCase(); b.onclick = () => act.send({ t: 'map', k: m.id }); });
    body.querySelector('[data-k=tutte]').onclick = () => act.send({ t: 'maps', k: true }); body.querySelector('[data-k=io]').onclick = () => act.send({ t: 'maps', k: false }); body.querySelector('[data-k=mini]').onclick = () => act.send({ t: 'mini' });
  }
  function world(p) {
    const maps = mapsOf(p), l = near ? maps.map((m) => m.id) : st.gp.l, count = l.length, edit = st.cap && !near && maps.length > 1; if (body.dataset.di !== p.id) { cards(p); body.dataset.di = p.id; }
    body.querySelector('.nome p').textContent = near ? howMany(p, 'pista', 'piste') : count ? `${count} ${count === 1 ? 'gara' : 'gare'}, una coppa` : st.cap ? 'Tocca le piste che vi piacciono' : `${st.boss} sta scegliendo`;
    if (p.monoposto && !p.moto) {
      const b=body.querySelector('.guidaGP') ?? document.createElement('button');
      b.className='guidaGP'; b.textContent=(edit ? titoloSerie(st.gp) : 'Guida alle piste')+'  ›';
      b.onclick=()=>guida({inizio:l[0],record:st.fine?.record,preferite:act.carriera().preferite,
        stella:(id,si)=>act.evento({tipo:'preferita',id,si}),scegli:edit ? k=>act.send({t:'itinerario',k}) : null});
      body.querySelector('.nome').append(b);
    }
    const seg = body.querySelector('.quali-piste'), way = st.gp?.mini ? 'mini' : count === maps.length ? 'tutte' : 'io'; seg.hidden = !edit; for (const b of seg.children) b.setAttribute('aria-pressed', b.dataset.k === way); const mini = seg.querySelector('[data-k=mini]'); mini.hidden = maps.length <= MINI; mini.textContent = way === 'mini' ? 'Altre cinque' : 'Mini mondiale';
    for (const b of body.querySelectorAll('.album button')) { const k = l.indexOf(b.dataset.k); b.disabled = !edit; b.setAttribute('aria-pressed', k >= 0); b.querySelector('i').textContent = k >= 0 && maps.length > 1 && !near ? k + 1 : ''; }
    body.querySelector('.chi').innerHTML = near ? '' : crew(); names();
  }
  /** La tua macchina: la scuderia colora il cielo, la foto è il tuo pilota su quella monoposto. */
  function car() {
    const tone = st.tones?.[st.you.char], team = teamOf(tone); if (body.dataset.di !== 'auto') { body.innerHTML = '<div class="nome"><h2></h2></div><div class="anello"><img alt=""></div><div class="vetrata"></div><div class="chi"></div>'; body.dataset.di = 'auto'; } body.querySelector('.anello').classList.toggle('moto', due());
    body.querySelector('h2').textContent = team?.nome ?? (due() ? 'La tua moto' : 'La tua macchina'); document.documentElement.style.setProperty('--sq', team?.hud ?? '#3a62d6'); const photo = body.querySelector('.anello img'); if (photo.dataset.k !== tone) { photo.dataset.k = tone; act.photo(photo, { color: tone }); }
    body.querySelector('.vetrata').innerHTML = `${garage(team)}${tyres()}<div class="due${due() && act.hasGiri() ? ' tre' : ''}"><button type="button" class="linea" role="switch" aria-checked="${act.line()}"><i></i>Linea di guida</button>${due() ? `<button type="button" class="linea freno" role="switch" aria-checked="${act.brake()}"><i></i>Frenata assistita</button>` : ''}${act.hasGiri() ? '<button type="button" class="tempi">Giri migliori</button>' : ''}</div>`; if (!due()) {
      const b=body.querySelector('.guidaGP') ?? document.createElement('button'); b.className='guidaGP'; b.textContent='Assetto e carriera  ›';
      b.onclick=()=>act.garage(team,tone); body.querySelector('.nome').append(b);
    }
    body.querySelector('.linea').onclick = (e) => { act.turnLine(); e.currentTarget.setAttribute('aria-checked', act.line()); }; if (due()) body.querySelector('.freno').onclick = (e) => { act.turnBrake(); e.currentTarget.setAttribute('aria-checked', act.brake()); }; if (act.hasGiri()) body.querySelector('.tempi').onclick = act.giri; all('.gomme button', (k) => act.send({ t: 'gomma', k })); all('.teams button', (k) => act.send({ t: 'team', k })); body.querySelector('.chi').innerHTML = crew(); names();
  }
  const STEPS = {
    /** Si aspettano gli altri: chi è entrato per primo dice quando ci sono tutti. */
    ingresso() {
      const n = st.crew.filter((c) => c[3]).length; body.innerHTML = `<section class="lastra"><h2></h2><p></p></section><section class="lastra">${crew()}</section>`; names(); const [h, p] = body.firstChild.children;
      h.textContent = n === 1 ? 'Ci sei! Aspettiamo gli altri' : `Siete in ${n}`; p.textContent = st.cap ? (n === 1 ? 'Fai inquadrare a tutti il QR sul Mac. Quando siete al completo tocca Avanti.' : 'Ci siete tutti? Tocca Avanti per scegliere che cosa si gioca.') : `Quando ci siete tutti, ${st.boss} va avanti. Si può fare anche dal Mac.`;
      foot.hidden = !st.cap; go.hidden = !st.cap; go.disabled = false; go.textContent = 'Avanti'; go.onclick = () => act.send({ t: 'step', k: 'scelta' }); note.textContent = '';
    },
    scelta() {
      if (!st.cap) { body.innerHTML = `<section class="lastra"><h2></h2><p>Sta scegliendo che cosa si gioca. Può farlo anche chi è al Mac.</p></section><section class="lastra">${crew()}</section>`; body.querySelector('h2').textContent = `Comanda ${st.boss}`; names(); return; }
      body.innerHTML = `<h1 class="sr">Che cosa si gioca?</h1><button type="button" data-k="gp" class="go gp"><span>GP<small>Un pianeta,<br>una coppa</small></span><i class="stemma"></i><canvas></canvas><img alt=""></button><div class="saved"></div><div class="kinds">${LATER.map(([n, who, when]) => `<button type="button" class="go" disabled><span>${n}<small>${when}</small></span><img src="${img(`volto-${who}`)}" alt=""></button>`).join('')}</div><p class="say">Dormono ancora. Li svegliamo presto!</p>`; act.photo(body.querySelector('.gp img'));
      body.querySelector('.saved').append(...(st.saved ?? []).map((c) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<span><b></b><small></small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3l15 9-15 9z"/></svg>'; b.querySelector('b').textContent = `Riprendi ${c.n}`; b.querySelector('small').textContent = `Gara ${c.r} di ${c.of}${c.at ? `, ${quando(c.at)}` : ''}`; b.onclick = () => act.send({ t: 'resume', k: c.id }); return b; }));
      all('[data-k]', (k) => act.send({ t: 'kind', k }));
    },
    pianeti() {
      const { v, mine } = st.planets, cap = st.cap, now = cap ? picked ?? mine ?? PLANETS.at(-1).id : mine; foot.hidden = false; go.hidden = !cap; note.textContent = cap ? '' : `Decide ${st.boss}, o chi è al Mac.`; if (near) return world(planetById(near));
      body.innerHTML = `<div class="planets" style="--n:${PLANETS.length}">${PLANETS.map((p) => `<button type="button" data-k="${p.id}" aria-pressed="${now === p.id}"><img alt="" hidden><span><b></b><small></small></span></button>`).join('')}</div><p class="say"></p>`; body.querySelector('.say').textContent = cap ? planetById(now).motto : mine ? `Hai votato ${planetById(mine).nome}.` : 'Tocca un pianeta per votarlo.';
      go.disabled = false; go.textContent = cap ? planetById(now).vai : ''; go.onclick = () => act.send({ t: 'confirm', k: now });
      PLANETS.forEach((p, i) => { const b = body.querySelectorAll('.planets button')[i]; b.querySelector('b').textContent = p.nome; b.querySelector('small').textContent = v[p.id] ? `${v[p.id]} ${v[p.id] === 1 ? 'voto' : 'voti'}` : howMany(p, 'pista', 'piste'); if (now === p.id) { const f = b.querySelector('img'); f.hidden = false; act.photo(f); } }); all('.planets button', pick);
    },
    pronti() {
      const on = st.crew.filter((c) => c[3]), ready = on.filter((c) => c[2]).length, me = st.crew.find((c) => c[0] === st.you.char)?.[2], count = st.gp.l.length, p = planetById(st.gp.p), at = leaf(p); if (at === 'auto') car(); else world(p);
      foot.hidden = false; go.hidden = false; go.disabled = st.cap && !count; go.classList.toggle('on', !st.cap && me === 1); go.textContent = st.cap ? 'Avanti' : me ? 'Sei pronto' : 'Pronto'; go.onclick = () => (!st.cap ? act.send({ t: 'ready' }) : at === 'piste' && p.monoposto ? turnTo('auto') : act.last()); // chi comanda passa dalla sua macchina e dall'ultima pagina: i computer e il via
      note.textContent = on.length < 2 ? '' : ready === on.length ? 'Tutti pronti' : `Pronti ${ready} su ${on.length}`; note.classList.toggle('all', on.length > 1 && ready === on.length);
      if (!st.cap && p.monoposto) { const b = document.createElement('button'); b.type = 'button'; b.className = 'every'; b.textContent = at === 'auto' ? 'Vedi le piste' : due() ? 'La tua moto' : 'La tua macchina'; b.onclick = () => turnTo(at === 'auto' ? 'piste' : 'auto'); note.append(' ', b); }
    },
  };
  let since = 0;
  function repaint() {
    const key = JSON.stringify([near, picked, page, st.step, st.cap, st.boss, st.crew, st.planets, st.gp, st.you.char, st.tones, st.fine, st.saved]); if (key === drawn) return; const view = close() ? `${close()} ${leaf(planetById(close()))}` : st.step, moved = box.dataset.vista !== view; drawn = key; if (moved) box.dataset.da = box.dataset.vista ?? '';
    const at = moved ? 0 : body.scrollTop; box.dataset.vista = view; box.dataset.step = close() ? 'pronti' : st.step; if (!close()) delete body.dataset.di; foot.hidden = true; go.classList.remove('on'); note.classList.remove('all'); STEPS[st.step](); body.scrollTop = at;
    if (moved) { since = Date.now(); box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); } else if (Date.now() - since > 1600) box.classList.remove('in'); // quello che si ridisegna dopo non rientra da capo
  }
  return {
    box, shut() { near = page = picked = null; drawn = ''; },
    /** Indietro dentro alla stessa pagina: dalla macchina alle piste. Dice se c'era dove tornare. */
    back() { if (st?.step !== 'pronti' || !st.cap || page !== 'auto') return false; turnTo('piste'); return true; },
    /** Tornando dall'ultima pagina si riparte da quella prima. */
    rewind(p) { page = p.monoposto ? 'auto' : 'piste'; },
    /** Si guarda un pianeta da vicino senza averlo scelto? E il modo di tornare a vederli tutti. */
    near: () => !!near, away() { near = null; repaint(); act.sky(); },
    /** Che cosa si guarda, per lo spazio dietro: il passo e il pianeta da vicino. */
    view: () => ({ at: st && close() ? (leaf(planetById(close())) === 'auto' ? 'auto' : 'pronti') : st?.step ?? 'attesa', planet: st && close(), chosen: st?.cap ? picked : null }),
    paint(state) { if (state.step !== 'pianeti') near = picked = null; if (state.step !== 'pronti') page = null; st = state; repaint(); },
  };
}
