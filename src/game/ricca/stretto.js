// Modelli in formato stretto: gli stessi numeri del .json scritto da Blender, riordinati perché la compressione li schiacci a metà.
// I file si chiamano .gz.json perché l'aggiornamento delle app installate accetta solo certe estensioni (electron/aggiorna.js), ma dentro sono binari.
const zig = (v) => { v = (v << 16) >> 16; return ((v << 1) ^ (v >> 15)) & 65535; }, zag = (v) => (v >>> 1) ^ -(v & 1);
const KINDS = [['p', Int16Array, 3], ['n', Int8Array, 3], ['u', Uint16Array, 2], ['i', Uint16Array, 1]];

/** Differenze fra un valore e il precedente, una coordinata alla volta; i numeri a due byte si dividono in bassi e alti. */
function squash(a, k) {
  const n = a.length / k, two = a.BYTES_PER_ELEMENT === 2, out = new Uint8Array(a.length * a.BYTES_PER_ELEMENT);
  for (let c = 0; c < k; c++) for (let i = 0, prev = 0; i < n; i++) { const v = a[i * k + c], at = c * n + i; if (two) { const d = zig(v - prev); out[at] = d & 255; out[a.length + at] = d >> 8; } else out[at] = (v - prev) & 255; prev = v; }
  return out;
}
function stretch(bytes, Kind, k) {
  const two = Kind.BYTES_PER_ELEMENT === 2, len = bytes.length / Kind.BYTES_PER_ELEMENT, n = len / k, out = new Kind(len);
  for (let c = 0; c < k; c++) for (let i = 0, prev = 0; i < n; i++) { const at = c * n + i; prev += two ? zag(bytes[at] | (bytes[len + at] << 8)) : bytes[at]; out[i * k + c] = prev; prev = out[i * k + c]; }
  return out;
}
/** `parts`: { nome: { size, l, p, n, u, i } } con le liste già come numeri. Restituisce i byte da comprimere. */
export function pack(parts) {
  const head = {}, blocks = [];
  for (const [name, s] of Object.entries(parts)) { head[name] = [s.size, s.l, s.p.length / 3, s.i.length]; for (const [key, , k] of KINDS) blocks.push(squash(s[key], k)); }
  const text = new TextEncoder().encode(JSON.stringify(head)), out = new Uint8Array(4 + text.length + blocks.reduce((n, b) => n + b.length, 0));
  new DataView(out.buffer).setUint32(0, text.length, true); out.set(text, 4); let at = 4 + text.length; for (const b of blocks) { out.set(b, at); at += b.length; }
  return out;
}
/** I byte già decompressi tornano liste di numeri. */
export function unpack(bytes) {
  const long = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + long))), parts = {}; let at = 4 + long;
  for (const [name, [size, l, verts, index]] of Object.entries(head)) { const s = parts[name] = { size, l }; for (const [key, Kind, k] of KINDS) { const n = (key === 'i' ? index : verts * k) * Kind.BYTES_PER_ELEMENT; s[key] = stretch(bytes.subarray(at, at + n), Kind, k); at += n; } }
  return parts;
}
