// Controlla le consegne in gemini/risposte prima di unirle al gioco. Non modifica nulla.
// Uso: node gemini/controlla.mjs [cartella]   (senza cartella: ../gemini/risposte-1.0)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHARS } from '../src/game/characters.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS } from '../src/game/tracks.js';
import { ITEMS } from '../src/art.js';
import { newChars, newTracks } from '../src/contenuti/index.js';

const here = path.dirname(fileURLToPath(import.meta.url)), dir = path.resolve(process.argv[2] ?? path.join(here, '../../gemini/risposte-1.0')), first = path.basename(dir) === 'risposte', third = path.basename(dir) === 'risposte-1.0';
const merged = new Set(first ? [...[...newChars, ...newTracks].map((o) => o.id), 'molla', 'colla'] : []); // primo giro, già unito: non conta come doppione
const used = new Set([...CHARS, ...TRACKS].map((o) => o.id).filter((id) => !merged.has(id)).concat(Object.keys(ITEMS).filter((id) => !merged.has(id))));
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
  need(['albero', 'cactus', 'abete', 'palma'].includes(c.plant), `${n}: plant`); need(hex(c.clouds) || c.stars === true, `${n}: clouds o stars`);
  shapes(e.ostacolo?.forme, 8, `${n}: ostacolo`);
  route(p, n);
}
function route(p, n) {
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
const sfx = (d, keys) => { for (const k of keys) need(list(d[k]).length > 0 && d[k].length <= 5 && d[k].every((t) => num(t.da, 20, 8000) && num(t.a, 20, 8000) && num(t.durata, 0.02, 3) && num(t.volume, 0.01, 0.4) && num(t.ritardo ?? 0, 0, 3) && WAVES.includes(t.onda)), `suono ${k}`); };
const FIRST = {
  'piste.json': (d) => { need(list(d).length > 0, 'elenco vuoto'); list(d).forEach(track); },
  'personaggi.json': (d) => { need(list(d.personaggi).length > 0, 'nessun personaggio'); for (const c of list(d.personaggi)) { newId(c.id); need([c.name, c.kind, c.trait].every(str) && hex(c.color) && hex(c.dark), `${c.id}: testi o colori`); need(num(c.speed, 0.97, 1.04) && num(c.accel, 0.85, 1.25) && num(c.turn, 0.92, 1.12) && num(c.mass, 0.8, 1.6), `${c.id}: valori fuori limite`); svg(c.viso, c.id); shapes(c.testa, 10, `${c.id}: testa`); } for (const [k, b] of Object.entries(d.battute ?? {})) need([...list(b.vittoria), ...list(b.ultimo)].every((t) => str(t) && t.length <= 40), `battute ${k}: troppo lunghe`); },
  'oggetti.json': (d) => { need(list(d.oggetti).length > 0, 'nessun oggetto'); for (const o of list(d.oggetti)) { newId(o.id); need(str(o.nome) && str(o.effetto) && list(o.regole).length > 0, `${o.id}: regole mancanti`); svg(o.icona, o.id); } const ids = [...Object.keys(ITEMS), ...list(d.oggetti).map((o) => o.id)]; for (const id of ids) need(list(d.probabilita?.[id]).length === 2 && d.probabilita[id].every((n) => num(n, 0, 100)), `probabilità di ${id}`); need(list(d.modalita).length > 0 && d.modalita.every((m) => str(m.nome) && list(m.regole).length > 0 && str(m.vittoria)), 'modalità incomplete'); },
  ...Object.fromEntries(['attesa', 'prato', 'deserto', 'ghiaccio', 'arrivo'].map((n) => [`musica-${n}.json`, (d) => song(d, n)])),
  'suoni.json': (d) => sfx(d, ['pecora', 'rotolacampo', 'neve', 'sorpasso', 'primo', 'votato', 'entra', 'conto']),
  'testi.json': (d) => { need(str(d.guida), 'guida mancante'); for (const k of ['partenza', 'sorpasso', 'colpito', 'pecora', 'ultimogiro', 'vittoria']) need(list(d.telecronaca?.[k]).length > 0 && d.telecronaca[k].every((t) => str(t) && t.length <= 60), `telecronaca ${k}`); },
};
const LINES = 'partenza sorpasso colpito ultimogiro vittoria molla colla spinta ostacolo corona coronapersa stella ultimo fotofinish'.split(' '), PRIZES = 'ostacoli colpito colla salti derapate sorpassi barriere erba oggetti rimonta testa coda parate tamponi volo clacson'.split(' ');
const CAST = 'volpe orso rana pinguino leone maiale gatto coniglio'.split(' '), OLD_ITEMS = 'turbo olio razzo scudo bomba fulmine vernice capogiro molla colla'.split(' '), OLD_TRACKS = 'prato deserto ghiaccio spiaggia notte vulcano'.split(' ');
const text = (v, max) => str(v) && v.length <= max, many = (v, n, max, name) => need(list(v).length === n && v.every((t) => text(t, max)) && new Set(v).size === n, `${name}: ne servono ${n}, tutti diversi, massimo ${max} caratteri`);
const names = (v, name) => need(new Set(list(v).map((o) => o.id)).size === list(v).length && list(v).every((o) => /^[a-z][a-z0-9]*$/.test(o.id)), `${name}: id ripetuti o non validi`);
const count = (v, n, name) => need(list(v).length === n, `${name}: ne servono ${n}, trovati ${list(v).length}`);
const EFFECTS = { velocita: [0.7, 1.4], sterzo: [0.6, 1.5], aderenza: [0.4, 1], gravita: [0.4, 1.5], scala: [0.5, 1.6], rimbalzo: [0.5, 3] };
const MEASURES = [...PRIZES, 'vittorie', 'gare', 'podi', 'piste', 'personaggi'];
const goal = (o, name) => need(text(o.nome, 22) && text(o.testo, 60) && MEASURES.includes(o.misura) && num(o.quanto, 1, 10000), `${name} ${o.id}: testi, misura o quantità`);
// "#kart00" sta per il colore del giocatore: per il controllo vale come un colore qualsiasi.
const paint = (v) => list(v).map((f) => ({ ...f, colore: f.colore === '#kart00' ? '#ffffff' : f.colore }));
const SECOND = {
  ...Object.fromEntries('spiaggia notte vulcano corona stelle pazza coppie premi'.split(' ').map((n) => [`musica-${n}.json`, (d) => { song(d, n); need(!OLD_TRACKS.includes(n) || d.ultimoGiro, `${n}: manca ultimoGiro`); }])),
  'suoni-serata.json': (d) => sfx(d, 'squadra spinta pareggio premio conferma quasi corona coronapersa stella stellona regola scade traguardo calamita soffio tamponamento'.split(' ')),
  'clacson.json': (d) => { sfx(d, CAST); for (const k of CAST) need(list(d[k]).every((t) => (t.ritardo ?? 0) + t.durata <= 0.81), `clacson ${k}: più lungo di 0,8 secondi`); },
  'testi-serata.json': (d) => {
    for (const k of LINES) { count(d.telecronaca?.[k], 12, `telecronaca ${k}`); for (const t of list(d.telecronaca?.[k])) need(text(t, 45) && t.split('{nome}').length === 2 && (k !== 'ostacolo' || t.includes('{cosa}')), `telecronaca ${k}: "${t}"`); }
    need(list(d.squadre).length === 16 && d.squadre.every((q) => q?.length === 2 && q.every((n) => text(n, 14))), 'squadre: 16 coppie di nomi, massimo 14 caratteri');
    for (const k of PRIZES) { const x = d.premi?.[k]; need(text(x?.titolo, 24) && list(x?.motivi).length === 2 && x.motivi.every((m) => text(m, 60) && m.includes('{nome}') && m.includes('{n}')), `premio ${k}`); }
    for (const k of ['coppie', 'corona', 'stelle', 'pazza']) need(str(d.regole?.[k]) && d.regole[k].split(/\s+/).length <= 60, `regole ${k}: massimo 60 parole`);
    many(d.consigli, 30, 60, 'consigli'); many(d.penitenze, 20, 70, 'penitenze'); many(d.cori, 8, 30, 'cori');
  },
  'piste.json': (d) => { count(d, 4, 'piste'); FIRST['piste.json'](d); },
  'personaggi.json': (d) => { count(d.personaggi, 4, 'personaggi'); FIRST['personaggi.json'](d); for (const c of list(d.personaggi)) { need(num(c.speed, 0.996, 1.015), `${c.id}: speed tra 0.996 e 1.015`); const b = d.battute?.[c.id]; need(list(b?.vittoria).length === 5 && list(b?.ultimo).length === 5, `battute ${c.id}: 5 e 5`); } },
  'garage.json': (d) => {
    for (const [k, n, max] of [['carrozzerie', 6, 10], ['cappelli', 8, 5]]) { count(d[k], n, k); names(d[k], k); for (const o of list(d[k])) { need(text(o.nome, 16), `${o.id}: nome`); shapes(paint(o.forme), max, o.id); } }
    count(d.adesivi, 12, 'adesivi'); names(d.adesivi, 'adesivi'); for (const o of list(d.adesivi)) { need(text(o.nome, 16), `${o.id}: nome`); svg(o.disegno, o.id); }
  },
  'modalita.json': (d) => {
    count(d.pazza, 16, 'pazza'); names(d.pazza, 'pazza'); const ids = list(d.pazza).map((o) => o.id);
    for (const o of list(d.pazza)) { const e = Object.entries(o.effetti ?? {}); need(str(o.nome) && text(o.avviso, 28) && num(o.secondi, 8, 14), `${o.id}: nome, avviso o secondi`); need(e.length >= 1 && e.length <= 3 && e.every(([k, v]) => (EFFECTS[k] ? num(v, ...EFFECTS[k]) : k === 'specchio' ? typeof v === 'boolean' : k === 'oggetto' && (v === null || OLD_ITEMS.includes(v)))), `${o.id}: effetti fuori limite`); }
    count(d.maiDiSeguito, 10, 'maiDiSeguito'); need(list(d.maiDiSeguito).every((q) => q?.length === 2 && q.every((x) => ids.includes(x))), 'maiDiSeguito: id sconosciuti');
    count(d.stelle, 8, 'stelle'); list(d.stelle).forEach((q, i) => need(list(q).length === 14 && q.every((x) => num(x.f, 0, 1) && num(x.lat, -7, 7) && [1, 3].includes(x.punti)) && q.filter((x) => x.punti === 3).length === 4, `stelle, schema ${i + 1}`));
    count(d.tornei, 8, 'tornei'); for (const t of list(d.tornei)) need(text(t.nome, 22) && text(t.descrizione, 60) && list(t.gare).length === 4 && t.gare.every((g) => OLD_TRACKS.includes(g.pista) && ['gara', 'coppie', 'corona', 'stelle', 'pazza'].includes(g.modo)), `torneo ${t.nome}`);
    many(d.varianti, 10, 70, 'varianti');
  },
  'sfide.json': (d) => {
    for (const [k, n] of [['lampo', 40], ['coppia', 6]]) { count(d[k], n, k); for (const o of list(d[k])) { goal(o, k); need(['gara', 'serata'].includes(o.dove) && [1, 2, 3].includes(o.difficolta) && (k === 'lampo' || o.dove === 'gara'), `${k} ${o.id}: dove o difficolta`); } }
    count(d.album, 30, 'album'); names([...list(d.lampo), ...list(d.coppia), ...list(d.album)], 'sfide'); for (const o of list(d.album)) { goal(o, 'album'); svg(o.icona, o.id); }
    for (const [r, n] of [['comune', 15], ['rara', 10], ['epica', 5]]) count(list(d.album).filter((o) => o.rarita === r), n, `album, ${r}`);
    count(d.patenti, 8, 'patenti'); need(list(d.patenti).every((o, i, a) => text(o.nome, 22) && num(o.gare, 0, 10000) && (!i || o.gare > a[i - 1].gare)), 'patenti: nome o gare non crescenti');
    for (const k of 'gas sterzo derapata oggetto striscia rampa scudo traguardo'.split(' ')) { const x = d.allenamento?.[k]; need(text(x?.mac, 70) && text(x?.telefono, 35) && text(x?.riuscito, 35), `allenamento ${k}`); }
  },
};
// Terzo giro: i mondi si modellano in Blender, quindi le piste portano descrizioni e non forme.
const ITEMS_NOW = Object.keys(ITEMS), TRACKS_NOW = TRACKS.map((t) => t.id), MODES_NOW = 'gara coppie corona stelle pazza patata'.split(' '), NEW_MEASURES = ['passaggi', 'scoppi', 'scorciatoie', 'voti'], NOW = 'patata scoppio regalo dispetto scorciatoia sbaglia record rivale replay'.split(' ');
const data = (f) => JSON.parse(fs.readFileSync(path.join(here, '../src/contenuti', f), 'utf8'));
const change = (o, max) => { const e = Object.entries(o.effetti ?? {}); need(e.length >= 1 && e.length <= max && e.every(([k, v]) => (EFFECTS[k] ? num(v, ...EFFECTS[k]) : k === 'specchio' ? typeof v === 'boolean' : k === 'oggetto' && (v === null || ITEMS_NOW.includes(v)))), `${o.id}: effetti fuori limite`); };
const aim = (o, name) => need(text(o.nome, 22) && text(o.testo, 60) && [...MEASURES, ...NEW_MEASURES].includes(o.misura) && num(o.quanto, 1, 10000), `${name} ${o.id}: testi, misura o quantità`);
const fresh = (v, old, name) => { names(v, name); const had = new Set(old.map((o) => o.id)); for (const o of list(v)) need(!had.has(o.id), `${name}: "${o.id}" esiste già`); };
const THIRD = {
  ...Object.fromEntries('ciliegi giungla sapone autunno patata cerimonia'.split(' ').map((n) => [`musica-${n}.json`, (d) => { song(d, n); need(!TRACKS_NOW.includes(n) || d.ultimoGiro, `${n}: manca ultimoGiro`); }])),
  'suoni-1.0.json': (d) => sfx(d, 'patata ticchetta scoppio regalo dispetto tifo scorciatoia replay record sfida tamburo voto pronto urlo'.split(' ')),
  'testi-1.0.json': (d) => {
    for (const k of NOW) { count(d.telecronaca?.[k], 12, `telecronaca ${k}`); need(new Set(list(d.telecronaca?.[k])).size === 12, `telecronaca ${k}: frasi ripetute`); for (const t of list(d.telecronaca?.[k])) need(text(t, 45) && t.split('{nome}').length === 2 && t.split('{altro}').length === (k === 'rivale' ? 2 : 1), `telecronaca ${k}: "${t}"`); }
    for (const k of ['patata', 'tribuna']) need(str(d.regole?.[k]) && d.regole[k].split(/\s+/).length <= 30, `regole ${k}: massimo 30 parole`);
    many(d.consigli, 20, 60, 'consigli'); many(d.cartolina, 12, 28, 'cartolina');
    const old = data('sfide.json'); count(d.lampo, 20, 'lampo'); fresh(d.lampo, [...old.lampo, ...old.coppia], 'lampo'); for (const o of list(d.lampo)) { aim(o, 'lampo'); need(['gara', 'serata'].includes(o.dove) && [1, 2, 3].includes(o.difficolta), `lampo ${o.id}: dove o difficolta`); }
    count(d.album, 15, 'album'); fresh(d.album, Object.values(data('album.json')).flat(), 'album'); for (const o of list(d.album)) { aim(o, 'album'); svg(o.icona, o.id); } for (const [r, n] of [['comune', 8], ['rara', 5], ['epica', 2]]) count(list(d.album).filter((o) => o.rarita === r), n, `album, ${r}`);
    for (const k of NEW_MEASURES) { const x = d.premi?.[k]; need(text(x?.titolo, 24) && list(x?.motivi).length === 2 && x.motivi.every((m) => text(m, 60) && m.includes('{nome}') && m.includes('{n}')), `premio ${k}`); }
  },
  'piste-1.0.json': (d) => { count(d, 2, 'piste'); for (const e of list(d)) {
    const p = e.pista ?? {}, a = e.aspetto ?? {}, n = p.name; newId(p.id); newId(e.ostacolo?.id); need(str(n) && p.theme === p.id && p.mover === e.ostacolo?.id && num(p.grip, 0.3, 1), `${n}: nome, theme, mover o grip`);
    for (const [k, q] of [['cielo', 3], ['suolo', 3], ['cordoli', 2]]) need(list(a[k]).length === q && a[k].every(hex), `${n}: colori ${k}`); need([a.strada, a.linea, a.sole].every(hex), `${n}: strada, linea o sole`);
    need(list(a.cartelloni).length === 4 && a.cartelloni.every((c) => hex(c?.[0]) && hex(c?.[1]) && text(c?.[2], 12)), `${n}: 4 cartelloni`);
    const l = list(e.arredi); count(l, 6, `${n}: arredi`); for (const o of l) need(/^[\p{L}]+$/u.test(o.nome ?? '') && text(o.descrizione, 200) && num(o.altezza, 0.2, 200) && ['bosco', 'bordo', 'orizzonte', 'simbolo'].includes(o.posto), `${n}: arredo ${o.nome}`);
    need(l.filter((o) => o.posto === 'simbolo').length === 1 && l.some((o) => o.posto === 'orizzonte'), `${n}: serve un simbolo e almeno un orizzonte`); need(str(e.ostacolo?.nome) && str(e.ostacolo?.descrizione), `${n}: ostacolo`); route(p, n);
  } },
  'scorciatoie.json': (d) => { count(d, 6, 'scorciatoie'); for (const id of ['prato', 'deserto', 'vulcano']) count(list(d).filter((o) => o.pista === id), 2, `scorciatoie, ${id}`);
    for (const o of list(d)) { const def = TRACKS.find((t) => t.id === o.pista), name = `${o.pista} ${o.da}`; if (!(def && num(o.da, 0.08, 0.95) && num(o.a, o.da + 0.02, 0.98) && num(o.larghezza, 6, 8) && [o.ingresso, o.rischio, o.perche].every(str))) { need(false, `${name}: campi mancanti o fuori limite`); continue; }
      const t = makeTrack(def), a = t.at(o.da * t.length), b = t.at(o.a * t.length), save = (o.a - o.da) * t.length - Math.hypot(a.x - b.x, a.z - b.z); console.log(`  ${name}: fa risparmiare ${save.toFixed(0)} m`); need(save >= 12, `${name}: fa risparmiare solo ${save.toFixed(0)} m`); } },
  'modalita-1.0.json': (d) => {
    count(d.tribuna, 20, 'tribuna'); names(d.tribuna, 'tribuna'); for (const [k, n] of [['regalo', 8], ['dispetto', 8], ['tutti', 4]]) count(list(d.tribuna).filter((o) => o.tipo === k), n, `tribuna, ${k}`);
    for (const o of list(d.tribuna)) { need(text(o.nome, 20) && text(o.avviso, 28) && num(o.secondi, 4, 10), `${o.id}: nome, avviso o secondi`); need(['ultimo', 'primo', 'scelto', 'tutti'].includes(o.bersaglio) && (o.tipo === 'tutti') === (o.bersaglio === 'tutti') && !(o.tipo === 'regalo' && o.bersaglio === 'primo') && !(o.tipo === 'dispetto' && o.bersaglio === 'ultimo'), `${o.id}: bersaglio sbagliato per ${o.tipo}`); change(o, 2); }
    need(list(d.tribuna).filter((o) => 'specchio' in (o.effetti ?? {})).length <= 3, 'tribuna: troppi specchio');
    count(d.pazza, 12, 'pazza'); fresh(d.pazza, data('modalita.json').pazza, 'pazza'); for (const o of list(d.pazza)) { need(str(o.nome) && text(o.avviso, 28) && num(o.secondi, 8, 14), `${o.id}: nome, avviso o secondi`); change(o, 3); }
    for (const k of ['calmo', 'normale', 'scatenato']) { const x = d.patata?.[k] ?? {}; need(num(x.miccia?.[0], 8, 25) && num(x.miccia?.[1], x.miccia[0], 25) && num(x.perde, 1, 5) && num(x.guadagno, 0.1, 1) && num(x.velocita, 1, 1.2) && num(x.tregua, 0.5, 3) && [1, 2].includes(x.quante), `patata ${k}: valori fuori limite`); }
    count(d.tornei, 8, 'tornei'); for (const t of list(d.tornei)) need(text(t.nome, 22) && text(t.descrizione, 60) && list(t.gare).length === 4 && t.gare.every((g) => TRACKS_NOW.includes(g.pista) && MODES_NOW.includes(g.modo)), `torneo ${t.nome}`);
    const races = list(d.tornei).flatMap((t) => list(t.gare)); need(TRACKS_NOW.every((id) => races.some((g) => g.pista === id)), 'tornei: manca qualche pista'); need(list(d.tornei).filter((t) => list(t.gare).some((g) => g.modo === 'patata')).length >= 4, 'tornei: patata in almeno 4');
    need(JSON.stringify(list(d.scalette).map((s) => s.minuti)) === '[30,60,120]', 'scalette: 30, 60 e 120 minuti'); for (const s of list(d.scalette)) need(list(s.blocchi).length > 0 && s.blocchi.every((b) => num(b.minuti, 1, 60) && text(b.cosa, 60) && num(b.amici, 1, 8)) && s.blocchi.reduce((n, b) => n + b.minuti, 0) === s.minuti, `scaletta ${s.minuti}: blocchi o somma dei minuti`);
    many(d.varianti, 10, 70, 'varianti');
  },
};
const FILES = first ? FIRST : third ? THIRD : SECOND;
for (const [file, check] of Object.entries(FILES)) {
  const f = path.join(dir, file); if (!fs.existsSync(f)) { console.log(`–  ${file}: non ancora consegnato`); continue; }
  found++; errs = [];
  try { check(JSON.parse(fs.readFileSync(f, 'utf8'))); } catch (e) { errs.push(`non leggibile: ${e.message}`); }
  if (errs.length) bad++; console.log(errs.length ? `✖  ${file}\n   - ${[...new Set(errs)].join('\n   - ')}` : `✔  ${file}`);
}
const extra = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter((f) => !FILES[f] && !/^\.|\.(png|jpe?g|webp)$|^(critica(-0\.4|-0\.9\.3)?|scheda-serata)\.md$/i.test(f)); if (extra.length) console.log('File non previsti:', extra.join(', '));
console.log(bad ? `\nDa correggere: ${bad} file. Copia queste righe a Gemini.` : `\n${found} file consegnati, tutti a posto.`); process.exit(bad ? 1 : 0);
