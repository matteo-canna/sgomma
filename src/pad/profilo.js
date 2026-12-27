// La personalizzazione: colore, pilota, kart, cappello e adesivo. Si usa alla registrazione e dal pulsante Profilo.
import { COLORS, hue } from '../colori.js';
import { CHARS, charById } from '../game/characters.js';
import { GARAGE, cleanLook, stickerSvg } from '../garage.js';
import { img } from '../img.js';
import { FACES } from '../volti.js';
import { makeSpin } from './giostra.js';

const KINDS = [['color', 'Colore'], ['char', 'Pilota'], ['body', 'Kart'], ['hat', 'Cappello'], ['sticker', 'Adesivo']];
const LISTS = { color: COLORS, char: CHARS.map((c) => ({ id: c.id, nome: c.name })), body: [{ id: null, nome: 'Di serie' }, ...GARAGE.body], hat: [{ id: null, nome: 'Niente' }, ...GARAGE.hat], sticker: [{ id: null, nome: 'Niente' }, ...GARAGE.sticker] };
const picture = (k, id) => (k === 'color' ? `<em class="dab" style="--c:${hue(id).color};--dark:${hue(id).dark}"></em>` : k === 'char' ? FACES[id] : k === 'sticker' && id ? stickerSvg(id) : id || k === 'body' ? `<img src="${img(`${k}-${id ?? 'serie'}`)}" alt="">` : '<em></em>');
/** Da un profilo qualsiasi, anche vuoto, a scelte che esistono. */
export function tidy({ char, look } = {}) { const c = charById(char) ? char : CHARS[0].id, l = cleanLook(look); return { char: c, look: { ...l, color: l.color ?? c } }; }

let box = null, spin = null;
function build() {
  box = document.createElement('main'); box.id = 'dress'; box.className = 'screen'; box.hidden = true;
  box.innerHTML = '<div class="stage"><i class="rays"></i><img class="kart" alt=""><canvas aria-label="Il tuo kart in 3D: trascina per girarlo" hidden></canvas><div class="tag"><i></i><span><b></b><small></small></span></div></div><div class="picks"><div class="seg" role="group" aria-label="Che cosa cambi"></div><div class="tiles"></div></div><div class="foot"><button type="button" class="slab">Annulla</button><button type="button" class="go">Conferma</button></div>';
  document.body.prepend(box); spin = makeSpin(box.querySelector('canvas'), box.querySelector('.stage'));
}
/** Apre la schermata sopra a tutto. Restituisce { char, look }, o null se si annulla. */
export function customize({ name = '', ...from } = {}) {
  if (!box) build(); let { char, look } = tidy(from), kind = 'color';
  const q = (s) => box.querySelector(s), seg = q('.seg'), tiles = q('.tiles'), tag = q('.tag');
  const paint = () => {
    const c = hue(char, look.color); box.style.setProperty('--c', c.color); box.style.setProperty('--dark', c.dark); q('.kart').src = img(`pilota-${char}`);
    tag.querySelector('i').textContent = CHARS.findIndex((x) => x.id === char) + 1; tag.querySelector('b').textContent = name; tag.querySelector('small').textContent = charById(char).name;
    for (const b of seg.children) b.setAttribute('aria-pressed', b.dataset.k === kind);
    const now = kind === 'char' ? char : look[kind]; if (tiles.dataset.k !== kind) { tiles.dataset.k = kind; tiles.replaceChildren(...LISTS[kind].map((x) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `${picture(kind, x.id)}<span>${x.nome}</span>`; b.onclick = () => { if (tiles.dataset.k === 'char') char = x.id; else look = { ...look, [tiles.dataset.k]: x.id }; paint(); spin.face(tiles.dataset.k); }; return b; })); q('.picks').scrollTop = 0; }
    LISTS[kind].forEach((x, i) => tiles.children[i].setAttribute('aria-pressed', x.id === now)); spin.show(char, look);
  };
  seg.replaceChildren(...KINDS.map(([k, label]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = label; b.onclick = () => { kind = k; paint(); }; return b; }));
  box.hidden = false; spin.awake(true); paint();
  return new Promise((done) => { const end = (v) => { spin.awake(false); box.hidden = true; done(v); }; q('.foot .go').onclick = () => end({ char, look: cleanLook(look) }); q('.foot .slab').onclick = () => end(null); });
}
