// Sul Mac: i passi prima di una partita. Il Mac comanda quanto il primo telefono collegato. Il pianeta sta dietro, in cosmo.js.
import { guida, titoloSerie } from './paddock.js';
import { PLANETS, isSoon, howMany, mapsOf, planetById } from './game/pianeti.js';
import { holdable, openMaps } from './schede.js';
import { ARENA, drawing } from './tracciati.js';
import { MINI } from './game/series.js';
import { danger } from './game/pianeti.js';
import { img } from './img.js';
import { quando } from './quando.js';

const soon = (k) => (isSoon(k) ? ' disabled' : ''), late = (k) => (isSoon(k) ? ' <small>In arrivo</small>' : ''); // quello che per ora non si gioca
const total = (n) => (n ? `${n} ${n === 1 ? 'gara' : 'gare'}, una coppa` : 'Nessuna pista scelta');
/** `act`: { kind(k), step(k), vote(id), confirm(), maps(tutte), map(id), mini(), resume(id), start(), school(), cups(), season(), point(id | null), swell(si), photo(img) = il ritratto di chi comanda } */
export function makeParty(box, act) {
  let shown = '', step = ''; const on = (sel, job) => { for (const b of box.querySelectorAll(sel)) b.onclick = () => job(b.dataset.k, b); }, text = (sel, t) => { box.querySelector(sel).textContent = t; };
  return function paint(s) {
    const key = JSON.stringify(s); if (key === shown) return; shown = key; const had = box.contains(document.activeElement) ? document.activeElement.dataset.k : null, moved = step !== s.step; box.dataset.step = step = s.step;
    if (s.step === 'scelta') {
      box.innerHTML = `<div class="kinds"><button type="button" data-k="gp" class="gp"><b>GP</b><small>Un pianeta, tutte le sue piste, una coppa</small></button><button type="button" data-k="singola"><b>Singola gara</b>${drawing('ciliegi', true)}<small>Una pista, chi arriva primo vince</small></button><button type="button" data-k="battaglia"${soon('battaglia')}><b>Battaglia</b>${ARENA}${late('battaglia') || '<small>Corona, stelle, patata e pallone</small>'}</button></div>${s.saved?.length ? `<div class="saved">${s.saved.map((c) => `<button type="button" data-k="${c.id}"><b>Riprendi</b><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3l15 9-15 9z"/></svg></button>`).join('')}</div>` : ''}<div class="more"><button type="button" data-k="coppie">Sfida a coppie</button><button type="button" data-k="pazza">Gara pazza</button><button type="button" class="other" data-k="cups"${soon('cups')}>Tornei${late('cups')}</button><button type="button" class="other" data-k="school"${soon('school')}>Allenamento${late('school')}</button><button type="button" class="other" data-k="season">Campionato</button><p></p></div>`;
      text('p', `Scegliete da qui, o dal telefono di ${s.boss}`); on('.kinds button,.more button:not(.other)', act.kind); on('.other', (k) => act[k]()); on('.saved button', act.resume); box.querySelectorAll('.saved span').forEach((e, i) => { const c = s.saved[i]; e.textContent = `${c.n}, gara ${c.r} di ${c.of}${c.at ? `, ${quando(c.at)}` : ''}${c.top ? `: in testa ${c.top}` : ''}`; }); const gp = box.querySelector('.gp'); gp.onpointerenter = () => act.swell(true); gp.onpointerleave = () => act.swell(false);
    } else if (s.step === 'pianeti') {
      box.innerHTML = `<div class="planets">${PLANETS.map((p) => `<button type="button" data-k="${p.id}" aria-pressed="${s.top === p.id}"><img alt="" hidden><span><b></b><small></small></span></button>`).join('')}</div><p class="about"></p><div class="act"><button type="button" class="go"></button><button type="button" class="slab" data-k="scelta">Indietro</button></div><p class="voters"></p>`;
      PLANETS.forEach((p, i) => { const b = box.querySelectorAll('.planets button')[i]; b.title = 'Vota. Tieni premuto per vedere le sue piste.'; b.querySelector('b').textContent = p.nome; const k = (s.votes[p.id] ?? []).length + (s.mac === p.id ? 1 : 0); b.querySelector('small').textContent = k ? `${k} ${k === 1 ? 'voto' : 'voti'}` : howMany(p, 'pista', 'piste'); holdable(b, () => act.vote(p.id), () => openMaps(p)); });
      const top = planetById(s.top); text('.about', top?.testo ?? 'Clicca un pianeta per votarlo, tienilo premuto per vedere le piste.'); text('.voters', `Conferma chi è al Mac, o ${s.boss}`);
      const go = box.querySelector('.go'); go.textContent = top?.vai ?? 'Votate un pianeta'; go.disabled = !s.top; go.onclick = act.confirm; on('.act .slab', act.step); if (top) { const f = box.querySelector('.planets [aria-pressed=true] img'); f.hidden = false; act.photo(f); }
    } else if (s.step === 'pronti') {
      const p = planetById(s.gp.p), maps = mapsOf(p), l = s.gp.l, ready = s.crew.filter((c) => c.pronto || c.boss).length, way = s.gp.mini ? 'mini' : l.length === maps.length ? 'tutte' : 'io';
      box.innerHTML = `<header><h2></h2><p>${total(l.length)}</p></header>${maps.length > 1 ? `<div class="scelte" role="group" aria-label="Quante piste"><button type="button" data-k="tutte" aria-pressed="${way === 'tutte'}">Tutte</button>${maps.length > MINI ? `<button type="button" data-k="mini" aria-pressed="${way === 'mini'}">${way === 'mini' ? 'Altre cinque' : 'Mini mondiale'}</button>` : ''}<button type="button" data-k="io" aria-pressed="${way === 'io'}">Scelgo io</button></div>` : ''}<ol class="album${maps.length === 1 ? ' sola' : maps.length < 5 ? ' poche' : ''}">${maps.map((m) => `<li><button type="button" data-k="${m.id}" aria-pressed="${l.includes(m.id)}" style="background-image:url(${img(m.id)})">${drawing(m.id)}<em>${maps.length > 1 && l.includes(m.id) ? l.indexOf(m.id) + 1 : ''}</em><span></span></button></li>`).join('')}</ol><p class="testo"></p><div class="act"><button type="button" class="go"${l.length ? '' : ' disabled'}>Inizia la partita</button><button type="button" class="slab" data-k="pianeti">Indietro</button><p></p></div>`;
      text('h2', p.nome);
      if (p.monoposto && !p.moto) {
        const b=document.createElement('button'); b.className='guidaGP'; b.textContent=titoloSerie(s.gp)+'  ›';
        b.onclick=()=>{
          let preferite=[];
          try { preferite=JSON.parse(localStorage.getItem('sgomma.preferite')) ?? []; } catch {}
          guida({inizio:l[0],record:act.record(),scegli:act.itinerario,preferite,stella:(_,__,lista)=>{try {localStorage.setItem('sgomma.preferite',JSON.stringify(lista));} catch {}}});
        };
        box.querySelector('header').append(b);
      }  if (maps.length === 1) text('.testo', `${maps[0].testo} ${danger(maps[0])}.`); box.querySelectorAll('ol span').forEach((e, i) => { e.textContent = maps[i].name; }); on('.scelte button', (k) => (k === 'mini' ? act.mini() : act.maps(k === 'tutte'))); on('ol button', act.map); box.querySelector('.go').onclick = act.start; on('.act .slab', act.step);
      text('.act p', s.crew.length < 2 ? `oppure dal telefono di ${s.boss}` : ready === s.crew.length ? 'Tutti pronti' : `Pronti ${ready} su ${s.crew.length}`);
      for (const b of box.querySelectorAll('ol button')) { b.onpointerenter = () => act.point(b.dataset.k); b.onpointerleave = () => act.point(null); }
    }
    if (moved) { box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); }
    if (had) box.querySelector(`[data-k="${had}"]`)?.focus({ preventScroll: true });
  };
}
