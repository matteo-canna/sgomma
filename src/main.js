import '@fontsource/lilita-one/latin-400.css';
import '@fontsource-variable/nunito/index.css';
import './main.css';
import QRCode from 'qrcode';
import { FACES, ITEMS, SPLATS } from './art.js';
import { engine, play, unlock } from './game/audio.js';
import { CHARS, charById } from './game/characters.js';
import { makeScene } from './game/scene.js';
import { DT, LAPS, makeRace, standings, step, useItem } from './game/sim.js';
import { addRace, pickTrack, ranking } from './game/series.js';
import { makeTrack, trackIcon } from './game/track.js';
import { TRACKS, trackById } from './game/tracks.js';
import { directHost } from './direct.js';
import { connect, randomCode } from './net.js';

const $ = (id) => document.getElementById(id);
const inApp = new URLSearchParams(location.search).has('app');
const PUBLIC_URL = (import.meta.env.VITE_PUBLIC_URL ?? '').replace(/\/$/, '');

// Solo in sviluppo: ?giri=1 accorcia la gara, ?pista=ghiaccio la sceglie e __race espone lo stato ai test.
const laps = () => (import.meta.env.DEV && Number(new URLSearchParams(location.search).get('giri'))) || LAPS;
if (import.meta.env.DEV) window.__race = () => ({ race, phase, players, series });
const forced = import.meta.env.DEV && new URLSearchParams(location.search).get('pista');

// ---------------------------------------------------------------- giocatori
/** pid -> { name, char, slot, on, wait, input, last } ; slot null = in attesa di posto */
const players = new Map();
const seated = () => [...players.values()].filter((p) => p.slot !== null).sort((a, b) => a.slot - b.slot);
const captain = () => seated().find((p) => p.on);
let phase = 'lobby', race, results = null, link = null;

const TRACK_IDS = TRACKS.map((t) => t.id);
let played = null; // ultima pista corsa
const series = new Map((() => { try { return JSON.parse(sessionStorage.getItem('serata')) ?? []; } catch { return []; } })());
const saveSeries = () => { try { sessionStorage.setItem('serata', JSON.stringify([...series])); } catch { /* pazienza */ } };
const votes = () => seated().filter((p) => p.on).map((p) => p.vote);
const tally = () => Object.fromEntries(TRACK_IDS.map((id) => [id, votes().filter((v) => v === id).length]));

function freeChar(want) {
  const taken = new Set(seated().map((p) => p.char));
  return (charById(want) && !taken.has(want) ? charById(want) : CHARS.find((c) => !taken.has(c.id))).id;
}
function seat(p) {
  const used = new Set(seated().map((q) => q.slot)), slot = [0, 1, 2, 3].find((s) => !used.has(s));
  if (slot === undefined) return;
  p.char = freeChar(p.want); p.slot = slot; p.wait = phase === 'count' || phase === 'race';
}
/** I telefoni in tasca si congelano senza scollegarsi: conta solo se si fanno sentire. */
function checkSilent() {
  const limit = phase === 'race' || phase === 'count' ? 2500 : 9000;
  for (const p of players.values()) if (p.on && Date.now() - p.seen > limit) { leave(p); refresh(); }
}
function sweep() {
  // A gara ferma chi se n'è andato libera il posto, e chi aspettava entra.
  if (phase === 'count' || phase === 'race') return;
  for (const [pid, p] of players) if (!p.on && Date.now() - p.left > 12000) { p.direct?.close(); players.delete(pid); }
  for (const p of players.values()) if (p.slot === null && p.on) seat(p);
}

