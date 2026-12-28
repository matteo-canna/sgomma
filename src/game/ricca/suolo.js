// Superfici dei mondi: terreni, fondi stradali, acqua e simili, particelle nell'aria.
import * as THREE from 'three';
import { CLOCK, colorMap$, layers$, normalMap$, seeded } from './base.js';

export const CLIP = (v) => Math.min(1, Math.max(0, v));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (hex) => { const c = Number.parseInt(hex.slice(1), 16); return [c >> 16, (c >> 8) & 255, c & 255]; };
const three = (c) => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(3)},${k.g.toFixed(3)},${k.b.toFixed(3)})`; };

/** Terreno: tre tinte più un rilievo. `extra` è codice in più per il colore. */
export function* soilLook({ kind, c }) {
  const N = 512, [a, b, d] = c.map(rgb), tone = (v) => (v < 0.5 ? mix(a, b, Math.max(0, v * 2)) : mix(b, d, Math.min(1, (v - 0.5) * 1.6))), T = Math.PI * 2;
  if (kind === 'piastrelle') { // quattro piastrelle per lato, con la fuga
    const h = new Float32Array(N * N), n = yield* layers$(N, [[8, 0.4], [32, 0.2]], 5), pick = seeded(6), own = Array.from({ length: 16 }, () => pick() * 0.9), map = yield* colorMap$(N, (x, y, i) => { const u = x % 128, v = y % 128, e = Math.min(u, v, 128 - u, 128 - v); h[i] = CLIP((e - 3) / 5) * 0.9; return e < 4 ? [236, 252, 250] : tone(own[((y >> 7) << 2) | (x >> 7)] + n[i] * 0.25); });
    return { map, normal: yield* normalMap$(N, h, 2.4), bump: 0.7, extra: '' };
  }
  if (kind === 'sabbia') { const n = yield* layers$(N, [[4, 0.8], [8, 0.4]], 15), f = yield* layers$(N, [[48, 0.3], [160, 0.5]], 25), h = Float32Array.from(n, (v, i) => 0.5 * Math.sin((((i / N) | 0) / N * 11 + v * 1.3) * T) + f[i] * 0.7); return { map: yield* colorMap$(N, (x, y, i) => tone(0.5 + h[i] * 0.3 + f[i] * 0.4)), normal: yield* normalMap$(N, h, 3.2), bump: 0.55, extra: '' }; }
  if (kind === 'tovaglia') { // quadretti da picnic, con la trama della stoffa
    const n = yield* layers$(N, [[128, 0.5], [256, 0.5]], 55), soft = (v) => { const u = (v % 128) / 128; return Math.min(1, Math.max(0, (Math.abs(u - 0.5) - 0.24) * 60)); }, h = Float32Array.from(n, (v, i) => v * 0.5 + 0.35 * Math.sin((i % N) * 0.785) * Math.sin(((i / N) | 0) * 0.785));
    return { map: yield* colorMap$(N, (x, y, i) => { const k = (soft(x) + soft(y)) / 2; return (k < 0.5 ? mix(d, b, k * 2) : mix(b, a, k * 2 - 1)).map((v) => v * (0.96 + h[i] * 0.12)); }), normal: yield* normalMap$(N, h, 1.6), bump: 0.4, extra: '' };
  }
  if (kind === 'buchi') { // formaggio: buchi tondi e lisci, più grandi e più piccoli
    const n = yield* layers$(N, [[5, 0.8], [40, 0.25], [130, 0.2]], 65), r = seeded(16), hole = Array.from({ length: 26 }, () => [r() * N, r() * N, 10 + r() * r() * 46]), h = new Float32Array(N * N);
    for (let y = 0; y < N; y++) { if (y % 32 === 31) yield; for (let x = 0; x < N; x++) { let m = 1; for (const [a0, b0, q] of hole) { const dx = Math.abs(x - a0), dy = Math.abs(y - b0), e = Math.hypot(Math.min(dx, N - dx), Math.min(dy, N - dy)) / q; if (e < 1.12) m = Math.min(m, e < 1 ? e * e * 0.55 : 0.55 + (e - 1) * 3.7); } h[y * N + x] = m + n[y * N + x] * 0.16; } }
    return { map: yield* colorMap$(N, (x, y, i) => tone(h[i] * 0.86 - 0.02)), normal: yield* normalMap$(N, h, 6), bump: 0.7, extra: '' };
  }
  if (kind === 'neve') { const h = yield* layers$(N, [[5, 1.2], [12, 0.6], [90, 0.25]], 35); return { map: yield* colorMap$(N, (x, y, i) => tone(0.55 + h[i] * 0.5)), normal: yield* normalMap$(N, h, 5), bump: 0.5, extra: 'vec2 gr=floor(vW.xz*26.); float gl=step(.9975,h2(gr))*step(.86,fract(h2(gr+3.)*9.+dot(normalize(cameraPosition-vW),vec3(3.1,1.7,2.3)))); totalEmissiveRadiance+=vec3(1.6,1.8,2.2)*gl*smoothstep(45.,8.,distance(vW,cameraPosition));' }; }
  if (kind === 'roccia') { const n = yield* layers$(N, [[7, 1], [18, 0.6], [60, 0.4], [150, 0.4]], 45), h = Float32Array.from(n, (v) => 0.5 - Math.abs(v) * 1.8); return { map: yield* colorMap$(N, (x, y, i) => tone(0.45 - h[i] * 0.3 + n[i] * 0.6)), normal: yield* normalMap$(N, h, 3.4), bump: 0.8, extra: '' }; }
  const h = yield* layers$(N, [[8, 0.5], [32, 0.5], [96, 0.7], [200, 0.6]], 5); return { map: yield* colorMap$(N, (x, y, i) => tone(0.5 + h[i] * 0.75)), normal: yield* normalMap$(N, h, 2.2), bump: 0.5, extra: '' };
}

/** Fondo stradale largo 18 metri e lungo 16, con le sue righe. */
export function* roadLook({ kind, c, line, joint, wide = 1, plain = false }) { // `plain`: da circuito, senza righe in mezzo e con la striscia di gomma sulla traiettoria
  const M = 1024, coarse = yield* layers$(M, [[4, 0.5], [16, 0.35]], 21), grit = seeded(9), [tar, worn] = c.map(rgb), H = kind === 'asfalto' ? null : new Float32Array(M * M), gap = joint ? rgb(joint) : [30, 30, 34]; let paint;
  const rut = (x) => { const u = x / M; if (plain) return 0; /* la traiettoria la disegna asfalto.js */ return Math.exp(-(((u - 0.29) / 0.09) ** 2)) + Math.exp(-(((u - 0.71) / 0.09) ** 2)); };
  if (kind === 'ghiaccio') paint = (x, y, i) => { const v = coarse[i]; H[i] = v * 0.6; return mix(tar, worn, CLIP(0.5 + v * 1.3)).map((q) => q * (0.97 + grit() * 0.05) * (1 + rut(x) * 0.05)); };
  else if (kind === 'assi') { const fib = yield* layers$(M, [[6, 0.4], [40, 0.4], [180, 0.4]], 71), r = seeded(17), own = Array.from({ length: 16 }, () => r()); paint = (x, y, i) => { const v = y % 64, row = y >> 6, e = Math.min(v, 64 - v), g = fib[(((y * 7) % M) * M) + (((x >> 4) + row * 97) % M)]; H[i] = CLIP(e / 4) + g * 0.25; const nail = (Math.abs(x - 90) < 5 || Math.abs(x - 934) < 5 || Math.abs(x - 512) < 5) && Math.abs(v - 32) < 5; return mix(tar, worn, CLIP(own[row] * 0.7 + 0.15 + g)).map((q) => q * (e < 2.5 ? 0.42 : nail ? 0.5 : 1) * (1 - rut(x) * 0.08)); }; }
  else if (kind === 'lastre' || kind === 'mosaico') {
    const big = kind === 'lastre', R = big ? 128 : 64, r = seeded(27), own = Array.from({ length: 1024 }, () => r()), n = yield* layers$(M, [[12, 0.6], [50, 0.4], [150, 0.3]], 81);
    paint = (x, y, i) => { const row = Math.floor(y / R), w = big ? 171 : 64, q = x + (big ? (row % 2) * 85 + 20 * Math.sin(row * 2.1) : 0) + (big ? n[i] * 16 : 0), yy = y + (big ? n[(i + 511) % n.length] * 14 : 0), rr = big ? Math.floor(yy / R) : row, u = ((q % w) + w) % w, v = ((yy % R) + R) % R, e = Math.min(u, w - u, v, R - v), k = own[(((rr + 8) % (M / R)) * 37 + (Math.floor(q / w) + 9) * 11) % 1024]; H[i] = CLIP((e - 2) / (big ? 9 : 4)) + n[i] * (big ? 0.35 : 0.05); return e < (big ? 6 : 3) ? gap : mix(tar, worn, CLIP(k * 0.8 + 0.1 + n[i] * (big ? 0.5 : 0.1))).map((z) => z * (1 - rut(x) * 0.06)); };
  } else paint = (x, y, i) => { const k = 1 - rut(x) * 0.2 + (grit() - 0.5) * 0.17; return mix(tar, worn, 0.45 + coarse[i]).map((v) => v * k); };
  const map = yield* colorMap$(M, paint), x = map.ctx, r = seeded(3);
  if (kind === 'asfalto' && !plain) { x.globalAlpha = 0.06; x.fillStyle = '#23252c'; for (const [a, b, w, h] of [[150, 120, 190, 130], [640, 610, 230, 90], [420, 850, 120, 110]]) x.fillRect(a, b, w, h); }
  if (kind === 'asfalto' || kind === 'ghiaccio') { const ice = kind === 'ghiaccio'; x.globalAlpha = ice ? 0.75 : 0.35; x.strokeStyle = ice ? '#f2fbff' : '#24262d'; x.lineWidth = ice ? 3 : 2.5; for (let i = 0; i < (ice ? 26 : plain ? 3 : 7); i++) { let a = r() * M, b = r() * M; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 6; k++) { a += (r() - 0.5) * (ice ? 120 : 70); b += r() * (ice ? 60 : 40); x.lineTo(a, b); } x.stroke(); } }
  // Sulle strade larghe le righe restano della stessa misura e le corsie diventano tre.
  const lw = Math.round(22 / wide), side = Math.round(26 / wide), mids = plain ? [] : wide > 1.4 ? [M / 3, (M * 2) / 3] : [M / 2], at = [side, M - side - lw, ...mids.map((v) => Math.round(v - lw / 2))];
  x.globalAlpha = 0.95; x.fillStyle = line; at.forEach((a, i) => (i < 2 ? x.fillRect(a, 0, lw, M) : x.fillRect(a, 130, lw, 420))); x.globalAlpha = 0.3; x.fillStyle = c[0]; for (let i = 0; i < 700; i++) { const a = at[i % at.length] + r() * lw; x.fillRect(a, r() * M, 2 + r() * 5, 2 + r() * 5); } x.globalAlpha = 1;
  if (H) return { map, normal: yield* normalMap$(M, H, kind === 'ghiaccio' ? 6 : 3), bump: { ghiaccio: 0.25, assi: 0.7, lastre: 0.9, mosaico: 0.7 }[kind] };
  const normal = yield* normalMap$(256, yield* layers$(256, [[64, 0.6], [120, 1]], 31), 1.5); normal.repeat.set(9, 8); return { map, normal, bump: 0.45 };
}

/** Quanto si è dentro (`I`) e quanto è profondo; poi colore e superficie. */
const SHORE = 'vec2 pu=(vW.xz-poolAt.xy)/poolAt.z+.5; float PP=texture2D(pool,pu).r, wob=(n2(vW.xz*.21)-.5)*.16+(n2(vW.xz*.7+uT*.12)-.5)*.05, S=PP+wob, I=smoothstep(-.012,.012,S), far2=smoothstep(170.,25.,distance(vW,cameraPosition));';
const RIPPLE = (k) => `if(I>0.){ vec2 q1=vW.xz*.42+uT*vec2(.35,.18),q2=vW.xz*1.1-uT*vec2(.22,.4); float w0=n2(q1)+.45*n2(q2); vec2 dw=vec2(n2(q1+vec2(.2,0.))+.45*n2(q2+vec2(.3,0.))-w0,n2(q1+vec2(0.,.2))+.45*n2(q2+vec2(0.,.3))-w0); vec3 wn=normalize((viewMatrix*vec4(normalize(vec3(-dw.x*${k}*far2,1.,-dw.y*${k}*far2)),0.)).xyz); normal=normalize(mix(normal,wn,I)); }`;
export const POOLS = {
  // Vicino a riva si vede il fondo, con i riflessi di luce che ci ballano sopra; al largo il colore pieno e i luccichii del sole.
  acqua: ({ c, foam = 0.5, glow = 0, petals, clear = 0.45, dance = 1.5 }) => ({
    color: `${SHORE} vec3 wc=mix(${three(c[0])},${three(c[1])},smoothstep(.05,1.1,PP)); float shoal=smoothstep(.75,0.,PP);
      if(I>0.){ wc=mix(wc,mix(diffuseColor.rgb,${three(c[0])},.45)*1.15,shoal*shoal*${clear.toFixed(2)});
        float close=smoothstep(75.,30.,distance(vW,cameraPosition)); if(close>0.){ vec2 cp=mod(vW.xz*1.15+vec2(n2(vW.xz*.3),n2(vW.xz*.3+9.))*.9,6.2832)-250.,ci=cp; float cc=1.; for(int j=0;j<3;j++){ float ct=uT*.55*(1.-3.5/float(j+1)); ci=cp+vec2(cos(ct-ci.x)+sin(ct+ci.y),sin(ct-ci.y)+cos(ct+ci.x)); cc+=1./length(vec2(cp.x*.005/sin(ci.x+ct),cp.y*.005/cos(ci.y+ct))); } cc=1.17-pow(cc/3.,1.4); wc+=(wc+.12)*min(1.6,pow(abs(cc),6.))*close*mix(.18,1.,shoal)*${dance.toFixed(2)}; } } diffuseColor.rgb*=mix(1.,.7,smoothstep(-.17,-.02,S)*(1.-I));
      float tide=.05+.035*sin(uT*.8+n2(vW.xz*.05)*9.), fo=smoothstep(.055,0.,abs(S-tide))*(.55+.6*n2(vW.xz*1.6))+smoothstep(.03,0.,abs(S-tide-.13))*step(.5,n2(vW.xz*.5+3.))*.6; float cap=smoothstep(.80,.86,n2(vW.xz*vec2(.10,.28)+uT*.09))*smoothstep(.35,.9,PP)*far2; wc=mix(wc,vec3(1.),clamp((fo+cap)*${foam.toFixed(2)},0.,1.));
      ${petals ? `vec2 pc=floor(vW.xz*1.7+vec2(uT*.03,0.)); float pt=step(.86,h2(pc))*smoothstep(.36,.26,length((fract(vW.xz*1.7+vec2(uT*.03,0.))-.5)*vec2(1.,1.6)))*far2; wc=mix(wc,${three(petals)},pt);` : ''}
      diffuseColor.rgb=mix(diffuseColor.rgb,wc,I); ${glow ? `totalEmissiveRadiance+=wc*I*${glow.toFixed(2)};` : ''}`,
    late: `roughnessFactor=mix(roughnessFactor,.08+(1.-far2)*.12,I); ${RIPPLE('1.5')}
      #if NUM_DIR_LIGHTS > 0
      if(I>0.){ vec3 gv=normalize(vW-cameraPosition),gn=normalize(vec3((n2(vW.xz*1.9+uT*vec2(.9,.5))-.5)*.5,1.,(n2(vW.xz*1.7-uT*vec2(.4,.8)+5.)-.5)*.5)); float gs=max(0.,dot(reflect(gv,gn),lSun)); totalEmissiveRadiance+=lGlow*I*(pow(gs,90.)*1.5+pow(gs,700.)*4.)*smoothstep(260.,60.,distance(vW,cameraPosition)); }
      #endif`,
  }),
  gelo: ({ c }) => ({
    color: `${SHORE} vec3 wc=mix(${three(c[0])},${three(c[1])},smoothstep(.05,.9,PP+.35*(n2(vW.xz*.12)-.5))); float k1=smoothstep(.035,.0,abs(n2(vW.xz*.11)-.5))+.6*smoothstep(.03,0.,abs(n2(vW.xz*.31+9.)-.5)); wc=mix(wc,vec3(.95,.99,1.),clamp(k1,0.,1.)*.75*far2+smoothstep(.12,0.,S)*.6); diffuseColor.rgb=mix(diffuseColor.rgb,wc,I);`,
    late: 'roughnessFactor=mix(roughnessFactor,.07,I); normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),I*.92));',
  }),
  lava: () => ({
    color: `${SHORE} float l1=n2(vW.xz*.13+vec2(uT*.05,uT*.02)),l2=n2(vW.xz*.42-vec2(uT*.04,0.)),cr=smoothstep(.40,.62,l1*.6+l2*.4+.08*sin(uT*.3+vW.x*.1)); vec3 hot=mix(vec3(3.2,.75,.08),vec3(.55,.05,.01),cr); hot+=vec3(1.8,.5,.05)*smoothstep(.12,0.,S); diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,.55,smoothstep(-.3,0.,S)),mix(vec3(.3,.06,.02),vec3(.05,.03,.035),cr),I); totalEmissiveRadiance+=hot*I+vec3(.75,.16,.02)*smoothstep(-.42,0.,S)*(1.-I)*.7;`,
    late: 'roughnessFactor=mix(roughnessFactor,.75,I);',
  }),
};

