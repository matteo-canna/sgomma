// Grafica ricca: strumenti comuni (materiali, trame, geometrie) e resa finale dell'immagine.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

/** Orologio unico per vento, tifosi e frecce: lo leggono gli shader. */
export const CLOCK = { value: 0 };
/** Effetti che si accendono solo dove servono (atmosfera.js); a zero non cambiano niente. Ombra delle nuvole, strada bagnata, pioggia che cade, luce morbida sui musi, macchine che piegano l'erba (x, z, forza). */
export const CLOUDY = { value: 0 }, WET = { value: 0 }, RAIN = { value: 0 }, SOFT = { value: 0 }, CARS = { value: Array.from({ length: 8 }, () => new THREE.Vector3()) };
/** Quanto è coperto il cielo (0-1) e di che colore è la luce del momento: servono a ciò che non prende luce dal sole (velature, chiome disegnate). */
export const COPERTO = { value: 0 }, LUCE = { value: new THREE.Color(1, 1, 1) };
/** Fa seguire il meteo a un materiale senza luci. */
export function alMeteo(m, tinta = '') { const prima = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { prima.call(m, s, r); s.uniforms.uCoperto = COPERTO; s.uniforms.uLuce = LUCE; s.fragmentShader = `uniform float uCoperto; uniform vec3 uLuce;\n${s.fragmentShader.replace('#include <opaque_fragment>', `${tinta || 'outgoingLight*=uLuce;'}\n#include <opaque_fragment>`)}`; }; const k = m.customProgramCacheKey(); m.customProgramCacheKey = () => `meteo-${tinta.length}-${k}`; return m; }
/** Quanto fa festa il pubblico, da 0 a 1. */
export const JOY = { value: 0 };
export const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
export const put = (geo, m, x = 0, y = 0, z = 0, r) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (r) o.rotation.set(...r); return o; };

const converted = new Map();
/** I materiali semplici di prima, portati alla luce nuova. */
export function enrich(root, cast = true) {
  const swap = (m) => {
    if (!m.isMeshLambertMaterial) return m;
    if (!converted.has(m)) converted.set(m, new THREE.MeshStandardMaterial({ color: m.color, map: m.map, emissive: m.emissive, emissiveIntensity: 0.6, transparent: m.transparent, alphaTest: m.alphaTest, side: m.side, roughness: 0.62 }));
    return converted.get(m);
  };
  root.traverse((o) => { if (!o.isMesh) return; o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material); if (!o.material.isMeshBasicMaterial && !o.material.transparent) { o.castShadow = cast; o.receiveShadow = true; } });
  return root;
}

const MATTE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), METAL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.9 });
/** Fonde i pezzi fermi di un gruppo. Le tinte unite finiscono nei vertici: un kart intero costa pochi disegni. */
/* `shadeless` nei materiali: cose incollate a un pezzo che l'ombra la fa già. */
export function bake(group) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(), by = new Map(), k = new THREE.Color();
  group.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material, g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld)), flat = m.type === 'MeshStandardMaterial' && !m.map && !m.flatShading && !m.transparent && m.side === THREE.FrontSide && m.emissive.getHex() === 0;
    if (flat) { const n = g.attributes.position.count, old = m.vertexColors ? g.attributes.color : null, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { k.copy(m.color); if (old) { k.r *= old.getX(i); k.g *= old.getY(i); k.b *= old.getZ(i); } k.toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    const to = flat ? (m.metalness > 0.4 ? METAL : MATTE) : m, keep = ['position', 'normal', ...(to.vertexColors ? ['color'] : []), ...(to.map ? ['uv'] : [])];
    for (const a of Object.keys(g.attributes)) if (!keep.includes(a)) g.deleteAttribute(a);
    if (!by.has(to)) by.set(to, []); by.get(to).push(g);
  });
  const out = new THREE.Group();
  for (const [m, list] of by) { const o = new THREE.Mesh(mergeGeometries(list), m); o.receiveShadow = !m.transparent && !m.isMeshBasicMaterial; o.castShadow = o.receiveShadow && !m.userData.shadeless; out.add(o); }
  return out;
}

