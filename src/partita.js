// Sul Mac: i passi prima di una partita, nella plancia in basso. Il Mac comanda quanto il primo telefono collegato.
import { PLANETS, lengths, mapsOf, planetArt, planetById } from './game/pianeti.js';
import { holdable, openMaps } from './schede.js';
import { FACES } from './volti.js';
import { img } from './img.js';

const total = (n) => (n ? `${n} ${n === 1 ? 'gara' : 'gare'}: tocca le mappe` : 'Tocca le mappe in ordine');
/** `act`: { kind(k), step(k), vote(id), confirm(), races(n), map(id), start(), school(), cups(), season() } */
export function makeParty(box, act) {
  let shown = ''; const on = (sel, job) => { for (const b of box.querySelectorAll(sel)) b.onclick = () => job(b.dataset.k, b); }, text = (sel, t) => { box.querySelector(sel).textContent = t; };
  return function paint(s) {
    const key = JSON.stringify(s); if (key === shown) return; shown = key; const had = box.contains(document.activeElement) ? document.activeElement.dataset.k : null; box.dataset.step = s.step;
    if (s.step === 'scelta') {
      box.innerHTML = `<div class="kinds"><button type="button" data-k="gp" class="gp"><i>${planetArt(PLANETS[0])}</i><span><b>GP</b><small>Un pianeta, più gare, una coppa</small></span></button><button type="button" data-k="singola" style="background-image:url(${img('modo-gara')})"><span><b>Singola gara</b><small>Una pista, chi arriva primo vince</small></span></button><button type="button" data-k="battaglia" style="background-image:url(${img('modo-corona')})"><span><b>Battaglia</b><small>Corona, stelle, patata e pallone</small></span></button></div><div class="more"><button type="button" class="slab" data-k="coppie">Sfida a Coppie</button><button type="button" class="slab" data-k="pazza">Gara Pazza</button><button type="button" class="slab other" data-k="cups">Tornei</button><button type="button" class="slab other" data-k="school">Allenamento</button><button type="button" class="slab other" data-k="season">Campionato</button></div><p></p>`;
      text('p', `Scegliete da qui, o dal telefono di ${s.boss}`); on('.kinds button,.more button:not(.other)', act.kind); on('.other', (k) => act[k]());
    } else if (s.step === 'pianeti') {
      box.innerHTML = `<div class="planets">${PLANETS.map((p) => `<button type="button" data-k="${p.id}" aria-pressed="${s.top === p.id}"><i>${planetArt(p)}</i><span><b></b><small></small><u>${(s.votes[p.id] ?? []).map((c) => FACES[c]).join('')}${s.mac === p.id ? '<em>Mac</em>' : ''}</u></span></button>`).join('')}<div class="soon"><b>Altri pianeti</b><small>In arrivo</small></div></div><div class="act"><button type="button" class="go"></button><p></p><button type="button" class="slab" data-k="scelta">Indietro</button></div>`;
      PLANETS.forEach((p, i) => { const b = box.querySelectorAll('.planets button')[i]; b.querySelector('b').textContent = p.nome; b.querySelector('small').textContent = `${p.mappe.length} mappe. Tieni premuto per vederle.`; holdable(b, () => act.vote(p.id), () => openMaps(p)); });
      const go = box.querySelector('.go'); go.textContent = s.top ? `Conferma ${planetById(s.top).nome}` : 'Votate un pianeta'; go.disabled = !s.top; go.onclick = act.confirm; text('.act p', `oppure dal telefono di ${s.boss}`); on('.act .slab', act.step);
    } else if (s.step === 'pronti') {
      const p = planetById(s.gp.p), ready = s.crew.filter((c) => c.pronto || c.boss).length;
      box.innerHTML = `<div class="trip"><button type="button" class="world" aria-label="Vedi le mappe"><i>${planetArt(p)}</i></button><div><h3></h3><div class="count" role="group" aria-label="Quante gare">${lengths(p).map((n) => `<button type="button" data-k="${n}" aria-pressed="${!s.gp.io && n === s.gp.l.length}">${n === p.mappe.length ? `Tutte e ${n}` : `${n} gare`}</button>`).join('')}<button type="button" data-k="0" aria-pressed="${s.gp.io}">Scelgo io</button></div><small>${total(s.gp.l.length)}</small></div><ol>${mapsOf(p).map((m) => { const at = s.gp.l.indexOf(m.id); return `<li><button type="button" data-k="${m.id}" aria-pressed="${at >= 0}" style="background-image:url(${img(m.id)})"><span></span>${at < 0 ? '' : `<b>${at + 1}</b>`}</button></li>`; }).join('')}</ol></div><div class="act"><button type="button" class="go"${s.gp.l.length ? '' : ' disabled'}>Inizia la partita</button><p></p><button type="button" class="slab" data-k="pianeti">Indietro</button></div>`;
      text('h3', p.nome); box.querySelectorAll('ol span').forEach((e, i) => { e.textContent = mapsOf(p)[i].name; }); on('.count button', (k) => act.races(Number(k))); on('ol button', act.map); box.querySelector('.world').onclick = () => openMaps(p); box.querySelector('.go').onclick = act.start; on('.act .slab', act.step);
      text('.act p', s.crew.length < 2 ? `oppure dal telefono di ${s.boss}` : ready === s.crew.length ? 'Tutti pronti!' : `Pronti ${ready} su ${s.crew.length}`); box.querySelector('.act p').classList.toggle('all', s.crew.length > 1 && ready === s.crew.length);
    }
    if (had) box.querySelector(`[data-k="${had}"]`)?.focus({ preventScroll: true });
  };
}
