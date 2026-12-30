// I pianeti in 3D. Chi ha un modello di Blender in src/pianeti/<id>/ usa quello (pianeta-modello.js); gli altri hanno terra, mare e nuvole dipinti una volta sola e le piste come linee di luce.
import * as THREE from 'three';
import { DAYLIGHT, hasModel, loadModel } from './pianeta-modello.js';
import { makeFormula } from './pianeta-formula.js';
import SHAPES from './contenuti/tracciati.json' with { type: 'json' };

/** Dove sta ogni pista sul suo pianeta (latitudine, longitudine) e il colore della terra lì intorno. I nomi che non sono piste danno solo il colore. Il pianeta Formula mette le sue piste sugli autodromi di pianeta-formula.js: qui conta solo l'elenco. */
export const PLACES = { foresta: { albero: [16, 24, '#c4692c'], gola: [16, -42, '#5c8638'], abisso: [-33, -9, '#2f8fa8'], cuore: [14, 88, '#8a3b20'], b: [-12, -22, '#d39a3a'], c: [-30, 34, '#7a4a24'], d: [48, 62, '#5d6b34'], e: [8, 76, '#a8451f'], f: [-26, 96, '#cf8a34'], g: [34, 118, '#93481f'], h: [-6, 140, '#6a6a30'], i: [28, 172, '#d07c2e'], j: [-40, 160, '#8a3b20'], k: [6, -150, '#c98b35'], l: [40, -108, '#71401f'], m: [-20, -84, '#b9541f'] },
  formula: { melbourne: [-38, 145, '#5f9a48'], shanghai: [31, 121, '#7f8f6a'], suzuka: [38, 150, '#5f8f50'], miami: [22, -84, '#3fb0a8'], montreal: [50, -72, '#5f9455'], monaco: [39, 18, '#d8b48c'], barcellona: [25, -3, '#b8a45c'], spielberg: [58, 40, '#5a9a52'], silverstone: [66, -22, '#6fa356'], spa: [52, 4, '#3f7a45'], budapest: [38, 48, '#a8a052'], zandvoort: [74, 30, '#d9c288'], monza: [7, 14, '#6a9a4c'], madrid: [12, -28, '#c8a878'], baku: [20, 64, '#d2b080'], sepang: [8, 96, '#4a9248'], singapore: [-14, 112, '#3f7f88'], austin: [40, -108, '#a89a58'], messico: [6, -112, '#5f9a50'], interlagos: [-26, -52, '#4f9a42'], lasvegas: [62, -140, '#b070c0'], lusail: [-8, 52, '#c8a470'], yasmarina: [-20, 78, '#d8b890']},
  moto: { mugello: [5, 0, '#6a9a4c'], phillipisland: [-5, 120, '#a8a052'], portimao: [7, 240, '#b8a45c'] } };
