// Il pianeta Formula: un globo laccato di rosso come una carrozzeria, mari in fibra di carbonio, poli a scacchi, i 23 circuiti veri in rilievo coi loro cordoli
// e attorno un anello che è una pista, con le monoposto che ci corrono sopra. Tutto calcolato qui: nessun file da scaricare.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import SHAPES from './contenuti/tracciati.json' with { type: 'json' };
import SCUDERIE from './contenuti/scuderie.json' with { type: 'json' };

/** Il globo è un poco più piccolo degli altri, così l'anello ci sta. Anello: da dove a dove (in raggi del globo), quanto è inclinato, a che angolo sta il traguardo. */
export const FIT = 0.86, AIR = [1, 0.27, 0.16];
const RING = { from: 1.2, to: 1.44, tilt: 0.34, roll: -0.26, start: 0.86 }, CARS = 22, SIZE = 0.27; // `SIZE`: gradi per ogni unità del disegno di una pista
const R = Math.PI / 180, dir = (lat, lon) => new THREE.Vector3(Math.cos(lat * R) * Math.sin(lon * R), Math.sin(lat * R), Math.cos(lat * R) * Math.cos(lon * R));

/** Luce comune: sole, ombra morbida, riflessi da studio fotografico (due pannelli luminosi) come sulla vernice di una macchina. */
const LIGHT = `uniform vec3 sun; uniform float t;
  vec3 studio(vec3 n, float gloss){ vec3 r=reflect(vec3(0.,0.,-1.),n); float a=smoothstep(.34,.4,r.y)*smoothstep(.72,.6,r.y)*smoothstep(.75,.3,abs(r.x+.25)),b=smoothstep(.05,.09,r.x)*smoothstep(.2,.14,r.x)*smoothstep(.9,.4,abs(r.y))*.35,f=pow(1.-max(n.z,0.),4.); return vec3(1.,.97,.95)*(a*.55+b)*gloss*(.35+.65*f)+vec3(1.,.62,.5)*f*gloss*.5; }
  float hot(vec3 n,float p){ return pow(max(dot(n,normalize(sun+vec3(0.,0.,1.))),0.),p); }`;
const OUT = (c) => `gl_FragColor=vec4(pow(max(${c},0.),vec3(1./2.1)),1.);`;

