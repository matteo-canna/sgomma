// PIN dimenticato: da questo Mac si azzera quello di chi ha già giocato qui, o su un Mac dello stesso gruppo.
// Il server riconosce il Mac da un segreto che resta qui (shared/profili.js).
import { FACES } from './volti.js';
import { hue } from './colori.js';

const KEY = 'sgomma.mac', hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
let secret = null; try { secret = localStorage.getItem(KEY); if (!/^[0-9a-f]{64}$/.test(secret ?? '')) localStorage.setItem(KEY, secret = hex(crypto.getRandomValues(new Uint8Array(32)))); } catch { secret = null; }
/** L'impronta da dire al ponte quando si apre una stanza: il segreto non si manda mai lì. */
export const macPrint = async () => { try { return secret && hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))); } catch { return null; } };

const wait = (s) => (s < 60 ? `${s} secondi` : `${Math.ceil(s / 60)} ${s <= 60 ? 'minuto' : 'minuti'}`);
const WORDS = { nome: 'Il nome va da 1 a 12 caratteri, con lettere e numeri.', password: 'La password deve avere almeno 8 caratteri.', gruppoDoppio: 'C\'è già un gruppo con questo nome: scegline un altro, o usa «Collega questo Mac».', gruppoAssente: 'Non c\'è nessun gruppo con questo nome. Se è il tuo primo Mac, crealo.', pieno: 'Non c\'è più posto.' };
/** `box` = la scheda in index.html; `where()` = indirizzo del ponte in uso; `online()` = i gruppi servono solo con l'archivio comune. */
export function makeReset(box, where, online) {
  const [note] = box.querySelectorAll(':scope > p'), list = box.querySelector('ol'), card = box.querySelector('div.plate'), code = card.querySelector('b'), said = card.querySelector('p'), form = box.querySelector('form'), oops = form.querySelector('[role=alert]'), foot = box.querySelector('#group'), [mine, act] = foot.children; let until = 0, turn = 0;
  const ask = async (path, body) => { const r = await fetch(`${where()}/profili/${path}`, { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(8000), headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mac: secret, ...body }) }), d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(`risposta ${r.status}`), d); return d; };
  const say = (text) => { note.textContent = text; note.hidden = !text; }, view = (v) => { list.hidden = v !== 'list'; card.hidden = v !== 'code'; form.hidden = v !== 'form'; foot.hidden = v !== 'list' || !online(); };
  async function show(p) {
    const now = ++turn; say('Un attimo…');
    try { const r = await ask('azzera', { id: p.id }); if (now !== turn) return; until = Date.now() + r.secondi * 1000; code.textContent = `${r.codice.slice(0, 3)} ${r.codice.slice(3)}`; said.textContent = `${p.name}: sul telefono tocca Accedi, scegli il tuo nome e scrivi questo codice al posto del PIN. Poi ne scegli uno nuovo. Vale 10 minuti.`; view('code'); say(''); }
    catch { if (now === turn) say('Non ci sono riuscito: controlla la rete e riprova.'); }
  }
  setInterval(() => { if (!card.hidden && Date.now() > until) { view('list'); say('Il codice è scaduto: fanne un altro.'); } }, 1000);
  async function load() {
    const now = ++turn; view('list'); foot.hidden = true; list.replaceChildren(); say('Un attimo…'); let r; try { r = await ask('mac'); } catch { if (now === turn) say('Non riesco a leggere i giocatori: controlla la rete e riprova.'); return; } if (now !== turn) return;
    const all = r.profili, g = r.gruppo; view('list');
    list.replaceChildren(...all.map((p) => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'); b.type = 'button'; b.style.setProperty('--c', hue(p.char, p.color).color); b.innerHTML = FACES[p.char] ?? ''; n.textContent = p.name; b.append(n); b.onclick = () => show(p); li.append(b); return li; }));
    say(all.length ? 'Chi ha dimenticato il PIN?' : `Qui compaiono i giocatori che hanno già giocato ${g ? 'sui tuoi Mac' : 'su questo Mac'} con il loro profilo. Per ora non ce n'è nessuno.`);
    mine.textContent = g ? `Gruppo «${g.nome}»: ${g.mac === 1 ? 'c\'è solo questo Mac' : `${g.mac} Mac collegati`}` : 'Usi più Mac?'; act.textContent = g ? 'Scollega questo Mac' : 'Collega i tuoi Mac'; act.dataset.k = g ? 'via' : 'form'; sure = false;
  }
  let sure = false;
  act.onclick = async () => {
    if (act.dataset.k === 'form') { ++turn; say(''); oops.textContent = ''; view('form'); form.elements.nome.focus(); return; }
    if (!sure) { sure = true; act.textContent = 'Scollego questo Mac?'; return; }
    try { await ask('scollega'); load(); } catch { say('Non ci sono riuscito: controlla la rete e riprova.'); }
  };
  form.onsubmit = async (e) => {
    e.preventDefault(); const crea = e.submitter?.value === 'crea', { nome, password } = form.elements, keys = form.querySelectorAll('button'); if (!nome.value.trim()) { oops.textContent = 'Scrivi il nome del gruppo.'; nome.focus(); return; } if (password.value.length < 8) { oops.textContent = WORDS.password; password.focus(); return; }
    for (const b of keys) b.disabled = true; oops.textContent = 'Un attimo…';
    try { await ask('gruppo', { nome: nome.value, password: password.value, crea }); form.reset(); await load(); }
    catch (x) { oops.textContent = x.errore === 'passwordErrata' ? `Password sbagliata. ${x.restano === 1 ? 'Resta un tentativo.' : `Restano ${x.restano} tentativi.`}` : x.errore === 'attesa' ? `Troppi tentativi. Riprova tra ${wait(x.secondi)}.` : WORDS[x.errore] ?? 'Non ci sono riuscito: controlla la rete e riprova.'; }
    for (const b of keys) b.disabled = false;
  };
  return load;
}
