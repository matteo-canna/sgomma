/* Le anteprime video delle mappe: gira qualche secondo di gara vera su ogni pista e ne fa un filmato muto che si ripete.
 * node modelli/filmati.mjs <cache> <pista,pista,…>     vuole ffmpeg e Playwright (Chromium). Un filmato per pista in public/filmati/<pista>.mp4.
 * node modelli/filmati.mjs nomi                        alla fine: ogni nome prende un pezzo della sua impronta (così nessuno resta col filmato vecchio) e si riscrive src/contenuti/filmati.json.
 * Le mappe di SHOTS (Pianeta Terra) escono anche per la TV, dalle stesse riprese: public/anteprime/<pista>.webm e, in piccolo, public/anteprime/mini. Le altre le gira scripts/filma.cjs.
 * Ogni ripresa è [metro, secondi, vista?]: la telecamera segue un kart dal metro dato («s60» = dentro la scorciatoia). */
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import { createHash } from 'node:crypto'; import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { createServer } from 'vite';
const { chromium } = createRequire('/opt/')('playwright'), root = path.resolve(import.meta.dirname, '..'), [, , cache, list, to = path.join(root, 'public/filmati')] = process.argv; mkdirSync(to, { recursive: true });
if (cache === 'nomi') {
  for (const f of readdirSync(to)) { const m = /^([a-z]+)\.mp4$/.exec(f); if (!m) continue; for (const old of readdirSync(to)) if (old.startsWith(`${m[1]}-`)) rmSync(path.join(to, old)); renameSync(path.join(to, f), path.join(to, `${m[1]}-${createHash('sha256').update(readFileSync(path.join(to, f))).digest('hex').slice(0, 8)}.mp4`)); }
  const all = Object.fromEntries(readdirSync(to).filter((f) => /^[a-z]+-[0-9a-f]{8}\.mp4$/.test(f)).sort().map((f) => [f.split('-')[0], f])); writeFileSync(path.join(root, 'src/contenuti/filmati.json'), `${JSON.stringify(all, null, 1)}\n`); console.log(Object.keys(all).length, 'filmati'); process.exit();
}
const FPS = 20, SHOTS = { albero: [[262, 1.9], [2076, 1.7], ['s8', 1.7], [2404, 1.6]], gola: [[575, 1.7], [1545, 1.7], ['s20', 1.6], [2490, 1.7]],
  abisso: [[95, 1.8], [470, 1.6], [1010, 1.5], [2680, 1.7], ['s30', 1.5]], cuore: [[610, 1.9], [1110, 1.6], [1345, 1.6], [2050, 1.4], [3480, 1.7]] };
