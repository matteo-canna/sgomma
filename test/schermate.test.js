// Le schermate: quello che il controllo UX ha corretto non deve tornare. Si leggono i file, senza aprire un browser.
import test from 'node:test';
import { STEPS } from '../src/game/pianeti.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLANETS, mapsOf } from '../src/game/pianeti.js';
import { CHARS } from '../src/game/characters.js';
import { PLANET_TRACKS, TRACKS } from '../src/game/tracks.js';
import { TITLES } from '../src/game/campionato.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const mac = read('src/main.js'), macCss = read('src/mac.css'), pad = read('src/pad/main.js'), padCss = read('src/pad/telefono.css'), pulsanti = read('src/pad/pulsanti.css'), match = read('src/pad/partita.js'), html = read('index.html'), tel = read('pad.html');

test('chi conferma sa che cosa succede: niente «Sicuro?» senza dire a che cosa', () => {
  for (const f of ['src/main.js', 'src/azzera.js', 'src/pad/main.js', 'src/pad/profilo.js']) assert.ok(!/Sicuro\?/.test(read(f)), f);
  assert.match(mac, /Cancello tutto il campionato\?/); assert.match(mac, /Azzero tutta la serata\?/); for (const [n, t] of [['mac', mac], ['telefono', pad]]) assert.match(t, /\$\('uscitaPerche'\)\.textContent = /, n);
});
test('dalla gara, e da un torneo a metà, si esce sempre in due tocchi', () => { for (const t of [mac, pad]) assert.match(t, /\$\('quit'\)\.onclick = .*chiediUscita/); assert.match(mac, /const go = !cupOn\(\) \|\| leaving;/); });
test('sul Mac si clicca, sul telefono si tocca', () => { for (const [n, t] of [['index.html', html], ['src/partita.js', read('src/partita.js')]]) assert.ok(!/[>'`]Tocca /.test(t), n); });
test('ogni finestra del Mac spegne la pagina che ha sotto e la riaccende', () => {
  assert.match(mac, /for \(const k of BEHIND\) \$\(k\)\.inert = true/); assert.match(mac, /for \(const id of BEHIND\) \$\(id\)\.inert = false/);
  const [, list] = mac.match(/const BEHIND = \[([^\]]+)\]/); for (const id of list.match(/\w+/g)) assert.ok(html.includes(`id="${id}"`), id);
});
test('a metà di un GP i comandi dei computer non stanno sotto alla classifica', () => { assert.match(mac, /\$\('setup'\)\.hidden = [^;]*\(over && isGp\(\)\)/); });
test('il codice della stanza non usa il carattere dei titoli, dove la A sembra una Λ', () => {
  assert.match(macCss, /#code b \{ font-family:'Baloo'/); assert.match(padCss, /#door #typed i\) \{ font-family:'Baloo'/);
});
test('il telefono dice che cosa succede mentre il Mac prepara la pista', () => { assert.match(tel, /id="arrivo" role="status"/); assert.match(pad, /Il Mac prepara la pista/); assert.match(mac, /dive: \(lobby \|\| phase === 'end'\) && starting/); });
test('chi esce dalla partita può rientrare con un tocco', () => { assert.match(tel, /id="rientra"[^>]*>Rientra in partita</); assert.match(pad, /\$\('rientra'\)\.onclick/); assert.match(padCss, /max-height:520px[^]*#door #rientra \{ grid-area:4\/1/, 'in orizzontale sta sotto al mirino, dentro lo schermo'); });
test('sul pianeta Moto nessuno propone una safety car che non c\'è', () => { assert.match(pad, /\$\('sicura'\)\.hidden = [^;]*st\.fine\.moto/); assert.match(mac, /id === 'sicure' && onMoto\(\)/); });
test('nella pagina dei pianeti ci stanno tutti, col loro nome', () => {
  // in fila per tre: anche su un iPhone SE (320 pixel di larghezza) ogni pianeta resta un bersaglio comodo
  const [, side] = padCss.match(/\.planets button \{ position:relative; width:min\((\d+)vw/); assert.match(padCss, /\.planets \{[^}]*repeat\(3,/); assert.ok(320 * side / 100 >= 44, 'pianeti troppo piccoli da toccare'); assert.ok(PLANETS.length <= 6, 'più di due righe di pianeti');
  for (const p of PLANETS) assert.ok(p.nome && mapsOf(p).length, p.id);
});
test('nessuna scritta dei tasti sotto i 12 pixel, nessun tasto sotto i 44', () => {
  assert.match(padCss, /\.seg button,\.teams button \{ min-height:44px; \}/); assert.match(padCss, /:is\(#undo,\.undo,#dice\) \{ font-size:13px !important/); assert.match(padCss, /#match \.foot \.every \{ min-height:44px/); assert.match(pulsanti, /min-height:44px/);
});
test('i titoli del campionato chiedono cose che nel gioco ci sono', () => {
  const by = Object.fromEntries(TITLES.map((t) => [t.id, t])); assert.ok(by.piste.quanto <= TRACKS.length + PLANET_TRACKS.length); assert.ok(by.personaggi.quanto <= CHARS.length);
  for (const t of TITLES) { assert.ok(!/tutt[ei] e \d+/.test(t.testo), `${t.nome}: «tutti e N» invecchia appena si aggiunge qualcosa`); assert.ok(t.testo.includes(String(t.quanto)), t.nome); }
});
test('le cartoline delle piste non coprono i comandi sul Mac', () => {
  // misure in rem dal foglio di stile: dove finiscono le cartoline e dove cominciano i comandi, su uno schermo alto 45rem
  const alto = (n) => { const righe = Math.ceil(n / 6), [h, g] = n >= 19 ? [4, 0.85] : [4.25, 1]; return 9.8 + righe * h + (righe - 1) * g; }, comandi = 45 - 8.6 - (2 * 2.7 + 0.5);
  for (const p of PLANETS) if (mapsOf(p).length > 4) assert.ok(alto(mapsOf(p).length) < comandi, `${p.nome}: ${alto(mapsOf(p).length)} contro ${comandi}`);
  assert.match(macCss, /\.album:has\(li:nth-child\(19\)\) button \{ height:4rem; \}/);
});
test('un GP da riprendere si riconosce dal giorno', async () => {
  const { quando } = await import('../src/quando.js'), t = (...a) => new Date(...a).getTime(), now = t(2026, 11, 29, 15);
  assert.equal(quando(t(2026, 11, 29, 9, 5), now), 'oggi alle 9:05'); assert.equal(quando(t(2026, 11, 28, 23, 50), now), 'ieri'); assert.equal(quando(t(2026, 11, 8), now), 'l\'8 dicembre'); assert.equal(quando(t(2026, 11, 1), now), 'il 1º dicembre');
});
test('nell\'ultima pagina del GP le etichette sono corte: quelle lunghe spingono i tasti fuori dal telefono', () => {
  const [, corsa] = tel.match(/<div id="corsa" hidden>(.*?)<\/div>\s*<div id="rivals"/s); const names = [...corsa.matchAll(/<h3>(.*?)<\/h3>/g)].map((m) => m[1]); assert.ok(names.length >= 4);
  for (const n of names) assert.ok(n.length <= 12, n);
});

test('audio e schermo intero: solo icone, con un nome che dice che cosa fa il clic', () => {
  for (const id of ['audio', 'full']) assert.match(html, new RegExp(`<button id="${id}" type="button" class="tondo"><svg[^]*?</svg><span class="dice" aria-hidden="true"></span></button>`));
  assert.match(mac, /Audio pieno: clicca per abbassarlo/); assert.match(mac, /Audio spento: clicca per riaccenderlo/); assert.match(mac, /Esci dallo schermo intero/); assert.match(mac, /setAttribute\('aria-label', label\)/); assert.match(macCss, /\.tondo:is\(:hover,:focus-visible\) \.dice/, 'la scritta compare anche con la tastiera');
  assert.match(macCss, /\.tondo \{[^}]*width:max\(44px/);
});
test('chi entra per primo aspetta gli altri, poi « Avanti » dal telefono o dal Mac', () => {
  assert.equal(STEPS[0], 'ingresso'); assert.match(html, /id="avanti" hidden><p role="status"><\/p><button type="button" class="go">Avanti</); assert.match(mac, /stage === 'ingresso'\) return void \(seated\(\)\.some/, 'Invio va avanti solo se c\'è qualcuno'); assert.match(match, /t: 'step', k: 'scelta'/);
  assert.match(pad, /pronti: 'pianeti', pianeti: 'scelta'/, 'Indietro ripercorre i passi, fino alla pagina d\'attesa');
});
test('a fine gara le manopole dicono che cosa cambiano', () => assert.doesNotMatch(macCss, /\[data-passo=end\] \.dial > span \{ display:none/));
