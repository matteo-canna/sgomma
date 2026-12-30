// Registrarsi e accedere dal telefono. L'HTML nasce qui; i profili stanno sul server (shared/profili.js).
// Profilo: { id, name, char, look, monete, sbloccati }. `look` è quello del garage, colore compreso; `sbloccati` ciò che si è comprato con le monete.
import { cleanLook } from '../garage.js';
import { CHARS, charById } from '../game/characters.js';
import { hue } from '../colori.js';
import { FACES } from '../volti.js';
import { portafoglio, vesti } from '../../shared/monete.js';

const KEY = 'sgomma.profilo', NAME = 12;
// Se il telefono non lascia salvare niente (navigazione privata) si resta dentro finché la pagina è aperta.
let kept = null;
const session = { get() { try { return JSON.parse(localStorage.getItem(KEY)) ?? kept; } catch { return kept; } }, set(v) { kept = v; try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* resta in memoria */ } } };
/** Un profilo può avere un pilota che questa versione del gioco non conosce ancora, o cose che non sono (più) sue: al loro posto quelle di base. */
const tidy = (p) => { const { monete, sbloccati } = portafoglio(p); return { id: String(p.id), name: String(p.name), ...vesti({ sbloccati }, charById(p.char) ? p.char : CHARS[0].id, cleanLook(p.look)), monete, sbloccati, ...(p.formula && { formula:p.formula }) }; };

// ---------------------------------------------------------------- server
class Trouble extends Error { constructor(code, more = {}) { super(words(code, more)); this.code = code; this.more = more; } }
const span = (s) => (s < 60 ? `${s} ${s === 1 ? 'secondo' : 'secondi'}` : ((m) => `${m} ${m === 1 ? 'minuto' : 'minuti'}`)(Math.ceil(s / 60)));
/** Che cosa dire a chi gioca per ogni errore del server. */
function words(code, { restano, secondi } = {}) {
  return {
    nome: 'Questo nome non va bene: usa lettere e numeri, al massimo 12.', nomeDoppio: 'Questo nome è già preso: scegline un altro.',
    pin: 'Il PIN deve avere 4 o 6 cifre.', pinErrato: `PIN sbagliato. ${restano === 1 ? 'Ti resta un tentativo.' : `Ti restano ${restano} tentativi.`}`, attesa: `Troppi tentativi. Riprova tra ${span(secondi ?? 60)}.`,
    assente: 'Questo profilo non c\'è più.', permesso: 'Devi accedere di nuovo con il tuo PIN.', pieno: 'Non c\'è più posto per altri giocatori.', nuovoPin: 'Codice giusto! Ora scegli un PIN nuovo.', limite: 'Il gioco online di oggi è finito: riprova domani.',
    chiuso: 'Non è ancora disponibile.', gia: 'Ce l\'hai già.', poche: 'Non hai abbastanza monete.',
    vecchia: 'L\'app sul Mac è da aggiornare: questa versione non ha i profili.', rete: 'Non riesco a collegarmi. Controlla la rete e riprova.',
  }[code] ?? 'Qualcosa non ha funzionato. Riprova.';
}
async function ask(method, path = '', body, token) {
  let r, data, me = null; try { me = localStorage.getItem('sgomma.pid'); } catch { /* si fa senza */ }
  try {
    r = await fetch(`/profili${path}`, { method, cache: 'no-store', signal: AbortSignal.timeout(8000), headers: { ...(me && { 'x-telefono': me }), ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) }, ...(body && { body: JSON.stringify(body) }) });
    data = await r.json().catch(() => null);
  } catch { throw new Trouble('rete'); }
  if (r.ok && data) return data;
  throw new Trouble(data?.errore ?? (r.status === 404 || r.ok ? 'vecchia' : 'guasto'), data ?? {}); // un server senza profili risponde con una pagina, non con un errore dei nostri
}

