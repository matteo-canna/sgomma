import { OPEN } from '../game/tribuna.js';
import { domanda } from '../game/uscita.js';
import { finestraPing } from '../guida-rete.js';
import { installazione } from './installazione.js';
import { fonts } from '../caratteri.js';
import '../bandiera.css';
import './telefono.css';
import './pulsanti.css';
import { drawing } from '../tracciati.js';
import { ITEMS } from '../art.js';
import { FACES } from '../volti.js';
import waiting from '../contenuti/attesa.json' with { type: 'json' };
import { cleanLook } from '../garage.js';
import { MODES, TEAMS } from '../game/modes.js';
import season from '../contenuti/campionato.json' with { type: 'json' };
import { makeFetch } from './filmato.js';
import { twinRoom } from '../doppia.js';
import { howLong, warning, watchQuota } from '../limite.js';
import { lines } from '../contenuti/index.js';
import { CHARS, charById } from '../game/characters.js';
import { TRACKS, trackById } from '../game/tracks.js';
import { directPad, localPeers, useServers } from '../direct.js';
import { banco } from './banco.js';
import { passo, makeChooser, makeDelay, makeRoute } from './invio.js';
import { img } from '../img.js';
import { COLORS, hue, teamOf } from '../colori.js';
import { MAX_ZOOM, cleanCode, isCode, readQr, scan } from './stanza.js';
import { connect } from '../net.js';
import { CARDS, KEEP_AS, addToAlbum, cardArt, licence, loadAlbum, LICENCES, progress } from './album.js';
import { drawCard } from './card.js';
import { makeSpin } from './giostra.js';
import { findAccounts, makeEntrance } from './ingresso.js';
import { cover, customize, leaveDress, refreshDress, shutDress, tidy } from './profilo.js';
import { FAMILIES, PLANETS, familyOf, isSoon, planetById } from '../game/pianeti.js';
import { libretto, garageGP } from './formula.js';
import { borsa } from './borsa.js';
import { MONETA } from '../moneta.js';
import { TETTO, premio } from '../../shared/monete.js';
import { gommeSeg, makeMatch } from './partita.js';
import { makeInvio, openClassifica, sfide } from './classifica.js';
import { GIRI } from '../game/weekend.js';
import { wave } from './sventola.js';
import { makeShow } from './plancia.js';
import { makeVoice, uiCue } from './voce.js';
import { pose } from './posa.js';
import { FEEL, feel, makeLead, makeTilt } from './steer.js';
import { mountTitle } from '../titolo.js';
fonts();
mountTitle(document.querySelector('#door h1'), 'mid');
mountTitle(document.querySelector('#pick h1'), 'mini');

const $ = (id) => document.getElementById(id);
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
let code = cleanCode(new URLSearchParams(location.search).get('r') ?? '');

let pid = store('sgomma.pid');
if (!pid) { pid = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); store('sgomma.pid', pid); }
let accounts = null, entrance = null, me = null; // profili: il modulo, le schermate d'ingresso, chi è entrato
let char = store('sgomma.char'), entered = false, sheet = null, hostOn = false, st = null, link = null, atStart = false; // `atStart`: chi comanda il GP ha scelto le piste ed è all'ultima pagina, quella dei computer e del via
if (!charById(char)) char = null;
$('name').value = store('sgomma.name') ?? '';

let tab = null, uncover = null; // la finestra aperta dalle icone in alto: 'profile', 'prefs' o nessuna
function show(id) { sheet = id === 'cups' ? id : null; for (const s of ['door', 'join', 'wait', 'cups', 'drive', 'stop', 'match']) $(s).hidden = s !== id; $('undo').hidden = !BACK[id] || (id === 'door' && !accounts); for (const [k, m] of Object.entries(entrance?.screens ?? {})) m.hidden = k !== id; sky(id); if (id !== 'drive') { release(); closeTune(); } $('uscita').hidden = true; $('cima').hidden = !EVERYWHERE.has(id) || !(accounts ? me : link); if ($('cima').hidden && tab) { leaveDress(); turnTab(null); } }
/** Le pagine con le due icone in alto a destra: tutte, da quando si sa chi gioca, tranne mentre si guida. */
const EVERYWHERE = new Set(['home', 'door', 'match', 'wait', 'cups']);

/** Il tasto Indietro è uno solo, uguale e nello stesso punto in ogni pagina: qui c'è dove porta. Manca solo nella prima pagina e mentre si guida. */
const BACK = {
  home: () => { entrance.note(''); show('start0'); }, door: () => home(), join: () => exit(HELP), stop: () => exit(HELP), cups: () => { show('wait'); render(); },
  match: () => { if (match.near()) match.away(); else if (match.back()) return; else if (st.cap && st.step !== 'ingresso') goBack({ pronti: 'pianeti', pianeti: 'scelta' }[st.step] ?? 'ingresso'); else exit(); },
  // Dalla sala chi comanda torna a che cosa si gioca (o alle piste del GP). Gli altri, e chi è a metà di un GP, escono dalla partita: per rientrare basta il codice.
  wait: () => { if (atStart) { atStart = false; match.rewind(planetById(st.gp.p)); render(); } else if (st?.you && st.cap && (st.phase === 'lobby' || st.phase === 'end') && !(st.cup && !st.cup.done)) { playing = false; goBack('scelta'); } else if (st?.you && st.cap && (st.phase === 'race' || st.phase === 'count')) chiediUscita(); else exit(); },
};
const goBack = (k) => link.send({ t: 'step', k });
$('undo').onclick = () => { buzz(10); if (!$('scan').hidden) stopScan(); else Object.entries(BACK).find(([id]) => (entrance?.screens[id] ?? $(id))?.hidden === false)?.[1](); };
/** Esce dalla partita senza ricaricare la pagina e torna al codice. */
function exit(note = accounts ? `Sei uscito dalla partita ${spaced(code)}.` : HELP) {
  lock?.release().catch(()=>{}); const left = code; link?.send({ t: 'away' }); link?.close(); direct.stop(); link = st = null; entered = hostOn = offline = atStart = false; code = ''; was = null; match.shut(); history.replaceState(null, '', location.pathname); $('room').value = '';
  door(note); if (isCode(left)) { $('rientra').hidden = false; $('rientra').onclick = () => { buzz(10); enter(left); }; }
}

// ---- Lo spazio dietro alle schermate: lo stesso pianeta del Mac. Si scarica dopo, così la prima schermata compare subito.
let cosmo = null, scene = '';
let spots = () => ({}), entitle = () => {}; const wideView = () => innerWidth > innerHeight;
const horizon = (up) => () => (wideView() ? { x: innerWidth * 0.26, y: innerHeight * (up < -0.2 ? 2.6 : 1.62 - up), r: innerHeight * 0.95 } : { x: innerWidth / 2, y: innerHeight * (1.36 - up), r: innerHeight * 0.6 });
/** Il pianeta sotto alle ruote: la cima, a `top` dall'alto, si vede sempre, qualunque sia la forma dello schermo. `x` e `r` in larghezze. */
const ground = (top, r = 1.12, x = 0.52) => () => (wideView() ? horizon(0.24)() : { x: innerWidth * x, y: innerHeight * top + innerWidth * r, r: innerWidth * r });
/** Il pianeta in testa alla pagina, dietro al titolo e al vetro. */
const above = () => (wideView() ? { x: innerWidth * 0.24, y: innerHeight * 0.5, r: innerHeight * 0.36 } : { x: innerWidth * 0.52, y: 96 + innerWidth * 0.94, r: innerWidth });
const SKY = { start0: ground(0.36), home: ground(0.33, 1.5, 0.3), door: ground(0.7, 1.6, 0.34), join: horizon(-0.65), wait: horizon(-0.65), cups: horizon(-0.65), stop: horizon(0.1), attesa: ground(0.74, 1.6, 0.34), ingresso: ground(0.74, 1.6, 0.34), scelta: ground(0.8, 1.9, 0.3), sala: above, auto: horizon(-0.65), pronti: above, pianeti: () => { const more = spots('#match .planets button'); return { ...(more[PLANETS[0].id] ?? horizon(0)()), more }; }, };
/** La schermata che si vede decide dove sta il pianeta. Dalla scelta ai pianeti quello in basso prima si allarga e riempie lo schermo (`via`), poi si torna indietro e si vedono tutti. In gara si spegne; la home ha la stessa vista della prima schermata. */
function sky(id = scene) {
  const s = id === 'match' ? (st?.step === 'scelta' && !st.cap ? 'attesa' : match.view().at) : id === 'wait' && $('wait').matches('.sala') ? 'sala' : id, was = scene; scene = id; if (!cosmo) return; if (id === 'drive') { cosmo.awake(false); return; }
  const key = SKY[s] ? s : 'wait'; if (key === 'pianeti') entitle(cosmo, 'GP'); const { planet: close } = match.view(), planet = key === 'pronti' ? close : key === 'sala' && st?.gp ? st.gp.p : null, tag = [key, planet].filter(Boolean).join(' '); if (tag === sky.at && cosmo.on) return; const first = !cosmo.on && was !== 'drive', opens = key === 'pianeti' && /^(scelta|attesa)/.test(sky.at); sky.at = tag; cosmo.win.dataset.at = key; cosmo.awake(true); cosmo.look(null); cosmo.go(SKY[key], { id: planet ?? PLANETS[0].id, snap: first, time: key === 'pronti' ? 1.4 : 1.15, spin: key === 'pianeti', speed: key === 'pianeti' ? 26 : 4, via: opens ? () => ({ x: innerWidth / 2, y: innerHeight / 2, r: Math.hypot(innerWidth, innerHeight) / 2 }) : null, mini: key === 'scelta' ? () => document.querySelector('#match .gp canvas') : null, stars: { start0: 0.7, home: 0.7, pianeti: 0.6, pronti: 0.6, attesa: 0.6, scelta: 0.6, sala: 0.6, door: 0.6, auto: 0 }[key] ?? 0.1 });
}
setTimeout(() => import('../cosmo.js').then((m) => { ({ spots, entitle } = m); cosmo = m.makeCosmo(document.body, { map: 1024, most: 2, fine: false, rest: () => tab === 'prefs' || $('dress')?.hidden === false }); sky(scene); }).catch(() => {}), 60); // senza grafica 3D restano le scritte su fondo scuro
function fail(title, text, retry = true) { $('stopTitle').textContent = title; $('stopText').textContent = text; $('retry').hidden = !retry; show('stop'); }

/** Tutto il telefono prende il colore di chi guida, barra di sistema compresa. */
let tinted = '';
function tint(c) { if (tinted === c.color) return; tinted = c.color; const r = document.documentElement.style; r.setProperty('--c', c.color); r.setProperty('--dark', c.dark); }
/** Il pilota con i colori che ha adesso: li assegna il gioco, così due persone non hanno mai lo stesso. */
const dyed = (id) => { const c = charById(id), h = hue(id, st?.tones?.[id]); return { ...c, color: h.color, dark: h.dark }; };
/** La pedana: il kart sul colore del pilota, con la stessa targhetta che ha sotto sullo schermo del Mac. */
function dressStage(box, c, name, note) {
  if ((box.id === 'pick') !== entered) tint(c); // comanda la pedana che si vede
  const key = c.id + c.color + name + note; if (box.dataset.k === key) return; box.dataset.k = key; box.style.setProperty('--c', c.color); box.style.setProperty('--dark', c.dark);
  const kart = box.querySelector('.kart'); if (box.dataset.c !== c.id) { box.dataset.c = c.id; kart.classList.remove('hop'); void kart.offsetWidth; kart.classList.add('hop'); }
  const n = CHARS.findIndex((x) => x.id === c.id) + 1, tag = box.querySelector('.tag'); box.querySelector('.num').textContent = n; const tone = box.id === 'me' ? st?.tones?.[c.id] : null; if (teamOf(tone)) pose(kart, c.id, { ...look, color: tone }); else { delete kart.dataset.chi; kart.classList.remove('serie', 'qui', 'gia'); kart.src = img(`pilota-${c.id}`); }
  tag.querySelector('i').textContent = n; tag.querySelector('b').textContent = name; tag.querySelector('small').textContent = note;
}

