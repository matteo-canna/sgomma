// Il pianeta Moto: due ruote, si frena, si piega e si cade.
import test from 'node:test';
import assert from 'node:assert/strict';
import MOTO_PISTE from '../src/contenuti/moto.json' with { type: 'json' };
import SHAPES from '../src/contenuti/tracciati.json' with { type: 'json' };
import { CREWS, SEATS, TEAMS, assignTeams, hue, teamOf, teamsOf } from '../src/colori.js';
import { CHARS } from '../src/game/characters.js';
import { raceLine } from '../src/game/linea.js';
import { CADUTA, MOTO, andatura, gradi, inclinata, lavagna, tenuta } from '../src/game/moto.js';
import { makeMotori, nota, notaMoto } from '../src/game/motore.js';
import { danger, homeOf, mapsOf, planetById } from '../src/game/pianeti.js';
import { makeReplay } from '../src/game/replay.js';
import { DT, IDLE, makeRace, standings, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { trackById, variant } from '../src/game/tracks.js';
import { boxAperti, distacco } from '../src/game/weekend.js';

const dado = (s = 7) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, pista = (id, t = '') => makeTrack(variant(trackById(id), t)), IDS = MOTO_PISTE.map((t) => t.id);
const gara = (id, { umani = 1, n = 8, giri = 3, aid = { gas: true, steer: true, brake: true }, level = 1, seme = 7, twist = '', gomma } = {}) => makeRace(pista(id, twist), Array.from({ length: n }, (_, i) => ({ char: CHARS[i].id, name: CHARS[i].name, human: i >= n - umani, aid, gomma: i >= n - umani ? gomma : undefined })), { laps: giri, rng: dado(seme), level });
const corri = (race, guida, fino = 400) => { const eventi = {}; while (race.karts.some((k) => k.done === null) && race.time < fino) { step(race, race.karts.map((k) => (k.human ? guida(k, race) : IDLE))); for (const e of race.events.splice(0)) (eventi[e.type] ??= []).push(e); } return eventi; };
const ferme = () => ({ s: 0, g: true, b: false, e: false });
/** Una persona vera: segue la traiettoria con un attimo di ritardo e la mano che trema; `frena(k, race)` dice quando tocca il freno. */
const mano = (rng, frena = () => false) => { const coda = []; return (k, race) => { const T = race.track, l = raceLine(T), avanti = 9 + k.v * 0.36, p = T.at(k.dist + avanti, l.at(k.dist + avanti)), e = Math.atan2(p.x - k.x, p.z - k.z) - k.h, s = -Math.atan2(Math.sin(e), Math.cos(e)) * 2.6 + (rng() - 0.5) * 0.3; coda.push(Math.max(-1, Math.min(1, s))); return { s: coda.length > 8 ? coda.shift() : 0, g: true, b: frena(k, race), e: false }; }; };

test('tre piste: Mugello, Phillip Island e Portimão, con le salite, la via di fuga larga e il disegno', () => {
  assert.deepEqual(IDS, ['mugello', 'phillipisland', 'portimao']); const p = planetById('moto'); assert.deepEqual(mapsOf(p).map((m) => m.id), IDS); assert.equal(homeOf('mugello'), p); assert.ok(p.monoposto && p.moto); assert.match(danger(p.mappe[0]), /cade/);
  for (const id of IDS) { const t = pista(id), giu = Math.min(...t.hy), su = Math.max(...t.hy); assert.ok(t.pure && t.moto, id); assert.ok(t.length > 2500 && t.length < 3000, id); assert.ok(1 / Math.max(...t.curv.map(Math.abs)) > t.wall + 1, id); assert.ok(su - giu > 12, `${id}: ${su - giu}`); assert.ok(Math.max(...t.rise.map(Math.abs)) < 0.13, id); assert.ok(t.wall - t.half >= 7, id); assert.ok(SHAPES[id].length > 100); }
});
test('otto squadre con due moto a testa, e le monoposto restano com\'erano', () => {
  const p = planetById('moto'); assert.equal(CREWS.length * SEATS, 16); for (const t of CREWS) { assert.equal(t.c.length, 9, t.id); assert.ok(t.c.every((c) => /^#[0-9a-f]{6}$/.test(c)), t.id); assert.ok(t.moto); }
  const ids = assignTeams([{ char: 'orso', want: 'vulcano' }, { char: 'gatto', want: 'vulcano' }, { char: 'rana', want: 'vulcano' }, ...CHARS.slice(3, 16).map((c) => ({ char: c.id }))], p); assert.equal(new Set(ids).size, 16); assert.equal(ids.filter((i) => i.startsWith('mt-vulcano')).length, 2); for (const i of ids) assert.ok(teamOf(i)?.moto, i);
  assert.equal(teamOf('f1-rossa-1').moto, undefined); assert.equal(teamOf('mt-rossa-1'), null); assert.equal(teamsOf(p), CREWS); assert.equal(teamsOf(planetById('formula')), TEAMS); assert.equal(assignTeams([{ char: 'orso' }])[0].slice(0, 3), 'f1-'); assert.equal(hue('orso', 'mt-tramonto-2').color, '#ff6412');
});
test('in curva si passa solo fino a una certa velocità: chi arriva troppo forte allarga', () => {
  const race = gara('mugello', { n: 1, aid: { gas: true, steer: false, brake: false } }), k = race.karts[0]; race.time = 10; const raggio = (v) => { Object.assign(k, { v, h: 0, dir: 0, piega: 0, spin: 0, caduta: null, safe: 9, off: false }); let g = 0; const P = race.track.at(20, 0); for (let i = 0; i < 50; i++) { Object.assign(k, { x: P.x, z: P.z, v, idx: race.track.locate(P.x, P.z, 20), base: undefined, dist: 20, lat: 0 }); const h = k.h; step(race, [{ s: 1, g: true, b: false, e: false }]); g = Math.abs(Math.atan2(Math.sin(k.h - h), Math.cos(k.h - h))) / DT; } return v / g; };
  const piano = raggio(20), forte = raggio(50); assert.ok(forte > piano * 4, `${piano} ${forte}`); assert.ok(Math.abs(50 * 50 / forte - MOTO.tiene) < MOTO.tiene * 0.25, `${2500 / forte}`);
});
test('l\'andatura giusta rallenta prima delle curve e non chiede mai di frenare più di quanto si può', () => {
  for (const id of IDS) { const t = pista(id); let piu = 0, meno = 99, was = andatura(t, 0, MOTO.tiene, MOTO.freno); for (let d = 2; d < t.length; d += 2) { const v = andatura(t, d, MOTO.tiene, MOTO.freno); if (v < was) assert.ok((was * was - v * v) / 4 < MOTO.freno * 1.6, `${id} ${d}`); was = v; piu = Math.max(piu, v); meno = Math.min(meno, v); } assert.ok(meno > 24 && meno < 40, `${id}: ${meno}`); assert.ok(piu > 80, `${id}: ${piu}`); }
});
test('a mani ferme, con gli aiuti, si finisce la gara senza cadere e senza uscire', () => {
  for (const id of IDS) for (const twist of ['', '~specchio']) { const race = gara(id, { twist }), io = race.karts.at(-1), ev = corri(race, ferme, 260); assert.ok(io.done !== null, id); assert.equal(io.cadute, 0, id + twist); assert.ok((io.stat.grass ?? 0) < 6, `${id}${twist}: ${io.stat.grass}`); assert.equal((ev.caduta ?? []).length, 0); }
});
test('sotto la pioggia gli aiuti frenano prima: a mani ferme non si cade nemmeno lì', () => {
  for (const id of IDS) { const asciutto = gara(id, { n: 1 }), bagnato = makeRace(pista(id), [{ char: 'volpe', name: 'V', human: true, aid: { gas: true, steer: true, brake: true } }], { laps: 3, rng: dado(7), level: 1, sky: 'pioggia' }); corri(asciutto, ferme, 260); corri(bagnato, ferme, 300); const io = bagnato.karts[0]; assert.ok(io.done !== null && io.cadute === 0, `${id} ${io.cadute}`); assert.ok(io.done > asciutto.karts[0].done + 4, id); }
});
test('chi guida davvero: con la frenata assistita non cade; chi frena da sé al punto giusto va più forte; chi non frena mai finisce per terra', () => {
  const giro = {}; for (const [nome, aid, frena] of [['aiuto', { gas: true, brake: true }, undefined], ['bravo', { gas: true, brake: false }, (k, race) => k.v > andatura(race.track, k.dist, tenuta(k) * 0.93, MOTO.freno * 0.86) + 0.3], ['matto', { gas: true, brake: false }, undefined]]) { const race = gara('mugello', { n: 1, aid, gomma: 'dura' }), io = race.karts[0]; corri(race, mano(dado(3), frena), 260); giro[nome] = { t: io.tm.best.lap ?? 999, cadute: io.cadute, tutto: io.done ?? 999 }; }
  assert.equal(giro.aiuto.cadute, 0); assert.equal(giro.bravo.cadute, 0); assert.ok(giro.bravo.tutto < giro.aiuto.tutto - 1, JSON.stringify(giro)); assert.ok(giro.matto.cadute > 3 && giro.matto.tutto > giro.aiuto.tutto, JSON.stringify(giro));
});
test('caduta: si scivola, si risale girati dalla parte giusta, e per un attimo non si cade di nuovo', () => {
  const race = gara('portimao', { n: 1, aid: { gas: true, brake: false } }), k = race.karts[0]; race.time = 20; const T = race.track, p = T.at(400, T.wall - 3), h = p.h - Math.PI / 2.6; Object.assign(k, { x: p.x, z: p.z, h, dir: h, v: 45, idx: T.locate(p.x, p.z, Math.round(400 / T.step)), base: undefined, dist: 400, lat: T.wall - 3 }); const visti = []; let giu = null;
  for (let i = 0; i < 60 * 5; i++) { step(race, [ferme()]); for (const e of race.events.splice(0)) if (['caduta', 'risale'].includes(e.type)) { visti.push(e.type); if (e.type === 'caduta') giu = race.time; else { assert.ok(race.time - giu > CADUTA.giu - 0.1); assert.ok(Math.abs(k.lat) < T.half); assert.ok(Math.cos(k.h - T.at(k.dist).h) > 0.99); assert.ok(k.safe > 1.5); } } } assert.deepEqual(visti, ['caduta', 'risale']); assert.equal(k.stat.caduta, 1);
});
test('i computer sono onesti: non cadono, non escono, e i più bravi vanno più forte', () => {
  for (const id of IDS) { const t = [0, 1, 2].map((level) => { const race = gara(id, { umani: 0, n: 6, level, seme: 11 }), ev = corri(race, ferme, 260); assert.equal((ev.caduta ?? []).length, 0); for (const k of race.karts) { assert.ok(k.done !== null, id); assert.ok((k.stat.grass ?? 0) < 9, `${id} ${k.char} ${k.stat.grass}`); } return race.karts.reduce((s, k) => s + k.done, 0) / 6; }); assert.ok(t[0] > t[1] && t[1] > t[2], `${id}: ${t}`); }
});
test('niente box né safety car: le gomme durano tutta la gara, le morbide ci arrivano giuste', () => {
  for (const [gomma, da, a] of [['morbida', -0.01, 0.12], ['dura', 0.35, 0.6]]) { const race = gara('phillipisland', { gomma }), io = race.karts.at(-1); let aperti = false; const ev = corri(race, (k) => { aperti ||= boxAperti(race, k); return ferme(); }, 260); assert.equal(aperti, false); assert.equal(race.senzaSicura, true); assert.ok(!ev.box && !ev.sicura); assert.ok(io.gomma.vita >= da && io.gomma.vita < a, `${gomma} ${io.gomma.vita}`); }
});
test('piega: da fermi non ci si piega, in curva fino a una sessantina di gradi', () => {
  assert.equal(gradi({ v: 0, piega: 1 }), 0); assert.ok(gradi({ v: 40, piega: 1, presa: 1 }) >= 58); assert.ok(inclinata({ v: 40, piega: -1 }) < -0.9); const race = gara('phillipisland', { umani: 0, n: 4 }); let max = 0; corri(race, ferme, 120); race.karts.forEach((k) => { max = Math.max(max, gradi(k)); }); assert.ok(max <= 61);
});
test('la lavagna dice posizione, giri che mancano e distacchi', () => {
  const race = gara('mugello', { n: 6 }), io = race.karts.at(-1), viste = []; corri(race, (k, r) => { if (k.lap !== viste.length + 1 && k.done === null && k.lap > 1) viste.push(lavagna(r, k, standings(r), distacco)); return ferme(); }, 260);
  assert.equal(viste.length, 2); assert.deepEqual(viste.map((l) => l.mancano), [2, 1]); for (const l of viste) { assert.equal(l.p >= 1 && l.p <= 6, true); assert.ok(l.su || l.giu); for (const v of [l.su, l.giu]) if (v) assert.ok(v.nome && (v.t === null || v.t >= 0)); } void io;
});
test('il motore canta più alto di una monoposto, e il replay ricorda piega e cadute', () => {
  for (const r of [0, 0.5, 1]) assert.ok(notaMoto(r, 3) > nota(r, 3)); const race = gara('mugello'), m = makeMotori(); for (let i = 0; i < 400; i++) step(race, race.karts.map(ferme)); const { voci } = m.ascolta(race, 1 / 60); assert.ok(voci.length && voci.every((v) => v.moto && v.f > 60 && v.f < 900));
  const nastro = makeReplay(race), io = race.karts.at(-1); for (let i = 0; i < 120; i++) { step(race, race.karts.map(ferme)); io.piega = 0.7; nastro.record(); } io.done = race.time; nastro.record(); for (let i = 0; i < 90; i++) { step(race, race.karts.map(ferme)); io.piega = 0.7; nastro.record(); } const film = nastro.start(); io.piega = 0; film.play(0.2); assert.equal(io.piega, 0.7); film.stop();
});
