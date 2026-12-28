import { loggia, reticolo, cantiere, bianco, acciaio, boxVetrati } from './codex-comuni.js';

// La traiettoria segue l'apice e si allarga prima della frenata.
// Attributi aggiunti alla sola superficie locale, senza spostarne i vertici.
function usura(k) {
  const { curv, step } = k.track, n = curv.length;
  const curva = (d) => {
    let c = 0;
    for (let j = -6; j <= 6; j++) c += curv[(Math.round(d / step) + j + n) % n] * (7 - Math.abs(j));
    return Math.tanh(c * 1.25);
  };
  for (const o of k.group.children) {
    const m = o.material, key = m?.customProgramCacheKey?.();
    if (key !== 'strada-asfalto-0') continue;
    const uv = o.geometry.attributes.uv, metri = k.L / Math.round(k.L / 16);
    const dati = new Float32Array(2 * uv.count);
    for (let i = 0; i < uv.count; i++) {
      const d = uv.getY(i) * metri, avanti = curva(d + 42), qui = curva(d);
      dati[i * 2] = 0.5 + 0.26 * qui - 0.12 * avanti - 0.08 * curva(d - 35);
      dati[i * 2 + 1] = Math.max(0, Math.abs(avanti) - Math.abs(qui) * 0.6);
    }
    o.geometry.setAttribute('solco', new k.THREE.BufferAttribute(dati, 2));
    const base = m.onBeforeCompile;
    m.customProgramCacheKey = () => key + '-silverstone';
    m.onBeforeCompile = (shader, renderer) => {
      base(shader, renderer);
      shader.vertexShader = 'attribute vec2 solco; varying vec2 vSolco;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSolco=solco;');
      shader.fragmentShader = 'varying vec2 vSolco;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        float vicino=1.-smoothstep(18.,95.,distance(vW,cameraPosition));
        float dx=vMapUv.x-vSolco.x;
        float gomma=exp(-dx*dx*46.);
        float frenata=abs(abs(dx+.012*sin(vMapUv.y*1.6))-.046);
        float scia=1.-smoothstep(.004,.016,frenata);
        float righe=n2(vec2(dx*290.,vMapUv.y*1.9))-.5;
        float graniglia=n2(vW.xz*26.)-.5;
        diffuseColor.rgb*=1.08-.38*gomma-.51*vSolco.y*scia+vicino*(graniglia*.36+gomma*righe*.19);
      `);
    };
  }
}

// Chiome a più strati. Due sagome incrociate per ogni albero della fascia lontana.
function filari(k, sito) {
  const T = k.THREE, r = k.seeded(132), piano = new T.PlaneGeometry();
  const foglie = [0, 1, 2].map((tipo) => {
    const map = k.face(512, 512, (ctx) => {
      ctx.fillStyle = '#443d30'; ctx.fillRect(247, 185, 18, 327);
      for (let j = 0; j < 140; j++) {
        const a = r() * 6.283, d = Math.sqrt(r()), x = 256 + Math.sin(a) * d * 190;
        const y = 206 + Math.cos(a) * d * 153 + r() * 30;
        ctx.strokeStyle = '#393622'; ctx.lineWidth = 2 + r() * 3;
        ctx.beginPath(); ctx.moveTo(256, 350); ctx.lineTo(x, y); ctx.stroke();
        const luminosita = 17 + r() * 10 + (320 - y) * 0.035;
        for (let q = 0; q < 105; q++) {
          const t = r() * 6.283, rad = Math.sqrt(r()) * 48, dy = Math.cos(t) * rad;
          ctx.fillStyle = 'hsl(' + (78 + tipo * 9) + ',35%,' + (luminosita - dy * 0.31 + r() * 6) + '%)';
          ctx.beginPath(); ctx.arc(x + Math.sin(t) * rad, y + dy, 3 + r() * 9, 0, 6.284); ctx.fill();
        }
      }
    });
    return new T.MeshLambertMaterial({ map, alphaTest: 0.42, side: T.DoubleSide });
  });
  function albero(p, i) {
    const s = sito(p.x * k.place.f, p.z, 5, true);
    if (!s) return;
    const h = 11 + r() * 13, w = 7 + r() * 7, ang = r() * Math.PI;
    for (const a of [ang, ang + Math.PI / 2]) {
      const m = k.put(piano, foglie[i % 3], 0, h / 2 - 1.5, 0);
      m.scale.set(w, h, 1); m.rotation.y = a; s.g.add(m);
    }
  }
  k.place.trees.forEach(albero);
  for (let j = 0; j < 215; j++) {
    const d = k.L * r(), lato = r() < 0.5 ? -1 : 1, offset = 58 + r() * 95;
    for (let i = 0; i < 10; i++) {
      const p = k.track.at(d + i * 6, lato * (offset + r() * 13) * k.place.f);
      const zona = k.place.kind(p.x, p.z);
      if (zona !== 'f' && zona !== 'g' && zona !== 's') continue;
      if (zona !== 'f' && j % 3 !== 0) continue;
      albero(p, i);
    }
  }
}

// Individua il lato esterno delle tribune già collocate lungo il tracciato.
function tribune(k, sito) {
  const { x, z, N } = k.track;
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
    // Fascia anteriore e sottotetto in lamiera con correnti a vista.
    // Schermo frangivento, fascia di bordo e staffe dei proiettori.
    b('#343c43', -8.2, 13.45, 0, 0.45, 1.45, 36.9);
    for (let i = -16; i <= 16; i += 4) {
      b('#8c959b', -8.5, 13.6, i, 0.26, 1.55, 0.15);
      b('#262d31', -8.8, 13.1, i, 0.68, 0.34, 1.8);
      b('#c8c9bc', -9.13, 13.06, i, 0.06, 0.18, 1.62);
    }
    b('#303943', -9, 14.6, 0, 0.6, 1.05, 37);
    b('#d5dad8', -9.35, 15, 0, 0.2, 0.18, 37);
    b('#62686b', -0.5, 14.9, 0, 17.5, 0.32, 37).rotation.z = -0.045;
    for (let i = 0; i < 7; i++) b('#333a3e', i * 2.5 - 8, 14.5 - i * 0.11, 0, 0.16, 0.25, 37);
    for (const a of [-17, -6, 6, 17]) {
      const pos = [p.x + 7 * Math.cos(angolo) * k.place.f + a * Math.sin(angolo) * k.place.f, p.z - 7 * Math.sin(angolo) + a * Math.cos(angolo)];
      if (k.D(...pos) < k.wall + 3) continue;
      b('#475159', 7, 5, a, 0.54, 19, 0.58);
      s.trave('#42484c', 0.17, [7, 9, a], [-7, 14, a]);
      for (let j = 0; j < 5; j++) {
        const h = (u) => 11.6 + u * 0.44;
        s.trave('#8d9597', 0.085, [6 - j * 2.5, j % 2 ? 14 : h(j), a], [3.5 - j * 2.5, j % 2 ? h(j + 1) : 14, a]);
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
      const v = 229 + (f[i] - f[(i + 7 * N) % f.length]) * 85;
      img.data.set([v, v + 3, v + 8, (f[i] + 0.08) * 345], i * 4);
    }
    ctx.putImageData(img, 0, 0);
  });
  const mat = new T.MeshBasicMaterial({ map, side: T.BackSide, transparent: true, depthWrite: false, fog: false });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = viewMatrix * vec4(cameraPosition + transformed, 1.);
      gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      diffuseColor.a *= .85*(1.-smoothstep(.26,.49,length(vMapUv-.5)));`);
  };
  const cielo = new T.Mesh(new T.PlaneGeometry(1460, 1460).rotateX(-Math.PI / 2).translate(0, 112, 0), mat);
  cielo.frustumCulled = false; cielo.renderOrder = -10;
  k.group.add(cielo);
}