/** Chi è già entrato su questo telefono, o null. Senza rete vale l'ultima copia che abbiamo. */
export async function current() {
  const s = session.get(); if (!s?.token) return null;
  try { const profilo = tidy((await ask('GET', '/io', undefined, s.token)).profilo); if (session.get()?.token === s.token) session.set({ ...s, profilo }); return profilo; }
  catch (e) { if (e.code !== 'permesso') return tidy(s.profilo); if (session.get()?.token === s.token) session.set(null); return null; }
}
export async function salvaFormula(id,evento) {
  const s = session.get();
  if (!s?.token || s.profilo.id!==id) throw new Trouble('permesso');
  const {formula} = await ask('PUT','/io/formula',evento,s.token);
  const attuale = session.get();
  if (attuale?.token===s.token) session.set({...attuale,profilo:{...attuale.profilo,formula}});
  return formula;
}
/** Il profilo salvato sul telefono, con le novità arrivate dal server; vale solo se è ancora entrato lo stesso. */
const aggiorna = (s, more) => { const now = session.get(); if (now?.token === s.token) session.set({ ...now, profilo: { ...now.profilo, ...more } }); };
/** Mette nel profilo le monete di una gara: restituisce quante ne ha adesso. */
export async function salvaMonete(id, gara) { const s = session.get(); if (!s?.token || s.profilo.id !== id) throw new Trouble('permesso'); const { monete } = await ask('PUT', '/io/monete', gara, s.token); aggiorna(s, { monete }); return monete; }
/** Compra una cosa con le monete: { monete, sbloccati }. */
export async function compra(tipo, id) { const s = session.get(); if (!s?.token) throw new Trouble('permesso'); const { monete, sbloccati } = await ask('POST', '/io/sblocca', { tipo, id }, s.token); aggiorna(s, { monete, sbloccati }); return { monete, sbloccati }; }
/** Cambia pilota, aspetto e, se c'è, il nome di chi è entrato. Se non riesce lancia un errore il cui `message` si può mostrare. */
export async function save({ char, look, name }) {
  const s = session.get(); if (!s?.token) throw new Trouble('permesso');
  try { const profilo = tidy((await ask('PUT', '/io', { char, look: cleanLook(look), ...(name && { name }) }, s.token)).profilo); session.set({ ...s, profilo }); return profilo; }
  catch (e) { if (e.code === 'permesso') session.set(null); throw e; }
}
/** Esce subito da questo telefono; al server lo si dice, ma non lo si aspetta per forza. */
export async function logout() { const s = session.get(); session.set(null); if (s?.token) await ask('POST', '/esci', undefined, s.token).catch(() => {}); }

