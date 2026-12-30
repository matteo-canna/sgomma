// La personalizzazione: colore, pilota, kart, cappello e adesivo. Si usa alla registrazione e dal tasto Profilo, dove c'è anche l'album.
// È l'unico posto in cui si cambia il kart: dalla home, dalla partita e dai risultati si arriva sempre qui.
import { COLORS, hue } from '../colori.js';
import { CHARS, charById } from '../game/characters.js';
import { GARAGE, cleanLook, stickerSvg } from '../garage.js';
import { img } from '../img.js';
import { MONETA } from '../moneta.js';
import { FACES } from '../volti.js';
import { makeSpin } from './giostra.js';
import { TETTO, ha, prezzo, vesti } from '../../shared/monete.js';

const KINDS = [['char', 'Pilota'], ['color', 'Colore'], ['body', 'Kart'], ['hat', 'Cappello'], ['sticker', 'Adesivo']];
const LISTS = { color: COLORS, char: CHARS.map((c) => ({ id: c.id, nome: c.name })), body: [{ id: null, nome: 'Di serie' }, ...GARAGE.body], hat: [{ id: null, nome: 'Niente' }, ...GARAGE.hat], sticker: [{ id: null, nome: 'Niente' }, ...GARAGE.sticker] };
/** Che cosa si conta in ogni scheda: i colori sono di tutti. « Niente » non è un cappello. */
const CONTA = { char: 'Personaggi', body: 'Kart', hat: 'Cappelli', sticker: 'Adesivi' }, veri = (k) => LISTS[k].filter((x) => x.id !== null || k === 'body');
const CHIUSO = '<svg class="lucchetto" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7.5a5 5 0 0110 0V10" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor"/></svg>';
const picture = (k, id) => (k === 'color' ? `<em class="dab" style="--c:${hue(id).color};--dark:${hue(id).dark}"></em>` : k === 'char' ? FACES[id] : k === 'sticker' && id ? stickerSvg(id) : id || k === 'body' ? `<img src="${img(`${k}-${id ?? 'serie'}`)}" alt="">` : '<em></em>');
const cue = (k) => { try { document.dispatchEvent(new CustomEvent('ff-cue', { detail: k })); } catch {} };
/** Da un profilo qualsiasi, anche vuoto, a scelte che esistono. */
export function tidy({ char, look } = {}) { const c = charById(char) ? char : CHARS[0].id, l = cleanLook(look); return { char: c, look: { ...l, color: l.color ?? c } }; }

const ALBUM = `<div id="season" hidden><img alt=""><div><small>Campionato</small><b></b><span></span></div></div><div id="pass"><span id="passFace"></span><div><small id="passName"></small><h2 id="licence"></h2><i><u></u></i><p id="licenceNext"></p></div></div><div id="tally"><div><b></b><small><i class="rara"></i>rara <i class="epica"></i>epica</small></div></div><div id="cards"></div>`;

