// Equilibrio dei personaggi: `node test/equilibrio.mjs prato 200 '{"orso":{"speed":1.02}}'`
// Gare da 3 giri tra 4 personaggi a caso; il terzo argomento prova valori diversi.
const I = (f) => import(`../src/game/${f}`);
const { CHARS } = await I('characters.js'), { makeRace, step, standings } = await I('sim.js'), { makeTrack } = await I('track.js'), { TRACKS } = await I('tracks.js');
const [, , id, N, mods] = process.argv; for (const [k, v] of Object.entries(JSON.parse(mods || '{}'))) Object.assign(CHARS.find((c) => c.id === k), v);
const t = makeTrack(TRACKS.find((x) => x.id === id)), win = {}, seen = {};
for (let n = 0; n < +N; n++) {
  const g = [...CHARS].map((c) => [Math.random(), c]).sort((a, b) => a[0] - b[0]).slice(0, 4).map((x) => x[1]);
  const r = makeRace(t, g.map((c) => ({ char: c.id, name: c.name, human: false })), { laps: 3 });
  for (let i = 0; i < 60 * 260 && r.karts.every((k) => k.done === null); i++) { step(r, []); r.events.length = 0; }
  for (const c of g) seen[c.id] = (seen[c.id] ?? 0) + 1; const w = standings(r)[0].char; win[w] = (win[w] ?? 0) + 1;
}
console.log(JSON.stringify({ win, seen }));
