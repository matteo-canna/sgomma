import '@fontsource/lilita-one/latin-400.css';
import '@fontsource-variable/nunito/index.css';
import './main.css';
import QRCode from 'qrcode';
import { FACES, ITEMS, SPLATS } from './art.js';
import { lines } from './contenuti/index.js';
import { songFor, songs, teamNames } from './contenuti/schermo.js';
import { engine, hurry, music, musicTick, play, setVolume, unlock } from './game/audio.js';
import { CHARS, charById } from './game/characters.js';
import { makeCaster } from './game/comment.js';
import { makeTuner } from './game/quality.js';
import { makeScene } from './game/scene.js';
import { DT, LAPS, POINTS, makeRace, mates, standings, step, threat, useItem } from './game/sim.js';
import { CUP_RACES, addCupRace, addRace, addTeamRace, cupDone, formTeams, newCup, packSeries, pickTrack, ranking, teamPoints, turnover, unpackSeries } from './game/series.js';
import { makeTrack } from './game/track.js';
import { MOVER_NAMES, TRACKS, trackById } from './game/tracks.js';
import { directHost } from './direct.js';
import { img } from './img.js';
import { connect, randomCode } from './net.js';

const $ = (id) => document.getElementById(id);
const inApp = new URLSearchParams(location.search).has('app');
const PUBLIC_URL = (import.meta.env.VITE_PUBLIC_URL ?? '').replace(/\/$/, '');

// Solo in sviluppo: ?giri=1 accorcia la gara, ?pista=ghiaccio la sceglie e __race espone lo stato ai test.
const laps = () => (import.meta.env.DEV && Number(new URLSearchParams(location.search).get('giri'))) || LAPS;
if (import.meta.env.DEV) window.__race = () => ({ race, phase, players, series, cup, tuner });
const forced = import.meta.env.DEV && new URLSearchParams(location.search).get('pista');

// ---------------------------------------------------------------- giocatori
/** pid -> { name, char, slot, on, wait, input, last, side, aid, horns } ; slot null = in attesa di posto */
const players = new Map();
const seated = () => [...players.values()].filter((p) => p.slot !== null).sort((a, b) => a.slot - b.slot);
const captain = () => seated().find((p) => p.on);
let phase = 'lobby', race, results = null, link = null;

const TRACK_IDS = TRACKS.map((t) => t.id);
let played = null; // ultima pista corsa
const ls = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const series = unpackSeries(ls('sgomma.serata')), saveSeries = () => ls('sgomma.serata', packSeries(series));
let cup = null; // torneo in corso, o appena finito finché non parte un'altra gara
let order = null; // pid nell'ordine d'arrivo: decide chi riposa se siete più di 4
// Sfida a Coppie: due squadre da due, scelte dal telefono e completate dal computer.
const TEAM_COLORS = ['#ffd21f', '#3d8bff'];
let mode = ls('sgomma.modo') === 'coppie' ? 'coppie' : 'gara', names = null, sides = null; // sides = squadre della gara in corso
let leaving = null; // tasto d'uscita in attesa del secondo tocco
const newNames = () => { const other = teamNames.filter((n) => n !== names); names = other[Math.floor(Math.random() * other.length)]; };
newNames();
const pairs = () => mode === 'coppie', teamsNow = () => formTeams(seated().filter((p) => p.on).map((p) => ({ id: p.pid, side: p.side ?? null })));
const badge = (t) => `<i class="tm t${t}"></i>`;
const free = () => phase === 'lobby' || phase === 'end';
function setMode(m) { if (!free() || cupOn()) return; mode = m === 'coppie' ? m : 'gara'; ls('sgomma.modo', mode); play('votato', 'use'); if (phase === 'lobby') music(pairs() && songs.coppie ? 'coppie' : 'attesa'); refresh(); }
/** Rimescola le squadre: due a caso da una parte, gli altri dall'altra. */
function shuffle() { if (!free() || cupOn()) return; const ps = seated().filter((p) => p.on).sort(() => Math.random() - 0.5); ps.forEach((p, i) => { p.side = i % 2; }); newNames(); play('squadra', 'use'); refresh(); }
const cupOn = () => !!cup && !cupDone(cup);
const votes = () => seated().filter((p) => p.on).map((p) => p.vote);
const tally = () => Object.fromEntries(TRACK_IDS.map((id) => [id, votes().filter((v) => v === id).length]));

