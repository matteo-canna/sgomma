// Quello che si muove e cambia nei mondi fatti tutti in Blender (src/contenuti/mondi.json, `vivi` e `umori`): animali, bolle, mare, lava, gorgo, e l'aria che cambia da un posto all'altro.
import * as THREE from 'three';
import { erutta } from '../salti.js';
import { CLOCK } from './base.js';

const col = (c) => new THREE.Color(c), mix = THREE.MathUtils.lerp, UP = new THREE.Vector3(0, 1, 0);
/** Il battito del cuore della Terra: due colpi e una pausa, 0..1. Lo stesso conto lo fa la scheda grafica. */
export const battito = (t) => { const p = (t * 0.92) % 1; return Math.exp(-(((p - 0.10) / 0.055) ** 2)) + 0.62 * Math.exp(-(((p - 0.31) / 0.06) ** 2)); };
export const BATTITO = 'float bat(float t){ float p=fract(t*.92); float a=(p-.10)/.055,b=(p-.31)/.06; return exp(-a*a)+.62*exp(-b*b); }';
const ID = 'float(gl_InstanceID)';
/** Come si piega un corpo mentre si muove: `S` e' la sua lunghezza. */
const MOTI = (moto, S) => ({
  pesce: `float zz=transformed.z/${S}; transformed.x+=sin(uT*9.+${ID}*1.7-zz*5.)*${S}*.09*smoothstep(.35,-.5,zz);`,
  balena: `float zz=transformed.z/${S}; transformed.y+=sin(uT*1.15+${ID}-zz*3.2)*${S}*.055*smoothstep(.30,-.5,zz);`,
  ali: `float xx=abs(transformed.x)/${S}; transformed.y+=sin(uT*1.9+${ID}*2.1-xx*2.2)*${S}*.55*pow(xx*1.4,1.6);`,
  medusa: `float yy=transformed.y/${S},pu=sin(uT*2.1+${ID}*1.3); transformed.xz*=1.+.13*pu*smoothstep(-.1,.3,yy); transformed.xz+=vec2(sin(uT*1.3+yy*7.+${ID}),cos(uT*1.1+yy*6.+${ID}*2.))*${S}*.07*smoothstep(.05,-.6,yy);`,
  braccio: `float ll=length(transformed)/${S}; vec3 br=vec3(sin(uT*.75+ll*4.2+iw.x),.6*sin(uT*.93+ll*3.1+iw.z),cos(uT*.66+ll*3.7+iw.x*.5)); transformed+=br*${S}*.085*ll*ll;`,
  cuore: `transformed*=1.+.05*(bat(uT-length(transformed)*.0016)-.15);`, zampe: `float lg=smoothstep(.22,.5,abs(transformed.x)/${S})*smoothstep(.42,.1,transformed.y/${S}); transformed.y+=max(0.,sin(uT*11.+transformed.z*3.+sign(transformed.x)*1.57))*lg*${S}*.09;`, fermo: '',
}[moto]);