// ---- Scelta di nome e personaggio
for (const c of CHARS) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.id = c.id; b.style.setProperty('--c', c.color);
  b.innerHTML = `${FACES[c.id]}<span>${c.name}</span>`;
  b.onclick = () => { char = c.id; paintChars(); buzz(10); };
  $('chars').append(b);
}
// Sulla pedana si cambia pilota anche scorrendo col dito.
{ let x0 = null; $('pick').addEventListener('pointerdown', (e) => { x0 = e.clientX; $('pick').setPointerCapture?.(e.pointerId); }); $('pick').addEventListener('pointercancel', () => { x0 = null; });
  $('pick').addEventListener('pointerup', (e) => { const d = x0 === null ? 0 : e.clientX - x0; x0 = null; if (Math.abs(d) < 36) return; const open = CHARS.filter((c) => !(st?.taken ?? []).includes(c.id) || c.id === char), i = open.findIndex((c) => c.id === $('pick').dataset.c); if (open.length) { char = open[(i + (d < 0 ? 1 : -1) + open.length) % open.length].id; paintChars(); buzz(10); } }); }
for (const t of TRACKS) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.id = t.id; b.innerHTML = `${drawing(t.id)}<span>${t.name}</span>`;
  b.onclick = () => { link.send({ t: 'track', k: t.id }); buzz(15); };
  $('tracks').append(b);
}
function paintChars() {
  const taken = new Set(st?.taken ?? []);
  if (st?.you) taken.delete(st.you.char);
  if (taken.has(char) && !me) char = null; // chi ha un profilo tiene il suo: se ora ce l'ha un altro, il gioco gliene presta uno per questa partita
  // Sulla pedana c'è sempre qualcuno: chi hai scelto, o il primo libero.
  const c = charById(char ?? CHARS.find((x) => !taken.has(x.id))?.id) ?? CHARS[0]; dressStage($('pick'), c, c.name, c.trait);
  for (const b of $('chars').children) { b.disabled = taken.has(b.dataset.id); b.setAttribute('aria-pressed', b.dataset.id === char); }
}
// Aiuti facoltativi, ricordati dal telefono: comodi per i più piccoli.
const aid = { gas: true, steer: store('sgomma.guida') === '1', hand: true, line: store('sgomma.linea') === '1', brake: store('sgomma.freno') !== '0' }; // il kart accelera sempre da solo e si derapa tenendo premuto
// Il kart decorato resta su questo telefono.
let look = cleanLook((() => { try { return JSON.parse(store('sgomma.garage')); } catch { return null; } })());
let spettatore = false;
let seq = 0, uses = 0, horns = 0;
/** La classifica dei giri: i miei migliori partono da qui, e da qui si sceglie chi sfidare. */
const soloId = (all) => Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.id])), invia = makeInvio((r) => { giroMio = r; link?.send({ t: 'giro', ...r }); if (st) render(); }); let giroMio = null;
const giriMigliori = (at) => { buzz(10); openClassifica({ at, me, pick: (all) => { buzz(15); link?.send({ t: 'sfide', l: soloId(all) }); } }); };
const libro=libretto(store,()=>accounts);
const soldi = borsa(store, () => accounts);
const hello = () => { link.send({ t: 'hello', attesa: true, spettatore, formula:libro.leggi().config, name: store('sgomma.name') || $('name').value, char, u: uses, h: horns, aid, look, prof: me?.id ?? null, sfide: soloId(sfide()) }); if (!spettatore && !direct.alive()) direct.start(); };
const lan = new URLSearchParams(location.search).has('lan') || location.protocol === 'http:' && location.hostname !== 'localhost';
localPeers(lan);
const direct = directPad((m) => link.send({ t: 'rtc', ...m }), (d) => { if (d.t === 'pong') showMs(d.n, near); else if (d.t === 'fx') signal(d); else if (d.t === 'ers') cell(d); else if (d.t === 'tempo') record(d); else if (d.t === 'clip' && reel?.id === d.id) reel.job.take(d.i, d.b); });
const near = makeDelay(), far = makeDelay();
const chooser = makeChooser(near, far, lan, () => !!link?.fine()), preferSocket = () => chooser.socket();
const route = makeRoute(direct, { send:o=>link.send(o), busy:()=>link.busy() }, () => near.ms, lan, preferSocket);
const pathDelay = () => direct.alive() && near.fresh && !preferSocket() ? near : far;
const delay = () => pathDelay().ms;
const probes=finestraPing();
let provaFino=0, calibrazione=0;
let ultimoTick=performance.now(), pausaFino=0;
setInterval(()=>{
  const t=performance.now();
  if (!document.hidden && t-ultimoTick>500) pausaFino=t+4000;
  ultimoTick=t;
},250);
function ping() {
  const path = pathDelay();
  const n=performance.now();
  probes.send(n);
  if (!path.fresh) return {t:'ping', n};
  return { t:'ping', n, ...probes.report(n), telefono:Math.round(attesa), pausa:n<pausaFino, ms:Math.round(path.ms), jitter:Math.round(path.jitter), diretta:path===near };
}
let msAt = 0, badFor = { k: '', at: 0 }, road = null, roadAt = 0;
function showMs(n, way) {
  const t = performance.now(); probes.receive(n,t); way.add(t - n);
  if (t < provaFino && way===pathDelay()) calibrazione=Math.min(90, way.ms/2 + way.jitter/4); if (t - msAt < 900) return; msAt = t; const ms = delay(), straight = pathDelay() === near;
  const now = ms < 110 ? '' : ms < 220 ? 'mid' : 'slow'; if (now !== badFor.k) badFor = { k: now, at: t }; if (!now || t - badFor.at > 1500) $('dot').className = now; // un singhiozzo non fa comparire l'avviso
  const path = lan ? (straight ? 'WebRTC locale' : 'Rete locale') : !straight ? 'Ponte online' : road === 'internet' ? 'Diretto via Internet' : 'Diretto';
  const value = Math.max(1, Math.round(ms)) + ' ms';
  $('wire').querySelector('small').textContent = path + ' · ' + value + ' andata e ritorno';
  $('pingMs').textContent = value;
  if (straight && t - roadAt > 3000) { roadAt = t; direct.way().then((w) => { road = w; }); }
}
$('form').onsubmit = (e) => {
  e.preventDefault();
  const name = $('name').value.trim();
  if (!name) return;
  char ??= CHARS.find((c) => !(st?.taken ?? []).includes(c.id))?.id ?? CHARS[0].id;
  store('sgomma.name', name); store('sgomma.char', char);
  $('name').blur(); entered = true; if (tilting) askTilt(); hello(); keepAwake(); render();
};
$('change').onclick = () => { entered = false; render(); };
$('start').onclick = () => { link.send({ t: 'start' }); keepAwake(); };
$('cup').onclick = () => show('cups');
const SHORT = { gara: 'Gara', coppie: 'Coppie', corona: 'Corona', stelle: 'Stelle', pazza: 'Pazza', patata: 'Patata' };
$('cupList').replaceChildren(...[null, ...waiting.tornei].map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `${t ? `<span>${t.gare.map((g) => `<i style="background-image:url(${img(g.pista)})">${SHORT[g.modo]}</i>`).join('')}</span>` : ''}<b></b><small></small>`; b.querySelector('b').textContent = t?.nome ?? 'Torneo libero'; b.lastChild.textContent = t ? t.descrizione : '4 gare nella modalità scelta, sulle piste che votate voi.'; b.onclick = () => { link.send({ t: 'start', cup: true, plan: i - 1 }); keepAwake(); show('wait'); }; return b; }));
$('modes').replaceChildren(...Object.entries(MODES).filter(([id]) => !isSoon(id)).map(([id, m]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.innerHTML = `<span>${m.name}</span>`; b.onclick = () => { link.send({ t: 'mode', k: id }); buzz(15); }; return b; }));
$('caos').replaceChildren(...['calmo', 'normale', 'scatenato'].map((name, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name[0].toUpperCase() + name.slice(1); b.dataset.k = name; b.onclick = () => { link.send({ t: 'caos', k }); buzz(15); }; return b; }));
for (const b of $('bots').querySelectorAll('button')) b.onclick = () => { link.send({ t: 'bots', k: st.bots.n + Number(b.dataset.d) }); buzz(15); };
for (const [id, list] of [['regole', [[1, 'Sì'], [0, 'No']]], ['giri', GIRI.map((n) => [n, n])], ['quali', [[1, 'Sì'], [0, 'No']]], ['sicura', [[1, 'Sì'], [0, 'No']]]]) $(id).replaceChildren(...list.map(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.k = k; b.onclick = () => { link.send({ t: id, k: id === 'giri' ? k : !!k }); buzz(15); }; return b; }));
$('level').replaceChildren(...['facile', 'normale', 'tosto'].map((name, k) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `${FACES[['mucca', 'orso', 'squalo'][k]]}<span>${name[0].toUpperCase() + name.slice(1)}</span>`; b.dataset.k = name; b.onclick = () => { link.send({ t: 'level', k }); buzz(15); }; return b; }));
$('skip').onclick = () => { link.send({ t: 'skip' }); buzz(15); };
$('prizes').onclick = () => { link.send({ t: 'prizes' }); buzz(15); }; $('racconto').onclick = () => { link.send({ t: 'racconto' }); buzz(15); }; $('giriOpen').onclick = () => giriMigliori(st?.sum?.p);
$('card').onclick = () => drawCard(st, cosmo?.print);
const LEVEL = (n) => LICENCES.findIndex((l) => l.nome === n) + 1;
const spin = makeSpin($('spin'), $('me')); // il kart dei risultati, col colore con cui si è corso
/** La sala riparte dall'alto. */
function fresh() { $('body').scrollTop = 0; $('body').classList.remove('in'); void $('body').offsetWidth; $('body').classList.add('in'); }
/** Dice con una sfumatura che più sotto c'è altro. */
for (const el of [$('body'), $('options')]) { const f = () => el.classList.toggle('altro', el.scrollHeight - el.scrollTop - el.clientHeight > 12); el.addEventListener('scroll', f, { passive: true }); new ResizeObserver(f).observe(el); new MutationObserver(f).observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); }
let playing = false;
$('now').onclick = () => { playing = !playing; buzz(10); render(); };
fresh();
$('school').onclick = () => { link.send({ t: 'school' }); keepAwake(); };
// Album: si riempie da solo a fine gara.
const album = loadAlbum(store(KEEP_AS)); let found = [];
function collect() {
  if (!st?.sum) { if (st?.phase !== 'end') found = []; return; }
  const fresh = addToAlbum(album, st.sum); if (!fresh) return;
  store(KEEP_AS, JSON.stringify(album)); found = fresh; if (fresh.length) { voice.play('crown'); buzz([40, 40, 40, 40, 160]); }
}
/** Il mio posto nel Campionato, con i titoli già vinti. */
function paintSeason() {
  const c = st?.camp; $('season').hidden = !c; if (!c) return; $('season').querySelector('img').src = img('coppa-campione'); $('season').querySelector('b').textContent = `${c.pos}º su ${c.of}, ${c.pts} punti`;
  $('season').querySelector('span').textContent = c.titles.length ? `Titoli: ${season.titoli.filter((t) => c.titles.includes(t.id)).map((t) => t.nome).join(', ')}` : `${c.wins} ${c.wins === 1 ? 'vittoria' : 'vittorie'}. Il primo titolo ti aspetta.`;
}
// Il video dell'arrivo: si scarica dal Mac solo se lo si chiede, poi un tocco lo manda agli amici.
let reel = null; // { id, job, part, file }
function paintClip() {
  const c = st?.clip, b = $('clip'); b.hidden = !c || !st.you; if (!c) { reel?.job?.stop(); reel = null; return; } if (reel && reel.id !== c.id) { reel.job?.stop(); reel = null; }
  b.textContent = !reel ? 'Video dell\'arrivo' : reel.file ? 'Manda il video' : `Scarico il video… ${Math.round(reel.part * 100)}%`; b.classList.toggle('ready', !!reel?.file);
}
$('clip').onclick = async () => {
  const c = st?.clip; if (!c) return; buzz(15);
  if (!reel) { const mine = reel = { id: c.id, part: 0, file: null }; mine.job = makeFetch(c, (want) => { const m = { t: 'clip', id: c.id, want }; if (!direct.alive() || !direct.send(m)) link.send(m); }, (p) => { mine.part = p; if (reel === mine) paintClip(); }); paintClip(); const blob = await mine.job.done; if (blob && reel === mine) { mine.file = new File([blob], `sgomma-arrivo.${c.type.includes('mp4') ? 'mp4' : 'webm'}`, { type: c.type }); buzz([30, 30, 60]); paintClip(); } return; }
  if (!reel.file) return; if (navigator.canShare?.({ files: [reel.file] })) { try { await navigator.share({ files: [reel.file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(reel.file); a.download = reel.file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
};
function paintAlbum() {
  paintSeason();
  const l = licence(album), games = album.tot.gare ?? 0, c = charById(st?.you?.char ?? char) ?? CHARS[0]; $('passFace').innerHTML = FACES[c.id]; $('passName').textContent = `Patente di ${st?.you?.name ?? $('name').value}, livello ${LEVEL(l.nome)}`;
  $('licence').textContent = l.nome; $('pass').querySelector('u').style.width = `${l.next ? (games / (games + l.next.left)) * 100 : 100}%`;
  $('licenceNext').textContent = l.next ? `${l.next.left === 1 ? 'Manca una gara' : `Mancano ${l.next.left} gare`} a «${l.next.nome}».` : 'Hai la patente più alta che c\'è!';
  const deck = CARDS.filter((c) => OPEN || c.misura !== 'voti' || album.got.includes(c.id)); // finché non si vota, le figurine dei voti si vedono solo se le hai già
  $('tally').querySelector('b').textContent = `${deck.filter((c) => album.got.includes(c.id)).length} figurine su ${deck.length}`;
  const near = (c) => (album.got.includes(c.id) ? 2 : progress(album, c) / c.quanto);
  $('cards').replaceChildren(...[...deck].sort((a, b) => near(b) - near(a)).map((c) => { const d = document.createElement('div'), n = progress(album, c), got = album.got.includes(c.id); d.className = `${c.rarita}${got ? ' got' : ''}`; d.innerHTML = `${cardArt(c)}<b></b><small></small><i><u style="width:${(n / c.quanto) * 100}%"></u></i>`; d.children[1].textContent = c.nome; d.children[2].textContent = got ? c.testo : `${c.testo} ${n}/${c.quanto}`; return d; }));
}
$('mix').onclick = () => { link.send({ t: 'mix' }); buzz(15); };
for (const b of $('squads').querySelectorAll('button')) b.onclick = () => { link.send({ t: 'side', k: Number(b.dataset.t) }); buzz(15); };
for (const [id, key, slot] of [['assist', 'steer', 'sgomma.guida'], ['lineOn', 'line', 'sgomma.linea'], ['brakeOn', 'brake', 'sgomma.freno']]) $(id).onclick = () => { aid[key] = !aid[key]; store(slot, aid[key] ? '1' : '0'); link?.send({ t: 'aid', aid }); buzz(15); again(); };
wave(); const voice = makeVoice(store('sgomma.voce') !== '0'); addEventListener('pointerdown', () => voice.wake(), { passive: true });
// Suoni UI intelligenti: conferma, annulla, switch ON/OFF, errore su tasti disabilitati, logo turbo e feedback personalizzati.
document.addEventListener('pointerdown', (e) => { const b = e.target.closest?.('button:disabled'); if (b) { voice.wake(); voice.play('error'); } }, true);
let pressedAt = 0; document.addEventListener('click', () => { pressedAt = performance.now(); }, true);
document.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b && b !== $('item') && b !== $('horn') && b !== $('boost') && voice.since < pressedAt) voice.play(uiCue(b)); });
document.addEventListener('ff-rev', () => { voice.wake(); voice.play('logo'); });
document.addEventListener('ff-cue', (e) => { voice.wake(); voice.play(e.detail); });
$('voice').onclick = () => { voice.on = !voice.on; store('sgomma.voce', voice.on ? '1' : '0'); voice.wake(); if (voice.on) setTimeout(() => voice.play('on'), 60); buzz(15); again(); };
$('retry').onclick = () => location.reload();

// ---- Stato mandato dal gioco
let was = null;
/** La Tribuna: tre eventi da votare mentre si guarda la gara. */
let standAt = 0;
/** Chi aspetta segue la gara: i musi si scavalcano quando cambia la classifica. */
let seguito;
function paintLive() {
  const tv=$('telecronaca'), row=st?.live?.find(o=>o[0]===seguito) ?? st?.live?.[0];
  tv.hidden=!row || row.length<5;
  if (!tv.hidden) tv.textContent=row[2]+' · Giro '+row[4]+' · '+row[5]+' km/h · Gomme '+row[6]+'%';
  const l = st?.live, box = $('live'); box.hidden = !l; if (!l) { box.replaceChildren(); return; }
  if (box.children.length !== l.length) box.replaceChildren(...l.map(([slot, c]) => { const li = document.createElement('li'); li.dataset.slot = slot;
    if (l[0].length>4) {
      li.tabIndex=0; li.setAttribute('role','button'); li.title='Segui il pilota';
      li.onclick=()=>{seguito=slot;paintLive();}; li.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')li.click();};
    } li.style.setProperty('--c', dyed(c).color); li.innerHTML = `<b></b>${FACES[c]}<span></span><i></i>`; return li; }));
  l.forEach(([slot, , name, done], i) => { const li = box.querySelector(`[data-slot="${slot}"]`); if (l[0].length>4 && li) li.setAttribute('aria-pressed',String(row[0]===slot));
    if (!li || li.dataset.k === `${i}${done}`) return; if (li.dataset.k && Number(li.dataset.k[0]) > i) { li.classList.remove('up'); void li.offsetWidth; li.classList.add('up'); } li.dataset.k = `${i}${done}`; li.style.transform = `translateY(${i * 54}px)`; li.children[0].textContent = `${i + 1}º`; li.querySelector('span').textContent = name; li.lastChild.textContent = done ? 'Arrivo!' : ''; });
}
function paintStand() {
  const s = st?.stand, box = $('stand'); box.hidden = !s; if (!s) { standAt = 0; return; }
  box.querySelector('h3').textContent = s.c ? `Tribuna: vota! ${s.left}` : 'Tribuna: fra poco si vota'; const list = box.lastElementChild, key = s.c ? s.c.map((c) => c.n + c.who).join() : '';
  if (list.dataset.k !== key) { list.dataset.k = key; list.replaceChildren(...(s.c ?? []).map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = c.k; b.innerHTML = '<b></b><small></small>'; b.firstChild.textContent = c.n; b.lastChild.textContent = `${{ regalo: 'Regalo per', dispetto: 'Dispetto a', tutti: 'Vale' }[c.k]} ${c.who}`; b.onclick = () => { link.send({ t: 'stand', k: i }); buzz(15); }; return b; })); if (s.c) { buzz([30, 40, 30]); if (!standAt) box.scrollIntoView({ block: 'nearest' }); standAt = 1; } }
  [...list.children].forEach((b, i) => b.setAttribute('aria-pressed', s.mine === i));
}
function paintAids() { $('assist').setAttribute('aria-checked', aid.steer); $('lineOn').setAttribute('aria-checked', aid.line); $('brakeOn').setAttribute('aria-checked', aid.brake); $('voice').setAttribute('aria-checked', voice.on); }
/** Le impostazioni si cambiano anche dalla home, senza una partita aperta. */
const again = () => { if (link) render(); else { paintAids(); paintCtl(); } };
function render() {
  if (tab === 'prefs') { paintAids(); paintCtl(); }
  paintChars(); paintStand(); paintLive(); refreshDress();
  if (!hostOn && st) { $('net').textContent = 'Il gioco sul Mac non risponde. Aspetto…'; $('net').hidden = false; }
  if (!entered) return accounts ? undefined : show('join');
  if (!st?.you) {
    const c = charById(char) ?? CHARS[0]; dressStage($('me'), c, $('name').value, c.name);
    if (st?.spettatore) { wait('Tribuna', st.live ? 'Segui la classifica in diretta.' : 'La gara non è ancora partita. Per correre anche tu tocca Indietro, poi Multiplayer.'); return; }
    if (st?.full) { wait(st.turn === 'in' ? 'Tocca a te!' : 'Sei in attesa', st.turn === 'in' ? 'Entri alla prossima gara: preparati.' : st.cup && !st.cup.done ? `È in corso un ${st.cup.gp ? 'GP' : 'torneo'}: entri appena finisce.` : st.ahead ? `Ne hai ${st.ahead} davanti. Poi tocca a te.` : 'Si corre in 16: entri dopo questa gara.'); } else wait('Entro in partita…', '');
    return;
  }
  const { you, phase } = st, c = dyed(you.char);
  { const go = !!st.dive && (phase === 'lobby' || phase === 'end'), id = st.next?.k ?? st.gp?.l?.[0], name = go && id ? trackById(id)?.name : null; $('arrivo').hidden = !go; if (go) { $('arrivo').firstChild.textContent = name ?? 'Si parte!'; $('arrivo').lastChild.textContent = 'Il Mac prepara la pista. Gira il telefono in orizzontale.'; } }
  if (phase === 'lobby' && st.dive && (atStart || !$('match').hidden) && cosmo?.on && sky.at !== 'tuffo') { sky.at = 'tuffo'; document.body.classList.add('dive'); cosmo.go(() => ({ x: innerWidth / 2, y: innerHeight / 2, r: Math.max(innerWidth, innerHeight) * 2 }), { dive: true, time: 1.25 }); }
  if (phase !== 'lobby' || !st.dive) document.body.classList.remove('dive'); else if (sky.at === 'tuffo') return;
  document.documentElement.style.setProperty('--me', c.color); stage.style.setProperty('--deep', c.dark);
  if (sheet && (phase === 'lobby' || phase === 'end')) return; // sta scegliendo il torneo
  if ((pure !== !!st.pure || moto !== !!st.moto) && (phase === 'count' || phase === 'race')) { pure = !!st.pure; moto = !!st.moto; stage.classList.toggle('pure', pure); stage.classList.toggle('moto', moto); release(); layout(); }
  if ((phase === 'count' || phase === 'race') && !you.wait && you.fin === null) {
    if ($('drive').hidden) { sky.at = ''; match.shut(); leaveDress(); was = phase; display.clear(); release(); show('drive'); paintHint(); tilt = makeTilt(); layout(); }
        stage.dataset.team = you.team ?? ''; $('mate').hidden = !you.mate || you.dizzy; $('mate').textContent = you.mate ? `con ${you.mate.n}${st.score ? '' : ` ${you.mate.pos}º`}` : '';
    display.place(phase === 'count' ? 'Pronti…' : st.school ? `${st.school.n}/8` : st.score ? `${st.score[you.team]}–${st.score[1 - you.team]}` : st.pure ? `P${you.pos}` : `${you.pos}º`, phase === 'race' && !st.school && !st.score ? you.pos : 0);
    $('lap').textContent = st.school ? st.school.tel : you.dizzy ? 'Sterzo al contrario!' : you.spud ? 'Passa la patata!' : st.score ? `${Math.floor(st.left / 60)}:${String(st.left % 60).padStart(2, '0')} · ${you.pts} gol` : st.left !== null ? `${you.pts} ${st.mode === 'corona' ? 's' : 'punti'} · ${Math.floor(st.left / 60)}:${String(st.left % 60).padStart(2, '0')}` : st.quali ? 'Qualifica' : phase === 'count' && st.pure ? 'Boost allo spegnimento' : you.box === 'verde' ? 'Verde: Boost!' : you.box === 'box' ? 'Cambio gomme' : st.sicura ? 'Safety car: in fila' : you.box === 'gomme' ? 'Gomme finite: ai box!' : st.mini ?? `Giro ${you.lap}/${st.laps}${you.pen ? ` · +${you.pen} s` : ''}`;
    stage.classList.toggle('hot', !!you.spud); display.wear(you.crown ? 'crown' : you.spud ? 'spud' : ''); display.dizzy(!!you.dizzy);
    display.item(you.item, you.roll);
    return;
  }
  if (was !== phase) { if (phase === 'end') fresh(); was = phase; }
  if (phase !== 'lobby' || st.step !== 'pronti' || !st.cap || !st.gp.l.length) atStart = false;
  if (phase === 'lobby' && st.step && st.step !== 'classica' && !atStart) { match.paint(st); if ($('match').hidden) show('match'); else sky('match'); return; }
  match.shut();
  dressStage($('me'), c, you.name, c.name);
  if (spin.ready() || (st.tones?.[you.char] && phase === 'end')) spin.show(you.char, { ...look, color: st.tones?.[you.char] ?? you.char }); // la foto ha il colore di serie: con un altro serve il kart vero
  if (!spin.ready() || spin.shown() !== you.char) spin.hide(true);
  if (st.res) wait(st.win ? (st.win.t === you.team ? 'La tua squadra ha vinto!' : `Vince la squadra ${st.win.n}`) : you.pos === 1 ? 'Hai vinto!' : `${you.pos}º posto`, st.turn === 'out' ? 'La prossima la salti: fai giocare chi aspetta.' : st.cap ? 'Quando siete pronti, dai tu il via.' : `La prossima la fa partire ${st.boss}.`);
  else if (you.fin !== null && st.quali) wait(st.quali.via ? (you.pos === 1 ? 'Pole position!' : `Parti ${you.pos}º`) : `Giro fatto${st.quali.t ? `: ${st.quali.t}` : ''}`, st.quali.via ? 'La griglia è sul Mac: la gara parte fra poco.' : 'Adesso si vede chi fa meglio.');
  else if (you.fin !== null) wait(st.film ? 'Guarda il replay!' : st.training ? 'Allenamento finito!' : st.score ? 'Fischio finale!' : `${you.pos}º al traguardo!`, st.film ? st.score ? 'L\'ultimo gol al rallentatore, sul Mac.' : 'L\'arrivo al rallentatore, sul Mac.' : 'Aspettiamo che arrivino gli altri.');
  else if (you.wait) wait(st.training ? 'Allenamento in corso' : 'Gara in corso', 'Corri dalla prossima!');
  else wait(`Ci sei, ${you.name}!`, st.cap ? 'Quando ci siete tutti, dai tu il via.' : `La pista e il via li dà ${st.boss}.`, phase === 'lobby');
}
/** Caos, bravura e numero dei computer: li cambia solo chi comanda. */
function paintHost() {
  $('caos').hidden = $('caos').previousElementSibling.hidden = !!planetById(st?.gp?.p)?.monoposto; // sul pianeta Formula non ci sono scatole
  for (const [id, k] of [['level', st?.level], ['caos', st?.caos]]) for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.k === k);
  if (st?.fine) { $('regole').hidden=$('regole').previousElementSibling.hidden=!!st.fine.moto; for (const b of $('regole').children) b.setAttribute('aria-pressed',(b.dataset.k==='1')===!!st.fine.pro); for (const b of $('giri').children) { b.disabled=st.fine.endurance; b.setAttribute('aria-pressed', Number(b.dataset.k) === st.fine.giri); }  for (const b of $('quali').children) b.setAttribute('aria-pressed', (b.dataset.k === '1') === st.fine.quali); for (const b of $('sicura').children) b.setAttribute('aria-pressed', (b.dataset.k === '1') === st.fine.sicura); $('sicura').hidden = $('sicura').previousElementSibling.hidden = !!st.fine.moto; /* le moto non ce l'hanno */ }
  if (st?.bots) { const [less, now, more] = $('bots').children; now.textContent = st.bots.n; less.disabled = st.bots.n < 1; more.disabled = st.bots.n >= st.bots.most; }
}
/** Prima del via: il mio kart sul pianeta, e sotto chi c'è e chi è pronto. */
function paintGrid(hall) {
  const box = $('griglia'), crew = hall ? st.crew ?? [] : []; box.hidden = !hall; if (!hall) return; const tone = st.tones?.[st.you.char]; pose(box.querySelector('img'), st.you.char, { ...look, ...(tone ? { color: tone } : {}) });
  const key = JSON.stringify([crew, st.tones]); if (box.dataset.k === key) return; box.dataset.k = key; box.querySelector('ul').replaceChildren(...(crew.length > 1 ? crew : []).map(([c, name, s, on]) => { const li = document.createElement('li'); li.className = !on ? 'away' : s ? 'ok' : ''; li.style.setProperty('--c', dyed(c).color); li.innerHTML = `${FACES[c]}<span></span>`; li.lastChild.textContent = name; li.title = !on ? 'Scollegato' : s ? 'Pronto' : 'Si prepara'; return li; }));
}
/** `hall`: la sala prima della gara, senza kart né saluto: si parte da che cosa si gioca. */
function wait(title, text, hall = false) {
  $('wait').classList.toggle('sala', hall); $('starter').hidden = !hall || st.cap; $('starter').textContent = hall ? `Dà il via ${st.boss}.` : '';
  $('waitTitle').textContent = title; $('waitText').textContent = text;
  const free = st?.phase === 'lobby' || st?.phase === 'end';
  $('start').hidden = !(st?.you && st.cap && free); $('start').textContent = st?.cup && !st.cup.done ? 'Prossima gara' : st?.cup?.gp ? 'Un altro GP' : st?.phase === 'end' ? 'Rivincita' : st?.gp ? 'Inizia la partita' : 'Inizia la gara';
  $('cup').hidden = $('start').hidden || !!st.cup || isSoon('cups');
  paintCtl();
  const seat = !!(st?.you && free), locked = !!(st?.cup && !st.cup.done), gp = !!st?.cup?.gp, pairs = TEAMS.has(st?.mode);
  paintAids();
  const boss = !$('start').hidden;
  const now = !!(free && st?.you && st?.mode), may = boss && !locked && !gp && !st.gp && (st.phase !== 'lobby' || FAMILIES[familyOf(st.mode)].length > 1); if (!may) playing = false; $('now').hidden = !now || (gp && !locked); $('now').disabled = !may; $('now').setAttribute('aria-expanded', playing);
  if (now && st.gp) { const on = st.crew.filter((c) => c[3]), n = st.gp.l.length; $('now').dataset.k = ''; $('now').innerHTML = `<span><small>Si gioca</small><b>${st.fine?.endurance ? 'Endurance' : 'GP '+planetById(st.gp.p).nome}</b><small>${st.fine?.endurance ? '8 giri · Sosta obbligatoria · ' : ''}${n} ${n === 1 ? 'gara' : 'gare'}, una coppa${on.length > 1 ? ` · Pronti ${on.filter((c) => c[2]).length} su ${on.length}` : ''}</small></span>`; }
  else if (now) { const key = `${st.mode}|${st.next?.k ?? ''}|${may}|${playing}`; if ($('now').dataset.k !== key) { $('now').dataset.m = st.mode; $('now').dataset.k = key; $('now').innerHTML = `<span><small>${st.next ? `Prossima pista: ${trackById(st.next.k).name}` : 'Si gioca'}</small><b>${MODES[st.mode].name}</b><small>${MODES[st.mode].brief}</small></span>${may ? `<i>${playing ? 'Fatto' : 'Cambia'}</i>` : ''}`; } }
  $('play').hidden = !may || !playing; for (const b of $('modes').children) { b.setAttribute('aria-pressed', b.dataset.id === st?.mode); b.hidden = st?.phase === 'lobby' && !!st.mode && familyOf(b.dataset.id) !== familyOf(st.mode); }
  // I computer si scelgono una volta sola, qui, prima di partire.
  paintGrid(hall); paintHost(); $('chaos').hidden = !boss || !(hall || playing); $('rivals').hidden = $('chaos').hidden || !st?.bots; $('corsa').hidden = $('chaos').hidden || !st?.fine || locked;
  { const f = st?.you && !hall ? st.fine : null, html = f ? `<h3>Gomme per la prossima partenza</h3>${gommeSeg(f)}` : ''; $('gomme').hidden = !f; if ($('gomme').dataset.k !== html) { $('gomme').dataset.k = html; $('gomme').innerHTML = html; for (const b of $('gomme').querySelectorAll('button')) b.onclick = () => { buzz(15); link?.send({ t: 'gomma', k: b.dataset.k }); }; } }
  $('prizes').hidden = !(boss && st.prizes); $('racconto').hidden = !(boss && st.racconto); $('giriOpen').hidden = !(st?.phase === 'end' && st.pure && accounts);
  { const r = st?.phase === 'end' && st.pure ? giroMio : null, el = $('posto'); if (st?.phase === 'race' || st?.phase === 'count') giroMio = null; el.hidden = !r; el.textContent = r ? `${r.posto === 1 ? 'Sei in cima alla classifica dei giri!' : `Sei ${r.posto}º su ${r.di} nella classifica dei giri.`}${r.battuto ? ` Hai superato ${r.battuto}.` : ''}` : ''; } $('card').hidden = !(st?.phase === 'end' && st.rank?.length);
  $('award').hidden = !st?.award; if (st?.award) { $('award').innerHTML = '<small>Il tuo premio</small><b></b><span></span>'; $('award').children[1].textContent = st.award.titolo; $('award').lastChild.textContent = st.award.motivo; }
  $('school').hidden = !boss || locked || gp || isSoon('school'); $('skip').hidden = !((st?.film || (st?.quali?.via && st.cap)) && st.you); $('skip').textContent = st?.film ? 'Salta il replay' : 'Subito in griglia';
  $('dare').hidden = !st?.dare; $('dare').classList.toggle('ok', !!st?.dare?.ok); $('dare').textContent = st?.dare ? (st.dare.ok ? `${st.dare.n}: sfida riuscita! +1 punto per la serata` : `Sfida «${st.dare.n}»: ${st.dare.now ? `${st.dare.now} su ${st.dare.of}, quasi fatta!` : 'sarà per la prossima!'}`) : '';
  $('found').hidden = !(found.length && st?.phase === 'end'); $('found').innerHTML = found.length ? `${cardArt(found[0])}<div><small>${found.length > 1 ? `${found.length} figurine nuove` : 'Figurina nuova'}</small><b></b></div>` : ''; if (found.length) $('found').querySelector('b').textContent = found.map((c) => c.nome).slice(0, 2).join(', ');
  $('honor').hidden = !st?.honors?.length; $('honor').lastChild.textContent = st?.honors?.join(', ') ?? ''; paintClip();
  paintTip();
  $('mix').hidden = !boss || locked || !pairs; $('squads').hidden = !(seat && st.squads && !locked);
  if (st?.squads) for (const b of $('squads').querySelectorAll('button')) { const t = Number(b.dataset.t), q = st.squads[t]; b.setAttribute('aria-pressed', st.you?.team === t); b.firstChild.textContent = q.n; b.lastChild.textContent = q.who.join(q.who.length > 2 ? ', ' : ' e ') || 'Computer'; }
  paintQuote();
  $('scelta').hidden = !(st?.you && st.cap && st.pista) || gp || !!st.gp;
  if (st?.pista) for (const b of $('tracks').children) b.setAttribute('aria-pressed', st.pista.k === b.dataset.id);
  const rank = st?.rank?.length > 1 ? st.rank : null;
  $('evening').hidden = !rank; $('evening').textContent = rank ? `${st.cup ? (st.cup.done ? `${st.cup.gp ? 'GP' : 'Torneo'} finito` : `${st.cup.gp ? 'GP' : 'Torneo'} ${st.cup.race}/${st.cup.of}`) : 'Serata'}: ${rank.slice(0, 4).map((r) => `${r.name} ${r.pts}`).join(', ')}` : '';
  $('results').hidden = !st?.res; { const q = st?.phase === 'end' ? st.best : null, el = $('laps'); el.hidden = !(q?.mine || q?.top); el.replaceChildren(...(el.hidden ? [] : [q.mine && [`Il tuo giro migliore: ${q.mine}${q.record ? ', record personale' : ''}`, q.record ? 'verde' : ''], q.top && [q.top.me ? 'È il giro più veloce della gara' : `Giro veloce: ${q.top.n} ${q.top.t}`, 'viola']]).filter(Boolean).map(([t, k]) => { const s = document.createElement('span'); s.textContent = t; if (k) s.className = k; return s; })); }
  { const m = st?.phase === 'end' ? st.you?.monete : null, podio = m ? premio(m.posto, m.di) : 0, n = m ? m.pista + podio : 0, el = $('monete'); el.hidden = !n || !me; if (!el.hidden) { el.innerHTML = `${MONETA}<span><b></b><small></small></span>`; el.querySelector('b').textContent = `+${n} ${n === 1 ? 'moneta' : 'monete'}`; el.querySelector('small').textContent = `${[m.pista && `${m.pista} in pista`, podio && `${podio} per il ${m.posto}º posto`].filter(Boolean).join(', ')}. Ne hai ${soldi.saldo}${soldi.saldo >= TETTO ? ', il massimo' : ''}.`; } }
  $('results').replaceChildren(...(st?.res ?? []).map((r, i) => {
    const li = document.createElement('li'); li.classList.toggle('me', r.slot === st.you?.slot); li.style.setProperty('--n', i); if (r.team !== null) li.dataset.team = r.team;
    for (const [tag, text2] of [['b', `${i + 1}º`], ['i', r.cpu ? `${r.name} (CPU)` : r.name], ['span', r.time], ['u', r.pts ? `+${r.pts}` : '']]) { const e = document.createElement(tag); e.textContent = text2; e.style.fontStyle = 'normal'; li.append(e); } if (r.char && FACES[r.char]) li.children[0].insertAdjacentHTML('afterend', FACES[r.char]);
    return li;
  }));
  show('wait');
}