function freeChar(want) {
  const taken = new Set(seated().map((p) => p.char));
  return (charById(want) && !taken.has(want) ? charById(want) : CHARS.find((c) => !taken.has(c.id))).id;
}
function seat(p) {
  const used = new Set(seated().map((q) => q.slot)), slot = [0, 1, 2, 3].find((s) => !used.has(s));
  if (slot === undefined) return;
  p.char = freeChar(p.want); p.slot = slot; if (phase === 'lobby') play('entra', 'use'); p.wait = phase === 'count' || phase === 'race';
}
/** Chi aspetta un posto, dal primo arrivato. */
const queue = () => [...players.values()].filter((p) => p.slot === null && p.on).sort((a, b) => a.since - b.since);
/** Cambi alla prossima gara. Durante il torneo i posti restano fermi. */
function changes() {
  if (!order || cupOn() || (phase !== 'lobby' && phase !== 'end')) return { out: [], in: [] };
  return turnover(seated().map((p) => p.pid), queue().map((p) => p.pid), order);
}
function rotate() {
  const c = changes(), now = Date.now(); order = null;
  for (const pid of c.out) Object.assign(players.get(pid), { slot: null, since: now, vote: null });
  for (const pid of c.in) seat(players.get(pid));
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
    if (!p) { p = { pid, slot: null, on: true, left: 0, since: Date.now(), seen: Date.now(), input: { s: 0, g: false, b: false }, last: '' }; players.set(pid, p); }
    Object.assign(p, { name, want, on: true, last: '', seq: 0, uses: Number(d.u) || 0, horns: Number(d.h) || 0 }); setAid(p, d.aid);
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
    if (d.h > p.horns) { p.horns = d.h; honk(p); }
    if (d.u > p.uses) { p.uses = d.u; const k = kartOf(p); if (k) useItem(race, k); }
    p.input = { s: Math.max(-1, Math.min(1, Number(d.s) || 0)), g: !!d.g, b: !!d.b };
  } else if (d?.t === 'vote' && trackById(d.k)) { p.vote = p.vote === d.k ? null : d.k; if (p.vote) play('votato', 'use'); refresh(); }
  else if (d?.t === 'start' && p === captain()) startRace(!!d.cup);
  else if (d?.t === 'aid') { setAid(p, d.aid); refresh(); }
  else if (d?.t === 'side' && (d.k === 0 || d.k === 1) && free() && !cupOn()) { p.side = d.k; play('votato', 'use'); refresh(); }
  else if (d?.t === 'mode' && p === captain()) setMode(d.k);
  else if (d?.t === 'mix' && p === captain()) shuffle();
  else if (d?.t === 'vol' && p === captain()) nextVolume();
}
function setAid(p, a) { p.aid = { gas: !!a?.gas, steer: !!a?.steer }; const k = kartOf(p); if (k) k.aid = p.aid; }
function honk(p) { const k = kartOf(p), now = performance.now(); if (!k || now - (p.honked ?? 0) < 350) return; p.honked = now; play(`clacson-${k.char}`, `clacson${k.slot}`); }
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

const mateInfo = (o) => o && { n: o.name, pos: o.place };
/** Ogni telefono riceve solo il suo stato, e solo quando cambia. */
function tellPads() {
  const cap = captain(), taken = seated().map((p) => p.char), open = free(), count = tally(), turn = changes(), line = queue();
  const cupInfo = cup && { race: cup.race, of: cup.of, done: cupDone(cup) };
  const now = pairs() && open ? teamsNow().teams : null;
  const side = (p) => (now ? now.get(p.pid) : race.karts.find((k) => k.pid === p.pid)?.team) ?? null;
  const squads = pairs() ? names.map((n, t) => ({ n, who: seated().filter((p) => p.on && side(p) === t).map((p) => p.name) })) : null;
  for (const p of players.values()) {
    if (!p.on) continue;
    const k = kartOf(p) ?? (phase === 'end' && !p.wait ? race.karts.find((x) => x.pid === p.pid) : null);
    const msg = JSON.stringify({
      t: 'st', phase, laps: laps(), cap: p === cap, boss: cap?.name ?? '', full: p.slot === null, taken, cup: cupInfo, mode, squads, aid: p.aid, win: phase === 'end' && winner !== null ? { t: winner, n: sides[winner] } : null, vol: VOLUMES[vol][0], turn: turn.out.includes(p.pid) ? 'out' : turn.in.includes(p.pid) ? 'in' : null, ahead: p.slot === null ? line.indexOf(p) : 0, res: phase === 'end' && k ? results : null, rank: phase === 'end' ? evening : null, votes: open ? count : null, vote: p.vote ?? null,
      you: p.slot === null ? null : { slot: k?.slot ?? -1, char: p.char, name: p.name, wait: p.wait && !k, team: pairs() ? side(p) : null, mate: k ? mateInfo(race.karts.find((o) => mates(o, k))) ?? null : null, pos: k?.place ?? 0, lap: k?.lap ?? 1, item: k?.item ?? null, roll: (k?.roll ?? 0) > 0, dizzy: (k?.dizzy ?? 0) > 0, fin: k?.done ?? null },
    });
    if (msg !== p.last && link.send({ to: p.pid, d: JSON.parse(msg) })) p.last = msg;
  }
}
const fx = (slot, k) => { const pid = race.karts[slot]?.pid; if (pid && players.get(pid)?.on) link.send({ to: pid, d: { t: 'fx', k } }); };

