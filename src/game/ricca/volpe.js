// La volpe e il suo kart modellati in Blender (sorgente: modelli/volpe.py).
import * as THREE from 'three';
import { put } from './base.js';
import shapes from './modelli/volpe.json?url';
import foxColor from './modelli/volpe-colore.webp?url';
import foxStuff from './modelli/volpe-materia.webp?url';
import foxBumps from './modelli/volpe-rilievo.webp?url';
import kartColor from './modelli/kart-colore.webp?url';
import kartStuff from './modelli/kart-materia.webp?url';
import kartBumps from './modelli/kart-rilievo.webp?url';

let model = null, asked = null;
/** Va chiamata presto: finché non ha finito, si corre con la volpe semplice. */
export const loadFox = () => asked ??= read().catch((e) => { asked = null; console.warn('Modello della volpe non caricato', e); });
export const fox = () => model;

/** Vertici compressi in interi e scritti in base64: vedi la fine di modelli/volpe.py. */
function unpack({ size, p, n, u, i }) {
  const ints = (text, Kind) => new Kind(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer), g = new THREE.BufferGeometry();
  for (const [name, a, k, items] of [['position', ints(p, Int16Array), size / 32767, 3], ['normal', ints(n, Int8Array), 1 / 127, 3], ['uv', ints(u, Uint16Array), 1 / 65535, 2]]) g.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(a, (x) => x * k), items));
  return g.setIndex(new THREE.BufferAttribute(ints(i, Uint16Array), 1));
}

async function read() {
  const images = new THREE.TextureLoader(), tex = async (url, srgb) => { const t = await images.loadAsync(url); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [g, ...t] = await Promise.all([fetch(shapes).then((r) => r.json()), tex(foxColor, true), tex(foxStuff), tex(foxBumps), tex(kartColor, true), tex(kartStuff), tex(kartBumps)]);
  const parts = Object.fromEntries(Object.entries(g).map(([name, s]) => [name, unpack(s)]));
  // Le coordinate della texture sono capovolte rispetto a quelle di three: il rilievo va girato con loro.
  const skin = ([map, stuff, normalMap]) => ({ map, roughnessMap: stuff, metalnessMap: stuff, normalMap, normalScale: new THREE.Vector2(1, -1), roughness: 1, metalness: 1 });
  model = { parts, fur: new THREE.MeshStandardMaterial(skin(t)), kart: skin(t.slice(3)) };
}

const paints = new Map();
/** Carrozzeria nel colore scelto: il rosso della texture «materia» dice dove c'è vernice. */
export function painted(color) {
  if (!paints.has(color)) {
    const m = new THREE.MeshPhysicalMaterial({ ...model.kart, clearcoat: 0.8, clearcoatRoughness: 0.1, clearcoatMap: model.kart.roughnessMap }), tone = { value: new THREE.Color(color) };
    m.onBeforeCompile = (s) => { s.uniforms.tone = tone; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tone;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(1.), tone, texture2D(roughnessMap, vRoughnessMapUv).r);'); };
    m.customProgramCacheKey = () => 'vernice'; paints.set(color, m);
  }
  return paints.get(color);
}
export const piece = (name, m, x, y, z, r) => { const o = put(model.parts[name], m, x, y, z, r); o.receiveShadow = true; return o; };
