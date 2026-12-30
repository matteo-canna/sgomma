// I mondi, le mappe, i piloti, i kart e i pianeti non stanno nel pacchetto dell'app: si scaricano dal sito la prima volta e restano sul Mac, così poi si corre anche senza rete.
import worlds from '../../contenuti/mondi.json' with { type: 'json' };
import pieces from '../../contenuti/lontani.json' with { type: 'json' }; // lo scrive scripts/lontani.mjs
import { insist } from './insisti.js';

const list = { ...worlds, ...pieces }, SITE = (import.meta.env?.VITE_PUBLIC_URL ?? '').replace(/\/$/, ''), STORE = 'sgomma-mondi', STALL = 15000, coming = new Map(), kept = new Map();
export const isFar = (id) => !!list[id];
/** Una mappa che senza il suo file non si può correre: strada e terreno stanno lì dentro. */
export const isWorld = (id) => !!worlds[id];
export const FAR = Object.keys(list);
const shelf = () => globalThis.caches?.open(STORE).catch(() => null) ?? null;

async function whole(url, { size, sha256 }, tell) {
  const stop = new AbortController(); let timer; const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(new Error('rete troppo lenta')), STALL); };
  try {
    alive(); const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw new Error(`risposta ${r.status}`);
    const data = new Uint8Array(size); let got = 0;
    for (const reader = r.body.getReader(); ;) { const { done, value } = await reader.read(); if (done) break; alive(); if (got + value.length > size) { stop.abort(); throw new Error('file inatteso'); } data.set(value, got); got += value.length; tell(got / size); }
    if (got !== size) throw new Error('file incompleto');
    if (globalThis.crypto?.subtle) { const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map((b) => b.toString(16).padStart(2, '0')).join(''); if (sum !== sha256) throw new Error('file rovinato'); }
    return data;
  } finally { clearTimeout(timer); }
}
/** Prima lo scaffale del Mac, poi la cartella del gioco, poi il sito. */
async function get(id, tell) {
  const w = list[id], path = `/mondi/${w.file}`, box = await shelf(), had = await box?.match(path).catch(() => null);
  if (had) { const data = new Uint8Array(await had.arrayBuffer()); if (data.length === w.size) return data; await box.delete(path); }
  let data, last; for (const from of [...new Set(['', SITE])]) try { data = await insist(() => whole(from + path, w, tell), from || !SITE ? 3 : 1); break; } catch (e) { last = e; }
  if (!data) throw last;
  try { for (const k of await box.keys()) if (new URL(k.url).pathname.startsWith(`/mondi/${id}-`)) await box.delete(k); await box.put(path, new Response(data)); } catch { kept.set(id, data); } // senza scaffale resta in memoria
  return data;
}
/** Porta qui un mondo; più richieste insieme aspettano lo stesso scarico. `tell(da 0 a 1)`. */
export function bring(id, tell = () => {}) {
  if (kept.has(id)) return Promise.resolve(kept.get(id));
  if (!coming.has(id)) { const job = { ears: new Set() }; job.done = get(id, (part) => { for (const f of job.ears) f(part); }).finally(() => coming.delete(id)); coming.set(id, job); }
  const job = coming.get(id); job.ears.add(tell); return job.done;
}
/** I file di un mondo: { nome: byte }. */
export async function openWorld(id) {
  const got = await bring(id), zip = got[0] === 0x1f && got[1] === 0x8b, all = zip ? await new Response(new Blob([got]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : got.buffer.slice(got.byteOffset, got.byteOffset + got.byteLength), n = new DataView(all).getUint32(0, true);
  let at = 4 + n; return Object.fromEntries(JSON.parse(new TextDecoder().decode(new Uint8Array(all, 4, n))).map(([name, size]) => [name, all.slice(at, at += size)]));
}

/** Conta solo le risorse che restano disponibili anche dopo il riavvio. */
export async function savedAssets() {
  const box = await shelf();
  if (!box) return new Set();
  const paths = new Set((await box.keys()).map(k => new URL(k.url).pathname));
  return new Set(FAR.filter(id => paths.has('/mondi/' + list[id].file)));
}