// ---------------------------------------------------------------- gara
const built = new Map();
const trackOf = (id) => { if (!built.has(id)) built.set(id, makeTrack(trackById(id))); return built.get(id); };
let track = trackOf(trackById(forced)?.id ?? TRACK_IDS[0]), evening = null, winner = null;
await document.fonts.load("40px 'Lilita One'").catch(() => {});
const scene = makeScene($('game')), tuner = makeTuner((q) => scene.setQuality(q));
let sayOff; const say = makeCaster((t) => { const c = $('cast'); c.textContent = t; c.classList.add('on'); clearTimeout(sayOff); sayOff = setTimeout(() => c.classList.remove('on'), 2800); });
const hush = () => $('cast').classList.remove('on');
let views = [{ slot: null, x: 0, y: 0, w: 1, h: 1 }], huds = [];

function demo() {
  phase = 'lobby'; results = null; evening = null; cup = null; winner = null; sides = null; hush(); music(pairs() && songs.coppie ? 'coppie' : 'attesa');
  for (const p of players.values()) p.wait = false;
  race = makeRace(track, CHARS.slice(0, 4).map((c) => ({ char: c.id, name: c.name, human: false })), { laps: 999 });
  for (let i = 0; i < 700; i++) step(race, []);
  race.events.length = 0; scene.setRace(race); setViews(); sweep(); refresh();
}

function startRace(asCup = false) {
  if (phase === 'count' || phase === 'race') return;
  sweep(); rotate();
  const ps = seated().filter((p) => p.on);
  if (!ps.length) return refresh();
  if (!cupOn()) cup = asCup ? newCup() : null;
  const line = pairs() ? teamsNow() : null;
  if (cup && line) for (const p of ps) p.side = line.teams.get(p.pid); // nel torneo le squadre non cambiano
  for (const p of ps) { p.wait = false; p.input = { s: 0, g: false, b: false }; }
  track = trackOf(trackById(forced)?.id ?? pickTrack(TRACK_IDS, votes(), played)); played = track.id;
  for (const p of players.values()) p.vote = null;
  const rest = CHARS.filter((c) => !ps.some((p) => p.char === c.id));
  // Il computer parte davanti, le persone dietro: più sorpassi fin da subito.
  const grid = [...rest.slice(0, 4 - ps.length).map((c) => ({ char: c.id, name: c.name, human: false, team: line?.free.shift() })), ...ps.map((p) => ({ char: p.char, name: p.name, human: true, pid: p.pid, team: line?.teams.get(p.pid), aid: p.aid }))];
  race = makeRace(track, grid, { laps: laps() });
  race.karts.forEach((k, i) => { k.pid = grid[i].pid ?? null; });
  results = null; evening = null; winner = null; sides = line && names; phase = 'count'; lastCount = 4;
  hush(); tuner.restart(); music(songFor(track.id)); scene.setRace(race); setViews(); refresh(); wakeUi();
}