function onPad(pid, d, reply = (o) => link.send({ to: pid, d: o })) {
  let p = players.get(pid);
  if (p) {
    p.seen = Date.now();
    if (d?.t === 'away') return leave(p);
    if (!p.on) { p.on = true; p.last = ''; const k = kartOf(p); if (k) k.auto = false; refresh(); }
  }
  if (d?.t === 'ping') return reply({ t: 'pong', n: d.n });
  if (d?.t === 'hello') {
    const name = String(d.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 12) || 'Pilota', want = String(d.char);
    if (!p) { p = { pid, slot: null, on: true, left: 0, seen: Date.now(), input: { s: 0, g: false, b: false }, last: '' }; players.set(pid, p); }
    Object.assign(p, { name, want, on: true, last: '', seq: 0, uses: Number(d.u) || 0 });
    if (p.slot === null) seat(p);
    else if (phase === 'lobby' || phase === 'end') { const mine = p.char; p.char = null; p.char = freeChar(charById(want) ? want : mine); }
    const k = kartOf(p); if (k) k.auto = false;
    return refresh();
  }
  if (!p) return;
  if (d?.t === 'rtc') {
    p.direct ??= directHost((m) => link.send({ to: pid, d: { t: 'rtc', ...m } }), (m, r) => onPad(pid, m, r));
    return p.direct.signal(d);
  }
  if (d?.t === 'in') {
    // I comandi arrivano da due strade: vale solo il più recente.
    if (!(d.q > (p.seq ?? 0))) return;
    p.seq = d.q;
    if (d.u > p.uses) { p.uses = d.u; const k = kartOf(p); if (k) useItem(race, k); }
    p.input = { s: Math.max(-1, Math.min(1, Number(d.s) || 0)), g: !!d.g, b: !!d.b };
  } else if (d?.t === 'vote' && trackById(d.k)) { p.vote = p.vote === d.k ? null : d.k; refresh(); }
  else if (d?.t === 'start' && p === captain()) startRace();
}
const kartOf = (p) => ((phase === 'count' || phase === 'race') && !p.wait && p.slot !== null ? race.karts.find((k) => k.pid === p.pid) : null);

function onNet(m) {
  if (m.t === 'open') { const here = new Set(m.pads); for (const p of players.values()) if (!here.has(p.pid)) leave(p); else p.seen = Date.now(); }
  else if (m.t === 'leave') leave(players.get(m.pid));
  else if (m.t === 'm') return onPad(m.pid, m.d);
  refresh();
}
function leave(p) {
  if (!p?.on) return;
  Object.assign(p, { on: false, left: Date.now(), input: { s: 0, g: false, b: false } });
  const k = kartOf(p); if (k) k.auto = true; // finché non torna guida il computer
}

/** Ogni telefono riceve solo il suo stato, e solo quando cambia. */
function tellPads() {
  const cap = captain(), taken = seated().map((p) => p.char), free = phase === 'lobby' || phase === 'end', count = tally();
  for (const p of players.values()) {
    if (!p.on) continue;
    const k = kartOf(p) ?? (phase === 'end' && !p.wait ? race.karts.find((x) => x.pid === p.pid) : null);
    const msg = JSON.stringify({
      t: 'st', phase, laps: laps(), cap: p === cap, full: p.slot === null, taken, res: phase === 'end' && k ? results : null, rank: phase === 'end' ? evening : null, votes: free ? count : null, vote: p.vote ?? null,
      you: p.slot === null ? null : { slot: k?.slot ?? -1, char: p.char, name: p.name, wait: p.wait && !k, pos: k?.place ?? 0, lap: k?.lap ?? 1, item: k?.item ?? null, roll: (k?.roll ?? 0) > 0, dizzy: (k?.dizzy ?? 0) > 0, fin: k?.done ?? null },
    });
    if (msg !== p.last && link.send({ to: p.pid, d: JSON.parse(msg) })) p.last = msg;
  }
}
const fx = (slot, k) => { const pid = race.karts[slot]?.pid; if (pid && players.get(pid)?.on) link.send({ to: pid, d: { t: 'fx', k } }); };

