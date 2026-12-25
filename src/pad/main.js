import '@fontsource/lilita-one/latin-400.css';
import '@fontsource-variable/nunito/index.css';
import './pad.css';
import { FACES, ITEMS } from '../art.js';
import { lines } from '../contenuti/index.js';
import { CHARS, charById } from '../game/characters.js';
import { TRACKS } from '../game/tracks.js';
import { directPad } from '../direct.js';
import { img } from '../img.js';
import { connect } from '../net.js';
import { makeLead, makeTilt } from './steer.js';

const $ = (id) => document.getElementById(id);
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const code = (new URLSearchParams(location.search).get('r') ?? '').toUpperCase();

let pid = store('sgomma.pid');
if (!pid) { pid = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); store('sgomma.pid', pid); }
let char = store('sgomma.char'), entered = false, hostOn = false, st = null, link = null;
if (!charById(char)) char = null;
$('name').value = store('sgomma.name') ?? '';

function show(id) { for (const s of ['join', 'wait', 'drive', 'stop']) $(s).hidden = s !== id; if (id !== 'drive') release(); }
function fail(title, text, retry = true) { $('stopTitle').textContent = title; $('stopText').textContent = text; $('retry').hidden = !retry; show('stop'); }

// ---- Scelta di nome e personaggio
for (const c of CHARS) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.id = c.id; b.style.setProperty('--c', c.color);
  b.innerHTML = `${FACES[c.id]}<span><b>${c.name}</b><small>${c.trait}</small></span>`;
  b.onclick = () => { char = c.id; paintChars(); };
  $('chars').append(b);
}
for (const t of TRACKS) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.id = t.id; b.style.backgroundImage = `url(${img(t.id)})`; b.innerHTML = `<span>${t.name}</span><b></b>`;
  b.onclick = () => { link.send({ t: 'vote', k: t.id }); buzz(15); };
  $('tracks').append(b);
}
function paintChars() {
  const taken = new Set(st?.taken ?? []);
  if (st?.you) taken.delete(st.you.char);
  if (taken.has(char)) char = null;
  for (const b of $('chars').children) { b.disabled = taken.has(b.dataset.id); b.setAttribute('aria-pressed', b.dataset.id === char); }
}
// Aiuti facoltativi, ricordati dal telefono: comodi per i più piccoli.
const aid = { gas: store('sgomma.gas') === '1', steer: store('sgomma.guida') === '1' };
let seq = 0, uses = 0, horns = 0;
const hello = () => { seq = 0; link.send({ t: 'hello', name: store('sgomma.name') || $('name').value, char, u: uses, h: horns, aid }); if (!direct.alive()) direct.start(); };
const direct = directPad((m) => link.send({ t: 'rtc', ...m }), (d) => { if (d.t === 'pong') showMs(d.n); });
let msAt = 0, rtt = 0;
function showMs(n) { const t = performance.now(); rtt += (t - n - rtt) * (rtt ? 0.3 : 1); if (t - msAt > 900) { msAt = t; $('dot').className = rtt < 90 ? '' : rtt < 200 ? 'mid' : 'slow'; } }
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
$('cup').onclick = () => { link.send({ t: 'start', cup: true }); keepAwake(); };
$('audio').onclick = () => { link.send({ t: 'vol' }); buzz(15); };
$('mode').onclick = () => { link.send({ t: 'mode', k: st?.mode === 'coppie' ? 'gara' : 'coppie' }); buzz(15); };
$('mix').onclick = () => { link.send({ t: 'mix' }); buzz(15); };
for (const b of $('squads').querySelectorAll('button')) b.onclick = () => { link.send({ t: 'side', k: Number(b.dataset.t) }); buzz(15); };
for (const [id, key, slot] of [['autogas', 'gas', 'sgomma.gas'], ['assist', 'steer', 'sgomma.guida']]) $(id).onclick = () => { aid[key] = !aid[key]; store(slot, aid[key] ? '1' : '0'); link.send({ t: 'aid', aid }); buzz(15); render(); };
$('retry').onclick = () => location.reload();

