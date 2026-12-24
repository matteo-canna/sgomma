// Lettore dei brani scritti come note. `tone(freq, durata, { type, to, vol, at })` suona una nota tra `at` secondi.
import { songs } from '../contenuti/schermo.js';

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "A4" -> 440 Hz */
export function pitch(name) {
  const [, n, sign, oct] = /^([A-G])([#b]?)(\d)$/.exec(name);
  return 440 * 2 ** ((STEP[n] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0) + (Number(oct) - 4) * 12 - 9) / 12);
}
const DRUM = { cassa: (v) => [130, 0.13, { type: 'sine', to: 42, vol: v * 2.4 }], rullante: (v) => [1, 0.12, { type: 'noise', vol: v }], piatto: (v) => [1, 0.04, { type: 'noise', vol: v * 0.6 }] };

const AHEAD = 0.15;
/** Programma le note poco prima che servano, così il ritmo resta esatto anche se lo schermo scatta. */
export function makePlayer(tone, clock, list = songs) {
  let song = null, name = null, next = null, at = 0, beat = 0, fast = false, once = false;
  const flat = (tracks) => tracks.flatMap((t) => t.note.map(([b, n, len]) => ({ b, n, len, wave: t.onda, vol: t.volume })));
  let notes = [], extra = [];
  function start(id, single) {
    name = id; song = list[id] ?? null; fast = false; once = single; beat = 0; at = clock() ?? 0;
    notes = song ? flat(song.tracce) : []; extra = song?.ultimoGiro ? flat([song.ultimoGiro.traccia]) : [];
  }
  return {
    /** Cambia brano; con `after` suona il primo una volta e poi passa al secondo. */
    set(id, after = null) {
      if (after && !list[id]) { id = after; after = null; }
      if (name === id && !after) return;
      next = after; start(id, !!after);
    },
    hurry() { if (song?.ultimoGiro) fast = true; },
    tick() {
      const now = clock(); if (now === null || !song) return;
      if (at < now - 0.5) at = now; // dopo una pausa si riparte da qui, senza recuperare tutto insieme
      const spb = 60 / (fast ? song.ultimoGiro.bpm : song.bpm), end = song.battute * 4;
      while (at < now + AHEAD) {
        const to = Math.min(end, beat + (now + AHEAD - at) / spb + 1e-6);
        for (const x of fast ? [...notes, ...extra] : notes) {
          if (x.b < beat || x.b >= to) continue;
          const when = Math.max(0, at + (x.b - beat) * spb - now);
          if (x.wave === 'noise') { const [f, l, o] = DRUM[x.n](x.vol); tone(f, l, { ...o, at: when }); }
          else tone(pitch(x.n), Math.max(0.05, x.len * spb * 0.95), { type: x.wave, vol: x.vol * 0.7, at: when });
        }
        at += (to - beat) * spb; beat = to;
        if (beat >= end) { if (once) { start(next, false); next = null; return; } beat = 0; }
      }
    },
  };
}
