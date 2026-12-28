import { cantiere, acciaio } from './codex-comuni.js';

// Un solo campione lungo 64 metri per residui di gomma, striature e rappezzi.
// I mipmap attenuano il dettaglio radente in lontananza.
function residui(k) {
  const r = k.seeded(921);
  const t = k.face(1024, 2048, (x) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1024, 2048);
    for (let i = 0; i < 460; i++) {
      const u = 512 + (r() + r() - 1) * 295, v = r() * 2048, l = 16 + r() * 640;
      const g = x.createLinearGradient(0, v, 0, v + l);
      g.addColorStop(0, '#00000000'); g.addColorStop(0.5, '#00000023'); g.addColorStop(1, '#00000000');
      x.fillStyle = g; x.fillRect(u, v, 0.35 + r() * 4, l);
    }
    for (let i = 0; i < 12; i++) {
      const a = r() * 1024, b = r() * 1800;
      x.fillStyle = '#0606060a'; x.fillRect(a, b, 90 + r() * 180, r() * 280);
    }
    // Accumuli di gomma fuori traiettoria.
    for (let i = 0; i < 230; i++) {
      const u = 512 + (i % 2 ? 1 : -1) * (200 + r() * 286), v = r() * 2048;
      for (let j = 0; j < 47; j++) {
        const a = u + (r() - r()) * 50, b = v + (r() - r()) * 115;
        x.fillStyle = j % 3 ? '#242326ca' : '#38333684';
        x.fillRect(a, b, 0.5 + r() * 2.7, 0.5 + r() * 3);
      }
    }
  });
  t.colorSpace = k.THREE.NoColorSpace;
  t.wrapS = t.wrapT = k.THREE.RepeatWrapping;
  return t;
}