// ---------------------------------------------------------------- gara
const built = new Map();
const trackOf = (id) => { if (!built.has(id)) built.set(id, makeTrack(trackById(id))); return built.get(id); };
let track = trackOf(trackById(forced)?.id ?? TRACK_IDS[0]), evening = null;
await document.fonts.load("40px 'Lilita One'").catch(() => {});
const scene = makeScene($('game'));
let views = [{ slot: null, x: 0, y: 0, w: 1, h: 1 }], huds = [];

function demo() {
  phase = 'lobby'; results = null; evening = null;
  for (const p of players.values()) p.wait = false;
  race = makeRace(track, CHARS.map((c) => ({ char: c.id, name: c.name, human: false })), { laps: 999 });
  for (let i = 0; i < 700; i++) step(race, []);
  race.events.length = 0; scene.setRace(race); setViews(); sweep(); refresh();
}

function startRace() {
  if (phase === 'count' || phase === 'race') return;
  sweep();
  const ps = seated().filter((p) => p.on);
  if (!ps.length) return;
  for (const p of ps) { p.wait = false; p.input = { s: 0, g: false, b: false }; }
  track = trackOf(trackById(forced)?.id ?? pickTrack(TRACK_IDS, votes(), played)); played = track.id;
  for (const p of players.values()) p.vote = null;
  const rest = CHARS.filter((c) => !ps.some((p) => p.char === c.id));
  // Il computer parte davanti, le persone dietro: più sorpassi fin da subito.
  const grid = [...rest.slice(0, 4 - ps.length).map((c) => ({ char: c.id, name: c.name, human: false })), ...ps.map((p) => ({ char: p.char, name: p.name, human: true, pid: p.pid }))];
  race = makeRace(track, grid, { laps: laps() });
  race.karts.forEach((k, i) => { k.pid = grid[i].pid ?? null; });
  results = null; evening = null; phase = 'count'; lastCount = 4;
  scene.setRace(race); setViews(); refresh(); wakeUi();
}

const clock = (t) => { const m = Math.floor(t / 60), s = (t - m * 60).toFixed(2).padStart(5, '0'); return `${m}:${s}`; };
function endRace() {
  phase = 'end';
  const rows = addRace(series, standings(race).map((k) => ({ pid: k.pid, slot: k.slot, char: k.char, name: k.name, done: k.done, human: k.human }))); saveSeries();
  evening = ranking(series).slice(0, 8).map(({ name, char, pts, wins }) => ({ name, char, pts, wins }));
  results = rows.map((k) => ({ slot: k.slot, char: k.char, name: k.name, pts: k.pts, time: k.done === null ? (k.human ? 'Non arrivato' : 'In arrivo') : clock(k.done) }));
  $('table').replaceChildren(...results.map((r, i) => { const li = document.createElement('li'); li.innerHTML = `<b>${i + 1}º</b>${FACES[r.char]}<span></span><span></span><em>${r.pts ? `+${r.pts}` : ''}</em>`; const [a, b] = li.querySelectorAll('span'); a.textContent = r.name; b.textContent = r.time; return li; }));
  $('rank').replaceChildren(...evening.map((r, i) => { const li = document.createElement('li'); li.innerHTML = `<b>${i + 1}º</b>${FACES[r.char]}<span></span><em>${r.pts}</em>`; li.querySelector('span').textContent = r.name; return li; }));
  for (const p of players.values()) p.wait = p.wait && !race.karts.some((k) => k.pid === p.pid);
  refresh();
}

