// La moneta di Formula Folle: disco dorato col bordo rialzato e la F, tutta in un disegno solo per quante ce ne sono in pista.
import * as THREE from 'three';
import { TORNA } from '../monete.js';

const R = 0.86, GOLD = '#ffc21a';
/** Profilo di mezza moneta girato attorno all'asse: piatto dentro, bordo più alto, costa smussata. */
function disco() {
  const half = [[0, 0.055], [0.62, 0.055], [0.66, 0.11], [0.8, 0.11], [R, 0.06]], pts = [...half.map(([r, y]) => [r, -y]), ...[...half].reverse()].map(([r, y]) => new THREE.Vector2(r, y)), g = new THREE.LatheGeometry(pts, 26);
  // Lo stesso disegno sulle due facce, dritto su tutte e due.
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + (p.getY(i) >= 0 ? 1 : -1) * p.getX(i) / (R * 2.1), 0.5 - p.getZ(i) / (R * 2.1));
  return g.rotateX(Math.PI / 2);
}
function faccia() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(20, 0, 108, 128); g.addColorStop(0, '#ffe46a'); g.addColorStop(0.55, GOLD); g.addColorStop(1, '#f39a00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const F = (q, color) => { x.fillStyle = color; for (const [a, b, w, h] of [[43, 29, 17, 68], [43, 29, 42, 15], [43, 56, 38, 14]]) x.fillRect(a + q, b + q, w, h); }; F(3, '#c96f00'); F(0, '#fff3b8'); // la F, con la sua ombra
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let geo = null, mat = null; const pose = new THREE.Object3D();
/** `list` = le monete della gara; `low` = la quota della strada sotto a ognuna. `tick(t, eyes)`: si disegnano solo quelle vicine a chi gioca. */
export function makeMonete(list, low) {
  geo ??= disco(); if (!mat) { const map = faccia(); mat = new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.15, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.18 }); }
  const o = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); o.visible = list.length > 0; o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  o.tick = (t, eyes) => {
    let n = 0; list.forEach((m, i) => {
      const via = TORNA - m.off, su = m.off > 0 ? via / 0.22 : 0; if ((m.off > 0 && su >= 1) || !eyes.some((k) => (k.x - m.x) ** 2 + (k.z - m.z) ** 2 < 62500)) return; // appena presa sale girando e sparisce
      pose.position.set(m.x, low[i] + 1.25 + Math.sin(t * 2.6 + i) * 0.1 + su * 1.2, m.z); pose.rotation.set(0, t * 2.8 + (i % 3) * 0.5 + su * 5, 0); pose.scale.setScalar(1 - su); pose.updateMatrix(); o.setMatrixAt(n++, pose.matrix);
    });
    o.count = Math.max(1, n); if (!n) { pose.scale.setScalar(0); pose.updateMatrix(); o.setMatrixAt(0, pose.matrix); } o.instanceMatrix.needsUpdate = true;
  };
  return o;
}
