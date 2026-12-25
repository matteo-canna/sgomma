// L'allenamento: otto passi da fare in pista, ognuno col suo ritmo.
import { SLIDE, shieldTest } from './sim.js';

export const STEPS = ['gas', 'sterzo', 'derapata', 'oggetto', 'striscia', 'rampa', 'scudo', 'traguardo'];
export const makeSchool = (race) => race.karts.map((k) => ({ slot: k.slot, at: 0, okFor: 0, mem: {} }));

/** Un passo di simulazione. inputs[slot].s è lo sterzo del telefono. Restituisce gli slot che hanno appena superato un passo. */
export function schoolTick(race, pupils, inputs, dt) {
  const passed = [];
  for (const p of pupils) {
    const k = race.karts[p.slot], id = STEPS[p.at], m = p.mem;
    if (!id || race.time < 0) continue;
    if (p.okFor > 0) { p.okFor -= dt; if (p.okFor > 0) continue; p.at++; p.mem = {}; continue; }
    const s = inputs[k.slot]?.s ?? 0;
    let ok = false;
    if (id === 'gas') ok = k.v > 14;
    else if (id === 'sterzo') { if (k.v > 6) { if (s < -0.35) m.l = true; if (s > 0.35) m.r = true; } ok = m.l && m.r; }
    else if (id === 'derapata') { if (k.drift && k.charge > SLIDE.small) m.ready = true; ok = m.ready && !k.drift; }
    else if (id === 'oggetto') { m.from ??= k.stat.use ?? 0; ok = (k.stat.use ?? 0) > m.from; }
    else if (id === 'striscia') ok = k.pad > 0;
    else if (id === 'rampa') { m.from ??= k.stat.land ?? 0; ok = (k.stat.land ?? 0) > m.from; }
    else if (id === 'scudo') {
      m.from ??= k.stat.block ?? 0;
      if (k.shield <= 0 && k.item !== 'scudo') { k.item = 'scudo'; k.roll = 0; m.wait = 0; }
      if (k.shield > 0) { m.wait = (m.wait ?? 0) + dt; if (m.wait > 0.9) shieldTest(race, k); }
      ok = (k.stat.block ?? 0) > m.from;
    } else if (id === 'traguardo') { m.lap ??= k.lap; if (k.lap > m.lap) { ok = true; k.done = race.time; k.item = null; } }
    if (ok) { p.okFor = id === 'traguardo' ? 99 : 1.5; passed.push(p.slot); }
  }
  return passed;
}