function setViews() {
  const hs = race.karts.filter((k) => k.human);
  if (phase === 'lobby') views = [{ slot: null, x: 0.3, y: 0, w: 0.7, h: 1 }];
  else if (hs.length === 1) views = [{ slot: hs[0].slot, x: 0, y: 0, w: 1, h: 1 }];
  else if (hs.length === 2) views = hs.map((k, i) => ({ slot: k.slot, x: i / 2, y: 0, w: 0.5, h: 1 }));
  else { views = hs.map((k, i) => ({ slot: k.slot, x: (i % 2) / 2, y: i > 1 ? 0.5 : 0, w: 0.5, h: 0.5 })); if (hs.length === 3) views.push({ slot: null, x: 0.5, y: 0.5, w: 0.5, h: 0.5 }); }
  huds = [];
  $('huds').replaceChildren();
  for (const v of views) {
    if (v.slot === null) continue;
    const k = race.karts[v.slot], el = document.createElement('div'); el.className = `hud${v.w < 1 ? ' split' : ''}${v.x > 0 ? ' r' : ''}`;
    el.style.cssText = `left:${v.x * 100}%;top:${v.y * 100}%;width:${v.w * 100}%;height:${v.h * 100}%;border-width:${v.y > 0 ? 3 : 0}px ${v.x === 0 && v.w < 1 ? 3 : 0}px ${v.y === 0 && v.h < 1 ? 3 : 0}px ${v.x > 0 ? 3 : 0}px`;
    el.innerHTML = `<div class="paint" hidden>${SPLATS}</div><div class="who">${FACES[k.char]}<span></span></div><div class="slot"></div><div class="lap"></div><div class="pos"></div><div class="msg"></div>`;
    el.querySelector('.who span').textContent = k.name; $('huds').append(el);
    huds.push({ k, slot: el.querySelector('.slot'), lap: el.querySelector('.lap'), pos: el.querySelector('.pos'), msg: el.querySelector('.msg'), paint: el.querySelector('.paint'), seen: {} });
  }
  const m = $('map'); m.hidden = phase === 'lobby';
  m.style.cssText = hs.length === 1 ? 'right:18px;bottom:54px' : hs.length === 2 ? 'left:50%;bottom:12px;transform:translateX(-50%)' : 'left:50%;top:50%;transform:translate(-50%,-50%)';
}
const setText = (h, key, val, f) => { if (h.seen[key] !== val) { h.seen[key] = val; f(val); } };
function drawHud() {
  for (const h of huds) {
    const { k } = h;
    setText(h, 'pos', k.place, (v) => { h.pos.innerHTML = `${v}<small>º</small>`; });
    setText(h, 'lap', `Giro ${k.lap}/${race.laps}`, (v) => { h.lap.textContent = v; });
    setText(h, 'item', k.item, (v) => { h.slot.innerHTML = v ? ITEMS[v].svg : ''; h.slot.classList.toggle('full', !!v); });
    setText(h, 'roll', k.roll > 0, (v) => h.slot.classList.toggle('roll', v));
    setText(h, 'paint', k.paint > 0, (v) => { h.paint.hidden = !v; });
    if (k.paint > 0) h.paint.style.opacity = Math.min(1, k.paint / 1.4);
    setText(h, 'msg', k.done !== null ? 'Traguardo!' : k.auto ? 'Telefono scollegato: guida il computer' : phase === 'count' ? track.name : k.wrong > 0.7 ? 'Contromano!' : k.dizzy > 0 ? 'Sterzo al contrario!' : k.small > 0 ? 'Rimpicciolito!' : k.lapMsg > 0 ? (k.lap === race.laps ? 'Ultimo giro!' : `Giro ${k.lap}`) : '', (v) => { h.msg.textContent = v; });
  }
}