// Mentre si aspetta: un consiglio o una regola di casa. A chi chiude il torneo tocca la penitenza.
const tips = [...waiting.consigli, ...waiting.varianti.map((v) => `Regola di casa: ${v}`)]; let tipAt = Math.floor(Math.random() * tips.length);
function paintTip() {
  const w = offline ? null : warning(st?.quota, 'telefono'); $('quota').hidden = !w; $('quota').textContent = w ? `${w.title}. ${w.text}` : ''; $('quota').className = w?.kind ?? '';
  const p = st?.penalty; $('penance').hidden = !p; $('penance').textContent = p ? `Penitenza: ${p}` : '';
  $('tip').hidden = !(st && (st.phase !== 'end' || !st.res) && !st.cap); $('tip').textContent = tips[tipAt];
}
setInterval(() => { tipAt = (tipAt + 1 + Math.floor(Math.random() * 5)) % tips.length; if (!$('wait').hidden) paintTip(); }, 9000);

// Una battuta del personaggio per chi vince e per chi arriva ultimo: scelta una volta per gara.
let quoted = null;
function paintQuote() {
  const { res, you } = st ?? {}, key = res && you ? JSON.stringify(res) : null;
  if (key !== quoted) { quoted = key; const all = key ? lines[you.char]?.[{ 0: 'vittoria', [res.length - 1]: 'ultimo' }[res.findIndex((r) => r.slot === you.slot)]] ?? [] : []; $('quote').textContent = all[Math.floor(Math.random() * all.length)] ?? ''; }
  $('quote').hidden = !$('quote').textContent;
}

