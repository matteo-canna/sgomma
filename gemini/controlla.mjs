// Controlla le consegne in gemini/risposte prima di unirle al gioco. Non modifica nulla.
// Uso: node gemini/controlla.mjs [cartella]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHARS } from '../src/game/characters.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS } from '../src/game/tracks.js';
import { ITEMS } from '../src/art.js';
import { newChars, newTracks } from '../src/contenuti/index.js';

const here = path.dirname(fileURLToPath(import.meta.url)), dir = path.resolve(process.argv[2] ?? path.join(here, 'risposte'));
const merged = new Set([...newChars, ...newTracks].map((o) => o.id)); // già unite: non contano come doppioni
const used = new Set([...CHARS, ...TRACKS].map((o) => o.id).filter((id) => !merged.has(id)).concat(Object.keys(ITEMS)));
let bad = 0, found = 0, errs;
const need = (ok, msg) => { if (!ok) errs.push(msg); };
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, str = (v) => typeof v === 'string' && v.trim().length > 0, hex = (v) => /^#[0-9a-f]{6}$/i.test(v);
const list = (v) => (Array.isArray(v) ? v : []);
const newId = (id) => { need(/^[a-z][a-z0-9]*$/.test(id) && !used.has(id), `id "${id}" non valido o già usato`); used.add(id); };
// I disegni finiscono nella pagina: ammesse solo forme semplici, mai script o collegamenti.
const TAGS = new Set(['path', 'circle', 'ellipse', 'rect', 'g']), ATTRS = new Set('d fill stroke stroke-width stroke-linecap stroke-linejoin cx cy r rx ry x y width height transform opacity'.split(' '));
function svg(s, name) {
  if (!str(s)) return need(false, `${name}: disegno mancante`);
  const rest = s.replace(/<(\/?)([a-z]+)((?:\s+[a-z-]+=(?:'[^'<>&]*'|"[^"<>&]*"))*)\s*\/?>/g, (_, close, tag, at) => {
    need(TAGS.has(tag), `${name}: <${tag}> non ammesso`);
    for (const [, a, v] of at.matchAll(/([a-z-]+)=['"]([^'"]*)/g)) need(ATTRS.has(a) && !/url|script|:/i.test(v), `${name}: attributo ${a} non ammesso`);
    return '';
  });
  need(!rest.trim(), `${name}: contenuto non riconosciuto: ${rest.trim().slice(0, 40)}`);
}
const SIZES = { sfera: 1, scatola: 3, cilindro: 3, cono: 2, anello: 2 };
const shapes = (v, max, name) => { need(list(v).length > 0 && v.length <= max, `${name}: servono da 1 a ${max} forme`); for (const f of list(v)) need(SIZES[f.tipo] === f.misure?.length && f.misure.every((n) => num(n, 0.01, 5)) && f.posizione?.length === 3 && f.posizione.every(Number.isFinite) && hex(f.colore), `${name}: forma sbagliata ${JSON.stringify(f).slice(0, 80)}`); };
const WAVES = ['square', 'triangle', 'sawtooth', 'sine', 'noise'], DRUMS = ['cassa', 'rullante', 'piatto'];

function track(e) {
  const p = e.pista ?? {}, c = e.colori ?? {}, n = p.name;
  newId(p.id); need(str(n), 'pista senza nome'); need(p.theme === p.id && p.mover === e.ostacolo?.id, `${n}: theme e mover devono ripetere gli id`); need(num(p.grip, 0.3, 1), `${n}: grip`);
  for (const k of ['top', 'low', 'verge', 'road', 'line', 'curb']) need(hex(c[k]), `${n}: colore ${k}`);
  for (const [k, q] of [['ground', 3], ['wall', 2], ['leaves', 3], ['bush', 3], ['hill', 3]]) need(list(c[k]).length >= q && c[k].every(hex), `${n}: colori ${k}`);
  need(hex(c.light?.[0]) && hex(c.light?.[1]) && num(c.light?.[2], 0.5, 4) && hex(c.sun?.[0]) && num(c.sun?.[1], 0.5, 4), `${n}: luce`);
  need(['albero', 'cactus', 'abete'].includes(c.plant), `${n}: plant`); need(hex(c.clouds) || c.stars === true, `${n}: clouds o stars`);
  shapes(e.ostacolo?.forme, 8, `${n}: ostacolo`);
  const pts = list(p.points); if (pts.length < 12 || !pts.every((q) => q?.length === 2 && q.every(Number.isFinite))) return need(false, `${n}: points non validi`);
  need([[0, -80], [0, 0], [0, 80]].every((q, i) => pts[i][0] === q[0] && pts[i][1] === q[1]), `${n}: i primi tre punti sono fissi`);
  const good = (o) => num(o?.f, 0.08, 0.99) && (o.lat === undefined || num(o.lat, -6, 6));
  for (const k of ['pads', 'ramps', 'movers']) need(Array.isArray(p[k]) && p[k].every(good), `${n}: ${k} fuori limite`);
  if (!['pads', 'ramps', 'movers'].every((k) => Array.isArray(p[k]) && p[k].every(good))) return;
  need(p.ramps.every((o) => num(o.w, 8, 10) && num(o.lat, -6, 6)) && p.pads.every((o) => num(o.lat, -6, 6)), `${n}: rampe o strisce`);
  need(p.movers.every((o) => num(o.amp, 6, 9) && num(o.speed, 0.6, 1.1) && [0.13, 0.38, 0.6, 0.84].every((b) => Math.abs(b - o.f) >= 0.0299)), `${n}: ostacoli fuori limite o sulle scatole`);
  const t = makeTrack(p), r = 1 / Math.max(...t.curv.map(Math.abs)); let sep = Infinity;
  for (let i = 0; i < t.N; i += 2) for (let j = i + 90; j < t.N; j += 2) if (t.N - j + i >= 90) sep = Math.min(sep, Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]));
  console.log(`  ${n}: ${t.length.toFixed(0)} m, raggio ${r.toFixed(0)}, distanza ${sep.toFixed(0)}`);
  need(num(t.length, 900, 1300), `${n}: lunghezza ${t.length.toFixed(0)} m`); need(r >= 21, `${n}: curva troppo stretta (${r.toFixed(0)} m)`); need(sep >= 40, `${n}: tratti troppo vicini (${sep.toFixed(0)} m)`);
  for (const o of t.ramps) for (let d = 0; d < 28; d++) if (Math.abs(t.curv[Math.round(o.d + d) % t.N]) >= 0.013) { need(false, `${n}: rampa ${o.f} non è su un rettilineo`); break; }
}
function song(s, name) {
  const check = (q, end) => { need(WAVES.includes(q?.onda) && num(q?.volume, 0.01, 0.4), `${name}: traccia ${q?.ruolo}`); need(list(q?.note).length > 0, `${name}: traccia ${q?.ruolo} vuota`); for (const x of list(q?.note)) if (!(num(x?.[0], 0, end) && x[0] + x[2] <= end + 0.01 && x[2] > 0 && (q.onda === 'noise' ? DRUMS.includes(x[1]) : /^[A-G][#b]?[1-7]$/.test(x[1])))) { need(false, `${name}: nota sbagliata ${JSON.stringify(x)}`); break; } };
  need(num(s.bpm, 60, 220) && num(s.battute, 2, 64), `${name}: bpm o battute`); need(list(s.tracce).length > 0, `${name}: nessuna traccia`);
  for (const q of list(s.tracce)) check(q, s.battute * 4); if (s.ultimoGiro) check(s.ultimoGiro.traccia, s.battute * 4);
}
const FILES = {
  'piste.json': (d) => { need(list(d).length > 0, 'elenco vuoto'); list(d).forEach(track); },
  'personaggi.json': (d) => { need(list(d.personaggi).length > 0, 'nessun personaggio'); for (const c of list(d.personaggi)) { newId(c.id); need([c.name, c.kind, c.trait].every(str) && hex(c.color) && hex(c.dark), `${c.id}: testi o colori`); need(num(c.speed, 0.97, 1.04) && num(c.accel, 0.85, 1.25) && num(c.turn, 0.92, 1.12) && num(c.mass, 0.8, 1.6), `${c.id}: valori fuori limite`); svg(c.viso, c.id); shapes(c.testa, 10, `${c.id}: testa`); } for (const [k, b] of Object.entries(d.battute ?? {})) need([...list(b.vittoria), ...list(b.ultimo)].every((t) => str(t) && t.length <= 40), `battute ${k}: troppo lunghe`); },
  'oggetti.json': (d) => { need(list(d.oggetti).length > 0, 'nessun oggetto'); for (const o of list(d.oggetti)) { newId(o.id); need(str(o.nome) && str(o.effetto) && list(o.regole).length > 0, `${o.id}: regole mancanti`); svg(o.icona, o.id); } const ids = [...Object.keys(ITEMS), ...list(d.oggetti).map((o) => o.id)]; for (const id of ids) need(list(d.probabilita?.[id]).length === 2 && d.probabilita[id].every((n) => num(n, 0, 100)), `probabilità di ${id}`); need(list(d.modalita).length > 0 && d.modalita.every((m) => str(m.nome) && list(m.regole).length > 0 && str(m.vittoria)), 'modalità incomplete'); },
  ...Object.fromEntries(['attesa', 'prato', 'deserto', 'ghiaccio', 'arrivo'].map((n) => [`musica-${n}.json`, (d) => song(d, n)])),
  'suoni.json': (d) => { for (const k of ['pecora', 'rotolacampo', 'neve', 'sorpasso', 'primo', 'votato', 'entra', 'conto']) need(list(d[k]).length > 0 && d[k].length <= 5 && d[k].every((t) => num(t.da, 20, 8000) && num(t.a, 20, 8000) && num(t.durata, 0.02, 3) && num(t.volume, 0.01, 0.4) && num(t.ritardo ?? 0, 0, 3) && WAVES.includes(t.onda)), `suono ${k}`); },
  'testi.json': (d) => { need(str(d.guida), 'guida mancante'); for (const k of ['partenza', 'sorpasso', 'colpito', 'pecora', 'ultimogiro', 'vittoria']) need(list(d.telecronaca?.[k]).length > 0 && d.telecronaca[k].every((t) => str(t) && t.length <= 60), `telecronaca ${k}`); },
};
for (const [file, check] of Object.entries(FILES)) {
  const f = path.join(dir, file); if (!fs.existsSync(f)) { console.log(`–  ${file}: non ancora consegnato`); continue; }
  found++; errs = [];
  try { check(JSON.parse(fs.readFileSync(f, 'utf8'))); } catch (e) { errs.push(`non leggibile: ${e.message}`); }
  if (errs.length) bad++; console.log(errs.length ? `✖  ${file}\n   - ${[...new Set(errs)].join('\n   - ')}` : `✔  ${file}`);
}
const extra = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter((f) => !FILES[f] && !/^\.|\.(png|jpe?g|webp)$|^critica\.md$/i.test(f)); if (extra.length) console.log('File non previsti:', extra.join(', '));
console.log(bad ? `\nDa correggere: ${bad} file. Copia queste righe a Gemini.` : `\n${found} file consegnati, tutti a posto.`); process.exit(bad ? 1 : 0);
