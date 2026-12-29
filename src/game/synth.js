// Motore audio polifonico "MK-Studio" (Web Audio API):
// sintesi FM/additiva, inviluppi ADSR, filtri risonanti, formanti, riverbero stereo in RAM e master bus caldo.
// Condiviso fra Mac (suono pieno con sub e riverbero) e telefono (calibrato per speaker smartphone).

const Ctx = () => globalThis.AudioContext ?? globalThis.webkitAudioContext;

/** Crea un buffer di rumore bianco riutilizzabile (3 secondi). */
function makeNoise(ctx) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

/** Genera in RAM un impulse response stereo caldo e setoso (stile sala console arcade, 0 byte su disco). */
function makeReverbIR(ctx, sec = 0.28, decay = 3.4) {
  const len = Math.floor(ctx.sampleRate * sec);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const k = 1 - i / len;
      const env = Math.pow(k, decay) * (i < 160 ? i / 160 : 1);
      const raw = (Math.random() * 2 - 1) * env;
      lp = lp * 0.62 + raw * 0.38; // smorza le alte frequenze per una coda calda e mai metallica
      d[i] = lp;
    }
  }
  return buf;
}

/**
 * Crea un'istanza del motore MK-Studio.
 * `phone`: se vero, applica filtro passa-alto a 210 Hz e compressione morbida per gli altoparlanti del telefono.
 */