// Usiamo la superficie esistente, senza decalcomanie sospese o modifiche alle collisioni.
function usura(k, o) {
  const { curv, step } = k.track, n = curv.length;
  const curva = (d) => {
    let c = 0;
    for (let j = -6; j <= 6; j++) c += curv[(Math.round(d / step) + j + n) % n] * (7 - Math.abs(j));
    return Math.tanh(c * 1.25);
  };
  const m = o.material, uv = o.geometry.attributes.uv, metri = k.L / Math.round(k.L / 16);
  const dati = new Float32Array(4 * uv.count);
  for (let i = 0; i < uv.count; i++) {
    const d = uv.getY(i) * metri, avanti = curva(d + 42), qui = curva(d);
    dati[i * 4] = 0.5 + 0.27 * qui - 0.15 * avanti - 0.09 * curva(d - 35);
    dati[i * 4 + 1] = Math.max(0, Math.abs(avanti) - Math.abs(qui) * 0.6);
    dati[i * 4 + 2] = d;
    dati[i * 4 + 3] = qui;
  }
  o.geometry.setAttribute('solco', new k.THREE.BufferAttribute(dati, 4));
  const base = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'silverstone-pista';
  // La mappa resta di proprietà del materiale e viene liberata insieme al mondo.
  m.roughnessMap = residui(k);
  m.onBeforeCompile = (shader, renderer) => {
    base(shader, renderer);
    shader.uniforms.giro = { value: new k.THREE.Vector3(k.L, k.half, k.place.f) };
    shader.vertexShader = 'attribute vec4 solco; varying vec4 vSolco;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSolco=solco;');
    shader.fragmentShader = 'varying vec4 vSolco; uniform vec3 giro;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float distPista=distance(vW,cameraPosition);
      float vicino=1.-smoothstep(18.,95.,distPista);
      float d=vSolco.z, u=vMapUv.x;
      float dx=u-vSolco.x;
      float gomma=exp(-dx*dx*49.);
      float freno=abs(abs(dx+.015*sin(d*.12))-.042);
      float scia=1.-smoothstep(.004,.012,freno);
      float righe=n2(vec2(dx*290.,d*.12))-.5;
      float ghiaia=n2(vW.xz*26.)-.5;
      float residuo=texture2D(roughnessMap,vec2(.5+dx,vMapUv.y*.25)).r;
      float bordo=smoothstep(.15,.35,abs(dx));
      float deposito=mix(.75,1.35,abs(vSolco.w)*bordo);
      float solchi=exp(-abs(abs(dx)-.042)*87.)*(.25+.75*abs(vSolco.w));
      diffuseColor.rgb*=max(.15,1.13-.36*gomma-.22*solchi-.48*vSolco.y*scia+vicino*(ghiaia*.35+gomma*righe*.27));
      diffuseColor.rgb*=max(.12,1.-(1.-residuo)*deposito);
      // Piazzole sfalsate, riferimento giallo e linea di separazione della corsia box.
      float x=(u-.5)*2.*giro.y*giro.z;
      float z=d>giro.x*.8 ? d-giro.x : d;
      if(d>giro.x*.4 && d<giro.x*.7) z=d-giro.x*.56;
      float pos=-z-5.8-step(0.,x)*4.3;
      float lato=abs(x)-3.6;
      float fila=mod(pos+4.3,8.6)-4.3;
      float usato=.67+.25*ghiaia+.09*righe;
      float aa=clamp(distPista*.0014,.012,.22);
      float estremi=max(abs(lato)-1.4,abs(fila)-.08);
      float lati=max(abs(abs(lato)-1.34)-.067,abs(fila-.92)-.99);
      float griglia=(1.-smoothstep(-aa,aa,min(estremi,lati)))*step(-1.,pos)*step(pos,94.);
      float box=abs(x-9.15)-.075;
      float riga=(1.-smoothstep(-aa,aa,box))*step(-110.,z)*step(z,81.);
      float rif=max(abs(lato)-.68,abs(fila-1.6)-.065);
      float giallo=(1.-smoothstep(-aa,aa,rif))*step(-1.,pos)*step(pos,94.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.74,.66),max(griglia,riga)*usato);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.52,.045),giallo*usato);
    `).replace('#include <roughnessmap_fragment>', `
      float roughnessFactor=clamp(roughness+.04-.13*gomma+.08*(1.-residuo)+.07*ghiaia,.48,.94);
    `);
  };
}

// Maglia più fine e montanti zincati. Il materiale di serie è condiviso fra i circuiti.
function recinzione(k, m) {
  const rete = m.clone();
  rete.map = k.face(512, 512, (x) => {
    x.strokeStyle = '#66717a'; x.lineWidth = 1.65;
    x.beginPath();
    for (let i = -512; i < 512; i += 32) {
      x.moveTo(i, 0); x.lineTo(i + 512, 512);
      x.moveTo(i + 512, 0); x.lineTo(i, 512);
    }
    x.stroke();
    for (let j = 0; j < 512; j += 128) {
      x.fillStyle = '#394249'; x.fillRect(0, j, 512, 4);
      x.fillStyle = '#abb3b7'; x.fillRect(0, j, 512, 1);
    }
    x.fillStyle = '#30393d'; x.fillRect(0, 0, 13, 512);
    x.fillStyle = '#879198'; x.fillRect(1, 0, 5, 512);
  });
  rete.map.wrapS = rete.map.wrapT = k.THREE.RepeatWrapping;
  rete.alphaTest = 0.085;
  rete.depthWrite = false;
  return rete;
}

function superfici(k) {
  let rete, cordoli;
  for (const o of k.group.children) {
    const m = o.material;
    if (!m) continue;
    if (m.customProgramCacheKey() === 'strada-asfalto-0') usura(k, o);
    if (m.transparent && m.alphaTest === 0.32 && m.map?.image.width === 256) {
      rete ??= recinzione(k, m);
      o.material = rete;
    }
    if (m.map?.image.width === 128 && m.roughness === 0.6 && !cordoli) {
      cordoli = m;
      const r = k.seeded(416);
      const vernice = k.face(512, 512, (x) => {
        k.W.curb.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * 256, 512, 256); });
        for (let j = 0; j < 4800; j++) {
          const u = r() ** 2 * 512;
          x.fillStyle = r() < 0.84 ? '#16141030' : '#beb9af43';
          x.fillRect(u, r() * 512, 0.7 + r() * 3, 0.8 + r() * 22);
        }
        for (let j = 0; j < 512; j += 64) {
          x.fillStyle = '#18181468'; x.fillRect(0, j, 512, 2);
          x.fillStyle = '#faf4db58'; x.fillRect(0, j + 2, 512, 3);
        }
      });
      vernice.wrapT = k.THREE.RepeatWrapping;
      m.map = vernice;
    }
  }
}

// Sagome con rami biforcati e gruppi di foglie, illuminate dalla sommità.
function chioma(k, tipo) {
  const T = k.THREE, r = k.seeded(798 + tipo * 317);
  const map = k.face(512, 512, (x) => {
    const alto = tipo === 2, siepe = tipo === 3, centro = siepe ? 300 : alto ? 218 : 208;
    const colori = ['#182119', '#222f1b', '#304322', '#455725', '#576c2e', '#71863d', '#93a74f', '#b6be68'];
    const rami = [];
    function ramo(a, b, u, v, w) {
      x.strokeStyle = w > 6 ? '#483d31' : '#2c2d20'; x.lineWidth = w;
      x.beginPath(); x.moveTo(a, b); x.lineTo(u, v); x.stroke();
    }
    ramo(256, 512, 253, centro, 15);
    ramo(262, 512, 258, centro, 3);
    for (let i = 0; i < 38; i++) {
      const t = i * 2.4, d = Math.sqrt((i + r()) / 38);
      const Y = centro + Math.cos(t) * d * (alto ? 170 : 126);
      const X = 252 + Math.sin(t) * d * (alto ? 133 : 169) + r() * 12;
      const a = 254 + (X - 254) * 0.39, b = Y * 0.59 + centro * 0.41 + 49;
      ramo(254, centro + 135 + r() * 47, a, b, 3 + r() * 4);
      ramo(a, b, X, Y, 2.8);
      for (let j = 0; j < 5; j++) {
        const u = X + (r() - 0.5) * 76, v = Y + (r() - 0.5) * 68;
        ramo(X, Y, u, v, 1.5);
        rami.push([u, v, 15 + r() * 28, r() * 2]);
      }
    }
    // I ciuffi in basso coprono quelli più lontani, con luce sulle foglie esterne.
    rami.sort((a, b) => a[1] - b[1]);
    for (const [a, b, raggio, tono] of rami) {
      for (let j = 0; j < 210; j++) {
        const angolo = r() * 6.283, d = Math.sqrt(r()), dx = Math.cos(angolo) * d, dy = Math.sin(angolo) * d;
        const luce = tono + (centro - b) / 95 - 2 * dy + 0.6 * dx + r() * 2.4;
        x.fillStyle = colori[Math.max(0, Math.min(7, Math.floor(luce)))];
        const w = 1.5 + r() * (j < 95 ? 9 : 3.5);
        x.fillRect(a + dx * raggio, b + dy * raggio, w, w * (0.45 + r() * 0.6));
      }
    }
  });
  return new T.MeshBasicMaterial({ map, color: ['#f5f4e3', '#d2dcd4', '#dfe9ff', '#f7e9bc'][tipo], alphaTest: 0.42, side: T.DoubleSide });
}

// Bordure dei campi dietro l'ex aeroporto. Si lasciano libere le visuali
// dal rettilineo Hangar verso Stowe e sulle vie di fuga di Becketts.
const SIEPI = [
  [-781, 88, -974, -27], [-880, 7, -975, -162],
  [-645, 152, -960, -38], [-960, -38, -989, -254], [-987, -254, -775, -395],
  [-715, 85, -882, -27], [-707, 178, -485, 270], [-541, 260, -165, 312],
  [-613, -474, -392, -405], [-490, -365, -359, -382],
];

// Padiglioni provvisori a cuspide e file di camper dei tifosi.
function campeggi(k, sito, vetri, bandiera) {
  const r = k.seeded(326), f = k.place.f;
  const tetto = new k.THREE.ConeGeometry(6.5, 3.4, 4).rotateY(Math.PI / 4);
  const tela = k.std('#e6e5df'), ruota = new k.THREE.CylinderGeometry(0.47, 0.47, 2.85, 7).rotateX(Math.PI / 2);
  const gomma = k.std('#1a2024');
  for (const [x, z, a, n] of [
    [-868, -64, 0.97, 6], [-751, 16, 0.96, 4], [-592, -404, -0.08, 4],
    [-320, 246, 0.28, 4], [-198, -304, 0.27, 4], [62, 18, 1.57, 4],
  ]) {
    for (let j = 0; j < n; j++) {
      const t = 10.1 * (j - n / 2);
      const s = sito(x + t * Math.sin(a), z + t * Math.cos(a), 4.9, true);
      if (!s) continue;
      s.g.rotation.y = a * f;
      s.box('#dfddd6', 0, 0.66, 0, 8.6, 5, 8.6);
      for (const d of [-1, 1]) s.box(vetri, d * 4.32, 1.83, 0, 0.12, 1.95, 7.9);
      s.box('#29394e', 0, 3.15, 0, 9.1, 0.49, 9.1);
      s.g.add(k.put(tetto, tela, 0, 5.08, 0));
      for (const d of [-1, 1]) s.box(vetri, 0, 1.83, d * 4.32, 5.7, 1.95, 0.12);
      if (j === 0) bandiera(s, 0, 6.7, 0, 5);
    }
  }
  for (const [x, z, a] of [[-860, -24, 1], [-335, 263, 0.3], [-631, -443, 1.51], [-222, -325, 0.27]]) {
    for (let j = 0; j < 11; j++) {
      if (r() < 0.16) continue;
      const d = (j - 5) * 9.8;
      const s = sito(x + d * Math.sin(a), z + d * Math.cos(a), 4.6, true);
      if (!s) continue;
      s.g.rotation.y = (a + (r() - 0.5) * 0.74 + (j % 2 ? Math.PI : 0)) * f;
      s.g.scale.multiplyScalar(0.76 + 0.31 * r());
      const b = s.box, c = r() < 0.3 ? '#a9b5b9' : '#e5e3d8';
      b('#353c41', 0, 0.44, 0, 6.45, 0.55, 2.54);
      for (const u of [-2.1, 2.1]) s.g.add(k.put(ruota, gomma, u, 0.34, 0));
      b(c, 0, 1.94, 0, 6.7, 2.7, 2.76);
      b('#c8c9c5', 0, 3.38, 0, 1.4, 0.28, 1.5);
      b('#293341', 3.38, 2, 0, 0.1, 1.17, 2.53);
      for (const u of [-2, 0, 2.45]) b('#293441', u, 2.15, 0, 1.15, 0.93, 2.82);
      b(['#46638a', '#8e3f31', '#525f56'][j % 3], 0, 1.19, 0, 6.76, 0.22, 2.8);
      if (j % 3) b(c, 3.55, 1.1, 0, 1.1, 1.14, 2.69);
      if (j % 2) b(c, 2.63, 3.25, 0, 2.45, 0.81, 2.79);
    }
  }
}

// La vegetazione segue i boschi e le siepi della mappa. Restano aperti i prati interni.
function* filari(k, sito, alberi) {
  const T = k.THREE, r = k.seeded(132), piano = new T.PlaneGeometry();
  const foglie = [], f = k.place.f;
  for (let tipo = 0; tipo < 4; tipo++) { foglie.push(chioma(k, tipo)); yield; }
  const fabbricati = k.place.buildings.map((b) => ({ x: b.x, z: b.z, r: Math.sqrt(b.area) * 0.65 }));
  function albero(x, z, tipo, h) {
    const w = tipo === 3 ? h * 2.3 : tipo === 2 ? h * 0.52 : h * (0.76 + r() * 0.3);
    if (fabbricati.some((b) => (x * f - b.x) ** 2 + (z - b.z) ** 2 < (b.r + 2) ** 2)) return;
    const s = sito(x, z, w / 2, true);
    if (!s) return;
    const ang = r() * Math.PI;
    alberi.push([s.g.position.x, z, w, h]);
    for (const a of [ang, ang + Math.PI / 2]) {
      const m = k.put(piano, foglie[tipo], 0, h * (tipo === 3 ? 0.36 : 0.41), 0);
      m.scale.set(w, h, 1); m.rotation.y = a; s.g.add(m);
    }
  }
  for (const p of k.place.trees) albero(p.x * f, p.z, r() < 0.3 ? 2 : 1, 10 + r() * 8);
  const [ox, oz, passo] = k.place.raw.griglia;
  for (let j = 0; j < k.place.n; j += 2) for (let i = 0; i < k.place.n; i += 2) {
    const x = ox + (i + r()) * passo, z = oz + (j + r()) * passo;
    const c = k.place.kind(x * f, z);
    if (c === 'f' && k.D(x * f, z) < 280) albero(x, z, r() < 0.24 ? 2 : j % 4 === 0 ? 1 : 0, 13 + r() * 12);
  }
  for (let j = 0; j < 215; j++) {
    if (j % 40 === 0) yield;
    const d = k.L * r(), lato = r() < 0.5 ? -1 : 1, offset = 37 + r() * 85;
    for (let i = 0; i < 12; i++) {
      const p = k.track.at(d + i * 6, lato * (offset + r() * 19) * f);
      const zona = k.place.kind(p.x, p.z);
      if (zona !== 'f' && zona !== 'g' && zona !== 's' && zona !== 'o') continue;
      const bassa = zona === 's' || i % 4 === 0;
      albero(p.x * f, p.z, bassa ? 3 : j % 3, bassa ? 3 + r() * 2.5 : 10 + r() * 10);
    }
  }
  for (const [x, z, u, v] of SIEPI) {
    const n = Math.ceil(Math.hypot(u - x, v - z) / 6);
    for (let i = 0; i < n; i++) {
      const t = i / n, a = x + (u - x) * t, b = z + (v - z) * t;
      albero(a, b + r() * 2, 3, 2.1 + r() * 2.2);
      if (r() < 0.62) albero(a + r() * 17 - 9, b + 8 + r() * 14, i % 3, 7 + r() * 14);
    }
    yield;
  }
}

// Piazzale lungo il Wing sul terreno esistente, nello stesso riferimento dei garage.
const WING = [-557, -260], ANGOLO = 0.825;
const piazzale = `
  #include <roughnessmap_fragment>
  vec2 rel=vW.xz-origineBox;
  vec2 boxPit=vec2(dot(rel,assiBox.xy),dot(rel,assiBox.zw));
  float cemento=0.;
  float filtro=clamp(fwidth(boxPit.x),.018,.32);
  if(abs(boxPit.y+9.)<109. && abs(boxPit.x-18.)<8.) {
    cemento=1.-smoothstep(24.8,25.25,boxPit.x);
    float giunto=abs(mod(boxPit.y+3.,6.)-3.);
    float righe=min(abs(boxPit.x-20.),max(giunto,boxPit.x-19.));
    float vernice=1.-smoothstep(.07-filtro,.07+filtro,righe);
    float gomma=smoothstep(.03,.55,abs(abs(boxPit.x-22.57)-.84));
    float grana=.77+.28*n2(vW.xz*4.)+.18*n2(vW.xz*.87);
    vec3 platea=vec3(.135,.138,.14)*grana*(.68+.32*gomma);
    platea=mix(platea,vec3(.74,.7,.62),vernice);
    platea=mix(platea,vec3(.88,.52,.06),1.-smoothstep(.08-filtro,.08+filtro,abs(boxPit.x-19.64)));
    diffuseColor.rgb=mix(diffuseColor.rgb,platea,cemento);
    roughnessFactor=mix(roughnessFactor,.77,cemento);
  }
