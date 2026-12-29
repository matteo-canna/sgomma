// Due cose che si vedono in pista sul pianeta Formula: la linea di guida stesa sull'asfalto e la safety car.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { raceLine } from '../linea.js';
import { put, std } from './base.js';

/** Quanto si riesce a girare, in radianti al secondo: di qui si sa a che velocità una curva non si tiene più. Viene dalla simulazione (lo controlla test/nove.test.js). */
export const GIRA = 1.78;
/** Quanto pesa la curva a `v` m/s: sotto 0,5 si può spingere col boost, sopra 0,82 bisogna togliere qualcosa. */
export const sforzo = (bend, v) => (bend * v) / GIRA;
export const COLORI = { verde: 0.5, giallo: 0.82 };
/** La piega della traiettoria, ammorbidita: { n, ds, bend }. */
export function piega(track) { const l = raceLine(track), b = l.bend, n = l.n; return { n, ds: l.ds, bend: b.map((_, i) => (b[(i + n - 1) % n] + b[i] + b[(i + 1) % n]) / 3) }; }

const LARGA = 0.62, PASSO = 2;
/** La striscia: una sola per tutta la pista. `segui(kart)` la accende per un riquadro, da poco davanti alla macchina fino a un centinaio di metri. */
export function makeGuida(track) {
  const line = raceLine(track), { n, ds, bend } = piega(track), N = Math.round(track.length / PASSO), pos = [], dato = [], ix = [], at = (d) => { const u = (((d / ds) % n) + n) % n, i = Math.floor(u), f = u - i; return bend[i] * (1 - f) + bend[(i + 1) % n] * f; };
  for (let i = 0; i <= N; i++) {
    const d = (i / N) * track.length, lat = line.at(d), p = track.at(d, lat), a = line.at(d - 2), b = line.at(d + 2), q0 = track.at(d - 2, a), q1 = track.at(d + 2, b), h = Math.atan2(q1.x - q0.x, q1.z - q0.z), nx = -Math.cos(h), nz = Math.sin(h);
    let piu = 0; for (let k = 0; k <= 22; k += 4) piu = Math.max(piu, at(d + k) * (1 - k / 60)); // il colore arriva un poco prima della curva, così si fa in tempo
    for (const s of [1, -1]) { const x = p.x + nx * LARGA * s, z = p.z + nz * LARGA * s; pos.push(x, p.y + 0.062, z); dato.push(d, s, piu); }
    if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('dato', new THREE.Float32BufferAttribute(dato, 3)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, uniforms: { io: { value: 0 }, v: { value: 0 }, giro: { value: track.length }, notte: { value: 0 } },
    vertexShader: 'attribute vec3 dato; varying vec3 q; void main(){ q=dato; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 q; uniform float io,v,giro,notte; void main(){
      float s=mod(q.x-io,giro); if(s<4.||s>125.) discard; float a=smoothstep(4.,13.,s)*smoothstep(125.,70.,s), w=abs(q.y);
      float k=q.z*max(v,38.)/${GIRA}, t=fract(q.x/4.6-w*.42);
      vec3 c=mix(vec3(.10,.95,.36),vec3(1.,.80,.07),smoothstep(${(COLORI.verde - 0.06).toFixed(2)},${(COLORI.verde + 0.06).toFixed(2)},k)); c=mix(c,vec3(1.,.13,.10),smoothstep(${(COLORI.giallo - 0.07).toFixed(2)},${(COLORI.giallo + 0.05).toFixed(2)},k));
      float f=smoothstep(.02,.09,t)*smoothstep(.62,.55,t)*smoothstep(1.,.86,w); if(a*f<.02) discard; gl_FragColor=vec4(c*mix(1.25,1.,notte),a*f*.86); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; o.visible = false;
  return { mesh: o, segui(k, notte = false) { o.visible = !!k && k.done === null && !k.box; if (!o.visible) return; m.uniforms.io.value = ((k.dist % track.length) + track.length) % track.length; m.uniforms.v.value = Math.abs(k.v); m.uniforms.notte.value = notte ? 1 : 0; m.uniformsNeedUpdate = true; }, drop() { g.dispose(); m.dispose(); } };
}

/** Un profilo di lato [avanti, su] che diventa carrozzeria, con gli spigoli smussati. */
function sagoma(punti, largo, smusso) {
  const s = new THREE.Shape(); punti.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); const g = new THREE.ExtrudeGeometry(s, { depth: largo - smusso * 2, bevelEnabled: true, bevelSize: smusso, bevelThickness: smusso, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -(largo - smusso * 2) / 2).rotateY(-Math.PI / 2); return g;
}
const scritta = (testo, w, h, ink, back) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if (back) { x.fillStyle = back; x.fillRect(0, 0, w, h); } x.fillStyle = ink; x.font = `800 ${Math.round(h * 0.62)}px 'Folle',sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const k = Math.min(1, (w * 0.94) / x.measureText(testo).width); x.translate(w / 2, h * 0.54); x.scale(k, 1); x.fillText(testo, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/** La safety car: coupé argento e arancio, barra di luci gialle sul tetto. Avanti = +z. */
export function makeSicura() {
  const root = new THREE.Group(), argento = new THREE.MeshPhysicalMaterial({ color: '#d5dade', roughness: 0.32, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.06 }), arancio = new THREE.MeshPhysicalMaterial({ color: '#ff6a13', roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08 }), nero = std('#14171c', { roughness: 0.55 }), vetro = new THREE.MeshPhysicalMaterial({ color: '#0e141b', roughness: 0.06, clearcoat: 1 });
  const add = (g, m, ...a) => { const o = put(g, m, ...a); o.castShadow = o.receiveShadow = true; root.add(o); return o; };
  add(sagoma([[-2.42, 0.36], [-2.48, 0.78], [-2.3, 1.02], [-1.2, 1.06], [0.7, 0.98], [1.9, 0.82], [2.42, 0.62], [2.46, 0.36]], 2.12, 0.12), argento); // scocca
  add(sagoma([[-1.75, 1.0], [-0.95, 1.5], [0.05, 1.52], [1.02, 0.98]], 1.66, 0.14), vetro); // abitacolo
  add(sagoma([[-1.02, 1.5], [-0.92, 1.58], [0.02, 1.6], [0.12, 1.52]], 1.62, 0.05), argento); // tetto
  add(new RoundedBoxGeometry(2.2, 0.16, 4.7, 2, 0.07), nero, 0, 0.32, 0); add(new RoundedBoxGeometry(2.1, 0.12, 0.42, 2, 0.05), nero, 0, 0.24, 2.36); add(new RoundedBoxGeometry(1.86, 0.07, 0.4, 2, 0.03), nero, 0, 1.36, -2.24); for (const x of [-0.7, 0.7]) add(new THREE.BoxGeometry(0.08, 0.34, 0.2), nero, x, 1.18, -2.2);
  for (const s of [1, -1]) { add(new THREE.BoxGeometry(0.02, 0.24, 4.1), arancio, 1.063 * s, 0.6, -0.1); add(new RoundedBoxGeometry(0.2, 0.15, 0.26, 2, 0.05), argento, 1.08 * s, 1.1, 0.72); }
  add(new THREE.PlaneGeometry(0.62, 1.5).rotateX(-Math.PI / 2 + 0.075), arancio, 0, 0.995, 1.5).castShadow = false;
  const gomma = new THREE.CylinderGeometry(0.43, 0.43, 0.32, 24).rotateZ(Math.PI / 2), cerchio = new THREE.CylinderGeometry(0.27, 0.27, 0.34, 10).rotateZ(Math.PI / 2), ruote = []; for (const x of [-0.98, 0.98]) for (const z of [-1.5, 1.48]) { const w = new THREE.Group(); w.position.set(x, 0.43, z); w.add(put(gomma, nero), put(cerchio, argento)); w.traverse((o) => { o.castShadow = true; }); root.add(w); ruote.push(w); }
  const lato = new THREE.MeshStandardMaterial({ map: scritta('SAFETY CAR', 512, 96, '#14171c'), transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -3 }), targa = new THREE.MeshStandardMaterial({ map: scritta('SAFETY CAR', 512, 96, '#ffffff', '#ff6a13'), roughness: 0.4 });
  for (const s of [1, -1]) root.add(put(new THREE.PlaneGeometry(1.7, 0.3), lato, 1.076 * s, 0.86, -0.32, [0, (Math.PI / 2) * s, 0])); root.add(put(new THREE.PlaneGeometry(1.5, 0.28), targa, 0, 0.74, -2.51, [0.1, Math.PI, 0]));
  const luce = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c) }), fari = luce('#fff4d8'), stop = luce('#ff2418'); fari.color.multiplyScalar(2.4); stop.color.multiplyScalar(1.9); for (const x of [-0.72, 0.72]) root.add(put(new RoundedBoxGeometry(0.42, 0.12, 0.08, 2, 0.03), fari, x, 0.66, 2.44, [-0.4, 0, 0]), put(new RoundedBoxGeometry(0.46, 0.1, 0.06, 2, 0.03), stop, x, 0.92, -2.42));
  const barra = [-0.5, 0.5].map((x) => { const m = luce('#ffa400'), o = put(new RoundedBoxGeometry(0.74, 0.2, 0.32, 3, 0.08), m, x, 1.74, -0.44); root.add(o); return m; }); add(new THREE.BoxGeometry(1.86, 0.07, 0.38), nero, 0, 1.63, -0.44);
  const tinta = new THREE.Color('#ffa400'), ombra = put(new THREE.PlaneGeometry(3.4, 6.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 8, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() }), 0, 0.07, 0); root.add(ombra);
  root.tick = (t, v, dt, calma) => { for (const w of ruote) w.rotation.x += (v / 0.43) * dt; barra.forEach((m, i) => { const su = !calma && Math.sin(t * 13 + i * Math.PI) > 0; m.color.copy(tinta).multiplyScalar(su ? 4.2 : 0.35); }); };
  return root;
}