// ---- Sterzo inclinando il telefono (serve una pagina sicura: non c'è sulla sola rete locale)
const canTilt = isSecureContext && 'DeviceMotionEvent' in window && navigator.maxTouchPoints > 0;
let tilting = canTilt && store('sgomma.tilt') === '1', tilt = makeTilt(), hearing = false, felt = false;
const hold = { swap: store('sgomma.lato') === '1', lean: feel('lean', store('sgomma.gradi')), turn: feel('turn', store('sgomma.sterzata')) };
async function askTilt() {
  let ok = true; // iPhone chiede il permesso, e solo dopo un tocco
  try { if (DeviceMotionEvent.requestPermission) ok = await DeviceMotionEvent.requestPermission() === 'granted'; } catch { ok = false; }
  if (!ok) { tilting = false; store('sgomma.tilt', '0'); again(); $('net').textContent = 'Il telefono non dà il permesso per il movimento: si sterza col dito.'; $('net').hidden = false; setTimeout(() => { $('net').hidden = hostOn; }, 4000); return; }
  if (!hearing) { hearing = true; addEventListener('devicemotion', onMotion); }
}
function onMotion(e) {
  if (!tilting || !e.accelerationIncludingGravity || ($('drive').hidden && !trying())) return;
  const s = tilt(e.accelerationIncludingGravity, hold.lean); if (s === null) return;
  felt = true;
  if (trying()) { const g = e.accelerationIncludingGravity, up = Math.abs(g.y) > Math.abs(g.x) * 1.9; return paintTry(up ? 0 : s, up && 'Tieni il telefono in orizzontale e inclinalo'); }
  const next = input.s + (s - input.s) * 0.4; input.s = s === 0 && Math.abs(next) < 0.02 ? 0 : Math.abs(s) === 1 && Math.abs(next) > 0.97 ? s : next;
  refresh();
}
// ---- Impostazioni del telecomando: le stesse nella scheda Opzioni e, in gara, dal tasto in alto.
const trying = () => !$('tune').hidden || !$('prefs').hidden;
let shown = 0;
function paintTry(s, note) { shown = s; $('try').firstElementChild.style.transform = `rotate(${s * 95}deg)`; $('try').querySelector('small').textContent = note || `Sterzo ${Math.abs(Math.round(s * hold.turn))}%${s ? (s < 0 ? ' a sinistra' : ' a destra') : ''}`; }
let hinted = 0; // il suggerimento sparisce poco dopo la prima sterzata, e non torna
function paintHint() { if (hinted) return; $('hint').textContent = tilting ? 'Inclina il telefono per sterzare' : 'Scorri col pollice per sterzare'; $('hint').hidden = false; }
function paintCtl() {
  for (const [id, on] of [['sides', hold.swap], ['steer', tilting]]) for (const b of $(id).querySelectorAll('.seg button')) b.setAttribute('aria-pressed', (b.dataset.k === '1') === on);
  $('steer').querySelector('[data-k="1"]').disabled = !canTilt; $('noTilt').hidden = canTilt; $('lean').hidden = $('try').hidden = !tilting;
  for (const k of ['lean', 'turn']) { $(k).querySelector('output').textContent = k === 'lean' ? `${hold.lean}°` : `${hold.turn}%`; for (const b of $(k).querySelectorAll('button')) b.disabled = hold[k] === FEEL[k][b.dataset.d === '1' ? 'max' : 'min']; }
  paintTry(shown);
}
for (const b of $('sides').querySelectorAll('button')) b.onclick = () => { hold.swap = b.dataset.k === '1'; store('sgomma.lato', b.dataset.k); buzz(15); layout(); paintCtl(); };
for (const b of $('steer').querySelectorAll('button')) b.onclick = () => { tilting = b.dataset.k === '1'; felt = false; shown = 0; store('sgomma.tilt', b.dataset.k); if (tilting) askTilt(); buzz(15); paintHint(); paintCtl(); };
for (const [k, slot] of [['lean', 'sgomma.gradi'], ['turn', 'sgomma.sterzata']]) for (const b of $(k).querySelectorAll('button')) b.onclick = () => { hold[k] = feel(k, hold[k] + Number(b.dataset.d) * FEEL[k].by); store(slot, hold[k]); voice.play(b.dataset.d === '1' ? 'stepUp' : 'stepDown'); buzz(10); paintCtl(); };
function closeTune() { if ($('tune').hidden) return; $('tune').hidden = true; $('options').prepend($('ctl')); voice.play('close'); }
$('saltaGP').onclick = () => link?.send({t:'skip'});
$('gear').onclick = () => { release(); push(true); $('tuneBody').append($('ctl')); $('tune').hidden = false; voice.play('open'); layout(); paintCtl(); };
/** Uscire dalla partita: il pulsante c'è sempre mentre si guida, in ogni mappa e modalità, e chiede conferma. */
function chiediUscita() {
  release(); push(true); const d = domanda({ capo: st?.cap, gp: !!st?.cup?.gp, gare: st?.cup?.race, torneo: !!st?.cup, scuola: !!st?.training });
  $('uscitaTitolo').textContent = d.titolo; $('uscitaPerche').textContent = d.perche; $('resta').textContent = d.resta; $('esce').textContent = d.esce; $('uscita').hidden = false; layout(); voice.play('open');
}
$('quit').onclick = () => { buzz(10); chiediUscita(); };
$('resta').onclick = () => { $('uscita').hidden = true; tilt = makeTilt(); voice.play('close'); };
$('esce').onclick = () => { buzz(20); $('uscita').hidden = true; link?.send({ t: 'esci' }); };
$('tuned').onclick = () => { closeTune(); tilt = makeTilt(); };