const bounds = new Map();
const boundsOf = (track) => bounds.get(track.id) ?? bounds.set(track.id, (() => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let i = 0; i < track.N; i++) { a = Math.min(a, track.x[i]); b = Math.max(b, track.x[i]); c = Math.min(c, track.z[i]); d = Math.max(d, track.z[i]); } return { cx: (a + b) / 2, cz: (c + d) / 2, s: Math.max(b - a, d - c) }; })()).get(track.id);
function drawMap() {
  const c = $('map'); if (c.hidden) return;
  const mapBounds = boundsOf(track);
  const px = Math.round(c.clientWidth * Math.min(devicePixelRatio, 2)); if (c.width !== px) c.width = c.height = px;
  const x = c.getContext('2d'), f = (px * 0.84) / mapBounds.s, X = (v) => px / 2 - (v - mapBounds.cx) * f, Y = (v) => px / 2 - (v - mapBounds.cz) * f;
  x.clearRect(0, 0, px, px); x.beginPath(); for (let i = 0; i <= track.N; i += 6) { const j = i % track.N; i ? x.lineTo(X(track.x[j]), Y(track.z[j])) : x.moveTo(X(track.x[j]), Y(track.z[j])); } x.closePath();
  x.lineJoin = 'round'; x.strokeStyle = '#16181d'; x.lineWidth = px * 0.075; x.stroke(); x.strokeStyle = '#fff6e2'; x.lineWidth = px * 0.04; x.stroke();
  for (const k of [...race.karts].sort((a, b) => a.human - b.human)) { x.beginPath(); x.arc(X(k.x), Y(k.z), px * (k.human ? 0.042 : 0.03), 0, 7); x.fillStyle = charById(k.char).color; x.fill(); x.strokeStyle = '#16181d'; x.lineWidth = px * 0.012; x.stroke(); }
}
function bigText(t) { const b = $('big'); b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }

// ---------------------------------------------------------------- ciclo
let last = performance.now(), acc = 0, lastCount = 4, tellAt = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
  const inputs = [];
  for (const p of players.values()) { const k = kartOf(p); if (k) inputs[k.slot] = p.input; }
  while (acc >= DT) { acc -= DT; step(race, inputs); for (const k of race.karts) k.lapMsg = Math.max(0, (k.lapMsg ?? 0) - DT); events(); }
  if (phase === 'count') { const n = Math.ceil(-race.time); if (n < lastCount && n > 0) { lastCount = n; bigText(String(n)); play('count'); } if (race.time >= 0) phase = 'race'; }
  if (phase === 'race' && race.over) endRace();
  scene.sync(acc / DT, dt, now / 1000); scene.render(views, dt, now / 1000); drawHud(); drawMap();
  engine(phase === 'race' || phase === 'count' ? race.karts.filter((k) => k.human).map((k) => k.v) : []);
  if (now - tellAt > 100) { tellAt = now; checkSilent(); tellPads(); }
}
function events() {
  for (const e of race.events.splice(0)) {
    if (e.type === 'boom') scene.boom(e.x, e.z, e.big);
    if (phase === 'lobby' || phase === 'end') continue;
    const human = race.karts[e.slot]?.human;
    if (e.type === 'go') { bigText('Via!'); play('go'); }
    else if (e.type === 'zap') { play('zap'); const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
    else if (human || e.type === 'boom') play(e.type === 'use' && e.item === 'turbo' ? 'boost' : e.type);
    if (e.type === 'lap') race.karts[e.slot].lapMsg = 1.8;
    if (human && ['hit', 'pickup', 'boost', 'land', 'shrink', 'paint', 'dizzy', 'block'].includes(e.type)) fx(e.slot, e.type);
  }
}

// ---------------------------------------------------------------- schermate
let where = 'Mi collego…';
function refresh() {
  $('lobby').hidden = phase !== 'lobby'; $('end').hidden = phase !== 'end'; $('huds').hidden = phase === 'end'; if (phase === 'end') $('map').hidden = true; $('quit').hidden = phase !== 'race' && phase !== 'count';
  const ps = seated(), rest = CHARS.filter((c) => !ps.some((p) => p.char === c.id));
  $('seats').replaceChildren(...[0, 1, 2, 3].map((i) => {
    const p = ps[i], li = document.createElement('li'), c = p ? charById(p.char) : rest[i - ps.length];
    li.className = p ? (p.on ? '' : 'gone') : 'cpu'; li.innerHTML = `<div class="f">${FACES[c.id]}</div><span></span>`;
    if (p) li.firstChild.style.background = c.color;
    li.lastChild.textContent = p ? p.name : 'Computer'; return li;
  }));
  const count = tally();
  for (const box of document.querySelectorAll('.tracks')) box.replaceChildren(...TRACKS.map((t) => { const li = document.createElement('li'); li.className = count[t.id] ? 'on' : ''; li.innerHTML = `${trackIcon(t)}<span>${t.name}</span><b>${count[t.id] || ''}</b>`; return li; }));
  const ready = ps.some((p) => p.on);
  $('start').disabled = !ready; $('start').textContent = ready ? 'Inizia la gara' : 'Aspetto il primo telefono';
  $('again').disabled = !ready; $('where').textContent = where;
  if (link) tellPads();
}
setInterval(() => { sweep(); refresh(); }, 3000);
$('start').onclick = $('again').onclick = () => { unlock(); startRace(); };
$('reset').onclick = () => { series.clear(); saveSeries(); evening = []; $('rank').replaceChildren(); refresh(); };
$('back').onclick = $('quit').onclick = demo;
$('full').onclick = () => { unlock(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); };
document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? 'Riduci' : 'Schermo intero'; });
let idle; const wakeUi = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => (phase === 'race' || phase === 'count') && document.body.classList.add('idle'), 2500); };
for (const t of ['pointermove', 'pointerdown', 'keydown']) addEventListener(t, () => { wakeUi(); if (t !== 'pointermove') unlock(); });
unlock();