/** Le piste: un nastro d'asfalto con le righe bianche e i cordoli, steso sulla sfera. Un pezzo solo per tutte. */
function ribbons(places, fine) {
  const pos = [], info = [], ix = [], P = new THREE.Vector3(), Q = new THREE.Vector3(), side = new THREE.Vector3(), PROFILE = [[-1.75, 0.0035], [-1.02, 0.013], [1.02, 0.013], [1.75, 0.0035]], W = 0.0115; let n = 0;
  for (const [id, [lat, lon]] of Object.entries(places)) {
    const s = SHAPES[id]; if (!s) continue; const flat = []; for (let i = 0; i < s.length; i += 2) flat.push(new THREE.Vector3(s[i], 0, s[i + 1]));
    const c = dir(lat, lon), e = new THREE.Vector3(Math.cos(lon * R), 0, -Math.sin(lon * R)), up = new THREE.Vector3().crossVectors(c, e), at = (v, out) => out.copy(c).addScaledVector(e, v.x * SIZE * R).addScaledVector(up, -v.z * SIZE * R).normalize();
    const curve = new THREE.CatmullRomCurve3(flat, true), N = fine ? 260 : 150, pts = curve.getSpacedPoints(N).slice(0, N), base = pos.length / 3, long = curve.getLength();
    for (let i = 0; i <= N; i++) { at(pts[i % N], P); at(pts[(i + 1) % N], Q); side.copy(Q).sub(P).cross(P).normalize(); for (const [a, h] of PROFILE) { const v = P.clone().addScaledVector(side, a * W).normalize().multiplyScalar(1 + h); pos.push(v.x, v.y, v.z); info.push(a, i / N, long, n); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = base + i * 4 + j, b = a + 4; ix.push(a, a + 1, b, a + 1, b + 1, b); } n++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 4)); g.setIndex(ix); return g;
}
/** Una monoposto minuscola: avanti = +z, lunga circa uno. `paint` dice dove va il colore della scuderia. */
function toy() {
  const part = (g, paint, c, x, y, z) => { g = g.toNonIndexed(); g.translate(x, y, z); g.deleteAttribute('uv'); const n = g.attributes.position.count, k = new Float32Array(n * 4); for (let i = 0; i < n; i++) k.set([...c, paint], i * 4); g.setAttribute('tone', new THREE.BufferAttribute(k, 4)); return g; }, D = [0.03, 0.032, 0.04], box = (w, h, l) => new THREE.BoxGeometry(w, h, l), nose = new THREE.CylinderGeometry(0.03, 0.095, 0.5, 6).rotateX(Math.PI / 2), wheel = () => new THREE.CylinderGeometry(0.105, 0.105, 0.1, 12).rotateZ(Math.PI / 2);
  return mergeGeometries([part(nose, 1, D, 0, 0.12, 0.27), part(box(0.17, 0.12, 0.4), 1, D, 0, 0.12, -0.12), part(box(0.42, 0.08, 0.3), 1, D, 0, 0.09, -0.1), part(box(0.09, 0.16, 0.26), 1, D, 0, 0.22, -0.2), part(new THREE.SphereGeometry(0.055, 8, 6), 0, [0.9, 0.9, 0.9], 0, 0.22, -0.02), part(box(0.5, 0.025, 0.12), 1, D, 0, 0.05, 0.5), part(box(0.4, 0.05, 0.1), 1, D, 0, 0.3, -0.47), part(box(0.02, 0.16, 0.14), 1, D, 0.2, 0.25, -0.47), part(box(0.02, 0.16, 0.14), 1, D, -0.2, 0.25, -0.47), ...[[0.21, 0.3], [-0.21, 0.3], [0.21, -0.34], [-0.21, -0.34]].map(([x, z]) => part(wheel(), 0, D, x, 0.105, z))]);
}