// ---- Comandi: sterzo a trascinamento a sinistra, tasti a destra
const stage = $('stage'), display = makeShow(stage, $, (k) => voice.play(k)), BUTTONS = ['item', 'boost', 'horn'], circles = {};
let turned = false, W = 0, H = 0, pure = false, moto = false; // `pure`: pianeta Formula, niente oggetti ma il tasto Boost
const steerTouch = { id: null, x0: 0 }, rightTouches = new Map();
const input = { s: 0, g: false, b: false, e: false };

const diametro=banco($('ctl'), hold, store, layout, ms=>buzz(ms));
function layout() {
  const vw = innerWidth, vh = innerHeight;
  display.resize(); turned = vh > vw; stage.classList.toggle('turned', turned); for (const e of [stage, $('tune')]) e.classList.toggle('swap', hold.swap); for (const e of [$('tune'), $('uscita')]) e.classList.toggle('turned', turned && !$('drive').hidden);
  [W, H] = turned ? [vh, vw] : [vw, vh];
  const R = W * 0.52, off = W * 0.48, big = Math.min(H * 0.64, R * 0.58), small = big * 0.33;
  // Sul pianeta Formula i tasti grandi sono due, in diagonale: Boost sotto la punta del pollice, freno e derapata al solito posto.
  const two = Math.min(H * 0.52, R * 0.45), pos = pure ? { item: [R - two * 0.62, H - two * 0.6, two], boost: [two * 0.62, H - two * 1.02, two], horn: [R - small * 0.72 - 6, H - two * 1.42, small] } : { item: [R - big * 0.68, H - big * 0.64, big], horn: [R - small * 0.72 - 6, H - big * 1.32, small] };
  $('boost').hidden = !pure; $('item').querySelector('em').innerHTML = moto ? 'Tieni premuto<br>per frenare' : pure ? 'Dritto frena<br>In curva derapa' : 'Tieni premuto<br>per derapare';
  // Volante a destra: i tasti si specchiano, quello grande resta sotto il pollice.
  for (const [k, [x0, y, base]] of Object.entries(pos)) {
    const d=base*diametro();
    const x = hold.swap ? R - x0 : x0; circles[k] = { x: hold.swap ? x : off + x, y, r: d / 2 };
    $(k).style.cssText = `--x:${x}px;--y:${y}px;--d:${d}px`;
  }
}
addEventListener('resize', layout);
const local = (e) => (turned ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY });

