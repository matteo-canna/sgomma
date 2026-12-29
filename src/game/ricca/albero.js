// Il mondo del Grande albero, modellato in Blender: blocchi unici, oggetti ripetuti e materiali fatti di immagini.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CLOCK, JOY, EDGE, HAZE, LEAVES, LIGHT, LUME, hook, put, std } from './base.js';
import { VIEW, load, makeCrowd } from './modelli.js';
import { atlasesOf, recipeOf } from './ricette.js';
import { openWorld } from './scarica.js';
import { AIR } from './suolo.js';

const FIRST = 3; // strati 0-2: tinta unita, luce forte, luce leggera
/** Superfici al chiuso (dentro l'albero, il tronco caduto, la grotta): lo strato vale 128 in più e la luce è quella cotta nelle tinte. */
const INSIDE = 128;
/**
 * Che cosa ha di suo un mondo costruito sulle stesse basi. `water`: quanto è chiara l'acqua che cade; `low`: quota dell'acqua in fondo, dove le cascate fanno schiuma; `wet`: tratto bagnato in metri di strada, dove le pozzanghere specchiano la gara;
 * `rain`: pozzanghere sparse su tutta la pista, senza specchio; `grit`: l'ultimo strato è ghiaia fine, stesa sulla strada vicino a chi guarda; `clear`: acqua chiara e turchese; `tall`: da quanto più in alto lo specchio non si vede.
 */
const WORLDS = { albero: {}, gola: { wet: [1812, 1880], water: 0.86, low: 10, tall: 16, crown: 105, clear: true, rain: 0.9, grit: true } };
const files = new Map();
/** Dati e immagini si caricano una volta sola. */
const fetched = (id) => files.get(id) ?? files.set(id, (async () => {
  const all = await openWorld(id), info = JSON.parse(new TextDecoder().decode(all[`${id}.json`])), bin = all[`${id}.bin`], pic = (n) => new Blob([all[n]], { type: 'image/webp' });
  const n = 1024, count = info.strati.length, data = new Uint8Array(n * n * 4 * count), c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true });
  const pics = await Promise.all(info.strati.map(async (_, i) => createImageBitmap(pic(`strato${String(i).padStart(2, '0')}.webp`))));
  pics.forEach((p, i) => { x.drawImage(p, 0, 0); data.set(x.getImageData(0, 0, n, n).data, i * n * n * 4); p.close(); });
  const tiles = new THREE.DataArrayTexture(data, n, n, count); Object.assign(tiles, { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  const rel = await relief(data, n, info.strati);
  const photos = {}; for (const f of info.foto) if (f.f.endsWith('.webp')) { const url = URL.createObjectURL(pic(f.f)), t = await new THREE.TextureLoader().loadAsync(url); URL.revokeObjectURL(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; photos[f.f] = t; }
  return { info, bin, tiles, rel, photos };
})().catch((e) => { files.delete(id); throw e; })).get(id);
/** Normal map, ruvidità e fessure di ogni materiale, calcolate dalla sua immagine: un riquadro solo, quattro valori. */
async function relief(data, n, kinds) {
  const m = n / 2, out = new Uint8Array(m * m * 4 * kinds.length), h = new Float32Array(m * m), b = new Float32Array(m * m), t = new Float32Array(m * m), R = 6;
  for (let l = 0; l < kinds.length; l++) {
    const [, , , rough, bump] = kinds[l], at = l * n * n * 4, to = l * m * m * 4;
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { let v = 0; for (const o of [0, 4, n * 4, n * 4 + 4]) { const i = at + (y * 2 * n + x * 2) * 4 + o; v += data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11; } h[y * m + x] = v / 1020; }
    // via le macchie larghe: resta solo la grana fine
    for (let y = 0; y < m; y++) { let v = 0; for (let x = -R; x <= R; x++) v += h[y * m + Math.abs(x)]; for (let x = 0; x < m; x++) { t[y * m + x] = v / (2 * R + 1); v += h[y * m + Math.min(m - 1, x + R + 1)] - h[y * m + Math.abs(x - R)]; } }
    for (let x = 0; x < m; x++) { let v = 0; for (let y = -R; y <= R; y++) v += t[Math.abs(y) * m + x]; for (let y = 0; y < m; y++) { b[y * m + x] = v / (2 * R + 1); v += t[Math.min(m - 1, y + R + 1) * m + x] - t[Math.abs(y - R) * m + x]; } }
    let dev = 0; for (let i = 0; i < h.length; i += 7) dev += Math.abs(h[i] - b[i]); dev = Math.max(0.012, dev / (h.length / 7)); const k = Math.min(9, 0.16 / dev) * bump;
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const i = y * m + x, dx = (h[y * m + Math.min(m - 1, x + 1)] - h[y * m + Math.max(0, x - 1)]) * k, dy = (h[Math.min(m - 1, y + 1) * m + x] - h[Math.max(0, y - 1) * m + x]) * k, q = 1 / Math.hypot(dx, dy, 1), g = (h[i] - b[i]) / dev, o = to + i * 4; out[o] = 127.5 - dx * q * 127.5; out[o + 1] = 127.5 - dy * q * 127.5; out[o + 2] = 255 * Math.min(1, Math.max(0.05, rough - g * 0.045)); out[o + 3] = 255 * Math.min(1, Math.max(0.3, 0.86 + g * 0.075)); }
    await new Promise((ok) => setTimeout(ok));
  }
  const rel = new THREE.DataArrayTexture(out, m, m, kinds.length); return Object.assign(rel, { wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
}

/** Riquadro dell'insegna: allo specchio le lettere si spostano ma non si rovesciano. */
const SIGN = { x: [-12.5, 12.3], y: [15.9, 20.3], z: [8.1, 9.25], to: 0.19 };
/** Lo stesso pezzo con destra e sinistra scambiate, su una copia: i dati di partenza servono anche alla pista normale. */
function flipped(bin, d) {
  const p = new Int16Array(bin.slice(d.p, d.p + d.v * 8)), n = new Int8Array(bin.slice(d.n, d.n + d.v * 4)), I = d.w ? Uint32Array : Uint16Array, i = new I(bin.slice(d.i, d.i + d.m * I.BYTES_PER_ELEMENT)), u = d.u === undefined ? null : new Float32Array(bin.slice(d.u, d.u + d.v * 8)), k = d.r / 32767, still = new Uint8Array(d.v);
  const inside = (v, j, [a, b]) => { const w = p[v * 4 + j] * k + d.c[j]; return w > a && w < b; };
  if (d.cl) for (let v = 0; v < d.v; v++) if (inside(v, 0, SIGN.x) && inside(v, 1, SIGN.y) && inside(v, 2, SIGN.z)) still[v] = 1;
  for (let v = 0; v < d.v; v++) if (still[v]) p[v * 4] = Math.round((p[v * 4] * k + 2 * d.c[0] + SIGN.to) / k); else { p[v * 4] = -p[v * 4]; n[v * 4] = -n[v * 4]; }
  for (let t = 0; t < d.m; t += 3) if (!(still[i[t]] && still[i[t + 1]] && still[i[t + 2]])) { const a = i[t + 1]; i[t + 1] = i[t + 2]; i[t + 2] = a; }
  if (d.f === 'foto1.webp') { const done = new Uint8Array(d.v), u0 = u.slice(); for (let t = 0; t < d.m; t += 3) { const c = [i[t], i[t + 1], i[t + 2]], q = Math.floor(Math.min(...c.map((v) => u0[v * 2])) * 4 + 1e-3); for (const v of c) if (!done[v]) { done[v] = 1; u[v * 2] = (2 * q + 1) / 4 - u[v * 2]; } } } // cartelloni: scritte leggibili
  return { p, n, i, u };
}
function shape(bin, d, turn = false) {
  if (turn) { const f = flipped(bin, d), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f.p, 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(f.n, 4, true)); g.setAttribute('aT', new THREE.BufferAttribute(new Uint8Array(bin, d.k, d.v * 4), 4, true)); if (f.u) g.setAttribute('uv', new THREE.BufferAttribute(f.u, 2)); g.setIndex(new THREE.BufferAttribute(f.i, 1)); return g; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(bin, d.p, d.v * 4), 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, d.n, d.v * 4), 4, true)); g.setAttribute('aT', new THREE.BufferAttribute(new Uint8Array(bin, d.k, d.v * 4), 4, true));
  if (d.u !== undefined) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, d.u, d.v * 2), 2));
  g.setIndex(new THREE.BufferAttribute(d.w ? new Uint32Array(bin, d.i, d.m) : new Uint16Array(bin, d.i, d.m), 1)); return g;
}
/** Per gli oggetti ripetuti le misure vere stanno nei vertici: il motore pensa lui a posto e grandezza. */
function real(bin, d, turn = false) {
  const g = shape(bin, d, turn), c = turn ? [-d.c[0], d.c[1], d.c[2]] : d.c, p = g.attributes.position.array, q = new Float32Array(d.v * 3); for (let i = 0; i < d.v; i++) for (let j = 0; j < 3; j++) q[i * 3 + j] = (p[i * 4 + j] / 32767) * d.r + c[j];
  g.setAttribute('position', new THREE.BufferAttribute(q, 3)); if (d.cut) g.cut = d.cut; return g;
}