const clock = (t) => { const m = Math.floor(t / 60), s = (t - m * 60).toFixed(2).padStart(5, '0'); return `${m}:${s}`; };
function endRace() {
  phase = 'end'; hush();
  const rows = addRace(series, standings(race).map((k) => ({ pid: k.pid, slot: k.slot, char: k.char, name: k.name, done: k.done, human: k.human }))); saveSeries();
  if (cup) addCupRace(cup, rows);
  const board = cup ? ranking(cup.scores) : ranking(series), won = cup && cupDone(cup);
  const duel = sides && teamPoints(rows.map((r) => ({ ...r, team: race.karts[r.slot].team })), true), total = duel && cup && addTeamRace(cup, duel), shown = total ?? duel;
  const teamOf = (r) => race.karts.find((k) => (r.pid ? k.pid === r.pid : k.char === r.char))?.team;
  if (won && total) board.sort((a, b) => (teamOf(b) === total.win) - (teamOf(a) === total.win) || b.pts - a.pts);
  winner = duel ? (won ? total : duel).win : null;
  order = (won ? board : rows).map((r) => r.pid).filter((id) => players.has(id));
  evening = board.slice(0, 8).map(({ name, char, pts, wins }) => ({ name, char, pts, wins }));
  results = rows.map((k) => ({ slot: k.slot, char: k.char, name: k.name, cpu: !k.human, team: race.karts[k.slot].team, pts: duel && !k.human ? POINTS[rows.indexOf(k)] : k.pts, time: k.done === null ? (k.human ? 'Non arrivato' : '') : clock(k.done) }));
  $('endTitle').textContent = won && total ? `Coppa: ${sides[winner]}!` : won ? `Coppa a ${board[0].name}!` : duel && !cup ? `Vince la squadra ${sides[winner]}!` : cup ? `Torneo: gara ${cup.race} di ${cup.of}` : 'Arrivo!';
  $('rankTitle').textContent = cup ? 'Il torneo' : 'La serata'; $('boards').hidden = won; $('podium').hidden = $('trophy').hidden = !won;
  $('endTitle').classList.toggle('long', $('endTitle').textContent.length > 20);
  $('teamEnd').hidden = !duel; if (duel) $('teamEnd').innerHTML = teamLine(shown.pts, cup ? (won ? 'Torneo' : 'Totale') : '');
  if (won) podium(total ? board.map((r) => ({ ...r, team: teamOf(r) })) : board, total);
  music('arrivo', 'attesa');
  $('table').replaceChildren(...results.map((r, i) => { const li = document.createElement('li'); li.innerHTML = `<b>${i + 1}º</b>${FACES[r.char]}${r.team === null ? '' : badge(r.team)}<span></span>${r.cpu ? '<u class="cpu">CPU</u>' : ''}<span></span><em>${r.pts ? `+${r.pts}` : ''}</em>`; const [a, b] = li.querySelectorAll('span'); a.textContent = r.name; b.textContent = r.time; return li; }));
  $('rank').replaceChildren(...evening.map((r, i) => { const li = document.createElement('li'); li.innerHTML = `<b>${i + 1}º</b>${FACES[r.char]}<span></span><em>${r.pts}</em>`; li.querySelector('span').textContent = r.name; return li; }));
  for (const p of players.values()) p.wait = p.wait && !race.karts.some((k) => k.pid === p.pid);
  if (duel && (!cup || won)) newNames();
  setViews(); refresh();
}

/** « Marmitte 17 – 8 Freni a mano ». */
const teamLine = (pts, label = '') => `${label ? `<small>${label}</small>` : ''}${badge(0)}<span>${sides[0]}</span><b>${pts[0]}</b><s></s><b>${pts[1]}</b><span>${sides[1]}</span>${badge(1)}`;
/** Podio del torneo: secondo, primo, terzo e quarto a terra. A coppie: la squadra che vince al centro, l'altra ai lati. */
function podium(board, teams) {
  $('podium').replaceChildren(...(teams ? [2, 0, 1, 3] : [1, 0, 2, 3]).filter((i) => board[i]).map((n) => {
    const r = board[n], i = teams ? Number(n > 1) : n, li = document.createElement('li'); li.className = `p${i + 1}`;
    li.innerHTML = `<q></q>${FACES[r.char]}<strong></strong><div><b>${i + 1}º</b><small>${teams ? sides[r.team] : `${r.pts} punti`}</small></div>`;
    li.querySelector('strong').textContent = r.name; li.querySelector('q').textContent = i ? '' : quote(r.char, 'vittoria'); return li;
  }));
}
const quote = (char, when) => { const l = lines[char]?.[when] ?? []; return l[Math.floor(Math.random() * l.length)] ?? ''; };

