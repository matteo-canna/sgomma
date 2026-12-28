// Las Vegas: la sfera luminosa che cambia disegno, la torre di ferro, le fontane, la ruota, la piramide col raggio, le insegne al neon.
import { tools } from './comuni.js';
import { loggia, proiettori, bianco, gara, circuito } from './codex-comuni.js';

const ambiente = {
  nome: 'LAS VEGAS', luogo: 'NEVADA', livrea: ['#2b2338', '#f3ecdc', '#a87f35'], bandiera: ['#f3efe6'],
  curve: [[0.1, 'CURVA 1'], [0.139, 'CURVA 5'], [0.309, 'SFERA'], [0.409, 'CURVA 9'], [0.482, 'CURVA 11'], [0.564, 'STRIP'], [0.884, 'CHICANE']],
  ponti: [0.225, 0.665, 0.79],
  seme: 777, alberi: 480, altezza: 13, palme: true, righe: 0,
  cielo: ['#3a3450', '#1a1a34', '#080a19'], suolo: ['#5f5a55', '#726c66', '#857e76'], asfalto: ['#3f4046', '#636268'],
  luce: { sun: ['#f2ecf2', 3.55], hemi: ['#cfc8e2', '#7c7284', 1.9], fog: ['#2a2440', 140, 760], env: 0.72 },
  ricetta: { seats: ['#7d3f92', '#c09a44'], crowd: ['#c9a548', '#c2688f', '#ebe5d8', '#7d4a96'], runoff: '#5f5d63', wild: 7, stands: 9, glow: 3.2, curb: ['#ebe8dd', '#8a3f9c'], tyres: ['#c9a548', '#7d3f92'], tint: { p: ['#676360', 0.9], '.': null },
    casa: { stile: ['terrazze', 'pietra'], muri: ['#e4d0af', '#debe96', '#e9ddc8', '#d2b7d4'], vetroDa: 40, alto: 'vetro', vetri: ['#d2b17c', '#c59e68', '#acc1d5', '#d9c4a2', '#b997c2'], capannoni: ['#d2c4af', '#c5b7a8'] }, pool: { c: ['#2f6f9c', '#12385c'], foam: 0.1, clear: 0.2 } },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, lato } = circuito(k, ambiente); yield;
    proiettori(k, sito, 84);
    // Sala dei box nera e oro, con le fasce di luce a tutta lunghezza.
    const viola = k.std('#d6a2f2', { emissive: '#b45fe0', emissiveIntensity: 1.5 });
    fila(41 * lato, -88, 11, 16, (s, i) => {
      loggia(s, -9 * lato, lato, 16, 11, '#a87f35');
      s.box('#1d1a26', -9 * lato, 18.4, 0, 21, 3.4, 16.1); for (const y of [17, 20]) s.box(y > 18 ? viola : '#fffade', -19.8 * lato, y, 0, 0.3, 0.3, 16.1);
      if (i % 2) s.box(viola, -3 * lato, 25, 0, 0.35, 10, 0.35); s.box(bianco, -9 * lato, 20.3, 0, 21.4, 0.3, 16.2);
    });
    yield;
    const { put, THREE, wall, L, track, D, P, group, ground, beats, skip, taken, rnd } = k, t = tools(k), { box, cyl, ball, mat, lume, white, glass, steel, dark } = t;
    // la sfera: i disegni li fa la scheda grafica (occhi, onde, coriandoli)
    { const at = t.free(731, 175, 52); if (at) { const [x, z] = at, U = { t: { value: 0 } }, m = new THREE.ShaderMaterial({ uniforms: U, fog: false, vertexShader: 'varying vec3 p; varying vec3 n; void main(){ p=normalize(position); n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 p; varying vec3 n; uniform float t; float h(vec2 q){ return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5); }
      void main(){ float a=atan(p.x,p.z), f=mod(t*.09,4.), k=smoothstep(0.,.08,fract(f))*smoothstep(1.,.92,fract(f)); vec2 g=vec2(a*26.,asin(clamp(p.y,-1.,1.))*26.); vec3 c;
        if(f<1.){ vec3 e=vec3(sin(t*.35)*.35,.12+.1*sin(t*.5),1.); float d=min(length(p-normalize(e)),length(p-normalize(vec3(e.x,e.y,-1.)))); c=mix(vec3(.95,.97,1.),vec3(.1,.55,1.),smoothstep(.56,.53,d)); c=mix(c,vec3(.02),smoothstep(.27,.25,d)); c+=vec3(1.)*smoothstep(.09,.06,length(p-normalize(e+vec3(.17,.2,0.)))); }
        else if(f<2.){ float w=sin(a*5.+t)+sin(p.y*9.-t*1.4); c=.55+.45*cos(vec3(0.,2.1,4.2)+w*1.4+t*.4); }
        else if(f<3.){ vec2 q=floor(g*.55+vec2(0.,t*3.)); float r=h(q); c=r>.62?.55+.45*cos(vec3(0.,2.1,4.2)+r*40.):vec3(.05,.02,.16); }
        else { float s=step(.5,fract(a*3.82)); float y=step(.5,fract(p.y*5.)); c=abs(s-y)<.5?vec3(.03):vec3(1.); c=mix(c,vec3(1.,.15,.2),smoothstep(.1,0.,abs(p.y+.55*sin(t*.4)))); }
        float dot2=smoothstep(.95,.45,length(fract(g*2.)-.5)*1.7); gl_FragColor=vec4(c*(.35+.95*k)*mix(.75,1.,dot2)*(.7+.3*n.z)*1.35,1.); }` }), o = put(new THREE.SphereGeometry(46, 48, 32), m, x, ground(x, z) + 35, z); group.add(o); beats.push((s) => { U.t.value = s; }); taken.push({ x, z, r: 48 }); skip.push([x, z, 60]); t.raise(at, 48, (g) => g.add(put(cyl(47, 49, 3, 44), dark, 0, 1.5, 0), put(new THREE.TorusGeometry(47.6, 0.3, 5, 60).rotateX(Math.PI / 2), lume('#7fd0ff', 2.5), 0, 3.2, 0))); } }
    yield; // la torre di ferro a quattro gambe
    t.raise(t.free(261, -296, 17), 17, (g) => { const m = mat('#a8764a', 0.5, 0.4), hot = lume('#ffb860', 1.5), H = 82, w = (y) => 14 * (1 - y / H) ** 1.75 + 0.7; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { g.add(t.pipe(Array.from({ length: 12 }, (_, i) => { const y = i / 11 * H; return [sx * w(y), y, sz * w(y)]; }), 0.62, m, 22, 5)); } for (let i = 0; i < 26; i++) { const y = 3 + i * 3, a = w(y), b = w(y + 3); for (const s of [-1, 1]) g.add(t.pipe([[-a, y, s * a], [b, y + 3, s * b]], 0.16, hot, 1, 4), t.pipe([[a, y, s * a], [-b, y + 3, s * b]], 0.16, m, 1, 4), t.pipe([[s * a, y, -a], [s * b, y + 3, b]], 0.16, hot, 1, 4), t.pipe([[s * a, y, a], [s * b, y + 3, -b]], 0.16, m, 1, 4)); } for (const y of [18, 40]) g.add(put(box(w(y) * 2 + 4, 1.6, w(y) * 2 + 4), m, 0, y, 0), put(box(w(y) * 2 + 4.2, 0.4, w(y) * 2 + 4.2), hot, 0, y + 1, 0)); g.add(put(cyl(0.1, 0.4, 9, 6), lume('#fff0c0', 3), 0, H + 4, 0)); });
    t.wheel(t.free(551, -115, 26), 40, { light: '#ff5fd0', n: 26 }); yield;
    // le fontane davanti all'albergo ad arco
    { const at = t.free(285, -406, 24); if (at) { const r = k.toRoad(...at), c = Math.cos(r), s = Math.sin(r); t.raise(at, 26, (g) => g.add(put(cyl(1, 1, 0.8, 44).scale(38, 1, 15), mat('#e8dcc0'), 0, 0.3, 0), put(cyl(1, 1, 0.9, 44).scale(37, 1, 14.2), mat('#1f5f8c', 0.05, 0.2), 0, 0.34, 0))); t.jets(Array.from({ length: 46 }, (_, i) => { const u = (i / 45 - 0.5) * 62, v = Math.sin(i * 0.42) * 6; return [at[0] + u * c + v * s, at[1] - u * s + v * c, 10 + 9 * Math.abs(Math.sin(i * 0.31))]; }), '#fff0d0', ground(at[0], at[1])); } }
    yield; // la piramide nera col raggio verso il cielo
    t.raise(t.free(-330, -250, 34), 34, (g) => { g.add(put(cyl(0.1, 42, 40, 4).rotateY(Math.PI / 4), mat('#16181d', 0.15, 0.6), 0, 20, 0)); for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(t.pipe([[sx * 29.7, 0.4, sz * 29.7], [0, 40, 0]], 0.3, lume('#ffe8b0', 2), 1, 4)); g.add(put(cyl(1.6, 0.8, 190, 10, true), new THREE.MeshBasicMaterial({ color: '#bcd8ff', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), 0, 134, 0)); });
    // insegne al neon lungo il viale
    const names = [['#ff3b6b', '#ffd21f'], ['#37c8ff', '#ff5fd0'], ['#ffb020', '#ff3b3b'], ['#8cff5a', '#37c8ff']]; let made = 0; for (let d = 90; d < L - 90 && made < 18; d += 74) for (const s of [1, -1]) { const p = track.at(d, s * (wall + 8)); if (D(p.x, p.z) < wall + 7 || P(p.x, p.z) > -0.2 || taken.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 5)) continue; const [a, b] = names[made % 4], h = 13 + (made * 5) % 9, kind = made % 3; made++; t.raise([p.x, p.z], 4.5, (g) => { g.add(put(cyl(0.45, 0.6, h, 8), dark, 0, h / 2, 0)); if (kind === 0) { g.add(put(box(8, 5, 0.8), dark, 0, h, 0)); for (const [w, q] of [[8.3, a], [6.6, b]]) for (const y of [-1, 1]) g.add(put(box(w, 0.28, 1), lume(q, 2.6), 0, h + y * (w > 7 ? 2.6 : 1.7), 0)); for (let i = -2; i <= 2; i++) g.add(put(ball(0.5, 10, 8), lume(i % 2 ? a : b, 3), i * 1.4, h, 0.5)); } else if (kind === 1) { for (let i = 0; i < 5; i++) { const q = i / 5 * 6.283 + 1.57; g.add(put(box(0.6, 4.6, 0.6), lume(a, 2.6), Math.cos(q) * 2, h + 1 + Math.sin(q) * 2, 0, [0, 0, q - 1.57])); } g.add(put(new THREE.TorusGeometry(4, 0.2, 6, 34), lume(b, 2.6), 0, h + 1, 0)); } else g.add(put(box(3, 9, 0.8), dark, 0, h, 0), ...[-3, -1, 1, 3].map((y, i) => put(new THREE.TorusGeometry(1, 0.2, 6, 20), lume(i % 2 ? a : b, 2.8), 0, h + y, 0.5))); }); if (made % 5 === 0) yield; }
    // Le insegne al neon: totem alti ai lati del viale, ognuno col suo disegno.
    const NEON = ['#ff4fa0', '#4fd0ff', '#ffc14a', '#a86bff', '#58f0a8'].map((c) => k.std(c, { emissive: c, emissiveIntensity: 2.2 })), buio = mat('#1b1824');
    for (let i = 0; i < 34; i++) {
      const s = i % 2 ? 1 : -1, d = L * (0.02 + (i / 34) * 0.96), q = track.at(d, s * (wall + 6.2)); if (k.curve(d) > 0.006 || taken.some((v) => Math.hypot(v.x - q.x, v.z - q.z) < v.r * 0.8 + 3) || D(q.x, q.z) < wall + 5 || P(q.x, q.z) > -0.05 || k.place.buildings.some((b) => Math.hypot(b.x - q.x, b.z - q.z) < Math.sqrt(b.area) * 0.6 + 2)) continue;
      const h = 15 + (i * 7) % 11, a = NEON[i % 5], b = NEON[(i + 2) % 5], back = track.at(d - 60), g = new THREE.Group(); g.position.set(q.x, ground(q.x, q.z), q.z); g.rotation.y = Math.atan2(back.x - q.x, back.z - q.z); g.add(put(box(1.1, h, 1.1), buio, 0, h / 2 - 1, 0), put(box(5.4, 6.4, 0.9), buio, 0, h + 1, 0));
      for (const x of [-2.7, 2.7]) g.add(put(box(0.22, 6.6, 0.22), a, x, h + 1, 0.5)); for (const y of [-2.2, 4.2]) g.add(put(box(5.6, 0.22, 0.22), a, 0, h + y, 0.5));
      if (i % 4 === 0) for (let j = 0; j < 3; j++) g.add(put(box(1.5, 1.5, 0.2), NEON[(i + j) % 5], 0, h - 0.8 + j * 1.8, 0.55, [0, 0, Math.PI / 4])); else if (i % 4 === 1) g.add(put(new THREE.TorusGeometry(1.7, 0.2, 6, 24), b, 0, h + 1, 0.55), put(ball(0.6, 12, 8), a, 0, h + 1, 0.55)); else if (i % 4 === 2) for (const [x, y, r] of [[-0.9, 0, 0.9], [0.9, 0, -0.9]]) for (const u of [-1.2, 0.8, 2.8]) g.add(put(box(2.2, 0.26, 0.2), b, x, h + y + u, 0.55, [0, 0, r])); else for (let j = 0; j < 4; j++) g.add(put(box(3.8 - j * 0.8, 0.5, 0.2), NEON[(i + j) % 5], 0, h - 1 + j * 1.35, 0.55));
      for (let y = 1; y < h - 3; y += 2.2) g.add(put(box(1.3, 0.16, 1.3), y % 4 < 2 ? a : b, 0, y, 0)); const o = k.bake(g); o.position.copy(g.position); o.rotation.copy(g.rotation); group.add(o); taken.push({ x: q.x, z: q.z, r: 3 });
    }
    yield* fine();
  },
};