`;

// Occlusione diffusa sotto le chiome e gli edifici, anche oltre il raggio delle ombre dinamiche.
function ombre(k, alberi) {
  const lato = 1280, T = k.THREE;
  const luce = k.face(1024, 1024, (x) => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1024, 1024);
    x.translate(512, 512); x.scale(1024 / lato, -1024 / lato);
    x.translate(-k.cx, -k.cz);
    function ombra(a, b, r) {
      const sfuma = x.createRadialGradient(a, b, 0, a, b, r);
      sfuma.addColorStop(0, '#0000009c'); sfuma.addColorStop(0.5, '#00000068'); sfuma.addColorStop(1, '#00000000');
      x.fillStyle = sfuma; x.fillRect(a - r, b - r, 2 * r, 2 * r);
    }
    for (const p of k.taken) {
      ombra(p.x, p.z, p.r * 1.4);
      if (p.r > 4 && p.r < 5) ombra(p.x, p.z, p.r * 0.96);
    }
    // Le ombre dinamiche coprono solo la zona attorno alla telecamera.
    const [sx, sy, sz] = k.W.sun;
    for (const [a, b, w, h] of alberi) {
      ombra(a - 0.34 * h * sx / sy, b - 0.34 * h * sz / sy, w * 0.54);
      ombra(a - 0.58 * h * sx / sy, b - 0.58 * h * sz / sy, w * 0.67);
    }
    for (const p of k.place.buildings) ombra(p.x, p.z, Math.min(42, Math.sqrt(p.area)));
  });
  luce.colorSpace = T.NoColorSpace;
  const origineBox = new T.Vector2(...k.spot(...WING)), a = Math.cos(ANGOLO), b = Math.sin(ANGOLO);
  const assiBox = new T.Vector4(a * k.place.f, -b, b * k.place.f, a);
  const origin = new T.Vector3(k.cx, k.cz, lato), materiali = new Set();
  for (const o of k.group.children) {
    const m = o.material, key = m?.customProgramCacheKey?.();
    if (key !== 'campo-silverstone-false' && key !== 'bordo-silverstone') continue;
    if (materiali.has(m)) continue;
    materiali.add(m);
    const base = m.onBeforeCompile;
    m.aoMap = luce; m.customProgramCacheKey = () => key + '-ombre';
    m.onBeforeCompile = (shader, renderer) => {
      base(shader, renderer);
      shader.uniforms.campo = { value: origin };
      shader.uniforms.origineBox = { value: origineBox };
      shader.uniforms.assiBox = { value: assiBox };
      shader.fragmentShader = 'uniform vec3 campo; uniform vec2 origineBox; uniform vec4 assiBox;\n' + shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', piazzale)
        .replace('#include <aomap_fragment>', `
        vec2 stCampo=(vW.xz-campo.xy)/campo.z+.5;
        float ombra=texture2D(aoMap,stCampo).r;
        float taglio=n2(vW.xz*1.9)+.65*n2(vW.xz*10.);
        float lucePrato=(1.+.26*(taglio-.825))*mix(.95,1.05,smoothstep(.35,.65,fract(vW.x*.035+vW.z*.08)));
        float fattore=mix(lucePrato*mix(.22,1.,ombra),.68+.32*ombra,cemento);
        reflectedLight.indirectDiffuse*=fattore;
        reflectedLight.directDiffuse*=fattore;
      `);
    };
  }
}

// Pannelli sulle ringhiere e teli di stoffa drappeggiati lungo le gradinate.
function teli(k) {
  const map = k.face(512, 256, (x) => {
    x.fillStyle = '#172d56'; x.fillRect(0, 0, 512, 256);
    function croce(c, w, diagonale) {
      x.strokeStyle = c; x.lineWidth = w; x.beginPath();
      if (diagonale) {
        x.moveTo(0, 0); x.lineTo(512, 256); x.moveTo(0, 256); x.lineTo(512, 0);
      } else {
        x.moveTo(256, 0); x.lineTo(256, 256); x.moveTo(0, 128); x.lineTo(512, 128);
      }
      x.stroke();
    }
    croce('#f5f2e7', 49, true); croce('#bb2938', 17, true);
    croce('#f5f2e7', 78, false); croce('#bb2938', 46, false);
    for (let i = 0; i < 512; i++) {
      x.fillStyle = 'rgba(0,0,0,' + (0.18 + 0.1 * Math.sin(i / 11) + 0.07 * Math.cos(i / 4)) + ')';
      x.fillRect(i, 0, 1, 256);
    }
  });
  return k.std('#ffffff', { map, roughness: 1 });
}

// Padiglione su Woodcote, con terrazza affacciata sul cambio di direzione.
function padiglione(sito, vetri) {
  const s = sito(-47, -136, 12);
  if (!s) return;
  s.libera();
  s.g.rotation.y = 0.44 * s.g.scale.x;
  const b = s.box;
  b('#b8b8b0', -1, 1.3, 0, 10, 7, 16);
  b(vetri, 0, 6, 0, 12, 4, 16);
  for (const h of [4, 8.3]) b('#e5e3d9', 1, h, 0, 15, 0.54, 18);
  for (const z of [-8, -4, 0, 4, 8]) b('#e9e9df', 7.5, 3.2, z, 0.35, 10, 0.35);
  for (const h of [4.5, 5, 5.4]) b('#39414b', 8, h, 0, 0.11, 0.12, 17);
  for (const d of [-1, 1]) b('#3b4954', 1, 9.6, d * 4.5, 15.5, 0.44, 9.5).rotation.x = d * 0.25;
}

// Sagome misurate sulla mappa. L'asse Z locale guarda la pista.
// Club segue l'arco della curva con tre settori, Stowe e Vale restano scoperti.
const SETTORI = [
  [-916, -117, 2.26, 43], [-935, -175, 1.41, 40], [-918, -215, 0.94, 40],
  [-795, -319, 0.69, 70], [-727, -385, 0.76, 20],
  [-696, -407, 0.55, 30, true], [-667, -417, 0.15, 29, true], [-638, -418, -0.17, 28, true],
];

function spettatori(k) {
  const r = k.seeded(2004);
  const map = k.face(1024, 512, (ctx) => {
    const rect = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const colori = ['#d3d5d4', '#742b2a', '#22293b', '#aabac7', '#d2ad79', '#434853', '#e67422', '#2f4159'];
    rect('#3d4c5a', 0, 0, 1024, 512);
    for (let j = 0; j < 16; j++) {
      const y = j * 32;
      rect('#182735', 0, y + 24, 1024, 8);
      for (let i = 0; i < 40; i++) {
        const x = i * 25.6 + r() * 4;
        rect('#637180', x, y + 9, 21, 17);
        if (r() < 0.08) continue;
        const v = y + r() * 6;
        rect('#19212b', x, v + 12, 21, 19);
        rect(colori[Math.floor(r() * colori.length)], x + 1, v + 9, 19, 16);
        rect(r() < 0.5 ? '#e4bb9b' : '#ae7d5d', x + 6, v, 9, 11);
        rect(r() < 0.8 ? '#382f2a' : '#efeeec', x + 5, v - 1, 11, 5);
      }
    }
  });
  return k.std('#ffffff', { map, roughness: 0.9 });
}

// Tessuto ancorato al pennone. Fase e ampiezza dipendono dalla posizione lungo il telo.
function pennoni(k) {
  const T = k.THREE, tela = new T.PlaneGeometry(3.9, 2, 10, 3).translate(1.95, 0, 0);
  const tessuto = teli(k);
  tessuto.side = T.DoubleSide;
  tessuto.userData.shadeless = true;
  const telo = k.hook(tessuto, {
    key: 'silverstone-vento',
    move: `
      float fase=10.*uv.x-4.1*uT+position.z*.28+uv.y*.8;
      transformed.z+=uv.x*(.27*sin(fase)+.09*sin(fase*1.6));
      transformed.y+=uv.x*(.13*cos(fase)-.22);
    `,
  });
  return (s, x, y, z, h) => {
    s.box('#818c94', x, y + h / 2, z, 0.13, h, 0.13);
    const m = k.put(tela, telo, x, y + h - 1.2, z);
    m.rotation.y = -s.g.rotation.y * k.place.f - 0.26;
    s.g.add(m);
  };
}

function spalti(k, sito, bandiera, drappo) {
  const pubblico = spettatori(k);
  const posti = new k.THREE.PlaneGeometry();
  for (const [x, z, a, larghezza, coperta] of SETTORI) {
    const s = sito(x, z, 13);
    if (!s) continue;
    s.libera(); s.g.rotation.y = a * k.place.f;
    const b = s.box, n = Math.round(larghezza / 15), passo = larghezza / n;
    b('#344251', 0, 1.2, 0, larghezza, 3.8, 11);
    b('#4f555c', 0, 5.7, 0, larghezza, 0.84, 15).rotation.x = 0.64;
    b('#1c2a3d', 0, 2.2, 6, larghezza, 2.45, 0.7);
    b('#d5dadd', 0, 3.42, 6, larghezza, 0.13, 0.8);
    b('#aeb5b6', 0, 11.46, -5.95, larghezza, 0.12, 0.15);
    for (const lato of [-1, 1]) {
      const bordo = lato * larghezza / 2;
      b('#aab7c1', bordo, 8.22, 0, 0.11, 0.15, 15).rotation.x = 0.64;
      for (let j = -5; j <= 5; j += 2) b('#939da6', bordo, 7.3 - 0.745 * j, j, 0.09, 1.98, 0.1);
    }
    for (let i = 0; i <= n; i++) {
      const u = i * passo - larghezza / 2;
      if (i < n) {
        const p = k.put(posti, pubblico, u + passo / 2, 6.8, 0);
        p.scale.set(passo - 1, 14.9, 1); p.rotation.x = 0.64 - Math.PI / 2;
        s.g.add(p);
        if (i % 3 !== 2) b(drappo, u + passo * (i % 2 ? 0.36 : 0.71), 2.45, 6.4, 3.4, 1.7, 0.1);
      }
      b('#c4c6c6', u, 6.2, 0, 0.93, 0.28, 15).rotation.x = 0.64;
      b('#76818b', u, 4.1, -6.1, 0.46, 15, 0.53);
      b('#586472', u, 3.9, -1.6, 0.32, 0.3, 11.5).rotation.x = 0.85;
      if (!coperta) continue;
      b('#566575', u, 13.2, -6.1, 0.47, 6.8, 0.55);
      b('#343c43', u, 15.1, 0, 0.33, 0.38, 13.2).rotation.x = -0.24;
    }
    if (coperta) {
      b('#c6cdd2', 0, 16.7, 0, larghezza, 0.62, 16).rotation.x = -0.12;
      b('#192b40', 0, 17.45, 7.8, larghezza, 0.96, 0.47);
    }
    bandiera(s, -larghezza / 2 + passo, coperta ? 16.1 : 10.1, -6.1, 5.9);
  }
}

// Individua il lato esterno delle tribune già collocate lungo il tracciato.
function tribune(k, sito, bandiera) {
  const { x, z, N } = k.track;
  let settore = 0;
  for (const p of k.taken.filter((q) => q.r === 17)) {
    let vicino = Infinity, angolo = 0;
    for (let j = 0; j < N; j++) {
      const dx = p.x - x[j], dz = p.z - z[j], d = dx * dx + dz * dz;
      if (d < vicino) { vicino = d; angolo = Math.atan2(-dz, dx * k.place.f); }
    }
    const s = sito(p.x * k.place.f, p.z, 3);
    if (!s) continue;
    s.g.rotation.y = angolo * k.place.f;
    const b = s.box;
    // Rivestimento grigio e parapetti lungo i due lati delle scale.
    for (const lato of [-1, 1]) {
      const v = lato * 18.6;
      b('#344351', 2, 4.5, v, 9.6, 2, 0.22).rotation.z = 0.62;
      b('#aeb5b6', 1, 7.6, v, 13, 0.1, 0.11).rotation.z = 0.62;
      for (let j = 0; j < 5; j++) b('#626972', j * 2 - 3, 4 + j * 1.43, v, 0.14, 2.25, 0.14);
    }
    b('#253543', -5.7, 1.38, 0, 0.36, 1.18, 35);
    b('#abb3ba', -5.7, 2.1, 0, 0.28, 0.18, 35);
    if (settore % 3 !== 2) {
      const v = (settore * 7) % 25 - 12;
      b(bandiera, -5.98, 1.39, v, 0.14, 1.47, 2.94);
    }
    settore++;
    // Schermo frangivento, fascia di bordo e staffe dei proiettori.
    b('#343c43', -8.2, 13.45, 0, 0.45, 1.45, 36.9);
    for (let i = -16; i <= 16; i += 4) {
      b('#8c959b', -8.5, 13.6, i, 0.26, 1.55, 0.15);
      b('#262d31', -8.8, 13.1, i, 0.68, 0.34, 1.8);
      b('#c8c9bc', -9.13, 13.06, i, 0.06, 0.18, 1.62);
    }
    for (const a of [-18.4, 18.4]) {
      b('#4f5557', -0.55, 13.72, a, 17.1, 1.62, 0.32);
      b('#b5bdbe', -0.55, 14.56, a, 17.1, 0.28, 0.42);
    }
    b('#303943', -9, 14.6, 0, 0.6, 1.05, 37);
    b('#d5dad8', -9.35, 15, 0, 0.2, 0.18, 37);
    b('#62686b', -0.5, 14.9, 0, 17.5, 0.32, 37).rotation.z = -0.045;
    for (let i = 0; i < 7; i++) b('#333a3e', i * 2.5 - 8, 14.5 - i * 0.11, 0, 0.16, 0.25, 37);
    for (const a of [-17, -6, 6, 17]) {
      const pos = [p.x + 7 * Math.cos(angolo) * k.place.f + a * Math.sin(angolo) * k.place.f, p.z - 7 * Math.sin(angolo) + a * Math.cos(angolo)];
      if (k.D(...pos) < k.wall + 3) continue;
      b('#475159', 7, 5, a, 0.54, 19, 0.58);
      b('#42484c', 0, 11.5, a, 14.86, 0.3, 0.32).rotation.z = -0.343;
      for (let j = 0; j < 5; j++) {
        const h = (u) => 11.6 + u * 0.44;
        const y0 = j % 2 ? 14 : h(j), y1 = j % 2 ? h(j + 1) : 14;
        b('#8d9597', 4.75 - j * 2.5, (y0 + y1) / 2, a, Math.hypot(2.5, y1 - y0), 0.15, 0.15).rotation.z = Math.atan((y0 - y1) / 2.5);
      }
    }
  }
}

// Velature in quota. La trama si prepara una volta, anche con più telecamere.
function velature(k) {
  const T = k.THREE, r = k.seeded(740), N = 1024;
  const map = k.face(N, N, (ctx) => {
    const f = new Float32Array(N * N);
    for (let n = 8; n <= 512; n *= 2) {
      const campo = Float32Array.from({ length: n * n }, () => r() - 0.5);
      const peso = Math.pow(8 / n, 0.65);
      for (let y = 0; y < N; y++) {
        const v = y * n / N, a = Math.floor(v), b = (a + 1) % n, t = v - a;
        for (let x = 0; x < N; x++) {
          const u = x * n / N, i = Math.floor(u), j = (i + 1) % n, s = u - i;
          f[y * N + x] += peso * ((1 - t) * (campo[a * n + i] * (1 - s) + campo[a * n + j] * s) +
            t * (campo[b * n + i] * (1 - s) + campo[b * n + j] * s));
        }
      }
    }
    const img = ctx.createImageData(N, N);
    for (let i = 0; i < f.length; i++) {
      const v = 221 + (f[i] - f[(i + 13 * N) % f.length]) * 119;
      img.data.set([v, v + 3, v + 8, (f[i] + 0.11) * 467], i * 4);
    }
    ctx.putImageData(img, 0, 0);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const vento = { value: 0 };
  k.beats.push((t) => { vento.value = t; });
  const mat = new T.MeshBasicMaterial({ map, side: T.BackSide, transparent: true, depthWrite: false, fog: false });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = viewMatrix * vec4(cameraPosition + transformed, 1.);
      gl_Position = projectionMatrix * mvPosition;`);
    s.uniforms.vento = vento;
    s.fragmentShader = 'uniform float vento;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 uvCielo=vMapUv+vec2(cameraPosition.x,-cameraPosition.z)/1460.-vento*vec2(.00067,-.00015);
      vec4 alta=texture2D(map,uvCielo*.73);
      vec4 bassa=texture2D(map,uvCielo*1.52+vec2(.13-vento*.00053,.47));
      float banco=smoothstep(.35,.91,bassa.a*.72+alta.a*.43);
      diffuseColor.rgb=mix(alta.rgb,bassa.rgb,banco);
      diffuseColor.a=(.36*alta.a+.61*banco)*(1.-smoothstep(.28,.49,length(vMapUv-.5)));`);
  };
  const cielo = new T.Mesh(new T.PlaneGeometry(1460, 1460).rotateX(-Math.PI / 2).translate(0, 112, 0), mat);
  cielo.frustumCulled = false; cielo.renderOrder = -10;
  k.group.add(cielo);
}

// Vetrate continue con spandrel, telai, luci dei locali e ombra dei solai.
function facciata(k) {
  const r = k.seeded(719);
  const map = k.face(1024, 256, (x) => {
    const rett = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
    const g = x.createLinearGradient(0, 0, 0, 256);
    for (const [t, c] of [[0, '#18232a'], [0.2, '#4e6673'], [0.55, '#96afba'], [0.58, '#485961'], [0.73, '#253138'], [1, '#14212a']]) g.addColorStop(t, c);
    rett(g, 0, 0, 1024, 256);
    for (let a = 0; a < 1024; a += 64) {
      rett('rgba(10,18,24,' + r() * 0.52 + ')', a, 0, 64, 256);
      if (r() < 0.3) rett('#cdc6ae80', a, 8, 63, 28 + r() * 90);
      rett('#d5e0dc', a + 8, 39, 43, 2);
      rett('#18252d', a, 0, 4, 256); rett('#93a1a7', a, 0, 1, 256);
    }
    for (const y of [8, 63, 184, 245]) rett('#182127', 0, y, 1024, 5);
  });
  // Il cielo scorre sui vetri col punto di vista. Gli infissi restano opachi.
  return k.hook(k.std('#ffffff', { map, roughness: 0.26, metalness: 0.14 }), {
    key: 'silverstone-vetri',
    late: `
      vec3 vista=normalize(vW-cameraPosition);
      vec3 nMondo=inverseTransformDirection(normal,viewMatrix);
      vec3 riflesso=reflect(vista,nMondo);
      float angolo=pow(1.-clamp(-dot(vista,nMondo),0.,1.),3.);
      float cielo=smoothstep(.025,.25,riflesso.y+.09*(n2(riflesso.xz*22.)-.5));
      float vetro=smoothstep(.015,.102,diffuseColor.b);
      totalEmissiveRadiance+=vec3(.21,.32,.44)*(.23+.77*angolo)*(.18+.82*cielo)*vetro;
    `,
  });
}

// Postazioni di servizio all'esterno delle curve, con pannelli arancioni e feritoie.
function postazioni(k, sito, vetri) {
  const f = k.place.f;
  for (const [a, b, lato] of k.runs) {
    const p = k.track.at(a + (b - a) * 0.78, -lato * (k.wall + 8.5));
    const s = sito(p.x * f, p.z, 3.8, true);
    if (!s) continue;
    s.g.rotation.y = p.h + (lato * f < 0 ? 0 : Math.PI);
    s.box('#495150', 0, 0, 0, 3.8, 3.5, 5.4);
    s.box(vetri, 0, 2.45, 0, 3.6, 1.5, 5.2);
    s.box('#dddfd9', -0.3, 3.34, 0, 4.8, 0.26, 5.8);
    for (const z of [-2.5, 0, 2.5]) s.box('#e0e0d9', -1.88, 2.45, z, 0.17, 1.65, 0.18);
    for (const z of [-2.1, 2.1]) s.box('#eb6328', -1.94, 1.12, z, 0.15, 1.12, 0.8);
    s.box('#272e2f', 1, 4.3, 2.3, 0.09, 2.5, 0.09);
  }
}

// Il giro del gioco parte dai vecchi box fra Woodcote e Copse.
function nazionale(fila, vetri, bandiera) {
  fila(-36, -84, 10, 18, (s, i) => {
    const b = s.box;
    b('#565e62', -2, 3, 0, 14, 16, 18);
    b(vetri, 4, 11.6, 0, 19, 3.2, 18);
    b('#303b42', 5, 10, 0, 21, 0.7, 18);
    b('#d5d8d6', 5, 13.4, 0, 22, 0.45, 18);
    b('#868f92', 15.8, 13, 0, 0.32, 0.75, 18);
    if (i === 0 || i === 9) {
      const bordo = i === 0 ? -9.1 : 9.1;
      b(vetri, 3, 7.8, bordo, 18, 3.4, 0.32);
      b('#38464c', 3, 5.9, bordo, 18, 0.42, 0.5);
      for (let x = -6; x <= 12; x += 3) b('#aeb5b6', x, 8, bordo, 0.22, 4, 0.5);
    }
    for (let z = -8; z < 9; z += 4) {
      b('#c0c6c7', 14, 11.7, z, 0.22, 3.3, 0.2);
      b('#30393e', 14.8, 10.65, z, 0.09, 1.15, 0.09);
    }
    b('#b5bdc1', 14.8, 11.22, 0, 0.13, 0.11, 18);
    if (i % 2 === 0) bandiera(s, 11, 13.5, 0, 6.6);
    if (i !== 5) return;
    b('#e1e3df', -1, 15, 0, 13, 3, 12);
    b(vetri, 1, 17.5, 0, 17, 3, 13);
    b('#d7dcde', 2, 19.1, 0, 20, 0.55, 14);
    for (const z of [-4, 1, 3]) b('#353e43', 0, 21, z, 0.12, z === 1 ? 9 : 5, 0.12);
  });
}

// Un solo atlante per le 33 autorimesse del Wing e la scritta sul ponte.
// Porte e insegne sono su piani diversi, per vedere gli imbotti passando di lato.
function officine(k, s) {
  const N = 192, W = N * 6, H = W + 144;
  const r = k.seeded(473);
  const map = k.face(W, H, (c) => {
    const rett = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const toni = ['#d02e32', '#ffc432', '#178a9e', '#2852b4', '#ea641a', '#b9c9d4', '#229984', '#cc243b', '#528aef', '#ecebe4', '#393e69'];
    rett('#121923', 0, 0, W, H);
    for (let i = 0; i < 33; i++) {
      const col = toni[Math.floor(i / 3)];
      c.save(); c.translate(i % 6 * N, Math.floor(i / 6) * N);
      rett(col, 0, 0, N, 37); rett('#152030', 5, 0, 53, 35);
      c.fillStyle = '#ffffff'; c.font = 'bold 29px sans-serif'; c.fillText(String(i + 1).padStart(2, '0'), 11, 28);
      for (let j = 0; j < 3; j++) rett('#ffffff83', 145 + j * 12, 6, 7, 24);
      const pav = c.createLinearGradient(0, 135, 0, N);
      pav.addColorStop(0, '#29313b'); pav.addColorStop(1, '#aeb0ac');
      rett(pav, 3, 135, 186, 57);
      for (const lato of [-1, 1]) {
        c.save(); c.translate(96, 112); c.scale(lato, 1);
        for (let j = 0; j < 5; j++) {
          const t = 1 - j * 0.14;
          rett('#cad7e4', 15 * t, -62 * t, 59 * t, 3 * t);
          rett('#ffffff', 15 * t, -62 * t, 58 * t, 1.6 * t);
          rett('#3c4652', 31 + 12 * j, -9 - j * 4, 12, 38 + 9 * j);
          rett(col, 31 + 12 * j, -8 - j * 4, 11, 3 + j);
          rett('#0b1116', 33 + 12 * j, 2 - j * 3, 10, 21 + 5 * j);
          rett('#e1eded40', 18 + j * 8, 27 + j * 7, 2, 7);
        }
        rett('#0f141e', 32, -5, 39, 23); rett('#527589', 34, -3, 35, 18);
        for (let j = 0; j < 9; j++) rett('#79f8ca', 35 + j * 3, 12, 2, -r() * 12);
        if (r() < 0.65) for (let j = 0; j < 4; j++) {
          rett('#0b0d12', 45, 50 - j * 10, 32, 10);
          rett('#434850', 48, 50 - j * 10, 25, 1);
          rett(col, 50, 53 - j * 10, 2, 4);
        }
        c.restore();
      }
      c.restore();
    }
    rett('#142238', 0, W, W, 144);
    rett('#ca3438', 0, H - 10, W, 8);
    c.fillStyle = '#f9faf7'; c.font = 'italic 900 110px sans-serif'; c.textAlign = 'center';
    c.fillText('SILVERSTONE', W / 2, W + 108);
    c.translate(0, W); c.transform(1, 0, -0.46, 1, 0, 0);
    for (let j = 0; j < 3; j++) for (const x of [98, 1030]) rett(['#89accc', '#f4f4f5', '#e62b3e'][j], x + j * 33, 25, 22, 86);
  });
  const mat = k.std('#ffffff', { map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.46 });
  function piano(x, h, z, larg, alt, rot, a, b, w, t) {
    const g = new k.THREE.PlaneGeometry(larg, alt), uv = g.attributes.uv;
    for (let j = 0; j < uv.count; j++) {
      const q = k.place.f > 0 ? uv.getX(j) : 1 - uv.getX(j);
      uv.setXY(j, (a + q * w) / W, 1 - (b + (1 - uv.getY(j)) * t) / H);
    }
    const m = k.put(g, mat, x, h, z);
    m.rotation.y = rot; s.g.add(m);
  }
  return {
    ponte: (y) => piano(43, y, -3.08, 20, 2.45, Math.PI, 1, W + 1, W - 2, 142),
    box(i, z) {
      const u = i % 6 * N, v = Math.floor(i / 6) * N;
      piano(11.25, 1.86, z, 5.84, 5, Math.PI / 2, u + 2, v + 39, N - 4, N - 42);
      piano(13.71, 4.86, z, 5.65, 1.05, Math.PI / 2, u + 1, v + 1, N - 2, 35);
    },
  };
}

// Hamilton Straight, tra Club e Abbey. Un solo sistema di riferimento per le falde.
function hamilton(k, sito, vetri, bandiera) {
  const angolo = ANGOLO, f = k.place.f;
  const s = sito(...WING, 18), hotel = sito(-504, -317, 14);
  if (!s || !hotel) return;
  s.g.rotation.y = hotel.g.rotation.y = angolo * f;
  const b = s.box, blu = '#202e40', alluminio = '#c9cdd0';
  // Libera anche le estremità del fabbricato dagli arredi automatici.
  for (let z = -99; z <= 81; z += 18) {
    const [x, v] = k.spot(WING[0] + Math.sin(angolo) * z, WING[1] + Math.cos(angolo) * z);
    k.taken.push({ x, z: v, r: 16 });
  }
  const garage = officine(k, s);
  b('#383f45', -0.75, 3, -9, 23.5, 16, 198);
  const quote = [16, 24, 15, 18, 14, 20, 14, 19, 14, 18, 13, 15];
  for (let i = 0; i < 11; i++) {
    const z = i * 18 - 99, h = quote[i], delta = quote[i + 1] - h;
    const falda = (c, x, y, larghezza, spessore) => {
      b(c, x, h + delta / 2 + y, z, larghezza, spessore, Math.hypot(18, delta)).rotation.x = -Math.atan(delta / 18);
    };
    b('#303946', 12.3, 4.87, z, 2.75, 1.08, 18);
    for (let j = 0; j < 3; j++) {
      const v = z + 6 * (j - 1);
      garage.box(i * 3 + j, v);
      b('#9ea3a4', 12.3, 2, v - 3, 2.8, 6.85, 0.4);
      b('#deedf1', 13.42, 4.3, v, 0.25, 0.12, 5.2);
      b('#202c36', 13.78, 3.4, v - 3, 0.29, 1.24, 0.42);
      b('#ec3b28', 13.95, 3.78, v - 3, 0.1, 0.23, 0.26);
      b('#acb2b5', 16.3, 7.24, v - 3, 0.17, 3.15, 0.17);
    }
    b(vetri, 9.5, 8.5, z, 11, 6.2, 18);
    for (const y of [5.6, 8.6, 11.6]) {
      b(alluminio, 14, y, z, 5, 0.36, 18);
      b(blu, 16.5, y + 0.3, z, 0.2, 0.5, 18);
    }
    for (let j = 0; j < 9; j++) {
      const t = (j + 0.5) / 9, altezza = h + t * delta - 11.5;
      b(j % 3 ? '#324553' : '#3f5362', 13, 11.5 + altezza / 2, z - 8 + j * 2, 3, altezza, 2);
      b('#78838a', 14.6, 11.5 + altezza / 2, z - 9 + j * 2, 0.25, altezza, 0.11);
    }
    falda('#777e83', 4, 0, 33, 0.68);
    falda('#1b252c', 19.8, -0.5, 1.5, 1.12);
    falda(alluminio, 20.6, 0, 0.23, 0.72);
    for (const x of [15, 16.5, 18]) falda('#3c464e', x, -0.48, 0.22, 0.3);
    b('#59666e', 0, (h + 10) / 2, z - 9, 23, h - 10, 0.6);
    s.trave(acciaio, 0.16, [15, 11, z - 9], [20, h - 1, z - 9]);
  }
  // Facciata opposta e passerella coperta, con travi a V e intradosso nervato.
  const a = hotel.box;
  a('#555d64', 1, 5.5, -9, 15, 19, 90);
  for (let j = -2; j <= 2; j++) {
    const z = j * 18 - 9;
    bandiera(hotel, -5, 15, z, 6);
    a(vetri, -5, 9.5, z, 5, 13, 18);
    for (let i = -8; i < 9; i += 4) a('#c49a64', -7.6, 10, z + i, 1.2, 13, 0.52);
    for (const y of [3.5, 6.6, 9.7, 12.8, 16]) a('#dee0de', -6, y, z, 5, 0.38, 18);
  }
  const alto = Math.max(s.y, hotel.y, k.track.at(k.L * 0.55).y) + 12 - s.y;
  b('#9fa9ae', 12.3, 2, 89.8, 2.8, 6.85, 0.4);
  garage.ponte(alto + 0.6);
  b('#35424c', 42, alto, 0, 60, 0.84, 5.7);
  b(alluminio, 42, alto + 4.3, 0, 60, 0.52, 5.6);
  for (let j = 0; j < 15; j++) {
    const x = 14 + j * 4;
    b(vetri, x, alto + 2.2, 0, 4, 3.8, 4.4);
    b('#192431', x, alto - 0.48, 0, 0.36, 0.3, 5.7);
    for (const z of [-2.4, 2.4]) b(alluminio, x, alto + 2.2, z, 0.24, 5.6, 0.29).rotation.z = j % 2 ? 0.79 : -0.79;
  }
}

export default {
  ricetta: (w) => ({
    look: (b) => ({
      style: b.h < 5 && b.area > 350 ? 'capannone' : 'vetro',
      c: b.c === 'h' ? '#c1b6a4' : '#bfc6c9', roof: 'piatto', rc: '#73797d',
    }),
    seats: ['#323f56', '#586779'], crowd: ['#3b4e66', '#8d3635', '#d2cfc0', '#263546', '#74675b'],
    ads: [['#1a243a', '#dddeda', 'SILVERSTONE'], ['#222d43', '#e3e1d9', '◆ ◆ ◆'], ['#24324b', '#eaeae5', 'BRITAIN'], ['#e1e2db', '#263343', 'SILVERSTONE']],
    road: { ...w.road, c: ['#403f40', '#62605d'], rough: 0.72, line: '#ebeae3' },
    curb: ['#edebe3', '#282c32'], tyres: ['#303438', '#d9dad2'], runoff: '#487761',
    sun: [-0.73, 0.59, -0.34], clouds: null,
    sky: { ...w.sky, low: '#ece6d8', mid: '#83acd2', high: '#466f9c' },
    light: { ...w.light, hemi: ['#d4def0', '#9d967e', 1.26], sun: ['#fff0d6', 3.65], fog: ['#d3d9dc', 115, 680] },
    ground: { ...w.ground, c: ['#596434', '#76813f', '#99a553'], stripe: 0.095 },
    tint: { o: ['#9a9b5b', 0.55], g: ['#758544', 0.35] },
    wood: { n: 0, of: [] },
    edge: [], soil: ['#766442', '#958058'],
    tufts: { n: 16000, c: ['#7f8e48', '#697a38', '#8e994d', '#a8a160'] },
  }),
  *arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    superfici(k); yield;
    const drappo = teli(k);
    tribune(k, sito, drappo); yield;
    const vetri = facciata(k), bandiera = pennoni(k);
    spalti(k, sito, bandiera, drappo); yield;
    nazionale(fila, vetri, bandiera);
    hamilton(k, sito, vetri, bandiera);
    padiglione(sito, vetri);
    postazioni(k, sito, vetri);
    campeggi(k, sito, vetri, bandiera); yield;
    for (const [x, z] of [[-315, 235], [-190, -310], [-650, -490], [-60, 98]]) {
      for (let i = 0; i < 48; i++) {
        const s = sito(x + i % 8 * 8, z + Math.floor(i / 8) * 7, 4, true);
        if (s) for (const d of [-1, 1]) s.box(['#33507a', '#eb6633', '#dbd8bb'][i % 3], d, 0.8, 0, 3.7, 0.15, 4).rotation.z = -d * 0.88;
      }
    }
    const alberi = [];
    yield* filari(k, sito, alberi);
    ombre(k, alberi); yield;
    fine(); yield;
    velature(k);
  },
};
