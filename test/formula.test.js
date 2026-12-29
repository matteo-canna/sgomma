// Il pianeta Formula: i 23 circuiti del 2026, le undici scuderie, le monoposto.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SEATS, TEAMS, assignTeams, hue, teamOf } from '../src/colori.js';
import FORMULA from '../src/contenuti/formula.json' with { type: 'json' };
import MOTO from '../src/contenuti/moto.json' with { type: 'json' };
import pieces from '../src/contenuti/lontani.json' with { type: 'json' };
import { CHARS } from '../src/game/characters.js';
import { mapsOf, planetById } from '../src/game/pianeti.js';
import { recipeOf } from '../src/game/ricca/ricette.js';
import { makeRace, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { variant } from '../src/game/tracks.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }, crew = (n) => CHARS.slice(0, n).map((c) => ({ char: c.id, name: c.name, human: false }));
test('formula: 23 circuiti in ordine di calendario, ognuno col suo aspetto e la sua foto', () => {
  assert.equal(FORMULA.length, 23); assert.deepEqual(mapsOf(planetById('formula')).map((m) => m.id), FORMULA.map((t) => t.id)); assert.equal(FORMULA[0].id, 'melbourne'); assert.equal(FORMULA.at(-1).id, 'yasmarina');
  for (const t of FORMULA) { const r = recipeOf(makeTrack(t)); assert.equal(r.id, t.id); assert.ok(r.f1 && r.crowd.length && r.seats.length === 2, t.id); for (const a of r.atlas) assert.ok(pieces[a], `${t.id}: ${a}`); assert.ok(readFileSync(new URL(`../src/img/${t.id}.webp`, import.meta.url)).length < 60e3, t.id); }
});
for (const d of FORMULA) test(`${d.id}: curve percorribili, tratti separati, partenza in piano, pendenze giuste`, () => {
  const t = makeTrack(d), over = (i) => t.bridges.some((b) => i * t.step > b.d0 - 60 && i * t.step < b.d1 + 60); assert.ok(1 / Math.max(...t.curv.map(Math.abs)) > t.wall, 'raggio'); assert.ok(Math.max(...t.rise.map(Math.abs)) < 0.13, 'pendenza'); for (let q = -30; q < 60; q += 5) assert.ok(Math.abs(t.at(q).y) < 0.4, `${q}`);
  let sep = 1e9; for (let i = 0; i < t.N; i += 3) if (!over(i)) for (let j = i + 80; j < t.N; j += 3) if (t.N - j + i >= 80 && !over(j)) sep = Math.min(sep, Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j])); assert.ok(sep > t.wall * 2 + 2, `distanza ${sep}`);
});
for (const d of FORMULA) test(`${d.id}: quattro monoposto finiscono la gara`, () => { const r = makeRace(makeTrack(d), crew(4), { rng: rng(7) }); while (!r.over && r.time < 330) step(r, []); assert.ok(r.karts.every((k) => k.done), `${r.karts.map((k) => k.done)}`); assert.ok(r.karts[0].done < 230); });
test('suzuka: la pista passa sopra sé stessa con spazio per le macchine, e chi sta sopra non urta chi sta sotto', () => {
  const t = makeTrack(FORMULA.find((x) => x.id === 'suzuka')), [b] = t.bridges, m = Math.round((b.d0 + b.d1) / 2 / t.step); assert.ok(b.over); let low = null, bd = 1e9; for (let i = 0; i < t.N; i++) if (Math.abs(i - m) > 200) { const q = Math.hypot(t.x[i] - t.x[m], t.z[i] - t.z[m]); if (q < bd) { bd = q; low = i; } } assert.ok(bd < 3); assert.ok(t.hy[m] - t.hy[low] > 8.5, `${t.hy[m] - t.hy[low]}`);
  const r = makeRace(t, crew(2)); while (r.time < 0.5) step(r, []); r.events.length = 0; [m, low].forEach((i, k) => Object.assign(r.karts[k], { x: t.x[i], z: t.z[i], idx: i, base: i, dist: i * t.step, v: 0, boost: 0, spin: 0 })); step(r, []); assert.ok(!r.events.some((e) => ['bump', 'hit', 'clash'].includes(e.type)));
});
test('allo specchio il mare passa dall\'altra parte e la pista resta buona', () => { const d = FORMULA.find((x) => x.id === 'monaco'), a = makeTrack(d), b = makeTrack(variant(d, '~specchio')); assert.ok(!a.flipped && b.flipped); assert.ok(Math.abs(a.length - b.length) < 1); });
test('scuderie: undici, due macchine a testa, nove colori; chi arriva terzo ne riceve un\'altra', () => {
  assert.equal(TEAMS.length, 11); for (const t of TEAMS) { assert.equal(t.c.length, 9, t.id); for (const c of [...t.c, t.hud]) assert.match(c, /^#[0-9a-f]{6}$/, t.id); }
  const ids = assignTeams([{ char: 'orso', want: 'rossa' }, { char: 'gatto', want: 'rossa' }, { char: 'rana', want: 'rossa' }, ...CHARS.slice(3, 16).map((c) => ({ char: c.id }))]); assert.deepEqual(ids.slice(0, 2), ['f1-rossa-1', 'f1-rossa-2']); assert.notEqual(teamOf(ids[2]).id, 'rossa'); assert.equal(new Set(ids).size, 16); for (const t of TEAMS) assert.ok(ids.filter((i) => teamOf(i).id === t.id).length <= SEATS, t.id);
  assert.equal(hue('orso', 'f1-papaya-2').color, '#ff8000'); assert.equal(teamOf('volpe'), null); assert.equal(teamOf(null), null); assert.notEqual(hue('orso', null).color, undefined);
});

test('formula: ogni circuito si può correre anche allo specchio', async () => {
  const { PLANET_TRACKS, variant } = await import('../src/game/tracks.js'), { makeTrack } = await import('../src/game/track.js');
  for (const t of PLANET_TRACKS.filter((q) => q.long)) { const a = makeTrack(t), b = makeTrack(variant(t, '~specchio')); assert.ok(Math.abs(a.length - b.length) < 2, t.id); assert.equal(a.bridges.length, b.bridges.length, t.id); }
});

test('stile: tutte le 26 piste (23 di Formula e 3 di Moto) usano la stessa scheda e gli stessi attrezzi, ognuna coi suoi colori', async () => {
  const { FORMULA: W } = await import('../src/game/ricca/formula.js'), { readFileSync } = await import('node:fs'), livree = new Set(), nomi = new Set();
  for (const [id, w] of Object.entries(W)) {
    const src = readFileSync(new URL(`../src/game/ricca/luoghi/${id}.js`, import.meta.url), 'utf8');
    if (id !== 'silverstone') { assert.match(src, /ricetta: \(w\) => gara\(w, ambiente\)/, id); assert.match(src, /circuito\(k, ambiente\)/, id); assert.match(src, /yield\* fine\(\)/, id); }
    assert.equal(w.clouds, null, `${id}: nuvole di prima`); assert.equal(w.wood.n, 0, `${id}: alberi di prima`); assert.deepEqual(w.atlas, ['formula'], id);
    assert.ok(w.ads.length >= 3 && w.ads.every(([a, b, t]) => /^#/.test(a) && /^#/.test(b) && t), id); assert.ok(!w.ads.some(([, , t]) => /FORMULA FOLLE|TURBO|DIVANO|PECORA/.test(t)), `${id}: cartelloni di prima`);
    livree.add(w.ads.map((a) => a.slice(0, 2).join()).join()); nomi.add(w.ads[0][2]);
  }
  assert.equal(livree.size, 26); assert.equal(nomi.size, 26);
});

test('nomi delle curve: ogni cartello sta davvero su una curva, le passerelle sui rettilinei', () => {
  let con = 0;
  for (const d of [...FORMULA, ...MOTO]) {
    const src = readFileSync(new URL(`../src/game/ricca/luoghi/${d.id}.js`, import.meta.url), 'utf8'), m = src.match(/\n {2}curve: (\[\[.*\]\]),\n {2}ponti: (\[.*\]),/); if (!m) continue; con++;
    const leggi = (x) => JSON.parse(x.replace(/'/g, '"').replace(/"L"([^"]+)"/g, '"L\'$1"')), curve = leggi(m[1]), ponti = leggi(m[2]);
    const t = makeTrack(d), forte = (u, r) => { let k = 0; for (let i = -r; i <= r; i++) k = Math.max(k, Math.abs(t.curv[(Math.round(u * t.N) + i + t.N) % t.N])); return k; };
    assert.ok(curve.length >= 6 && ponti.length >= 2, d.id); assert.equal(new Set(curve.map(([, n]) => n)).size, curve.length, `${d.id}: nomi doppi`);
    for (const [i, [u, n]] of curve.entries()) { assert.ok(u > 0 && u < 1 && (!i || u > curve[i - 1][0]), `${d.id}: ${n} fuori ordine`); assert.ok(forte(u, 4) > 0.006, `${d.id}: ${n} non è su una curva`); assert.equal(n, n.toUpperCase()); }
    for (const u of ponti) assert.ok(forte(u, 2) < 0.012, `${d.id}: passerella in curva a ${u}`);
  }
  assert.equal(con, FORMULA.length + MOTO.length);
});
