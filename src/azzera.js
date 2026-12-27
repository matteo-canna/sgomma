// PIN dimenticato: da questo Mac si azzera quello di chi ci ha già giocato. Il server riconosce il Mac da un segreto che resta qui (shared/profili.js).
import { FACES } from './volti.js';
import { hue } from './colori.js';

const KEY = 'sgomma.mac', hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
let secret = null; try { secret = localStorage.getItem(KEY); if (!/^[0-9a-f]{64}$/.test(secret ?? '')) localStorage.setItem(KEY, secret = hex(crypto.getRandomValues(new Uint8Array(32)))); } catch { secret = null; }
/** L'impronta da dire al ponte quando si apre una stanza: il segreto non si manda mai lì. */
export const macPrint = async () => { try { return secret && hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))); } catch { return null; } };

/** `box` = la scheda in index.html; `where()` = indirizzo del ponte in uso. */
export function makeReset(box, where) {
  const list = box.querySelector('ol'), note = box.querySelector('p'), card = box.querySelector('.plate'), code = card.querySelector('b'), said = card.querySelector('p'); let until = 0, turn = 0;
  const ask = async (path, body) => { const r = await fetch(`${where()}/profili/${path}`, { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(8000), headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mac: secret, ...body }) }); if (!r.ok) throw new Error(`risposta ${r.status}`); return r.json(); };
  const say = (text) => { note.textContent = text; note.hidden = !text; };
  async function show(p) {
    const mine = ++turn; say('Un attimo…');
    try { const r = await ask('azzera', { id: p.id }); if (mine !== turn) return; until = Date.now() + r.secondi * 1000; code.textContent = `${r.codice.slice(0, 3)} ${r.codice.slice(3)}`; said.textContent = `${p.name}: sul telefono tocca Accedi, scegli il tuo nome e scrivi questo codice al posto del PIN. Poi ne scegli uno nuovo. Vale 10 minuti.`; card.hidden = false; list.hidden = true; say(''); }
    catch { if (mine === turn) say('Non ci sono riuscito: controlla la rete e riprova.'); }
  }
  setInterval(() => { if (!card.hidden && Date.now() > until) { card.hidden = true; list.hidden = false; say('Il codice è scaduto: fanne un altro.'); } }, 1000);
  return async function load() {
    const mine = ++turn; card.hidden = true; list.hidden = false; list.replaceChildren(); say('Un attimo…'); let all; try { all = (await ask('mac')).profili; } catch { if (mine === turn) say('Non riesco a leggere i giocatori: controlla la rete e riprova.'); return; } if (mine !== turn) return;
    list.replaceChildren(...all.map((p) => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'); b.type = 'button'; b.style.setProperty('--c', hue(p.char, p.color).color); b.innerHTML = FACES[p.char] ?? ''; n.textContent = p.name; b.append(n); b.onclick = () => show(p); li.append(b); return li; }));
    say(all.length ? 'Chi ha dimenticato il PIN?' : 'Qui compaiono i giocatori che hanno già giocato su questo Mac con il loro profilo. Per ora non ce n\'è nessuno.');
  };
}
