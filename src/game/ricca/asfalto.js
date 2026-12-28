// La strada dei circuiti veri: asfalto con la traiettoria gommata, giunti e rattoppi; cordoli a denti dove servono; barriere a blocchi; piazzole della griglia.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { colorMap, hook, layers, normalMap, seeded, std, tint } from './base.js';

const rgb = (hex) => { const c = Number.parseInt(hex.slice(1), 16); return [c >> 16, (c >> 8) & 255, c & 255]; }, ease = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };

/** La traiettoria: la linea che piega meno restando in strada. Restituisce lato e quanto si frena o si curva, ogni `ds` metri. */
export function raceLine(track) {
  const n = Math.round(track.length / 9), ds = track.length / n, lim = track.half - 2.6, P = Array.from({ length: n }, (_, i) => track.at(i * ds)), nx = P.map((p) => -Math.cos(p.h)), nz = P.map((p) => Math.sin(p.h)), lat = new Float64Array(n), x = P.map((p) => p.x), z = P.map((p) => p.z), w = (i) => (i + n) % n;
  for (let it = 0; it < 2600; it++) for (let i = it % 2; i < n; i += 2) { const f = (a) => (-a[w(i - 2)] + 4 * a[w(i - 1)] - 6 * a[i] + 4 * a[w(i + 1)] - a[w(i + 2)]) / 6; lat[i] = Math.max(-lim, Math.min(lim, lat[i] + (f(x) * nx[i] + f(z) * nz[i]) * 0.9)); x[i] = P[i].x + nx[i] * lat[i]; z[i] = P[i].z + nz[i] * lat[i]; }
  const bend = Array.from({ length: n }, (_, i) => { const a = w(i - 1), b = w(i + 1), ux = x[i] - x[a], uz = z[i] - z[a], vx = x[b] - x[i], vz = z[b] - z[i]; return Math.abs(ux * vz - uz * vx) / (Math.hypot(ux, uz) * Math.hypot(vx, vz) * ds + 1e-6); });
  const brake = bend.map((_, i) => { let m = 0; for (let k = 1; k <= 8; k++) m = Math.max(m, bend[w(i + k)] * (1 - k / 11)); return Math.max(0, Math.min(1, (m - bend[i]) * 45)); }); // si frena prima di dove si curva
  return { n, ds, lat, bend, brake, at: (d) => { const u = (((d / ds) % n) + n) % n, i = Math.floor(u), f = u - i; return lat[i] * (1 - f) + lat[w(i + 1)] * f; } };
}

/** Di notte sul bagnato si specchiano i lampioni e le finestre: scie di luce allungate verso chi guarda, più nitide nelle pozzanghere. */
const SHINE = `
if(umido>0.&&paint<.5){ vec3 sV=normalize(vW-cameraPosition),sN=normalize(mix(inverseTransformDirection(normal,viewMatrix),vec3(0.,1.,0.),.72+.22*pozza)),sR=reflect(sV,sN); float sa=(atan(sR.z,sR.x)/6.28318+.5)*34.,si=floor(sa),sk=h2(vec2(si,3.)),sw=mix(.13,.07,pozza),sx=(fract(sa)-.5-(sk-.5)*.4)/sw,sy=max(sR.y,0.);
  float sl=exp(-sx*sx)*smoothstep(.0,.05,sy)*exp(-sy*mix(4.5,7.,sk))*(.35+.65*sk),sf=.16+.84*pow(1.-max(0.,-sV.y),3.); vec3 sc=sk<.45?vec3(1.,.72,.38):sk<.75?vec3(1.,.93,.82):vec3(.5,.72,1.); gl_FragColor.rgb+=sc*sl*sf*umido*mix(.75,1.7,pozza); }`;