const NEBBIA = 'uniform vec3 fogColor; uniform float fogNear,fogFar;', FOG = (e) => `float fF=smoothstep(fogNear,fogFar,distance(vP,cameraPosition)); ${e}`;
const RUMORE = 'float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }';
const CAUS = 'float caus(vec2 p){ vec2 w=vec2(n2(p*.9+uT*.35),n2(p*.9+9.-uT*.31))*1.5; float a=abs(n2(p+w)-.5),b=abs(n2(p*1.6-w+4.)-.5); return smoothstep(.10,.0,a)*.7+smoothstep(.08,.0,b)*.5; }';
/** Una pelle semplice con il suo programma: riceve `vA` (uv) e `vP` (posto nel mondo), scrive `c` e, se serve, `a`. */
function tela(corpo, { head = '', trasparente = false, somma = false, move = '', uniforms = {}, lato = THREE.DoubleSide } = {}) {
  return new THREE.ShaderMaterial({ transparent: trasparente || somma, depthWrite: !trasparente && !somma, side: lato, blending: somma ? THREE.AdditiveBlending : THREE.NormalBlending, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: CLOCK, ...uniforms }, vertexShader: `uniform float uT; varying vec2 vA; varying vec3 vP; ${RUMORE} void main(){ vA=uv; vec4 p=modelMatrix*vec4(position,1.); ${move} vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `${NEBBIA} uniform float uT; varying vec2 vA; varying vec3 vP; ${RUMORE} ${CAUS} ${head} void main(){ vec3 c=vec3(0.); float a=1.; ${corpo} ${FOG(somma ? 'c*=1.-fF; gl_FragColor=vec4(c*a,1.);' : 'gl_FragColor=vec4(mix(c,fogColor,fF),a);')} }` });
}
const TELE = {
  /** Il pelo del mare: da sopra riflette il cielo e lascia intuire il fondo, da sotto e' un soffitto di luce che trema. */
  mare: (d) => tela(`vec3 V=normalize(cameraPosition-vP); vec2 q=vP.xz; float dV=distance(vP,cameraPosition),k=1.-smoothstep(80.,500.,dV); vec2 p=q*.16; float e=.3,h0=n2(p+uT*.32)+.55*n2(p*2.7-uT*.5),hx=n2(p+vec2(e,0.)+uT*.32)+.55*n2((p+vec2(e,0.))*2.7-uT*.5),hz=n2(p+vec2(0.,e)+uT*.32)+.55*n2((p+vec2(0.,e))*2.7-uT*.5); vec3 N=normalize(vec3((h0-hx)*(.10+.42*k),1.,(h0-hz)*(.10+.42*k)));
    if(cameraPosition.y>vP.y){ float f=pow(1.-max(0.,dot(N,V)),4.); vec3 R=reflect(-V,N); float sp=pow(max(0.,dot(R,sole)),260.)*5.+pow(max(0.,dot(R,sole)),34.)*.30; vec3 deep=mix(vec3(.004,.105,.17),vec3(.012,.24,.30),n2(q*.012+3.)); deep+=vec3(.10,.30,.28)*caus(q*.10)*.32*k; c=mix(deep,mix(vec3(.52,.76,.90),vec3(.20,.48,.78),clamp(R.y*1.6,0.,1.)),.10+.80*f)+vec3(1.,.92,.75)*sp; float sc=smoothstep(.70,.78,n2(q*.10+uT*.10)*.6+n2(q*.43-uT*.16)*.45); c+=vec3(.55,.68,.68)*sc*.45*k; a=mix(.86,1.,clamp(f*2.+dV*.006,0.,1.)); }
    else { float up=clamp(-dot(N,V),0.,1.),win=smoothstep(.60,.80,up+.10*(h0-.75)); float ca=caus(q*.13)*.8+caus(q*.31+4.)*.5; c=mix(vec3(.015,.20,.28),vec3(.45,.93,.95),win)*(.55+.55*ca); c+=vec3(1.1,1.2,1.)*pow(max(0.,dot(refract(-V,-N,1.2),sole)),18.)*1.6; a=1.; }`, { trasparente: true, uniforms: { sole: { value: d.sole } }, head: 'uniform vec3 sole;' }),
  /** Il gorgo: una tromba d'acqua che gira sempre piu' svelta verso il fondo. uv: giro (0..1), quota (0 in fondo, 1 in cima). */
  gorgo: () => tela(`float g=vA.x*6.2832,h=vA.y,s=uT*(1.1+2.6*(1.-h)),k=g*3.+h*13.+s; float w=.5+.5*sin(k+3.*n2(vec2(g*1.0+s*.3,h*7.))),w2=.5+.5*sin(g*8.+h*26.+s*1.8+4.*n2(vec2(h*9.,s*.2))),f=n2(vec2(sin(g)*3.+s*.5,cos(g)*3.+h*22.-uT*1.4)); float br=smoothstep(.55,.95,w)*.8+smoothstep(.72,1.,w2)*.45+smoothstep(.62,.9,f)*.5; c=mix(vec3(.02,.28,.38),vec3(.62,.98,1.),clamp(br,0.,1.)); a=clamp(.10+.62*br,0.,.85)*smoothstep(0.,.10,h)*smoothstep(1.,.72,h)*smoothstep(4.,16.,distance(vP,cameraPosition));`, { trasparente: true }),
  /** Lava: croste scure che scorrono su un letto che arde. uv in metri lungo la corrente. */
  lava: () => tela(`vec2 q=vA*.16+vec2(0.,-uT*.05); vec2 w=vec2(n2(q*1.3+uT*.04),n2(q*1.3+7.-uT*.05)); float n=n2(q*2.+w*1.7)*.62+n2(q*5.3+w*2.4)*.28+n2(q*13.)*.10,cr=smoothstep(.42,.60,n),v=1.-abs(n2(q*3.1+w*2.)-.5)*2.; vec3 hot=mix(vec3(1.9,.34,.03),vec3(3.2,1.55,.28),smoothstep(.46,.20,n)); c=mix(hot,vec3(.085,.030,.022),cr); c+=vec3(1.7,.42,.05)*pow(max(0.,v),7.)*cr*.9; c*=.86+.14*sin(uT*.9+vP.x*.05+vP.z*.04);`),
  /** Colata di lava: lingue che scendono. uv: metri di traverso, metri in giu' (negativi). */
  colata: () => tela(`float x=vA.x,y=-vA.y; float a1=n2(vec2(x*.9,y*.10-uT*.55)),b1=n2(vec2(x*2.3+5.,y*.22-uT*.9)),d1=n2(vec2(x*.3,y*.05-uT*.22)); float n=a1*.5+b1*.25+d1*.4; c=mix(vec3(2.5,.92,.10),vec3(1.2,.15,.012),smoothstep(.28,.54,n)); c=mix(c,vec3(.12,.035,.022),smoothstep(.58,.76,n)*.9);`),
  /** Raggi: fasci di luce che entrano da un'apertura o dal pelo dell'acqua. uv: di traverso (0..1), dall'alto (0) in giu' (-1). */
  raggi: (d) => tela(`float e=sin(vA.x*3.14159),s=.70+.30*sin(vA.x*21.+uT*.45)*sin(vA.x*9.-uT*.27),q=smoothstep(4.,26.,distance(vP,cameraPosition)); c=tono*e*e*s*smoothstep(0.,.08,-vA.y)*pow(max(0.,1.+vA.y),1.25)*q;`, { somma: true, uniforms: { tono: { value: col(d.tono ?? '#ffd08a').multiplyScalar(d.forza ?? 0.2) } }, head: 'uniform vec3 tono;' }),
  /** Cascata d'acqua o di sabbia, sottile e luminosa: uv metri di traverso, metri in giu' (negativi). */
  velo: (d) => tela(`float x=vA.x+.3*sin(vA.y*.12+vA.x*.8),y=-vA.y; float a1=n2(vec2(x*2.6,y*.07-uT*1.9)),b1=n2(vec2(x*.9+7.,y*.04-uT*1.2)),e1=n2(vec2(x*6.,y*.25-uT*3.6)); float w=.5+(a1-.5)*.7+(b1-.5)*.7+(e1-.5)*.25; c=mix(sotto,sopra,smoothstep(.36,.74,w)); a=${(d.forza ?? 1).toFixed(2)}*clamp(.30+.75*smoothstep(.34,.64,w),0.,1.)*smoothstep(0.,1.2,vA.x)*smoothstep(0.,1.2,${(d.largo ?? 10).toFixed(1)}-vA.x)*(.15+.85*smoothstep(4.,18.,distance(vP,cameraPosition)));`, { trasparente: true, uniforms: { sotto: { value: col(d.sotto ?? '#4f9ec4') }, sopra: { value: col(d.sopra ?? '#e8fbff') } }, head: 'uniform vec3 sotto,sopra;' }),
  /** Specchio d'acqua scura al chiuso, con le luci intorno che ci tremano dentro. */
  lago: (d) => tela(`vec3 V=normalize(cameraPosition-vP); vec2 q=vP.xz; float h0=n2(q*.5+uT*.3),hx=n2(q*.5+vec2(.3,0.)+uT*.3),hz=n2(q*.5+vec2(0.,.3)+uT*.3); vec3 N=normalize(vec3((h0-hx)*.35,1.,(h0-hz)*.35)); float f=pow(1.-max(0.,dot(N,V)),3.); c=mix(fondo,luce,.18+.62*f)+luce*(caus(q*.14)*.30+caus(q*.4+3.)*.16);`, { uniforms: { fondo: { value: col(d.fondo ?? '#0a3a52') }, luce: { value: col(d.luce ?? '#43c8d8') } }, head: 'uniform vec3 fondo,luce;' }),
};

/** Colonne di bolle, vapore, lapilli: `l` = [x, y, z, altezza, raggio, quante, velocita', grandezza, colore, geyser]. */
function bolle(rows, track, group) {
  const list = rows.map((r) => {
    const [x, y, z, h, rad, n, v, big, c, leap] = r, seed = new Float32Array(n * 4), g = new THREE.BufferGeometry(); for (let i = 0; i < n * 4; i++) seed[i] = Math.abs(Math.sin(i * 127.1 + x * 3.7 + z) * 43758.5453) % 1; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('s', new THREE.BufferAttribute(seed, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h / 2, 0), h / 2 + rad + 4);
    const hot = c.startsWith('!'), power = { value: leap === undefined ? 1 : 0 }, m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: hot ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: CLOCK, power, tone: { value: col(hot ? c.slice(1) : c).multiplyScalar(hot ? 2.2 : 1) }, px: { value: 600 } }, fog: true,
      vertexShader: `attribute vec4 s; uniform float uT,px,power; varying float vK; varying vec3 vP; void main(){ float k=fract(s.x+uT*${(v / h).toFixed(4)}*(.7+.6*s.y)),w=6.2832*s.z+uT*(1.+s.y); vec3 q=vec3(cos(w),0.,sin(w))*${rad.toFixed(2)}*sqrt(s.w)*(${hot ? '.5+1.6*k' : '.35+.9*k'}); q.y=${hot ? `${h.toFixed(1)}*(1.9*k*(1.25-k))*(.45+.8*s.w)` : `${h.toFixed(1)}*k`}; vec4 p=modelMatrix*vec4(q,1.); vP=p.xyz; vec4 m=viewMatrix*p; gl_Position=projectionMatrix*m; vK=smoothstep(0.,.06,k)*smoothstep(1.,.75,k)*power; gl_PointSize=vK<.02?0.:px*${big.toFixed(3)}*(.5+.9*s.y)*(.6+.7*k)/max(1.,-m.z); }`,
      fragmentShader: `${NEBBIA} uniform vec3 tone; varying float vK; varying vec3 vP; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard; ${FOG(hot ? 'gl_FragColor=vec4(tone*pow(1.-r,1.6)*vK*(1.-fF),1.);' : 'float o=smoothstep(.45,.95,r),l=smoothstep(.20,.0,dot(p-vec2(-.35,-.4),p-vec2(-.35,-.4))); gl_FragColor=vec4(mix(tone*(.75+.5*o)+l,fogColor,fF),clamp((.10+.70*o+l)*vK,0.,.9));')} }` }));
    m.position.set(x, y, z); m.renderOrder = 6; m.updateMatrix(); m.matrixAutoUpdate = false; group.add(m); return { m, power, leap: leap === undefined ? null : track.leaps[leap], c: new THREE.Vector3(x, y + h / 2, z), r: h / 2 + rad };
  });
  return { tick(t) { for (const q of list) if (q.leap) q.power.value = erutta(q.leap, t) ? 1 : Math.max(0, q.power.value - 0.05); }, look(cam, px, far) { for (const q of list) { q.m.visible = q.c.distanceTo(cam.position) - q.r < Math.min(far, 260); q.m.material.uniforms.px.value = px; } } };
}

/**
 * Accende il mondo: `F` i suoi file, `pelle(moto)` il materiale comune con un movimento, `forma(d)` la geometria di un pezzo.
 * Restituisce `tick(t)` una volta per fotogramma, `look(...)` per ogni riquadro, `aria(...)` per la luce e la nebbia di dove si trova chi guarda.
 */
export function makeVivo(F, { group, lamp, track, W, sun, pelle, forma }) {
  const { info } = F, moving = [], sheets = [], modelli = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'); let foam = null;
  for (const d of info.foto) { const m = new THREE.Mesh(forma(d, true), TELE[d.f]({ ...d, sole: sun })); m.position.set(...d.c); m.scale.setScalar(d.r); m.renderOrder = { mare: 3, gorgo: 5, velo: 4, raggi: 7 }[d.f] ?? 0; m.updateMatrix(); m.matrixAutoUpdate = false; group.add(m); sheets.push({ m, c: new THREE.Vector3(...d.c), r: d.r, sempre: d.f === 'mare' }); }
  for (const d of info.vivi) {
    if (d.che === 'bolle') { foam = bolle(d.l, track, group); continue; }
    const g = d.g.map((q) => forma(q)), box = new THREE.Box3().setFromBufferAttribute(g[0].attributes.position), size = d.lungo ?? Math.max(...box.getSize(S).toArray()), mat = pelle(d.moto ?? 'fermo', MOTI(d.moto ?? 'fermo', size.toFixed(2)));
    if (d.che === 'mobile') { modelli[d.nome] = [g, mat]; continue; }
    const m = new THREE.InstancedMesh(g[0], mat, d.l.length); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = !!d.ombra; m.receiveShadow = false; m.customDepthMaterial = undefined; group.add(m);
    if (d.l.some((q) => q.c)) d.l.forEach((q, i) => m.setColorAt(i, col(q.c ?? '#ffffff'))); const c = new THREE.Vector3(), b = new THREE.Box3(); for (const q of d.l) b.expandByPoint(P.set(q.x + (q.r ?? 0), q.y, q.z + (q.r ?? 0))).expandByPoint(P.set(q.x - (q.r ?? 0), q.y, q.z - (q.r ?? 0))); b.getCenter(c); moving.push({ d, m, c, r: b.getSize(S).length() / 2 + size, near: g[0], far: g[1] ?? g[0], lontano: d.vicino ?? 60 });
  }
  const pose = {
    /** In tondo attorno a un punto, su e giu', col muso avanti: `v` metri al secondo (negativo: al contrario). */
    nuota(q, t) { const a = q.f + t * q.v / Math.max(q.r, 0.1), s = Math.sign(q.v) || 1, dip = Math.sin(t * 0.31 + q.f * 5) * (q.h ?? 0), ovale = q.e ?? 1; P.set(q.x + Math.cos(a) * q.r, q.y + dip, q.z + Math.sin(a) * q.r * ovale); E.set(-Math.cos(t * 0.31 + q.f * 5) * 0.31 * (q.h ?? 0) / Math.max(1, Math.abs(q.v)), Math.atan2(-Math.sin(a) * s, Math.cos(a) * s * ovale), q.r > 3 ? s * 0.12 : 0); Q.setFromEuler(E); },
    /** Gira attorno al suo asse (z del modello). */
    gira(q, t) { P.set(q.x, q.y, q.z); E.set(q.i ?? 0, q.g ?? 0, 0); Q.setFromEuler(E).multiply(Q2.setFromAxisAngle(S.set(0, 0, 1), t * q.v)); },
    /** Gira in piano, come una lanterna di faro. */
    ruota(q, t) { P.set(q.x, q.y, q.z); Q.setFromAxisAngle(UP, (q.g ?? 0) + t * q.v); },
    /** Barche, lampade, resti a galla. */
    dondola(q, t) { const f = q.x * 0.7 + q.z; P.set(q.x, q.y + Math.sin(t * 0.9 + f) * (q.h ?? 0), q.z); E.set(Math.sin(t * 0.8 + f) * (q.a ?? 0.05), q.g ?? 0, Math.sin(t * 0.67 + f * 1.3) * (q.a ?? 0.05) * 1.3); Q.setFromEuler(E); },
    fermo(q) { P.set(q.x, q.y, q.z); E.set(q.i ?? 0, q.g ?? 0, 0); Q.setFromEuler(E); },
  };
  // L'aria: righe [metro, nebbia, da, a, cielo, terra, quanto, sole, quanto, riflessi, foschia, bagliore, volta celeste]
  const rows = info.umori.map((r) => ({ d: r[0], fog: col(r[1]), near: r[2], far: r[3], a: col(r[4]), b: col(r[5]), h: r[6], sun: col(r[7]), s: r[8], env: r[9], mist: r[10], glow: col(r[11]), sky: r[12] ?? 0 })), L = W.light, base = { fog: col(L.fog[0]), near: L.fog[1], far: L.fog[2], a: col(L.hemi[0]), b: col(L.hemi[1]), h: L.hemi[2], sun: col(L.sun[0]), s: L.sun[1], env: L.env, mist: W.luce.mist, glow: col(W.luce.glow), sky: 1 }, views = [];
  const blend = (o, a, b, k) => { for (const c of ['fog', 'a', 'b', 'sun', 'glow']) o[c].copy(a[c]).lerp(b[c], k); for (const n of ['near', 'far', 'h', 's', 'env', 'mist', 'sky']) o[n] = mix(a[n], b[n], k); return o; }, copy = () => blend({ fog: col(0), a: col(0), b: col(0), sun: col(0), glow: col(0) }, base, base, 0), want = copy();
  /** Il pezzo di strada piu' vicino a `p`, anche in quota: parte da dov'era. */
  function where(s, p) { const { x, z, hy, N } = track, cost = (i) => (x[i] - p.x) ** 2 + (z[i] - p.z) ** 2 + ((hy[i] + 4 - p.y) * 1.5) ** 2; let best = s.i, c = Infinity; for (let k = -30; k <= 30; k++) { const i = (s.i + k + N) % N, e = cost(i); if (e < c) { c = e; best = i; } } if (c > 900) { for (let i = 0; i < N; i += 3) { const e = cost(i); if (e < c) { c = e; best = i; } } } s.i = best; s.off = Math.sqrt(c); return best * track.step; }
  return {
    modelli, views,
    tick(t) { for (const o of moving) { if (o.d.che !== 'fermo' || !o.done) { o.d.l.forEach((q, i) => { pose[o.d.che](q, t); o.m.setMatrixAt(i, M.compose(P, Q, S.setScalar(q.s ?? 1))); }); o.m.instanceMatrix.needsUpdate = true; o.done = true; } } foam?.tick(t); },
    look(cam, px, far) { for (const o of moving) { const e = o.c.distanceTo(cam.position) - o.r; o.m.visible = e < Math.min(far, o.d.max ?? 1e9); o.m.geometry = e < o.lontano ? o.near : o.far; } for (const o of sheets) o.m.visible = o.sempre || o.c.distanceTo(cam.position) - o.r < far; foam?.look(cam, px, far); },
    /** Luce, nebbia e cielo di dove si trova chi guarda. Restituisce il tratto di strada e fin dove si vede. */
    aria({ stage, sun: light, hemi, haze, sky }, view, cam, dt) {
      const s = views[view] ??= { i: 0, off: 0, now: null, at: new THREE.Vector3() }, d = where(s, cam.position), under = info.mare === undefined || cam.position.y < info.mare, jump = !s.now || s.at.distanceTo(cam.position) > 25, turn = s.under !== under;
      if (under) { let j = rows.findIndex((r) => r.d > d); if (j < 0) j = 0; const b = rows[j], a = rows[(j - 1 + rows.length) % rows.length], span = (b.d - a.d + track.length) % track.length || 1; blend(want, a, b, THREE.MathUtils.smoothstep(((d - a.d + track.length) % track.length) / span, 0, 1)); } else blend(want, base, base, 0);
      s.now ??= copy(); blend(s.now, s.now, want, jump || (turn && info.mare !== undefined) ? 1 : 1 - Math.exp(-dt * 4)); s.under = under; s.at.copy(cam.position); const o = s.now;
      haze.copy(o.fog); stage.fog.color.copy(o.fog); stage.fog.near = o.near; stage.fog.far = o.far; hemi.color.copy(o.a); hemi.groundColor.copy(o.b); hemi.intensity = o.h; light.color.copy(o.sun); light.intensity = o.s; stage.environmentIntensity = o.env; lamp.lMist.value = o.mist; lamp.lGlow.value.copy(o.glow); sky.visible = o.sky > 0.02;
      return { d, off: s.off, far: o.sky > 0.02 ? 1e9 : o.far * 1.04, chiuso: under && info.mare !== undefined ? true : o.sky < 0.5 };
    },
  };
}