/** Tutta la metà dei tasti vale come tasto grande, tranne il clacson: si gioca guardando lo schermo, non il telefono. */
const away = (p, k) => Math.hypot(p.x - circles[k].x, p.y - circles[k].y), pressed = (p) => (away(p, 'horn') < circles.horn.r * 1.25 ? 'horn' : pure && away(p, 'boost') < away(p, 'item') ? 'boost' : 'item');
/** Il tasto grande: un tocco usa l'oggetto, tenerlo fa derapare. Senza oggetto in mano non c'è niente da distinguere e la derapata parte subito. */
const TAP = 170; let downAt = 0, holding = null;
const grab = (on) => { clearTimeout(holding); holding = null; if (input.b === on) return; input.b = on; $('item').classList.toggle('slide', on); refresh(); };
function refresh() {
  const on = new Set(rightTouches.values()), had = (k) => $(k).classList.contains('on');
  if (on.has('horn') && !had('horn')) { horns++; const who = st?.you?.char ?? char; voice.play(who ? `horn-${who}` : 'horn'); }
  if (on.has('item') && !had('item')) { downAt = performance.now(); clearTimeout(holding); $('item').classList.add('on'); if ($('item').classList.contains('ready')) holding = setTimeout(grab, TAP, true); else grab(true); }
  if (on.has('boost') && !had('boost')) { if (display.charge > 0.05) buzz(20); else { voice.play('empty'); buzz([25, 30, 25]); } } input.e = on.has('boost');
  for (const k of BUTTONS) if (had(k) !== on.has(k)) $(k).classList.toggle('on', on.has(k));
  push(); display.steer(input.s); display.pedals(true, input.b && (moto || Math.abs(input.s) <= 0.18));
}
/** Il pollice si alza dal tasto grande. `lost`: il telefono ha tolto il tocco da sé, non vale come uso. */
function lift(lost) { const quick = performance.now() - downAt < TAP; if (quick && !lost && !pure) { uses++; buzz(15); voice.play($('item').classList.contains('ready') ? `use-${st?.you?.item}` : 'empty'); } grab(false); }
const range = () => Math.min(90, W * 0.11);
$('drive').addEventListener('pointerdown', (e) => {
  if (e.target.closest?.('#gear,#quit,#saltaGP')) return; // è un pulsante, non la guida
  e.preventDefault(); $('drive').setPointerCapture?.(e.pointerId);
  const p = local(e);
  if (hold.swap ? p.x > W * 0.52 : p.x < W * 0.48) { if (!(tilting && felt)) { /* comanda sempre l'ultimo pollice: uno rimasto appeso non blocca lo sterzo */ input.s = 0; steerTouch.id = e.pointerId; steerTouch.x0 = p.x; hinted ||= setTimeout(() => { $('hint').hidden = true; }, 1600); } } else rightTouches.set(e.pointerId, pressed(p));
  refresh();
});
$('drive').addEventListener('pointermove', (e) => {
  const p = local(e);
  if (e.pointerId === steerTouch.id) {
    const r = range(); let d = (p.x - steerTouch.x0) / r;
    // Se il dito va oltre il massimo, il centro lo segue: invertire è immediato.
    if (Math.abs(d) > 1) { steerTouch.x0 = p.x - Math.sign(d) * r; d = Math.sign(d); }
    input.s = Math.abs(d) < 0.06 ? 0 : Math.sign(d) * Math.abs(d) ** 1.25;
  } else if (pure && rightTouches.has(e.pointerId)) { // il pollice può scivolare da un tasto all'altro senza alzarsi: dalla curva dritto al boost
    const was = rightTouches.get(e.pointerId), k = pressed(p); if (was === 'horn' || k === 'horn' || k === was || away(p, k) > circles[k].r) return; rightTouches.set(e.pointerId, k); if (was === 'item' && ![...rightTouches.values()].includes('item')) grab(false);
  } else return;
  refresh();
});
const up = (e) => {
  if (e.pointerId === steerTouch.id) { steerTouch.id = null; input.s = 0; }
  const k = rightTouches.get(e.pointerId); rightTouches.delete(e.pointerId);
  if (k === 'item' && ![...rightTouches.values()].includes('item')) lift(e.type === 'pointercancel');
  refresh();
};
$('drive').addEventListener('pointerup', up); $('drive').addEventListener('pointercancel', up);
// Nessun dito sul vetro: qualunque cosa sia andata persa, lo sterzo torna dritto e il tasto si alza.
for (const t of ['touchend', 'touchcancel']) document.addEventListener(t, (e) => { if (!e.touches.length && (steerTouch.id !== null || rightTouches.size)) { release(); push(); } });
function release() { steerTouch.id = null; rightTouches.clear(); clearTimeout(holding); holding = null; input.s = 0; input.b = input.e = false; $('item').classList.remove('slide'); for (const k of BUTTONS) $(k).classList.remove('on'); display.steer(0); display.pedals(false, false); }
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (!$('drive').hidden && !e.target.closest?.('#tune')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { 
  if (!link) return;
  if (document.hidden) { release(); input.g = false; push(true); link.send({ t: 'away' }); return; }
  // Al rientro chiedo subito una risposta: se non arriva, la connessione è morta e ne apro un'altra.
  const asked = Date.now();
  if (entered) { near.clear(); far.clear(); probes.clear(); keepAwake(); hello(); push(true); moved(); }
  link.send(ping());
  setTimeout(() => { if (lastMsg < asked && !document.hidden) link?.renew(); }, 700);
});

// I tasti partono subito; lo sterzo fino a 120 volte al secondo sulla via diretta, 50 dal ponte, sempre con l'ultimo valore.
let touchAt=0, attesa=0;
for (const type of ['pointerdown','pointermove','pointerup']) $('drive').addEventListener(type,e=>{
  if (e.isPrimary || type!=='pointermove') touchAt=e.timeStamp;
},true);
let sentAt = 0, last = '', keys = '', queued = null; const lead = makeLead();
function push(force) {
  if ($('drive').hidden || !link) return;
  const now = performance.now(), late = passo(route.every(),pathDelay()) - (now - sentAt), held = `${input.g}${input.b}${input.e}${uses}/${horns}`, urgent = held !== keys;
  if (late > 0 && !force && !urgent) { queued ??= setTimeout(() => { queued = null; push(); }, late); return; }
  // Con un ritardo vero il comando arriva tardi: mando dove sarà il dito, non dov'è.
  const s = lead(input.s, now / 1000, 0.008 + (0.8*Math.min(delay()/2 + pathDelay().jitter/4,90) + 0.2*calibrazione)/1000);
  const msg = { t: 'in', s: Math.round(s * hold.turn) / 100, g: input.g, b: input.b, u: uses, h: horns, ...(pure ? { e: input.e } : {}) }, key = JSON.stringify(msg);
  if (Math.abs(s - input.s) > 0.01) queued ??= setTimeout(() => { queued = null; push(); }, 50); // il dito si è fermato? si corregge subito
  if (key === last && !force) return;
  if(touchAt) {
    const dt=now-touchAt;
    if(dt>=0 && dt<500) attesa=attesa*.75+dt*.25;
    touchAt=0;
  }
  sentAt = now; last = key; keys = held; msg.q = ++seq;
  if (st?.bin) Object.defineProperty(msg,'bin',{value:true});
  if (!route.send(msg, urgent, now)) { last = ''; queued ??= setTimeout(() => { queued = null; push(); }, 25); }
}
// Il canale diretto può perdere un messaggio: ripeto lo stato. Il traffico continuo tiene anche sveglia l'antenna del telefono, che altrimenti sonnecchia.
setInterval(() => { if (!document.hidden && performance.now() - sentAt >= route.still() - 5) push(true); }, 25);
setInterval(() => { if (!document.hidden && entered && !spettatore) { if (direct.alive()) direct.send(ping()); direct.check(); } }, 200);
// Cambio di rete (Wi-Fi, 5G): si cerca subito la strada nuova.
const moved = () => setTimeout(() => { if (direct.silence() < 500) return; near.clear(); far.clear(); if (entered && !spettatore && link) direct.start(); }, 700); addEventListener('online', moved); navigator.connection?.addEventListener?.('change', moved);
let eco = store('sgomma.eco') === 'si';
function energia() {
  $('eco').setAttribute('aria-checked', String(eco));
  document.body.classList.toggle('eco', eco);
}
$('eco').onclick = () => { eco = !eco; store('sgomma.eco', eco ? 'si':'no'); energia(); };
energia();
navigator.getBattery?.().then(b => {
  const update = () => { $('lowBattery').hidden = b.charging || b.level >= .15; };
  b.addEventListener('chargingchange',update);
  b.addEventListener('levelchange',update);
  update();
}).catch(()=>{});
const buzz = (ms) => { if (!eco) navigator.vibrate?.(ms); };
/** Safari su iPhone non fa vibrare: ogni fatto importante si vede anche come lampo colorato e scossone del tasto giusto. */
const JOLTS = { hit: 'bad', shrink: 'bad', dizzy: 'bad', paint: 'bad', glue: 'bad', crownlost: 'bad', starlost: 'bad', robbed: 'bad', blown: 'bad', dispetto: 'bad', spud: 'bad', alert: 'warn', mini: 'warn', scarica: 'warn', verde: 'verde', viola: 'viola', boost: 'good', land: 'good', push: 'good', crown: 'good', star: 'good', steal: 'good', regalo: 'good', block: 'good', tow: 'good' };
function jolt(k) {
  const again = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };
  if (k === 'pickup' || k === 'use') return again($('item'), 'pop'); if (!JOLTS[k]) return;
  $('jolt').className = ''; again($('jolt'), JOLTS[k]); if (JOLTS[k] === 'bad') again($('wheel'), 'shake'); if (k === 'boost' || k === 'land' || k === 'push') again($('item'), 'pop');
}