process.env.PUBLIC_URL = ''; const server = await createServer({ root, configFile: `${root}/vite.app.config.js`, cacheDir: cache, logLevel: 'silent', server: { port: 0, hmr: false } }); await server.listen();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const id of list.split(',')) {
  const tv = !!SHOTS[id], [W, H] = tv ? [704, 396] : [480, 270], t0 = Date.now(), p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(120000); p.on('pageerror', (e) => console.log(id, 'ERR', e.message.slice(0, 200)));
  await p.route('**/vista.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0"><canvas id="c" style="width:100vw;height:100vh;display:block"></canvas>' })); await p.goto(`http://localhost:${server.httpServer.address().port}/vista.html`);
  const L = await p.evaluate(async (id) => {
    const [{ makeScene }, { makeTrack }, { makeRace, step }, { trackById }, { CHARS }, { PLANETS, mapsOf }, { assignTeams }] = await Promise.all([...['scene', 'track', 'sim', 'tracks', 'characters', 'pianeti'].map((n) => `/src/game/${n}.js`), '/src/colori.js'].map((u) => import(u)));
    const track = makeTrack(trackById(id)), home = PLANETS.find((x) => mapsOf(x).some((m) => m.id === id)), chi = CHARS.slice(0, 8), cars = track.pure ? assignTeams(chi.map((c) => ({ char: c.id })), home) : null, scene = makeScene(document.getElementById('c'));
    const race = makeRace(track, chi.map((c) => ({ char: c.id, name: c.name, human: false })), { rng: () => 0.5, sky: 'sereno', laps: 3, level: 'forte' });
    race.karts.forEach((k, i) => { k.look = { color: cars ? cars[i] : k.char }; }); scene.setQuality(1); scene.setRace(race); await scene.ready(track); for (let i = 0; i < 60; i++) step(race, []); window.V = { scene, track, race, step }; return track.length;
  }, id);
  const out = path.join(to, `${id}.mp4`), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-an', '-vf', 'scale=480:270', '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p', '-preset', 'veryslow', '-crf', '31', '-g', String(FPS * 4), '-movflags', '+faststart', out, ...(tv ? [[640, '580k', ''], [256, '125k', 'mini/']].flatMap(([w, q, d]) => ['-an', '-vf', `scale=${w}:-2`, '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', q, '-row-mt', '1', '-pix_fmt', 'yuv420p', path.join(root, `public/anteprime/${d}${id}.webm`)]) : [])], { stdio: ['pipe', 'inherit', 'inherit'] });
  let n = 0; for (const [d, sec] of SHOTS[id] ?? [[L * 0.3, 1.8], [L * 0.62, 1.8], [L * 0.985, 1.8]]) {
    await p.evaluate((d) => { const { track, race } = V, cut = typeof d === 'string', c = track.cuts[0], v0 = track.moto ? 34 : track.pure ? 48 : 40;
      race.karts.forEach((k, i) => { const gap = [0, 10, 17, 26, 36, -15, 47, 58][i], lat = [0, 4, -4, 2, -2, 3, 5, -5][i] * (track.pure ? 0.7 : 1); let q, at, on = cut && i < 4;
        if (on) { const s = Number(d.slice(1)) + gap * 1.3; q = c.at(s); at = c.d0 + (c.d1 - c.d0) * s / c.len; } else { at = (cut ? c.d0 + 60 : d) + gap; q = track.at(at, lat); }
        Object.assign(k, { x: q.x, z: q.z, ox: q.x, oz: q.z, h: q.h, dir: q.h, idx: Math.round(at / track.step) % track.N, base: Math.round(at / track.step), dist: at, lat: on ? 0 : lat, cut: on ? 0 : null, want: null, v: v0, spin: 0, off: false, y: 0, oy: 0, vy: 0, item: null, done: null, caduta: null }); });
      race.time = Math.max(race.time, 8); V.scene.cam(0).fresh = true; for (const x of race.boxes) x.off = 0; }, d);
    for (let f = -8; f < sec * FPS; f++) {
      const shot = await p.evaluate(([f, FPS]) => { const { scene, race, step } = V; for (let i = 0; i < 60 / FPS; i++) { if (race.pure) for (const k of race.karts) k.ers = 0; step(race, []); for (const e of race.events.splice(0)) if (e.type === 'cascata') scene.splash(e.x, e.z, e.d); scene.sync(1, 1 / 60, race.time); } if (f < 0 && f > -8) return null;
        scene.render([{ slot: 0, x: 0, y: 0, w: 1, h: 1 }], 1 / FPS, race.time); return f < 0 ? null : document.getElementById('c').toDataURL('image/jpeg', 0.93); }, [f, FPS]);
      if (shot) { n++; if (!ff.stdin.write(Buffer.from(shot.slice(23), 'base64'))) await new Promise((ok) => ff.stdin.once('drain', ok)); }
    }
  }
  ff.stdin.end(); await new Promise((ok) => ff.on('close', ok)); await p.close(); console.log(`${id}: ${n} fotogrammi, ${(statSync(out).size / 1024).toFixed(0)} KB, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
process.exit();