// ---------------------------------------------------------------- schermate
/** Una finestra sopra il resto, ma sotto la personalizzazione (z-index 8): per questo non usa showModal, che scavalcherebbe tutto. Segue la tastiera del telefono, che altrimenti coprirebbe il fondo. */
function open(kind, label, html) {
  const box = document.createElement('dialog'), view = window.visualViewport; box.className = `accesso ${kind}`; box.setAttribute('aria-label', label); box.innerHTML = `${kind.includes('wait') ? '' : '<button type="button" class="slab undo">Indietro</button>'}${kind === 'sheet' ? html : `<div class="vetro">${html}</div>`}`; document.body.append(box);
  const fit = () => { box.style.height = view ? `${view.height}px` : ''; box.style.top = view ? `${view.offsetTop}px` : ''; };
  view?.addEventListener('resize', fit); view?.addEventListener('scroll', fit); fit();
  // Sotto non si tocca niente finché è aperta. Indietro, sempre in alto a sinistra, ed Esc fanno la stessa cosa: chi apre la finestra la scrive in `oncancel`.
  const under = [...document.body.children].filter((x) => x !== box && !x.inert); for (const x of under) x.inert = true;
  const back = () => box.dispatchEvent(new Event('cancel', { cancelable: true })), undo = box.querySelector('.undo'); if (undo) undo.onclick = back;
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); back(); } });
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.show();
  return { box, $: (q) => box.querySelector(q), close() { view?.removeEventListener('resize', fit); view?.removeEventListener('scroll', fit); for (const x of under) x.inert = false; box.close(); box.remove(); } };
}
/** La riga sotto i campi: `bad` = è un errore. */
const cue = (k) => { try { document.dispatchEvent(new CustomEvent('ff-cue', { detail: k })); } catch {} };
function tell(note, text, bad = true) { note.textContent = text; note.classList.toggle('bad', bad && !!text); if (bad && text) cue('error'); }
const PIN = (id) => `<div class="pin"><input id="${id}" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off" enterkeyhint="go" aria-describedby="accNote"><span aria-hidden="true">${'<i></i>'.repeat(6)}</span></div>`;
/** Sei caselle sopra un campo vero: le ultime due servono solo a chi vuole un PIN più lungo. */
function pinField(box) {
  const input = box.querySelector('.pin input'), cells = [...box.querySelectorAll('.pin i')]; let prev = 0;
  const draw = (e) => {
    const v = input.value = input.value.replace(/\D/g, '').slice(0, 6);
    if (e?.type === 'input') { if (v.length > prev) cue(`digit${Math.min(5, v.length - 1)}`); else if (v.length < prev) cue('backspace'); }
    prev = v.length;
    cells.forEach((c, i) => { c.textContent = i < v.length ? (input.type === 'text' ? v[i] : '●') : ''; c.classList.toggle('at', document.activeElement === input && i === Math.min(v.length, 5)); c.classList.toggle('more', i > 3 && v.length <= 4); });
  };
  for (const e of ['input', 'focus', 'blur']) input.addEventListener(e, draw); draw();
  return { input, ok: () => /^(?:\d{4}|\d{6})$/.test(input.value), clear() { input.value = ''; prev = 0; draw(); }, show(on) { input.type = on ? 'text' : 'password'; draw(); } };
}
const paint = (el, char, color) => { const c = hue(char, color); el.style.setProperty('--c', c.color); el.style.setProperty('--dark', c.dark); };

/** Il pannello con nome e PIN. `first` = ciò che c'era già scritto; `go(name, pin)` lancia un errore se bisogna restare qui. */
function panel(first, go) {
  return new Promise((done) => {
    const w = open('sheet', 'Registrati', `<form class="vetro" novalidate><h2>Registrati</h2>
      <label for="accName">Come ti chiami?</label><input id="accName" maxlength="${NAME}" autocomplete="nickname" autocapitalize="words" enterkeyhint="next" placeholder="Il tuo nome" aria-describedby="accNote" autofocus>
      <div class="row"><label for="accPin">Scegli un PIN</label><button type="button" class="eye" aria-pressed="false">Mostra</button></div>${PIN('accPin')}
      <p class="hint">4 o 6 cifre. Ricordalo bene: serve per entrare.</p><p id="accNote" role="alert"></p><button class="go">Avanti</button></form>`);
    const name = w.$('#accName'), pin = pinField(w.box), note = w.$('#accNote'), ok = w.$('.go'), eye = w.$('.eye'); let busy = false;
    name.value = first.name ?? ''; pin.input.value = first.pin ?? ''; pin.show(false); if (first.trouble) { tell(note, first.trouble); (first.at === 'pin' ? pin.input : name).focus(); }
    const end = (v) => { w.close(); done(v); }, leave = () => { if (!busy) end(null); };
    w.box.oncancel = (e) => { e.preventDefault(); leave(); }; w.box.onclick = (e) => { if (e.target === w.box) leave(); };
    eye.onclick = () => { const on = eye.getAttribute('aria-pressed') !== 'true'; eye.setAttribute('aria-pressed', on); eye.textContent = on ? 'Nascondi' : 'Mostra'; pin.show(on); };
    name.oninput = () => tell(note, ''); pin.input.addEventListener('input', () => tell(note, ''));
    w.$('form').onsubmit = async (e) => {
      e.preventDefault(); if (busy) return; const n = name.value.trim().replace(/\s+/g, ' ');
      if (!n) { tell(note, 'Scrivi il tuo nome.'); name.focus(); return; } if (!pin.ok()) { tell(note, words('pin')); pin.input.focus(); return; }
      busy = ok.disabled = true; tell(note, 'Un attimo…', false);
      try { await go(n, pin.input.value); end({ name: n, pin: pin.input.value }); } catch (x) { busy = ok.disabled = false; tell(note, x instanceof Trouble ? x.message : words()); name.focus(); }
    };
  });
}
/** « Nicolò », « nicolo » e « NICOLÒ » sono lo stesso nome, come sul server. */
const alike = (n) => n.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, '');