const WIND = 'float bend=max(0.,transformed.y)*.011; transformed.x+=sin(uT*1.7+iw.x*.21+iw.z*.17)*bend; transformed.z+=cos(uT*1.3+iw.z*.23)*bend*.6;';
/** Rete di luce che trema sul fondo dell'acqua. */
const CAUSTIC = 'float caus(vec2 p){ vec2 w=vec2(n2(p*.9+uT*.35),n2(p*.9+9.-uT*.31))*1.5; float a=abs(n2(p+w)-.5),b=abs(n2(p*1.6-w+4.)-.5); return smoothstep(.10,.0,a)*.7+smoothstep(.08,.0,b)*.5; }';
/** Foschia a banchi: quella del gioco, con una densità che cambia da punto a punto e si muove piano. */
const MIST = HAZE.replace('aL=lMist*', 'aL=lMist*(.35+1.3*n2(vW.xz*.017+vec2(uT*.05,vW.y*.03)))*').replace('exp(-max(0.,vW.y)*.11)', 'exp(-max(0.,vW.y+4.)*.055)');
/**
 * Materiale unico: tinta, ombra negli angoli e strato viaggiano nei vertici, l'immagine si proietta dai tre lati.
 * Rumore procedurale sulle tinte, rilievo e ruvidità da `rel`, luce che attraversa foglie e stoffe, filo di luce sui bordi.
 */