// ---- Stato mandato dal gioco
function render() {
  paintChars();
  if (!hostOn && st) { $('net').textContent = 'Il gioco sul Mac non risponde. Aspetto…'; $('net').hidden = false; }
  if (!entered) return show('join');
  if (!st?.you) {
    if (st?.full) { $('me').innerHTML = ''; wait(st.turn === 'in' ? 'Tocca a te!' : 'Sei in attesa', st.turn === 'in' ? 'Entri alla prossima gara: preparati.' : st.cup && !st.cup.done ? 'È in corso un torneo: entri appena finisce.' : st.ahead ? `Ne hai ${st.ahead} davanti. Poi tocca a te.` : 'Si corre in 4: entri dopo questa gara.'); } else wait('Entro in gara…', '');
    return;
  }
  const { you, phase } = st, c = charById(you.char);
  document.documentElement.style.setProperty('--me', c.color);
  if ((phase === 'count' || phase === 'race') && !you.wait && you.fin === null) {
    if ($('drive').hidden) { show('drive'); $('hint').textContent = tilting ? 'Inclina il telefono per sterzare' : 'Trascina qui per sterzare'; $('hint').hidden = false; tilt = makeTilt(); layout(); }
    if ($('face').dataset.k !== you.char) { $('face').dataset.k = you.char; $('face').innerHTML = FACES[you.char]; }
    $('myname').textContent = you.name;
    stage.dataset.team = you.team ?? ''; $('mate').hidden = !you.mate || you.dizzy; $('mate').textContent = you.mate ? `con ${you.mate.n} ${you.mate.pos}º` : '';
    if ($('gas').textContent !== (aid.gas ? 'Auto' : 'Gas')) $('gas').textContent = aid.gas ? 'Auto' : 'Gas';
    $('pos').textContent = phase === 'count' ? 'Pronti…' : `${you.pos}º`;
    $('lap').textContent = you.dizzy ? 'Sterzo al contrario!' : `Giro ${you.lap}/${st.laps}`;
    $('item').className = `btn${you.item ? ' full' : ''}${you.roll ? ' roll' : you.item ? ' ready' : ''}${$('item').classList.contains('on') ? ' on' : ''}`;
    if ($('item').dataset.k !== `${you.item}`) { $('item').dataset.k = `${you.item}`; $('item').firstElementChild.innerHTML = ITEMS[you.item]?.svg ?? ''; }
    return;
  }
  $('me').innerHTML = FACES[you.char];
  if (st.res) wait(st.win ? (st.win.t === you.team ? 'La tua squadra ha vinto!' : `Vince la squadra ${st.win.n}`) : you.pos === 1 ? 'Hai vinto!' : `${you.pos}º posto`, st.turn === 'out' ? 'La prossima la salti: fai giocare chi aspetta.' : st.cap ? 'Quando siete pronti, dai tu il via.' : `La prossima la fa partire ${st.boss}.`);
  else if (you.fin !== null) wait(`${you.pos}º al traguardo!`, 'Aspettiamo che arrivino gli altri.');
  else if (you.wait) wait('Gara in corso', 'Corri dalla prossima!');
  else wait(`Ci sei, ${you.name}!`, st.cap ? 'Quando ci siete tutti, dai tu il via.' : `Tieni il telefono in orizzontale. La gara la fa partire ${st.boss}.`);
}
function wait(title, text) {
  $('waitTitle').textContent = title; $('waitText').textContent = text;
  const free = st?.phase === 'lobby' || st?.phase === 'end';
  $('start').hidden = !(st?.you && st.cap && free); $('start').textContent = st?.cup && !st.cup.done ? 'Prossima gara' : st?.phase === 'end' ? 'Rivincita' : 'Inizia la gara';
  $('cup').hidden = $('start').hidden || !!(st.cup && !st.cup.done);
  $('audio').hidden = $('start').hidden; $('audio').textContent = `Audio: ${st?.vol ?? ''}`;
  $('steer').hidden = !(st?.you && free && canTilt); $('steer').textContent = tilting ? 'Sterzo: inclinando' : 'Sterzo: col dito';
  const seat = !!(st?.you && free), locked = !!(st?.cup && !st.cup.done), pairs = st?.mode === 'coppie';
  $('autogas').hidden = $('assist').hidden = !seat; $('autogas').textContent = `Gas automatico: ${aid.gas ? 'sì' : 'no'}`; $('assist').textContent = `Sterzo assistito: ${aid.steer ? 'sì' : 'no'}`;
  $('mode').hidden = $('start').hidden || locked; $('mode').textContent = pairs ? 'Si gioca a coppie: cambia' : 'Tutti contro tutti: gioca a coppie';
  $('mix').hidden = $('mode').hidden || !pairs; $('squads').hidden = !(seat && st.squads && !locked);
  if (st?.squads) for (const b of $('squads').querySelectorAll('button')) { const t = Number(b.dataset.t), q = st.squads[t]; b.setAttribute('aria-pressed', st.you?.team === t); b.firstChild.textContent = q.n; b.lastChild.textContent = q.who.join(' e ') || 'Computer'; }
  paintQuote();
  $('change').hidden = !(st?.you && free);
  $('vote').hidden = !(st?.you && st.votes);
  if (st?.votes) for (const b of $('tracks').children) { b.setAttribute('aria-pressed', st.vote === b.dataset.id); b.lastChild.textContent = st.votes[b.dataset.id] || ''; }
  const rank = st?.rank?.length > 1 ? st.rank : null;
  $('evening').hidden = !rank; $('evening').textContent = rank ? `${st.cup ? (st.cup.done ? 'Torneo finito' : `Torneo ${st.cup.race}/${st.cup.of}`) : 'Serata'}: ${rank.slice(0, 4).map((r) => `${r.name} ${r.pts}`).join(' · ')}` : '';
  $('results').hidden = !st?.res;
  $('results').replaceChildren(...(st?.res ?? []).map((r, i) => {
    const li = document.createElement('li'); li.classList.toggle('me', r.slot === st.you?.slot); if (r.team !== null) li.dataset.team = r.team;
    for (const [tag, text2] of [['b', `${i + 1}º`], ['i', r.cpu ? `${r.name} (CPU)` : r.name], ['span', r.time], ['u', r.pts ? `+${r.pts}` : '']]) { const e = document.createElement(tag); e.textContent = text2; e.style.fontStyle = 'normal'; li.append(e); }
    return li;
  }));
  show('wait');
}

