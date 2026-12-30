// Catalogo completo di suoni "Formula Folle" in stile Mario Kart 8 / Switch (sintesi MK-Studio).
// Ogni effetto è stratificato (attacco + corpo armonico + shimmer/aria) per un suono brillante, morbido e mai 8-bit.

const N = {
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5, Cs6: 1108.73, D6: 1174.66, Eb6: 1244.51, E6: 1318.51, F6: 1396.91, Fs6: 1479.98, G6: 1567.98, A6: 1760.0, B6: 1975.53, C7: 2093.0,
};

const SCALE_PIN = [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6];

/** Costruisce il dizionario completo degli effetti sonori su uno studio `s` (`makeStudio`). */
export function buildBank(s) {
  const { note, chord, burst, kick, formant } = s;

  /** Campanella/marimba lucida in stile UI Nintendo (FM breve + armonica cristallina). */
  const chime = (f, len = 0.14, { vol = 0.17, at = 0, rev = 0.24, pan = 0, jitter = 0.015 } = {}) => {
    note(f, len, { type: 'sine', vol, at, attack: 0.003, decay: len * 0.55, sustain: 0.25, release: len * 0.45, fmRatio: 2.0, fmDepth: f * 0.42, jitter, pan, revSend: rev });
    note(f * 2, len * 0.6, { type: 'sine', vol: vol * 0.28, at, attack: 0.002, release: len * 0.55, jitter, pan, revSend: rev * 1.2 });
  };

  /** Ottoni synth festosi in stile fanfara Mario Kart. */
  const brass = (f, len, { vol = 0.15, at = 0, rev = 0.3, pan = 0 } = {}) => {
    note(f, len, { type: 'sawtooth', vol, at, attack: 0.014, decay: 0.08, sustain: 0.72, release: 0.06, cut: f * 1.6, cutTo: f * 4.4, q: 1.5, detune: 8, pan, revSend: rev });
    note(f * 0.5, len, { type: 'triangle', vol: vol * 0.45, at, attack: 0.012, release: 0.06, pan, revSend: rev * 0.6 });
  };

  const bank = {
    // =========================================================================
    // 1. UI, MENU, MODALI, PIN & GARAGE
    // =========================================================================
    hover: () => {
      note(1280, 0.026, { type: 'sine', to: 1520, vol: 0.045, attack: 0.002, release: 0.022, jitter: 0.03, revSend: 0.08 });
    },
    clic: () => {
      note(660, 0.055, { type: 'triangle', to: 980, vol: 0.14, attack: 0.002, release: 0.045, fmRatio: 2, fmDepth: 140, jitter: 0.025, revSend: 0.14 });
      burst(0.018, { from: 2800, to: 1900, vol: 0.055, q: 2, revSend: 0.06 });
    },
    tocco: () => bank.clic(),
    conferma: () => {
      chime(N.C6, 0.11, { vol: 0.16, at: 0, pan: -0.15 });
      chime(N.G6, 0.18, { vol: 0.18, at: 0.052, pan: 0.15, rev: 0.32 });
      note(N.E5, 0.09, { type: 'triangle', to: N.G5, vol: 0.1, at: 0.02, revSend: 0.18 });
    },
    annulla: () => {
      note(N.G5, 0.085, { type: 'triangle', to: N.E5, vol: 0.14, at: 0, attack: 0.003, fmRatio: 1.5, fmDepth: 90, revSend: 0.18 });
      note(N.D5, 0.13, { type: 'sine', to: N.B4, vol: 0.14, at: 0.055, attack: 0.004, release: 0.09, revSend: 0.22 });
      burst(0.06, { from: 1600, to: 620, vol: 0.045, at: 0.01, q: 1.3, revSend: 0.1 });
    },
    errore: () => {
      note(215, 0.11, { type: 'sawtooth', to: 175, vol: 0.14, at: 0, cut: 780, cutTo: 420, q: 2.2, revSend: 0.1 });
      note(170, 0.18, { type: 'sawtooth', to: 122, vol: 0.15, at: 0.095, cut: 620, cutTo: 290, q: 2.2, revSend: 0.12 });
      kick(130, 68, 0.1, { vol: 0.15, at: 0.095 });
    },
    vuoto: () => {
      note(310, 0.07, { type: 'triangle', to: 210, vol: 0.15, attack: 0.002, release: 0.055, revSend: 0.08 });
      note(230, 0.08, { type: 'sine', to: 165, vol: 0.12, at: 0.045, revSend: 0.08 });
    },
    on: () => {
      chime(N.E5, 0.075, { vol: 0.13, at: 0 });
      chime(N.B5, 0.13, { vol: 0.16, at: 0.042, rev: 0.26 });
    },
    off: () => {
      note(N.A5, 0.065, { type: 'sine', to: N.E5, vol: 0.12, at: 0, revSend: 0.12 });
      note(N.D5, 0.09, { type: 'triangle', to: N.C5, vol: 0.12, at: 0.04, revSend: 0.12 });
    },
    scelta: () => {
      chime(N.A5, 0.09, { vol: 0.14, jitter: 0.03, rev: 0.2 });
    },
    sceltaSu: () => {
      chime(N.C6, 0.085, { vol: 0.14, jitter: 0.02, rev: 0.2 });
    },
    sceltaGiu: () => {
      chime(N.G5, 0.085, { vol: 0.13, jitter: 0.02, rev: 0.18 });
    },
    apri: () => {
      burst(0.11, { from: 600, to: 2400, vol: 0.065, q: 1.5, revSend: 0.2 });
      chime(N.G5, 0.09, { vol: 0.11, at: 0.015 });
      chime(N.D6, 0.14, { vol: 0.12, at: 0.05, rev: 0.26 });
    },
    chiudi: () => {
      burst(0.09, { from: 2100, to: 520, vol: 0.06, q: 1.5, revSend: 0.14 });
      note(N.D6, 0.07, { type: 'sine', to: N.G5, vol: 0.1, at: 0.01, revSend: 0.16 });
    },
    cancella: () => {
      note(480, 0.055, { type: 'triangle', to: 320, vol: 0.12, revSend: 0.1 });
    },
    accedi: () => {
      [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => chime(f, i === 3 ? 0.34 : 0.12, { vol: 0.16, at: i * 0.062, rev: 0.34 }));
      chord([N.C5, N.G5, N.E6], 0.32, { type: 'triangle', vol: 0.11, at: 0.19, revSend: 0.35 });
    },
    colore: () => {
      burst(0.075, { from: 1500, to: 4200, vol: 0.07, q: 2.2, revSend: 0.22 });
      chime(N.E6, 0.1, { vol: 0.13, at: 0.01 });
      chime(N.A6, 0.14, { vol: 0.11, at: 0.055, rev: 0.3 });
    },
    'garage-kart': () => {
      kick(170, 75, 0.08, { vol: 0.18 });
      burst(0.05, { from: 2600, to: 1400, vol: 0.1, q: 3.5, at: 0.02 });
      chime(N.A5, 0.11, { vol: 0.13, at: 0.055 });
    },
    'garage-parte': () => {
      note(540, 0.06, { type: 'sine', to: 1120, vol: 0.15, attack: 0.002, revSend: 0.2 });
      chime(N.D6, 0.12, { vol: 0.13, at: 0.04, rev: 0.25 });
    },
    dado: () => {
      [N.G5, N.A5, N.B5, N.D6].forEach((f, i) => note(f, 0.045, { type: 'triangle', vol: 0.12, at: i * 0.048, fmRatio: 2.5, fmDepth: 160, revSend: 0.15 }));
      chord([N.C6, N.E6, N.G6], 0.26, { type: 'sine', vol: 0.17, at: 0.2, fmRatio: 2, fmDepth: 220, revSend: 0.35 });
    },
    logo: () => {
      note(95, 0.22, { type: 'sawtooth', to: 250, vol: 0.13, cut: 500, cutTo: 1800, detune: 10, revSend: 0.16 });
      [N.G5, N.C6, N.E6, N.G6].forEach((f, i) => chime(f, 0.22, { vol: 0.14, at: 0.04 + i * 0.045, rev: 0.35 }));
    },

    // =========================================================================
    // 2. LOBBY, PIANETI, VOTI & TRANSIZIONI
    // =========================================================================
    entra: () => {
      // Arrivo in lobby stile Mario Kart: arpeggio brillante + mini sgasata di kart
      note(110, 0.18, { type: 'sawtooth', to: 210, vol: 0.08, cut: 420, cutTo: 1100, detune: 8, revSend: 0.14 });
      [N.E5, N.G5, N.B5, N.E6].forEach((f, i) => chime(f, i === 3 ? 0.28 : 0.1, { vol: 0.15, at: i * 0.055, pan: (i - 1.5) * 0.18, rev: 0.3 }));
    },
    'entra-capo': () => {
      bank.entra();
      brass(N.E5, 0.26, { vol: 0.12, at: 0.16, rev: 0.34 });
      chime(N.B6, 0.28, { vol: 0.11, at: 0.21, rev: 0.38 });
    },
    esce: () => {
      note(N.E5, 0.12, { type: 'triangle', to: N.C5, vol: 0.13, at: 0, revSend: 0.22 });
      note(N.C5, 0.2, { type: 'sine', to: N.G4, vol: 0.13, at: 0.09, revSend: 0.26 });
      burst(0.14, { from: 1200, to: 380, vol: 0.05, at: 0.04, revSend: 0.18 });
    },
    codice: () => {
      [N.G5, N.B5, N.D6, N.G6].forEach((f, i) => chime(f, i === 3 ? 0.28 : 0.09, { vol: 0.15, at: i * 0.055, rev: 0.3 }));
    },
    votato: () => {
      chime(N.F5, 0.08, { vol: 0.14, at: 0 });
      chime(N.C6, 0.16, { vol: 0.16, at: 0.055, rev: 0.28 });
    },
    voto: () => {
      chime(N.A5, 0.1, { vol: 0.15, rev: 0.24, jitter: 0.03 });
    },
    pronto: () => {
      chord([N.E5, N.Ab5, N.B5], 0.24, { type: 'triangle', strum: 0.04, vol: 0.17, fmRatio: 2, fmDepth: 160, revSend: 0.3 });
      chime(N.E6, 0.22, { vol: 0.14, at: 0.11, rev: 0.34 });
    },
    'tutti-pronti': () => {
      [N.C5, N.E5, N.G5].forEach((f, i) => brass(f, 0.32, { vol: 0.11, at: i * 0.045 }));
      chord([N.C6, N.E6, N.G6, N.B6], 0.42, { type: 'sine', strum: 0.035, vol: 0.16, at: 0.12, fmRatio: 2, fmDepth: 220, revSend: 0.4 });
    },
    pianeta: () => {
      kick(110, 46, 0.22, { vol: 0.22 });
      burst(0.28, { from: 500, to: 3600, vol: 0.09, q: 1.2, revSend: 0.35 });
      chord([N.D5, N.Fs5, N.A5, N.D6], 0.46, { type: 'triangle', strum: 0.045, vol: 0.19, at: 0.04, detune: 8, revSend: 0.42 });
    },
    squadra: () => {
      for (let i = 0; i < 4; i++) burst(0.045, { from: 1400 + i * 320, to: 900, vol: 0.09, at: i * 0.055, q: 2.4 });
      brass(N.G4, 0.12, { vol: 0.13, at: 0.22 });
      brass(N.B4, 0.12, { vol: 0.13, at: 0.3 });
      chord([N.D5, N.G5, N.B5], 0.32, { type: 'sawtooth', vol: 0.15, at: 0.38, cut: 2200, detune: 8, revSend: 0.35 });
    },
    sipario: () => {
      kick(130, 38, 0.32, { vol: 0.24 });
      burst(0.36, { from: 320, to: 2600, vol: 0.18, q: 1.1, revSend: 0.36 });
      note(240, 0.34, { type: 'sine', to: 680, vol: 0.09, revSend: 0.35 });
    },
    siparioapre: () => {
      burst(0.36, { from: 2600, to: 380, vol: 0.16, q: 1.1, revSend: 0.35 });
      chord([N.G5, N.B5, N.D6], 0.36, { type: 'sine', strum: 0.03, vol: 0.12, at: 0.06, revSend: 0.4 });
    },

    // =========================================================================
    // 3. PARTENZA, GUIDA & FISICA IN GARA
    // =========================================================================
    count: () => bank.conto3(),
    conto3: () => {
      kick(160, 72, 0.1, { vol: 0.22 });
      note(N.G4, 0.24, { type: 'triangle', vol: 0.2, attack: 0.004, decay: 0.14, sustain: 0.4, fmRatio: 2, fmDepth: 190, revSend: 0.26 });
      note(N.G5, 0.16, { type: 'sine', vol: 0.1, attack: 0.003, revSend: 0.28 });
    },
    conto2: () => {
      kick(170, 76, 0.1, { vol: 0.23 });
      note(N.G4, 0.24, { type: 'triangle', vol: 0.22, attack: 0.004, decay: 0.14, sustain: 0.42, fmRatio: 2, fmDepth: 230, revSend: 0.28 });
      note(N.G5, 0.18, { type: 'sine', vol: 0.12, attack: 0.003, revSend: 0.3 });
    },
    conto1: () => {
      kick(185, 80, 0.11, { vol: 0.25 });
      note(N.A4, 0.26, { type: 'triangle', vol: 0.23, attack: 0.004, decay: 0.15, sustain: 0.45, fmRatio: 2, fmDepth: 280, revSend: 0.3 });
      note(N.A5, 0.2, { type: 'sine', vol: 0.13, attack: 0.003, revSend: 0.32 });
    },
    go: () => bank.via(),
    via: () => {
      kick(190, 48, 0.22, { vol: 0.32 });
      burst(0.32, { from: 900, to: 4200, vol: 0.14, q: 1.0, revSend: 0.3 });
      brass(N.G5, 0.52, { vol: 0.19, rev: 0.38 });
      chord([N.G5, N.B5, N.D6, N.G6], 0.56, { type: 'triangle', strum: 0.018, vol: 0.2, fmRatio: 2, fmDepth: 240, revSend: 0.4 });
    },
    derapa: () => {
      kick(145, 78, 0.075, { vol: 0.18 });
      burst(0.14, { from: 1300, to: 2300, vol: 0.14, q: 2.8, revSend: 0.14 });
      note(720, 0.09, { type: 'sine', to: 1080, vol: 0.08, revSend: 0.16 });
    },
    carica1: () => {
      // Mini-Turbo Blu
      chime(N.A5, 0.13, { vol: 0.16, rev: 0.26 });
      burst(0.08, { from: 2400, to: 4400, vol: 0.08, q: 2.2, revSend: 0.2 });
    },
    carica2: () => {
      // Super Mini-Turbo Arancio
      chime(N.C6, 0.12, { vol: 0.16, at: 0 });
      chime(N.E6, 0.18, { vol: 0.18, at: 0.05, rev: 0.3 });
      burst(0.1, { from: 2600, to: 5200, vol: 0.1, q: 2.0, revSend: 0.24 });
    },
    carica3: () => {
      // Ultra Mini-Turbo Viola!
      chord([N.E6, N.Ab6 ?? 1661.22, N.B6], 0.24, { type: 'sine', strum: 0.025, vol: 0.19, fmRatio: 2.5, fmDepth: 320, revSend: 0.38 });
      burst(0.14, { from: 3200, to: 6400, vol: 0.12, q: 1.8, revSend: 0.3 });
    },
    boost: () => {
      kick(150, 52, 0.16, { vol: 0.26 });
      note(170, 0.44, { type: 'sawtooth', to: 880, vol: 0.12, cut: 600, cutTo: 3600, detune: 12, revSend: 0.26 });
      burst(0.46, { from: 600, to: 4200, vol: 0.16, q: 1.2, revSend: 0.28 });
    },
    striscia: () => {
      // Boost Pad iconico MK8: slancio brillante + accordo turbine
      kick(160, 55, 0.14, { vol: 0.24 });
      note(260, 0.36, { type: 'sawtooth', to: 1180, vol: 0.12, cut: 900, cutTo: 4800, detune: 14, revSend: 0.3 });
      chord([N.E5, N.B5, N.E6], 0.3, { type: 'triangle', strum: 0.025, vol: 0.16, at: 0.02, fmRatio: 2, fmDepth: 220, revSend: 0.36 });
      burst(0.38, { from: 1100, to: 5000, vol: 0.16, q: 1.3, revSend: 0.28 });
    },
    spinta: () => {
      [N.G4, N.C5, N.E5, N.G5].forEach((f, i) => chime(f, 0.16, { vol: 0.15, at: i * 0.04, rev: 0.3 }));
      burst(0.24, { from: 700, to: 2800, vol: 0.12, revSend: 0.24 });
    },
    salto: () => {
      note(240, 0.24, { type: 'sine', to: 740, vol: 0.18, attack: 0.005, fmRatio: 1.5, fmDepth: 80, revSend: 0.22 });
      burst(0.24, { from: 600, to: 2200, vol: 0.1, q: 1.2, revSend: 0.24 });
    },
    land: () => {
      kick(125, 44, 0.14, { vol: 0.32 });
      burst(0.08, { from: 700, to: 260, vol: 0.12, q: 1.1, revSend: 0.1 });
      note(340, 0.22, { type: 'triangle', to: 780, vol: 0.1, at: 0.04, cut: 1800, revSend: 0.18 });
    },
    tow: () => {
      burst(0.46, { from: 480, to: 2400, vol: 0.13, q: 1.4, revSend: 0.26 });
      note(320, 0.42, { type: 'sine', to: 720, vol: 0.08, revSend: 0.28 });
    },
    bump: () => {
      kick(135, 52, 0.1, { vol: 0.28 });
      burst(0.055, { from: 900, to: 300, vol: 0.1, q: 1.5 });
    },
    tamponamento: () => {
      kick(165, 58, 0.11, { vol: 0.3 });
      note(380, 0.075, { type: 'triangle', to: 180, vol: 0.14, at: 0.01, fmRatio: 2.2, fmDepth: 120 });
      burst(0.07, { from: 1100, to: 380, vol: 0.12, q: 1.6 });
    },
    sportellatona: () => {
      kick(200, 42, 0.2, { vol: 0.38 });
      note(260, 0.16, { type: 'sawtooth', to: 65, vol: 0.16, cut: 1400, cutTo: 260, detune: 12 });
      burst(0.18, { from: 1500, to: 260, vol: 0.2, q: 1.2, revSend: 0.22 });
    },
    sorpasso: () => {
      burst(0.18, { from: 600, to: 3200, vol: 0.11, q: 1.3, revSend: 0.24 });
      chime(N.E5, 0.09, { vol: 0.14, at: 0.03 });
      chime(N.B5, 0.15, { vol: 0.15, at: 0.08, rev: 0.28 });
    },
    superato: () => {
      burst(0.16, { from: 1900, to: 520, vol: 0.09, q: 1.3, revSend: 0.18 });
      note(N.E5, 0.14, { type: 'triangle', to: N.B4, vol: 0.11, revSend: 0.18 });
    },
    scorciatoia: () => {
      [N.E5, N.G5, N.B5, N.E6].forEach((f, i) => chime(f, 0.18, { vol: 0.16, at: i * 0.055, rev: 0.34 }));
    },
    mancata: () => {
      note(N.A4, 0.14, { type: 'triangle', to: N.Fs4, vol: 0.14, at: 0, revSend: 0.18 });
      note(N.F4, 0.24, { type: 'triangle', to: N.C4, vol: 0.14, at: 0.13, revSend: 0.22 });
    },
    ripesca: () => {
      note(340, 0.26, { type: 'sine', to: 1120, vol: 0.14, vib: 24, vibRate: 14, revSend: 0.26 });
      chime(N.G5, 0.14, { vol: 0.13, at: 0.22, rev: 0.24 });
    },
    contromano: () => {
      note(270, 0.11, { type: 'sawtooth', to: 245, vol: 0.12, cut: 900, at: 0 });
      note(215, 0.16, { type: 'sawtooth', to: 190, vol: 0.12, cut: 760, at: 0.14 });
    },
    lap: () => {
      [N.G5, N.B5, N.D6].forEach((f, i) => chime(f, i === 2 ? 0.26 : 0.11, { vol: 0.17, at: i * 0.075, rev: 0.32 }));
      brass(N.G5, 0.24, { vol: 0.11, at: 0.15 });
    },
    ultimogiro: () => {
      // Fanfara Ultimo Giro stile Mario Kart Final Lap!
      const seq = [[N.G5, 0.09, 0], [N.G5, 0.09, 0.11], [N.A5, 0.1, 0.22], [N.B5, 0.1, 0.33], [N.D6, 0.42, 0.44]];
      for (const [f, d, at] of seq) {
        brass(f, d, { vol: 0.16, at, rev: 0.36 });
        chime(f * 2, d * 0.9, { vol: 0.1, at, rev: 0.38 });
      }
      chord([N.G4, N.B4, N.D5, N.G5], 0.44, { type: 'triangle', vol: 0.16, at: 0.44, revSend: 0.4 });
    },

    // =========================================================================
    // 4. OGGETTI, SCATOLA & ROULETTE
    // =========================================================================
    pickup: () => {
      burst(0.13, { from: 3200, to: 900, vol: 0.17, q: 1.5, revSend: 0.28 });
      kick(220, 88, 0.07, { vol: 0.18 });
      [N.E6, N.G6, N.B6].forEach((f, i) => chime(f, 0.13, { vol: 0.13, at: 0.02 + i * 0.045, rev: 0.34 }));
    },
    moneta: () => { // un tintinnio di metallo: due colpetti e la coda
      note(1480, 0.05, { type: 'triangle', vol: 0.1, attack: 0.001, fmRatio: 2.76, fmDepth: 900, jitter: 0.02, revSend: 0.2 });
      note(2217, 0.2, { type: 'sine', vol: 0.13, at: 0.045, attack: 0.002, decay: 0.08, sustain: 0.3, release: 0.12, fmRatio: 2.76, fmDepth: 700, jitter: 0.02, revSend: 0.34 });
    },
    scatola: () => {
      burst(0.11, { from: 2800, to: 750, vol: 0.15, q: 1.6, revSend: 0.24 });
      kick(200, 82, 0.07, { vol: 0.16 });
    },
    giostra: () => {
      // Tick cristallino stile roulette oggetti Mario Kart
      note(1380, 0.036, { type: 'sine', to: 1180, vol: 0.11, attack: 0.002, fmRatio: 2.5, fmDepth: 260, jitter: 0.08, revSend: 0.16 });
    },
    'pronto-oggetto': () => {
      // Classico "DING-DONG!" oggetto pronto!
      chime(N.C6, 0.12, { vol: 0.19, at: 0, rev: 0.32 });
      chime(N.G6, 0.28, { vol: 0.21, at: 0.072, rev: 0.38 });
      chord([N.C5, N.G5], 0.22, { type: 'triangle', vol: 0.1, at: 0.072, revSend: 0.28 });
    },
    use: () => bank.conferma(),
    'usa-turbo': () => {
      kick(145, 48, 0.18, { vol: 0.28 });
      note(160, 0.48, { type: 'sawtooth', to: 980, vol: 0.13, cut: 650, cutTo: 4200, detune: 14, revSend: 0.28 });
      burst(0.5, { from: 600, to: 4400, vol: 0.2, q: 1.2, revSend: 0.3 });
    },
    'usa-banana': () => {
      note(880, 0.12, { type: 'sine', to: 320, vol: 0.18, fmRatio: 1.5, fmDepth: 90, revSend: 0.18 });
      kick(230, 95, 0.08, { vol: 0.2, at: 0.11 });
    },
    'usa-scudo': () => {
      chord([N.G4, N.B4, N.D5, N.G5], 0.36, { type: 'sine', strum: 0.035, vol: 0.18, fmRatio: 2, fmDepth: 180, revSend: 0.38 });
      chime(N.G6, 0.32, { vol: 0.14, at: 0.13, rev: 0.42 });
    },
    'usa-bomba': () => {
      kick(180, 62, 0.14, { vol: 0.28 });
      note(420, 0.08, { type: 'triangle', to: 260, vol: 0.12 });
      burst(0.32, { from: 3400, to: 5600, vol: 0.12, at: 0.1, q: 2.8, revSend: 0.16 });
    },
    'usa-razzo': () => {
      kick(130, 44, 0.2, { vol: 0.3 });
      burst(0.56, { from: 900, to: 4600, vol: 0.24, q: 1.2, revSend: 0.32 });
      note(240, 0.5, { type: 'sawtooth', to: 1420, vol: 0.12, cut: 900, cutTo: 4400, detune: 12, revSend: 0.3 });
    },
    'usa-fulmine': () => {
      burst(0.24, { from: 6400, to: 1200, vol: 0.28, q: 1.0, revSend: 0.36 });
      note(380, 0.24, { type: 'sawtooth', to: 2400, vol: 0.16, cut: 4800, at: 0.02, revSend: 0.34 });
      kick(120, 32, 0.42, { vol: 0.34, at: 0.06, revSend: 0.28 });
    },
    'usa-vernice': () => {
      note(320, 0.1, { type: 'sine', to: 880, vol: 0.16 });
      burst(0.22, { from: 1800, to: 320, vol: 0.22, at: 0.07, q: 2.4, revSend: 0.18 });
      kick(280, 85, 0.14, { vol: 0.22, at: 0.08 });
    },
    'usa-capogiro': () => {
      [520, 960, 460, 880].forEach((f, i) => note(f, 0.16, { type: 'sine', to: i % 2 ? 420 : 980, vol: 0.14, at: i * 0.12, vib: 26, vibRate: 12, revSend: 0.32 }));
    },
    'usa-colla': () => {
      note(420, 0.18, { type: 'triangle', to: 85, vol: 0.22, fmRatio: 1.4, fmDepth: 110, revSend: 0.16 });
      burst(0.2, { from: 950, to: 260, vol: 0.18, at: 0.04, q: 2.6, revSend: 0.14 });
    },
    'usa-pacco': () => {
      burst(0.08, { from: 2600, to: 1200, vol: 0.12, q: 1.8 });
      kick(210, 95, 0.09, { vol: 0.2, at: 0.03 });
      chime(N.A5, 0.07, { vol: 0.12, at: 0.12 });
      chime(N.Fs5, 0.12, { vol: 0.12, at: 0.19 });
    },
    'usa-calamita': () => {
      [160, 260, 190, 360].forEach((f, i) => note(f, 0.14, { type: 'sawtooth', to: f * 1.45, vol: 0.13, at: i * 0.11, cut: 1400, detune: 10, revSend: 0.24 }));
      chime(N.B5, 0.18, { vol: 0.15, at: 0.38, rev: 0.32 });
    },
    'usa-soffio': () => {
      burst(0.24, { from: 360, to: 2200, vol: 0.24, q: 1.2, revSend: 0.34 });
      burst(0.36, { from: 2200, to: 320, vol: 0.22, at: 0.18, q: 1.2, revSend: 0.36 });
      note(380, 0.3, { type: 'sine', to: 150, vol: 0.1, at: 0.06, revSend: 0.28 });
    },

    // Reazioni oggetti & stati
    hit: () => {
      kick(190, 48, 0.2, { vol: 0.32 });
      note(680, 0.42, { type: 'sawtooth', to: 95, vol: 0.16, cut: 2400, cutTo: 320, detune: 10, revSend: 0.24 });
      burst(0.18, { from: 1600, to: 340, vol: 0.16, q: 1.3 });
    },
    boom: () => {
      kick(145, 28, 0.45, { vol: 0.42, revSend: 0.22 });
      note(130, 0.38, { type: 'sawtooth', to: 34, vol: 0.22, cut: 900, cutTo: 160, detune: 14, revSend: 0.25 });
      burst(0.48, { from: 1800, to: 160, vol: 0.28, q: 0.9, revSend: 0.32 });
    },
    block: () => {
      chord([N.E6, N.B6, N.G6], 0.24, { type: 'sine', strum: 0.02, vol: 0.2, fmRatio: 2.5, fmDepth: 340, revSend: 0.38 });
      burst(0.12, { from: 4800, to: 1800, vol: 0.14, q: 2.0, revSend: 0.3 });
    },
    zap: () => {
      burst(0.3, { from: 6200, to: 900, vol: 0.26, q: 1.1, revSend: 0.36 });
      note(1480, 0.45, { type: 'sawtooth', to: 65, vol: 0.18, cut: 4200, cutTo: 320, detune: 14, revSend: 0.3 });
      kick(110, 30, 0.55, { vol: 0.36, at: 0.06, revSend: 0.3 });
    },
    shrink: () => {
      note(1100, 0.42, { type: 'triangle', to: 190, vol: 0.18, vib: 26, vibRate: 18, revSend: 0.24 });
    },
    cresce: () => {
      note(210, 0.36, { type: 'triangle', to: 960, vol: 0.18, vib: 20, vibRate: 16, revSend: 0.28 });
      chime(N.C6, 0.2, { vol: 0.14, at: 0.26, rev: 0.32 });
    },
    paint: () => {
      kick(250, 75, 0.16, { vol: 0.28 });
      burst(0.24, { from: 1600, to: 280, vol: 0.24, q: 2.4, revSend: 0.18 });
    },
    dizzy: () => {
      [540, 410, 580, 430].forEach((f, i) => note(f, 0.12, { type: 'sine', to: f * 1.32, vol: 0.13, at: i * 0.1, vib: 22, vibRate: 14, revSend: 0.28 }));
    },
    scivolata: () => {
      // Scivolata banana cartoon in puro stile Mario Kart!
      note(680, 0.15, { type: 'sine', to: 1860, vol: 0.18, at: 0, revSend: 0.24 });
      note(1860, 0.38, { type: 'sine', to: 240, vol: 0.17, at: 0.14, vib: 28, vibRate: 15, revSend: 0.26 });
      kick(160, 56, 0.16, { vol: 0.26, at: 0.46 });
    },
    sorpresa: () => {
      [N.Fs5, N.D5, N.B4].forEach((f, i) => note(f, i === 2 ? 0.26 : 0.09, { type: 'sawtooth', to: i === 2 ? N.A4 : f, vol: 0.13, at: i * 0.09, cut: 1400, revSend: 0.22 }));
    },
    travolto: () => {
      kick(185, 42, 0.24, { vol: 0.36 });
      burst(0.18, { from: 950, to: 240, vol: 0.2, q: 1.4 });
      note(1100, 0.24, { type: 'sine', to: 420, vol: 0.13, at: 0.06, revSend: 0.22 });
    },
    colla: () => bank.impiccicato(),
    impiccicato: () => {
      note(140, 0.12, { type: 'triangle', to: 360, vol: 0.22, at: 0 });
      note(360, 0.2, { type: 'triangle', to: 88, vol: 0.22, at: 0.1 });
      burst(0.22, { from: 760, to: 240, vol: 0.18, at: 0.03, q: 2.8 });
    },
    scollato: () => {
      note(250, 0.09, { type: 'sine', to: 980, vol: 0.2, revSend: 0.2 });
      burst(0.07, { from: 1200, to: 2600, vol: 0.12, at: 0.05 });
    },
    folata: () => bank['usa-soffio'](),
    preso: () => {
      note(520, 0.1, { type: 'sine', to: 1040, vol: 0.17 });
      chime(N.C6, 0.1, { vol: 0.16, at: 0.09 });
      chime(N.E6, 0.18, { vol: 0.18, at: 0.16, rev: 0.32 });
    },
    rubato: () => {
      note(920, 0.16, { type: 'sine', to: 340, vol: 0.17 });
      note(N.E4, 0.12, { type: 'triangle', to: N.D4, vol: 0.14, at: 0.15 });
      note(N.C4, 0.24, { type: 'triangle', to: 210, vol: 0.14, at: 0.26, revSend: 0.24 });
    },
    traino: () => {
      note(210, 0.11, { type: 'sawtooth', to: 310, vol: 0.09, cut: 1100, revSend: 0.16 });
    },
    scudocala: () => {
      chime(N.D6, 0.08, { vol: 0.11, rev: 0.2 });
    },
    scudofine: () => {
      note(N.D6, 0.3, { type: 'sine', to: N.G4, vol: 0.15, revSend: 0.3 });
      burst(0.22, { from: 3200, to: 700, vol: 0.1, revSend: 0.25 });
    },
    passato: () => {
      chime(N.E5, 0.11, { vol: 0.14, at: 0 });
      chime(N.B5, 0.18, { vol: 0.15, at: 0.08, rev: 0.28 });
    },
    razzoarriva: () => {
      note(1520, 0.055, { type: 'triangle', to: 1320, vol: 0.13, fmRatio: 2, fmDepth: 160, revSend: 0.14 });
    },
    miccia: () => {
      burst(0.045, { from: 4600, to: 3200, vol: 0.18, q: 2.2 });
      note(960, 0.03, { type: 'triangle', to: 820, vol: 0.09 });
    },
    pacco: () => bank.sorpresa(),

    // =========================================================================
    // 5. MODALITÀ SPECIALI, CALCIO, TRIBUNA, FINE GARA & PREMIAZIONE
    // =========================================================================
    avviso: () => {
      chime(N.E6, 0.08, { vol: 0.14, at: 0 });
      chime(N.E6, 0.1, { vol: 0.15, at: 0.12 });
    },
    corona: () => {
      [N.E5, N.A5, N.Cs6, N.E6].forEach((f, i) => chime(f, i === 3 ? 0.32 : 0.11, { vol: 0.17, at: i * 0.06, rev: 0.36 }));
      brass(N.A5, 0.28, { vol: 0.12, at: 0.14 });
    },
    coronapersa: () => {
      [N.G5, N.E5, N.C5].forEach((f, i) => note(f, i === 2 ? 0.28 : 0.11, { type: 'sawtooth', to: i === 2 ? N.G4 : f * 0.94, vol: 0.13, at: i * 0.1, cut: 1500, revSend: 0.26 }));
    },
    stella: () => {
      chime(N.B5, 0.09, { vol: 0.16, at: 0 });
      chime(N.Fs6, 0.18, { vol: 0.17, at: 0.055, rev: 0.34 });
    },
    stellona: () => {
      [N.G5, N.B5, N.D6, N.G6, N.B6].forEach((f, i) => chime(f, 0.22, { vol: 0.16, at: i * 0.05, rev: 0.38 }));
    },
    stellapersa: () => {
      [N.G6, N.D6, N.G5].forEach((f, i) => note(f, 0.14, { type: 'sine', to: f * 0.78, vol: 0.14, at: i * 0.085, revSend: 0.26 }));
    },
    patata: () => {
      kick(210, 90, 0.09, { vol: 0.22 });
      note(340, 0.1, { type: 'triangle', to: 720, vol: 0.16 });
      note(720, 0.1, { type: 'sawtooth', to: 480, vol: 0.11, cut: 1800, at: 0.08 });
    },
    passata: () => {
      burst(0.16, { from: 700, to: 3200, vol: 0.16, q: 1.5, revSend: 0.22 });
      chime(N.A5, 0.12, { vol: 0.16, at: 0.02 });
      chime(N.E6, 0.16, { vol: 0.15, at: 0.1, rev: 0.3 });
    },
    ticchetta: () => {
      note(1180, 0.045, { type: 'triangle', to: 980, vol: 0.14, fmRatio: 2.2, fmDepth: 160, at: 0 });
      note(1520, 0.045, { type: 'triangle', to: 1320, vol: 0.16, fmRatio: 2.2, fmDepth: 190, at: 0.12 });
    },
    scoppio: () => bank.boom(),
    regola: () => {
      [N.A4, N.Cs5, N.E5].forEach((f, i) => brass(f, 0.14, { vol: 0.14, at: i * 0.075 }));
      chord([N.A5, N.Cs6, N.E6], 0.32, { type: 'triangle', vol: 0.17, at: 0.22, fmRatio: 2, fmDepth: 220, revSend: 0.36 });
    },
    regolafine: () => {
      note(N.A5, 0.11, { type: 'triangle', to: N.E5, vol: 0.13, at: 0, revSend: 0.22 });
      note(N.E5, 0.2, { type: 'sine', to: N.A4, vol: 0.13, at: 0.1, revSend: 0.24 });
    },
    scade: () => {
      [0, 0.14, 0.28].forEach((at, i) => chime(i === 2 ? N.D6 : N.A5, 0.1, { vol: 0.16, at, rev: 0.24 }));
    },
    fischio: () => {
      // Fischietto arbitrale con trillo realistico
      note(2780, 0.16, { type: 'sine', to: 2920, vol: 0.15, vib: 110, vibRate: 34, revSend: 0.3 });
      note(2900, 0.24, { type: 'sine', to: 2660, vol: 0.15, at: 0.17, vib: 125, vibRate: 32, revSend: 0.32 });
    },
    pallone: () => {
      kick(195, 72, 0.12, { vol: 0.28 });
      note(260, 0.09, { type: 'sine', to: 130, vol: 0.16, at: 0.02 });
    },
    palo: () => {
      note(880, 0.34, { type: 'triangle', to: 855, vol: 0.18, fmRatio: 2.76, fmDepth: 520, revSend: 0.36 });
      kick(240, 88, 0.09, { vol: 0.22 });
    },
    parata: () => {
      kick(170, 62, 0.14, { vol: 0.3 });
      burst(0.12, { from: 1100, to: 380, vol: 0.16 });
      chime(N.G5, 0.11, { vol: 0.16, at: 0.1 });
      chime(N.D6, 0.24, { vol: 0.18, at: 0.18, rev: 0.34 });
    },
    gol: () => {
      [N.C5, N.E5, N.G5].forEach((f, i) => brass(f, 0.15, { vol: 0.16, at: i * 0.09 }));
      chord([N.C5, N.E5, N.G5, N.C6], 0.56, { type: 'sawtooth', vol: 0.2, at: 0.27, cut: 2800, detune: 10, revSend: 0.42 });
      burst(0.52, { from: 900, to: 2200, vol: 0.16, at: 0.15, q: 0.8, revSend: 0.4 });
    },
    sponda: () => {
      kick(135, 52, 0.14, { vol: 0.26 });
      burst(0.1, { from: 600, to: 240, vol: 0.14, q: 1.4 });
    },
    rientro: () => {
      note(1320, 0.42, { type: 'sine', to: 480, vol: 0.13, revSend: 0.3 });
      chime(N.G5, 0.18, { vol: 0.14, at: 0.42, rev: 0.3 });
    },
    votazione: () => {
      [N.E5, N.A5, N.B5].forEach((f, i) => chime(f, 0.14, { vol: 0.15, at: i * 0.09, rev: 0.3 }));
    },
    regalo: () => {
      [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => chime(f, i === 3 ? 0.3 : 0.1, { vol: 0.16, at: i * 0.065, rev: 0.35 }));
    },
    dispetto: () => {
      [N.D5, N.B4, N.Ab4].forEach((f, i) => note(f, i === 2 ? 0.26 : 0.11, { type: 'sawtooth', to: f * 0.86, vol: 0.13, at: i * 0.11, cut: 1400, revSend: 0.24 }));
    },
    tifo: () => {
      burst(0.32, { from: 800, to: 2100, vol: 0.14, q: 0.9, revSend: 0.38 });
      burst(0.34, { from: 1100, to: 2600, vol: 0.14, at: 0.12, q: 0.9, pan: 0.25, revSend: 0.4 });
      chord([N.D5, N.Fs5, N.A5], 0.3, { type: 'triangle', vol: 0.11, at: 0.06, revSend: 0.36 });
    },
    urlo: () => {
      burst(0.42, { from: 750, to: 2400, vol: 0.16, q: 0.85, revSend: 0.42 });
      note(440, 0.34, { type: 'triangle', to: 980, vol: 0.11, detune: 12, revSend: 0.36 });
    },
    sfida: () => {
      brass(N.E4, 0.16, { vol: 0.15, at: 0 });
      brass(N.B4, 0.28, { vol: 0.17, at: 0.15, rev: 0.34 });
    },
    quasi: () => {
      note(540, 0.14, { type: 'sine', to: 920, vol: 0.14, at: 0, revSend: 0.24 });
      note(920, 0.18, { type: 'sine', to: 580, vol: 0.13, at: 0.13, revSend: 0.26 });
    },
    primo: () => {
      [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => brass(f, i === 3 ? 0.38 : 0.1, { vol: 0.15, at: i * 0.075 }));
      chime(N.C7, 0.32, { vol: 0.12, at: 0.24, rev: 0.4 });
    },
    finish: () => bank.traguardo(),
    traguardo: () => bank['traguardo-primo'](),
    'traguardo-primo': () => {
      // Fanfara vittoria 1° posto stile Mario Kart!
      const lead = [[N.C5, 0.1, 0], [N.E5, 0.1, 0.09], [N.G5, 0.1, 0.18], [N.C6, 0.16, 0.27], [N.A5, 0.11, 0.43], [N.C6, 0.48, 0.54]];
      for (const [f, d, at] of lead) {
        brass(f, d, { vol: 0.17, at, rev: 0.38 });
        chime(f * 2, d * 0.9, { vol: 0.1, at, rev: 0.4 });
      }
      chord([N.C4, N.E4, N.G4, N.C5], 0.52, { type: 'triangle', vol: 0.18, at: 0.54, revSend: 0.42 });
    },
    'traguardo-podio': () => {
      const lead = [[N.G4, 0.1, 0], [N.B4, 0.1, 0.09], [N.D5, 0.12, 0.18], [N.G5, 0.4, 0.3]];
      for (const [f, d, at] of lead) {
        brass(f, d, { vol: 0.15, at, rev: 0.35 });
        chime(f * 2, d, { vol: 0.09, at, rev: 0.38 });
      }
    },
    'traguardo-fondo': () => {
      const lead = [[N.G4, 0.12, 0], [N.F4, 0.12, 0.12], [N.E4, 0.14, 0.24], [N.G4, 0.3, 0.38]];
      for (const [f, d, at] of lead) note(f, d, { type: 'triangle', vol: 0.16, at, fmRatio: 1.5, fmDepth: 90, revSend: 0.32 });
    },
    pareggio: () => {
      [N.C5, N.A4, N.B4, N.C5].forEach((f, i) => chime(f, i === 3 ? 0.26 : 0.12, { vol: 0.15, at: i * 0.11, rev: 0.28 }));
    },
    record: () => {
      [N.D5, N.Fs5, N.A5, N.D6, N.Fs6].forEach((f, i) => chime(f, i === 4 ? 0.4 : 0.11, { vol: 0.17, at: i * 0.068, rev: 0.38 }));
      brass(N.D5, 0.38, { vol: 0.13, at: 0.22 });
    },
    premio: () => {
      [N.D5, N.Fs5, N.A5, N.D6].forEach((f, i) => brass(f, i === 3 ? 0.42 : 0.1, { vol: 0.16, at: i * 0.08 }));
      chord([N.A5, N.D6, N.Fs6, N.A6], 0.44, { type: 'sine', strum: 0.03, vol: 0.16, at: 0.24, fmRatio: 2, fmDepth: 260, revSend: 0.42 });
    },
    tamburo: () => {
      // Rullo di rullante crescente realistico per la premiazione!
      for (let i = 0; i < 10; i++) {
        const at = i * 0.068;
        const v = 0.06 + (i / 10) * 0.14;
        burst(0.055, { from: 1500 + i * 160, to: 900, vol: v, at, q: 1.6, pan: i % 2 ? -0.15 : 0.15, revSend: 0.24 });
        kick(175 + i * 5, 85, 0.05, { vol: v * 0.9, at });
      }
      kick(140, 48, 0.22, { vol: 0.28, at: 0.7 });
      burst(0.2, { from: 3200, to: 1200, vol: 0.18, at: 0.7, q: 0.9, revSend: 0.38 });
    },
    coriandoli: () => {
      kick(280, 95, 0.08, { vol: 0.22 });
      burst(0.11, { from: 3200, to: 1100, vol: 0.22, q: 1.1, revSend: 0.3 });
      burst(0.42, { from: 6000, to: 2800, vol: 0.09, at: 0.06, q: 0.8, revSend: 0.4 });
    },
    replay: () => {
      burst(0.28, { from: 2600, to: 520, vol: 0.14, q: 1.2, revSend: 0.32 });
      note(920, 0.32, { type: 'sine', to: 280, vol: 0.13, revSend: 0.32 });
    },

    // =========================================================================
    // 5B. FORMULA, MOTOGP, BOX, RADIO & TELEMETRIA (v3.7.0)
    // =========================================================================
    marciasu: () => {
      burst(0.055, { from: 950, to: 2800, vol: 0.1, q: 1.8 });
      kick(165, 72, 0.06, { vol: 0.18 });
    },
    marciagiu: () => {
      note(125, 0.095, { type: 'sawtooth', to: 225, vol: 0.075, cut: 950 });
      burst(0.045, { from: 760, to: 1500, vol: 0.06, q: 1.6 });
    },
    pistola: () => {
      [0, 0.09, 0.18, 0.27, 0.36].forEach((at, i) => {
        burst(0.065, { from: 2200, to: 3600, vol: 0.14, at, q: 2.2, pan: i % 2 ? -0.15 : 0.15 });
        note(1480, 0.05, { type: 'sawtooth', to: 2200, vol: 0.05, at, cut: 3000 });
      });
    },
    radio: () => {
      chime(1180, 0.07, { vol: 0.13, at: 0, rev: 0.16 });
      chime(1570, 0.1, { vol: 0.14, at: 0.065, rev: 0.2 });
      burst(0.11, { from: 2400, to: 1700, vol: 0.04, at: 0.04, q: 2.2 });
    },
    sicura: () => {
      [0, 0.3, 0.6].forEach((at) => {
        note(740, 0.14, { type: 'triangle', vol: 0.12, at, fmRatio: 2, fmDepth: 110, revSend: 0.22 });
        note(560, 0.14, { type: 'triangle', vol: 0.12, at: at + 0.15, fmRatio: 2, fmDepth: 90, revSend: 0.22 });
      });
    },
    verde: () => {
      [N.C5, N.G5, N.C6].forEach((f, i) => chime(f, i === 2 ? 0.24 : 0.11, { vol: 0.16, at: i * 0.07, rev: 0.3 }));
    },
    viola: () => {
      [N.E5, N.B5, N.E6, N.Ab6 ?? 1661.22].forEach((f, i) => chime(f, i === 3 ? 0.32 : 0.11, { vol: 0.17, at: i * 0.06, rev: 0.38 }));
    },
    settore: () => {
      chime(N.A5, 0.1, { vol: 0.13, rev: 0.22 });
    },
    elettrico: () => {
      note(420, 0.36, { type: 'sine', to: 1680, vol: 0.15, fmRatio: 2.5, fmDepth: 220, revSend: 0.28 });
      burst(0.32, { from: 1200, to: 4800, vol: 0.14, q: 1.6, revSend: 0.28 });
    },
    elettricofine: () => {
      note(1480, 0.24, { type: 'sine', to: 420, vol: 0.13, revSend: 0.24 });
    },
    scarica: () => {
      note(620, 0.12, { type: 'triangle', to: 320, vol: 0.14, at: 0 });
      note(320, 0.18, { type: 'triangle', to: 180, vol: 0.14, at: 0.1, revSend: 0.2 });
    },
    piena: () => {
      chime(N.G5, 0.09, { vol: 0.14, at: 0 });
      chime(N.D6, 0.16, { vol: 0.17, at: 0.065, rev: 0.32 });
    },
    corrente: () => {
      note(1120, 0.09, { type: 'sine', to: 1460, vol: 0.06, fmRatio: 2, fmDepth: 140, jitter: 0.05, revSend: 0.14 });
    },

    // =========================================================================
    // 6. 16 CLACSON PERSONALIZZATI DEI PILOTI (sintesi espressiva/formantica)
    // =========================================================================
    'clacson-volpe': () => {
      formant(720, 1180, [[1500, 5], [2600, 6]], 0.12, { vol: 0.2, at: 0 });
      formant(860, 1460, [[1700, 5], [2900, 6]], 0.16, { vol: 0.22, at: 0.16 });
    },
    'clacson-orso': () => {
      formant(118, 86, [[360, 4], [780, 5]], 0.32, { vol: 0.24, at: 0 });
      kick(72, 46, 0.32, { vol: 0.2, at: 0 });
      formant(108, 76, [[340, 4], [720, 5]], 0.28, { vol: 0.24, at: 0.38 });
    },
    'clacson-rana': () => {
      formant(180, 460, [[720, 6], [1650, 7]], 0.12, { vol: 0.22, at: 0 });
      formant(460, 175, [[680, 6], [1500, 7]], 0.1, { vol: 0.18, at: 0.11 });
      formant(205, 560, [[780, 6], [1800, 7]], 0.14, { vol: 0.22, at: 0.25 });
    },
    'clacson-pinguino': () => {
      formant(520, 660, [[1350, 6], [2400, 6]], 0.13, { vol: 0.2, at: 0 });
      formant(580, 760, [[1450, 6], [2550, 6]], 0.16, { vol: 0.22, at: 0.2 });
    },
    'clacson-leone': () => {
      formant(240, 110, [[520, 3.5], [1150, 4.5]], 0.42, { vol: 0.26, at: 0, vib: 14, vibRate: 18 });
      burst(0.36, { from: 760, to: 220, vol: 0.14, at: 0.02, q: 1.4 });
    },
    'clacson-maiale': () => {
      formant(220, 410, [[620, 5], [1400, 5]], 0.12, { vol: 0.22, at: 0 });
      formant(245, 455, [[680, 5], [1500, 5]], 0.14, { vol: 0.22, at: 0.19 });
    },
    'clacson-gatto': () => {
      formant(520, 960, [[1200, 5], [2500, 6]], 0.2, { vol: 0.2, at: 0 });
      formant(960, 540, [[1100, 5], [2200, 6]], 0.24, { vol: 0.2, at: 0.19 });
    },
    'clacson-coniglio': () => {
      [620, 740, 880, 1080].forEach((f, i) => note(f, 0.09, { type: 'sine', to: f * 1.55, vol: 0.16, at: i * 0.1, revSend: 0.24 }));
    },
    'clacson-elefante': () => {
      brass(280, 0.22, { vol: 0.18, at: 0 });
      formant(280, 560, [[950, 4], [2100, 5]], 0.22, { vol: 0.2, at: 0, vib: 18, vibRate: 14 });
      formant(560, 410, [[900, 4], [1950, 5]], 0.28, { vol: 0.22, at: 0.2, vib: 16, vibRate: 12 });
    },
    'clacson-panda': () => {
      chime(N.E4, 0.14, { vol: 0.18, at: 0 });
      chime(N.Ab4, 0.24, { vol: 0.19, at: 0.15, rev: 0.3 });
    },
    'clacson-gufo': () => {
      note(440, 0.18, { type: 'sine', to: 375, vol: 0.18, at: 0, vib: 8, vibRate: 6, revSend: 0.34 });
      note(440, 0.32, { type: 'sine', to: 330, vol: 0.18, at: 0.22, vib: 8, vibRate: 6, revSend: 0.36 });
    },
    'clacson-camaleonte': () => {
      chime(N.Eb5, 0.09, { vol: 0.16, at: 0 });
      chime(N.Eb6, 0.11, { vol: 0.16, at: 0.08 });
      chime(N.Bb5, 0.16, { vol: 0.15, at: 0.17, rev: 0.3 });
    },
    'clacson-squalo': () => {
      brass(92, 0.22, { vol: 0.22, at: 0 });
      brass(98, 0.3, { vol: 0.24, at: 0.26 });
    },
    'clacson-unicorno': () => {
      [N.C6, N.E6, N.G6, N.C7].forEach((f, i) => chime(f, 0.22, { vol: 0.16, at: i * 0.065, rev: 0.42 }));
    },
    'clacson-scimmia': () => {
      formant(440, 860, [[1100, 5], [2200, 6]], 0.1, { vol: 0.2, at: 0 });
      formant(440, 860, [[1100, 5], [2200, 6]], 0.1, { vol: 0.2, at: 0.13 });
      formant(900, 520, [[1050, 5], [2100, 6]], 0.18, { vol: 0.2, at: 0.26 });
    },
    'clacson-mucca': () => {
      formant(135, 185, [[460, 4.5], [980, 5]], 0.2, { vol: 0.22, at: 0 });
      formant(185, 118, [[420, 4.5], [880, 5]], 0.46, { vol: 0.22, at: 0.18, vib: 6, vibRate: 6 });
    },
    clacson: () => {
      chord([N.E5, N.Ab5], 0.16, { type: 'sawtooth', vol: 0.16, cut: 1900, detune: 6, revSend: 0.2 });
    },

    // =========================================================================
    // 7. OSTACOLI DI PISTA (14 suoni espressivi)
    // =========================================================================
    pecora: () => {
      formant(390, 445, [[900, 5], [2100, 6]], 0.44, { vol: 0.22, vib: 26, vibRate: 14 });
    },
    rotolacampo: () => {
      burst(0.22, { from: 1100, to: 360, vol: 0.15, q: 1.4 });
      kick(160, 92, 0.1, { vol: 0.16, at: 0.06 });
      burst(0.22, { from: 850, to: 300, vol: 0.13, at: 0.18, q: 1.4 });
    },
    neve: () => {
      burst(0.16, { from: 1800, to: 380, vol: 0.18, q: 1.1 });
      kick(220, 82, 0.12, { vol: 0.2 });
      chime(N.E6, 0.12, { vol: 0.1, at: 0.06 });
      chime(N.A6, 0.15, { vol: 0.09, at: 0.12, rev: 0.34 });
    },
    granchio: () => {
      [0, 0.09, 0.18].forEach((at, i) => {
        burst(0.03, { from: 2600 + i * 300, to: 1100, vol: 0.14, at, q: 3 });
        note(1500 + i * 150, 0.045, { type: 'triangle', to: 720, vol: 0.12, at });
      });
    },
    fantasma: () => {
      note(420, 0.28, { type: 'sine', to: 740, vol: 0.16, vib: 28, vibRate: 8, revSend: 0.42 });
      note(740, 0.38, { type: 'sine', to: 320, vol: 0.15, at: 0.26, vib: 32, vibRate: 7, revSend: 0.44 });
    },
    tizzone: () => {
      burst(0.28, { from: 1400, to: 320, vol: 0.18, q: 1.2, revSend: 0.24 });
      note(210, 0.28, { type: 'sawtooth', to: 68, vol: 0.15, cut: 900, cutTo: 240 });
    },
    oca: () => {
      formant(420, 300, [[1100, 5], [2200, 5]], 0.14, { vol: 0.22, at: 0 });
      formant(470, 290, [[1150, 5], [2300, 5]], 0.19, { vol: 0.22, at: 0.16 });
    },
    papera: () => {
      note(920, 0.09, { type: 'triangle', to: 1560, vol: 0.15, fmRatio: 2, fmDepth: 160, at: 0 });
      note(1500, 0.13, { type: 'triangle', to: 820, vol: 0.15, fmRatio: 2, fmDepth: 140, at: 0.1 });
    },
    tronco: () => {
      [0, 0.14, 0.28].forEach((at, i) => {
        kick(165 - i * 18, 65 - i * 8, 0.13, { vol: 0.24 - i * 0.03, at });
        burst(0.08, { from: 620, to: 220, vol: 0.11, at, q: 2.2 });
      });
    },
    totem: () => {
      [165, 215, 140].forEach((f, i) => {
        note(f, 0.18, { type: 'triangle', to: f * 0.55, vol: 0.22, at: i * 0.12, fmRatio: 1.5, fmDepth: 120, revSend: 0.28 });
      });
    },
    zucca: () => {
      kick(145, 58, 0.18, { vol: 0.26 });
      note(310, 0.26, { type: 'sine', to: 135, vol: 0.15, at: 0.06, revSend: 0.22 });
    },
    budino: () => {
      note(185, 0.14, { type: 'sine', to: 420, vol: 0.22, at: 0 });
      note(420, 0.16, { type: 'sine', to: 165, vol: 0.2, at: 0.13 });
      note(165, 0.14, { type: 'sine', to: 330, vol: 0.18, at: 0.28 });
      note(330, 0.18, { type: 'sine', to: 145, vol: 0.15, at: 0.41, revSend: 0.22 });
    },
    topo: () => {
      [1520, 2050, 1850].forEach((f, i) => note(f, 0.08, { type: 'sine', to: f * 1.25, vol: 0.14, at: i * 0.085, revSend: 0.2 }));
    },
    birillo: () => {
      [940, 1260, 740].forEach((f, i) => {
        note(f, 0.09, { type: 'triangle', to: f * 0.68, vol: 0.18, at: i * 0.09, fmRatio: 2.4, fmDepth: 220, revSend: 0.26 });
        burst(0.035, { from: 2600, to: 1200, vol: 0.1, at: i * 0.09, q: 2.5 });
      });
    },
  };

  // Cifre PIN / codice stanza (scala maggiore crescente da 0 a 5)
  SCALE_PIN.forEach((f, i) => {
    bank[`cifra${i}`] = () => chime(f, 0.11, { vol: 0.15, rev: 0.22 });
  });
  bank.cifra = () => bank.cifra2();

  // Clacson di riserva per posto al tavolo
  [[330, 415], [220, 277], [523, 392], [440, 659]].forEach((two, i) => {
    bank[`clacson${i}`] = () => chord(two, 0.24, { type: 'sawtooth', vol: 0.15, cut: 1700, detune: 6, revSend: 0.2 });
  });

  return bank;
}
