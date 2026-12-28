// I suoni che escono dal telefono: corti, perché l'iPhone non vibra e l'altoparlante è piccolo.
import SOUNDS from '../contenuti/telefono.json' with { type: 'json' };

/** Quale suono per ogni fatto di gara; ciò che manca resta muto. */
const FOR = { hit: 'colpo', shrink: 'colpo', dizzy: 'colpo', paint: 'colpo', glue: 'colpo', blown: 'colpo', robbed: 'colpo', crownlost: 'colpo', starlost: 'colpo', dispetto: 'colpo', spud: 'colpo', bump: 'botto', boost: 'turbo', elettrico: 'boost', scarica: 'scarica', verde: 'verde', viola: 'viola', push: 'turbo', crown: 'premio', star: 'premio', steal: 'premio', regalo: 'premio', block: 'premio', alert: 'conto', n3: 'conto', n2: 'conto', n1: 'conto', via: 'via', ready: 'pronto', up: 'sorpasso', use: 'usa', horn: 'clacson', code: 'codice', pickup: 'scatola', land: 'atterra', tow: 'scia', mini: 'avviso', empty: 'vuoto', tap: 'tocco' };
/** Ogni oggetto ha il suo suono quando lo si usa: « use-razzo » suona « usa-razzo », se c'è. */
const nameOf = (what) => FOR[what] ?? (what?.startsWith('use-') ? (SOUNDS[`usa-${what.slice(4)}`] ? `usa-${what.slice(4)}` : 'usa') : undefined);

export function makeVoice(on = true) {
  let ctx = null, at0 = -1; const last = {};
  return {
    get on() { return on; }, set on(v) { on = v; },
    /** Safari lascia suonare solo dopo un tocco: va chiamata dentro un tocco. */
    wake() { if (!on) return; try { ctx ??= new (globalThis.AudioContext ?? globalThis.webkitAudioContext)({ latencyHint: 'interactive' }); if (ctx.state !== 'running') ctx.resume(); } catch { ctx = null; } },
    play(what) {
      const name = nameOf(what), tones = SOUNDS[name]; if (!on || !tones || ctx?.state !== 'running') return false;
      const now = ctx.currentTime; if (now - (last[name] ?? -1) < 0.12) return false; last[name] = now; at0 = performance.now();
      for (const t of tones) { const o = ctx.createOscillator(), g = ctx.createGain(), at = now + (t.ritardo ?? 0); o.type = t.onda; o.frequency.setValueAtTime(t.da, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, t.a), at + t.durata); g.gain.setValueAtTime(t.volume, at); g.gain.exponentialRampToValueAtTime(0.001, at + t.durata); o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + t.durata + 0.02); }
      return true;
    },
    /** Quando è partito l'ultimo suono. */
    get since() { return at0; },
  };
}
export const heard = (what) => nameOf(what) ?? null;
