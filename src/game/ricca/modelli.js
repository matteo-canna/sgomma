// Modelli fatti in Blender (sorgenti in modelli/*.py): caricamento, versione da lontano, vernice.
import * as THREE from 'three';
import { put, rimmed, softened } from './base.js';
import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { insist } from './insisti.js';
import { isFar, openWorld } from './scarica.js';
import { unpack } from './stretto.js';

// Nel pacchetto stanno solo questi tre; gli altri li raccoglie scripts/lontani.mjs (gli stessi nomi in NEAR).
const files = import.meta.glob('./modelli/{kart,natura,folla}[.-]*', { query: '?url', import: 'default', eager: true }), url = (name) => files[`./modelli/${name}`];
const asked = new Map(), ready = new Map(), images = new THREE.TextureLoader();
export const model = (id) => ready.get(id) ?? null;
export const exists = (id) => isFar(id) || !!url(`${id}.gz.json`);
/** Carica una volta sola; finché non ha finito, si corre con il modello semplice. */
export function load(id) {
  if (!asked.has(id)) asked.set(id, read(id).then((m) => { ready.set(id, m); return m; }).catch((e) => { asked.delete(id); console.warn('Modello non caricato:', id, e); return null; }));
  return asked.get(id);
}

/** `cut` = da qui in poi gli indici sono quelli da lontano. */
function shape({ size, l, p, n, u, i }) {
  const g = new THREE.BufferGeometry(); for (const [name, a, k, items] of [['position', p, size / 32767, 3], ['normal', n, 1 / 127, 3], ['uv', u, 1 / 65535, 2]]) g.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(a, (x) => x * k), items));
  g.setIndex(new THREE.BufferAttribute(i, 1)); g.cut = l; return g;
}
/** I modelli segnati in contenuti/lontani.json non stanno nel pacchetto delle app: arrivano dal sito in un file solo e restano sul Mac. */
async function read(id) {
  const far = isFar(id) ? await openWorld(id) : null, at = (name) => (far ? URL.createObjectURL(new Blob([far[name]], { type: 'image/webp' })) : url(name));
  const tex = async (kind, srgb) => { const from = at(`${id}-${kind}.webp`), t = await insist(() => images.loadAsync(from)); if (far) URL.revokeObjectURL(from); t.flipY = false; t.anisotropy = 8; t.userData.atlas = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [livery, g, map, stuff, normalMap] = await Promise.all([far?.[`${id}-livrea.webp`] ? tex('livrea') : null, far ? far[`${id}.gz.json`] : insist(() => fetch(url(`${id}.gz.json`)).then((r) => { if (!r.ok) throw new Error(`risposta ${r.status}`); return r.arrayBuffer(); })), tex('colore', true), tex('materia'), tex('rilievo')]);
  // Le coordinate della texture sono capovolte rispetto a quelle di three: il rilievo va girato con loro.
  const skin = { map, roughnessMap: stuff, metalnessMap: stuff, normalMap, normalScale: new THREE.Vector2(1, -1), roughness: 1, metalness: 1 };
  if (livery) { livery.magFilter = livery.minFilter = THREE.NearestFilter; livery.generateMipmaps = false; livery.anisotropy = 1; livery.needsUpdate = true; } // numeri di zona: non si sfumano
  return { livery, parts: Object.fromEntries(Object.entries(unpack(gunzipSync(new Uint8Array(g)))).map(([name, s]) => [name, shape(s)])), skin, plain: softened(rimmed(new THREE.MeshStandardMaterial(skin))) };
}

/** Più pezzi fermi in uno solo, tenendo separate la versione vicina e quella lontana. */
export function fuse(list) {
  const g = new THREE.BufferGeometry(), count = list.reduce((s, x) => s + x.attributes.position.count, 0);
  for (const [name, items] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(count * items); let at = 0; for (const x of list) { a.set(x.attributes[name].array, at); at += x.attributes[name].array.length; } g.setAttribute(name, new THREE.BufferAttribute(a, items)); }
  const ix = []; for (const low of [false, true]) { let base = 0; for (const x of list) { const a = x.index.array; for (let i = low ? x.cut : 0; i < (low ? a.length : x.cut); i++) ix.push(a[i] + base); base += x.attributes.position.count; } if (!low) g.cut = ix.length; }
  g.setIndex(ix); return g;
}

/** Quanto è grande il riquadro che si sta disegnando rispetto a uno schermo intero: nei piccoli si passa prima al modello leggero. */
export const VIEW = { k: 1, tiny: 1.3, dark: true }; // tiny: sotto questi punti di raggio un oggetto ripetuto non si disegna; dark: se fa ombra
const here = new THREE.Vector3();
/** Vicino si disegna il modello pieno; lontano e nelle ombre quello leggero, senza oggetti in più. */
export function lighten(o, reach) {
  const g = o.geometry, pick = (low) => g.setDrawRange(low ? g.cut : 0, low ? g.index.count - g.cut : g.cut);
  o.onBeforeRender = (r, s, cam) => pick(here.setFromMatrixPosition(o.matrixWorld).distanceTo(cam.position) > reach * VIEW.k);
  o.onBeforeShadow = () => pick(true); return o;
}

/** Carrozzeria nel colore scelto: il rosso della texture «materia» dice dove c'è vernice. */
const paints = new Map();
/** `many`: copia per gli oggetti ripetuti. Un materiale condiviso fra pezzi singoli e ripetuti costringe three a rifare i conti a ogni cambio. `of`: l'atlante da vestire. */
export function painted(color, many = false, of = 'kart') {
  const key = color + many + of; if (!paints.has(key)) {
    const { skin } = model(of), m = new THREE.MeshPhysicalMaterial({ ...skin, clearcoat: 0.8, clearcoatRoughness: 0.1, clearcoatMap: skin.roughnessMap }), tone = { value: new THREE.Color(color) };
    m.onBeforeCompile = (s) => { s.uniforms.tone = tone; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tone;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(vec3(1.), tone, texture2D(roughnessMap, vRoughnessMapUv).r);'); };
    m.customProgramCacheKey = () => 'vernice'; paints.set(key, rimmed(m));
  }
  return paints.get(key);
}
/** Monoposto con i colori della scuderia: una quarta immagine dice la zona di ogni punto. I bordi si sfumano qui, fra i quattro punti vicini. */
export function painted9(team, many = false, of = 'monoposto') {
  const key = `${team.id}|${many}|${of}`; if (!paints.has(key)) {
    const { skin, livery } = model(of), m = new THREE.MeshPhysicalMaterial({ ...skin, clearcoat: 0.9, clearcoatRoughness: 0.07, clearcoatMap: skin.roughnessMap }), zones = { value: team.c.map((c) => new THREE.Color(c)) };
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { zones, livery: { value: livery } }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 zones[9]; uniform sampler2D livery; vec3 zoneAt(vec2 p){ int z=int(texture2D(livery,(floor(p)+.5)/vec2(textureSize(livery,0))).r*10.2+.5); return z<1?vec3(1.):zones[min(z,9)-1]; }').replace('#include <map_fragment>', '#include <map_fragment>\n{ vec2 q=vMapUv*vec2(textureSize(livery,0))-.5,f=fract(q); vec3 c=mix(mix(zoneAt(q),zoneAt(q+vec2(1.,0.)),f.x),mix(zoneAt(q+vec2(0.,1.)),zoneAt(q+vec2(1.,1.)),f.x),f.y); diffuseColor.rgb*=c; }'); };
    m.customProgramCacheKey = () => 'livrea'; paints.set(key, rimmed(m));
  }
  return paints.get(key);
}
export const piece = (geometry, m, reach, x, y, z, r) => { const o = lighten(put(geometry, m, x, y, z, r), reach); o.receiveShadow = true; return o; };

/** Ombre degli oggetti ripetuti: materiali a parte, per lo stesso motivo. */
export const DARK = { plain: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), tinted: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }) };
/** Da lontano il rilievo non si vede: stesso materiale, senza leggerlo. */
function distant(m) { if (!m.normalMap) return m; const f = m.clone(); f.normalMap = null; f.onBeforeCompile = m.onBeforeCompile; f.customProgramCacheKey = m.customProgramCacheKey; return f; }

