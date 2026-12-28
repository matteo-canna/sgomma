import { alMeteo } from '../base.js';
import { bordopista } from './bordopista.js';

// Coordinate locali in metri. L'origine è sul terreno, anche nelle varianti riflesse.
export function cantiere(k, profilati = false) {
  const T = k.THREE, gruppo = new T.Group(), colori = new Map(), cubo = new T.BoxGeometry(), tubo = new T.CylinderGeometry(1, 1, 1, 8);
  const asse = new T.Vector3(0, 1, 0), verso = k.place.f;
  function sito(x, z, r, libero = false, riserva = true) {
    const [a, b] = k.spot(x, z);
    if (k.D(a, b) <= k.wall + 3 + r || k.P(a, b) > 0) return;
    if (libero && k.taken.some((p) => Math.hypot(p.x - a, p.z - b) < r + p.r)) return;
    if (riserva) k.taken.push({ x: a, z: b, r });
    const g = new T.Group(), y = k.ground(a, b);
    g.position.set(a, y, b); g.scale.x = verso; gruppo.add(g);
    function pezzo(geo, c, u, v, w, sx, sy, sz) {
      if (c.isMaterial) colori.set(c, c);
      if (!colori.has(c)) colori.set(c, k.std(c, c === '#fffade' ? { emissive: c, emissiveIntensity: 1.6 } : {}));
      const m = k.put(geo, colori.get(c), u, v, w); m.scale.set(sx, sy, sz); g.add(m); return m;
    }
    const box = (...args) => pezzo(cubo, ...args);
    function trave(c, r, p, q) {
      const d = new T.Vector3(...q).sub(new T.Vector3(...p)), centro = p.map((v, i) => (v + q[i]) / 2);
      // Le travi a sezione quadra conservano gli spigoli con meno facce.
      const m = profilati ? box(c, ...centro, 2 * r, d.length(), 2 * r) : pezzo(tubo, c, ...centro, r, d.length(), r);
      m.quaternion.setFromUnitVectors(asse, d.normalize());
    }
    return { g, y, box, trave, pannello: (tipo) => pannello(k, colori, tipo), disco: (...args) => pezzo(tubo, ...args),
      cupola: (...args) => pezzo(new T.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), ...args),
      libera: () => k.skip.push([a, b, r]) };
  }
  // Piedi oltre gli spalti comuni, mensole a sbalzo verso il rettilineo.
  function fila(x, z, n, passo, crea) {
    for (let i = 0; i < n; i++) {
      const s = sito(x, z + i * passo, passo / 2);
      if (s) { s.libera(); crea(s, i); }
    }
  }
  function fine() {
    // bake appiattisce le matrici: ripristina il verso delle facce riflesse.
    const all = k.bake(gruppo);
    if (verso < 0) all.traverse((m) => {
      if (!m.isMesh) return;
      const geo = m.geometry, indici = [];
      for (let i = 0; i < geo.attributes.position.count; i += 3) indici.push(i, i + 2, i + 1);
      geo.setIndex(indici);
    });
    k.group.add(all);
  }
  return { sito, fila, fine };
}

export const bianco = '#edf1ee', acciaio = '#778795', vetro = '#284960';
export function boxVetrati(s, lato, passo, h, colore) {
  const b = s.box;
  b(acciaio, 0, h / 2 - 2, 0, 10, h + 4, passo);
  for (const y of [h - 6, h - 2]) {
    b(vetro, 0, y, 0, 10.2, 3.5, passo);
    b(colore, 0, y + 1.75, 0, 11, 0.45, passo);
  }
  for (let z = -passo / 2; z < passo / 2; z += 3) b(bianco, -5.2 * lato, h - 4, z, 0.28, 8, 0.22);
}

// Riflessi del cielo e dei solai, giunti, tende interne e pubblico in lontananza.
function pannello(k, materiali, tipo) {
  if (materiali.has(tipo)) return materiali.get(tipo);
  const m = tipo === 'spalti' ? spettatori(k, k.W.crowd) : facciata(k);
  materiali.set(tipo, m);
  return m;
}

// Logge sopra le autorimesse, con balconata continua e parapetto arretrato.
export function loggia(s, x, lato, passo, y, bordo) {
  const b = s.box, f = x - lato * 9;
  for (const z of [-passo * 0.46, passo * 0.46]) b(acciaio, x + lato * 5, y / 2 - 2, z, 0.9, y + 4, 1);
  b('#394552', x, y - 0.6, 0, 17, 1.1, passo);
  b(s.pannello('vetri'), x, y + 2, 0, 18, 4, passo);
  for (const h of [y, y + 4]) b(bianco, x - lato, h, 0, 20.2, 0.34, passo);
  b(bordo, f - lato * 2, y + 0.45, 0, 0.26, 0.85, passo);
  b(acciaio, f - lato * 2, y + 1.28, 0, 0.1, 0.1, passo);
  for (let z = -passo / 2; z < passo / 2; z += passo / 6) {
    b(acciaio, f - lato * 2, y + 1, z, 0.09, 0.65, 0.09);
    b('#344454', f, y + 2, z, 0.28, 4, 0.14);
  }
}