/** Un fatto di gara dal Mac. Arriva per due strade: il secondo uguale si ignora. */
const BUZZ = { bump: [18, 20, 26], regalo: [30, 30, 30], dispetto: [120, 40, 60], spud: [60, 30, 60, 30, 60], scarica: [25, 35, 25], verde: [30, 40, 60], viola: [30, 40, 30, 40, 120], use: 20, hit: [80, 40, 120], shrink: [40, 30, 40, 30, 40], dizzy: [60, 40, 60], paint: 90, glue: [30, 30, 30, 30, 90], push: [25, 25, 120], crown: [40, 30, 140], crownlost: [120, 40, 60], star: 25, starlost: [80, 40, 80], robbed: [60, 40, 60], steal: 60, tow: 20, blown: 90, mini: [40, 40, 40], alert: [50, 40, 50] };
let heardFx = 0;
function signal(d) {
  if (d.k==='bordo') return buzz(15);
  if (d.n && d.n <= heardFx && heardFx - d.n < 500) return; if (d.n) heardFx = d.n;
  if (/^[nl]\d$|^via$/.test(d.k)) { display.lights(d.k); voice.play(d.k[0] === 'l' ? 'n1' : d.k); return buzz(d.k === 'via' ? 120 : 30); }
  jolt(d.k); display.react(d.k); if (d.k !== 'use') voice.play(d.k); buzz(BUZZ[d.k] ?? 35);
}

/** Carica del boost, in decimi di secondo. */
const cell = (d) => { if (Number.isFinite(d.q)) display.speed(d.q); display.battery(Math.max(0, Math.min(1, Number(d.v) / 50 || 0)), !!d.on, !!d.back); };
/** Un giro o un settore da ricordare: resta in alto tre secondi. Anche questo arriva per due strade. */
let heardTime = 0, chipOff = null;
function record(d) { if (!(d.n > heardTime) && heardTime - d.n < 500) return; heardTime = d.n; const c = $('tempo'); c.textContent = `${d.x} ${d.v}`; c.dataset.k = d.c === 'viola' ? 'viola' : 'verde'; c.hidden = false; c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); clearTimeout(chipOff); chipOff = setTimeout(() => { c.hidden = true; }, 3400); }

let lock = null, requesting = false;
async function keepAwake() {
  if (document.hidden || requesting || (lock && !lock.released)) return;
  requesting = true;
  try { lock = await navigator.wakeLock?.request('screen'); }
  catch { /* il blocco schermo dipende da browser, batteria e contesto sicuro */ }
  finally { requesting = false; }
}
document.addEventListener('pointerdown', () => {
  if (entered && !$('drive').hidden) keepAwake();
}, {passive:true});

