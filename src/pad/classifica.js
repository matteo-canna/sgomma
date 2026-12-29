// La classifica dei giri, sul telefono: il giro migliore di ogni profilo su ogni pista dei pianeti Formula e Moto, e il fantasma da sfidare.
// Il token resta qui: il Mac misura il giro, il telefono di chi l'ha fatto lo manda (shared/giri.js).
import { homeOf, mapsOf, planetById } from '../game/pianeti.js';
import { hue } from '../colori.js';
import { drawing } from '../tracciati.js';
import { FACES } from '../volti.js';

const token = () => { try { return JSON.parse(localStorage.getItem('sgomma.profilo'))?.token ?? null; } catch { return null; } };
const KEY = 'sgomma.sfide', CHI = /^[0-9a-f]{16}$/;
/** Chi si è scelto di sfidare su ogni pista: { pista: { id, name } }. */
export const sfide = () => { try { return Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(KEY)) ?? {}).filter(([, v]) => CHI.test(v?.id))); } catch { return {}; } };
const segna = (k, v) => { const all = sfide(); if (v) all[k] = v; else delete all[k]; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* vale finché la pagina è aperta */ } return all; };
export const tempo = (t) => { const ms = Math.round(t * 1000), m = Math.floor(ms / 60000), s = ((ms - m * 60000) / 1000).toFixed(3).replace('.', ','); return m ? `${m}:${s.padStart(6, '0')}` : s; };

/** Mette insieme il giro che arriva a pezzi dal Mac e lo manda col proprio token. `done(risposta)` = { k, posto, di, mio, battuto }. Senza profilo non fa niente. */
export function makeInvio(done) {
  let g = null; return async (d) => {
    if (!Number.isInteger(d.n) || d.n < 1 || d.n > 14 || typeof d.b !== 'string') return; if (g?.id !== d.id) g = { id: d.id, parts: [], n: d.n }; g.parts[d.i] = d.b; if (g.parts.filter((x) => x !== undefined).length < g.n) return;
    const data = g.parts.join(''), me = token(); g = null; if (!me) return;
    try { const r = await fetch(`/giri/${encodeURIComponent(d.k)}`, { method: 'PUT', cache: 'no-store', signal: AbortSignal.timeout(9000), headers: { 'content-type': 'application/json', authorization: `Bearer ${me}` }, body: JSON.stringify({ t: d.t0, data }) }), a = await r.json(); if (r.ok && Number.isInteger(a.posto)) done({ k: d.k, ...a }); } catch { /* resta sul Mac: si riprova col prossimo giro migliore */ }
  };
}

/** La finestra della classifica. `at` = pista da mostrare; `me` = il proprio profilo, o null; `pick(tutte le sfide)` quando si sceglie un fantasma. */
export function openClassifica({ at = null, me = null, pick = () => {} } = {}) {
  const casa = homeOf(at)?.monoposto ? homeOf(at).id : 'formula', maps = [casa, casa === 'moto' ? 'formula' : 'moto'].flatMap((id) => mapsOf(planetById(id))), /* prima le piste del pianeta dove si è, poi le altre */ box = document.createElement('dialog'); let k = maps.some((m) => m.id === at) ? at : maps[0].id, turn = 0;
  box.className = 'accesso giri'; box.setAttribute('aria-label', 'Classifica dei giri');
  box.innerHTML = `<button type="button" class="slab undo">Indietro</button><div class="vetro"><h2 tabindex="-1">Giri migliori</h2><ol class="piste" aria-label="Scegli la pista">${maps.map((m) => `<li><button type="button" data-k="${m.id}">${drawing(m.id)}<span></span></button></li>`).join('')}</ol><p role="status"></p><ol class="tempi"></ol></div>`;
  document.body.append(box); const under = [...document.body.children].filter((x) => x !== box && !x.inert); for (const x of under) x.inert = true; const say = box.querySelector('p'), list = box.querySelector('.tempi'), tabs = [...box.querySelectorAll('.piste button')]; tabs.forEach((b, i) => { b.lastChild.textContent = maps[i].name; b.onclick = () => load(b.dataset.k); });
  const paint = (giri) => {
    const mine = giri.find((g) => g.id === me?.id), scelta = sfide()[k]?.id; say.textContent = !giri.length ? (me ? 'Qui non c\'è ancora nessun giro. Fai il primo!' : 'Qui non c\'è ancora nessun giro.') : !me ? 'Con un profilo entri anche tu in classifica.' : mine ? 'Tocca un nome per correre contro il suo fantasma.' : 'Tocca un nome per correre contro il suo fantasma. Il tuo giro arriva alla prossima gara.';
    list.replaceChildren(...giri.map((g, i) => {
      const li = document.createElement('li'), io = g.id === me?.id; li.className = io ? 'io' : ''; li.style.setProperty('--c', hue(g.char, g.color).color); li.innerHTML = `<button type="button"${io ? ' disabled' : ''} aria-pressed="${scelta === g.id}"><b>${i + 1}º</b>${FACES[g.char] ?? ''}<span></span><em></em><small></small></button>`; const [, , name, t, small] = [...li.firstChild.children].length === 5 ? li.firstChild.children : [null, null, ...li.firstChild.querySelectorAll('span,em,small')];
      name.textContent = g.name; t.textContent = i ? `+${(g.t - giri[0].t).toFixed(3).replace('.', ',')}` : tempo(g.t); small.textContent = io ? 'Sei tu' : scelta === g.id ? 'Lo stai sfidando' : ''; li.firstChild.onclick = () => { pick(segna(k, sfide()[k]?.id === g.id ? null : { id: g.id, name: g.name })); paint(giri); }; return li;
    }));
  };
  async function load(id) {
    k = id; const mine = ++turn; for (const b of tabs) b.setAttribute('aria-pressed', b.dataset.k === k); tabs.find((b) => b.dataset.k === k).scrollIntoView({ block: 'nearest', inline: 'center' }); list.replaceChildren(); say.textContent = 'Carico i tempi…';
    try { const r = await fetch(`/giri/${encodeURIComponent(k)}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }), a = r.ok ? await r.json() : null; if (mine !== turn) return; if (!Array.isArray(a?.giri)) throw new Error(); paint(a.giri); }
    catch { if (mine === turn) say.textContent = 'Non riesco a leggere la classifica. Controlla la rete e riprova.'; }
  }
  return new Promise((ok) => {
    const close = () => { if (!box.isConnected) return; turn = -1; for (const x of under) x.inert = false; box.remove(); ok(); }; box.oncancel = (e) => { e.preventDefault(); close(); }; box.querySelector('.undo').onclick = close; box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }); box.show(); box.querySelector('h2').focus({ preventScroll: true }); load(k);
  });
}