function setViews() {
  const hs = race.karts.filter((k) => k.human);
  if (phase === 'end') views = [{ slot: null, on: standings(race)[0].slot, x: 0, y: 0, w: 1, h: 1 }];
  else if (phase === 'lobby') views = [{ slot: null, x: 0.3, y: 0, w: 0.7, h: 1 }];
  else if (hs.length === 1) views = [{ slot: hs[0].slot, x: 0, y: 0, w: 1, h: 1 }];
  else if (hs.length === 2) views = hs.map((k, i) => ({ slot: k.slot, x: i / 2, y: 0, w: 0.5, h: 1 }));
  else { views = hs.map((k, i) => ({ slot: k.slot, x: (i % 2) / 2, y: i > 1 ? 0.5 : 0, w: 0.5, h: 0.5 })); if (hs.length === 3) views.push({ slot: null, x: 0.5, y: 0.5, w: 0.5, h: 0.5 }); }
  document.body.classList.toggle('splitview', !free() && hs.length > 1); document.body.classList.toggle('two', hs.length === 2);
  document.body.classList.toggle('pairs', !!sides && !free()); $('teamHud').hidden = !sides || free(); teamShown = '';
  huds = [];
  $('huds').replaceChildren();
  for (const v of views) {
    if (v.slot === null) continue;
    const k = race.karts[v.slot], el = document.createElement('div'); el.className = `hud${v.w < 1 ? ' split' : ''}${v.x > 0 ? ' r' : ''}`;
    el.style.cssText = `left:${v.x * 100}%;top:${v.y * 100}%;width:${v.w * 100}%;height:${v.h * 100}%;--c:${charById(k.char).color};border-width:${v.y > 0 ? 3 : 0}px ${v.x === 0 && v.w < 1 ? 3 : 0}px ${v.y === 0 && v.h < 1 ? 3 : 0}px ${v.x > 0 ? 3 : 0}px`;
    el.innerHTML = `<div class="paint" hidden>${SPLATS}</div><div class="who">${FACES[k.char]}<span></span></div><div class="slot" hidden></div><div class="lap"></div><div class="gap"></div><div class="pos"></div><div class="alert" hidden></div><div class="msg"></div>`;
    if (k.team !== null) el.querySelector('.who').insertAdjacentHTML('beforeend', badge(k.team));
    el.querySelector('.who span').textContent = k.name; $('huds').append(el);
    huds.push({ k, el, gap: el.querySelector('.gap'), alert: el.querySelector('.alert'), slot: el.querySelector('.slot'), lap: el.querySelector('.lap'), pos: el.querySelector('.pos'), msg: el.querySelector('.msg'), paint: el.querySelector('.paint'), seen: {} });
  }
  const m = $('map'); m.hidden = phase === 'lobby';
  m.style.cssText = hs.length === 1 ? 'right:18px;bottom:54px' : hs.length === 2 ? 'left:50%;bottom:12px;transform:translateX(-50%)' : 'left:50%;top:50%;transform:translate(-50%,-50%)';
}
let teamShown = '';
const setText = (h, key, val, f) => { if (h.seen[key] !== val) { h.seen[key] = val; f(val); } };
function drawHud() {
  const line = standings(race);
  if (sides && !$('teamHud').hidden) { const { pts } = teamPoints(line), key = pts.join(); if (key !== teamShown) { teamShown = key; $('teamHud').innerHTML = teamLine(pts); } }
  for (const h of huds) {
    const { k } = h, now = performance.now();
    setText(h, 'pos', k.place, (v) => { h.pos.innerHTML = `${v}<small>º</small>`; });
    setText(h, 'lap', `Giro ${k.lap}/${race.laps}`, (v) => { h.lap.textContent = v; });
    setText(h, 'item', k.item, (v) => { if (v) h.slot.innerHTML = ITEMS[v].svg; h.slot.hidden = !v; });
    setText(h, 'roll', k.roll > 0, (v) => { h.slot.classList.toggle('roll', v); h.slot.classList.toggle('ready', !v && !!k.item); });
    setText(h, 'trouble', k.dizzy > 0 ? 'dizzy' : k.glued > 0 ? 'glued' : '', (v) => { h.el.classList.toggle('dizzy', v === 'dizzy'); h.el.classList.toggle('glued', v === 'glued'); });
    // Distacco da chi precede: si aggiorna con calma, altrimenti i decimi ballano.
    if (now > (h.gapAt ?? 0)) { h.gapAt = now + 400; const o = line[line.indexOf(k) - 1], t = o && (o.dist - k.dist) / Math.max(12, k.v); setText(h, 'gap', phase === 'race' && k.done === null && o && o.done === null ? `${o.name} a ${t < 9.95 ? t.toFixed(1).replace('.', ',') : Math.round(t)} s` : '', (v) => { h.gap.textContent = v; }); }
    const danger = k.done === null && threat(race, k), side = danger ? { '-1': '◀ Razzo!', 0: '▼ Razzo!', 1: 'Razzo! ▶' }[danger.side] : '';
    setText(h, 'alert', side, (v) => { if (v && h.alert.hidden) { play('avviso'); fx(k.slot, 'alert'); } h.alert.hidden = !v; h.alert.textContent = v; });
    setText(h, 'paint', k.paint > 0, (v) => { h.paint.hidden = !v; });
    if (k.paint > 0) h.paint.style.opacity = Math.min(0.85, k.paint / 1.4);
    setText(h, 'msg', k.done !== null ? 'Traguardo!' : k.auto ? 'Telefono scollegato: guida il computer' : phase === 'count' ? track.name : k.wrong > 0.7 ? 'Contromano!' : k.dizzy > 0 ? 'Sterzo al contrario!' : k.small > 0 ? 'Rimpicciolito!' : k.lapMsg > 0 ? (k.lap === race.laps ? 'Ultimo giro!' : `Giro ${k.lap}`) : '', (v) => { h.msg.textContent = v; });
  }
}