/** `places`: dove sta ogni pista. Restituisce { body, extra, update, pick }: `body` gira col pianeta, `extra` (l'anello) resta inclinato. */
export function makeFormula(gl, { map, fine, places, light, bake }) {
  const land = bake(gl, map, places), uni = { sun: { value: light }, t: { value: 0 }, land: { value: land.texture }, tilt: { value: new THREE.Vector3(0, 1, 0) }, on: { value: -1 }, center: { value: new THREE.Vector3() }, big: { value: 1 } }, body = new THREE.Group(), extra = new THREE.Group(), ids = Object.keys(places);
  // La terra. Nella mappa: rosso = quanto è alta, verde = grana, blu = terra o mare.
  body.add(new THREE.Mesh(new THREE.SphereGeometry(1, fine ? 160 : 96, fine ? 96 : 64), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: 'varying vec2 u;varying vec3 n;varying vec3 o;void main(){u=uv;o=normal;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;varying vec3 n;varying vec3 o;uniform sampler2D land;uniform vec3 tilt;${LIGHT}
    void main(){vec2 q=vec2(u.x+.25,u.y);vec4 a=texture2D(land,q);vec2 e=vec2(1./1400.,0.);float hx=texture2D(land,q+e).r-texture2D(land,q-e).r,hy=texture2D(land,q+e.yx*2.).r-texture2D(land,q-e.yx*2.).r;
    vec3 N=normalize(n),O=normalize(o),T=normalize(cross(vec3(0.,1.,.02),N)),B=cross(N,T);float m=smoothstep(.35,.65,a.b),lat=asin(clamp(O.y,-1.,1.)),lon=atan(O.x,O.z);
    vec3 M=normalize(N-(T*hx+B*hy)*2.4);float day=dot(N,sun),l=max(dot(M,sun),0.),lit=smoothstep(-.12,.34,day);
    // Vernice: rosso corsa, più scuro in basso, con le linee dei pannelli e due fasce bianche e una gialla come una livrea.
    vec3 red=mix(vec3(.42,.004,.012),vec3(.86,.014,.02),smoothstep(.2,.75,a.r))*(.9+a.g*.25);float s=dot(O,normalize(vec3(.42,.8,.43))),w=fwidth(s)*1.2;
    float white=smoothstep(.0,w,s-.30)*smoothstep(.0,w,.355-s)+smoothstep(.0,w,s-.385)*smoothstep(.0,w,.402-s),yel=smoothstep(.0,w,s-.262)*smoothstep(.0,w,.276-s);
    red=mix(red,vec3(.86,.85,.84),min(white,1.)*.94);red=mix(red,vec3(.95,.62,.02),yel);
    // Fibra di carbonio: trama a spina, che prende luce un filo sì e uno no.
    vec2 k=vec2(lon*cos(lat)*46.,lat*46.);float tw=step(.5,fract((floor(k.x)+floor(k.y))*.25)),fil=.5+.5*cos((tw>.5?k.x:k.y)*6.2831853);vec3 car=vec3(.012,.013,.016)+vec3(.05,.054,.064)*mix(fil*.5,1.-fil*.4,tw);
    // Poli a scacchi, con un bordo.
    float p=abs(lat)*57.2958,ch=step(.5,fract(floor((p-63.)/5.4)*.5+floor((lon/6.2831853+.5)*28.)*.5)),cap=smoothstep(62.7,63.1,p),rim=smoothstep(61.2,61.6,p)*(1.-cap);
    vec3 base=mix(car,red,m);float gloss=mix(.55,1.,m);base=mix(base,mix(vec3(.02),vec3(.88),ch),cap);base=mix(base,vec3(.9),rim);M=mix(M,N,max(cap,.0));
    // Filo chiaro dove la vernice finisce e comincia il carbonio.
    float edge=smoothstep(.0,.5,a.b)*smoothstep(1.,.5,a.b);base+=vec3(.5,.06,.04)*edge*(1.-cap)*.35;
    // L'ombra dell'anello.
    float td=-dot(N,tilt)/(dot(sun,tilt)+1e-4);vec3 h=N+sun*td;float d=length(h),sh=step(0.,td)*smoothstep(${RING.from - 0.02},${RING.from + 0.02},d)*smoothstep(${RING.to + 0.02},${RING.to - 0.02},d);
    vec3 c=base*(l*1.4*lit*(1.-sh*.62)+.045+.05*max(N.y*.5+.5,0.))+hot(M,mix(60.,150.,m))*vec3(1.,.93,.86)*mix(.3,.75,m)*lit*(1.-sh)+studio(M,gloss)*(.06+.5*lit)*mix(.45,1.,m);
    float f=pow(1.-max(N.z,0.),3.);c+=vec3(1.,.2,.1)*f*(smoothstep(-.35,.6,day)*.55+.05);${OUT('c')}}` })));
  // Le piste, con le luci delle macchine che le percorrono.
  body.add(new THREE.Mesh(ribbons(places, fine), new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, vertexShader: 'attribute vec4 info;varying vec4 i;varying vec3 n;void main(){i=info;n=normalize(normalMatrix*normalize(position));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec4 i;varying vec3 n;uniform float on;${LIGHT}
    void main(){float a=abs(i.x),m=i.y*i.z,day=dot(normalize(n),sun),l=max(day,0.),lit=smoothstep(-.12,.34,day),pick=1.-step(.5,abs(i.w-on));
    vec3 asph=vec3(.05,.053,.062),kerb=mix(mix(vec3(.86),vec3(.78,.02,.03),step(.5,fract(m*.42))),vec3(.84,.5,.5),smoothstep(.25,.6,fwidth(m*.42)));vec3 c=mix(asph,vec3(.92),smoothstep(.74,.8,a));c=mix(c,kerb,step(1.02,a));
    float start=step(m,2.6);c=mix(c,vec3(step(.5,fract(floor(m*1.15)*.5+floor(i.x*3.)*.5))),start*step(a,1.));
    c=c*(l*1.45+.05+pick*.35);float run=0.;for(int j=0;j<3;j++){float x=fract(i.y-t*(.035+fract(i.w*.37)*.012)-float(j)*.333);run+=smoothstep(.955,1.,x)*(1.-smoothstep(.3,.75,a));}
    c+=run*mix(vec3(1.,.84,.45),vec3(1.2,1.1,.8),pick)*(1.1+pick);c+=pick*vec3(.85,1.,.25)*smoothstep(1.,1.75,a)*.55;${OUT('c')}}` })));
  // L'anello: asfalto, cordoli ai bordi, riga tratteggiata, traguardo.
  const ring = new THREE.RingGeometry(RING.from, RING.to, fine ? 220 : 130, 1).rotateX(-Math.PI / 2), wall = new THREE.CylinderGeometry(RING.to, RING.to, 0.022, fine ? 220 : 130, 1, true), under = new THREE.CylinderGeometry(RING.from, RING.from, 0.022, fine ? 160 : 100, 1, true), SHADE = `float shade(vec3 w){vec3 q=(w-center)/big;float s=dot(q,sun);return s<0.?smoothstep(.93,1.03,length(q-sun*s)):1.;}`;
  const FLAT = 'varying vec3 p,n,w;void main(){p=position;n=normalize(normalMatrix*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}';
  extra.add(new THREE.Mesh(ring, new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, vertexShader: FLAT, fragmentShader: `varying vec3 p,n,w;uniform vec3 center;uniform float big;${LIGHT}${SHADE}
    void main(){float r=(length(p.xz)-${RING.from})/${(RING.to - RING.from).toFixed(3)},g=atan(p.x,p.z),a=abs(r-.5)*2.;vec3 N=normalize(n);if(N.z<0.)N=-N;float l=abs(dot(normalize(n),sun)),s=shade(w);
    vec3 c=vec3(.052,.055,.066)*(.9+.2*sin(r*60.));c=mix(c,vec3(.1,.1,.11),smoothstep(.5,.1,abs(r-.34)*6.)*.35);float K=step(.5,fract(g*14.));c=mix(c,vec3(.9),smoothstep(.79,.8,a)*(1.-step(.835,a)));c=mix(c,mix(vec3(.88),vec3(.8,.015,.03),K),step(.86,a));
    c=mix(c,vec3(.8),step(abs(r-.5),.012)*step(.5,fract(g*9.)));float z=step(abs(g-${RING.start}),.035);c=mix(c,vec3(step(.5,fract(floor(r*10.)*.5+floor((g-${RING.start}+.035)/.0175)*.5))),z*step(a,.78));
    vec3 o=c*(l*1.5*s+.05)+vec3(1.,.9,.8)*pow(max(dot(N,normalize(sun+vec3(0.,0.,1.))),0.),24.)*.12*s;${OUT('o')}}` })));
  for (const g of [wall, under]) extra.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni, side: THREE.DoubleSide, vertexShader: FLAT, fragmentShader: `varying vec3 p,n,w;uniform vec3 center;uniform float big;${LIGHT}${SHADE}void main(){float g=atan(p.x,p.z),k=floor(g*9.);vec3 c=mix(vec3(.75,.02,.035),mix(vec3(.85),vec3(.03),step(.5,fract(k*.5))),step(.34,fract(k*.3333)));float l=max(dot(normalize(n)*sign(normalize(n).z),sun),0.);c=c*(l*1.2*shade(w)+.06);${OUT('c')}}` })));
  // Le monoposto e la loro scia di luce.
  const lit = { uniforms: uni, vertexShader: 'attribute vec4 tone;varying vec4 k;varying vec3 n,w,c;void main(){k=tone;c=instanceColor;mat4 M=modelMatrix*instanceMatrix;n=normalize(mat3(M)*normal);vec4 q=M*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: `varying vec4 k;varying vec3 n,w,c;uniform vec3 center;uniform float big;${LIGHT}${SHADE}void main(){vec3 N=normalize(n),b=mix(k.rgb,c,k.a);float s=shade(w);vec3 o=b*(max(dot(N,sun),0.)*1.6*s+.2)+hot(N,40.)*.6*s*k.a;${OUT('o')}}` };
  const cars = new THREE.InstancedMesh(toy(), new THREE.ShaderMaterial(lit), CARS), arc = 0.26, tail = new THREE.PlaneGeometry(1, 1, 1, 12).rotateX(-Math.PI / 2), tails = new THREE.InstancedMesh(tail, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `varying vec2 v;varying vec3 c;void main(){v=uv;c=instanceColor;float g=instanceMatrix[3].x-uv.y*${arc},r=instanceMatrix[3].z+(uv.x-.5)*.03;gl_Position=projectionMatrix*modelViewMatrix*vec4(sin(g)*r,.012,cos(g)*r,1.);}`, fragmentShader: 'varying vec2 v;varying vec3 c;void main(){float a=smoothstep(0.,.5,v.x)*smoothstep(1.,.5,v.x)*pow(1.-v.y,2.);gl_FragColor=vec4((c*1.3+vec3(.35))*a,1.);}' }), CARS);
  const tone = new THREE.Color(); for (const m of [cars, tails]) { m.frustumCulled = false; for (let i = 0; i < CARS; i++) { const team = SCUDERIE[i % SCUDERIE.length]; tone.set(team.hud ?? team.c[0]); m.setColorAt(i, tone); } } extra.add(cars, tails);
  // L'arco del traguardo, col semaforo.
  const mid = (RING.from + RING.to) / 2, wide = RING.to - RING.from, gate = new THREE.Group(), post = (w, h, d, x, y, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c })); b.position.set(x, y, 0); gate.add(b); }; post(0.012, 0.12, 0.012, -wide * 0.55, 0.06, '#c9ced6'); post(0.012, 0.12, 0.012, wide * 0.55, 0.06, '#8b919b'); post(wide * 1.16, 0.034, 0.016, 0, 0.13, '#15171c'); const lamps = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.0105, 12), new THREE.MeshBasicMaterial({ color: '#ff2a1c' })); m.position.set((i - 2) * 0.034, 0.13, 0.009); gate.add(m); return m; }); gate.position.set(Math.sin(RING.start) * mid, 0, Math.cos(RING.start) * mid); gate.rotation.y = RING.start - Math.PI / 2; extra.add(gate); // di traverso alla pista, col semaforo verso chi arriva
  extra.rotation.set(RING.tilt, 0, RING.roll, 'ZXY');
  const pose = new THREE.Object3D(), run = Array.from({ length: CARS }, (_, i) => ({ g: -(i / CARS) * 3.6 - 0.2 - ((i * 0.7548) % 1) * 0.12, v: 0.34 + ((i * 0.618) % 1) * 0.05, r: mid + (i % 2 ? 0.032 : -0.03) })), up = new THREE.Vector3();
  return {
    body, extra, fit: FIT,
    /** Accende la pista scelta. */ pick(id) { uni.on.value = id ? ids.indexOf(id) : -1; },
    update(t, at, r) {
      uni.t.value = t; uni.center.value.copy(at); uni.big.value = r; extra.updateMatrixWorld(); uni.tilt.value.copy(up.set(0, 1, 0)).transformDirection(extra.matrixWorld);
      run.forEach((c, i) => { const g = c.g + t * c.v, s = 0.15; pose.position.set(Math.sin(g) * c.r, 0.004, Math.cos(g) * c.r); pose.rotation.set(0, g + Math.PI / 2, 0); pose.scale.setScalar(s); pose.updateMatrix(); cars.setMatrixAt(i, pose.matrix); pose.position.set(g - 0.03, 0, c.r); pose.rotation.set(0, 0, 0); pose.scale.setScalar(1); pose.updateMatrix(); tails.setMatrixAt(i, pose.matrix); }); cars.instanceMatrix.needsUpdate = tails.instanceMatrix.needsUpdate = true;
      const k = t % 7; lamps.forEach((m, i) => m.material.color.set(k > i * 0.7 && k < 4.6 ? '#ff2a1c' : '#3a0f0c'));
    },
  };
}