/** Materiale dell'asfalto. `tiles`: quante volte la trama si ripete in un giro (serve a ritrovare i metri percorsi). */
export function tarmacF1(track, W, way, { LIGHT, HAZE, lamp, line }) {
  const px = new Uint8Array(1024 * 4), half = track.half, tiles = Math.round(track.length / 16); for (let i = 0; i < 1024; i++) { const u = i / 1024 * line.n, k = Math.floor(u) % line.n, j = (k + 1) % line.n, f = u - Math.floor(u), m = (a) => a[k] * (1 - f) + a[j] * f; px.set([(m(line.lat) / half * 0.5 + 0.5) * 255, Math.min(1, m(line.bend) * 38) * 255, m(line.brake) * 255, 255], i * 4); }
  const gara = new THREE.DataTexture(px, 1024, 1); gara.wrapS = THREE.RepeatWrapping; gara.magFilter = gara.minFilter = THREE.LinearFilter; gara.needsUpdate = true; const town = track.town ? 1 : 0;
  const m = hook(std('#ffffff', { map: way.map, normalMap: way.normal, roughness: 0.9 }), { head: `${LIGHT} uniform sampler2D gara;`, uniforms: { ...lamp, gara: { value: gara } }, haze: (W.night ? SHINE : '') + HAZE, key: `asfalto-f1-${town}${W.night ? '-notte' : ''}`,
    color: `float gd=vMapUv.y/${tiles.toFixed(1)}, gm=gd*${track.length.toFixed(1)}, gx=(vMapUv.x-.5)*${(half * 2).toFixed(1)}; vec3 gg=texture2D(gara,vec2(gd,.5)).rgb; float gl=gx-(gg.r-.5)*${(half * 2).toFixed(1)}, near=smoothstep(70.,8.,distance(vW,cameraPosition)), paint=step(.62,min(diffuseColor.r,diffuseColor.b));
      float sasso=h2(floor(vW.xz*38.)), sasso2=h2(floor(vW.xz*17.+3.)); vec3 ac=diffuseColor.rgb*(1.+near*((sasso-.5)*.34+(sasso2-.5)*.18)); ac=mix(ac,ac*.82+.05,near*step(.955,sasso));
      float corsia=floor((gx+${half.toFixed(1)})/4.); float stesa=h2(vec2(corsia,floor(gm/118.+corsia*.37))); ac*=.93+.13*stesa; float giunto=abs(fract((gx+${half.toFixed(1)})/4.)-.5); ac*=1.-.26*smoothstep(.485,.497,giunto)*(.6+.4*n2(vec2(gm*.3,corsia))); float taglio=abs(fract(gm/118.+corsia*.37)-.5); ac*=1.-.3*smoothstep(.4985,.4995,taglio);
      ac*=.9+.2*n2(vW.xz*.045);
      float gomma=exp(-gl*gl/9.)*(.5+.5*max(gg.g,gg.b)), solchi=exp(-pow((abs(gl)-.95)/.42,2.))*(.35+.65*max(gg.g,gg.b)); ac*=1.-.34*gomma-.17*solchi;
      float str=n2(vec2(gl*5.5+floor(gm/70.)*7.,gm*.035)); ac*=1.-.42*gg.b*smoothstep(.62,.72,str)*smoothstep(4.4,1.2,abs(gl));
      float briciole=smoothstep(2.8,4.6,abs(gl))*smoothstep(9.,5.5,abs(gl))*gg.g*step(.9,h2(floor(vW.xz*vec2(21.,24.)+7.)))*near; ac*=1.-.3*briciole;
      ac=mix(vec3(dot(ac,vec3(.3333))),ac,.55)*vec3(1.03,1.,.965); diffuseColor.rgb=mix(ac,diffuseColor.rgb*(.86+.14*n2(vW.xz*3.))*(1.-.25*gomma),paint); float lucido=gomma*(1.-paint);
      // Angoli: contro il cordolo e l'erba l'asfalto prende meno luce.
      diffuseColor.rgb*=1.-.3*smoothstep(${(half - 1.3).toFixed(1)},${half.toFixed(1)},abs(gx));
      // Bagnato: si asciuga prima dove passano le gomme; le pozzanghere stanno nelle conche e verso i bordi.
      float umido=0.,pozza=0.; if(uWet>0.){ umido=clamp(uWet*1.25-gomma*.55*(1.-uRain)*(1.-uWet*.5),0.,1.); float conca=n2(vW.xz*vec2(.085,.11))*.68+n2(vW.xz*.37+4.)*.32+.12*smoothstep(3.,${half.toFixed(1)},abs(gx)); pozza=smoothstep(.56,.68,conca)*smoothstep(.45,.95,umido)*(1.-.6*gomma); diffuseColor.rgb*=mix(1.,${W.night ? '.36' : '.55'},umido); diffuseColor.rgb*=1.-.35*pozza; }`,
    late: `roughnessFactor=mix(roughnessFactor,.62,clamp(lucido,0.,1.)*.8); if(umido>0.){ roughnessFactor=mix(roughnessFactor,mix(.36,.05,pozza),umido); normal=normalize(mix(normal,nonPerturbedNormal,clamp(umido*.55+pozza,0.,1.)));
      if(uRain>0.&&near>.02){ vec2 gc=vW.xz*2.3,gi=floor(gc),gf=fract(gc)-.5; float gr=h2(gi),gt=fract(uT*(1.1+gr)+gr*7.); vec2 go=gf-vec2(h2(gi+3.)-.5,h2(gi+9.)-.5)*.5; float gd2=length(go),gw=sin((gd2-gt*.42)*46.)*smoothstep(.09,0.,abs(gd2-gt*.42))*(1.-gt); normal=normalize(normal+(viewMatrix*vec4(go.x,0.,go.y,0.)).xyz/max(gd2,.02)*gw*.55*near*uRain*(.25+.75*pozza)); } }` });
  m.normalScale.setScalar(0.75); return m;
}