const bounds = new Map();
const boundsOf = (track) => bounds.get(track.id) ?? bounds.set(track.id, (() => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let i = 0; i < track.N; i++) { a = Math.min(a, track.x[i]); b = Math.max(b, track.x[i]); c = Math.min(c, track.z[i]); d = Math.max(d, track.z[i]); } return { cx: (a + b) / 2, cz: (c + d) / 2, s: Math.max(b - a, d - c) }; })()).get(track.id);
function drawMap() {
  const c = $('map'); if (c.hidden) return;
  const mapBounds = boundsOf(track);
  const px = Math.round(c.clientWidth * Math.min(devicePixelRatio, 2)); if (c.width !== px) c.width = c.height = px;
  const x = c.getContext('2d'), f = (px * 0.77) / mapBounds.s, X = (v) => px / 2 - (v - mapBounds.cx) * f, Y = (v) => px / 2 - (v - mapBounds.cz) * f;
  x.clearRect(0, 0, px, px); x.beginPath(); for (let i = 0; i <= track.N; i += 6) { const j = i % track.N; i ? x.lineTo(X(track.x[j]), Y(track.z[j])) : x.moveTo(X(track.x[j]), Y(track.z[j])); } x.closePath();
  x.lineJoin = 'round'; x.strokeStyle = '#16181d'; x.lineWidth = px * 0.075; x.stroke(); x.strokeStyle = '#fff6e2'; x.lineWidth = px * 0.04; x.stroke();
  // Persone grandi e con l'iniziale, così si riconoscono anche senza distinguere i colori.
  for (const k of [...race.karts].sort((a, b) => a.human - b.human || b.place - a.place)) {
    const R = px * (k.human ? 0.062 : 0.032), cx = X(k.x), cy = Y(k.z); x.beginPath();
    if (k.team === 1) { const q = R * 1.3; x.moveTo(cx, cy - q); x.lineTo(cx + q, cy); x.lineTo(cx, cy + q); x.lineTo(cx - q, cy); x.closePath(); } else x.arc(cx, cy, R, 0, 7);
    x.lineJoin = 'round'; x.strokeStyle = '#16181d'; x.lineWidth = px * (k.human ? 0.045 : 0.02); x.stroke(); if (k.human) { x.strokeStyle = k.team === null ? '#ffffff' : TEAM_COLORS[k.team]; x.lineWidth = px * 0.022; x.stroke(); }
    x.fillStyle = charById(k.char).color; x.fill();
    if (k.human) { x.font = `${Math.round(R * 1.5)}px 'Lilita One'`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = R * 0.42; x.strokeStyle = '#16181d'; x.strokeText(k.name[0].toUpperCase(), cx, cy + R * 0.08); x.fillStyle = '#fff'; x.fillText(k.name[0].toUpperCase(), cx, cy + R * 0.08); }
  }
}
function bigText(t) { const b = $('big'); b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }

