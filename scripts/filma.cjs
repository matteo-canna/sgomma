// Filma le anteprime delle mappe: due inquadrature di volo dietro ai kart, senza scritte, in public/anteprime/<pista>.webm e, in piccolo, in public/anteprime/mini. Serve Playwright e ffmpeg.
// Prima: npx cf dev --port 8798. Uso: node scripts/filma.cjs <cartella dei fotogrammi> monza,spa [frazioni di giro, 0.08,0.45] [fotogrammi per inquadratura, 40]
// Prima del ciak i fotogrammi vanno a passo lento: a disegnare di corsa il pianeta della sala, senza scheda grafica, il browser si ferma.
// Il tempo del gioco va avanti di un ventesimo di secondo a fotogramma, quindi il video è fluido anche su un computer lento.
const { chromium } = require('playwright'), WS = require('../node_modules/ws'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const U = 'http://localhost:8798', FPS = 20, [out, list, where = '0.08,0.45', many = '40'] = process.argv.slice(2), to = path.join(__dirname, '../public/anteprime');
const orologio = () => {
  const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); let now = null, queue = [], n = 0;
  performance.now = () => now ?? real(); window.requestAnimationFrame = (f) => (now === null ? setTimeout(() => raf((t) => (now === null ? f(t) : queue.push(f))), 250) : (queue.push(f), ++n));
  window.__ciak = () => { now = real(); }; window.__avanti = (ms) => { now += ms; const q = queue; queue = []; for (const f of q) f(now); return document.querySelector('#game').toDataURL('image/jpeg', 0.93); };
};
async function filma(b, pista) {
  const m = await b.newPage({ viewport: { width: 704, height: 396 } }); m.setDefaultTimeout(400000); m.on('pageerror', (e) => console.log(pista, 'ERR', e.message.slice(0, 200))); await m.addInitScript(orologio); await m.addInitScript(() => { localStorage.setItem('sgomma.qualifica', 'no'); localStorage.setItem('sgomma.bot', '7'); localStorage.setItem('sgomma.pianeti', ''); });
  await m.goto(`${U}/?pista=${pista}`); await m.waitForFunction(() => document.documentElement.dataset.pronto && document.querySelector('#qr').dataset.url); const room = await m.evaluate(() => new URL(document.querySelector('#qr').dataset.url).searchParams.get('r'));
  const s = new WS(`ws://localhost:8798/ws/${room}?role=pad&pid=finto-1-000000`); await new Promise((ok) => s.on('open', ok)); const put = (d) => s.readyState === 1 && s.send(JSON.stringify(d)); put({ t: 'hello', name: 'Anna', char: 'volpe', u: 0, h: 0, aid: { gas: true, steer: true, hand: true } }); const vivo = setInterval(() => put({ t: 'ping' }), 900);
  await m.waitForSelector('#party button', { state: 'attached' }); for (let i = 0; i < 20 && (await m.evaluate(() => __race().phase === 'lobby' && !document.body.classList.contains('dive'))); i++) { put({ t: 'kind', k: 'singola' }); await m.waitForTimeout(500); put({ t: 'start' }); await m.waitForTimeout(3000); } await m.waitForFunction(() => ['count', 'race'].includes(__race().phase) && document.querySelector('#wipe').hidden);
  await m.addStyleTag({ content: 'body > :not(#game){visibility:hidden!important}' }); await m.evaluate(() => { __race().race.time = -0.05; __race().scene.setQuality(1.5, 1); __race().tuner.frame = () => {}; }); await m.waitForFunction(() => __race().phase === 'race');
  const dir = path.join(out, pista); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); let n = 0; await m.evaluate(() => __ciak());
  for (const [i, f] of where.split(',').map(Number).entries()) {
    await m.evaluate(([f, i]) => {
      const { race: r, guarda } = __race(), t = r.track, d0 = t.length * f, ks = r.karts; r.over = false;
      ks.forEach((k, j) => { const d = d0 + 16 - j * 5, p = t.at(d, ((j % 3) - 1) * 2.2); Object.assign(k, { auto: true, x: p.x, z: p.z, h: p.h, dir: p.h, v: 24, idx: ((Math.round(d / t.step) % t.N) + t.N) % t.N, base: Math.round(d / t.step), dist: d, lat: 0, spin: 0, y: 0, oy: 0, boost: 0 }); }); const h0 = performance.now() / 1000; let d = null;
      guarda((cam, _, w, h) => { const s = performance.now() / 1000 - h0, k = s / 2, lead = ks[0]; d = d0 - 6 + s * 26; const side = (i ? -1 : 1) * (2.6 - k * 5), a = t.at(d, side), b = t.at(d + 26, 0), up = (i ? 3 + k * 1.6 : 5 - k * 1.8); cam.fov = 58; cam.position.set(a.x, (a.y ?? 0) + up, a.z); cam.lookAt(b.x, (b.y ?? 0) + 1.6, b.z); cam.clearViewOffset(); cam.updateProjectionMatrix(); });
    }, [f, i]);
    for (let j = 0; j < +many + 3; j++) { const url = await m.evaluate((ms) => __avanti(ms), 1000 / FPS); if (j > 2) fs.writeFileSync(path.join(dir, `${String(n++).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64')); }
  }
  clearInterval(vivo); s.close(); fs.mkdirSync(path.join(to, 'mini'), { recursive: true });
  const video = (nome, largo, crf) => { const f = path.join(to, `${nome}.webm`); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg'), '-vf', `scale=${largo}:-2`, '-c:v', 'libvpx-vp9', '-crf', String(crf), '-b:v', '0', '-row-mt', '1', '-pix_fmt', 'yuv420p', '-an', f]); return `${(fs.statSync(f).size / 1e3).toFixed(0)} KB`; };
  console.log(pista, n, 'fotogrammi', video(pista, 640, 50), video(`mini/${pista}`, 256, 46));
}
/** Un browser nuovo per ogni pista: dopo qualche mondo la memoria finisce. */
(async () => { for (const p of list.split(',')) for (let volta = 0; volta < 2; volta++) { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const ok = await filma(b, p).then(() => true, (e) => console.log(p, 'FERMO', e.message.slice(0, 200))); await b.close().catch(() => {}); if (ok) break; } process.exit(0); })();