// Una battuta del personaggio per chi vince e per chi arriva ultimo: scelta una volta per gara.
let quoted = null;
function paintQuote() {
  const { res, you } = st ?? {}, key = res && you ? JSON.stringify(res) : null;
  if (key !== quoted) { quoted = key; const all = key ? lines[you.char]?.[{ 0: 'vittoria', [res.length - 1]: 'ultimo' }[res.findIndex((r) => r.slot === you.slot)]] ?? [] : []; $('quote').textContent = all[Math.floor(Math.random() * all.length)] ?? ''; }
  $('quote').hidden = !$('quote').textContent;
}

// ---- Sterzo inclinando il telefono (serve una pagina sicura: non c'è sulla sola rete locale)
const canTilt = isSecureContext && 'DeviceMotionEvent' in window && navigator.maxTouchPoints > 0;
let tilting = canTilt && store('sgomma.tilt') === '1', tilt = makeTilt(), hearing = false;
async function askTilt() {
  let ok = true; // iPhone chiede il permesso, e solo dopo un tocco
  try { if (DeviceMotionEvent.requestPermission) ok = await DeviceMotionEvent.requestPermission() === 'granted'; } catch { ok = false; }
  if (!ok) { tilting = false; store('sgomma.tilt', '0'); render(); $('waitText').textContent = 'Il telefono non dà il permesso per il movimento: si sterza col dito.'; return; }
  if (!hearing) { hearing = true; addEventListener('devicemotion', onMotion); }
}
function onMotion(e) {
  if (!tilting || $('drive').hidden || steerTouch.id !== null || !e.accelerationIncludingGravity) return;
  const s = tilt(e.accelerationIncludingGravity); if (s === null) return;
  const next = input.s + (s - input.s) * 0.4; input.s = s === 0 && Math.abs(next) < 0.02 ? 0 : Math.abs(s) === 1 && Math.abs(next) > 0.97 ? s : next;
  refresh();
}
$('steer').onclick = () => { tilting = !tilting; store('sgomma.tilt', tilting ? '1' : '0'); if (tilting) askTilt(); render(); };