/** La pagina di conferma: non si è ancora dentro. */
function welcome({ name, char, look }) {
  return new Promise((done) => {
    const w = open('page', 'Registrazione completata', '<div class="stage"><span class="face"></span></div><div class="fields"><h2></h2><p>La registrazione è completata. Per entrare usa Accedi, con il tuo nome e il tuo PIN.</p></div><div class="foot"><button type="button" class="go" autofocus>Torna all\'inizio</button></div>');
    cue('login');
    paint(w.box, char, look.color); w.$('.face').innerHTML = FACES[char]; w.$('h2').textContent = `Fatto, ${name}!`; w.box.oncancel = (e) => { e.preventDefault(); w.$('.go').click(); }; w.$('.go').onclick = () => { w.close(); done(true); };
  });
}

let turn = null; // una schermata alla volta: chi tocca due volte non ne apre due
const single = (job) => { if (turn) return turn; turn = job().finally(() => { turn = null; }); return turn; };

/** Registra un profilo nuovo. `customize({ name, char, look })` fa scegliere pilota e aspetto, o restituisce null per tornare indietro. */
export const openRegister = ({ customize }) => single(async () => {
  let draft = {}, style = { char: CHARS[0].id, look: cleanLook(null) }, chosen = false;
  for (;;) {
    const typed = await panel(draft, async (name) => { if ((await ask('GET')).profili.some((p) => alike(p.name) === alike(name))) throw new Trouble('nomeDoppio'); });
    if (!typed) return null; draft = typed;
    // Se è andato storto solo il salvataggio, le scelte fatte restano: non si ricomincia da capo.
    if (!chosen) { const s = await customize({ name: typed.name, ...style }); if (!s) continue; style = { char: charById(s.char) ? s.char : style.char, look: cleanLook(s.look) }; chosen = true; }
    const busy = open('page wait', 'Salvo il profilo', '<p role="status" tabindex="-1" autofocus>Salvo il profilo…</p>'); let made; busy.box.oncancel = (e) => e.preventDefault();
    try { made = (await ask('POST', '', { name: typed.name, pin: typed.pin, ...style })).profilo; }
    catch (e) { draft = { ...typed, trouble: e instanceof Trouble ? e.message : words(), at: e.code === 'pin' ? 'pin' : 'name' }; }
    finally { busy.close(); }
    if (made) { await welcome(tidy(made)); return true; }
  }
});