let box = null, spin = null, undo = null, open = null; // `open`: la finestra aperta adesso, { paint, leave }
function build() {
  box = document.createElement('section'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Il tuo profilo'); box.id = 'dress'; box.className = 'screen'; box.hidden = true;
  box.innerHTML = `<div class="views seg" role="group" aria-label="Che cosa guardi"><button type="button" data-k="kart">Il tuo kart</button><button type="button" data-k="album">Album</button></div><div class="stage"><img class="kart" alt=""><canvas aria-label="Il tuo kart in 3D: trascina per girarlo" hidden></canvas><p class="borsa" hidden></p><button type="button" class="slab" id="dice">Kart a caso</button><div class="tag"><i></i><span><b></b><small></small></span></div></div><div class="picks"><label class="rename">Nome<input maxlength="12" autocomplete="off" enterkeyhint="done"></label><p role="alert"></p><div class="seg" role="group" aria-label="Che cosa cambi"></div><p class="note"></p><button type="button" class="go compra" hidden></button><div class="tiles"></div></div><section id="album">${ALBUM}</section><div class="foot"><button type="button" class="slab">Annulla</button><button type="button" class="go">Conferma</button></div>`;
  undo = document.createElement('button'); undo.type = 'button'; undo.className = 'slab undo'; undo.textContent = 'Indietro'; undo.hidden = true; // fuori dalla finestra, dove sta in tutte le pagine
  document.body.prepend(undo, box); spin = makeSpin(box.querySelector('canvas'), box.querySelector('.stage'));
}
/** È cambiato qualcosa in partita (un colore preso, un pilota libero): si aggiorna quello che si vede. */
export const refreshDress = () => open?.paint();
/** Parte la gara: la finestra si chiude, e quello che si era scelto non va perso. */
export const leaveDress = () => open?.leave();
/** Si chiude dalla sua icona: vale solo quello che si è confermato. */
export const shutDress = () => open?.shut();
/** Sotto a una finestra si vede la pagina di prima, ma non si tocca: tutto fermo tranne `keep`. Restituisce la funzione che lo sblocca. */
export function cover(...keep) { const under = [...document.body.children].filter((x) => !keep.includes(x) && !x.inert); for (const x of under) x.inert = true; return () => { for (const x of under) x.inert = false; }; }
/**
 * Apre la schermata sopra a tutto. Restituisce { char, look }, o null se si annulla.
 * Con `save` si cambia anche il nome: riceve { char, look, name }; se lancia un errore si resta qui e lo si legge.
 * Con `album`, che lo disegna, è la finestra dell'icona Profilo: ci sono anche l'album e il kart a caso, e niente Annulla né Indietro, perché si chiude dalla stessa icona. `rules` dice che cosa è già di un altro: { taken, busy, note, prestito }.
 * `borsa()` = { monete, sbloccati }: ciò che si ha. Il resto si vede in grigio, col lucchetto; se ha un prezzo (shared/monete.js) si può comprare con `compra(tipo, id)`.
 */
export function customize({ name = '', save = null, album = null, borsa = () => null, compra = null, rules = () => ({ taken: new Set(), busy: new Set(), note: '' }), ...from } = {}) {
  if (!box) build(); let { char, look } = tidy(from), kind = 'char', offerta = null; const mia = (k, id) => k === 'color' || ha(borsa(), k, id); ({ char, look } = vesti(borsa(), char, look));
  const q = (s) => box.querySelector(s), views = q('.views'), seg = q('.picks .seg'), tiles = q('.tiles'), tag = q('.tag'), field = q('.rename'), oops = q('.rename + p'), input = field.querySelector('input'), ok = q('.foot .go');
  const paint = () => {
    const c = hue(char, look.color), { taken, busy, note, prestito } = rules(), w = borsa(); q('.borsa').hidden = !w; if (w) { q('.borsa').innerHTML = `${MONETA}<b>${w.monete}</b>`; q('.borsa').setAttribute('aria-label', `Hai ${w.monete} ${w.monete === 1 ? 'moneta' : 'monete'} su ${TETTO}`); } box.style.setProperty('--c', c.color); box.style.setProperty('--dark', c.dark); q('.kart').src = img(`pilota-${char}`);
    tag.querySelector('i').textContent = CHARS.findIndex((x) => x.id === char) + 1; tag.querySelector('b').textContent = input.value; tag.querySelector('small').textContent = `${charById(char).name}, ${charById(char).trait.toLowerCase()}`;
    for (const b of seg.children) b.setAttribute('aria-pressed', b.dataset.k === kind);
    const now = kind === 'char' ? char : look[kind]; if (tiles.dataset.k !== kind) { tiles.dataset.k = kind; tiles.replaceChildren(...LISTS[kind].map((x) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `${picture(kind, x.id)}<span>${x.nome}</span>`; b.onclick = () => open.pick(tiles.dataset.k, x.id); return b; })); q('.picks').scrollTop = 0; }
    LISTS[kind].forEach((x, i) => {
      const b = tiles.children[i], mio = mia(kind, x.id), n = mio ? null : prezzo(kind, x.id); b.setAttribute('aria-pressed', x.id === now); b.classList.toggle('chiuso', !mio); b.querySelector('.lucchetto,.prezzo')?.remove(); if (!mio) b.insertAdjacentHTML('beforeend', n === null ? CHIUSO : `<small class="prezzo">${MONETA}${n}</small>`);
      b.disabled = (!mio && n === null) || (kind === 'char' && taken.has(x.id)) || (kind === 'color' && busy.has(x.id)); b.setAttribute('aria-label', mio ? x.nome : `${x.nome}: ${n === null ? 'non ancora disponibile' : `si sblocca con ${n} monete`}`);
    });
    const tutti = CONTA[kind] && veri(kind), altri = tutti?.filter((x) => !mia(kind, x.id)), vende = altri?.some((x) => prezzo(kind, x.id) !== null);
    const n = tutti && tutti.length - altri.length, chi = n ? 'Gli altri' : 'Tutti'; q('.note').textContent = kind === 'color' ? note : [`${CONTA[kind]}: ne hai ${n} su ${tutti.length}.`, altri.length && (vende ? `${chi} si sbloccano con le monete.` : n ? 'Gli altri non sono ancora disponibili.' : 'Non sono ancora disponibili.'), kind === 'char' && prestito].filter(Boolean).join(' '); q('.note').hidden = !q('.note').textContent;
    const shop = q('.compra'), costo = offerta?.k === kind ? prezzo(kind, offerta.id) : null; shop.hidden = costo === null || mia(kind, offerta.id); if (!shop.hidden) { shop.innerHTML = `Sblocca ${LISTS[kind].find((x) => x.id === offerta.id).nome} ${MONETA}${costo}`; shop.disabled = !w || w.monete < costo; } spin.show(char, look);
  };
  const turn = (k) => { box.dataset.view = k; for (const b of views.children) b.setAttribute('aria-pressed', b.dataset.k === k); if (k === 'album') { album(); q('#album').scrollTop = 0; } spin.awake(k === 'kart'); };
  seg.replaceChildren(...KINDS.map(([k, label]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = label; b.onclick = () => { kind = k; paint(); }; return b; }));
  views.hidden = q('#dice').hidden = !album; for (const b of views.children) b.onclick = () => turn(b.dataset.k);
  q('#dice').onclick = () => { const any = (l) => l[Math.floor(Math.random() * l.length)], mie = (k) => { const l = veri(k).filter((x) => mia(k, x.id)); return l.length ? any(l).id : null; }, { busy } = rules(); look = { body: mie('body'), hat: mie('hat'), sticker: mie('sticker'), color: any(COLORS.filter((c) => !busy.has(c.id))).id }; cue('dice'); paint(); spin.face('body'); };
  field.hidden = !save; oops.hidden = true; input.value = name; input.oninput = () => { oops.hidden = true; tag.querySelector('b').textContent = input.value; };
  const uncover = cover(box, undo, ...(album ? [document.getElementById('cima')] : []));
  const draft = () => JSON.stringify([char, cleanLook(look)]), first = draft(), dirty = () => draft() !== first;
  box.classList.toggle('tab', !!album); box.hidden = false; cue('open'); undo.hidden = q('.foot .slab').hidden = !!album;
  return new Promise((done) => {
    const end = (v) => { open = null; spin.awake(false); box.hidden = undo.hidden = true; uncover(); done(v); };
    open = {
      shut: () => end(null),
      paint, pick: (k, id) => { offerta = mia(k, id) ? null : { k, id }; if (offerta) { cue('part'); paint(); q('.picks').scrollTop = 0; return; } if (k === 'char') { char = id; cue(`horn-${id}`); } else { look = { ...look, [k]: id }; cue(k === 'color' ? 'color' : k === 'body' ? 'kart' : 'part'); } paint(); spin.face(k); },
      leave: () => { const made = dirty() && { char, look: cleanLook(look), name }; end(made && !save ? made : null); if (made && save) save(made).catch((e) => console.warn('Profilo non salvato:', e.message)); },
    };
    q('.compra').onclick = async () => { const { k, id } = offerta, mine = open; q('.compra').disabled = true; try { await compra(k, id); if (open !== mine) return; cue('confirm'); open.pick(k, id); } catch (e) { cue('error'); oops.textContent = e.message; oops.hidden = false; paint(); } };
    ok.disabled = false; ok.onclick = async () => {
      const mine = open, made = { char, look: cleanLook(look) }; if (!save) return end(made); const n = input.value.trim(); if (!n) { cue('error'); oops.textContent = 'Scrivi il tuo nome.'; oops.hidden = false; return; }
      ok.disabled = true; try { await save({ ...made, name: n }); if (open === mine) end({ ...made, name: n }); } catch (e) { cue('error'); oops.textContent = e.message; oops.hidden = false; q('.picks').scrollTop = 0; } ok.disabled = false;
    };
    q('.foot .slab').onclick = undo.onclick = () => end(null);
    turn('kart'); paint();
  });
}