function skin(F, lamp, { uv = false, wind = false } = {}) {
  const n = F.info.strati.length, { is } = F, [wet0, wet1] = is.wet ?? F.info.bagnato, dentro = F.info.legno ?? [], m = hook(std('#ffffff', { roughness: 0.86, side: THREE.DoubleSide }), {
    head: `${LIGHT} varying vec3 vTint; varying vec3 vBox; flat varying float vLay; ${uv ? 'varying vec2 vMap; uniform sampler2D mir; uniform mat4 mirM; uniform float mirK;' : ''} uniform mediump sampler2DArray tiles,rel; uniform vec3 size[${n}],kind[${n}]; uniform float lNight;
      float n2(vec2 p); ${CAUSTIC}`, uniforms: { ...lamp, tiles: { value: F.tiles }, rel: { value: F.rel }, size: { value: F.info.strati.map(([w, h, two]) => new THREE.Vector3(w, h, two ? 1 : 0)) }, kind: { value: F.info.strati.map((k) => new THREE.Vector3(k[3], k[4], k[5])) }, ...F.mirror }, move: wind ? WIND : '',
    color: `bool shut=vLay>${INSIDE - 0.5}&&vLay<254.5; float lay=shut?vLay-${INSIDE}.:vLay; int L=int(lay+.5)-${FIRST}; bool cloth=L==${255 - FIRST}; if(cloth) L=-1; vec3 tC=vTint; vec2 q,qx,qy;${uv && is.grit ? ' vec2 gq=vW.xz*.27,gx=dFdx(gq),gy=dFdy(gq);' : ''} float wet=0.,pool=0.,mirr=1.,ao=clamp(max(vTint.r,max(vTint.g,vTint.b)),0.,1.),mA=n2(vW.xz*.023+vW.y*.017),mB=n2(vW.xz*.13+vec2(vW.y*.09,3.)); if(L>=0) {
      ${uv ? 'float flip=1.; if(size[L].z>.5){ L+=int(step(0.,vMap.x)); flip=sign(vMap.x); } q=vec2(abs(vMap.x),vMap.y); qx=dFdx(vMap)*vec2(flip,1.); qy=dFdy(vMap)*vec2(flip,1.);'
    : 'vec3 bx=dFdx(vBox),by=dFdy(vBox),bn=abs(cross(bx,by)); vec2 s=1./size[L].xy; if(bn.y>max(bn.x,bn.z)){ q=vBox.xz*s; qx=bx.xz*s; qy=by.xz*s; } else if(bn.x>bn.z){ q=vBox.zy*s; qx=bx.zy*s; qy=by.zy*s; } else { q=vBox.xy*s; qx=bx.xy*s; qy=by.xy*s; }'}
      tC*=textureGrad(tiles,vec3(q,float(L)),qx,qy).rgb;
      ${uv && is.grit ? `if(L<2&&tC.r>tC.g*1.02){ float gF=1.-smoothstep(18.,70.,length(vViewPosition)); if(gF>0.) tC*=mix(vec3(1.),textureGrad(tiles,vec3(gq,${n - 1}.),gx,gy).rgb*2.05,gF*.55); }` : ''}
      tC*=(.74+.36*mA+.20*mB)*mix(vec3(.95,1.,1.05),vec3(1.06,.99,.92),mA); }
      ${uv ? `if(${is.wet ? 'L>=0&&L<4' : `L==${n - 3}`}){ float d=vMap.y*size[L].y,on=smoothstep(${wet0}.,${wet0 + 16}.,d)*smoothstep(${wet1}.,${wet1 - 16}.,d);${is.rain ? ` mirr=smoothstep(0.,.5,on); if(L<2) on=max(on,${is.rain.toFixed(2)}*smoothstep(.50,.68,n2(vW.xz*.021+11.)));` : ''} if(on>0.){ float a=n2(vW.xz*.075+3.)*.72+n2(vW.xz*.31)*.28; pool=smoothstep(.50,.535,a*(.35+.65*on)+.0)*on; wet=smoothstep(.36,.52,a*(.35+.65*on))*on; } tC*=1.-.42*wet; }` : ''}
      if(shut) tC*=1.55;
      ${uv && dentro.length ? `if(lNight>.5&&L==${F.info.strati.length - 4}){ float d=vMap.y*size[L].y,on=${dentro.map(([a, b]) => `smoothstep(${a - 6}.,${a + 14}.,d)*smoothstep(${b + 6}.,${b - 14}.,d)`).join('+')}; totalEmissiveRadiance+=tC*vec3(1.,.50,.13)*(.30+.30*n2(vW.xz*.06))*on; diffuseColor.rgb*=1.-.8*on; }` : ''} // di notte, al chiuso, il pavimento di legno prende la luce delle lanterne come le pareti
      diffuseColor.rgb*=tC; if(shut){ totalEmissiveRadiance+=diffuseColor.rgb; diffuseColor.rgb*=.16; } if(vLay>.5&&vLay<1.5) totalEmissiveRadiance+=diffuseColor.rgb*3.4; else if(vLay>1.5&&vLay<2.5) totalEmissiveRadiance+=diffuseColor.rgb*(.55+.25*sin(uT*1.3+vW.x*.2));`,
    late: `if(L>=0){ float dV=length(vViewPosition); if(dV<150.){ vec4 rl=textureGrad(rel,vec3(q,float(L)),qx,qy); vec2 nn=(rl.xy*2.-1.)*(1.-2.*mod(floor(q),2.))*(1.-smoothstep(70.,150.,dV));
        vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px),tT=r1*qx.x+r2*qy.x,tB=r1*qx.y+r2*qy.y; float k=1./sqrt(max(max(dot(tT,tT),dot(tB,tB)),1e-12)); vec3 flat0=normal;
        normal=normalize(normal+(tT*nn.x+tB*nn.y)*k); roughnessFactor=rl.z; diffuseColor.rgb*=mix(1.,rl.w,.8); if(shut) totalEmissiveRadiance*=mix(1.,rl.w,.8)*clamp(1.+dot(normal-flat0,(viewMatrix*vec4(.25,.85,.4,0.)).xyz)*1.1,.35,1.7);
        ${uv ? `if(wet>0.){ roughnessFactor=mix(roughnessFactor,.34,wet*.8); if(pool>0.){ normal=normalize(mix(normal,flat0,pool*.985)); roughnessFactor=mix(roughnessFactor,.07,pool); vec3 V=normalize(vViewPosition); float f=1.-clamp(dot(flat0,V),0.,1.),fr=.10+.86*f*f*f; diffuseColor.rgb*=1.-pool*.62;${is.rain ? ' totalEmissiveRadiance+=lGlow*vec3(.55,.78,.95)*fr*pool*(1.-mirr)*.55;' : ''} totalEmissiveRadiance+=lGlow*vec3(.9,1.,.95)*caus(vW.xz*.55)*pool*.16*(1.-fr)*(1.-smoothstep(25.,60.,dV));
          if(mirK*mirr>0.){ vec2 wv=vec2(n2(vW.xz*1.4+uT*.8),n2(vW.xz*1.4+7.-uT*.7))-.5; vec4 pm=mirM*vec4(vW,1.); vec3 im=texture2D(mir,pm.xy/pm.w+wv*vec2(.006,.016)).rgb; totalEmissiveRadiance+=min(im,vec3(3.))*fr*pool*mirK*mirr*.92; roughnessFactor=mix(roughnessFactor,.5,pool*mirK); } } }` : ''} } }
      #if NUM_DIR_LIGHTS > 0
      { float through=cloth?1.:L>=0&&!shut?kind[L].z:0.; if(through>0.){ vec3 sL=directionalLights[0].direction; float bk=smoothstep(-.15,1.,-dot(normal,sL)),vs=max(0.,-dot(normalize(vViewPosition),sL)); totalEmissiveRadiance+=diffuseColor.rgb*lGlow*through*(cloth?.10+.95*bk:(bk*.42+vs*vs*vs*.42)*(.25+.75*ao)); } }
      #endif
      if(vW.y<9.&&vLay>2.5&&!cloth&&!shut){ float lo=smoothstep(9.,-9.,vW.y)*smoothstep(.35,-.1,abs(normalize(cross(dFdx(vW),dFdy(vW))).y)-.6); if(lo>0.) totalEmissiveRadiance+=diffuseColor.rgb*lGlow*caus(vec2(vW.x+vW.z,vW.y*1.6)*.22)*lo*.9; }
      ${EDGE('lRim*(shut?.0:.85)*(.3+.7*ao)')}`, haze: MIST, key: `${F.id}3-${uv}-${wind}` });
  const before = m.onBeforeCompile; m.onBeforeCompile = (s) => { before(s); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aT; varying vec3 vTint; varying vec3 vBox; flat varying float vLay;${uv ? ' attribute vec2 uv; varying vec2 vMap;'.replace('attribute vec2 uv; ', '') : ''}`).replace('vW = (modelMatrix*wq).xyz;', `vW = (modelMatrix*wq).xyz; vTint=aT.rgb*aT.rgb*(aT.rgb*.305+.695); vLay=floor(aT.w*255.+.5); ${uv ? 'vMap=uv;' : ''}
#ifdef USE_INSTANCING
 vBox=position*length(instanceMatrix[0].xyz);
#else
 vBox=(modelMatrix*vec4(position,1.)).xyz;
#endif`); };
  return m;
}

const CLOTHS = '\n#if NUM_DIR_LIGHTS > 0\n totalEmissiveRadiance+=diffuseColor.rgb*lGlow*(.06+.8*smoothstep(0.,.9,-dot(normal,directionalLights[0].direction)));\n#endif\n';
/** Cascata: fili d'acqua sottili che scendono a velocità diverse; quelli troppo fini per la distanza sfumano, così non fanno scacchi. */
function falls(lamp, { water: dim = 1, low = 0 } = {}) {
  const m = hook(std('#ffffff', { roughness: 0.22, side: THREE.DoubleSide }), { head: `${LIGHT} varying vec2 vFall;`, uniforms: lamp, haze: MIST, key: `cascata2-${dim}-${low}`,
    color: `float fx=vFall.x+.35*sin(vFall.y*.11+vFall.x*.7),fy=-vFall.y,wd=fwidth(fx),f1=1.-smoothstep(.12,.5,wd),f2=1.-smoothstep(.35,1.3,wd);
      float a=n2(vec2(fx*4.6,fy*.10-uT*2.1)),b=n2(vec2(fx*1.9+7.,fy*.055-uT*1.45)),c=n2(vec2(fx*.55+3.,fy*.03-uT*.8)),e=n2(vec2(fx*9.5,fy*.34-uT*4.2));
      float w=.5+(a-.5)*.62*f1+(b-.5)*.55*f2+(c-.5)*.42+(e-.5)*.34*f1, foam=smoothstep(${low ? 17 : 15}.,0.,vW.y+${3 + low}.+3.*b)+smoothstep(11.,0.,fy)*.55;
      vec3 deep=vec3(.13,.42,.60),lite=vec3(.60,.83,.93),white=vec3(.95,1.,1.); vec3 k=mix(deep,lite,smoothstep(.22,.56,w)); k=mix(k,white,clamp(smoothstep(.50,.80,w)*.92+foam*(.45+.55*a),0.,1.)); k*=${dim.toFixed(2)}; diffuseColor.rgb=k; totalEmissiveRadiance+=k*(.10+.10*smoothstep(.55,.85,w));`,
    late: `\n#if NUM_DIR_LIGHTS > 0\n totalEmissiveRadiance+=diffuseColor.rgb*lGlow*${(0.32 * dim).toFixed(3)}*smoothstep(-.2,.9,-dot(normal,directionalLights[0].direction));\n#endif\n` });
  return flowing(m);
}
/** Porta ai fili d'acqua le misure del telo: metri di traverso e metri in giù. */
function flowing(m) { const before = m.onBeforeCompile; m.onBeforeCompile = (s) => { before(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFall;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vFall=uv;'); }; m.defines = { ...m.defines, USE_UV: '' }; return m; }
/** Velo d'acqua davanti alla grotta: ci si passa attraverso. Fili chiari con vuoti in mezzo, più fitti in alto; da vicino si apre, così non copre mai la strada. */
const veil = (lamp, wide) => flowing(hook(std('#ffffff', { roughness: 0.2, side: THREE.DoubleSide, transparent: true, depthWrite: false }), { head: `${LIGHT} varying vec2 vFall;`, uniforms: lamp, haze: MIST, key: 'velo',
  color: `float fx=vFall.x+.3*sin(vFall.y*.13+vFall.x*.8),fy=-vFall.y,wd=fwidth(fx),f1=1.-smoothstep(.12,.5,wd); float a=n2(vec2(fx*3.9,fy*.09-uT*2.3)),b=n2(vec2(fx*1.5+7.,fy*.05-uT*1.6)),c=n2(vec2(fx*.45+3.,fy*.02-uT*.7)),e=n2(vec2(fx*9.,fy*.3-uT*4.4));
    float w=.5+(a-.5)*.7*f1+(b-.5)*.8+(c-.5)*.5+(e-.5)*.3*f1,foam=smoothstep(4.,0.,vW.y+2.+2.*b),near=smoothstep(3.,15.,length(vViewPosition)); vec3 k=mix(vec3(.34,.66,.88),vec3(.72,.92,1.),clamp(smoothstep(.45,.78,w)+foam*.8,0.,1.)); diffuseColor.rgb=k; totalEmissiveRadiance+=k*vec3(.10,.22,.32); diffuseColor.a=clamp(mix(.16+.75*smoothstep(.40,.66,w),.9,foam*.6)*(.55+.45*smoothstep(16.,2.,fy)),0.,1.)*(.10+.90*near)*smoothstep(0.,1.4,vFall.x)*smoothstep(0.,1.4,${wide.toFixed(1)}-vFall.x);`,
  late: '\n#if NUM_DIR_LIGHTS > 0\n totalEmissiveRadiance+=diffuseColor.rgb*lGlow*.18*smoothstep(-.2,.9,-dot(normal,directionalLights[0].direction));\n#endif\n' }));
/** Raggi di sole che entrano dai buchi del tronco e della grotta. */
const shafts = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: CLOCK }, vertexShader: 'varying vec2 vA; varying vec3 vP; void main(){ vA=uv; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader: 'uniform float uT; varying vec2 vA; varying vec3 vP; void main(){ float e=sin(vA.x*3.14159),s=.72+.28*sin(vA.x*21.+uT*.25)*sin(vA.x*9.-uT*.17),d=smoothstep(5.,22.,distance(vP,cameraPosition)); gl_FragColor=vec4(vec3(1.,.80,.50)*e*e*s*smoothstep(0.,.08,-vA.y)*pow(1.+vA.y,1.3)*d*.20,1.); }' });
/** Lago: onde basse, cielo riflesso di taglio, fondale chiaro a riva con la rete di luce, scintille verso il sole. */
const pond = (lamp, clear = false) => hook(std('#ffffff', { roughness: clear ? 0.24 : 0.1, envMapIntensity: clear ? 0.45 : 1 }), { head: `${LIGHT} float n2(vec2 p); ${CAUSTIC}`, uniforms: lamp, haze: MIST, key: `lago2-${clear}`,
  color: `float wA=n2(vW.xz*.018),shal=smoothstep(.45,.75,n2(vW.xz*.03+5.)); diffuseColor.rgb=mix(${clear ? 'vec3(.012,.20,.30),vec3(.03,.42,.50)' : 'vec3(.025,.13,.22),vec3(.07,.32,.38)'},smoothstep(.3,.7,wA)); diffuseColor.rgb=mix(diffuseColor.rgb,${clear ? 'vec3(.10,.58,.56)' : 'vec3(.20,.42,.36)'},shal*.7); float wC=caus(vW.xz*.16); diffuseColor.rgb+=vec3(.42,.52,.44)*wC*(.18+.62*shal);`,
  late: `{ float dV=length(vViewPosition),k=1.-smoothstep(60.,420.,dV); vec2 p=vW.xz*.32; float e=.25,h0=n2(p+uT*.35)+.5*n2(p*2.3-uT*.5),hx=n2(p+vec2(e,0.)+uT*.35)+.5*n2((p+vec2(e,0.))*2.3-uT*.5),hz=n2(p+vec2(0.,e)+uT*.35)+.5*n2((p+vec2(0.,e))*2.3-uT*.5); vec3 wN=normalize(vec3((h0-hx)*.42*(k+.12),1.,(h0-hz)*.42*(k+.12))); normal=normalize((viewMatrix*vec4(wN,0.)).xyz); float f=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.); totalEmissiveRadiance+=${clear ? 'lGlow*vec3(.10,.46,.62)*f*f*.5' : 'mix(vec3(.62,.50,.50),lGlow,.35)*f*f*f*.55'}; }` });
/** Frecce del turbo: accese più del bianco, così il bagliore le fa ardere. */
function turbo() {
  const m = std('#7a2408', { roughness: 0.5, emissive: '#ffffff' });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = CLOCK; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vA=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vA; uniform float uT;').replace('#include <emissivemap_fragment>', 'float q=fract((vA.y+abs(vA.x-.5)*-.9)*3.-uT*1.6),a=smoothstep(.45,.52,q)*smoothstep(1.,.93,q)*step(.09,vA.x)*step(vA.x,.91),o=max(step(vA.x,.045)+step(.955,vA.x),step(vA.y,.04)+step(.96,vA.y)); totalEmissiveRadiance=mix(vec3(.10,.012,.0),vec3(1.45,.40,.0),a)+vec3(1.0,.20,.0)*min(1.,o);');
  };
  m.customProgramCacheKey = () => 'turbo-albero'; return m;
}
/** Specchio delle pozzanghere: la scena rivista da sotto, a bassa definizione, solo quando il tratto bagnato è vicino e in vista. */
function puddles(track, WET, tall = 1e9) {
  const p = (d, l) => { const a = track.at(d, l); return new THREE.Vector3(a.x, a.y, a.z); }, c = (WET[0] + WET[1]) / 2, mid = p(c, 0).add(p(c - 24, 0)).add(p(c + 24, 0)).multiplyScalar(1 / 3), n = p(c + 24, 0).sub(p(c - 24, 0)).cross(p(c, 14).sub(p(c, -14))).normalize(); if (n.y < 0) n.negate();
  const uniforms = { mir: { value: null }, mirM: { value: new THREE.Matrix4() }, mirK: { value: 0 } }, eye = new THREE.PerspectiveCamera(), target = new THREE.WebGLRenderTarget(960, 540, { type: THREE.HalfFloatType }), ball = new THREE.Sphere(mid, 46), cone = new THREE.Frustum(), M = new THREE.Matrix4(), v = new THREE.Vector3(), look = new THREE.Vector3(), clip = new THREE.Plane(), C = new THREE.Vector4(), Q = new THREE.Vector4(); let hide = [];
  return {
    uniforms, set hide(l) { hide = l; }, drop() { target.dispose(); },
    /** Prova generale: disegna una volta tutto dentro lo specchio, che per la scheda grafica è un'altra superficie. Senza, il primo riflesso in gara farebbe uno scatto. */
    warm(renderer, stage, cam) { const seen = hide.filter((o) => o.visible), old = renderer.getRenderTarget(); seen.forEach((o) => { o.visible = false; }); uniforms.mir.value = null; uniforms.mirK.value = 0; renderer.setRenderTarget(target); renderer.render(stage, cam); renderer.setRenderTarget(old); seen.forEach((o) => { o.visible = true; }); },
    draw(renderer, stage, cam, on) {
      const far = cam.position.distanceTo(mid); uniforms.mirK.value = 0; if (!on || far > 190 || Math.abs(cam.position.y - mid.y) > tall) return; // da un'altra strada, molto più su, la pozzanghera non si vede
      cam.updateMatrixWorld(); cone.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (!cone.intersectsSphere(ball)) return;
      const flip = (a) => a.addScaledVector(n, -2 * v.copy(a).sub(mid).dot(n)); eye.position.copy(cam.position); if (v.copy(eye.position).sub(mid).dot(n) < 0.3) return; flip(eye.position);
      look.set(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position); flip(look); eye.up.set(0, 1, 0).applyQuaternion(cam.quaternion).reflect(n); eye.lookAt(look); eye.near = cam.near; eye.far = 420; eye.fov = cam.fov; eye.aspect = cam.aspect; eye.updateProjectionMatrix(); eye.updateMatrixWorld(); eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
      uniforms.mirM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      clip.setFromNormalAndCoplanarPoint(n, v.copy(mid).addScaledVector(n, 0.05)).applyMatrix4(eye.matrixWorldInverse); C.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant); const e = eye.projectionMatrix.elements; Q.set((Math.sign(C.x) + e[8]) / e[0], (Math.sign(C.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); C.multiplyScalar(2 / C.dot(Q)); e[2] = C.x; e[6] = C.y; e[10] = C.z + 1; e[14] = C.w;
      const seen = hide.filter((o) => o.visible), auto = renderer.shadowMap.autoUpdate, old = renderer.getRenderTarget(); seen.forEach((o) => { o.visible = false; }); renderer.shadowMap.autoUpdate = false; uniforms.mir.value = null;
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(stage, eye); renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = auto; seen.forEach((o) => { o.visible = true; }); uniforms.mir.value = target.texture; uniforms.mirK.value = 1 - THREE.MathUtils.smoothstep(far, 150, 190);
    },
  };
}

export function* alberoSteps(track) {
  const id = track.theme, is = WORLDS[id], turn = track.id.endsWith('~specchio'), side = turn ? -1 : 1, set = (m, d) => { m.position.set(d.c[0] * side, d.c[1], d.c[2]); m.scale.setScalar(d.r); };
  const W = recipeOf(track), group = new THREE.Group(), T0 = W.luce, SUN = new THREE.Vector3(...W.sun).normalize(), lamp = { lRim: { value: new THREE.Color(T0.rim[0]).multiplyScalar(T0.rim[1]) }, lSun: { value: SUN }, lGlow: { value: new THREE.Color(T0.glow) }, lMist: { value: T0.mist }, lNight: { value: W.night ? 1 : 0 } };
  const crowd = makeCrowd(group), near = [], at = new THREE.Vector3(); crowd.slant = { x: -SUN.x / SUN.y, z: -SUN.z / SUN.y }; let gone = false, pools = null, indoors = null;
  /** Al chiuso il bosco si intravede appena da un'apertura: bastano gli alberi leggeri. */
  const sheltered = (p) => { if (!indoors?.cavo) return false; const { cavo: [x, z, r, h], chiuso } = indoors; if (Math.hypot(p.x * side - x, p.z - z) < r) return p.y < h; const q = track.find(p.x, p.z); return chiuso.some(([a, b]) => q.d > a && q.d < b) && Math.abs(p.y - track.at(q.d, q.lat).y) < 16; };
  yield;
  /** Si vede solo entro `reach` metri. Un riquadro che ha anche la sagoma leggera se la scambia alla stessa distanza: `c`, `r` uguali per tutti e due. */
  const swap = (m, reach, c, r, out) => near.push({ m, b: new THREE.Sphere(new THREE.Vector3(c[0] * side, c[1], c[2]), r), reach, out });
  const far = (m, reach) => { m.geometry.computeBoundingSphere(); m.updateMatrix(); const b = (m.boundingSphere ?? m.geometry.boundingSphere).clone(); if (!m.boundingSphere) b.applyMatrix4(m.matrix); near.push({ m, b, reach, out: false }); };
  function build(F) {
    if (gone) return; indoors = F.info; pools = puddles(track, is.wet ?? F.info.bagnato, is.tall); Object.assign(F, { id, is, mirror: pools.uniforms }); const { info, bin } = F, own = [], glassy = [], plain = skin(F, lamp), mapped = skin(F, lamp, { uv: true }), leafy = skin(F, lamp, { wind: true });
    for (const d of info.blocchi) { const m = new THREE.Mesh(shape(bin, d, turn), d.u !== undefined ? mapped : plain); set(m, d); m.castShadow = d.cast; m.receiveShadow = d.cl !== 'lontano'; group.add(m); if (d.u !== undefined) own.push(m); const reach = { fine: 260, mid: 380, dentro: 170 }[d.cl]; if (d.a) swap(m, d.a, d.c, d.r, false); else if (d.da) swap(m, d.da, d.c0, d.r0, true); else if (reach) far(m, reach); }
    const SMALL = { Lampione: 260, 'Lanterna appesa': 260, 'Mucchio di foglie': 260, Ninfee: 260, Masso: 240, Radice: 240, Liana: 200, 'Fungo di luce': 220, Cristallo: 220, 'Funghi luminosi': 160, Parete: 300, Paletto: 130, ...(id === 'gola' ? { Masso: 190 } : {}) };
    const NEAR = id === 'gola' ? { Pilastro: 95, Parete: 62, Masso: 30, Spalla: 60, Paletto: 24 } : {}; // pezzi scolpiti: fin dove si vede la versione fine
    for (const d of info.tipi) { const small = Object.entries(SMALL).find(([k]) => d.nome.startsWith(k)); crowd.add(real(bin, d, turn), d.albero || d.vento ? leafy : plain, d.l.map(([x, y, z, r, s, sy]) => ({ x: x * side, y, z, r: r * side, s, sy })), { reach: d.nome.startsWith('Chioma') ? is.crown ?? 135 : d.nome.includes('leggero') ? 125 : d.albero ? 66 : NEAR[d.nome.split(' ')[0]] ?? 34, max: small?.[1] ?? 1e9 }); }
    for (const d of info.piccoli) { // cose minute: a riquadri, e solo da vicino
      const by = new Map(), g = real(bin, d, turn), o = new THREE.Object3D(), k = new THREE.Color(); for (const q of d.l) { const c = `${Math.floor(q[0] / 60)},${Math.floor(q[2] / 60)}`; by.has(c) ? by.get(c).push(q) : by.set(c, [q]); }
      for (const part of by.values()) { const m = new THREE.InstancedMesh(g, d.nome === 'foglie' ? plain : leafy, part.length); part.forEach(([x, y, z, r, s, c], i) => { o.position.set(x * side, y, z); o.rotation.y = r * side; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (c) m.setColorAt(i, k.set(c)); }); m.receiveShadow = true; m.computeBoundingSphere(); group.add(m); far(m, d.nome === 'foglie' ? 120 : 95); }
    }
    const lake = pond(lamp, is.clear); let falling = null, rays = null;
    for (const d of info.foto) {
      const water = ['cascata', 'velo', 'lago'].includes(d.f), clear = d.f === 'velo' || d.f === 'raggi', mat = d.f === 'lago' ? lake : d.f === 'cascata' ? (falling ??= falls(lamp, is)) : d.f === 'velo' ? veil(lamp, d.largo) : d.f === 'raggi' ? (rays ??= shafts()) : hook(std('#ffffff', { map: F.photos[d.f], side: THREE.DoubleSide, roughness: 0.8 }), { head: LIGHT, uniforms: lamp, late: CLOTHS, haze: MIST, key: 'tende' });
      const m = new THREE.Mesh(shape(bin, d, turn), mat); set(m, d); m.receiveShadow = !clear; m.castShadow = !water && !clear; m.renderOrder = clear ? 5 : 0; if (clear) glassy.push(m); group.add(m);
    }
    for (const [x, y, z, w, h] of info.acqua) { const m = new THREE.Mesh((h ? new THREE.PlaneGeometry(w, h, 24, 24) : new THREE.CircleGeometry(w, 40)).rotateX(-Math.PI / 2), lake); m.position.set(x * side, y, z); m.receiveShadow = true; group.add(m); }
    pools.hide = [...own, ...glassy];
    group.traverse((o) => { if (o.matrixAutoUpdate) o.updateMatrix(); }); group.updateMatrixWorld(true);
  }
  // Pubblico, funghi, felci e nuvole sono quelli che il gioco ha già.
  const CHEER = 'float up=step(fract(iw.x*7.3+iw.z*3.7),.35+.65*uJoy); transformed.y += abs(sin(uT*(5.+3.*uJoy)+iw.x*3.1*(1.-.6*uJoy)+iw.z*2.3*(1.-.6*uJoy)))*(.32+.55*uJoy)*up;';
  const skins = new Map(), own = (a, m, sky, move, wind) => { const key = `${a}|${sky}|${move}|${wind}`; if (!skins.has(key)) skins.set(key, sky ? new THREE.MeshLambertMaterial({ map: m.skin.map, emissive: '#f2d2c4', emissiveIntensity: 0.5, fog: false }) : hook(new THREE.MeshStandardMaterial({ ...m.skin, side: wind ? THREE.DoubleSide : THREE.FrontSide }), { move, color: LUME(W.glow), head: LIGHT, uniforms: lamp, late: EDGE('lRim') + (wind ? LEAVES : ''), haze: MIST, key: `albero-gioco2-${a}-${move.length}-${wind}`, mask: true })); return skins.get(key); };
  const RANGE = { Felce: [40, 170], Cespuglio: [40, 260], Sasso: [40, 300], Amanita: [40, 380], Orsetto: [32, 260], Coniglietto: [32, 260], Micio: [32, 260] };
  const arrived = Promise.all([fetched(id), ...atlasesOf(track).map(load)]).then(async ([F]) => { build(F); for (const g of F.info.gioco) { const m = await load(g.a), sky = g.p === 'Nuvola', folk = g.a === 'folla', wind = ['Felce', 'Cespuglio'].includes(g.p); if (!m || gone) continue; const [reach, max] = RANGE[g.p] ?? [1e5, 1e9]; crowd.add(m.parts[g.p], own(g.a, m, sky, folk ? CHEER : wind ? WIND : '', wind), g.l.map(([x, y, z, r, s, sy, c]) => ({ x: x * side, y, z, r: r * side, s, sy, c })), { reach, max, cast: !sky && !folk }); } });
  // Strisce turbo: le stesse del gioco, appoggiate alla strada.
  const slate = std('#2b2f3a', { roughness: 0.5 }), arrows = turbo(), plate = new RoundedBoxGeometry(5.5, 0.14, 6.1, 3, 0.05), face = new THREE.PlaneGeometry(5, 5.6).rotateX(-Math.PI / 2).rotateY(Math.PI);
  for (const p of track.pads) { const q = track.at(p.d, p.lat), g = new THREE.Group(), [lx, lz] = track.lean(Math.round(p.d / track.step) % track.N, q.h); g.position.set(q.x, q.y, q.z); g.rotation.set(lx, q.h, lz, 'YXZ'); g.add(put(plate, slate, 0, 0.04, 0), put(face, arrows, 0, 0.125, 0)); for (const o of g.children) o.receiveShadow = true; group.add(g); }
  const air = W.air ? AIR(W.air, false) : null; if (air) group.add(air.mesh);
  return {
    group, crowd, W, sun: SUN, arrived, patience: 30000, ground: () => 0, // qui anche il terreno arriva dopo: senza non si parte
    tick(t, joy = 0) { CLOCK.value = t; JOY.value = joy; },
    around(view, cam, dark, on, px, lazy = false) { for (const q of near) q.m.visible = (at.copy(q.b.center).distanceTo(cam.position) - q.b.radius < q.reach * (on ? 1 : 0.6)) !== q.out; const full = VIEW.k; if (sheltered(cam.position)) VIEW.k *= 0.4; crowd.aim(view, cam, dark, 56, px, lazy); VIEW.k = full; air?.look(cam.position, px); },
    /** Riflesso nelle pozzanghere, prima di disegnare il riquadro. */
    warm(renderer, stage, cam) { pools?.warm(renderer, stage, cam); },
    mirror(renderer, stage, cam, on) { pools?.draw(renderer, stage, cam, on); },
    drop() { gone = true; pools?.drop(); files.get(id)?.then((F) => { for (const t of [F.tiles, F.rel, ...Object.values(F.photos)]) t.dispose(); }).catch(() => {}); /* lascia libera la scheda grafica: se si torna qui si ricaricano da sole */ group.traverse((o) => { o.geometry?.dispose(); o.dispose?.(); }); },
  };
}