/** Colora i vertici con una funzione della posizione. */
export function tint(geo, fn) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3), v = new THREE.Vector3(), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { fn(v.fromBufferAttribute(p, i), k); k.toArray(c, i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}

// ------------------------------------------------------------------ trame
/** Rumore morbido che si ripete senza giunte. */
export function* noise$(n, cells, seed) {
  const r = seeded(seed), g = Float32Array.from({ length: cells * cells }, r), out = new Float32Array(n * n), s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) { if (y % 256 === 255) yield; const v = (y / n) * cells, j = Math.floor(v), fy = s(v - j), j1 = (j + 1) % cells;
    for (let x = 0; x < n; x++) { const u = (x / n) * cells, i = Math.floor(u), fx = s(u - i), i1 = (i + 1) % cells, a = g[j * cells + i], b = g[j * cells + i1], c = g[j1 * cells + i], d = g[j1 * cells + i1]; out[y * n + x] = a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; } }
  return out;
}
const made = new Map();
/** Somma di rumori; le stesse trame servono a più mondi, quindi si tengono. */
export function* layers$(n, list, seed) { const key = `${n}|${list}|${seed}`; if (!made.has(key)) made.set(key, yield* sum$(n, list, seed)); return made.get(key); }
function* sum$(n, list, seed) { const out = new Float32Array(n * n); for (const [i, [cells, k]] of list.entries()) { const a = yield* noise$(n, cells, seed + i * 17); for (let j = 0; j < out.length; j++) out[j] += (a[j] - 0.5) * k; yield; } return out; }
/** Le stesse funzioni tutte d'un fiato, per le trame piccole. */
const whole = (steps) => { for (;;) { const s = steps.next(); if (s.done) return s.value; } };
export const layers = (...a) => whole(layers$(...a));
function* texture$(n, row, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let y = 0; y < n; y++) { row(d.data, y); if (y % 96 === 95) yield; } x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return Object.assign(t, { ctx: x });
}
export const colorMap$ = (n, fn) => texture$(n, (d, y) => { for (let i = y * n; i < (y + 1) * n; i++) { const [r, g, b] = fn(i % n, (i / n) | 0, i); d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; } }, true);
export const normalMap$ = (n, h, k) => texture$(n, (d, y) => { for (let x = 0; x < n; x++) { const i = y * n + x, a = (h[y * n + ((x + 1) % n)] - h[y * n + ((x - 1 + n) % n)]) * k, b = (h[((y + 1) % n) * n + x] - h[((y - 1 + n) % n) * n + x]) * k, l = 1 / Math.hypot(a, b, 1); d[i * 4] = 127.5 - a * l * 127.5; d[i * 4 + 1] = 127.5 + b * l * 127.5; d[i * 4 + 2] = 127.5 + l * 127.5; d[i * 4 + 3] = 255; } });
export const colorMap = (...a) => whole(colorMap$(...a)), normalMap = (...a) => whole(normalMap$(...a));

/** Parti luminose dei modelli: nella texture «materia» hanno ruvidità zero. */
export const LUME = (k) => `totalEmissiveRadiance += diffuseColor.rgb*(1.-smoothstep(.015,.04,texture2D(roughnessMap,vRoughnessMapUv).g))*${k.toFixed(2)};`;