/**
 * Oggetti ripetuti a centinaia. Per ogni riquadro dello schermo si scelgono quelli in vista e si dividono
 * in vicini e lontani: due disegni per tipo, più uno per le ombre, qualunque sia il numero.
 */
export function makeCrowd(group) {
  const kinds = [], eye = new THREE.Frustum(), pv = new THREE.Matrix4(), dummy = new THREE.Object3D(), tone = new THREE.Color();
  const slot = (kind, n) => {
    const make = (cut, count) => { const g = kind.geometry, own = new THREE.BufferGeometry(); own.attributes = g.attributes; own.index = g.index; if (g.cut !== undefined) own.setDrawRange(cut ? g.cut : 0, cut ? g.index.count - g.cut : g.cut); own.boundingSphere = kind.ball; const m = new THREE.InstancedMesh(own, cut ? kind.faraway : kind.material, n); m.customDepthMaterial = kind.colors ? DARK.tinted : DARK.plain; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (kind.colors) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); } m.frustumCulled = false; m.receiveShadow = true; m.visible = false; group.add(m); return m; };
    const s = { near: make(false), far: make(true), dark: null };
    if (kind.cast) { const d = s.dark = make(true); d.castShadow = true; d.total = 0; d.onBeforeShadow = () => { d.count = d.total; }; d.onBeforeRender = () => { d.count = 0; }; }
    return s;
  };
  return {
    /** Sole basso: `x`, `z` metri d'ombra per metro d'altezza. Serve a non far comparire di colpo le ombre lunghe di chi è ancora lontano. */
    slant: null,
    /** Oltre questi metri la nebbia copre tutto. */
    limit: 1e9,
    /** `list`: { x, y, z, r, s, sy, c }. `reach`: oltre, modello leggero. `max`: oltre, niente; `min`: prima, niente (`loose`: due distanze che si accorciano insieme, nei riquadri piccoli). */
    add(geometry, material, list, { reach = 40, max = 1e9, min = 0, loose = false, cast = true } = {}) {
      if (!list.length) return; geometry.computeBoundingSphere(); const ball = geometry.boundingSphere, n = list.length, k = { geometry, material, faraway: distant(material), ball, reach, max, min, loose, cast, n, slots: [], colors: list.some((o) => o.c) ? new Float32Array(n * 3).fill(1) : null, mats: new Float32Array(n * 16), pos: new Float32Array(n * 4) };
      list.forEach((o, i) => { dummy.position.set(o.x, o.y ?? 0, o.z); dummy.rotation.set(0, o.r ?? 0, 0); dummy.scale.set(o.s ?? 1, o.sy ?? o.s ?? 1, o.s ?? 1); dummy.updateMatrix(); dummy.matrix.toArray(k.mats, i * 16); const c = ball.center.clone().applyMatrix4(dummy.matrix); k.pos.set([c.x, c.y, c.z, ball.radius * Math.max(o.s ?? 1, o.sy ?? 0)], i * 4); if (o.c) tone.set(o.c).toArray(k.colors, i * 3); });
      kinds.push(k);
    },
    /** Prepara il riquadro `view`; `dark` è il centro della zona con le ombre, o null se si riusano quelle del riquadro prima. `lazy`: tiene la scelta del fotogramma prima, fatta con un po' di margine. */
    aim(view, cam, dark, half, px = 1e4, lazy = false) {
      const S = this.slant, run = S ? Math.hypot(S.x, S.z) : 0;
      cam.updateMatrixWorld(); eye.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const P = eye.planes, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
      for (const k of kinds) {
        k.slots.forEach((s, i) => { if (i !== view && s) { s.near.visible = s.far.visible = false; if (s.dark) s.dark.visible = false; } });
        if (lazy && k.slots[view]) { const s = k.slots[view]; s.near.visible = s.near.count > 0; s.far.visible = s.far.count > 0; if (s.dark) s.dark.visible = !!dark && s.dark.total > 0; continue; }
        const s = k.slots[view] ??= slot(k, k.n), far2 = (k.reach * VIEW.k) ** 2, give = k.loose ? Math.max(0.45, VIEW.k) : 1, max2 = (k.max * give) ** 2, min2 = (k.min * give) ** 2; let a = 0, b = 0, d = 0;
        const copy = (m, at, i) => { const A = m.instanceMatrix.array, M = k.mats; for (let j = 0, f = i * 16, t = at * 16; j < 16; j++) A[t + j] = M[f + j]; if (k.colors) { const C = m.instanceColor.array; C[at * 3] = k.colors[i * 3]; C[at * 3 + 1] = k.colors[i * 3 + 1]; C[at * 3 + 2] = k.colors[i * 3 + 2]; } };
        for (let i = 0; i < k.n; i++) {
          const x = k.pos[i * 4], y = k.pos[i * 4 + 1], z = k.pos[i * 4 + 2], r = k.pos[i * 4 + 3];
          if (s.dark && dark && VIEW.dark) {
            let sx = x - dark.x, sz = z - dark.z; if (S) { const on = Math.min(2 * r * run, Math.max(0, (sx * S.x + sz * S.z) / run)) / run; sx -= S.x * on; sz -= S.z * on; } // il punto dell'ombra più vicino al centro
            if (Math.abs(sx) < half + r && Math.abs(sz) < half + r) copy(s.dark, d++, i);
          }
          const q = (x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2; if (q > max2 || q < min2 || q > (this.limit + r) ** 2 || q > (r * px / VIEW.tiny) ** 2) continue;
          let seen = true; const slack = r + 1 + Math.sqrt(q) * 0.05; for (let j = 0; j < 6 && seen; j++) { const n = P[j].normal; if (n.x * x + n.y * y + n.z * z + P[j].constant < -slack) seen = false; } if (!seen) continue;
          if (q < far2) copy(s.near, a++, i); else copy(s.far, b++, i);
        }
        for (const [m, n] of [[s.near, a], [s.far, b], ...(s.dark ? [[s.dark, d]] : [])]) { m.count = n; m.visible = n > 0; if (m.total !== undefined) m.total = n; if (n) for (const t of [m.instanceMatrix, m.instanceColor]) if (t) { t.clearUpdateRanges(); t.addUpdateRange(0, n * t.itemSize); t.needsUpdate = true; } }
      }
    },
  };
}