const PLACES_IDS = Object.keys(PLACES), CORSE = ['formula', 'moto']; // questi li disegna pianeta-formula.js
const dir = (lat, lon) => { const a = lat * Math.PI / 180, o = lon * Math.PI / 180; return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)]; };
const NOISE = `vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453)*2.-1.;}
float gn(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*gn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const FULL = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

/** Terra, mare e nuvole si disegnano una volta sola in una mappa: poi ruotare non costa quasi nulla. Le nuvole, `sky`, sono le stesse per tutti. */
function bake(gl, w, places, sky) {
  const at = Object.values(places), many = at.length, target = () => new THREE.WebGLRenderTarget(w, w / 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, anisotropy: 4 });
  const cam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), land = target();
  const run = (to, body) => { quad.material = new THREE.ShaderMaterial({ vertexShader: FULL, uniforms: { at: { value: at.map((p) => new THREE.Vector3(...dir(p[0], p[1]))) }, col: { value: at.map((p) => new THREE.Color(p[2]).convertLinearToSRGB()) } }, fragmentShader: `varying vec2 v;uniform vec3 at[${many}];uniform vec3 col[${many}];${NOISE}void main(){float o=(v.x-.5)*6.2831853,a=(v.y-.5)*3.1415927;vec3 p=vec3(cos(a)*sin(o),sin(a),cos(a)*cos(o));${body}}` }); gl.setRenderTarget(to); gl.render(quad, cam); quad.material.dispose(); };
  run(land, `vec3 q=p+.16*vec3(fbm(p*2.6),fbm(p*2.6+9.),fbm(p*2.6+21.));float near=0.,tw=0.;vec3 c=vec3(0.);
    for(int i=0;i<${many};i++){float d=distance(q,at[i]);float w=pow(1./(.04+d),7.);c+=col[i]*w;tw+=w;near=max(near,1.-smoothstep(.12,.44,d));}c/=tw;
    float e=fbm(p*1.7+3.)*1.25+near*.34-.075;float m=smoothstep(-.004,.012,e);float r=fbm(p*9.)*.5+fbm(p*26.)*.28;
    c=pow(c,vec3(1.28))*1.12;c*=.84+r*1.15;c=mix(c,c*.72,smoothstep(.16,.42,e));c=mix(c,vec3(.93,.95,.97),smoothstep(.27,.4,e+r*.22));
    float ice=smoothstep(.86,.93,abs(p.y)+r*.12);vec3 sea=mix(vec3(.018,.075,.125),vec3(.05,.24,.3),smoothstep(-.16,.0,e));c=mix(sea,c,m);c=mix(c,vec3(.9,.94,.97),ice);
    gl_FragColor=vec4(c,max(m,ice)*(.5+clamp(e+r*.25,0.,.5)));`);
  if (!sky) run(sky = target(), `vec3 q=p*vec3(1.,1.9,1.);q+=.42*vec3(fbm(q*1.5+2.),fbm(q*1.5+13.),fbm(q*1.5+31.));float n=fbm(q*2.3)+.35*fbm(q*8.);gl_FragColor=vec4(vec3(smoothstep(.06,.46,n)),1.);`);
  gl.setRenderTarget(null); quad.geometry.dispose(); return [land, sky];
}
/** I tracciati veri delle piste, disegnati come linee di luce sulla superficie. */
function lines(w, places) {
  const c = document.createElement('canvas'); c.width = w; c.height = w / 2; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, w / 2); g.lineJoin = 'round';
  for (const [id, [lat, lon]] of Object.entries(places)) { const p = SHAPES[id]; if (!p) continue; const x = (lon / 360 + 0.5) * w, y = (0.5 - lat / 180) * w / 2, k = w / 360 * 0.21, sx = 1 / Math.cos(lat * Math.PI / 180);
    for (const ox of [0, w, -w]) { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(x + ox + p[i] * k * sx, y + p[i + 1] * k); g.closePath(); g.strokeStyle = 'rgba(255,255,255,.24)'; g.lineWidth = w / 260; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = w / 900; g.stroke(); } }
  const m = new THREE.CanvasTexture(c); m.wrapS = THREE.RepeatWrapping; m.anisotropy = 4; return m;
}
const VS = 'varying vec2 u;varying vec3 n;varying vec3 o;void main(){u=uv;o=normal;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

/** Di quanti gradi si guarda da sotto una pista modellata, così alberi e cascate si vedono di fianco; e di quanti gradi dondola il pianeta. */
const TILT = 24, SWAY = 22;
/** `map`: larghezza della mappa. `fine`: tutto il dettaglio e le ombre. I pianeti si misurano in punti dello schermo: `at[id]` = { x, y, r }. */
export function makePlanets(canvas, { map = 2048, fine = true } = {}) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const cam = new THREE.OrthographicCamera(0, 1, 0, -1, -6000, 6000), scene = new THREE.Scene(), sun = new THREE.Vector3(-0.58, 0.5, 0.64).normalize();
  const ball = new THREE.SphereGeometry(1, 160, 96), t = { value: 0 }, at = {}, globes = []; let sky = null, pace = 0; // la mappa parte a -180°: la sfera di three a -90°
  const day = new THREE.DirectionalLight(DAYLIGHT, 0), haze = new THREE.HemisphereLight('#a9c6ff', '#5b3a22', 0), many = PLACES_IDS.some(hasModel); if (many) scene.add(day, day.target, haze);
  if (many && fine) { gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; day.castShadow = true; day.shadow.mapSize.set(2048, 2048); day.shadow.radius = 2; }
  /** Il pianeta dipinto: terra, mare e nuvole in una mappa, sopra una sfera. */
  function classic(id, body, light) {
  let land; [land, sky] = bake(gl, map, PLACES[id], sky); const uni = { land: { value: land.texture }, sky: { value: sky.texture }, ink: { value: lines(map, PLACES[id]) }, sun: { value: light }, t, glow: { value: 1 } };
  const ground = new THREE.Mesh(ball, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VS, fragmentShader: `varying vec2 u;varying vec3 n;varying vec3 o;uniform sampler2D land,sky,ink;uniform vec3 sun;uniform float t,glow;
    void main(){vec2 q=vec2(u.x+.25,u.y);vec4 a=texture2D(land,q);vec2 e=vec2(1./1400.,0.);float hx=texture2D(land,q+e).a-texture2D(land,q-e).a,hy=texture2D(land,q+e.yx*2.).a-texture2D(land,q-e.yx*2.).a;
    vec3 N=normalize(n);vec3 T=normalize(cross(vec3(0.,1.,.02),N));vec3 B=cross(N,T);vec3 M=normalize(N-(T*hx+B*hy)*1.5*step(.2,a.a));float day=dot(N,sun),l=max(dot(M,sun),0.),lit=smoothstep(-.1,.34,day);
    float c=texture2D(sky,q+vec2(t*.0016,0.)).r,sh=texture2D(sky,q+vec2(t*.0016+.006,-.006)).r;vec3 col=a.rgb*(l*1.32*lit+.012)*(1.-sh*.42);
    vec3 R=reflect(-sun,N);col+=vec3(1.,.93,.82)*pow(max(R.z,0.),42.)*.5*(1.-step(.2,a.a))*lit;col=mix(col,vec3(1.)*(l*1.08+.02)*mix(vec3(1.,.82,.7),vec3(1.),smoothstep(0.,.4,day)),c*.8);
    float road=texture2D(ink,q).r;col+=road*mix(vec3(1.,.86,.62),vec3(1.),lit)*mix(1.25,.5,lit)*glow*(1.-c*.5);
    float rim=pow(1.-max(N.z,0.),3.2);col+=vec3(.32,.6,.95)*rim*(smoothstep(-.35,.6,day)*1.05+.03);gl_FragColor=vec4(pow(col,vec3(1./2.1)),1.);}` }));
  body.add(ground);
  }
  function add(id) {
  const body = new THREE.Group(), modeled = hasModel(id), light = sun.clone(), lons = Object.keys(PLACES[id]).filter((k) => SHAPES[k]).map((k) => PLACES[id][k][1]), west = Math.min(...lons), east = Math.max(...lons), uni = { sun: { value: light } }, globe = { id, body, light, model: null, born: modeled ? 0 : 1, at: at[id] = { x: 0, y: 0, r: 1 }, places: PLACES[id], home: Object.values(PLACES[id])[0], tilt: modeled ? TILT : 0, sway: Math.PI / 2, swing: modeled, /** Il centro delle sue piste, e di quanto dondola per mostrarle tutte. */ mid: (west + east) / 2, wide: Math.max(SWAY, (east - west) / 2), lon: modeled ? (west + east) / 2 + 16 : 28, lat: 10, goal: null }; scene.add(body); globes.push(globe);
  if (CORSE.includes(id)) { const f = makeFormula(gl, { fine, light, tema: id }); globe.aria = f.air; globe.extra = f.extra; globe.formula = globe.model = f; globe.fit = f.fit; globe.places = f.places; globe.home = f.places[0]; globe.swing = false; globe.mid = globe.home[1]; globe.tilt = 17; globe.lon = -14; globe.lat = -13; globe.born = 0; body.add(f.body); scene.add(f.extra); } else if (modeled) loadModel(id, gl, { fine }).then((m) => { body.add(m.body); globe.model = m; globe.lat = globe.home[0] - TILT; }).catch((e) => { console.error('Il modello del pianeta non si carica: resta quello dipinto.', e); globe.tilt = 0; globe.swing = false; globe.born = 1; classic(id, body, light); }); else classic(id, body, light);
  const air = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({ uniforms: { ...uni, tone: { value: new THREE.Vector3(...(globe.aria ?? [0.36, 0.62, 1])) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform vec3 sun,tone;void main(){float r=length(p);float a=exp(-abs(r-1.02)*26.)*.62+exp(-abs(r-1.02)*7.)*.12;float d=smoothstep(-.55,.9,dot(normalize(p),normalize(sun.xy)));gl_FragColor=vec4(tone*a*(d*1.1+.04),a*d);}' })); air.position.z = -2; scene.add(air);
  globe.air = air;
  }
  for (const id of PLACES_IDS) add(id);
  // Stelle: poche, ferme, di grandezze diverse.
  const n = 420, pos = new Float32Array(n * 3), mag = new Float32Array(n); for (let i = 0; i < n; i++) { pos.set([(i * 0.754877) % 1, -((i * 0.56984) % 1), 0], i * 3); mag[i] = ((i * 0.381966) % 1) ** 5; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('mag', new THREE.BufferAttribute(mag, 1)); const su = { k: { value: 1 }, a: { value: 1 } };
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: su, transparent: true, depthWrite: false, vertexShader: 'attribute float mag;varying float m;uniform float k;void main(){m=mag;gl_PointSize=(1.1+mag*2.2)*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float m;uniform float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.86,.92,1.),(.16+m*.8)*a*smoothstep(.5,.1,d));}' })); stars.frustumCulled = false; stars.position.z = -5000; scene.add(stars);
  function shine(g, r) { const e = g.born * g.born * (3 - 2 * g.born); day.intensity = 4.7 * e; haze.intensity = 1.5 * e; day.target.position.copy(g.body.position); day.position.copy(g.body.position).addScaledVector(g.light, r * 2); }
  /** La luce segue il pianeta in primo piano, e all'inizio sorge. Se il computer fatica si spengono le ombre, poi metà degli alberi. */
  function sunrise(g, dt) {
    const r = g.at.r; shine(g, r);
    if (day.castShadow && day.shadow.size !== r) { day.shadow.size = r; const c = day.shadow.camera, w = r * 1.3; c.left = c.bottom = -w; c.right = c.top = w; c.near = r * 0.4; c.far = r * 3.6; c.updateProjectionMatrix(); day.shadow.normalBias = r * 0.004; day.shadow.bias = -0.0006; }
    pace = dt > 0.024 && dt < 0.05 ? pace + 1 : Math.max(0, pace - 0.5); if (pace > 90) { pace = 0; if (day.castShadow) day.castShadow = false; else for (const o of globes) o.model?.thin(); }
  }
  let speed = 6, spin = false, wide = 1, dim = 1; const wrap = (d) => ((d + 540) % 360) - 180;
  return {
    at, ids: PLACES_IDS, speed: (v) => { speed = v; }, /** Il giro completo, sempre alla stessa velocità, anche per chi di solito dondola. */ spin: (v) => { spin = v; },
    /** Quanto si vedono le stelle: dietro ai testi devono quasi sparire. */ stars: (v) => { dim = v; },
    /** Porta una pista davanti, sul suo pianeta; gli altri, e tutti senza nome, girano da soli. */
    look(id) { for (const g of globes) g.goal = g.formula ? (PLACES[g.id][id] ? g.formula.pick(id) : null) : g.places[id] ?? null; },
    resize(w, h, k) { cam.right = wide = w; cam.bottom = -h; cam.updateProjectionMatrix(); stars.scale.set(w, h, 1); gl.setPixelRatio(1); gl.setSize(Math.round(w * k), Math.round(h * k), false); su.k.value = k; },
    /** Un pianeta da solo, piccolo, copiato su un altro foglio quadrato: serve l'angolo in alto dello stesso disegno, che `frame` subito dopo rifà da capo. `turn`: di quanti gradi è girato. */
    stamp(id, sheet, turn) {
      const g = globes[PLACES_IDS.indexOf(id)], el = gl.domElement, k = el.width / wide, n = Math.min(sheet.width, el.width, el.height), m = n / k / 2, r = m * 0.9; if (g.model === null && g.tilt) return;
      const own = g.fit ?? 1; for (const o of globes) { o.body.visible = o === g; o.air.visible = false; if (o.extra) { o.extra.visible = o === g; if (o === g) { o.extra.position.set(m, -m, 0); o.extra.scale.setScalar(r * own * 0.8); } } }  stars.visible = false; g.body.position.set(m, -m, 0); g.body.scale.setScalar(r * own * (g.extra ? 0.8 : 1)); /* con l'anello serve più posto */ g.body.rotation.set((g.home[0] - g.tilt) * Math.PI / 180, (turn - g.mid) * Math.PI / 180, 0);
      if (g.formula) g.formula.update(t.value, g.body.position, r * own * 0.8); else g.model?.update(t.value, g.light, g.body.position, r, k); shine(g, r); gl.setScissor(0, el.height - n, n, n); gl.setScissorTest(true); const shade = day.shadow; shade.intensity = 0; shade.autoUpdate = false; /* le ombre sono misurate sul pianeta grande: su questo farebbero notte */ gl.render(scene, cam); shade.intensity = 1; shade.autoUpdate = true; gl.setScissorTest(false); stars.visible = true;
      const x = sheet.getContext('2d'); x.clearRect(0, 0, sheet.width, sheet.height); x.drawImage(el, 0, 0, n, n, 0, 0, sheet.width, sheet.height);
    },
    frame(dt) {
      let lit = null; t.value += dt; su.a.value += (dim - su.a.value) * (1 - Math.exp(-dt * 4)); const a = 1 - Math.exp(-dt * 3.2);
      for (const g of globes) {
        // Un pianeta modellato parte dal mezzo e dondola da una pista all'altra; Formula e Moto fanno il giro. Nel tuffo la vista si raddrizza, così si scende sulla pista.
        if (g.goal) { g.lon += wrap(g.goal[1] - g.lon) * a; g.lat += (g.goal[0] - g.tilt * Math.min(1, Math.max(0, 1.35 - g.at.r / wide)) - g.lat) * a; }
        else if (spin && g.tilt) { g.lon -= speed * dt; g.lat += (g.home[0] - g.tilt - g.lat) * a * 0.5; }
        else if (!g.tilt) { g.lon -= speed * dt; g.lat += (12 - g.lat) * a * 0.5; }
        else { if (g.swing) { g.sway += speed * dt / g.wide; g.lon += wrap(g.mid + 3 + g.wide * Math.cos(g.sway) - g.lon) * a; } else g.lon -= speed * dt * (1.75 - 1.3 * Math.cos((g.lon - g.home[1]) * Math.PI / 180)); g.lat += (g.home[0] - g.tilt - g.lat) * a * 0.5; }
        if (g.model && g.born < 1) g.born = Math.min(1, g.born + dt / 1.4); const { x, y, r } = g.at; g.body.rotation.set(g.lat * Math.PI / 180, -g.lon * Math.PI / 180, 0); for (const o of g.extra ? [g.body, g.air, g.extra] : [g.body, g.air]) { o.visible = x + r * 1.3 > 0 && x - r * 1.3 < wide && y + r * 1.3 > 0 && y - r * 1.3 < -cam.bottom; o.position.x = x; o.position.y = -y; o.position.z = o === g.air ? -2 : 0; o.scale.setScalar(r * (g.fit ?? 1)); } // chi è fuori dallo schermo non si disegna
        if (g.formula && g.body.visible) g.formula.update(t.value, g.body.position, r * g.fit);
        if (g.model && g.body.visible) { if (!g.formula) g.model.update(t.value, g.light, g.body.position, r, gl.domElement.width / wide); if (!lit || r > lit.at.r) lit = g; }
      }
      if (lit) sunrise(lit, dt); gl.render(scene, cam);
    },
  };
}
