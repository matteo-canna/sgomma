// Polvere, fumo, scintille, segni delle gomme: riserve fisse, niente si crea durante la gara.
import * as THREE from 'three';
import { RAIN, WET as DAMP, layers } from './base.js';
import { on } from './atmosfera.js';
import { SLIDE } from '../sim.js';
import { makeTrails } from './elettrica.js';

/** Bozzi del fumo, uguali per tutti gli sbuffi ma girati e spostati a caso. */
function lumps() { const n = 64, h = layers(n, [[4, 0.6], [9, 0.45], [20, 0.25]], 91), d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) d[i * 4] = d[i * 4 + 3] = Math.min(255, Math.max(0, 127 + h[i] * 200)); const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

function cloud(max, glow) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(max * 3), col = new Float32Array(max * 4), size = new Float32Array(max), way = new Float32Array(max * 3).map(() => Math.random());
  g.setAttribute('way', new THREE.BufferAttribute(way, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('tone', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('size', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { px: { value: 600 }, lump: { value: glow ? null : lumps() } },
    // `way`: per le scintille è la velocità (diventano strisce), per il fumo tre numeri a caso.
    vertexShader: `attribute vec4 tone; attribute float size; attribute vec3 way; varying vec4 c; varying vec3 w; uniform float px;
      void main(){ c=tone; vec4 q=modelViewMatrix*vec4(position,1.); c.a*=smoothstep(1.5,8.,-q.z); gl_Position=projectionMatrix*q; float s=size;
      ${glow ? 'vec2 d=(modelViewMatrix*vec4(way,0.)).xy; float l=length(d); w=vec3(d/max(l,.001),1.+min(l*.22,3.5)); s*=w.z;' : 'w=way;'}
      gl_PointSize=min(s*px/max(.5,-q.z),px*.3); }`,
    fragmentShader: glow ? 'varying vec4 c; varying vec3 w; void main(){ vec2 p=(gl_PointCoord-.5)*2.; p.y=-p.y; vec2 k=vec2(dot(p,w.xy),dot(p,vec2(-w.y,w.x))*w.z); float d=length(k); float a=smoothstep(1.,.1,d)*c.a; if(a<.01) discard; gl_FragColor=vec4(c.rgb*a,a); }'
      : 'varying vec4 c; varying vec3 w; uniform sampler2D lump; void main(){ vec2 p=gl_PointCoord-.5; float t=w.z*6.28,n=texture2D(lump,mat2(cos(t),sin(t),-sin(t),cos(t))*p*.55+w.xy).r-.5; float d=length(p)*2.+n*.75; float a=smoothstep(.92,.4,d)*c.a; if(a<.01) discard; gl_FragColor=vec4(c.rgb*(1.06-p.y*.55+n*.5),a); }',
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = glow ? 6 : 5;
  const list = Array.from({ length: max }, () => ({ life: 0 })); let next = 0; const k = new THREE.Color();
  return {
    mesh: o, px: m.uniforms.px, floor: 0, // `floor`: quota della strada dove nascono gli sbuffi
    add(x, y, z, vx, vy, vz, { color, life, from, to, alpha = 0.6, fall = 0, drag = 1.5, hot = 1 }) { const p = list[next]; next = (next + 1) % max; k.set(color); Object.assign(p, { low: this.floor + 0.06, x, y, z, vx, vy, vz, life, max: life, from, to, alpha, fall, drag, r: k.r * hot, g: k.g * hot, b: k.b * hot }); },
    tick(dt) {
      list.forEach((p, i) => {
        if (p.life <= 0) { size[i] = 0; return; }
        p.life -= dt; const f = Math.exp(-p.drag * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f - p.fall * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.low) { p.y = p.low; p.vy *= -0.4; }
        const t = 1 - Math.max(0, p.life) / p.max; pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; size[i] = p.life > 0 ? p.from + (p.to - p.from) * t : 0;
        col[i * 4] = p.r; col[i * 4 + 1] = p.g; col[i * 4 + 2] = p.b; if (glow) { way[i * 3] = p.vx; way[i * 3 + 1] = p.vy; way[i * 3 + 2] = p.vz; } col[i * 4 + 3] = p.alpha * Math.min(1, t * 8) * (1 - t);
      });
      for (const a of glow ? ['position', 'tone', 'size', 'way'] : ['position', 'tone', 'size']) g.attributes[a].needsUpdate = true;
    },
  };
}

/** Strisce nere: un anello di tratti, i più vecchi vengono riscritti. */
function skids(max, { color = '#15161a', wide = 0.2, alpha = 0.5, map = null } = {}) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(max * 12), col = new Float32Array(max * 16), ix = []; for (let i = 0; i < max; i++) { const k = i * 4; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix); if (map) { const uv = new Float32Array(max * 8); for (let i = 0; i < max; i++) uv.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, map, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.frustumCulled = false; o.renderOrder = 1;
  const last = new Map(); let next = 0;
  return {
    mesh: o,
    lift(key) { last.delete(key); }, tint(c) { o.material.color.set(c); },
    wipe() { col.fill(0); last.clear(); g.attributes.color.needsUpdate = true; },
    draw(key, x, z, h, high) {
      const w = wide, a = [x + Math.cos(h) * w, z - Math.sin(h) * w, x - Math.cos(h) * w, z + Math.sin(h) * w], b = last.get(key);
      if (b && Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.35) return; if (high) { a[4] = high(a[0], a[1]) + 0.045; a[5] = high(a[2], a[3]) + 0.045; } else a[4] = a[5] = 0.045; last.set(key, a); if (!b || Math.hypot(b[0] - a[0], b[1] - a[1]) > 4) return;
      const i = next; next = (next + 1) % max; [b[0], b[4], b[1], b[2], b[5], b[3], a[0], a[4], a[1], a[2], a[5], a[3]].forEach((v, j) => { pos[i * 12 + j] = v; });
      for (let j = 0; j < 4; j++) col.set([1, 1, 1, alpha], i * 16 + j * 4); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    },
  };
}

const WET = { sapone: '#d8f6ff', ghiaccio: '#ffffff', giungla: '#bfeedd' }, DRY = { deserto: '#f0c48a', autunno: '#e0c090', vulcano: '#a08a88', spiaggia: '#f4dfae', formaggio: '#ffe08a' };
/** Pista con più terreni: `dust` la nube che si alza sul ciglio, `bits` le schegge, `trail` il velo dietro a chi corre, `fly` ciò che le ruote lanciano sempre, `wet` gocce. */
const LANDS = { terra: { dust: '#c59a66', bits: ['#7c9234', '#8a5a34'], trail: '#d8b484', ruts: true }, legno: { dust: '#e2c290', bits: ['#c98a45', '#f3cc88'] }, pietra: { dust: '#b9c2cc', bits: ['#8b8c9c'], wet: '#d5ecf6' }, corteccia: { dust: '#b08a68', bits: ['#7c9234', '#7a5038'], fly: ['#7c9234', '#7a5038'], often: 0.05 }, foglie: { dust: '#e6a25a', bits: ['#e2761f', '#f6b545', '#c23a1c'], fly: ['#e2761f', '#f6b545', '#c23a1c', '#b9a83c'], often: 0.3 }, funghi: { dust: '#ffe9c4', bits: ['#fff4d8'], trail: '#fff0d4' },
  sabbia: { dust: '#f6e6c4', bits: ['#ffffff', '#f0c890'], trail: '#fff2d8', ruts: true }, marmo: { dust: '#e8ecec', bits: ['#ffffff', '#c8d4d8'] }, roccia: { dust: '#a8b4c4', bits: ['#7c8898', '#c4ccd8'], trail: '#c4d0de' }, corallo: { dust: '#ffd8c8', bits: ['#ff8f8a', '#ffc27a'], trail: '#ffe4d8' }, osso: { dust: '#f6e8cc', bits: ['#fff6e0', '#d8c098'] }, basalto: { dust: '#8a7470', bits: ['#ff8a3a', '#ffc04a', '#4a3a3a'], fly: ['#ff8a3a', '#ffc04a'], often: 0.05 },
  cristallo: { dust: '#d8c8ff', bits: ['#b07aff', '#6ad8ff', '#ffffff'], fly: ['#c8a0ff', '#8ae0ff'], often: 0.05 }, muschio: { dust: '#a8e0c8', bits: ['#4fc8a0', '#8affd8'], trail: '#b8f0d8' }, prato: { dust: '#d8c08a', bits: ['#7cb834', '#a8d85a'], trail: '#e8d4a4', ruts: true }, ferro: { dust: '#c8ccd0', bits: ['#ffd86a', '#ffb03a'] } };
/** Il solco: terra smossa, scura nel mezzo e con un orlo chiaro ai lati. */
function rut() { const c = document.createElement('canvas'); c.width = 32; c.height = 32; const x = c.getContext('2d'); for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) { const u = Math.abs(i - 15.5) / 16, edge = u > 0.66 && u < 0.9, v = edge ? 215 : 70 + Math.random() * 50, a = u > 0.9 ? 0 : edge ? 0.6 : 0.95; x.fillStyle = `rgba(${v},${v},${v},${a * (0.75 + Math.random() * 0.25)})`; x.fillRect(i, j, 1, 1); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function makeEffects() {
  const ruts = skids(900, { color: '#8a7350', wide: 0.27, alpha: 0.8, map: rut() });
  const smoke = cloud(900, false), light = cloud(700, true), marks = skids(1400), group = new THREE.Group(), R = () => Math.random() - 0.5, was = [], knee = new THREE.Vector3(); let ground = ['#b99a63', '#4f9a35'], puff = '#eef0f2', lit = 1; const base = (y) => { smoke.floor = light.floor = y; return y; };
  const volts = makeTrails(16); let clock = 0; group.add(marks.mesh, ruts.mesh, smoke.mesh, volts.mesh, light.mesh);
  return {
    group,
    /** `dust`: polvere e zolle nel colore del mondo; `smoke`: fumo delle gomme. */
    reset(dust, smoke) { ground = dust ?? ground; puff = smoke ?? '#eef0f2'; lit = smoke ? 1.7 : 1; marks.wipe(); ruts.wipe(); ruts.tint(new THREE.Color(ground[0]).multiplyScalar(0.62)); volts.wipe(); was.length = 0; },
    lens(px) { smoke.px.value = light.px.value = px; },
    /** Vapore della patata: poco all'inizio, tanto quando sta per scoppiare. */
    steam(x, y, z, dt, hurry) { base(y - 3); if (Math.random() < dt * (5 + hurry * 14)) smoke.add(x + R() * 0.5, y, z + R() * 0.5, R(), 1.6 + Math.random(), R(), { color: hurry > 0.6 ? '#8a6a5a' : '#f4f4f4', life: 0.6, from: 0.16, to: 0.7, alpha: 0.4 }); },
    /** Scia luminosa di un tiro forte. */
    trail(x, y, z, color, dt) { base(0); for (let i = 0; i < 2; i++) if (Math.random() < dt * 50) light.add(x + R() * 1.6, y + R() * 1.6, z + R() * 1.6, R() * 2, R() * 2, R() * 2, { color, life: 0.45, from: 1.1, to: 0.1, alpha: 0.7, hot: 2 }); },
    /** Coriandoli: cadono piano nei colori della festa. */
    confetti(x, y, z, n = 40, low = 0) { y += base(low); const tones = ['#ffd21f', '#ff4d5a', '#3d8bff', '#4cc46a', '#ff8fc0', '#ffffff']; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 7; smoke.add(x + R(), y, z + R(), Math.cos(a) * v, 5 + Math.random() * 7, Math.sin(a) * v, { color: tones[i % 6], life: 1.8 + Math.random() * 1.4, from: 0.2, to: 0.17, alpha: 3, fall: 7, drag: 1.1, hot: 1.3 }); } },
    burst(x, z, big, low = 0) {
      base(low);
      for (let i = 0; i < (big ? 46 : 22); i++) { const a = Math.random() * 6.28, v = (big ? 15 : 8) * (0.4 + Math.random()); light.add(x, low + 1, z, Math.cos(a) * v, 3 + Math.random() * 9, Math.sin(a) * v, { color: i % 3 ? '#ff8a1f' : '#ffe27a', life: 0.55 + Math.random() * 0.4, from: 0.7, to: 0.1, alpha: 1, fall: 22, hot: 3 }); }
      for (let i = 0; i < (big ? 26 : 12); i++) smoke.add(x + R() * 3, low + 0.8, z + R() * 3, R() * 9, 2 + Math.random() * 3, R() * 9, { color: i % 2 ? '#6b625c' : '#a59a90', life: 1.1 + Math.random() * 0.7, from: 1.4, to: big ? 5.5 : 3.4, alpha: 0.6 });
    },
    /** Sportellata: una manciata di scintille fra i due kart. */
    clash(x, z, n, low = 0) { base(low); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 3 + Math.random() * 6; light.add(x, low + 0.7, z, Math.cos(a) * v, 2 + Math.random() * 4, Math.sin(a) * v, { color: i % 2 ? '#ffd86a' : '#ffffff', life: 0.22 + Math.random() * 0.24, from: 0.34, to: 0.05, alpha: 1, fall: 14, hot: 3 }); } },
    /** Pozzanghera presa in pieno: un ventaglio d'acqua ai due lati. */
    splash(x, z, low = 0) { base(low); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, v = 4 + Math.random() * 7; smoke.add(x + R(), low + 0.15, z + R(), Math.cos(a) * v, 3 + Math.random() * 4.5, Math.sin(a) * v, i % 3 ? { color: '#e4edf4', life: 0.5 + Math.random() * 0.3, from: 0.16, to: 0.08, alpha: 1.6, fall: 13, drag: 0.5 } : { color: '#cfdae2', life: 0.6 + Math.random() * 0.3, from: 0.6, to: 3.2, alpha: 0.22, fall: 3 }); } },
    tick(dt, race, karts, W) {
      const n = dt * 60, T = race.track, high = T.flat ? null : (i) => (x, z) => T.top(karts[i].gi, x, z);
      race.karts.forEach((k, i) => {
        const m = karts[i], s = m.scale.x, h = m.rotation.y, fx = Math.sin(h), fz = Math.cos(h), rx = -fz, rz = fx, air = m.up > 0.4, level = high?.(i), v = Math.abs(k.v), land = LANDS[T.landAt?.(k.dist)], soil = land?.dust ?? ground[0], chip = () => (land ? land.bits[Math.floor(Math.random() * land.bits.length)] : ground[1]), at = (r, f) => [m.position.x + (rx * r + fx * f) * s, m.position.z + (rz * r + fz * f) * s], old = was[i] ?? {};
        for (const side of [1, -1]) {
          if (m.two && side < 0) continue; // due ruote in fila: una traccia sola
          const [x, z] = m.two ? at(0, -1.06) : at(1.05 * side, -1.15), g = base(level ? level(x, z) : 0), key = i * 2 + (side > 0 ? 1 : 0);
          if (!air && !k.off && (k.drift || k.spin > 0 || (m.two && k.frena > 0.8 && v > 16 && k.piega < 0.3)) && v > 5) marks.draw(key, x, z, h, level); else marks.lift(key);
          if (!air && k.off && !k.box && v > 3 && (!land || land.ruts) && on('solchi')) ruts.draw(key, x, z, h, level); else ruts.lift(key);
          // Sul bagnato ogni ruota alza una nube d'acqua, che chi segue si trova davanti.
          if (DAMP.value > 0.3 && !air && v > 14 && Math.random() < 1.1 * n * DAMP.value) smoke.add(x, g + 0.25, z, -fx * v * 0.1 + rx * side * 1.6 + R() * 2, 1.6 + Math.random() * 2, -fz * v * 0.1 + rz * side * 1.6 + R() * 2, { color: '#d3dce4', life: 0.4 + Math.random() * 0.45, from: 0.7, to: 3.6 + v * 0.03, alpha: 0.075 + 0.035 * RAIN.value, fall: 1.5, hot: 1.02 });
          if (k.drift && !air) {
            const tone = k.charge > SLIDE.huge ? '#b44cff' : k.charge > SLIDE.big ? '#ff7a1a' : k.charge > SLIDE.small ? '#ffd21f' : '#4bc4ff';
            for (let j = 0; j < 2; j++) if (Math.random() < 0.75 * n) light.add(x, g + 0.15, z, -fx * v * 0.25 + rx * side * 3 + R() * 5, 2 + Math.random() * 4, -fz * v * 0.25 + rz * side * 3 + R() * 5, { color: tone, life: 0.22 + Math.random() * 0.25, from: 0.34, to: 0.06, alpha: 1, fall: 15, hot: 3.4 });
            if (Math.random() < 0.55 * n * (1 - 0.9 * Math.min(1, DAMP.value * 1.4))) smoke.add(x, g + 0.25, z, R() * 2, 0.8 + Math.random(), R() * 2, { color: puff, life: 0.6 + Math.random() * 0.4, from: 0.5, to: 2.1, alpha: 0.4, hot: lit });
          }
          if (k.box && k.box.fase !== 'fermo') continue; // la corsia box è asfalto: niente polvere
          if (k.off && !air && v > 6 && Math.random() < 0.6 * n) { smoke.add(x, g + 0.2, z, R() * 3, 1.2 + Math.random() * 1.5, R() * 3, { color: soil, life: 0.7 + Math.random() * 0.4, from: 0.5, to: 2.3, alpha: 0.42 }); if (Math.random() < 0.5) smoke.add(x, g + 0.2, z, R() * 5 - fx * 4, 3 + Math.random() * 4, R() * 5 - fz * 4, { color: chip(), life: 0.6, from: 0.22, to: 0.16, alpha: 1.6, fall: 16, drag: 0.4 }); }
          // Gocce dalle ruote dove è bagnato, un filo di polvere dietro a chi corre dove è secco.
          const drops = land ? land.wet : WET[W?.id], veil = land ? land.trail : DRY[W?.id];
          if (land?.fly && !air && v > 14 && Math.random() < (k.drift ? 3 : 1) * land.often * n) smoke.add(x, g + 0.2, z, -fx * v * 0.15 + rx * side * 2 + R() * 4, 2.5 + Math.random() * 3.5, -fz * v * 0.15 + rz * side * 2 + R() * 4, { color: land.fly[Math.floor(Math.random() * land.fly.length)], life: 0.7 + Math.random() * 0.5, from: 0.3, to: 0.24, alpha: 2, fall: 8, drag: 0.8 });
          if (drops && !air && v > 14 && Math.random() < (k.drift ? 0.9 : 0.28) * n) smoke.add(x, g + 0.12, z, -fx * v * 0.12 + rx * side * 2 + R() * 3, 2.2 + Math.random() * 2.6, -fz * v * 0.12 + rz * side * 2 + R() * 3, { color: drops, life: 0.45 + Math.random() * 0.25, from: 0.1, to: 0.07, alpha: 1.8, fall: 13, drag: 0.4, hot: 1.3 });
          if (veil && !air && !k.off && !k.drift && v > 22 && Math.random() < 0.2 * n) smoke.add(x, g + 0.15, z, R(), 0.5 + Math.random() * 0.5, R(), { color: veil, life: 0.8, from: 0.3, to: 1.7, alpha: 0.2 });
          if (k.boost > 0) for (let j = 0; j < 2; j++) if (Math.random() < 0.8 * n) { const [ex, ez] = at(0.5 * side, -2.4); light.add(ex, m.position.y + 1.05 * s, ez, -fx * 6 + R() * 2, R() * 2, -fz * 6 + R() * 2, { color: Math.random() > 0.4 ? '#ff7a1a' : '#ffd21f', life: 0.28 + Math.random() * 0.22, from: 0.3, to: 0.05, alpha: 1, hot: 3.2 }); }
        }
        if (m.two) { // il ginocchio che striscia, e la moto per terra
          const p = m.bike.knee; if (p && !k.off && v > 15 && Math.random() < 0.55 * n) { knee.copy(p).applyMatrix4(m.matrixWorld); const g = level ? level(knee.x, knee.z) : 0; for (let j = 0; j < 2; j++) light.add(knee.x, g + 0.08, knee.z, fx * v * 0.35 + R() * 3, 0.8 + Math.random() * 2.2, fz * v * 0.35 + R() * 3, { color: j ? '#ffd27a' : '#ff9a3a', life: 0.16 + Math.random() * 0.22, from: 0.13, to: 0.03, alpha: 1, fall: 12, hot: 3.2 }); }
          if (k.caduta && v > 3) { const [cx, cz] = at((Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 2.4), g = level ? level(cx, cz) : 0; if (!k.off && Math.random() < 0.9 * n) for (let j = 0; j < 3; j++) light.add(cx, g + 0.12, cz, Math.sin(k.dir ?? h) * v * 0.6 + R() * 7, 1 + Math.random() * 4.5, Math.cos(k.dir ?? h) * v * 0.6 + R() * 7, { color: j ? '#ffd86a' : '#ff8a2a', life: 0.24 + Math.random() * 0.4, from: 0.2, to: 0.04, alpha: 1, fall: 14, hot: 3.4 }); if (Math.random() < 0.8 * n) smoke.add(cx, g + 0.3, cz, R() * 3, 1.2 + Math.random(), R() * 3, { color: k.off ? ground[0] : '#d8d4cc', life: 0.7 + Math.random() * 0.5, from: 0.6, to: 2.8, alpha: 0.4 }); if (k.off && Math.random() < 0.8 * n) smoke.add(cx, g + 0.3, cz, R() * 8, 4 + Math.random() * 5, R() * 8, { color: ground[1], life: 0.7, from: 0.26, to: 0.18, alpha: 1.6, fall: 16, drag: 0.4 }); }
          if (k.elec && !air && Math.random() < 0.8 * n) { const [ex, ez] = at(0.05 * (Math.random() > 0.5 ? 1 : -1), -1.45), y = m.position.y + 1.34; light.add(ex, y, ez, fx * v * 0.4 + R() * 3, R() * 2 + 0.6, fz * v * 0.4 + R() * 3, { color: Math.random() > 0.5 ? m.volt : '#ffffff', life: 0.14 + Math.random() * 0.18, from: 0.2, to: 0.04, alpha: 1, fall: 3, hot: 3.6 }); }
        } else
        // Boost elettrico: scariche bianche e nel colore della scuderia da ruote e ala, oltre ai nastri di elettrica.js.
        if (k.elec && !air) for (const side of [1, -1]) if (Math.random() < 0.85 * n) { const wing = Math.random() < 0.4, [ex, ez] = at((wing ? 0.67 : 1) * side, wing ? -2.95 : -2.3); light.add(ex, m.position.y + (wing ? 1.35 : 0.2) * s, ez, fx * v * 0.45 + rx * side * 2.5 + R() * 7, R() * 5 + 1.2, fz * v * 0.45 + rz * side * 2.5 + R() * 7, { color: Math.random() > 0.6 ? m.volt : Math.random() > 0.4 ? '#c9ff2e' : '#ffffff', life: 0.16 + Math.random() * 0.2, from: 0.24, to: 0.04, alpha: 1, fall: 4, hot: 3.6 }); }
        if (old.air && !air) for (let j = 0; j < 14; j++) { const a = (j / 14) * 6.28; smoke.add(m.position.x + Math.cos(a), m.low + 0.2, m.position.z + Math.sin(a), Math.cos(a) * 7, 0.8, Math.sin(a) * 7, { color: k.off || land ? soil : '#e4e0d8', life: 0.6, from: 0.7, to: 2.2, alpha: 0.5 }); }
        if (v < 4 && !air && Math.random() < 0.12 * n) { const [ex, ez] = m.two ? at(-0.3, -1.1) : at(0.5 * (Math.random() > 0.5 ? 1 : -1), -2.2); smoke.add(ex, m.low + 1.05, ez, -fx * 1.5, 0.7, -fz * 1.5, { color: '#d8dadf', life: 0.8, from: 0.2, to: 0.9, alpha: 0.35 }); }
        was[i] = { air };
      });
      clock += dt; volts.tick(dt, clock, race, karts, (i) => karts[i].volt); smoke.tick(dt); light.tick(dt);
    },
  };
}
