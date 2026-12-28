import { loggia, reticolo, anello, gara, circuito, bianco, acciaio } from './codex-comuni.js';

const ambiente = {
  nome: 'LUSAIL', luogo: 'QATAR', livrea: ['#57243d', '#f4eee3', '#792744'], bandiera: ['#88233f'],
  seme: 849, alberi: 220, altezza: 14, palme: true, righe: 0,
  filari: [[-101, -184, -226, -208, 1], [55, -34, 52, 298, 1]],
  cielo: ['#3a3b54', '#191f38', '#080f1c'], suolo: ['#a08969', '#ba9f74', '#cdb387'],
  asfalto: ['#3e4148', '#62636a'], luce: { sun: ['#edeef6', 3.55], hemi: ['#cbd4e5', '#747488', 1.8],
    fog: ['#28273e', 124, 735], env: 0.69 },
  ricetta: { seats: ['#782541', '#e1dace'], tint: { d: ['#c1a684', 0.48] }, runoff: '#6c2243',
    curb: ['#ece8df', '#772744'], tyres: ['#823044', '#f2eee5'] },
};

export default {
  ricetta: (w) => gara(w, ambiente),
  *arredo(k) {
    const { sito, fila, fine, bandiera, insegna } = circuito(k, ambiente); yield;
    fila(-43, -95, 12, 16, (s) => {
      loggia(s, 11, -1, 16, 11, '#7b1d3f');
      s.box('#fffade', 22, 15, 0, 0.5, 0.21, 16);
    });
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
    for (let i = 0; i < 96; i++) {
      const d = k.L * i / 96, lato = i % 2 ? 1 : -1;
      const p = k.track.at(d, lato * k.place.f * 25), s = sito(p.x * k.place.f, p.z, 3, true);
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
    fila(45, -140, 18, 15, (s, i) => {
      if (i % 3 === 1) bandiera(s, 0, 21.6, 0, 6.3);
      anello(s, -9, 15, '#831937');
      reticolo(s, 0, 21.6, 0, -28, 0, 1.4, bianco);
      for (let j = -6; j <= 6; j += 3) {
        s.box('#fffade', -14, 21.4, j, 27, 0.18, 0.23);
        s.box('#c3b4af', -24, 22, j, 9, 0.7, 3);
      }
      s.box('#fffade', -28.5, 22, 0, 0.25, 0.35, 15);
      s.box(acciaio, 0, 9, 0, 1, 26, 1);
      s.box('#842046', -8, 22, 0, 26, 1, 15);
      s.box('#fffade', -21, 22, 0, 0.5, 1, 15);
      s.trave(bianco, 0.4, [0, 12, 0], [-16, 22, 0]);
    });
    const stadio = sito(218, -281, 77);
    if (stadio) {
      // Fori e nervature dei pannelli dorati della facciata.
      const pannello = k.face(256, 512, (c) => {
        const g = c.createLinearGradient(0, 0, 0, 512);
        g.addColorStop(0, '#fbd78a'); g.addColorStop(0.52, '#b5752e'); g.addColorStop(1, '#f9c365');
        c.fillStyle = g; c.fillRect(0, 0, 256, 512);
        c.fillStyle = '#482e22';
        for (let y = 0; y < 512; y += 14) for (let x = 0; x < 256; x += 16) {
          c.beginPath(); c.arc(x + y % 4 * 4, y, 5, 0, 2 * Math.PI); c.fill();
        }
      });
      const oro = k.std('#edbe75', { map: pannello, emissiveMap: pannello, emissive: '#ffcb81', emissiveIntensity: 0.93 });
      stadio.disco('#92632b', 0, 8, 0, 65, 27, 65);
      for (let i = 0; i < 40; i++) {
        const a = Math.PI * i / 20;
        stadio.box(oro, 66 * Math.sin(a), 17, 66 * Math.cos(a), 11, 28, 2).rotation.set(0, a, 0);
        const punto = (t, y) => [67.5 * Math.sin(t), y, 67.5 * Math.cos(t)];
        for (const d of [-1, 1]) for (const y of [4, 17]) {
          stadio.trave('#ffe2a0', 0.38, punto(a, y), punto(a + d * Math.PI / 20, y + 13));
        }
        stadio.box('#fffade', 66 * Math.sin(a), 31, 66 * Math.cos(a), 11, 0.8, 2).rotation.y = a;
      }
    }
    for (let i = 0; i < 12; i++) {
      const s = sito(-110 + i * 22, -597 + k.rnd() * 54, 10);
      if (!s) continue;
      const h = 32 + k.rnd() * 69;
      s.box(s.pannello('vetri'), 0, h / 2 - 4, 0, 12, h + 8, 12);
      s.box('#fffade', 0, h, 0, 12.2, 0.76, 12.2);
      if (i % 2) s.box('#fffade', 3.4, h + 4, 0, 0.24, 9.4, 0.24);
      for (let j = 0; j < h; j += 8) s.box('#fffade', 0, j, 0, 12.2, 0.45, 12.2);
    }

    // Balconata illuminata sul lato box con fascia continua color granata.
    const sala = sito(-41, -119, 12);
    if (sala) {
      sala.libera();
      sala.box('#393645', 0, 4, 0, 17, 16, 27);
      for (let i = 0; i < 3; i++) {
        sala.box(sala.pannello('vetri'), 0, 10 + i * 4, 0, 21.6, 3.8, 29);
        sala.box('#782542', 0, 12 + i * 4, 0, 25.3, 0.6, 32);
        sala.box('#fffade', 0, 12.31 + i * 4, 0, 25.6, 0.14, 32.2);
      }
      insegna(sala, 0, 14, -14.65, 20, 2.49, Math.PI);
    }
    yield* fine();
  },
};
