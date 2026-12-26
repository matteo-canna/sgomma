// Il proprio record, per chi corre da solo: la traiettoria migliore su ogni pista, da rivedere come kart trasparente.
const EVERY = 0.1, K = [20, 20, 5000, 100]; // un punto ogni decimo; quanto si ingrandisce ogni numero per scriverlo in due byte
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Registra il kart `k` dal via all'arrivo. */
export function makeRecorder(k) {
  const pts = []; return {
    step(time) { if (time < 0 || k.done !== null || time < pts.length * EVERY) return; pts.push([k.x, k.z, wrap(k.h), k.y]); },
    pack() { const a = new Int16Array(pts.length * 4); pts.forEach((p, i) => p.forEach((v, j) => { a[i * 4 + j] = Math.max(-32768, Math.min(32767, Math.round(v * K[j]))); })); return btoa(String.fromCharCode(...new Uint8Array(a.buffer))); },
  };
}
/** Dove stava il record al tempo `t`: { x, z, h, y }, o null se era già arrivato. */
export function makeTrail(text) {
  const a = new Int16Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer), n = a.length / 4, at = (i, j) => a[i * 4 + j] / K[j];
  return (t) => { const u = Math.max(0, t) / EVERY, i = Math.floor(u), f = u - i; if (i >= n - 1) return null; const mix = (j) => at(i, j) + (at(i + 1, j) - at(i, j)) * f; return { x: mix(0), z: mix(1), h: at(i, 2) + wrap(at(i + 1, 2) - at(i, 2)) * f, y: mix(3) }; };
}
/** Legge un record salvato; se è rovinato non c'è. */
export function readRecord(text) { try { const r = JSON.parse(text); return r && Number.isFinite(r.t) && typeof r.data === 'string' && r.data.length > 40 ? r : null; } catch { return null; } }
