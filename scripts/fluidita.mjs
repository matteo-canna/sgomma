// Misura la fluidità di una pista su un computer vero: gara guidata da sola, in Chrome, con la scheda grafica del computer.
//   npm install --no-save playwright-core   (una volta)
//   npx cf dev --port 8798                  (in un altro terminale)
//   node scripts/fluidita.mjs gola 90 1     (pista, secondi, giocatori: con 2 o più lo schermo è diviso)
import { chromium } from 'playwright-core';
import WS from 'ws';

const [pista = 'gola', secondi = '90', quanti = '1'] = process.argv.slice(2), porta = process.env.PORTA || 8798, U = `localhost:${porta}`;
const finto = process.env.FINTO ? { executablePath: process.env.FINTO, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : { channel: 'chrome', headless: false, args: ['--start-maximized', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] };
const b = await chromium.launch(finto), p = await (await b.newContext({ viewport: null })).newPage(); p.setDefaultTimeout(180000);
const errori = []; p.on('pageerror', (e) => errori.push(e.message.slice(0, 200)));
await p.goto(`http://${U}/?pista=${pista}`); await p.waitForFunction(() => document.documentElement.dataset.pronto && document.querySelector('#qr').dataset.url);
const room = await p.evaluate(() => new URL(document.querySelector('#qr').dataset.url).searchParams.get('r')), pads = [];
for (let i = 0; i < +quanti; i++) {
  const s = new WS(`ws://${U}/ws/${room}?role=pad&pid=finto-${i + 1}-000000`); await new Promise((ok, no) => { s.on('open', ok); s.on('error', no); });
  const put = (d) => s.readyState === 1 && s.send(JSON.stringify(d)); put({ t: 'hello', name: `Prova ${i + 1}`, char: 'orso', u: 0, h: 0, aid: { gas: true, steer: true, hand: true } }); setInterval(() => put({ t: 'ping' }), 900); pads.push(put);
}
await p.waitForSelector('#party .kinds'); pads[0]({ t: 'kind', k: 'gara' }); await p.waitForTimeout(800); pads[0]({ t: 'start' });
await p.waitForFunction(() => __race().phase === 'race');
const r = await p.evaluate((ms) => new Promise((ok) => {
  const t0 = performance.now(), righe = []; let last = t0;
  const passo = (now) => {
    const { race, tuner, scene, phase } = __race(), k = race.karts[0]; righe.push([now - last, k?.dist ?? k?.d ?? 0, scene.gpu() ?? -1, tuner.level, tuner.crowd]); last = now;
    if (now - t0 < ms && phase === 'race') requestAnimationFrame(passo);
    else { const g = scene.renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'), c = scene.renderer.domElement; ok({ righe: righe.slice(5), scheda: e && g.getParameter(e.UNMASKED_RENDERER_WEBGL), tela: [c.width, c.height], finestra: [innerWidth, innerHeight, devicePixelRatio] }); }
  }; requestAnimationFrame(passo);
}), +secondi * 1000);
const dt = r.righe.map((x) => x[0]).sort((a, c) => a - c), q = (f) => +dt[Math.min(dt.length - 1, Math.floor(dt.length * f))].toFixed(1), tot = dt.reduce((a, c) => a + c, 0), gpu = r.righe.map((x) => x[2]).filter((x) => x > 0).sort((a, c) => a - c), livelli = {}; for (const x of r.righe) { const n = `${x[3]}/${x[4]}`; livelli[n] = (livelli[n] || 0) + x[0] / 1000; } for (const n in livelli) livelli[n] = +livelli[n].toFixed(1);
const zone = {}; for (const x of r.righe) { const z = Math.floor(x[1] / 200) * 200; (zone[z] ??= []).push(x[0]); }
console.log(JSON.stringify({ pista, giocatori: +quanti, scheda: r.scheda, finestra: r.finestra, tela: r.tela, secondi: +(tot / 1000).toFixed(1), fpsMedi: +((dt.length * 1000) / tot).toFixed(1), msMediano: q(0.5), ms95: q(0.95), ms99: q(0.99), msPeggiore: q(1), oltre25ms: dt.filter((x) => x > 25).length, oltre50ms: dt.filter((x) => x > 50).length, scatti: r.righe.filter((x) => x[0] > 25).map((x) => `${Math.round(x[0])} ms a ${Math.round(x[1])} m`), gpuMediana: gpu.length ? +gpu[gpu.length >> 1].toFixed(1) : null, gpu95: gpu.length ? +gpu[Math.floor(gpu.length * 0.95)].toFixed(1) : null, secondiPerLivello: livelli, fpsOgni200m: Object.fromEntries(Object.entries(zone).map(([z, l]) => [z, +((l.length * 1000) / l.reduce((a, c) => a + c, 0)).toFixed(0)])), errori }, null, 1));
await b.close(); process.exit(0);