/** Striscia lungo la pista con la sezione che cambia: `shape(d)` → [[lato, quota], ...]. */
function strip(track, from, to, shape, tile, step = 1) {
  const n = Math.max(2, Math.ceil((to - from) / step)), pos = [], uv = [], ix = []; let w = 0;
  for (let i = 0; i <= n; i++) { const d = from + (to - from) * i / n, p = shape(d); w = p.length; p.forEach(([lat, y], j) => { const q = track.at(d, lat); pos.push(q.x, q.y + y, q.z); uv.push(j / (w - 1), (d - from) / tile); }); if (i < n) for (let j = 0; j < w - 1; j++) { const k = i * w + j; ix.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); let up = 0; for (let i = 1; i < g.attributes.normal.count; i += 5) up += g.attributes.normal.getY(i); if (up < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); g.computeVertexNormals(); } return g;
}
export { strip };

/** I cordoli: dentro la curva attorno al punto di corda, fuori in uscita (più lunghi) e un pezzetto in ingresso. Le punte sfumano nell'asfalto. */
export function kerbsF1(group, track, W, runs, line) {
  const half = track.half, L = track.length, town = track.town, wide = town ? 1.25 : 2.1, high = town ? 0.075 : 0.1, [ca, cb] = W.curb.map(rgb), grit = seeded(8), n = layers(256, [[8, 0.4], [60, 0.6]], 41), hgt = new Float32Array(256 * 256);
  // Un blocco chiaro e uno scuro, ognuno con tre denti trasversali; vernice consumata e strisciate nere delle gomme.
  const map = colorMap(256, (x, y, i) => { const v = y % 128, tooth = (v % 42.67) / 42.67, joint = v < 3 || v > 125; hgt[i] = (tooth < 0.75 ? tooth / 0.75 : (1 - tooth) / 0.25) * 0.8 + n[i] * 0.12; const worn = Math.max(0, n[i] * 1.6 - 0.42) * (x < 150 ? 1 : 0.4), rub = x < 120 ? 0.16 * (1 - x / 120) + (n[(i * 3) % n.length] > 0.3 ? 0.13 : 0) : 0, k = (joint ? 0.72 : 1) * (0.95 + grit() * 0.05) * (1 - rub); return (y < 128 ? ca : cb).map((c) => (c * (1 - worn) + 128 * worn) * k); });
  const kerb = std('#ffffff', { map, normalMap: normalMap(256, hgt, 5), roughness: 0.55 }), out = std(W.astro ?? (W.runoff && W.runoff !== '#9b9ea2' && W.runoff !== '#8f8d88' ? W.runoff : '#3f7d4a'), { roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), sausage = std(W.sausage ?? '#f2a51a', { roughness: 0.5 });
  const bags = new Map(), keep = (m, g, d) => { const k = `${m.uuid}|${Math.floor(d / 420)}`; if (!bags.has(k)) bags.set(k, [m, []]); bags.get(k)[1].push(g); }; // un disegno solo per tratto
  const free = (d) => !track.pads.some((p) => Math.abs(p.d - d) < 5), lay = (s, a, b, w = wide) => { a = Math.max(4, a); b = Math.min(L - 4, b); if (b - a < 9) return; const t = (d) => ease((d - a) / 5) * ease((b - d) / 5), y0 = 0.045, g = strip(track, a, b, (d) => { const k = t(d), q = half - 0.12; return [[q, y0], [q + 0.1 + w * 0.5 * k, y0 + high * 0.55 * k], [q + 0.12 + w * 0.92 * k, y0 + high * k], [q + 0.16 + w * k, y0 + high * 0.75 * k], [q + 0.2 + w * k, 0]].map(([o, y]) => [o * s, y]); }, 3.2, 0.9); keep(kerb, g, a);
    if (!town) { const e = strip(track, Math.max(1, a - 3), Math.min(L - 1, b + 6), (d) => { const k = ease((d - a + 3) / 9) * ease((b + 6 - d) / 12); const t2 = ease((d - a) / 5) * ease((b - d) / 5), in0 = half + 0.12 + w * t2; return [[in0, 0.03], [in0 + 0.3 + 1.5 * k, 0.035]].map(([o, y]) => [o * s, y]); }, 6, 1); keep(out, e, a); } };
  for (const [a, b, side, tight] of runs) {
    let top = 0, apex = (a + b) / 2; for (let d = a; d <= b; d += 3) { const v = Math.abs(track.curv[Math.round(d / track.step) % track.N]) + (line ? line.at(d) * side * 0.0006 : 0); if (v > top) { top = v; apex = d; } }
    const len = b - a, inn = Math.min(len * 0.42, tight ? 17 : 26); lay(side, apex - inn, apex + inn); lay(-side, b - Math.min(18, len * 0.3), b + (tight ? 20 : 26)); if (len > 26) lay(-side, a - 13, a + 6, wide * 0.8);
    if (tight && !town && len < 75) { const g = strip(track, apex - 5, apex + 5, (d) => { const k = ease((d - apex + 5) / 1.2) * ease((apex + 5 - d) / 1.2); return [[0, 0.02], [0.1, 0.17], [0.32, 0.24], [0.54, 0.17], [0.64, 0.02]].map(([o, y]) => [(half + wide + 0.35 + o) * side, 0.02 + y * k]); }, 4, 0.8); keep(sausage, g, apex); }
  }
  for (const [m, list] of bags.values()) { const o = new THREE.Mesh(mergeGeometries(list), m); o.receiveShadow = true; group.add(o); }
  return free;
}

/** Barriere a blocchi delle curve: moduli di plastica legati fra loro, due file di gomme fasciate dietro. */
export function blocksF1(track, W, places, scatter) {
  const [a, b] = W.tyres, N = 256, n = layers(256, [[5, 0.5], [40, 0.5]], 51), h = new Float32Array(N * N), map = colorMap(N, (x, y, i) => { const v = (y % 86) / 86, groove = v < 0.09 || v > 0.93, edge = x < 5 || x > 250, belt = y > 112 && y < 144 && x % 128 > 50 && x % 128 < 78; h[i] = groove || edge ? 0 : belt ? 1.2 : 0.85; const k = (groove || edge ? 0.55 : belt ? 0.35 : 1) * (0.93 + n[i] * 0.22) * (0.8 + 0.2 * (1 - y / N)); return [255 * k, 255 * k, 255 * k]; });
  const block = tint(new THREE.BoxGeometry(0.95, 1.15, 1.94, 1, 3, 1).translate(0, 0.575, 0), (q, c) => c.setScalar(q.y < 0.05 ? 0.42 : q.y < 0.5 ? 0.86 : 1)) /* scure in basso, dove toccano terra */, m = std('#ffffff', { map, normalMap: normalMap(N, h, 2.5), roughness: 0.55, vertexColors: true }); scatter(block, m, places.map((o, i) => ({ ...o, c: Math.floor(i / 3) % 2 ? a : b })), { cell: 520 });
}

/** Le piazzole della griglia: la staffa bianca, il numero giallo e la riga centrale. */
export function gridF1(group, track, spots) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#f6f6f2'; x.fillRect(8, 8, 240, 16); x.fillRect(8, 8, 14, 150); x.fillRect(234, 8, 14, 150); x.fillStyle = '#f4c81e'; x.fillRect(60, 40, 136, 8);
  x.globalCompositeOperation = 'destination-out'; const r = seeded(6); for (let i = 0; i < 500; i++) { x.globalAlpha = 0.5; x.fillRect(r() * 256, r() * 170, 1 + r() * 4, 1 + r() * 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = std('#ffffff', { map: t, transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), pos = [], uv = [], ix = [];
  spots.forEach(([d, lat], i) => { for (const [a, b, u, v] of [[2.9, 1.75, 0, 1], [2.9, -1.75, 1, 1], [-4, 1.75, 0, 0], [-4, -1.75, 1, 0]]) { const p = track.at(d + a, lat - b); pos.push(p.x, p.y + 0.045, p.z); uv.push(u, v); } ix.push(...[0, 2, 1, 1, 2, 3].map((k) => k + i * 4)); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); g.computeVertexNormals(); } const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 1; group.add(o);
}

/** L'ombra che si raccoglie al piede dei muretti: una striscia sola per lato, lungo tutta la pista. */
export function footShade(group, track, spans) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 4; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, 'rgba(8,10,16,0)'); g.addColorStop(0.7, 'rgba(8,10,16,.28)'); g.addColorStop(1, 'rgba(8,10,16,.6)'); x.fillStyle = g; x.fillRect(0, 0, 32, 4);
  const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), list = []; for (const [a, b] of spans) for (const s of [1, -1]) list.push(strip(track, a, b, () => [[(track.wall - 0.9) * s, 0.03], [(track.wall + 0.05) * s, 0.03]], 8, 3));
  const o = new THREE.Mesh(mergeGeometries(list), m); o.renderOrder = 1; group.add(o);
}