// ---- Comandi: sterzo a trascinamento a sinistra, tasti a destra
const stage = $('stage'), BUTTONS = ['gas', 'drift', 'item', 'horn'], circles = {};
let turned = false, W = 0, H = 0;
const steerTouch = { id: null, x0: 0 }, rightTouches = new Map();
const input = { s: 0, g: false, b: false };

function layout() {
  const vw = innerWidth, vh = innerHeight;
  turned = vh > vw; stage.classList.toggle('turned', turned);
  [W, H] = turned ? [vh, vw] : [vw, vh];
  const R = W * 0.52, off = W * 0.48, big = Math.min(H * 0.5, R * 0.5);
  // Gas e derapata si toccano: un pollice solo può premerli insieme.
  const pos = { gas: [R - big * 0.72, H - big * 0.72, big], drift: [R - big * 1.68, H - big * 0.62, big * 0.86], item: [R - big * 1.3, H - big * 1.58, big * 0.68], horn: [R - big * 0.38, H - big * 1.62, big * 0.42] };
  for (const [k, [x, y, d]] of Object.entries(pos)) {
    circles[k] = { x: off + x, y, r: d / 2 };
    $(k).style.cssText = `--x:${x}px;--y:${y}px;--d:${d}px`;
  }
}
addEventListener('resize', layout);
const local = (e) => (turned ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY });

function pressed(p) {
  const hits = BUTTONS.filter((k) => Math.hypot(p.x - circles[k].x, p.y - circles[k].y) < circles[k].r * 1.16);
  if (hits.length) return hits;
  return [BUTTONS.reduce((a, b) => (Math.hypot(p.x - circles[a].x, p.y - circles[a].y) - circles[a].r < Math.hypot(p.x - circles[b].x, p.y - circles[b].y) - circles[b].r ? a : b))];
}
function refresh() {
  const on = new Set([...rightTouches.values()].flat());
  if (on.has('horn') && !$('horn').classList.contains('on')) horns++;
  if (on.has('item') && !$('item').classList.contains('on')) { uses++; buzz(15); }
  for (const k of BUTTONS) $(k).classList.toggle('on', on.has(k));
  input.g = on.has('gas'); input.b = on.has('drift');
  $('wheel').style.transform = `rotate(${input.s * 95}deg)`;
  push();
}
const range = () => Math.min(90, W * 0.11);
$('drive').addEventListener('pointerdown', (e) => {
  e.preventDefault(); $('drive').setPointerCapture?.(e.pointerId);
  const p = local(e);
  if (p.x < W * 0.48) { if (steerTouch.id === null) { steerTouch.id = e.pointerId; steerTouch.x0 = p.x; $('hint').hidden = true; } } else rightTouches.set(e.pointerId, pressed(p));
  refresh();
});
$('drive').addEventListener('pointermove', (e) => {
  const p = local(e);
  if (e.pointerId === steerTouch.id) {
    const r = range(); let d = (p.x - steerTouch.x0) / r;
    // Se il dito va oltre il massimo, il centro lo segue: invertire è immediato.
    if (Math.abs(d) > 1) { steerTouch.x0 = p.x - Math.sign(d) * r; d = Math.sign(d); }
    input.s = Math.abs(d) < 0.06 ? 0 : Math.sign(d) * Math.abs(d) ** 1.25;
  } else if (rightTouches.has(e.pointerId)) rightTouches.set(e.pointerId, pressed(p));
  else return;
  refresh();
});
const up = (e) => {
  if (e.pointerId === steerTouch.id) { steerTouch.id = null; input.s = 0; }
  rightTouches.delete(e.pointerId); refresh();
};
$('drive').addEventListener('pointerup', up); $('drive').addEventListener('pointercancel', up);
function release() { steerTouch.id = null; rightTouches.clear(); input.s = 0; input.g = input.b = false; for (const k of BUTTONS) $(k).classList.remove('on'); $('wheel').style.transform = ''; }
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (!$('drive').hidden) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { 
  if (!link) return;
  if (document.hidden) { release(); push(true); link.send({ t: 'away' }); return; }
  // Al rientro chiedo subito una risposta: se non arriva, la connessione è morta e ne apro un'altra.
  const asked = Date.now(); keepAwake(); push(true);
  link.send({ t: 'ping', n: performance.now() });
  setTimeout(() => { if (lastMsg < asked && !document.hidden) link.reset(); }, 1500);
});