/** Il PIN di un profilo scelto. Restituisce il profilo, o null per tornare alla lista. */
function pinPage(p) {
  return new Promise((done) => {
    const w = open('page', `Accedi: ${p.name}`, `<div class="stage"><h2></h2><span class="face"></span></div><form class="fields" novalidate><label for="accPin">Il tuo PIN</label>${PIN('accPin')}<p id="accNote" role="alert"></p><button class="go">Entra</button><button type="button" class="lost">PIN dimenticato?</button></form>`);
    paint(w.box, p.char, p.color); w.$('h2').textContent = p.name; w.$('.face').innerHTML = FACES[p.char];
    const pin = pinField(w.box), note = w.$('#accNote'), ok = w.$('.go'), cells = w.$('.pin'), lost = w.$('.lost'); let busy = false, until = 0, clock = null, code = null; // `code` = il codice del Mac, già accettato
    const end = (v) => { clearInterval(clock); w.close(); done(v); }, leave = () => { if (!busy) end(null); };
    const tick = () => { const left = Math.ceil((until - Date.now()) / 1000); ok.disabled = pin.input.disabled = left > 0; if (left > 0) tell(note, words('attesa', { secondi: left })); else { clearInterval(clock); tell(note, 'Puoi riprovare.', false); pin.input.focus(); } };
    lost.onclick = () => { tell(note, 'Sul Mac dove hai già giocato tocca PIN dimenticato, in alto a destra. Scrivi qui il codice che compare.', false); pin.input.focus(); };
    pin.input.addEventListener('input', () => tell(note, '')); w.box.oncancel = (e) => { e.preventDefault(); leave(); };
    w.$('form').onsubmit = async (e) => {
      e.preventDefault(); if (busy || until > Date.now()) return; if (!pin.ok()) { tell(note, words('pin')); pin.input.focus(); return; }
      busy = ok.disabled = true; tell(note, 'Un attimo…', false); const old = session.get()?.token;
      try { const r = await ask('POST', '/entra', code ? { id: p.id, pin: code, nuovo: pin.input.value } : { id: p.id, pin: pin.input.value }), profilo = tidy(r.profilo); session.set({ token: r.token, profilo }); if (old) ask('POST', '/esci', undefined, old).catch(() => {}); end(profilo); }
      catch (x) {
        busy = ok.disabled = false; tell(note, x instanceof Trouble ? x.message : words(), x.code !== 'nuovoPin');
        if (x.code === 'nuovoPin') { code = pin.input.value; w.$('label').textContent = 'Il tuo nuovo PIN'; ok.textContent = 'Salva ed entra'; lost.hidden = true; pin.clear(); pin.input.focus(); return; }
        if (code && ['pinErrato', 'attesa'].includes(x.code)) { code = null; w.$('label').textContent = 'Il tuo PIN'; ok.textContent = 'Entra'; lost.hidden = false; tell(note, 'Il codice è scaduto: fanne un altro dal Mac.'); pin.clear(); return; }
        if (!['pinErrato', 'attesa'].includes(x.code)) return;
        pin.clear(); cells.classList.remove('wrong'); void cells.offsetWidth; cells.classList.add('wrong'); if (x.code === 'attesa') { until = Date.now() + x.more.secondi * 1000; clearInterval(clock); clock = setInterval(tick, 500); tick(); } else pin.input.focus();
      }
    };
    pin.input.focus();
  });
}

/** La lista dei giocatori: restituisce quello toccato, o null. */
function listPage() {
  return new Promise((done) => {
    const w = open('page list', 'Accedi', `<h2 tabindex="-1" autofocus>Chi sei?</h2><input id="accFind" type="search" placeholder="Cerca il tuo nome" aria-label="Cerca il tuo nome" autocomplete="off" hidden><p id="accNote" role="status">Un attimo…</p><ul></ul><div class="foot" hidden><button type="button" class="slab">Riprova</button></div>`);
    const list = w.$('ul'), note = w.$('#accNote'), find = w.$('#accFind'), again = w.$('.foot'), end = (v) => { w.close(); done(v); };
    w.box.oncancel = (e) => { e.preventDefault(); end(null); };
    find.oninput = () => { let n = 0; for (const li of list.children) { li.hidden = !li.dataset.k.includes(alike(find.value)); n += !li.hidden; } tell(note, n ? '' : 'Nessun giocatore con questo nome.', false); };
    async function load() {
      again.hidden = true; tell(note, 'Un attimo…', false); let all; try { all = (await ask('GET')).profili; } catch (e) { tell(note, e.message); again.hidden = false; return; }
      list.replaceChildren(...all.map((p) => { const char = charById(p.char) ? p.char : CHARS[0].id, li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'); b.type = 'button'; b.innerHTML = `<span>${FACES[char]}</span>`; n.textContent = p.name; b.append(n); paint(b, char, p.color); b.onclick = () => end({ ...p, char }); li.dataset.k = alike(p.name); li.append(b); return li; }));
      find.hidden = all.length < 9; tell(note, all.length ? '' : 'Non c\'è ancora nessuno. Torna indietro e tocca Registrati.', false);
    }
    again.firstChild.onclick = load; load();
  });
}

/** Fa scegliere il proprio profilo e chiede il PIN. */
export const openLogin = () => single(async () => { for (;;) { const p = await listPage(); if (!p) return null; const me = await pinPage(p); if (me) return me; } });
