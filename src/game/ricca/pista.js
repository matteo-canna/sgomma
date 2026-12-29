// Due cose che si vedono in pista sul pianeta Formula: la linea di guida stesa sull'asfalto e la safety car.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { raceLine } from '../linea.js';
import { MOTO, andatura } from '../moto.js';
import { put, std } from './base.js';

/** Quanto si riesce a girare, in radianti al secondo: di qui si sa a che velocità una curva non si tiene più. Viene dalla simulazione (lo controlla test/nove.test.js). */
export const GIRA = 1.78;
/** Quanto pesa la curva a `v` m/s: sotto 0,5 si può spingere col boost, sopra 0,82 bisogna togliere qualcosa. */
export const sforzo = (bend, v) => (bend * v) / GIRA;
export const COLORI = { verde: 0.5, giallo: 0.82 };
/** La piega della traiettoria, ammorbidita: { n, ds, bend }. */
export function piega(track) { const l = raceLine(track), b = l.bend, n = l.n; return { n, ds: l.ds, bend: b.map((_, i) => (b[(i + n - 1) % n] + b[i] + b[(i + 1) % n]) / 3) }; }

const LARGA = 0.62, PASSO = 2;
/** Sulle moto il colore dice proprio se si sta andando troppo forte per quel punto: in ogni punto si sa a che velocità bisogna esserci già. Qui le soglie, in quota di quella velocità. */
export const SOGLIE = { verde: 0.93, giallo: 1.03 };
/** La striscia: una sola per tutta la pista. `segui(kart)` la accende per un riquadro, da poco davanti alla macchina fino a un centinaio di metri. */
export function makeGuida(track) {
  const line = raceLine(track), { n, ds, bend } = piega(track), N = Math.round(track.length / PASSO), pos = [], dato = [], ix = [], at = (d) => { const u = (((d / ds) % n) + n) % n, i = Math.floor(u), f = u - i; return bend[i] * (1 - f) + bend[(i + 1) % n] * f; };
  for (let i = 0; i <= N; i++) {
    const d = (i / N) * track.length, lat = line.at(d), p = track.at(d, lat), a = line.at(d - 2), b = line.at(d + 2), q0 = track.at(d - 2, a), q1 = track.at(d + 2, b), h = Math.atan2(q1.x - q0.x, q1.z - q0.z), nx = -Math.cos(h), nz = Math.sin(h);
    let piu = 0; for (let k = 0; k <= 22; k += 4) piu = Math.max(piu, at(d + k) * (1 - k / 60)); if (track.moto) piu = 1 / andatura(track, d, MOTO.tiene, MOTO.freno * 0.8); // il colore arriva un poco prima della curva, così si fa in tempo
    for (const s of [1, -1]) { const x = p.x + nx * LARGA * s, z = p.z + nz * LARGA * s; pos.push(x, p.y + 0.062, z); dato.push(d, s, piu); }
    if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('dato', new THREE.Float32BufferAttribute(dato, 3)); g.setIndex(ix);
  const conto = track.moto ? 'q.z*v' : `q.z*max(v,38.)/${GIRA}`, verde = track.moto ? SOGLIE.verde : COLORI.verde, giallo = track.moto ? SOGLIE.giallo : COLORI.giallo, dolce = track.moto ? 0.035 : 0.06;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, uniforms: { io: { value: 0 }, v: { value: 0 }, giro: { value: track.length }, notte: { value: 0 } },
    vertexShader: 'attribute vec3 dato; varying vec3 q; void main(){ q=dato; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 q; uniform float io,v,giro,notte; void main(){
      float s=mod(q.x-io,giro); if(s<4.||s>125.) discard; float a=smoothstep(4.,13.,s)*smoothstep(125.,70.,s), w=abs(q.y);
      float k=${conto}, t=fract(q.x/4.6+w*.42);
      vec3 c=mix(vec3(.10,.95,.36),vec3(1.,.80,.07),smoothstep(${(verde - dolce).toFixed(3)},${(verde + dolce).toFixed(3)},k)); c=mix(c,vec3(1.,.13,.10),smoothstep(${(giallo - (track.moto ? dolce : 0.07)).toFixed(3)},${(giallo + (track.moto ? dolce : 0.05)).toFixed(3)},k));
      float f=smoothstep(.02,.09,t)*smoothstep(.62,.55,t)*smoothstep(1.,.86,w); if(a*f<.02) discard; gl_FragColor=vec4(c*mix(1.25,1.,notte),a*f*.86); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; o.visible = false;
  return { mesh: o, segui(k, notte = false) { o.visible = !!k && k.done === null && !k.box; if (!o.visible) return; m.uniforms.io.value = ((k.dist % track.length) + track.length) % track.length; m.uniforms.v.value = Math.abs(k.v) / (track.moto ? Math.sqrt(k.presa ?? 1) : 1); m.uniforms.notte.value = notte ? 1 : 0; m.uniformsNeedUpdate = true; }, drop() { g.dispose(); m.dispose(); } };
}

/**
 * Una forma liscia fatta a fette: `sezioni` = [avanti, mezza larghezza, quota sotto, quota sopra, quanto è squadrata]. Le fette in mezzo si ammorbidiscono da sole.
 * Le due fiancate sono separate, con la loro metà di tela: sopra quella di sinistra, sotto quella di destra, così le scritte si leggono da tutte e due le parti.
 */
function guscio(sezioni, fette = 44, giro = 18) {
  const pos = [], uv = [], ix = [], z0 = sezioni[0][0], z1 = sezioni.at(-1)[0], curve = [0, 1, 2, 3, 4].map((j) => new THREE.CatmullRomCurve3(sezioni.map((q) => new THREE.Vector3(q[j], 0, 0)), false, 'centripetal')), val = (j, u) => { const n = sezioni.length - 1, f = u * n, i = Math.min(n - 1, Math.floor(f)); return j ? curve[j].getPoint(u).x : sezioni[i][0] + (sezioni[i + 1][0] - sezioni[i][0]) * (f - i); };
  const punto = (u, k, lato) => { const [z, w, a, b, e] = [0, 1, 2, 3, 4].map((j) => val(j, u)), t = (k / giro) * Math.PI, c = Math.sin(t), q = Math.cos(t), sup = (v) => Math.sign(v) * Math.abs(v) ** (2 / e); return [lato * w * Math.abs(sup(c)), (a + b) / 2 + ((b - a) / 2) * sup(q), z]; };
  const vert = (p, lato) => { pos.push(...p); const u = (p[2] - z0) / (z1 - z0), v = Math.min(1, Math.max(0, (p[1] - 0.2) / 1)); uv.push(u, lato > 0 ? v * 0.5 + 0.5 : v * 0.5); return pos.length / 3 - 1; };
  for (const lato of [1, -1]) {
    const from = pos.length / 3; for (let i = 0; i <= fette; i++) for (let k = 0; k <= giro; k++) vert(punto(i / fette, k, lato), lato);
    for (let i = 0; i < fette; i++) for (let k = 0; k < giro; k++) { const a = from + i * (giro + 1) + k, b = a + giro + 1; if (lato > 0) ix.push(a, b, a + 1, b, b + 1, a + 1); else ix.push(a, a + 1, b, b, a + 1, b + 1); }
    for (const [u, dir] of [[0, -1], [1, 1]]) { const c = [0, (val(2, u) + val(3, u)) / 2, val(0, u)], m = vert(c, lato), ring = Array.from({ length: giro + 1 }, (_, k) => vert(punto(u, k, lato), lato)); for (let k = 0; k < giro; k++) if (dir * lato > 0) ix.push(m, ring[k + 1], ring[k]); else ix.push(m, ring[k], ring[k + 1]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < n.count; i++) if (Math.abs(p.getX(i)) < 1e-4 && Math.abs(n.getZ(i)) < 0.95) { const l = Math.hypot(n.getY(i), n.getZ(i)) || 1; n.setXYZ(i, 0, n.getY(i) / l, n.getZ(i) / l); } // niente riga dove le due metà si toccano
  return g;
}
const tela = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** Le fiancate dipinte: argento, freccia arancione che sale verso il muso, la scritta, i tagli delle porte. */
function fiancate(x, w, h) {
  const H = h / 2; for (const [y0, flip] of [[0, true], [H, false]]) {
    x.save(); x.translate(flip ? w : 0, y0); x.scale(flip ? -1 : 1, 1); const Z = (z) => (flip ? w - ((z + 2.5) / 5) * w : ((z + 2.5) / 5) * w), Y = (y) => H - (y - 0.2) * H; x.fillStyle = '#d9dde1'; x.fillRect(0, 0, w, H); x.beginPath(); x.rect(0, 0, w, H); x.clip();
    x.fillStyle = '#ff6a13'; x.beginPath(); for (const [i, [z, y]] of [[-2.6, 0.52], [-0.4, 0.5], [1.6, 0.62], [2.6, 0.7], [2.6, 0.6], [1.6, 0.46], [-0.4, 0.32], [-2.6, 0.32]].entries()) x[i ? 'lineTo' : 'moveTo'](Z(z), Y(y)); x.fill(); x.fillStyle = '#14171c'; x.fillRect(0, Y(0.31), w, H);
    x.strokeStyle = 'rgba(20,24,30,.55)'; x.lineWidth = 3; for (const z of [0.72, -0.62]) { x.beginPath(); x.moveTo(Z(z), Y(1.1)); x.lineTo(Z(z - (z > 0 ? 0.1 : -0.06)), Y(0.36)); x.stroke(); } x.fillStyle = '#2a2f37'; x.fillRect(Math.min(Z(-0.36), Z(-0.56)), Y(0.9), Math.abs(Z(-0.36) - Z(-0.56)), 8);
    x.fillStyle = '#14171c'; x.font = "italic 800 62px 'Folle',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; const k = Math.min(1, (w * 0.27) / x.measureText('SAFETY CAR').width); x.translate(Z(0.06), Y(0.75)); x.scale(k, 1); x.fillText('SAFETY CAR', 0, 0); x.restore();
  }
}
/** La safety car: coupé argento e arancio, barra di luci gialle sul tetto. Avanti = +z. */
export function makeSicura() {
  const root = new THREE.Group(), vernice = new THREE.MeshPhysicalMaterial({ map: tela(1024, 512, fiancate), roughness: 0.34, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }), arancio = new THREE.MeshPhysicalMaterial({ color: '#ff6a13', roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08 }), argento = std('#c9ced4', { roughness: 0.28, metalness: 0.75 }), nero = std('#14171c', { roughness: 0.55 }), vetro = new THREE.MeshPhysicalMaterial({ color: '#10161d', roughness: 0.05, clearcoat: 1, envMapIntensity: 1.3 });
  const add = (g, m, ...a) => { const o = put(g, m, ...a); o.castShadow = o.receiveShadow = true; root.add(o); return o; };
  add(guscio([[-2.5, 0.86, 0.42, 0.98, 4.4], [-2.3, 0.99, 0.32, 1.06, 4], [-1.5, 1.07, 0.25, 1.11, 3.6], [-0.4, 1.03, 0.25, 1.05, 3.6], [0.8, 1.03, 0.25, 0.99, 3.4], [1.5, 1.06, 0.25, 0.92, 3.2], [2.2, 0.97, 0.27, 0.75, 3], [2.5, 0.78, 0.33, 0.6, 3]]), vernice);
  add(guscio([[-2.05, 0.6, 0.94, 1.1, 2.6], [-1.45, 0.72, 0.94, 1.33, 3], [-0.8, 0.79, 0.94, 1.54, 3.2], [-0.1, 0.8, 0.94, 1.55, 3.2], [0.5, 0.79, 0.92, 1.33, 3], [1.12, 0.72, 0.88, 0.98, 2.6]]), vetro); add(guscio([[-1.12, 0.6, 1.42, 1.5, 3], [-0.8, 0.68, 1.46, 1.585, 3], [-0.1, 0.69, 1.47, 1.59, 3], [0.18, 0.62, 1.44, 1.5, 3]], 20, 14), argento);
  for (const s of [1, -1]) { for (const [z0, y0, z1, y1] of [[0.16, 1.49, 0.98, 0.98], [-1.06, 1.47, -1.86, 1.07]]) { const l = Math.hypot(z1 - z0, y1 - y0); add(new THREE.BoxGeometry(0.06, 0.05, l), argento, 0.7 * s, (y0 + y1) / 2, (z0 + z1) / 2, [-Math.atan2(y1 - y0, z1 - z0), 0, 0]); } add(new RoundedBoxGeometry(0.24, 0.16, 0.24, 3, 0.06), arancio, 1.06 * s, 1.1, 0.62); }
  add(new RoundedBoxGeometry(1.24, 0.17, 0.12, 2, 0.05), nero, 0, 0.45, 2.46); add(new RoundedBoxGeometry(1.84, 0.06, 0.6, 2, 0.025), nero, 0, 0.27, 2.2); add(new RoundedBoxGeometry(1.5, 0.22, 0.2, 2, 0.05), nero, 0, 0.4, -2.44); add(new RoundedBoxGeometry(1.96, 0.06, 0.42, 3, 0.025), nero, 0, 1.4, -2.26); for (const x of [-0.72, 0.72]) add(new THREE.BoxGeometry(0.06, 0.36, 0.22), nero, x, 1.22, -2.2);
  for (const x of [-0.24, 0.24]) add(new RoundedBoxGeometry(0.2, 0.012, 1.1, 1, 0.005), arancio, x, 0.905, 1.55, [0.16, 0, 0]).castShadow = false;
  const gomma = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 28).rotateZ(Math.PI / 2), arco = new THREE.CylinderGeometry(0.47, 0.47, 0.16, 28).rotateZ(Math.PI / 2), disco = new THREE.CylinderGeometry(0.29, 0.29, 0.31, 24).rotateZ(Math.PI / 2), razza = new THREE.BoxGeometry(0.33, 0.085, 0.27).translate(0, 0, 0.14), ruote = [];
  for (const s of [1, -1]) for (const z of [-1.5, 1.5]) { add(arco, nero, 0.99 * s, 0.45, z); const w = new THREE.Group(); w.position.set(0.94 * s, 0.42, z); w.add(put(gomma, nero), put(disco, std('#3a3f47', { roughness: 0.5, metalness: 0.5 }))); for (let i = 0; i < 5; i++) w.add(put(razza, argento, 0, 0, 0, [(i / 5) * Math.PI * 2, 0, 0])); w.traverse((o) => { o.castShadow = true; }); root.add(w); ruote.push(w); }
  const luce = (c, k) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c) }); m.color.multiplyScalar(k); return m; }, fari = luce('#fff4d8', 2.6), stop = luce('#ff2418', 2); for (const s of [1, -1]) { add(new RoundedBoxGeometry(0.44, 0.13, 0.2, 3, 0.05), nero, 0.67 * s, 0.665, 2.31, [-0.5, 0.42 * s, 0]); root.add(put(new RoundedBoxGeometry(0.34, 0.06, 0.2, 3, 0.03), fari, 0.67 * s, 0.675, 2.335, [-0.5, 0.42 * s, 0])); }
  root.add(put(new RoundedBoxGeometry(1.66, 0.07, 0.08, 2, 0.03), stop, 0, 0.93, -2.485)); root.add(put(new THREE.PlaneGeometry(1.36, 0.25), std('#ffffff', { map: tela(512, 96, (x, w, h) => { x.fillStyle = '#ff6a13'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.font = "italic 800 64px 'Folle',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; const k = Math.min(1, 470 / x.measureText('SAFETY CAR').width); x.translate(w / 2, h * 0.54); x.scale(k, 1); x.fillText('SAFETY CAR', 0, 0); }), roughness: 0.4 }), 0, 0.73, -2.54, [0, Math.PI, 0]));
  add(new RoundedBoxGeometry(1.5, 0.07, 0.36, 2, 0.03), nero, 0, 1.6, -0.46); const barra = [-0.38, 0.38].map((x) => { const m = luce('#ffa400', 1); root.add(put(new RoundedBoxGeometry(0.66, 0.17, 0.28, 3, 0.07), m, x, 1.71, -0.46)); return m; });
  const tinta = new THREE.Color('#ffa400'); root.add(put(new THREE.PlaneGeometry(3.4, 6.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tela(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 8, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }) }), 0, 0.07, 0));
  root.tick = (t, v, dt, calma) => { for (const w of ruote) w.rotation.x += (v / 0.42) * dt; barra.forEach((m, i) => { const su = !calma && Math.sin(t * 13 + i * Math.PI) > 0; m.color.copy(tinta).multiplyScalar(su ? 3.4 : 0.4); }); };
  return root;
}