// Secondo ordine dietro le tribune del motore. I gradoni salgono verso l'esterno.
export function anello(s, x, passo, colore, lato = 1) {
  const b = s.box;
  b('#545b61', x + 5 * lato, 4, 0, 10, 14, passo);
  for (let i = 0; i < 3; i++) {
    const u = x + lato * i * 3, h = 11 + i * 2.2;
    b('#404650', u + lato * 2.5, h - 0.45, 0, 3.6, 2.9, passo);
    b(s.pannello('spalti'), u, h + 1, 0, 0.3, 3.55, passo - 1).rotation.z = -lato * 0.94;
    b(bianco, u, h + 1, passo / 2 - 0.5, 0.4, 3.6, 1).rotation.z = -lato * 0.94;
  }
  b(colore, x - lato, 10.6, 0, 0.5, 1.5, passo);
  b(bianco, x - lato, 11.6, 0, 0.15, 0.12, passo);
}

// Tre correnti e diagonali leggibili dal basso.
export function reticolo(s, x, y, z, dx, dy, h, colore) {
  const p = (i, v) => [x + dx * i / 10, y + dy * i / 10 - v * h, z];
  for (const v of [0, 1]) s.trave(colore, 0.14, p(0, v), p(10, v));
  for (let i = 0; i < 10; i++) s.trave(colore, 0.085, p(i, i % 2), p(i + 1, 1 - i % 2));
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

export function superfici(k, soloReti = false) {
  let rete, cordoli;
  for (const o of k.group.children) {
    const m = o.material;
    if (!m) continue;
    if (m.transparent && m.alphaTest === 0.32 && m.map?.image.width === 256) {
      rete ??= recinzione(k, m);
      o.material = rete;
    }
    if (!soloReti && m.polygonOffset && m.polygonOffsetFactor === -2 && !m.map) fuga(k, m);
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
export function chioma(k, tipo, toni = null) {
  const T = k.THREE, r = k.seeded(798 + tipo * 317);
  const map = k.face(512, 512, (x) => {
    const alto = tipo === 2, siepe = tipo === 3, pino = k.W.pini && tipo === 1;
    const centro = pino ? 125 : siepe ? 300 : alto ? 218 : 208;
    const colori = toni ?? k.W.foglie ?? ['#182119', '#222f1b', '#304322', '#455725', '#576c2e', '#71863d', '#93a74f', '#b6be68'];
    const rami = [];
    function ramo(a, b, u, v, w) {
      x.strokeStyle = w > 6 ? '#483d31' : '#2c2d20'; x.lineWidth = w;
      x.beginPath(); x.moveTo(a, b); x.lineTo(u, v); x.stroke();
    }
    ramo(256, 512, 253, centro, 15);
    ramo(262, 512, 258, centro, 3);
    for (let i = 0; i < 38; i++) {
      const t = i * 2.4, d = Math.sqrt((i + r()) / 38);
      const Y = centro + Math.cos(t) * d * (pino ? 60 : alto ? 170 : 126);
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
  return alMeteo(new T.MeshBasicMaterial({ map, color: ['#f5f4e3', '#d2dcd4', '#dfe9ff', '#f7e9bc'][tipo], alphaTest: 0.42, side: T.DoubleSide }));
}

// Occlusione diffusa sotto le chiome e gli edifici, anche oltre il raggio delle ombre dinamiche.
export function ombre(k, alberi, piazzale, centro, angolo) {
  const lato = Math.max(1280, k.span), T = k.THREE;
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
  const origineBox = new T.Vector2(...k.spot(...centro)), a = Math.cos(angolo), b = Math.sin(angolo);
  const assiBox = new T.Vector4(a * k.place.f, -b, b * k.place.f, a);
  const origin = new T.Vector3(k.cx, k.cz, lato), materiali = new Set();
  for (const o of k.group.children) {
    const m = o.material, key = m?.customProgramCacheKey?.();
    if (key !== `campo-${k.W.id}-${!!k.W.night}` && key !== `bordo-${k.W.id}`) continue;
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

// Velature in quota. La trama si prepara una volta, anche con più telecamere.
export function velature(k, copertura = 1, seme = 740) {
  const T = k.THREE, r = k.seeded(seme), N = 1024;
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
    s.uniforms.copertura = { value: copertura };
    s.fragmentShader = 'uniform float vento, copertura;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 uvCielo=vMapUv+vec2(cameraPosition.x,-cameraPosition.z)/1460.-vento*vec2(.00067,-.00015);
      vec4 alta=texture2D(map,uvCielo*.73);
      vec4 bassa=texture2D(map,uvCielo*1.52+vec2(.13-vento*.00053,.47));
      float banco=smoothstep(.35,.91,bassa.a*.72+alta.a*.43);
      diffuseColor.rgb=mix(alta.rgb,bassa.rgb,banco);
      diffuseColor.a=copertura*(.36*alta.a+.61*banco)*(1.-smoothstep(.28,.49,length(vMapUv-.5)));`);
  };
  // Col brutto tempo le velature si chiudono e diventano grigie; al tramonto prendono il colore del sole.
  alMeteo(mat, 'outgoingLight*=mix(uLuce,vec3(.5,.53,.57),uCoperto*.6); diffuseColor.a=mix(diffuseColor.a,min(1.,diffuseColor.a*1.5+.12)*(1.-smoothstep(.28,.49,length(vMapUv-.5))),uCoperto);');
  const cielo = new T.Mesh(new T.PlaneGeometry(1460, 1460).rotateX(-Math.PI / 2).translate(0, 112, 0), mat);
  cielo.frustumCulled = false; cielo.renderOrder = -10;
  k.group.add(cielo);
}

// Vetrate continue con spandrel, telai, luci dei locali e ombra dei solai.
export function facciata(k) {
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
  return k.hook(k.std('#ffffff', { map, roughness: 0.26, metalness: 0.14, ...(k.W.night ? { emissive: bianco, emissiveMap: map, emissiveIntensity: 0.64 } : {}) }), {
    key: 'circuito-vetri',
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

// Tessuto ancorato al pennone. Fase e ampiezza dipendono dalla posizione lungo il telo.
export function pennoni(k, tessuto) {
  const T = k.THREE, tela = new T.PlaneGeometry(3.9, 2, 10, 3).translate(1.95, 0, 0);
  tessuto.side = T.DoubleSide;
  tessuto.userData.shadeless = true;
  const telo = k.hook(tessuto, {
    key: 'circuito-vento',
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

export function spettatori(k, tinte) {
  const r = k.seeded(2004);
  const map = k.face(1024, 512, (ctx) => {
    const rect = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const colori = tinte ?? ['#d3d5d4', '#742b2a', '#22293b', '#aabac7', '#d2ad79', '#434853', '#e67422', '#2f4159'];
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
  return k.std('#ffffff', { map, roughness: 0.9, ...(k.W.night ? { emissive: bianco, emissiveMap: map, emissiveIntensity: 0.48 } : {}) });
}

// Un'unica trama con 33 aperture e una fascia per il nome della pista.
export function officine(k, nome) {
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
    c.fillText(nome, W / 2, W + 108, 850);
    c.translate(0, W); c.transform(1, 0, -0.46, 1, 0, 0);
    for (let j = 0; j < 3; j++) for (const x of [98, 1030]) rett(['#89accc', '#f4f4f5', '#e62b3e'][j], x + j * 33, 25, 22, 86);
  });
  const mat = k.std('#ffffff', { map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: k.W.night ? 0.94 : 0.46 });
  function piano(s, x, h, z, larg, alt, rot, a, b, w, t) {
    const g = new k.THREE.PlaneGeometry(larg, alt), uv = g.attributes.uv;
    for (let j = 0; j < uv.count; j++) {
      const q = k.place.f > 0 ? uv.getX(j) : 1 - uv.getX(j);
      uv.setXY(j, (a + q * w) / W, 1 - (b + (1 - uv.getY(j)) * t) / H);
    }
    const m = k.put(g, mat, x, h, z);
    m.rotation.y = rot; s.g.add(m);
  }
  return {
    insegna: (s, x, h, z, w, t, rot) => piano(s, x, h, z, w, t, rot, 1, W + 1, W - 2, 142),
    box(s, i, z, fondo, fronte, y, h, fascia, alt, w) {
      const u = i % 6 * N, v = Math.floor(i / 6) * N;
      piano(s, fondo, y, z, w, h, Math.PI / 2, u + 2, v + 39, N - 4, N - 42);
      piano(s, fronte, fascia, z, w - 0.19, alt, Math.PI / 2, u + 1, v + 1, N - 2, 35);
    },
  };
}

// Le tinte di ogni circuito si applicano anche al bordo strada e al pubblico.
export function gara(w, p) {
  const [scuro, chiaro, vivo] = p.livrea;
  const [low, mid, high] = p.cielo;
  return {
    ...p.ricetta, latoBox: p.lato ?? -1, pini: p.pini, foglie: p.foglie, abeti: p.abeti,
    ads: [[scuro, chiaro, p.nome], [vivo, chiaro, '◆ ◆ ◆'], [scuro, chiaro, p.luogo], [chiaro, scuro, p.nome]],
    ground: { ...w.ground, c: p.suolo, stripe: p.righe ?? 0.09 },
    sky: { ...w.sky, low, mid, high }, light: { ...w.light, ...p.luce }, sun: p.sole ?? w.sun,
    road: { ...w.road, c: p.asfalto ?? ['#424141', '#615f5d'], rough: w.night ? 0.68 : 0.74, line: '#eeeae1' },
    wood: { n: 0, of: [] }, edge: [], clouds: null,
  };
}

// La ghiaia cambia grana tra il rastrello e la fascia di vernice.
function fuga(k, m) {
  const ghiaia = m.roughness === 1;
  k.hook(m, {
    key: ghiaia ? 'circuito-ghiaia' : 'circuito-fuga',
    color: ghiaia ? `
      float grani=n2(vW.xz*17.)-.5;
      float solchi=sin((vW.x+vW.z)*23.+n2(vW.xz*.19));
      diffuseColor.rgb*=.87+.65*grani+.14*(n2(vW.xz*.85)-.5)+.07*solchi;
    ` : `
      float screzio=n2(vW.xz*12.)-.5;
      diffuseColor.rgb*=.97+.19*screzio+.13*(n2(vW.xz*.52)-.5);
    `,
  });
}

// Fronde pennate delle palme con foglioline separate e ombra sotto la corona.
function palma(k) {
  const r = k.seeded(591), T = k.THREE;
  const map = k.face(512, 512, (c) => {
    const linea = (t, w, a, b, u, v) => {
      c.strokeStyle = t; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(u, v); c.stroke();
    };
    for (let j = 0; j < 65; j++) {
      const t = j / 64;
      linea(j % 3 ? '#514033' : '#71604a', 13 + 13 * t, 256, 150 + 6 * j, 256, 159 + 6 * j);
    }
    for (let j = 0; j < 31; j++) {
      const d = j % 2 ? 1 : -1, a = d * (62 + r() * 161), b = 172 - j * 7.6, h = 70 + r() * 70;
      const col = ['#213421', '#364726', '#445e28', '#557431', '#668737', '#879942'][Math.floor(j / 5.2)];
      let x = 256, y = 154;
      for (let i = 1; i <= 43; i++) {
        const t = i / 43, u = 256 + t * a, v = 154 + t * b - h * 4 * t * (1 - t);
        linea(col, 4 - t * 3, x, y, u, v);
        const l = Math.sin(t * Math.PI) * (27 + r() * 23);
        for (const f of [-1, 1]) linea(col, 1.8, u, v, u + d * l * (0.32 + f * 0.37), v + l);
        x = u; y = v;
      }
    }
  });
  return alMeteo(new T.MeshBasicMaterial({ map, color: k.W.night ? '#475275' : '#ffffff', side: T.DoubleSide, alphaTest: 0.37 }));
}

// Ciliegi in fiore, dal rosa in ombra al quasi bianco.
const FIORI = ['#6d4350', '#8f5a69', '#b57688', '#cf95a5', '#e0aebb', '#ecc6cf', '#f5dbe0', '#fceff1'];
// Conifere: palchi di rami che scendono, radi in punta e fitti in basso, con la luce sulle cime.
function abete(k, tipo) {
  const r = k.seeded(977 + tipo * 131), T = k.THREE;
  const map = k.face(512, 512, (c) => {
    const toni = ['#121d18', '#1a2a20', '#233829', '#2f4a31', '#40603b', '#577848'];
    c.fillStyle = '#3f3229'; c.fillRect(249, 120, 14, 392);
    for (let j = 0; j < 58; j++) {
      const t = j / 57, y = 24 + t * 428, larga = 10 + t ** 0.94 * (tipo === 2 ? 158 : 206) * (0.8 + r() * 0.36);
      for (const lato of [-1, 1]) for (let i = 0; i < 120; i++) {
        const u = Math.sqrt(r()), x = 256 + lato * u * larga, cade = u * u * (24 + 26 * t);
        const luce = 1.1 + 2.1 * (1 - t) + (lato > 0 ? 0.9 : 0) + u * 1.4 - r() * 2.2;
        c.fillStyle = toni[Math.max(0, Math.min(5, Math.round(luce)))];
        c.fillRect(x - 4, y + cade + r() * 11, 3 + r() * 8, 2 + r() * 5);
      }
    }
  });
  return alMeteo(new T.MeshBasicMaterial({ map, color: tipo === 2 ? '#c4d6c6' : '#d8e4d2', side: T.DoubleSide, alphaTest: 0.4 }));
}

function* vegetazione(k, sito, p, alberi) {
  const r = k.seeded(p.seme), T = k.THREE, f = k.place.f;
  const piano = new T.PlaneGeometry(), foglie = [];
  for (let i = 0; i < 4; i++) {
    foglie[i] = p.palme && i === 1 ? palma(k) : p.ciliegi && i === 0 ? chioma(k, 0, FIORI) : p.abeti && i < 3 && i !== (p.misto ?? 0) ? abete(k, i) : chioma(k, i);
    if (k.W.night && i !== 1) foglie[i].color.set('#414863');
    yield;
  }
  // Indicizza gli edifici prima di popolare parchi e margini del circuito.
  const edifici = k.place.buildings.map((b) => ({ x: b.x, z: b.z, r: 1 + Math.sqrt(b.area) * 0.58 }));
  function albero(x, z, tipo, h) {
    if (alberi.length >= p.alberi) return;
    if (edifici.some((b) => (x * f - b.x) ** 2 + (z - b.z) ** 2 < b.r * b.r)) return;
    const conifera = p.abeti && tipo < 3 && tipo !== (p.misto ?? 0) && !(p.ciliegi && tipo === 0);
    const w = h * (conifera ? 0.78 : [0.94, p.pini ? 1.12 : 0.88, 0.51, 2.45][tipo]);
    const s = sito(x, z, w * (conifera ? 0.37 : p.bosco ?? 0.5), true); // nel bosco le chiome si toccano
    if (!s) return;
    const a = r() * Math.PI;
    alberi.push([s.g.position.x, z, w, h]);
    for (const angolo of [a, a + Math.PI / 2]) {
      const m = k.put(piano, foglie[tipo], 0, h * (tipo === 3 ? 0.36 : 0.42), 0);
      m.scale.set(w, h, 1); m.rotation.y = angolo; s.g.add(m);
    }
  }
  const forma = () => p.cespugli ? 3 : p.ciliegi ? [1, 1, 0, 0, 0, 2][Math.floor(r() * 6)] : r() < 0.67 ? 1 : r() < 0.5 ? 2 : 0;
  const altezza = (t) => t === 3 ? 2 + r() * 2.6 : p.altezza * (0.64 + r() * 0.64);
  for (const [x, z, u, v, tipo] of p.filari ?? []) {
    const n = Math.ceil(Math.hypot(u - x, v - z) / (tipo === 3 ? 6 : 11));
    for (let j = 0; j < n; j++) {
      albero(x + j / n * (u - x), z + j / n * (v - z), tipo, altezza(tipo));
    }
  }
  for (const b of k.place.trees) {
    const t = forma();
    albero(b.x * f, b.z, t, altezza(t));
  }
  yield;
  for (let j = 0; j < (p.giri ?? 300) && alberi.length < p.alberi; j++) {
    if (j % 40 === 0) yield;
    const d = k.L * r(), lato = r() > 0.5 ? 1 : -1, dist = (p.vicino ?? 32) + 105 * r() ** (p.fitto ?? 1);
    for (let v = 0; v < 12; v++) {
      const q = k.track.at(d + v * 7, f * lato * (dist + r() * 21));
      const zona = k.place.kind(q.x, q.z);
      const margine = zona === '.' && dist > 62 && !p.cespugli && !k.W.night;
      if (!('fgso'.includes(zona) || margine || (p.cespugli && zona === 'd'))) continue;
      const t = zona === 's' || v % 5 === 0 ? 3 : forma();
      albero(q.x * f, q.z, t, altezza(t));
    }
  }
}

// Bandiere dei tifosi. Pieghe in trama e movimento dei vertici sul lato libero.
function bandiere(k, p) {
  const map = k.face(512, 256, (c) => {
    const rett = (t, x, y, w, h) => { c.fillStyle = t; c.fillRect(x, y, w, h); };
    const poligono = (t, punti) => {
      c.beginPath(); for (const [x, y] of punti) c.lineTo(x, y);
      c.fillStyle = t; c.fill();
    };
    const disco = (t, x, y, r) => { c.fillStyle = t; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
    const stella = (x, y, r, t, n = 5) => poligono(t, Array.from({ length: 2 * n }, (_, j) => {
      const a = Math.PI * j / n, d = j % 2 ? r * 0.41 : r;
      return [x + Math.sin(a) * d, y - Math.cos(a) * d];
    }));
    const oro = '#ffcb2c', rosso = '#ba2631', blu = '#142d59';
    const righe = p.bandiera, h = 256 / righe.length;
    righe.forEach((v, j) => rett(v, 0, j * h, 512, h + 1));
    switch (k.W.id) {
      case 'shanghai':
        stella(86, 73, 42, oro);
        for (const [x, y] of [[152, 21], [180, 51], [180, 91], [152, 123]]) stella(x, y, 14, oro);
        break;
      case 'messico':
        rett('#146446', 0, 0, 171, 256); rett(rosso, 341, 0, 171, 256);
        disco('#977243', 256, 128, 35); stella(256, 128, 29, '#76552a');
        break;
      case 'interlagos':
        poligono(oro, [[38, 128], [256, 22], [474, 128], [256, 234]]);
        disco(blu, 256, 128, 70);
        c.strokeStyle = bianco; c.lineWidth = 9; c.beginPath(); c.moveTo(190, 108); c.quadraticCurveTo(250, 103, 319, 154); c.stroke();
        break;
      case 'lusail':
        rett(bianco, 0, 0, 142, 256);
        for (let j = 0; j < 9; j++) poligono(bianco, [[140, j * 28.5], [201, j * 28.5 + 14], [140, (j + 1) * 28.5]]);
        break;
      case 'sepang':
        for (let j = 0; j < 7; j++) rett(rosso, 0, j * 256 / 7, 512, 256 / 14);
        rett(blu, 0, 0, 256, 146);
        disco(oro, 92, 73, 55); disco(blu, 112, 73, 50); stella(166, 73, 45, oro, 14);
        break;
      case 'austin':
        rett(blu, 0, 0, 171, 256); stella(85, 128, 66, bianco);
        break;
      case 'melbourne':
        rett(blu, 0, 0, 512, 256); stella(118, 190, 31, bianco, 7);
        for (const [x, y, d] of [[372, 212, 20], [306, 116, 20], [372, 46, 20], [432, 98, 20], [402, 142, 11]]) stella(x, y, d, bianco, 7);
        for (const [t, w] of [[bianco, 26], [rosso, 12]]) { rett(t, 118 - w / 2, 0, w, 128); rett(t, 0, 64 - w / 2, 236, w); }
        break;
      case 'suzuka': disco('#b8232f', 256, 128, 74); break;
      case 'miami': case 'lasvegas':
        for (let j = 0; j < 7; j++) rett('#a92a35', 0, j * 2 * 256 / 13, 512, 256 / 13);
        rett(blu, 0, 0, 205, 138); for (let j = 0; j < 20; j++) stella(22 + j % 5 * 40, 20 + Math.floor(j / 5) * 33, 11, bianco);
        break;
      case 'montreal':
        rett(bianco, 0, 0, 512, 256); rett(rosso, 0, 0, 128, 256); rett(rosso, 384, 0, 128, 256);
        poligono(rosso, [[256, 40], [270, 72], [291, 62], [284, 108], [309, 88], [316, 102], [344, 98], [332, 126], [344, 136], [300, 168], [305, 184], [260, 178], [260, 222], [252, 222], [252, 178], [207, 184], [212, 168], [168, 136], [180, 126], [168, 98], [196, 102], [203, 88], [228, 108], [221, 62], [242, 72]]);
        break;
      case 'spa': case 'monza':
        (k.W.id === 'spa' ? ['#1c1c1f', '#e8bb2c', '#c22b34'] : ['#1f7a4b', '#f1efe8', '#bb2a34']).forEach((v, j) => rett(v, j * 171, 0, 171, 256));
        break;
      case 'baku':
        disco(bianco, 246, 128, 37); disco(rosso, 257, 128, 31); stella(289, 128, 18, bianco, 8);
        break;
      case 'singapore':
        disco(bianco, 92, 66, 42); disco(rosso, 110, 66, 40); for (let j = 0; j < 5; j++) stella(140 + 25 * Math.sin(j * 1.257), 68 - 25 * Math.cos(j * 1.257), 11, bianco);
        break;
      case 'yasmarina': rett('#b8262f', 0, 0, 137, 256); break;
    }
    for (let i = 0; i < 512; i++) {
      rett('rgba(10,19,24,' + (0.17 + 0.12 * Math.sin(i / 17) + 0.04 * Math.sin(i / 6)) + ')', i, 0, 1, 256);
    }
  });
  return pennoni(k, k.std(bianco, { map, roughness: 1 }));
}

// Appoggia imbotti e vetrate alle vere campate del modello dei box.
// In curva ogni modulo ha la propria normale. L'asse X locale punta verso la pista.
function corsia(k, sito, garage, posizioni, p, bandiera) {
  const f = k.place.f, lato = k.W.latoBox;
  let numero = 0;
  for (let j = 0; j < 6; j++) {
    const q = k.track.at(j * 30.5 - 76, -lato * f * (k.wall + 11.6));
    if (!posizioni.some((v) => v.r === 15 && Math.hypot(v.x - q.x, v.z - q.z) < 0.2)) continue;
    const s = sito(q.x * f, q.z, 7, false, false);
    if (!s) continue;
    s.g.rotation.y = q.h + (lato > 0 ? Math.PI : 0);
    const b = s.box;
    for (let i = 0; i < 5; i++) {
      const z = (i - 2) * 6 * -lato;
      garage.box(s, numero++, z, 5.12, 6.46, 2.01, 3.78, 4.31, 0.88, 5.66);
      b('#83898a', 5.51, 2.3, z - 2.92, 1.77, 5, 0.38);
      b('#222a34', 6.39, 2.7, z - 2.92, 0.27, 1.34, 0.44);
      b(k.W.night ? '#fffade' : '#f0eadd', 6.21, 3.8, z, 0.29, 0.1, 5.5);
      b('#c4cbcc', 5.61, 6.4, z, 0.14, 3.4, 0.13);
    }
    b('#303a46', 5.51, 2.32, 14.85, 1.77, 5, 0.31);
    b('#262d38', 5.4, 4.32, 0, 2.05, 0.9, 30);
    b(s.pannello('vetri'), 5.19, 6.35, 0, 0.52, 3.13, 30);
    b(p.livrea[0], 6.23, 8.29, 0, 2.4, 0.54, 30.34);
    b(bianco, 7.41, 8.1, 0, 0.1, 0.14, 30.34);
    if (j % 2 === 0) bandiera(s, -2, 10.1, 0, 10.5);
  }
}

// Le tribune standard mantengono le sedute del gioco. Cornici, parapetti,
// sottotetto e luci si orientano sui punti che il motore ha realmente riservato.
function gradinate(k, sito, garage, posizioni, p, bandiera) {
  const f = k.place.f, scala = k.W.town ? 0.8 : 1;
  let j = 0;
  for (const v of posizioni) {
    if (Math.abs(v.r - 17 * scala) > 0.01) continue;
    const s = sito(v.x * f, v.z, 3, false, false);
    if (!s) continue;
    const b = s.box, { x, z, N } = k.track;
    let minimo = Infinity, angolo = 0;
    for (let i = 0; i < N; i++) {
      const dx = v.x - x[i], dz = v.z - z[i], d = dx * dx + dz * dz;
      if (d < minimo) { minimo = d; angolo = Math.atan2(-dz, dx * f); }
    }
    // Le estremità della pensilina possono trovarsi sopra una seconda curva in salita.
    // Verifica il perimetro sul terreno anche in questo caso, prima di estendere il tetto.
    const libero = (x, z) => k.D(v.x + (x * Math.cos(angolo) + z * Math.sin(angolo)) * f * scala,
      v.z + (z * Math.cos(angolo) - x * Math.sin(angolo)) * scala) > k.wall + 3;
    let spazio = true;
    for (let a = -19; a <= 19; a++) if (!libero(-8.5, a) || !libero(7, a)) spazio = false;
    for (let a = -8; a <= 7; a++) if (!libero(a, -19) || !libero(a, 19)) spazio = false;
    if (!spazio) continue;
    s.g.rotation.y = angolo * f;
    s.g.scale.multiplyScalar(scala);
    const bordo = j % 3 ? p.livrea[0] : p.livrea[2];
    b(bordo, -7.86, 13.72, 0, 0.65, 1.45, 37.2);
    b('#e5e3db', -8.17, 14.5, 0, 0.17, 0.17, 37.4);
    b('#39414b', -0.5, 14.3, 0, 15.4, 0.27, 37.1).rotation.z = -0.045;
    for (const d of [-1, 1]) {
      b('#acb2b5', 0, 13.6, d * 18.5, 15.9, 1.44, 0.19);
      b('#384351', -0.1, 5.05, d * 18.36, 12.4, 1.35, 0.29).rotation.z = 0.63;
      b('#b5bdbe', -0.25, 6.65, d * 18.36, 12.4, 0.14, 0.13).rotation.z = 0.63;
      for (let a = -4; a < 5; a += 2) b(acciaio, a, 6 + a * 0.73, d * 18.36, 0.12, 1.8, 0.12);
    }
    for (const a of [-17, -6, 6, 17]) {
      b('#354352', 6.56, 5.85, a, 0.48, 16.9, 0.48);
      b('#5d6972', 0.1, 11.79, a, 14.3, 0.29, 0.33).rotation.z = -0.31;
      b('#949fa8', -0.18, 12.4, a, 5.8, 0.17, 0.17).rotation.z = 0.58;
    }
    for (let z = -15; z <= 15; z += 5) {
      b('#202a31', -7.97, 12.84, z, 0.69, 0.41, 2.53);
      b(k.W.night ? '#fffade' : '#dbdace', -8.33, 12.81, z, 0.1, 0.23, 2.25);
    }
    if (j % 2 === 0) garage.insegna(s, -8.24, 13.72, 0, 11.65, 1.42, -Math.PI / 2);
    if (j % 3 !== 2) bandiera(s, 6.5, 13.9, -17, 5.67);
    j++;
  }
}

// Zona di lavoro fra le porte e il muretto, proiettata sul terreno esistente.
const piazzaleBox = `
  #include <roughnessmap_fragment>
  vec2 rel=vW.xz-origineBox;
  vec2 pit=vec2(dot(rel,assiBox.xy),dot(rel,assiBox.zw));
  float cemento=0.;
  float filtro=clamp(fwidth(pit.x),.015,.35);
  if(abs(pit.y)<93. && pit.x>0. && pit.x<12.) {
    cemento=smoothstep(.15,.55,pit.x)*(1.-smoothstep(89.,93.,abs(pit.y)));
    float segno=abs(mod(pit.y+3.,6.)-3.);
    float linea=min(abs(pit.x-2.8),max(segno,3.-pit.x));
    float vernice=1.-smoothstep(.07-filtro,.07+filtro,linea);
    vec3 platea=vec3(.132,.137,.14)*(.82+.21*n2(vW.xz*4.)+.16*n2(vW.xz*.87));
    platea=mix(platea,vec3(.8,.76,.69),vernice);
    platea=mix(platea,vec3(.89,.5,.04),1.-smoothstep(.08-filtro,.08+filtro,abs(pit.x-2.46)));
    diffuseColor.rgb=mix(diffuseColor.rgb,platea,cemento);
    roughnessFactor=mix(roughnessFactor,.77,cemento);
  }
`;

// Batterie di fari lungo tutta la pista, per le gare di notte e al tramonto.
export function proiettori(k, sito, n = 96) {
  // Alone ellittico dietro le ottiche. Due piani incrociati per la vista radente.
  const T = k.THREE, alone = k.face(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [t, colore] of [[0, '#fffdefff'], [0.09, '#fff4d690'], [0.31, '#d8eaff30'], [1, '#a3cbff00']]) g.addColorStop(t, colore);
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  const vetroFaro = new T.MeshBasicMaterial({ map: alone, blending: T.AdditiveBlending, opacity: 0.74,
    transparent: true, depthWrite: false, side: T.DoubleSide });
  const aloneFaro = new T.PlaneGeometry(10.2, 7.1);
  // Batterie di proiettori inclinati verso il nastro di gara.
  for (let i = 0; i < n; i++) {
    const d = k.L * i / n, lato = i % 2 ? 1 : -1;
    const p = k.track.at(d, lato * k.place.f * (k.wall + 8)), s = sito(p.x * k.place.f, p.z, 3, true);
    if (!s) continue;
    s.g.rotation.y = p.h * k.place.f;
    s.disco(acciaio, 0, 8, 0, 0.24, 19, 0.24);
    s.box('#1d2c3e', 0, 17, 0, 0.6, 2.8, 5);
    for (const d of [-1, 1]) {
      s.trave(acciaio, 0.07, [0, 13, 0], [0, 16.5, d * 2.4]);
      const l = k.put(aloneFaro, vetroFaro, -lato * 0.81, 17, 0);
      l.rotation.y = d * 0.785; s.g.add(l);
    }
    for (const z of [-1.6, 0, 1.6]) s.box('#fffade', -lato * 0.41, 17, z, 0.35, 2.2, 1.4).rotation.z = -lato * 0.25;
  }
}

// Preparazione a tappe, con un solo gruppo aggregato per gli elementi del luogo.
export function circuito(k, p) {
  const posizioni = k.taken.slice(), { sito, fila, fine } = cantiere(k, true);
  // Il lato dei box si legge dai garage che il motore ha davvero posato.
  const garagePosati = (lato) => [0, 1, 2, 3, 4, 5].filter((j) => {
    const q = k.track.at(j * 30.5 - 76, -lato * k.place.f * (k.wall + 11.6));
    return posizioni.some((v) => v.r === 15 && Math.hypot(v.x - q.x, v.z - q.z) < 0.2);
  }).length;
  const lato = garagePosati(1) > garagePosati(-1) ? 1 : -1; k.W.latoBox = lato;
  const bandiera = bandiere(k, p), garage = officine(k, p.nome);
  function* completa() {
    superfici(k); yield;
    corsia(k, sito, garage, posizioni, p, bandiera); yield;
    gradinate(k, sito, garage, posizioni, p, bandiera); yield;
    if (p.curve) yield* bordopista(k, p);
    const alberi = [];
    yield* vegetazione(k, sito, p, alberi);
    ombre(k, alberi, piazzaleBox, [k.wall * k.W.latoBox, 0], k.W.latoBox > 0 ? 0 : Math.PI); yield;
    fine(); yield;
    if (!k.W.night) velature(k, p.nuvolosita, p.seme);
  }
  return { sito, fila, fine: completa, bandiera, insegna: garage.insegna, lato };
}
