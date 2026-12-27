// Un kart da solo, in posa: lo usano il garage del telefono e chi scatta i ritratti dei menù.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { dress, dressReady } from './kart.js';
import { load, model } from './modelli.js';

/** Ombra morbida sotto le ruote. */
function softShadow() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0, 'rgb(12 14 20/.85)'); g.addColorStop(0.55, 'rgb(12 14 20/.5)'); g.addColorStop(1, 'rgb(12 14 20/0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.Mesh(new THREE.PlaneGeometry(4.4, 6.2).rotateX(-Math.PI / 2).translate(0, 0.02, 0), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
}

export function makeShowroom(canvas, { keep = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: keep, powerPreference: 'low-power' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const stage = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.5, 60), pm = new THREE.PMREMGenerator(renderer);
  stage.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; stage.environmentIntensity = 0.55; pm.dispose();
  const sun = new THREE.DirectionalLight('#fff1d6', 2.7), rim = new THREE.DirectionalLight('#a9d4ff', 1.5); sun.position.set(5, 9, 7); rim.position.set(-6, 5, -7);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 2, far: 24 });
  stage.add(new THREE.HemisphereLight('#dcefff', '#8a7a68', 1.15), sun, rim);
  let kart = null, turn = 0, seen = 0;
  const build = (char, look) => {
    const k = new THREE.Group(); Object.assign(k, { shadow: softShadow(), body: new THREE.Group(), wheels: [], sparks: [] }); k.add(k.shadow, k.body); dress(k, char, look); k.shadow.material.opacity = 1; return k;
  };
  return {
    stage, cam, renderer, get kart() { return kart; },
    /** Mostra un kart vestito; se nel frattempo ne è stato chiesto un altro, vince l'ultimo. */
    async show(char, look = {}) {
      const mine = ++turn; await dressReady([{ char, look }]); if (mine !== turn || !model(char)) return false; if (!look.body && !model('classico')) load('classico').then((m) => { if (m && mine === turn) { stage.remove(kart); kart = build(char, look); for (let i = 0; i < 12; i++) kart.feel?.('calmo', 0.1); stage.add(kart); } }); // arriva dopo: si cambia il kart già in mostra
      if (kart) stage.remove(kart); kart = build(char, look); for (let i = 0; i < 12; i++) kart.feel?.('calmo', 0.1); stage.add(kart); return true;
    },
    size(w, h, ratio) { renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    /** `yaw` gira la pedana; `near` avvicina la telecamera. */
    render(yaw, t = 0, near = 1) {
      if (!kart) return; kart.rotation.y = yaw;
      const wide = Math.max(1, 1.35 / cam.aspect), far = (9.6 * wide) / near; cam.position.set(0, 1.35 + far * 0.27, far); cam.lookAt(0, 1.3, 0);
      kart.head.rotation.y = Math.sin(t * 0.7) * 0.12; kart.head.position.y = 1.86 + Math.sin(t * 3) * 0.012; if (kart.prop) kart.prop.rotation.y = t * 4;
      if (kart.tail) kart.tail.rotation.y = -0.75 + Math.sin(t * 2.2) * 0.16; kart.scarf?.forEach((g, i) => { g.rotation.x = 0.95 + Math.sin(t * 2 + i) * 0.06; }); kart.roll?.(); kart.feel?.('calmo', Math.min(0.1, Math.max(0, t - seen))); seen = t; // occhi aperti, e ogni tanto battono
      renderer.render(stage, cam);
    },
    close() { turn++; renderer.dispose(); renderer.forceContextLoss(); },
  };
}