export function makeStudio({ phone = false, gain = 0.55 } = {}) {
  let ctx = null, master = null, dry = null, wet = null, rev = null, noise = null, ear = null;
  let volume = gain, scale = 1;

  function ensure() {
    if (ctx) return ctx;
    const AudioCtx = Ctx();
    if (!AudioCtx) return null;
    ctx = new AudioCtx(phone ? { latencyHint: 'interactive' } : undefined);
    master = ctx.createGain();
    master.gain.value = volume;

    // EQ calibrato: caldo e pieno su Mac, nitido e anti-distorsione su telefono
    const eq = ctx.createBiquadFilter();
    if (phone) {
      eq.type = 'highpass'; eq.frequency.value = 210; eq.Q.value = 0.7;
    } else {
      eq.type = 'lowshelf'; eq.frequency.value = 150; eq.gain.value = 2.4;
    }

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = phone ? -12 : -10;
    comp.knee.value = 12;
    comp.ratio.value = 9;
    comp.attack.value = 0.002;
    comp.release.value = 0.14;

    dry = ctx.createGain();
    dry.gain.value = 1;

    wet = ctx.createGain();
    wet.gain.value = phone ? 0.14 : 0.28;

    rev = ctx.createConvolver();
    rev.buffer = makeReverbIR(ctx, phone ? 0.18 : 0.29, phone ? 4.2 : 3.2);

    dry.connect(master);
    wet.connect(rev).connect(master);
    master.connect(eq).connect(comp).connect(ctx.destination);
    noise = makeNoise(ctx);
    return ctx;
  }

  function wake() {
    const c = ensure();
    if (c?.state === 'suspended') c.resume().catch(() => {});
    return c;
  }

  const ready = () => ctx?.state === 'running';

  function route(node, { pan = 0, revSend = 0.16 } = {}) {
    let out = node;
    if (!phone && pan && typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      out.connect(p);
      out = p;
    }
    out.connect(dry);
    if (revSend > 0.005) {
      const s = ctx.createGain();
      s.gain.value = revSend;
      out.connect(s).connect(wet);
    }
  }

  /**
   * Nota polifonica con ADSR, glide, filtro animato, detune chorus, vibrato e modulazione FM.
   */
  function note(freq, len, {
    type = 'triangle', to = freq, vol = 0.16, at = 0,
    attack = 0.006, decay = 0, sustain = 0.7, release = 0.04,
    cut = 0, cutTo = 0, q = 1.2, filter = 'lowpass',
    fmRatio = 0, fmDepth = 0, detune = 0,
    vib = 0, vibRate = 6, jitter = 0, pan = 0, revSend = 0.16,
  } = {}) {
    if (!ready()) return;
    const t0 = ctx.currentTime + Math.max(0, at);
    const j = jitter ? 1 + (Math.random() * 2 - 1) * jitter : 1;
    const f0 = Math.max(20, freq * j), f1 = Math.max(20, to * j);
    const dur = Math.max(0.015, len), peak = Math.max(0.0005, vol * scale);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    const aEnd = t0 + Math.min(attack, dur * 0.45);
    g.gain.linearRampToValueAtTime(peak, aEnd);
    if (decay > 0) {
      const dEnd = Math.min(t0 + dur, aEnd + decay);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0005, peak * sustain), dEnd);
    }
    const rStart = Math.max(aEnd, t0 + dur - Math.min(release, dur * 0.6));
    g.gain.setValueAtTime(Math.max(0.0005, decay > 0 ? peak * sustain : peak), rStart);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.012);

    let dest = g;
    if (cut > 0) {
      const flt = ctx.createBiquadFilter();
      flt.type = filter;
      flt.Q.value = q;
      flt.frequency.setValueAtTime(Math.max(30, cut), t0);
      if (cutTo > 0 && cutTo !== cut) flt.frequency.exponentialRampToValueAtTime(Math.max(30, cutTo), t0 + dur);
      flt.connect(g);
      dest = flt;
    }

    const voices = detune ? [-detune, detune] : [0];
    const per = 1 / Math.sqrt(voices.length);
    for (const d of voices) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, t0);
      if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      if (d) osc.detune.value = d;

      if (fmRatio > 0 && fmDepth > 0) {
        const mod = ctx.createOscillator(), mg = ctx.createGain();
        mod.type = 'sine';
        mod.frequency.setValueAtTime(f0 * fmRatio, t0);
        if (f1 !== f0) mod.frequency.exponentialRampToValueAtTime(f1 * fmRatio, t0 + dur);
        mg.gain.setValueAtTime(fmDepth, t0);
        mg.gain.exponentialRampToValueAtTime(Math.max(1, fmDepth * 0.12), t0 + dur);
        mod.connect(mg).connect(osc.frequency);
        mod.start(t0); mod.stop(t0 + dur + 0.02);
      }

      if (vib > 0) {
        const lfo = ctx.createOscillator(), lg = ctx.createGain();
        lfo.frequency.value = vibRate;
        lg.gain.value = vib;
        lfo.connect(lg).connect(osc.frequency);
        lfo.start(t0); lfo.stop(t0 + dur + 0.02);
      }

      if (voices.length > 1) {
        const vg = ctx.createGain(); vg.gain.value = per; osc.connect(vg).connect(dest);
      } else osc.connect(dest);
      osc.start(t0); osc.stop(t0 + dur + 0.025);
    }
    route(g, { pan, revSend });
  }

  /** Accordo / arpeggio lucido (per fanfare, conferme, oggetti, stelle). */
  function chord(freqs, len, { strum = 0, at = 0, vol = 0.14, ...rest } = {}) {
    const per = vol / Math.sqrt(Math.max(1, freqs.length));
    freqs.forEach((f, i) => note(f, len, { ...rest, vol: per, at: at + i * strum, pan: freqs.length > 1 ? ((i / (freqs.length - 1)) * 2 - 1) * 0.25 : 0 }));
  }

  /** Impulso di rumore filtrato (frusci, rullante, scintille, schizzi, vento, vetri). */
  function burst(len, {
    from = 1200, to = from, vol = 0.16, at = 0,
    filter = 'bandpass', q = 1.4, attack = 0.004, release = len * 0.85,
    pan = 0, revSend = 0.14,
  } = {}) {
    if (!ready()) return;
    const t0 = ctx.currentTime + Math.max(0, at);
    const dur = Math.max(0.015, len), peak = Math.max(0.0005, vol * scale);
    const src = ctx.createBufferSource();
    src.buffer = noise; src.loop = true;

    const flt = ctx.createBiquadFilter();
    flt.type = filter; flt.Q.value = q;
    flt.frequency.setValueAtTime(Math.max(40, from), t0);
    if (to !== from) flt.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + Math.min(attack, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, release));

    src.connect(flt).connect(g);
    route(g, { pan, revSend });
    src.start(t0, Math.random() * 2);
    src.stop(t0 + dur + 0.03);
  }

  /** Colpo sub-bass / percussione corporea (atterraggi, esplosioni, sportellate, semaforo). */
  function kick(f0 = 150, f1 = 44, len = 0.14, { vol = 0.28, at = 0, revSend = 0.05 } = {}) {
    note(f0, len, { type: 'sine', to: f1, vol: phone ? vol * 0.65 : vol, at, attack: 0.002, release: len * 0.85, revSend });
  }

  /** Sintesi formantica espressiva (versi animali dei clacson e ostacoli buffi). */
  function formant(f0, f1, formants, len, { type = 'sawtooth', vol = 0.18, at = 0, vib = 0, vibRate = 9, revSend = 0.14 } = {}) {
    if (!ready()) return;
    const t0 = ctx.currentTime + Math.max(0, at), dur = Math.max(0.02, len);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, f0), t0);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    if (vib > 0) {
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = vibRate; lg.gain.value = vib;
      lfo.connect(lg).connect(osc.frequency); lfo.start(t0); lfo.stop(t0 + dur + 0.02);
    }
    const peak = vol * scale;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.012);
    g.gain.setValueAtTime(peak * 0.85, t0 + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.015);
    const sum = ctx.createGain(); sum.gain.value = 1 / Math.sqrt(formants.length);
    for (const [cf, q] of formants) {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = cf; bp.Q.value = q ?? 4.5;
      osc.connect(bp).connect(sum);
    }
    sum.connect(g);
    route(g, { revSend });
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }

  return {
    wake, ensure, ready, note, chord, burst, kick, formant,
    get ctx() { return ctx; },
    get master() { return master; },
    get dry() { return dry; },
    get noise() { return noise; },
    setScale(v) { scale = v; },
    setVolume(v) {
      volume = v;
      if (master && ctx) master.gain.setTargetAtTime(v, ctx.currentTime, 0.03);
    },
    tap() {
      if (!ready()) return null;
      ear ??= ctx.createMediaStreamDestination();
      master.connect(ear);
      return ear.stream.clone();
    },
  };
}
