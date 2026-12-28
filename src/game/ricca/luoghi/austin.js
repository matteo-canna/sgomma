import { loggia, reticolo, gara, circuito, bianco, vetro } from './codex-comuni.js';

const ambiente = {
  curve: [[0.064, 'T1'], [0.112, 'T2'], [0.163, 'THE ESSES'], [0.271, 'T7'], [0.352, 'T10'], [0.421, 'T11'], [0.648, 'T12'], [0.721, 'T15'], [0.807, 'T18'], [0.863, 'T19'], [0.914, 'T20']],
  ponti: [0.038, 0.529, 0.963],
  nome: 'AUSTIN', luogo: 'TEXAS', livrea: ['#202f52', '#eee8d9', '#b52935'], bandiera: ['#ece8de', '#bc2838'],
  seme: 704, alberi: 710, altezza: 12, nuvolosita: 0.49, sole: [-0.69, 0.63, 0.39],
  filari: [[-65, 217, 96, 238, 1], [402, -127, 620, 12, 0], [603, 432, 810, 490, 3]],
  cielo: ['#eee1cd', '#82abcf', '#326ba9'], suolo: ['#786e3c', '#9c9154', '#beae71'],
  luce: { sun: ['#ffe8c7', 3.92], fog: ['#dbd9d3', 165, 865] },
  ricetta: { seats: ['#242f5b', '#c32e35'], runoff: '#af2533', curb: ['#f4f1e7', '#b72b32'] },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, insegna } = circuito(k, ambiente); yield;
    fila(-43, -87, 11, 16, (s) => loggia(s, 11, -1, 16, 11, '#1e3657'));
    // Torre a traliccio, passerella e cascata di tubi rossi dietro il palco.
    const s = sito(189, -33, 18);
    if (s) {
      s.libera(); k.skip.push([...k.spot(183, -11.5), 12]); // la torre com'è nei dati: qui c'è quella vera
      const rosso = '#dd1829';
      for (const x of [-3, 3]) for (const z of [-3, 3]) {
        s.trave(bianco, 0.44, [x, -4, z], [x, 54, z]);
        for (let y = 0; y < 54; y += 6) s.trave(bianco, 0.19, [x, y, z], [-x, y + 6, z]);
      }
      // Scala a rampe alternate e parapetto del belvedere.
      s.box(vetro, 0, 22, 0, 2, 51, 2);
      for (let j = 0; j < 20; j++) {
        const d = j % 2 ? -1 : 1;
        s.box(bianco, 0, j * 2.45 + 1.22, 1.9 * d, 5.9, 0.3, 1.5).rotation.z = d * 0.43;
        s.box(bianco, 2.6 * d, (j + 1) * 2.45, 0, 1.2, 0.32, 5.3);
      }
      s.box(s.pannello('vetri'), 0, 51, 0, 12, 3, 10);
      for (let j = -5; j <= 5; j++) s.box(bianco, j, 51, 5, 0.12, 3, 0.2);
      s.box(bianco, 0, 49, 0, 13, 1, 11);
      for (let i = -10; i <= 10; i++) {
        const x = i * 0.52, path = [[x, 55, 7], [x, 55, -3], [x, 53, -6], [x, 18, -6], [x * 1.4, 13, -7], [x * 2, 10, -13]];
        for (let j = 1; j < path.length; j++) s.trave(rosso, 0.22, path[j - 1], path[j]);
      }
      s.box('#292b35', 0, 2, -10, 21, 15, 7);
      reticolo(s, -11, 9, -14, 22, 0, 1.4, bianco);
      for (const x of [-10, 10]) {
        s.box('#1c2028', x, 5, -14, 1.5, 6, 1);
        for (let y = 3; y <= 7; y++) s.box('#45464b', x, y, -14.6, 1.4, 0.14, 0.2);
      }
      for (let j = -8; j <= 8; j++) {
        const a = j * 0.134, t = sito(189 + 41 * Math.sin(a), -43 - 41 * Math.cos(a), 6, true);
        if (!t) continue;
        t.g.rotation.y = -a * k.place.f;
        for (let i = 0; i < 5; i++) {
          t.box('#676666', 0, i * 0.42 - 1, 3 - i * 1.4, 5.5, 3 + i * 0.84, 1.5);
          t.box(i % 2 ? '#373e4c' : '#892832', 0, i * 0.84 + 0.8, 3 - i * 1.4, 5, 0.67, 1);
        }
      }
      // Croci laterali e belvedere aggettante tra i tubi rossi.
      for (let y = 0; y <= 48; y += 6) for (const x of [-3, 3]) {
        s.trave(bianco, 0.13, [x, y, -3], [x, y + 6, 3]);
        s.trave(bianco, 0.13, [x, y, 3], [x, y + 6, -3]);
      }
      s.box('#313e4e', 0, 48.66, 0, 13.6, 0.55, 11.6);
      s.box(rosso, 0, 52.75, 0, 14, 0.64, 12);
      for (const z of [-5, 5]) {
        s.box(bianco, 0, 50.35, z, 14.2, 0.18, 0.21);
        for (let i = -6; i <= 6; i += 2) s.box(bianco, i, 50.16, z, 0.12, 2.4, 0.18);
      }
      s.box(rosso, 0, 9.6, -10, 23, 0.9, 8);
    }
    // Alle esse e sulla salita, torrette con la bandiera del Texas.
    for (let i = 0; i < 19; i++) {
      const q = k.track.at(k.L * (0.035 + i * 0.012), (42 + i % 2 * 4) * k.place.f);
      const s = sito(q.x * k.place.f, q.z, 3.2, true);
      if (!s) continue;
      s.box('#364052', 0, 0.6, 0, 2.25, 4.4, 2.25);
      bandiera(s, 0, 2.7, 0, 9.55);
    }
    const palco = sito(186, -29, 6);
    if (palco) {
      insegna(palco, 3, 8, -18.4, 16, 1.94, Math.PI);
      for (let x = -6; x <= 6; x += 2) palco.box('#ddd8bc', x + 3, 9, -18.25, 0.61, 0.45, 0.6);
    }
    const arrivo = sito(-41, 106, 13);
    if (arrivo) {
      arrivo.libera();
      arrivo.box('#515763', 0, 5, 0, 16, 16, 21);
      for (const y of [10, 14, 18]) {
        arrivo.box(arrivo.pannello('vetri'), 0, y, 0, 17.8, 3.81, 21.2);
        arrivo.box(bianco, 0, y + 1.93, 0, 19.2, 0.48, 23);
      }
      arrivo.box('#b32c37', 0, 20.52, 0, 20, 0.74, 24);
      bandiera(arrivo, 0, 20.8, 0, 6.6);
    }
    yield* fine();
    // Stelle e strisce sulle superfici già presenti nelle vie di fuga.
    const materiali = new Set();
    for (const { material: m } of k.group.children) {
      if (m?.polygonOffsetFactor !== -2 || m.roughness !== 1 || materiali.has(m)) continue;
      materiali.add(m);
      k.hook(m, { key: 'austin-stelle', color: `
        vec2 stella=vec2(2.*(vUvFuga.x-.52),3.7*(fract(vUvFuga.y)-.5));
        float a=atan(stella.x,stella.y);
        float petalo=cos(floor(.5+a*5./6.28318)*1.256637-a);
        float r=length(stella)*petalo;
        float punta=length(stella)*cos(mod(a,1.256637)-.628318);
        float segno=smoothstep(.115,.145,.193+1.05*r-1.42*punta);
        vec3 fondo=mix(vec3(.026,.067,.21),vec3(.58,.038,.045),step(.51,fract(vUvFuga.y*.25+vUvFuga.x*.14)));
        float bordo=step(.93,vUvFuga.x)+step(vUvFuga.x,.06);
        diffuseColor.rgb=mix(fondo,vec3(.79,.77,.71),max(bordo,segno))*(.84+.23*n2(vW.xz*9.));
      ` });
      const base = m.onBeforeCompile;
      m.onBeforeCompile = (shader, renderer) => {
        base(shader, renderer);
        shader.vertexShader = 'varying vec2 vUvFuga;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvUvFuga=uv;');
        shader.fragmentShader = 'varying vec2 vUvFuga;\n' + shader.fragmentShader;
      };
    }
  },
};