/** Forma di una particella, in funzione di `p` (da -1 a 1). */
const SHAPES = {
  fiocco: 'float a=smoothstep(1.,.25,length(p));', polvere: 'float a=smoothstep(1.,0.,length(p));', brace: 'float a=smoothstep(1.,.0,length(p)); a*=a;', lucciola: 'float a=smoothstep(1.,.0,length(p)); a*=a*(.35+.65*smoothstep(-.2,.7,sin(uT*2.2+k.y*50.)));',
  petalo: 'float g=uT*(1.+k.x*2.)+k.y*6.28; p=mat2(cos(g),sin(g),-sin(g),cos(g))*p; float a=smoothstep(1.,.8,length(p*vec2(1.7/(.35+.65*abs(sin(g*1.3))),1.1)));',
};
/** Particelle in una scatola che segue chi guarda: si muovono da sole nella scheda grafica. */
export function AIR({ kind, n, c, size, fall = 0, wind = [0, 0], flutter = 0, hot = 0, alpha = 1, low = false }, night) {
  const g = new THREE.BufferGeometry(), r = seeded(n + 5), B = [74, low ? 9 : 30, 74]; g.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, r), 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 2 }, r), 2)); const tones = c.map((q) => new THREE.Color(q).multiplyScalar(hot || (night ? 0.55 : 1)));
  g.setAttribute('tone', new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, i) => tones[i % tones.length].toArray()).flat(), 3));
  const u = { uT: CLOCK, eye: { value: new THREE.Vector3() }, px: { value: 600 } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: hot ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: u,
    vertexShader: `attribute vec2 own; attribute vec3 tone; varying vec2 k; varying vec3 t; varying float f; uniform float uT,px; uniform vec3 eye; const vec3 B=vec3(${B.map((v) => v.toFixed(1))});
      void main(){ k=own; t=tone; vec3 p=position*B+vec3(${wind[0].toFixed(2)},${(-fall).toFixed(2)},${wind[1].toFixed(2)})*uT*(.7+own.x*.6); p.x+=sin(uT*(.6+own.x)+own.y*50.)*${flutter.toFixed(2)}; p.z+=cos(uT*(.5+own.y)+own.x*50.)*${flutter.toFixed(2)}; ${low ? `p.y=.4+mod(p.y+sin(uT+own.x*30.)*.4,${B[1].toFixed(1)}); p.xz=mod(p.xz-eye.xz+B.xz*.5,B.xz)-B.xz*.5+eye.xz;` : 'vec3 e=eye+vec3(0.,6.,0.); p=mod(p-e+B*.5,B)-B*.5+e;'}
        vec4 q=viewMatrix*vec4(p,1.); f=smoothstep(37.,26.,length(p.xz-eye.xz))*smoothstep(1.2,3.5,-q.z)*step(.05,p.y); gl_Position=projectionMatrix*q; gl_PointSize=min(${size.toFixed(3)}*(.7+.6*own.y)*2.*px/max(.5,-q.z),px*.09); }`,
    fragmentShader: `varying vec2 k; varying vec3 t; varying float f; uniform float uT; void main(){ vec2 p=(gl_PointCoord-.5)*2.; ${SHAPES[kind]} a*=f*${alpha.toFixed(2)}; if(a<.01) discard; gl_FragColor=vec4(${hot ? 't*a' : 't'},a); }` });
  const mesh = new THREE.Points(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; return { mesh, look(p, px) { u.eye.value.copy(p); u.px.value = px; } };
}