// ---- Rete
let lastMsg = Date.now();
/** Chi arriva dal QR salta questa pagina; gli altri inquadrano da qui o scrivono il codice. */
const spaced = (c) => `${c.slice(0, 3)} ${c.slice(3)}`; // come è scritto sul Mac
const HELP = 'Lo trovi sul Mac, accanto al QR.', canShoot = isSecureContext && !!navigator.mediaDevices?.getUserMedia; let unscan = null;
function door(note = HELP, bad = false) {
  stopScan(); tint(me ? hue(char, look.color) : charById(char) ?? CHARS[0]); $('shoot').hidden = !canShoot; $('rientra').hidden = true; $('net').hidden = true;
  $('doorNote').textContent = canShoot || bad || note !== HELP ? note : `${note} Per inquadrarlo usa la fotocamera del telefono.`; $('doorNote').classList.toggle('bad', bad); show('door'); paintRoom();
  const lastRoom = store('sgomma.ultima.' + (me?.id ?? pid));
  if (!bad && isCode(lastRoom || '')) {
    $('rientra').hidden = false;
    $('rientra').textContent = 'Rientra · ' + spaced(lastRoom);
    $('rientra').onclick = () => enter(lastRoom);
  } else $('rientra').textContent = 'Rientra in partita';
}
function paintRoom() { const v = $('room').value, at = document.activeElement === $('room') ? Math.min(v.length, 5) : -1; [...$('typed').querySelectorAll('i')].forEach((b, i) => { b.textContent = v[i] ?? ''; b.className = i === at ? 'at' : ''; }); }
let prevRoom = '';
$('room').oninput = () => { const v = $('room').value, c = cleanCode(v); if (c !== v) $('room').value = c; if (c.length > prevRoom.length) voice.play(`digit${Math.min(5, c.length - 1)}`); else if (c.length < prevRoom.length) voice.play('backspace'); prevRoom = c; if ($('doorNote').classList.contains('bad')) { $('doorNote').classList.remove('bad'); $('doorNote').textContent = HELP; } paintRoom(); if (isCode(c)) enter(c); };
$('room').onfocus = $('room').onblur = paintRoom;
// Un codice sbagliato resta scritto: si cancella l'ultima lettera, o si ricomincia a scrivere da capo.
$('room').addEventListener('beforeinput', (e) => { if (e.data && $('doorNote').classList.contains('bad') && $('room').value.length === 6) $('room').value = ''; });
$('typed').onsubmit = (e) => { e.preventDefault(); const c = $('room').value; if (isCode(c)) enter(c); else { voice.play('error'); $('doorNote').textContent = 'Il codice ha 6 fra lettere e numeri.'; $('doorNote').classList.add('bad'); } };
function stopScan() { unscan?.(); unscan = null; zoomTo = null; $('scan').hidden = true; }
/** Lo zoom sul QR: con due dita, o con i tasti − e +. */
let zoomTo = null, zoomed = 1; const fingers = new Map(); let pinch = null;
function setZoom(f) { if (!zoomTo) return; zoomed = zoomTo(f); const [less, , more] = $('zoom').children; $('zoom').querySelector('output').textContent = `${(Math.round(zoomed * 10) / 10).toLocaleString('it')}×`; less.disabled = zoomed <= 1; more.disabled = zoomed >= MAX_ZOOM; }
$('zoom').children[0].onclick = () => { setZoom(zoomed / 1.5); buzz(8); }; $('zoom').children[2].onclick = () => { setZoom(zoomed * 1.5); buzz(8); };
const spread = () => { const [a, b] = [...fingers.values()]; return Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); };
$('scan').addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); pinch = fingers.size === 2 ? { d: spread(), f: zoomed } : null; });
$('scan').addEventListener('pointermove', (e) => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pinch) setZoom((pinch.f * spread()) / pinch.d); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { fingers.delete(e.pointerId); pinch = null; });
$('mirino').onclick = () => $('shoot').click();
$('shoot').onclick = async () => {
  $('scan').hidden = false; $('zoom').hidden = true; fingers.clear(); pinch = null; const p = $('scan').querySelector('p'); p.textContent = 'Inquadra il QR sullo schermo del Mac';
  try { const cam = await scan($('scan').querySelector('video'), (text) => { const q = readQr(text, location.host); if (!q) { voice.play('error'); p.textContent = 'Questo QR non è di Formula Folle'; return false; } buzz(40); $('scan').hidden = true; unscan = zoomTo = null; if (q.go) { store('ff.mac',q.go); location.href = q.go; } else enter(q.code); return true; }); if ($('scan').hidden) cam.stop(); else { unscan = cam.stop; zoomTo = cam.zoom; $('zoom').hidden = false; setZoom(1); } }
  catch (e) { door(e?.name === 'NotAllowedError' ? 'La fotocamera è bloccata: consentila nelle impostazioni del browser, o scrivi il codice.' : 'La fotocamera non parte. Scrivi il codice.', true); }
};
document.addEventListener('visibilitychange', () => { if (document.hidden && !$('scan').hidden) stopScan(); });
/** Se il ponte non risponde si guarda se è finito il limite di oggi: allora si dice fra quanto si torna a giocare. */
let offline = false; const quota = watchQuota(() => location.origin, (q) => {
  if (q?.stato !== 'finito' || !offline) return; const text = `Limite online di oggi raggiunto: tra ${howLong(q.manca)} potrai tornare a giocare online.`;
  $('net').textContent = text; $('net').hidden = false; $('quota').hidden = true;
}, { every: 1e12 });
setInterval(() => { if (offline) quota.tick(); }, 15000);
/** Entra nella stanza. Chi ha già giocato ha nome e pilota salvati: va dritto in partita. */
/** `twin`: la stanza era piena, si prova la gemella (c'è solo senza internet). */
function enter(c, twin = false) {
  direct.stop(); probes.clear(); calibrazione=0; near.clear(); far.clear(); chooser.clear();
  voice.wake(); voice.play('code'); code = c; history.replaceState(null, '', `${location.pathname}?r=${c}${lan ? '&lan=1' : ''}`); $('room').blur(); link?.close(); st = null; lastMsg = Date.now();
  if (store('sgomma.name') && charById(char)) { entered = true; $('waitTitle').textContent = 'Entro in partita…'; if (tilting && !hearing) addEventListener('pointerup', () => { if (tilting && !hearing) askTilt(); }, { once: true }); show('wait'); render(); } else { show('join'); paintChars(); }
  link = connect(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${twin ? twinRoom(code) : code}?role=pad&pid=${pid}`, { slowMs: 3600, patient: 1000, calm: () => $('drive').hidden || route.steady(),
    onstate: ({ on, final, code: c }) => {
      if (entered && !document.hidden && !direct.alive() && (on && offline || !on && !offline && !final)) buzz(on ? 45 : [60,70,60]);
      offline = !on && !final; if (on || quota.current()?.stato !== 'finito') $('net').textContent = 'Mi ricollego…'; $('net').hidden = on || !!final; if (offline) quota.check(true);
      if (on) { lastMsg = Date.now(); last = ''; far.clear(); if (entered && !document.hidden) { hello(); push(true); } }
      if (!final) return;
      if (c === 4005 && !twin) return enter(code, true);
      if (c === 4005 || (twin && c === 4004)) fail('Partita piena', 'Ci sono già troppi telefoni collegati. Quando qualcuno esce, tocca Riprova.');
      else if (c === 4004) { entered = false; $('room').value = code; door(`Nessuna partita con il codice ${spaced(code)}. Controlla che sia lo stesso scritto sul Mac.`, true); }
      else if (c === 4006) fail('Aperto altrove', 'Il telecomando è già aperto in un\'altra scheda. Tocca Riprova per usare questa.');
      else { const c = code; door('Il collegamento non riesce. Controlla la rete del telefono, poi tocca Rientra in partita.', true); if (isCode(c)) { $('rientra').hidden = false; $('rientra').onclick = () => { buzz(10); enter(c); }; } }
    },
    onmessage: (m) => {
      lastMsg = Date.now();
      if (m.t === 'ice') { if (useServers(m.l) && entered && !spettatore && !direct.alive()) direct.start(); return; } // la strada veloce via internet: si riprova subito con quella
      if (m.t === 'host') { heardFx = 0; hostOn = m.on; if (m.on) { $('net').hidden = true; if (entered) hello(); } render(); return; }
      const d = m.d;
      if (d.t === 'prova') { provaFino=performance.now()+3200; probes.clear(); return; }
      if (d.t === 'st') {
        if (d.phase==='count' && st?.phase!=='count') { provaFino=performance.now()+3200; probes.clear(); }
        $('ripresaPad').hidden = !d.ripresa;
        $('ripresaPad').textContent = d.ripresa ? 'Riprendi tra '+d.ripresa+'…' : '';
        if (!st || d.phase !== st.phase) {
          store('sgomma.ultima.' + (me?.id ?? pid), code);
          // Fra una gara e l'altra lo schermo resta acceso: un telefono che si spegne esce dalla partita. Col risparmio energetico, a gara finita può spegnersi.
          if (eco && d.phase === 'end') lock?.release().catch(()=>{}); else keepAwake();
        }
        st = d; spettatore = !!d.spettatore;
        $('saltaGP').hidden = !d.sigla;
        const board = document.getElementById('ingegnere'); board.hidden = !d.flag || d.phase === 'count' || !!d.sicura; board.dataset.flag = d.flag?.[0] || ''; board.textContent = d.flag?.[1] || '';
        if (d.you?.monete) soldi.gara(d.you.monete);
        const risultato = $('bilancioGP');
        risultato.hidden = !d.gpResult;
        if (d.gpResult && risultato.dataset.gara!==d.gpResult.id) {
          const prima = libro.leggi();
          libro.evento(d.gpResult);
          const dopo = libro.leggi(), n = dopo.contratto;
          risultato.dataset.gara = d.gpResult.id;
          risultato.textContent = [
            dopo.gare+' GP', dopo.podi+' podi', d.gpResult.pulita && 'Gara pulita',
            !prima.gare && 'Livrea Notte sbloccata',
            dopo.contratti>prima.contratti && 'Contratto completato · Livrea Oro',
            prima.contratto && !n && dopo.contratti===prima.contratti && 'Contratto terminato senza podi',
            n && 'Contratto '+n.gare+'/3'
          ].filter(Boolean).join(' · ').replace(/^/, 'La tua carriera: ');
        }
        if (d.phase!=='lobby' || d.dive || !['pianeti','pronti'].includes(d.step)) document.querySelector('.paddock[open]')?.close();
        collect(); $('net').hidden = hostOn; render(); }
      else if (d.t === 'pong') { showMs(d.n, far); }
      else if (d.t === 'rtc') direct.signal(d);
      else if (d.t === 'fx') signal(d);
      else if (d.t === 'ers') cell(d);
      else if (d.t === 'tempo') record(d);
      else if (d.t === 'giro') invia(d);
      else if (d.t === 'clip') { if (reel?.id === d.id) reel.job.take(d.i, d.b); }
    },
  });
}
setInterval(()=>{
  if (performance.now()<provaFino && entered && !document.hidden && link?.fine()) link.send(ping());
},160);
let ticks = 0, jammed = false;
setInterval(() => {
  const racing = !$('drive').hidden, now = ++ticks; if (document.hidden || !link || (!racing && now % 3)) return;
  // Ogni messaggio dal ponte pesa sul limite del giorno: con la via diretta che va bene basta di rado. Senza, si misura fitto: da quel ritardo dipende lo sterzo.
  if (link.fine() && (!link.beats() || !route.steady() || now % 6 === 0)) link.send(ping());
  // Risposte sparite: la rete è cambiata sotto i piedi (es. da Wi-Fi a 5G). In gara ce ne si accorge prima.
  // La propria connessione la sorveglia net.js, col battito. Con un ponte che non lo conosce (l'app sulla sola rete di casa) si va a tempo.
  if (hostOn && !link.beats() && Date.now() - lastMsg > (racing ? 2600 : 7000)) { lastMsg = Date.now(); link.renew(); }
  const stuck = racing && hostOn && !direct.alive() && !link.fine(); if (stuck) { $('net').textContent = 'Rete ferma: intanto guida il computer…'; $('net').hidden = false; } else if (jammed) $('net').hidden = hostOn && link.fine(); jammed = stuck;
}, 700);

// ---- Profili: chi non è entrato si registra o accede, anche se arriva dal QR; poi si va in partita o nella home.
/** Il profilo entrato diventa il giocatore di questo telefono. */
function wearProfile(p) { me = p; libro.apri(p); soldi.apri(p); const t = tidy(p); char = t.char; look = t.look; $('name').value = p.name; store('sgomma.name', p.name); store('sgomma.char', char); store('sgomma.garage', JSON.stringify(look)); entrance.greet({ ...p, ...t }); }
function home() { tint(hue(char, look.color)); show('home'); }
function begin() { tint(charById(char) ?? CHARS[0]); entrance.note(lan ? 'Qui giochi sulla rete del Mac: i profili online non ci sono. Registrati una volta, resta su questo Mac.' : isCode(code) ? 'Per entrare in questa partita serve un profilo.' : ''); show('start0'); }
/** Profilo e Impostazioni sono due finestre di vetro sopra alla pagina, una per volta: si aprono e si chiudono dalla loro icona, e aprirne una chiude l'altra. */
function turnTab(k) {
  const was = tab; tab = k; if (was === 'profile') shutDress(); else if (was === 'prefs') { $('prefs').hidden = true; uncover(); tilt = makeTilt(); }
  if (was && !k) voice.play('close'); else if (k === 'prefs') voice.play('open');
  document.body.toggleAttribute('data-tab', !!k); for (const b of $('cima').children) { const on = b.dataset.k === k, name = b.dataset.k === 'profile' ? 'Profilo' : 'Impostazioni'; b.setAttribute('aria-expanded', on); b.setAttribute('aria-label', on ? `Chiudi ${name}` : name); }
  if (k === 'profile') profile(); else if (k === 'prefs') prefs();
}
/** Le impostazioni del telecomando: sempre le stesse, dalla home o dalla partita. */
function prefs() { $('change').hidden = !!accounts; paintAids(); paintCtl(); uncover = cover($('prefs'), $('cima')); $('prefs').hidden = false; $('options').scrollTop = 0; }
/** Nome, pilota, colore e kart. In partita il Mac li vede subito; se il pilota ce l'ha già un altro, il Mac tiene quello di prima. */
async function profile() {
  const mine = accounts && me, made = await customize({ name: $('name').value, ...(mine && me), char, look, rules, album: paintAlbum, borsa: () => (mine && me ? { monete: soldi.saldo, sbloccati: me.sbloccati } : null),
    compra: async (tipo, id) => { await soldi.invia(); const r = await accounts.compra(tipo, id); me = { ...me, ...r }; soldi.resta(r.monete); },
    save: mine ? async (p) => { wearProfile(await accounts.save(p)); if (link) hello(); } : null });
  if (made && !mine) { char = made.char; look = made.look; store('sgomma.char', char); store('sgomma.garage', JSON.stringify(look)); if (link) hello(); }
  if (tab === 'profile') turnTab(null);
  if (made && entrance && !entrance.screens.home.hidden) home();
}
/** In partita piloti e colori degli altri non si possono prendere; a squadre i colori sì. */
function rules() {
  const taken = new Set(st?.taken ?? []), busy = new Set(st?.busy ?? []); taken.delete(char); taken.delete(st?.you?.char);
  const altro = charById(char) && st?.you?.char !== char ? charById(st?.you?.char) : null;
  return { taken, busy, prestito: altro ? `${charById(char).name} ce l'ha già un altro: in questa partita guidi ${altro.name}.` : '', note: TEAMS.has(st?.mode) ? 'A squadre potete avere anche lo stesso colore.' : COLORS.some((c) => busy.has(c.id)) ? 'I colori spenti li ha già un altro.' : '' };
}
for (const b of $('cima').children) b.onclick = () => { buzz(10); turnTab(tab === b.dataset.k ? null : b.dataset.k); };
// Si chiudono anche toccando fuori, o con Esc.
addEventListener('click', (e) => { if (tab === 'prefs' && e.isTrusted && !e.target.closest?.('#prefs,#cima')) turnTab(null); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && tab === 'prefs') turnTab(null); });
const match = makeMatch({ carriera:libro.leggi, evento:libro.evento,
  garage:(team,tone)=>garageGP({libro,team,tone,char:st.you.char,hat:look.hat,send:m=>link?.send(m)}), photo: (el, more) => pose(el, st.you.char, { ...look, ...(st.tones?.[st.you.char] ? { color: st.tones[st.you.char] } : {}), ...more }), sky: () => sky('match'), giri: () => (accounts ? giriMigliori(st.gp?.l?.[0]) : null), hasGiri: () => !!accounts, line: () => aid.line, turnLine: () => $('lineOn').onclick(), brake: () => aid.brake, turnBrake: () => $('brakeOn').onclick(), send: (m) => { link?.send(m); buzz(15); if (m.t === 'start' || m.t === 'school') keepAwake(); }, last: () => { atStart = true; render(); } });
/** La pagina si è ricaricata mentre si guidava: si torna in gara, senza passare dalla home. */
const DRIVING = 'sgomma.guida'; setInterval(() => { if (!$('drive').hidden) try { sessionStorage.setItem(DRIVING, `${code} ${Date.now()}`); } catch { /* si passa dalla home */ } }, 2000);
function wasDriving() { try { const [room, at] = (sessionStorage.getItem(DRIVING) ?? '').split(' '); return isCode(code) && room === code && Date.now() - at < 60000; } catch { return false; } }
async function open() {
  try { accounts = await findAccounts(); } catch (e) { console.warn('Profili non disponibili:', e.message); }
  if (!accounts) { if (isCode(code)) enter(code); else door(); return; }
  // Il profilo resta: per rientrare basta il PIN.
  const leave = async () => { me = null; begin(); await accounts.logout(); };
  entrance = makeEntrance({
    // Chi è tornato indietro dalla home è ancora dentro: Accedi lo riporta lì. Se intanto si registra qualcun altro, esce.
    register: async () => { if (await accounts.openRegister({ customize }) && me) return leave(); begin(); },
    login: async () => { if (me) return home(); const p = await accounts.openLogin(); if (!p) return; voice.play('login'); wearProfile(p); home(); },
    tribuna: () => { spettatore = true; isCode(code) ? enter(code) : door(); },
    multi: () => { spettatore = false; isCode(code) ? enter(code) : door(); }, // chi viene dal QR non riscrive il codice
    leave,
  });
  let p = null; try { p = await accounts.current(); } catch (e) { console.warn('Profilo non letto:', e.message); }
  if (!p) return begin(); wearProfile(p); if (wasDriving()) enter(code); else home();
}
/** Via la schermata di caricamento appena la prima schermata è decisa; mai oltre qualche secondo, anche se i profili non rispondono. */
const ready = () => { const b = $('boot'); if (!b || b.classList.contains('via')) return; b.classList.add('via'); setTimeout(() => b.remove(), 800); };
 installazione();
open().finally(ready); setTimeout(ready, 6000);
