// Il podio di fine GP: la telecamera sta davanti al podio della pista appena corsa, non della pista su cui si era aperta la sala.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); // `sala.js` la chiede appena caricata
// La scena usa `import.meta.glob`, che è di vite: i file veri si caricano con lui.
const vite = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, appType: 'custom', logLevel: 'error', server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const [{ makeHall }, { PODIO }, { TRACKS }, { makeTrack }] = await Promise.all(['/src/sala.js', '/src/game/scene.js', '/src/game/tracks.js', '/src/game/track.js'].map((f) => vite.ssrLoadModule(f)));
await vite.close();

/** Una telecamera che ricorda dove sta e che cosa guarda. */
const camera = () => ({ position: { set(...p) { this.at = p; } }, lookAt(...p) { this.guarda = p; }, setViewOffset() {}, updateProjectionMatrix() {} });
const lontano = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

test('il podio si guarda sulla pista appena corsa, anche se la sala era su un\'altra', () => {
  const [sala, corsa] = TRACKS.map((t) => makeTrack(t)), hall = makeHall({}, [], () => ({ left: 0, bottom: 0 }), () => ({ left: 0, bottom: 0 }));
  hall.lineUp({ track: sala, karts: [{}], events: [], time: 0 });
  const p = corsa.at(PODIO), cam = camera(); hall.podio(corsa)(cam, 1, 1600, 900);
  assert.ok(lontano(cam.guarda, [p.x, 0, p.z]) < 0.01, `guarda ${cam.guarda}, il podio è in ${p.x}, ${p.z}`);
  assert.ok(lontano(cam.position.at, [p.x, 0, p.z]) < 25);
});
test('a fine GP la pagina passa alla sala la pista della gara', () => { assert.match(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /hall\.podio\(race\.track\)/); });
