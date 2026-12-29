// La corsia box, le pozzanghere e i meccanici del pianeta Formula: quello che le regole di weekend.js hanno bisogno di far vedere.
// La corsia sta fra la riga bianca e il muretto, davanti ai garage: si entra uscendo di strada nel tratto delle frecce.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOX, corsia, piazzola, pozze } from '../weekend.js';
import { strip } from './asfalto.js';
import { WET, layers, seeded, std } from './base.js';

const flat = (o, n = -4) => Object.assign(o, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: n, polygonOffsetUnits: n });
/** Rettangoli stesi sulla strada: [d, lato, largo, lungo, [u0, v0, u1, v1]]. Si leggono arrivando. */
function stesi(track, list, y) {
  const pos = [], uv = [], ix = []; list.forEach(([d, lat, w, len, [u0, v0, u1, v1]], n) => { for (const [a, b, u, v] of [[len / 2, w / 2, u0, v1], [len / 2, -w / 2, u1, v1], [-len / 2, w / 2, u0, v0], [-len / 2, -w / 2, u1, v0]]) { const p = track.at(d + a, lat - b); pos.push(p.x, p.y + y, p.z); uv.push(u, v); } ix.push(...[0, 2, 1, 1, 2, 3].map((k) => k + n * 4)); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); g.computeVertexNormals(); } return g;
}
/** Una tela sola per tutto quello che è dipinto: piazzola, freccia con la scritta. */
function pittura(right) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'), grit = seeded(12);
  // piazzola: riga gialla dove si ferma il muso, angoli bianchi
  x.strokeStyle = '#f3f4ef'; x.lineWidth = 16; for (const [a, b, s, t] of [[14, 14, 1, 1], [242, 14, -1, 1], [14, 498, 1, -1], [242, 498, -1, -1]]) { x.beginPath(); x.moveTo(a, b + 90 * t); x.lineTo(a, b); x.lineTo(a + 70 * s, b); x.stroke(); } x.fillStyle = '#ffd21f'; x.fillRect(40, 58, 176, 20);
  // ingresso: BOX e la freccia verso la corsia
  x.save(); x.translate(384, 0); x.fillStyle = '#f3f4ef'; x.font = "700 118px 'Folle',sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(0, 400); x.scale(0.94, 1.55); x.fillText('BOX', 0, 0); x.restore(); if (!right) x.scale(-1, 1); x.beginPath(); x.moveTo(-52, 285); x.lineTo(-16, 285); x.lineTo(44, 128); x.lineTo(78, 144); x.lineTo(74, 26); x.lineTo(-22, 98); x.lineTo(12, 113); x.closePath(); x.fill(); x.restore();
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1400; i++) { x.globalAlpha = 0.45; x.fillRect(grit() * 512, grit() * 512, 1 + grit() * 4, 1 + grit() * 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** La corsia: asfalto più scuro, riga che la separa dalla pista, frecce d'ingresso e otto piazzole. */
function corsiaBox(group, track) {
  const { half, wall } = track, c = corsia(track), s = c.side, bordo = half + 0.32, L = track.length, giro = (d) => ((d % L) + L) % L, mesh = (g, m, order = 1) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = order; group.add(o); return o; };
  const fascia = (a, b, from, to, y) => strip(track, a, b, () => (s > 0 ? [[from, y], [to, y]] : [[-from, y], [-to, y]]), 9, 3);
  mesh(fascia(BOX.piano, BOX.end + 34, half - 0.02, wall - 0.3, 0.036), std('#3d3e41', { roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  // riga continua fra pista e corsia, tratteggiata dove si entra e dove si esce; a terra la riga da cui si va piano
  const riga = std('#f1f2ee', { roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), tratti = [fascia(BOX.to, BOX.end - 6, bordo, bordo + 0.3, 0.046)]; for (let d = BOX.piano - 60; d < BOX.to - 3; d += 7) tratti.push(fascia(d, d + 3.4, bordo, bordo + 0.3, 0.046)); for (let d = BOX.end - 2; d < BOX.end + 30; d += 7) tratti.push(fascia(d, d + 3.4, bordo, bordo + 0.3, 0.046)); tratti.push(fascia(BOX.piano, BOX.piano + 0.7, half + 0.6, wall - 0.5, 0.046)); mesh(mergeGeometries(tratti), riga, 2);
  const largo = Math.min(2.7, wall - half - 0.5), list = Array.from({ length: BOX.n }, (_, j) => [giro(piazzola(j)), c.stop, largo, 6.4, [0, 0, 0.5, 1]]); for (const d of [-186, -158, -130]) list.push([giro(d), s * (half - 1.9), 2.6, 9, [0.5, 0, 1, 1]]);
  mesh(stesi(track, list, 0.05), std('#ffffff', flat({ map: pittura(s > 0), roughness: 0.75 }, -6)), 2);
}
/** Quattro macchie diverse su una tela: bordi irregolari, piene al centro. */
function macchie() {
  const N = 256, h = layers(N, [[4, 0.6], [11, 0.3], [30, 0.14]], 33), d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, u = ((x % 128) / 64) - 1, v = ((y % 128) / 64) - 1, r = Math.hypot(u, v), a = Math.min(1, Math.max(0, (0.8 - r + h[i] * 0.55) * 5)) * Math.min(1, Math.max(0, (1 - r) * 8)); const orlo = Math.min(1, Math.max(0, 1 - Math.abs(a - 0.5) * 1.7)), dentro = 0.72 + h[i] * 0.3; d.set([Math.min(255, 112 * dentro + 150 * orlo), Math.min(255, 150 * dentro + 130 * orlo), Math.min(255, 186 * dentro + 105 * orlo), a * 255], i * 4); }
  const t = new THREE.DataTexture(d, N, N); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** Le pozzanghere vere, quelle che fanno slittare: specchi scuri che compaiono quando la pista è bagnata. */
function specchi(group, track, W, beats) {
  const list = pozze(track).map((p, i) => { const u = (i % 2) / 2, v = (Math.floor(i / 2) % 2) / 2; return [p.d, p.lat, p.wide * 1.18, p.len * 1.18, [u, v, u + 0.5, v + 0.5]]; }), g = stesi(track, list, 0.052);
  const m = new THREE.MeshStandardMaterial(flat({ color: W.night ? '#56657e' : '#ffffff', map: macchie(), roughness: 0.08, envMapIntensity: W.night ? 2.4 : 1.6 }, -7)), o = new THREE.Mesh(g, m); o.renderOrder = 3; o.receiveShadow = true; o.visible = false; group.add(o);
  beats.push(() => { const k = Math.min(1, Math.max(0, (WET.value - 0.28) / 0.3)); o.visible = k > 0.02; m.opacity = 0.9 * k; });
}
/** A `d` metri dal via, dalla parte dei garage, c'è la corsia: lì non cresce l'erba. */
export const nellaCorsia = (track, d) => d > track.length + BOX.piano - 3 || d < BOX.end + 36;
export function boxEPozze({ group, track, W, beats }) { if (!track.moto) corsiaBox(group, track); /* le moto non si fermano */ specchi(group, track, W, beats); }

/** I meccanici: aspettano dietro al muretto, saltano fuori quando la macchina si ferma, tornano indietro quando riparte. Quattro a macchina, per al massimo `most` soste insieme. */
export function makeCrew(stage, most = 4) {
  const N = most * 4, tuta = new THREE.CapsuleGeometry(0.27, 0.62, 4, 8).translate(0, 0.78, 0), gamba = new THREE.CylinderGeometry(0.2, 0.17, 0.5, 8).translate(0, 0.25, 0), braccio = new THREE.CapsuleGeometry(0.1, 0.44, 3, 6).rotateX(-1.15).translate(0.3, 0.86, 0.26), corpo = mergeGeometries([tuta, gamba, braccio, braccio.clone().translate(-0.6, 0, 0)].map((g) => g.index ? g.toNonIndexed() : g)), casco = new THREE.SphereGeometry(0.23, 12, 10).translate(0, 1.5, 0.02);
  const a = new THREE.InstancedMesh(corpo, std('#ffffff', { roughness: 0.7 }), N), b = new THREE.InstancedMesh(casco, std('#e9ebee', { roughness: 0.3 }), N), pose = new THREE.Object3D(), tint = new THREE.Color(); for (const o of [a, b]) { o.castShadow = true; o.frustumCulled = false; o.visible = false; stage.add(o); } a.setColorAt(0, tint);
  const POSTI = [[1.75, 1.35], [-1.75, 1.35], [1.3, -1.6], [-1.3, -1.6]]; let was = false;
  return {
    /** `tone(k)`: il colore della tuta. */
    tick(race, dt, t, tone) {
      const qui = race.pure && !race.quali ? race.karts.filter((k) => k.box && (k.box.fase !== 'esce' || k.box.torna > 0)).slice(0, most) : []; if (!qui.length && !was) return; was = qui.length > 0; a.visible = b.visible = was; if (!was) return;
      const { track } = race, c = corsia(track);
      for (let i = 0; i < N; i++) {
        const k = qui[Math.floor(i / 4)]; if (!k) { pose.scale.setScalar(0); pose.position.set(0, -50, 0); pose.updateMatrix(); a.setMatrixAt(i, pose.matrix); b.setMatrixAt(i, pose.matrix); continue; }
        const x = k.box, to = x.fase === 'fermo' ? 1 : 0; if (i % 4 === 0) { x.fuori = (x.fuori ?? 0) + (to - (x.fuori ?? 0)) * (1 - Math.exp(-dt * 9)); if (x.fase !== 'esce') x.torna = 0.5; else x.torna -= dt; }
        const [ax, al] = POSTI[i % 4], d = piazzola(x.j), out = x.fuori, casa = track.wall + 0.75, lat = c.side * (casa + (Math.abs(c.stop) + (al > 0 ? 1.15 : -1.15) - casa) * out), p = track.at(((d + ax * 1.05 + track.length) % track.length), lat), hop = Math.sin(Math.min(1, out) * Math.PI) * 0.9, giu = out > 0.9 ? 0.72 + Math.sin(t * 16 + i) * 0.03 : 1, m = track.at((d + track.length) % track.length, c.stop);
        pose.position.set(p.x, p.y + hop, p.z); pose.rotation.set(0, Math.atan2(m.x - p.x, m.z - p.z), 0); pose.scale.set(1, giu, 1); pose.updateMatrix(); a.setMatrixAt(i, pose.matrix); b.setMatrixAt(i, pose.matrix); a.setColorAt(i, tint.set(tone(k)));
      }
      a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = a.instanceColor.needsUpdate = true;
    },
  };
}