// ---------------------------------------------------------------- ciclo
let last = performance.now(), acc = 0, lastCount = 4, tellAt = 0, opened = false;
function frame(now) {
  requestAnimationFrame(frame);
  const real = (now - last) / 1000, dt = Math.min(0.1, real); last = now; acc += dt;
  if (phase === 'race') tuner.frame(real);
  musicTick();
  const inputs = [];
  for (const p of players.values()) { const k = kartOf(p); if (k) inputs[k.slot] = p.input; }
  while (acc >= DT) { acc -= DT; step(race, inputs); for (const k of race.karts) k.lapMsg = Math.max(0, (k.lapMsg ?? 0) - DT); events(); }
  if (phase === 'count') { const n = Math.ceil(-race.time); if (n < lastCount && n > 0) { lastCount = n; bigText(String(n)); play(`conto${n}`, 'count'); } if (race.time >= 0) { phase = 'race'; opened = false; } }
  // La partenza si commenta quando c'è davvero qualcuno in testa.
  if (phase === 'race' && !opened && race.time > 2.2) { opened = true; say('partenza', standings(race)[0].name, race.time); }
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
    if (e.type === 'go') { bigText('Via!'); play('via', 'go'); }
    else if (e.type === 'overtake' || e.type === 'lead') { if (human) { play(e.type === 'lead' ? 'primo' : 'sorpasso'); say('sorpasso', race.karts[e.slot].name, race.time); } }
    else if (e.type === 'zap') { play('zap'); const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
    else if (human || e.type === 'boom') play(...(e.type === 'use' ? [e.item === 'turbo' ? 'boost' : e.item, 'use'] : [e.type]));
    if (e.type === 'push' && human) { play('spinta', 'boost'); say('spinta', race.karts[e.slot].name, race.time); }
    if (e.type === 'glue' && human) say('colla', race.karts[e.slot].name, race.time);
    if (e.type === 'hit' && human) { const name = race.karts[e.slot].name, m = track.mover; if (e.by !== 'mover') say(e.by === 'molla' ? 'molla' : 'colpito', name, race.time); else { play({ palla: 'neve' }[m] ?? m); say(m === 'pecora' ? m : 'ostacolo', name, race.time, MOVER_NAMES[m]); } }
    if (e.type === 'lap') { const k = race.karts[e.slot]; k.lapMsg = 1.8; if (human && k.lap === race.laps && race.laps > 1) { hurry(); say('ultimogiro', k.name, race.time); } }
    if (e.type === 'finish' && race.karts[e.slot].place === 1) say('vittoria', race.karts[e.slot].name, race.time);
    if (human && ['hit', 'pickup', 'boost', 'land', 'shrink', 'paint', 'dizzy', 'block', 'glue', 'push'].includes(e.type)) fx(e.slot, e.type);
  }
}

