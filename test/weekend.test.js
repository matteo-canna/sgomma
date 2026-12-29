// Il fine settimana di gara sul pianeta Formula: qualifica, computer onesti, pioggia, partenza, tagli, duelli, distacchi, gomme e box.
import assert from 'node:assert/strict';
import test from 'node:test';
import FORMULA from '../src/contenuti/formula.json' with { type: 'json' };
import { LEVELS } from '../src/game/bot.js';
import { CHARS } from '../src/game/characters.js';
import { ERS } from '../src/game/guida.js';
import { DT, makeRace, standings, step, TOP } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS, variant } from '../src/game/tracks.js';
import { BOX, GIRI, GOMME, SCATTO, TAGLI, adatta, bagnato, boxAperti, corsia, distacco, griglia, piano, piazzola, pozze, resa, tendenza } from '../src/game/weekend.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const pista = (id, tw = '') => makeTrack(variant(FORMULA.find((t) => t.id === id), tw)), chi = (n, people = 0) => Array.from({ length: n }, (_, i) => ({ char: CHARS[i].id, name: `K${i}`, human: i >= n - people, aid: { gas: true, steer: true, hand: true } }));
const gara = (track, n, o = {}, people = 0) => makeRace(track, chi(n, people), { rng: rng(4), ...o });
/** Va avanti finché `basta(race)` o per `sec` secondi; `mani(race)` = i comandi. Restituisce gli eventi. */
const corri = (race, sec, { mani = () => [], basta = () => false } = {}) => { const out = []; for (let i = 0; i < sec / DT && !basta(race); i++) { step(race, mani(race)); out.push(...race.events.splice(0)); } return out; };
const fino = (race, t) => corri(race, 99, { basta: (r) => r.time >= t });
const metti = (race, k, d, lat, v = 40) => { const p = race.track.at(d, lat); Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, ox: p.x, oz: p.z, oh: p.h, v, dist: d, lat, idx: ((Math.round(d / race.track.step) % race.track.N) + race.track.N) % race.track.N, base: undefined, lap: Math.floor(d / race.track.length) + 1 }); };