/** Filo di luce del sole sul contorno. Si ferma un attimo prima del taglio esatto, dove nascerebbero puntini sfavillanti; `rim` è il colore per la forza. */
export const EDGE = (rim) => `\n#if NUM_DIR_LIGHTS > 0\n { vec3 eV=normalize(vViewPosition),eL=directionalLights[0].direction; float eN=dot(nonPerturbedNormal,eV),eF=1.-clamp(eN,0.,1.); totalEmissiveRadiance+=${rim}*eF*eF*eF*smoothstep(.02,.2,eN)*smoothstep(-.3,.3,dot(nonPerturbedNormal,eL))*(.3+.7*max(0.,-dot(eV,eL))); }\n#endif\n`;
/** Il filo di luce per kart e piloti, che passano da una pista all'altra: nero = spento. Lo accende chi disegna la gara. */
export const RIM = { value: new THREE.Color(0) };
export function rimmed(m) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.uniforms.rimC = RIM; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n if(rimC.r>0.) ${EDGE('rimC').trim().replace(/^#if.*\n|\n#endif$/g, '')}`); };
  m.customProgramCacheKey = () => `orlo-${key}`; return m;
}
/** Luce in controluce: `lRim` contorni, `lSun` verso il sole, `lGlow` colore dell'aria accesa, `lMist` quanta foschia bassa. */
export const LIGHT = 'uniform vec3 lRim,lSun,lGlow; uniform float lMist;';
/** Stoffa: lascia passare il sole che ha dietro. */
export const CLOTH = `\n#if NUM_DIR_LIGHTS > 0\n totalEmissiveRadiance+=diffuseColor.rgb*lGlow*(.12+.95*smoothstep(0.,.9,-dot(normal,directionalLights[0].direction)));\n#endif\n`;
/** Chiome e foglie: si accendono quando si guarda verso il sole. */
export const LEAVES = `\n#if NUM_DIR_LIGHTS > 0\n { float lB=max(0.,-dot(normalize(vViewPosition),directionalLights[0].direction)); totalEmissiveRadiance+=diffuseColor.rgb*lGlow*lB*lB*lB*.34; }\n#endif\n`;
/** Foschia bassa sul suolo, che si accende verso il sole e si dirada dalla parte opposta. */
export const HAZE = `\n#ifdef USE_FOG\n { float aF=smoothstep(fogNear,fogFar,vFogDepth),aL=lMist*(1.-exp(-max(0.,vFogDepth-28.)*.008))*exp(-max(0.,vW.y)*.11),aD=dot(normalize(vW-cameraPosition),lSun),aS=max(0.,aD),aT=.5+.5*aD; aS*=aS*aS; gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,lGlow,aS*.8),1.-(1.-aF*(.72+.28*aT))*(1.-aL*(.25+1.05*aS))); }\n#endif\n`;

/** Le ombre delle nuvole: scorrono sul terreno, sulla strada, sugli alberi. */
const SHADED = '\nif(uCloud>0.){ vec2 cq=vW.xz*.0058+uT*vec2(.021,.013); gl_FragColor.rgb*=1.-uCloud*smoothstep(.43,.7,n2(cq)*.64+n2(cq*2.4+7.)*.36); }';
/** L'erba si piega via dalle ruote di chi passa. Va dopo il vento, solo per oggetti ripetuti. */
export const PARTED = `\n#ifdef USE_INSTANCING\n for(int j=0;j<8;j++) if(uCars[j].z>0.){ vec2 dv=iw.xz-uCars[j].xy; float dd=length(dv); if(dd<3.4){ float bb=smoothstep(3.4,.7,dd)*uCars[j].z*max(0.,transformed.y); mat3 im=mat3(instanceMatrix); transformed+=(vec3(dv.x,0.,dv.y)/max(dd,.05)*bb*1.1*im)/dot(im[0],im[0]); transformed.y-=bb*.4; } }\n#endif\n`;
/** Luce morbida sui musi: il sole gira un poco oltre il bordo dell'ombra, con un filo di colore caldo sul confine. */
export function softened(m) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.uniforms.uSoft = SOFT; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSoft;').replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(/float dotNL = saturate\( dot\( geometryNormal, directLight\.direction \) \);\s*vec3 irradiance = dotNL \* directLight\.color;/, 'float rawNL=dot(geometryNormal,directLight.direction),dotNL=uSoft>0.?max(0.,(rawNL+uSoft)/(1.+uSoft)):saturate(rawNL); vec3 irradiance=dotNL*directLight.color; if(uSoft>0.) irradiance+=directLight.color*vec3(1.,.55,.38)*exp(-pow((rawNL-.02)*4.5,2.))*.12;')); };
  m.customProgramCacheKey = () => `morbido-${key}`; return m;
}
/** Aggiunge al materiale la posizione nel mondo (vW) e, se serve, un movimento dei vertici. `late`: dopo ruvidità e rilievo, per cambiarli. `haze`: foschia propria. */
export function hook(m, { color = '', move = '', late = '', haze = '', key, mask = false, uniforms = {}, head = '' }) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = CLOCK; s.uniforms.uJoy = JOY; Object.assign(s.uniforms, uniforms, { uCloud: CLOUDY, uWet: WET, uRain: RAIN, uCars: CARS });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uT,uJoy; uniform vec3 uCars[8];').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 iw = vec3(0.);\n#ifdef USE_INSTANCING\n iw = instanceMatrix[3].xyz;\n#endif\n${move}
      vec4 wq = vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq = instanceMatrix*wq;\n#endif\n vW = (modelMatrix*wq).xyz;`);
    if (color || late || haze) s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uT,uCloud,uWet,uRain; ${head}
      float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }`).replace('#include <color_fragment>', `#include <color_fragment>\n${color}`);
    if (late) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${late}`);
    if (haze) s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', SHADED + haze);
    // Con `mask` la tinta del singolo oggetto colora solo le parti segnate nel rosso della texture «materia».
    if (mask) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)\n diffuseColor.rgb *= mix(vec3(1.), vColor.rgb, texture2D(roughnessMap, vRoughnessMapUv).r);\n#endif');
  };
  m.customProgramCacheKey = () => key; return m;
}

// ------------------------------------------------------------------ resa finale
const VERT = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const quad = (fragmentShader, uniforms, o = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...o }));

/** Tutte le viste finiscono in una sola immagine ad alta gamma; bagliore e colori si calcolano una volta. */
export function makeFinish(renderer) {
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), chain = [2, 4, 8, 16, 32].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
  main.scissorTest = true;
  const down = quad('varying vec2 v; uniform sampler2D t; uniform vec2 p; uniform float cut; vec3 s(vec2 o){ return min(texture2D(t,v+o*p).rgb,vec3(4.5)); } void main(){ vec3 c=s(vec2(0.))*4.+s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)); c/=8.; float l=max(c.r,max(c.g,c.b)); c*=mix(1.,smoothstep(.95,1.9,l),cut); gl_FragColor=vec4(c,1.); }', { t: { value: null }, p: { value: new THREE.Vector2() }, cut: { value: 1 } });
  const up = quad('varying vec2 v; uniform sampler2D t; uniform vec2 p; vec3 s(float x,float y){ return texture2D(t,v+vec2(x,y)*p).rgb; } void main(){ vec3 c=s(-2.,0.)+s(2.,0.)+s(0.,2.)+s(0.,-2.)+2.*(s(-1.,1.)+s(1.,1.)+s(1.,-1.)+s(-1.,-1.)); gl_FragColor=vec4(c/12.,1.); }', { t: { value: null }, p: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
  const last = quad(`varying vec2 v; uniform sampler2D t,b; uniform float glow,vig,edge,film; uniform vec4 beam; uniform sampler2D g; uniform vec2 p;
    uniform vec4 rush[4],focus; uniform float rushK[4],now,focusK; uniform sampler2D soft,who; uniform vec3 tintA,tintB,flare; uniform vec2 mood; float sn(float n){ return fract(sin(n*91.345)*47453.5453); }
    // ACES: la curva di colore del cinema
    vec3 aces(vec3 c){ c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
    vec3 neutral(vec3 c){ const float s=.8-.04,d=.15; float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<s) return c; float k=1.-s; float q=1.-k*k/(p+k-s); c*=q/p; float g=1.-1./(d*(p-q)+1.); return mix(c,vec3(q),g); }
    void main(){ vec3 c=texture2D(t,v).rgb;
      if(edge>0.){ vec3 n=texture2D(t,v+vec2(0.,p.y)).rgb,s=texture2D(t,v-vec2(0.,p.y)).rgb,e=texture2D(t,v+vec2(p.x,0.)).rgb,w=texture2D(t,v-vec2(p.x,0.)).rgb; vec3 lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w))); c=clamp(c+(c*4.-n-s-e-w)*edge,mix(lo,c,-.15),mix(hi,c,-.15)); c=max(c,0.); }
      float ln=0.; for(int i=0;i<4;i++) if(rushK[i]>0.){ vec2 h=rush[i].zw,o=(v-rush[i].xy)/h; if(abs(o.x)<1.&&abs(o.y)<1.){ float r=length(o*vec2(.9,1.)),w=smoothstep(.52,1.3,r)*rushK[i]; if(w>.004){ vec2 d=-o*h*.075*w; vec3 a=c; for(int j=1;j<7;j++) a+=min(texture2D(t,v+d*(float(j)/6.)).rgb,vec3(3.)); c=a/7.; float ga=atan(o.y,o.x)*23.,gn=sn(floor(ga)+floor(now*20.)*7.); ln+=step(.84,gn)*smoothstep(.5,.05,abs(fract(ga)-.5))*smoothstep(.74+.3*sn(gn*9.),1.35,r)*w; } } }
      if(focusK>0.){ float away=abs(min(v.y,focus.y)-focus.x)/max(.02,focus.y-focus.x),body=0.; for(int i=0;i<5;i++) body=max(body,texture2D(who,v+p*(i==0?vec2(0.):i==1?vec2(1.5,0.):i==2?vec2(-1.5,0.):i==3?vec2(0.,1.5):vec2(0.,-1.5))).r); c=mix(c,texture2D(soft,v).rgb,smoothstep(.3,.85,away)*(1.-smoothstep(.15,.75,body))*focusK); }
      c+=texture2D(b,v).rgb*glow+vec3(.85,.93,1.)*ln*.42; if(flare.z>0.){ vec2 k=vec2(p.y/p.x,1.),ax=.5-flare.xy; float on=0.; for(int j=0;j<5;j++){ float a=float(j)*1.2566; on+=smoothstep(1.3,2.2,dot(texture2D(t,flare.xy+vec2(cos(a),sin(a))*p*5.).rgb,vec3(.3333))); } on*=.2*flare.z; if(on>0.){ vec3 f=vec3(1.,.84,.6)*exp(-length((v-flare.xy)*k)*5.5)*.2; float d; d=length((v-flare.xy-ax*1.42)*k); f+=vec3(.5,.75,1.)*smoothstep(.075,.06,d)*.05; d=length((v-flare.xy-ax*1.8)*k); f+=vec3(1.,.6,.35)*smoothstep(.12,.1,d)*.032; d=length((v-flare.xy-ax*2.25)*k); f+=vec3(.55,1.,.7)*smoothstep(.05,.042,d)*.045; d=length((v-flare.xy-ax*.62)*k); f+=vec3(1.,.8,.5)*smoothstep(.034,.026,d)*.05; d=length((v-flare.xy-ax*2.)*k); f+=vec3(1.,.5,.4)*smoothstep(.012,.0,abs(d-.3))*.02; c+=f*on; } } if(beam.w>0.) c+=texture2D(g,v).rgb*beam.rgb*beam.w; c=film>0.?mix(neutral(c),aces(c*1.18),film):neutral(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,.97*mood.x),0.); c*=mix(tintA,tintB,smoothstep(.015,.5,l)); c=mix(c,c*c*(3.-2.*c),mood.y); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c=mix(c,c*c*(3.-2.*c),.12); vec2 q=v-.5; c*=1.-vig*smoothstep(.25,.85,dot(q,q)*1.7);
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; gl_FragColor=vec4(c,1.); }`, { t: { value: main.texture }, b: { value: chain[0].texture }, glow: { value: 0.22 }, vig: { value: 0.35 }, edge: { value: 0 }, film: { value: 0 }, beam: { value: new THREE.Vector4() }, g: { value: null }, p: { value: new THREE.Vector2() },
      rush: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, rushK: { value: [0, 0, 0, 0] }, now: { value: 0 }, focus: { value: new THREE.Vector4(0.5, 0.5, 0.2, 0.2) }, focusK: { value: 0 }, soft: { value: null }, who: { value: null }, tintA: { value: new THREE.Vector3(1, 1, 1) }, tintB: { value: new THREE.Vector3(1, 1, 1) }, mood: { value: new THREE.Vector2(1, 0) }, flare: { value: new THREE.Vector3() } }), L = last.material.uniforms;
  const blurs = [4, 8].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })), tent = quad('varying vec2 v; uniform sampler2D t; uniform vec2 p; vec3 s(float x,float y){ return texture2D(t,v+vec2(x,y)*p).rgb; } void main(){ vec3 c=s(-2.,0.)+s(2.,0.)+s(0.,2.)+s(0.,-2.)+2.*(s(-1.,1.)+s(1.,1.)+s(1.,-1.)+s(-1.,-1.)); gl_FragColor=vec4(c/12.,1.); }', { t: { value: null }, p: { value: new THREE.Vector2() } }); L.soft.value = blurs[0].texture; const mask = new THREE.WebGLRenderTarget(4, 4, { samples: 4 }), chalk = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, toneMapped: false, side: THREE.DoubleSide }); L.who.value = mask.texture;
  // Raggi: la luce forte del cielo stirata dal sole verso l'esterno; tronchi e chiome la tagliano.
  const rayMap = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), rays = quad('varying vec2 v; uniform sampler2D t; uniform vec2 s; uniform float ph; void main(){ vec2 d=(s-v)*(.82/20.),q=v+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec3 c=vec3(0.); float w=1.,k=0.; for(int i=0;i<20;i++){ vec2 e=step(vec2(0.),q)*step(q,vec2(1.)); c+=min(texture2D(t,q).rgb,vec3(2.2))*w*e.x*e.y; k+=w; w*=.945; q+=d; } gl_FragColor=vec4(c/k,1.); }', { t: { value: null }, s: { value: new THREE.Vector2() }, ph: { value: 0 } }), sunAt = new THREE.Vector3(), ahead = new THREE.Vector3(); let beam = 0;
  let W = 0, H = 0, glow = true;
  return {
    main,
    set glow(on) { glow = on; },
    /** Colore di una pista: ombre, luci (tre numeri attorno a 1), quanta tinta, quanto contrasto. Senza niente, tutto neutro. */
    mood(m) { L.tintA.value.set(...(m?.[0] ?? [1, 1, 1])); L.tintB.value.set(...(m?.[1] ?? [1, 1, 1])); L.mood.value.set(m?.[2] ?? 1, m?.[3] ?? 0); },
    /** Velocità ai bordi: un riquadro (centro e mezza misura, in frazioni dal basso) con la sua forza. */
    rush(i, x, y, w, h, k) { if (i > 3) return; L.rush.value[i].set(x, y, w, h); L.rushK.value[i] = k; }, calm() { L.rushK.value.fill(0); }, set now(t) { L.now.value = t % 100; },
    /** Sfondo sfocato: resta nitido chi è nella sagoma e il terreno alla sua stessa distanza. `foot`: altezza sullo schermo dei suoi piedi; `far`: quella dell'orizzonte (in frazioni, dal basso). */
    focus(foot, far, k) { L.focus.value.set(foot, far, 0, 0); L.focusK.value = k; },
    /** Disegna in bianco la sagoma di `who` (i suoi pezzi stanno sul livello 3). */
    shape(scene, cam) { const bg = scene.background, tone = renderer.getClearColor(new THREE.Color()), a = renderer.getClearAlpha(); scene.background = null; scene.overrideMaterial = chalk; cam.layers.set(3); renderer.setRenderTarget(mask); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, cam); renderer.setClearColor(tone, a); cam.layers.set(0); scene.overrideMaterial = null; scene.background = bg; },
    /** Riflesso del sole nell'obiettivo: posizione del sole sullo schermo e forza. */ flare(x, y, k) { L.flare.value.set(x, y, k); },
    /** Raggi di sole nella foschia e curva del cinema, per i mondi che li chiedono (`luce.shafts`: colore, forza, pellicola). */
    beam(look, sun, cam, views) {
      last.material.uniforms.film.value = look?.[2] ?? 0; beam = 0; if (!look || views > 1) return;
      const front = cam.getWorldDirection(ahead).dot(sun); if (front < 0.05) return; sunAt.copy(cam.position).addScaledVector(sun, 500).project(cam); rays.material.uniforms.s.value.set(sunAt.x * 0.5 + 0.5, sunAt.y * 0.5 + 0.5);
      const off = Math.max(Math.abs(sunAt.x), Math.abs(sunAt.y)); beam = look[1] * Math.min(1, (front - 0.05) * 4) * (1 - THREE.MathUtils.smoothstep(off, 1.1, 2.6)); last.material.uniforms.beam.value.set(...new THREE.Color(look[0]).toArray(), 0);
    },
    size(w, h) { if (w === W && h === H) return; W = w; H = h; main.setSize(w, h); mask.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); rayMap.setSize(Math.max(2, w >> 3), Math.max(2, h >> 3)); chain.forEach((c, i) => c.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); blurs.forEach((c, i) => c.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2)))); },
    view(x, y, w, h) { main.viewport.set(x, y, w, h); main.scissor.set(x, y, w, h); renderer.setRenderTarget(main); },
    /** `scale`: quanto la scena è più piccola della tela; più lo è, più si ravvivano i contorni. */
    show(views, scale = 1) {
      const run = (q, from, to) => { q.material.uniforms.t.value = from.texture; q.material.uniforms.p.value.set(1 / from.width, 1 / from.height); renderer.setRenderTarget(to); q.render(renderer); }, clear = renderer.autoClear;
      renderer.setScissorTest(false);
      if (L.focusK.value > 0) { down.material.uniforms.cut.value = 0; run(down, main, blurs[0]); run(down, blurs[0], blurs[1]); run(tent, blurs[1], blurs[0]); }
      if (glow) { let from = main; chain.forEach((c, i) => { down.material.uniforms.cut.value = i ? 0 : 1; run(down, from, c); from = c; }); if (beam > 0) { rays.material.uniforms.t.value = chain[1].texture; renderer.setRenderTarget(rayMap); rays.render(renderer); } renderer.autoClear = false; for (let i = chain.length - 1; i > 0; i--) run(up, chain[i], chain[i - 1]); renderer.autoClear = clear; }
      last.material.uniforms.beam.value.w = glow ? beam : 0; last.material.uniforms.g.value = rayMap.texture; last.material.uniforms.glow.value = glow ? 0.22 : 0; last.material.uniforms.vig.value = views > 1 ? 0 : 0.18; last.material.uniforms.edge.value = scale > 0.98 ? 0 : 0.1 + (1 - scale) * 0.35; last.material.uniforms.p.value.set(1 / W, 1 / H);
      renderer.setRenderTarget(null); const s = renderer.getSize(new THREE.Vector2()); renderer.setViewport(0, 0, s.x, s.y); last.render(renderer);
    },
  };
}
