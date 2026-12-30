// I tredici commenti di Alessandro sulle schermate (30/12/2026): quello che ha chiesto di togliere non deve tornare, quello che ha chiesto di mettere ci deve essere.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { PLANETS, isSoon } from '../src/game/pianeti.js';
import { PLANET_TRACKS, TRACKS } from '../src/game/tracks.js';

const at = (p) => new URL(`../${p}`, import.meta.url), read = (p) => readFileSync(at(p), 'utf8');
const mac = read('src/main.js'), css = read('src/mac.css'), html = read('index.html'), party = read('src/partita.js'), door = read('src/pad/ingresso.js'), match = read('src/pad/partita.js');

test('attesa sulla TV, primo ingresso e home del telefono: niente kart', () => {
  assert.doesNotMatch(html, /id="saluto"/); assert.doesNotMatch(mac, /saluto/); assert.doesNotMatch(css, /#saluto/); assert.doesNotMatch(door, /posa/);
});
test('scelta sulla TV: le modalità del telefono, una sotto l\'altra, con quelle in arrivo spente', async () => {
  const { MODI } = await import('../src/game/pianeti.js');
  assert.deepEqual(MODI.map((m) => m.k), ['gp', 'singola', 'pazza', 'battaglia', 'cups', 'school']);
  assert.deepEqual(MODI.filter((m) => isSoon(m.k)).map((m) => m.k), ['battaglia', 'cups', 'school']);
  assert.match(party, /MODI\.map/); assert.doesNotMatch(party, /Sfida a coppie/); assert.doesNotMatch(party, /Riprendi/);
});
test('sulla TV non si votano i pianeti, non si tengono premuti e non c\'è «Piste e coppe»', () => {
  for (const [n, t] of [['Mac', mac], ['scelta', party], ['telefono', match]]) { assert.doesNotMatch(t, /macVote|planetVotes|topPlanet|Votate un pianeta|Hai votato|per votarlo/, n); assert.doesNotMatch(t, /holdable|openMaps/, n); }
  assert.ok(!existsSync(at('src/schede.js'))); assert.doesNotMatch(party, /guida\(|guidaGP/);
});
test('un clic su un pianeta porta subito alle sue piste', () => { assert.match(party, /'\.planets button', act\.confirm/); });
test('ogni pista ha il suo video, grande per il caricamento e piccolo per le cartoline', () => {
  let sum = 0; for (const { id } of [...TRACKS, ...PLANET_TRACKS]) for (const [dir, most] of [['', 700e3], ['mini/', 160e3]]) { const f = at(`public/anteprime/${dir}${id}.webm`); assert.ok(existsSync(f), `${dir}${id}`); const { size } = statSync(f); assert.ok(size > 4e3 && size < most, `${dir}${id}: ${size}`); sum += size; }
  assert.ok(sum < 20e6, `${sum}`);
});
test('il video cerca prima qui e poi sul sito, resta muto e ha la foto finché non arriva', async () => {
  const { sources } = await import('../src/anteprima.js');
  assert.deepEqual(sources('monza', { site: 'https://x.y' }), ['/anteprime/monza.webm', 'https://x.y/anteprime/monza.webm']); assert.deepEqual(sources('monza', { small: true }), ['/anteprime/mini/monza.webm']);
  assert.match(party, /filmato\(m\.id/); assert.match(read('src/sala.js'), /filmato\(/);
  const v = read('src/anteprima.js'); for (const a of ['muted', 'loop', 'playsinline', 'poster']) assert.match(v, new RegExp(`\\b${a}\\b`), a);
});
test('i video non entrano nel pacchetto dell\'app: li prende dal sito', () => { assert.match(read('scripts/pacchetto.mjs'), /startsWith\('anteprime'\)/); });
test('in gara non ci si tuffa più nel pianeta', () => { assert.doesNotMatch(mac, /plunge|dive: true/); });
test('il cerchio dell\'oggetto è più grande e più scuro', () => {
  const [, size] = css.match(/^\.slot \{[^}]*width:([\d.]+)em/m), [, dark] = css.match(/^\.slot \{[^}]*rgb\(\d+ \d+ \d+\/([\d.]+)\) \d+%\)/m); assert.ok(+size >= 8.4, size); assert.ok(+dark >= 0.88, dark);
  // a schermo diviso sta sopra la posizione, non davanti al kart
  assert.match(css, /\.split \.slot \{ left:1\.9em; bottom:9\.2em; \}/);
});
test('ogni pianeta ha un nome sotto e nessun conteggio di voti', () => { assert.ok(PLANETS.length >= 3); assert.doesNotMatch(match, /'voti'/); assert.doesNotMatch(party, /'voti'/); });
