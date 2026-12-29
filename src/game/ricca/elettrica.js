// La scia del boost elettrico: nastri di luce che restano nell'aria e sulla strada lungo la strada fatta davvero, nel colore della scuderia con i bordi color batteria, giallo-verde come la barra del boost.
// Diversa dalla scia d'aria (nastri azzurri tesi fra due macchine) e dal vecchio turbo (fiamme arancioni). Un disegno solo per tutti.
import * as THREE from 'three';

/** Punti tenuti per macchina, secondi di vita, metri fra un punto e l'altro. */
const PTS = 30, LIFE = 0.62, EVERY = 1.15;
/** I nastri: metri di lato, in alto e in avanti nella macchina, mezza larghezza, verso (0 = steso, 1 = in piedi), tipo di disegno. */
const RIBBONS = [
  { x: 0, y: 0.07, z: -1.9, w: 1.28, up: 0, kind: 0 },
  { x: 0.67, y: 1.32, z: -2.9, w: 0.2, up: 1, kind: 1 }, { x: -0.67, y: 1.32, z: -2.9, w: 0.2, up: 1, kind: 1 },
  { x: 0.98, y: 0.5, z: -2.2, w: 0.1, up: 1, kind: 1 }, { x: -0.98, y: 0.5, z: -2.2, w: 0.1, up: 1, kind: 1 },
];
/** Sulle moto i nastri sono due sottili ai lati del codone, più quello sulla strada, stretto come la gomma. */
const DUE = [[0, 0.07, -1.0, 0.42], [0.2, 1.52, -1.3, 0.16], [-0.2, 1.52, -1.3, 0.16], [0.3, 0.72, -1.0, 0.07], [-0.3, 0.72, -1.0, 0.07]];
/** Il colore della scarica: quello della scuderia, ma acceso; chi è bianco, nero o argento l'ha color ghiaccio. */
export function volt(color) { const c = new THREE.Color(color), o = {}; c.getHSL(o); return o.s < 0.28 || o.l > 0.93 || o.l < 0.05 ? new THREE.Color('#35e4ff') : c.setHSL(o.h, Math.max(0.92, o.s), Math.min(0.62, Math.max(0.5, o.l))); }
export function makeTrails(max) {
  const R = RIBBONS.length, verts = max * R * PTS * 2, g = new THREE.BufferGeometry(), pos = new Float32Array(verts * 3), info = new Float32Array(verts * 4), tint = new Float32Array(verts * 3), ix = [];
  for (let s = 0; s < max * R; s++) for (let i = 0; i < PTS - 1; i++) { const a = (s * PTS + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  for (const [name, a, n] of [['position', pos, 3], ['info', info, 4], ['tint', tint, 3]]) g.setAttribute(name, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix);
  // `info`: di lato (-1..1), quanto è vecchio (0 = appena nato, 1 = spento), forza, tipo. Additiva e più accesa del bianco: fa scattare il bagliore.
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: 0 } },
    vertexShader: 'attribute vec4 info; attribute vec3 tint; varying vec4 i; varying vec3 c; varying float z; void main(){ i=info; c=tint; vec4 q=modelViewMatrix*vec4(position,1.); z=-q.z; gl_Position=projectionMatrix*q; }',
    fragmentShader: `varying vec4 i; varying vec3 c; varying float z; uniform float t; const vec3 lime=vec3(.62,1.,.06);
      float h(float n){ return fract(sin(n*127.1)*43758.5); } float bolt(float x,float s){ float k=floor(x),f=fract(x); return mix(h(k+s),h(k+1.+s),f)*2.-1.; }
      void main(){ float a=abs(i.x),old=clamp(i.y,0.,1.),live=(1.-old)*(1.-old)*i.z*(i.w<.5?smoothstep(1.6,4.5,z):smoothstep(3.,8.5,z)*.8); vec3 k; float A;
        if(i.w<.5){ // il tappeto sulla strada: corpo nel colore della scuderia, bordi color batteria, scariche bianche che corrono all'indietro
          float tick=floor(t*20.),m=old*40.,e=smoothstep(.98,.7,a),rim=smoothstep(.74,.86,a)*smoothstep(1.,.9,a),run=smoothstep(.35,1.,sin(m*.9-t*52.)*.5+.5);
          float zig=0.; for(int n=0;n<3;n++){ float o=float(n),p=(bolt(m*1.7+o*9.,tick+o*31.)*.34+bolt(m*4.1+o*5.,tick+o*17.)*.16)+(o-1.)*.36; zig+=smoothstep(.055,.0,abs(i.x-p))*step(.25,h(tick+o*3.)); }
          k=c*e*(.5+.75*run)+lime*rim*(2.2+run)+vec3(1.7,2.3,1.9)*zig; A=e*(.34+.2*run)+rim*.7+zig*.6; }
        else { float e=smoothstep(1.,.0,a); k=mix(mix(c*2.4,lime*2.6,smoothstep(.15,.6,old)),vec3(3.6),smoothstep(.5,.95,e)*(1.-old)); A=e*sqrt(e); k*=A; }
        if(live*A<.004) discard; gl_FragColor=vec4(k*live,min(1.,A)*live*.75); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4;
  const past = Array.from({ length: max }, () => []); let alive = false; const p = new THREE.Vector3(), q = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3();
  const tone = new THREE.Color();
  return {
    mesh, wipe() { for (const l of past) l.length = 0; info.fill(0); alive = true; },
    /** `karts` = i modelli in scena, `tint(i)` = colore della scuderia. */
    tick(dt, now, race, karts, tintOf) {
      m.uniforms.t.value = now % 100; let any = false;
      race.karts.forEach((k, i) => {
        const l = past[i], o = karts[i]; if (!l || !o) return; for (const s of l) s.age += dt; while (l.length && l.at(-1).age > LIFE) l.pop();
        if (k.elec && k.v > 3) {
          o.updateMatrixWorld(); const e = o.matrixWorld.elements; side.set(-e[0], -e[1], -e[2]); up.set(e[4], e[5], e[6]);
          const s = { age: 0, on: Math.min(1, (l[0]?.on ?? 0) + 0.34), at: RIBBONS.map((q0, n) => { const b = o.two ? { ...q0, x: DUE[n][0], y: DUE[n][1], z: DUE[n][2], w: DUE[n][3] } : q0; p.set(-b.x, b.y, b.z).applyMatrix4(o.matrixWorld); q.copy(b.up ? up : side).multiplyScalar(b.w); return [p.x - q.x, p.y - q.y, p.z - q.z, p.x + q.x, p.y + q.y, p.z + q.z]; }), x: o.position.x, z: o.position.z };
          const b = l[1] ?? null; // il punto in testa segue la macchina; un altro si ferma ogni poco più di un metro
          if (l.length && b && Math.hypot(s.x - b.x, s.z - b.z) < EVERY) { s.on = l[0].on; l[0] = s; } else { l.unshift(s); if (l.length > PTS) l.pop(); }
        }
        any ||= l.length > 1; tone.set(tintOf(i));
        for (let r = 0; r < R; r++) for (let j = 0; j < PTS; j++) {
          const s = l[Math.min(j, l.length - 1)], v = ((i * R + r) * PTS + j) * 2, off = !s || j >= l.length; for (let w = 0; w < 2; w++) { const at = v + w; if (s) for (let n = 0; n < 3; n++) pos[at * 3 + n] = s.at[r][w * 3 + n]; info[at * 4] = w * 2 - 1; info[at * 4 + 1] = off ? 1 : s.age / LIFE; info[at * 4 + 2] = off ? 0 : s.on; info[at * 4 + 3] = RIBBONS[r].kind; tint[at * 3] = tone.r; tint[at * 3 + 1] = tone.g; tint[at * 3 + 2] = tone.b; }
        }
      });
      mesh.visible = any; if (any || alive) for (const n of ['position', 'info', 'tint']) g.attributes[n].needsUpdate = true; alive = any;
    },
  };
}