// ---------------------------------------------------------------- schermate
let where = 'Mi collego…';
function refresh() {
  document.body.classList.toggle('racing', phase === 'race' || phase === 'count');
  $('lobby').hidden = phase !== 'lobby'; $('end').hidden = phase !== 'end'; $('huds').hidden = phase === 'end'; if (phase === 'end') $('map').hidden = true; $('quit').hidden = phase !== 'race' && phase !== 'count';
  const squad = pairs() ? teamsNow() : null, spare = [...(squad?.free ?? [])];
  const ps = seated(), rest = CHARS.filter((c) => !ps.some((p) => p.char === c.id));
  $('seats').replaceChildren(...[0, 1, 2, 3].map((i) => {
    const p = ps[i], li = document.createElement('li'), c = p ? charById(p.char) : rest[i - ps.length];
    li.className = p ? (p.on ? '' : 'gone') : 'cpu'; li.innerHTML = `<div class="f">${FACES[c.id]}</div><span></span>`;
    if (p) li.firstChild.style.background = c.color; else li.firstChild.insertAdjacentHTML('beforeend', '<u class="cpu">CPU</u>');
    const t = squad ? (p ? squad.teams.get(p.pid) : spare.shift()) : null; if (t !== null && t !== undefined) { li.classList.add(`s${t}`); li.firstChild.insertAdjacentHTML('beforeend', badge(t)); }
    li.lastChild.textContent = p ? p.name : c.name; return li;
  }));
  const count = tally();
  const top = Math.max(...Object.values(count));
  for (const box of document.querySelectorAll('.tracks')) box.replaceChildren(...TRACKS.map((t) => { const li = document.createElement('li'); li.className = count[t.id] && count[t.id] === top ? (Object.values(count).filter((n) => n === top).length > 1 ? 'tie' : 'on') : ''; li.style.backgroundImage = `url(${img(t.id)})`; li.innerHTML = `<span>${t.name}</span><b>${ps.filter((p) => p.on && p.vote === t.id).map((p) => `<i style="background:${charById(p.char).color}"></i>`).join('')}</b>`; return li; }));
  const ready = ps.some((p) => p.on);
  $('start').disabled = !ready; $('start').textContent = ready ? 'Inizia la gara' : 'Aspetto il primo telefono';
  $('mode').hidden = !ready; $('mode').innerHTML = pairs() ? `<span>A coppie:</span> ${badge(0)}${names[0]} – ${names[1]}${badge(1)}` : 'Si gioca: tutti contro tutti';
  $('cup').hidden = !ready; $('cupAgain').hidden = cupOn();
  $('again').disabled = !ready; $('again').textContent = cupOn() ? 'Prossima gara' : cup ? 'Gara singola' : 'Rivincita';
  if (!leaving) $('back').textContent = cupOn() ? 'Abbandona il torneo' : 'Torna al QR'; if (!leaving) $('quit').textContent = cupOn() ? 'Abbandona il torneo' : 'Esci dalla gara'; $('reset').hidden = cupOn();
  const c = changes(), listed = (l) => l.map((id) => players.get(id).name).join(', '), wait = queue().length;
  const text = c.in.length ? `Prossima gara: tocca a ${listed(c.in)}. Riposa ${listed(c.out)}.` : wait && cupOn() ? `In attesa: ${wait}. Entrano a fine torneo.` : wait ? `In attesa: ${wait}. Entrano dopo la prossima gara.` : '';
  for (const el of document.querySelectorAll('.turns')) { el.hidden = !text; el.textContent = text; }
  const night = ranking(series).slice(0, 3); $('night').hidden = !night.length; $('nightText').textContent = `Serata in corso: ${night.map((r) => `${r.name} ${r.pts}`).join(' · ')}`;
  $('where').textContent = where;
  if (link) tellPads();
}
setInterval(() => { sweep(); refresh(); }, 3000);
$('start').onclick = $('again').onclick = () => { unlock(); startRace(); };
$('cup').onclick = $('cupAgain').onclick = () => { unlock(); startRace(true); };
$('cup').textContent = $('cupAgain').textContent = `Torneo di ${CUP_RACES} gare`;
// Un tocco per sbaglio non deve cancellare la serata: serve la conferma.
for (const id of ['reset', 'fresh']) { const b = $(id), text = b.textContent; let sure; b.onclick = () => {
  if (!sure) { b.textContent = 'Sicuro? Tocca ancora'; sure = setTimeout(() => { sure = null; b.textContent = text; }, 3000); return; }
  clearTimeout(sure); sure = null; b.textContent = text; wipe();
}; }
const wipe = () => { series.clear(); saveSeries(); if (!cup) { evening = []; $('rank').replaceChildren(); } refresh(); };
const VOLUMES = [['pieno', 1], ['basso', 0.35], ['spento', 0]];
let vol = Math.max(0, VOLUMES.findIndex(([n]) => n === ls('sgomma.audio')));
function applyVolume() { setVolume(VOLUMES[vol][1]); $('audio').textContent = `Audio: ${VOLUMES[vol][0]}`; }
function nextVolume() { vol = (vol + 1) % VOLUMES.length; ls('sgomma.audio', VOLUMES[vol][0]); applyVolume(); play('votato', 'use'); }
$('audio').onclick = () => { unlock(); nextVolume(); }; applyVolume(); $('trophy').src = img('coppa');
$('mode').onclick = () => { unlock(); setMode(pairs() ? 'gara' : 'coppie'); };
// Uscire a metà torneo lo cancella: anche qui serve un secondo tocco.
for (const id of ['back', 'quit']) $(id).onclick = () => {
  const go = !cupOn() || leaving?.id === id; clearTimeout(leaving?.timer); leaving = null;
  if (go) return demo();
  leaving = { id, timer: setTimeout(() => { leaving = null; refresh(); }, 3000) }; refresh(); $(id).textContent = 'Sicuro? Tocca ancora';
};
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

$('version').textContent = `Versione ${import.meta.env.VITE_VERSIONE}`;
demo();
requestAnimationFrame(frame);
goOnline();
document.documentElement.dataset.pronto = '1'; // l'app Mac controlla che il gioco sia partito