// ---------------------------------------------------------------- collegamento
const ss = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };
let code = ss('code'), key = ss('key');
function newRoom() { code = randomCode(); key = randomCode(24); ss('code', code); ss('key', key); }
if (!code || !key) newRoom();

async function join(origin, padOrigin, label, firstMs) {
  link?.close(); $('online').hidden = true;
  await showQr(`${padOrigin}/pad?r=${code}`);
  return new Promise((done) => {
    let settled = false; const settle = (ok) => { if (!settled) { settled = true; done(ok); } };
    link = connect(`${origin.replace(/^http/, 'ws')}/ws/${code}?role=host&key=${key}`, {
      maxFirstMs: firstMs, onmessage: onNet,
      onstate: ({ on, final, code: c }) => {
        $('net').hidden = on || !settled; $('net').textContent = 'Collegamento perso: riprovo…';
        if (on) { where = label; settle(true); }
        if (final && c === 4003) { newRoom(); join(origin, padOrigin, label, firstMs).then(settle); }
        else if (final && c === 4006) { $('net').hidden = false; $('net').textContent = 'Questa partita è aperta in un\'altra finestra.'; }
        else if (final) settle(false);
        refresh();
      },
    });
  });
}
async function showQr(url) {
  $('qr').innerHTML = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#16181d', light: '#ffffff' } });
  $('qr').querySelector('svg').setAttribute('role', 'img'); $('qr').querySelector('svg').setAttribute('aria-label', `Codice QR per collegare un telefono: ${url}`);
  $('qr').dataset.url = url;
}
async function goOnline() {
  if (!inApp) return join(location.origin, location.origin, 'Da qualsiasi rete: Wi-Fi o dati mobili.', 0);
  if (PUBLIC_URL && await join(PUBLIC_URL, PUBLIC_URL, 'Da qualsiasi rete: Wi-Fi o dati mobili.', 7000)) return;
  const { ip, port } = await (await fetch('/lan.json')).json();
  if (!ip) { where = 'Il Mac non è collegato a nessuna rete.'; $('qr').textContent = 'Collega il Mac a internet e riprova.'; $('online').hidden = false; return refresh(); }
  await join(location.origin, `http://${ip}:${port}`, 'Solo telefoni sulla stessa rete del Mac.', 0);
  $('online').hidden = !PUBLIC_URL;
}
$('online').onclick = goOnline;

demo();
requestAnimationFrame(frame);
goOnline();