// Al massimo ~40 invii al secondo, sempre con l'ultimo valore.
let sentAt = 0, last = '', queued = null; const lead = makeLead();
function push(force) {
  if ($('drive').hidden || !link) return;
  const now = performance.now(), late = 25 - (now - sentAt);
  if (late > 0 && !force) { queued ??= setTimeout(() => { queued = null; push(); }, late); return; }
  // Passando da internet il comando arriva tardi: mando dove sarà il dito, non dov'è.
  const s = lead(input.s, now / 1000, direct.alive() ? 0 : rtt / 2000);
  const msg = { t: 'in', s: Math.round(s * 100) / 100, g: input.g, b: input.b, u: uses, h: horns }, key = JSON.stringify(msg);
  if (Math.abs(s - input.s) > 0.01) queued ??= setTimeout(() => { queued = null; push(); }, 50); // il dito si è fermato? si corregge subito
  if (key === last && !force) return;
  sentAt = now; last = key; msg.q = ++seq;
  if (!(direct.alive() && direct.send(msg))) link.send(msg);
}
// Il canale diretto può perdere un messaggio: lì ripeto lo stato più spesso.
let beat = 0;
setInterval(() => { if (!document.hidden && (direct.alive() || ++beat % 4 === 0)) push(true); }, 100);
setInterval(() => { if (!document.hidden && entered) { direct.send({ t: 'ping', n: performance.now() }); direct.check(); } }, 400);
const buzz = (ms) => navigator.vibrate?.(ms);

let lock = null;
async function keepAwake() { try { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } catch { /* non disponibile */ } }

// ---- Rete
let lastMsg = Date.now();
if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) fail('Inquadra il QR', 'Apri il gioco sul Mac e inquadra il codice con la fotocamera del telefono.', false);
else {
  show('join'); paintChars();
  link = connect(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${code}?role=pad&pid=${pid}`, {
    onstate: ({ on, final, code: c }) => {
      $('net').textContent = 'Mi ricollego…'; $('net').hidden = on || !!final;
      if (on) { lastMsg = Date.now(); last = ''; if (entered) hello(); }
      if (!final) return;
      if (c === 4005) fail('Partita piena', 'Troppi telefoni collegati a questa partita.');
      else if (c === 4006) fail('Aperto altrove', 'Il telecomando è aperto in un\'altra scheda di questo telefono.');
      else fail('Partita non trovata', 'Controlla che il gioco sia aperto sul Mac, poi inquadra di nuovo il QR.');
    },
    onmessage: (m) => {
      lastMsg = Date.now();
      if (m.t === 'host') { hostOn = m.on; if (m.on) { $('net').hidden = true; if (entered) hello(); } render(); return; }
      const d = m.d;
      if (d.t === 'st') { st = d; $('net').hidden = hostOn; render(); }
      else if (d.t === 'pong') { if (!direct.alive()) showMs(d.n); }
      else if (d.t === 'rtc') direct.signal(d);
      else if (d.t === 'fx') buzz({ hit: [80, 40, 120], shrink: [40, 30, 40, 30, 40], dizzy: [60, 40, 60], paint: 90, glue: [30, 30, 30, 30, 90], push: [25, 25, 120], alert: [50, 40, 50] }[d.k] ?? 35);
    },
  });
  setInterval(() => {
    if (document.hidden) return;
    link.send({ t: 'ping', n: performance.now() });
    // Risposte sparite: la rete è cambiata sotto i piedi (es. da Wi-Fi a 5G).
    if (hostOn && !document.hidden && Date.now() - lastMsg > 7000) { lastMsg = Date.now(); link.reset(); }
  }, 2000);
}
