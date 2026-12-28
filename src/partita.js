// Sul Mac: i passi prima di una partita. Il Mac comanda quanto il primo telefono collegato. Il pianeta sta dietro, in cosmo.js.
import { PLANETS, isSoon, howMany, mapsOf, planetById } from './game/pianeti.js';
import { holdable, openMaps } from './schede.js';
import { ARENA, drawing } from './tracciati.js';

const soon = (k) => (isSoon(k) ? ' disabled' : ''), late = (k) => (isSoon(k) ? ' <small>Coming soon</small>' : ''); // quello che per ora non si gioca
const total = (n) => (n ? `${n} ${n === 1 ? 'gara' : 'gare'}, una coppa` : 'Nessuna pista scelta');
/** `act`: { kind(k), step(k), vote(id), confirm(), maps(tutte), map(id), mini(), resume(id), start(), school(), cups(), season(), point(id | null), swell(si) } */
export function makeParty(box, act) {
  let shown = '', step = ''; const on = (sel, job) => { for (const b of box.querySelectorAll(sel)) b.onclick = () => job(b.dataset.k, b); }, text = (sel, t) => { box.querySelector(sel).textContent = t; };
  return function paint(s) {
    const key = JSON.stringify(s); if (key === shown) return; shown = key; const had = box.contains(document.activeElement) ? document.activeElement.dataset.k : null, moved = step !== s.step; box.dataset.step = step = s.step;
    if (s.step === 'scelta') {
      box.innerHTML = `<div class="kinds"><button type="button" data-k="gp" class="gp"><b>GP</b><small>Un pianeta, tutte le sue piste, una coppa</small></button><button type="button" data-k="singola"><b>Singola gara</b>${drawing('ciliegi', true)}<small>Una pista, chi arriva primo vince</small></button><button type="button" data-k="battaglia"${soon('battaglia')}><b>Battaglia</b>${ARENA}${late('battaglia') || '<small>Corona, stelle, patata e pallone</small>'}</button></div>${s.saved?.length ? `<div class="saved">${s.saved.map((c) => `<button type="button" data-k="${c.id}"><b>Riprendi</b><span></span></button>`).join('')}</div>` : ''}<div class="more"><button type="button" data-k="coppie">Sfida a coppie</button><button type="button" data-k="pazza">Gara pazza</button><button type="button" class="other" data-k="cups"${soon('cups')}>Tornei${late('cups')}</button><button type="button" class="other" data-k="school"${soon('school')}>Allenamento${late('school')}</button><button type="button" class="other" data-k="season">Campionato</button><p></p></div>`;
      text('p', `Scegliete da qui, o dal telefono di ${s.boss}`); on('.kinds button,.more button:not(.other)', act.kind); on('.other', (k) => act[k]()); on('.saved button', act.resume); box.querySelectorAll('.saved span').forEach((e, i) => { const c = s.saved[i]; e.textContent = `${c.n}, gara ${c.r} di ${c.of}${c.top ? `: in testa ${c.top}` : ''}`; }); const gp = box.querySelector('.gp'); gp.onpointerenter = () => act.swell(true); gp.onpointerleave = () => act.swell(false);
    } else if (s.step === 'pianeti') {
      box.innerHTML = `<div class="planets">${PLANETS.map((p) => `<button type="button" data-k="${p.id}" aria-pressed="${s.top === p.id}"><span><b></b><small></small></span></button>`).join('')}</div><p class="about"></p><p class="next">Il prossimo pianeta è in arrivo</p><div class="act"><button type="button" class="go"></button><button type="button" class="slab" data-k="scelta">Indietro</button></div><p class="voters"></p>`;
      PLANETS.forEach((p, i) => { const b = box.querySelectorAll('.planets button')[i]; b.title = 'Vota. Tieni premuto per vedere le sue piste.'; b.querySelector('b').textContent = p.nome; const k = (s.votes[p.id] ?? []).length + (s.mac === p.id ? 1 : 0); b.querySelector('small').textContent = k ? `${k} ${k === 1 ? 'voto' : 'voti'}` : howMany(p, 'pista', 'piste'); holdable(b, () => act.vote(p.id), () => openMaps(p)); });
      const top = planetById(s.top); text('.about', top?.testo ?? 'Tocca un pianeta per votarlo, tienilo premuto per vedere le piste.'); text('.voters', `Conferma chi è al Mac, o ${s.boss}`);
      const go = box.querySelector('.go'); go.textContent = s.top ? `Conferma ${top.nome}` : 'Votate un pianeta'; go.disabled = !s.top; go.onclick = act.confirm; on('.act .slab', act.step);
    } else if (s.step === 'pronti') {
      const p = planetById(s.gp.p), ready = s.crew.filter((c) => c.pronto || c.boss).length;
      box.innerHTML = `<header><h2></h2><p>${total(s.gp.l.length)}</p></header><ol class="maps${p.mappe.length > 14 ? ' many' : ''}">${mapsOf(p).map((m) => `<li><button type="button" data-k="${m.id}" aria-pressed="${s.gp.l.includes(m.id)}">${drawing(m.id)}<span></span><em>${s.gp.l.includes(m.id) ? s.gp.l.indexOf(m.id) + 1 : ''}</em></button></li>`).join('')}</ol><p class="hint">${p.mappe.length > 5 ? 'Tocca le piste da togliere.' : 'Tocca una pista per toglierla o rimetterla.'} <button type="button" class="every" data-k="${s.gp.l.length ? 'no' : 'all'}">${s.gp.l.length ? 'Togli tutte' : 'Rimetti tutte'}</button>${p.mappe.length > 5 ? ` <button type="button" class="mini" data-k="mini" aria-pressed="${!!s.gp.mini}">${s.gp.mini ? 'Altre cinque' : 'Mini mondiale'}</button>` : ''}</p><div class="act"><button type="button" class="go"${s.gp.l.length ? '' : ' disabled'}>Inizia la partita</button><button type="button" class="slab" data-k="pianeti">Indietro</button><p></p></div>`;
      text('h2', p.nome); box.querySelectorAll('ol span').forEach((e, i) => { e.textContent = mapsOf(p)[i].name; }); on('.every', (k) => act.maps(k === 'all')); on('.mini', act.mini); on('ol button', act.map); box.querySelector('.go').onclick = act.start; on('.act .slab', act.step);
      text('.act p', s.crew.length < 2 ? `oppure dal telefono di ${s.boss}` : ready === s.crew.length ? 'Tutti pronti' : `Pronti ${ready} su ${s.crew.length}`);
      for (const b of box.querySelectorAll('ol button')) { b.onpointerenter = () => act.point(b.dataset.k); b.onpointerleave = () => act.point(null); }
    }
    if (moved) { box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); }
    if (had) box.querySelector(`[data-k="${had}"]`)?.focus({ preventScroll: true });
  };
}
