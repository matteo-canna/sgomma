const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/**
 * Sterzo inclinando il telefono, tenuto in orizzontale come un volante. g = accelerazione con la gravità.
 * iPhone e Android la danno con segno opposto, e il telefono si può impugnare nei due versi:
 * in tutti i casi x e y cambiano segno insieme, quindi il prodotto y·segno(x) è sempre giusto.
 */
export function makeTilt(first = 32) {
  let side = 0;
  /** `full`: gradi di inclinazione che valgono lo sterzo tutto girato. */
  return (g, full = first) => {
    const len = Math.hypot(g.x, g.y, g.z);
    if (!(len > 3)) return null; // caduta libera o sensore muto
    // Il verso si aggiorna solo quando è chiaro: a telefono sdraiato x è quasi zero.
    if (!side || (Math.abs(g.x) > 0.35 * len && Math.abs(g.x) > Math.abs(g.y))) side = Math.sign(g.x) || side || 1;
    const s = Math.asin(clamp((g.y * side) / len, -1, 1)) * (180 / Math.PI) / full;
    return Math.abs(s) < 0.07 ? 0 : clamp(s, -1, 1);
  };
}

/** Anticipa il movimento del dito per compensare il ritardo del collegamento via internet. */
export function makeLead(max = 0.09) {
  let last = 0, at = null, slope = 0;
  return (s, now, delay) => {
    if (at !== null && now > at) { const k = clamp((now - at) / 0.05, 0, 1); slope += ((s - last) / (now - at) - slope) * k; }
    last = s; at = now;
    // Vicino allo zero o al massimo non si spinge oltre: niente sbandate inventate.
    if (s === 0 || Math.abs(s) === 1) return s;
    return clamp(s + clamp(slope * Math.min(delay, max), -0.25, 0.25), -1, 1);
  };
}

/** Sensibilità: gradi da inclinare per lo sterzo pieno, e quanto sterza il kart in percentuale. */
export const FEEL = { lean: { min: 10, max: 60, by: 5, first: 30 }, turn: { min: 60, max: 130, by: 10, first: 100 } };
/** Valore salvato o cambiato: sempre dentro i limiti e su un passo valido. */
export const feel = (k, v) => { const f = FEEL[k], n = v === null || v === '' ? NaN : Number(v); return Number.isFinite(n) ? clamp(Math.round(n / f.by) * f.by, f.min, f.max) : f.first; };