export default {
  ricetta: (w) => ({
    seats: ['#323f56', '#586779'], crowd: ['#3b4e66', '#8d3635', '#d2cfc0', '#263546', '#74675b'],
    ads: [['#1a243a', '#dddeda', 'SILVERSTONE'], ['#222d43', '#e3e1d9', '◆ ◆ ◆'], ['#24324b', '#eaeae5', 'BRITAIN'], ['#e1e2db', '#263343', 'SILVERSTONE']],
    road: { ...w.road, c: ['#403f40', '#62605d'], rough: 0.72, line: '#ebeae3' },
    curb: ['#edebe3', '#282c32'], tyres: ['#303438', '#d9dad2'], runoff: '#487761',
    sun: [-0.73, 0.59, -0.34], clouds: null,
    sky: { ...w.sky, low: '#e5e3db', mid: '#92b2cd', high: '#5882ac' },
    light: { ...w.light, hemi: ['#d4def0', '#9d967e', 1.26], sun: ['#fff0d6', 3.65], fog: ['#d3d9dc', 115, 680] },
    ground: { ...w.ground, c: ['#596434', '#76813f', '#99a553'], stripe: 0.095 },
    tint: { o: ['#9a9b5b', 0.55], g: ['#758544', 0.35] },
    wood: { ...w.wood, n: 130, of: w.wood.of.map((albero) => ({ ...albero, c: ['#405230', '#627439', '#455e34'] })) },
  }),
  arredo(k) {
    const { sito, fila, fine } = cantiere(k);
    usura(k);
    tribune(k, sito);
    // Ala spezzata sopra la vetrata dei box.
    fila(-44, -138, 14, 18, (s, i) => {
      boxVetrati(s, -1, 18, 14, '#263340');
      // I garage comuni terminano prima delle logge.
      if ((i < 4 || i > 11) && k.D(...k.spot(-33, -138 + i * 18)) > k.wall + 15) {
        s.box('#495057', 11, 3, 0, 13, 14, 18);
        s.box(s.pannello('vetri'), 17.6, 8, 0, 0.4, 3.2, 18);
        for (const z of [-18 / 4, 18 / 4]) {
          s.box('#252e36', 17.6, 2, z, 0.45, 6, 18 / 2 - 0.6);
          for (let j = 0; j < 5; j++) s.box(acciaio, 17.9, j + 0.4, z, 0.15, 0.12, 18 / 2 - 0.6);
        }
      }
      loggia(s, 12, -1, 18, 11, '#38434c');
      const picco = [3, 4, 6, 5, 7, 10, 5][i >> 1], segno = i % 2 ? -1 : 1;
      const angolo = -segno * Math.atan(picco / 18);
      for (const x of [19, 25, 27]) s.box(x === 27 ? bianco : '#25313a', x, 15 + picco / 2, 0, 0.44, 1.5, Math.hypot(18, picco)).rotation.x = angolo;
      // Lamelle del sottotetto, giunti e vetri inclinati sotto le punte.
      for (let j = 0; j < 11; j++) {
        s.box('#495057', 21 + j * 0.58, 14.45 + picco / 2, 0, 0.13, 0.2, Math.hypot(18, picco)).rotation.x = angolo;
      }
      for (let j = -8; j <= 8; j += 2) {
        const h = picco * (9 + j * segno) / 18;
        s.box('#9da4a6', 20.48, 15 + h / 2, j, 0.24, h, 0.13);
      }
      reticolo(s, 1, 14.5 + picco, 8.8 * segno, 26, 0, 1.4, acciaio);
      for (let j = 0; j < 6; j++) {
        const h = picco * (j + 0.5) / 6;
        s.box(j % 2 ? '#435868' : '#354b59', 20, 15 + h / 2, (j - 2.5) * 3 * segno, 0.6, h, 3);
      }
      s.box(bianco, 10, 15 + picco / 2, 0, 34, 1, Math.hypot(18, picco)).rotation.x = -segno * Math.atan(picco / 18);
      for (const x of [0, 12]) s.trave(acciaio, 0.38, [0, 12, 0], [x, 14 + picco, 9 * segno]);
    });
    for (const [x, z] of [[-315, 235], [-190, -310], [-650, -490], [-60, 98]]) {
      for (let i = 0; i < 48; i++) {
        const s = sito(x + i % 8 * 8, z + Math.floor(i / 8) * 7, 4, true);
        if (s) for (const d of [-1, 1]) s.box(['#33507a', '#eb6633', '#dbd8bb'][i % 3], d, 0.8, 0, 3.7, 0.15, 4).rotation.z = -d * 0.88;
      }
    }
    filari(k, sito);
    fine();
    velature(k);
  },
};