test('sul pianeta Formula il computer non aspetta e non insegue nessuno', () => {
  const t = pista('monza'), giri = (fermo) => { const r = gara(t, 4, {}, 1), io = r.karts[3]; corri(r, 40, { mani: () => { if (fermo) io.v = 0; return [, , , { s: 0, g: !fermo, b: false }]; } }); return r.karts.slice(0, 3).map((k) => k.dist); };
  const soli = giri(true); assert.ok(soli.every((d) => d > 1200)); const r = gara(t, 4, {}, 1); corri(r, 20); assert.ok(r.karts.slice(0, 3).every((k) => k.pace === undefined), 'nessun elastico');
  const altrove = makeRace(makeTrack(TRACKS[0]), chi(4, 1), { rng: rng(4) }); corri(altrove, 5); assert.ok(altrove.karts[0].pace !== undefined, 'altrove l\'elastico resta');
});
test('facile, normale e tosto hanno passi davvero diversi', () => {
  const t = pista('silverstone'), tempo = [0, 1, 2].map((level) => { const r = gara(t, 6, { level, laps: 1 }); corri(r, 90, { basta: (x) => x.karts.every((k) => k.done !== null) }); return Math.min(...r.karts.map((k) => k.done)); });
  assert.ok(tempo[0] - tempo[1] > 1.5 && tempo[1] - tempo[2] > 1, tempo.join()); for (const l of LEVELS) assert.ok(l.passo[0] + l.passo[1] <= 1, 'mai più veloce di una persona');
});
test('in qualifica si parte lanciati, senza toccarsi, e la griglia segue i tempi', () => {
  const t = pista('melbourne'), r = gara(t, 8, { quali: true, laps: 1 }, 1); assert.ok(r.karts.every((k) => k.dist < -100 && k.v > 40));
  const ev = corri(r, 100, { basta: (x) => x.over }); assert.ok(r.over); assert.ok(!ev.some((e) => e.type === 'bump' && e.other !== undefined), 'niente scontri'); assert.ok(!ev.some((e) => ['box', 'taglio', 'gomme', 'scatto', 'overtake'].includes(e.type)));
  const via = ev.filter((e) => e.type === 'laptime').map((e) => e.t); assert.ok(via.length >= 7 && via.every((x) => x > 35 && x < 70), via.join()); const g = griglia(r); assert.equal(g.length, 8); const fatti = g.filter((x) => x.t !== null).map((x) => x.t); assert.deepEqual(fatti, [...fatti].sort((a, b) => a - b)); assert.equal(standings(r)[0].slot, g[0].slot);
  // chi parte in fondo non è svantaggiato: a parità di passo il tempo è lo stesso
  const pari = gara(t, 8, { quali: true, laps: 1 }); for (const k of pari.karts) Object.assign(k, { skill: 0.95, aiLat: 0, stats: pari.karts[0].stats, char: pari.karts[0].char }); corri(pari, 100, { basta: (x) => x.over }); const tt = pari.karts.map((k) => k.giro); assert.ok(Math.max(...tt) - Math.min(...tt) < 0.5, tt.join());
});
test('se le persone finiscono prima, anche i computer hanno un tempo in griglia', () => {
  const r = gara(pista('silverstone'), 5, { quali: true, laps: 1, level: 0 }, 1); corri(r, 100, { basta: (x) => x.karts[4].dist > x.track.length * 0.9 }); r.karts[4].giro = 44; const g = griglia(r); assert.equal(g[0].slot, 4); assert.ok(g.every((x) => x.t !== null && x.t >= 44 && x.t < 75), JSON.stringify(g.map((x) => x.t)));
  corri(r, 100, { basta: (x) => x.karts.slice(0, 4).every((k) => k.giro !== null) }); for (const x of g.slice(1)) assert.ok(Math.abs(x.t - r.karts[x.slot].giro) < 2.5, 'la stima è vicina al vero');
});
test('chi non finisce il giro di qualifica parte dietro', () => {
  const r = gara(pista('monza'), 4, { quali: true, laps: 1 }, 1); corri(r, 130, { basta: (x) => x.over, mani: () => { if (r.time > 10) r.karts[3].v = 0; return []; } }); assert.equal(griglia(r).at(-1).slot, 3); assert.equal(griglia(r).at(-1).t, null);
});
test('i riflessi al via: perfetto, buono, anticipo', () => {
  const t = pista('monza'), prova = (premi) => { const r = gara(t, 3, {}, 1), ev = corri(r, 6, { mani: () => [, , { s: 0, g: true, b: false, e: premi(r.time) }] }); return { come: ev.find((e) => e.type === 'scatto' && e.slot === 2)?.come, d: r.karts[2].dist }; };
  const top = prova((x) => x > 0.15 && x < 0.4), ok = prova((x) => x > SCATTO.top + 0.05 && x < 0.6), niente = prova(() => false), presto = prova((x) => x > -1 && x < 0.3), lasciato = prova((x) => x > -2 && x < -0.5);
  assert.equal(top.come, 'perfetto'); assert.equal(ok.come, 'buono'); assert.equal(niente.come, undefined); assert.equal(presto.come, 'anticipo'); assert.equal(lasciato.come, undefined, 'chi lascia in tempo non è punito');
  assert.ok(top.d > ok.d && ok.d > niente.d && niente.d > presto.d, JSON.stringify({ top, ok, niente, presto }));
});
test('tagli: due avvisi, al terzo cinque secondi, e la penalità finisce nel tempo', () => {
  const t = pista('silverstone'), r = gara(t, 2, { laps: 1 }, 1), k = r.karts[1]; fino(r, 5); let best = 0; for (let i = 0; i < t.N; i++) if (Math.abs(t.curv[i]) > Math.abs(t.curv[best]) && i * t.step > 200) best = i;
  const d = best * t.step, side = Math.sign(t.curv[best]), ev = []; for (let n = 0; n < 3; n++) { for (let i = 0; i < 50; i++) { metti(r, k, d - 6 + i * 0.2, side * (t.half + 2), 20); step(r, []); ev.push(...r.events.splice(0)); } metti(r, k, d - 60, 0); corri(r, 0.2); }
  assert.deepEqual(ev.filter((e) => ['taglio', 'penalita'].includes(e.type)).map((e) => e.n ?? `+${e.sec}`), [1, 2, `+${TAGLI.pen}`]); assert.equal(k.pen, 5);
  metti(r, k, t.length - 5, 0); const prima = r.time; corri(r, 1); assert.ok(k.done > prima + 5 && k.done < prima + 6);
  // fuori dall'esterno, o per una botta, non è un taglio
  const s = gara(t, 2, {}, 1), q = s.karts[1]; fino(s, 5); const fuori = []; for (let i = 0; i < 60; i++) { metti(s, q, d - 6 + i * 0.2, -side * (t.half + 2), 20); step(s, []); fuori.push(...s.events.splice(0)); } for (let i = 0; i < 60; i++) { metti(s, q, d - 6 + i * 0.2, side * (t.half + 2), 20); q.bounced = 0.3; step(s, []); fuori.push(...s.events.splice(0)); } assert.ok(!fuori.some((e) => e.type === 'taglio'));
});
test('chi sta incollato a un rivale ricarica il boost, chi è solo no', () => {
  const t = pista('monza'), prova = (g) => { const r = gara(t, 2, {}, 1), [a, b] = r.karts; fino(r, 5.2); b.ers = 1; for (let i = 0; i < 60; i++) { metti(r, a, 60 + g + i * 0.6, 4, 36); metti(r, b, 60 + i * 0.6, -3, 36); step(r, []); } return { ers: b.ers, duello: b.duello }; };
  const vicino = prova(10), solo = prova(120); assert.ok(vicino.duello && !solo.duello); assert.ok(vicino.ers - solo.ers > 0.12 && vicino.ers < ERS.full, JSON.stringify({ vicino, solo }));
});
test('il distacco si misura nello stesso punto della pista', () => {
  const r = gara(pista('monza'), 3); fino(r, 25); const [a, b] = standings(r), g = distacco(a, b); assert.ok(g > 0 && g < 20); assert.ok(Math.abs(g - (a.dist - b.dist) / b.v) < 1.2); const q = tendenza(a, b); assert.ok(Math.abs(q.t - g) < 1e-9 && Number.isFinite(q.d)); assert.equal(distacco(a, { dist: -5, segni: [] }), null);
});
test('sul bagnato si tiene meno, si frena dopo e si va un po\' più piano, ma non è un disastro', () => {
  const t = pista('silverstone'), prova = (sky) => { const r = gara(t, 1, { sky }, 1), k = r.karts[0]; fino(r, 0.1); r.pozze = []; k.aid.steer = false; metti(r, k, 100, 5, 50); let m = 0; for (let i = 0; i < 300 && k.v > 15; i++) { step(r, [{ s: 0, g: false, b: true }]); m++; } return m; };
  const [su, giu] = [prova("pioggia"), prova("sereno")]; assert.ok(su > giu * 1.2, `${su} ${giu}`);
  const giro = (sky) => { const r = gara(t, 6, { sky }); corri(r, 240, { basta: (x) => x.karts.every((k) => k.done !== null) }); assert.ok(r.karts.every((k) => k.done !== null), 'finiscono tutti'); return Math.min(...r.karts.map((k) => k.done)); }; const a = giro('sereno'), b = giro('pioggia'); assert.ok(b > a * 1.03 && b < a * 1.12, `${a} ${b}`);
});
test('quando smette di piovere la traiettoria si asciuga prima del resto', () => {
  const t = pista('monza'), r = gara(t, 1, { sky: 'schiarita' }); const k = r.karts[0]; Object.assign(r, { wet: 0.6, rain: 0 }); const linea = { dist: 400, lat: 0 }; let sec = 1; for (let lat = -9; lat <= 9; lat += 0.5) sec = Math.min(sec, bagnato(r, { ...linea, lat })); assert.ok(sec < 0.12); assert.ok(Math.max(bagnato(r, { ...linea, lat: 10 }), bagnato(r, { ...linea, lat: -10 })) > 0.5); r.rain = 1; assert.ok(bagnato(r, { ...linea, lat: 0 }) > 0.5); r.wet = 0; assert.equal(bagnato(r, k), 0);
});
test('le pozzanghere stanno in strada, lontano dal via, lasciano sempre un passaggio e fanno perdere aderenza', () => {
  for (const d of FORMULA) for (const tw of ['', '~specchio']) { const t = makeTrack(variant(d, tw)), l = pozze(t); assert.ok(l.length >= 9 && l.length < 30, `${d.id} ${l.length}`); for (const p of l) { assert.ok(p.d > 90 && p.d < t.length - 90); const a = p.lat - p.wide / 2, b = p.lat + p.wide / 2; assert.ok(a >= -t.half - 0.6 && b <= t.half + 0.6); assert.ok(Math.max(a + t.half, t.half - b) > 6, 'si passa'); } }
  const t = pista('monza'), r = gara(t, 1, { sky: 'pioggia' }, 1), k = r.karts[0]; fino(r, 0.1); const p = pozze(t)[2]; metti(r, k, p.d - 6, p.lat); const ev = corri(r, 0.4); assert.ok(ev.some((e) => e.type === 'pozza')); assert.ok(k.acqua > 0);
  const s = gara(t, 1, { sky: 'sereno' }, 1); fino(s, 0.1); metti(s, s.karts[0], p.d - 6, p.lat); assert.ok(!corri(s, 0.4).some((e) => e.type === 'pozza'), 'all\'asciutto non ci sono');
});
test('gomme: le morbide sono più veloci da nuove, le dure durano di più, finite rallentano', () => {
  const m = resa({ k: 'morbida', vita: 1 }), d = resa({ k: 'dura', vita: 1 }); assert.ok(m.v > d.v && m.presa > d.presa); assert.ok(GOMME.dura.giri > GOMME.morbida.giri); assert.ok(resa({ k: 'morbida', vita: 0 }).v < 0.95); for (const k of ['morbida', 'dura']) for (let v = 1; v > 0; v -= 0.1) assert.ok(resa({ k, vita: v }).v >= resa({ k, vita: v - 0.1 }).v);
  const giri = (k, n) => piano(k, 1, n, 48, 99).s; assert.ok(Math.abs(giri('morbida', 3) - giri('dura', 3)) < 1, 'con tre giri si equivalgono'); const sosta = (n) => Math.min(piano('morbida', 1, n, 48).s, piano('dura', 1, n, 48).s), senza = (n) => Math.min(giri('morbida', n), giri('dura', n)); assert.equal(sosta(3), senza(3), 'con tre giri non ci si ferma'); assert.ok(sosta(5) <= senza(5) && sosta(5) > senza(5) - 2, 'con cinque si può scegliere'); assert.ok(sosta(8) < senza(8) - 2, 'con otto conviene'); for (const n of GIRI) assert.ok(GOMME[adatta(n)]);
});
test('ai box si entra solo dalla parte giusta, si riparte con gomme nuove e si torna in pista, su tutti i circuiti', () => {
  for (const d of FORMULA) for (const tw of ['', '~specchio']) {
    const t = makeTrack(variant(d, tw)), r = gara(t, 2, { laps: 5 }, 1), k = r.karts[1]; k.aid.steer = tw === ''; fino(r, 13); k.gomma.vita = 0.2; metti(r, k, t.length - 175, 0, 50); assert.ok(boxAperti(r, k)); const c = corsia(t), ev = []; let fermo = 0, muro = 0;
    // una persona che sterza dolcemente verso i box
    for (let i = 0; i < 60 * 16; i++) { const q = k.dist - t.length, dentro = !k.box && !k.soste, p = t.at(k.dist + 24, dentro ? c.stop : 0), a = Math.atan2(p.x - k.x, p.z - k.z) - k.h; step(r, [, { s: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(a), Math.cos(a)) * 2)), g: true, b: false }]); ev.push(...r.events.splice(0)); if (['fermo', 'via'].includes(k.box?.fase)) { fermo += DT; assert.ok(Math.abs(k.lat - c.stop) < 1.2 && Math.abs(q - piazzola(k.box.j)) < 2, `${d.id}${tw} fermo a ${q.toFixed(1)} lato ${k.lat.toFixed(1)}`); } if (k.soste && !k.box) break; }
    const tipi = ev.filter((e) => e.slot === 1).map((e) => e.type); muro = tipi.filter((x) => x === 'bump').length; assert.deepEqual(tipi.filter((x) => x.startsWith('box')), ['box', 'boxfermo', 'boxverde', 'boxvia', 'boxfuori'], d.id + tw); assert.ok(fermo > BOX.stop[0] - 0.1 && fermo < BOX.stop[1] + 0.3); assert.ok(k.gomma.vita > 0.95 && k.soste === 1); assert.ok(Math.abs(k.lat) < t.half, 'di nuovo in strada'); assert.equal(muro, 0, d.id + tw);
  }
});
test('niente box con gomme nuove, all\'ultimo giro o dalla parte sbagliata', () => {
  const t = pista('monza'), prova = (vita, laps, side, s = 0) => { const r = gara(t, 2, { laps }, 1), k = r.karts[1]; fino(r, 13); k.gomma.vita = vita; metti(r, k, t.length - 170, side * (t.half + 1), 40); for (let i = 0; i < 90; i++) { metti(r, k, t.length - 170 + i * 0.6, side * (t.half + 1), 36); step(r, [, { s, g: true, b: false }]); if (k.box) return true; } return false; };
  assert.equal(prova(0.2, 5, t.box), true, 'con le gomme finite basta uscire dalla parte giusta'); assert.equal(prova(0.6, 5, t.box), false, 'chi allarga per sbaglio resta in pista'); assert.equal(prova(0.6, 5, t.box, t.box * 0.4), true, 'chi gira verso i box ci entra'); assert.equal(prova(0.6, 5, t.box, -t.box * 0.4), false); assert.equal(prova(0.95, 5, t.box, t.box * 0.4), false); assert.equal(prova(0.2, 1, t.box, t.box), false); assert.equal(prova(0.2, 5, -t.box, -t.box), false);
});
test('nelle gare lunghe il computer si ferma, in quelle corte quasi mai', () => {
  const t = pista('melbourne'), soste = (laps) => { const r = gara(t, 8, { laps }); corri(r, 70 * laps, { basta: (x) => x.karts.every((k) => k.done !== null) }); assert.ok(r.karts.every((k) => k.done !== null)); return r.karts.reduce((a, k) => a + k.soste, 0); };
  assert.ok(soste(3) <= 1); assert.ok(soste(8) >= 8);
});
test('fuori dal pianeta Formula non cambia niente', () => { const r = makeRace(makeTrack(TRACKS[0]), chi(3), { rng: rng(1), sky: 'pioggia' }); corri(r, 20); assert.ok(r.karts.every((k) => k.gomma === undefined && k.box === undefined)); assert.equal(r.wet, undefined); });
