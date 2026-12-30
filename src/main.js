import { domanda, IN_GARA } from './game/uscita.js';
import { gamepads } from './gamepad.js';
import { connessioni, aggiornaRete } from './connessioni.js';
import { configurazione, equipaggia } from '../shared/formula.js';
import { TROFEI, segnale } from './game/direzione.js';
import { makeDirector } from './regia.js';
import { grandPrixCam } from './game/replay.js';
import { allFonts } from './caratteri.js';
import './bandiera.css';
import './mac.css';
import { portrait } from './game/ricca/ritratto.js';
import { wave } from './pad/sventola.js';
import { mountTitle } from './titolo.js';
import { entitle, makeCosmo, spots } from './cosmo.js';
import { drawing } from './tracciati.js';
import { assignTeams, assign, hue, teamOf as scuderiaDi, teamsOf } from './colori.js';
import { countUp, kick } from './vivo.js';
import QRCode from 'qrcode';
import { HATS, ITEMS, SPLATS } from './art.js';
import { lines } from './contenuti/index.js';
import { modeData, prizeTexts, standEvents, teamNames } from './contenuti/schermo.js';
import postcard from './contenuti/cartolina.json' with { type: 'json' };
import waiting from './contenuti/attesa.json' with { type: 'json' };
import lists from './contenuti/sfide.json' with { type: 'json' };
import lessons from './contenuti/allenamento.json' with { type: 'json' };
import { clickAll, engine, motori, opening, play, playAt, rub, setVolume, song, tap, unlock } from './game/audio.js';
import { makeMotori } from './game/motore.js';
import { RADIO, makeRadio } from './game/radio.js';
import { di, haVoce, zitto } from './parla.js';
import { grafico, schedine, storia } from './riassunto.js';
import { aPezzi, bersaglio, makeOnline } from './giri.js';
import { makeEar, voiceOf } from './game/ascolto.js';
import { addStats, addVotes, awards, closeStats, forAlbum, funniest } from './game/awards.js';
import { MONETA } from './moneta.js';
import { premio } from '../shared/monete.js';
import { CHARS, charById } from './game/characters.js';
import { makeCaster } from './game/comment.js';
import { checkDares, pickDares } from './game/dares.js';
import { LEVELS } from './game/bot.js';
import { FIELD } from './game/campo.js';
import { TITLES, addToSeason, bestTimes, emptySeason, fastestEver, keepTimes, loadSeason, seasonTable, standingOf, titleProgress } from './game/campionato.js';
import { CHAOS, MODES, MODE_IDS, TEAMS, doubled } from './game/modes.js';
import { makeTuner } from './game/quality.js';
import { makeRecorder, makeTrail, readRecord } from './game/record.js';
import { finishCam, goalCam, makeReplay } from './game/replay.js';
import { addDuels, hottest, rivalOf } from './game/rivali.js';
import { PODIO, makeScene } from './game/scene.js';
import { STEPS, makeSchool, schoolTick } from './game/school.js';
import { COUNTDOWN, DT, LAPS, MAX_KARTS, POINTS, STEER_MAX, bestow, gap, makeRace, mates, standings, step, threat, useItem } from './game/sim.js';
import { SKIES, pickSky } from './game/meteo.js';
import { mute } from './game/ricca/atmosfera.js';
import { ERS, dash, knowBest, lamps, study } from './game/guida.js';
import { BOX, GIRI, GOMME, adatta, avanti, boxAperti, distacco, griglia } from './game/weekend.js';
import { gradi, lavagna } from './game/moto.js';
import { GOMMA, PIEGA, distacchi, paintLavagna, paintGaps, paintGomma, paintGrid, paintScuderie } from './fine-settimana.js';
import { CUP_RACES, MINI, addBonus, addCupRace, addRace, addScuderie, addTeamRace, classificaScuderie, cupDone, formTeams, keepCup, miniMondiale, newCup, packSeries, pickTrack, ranking, readCups, teamPoints, turnover, unpackSeries, wakeCup } from './game/series.js';
import { makeTrack } from './game/track.js';
import { MOVER_NAMES, PLANET_TRACKS, STADIUM, TRACKS, trackById, twistFor, variant } from './game/tracks.js';
import { FAR, savedAssets, bring, isFar, isWorld } from './game/ricca/scarica.js';
import { atlasesOf, recipeOf } from './game/ricca/ricette.js';
import { OPEN, makeStand } from './game/tribuna.js';
import { cleanLook, randomLook } from './garage.js';
import { directHost, localPeers, useServers } from './direct.js';
import { img } from './img.js';
import { macPrint, makeReset } from './azzera.js';
import { FAMILIES, PLANETS, STEPS as PATH, about, allMaps, homeOf, isSoon, planetById, toggleMap } from './game/pianeti.js';
import { makeParty } from './partita.js';
import { twinRoom, twoRooms } from './doppia.js';
import { connect, randomCode } from './net.js';
import { howLong, warning, watchQuota } from './limite.js';
import { calm, makeCurtain, makeHall } from './sala.js';
import { fileName, makeFilmer, piece, pieces } from './video.js';
import { FACES } from './volti.js';

const $ = (id) => document.getElementById(id);
const inApp = new URLSearchParams(location.search).has('app');
const PUBLIC_URL = (import.meta.env.VITE_PUBLIC_URL ?? '').replace(/\/$/, '');

// Solo in sviluppo: ?giri=1 accorcia la gara, ?pista=ghiaccio la sceglie e __race espone lo stato ai test.
/** Quanti giri: sul pianeta Formula si scelgono, e un GP già cominciato tiene i suoi. */
const laps = () => (import.meta.env.DEV && Number(new URLSearchParams(location.search).get('giri'))) || (onF1() ? (cupOn() && cup.giri) || (gp?.serie === 'endurance' ? 8 : giri) : LAPS);
if (import.meta.env.DEV) window.__race = () => ({ race, phase, players, series, cup, tuner, scene, season, clip });
const forced = import.meta.env.DEV && new URLSearchParams(location.search).get('pista'), wantSky = import.meta.env.DEV && new URLSearchParams(location.search).get('meteo'); let lastSky = null; // il cielo dell'ultima gara sul pianeta Formula

// ---------------------------------------------------------------- giocatori
/** pid -> { name, char, slot, on, wait, input, last, side, aid, horns } ; slot null = in attesa di posto */
const players = new Map();
const seated = () => [...players.values()].filter((p) => p.slot !== null).sort((a, b) => a.slot - b.slot);
/** Il telefono che comanda insieme al Mac: il primo collegato fra quelli in sala. Se esce passa al successivo, se torna riprende. */
const captain = () => seated().filter((p) => p.on).sort((a, b) => a.since - b.since)[0];
let phase = 'lobby', race, results = null, link = null;

const TRACK_IDS = TRACKS.map((t) => t.id);
const ls = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const series = unpackSeries(ls('sgomma.serata')), saveSeries = () => { ls('sgomma.serata', packSeries(series)); ls('sgomma.premi', packSeries(night)); ls('sgomma.rivali', packSeries(duels)); ls('sgomma.piste', played.slice(-8).join()); };
let radioWay = ['voce', 'scritta', 'spenta'].includes(ls('sgomma.radio')) ? ls('sgomma.radio') : 'voce', sicuraOn = ls('sgomma.sicura') !== 'no', racconto = null; // radio dal box e safety car del pianeta Formula; `racconto`: il riassunto dell'ultima gara
const night = unpackSeries(ls('sgomma.premi')); // conteggi per i premi buffi
const duels = unpackSeries(ls('sgomma.rivali')); let feud = null, stand = null, stood = new Map(); // chi batte chi di fila; tribuna della gara in corso e voti dati da ognuno
const played = (ls('sgomma.piste') ?? '').split(',').filter((id) => trackById(id)); // ultime piste corse
const season = loadSeason(ls('sgomma.campionato')), saveSeason = () => ls('sgomma.campionato', JSON.stringify(season)); let fresh = []; // titoli vinti nell'ultima gara
let given = null, penalty = null; // premi consegnati e penitenza di chi arriva ultimo al torneo
let dares = new Map(), school = null, raceId = ''; const dared = new Map(); // sfide lampo, allenamento in corso, sfide già proposte
let cup = null; // torneo in corso, o appena finito finché non parte un'altra gara
let pro = ls('sgomma.pro') === 'si';
function setPro(v) { if (!free() || cupOn() || starting || !onF1() || onMoto()) return; pro = !!v; ls('sgomma.pro', pro ? 'si' : 'no'); refresh(); }
let giri = GIRI.includes(Number(ls('sgomma.giri'))) ? Number(ls('sgomma.giri')) : LAPS, qualifica = ls('sgomma.qualifica') !== 'no', saved = readCups(ls('sgomma.gp')); // scelte del pianeta Formula; `saved`: i GP interrotti
let grid = null; // la griglia in mostra dopo la qualifica: { rows, timer }
let order = null; // pid nell'ordine d'arrivo: decide chi riposa se siete più di sedici
// Sfida a Coppie: due squadre da due, scelte dal telefono e completate dal computer.
const TEAM_COLORS = ['#ffd21f', '#3d8bff'];
let mode = MODES[ls('sgomma.modo')] && !isSoon(ls('sgomma.modo')) ? ls('sgomma.modo') : 'gara', chaos = Math.max(0, CHAOS.indexOf(ls('sgomma.caos') ?? 'normale')), skill = Math.max(0, LEVELS.findIndex((l) => l.id === (ls('sgomma.computer') ?? 'normale'))), shownRule = null, names = null, sides = null; // sides = squadre della gara in corso
let bots = Math.max(0, Math.min(MAX_KARTS - 1, Number.parseInt(ls('sgomma.bot') ?? '3', 10) || 0)); // quanti computer si vogliono in gara
let leaving = null; // tasto d'uscita in attesa del secondo tocco
const newNames = () => { const other = teamNames.filter((n) => n !== names); names = other[Math.floor(Math.random() * other.length)]; };
newNames();
/** Nei tornei pronti ogni gara ha già pista e modalità. */
const planned = () => (cupOn() ? cup.plan?.gare[cup.race] ?? null : null), modeNow = () => planned()?.modo ?? mode;
const pairs = () => TEAMS.has(modeNow()), teamsNow = () => { const l = seated().filter((p) => p.on).map((p) => ({ id: p.pid, side: p.side ?? null })); return formTeams(l, l.length + rivals(l.length)); };
const badge = (t) => `<i class="tm t${t}"></i>`;
const free = () => phase === 'lobby' || phase === 'end';
let solo = null; // corsa contro il proprio record: { key, old, trail, rec, slot }
let home = null; // la pista della sala, a cui si torna dopo lo stadio
let tape = null, film = null; // registrazione dell'arrivo e replay in corso (fase «replay»)
function setMode(m) { if (!free() || cupOn()) return; if (!MODES[m] || isSoon(m)) return; mode = m; ls('sgomma.modo', mode); play('conferma', 'votato'); refresh(); }
function setLevel(n) { if (!free() || !LEVELS[n]) return; const up = n >= skill; skill = n; ls('sgomma.computer', LEVELS[n].id); play(up ? 'sceltaSu' : 'sceltaGiu', 'conferma'); refresh(); }
function setBots(n) { if (!free() || !Number.isInteger(n) || n < 0 || n >= MAX_KARTS) return; const up = n >= bots; bots = n; ls('sgomma.bot', String(n)); play(up ? 'sceltaSu' : 'sceltaGiu', 'conferma'); refresh(); }
/** Quanti computer correranno davvero con `people` persone: a squadre si completa a numero pari, almeno due contro due; corona e patata vogliono almeno due kart. */
const rivals = (people) => (pairs() ? Math.min(MAX_KARTS, Math.ceil(Math.max(4, people + bots) / 2) * 2) - people : Math.max(['corona', 'patata'].includes(modeNow()) ? 2 - people : 0, Math.min(bots, MAX_KARTS - people)));
function setGiri(n) { if (!free() || cupOn() || gp?.serie==='endurance' || !GIRI.includes(n)) return; giri = n; ls('sgomma.giri', String(n)); play('conferma', 'votato'); refresh(); }
function setQuali(v) { if (!free() || cupOn()) return; qualifica = !!v; ls('sgomma.qualifica', v ? 'si' : 'no'); play(qualifica ? 'on' : 'off', 'conferma'); refresh(); }
function setSicura(v) { if (!free()) return; sicuraOn = !!v; ls('sgomma.sicura', v ? 'si' : 'no'); play(sicuraOn ? 'on' : 'off', 'conferma'); refresh(); }
function setChaos(n) { if (!free()) return; const next = n % CHAOS.length, up = next >= chaos; chaos = next; ls('sgomma.caos', CHAOS[chaos]); play(up ? 'sceltaSu' : 'sceltaGiu', 'conferma'); refresh(); }
/** Rimescola le squadre: due a caso da una parte, gli altri dall'altra. */
function shuffle() { if (!free() || cupOn()) return; const ps = seated().filter((p) => p.on).sort(() => Math.random() - 0.5); ps.forEach((p, i) => { p.side = i % 2; }); newNames(); play('squadra', 'use'); refresh(); }
const cupOn = () => !!cup && !cupDone(cup), isGp = () => !!cup?.plan?.gp;
// I passi prima di una partita: ingresso (si aspettano gli altri col QR grande), scelta, pianeti, pronti; « classica » è la sala dove chi comanda sceglie la pista. Li cambiano solo il Mac e il primo telefono collegato.
let stage = 'ingresso', gp = null, chosen = null, mira = null; // gp = { p: pianeta, l: mappe che si corrono }; chosen = la pista scelta per la gara singola, o null = a caso; mira = il pianeta puntato da chi comanda con un controller
function goStep(k) {
  if (phase !== 'lobby' || starting || !PATH.includes(k) || (k === 'pronti' && !gp)) return;
  const back = PATH.indexOf(k) < PATH.indexOf(stage);
  stage = k; mira = null; if (k === 'pianeti') fetchAhead(); for (const p of players.values()) p.ready = false; play(back ? 'annulla' : 'conferma', 'votato'); refresh();
}
/** Che cosa si gioca: il GP passa dai pianeti; il resto dalla sala, dove si sceglie la pista. */
function choose(k) {
  if (phase !== 'lobby' || isSoon(k)) return; if (k === 'gp') { if (mode !== 'gara') setMode('gara'); return goStep('pianeti'); } const list = FAMILIES[k] ?? (MODES[k] ? [k] : null); if (!list) return;
  if (!list.includes(mode)) setMode(list[0]); goStep('classica');
}
/** Piloti, kart, mappe e pianeti si scaricano in sottofondo appena c'è un momento, tre alla volta, così al via sono già qui. Prima i piloti, per ultimi i mondi grandi. */
async function fetchAhead() {
  const rank = (id) => (CHARS.some((c) => c.id === id) ? 0 : id === 'classico' || id.startsWith('pianeta-') ? 1 : isWorld(id) ? 3 : 2), left = [...FAR].sort((a, b) => rank(a) - rank(b));
  await Promise.all([0, 1, 2].map(async () => { while (left.length) await bring(left.shift()).catch(() => {}); }));
}
if (PUBLIC_URL) setTimeout(fetchAhead, 4000);
function recordFormula() {
  const record = {};
  for (const id of allMaps(planetById('formula'))) {
    const lap = Math.min(...Object.values(season.giri?.[id] ?? {}).map(v=>v.lap ?? Infinity));
    if (Number.isFinite(lap)) record[id] = lapTime(lap);
  }
  return record;
}
/** Chi comanda, dal Mac o dal telefono, ha toccato un pianeta: ci si avvicina e si aprono le sue piste. */
function confirmPlanet(id) { if (phase !== 'lobby' || stage !== 'pianeti' || !id) return; gp = { p: id, l: allMaps(planetById(id)) }; stage = 'pronti'; for (const p of players.values()) p.ready = false; play('pianeta', 'conferma'); refresh(); }
const choosing = () => phase === 'lobby' && stage === 'pronti' && !starting;
function itinerario(id) {
  if (!choosing() || !onF1() || onMoto()) return;
  if (Array.isArray(id)) {
    const l = [...new Set(id)].filter(m=>allMaps(planetById(gp.p)).includes(m));
    if (l.length) { gp.serie='preferite'; gp.l=l; gp.mini=false; refresh(); }
    return;
  }
  const t = TROFEI.find(o=>o.id===id);
  if (!t || !t.piste.every(p=>allMaps(planetById(gp.p)).includes(p))) return;
  gp.serie = id; gp.l = [...t.piste]; gp.mini = false; play('conferma','votato'); refresh();
}
function setMap(id) { if (!choosing() || !allMaps(planetById(gp.p)).includes(id)) return; const had = gp.l.includes(id); delete gp.serie; gp.mini = false; gp.l = toggleMap(planetById(gp.p), gp.l, id); play(had ? 'off' : 'on', 'votato'); refresh(); }
/** Togliere tutte le mappe serve a chi ne vuole poche: poi si tocca solo quelle. */
function setMaps(all) { if (!choosing()) return; delete gp.serie; gp.mini = false; gp.l = all ? allMaps(planetById(gp.p)) : []; play(all ? 'on' : 'off', 'conferma'); refresh(); }
/** Mini mondiale: cinque piste pescate dal calendario. Un altro tocco ne pesca altre. */
function setMini() { if (!choosing() || allMaps(planetById(gp.p)).length <= MINI) return; delete gp.serie; gp.l = miniMondiale(allMaps(planetById(gp.p)), gp.mini ? gp.l : []); gp.mini = true; play('conferma', 'votato'); refresh(); }
/** Riprende un GP interrotto dalla gara a cui si era arrivati. */
function resumeCup(id) {
  const c = saved.find((x) => x.id === id); if (!c || phase !== 'lobby' || starting || !seated().some((p) => p.on)) return; if (mode !== 'gara') setMode('gara');
  cup = wakeCup(c); startRace(true, cup.plan);
}
/** Il via: dalla pagina finale parte il GP; finito un GP si torna ai pianeti. */
function go() {
  if (phase === 'end' && isGp() && !cupOn()) { demo(); return goStep('pianeti'); }
  if (phase === 'lobby' && stage === 'ingresso') return void (seated().some((p) => p.on) && goStep('scelta'));
  if (phase === 'lobby' && stage === 'pronti') return gp.l.length && startRace(true, { gp: true, p: gp.p, sosta: gp.serie === 'endurance', nome: TROFEI.find(o=>o.id===gp.serie)?.nome ?? (gp.mini ? 'Mini mondiale' : `GP ${planetById(gp.p).nome}`), gare: gp.l.map((pista) => ({ pista, modo: 'gara' })) });
  if (phase === 'end' || stage === 'classica') startRace();
}
const crew = () => seated().map((p) => ({ n: p.name, c: p.char, on: p.on, boss: p === captain(), pronto: !!p.ready }));
/** Chi comanda sceglie la pista della gara singola; ritoccandola la toglie, e si va a caso. */
function setTrack(id) { if (!free() || cupOn() || !TRACK_IDS.includes(id)) return; chosen = chosen === id ? null : id; play(chosen ? 'votato' : 'off', 'use'); refresh(); }

/** Il colore di ogni pilota adesso: prima le persone, da chi c'è da più tempo, poi il computer con quelli rimasti. */
let tones = new Map(); const shade = (char) => hue(char, tones.get(char));
/** Il pianeta su cui si corre adesso, se si sa già. Su quelli delle monoposto e delle moto i colori sono quelli delle squadre. */
const planetNow = () => (isGp() ? planetById(cup.plan.p) : phase === 'lobby' && stage === 'pronti' ? planetById(gp?.p) : forced && homeOf(forced)) || null, onF1 = () => !!planetNow()?.monoposto, onMoto = () => !!planetNow()?.moto;
function dye() {
  const ps = seated().sort((a, b) => a.since - b.since), rest = CHARS.filter((c) => !ps.some((p) => p.char === c.id)).map((c) => ({ char: c.id })), used = new Set(), same = pairs();
  if (onF1()) { const all = [...ps.map((p) => ({ char: p.char, want: onMoto() ? p.squadra : p.team })), ...rest], cars = assignTeams(all, planetNow()); tones = new Map(all.map((x, i) => [x.char, cars[i]])); return; }
  const list = [...ps.map((p) => ({ char: p.char, want: p.look?.color })), ...rest], ids = assign(list, same, used); tones = new Map(list.map((x, i) => [x.char, ids[i]]));
}
/** Un colore già di un altro non si può prendere, tranne a squadre: si tiene quello di prima. */
const okLook = (p, l) => { const look = cleanLook(l); if (look.color && !pairs() && seated().some((q) => q !== p && tones.get(q.char) === look.color)) look.color = p.look?.color ?? null; return look; };
const worn = (char, look) => ({ ...look, color: tones.get(char) ?? null });
function freeChar(want) {
  const taken = new Set(seated().map((p) => p.char));
  return (charById(want) && !taken.has(want) ? charById(want) : CHARS.find((c) => !taken.has(c.id))).id;
}
function seat(p) {
  if (p.spettatore) return;
  const used = new Set(seated().map((q) => q.slot)), slot = Array.from({ length: MAX_KARTS }, (_, i) => i).find((s) => !used.has(s));
  if (slot === undefined) return;
  const first = used.size === 0;
  p.char = freeChar(p.want); p.slot = slot; if (phase === 'lobby') play(first ? 'entra-capo' : 'entra', 'use'); p.wait = phase === 'count' || phase === 'race' || phase === 'griglia';
}
/** Chi aspetta un posto, dal primo arrivato. */
const queue = () => [...players.values()].filter((p) => p.slot === null && p.on && !p.spettatore).sort((a, b) => a.since - b.since);
/** Chi guarda e può votare: chi aspetta un posto, chi è arrivato a gara iniziata, chi ha già finito. */
const crowd = () => (phase === 'race' && !school ? [...players.values()].filter((p) => { const k = kartOf(p); return p.on && (!k || k.done !== null); }) : []);
/** Cambi alla prossima gara. Durante il torneo i posti restano fermi. */
function changes() {
  if (!order || cupOn() || (phase !== 'lobby' && phase !== 'end')) return { out: [], in: [] };
  return turnover(seated().map((p) => p.pid), queue().map((p) => p.pid), order);
}
function rotate() {
  const c = changes(), now = Date.now(); order = null;
  for (const pid of c.out) Object.assign(players.get(pid), { slot: null, since: now });
  for (const pid of c.in) seat(players.get(pid));
}
/** I telefoni in tasca si congelano senza scollegarsi: conta solo se si fanno sentire. */
/**
 * Chi tace. Su una rete mobile un vuoto di qualche secondo è normale: il telefono non viene dato per uscito, intanto guida il computer (dopo `COVER`)
 * e appena arriva un comando si torna a guidare. Solo dopo `GONE` è uscito davvero.
 */
const COVER = 700, GONE = 9000, LONG = 3000; let silentAt = 0; // `LONG`: da qui in su chi torna ha due secondi per riprendere in mano il telefono
function interruzione(p) {
  const list=p.interruzioni??=[];
  p.detto=true; list.push(new Date().toLocaleTimeString('it-IT')); if (list.length>5) list.shift();
  $('cadutaRete').textContent=p.name+' · Guida il computer';
  $('cadutaRete').hidden=false;
  clearTimeout(interruzione.timer);
  interruzione.timer=setTimeout(()=>$('cadutaRete').hidden=true,2500);
}
function checkSilent() {
  // Se è il computer che si era fermato (costruisce un mondo, finestra coperta), i messaggi sono ancora in coda: quel tempo non si conta contro i telefoni.
  const now = Date.now(), still = silentAt ? now - silentAt : 0, awake = still < 400; silentAt = now; if (!awake) for (const p of players.values()) { p.seen = Math.min(now, p.seen + still); if (p.ultimoInput) p.ultimoInput = Math.min(now, p.ultimoInput + still); }
  for (const p of players.values()) {
    if (!p.on) continue; const quiet = now - p.seen; if (quiet > GONE) { leave(p); refresh(); continue; } if (phase !== 'race' || !awake) continue;
    // Un ping non garantisce che arrivino ancora comandi di guida. Fino a `COVER` si tiene l'ultimo comando: mollarlo prima spezzerebbe la derapata a ogni singhiozzo della rete.
    const fermo = p.ultimoInput ? now - p.ultimoInput : quiet;
    if (Math.max(quiet, fermo) < COVER) continue;
    const k = kartOf(p); if (!k || k.done !== null) continue; if (!p.cover) { if (k.auto) continue; p.cover = k.auto = k.sporco = true; p.coverAt = now; p.detto = false; } if (!p.detto && Math.max(quiet, fermo) > 1300) interruzione(p); /* un vuoto breve non merita un avviso a tutti */ k.rete = Math.max(quiet, fermo) > 1300 ? 'Rete ferma: guida il computer' : '';
  }
}
/** Il ponte dice che un telefono non c'è più: può essere solo un cambio di connessione, quindi si aspetta un po'. */
function adrift(p) { if (p?.on) p.seen = Math.min(p.seen, Date.now() - (phase === 'race' ? COVER + 1 : GONE - 2500)); }
function sweep() {
  // A gara ferma chi se n'è andato libera il posto, e chi aspettava entra.
  if (phase === 'count' || phase === 'race' || phase === 'replay' || phase === 'griglia') return;
  for (const [pid, p] of players) if (!p.on && Date.now() - p.left > 12000) { p.direct?.close(); players.delete(pid); }
  for (const p of players.values()) if (p.slot === null && p.on) seat(p);
}

/** Pezzi del video chiesti dai telefoni: per la via diretta partono subito, dal ponte un po' alla volta. */
const parcels = [];
setInterval(() => { for (let n = 0; n < 3 && parcels.length; n++) { const { pid, d } = parcels.shift(); if (clip?.id === d.id) link?.send({ to: pid, d: { ...d, b: piece(clip.bytes, d.i) } }); } }, 22);
function sendClip(pid, d, near) { if (!clip || d.id !== clip.id || !Array.isArray(d.want) || !free()) return; for (const i of d.want.slice(0, 24)) if (Number.isInteger(i) && i >= 0 && i < clip.n) { const m = { t: 'clip', id: clip.id, i }; if (near) near({ ...m, b: piece(clip.bytes, i) }); else if (parcels.length < 400) parcels.push({ pid, d: m }); } }
function onPad(pid, d, near = null) {
  const reply = near ?? ((o) => link.send({ to: pid, d: o }));
  let p = players.get(pid);
  if (p) {
    if (d?.t === 'in' && (!Number.isSafeInteger(d.q) || d.q <= (p.seq ?? 0) || p.spettatore)) return;
    if (p.assente && d?.t !== 'hello') return;
    p.seen = Date.now();
    if (d?.t === 'away') { p.assente = true; return leave(p); }
    if (d?.t === 'ping') {
      aggiornaRete(p, d); p.pausaTelefono=d.pausa===true;
      // Era solo rimasto in silenzio: rientra. In gara il kart glielo rende il primo comando, non un ping.
      if (!p.on) { p.on = true; p.last = ''; const k = kartOf(p); if (k?.auto && k.done === null) p.cover = true; refresh(); }
      return reply({ t:'pong', n:d.n });
    }
    if ((p.cover || !p.on) && phase==='race' && !p.rientro && (d?.t==='in'||d?.t==='hello')) {
      const k=kartOf(p);
      // Il conto alla rovescia serve a chi è mancato davvero. Dopo un singhiozzo della rete si riprende subito: due secondi di attesa a ogni vuoto si sentirebbero più del vuoto.
      if (k?.auto && k.done===null && (!p.on || Date.now()-(p.coverAt??0)>LONG)) p.rientro=performance.now()+2000;
    }
    if (p.cover && (d?.t === 'in' || d?.t === 'hello')) { p.cover = false; const k = kartOf(p); if (k && !k.squalificato) { k.auto = false; k.rete = undefined; } }
    if (!p.on && d?.t !== 'hello' && d?.t !== 'in') return;
    if (!p.on) { p.on = true; p.last = ''; const k = kartOf(p); if (k && !k.squalificato) k.auto = false; refresh(); }
  }
  if (d?.t === 'ping') return reply({ t: 'pong', n: d.n });
  if (d?.t === 'hello') {
    const name = String(d.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 12) || 'Pilota', want = String(d.char);
    if (!p) { p = { pid, slot: null, on: true, left: 0, since: Date.now(), seen: Date.now(), input: { s: 0, g: false, b: false }, last: '' }; players.set(pid, p); }
    Object.assign(p, { native:lan && d.padVersion===2, name, want, assente: false, attesa: d.attesa === true, // una pagina del telefono rimasta indietro non conosce la pagina d'attesa: le si mostra la scelta
      on: true, last: '', ers: '', ersSlow: '', seq: 0, uses: Number(d.u) || 0, horns: Number(d.h) || 0, look: okLook(p, d.look), formula:d.formula ? configurazione(d.formula) : null, prof: /^[0-9a-f]{16}$/.test(d.prof) ? d.prof : null, sfide: okSfide(d.sfide) }); setAid(p, d.aid);
    if (d.spettatore && phase === 'lobby' && !cupOn()) p.slot = null;
    if (p.slot === null) {
      p.spettatore = d.spettatore === true;
      seat(p);
    }
    else if (phase === 'lobby' || phase === 'end') { const mine = p.char; p.char = null; p.char = freeChar(charById(want) ? want : mine); }
    const k = kartOf(p); if (k && !k.squalificato) k.auto = false;
    p.ultimoInput = Date.now();
    return refresh();
  }
  if (!p) return;
  if (d?.t === 'rtc') {
    p.direct ??= directHost((m) => link.send({ to: pid, d: { t: 'rtc', ...m } }), (m, r) => onPad(pid, m, r));
    return p.direct.signal(d);
  }
  if (d?.t === 'clip') return sendClip(pid, d, near);
  if (d?.t === 'in') {
    // I comandi arrivano da due strade: vale solo il più recente.
    if (!(d.q > (p.seq ?? 0))) return;
    const t=Date.now();
    if (p.ultimoInput && t-p.ultimoInput<450) p.hz=0.9*(p.hz||0)+0.1*Math.min(125,1000/Math.max(1,t-p.ultimoInput));
    p.seq = d.q; p.ultimoInput = t; p.ingressoFrame=performance.now(); p.simAt=0;
    if (p.rientro>performance.now()) { p.uses=d.u; p.horns=d.h; return; }
    if (d.h > p.horns) { p.horns = d.h; honk(p); }
    if (d.u > p.uses) { p.uses = d.u; const k = kartOf(p); if (k) useItem(race, k); }
    p.input = { s: Math.max(-STEER_MAX, Math.min(STEER_MAX, Number(d.s) || 0)), g: !!d.g, b: !!d.b, e: !!d.e };
  } else if (d?.t === 'track' && p === captain()) setTrack(d.k);
  else if (d?.t === 'stand') { if (stand && crowd().includes(p) && stand.vote(pid, d.k)) { play('voto', 'use'); tellPads(); } }
  else if (d?.t === 'skip') { if (director.active && p === captain()) director.stop(); else if (phase === 'griglia') toRace(); else skipFilm(); }
  else if (d?.t === 'ready' && phase === 'lobby' && stage === 'pronti' && p !== captain()) {
    p.ready = !p.ready;
    const on = seated().filter((q) => q.on);
    const allReady = on.length > 1 && on.every((q) => q === captain() || q.ready);
    play(!p.ready ? 'off' : allReady ? 'tutti-pronti' : 'pronto', 'votato');
    refresh();
  }
  else if (d?.t === 'kind' && p === captain()) choose(d.k);
  else if (d?.t === 'step' && p === captain()) { if (phase === 'end' && !cupOn()) demo(); goStep(d.k); }
  else if (d?.t === 'confirm' && p === captain()) confirmPlanet(planetById(d.k)?.id);
  else if (d?.t === 'maps' && p === captain()) setMaps(!!d.k);
  else if (d?.t === 'map' && p === captain()) setMap(d.k);
  else if (d?.t === 'team' && teamsOf(planetNow()).some((t) => t.id === d.k) && phase === 'lobby') { p[onMoto() ? 'squadra' : 'team'] = d.k; play('colore', 'votato'); refresh(); }
  else if (d?.t === 'start' && p === captain()) { if (!d.cup) go(); else if (!isSoon('cups')) startRace(true, waiting.tornei[d.plan] ?? null); }
  else if (d?.t === 'school' && p === captain()) startSchool();
  else if (d?.t === 'level' && p === captain()) setLevel(d.k);
  else if (d?.t === 'bots' && p === captain()) setBots(d.k);
  else if (d?.t === 'giri' && p === captain()) setGiri(d.k);
  else if (d?.t === 'regole' && p === captain()) setPro(d.k);
  else if (d?.t === 'itinerario' && p === captain()) itinerario(d.k);
  else if (d?.t === 'quali' && p === captain()) setQuali(d.k);
  else if (d?.t === 'sicura' && p === captain()) setSicura(d.k);
  else if (d?.t === 'racconto' && p === captain()) showRacconto();
  else if (d?.t === 'mini' && p === captain()) setMini();
  else if (d?.t === 'resume' && p === captain()) resumeCup(String(d.k));
  else if (d?.t === 'formula' && free() && !starting) { p.formula = configurazione(d.k); refresh(); }
  else if (d?.t === 'gomma' && Object.hasOwn(GOMME,d.k)) { p.gomma = d.k; play('votato', 'use'); refresh(); }
  else if (d?.t === 'caos' && p === captain()) setChaos(CHAOS[d.k] ? d.k : chaos + 1);
  else if (d?.t === 'prizes' && p === captain()) showPrizes();
  else if (d?.t === 'giro') inClassifica(p, d);
  else if (d?.t === 'sfide') p.sfide = okSfide(d.l);
  else if (d?.t === 'aid') { setAid(p, d.aid); refresh(); }
  else if (d?.t === 'look') { const was = p.look?.color; p.look = okLook(p, d.look); if (p.look.color !== was) play('colore', 'votato'); refresh(); }
  else if (d?.t === 'side' && (d.k === 0 || d.k === 1) && free() && !cupOn()) { p.side = d.k; play('votato', 'use'); refresh(); }
  else if (d?.t === 'esci' && IN_GARA.has(phase)) { if (p === captain()) demo(); else lascia(p); }
  else if (d?.t === 'mode' && p === captain()) setMode(d.k);
  else if (d?.t === 'mix' && p === captain()) shuffle();
}
/** Chi si è scelto di sfidare, pista per pista: { pista: id del profilo }. */
const okSfide = (l) => Object.fromEntries(Object.entries(l && typeof l === 'object' ? l : {}).slice(0, 60).filter(([k, v]) => trackById(k) && /^[0-9a-f]{16}$/.test(v)));
function setAid(p, a) { p.aid = { gas: !!a?.gas, steer: !!a?.steer, hand: !!a?.hand, line: !!a?.line, brake: a?.brake !== false }; const k = kartOf(p); if (k) k.aid = p.aid; }
function honk(p) { const k = kartOf(p), now = performance.now(); if (!k || now - (p.honked ?? 0) < 350) return; p.honked = now; k.stat.horn = (k.stat.horn ?? 0) + 1; play(`clacson-${k.char}`, `clacson${k.slot % 4}`); }
const kartOf = (p) => ((phase === 'count' || phase === 'race') && !p.wait && p.slot !== null ? race.karts.find((k) => k.pid === p.pid) : null);

function onNet(m) {
  if (m.t === 'ice') return void useServers(m.l); // la strada veloce via internet
  if (m.t === 'open') { const here = new Set(m.pads); for (const p of players.values()) if (!here.has(p.pid)) adrift(p); else p.seen = Date.now(); }
  else if (m.t === 'leave') adrift(players.get(m.pid));
  else if (m.t === 'm') return onPad(m.pid, m.d);
  refresh();
}
function leave(p) {
  if (!p?.on) return; if (phase==='race' && !(p.cover && p.detto) && kartOf(p)?.done===null) interruzione(p); play('esce');
  Object.assign(p, { on: false, cover: false, left: Date.now(), input: { s: 0, g: false, b: false } });
  const k = kartOf(p); if (k) { k.auto = true; k.rete = undefined; } // finché non torna guida il computer
}

/** Uno solo esce a gara iniziata: il suo kart passa al computer, lui aspetta la prossima. */
function lascia(p) { const k = kartOf(p) ?? race.karts.find((x) => x.pid === p.pid); if (k && k.done === null) k.auto = true; if (k) k.uscito = true; p.wait = true; p.input = { s: 0, g: false, b: false }; play('esce'); refresh(); }

const mateInfo = (o) => o && { n: o.name, pos: o.place };
/** Ogni telefono riceve solo il suo stato, e solo quando cambia. */
const live = { at: 0, list: null };
const outlines=new WeakMap();
function nativeState(p,k){
  const next=phase==='lobby' && stage==='pronti' && gp?.l?.[0];
  const path=next && trackById(next)?trackOf(next):track;
  const paint=p.char && shade(p.char);
  if(!outlines.has(path)){
    const points=Array.from({length:48},(_,i)=>Math.floor(path.N*i/48));
    const axis=a=>{
      const min=Math.min(...points.map(i=>a[i])),max=Math.max(...points.map(i=>a[i]));
      return points.map(i=>Math.round((a[i]-min)*99/(max-min||1)));
    };
    const x=axis(path.x),z=axis(path.z);
    outlines.set(path,x.map((v,i)=>[v,z[i]]));
  }
  const first=phase==='end' && race.karts.find(a=>a.place===1);
  return {version:2,vehicle:onMoto()?'Moto':onF1()?'Formula':'Kart',
    paint:paint?.color,team:paint?.nome,driver:charById(p.char)?.name,
    config:{range:90,normal:60,slow:30},id:raceId,ready:!!p.ready,track:path.name,map:phase==='lobby'?outlines.get(path):undefined,
    total:race.karts.length,km:k?Math.round(k.v*3.6):0,ers:race.pure && k?Math.round(k.ers*20):null,
    count:phase==='count'?Math.max(0,Math.ceil(-race.time)):0,
    gap:first && first.done!=null && k?.done!=null && !race.limit ? Math.max(0,k.done-first.done):null};
}
function tellPads() {
  const q = free() && quota.current(), limit = q && (q.stato === 'vicino' || q.stato === 'quasi') ? { stato: q.stato, parte: Math.floor(q.parte * 100) / 100, manca: Math.ceil(q.manca / 300e3) * 300e3 } : null; // a scatti di cinque minuti: meno messaggi
  const cap = captain(), taken = seated().map((p) => p.char), open = free(), turn = changes(), line = queue();
  const cupInfo = cup && { race: cup.race, of: cup.of, done: cupDone(cup), gp: isGp() }, lobby = phase === 'lobby', people = lobby ? crew().map((c) => [c.c, c.n, c.boss ? 2 : c.pronto ? 1 : 0, c.on ? 1 : 0]) : null;
  const now = pairs() && open ? teamsNow().teams : null, next = open ? planned() : null;
  const clockLeft = race.limit && !open ? Math.max(0, Math.ceil(race.limit - Math.max(0, race.time))) : null;
  const side = (p) => (now ? now.get(p.pid) : race.karts.find((k) => k.pid === p.pid)?.team) ?? null;
  const squads = pairs() ? names.map((n, t) => ({ n, who: seated().filter((p) => p.on && side(p) === t).map((p) => p.name) })) : null;
  const seats = new Set(crowd()), cards = stand?.open, here = Math.max(1, seated().filter((p) => p.on).length);
  const dyed = Object.fromEntries([...new Set([...taken, ...race.karts.map((k) => k.char)])].map((c) => [c, tones.get(c)]).filter(([c, t]) => t && t !== c)), others = (p) => seated().filter((q) => q !== p).map((q) => tones.get(q.char));
  // Velocità e gomme cambiano di continuo: a chi guarda bastano due aggiornamenti e mezzo al secondo, e il ponte online si riempie meno.
  if (Date.now() - live.at >= (here>=8 ? 850 : 400)) { live.at = Date.now(); live.list = seats.size && phase === 'race' && !school && !race.quali ? standings(race).map((x) => [x.slot, x.char, x.name, x.done !== null ? 1 : 0, ...(race.pure && !race.moto ? [x.lap, Math.round(x.v*3.6), Math.round(x.gomma.vita*100)] : [])]) : null; }
  for (const p of players.values()) {
    if (!p.on || p.fisico) continue;
    if (phase==="race" && seats.has(p) && link?.busy?.()) continue;
    const k = kartOf(p) ?? ((phase === 'end' || phase === 'replay' || phase === 'griglia') && !p.wait ? race.karts.find((x) => x.pid === p.pid) : null);
    const msg = JSON.stringify({
      t: 'st', pad:p.native?nativeState(p,k):undefined, bin:true, ripresa:phase==='race' && p.rientro>performance.now()?Math.ceil((p.rientro-performance.now())/1000):0, spettatore: !!p.spettatore, flag: k && !director.active && (phase==='count'||phase==='race') ? segnale(race,k) : null, sigla: director.active && phase==='count' && p===cap, gpResult: phase==='end' && race.pure && !race.moto && !race.quali && k?.human && !k.squalificato && k.done!==null ? {tipo:'gara',id:raceId,pos:k.place,rivale:k.rivale,team:scuderiaDi(k.look.color)?.id,veloce:race.best?.lap?.slot===k.slot,pulita:!k.pen && !k.stat.wall && !k.stat.bump} : null, dive: (lobby || phase === 'end') && starting, step: lobby ? (stage === 'ingresso' && !p.attesa ? 'scelta' : stage) : null, crew: people, gp: lobby && stage === 'pronti' ? gp : null, quota: limit, phase: phase === 'replay' || phase === 'griglia' ? 'race' : phase, film: phase === 'replay', saved: lobby && stage === 'scelta' && p === cap ? saved.map((c) => ({ id: c.id, n: c.plan.nome, r: c.race + 1, of: c.of, at: c.at })) : null, quali: !!k && race.quali ? { t: k.giro !== null ? lapTime(k.giro) : null, via: phase === 'griglia' } : null, fine: onF1() && (lobby || cupOn() || race.quali) ? { record:lobby && stage==='pronti' && !onMoto() ? recordFormula() : null, pro:cup?.pro ?? pro, endurance:gp?.serie==='endurance', gomma: p.gomma ?? adatta(laps()), mia: !!p.gomma, giri: laps(), quali: qualifica, sicura: sicuraOn, ...(onMoto() ? { moto: true } : {}) } : null, live: seats.has(p) ? live.list : null, stand: seats.has(p) && !race.quali ? (cards ? { left: Math.max(1, Math.ceil(cards.until - race.time)), mine: cards.votes.get(p.pid) ?? null, c: cards.cards.map(({ ev, slot }) => ({ n: ev.nome, k: ev.tipo, who: slot === null ? 'a tutti' : race.karts[slot].name })) } : { c: null }) : null, laps: open || race.quali ? laps() : race.laps < 1e3 ? race.laps : laps(), pure: !!k && race.pure, moto: !!k && race.moto, best: phase === 'end' && k?.tm ? { mine: k.tm.best.lap && lapTime(k.tm.best.lap), record: !!k.newBest, top: race.best.lap && { n: race.karts[race.best.lap.slot].name, t: lapTime(race.best.lap.t), me: race.best.lap.slot === k.slot } } : null, cap: p === cap, boss: cap?.name ?? '', full: p.slot === null, taken, tones: dyed, busy: pairs() ? [] : others(p), cup: cupInfo, mode: open ? modeNow() : race.mode, caos: CHAOS[chaos], level: LEVELS[skill].id, bots: open ? { n: rivals(here), most: MAX_KARTS - here } : null, next: next && { k: next.pista, m: next.modo }, left: clockLeft, score: race.ball && !open ? race.goals : null, camp: open ? standingOf(season, p.pid) : null, honors: phase === 'end' ? fresh.filter((t) => t.pid === p.pid).map((t) => t.nome) : [], clip: open && clip ? { id: clip.id, n: clip.n, type: clip.type } : null, mini: open ? null : race.mini?.nome ?? null, prizes: phase === 'end' && hasPrizes(), racconto: phase === 'end' && !!racconto, sicura: !!race.sicura && phase === 'race', award: given?.find((a) => a.pid === p.pid) ?? null, given: given && phase === 'end' ? given.map(({ name, char, titolo }) => ({ name, char, titolo })) : null, penalty: penalty?.pid === p.pid ? penalty.text : null, squads, aid: p.aid, dare: phase === 'end' && dares.has(p.pid) ? { n: dares.get(p.pid).nome, ok: dares.get(p.pid).done, now: dares.get(p.pid).now ?? 0, of: dares.get(p.pid).quanto } : null, sum: phase === 'end' && k?.human ? { id: raceId, c: forAlbum(k.stat), p: race.ball ? null : track.base, k: k.char } : null, school: school && k ? lesson(k.slot) : null, training: !!school, win: phase === 'end' && winner !== null ? { t: winner, n: sides[winner] } : null, turn: turn.out.includes(p.pid) ? 'out' : turn.in.includes(p.pid) ? 'in' : null, ahead: p.slot === null ? line.indexOf(p) : 0, res: phase === 'end' && k ? results : null, rank: phase === 'end' ? evening : null, fun: phase === 'end' ? funniest(night, postcard.momenti) : null, pista: open && !next && !MODES[modeNow()].arena ? { k: chosen } : null,
      you: p.slot === null ? null : { slot: k?.slot ?? -1, char: p.char, name: p.name, wait: p.wait && !k, team: pairs() ? side(p) : null, mate: k ? mateInfo(race.karts.find((o) => mates(o, k))) ?? null : null, pos: k?.place ?? 0, lap: k?.lap ?? 1, pts: race.limit && k ? Math.floor(k.pts) : null, crown: !!k && race.crown?.holder === k.slot, spud: !!k && !!race.spuds?.some((s) => s.holder === k.slot), item: k?.item ?? null, roll: (k?.roll ?? 0) > 0, dizzy: (k?.dizzy ?? 0) > 0, fin: k?.done ?? null, monete: phase === 'end' ? paghe.get(p.pid) ?? null : null, box: !k?.gomma || race.quali ? null : k.box ? (k.box.fase === 'via' ? 'verde' : 'box') : k.gomma.vita < 0.3 && boxAperti(race, k) ? 'gomme' : null, pen: k?.pen || 0 },
    });
    if (msg !== p.last && link.send({ to: p.pid, d: JSON.parse(msg) })) p.last = msg;
  }
}
/** Cosa deve fare adesso chi si allena: { n, mac, tel, ok }. */
function lesson(slot) { const s = school?.[slot]; if (!s) return null; const id = STEPS[Math.min(s.at, STEPS.length - 1)], l = lessons[id]; return { n: Math.min(s.at + 1, STEPS.length), mac: s.okFor > 0 ? l.riuscito : l.mac, tel: s.okFor > 0 ? l.riuscito : l.telefono, ok: s.okFor > 0 }; }
let told = 0; // i segnali al telefono partono per tutte e due le strade: vale il primo che arriva
const fx = (slot, k) => { const pid = race.karts[slot]?.pid, p = pid && players.get(pid); if (!p?.on || p.fisico) return; const d = { t: 'fx', k, n: ++told }; p.direct?.send(d); link.send({ to: pid, d }); };

// ---------------------------------------------------------------- gara
const built = new Map();
const trackOf = (id, twist = '') => { const key = id + twist; if (!built.has(key)) built.set(key, makeTrack(id === STADIUM.id ? STADIUM : variant(trackById(id), twist))); return built.get(key); };
let track = trackOf(trackById(forced)?.id ?? TRACK_IDS[0]), evening = null, winner = null;
await allFonts();
const scene = makeScene($('game')), director = makeDirector(scene), tuner = makeTuner((q, crowd) => scene.setQuality(q, crowd));
let sayOff; const say = makeCaster((t) => { const c = $('cast'); c.textContent = t; c.classList.remove('quip'); c.classList.add('on'); clearTimeout(sayOff); sayOff = setTimeout(() => c.classList.remove('on'), 2800); });
/** Una battuta del pilota guidato dal computer, col suo muso: solo quando c'entra una persona, e di rado. */
let quipAt = 0;
function quip(k, kind) {
  const c = $('cast'), all = lines[k.char]?.[kind] ?? []; if (k.human || !all.length || race.time < quipAt || c.classList.contains('on') || Math.random() > 0.6) return;
  quipAt = race.time + 11; c.innerHTML = `${FACES[k.char]}<span></span>`; c.lastChild.textContent = all[Math.floor(Math.random() * all.length)]; c.classList.add('on', 'quip'); clearTimeout(sayOff); sayOff = setTimeout(() => c.classList.remove('on'), 2600);
}
const hush = () => $('cast').classList.remove('on');
/** Avviso della Tribuna: chi ha deciso, che cosa succede e a chi. */
let noticeOff; function notice(kind, title, text) { const n = $('notice'); n.className = ''; void n.offsetWidth; n.className = `on ${kind}`; n.querySelector('b').textContent = title; n.querySelector('span').textContent = text; clearTimeout(noticeOff); noticeOff = setTimeout(() => { n.className = ''; }, 3400); }
/** L'evento votato è partito. */
function standNews({ ev, kart, by }) {
  for (const pid of by) stood.set(pid, (stood.get(pid) ?? 0) + 1);
  notice(ev.tipo, ev.avviso, `${ev.nome}${kart ? `: ${ev.tipo === 'regalo' ? 'per' : 'a'} ${kart.name}` : ': per tutti'}`); play(ev.tipo === 'dispetto' ? 'dispetto' : 'regalo', ev.tipo === 'dispetto' ? 'zap' : 'pickup'); play('tifo', 'tow');
  if (kart) { say(ev.tipo, kart.name, race.time); note(kart, ev.nome, 2); fx(kart.slot, ev.tipo); } else for (const k of race.karts) { note(k, ev.nome, 2); fx(k.slot, 'mini'); }
}
let shown = ''; // kart mostrati in attesa
let views = [{ slot: null, x: 0, y: 0, w: 1, h: 1 }], huds = [];

// Una targhetta per ogni posto: si vedono solo quelle dei kart schierati, almeno quattro.
const inHall = () => Math.max(4, seated().length);
$('posti').replaceChildren(...Array.from({ length: MAX_KARTS }, (_, i) => { const li = document.createElement('li'); li.textContent = i + 1; return li; })); wave();
/** Il ritratto di un pilota, vestito com'è adesso, in un'immagine: arriva quando è pronto, e se intanto è cambiato vale l'ultimo. */
async function pose(el, char, look) { const key = JSON.stringify([char, look]); if (el.dataset.chi === key) return; el.dataset.chi = key; const url = await portrait(char, look); if (url && el.dataset.chi === key) { el.src = url; el.classList.add('qui'); } }
const plates = Array.from({ length: MAX_KARTS }).map(() => { const li = document.createElement('li'); $('seats').append(li); return li; });
/** Lo spazio che i pannelli lasciano ai kart. */
const room = () => { const c = $('card').getBoundingClientRect(), d = $('dash').getBoundingClientRect(); return { left: c.right, bottom: innerHeight - d.top + (plates[0].offsetHeight || 50) + 20 }; };
/** A fine gara la classifica sta a sinistra e chi ha vinto si vede nello spazio che resta. */
const side = () => ({ left: $('end').getBoundingClientRect().right, bottom: innerHeight - $('dash').getBoundingClientRect().top });
const hall = makeHall(scene, plates, room, side, (k) => { scene.gust(k.x, k.z, k.dist); scene.confetti(k.x, 2.6, k.z, 36, k.dist); }), curtain = makeCurtain($('wipe'), play);

// ---------------------------------------------------------------- lo spazio prima della partita
const cosmo = makeCosmo(document.body), rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
mountTitle(document.querySelector('#lobby h1'), 'hero');
/** Dove sta il pianeta in ogni schermata. L'unità è quella dell'interfaccia: 80 per 45 su uno schermo 16:9. */
const PLACES = {
  ingresso: () => ({ x: innerWidth * 0.83, y: innerHeight * 0.96, r: 33 * rem() }), // la strada scende verso chi guarda
  scelta: () => PLACES.ingresso(), // la stessa vista dell'attesa: nel tasto GP lo stesso pianeta gira in piccolo
  pianeti: () => { const more = spots('#party .planets button'); return { ...(more[PLANETS[0].id] ?? PLACES.ingresso()), more }; },
  pronti: () => ({ x: innerWidth * 0.212, y: innerHeight * 0.52, r: 12 * rem() }),
  classica: () => ({ x: innerWidth * 0.212, y: innerHeight * 0.52, r: 12 * rem() }),
};
/** Dopo il primo telefono il QR sta in un angolo: un clic lo ingrandisce, un altro lo richiude. */
function openCard(on) { const c = $('card'), small = !['ingresso', 'scelta'].includes(document.body.dataset.passo); c.classList.toggle('open', on && small); if (small) { c.setAttribute('role', 'button'); c.tabIndex = 0; c.setAttribute('aria-expanded', on); c.title = 'Mostra il QR in grande'; } else for (const a of ['role', 'tabindex', 'aria-expanded', 'title']) c.removeAttribute(a); }
$('card').addEventListener('click', (e) => { e.stopPropagation(); openCard(!$('card').classList.contains('open')); }); $('card').addEventListener('keydown', (e) => { if (e.target !== $('card')) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); $('card').click(); } });
document.addEventListener('click', () => { if ($('card').classList.contains('open')) openCard(false); });
let spot = null, pointed = null, tourAt = 0, touring = 0;
/** La pista che il pianeta mostra adesso: quella puntata, quella scelta, o una dopo l'altra. */
function aim(now = performance.now()) {
  if (phase !== 'lobby' || (stage !== 'pronti' && stage !== 'classica')) { cosmo.look(null); return; }
  const list = stage === 'pronti' ? (gp?.l ?? []) : TRACK_IDS; if (now > tourAt) { tourAt = now + 2800; touring += 1; }
  const id = pointed ?? ((stage === 'classica' && chosen) || list[touring % Math.max(1, list.length)]); if (!id) return cosmo.look(null); cosmo.look(id);
  const t = trackById(id), m = about(id); $('pin').classList.toggle('loose', !homeOf(id)); if ($('pin').dataset.k !== id) { $('pin').dataset.k = id; $('pin').lastElementChild.innerHTML = '<b></b><span></span>'; $('pin').querySelector('b').textContent = t.name; $('pin').querySelector('span').textContent = m ? `${String(m.km).replace('.', ',')} km, ${['', 'facile', 'media', 'difficile'][m.difficile]}` : ''; kick($('pin'), 'in'); for (const b of document.querySelectorAll('.album [data-k],.tracks [data-k]')) b.classList.toggle('now', b.dataset.k === id); }
}
/** La schermata di adesso: chi l'ha già non si muove. */
function space() {
  const s = phase !== 'lobby' ? '' : stage; document.body.dataset.passo = s || phase; if (s === 'pianeti') entitle(cosmo, 'GP'); if (s === spot) return; const from = spot; spot = s; pointed = null; $('pin').dataset.k = '';
  if (!s) return;
  cosmo.awake(true); cosmo.go(PLACES[s], { id: s === 'pronti' ? gp.p : PLANETS[0].id, snap: from === null, emerge: s === 'pianeti' && from === 'scelta', time: s === 'pianeti' ? 1.5 : s === 'pronti' ? 1.35 : 1.15, mini: s === 'scelta' ? () => document.querySelector('#party .kinds canvas') : null, speed: s === 'pianeti' ? 9 : 4, stars: s === 'pronti' || s === 'classica' ? 0.22 : s === 'pianeti' ? 0.6 : 1 }); aim(); openCard(false);
}

function demo() {
  director.stop();
  setSolo(null); setGhost(false); if (grid) { clearTimeout(grid.timer); grid = null; } $('griglia').hidden = true; stopFilm(); tape = null; endCeremony(); school = null; stand = null; feud = null; dares.clear();
  if (track.arena) track = home ?? trackOf(TRACK_IDS[0]); fresh = [];
  phase = 'lobby'; given = penalty = null; shownRule = null; ruled.clear(); closeSheets(); results = null; evening = null; cup = null; winner = null; sides = null; stage = 'scelta'; hush(); song(null); opening(true);
  for (const p of players.values()) { p.wait = false; p.ready = false; }
  salgono = false; document.body.classList.remove('finale'); racconto = null; zitto(); gather(); setViews(); sweep(); refresh(); space();
}
/** Nella pagina iniziale: chi è entrato prende il suo posto nella barra, e quando ci sono tutti si va avanti. */
function paintPosti(ps) {
  [...$('posti').children].forEach((li, i) => {
    const p = ps[i], key = p ? JSON.stringify([p.name, p.char, p.on, tones.get(p.char)]) : ''; if (li.dataset.k === key) return; const first = !li.dataset.k; li.dataset.k = key; li.className = !p ? '' : p.on ? 'preso' : 'preso gone';
    if (!p) { li.textContent = i + 1; li.removeAttribute('title'); return; } li.innerHTML = `${FACES[p.char]}<b></b>`; li.lastChild.textContent = p.name; li.style.setProperty('--c', shade(p.char).color); if (first) kick(li, 'new');
  });
  const on = ps.filter((p) => p.on), n = on.length; $('posti').setAttribute('aria-label', n ? `Sono entrati in ${n}: ${on.map((p) => p.name).join(', ')}` : 'Sedici posti liberi');
  $('avanti').hidden = !n || stage !== 'ingresso' || phase !== 'lobby'; if (n) $('avanti').firstElementChild.textContent = n === 1 ? `${on[0].name} è dentro. Aspettate gli altri, poi Avanti.` : `Siete in ${n}. Ci siete tutti?`;
}
/** Schiera i kart sulla pista di adesso. */
function gather() { race = makeRace(track, CHARS.slice(0, inHall()).map((c) => ({ char: c.id, name: c.name, human: false })), { laps: 999, monete: false }); hall.lineUp(race); shown = ''; parade(); }
let lined = [];
/** In griglia ci sono i kart di chi si è collegato, già decorati; negli altri posti quelli del computer. */
function parade() {
  if (race.karts.length !== inHall()) { const was = lined; race = makeRace(track, CHARS.slice(0, inHall()).map((c) => ({ char: c.id, name: c.name, human: false })), { laps: 999, monete: false }); hall.lineUp(race); lined = was; setViews(); }
  const ps = seated(), seats = race.karts.map((_, i) => i), rest = CHARS.filter((c) => !ps.some((p) => p.char === c.id)), cast = seats.map((i) => (ps[i] ? { char: ps[i].char, look: worn(ps[i].char, ps[i].look) } : { char: rest[i - ps.length].id, look: worn(rest[i - ps.length].id) })), key = JSON.stringify(cast);
  if (key === shown) return; const first = !shown; shown = key; race.karts.forEach((k, i) => Object.assign(k, { look: undefined }, cast[i])); scene.setRace(race);
  const now = seats.map((i) => ({ pid: ps[i]?.pid ?? null, dress: JSON.stringify(cast[i]) }));
  if (!first) now.forEach((n, i) => { if (n.pid && n.pid !== lined[i]?.pid) hall.move(i, true); else if (n.pid && n.dress !== lined[i]?.dress) hall.move(i, false); }); lined = now;
}
/** Una cosa alla volta: chi preme «Inizia» mentre cambia la pista non perde il tocco. */
let turn = Promise.resolve(); const inTurn = (job) => { turn = turn.then(job).catch((e) => { console.error(e); $('wipe').hidden = true; }); return turn; };
/** La sala si sposta sulla pista scelta: si vede subito dove si correrà. */
let heading = null;
function scenery() {
  const id = planned()?.pista ?? (stage === 'pronti' ? null : chosen);
  if (phase !== 'lobby' || !id || id === track.base || heading) return; heading = id;
  scene.prepare(variant(trackById(id), '')).then(() => scene.ready(trackOf(id))).then(() => inTurn(async () => {
    if (phase === 'lobby') { track = trackOf(id); gather(); setViews(); }
  })).finally(() => { heading = null; if (phase === 'lobby') scenery(); });
}

/** Un giro di prova senza rivali né punti: ognuno fa i suoi otto passi. */
function startSchool() { if (!isSoon('school') && free() && !cupOn() && !starting) { starting = true; inTurn(async () => { await curtain.close('Allenamento', 'Un giro senza rivali', { id: 'prato' }); await scene.ready(trackOf('prato')); goSchool(); await curtain.open(); }).finally(() => { starting = false; }); } }
function goSchool() {
  if (!free() || cupOn()) return; sweep();
  const ps = seated().filter((p) => p.on); if (!ps.length) return refresh();
  for (const p of ps) { p.wait = false; p.input = { s: 0, g: false, b: false }; }
  closeSheets(); given = penalty = null; dares.clear(); sides = null; results = null; evening = null; winner = null; cup = null;
  track = trackOf('prato');
  race = makeRace(track, ps.map((p) => ({ char: p.char, name: p.name, human: true, aid: p.aid })), { laps: Infinity, caos: 1, monete: false });
  race.karts.forEach((k, i) => { k.pid = ps[i].pid; k.look = worn(k.char, ps[i].look); });
  setSolo(null); setGhost(false); tape = null; endCeremony(); stand = null; feud = null; school = makeSchool(race); phase = 'count'; lastCount = 4; hush(); opening(false); scene.setRace(race); setViews(); refresh(); wakeUi();
}

let starting = false;
/** La pista che si sta per correre, se si sa già, e la sua cartolina: da lì parte il video. */
function posterOf(plan) { const id = trackById(forced)?.id ?? (plan ? plan.gare?.[cupOn() ? cup.race : 0]?.pista : planned()?.pista ?? chosen); if (!id || (!plan && MODES[modeNow()].arena)) return {}; const b = phase === 'lobby' && document.querySelector(`.album [data-k="${id}"]`), from = b ? b.getBoundingClientRect() : null; return { id, from: from?.width ? from : null }; }
function startRace(asCup = false, plan = null) {
  if (starting || !free()) return; if (!seated().some((p) => p.on)) return refresh();
  for (const p of seated()) if(p.on && !p.fisico) link?.send({to:p.pid,d:{t:'prova'}});
  director.stop(); starting = true; closeSheets(); inTurn(async () => { await curtain.close('', '', posterOf(plan)); if (await worldsHere(plan)) await launch(asCup, plan); await curtain.open(); }).finally(() => { starting = false; if (phase === 'lobby') { cup = null; spot = ''; space(); refresh(); } });
}
/** Le mappe grandi di questa partita: se mancano si scaricano qui, al buio col tracciato. Senza rete non si parte, e si dice perché. */
async function worldsHere(plan) {
  const ids = (plan?.gare ?? [planned()]).map((g) => trackById(forced)?.id ?? g?.pista).filter((id, i, all) => id && isWorld(id) && all.indexOf(id) === i);
  for (const id of ids) { const { name } = trackById(id); let last = -1; try { await bring(id, (part) => { const n = Math.floor(part * 100); if (n === last) return; const first = last < 0; last = n; if (first) curtain.title(name, `Scarico la mappa: ${n}%`, id); else curtain.note(`Scarico la mappa: ${n}%`); }); } catch (e) { console.warn('Mappa non scaricata:', id, e); setTimeout(() => notice('dispetto', `${name} non è arrivata`, 'La prima volta serve internet: controllate la rete e riprovate'), 600); return false; } }
  return true;
}
/** Modelli della mappa e piloti in gara, se non sono ancora sul Mac. Senza rete si parte lo stesso: la mappa resta spoglia e i piloti semplici. */
async function piecesHere(track, drivers) {
  const maps = atlasesOf(track).filter(isFar), late = (ms) => new Promise((ok) => setTimeout(ok, ms)); let lost = false;
  const parts = maps.map(() => 0), tell = (i) => (part) => { parts[i] = part; const n = Math.floor(parts.reduce((s, x) => s + x, 0) / parts.length * 100); if (n < 100) curtain.note(`Scarico la mappa: ${n}%`); };
  await Promise.all([...maps.map((id, i) => bring(id, tell(i)).catch(() => { lost = true; })), Promise.race([late(6000), Promise.all(drivers.filter(isFar).map((id) => bring(id).catch(() => {})))])]);
  if (lost) setTimeout(() => notice('dispetto', 'Mappa senza decorazioni', 'La prima volta serve internet: poi resta sul Mac'), 600);
}
async function launch(asCup, plan) {
  if (!free()) return;
  sweep(); rotate();
  const ps = seated().filter((p) => p.on);
  if (!ps.length) return refresh();
  if (!cupOn()) { cup = asCup ? newCup(plan) : null; if (isGp()) Object.assign(cup, { id: randomCode(8), pro, giri: laps(), quali: qualifica }); }
  endCeremony(); given = penalty = null;
  const now = modeNow(), set = planned();
  const line = pairs() ? teamsNow() : null;
  if (cup && line) for (const p of ps) p.side = line.teams.get(p.pid); // nel torneo le squadre non cambiano
  for (const p of ps) { p.wait = false; p.input = { s: 0, g: false, b: false }; }
  const id = trackById(forced)?.id ?? set?.pista ?? pickTrack(TRACK_IDS, chosen, played);
  const pitch = !!MODES[now].arena; if (pitch) { home = track.arena ? home : track; track = trackOf(STADIUM.id); } else { track = trackOf(id, forced ? '' : twistFor(id, played, isGp())); played.push(id); if (played.length > 12) played.shift(); }
  await curtain.title(track.name, cupOn() ? `${isGp() ? cup.plan.nome : 'Torneo'}: gara ${cup.race + 1} di ${cup.of}` : MODES[now].name, pitch ? '' : track.base);
  await piecesHere(track, ps.map((p) => p.char)); if (!free()) return;
  if (track.pure) await Promise.race([online.prendi(track.id), new Promise((ok) => setTimeout(ok, 1600))]); // la classifica dei giri: se tarda si parte lo stesso
  await scene.ready(track); if (!free()) return; // il mondo si costruisce dietro la bandiera, senza fermare sigla e telefoni
  chosen = null;
  const rest = CHARS.filter((c) => !ps.some((p) => p.char === c.id));
  // Il computer parte davanti, le persone dietro: più sorpassi fin da subito. Con la qualifica, invece, decide il cronometro.
  dye(); const line0 = [...rest.slice(0, rivals(ps.length)).map((c) => ({ char: c.id, name: c.name, human: false, team: line?.free.shift() })), ...ps.map((p) => ({ char: p.char, name: p.name, human: true, pid: p.pid, team: line?.teams.get(p.pid), aid: p.aid }))];
  const pure = track.pure && now === 'gara', quali = pure && (cup?.quali ?? qualifica) && line0.length > 1, kind = quali ? 'qualifica' : pure ? (track.moto ? 'moto' : 'formula') : now, fresh = pure ? !ruled.has(kind) : kind !== 'gara' && kind !== shownRule; if (pure) ruled.add(kind); shownRule = kind; ruleCard();
  if (pure) { const W = recipeOf(track); lastSky = SKIES[wantSky] ? wantSky : pickSky(track.base, { night: !!W.night, late: W.sky.halo === '#ffa860' }, lastSky); }
  school = null; raceId = randomCode(12); stood = new Map(); results = null; evening = null; winner = null; sides = line && names;
  feud = line || quali ? null : hottest(duels, ps.map((p) => p.pid));
  field(line0, { now, quali, intro: fresh ? 3 : 0 });
  dares = quali ? new Map() : dareUp(ps, line, now);
  hush(); tuner.restart(); opening(false); song(track.base); setViews(); refresh(); wakeUi();
}
const ruled = new Set(); // le regole già spiegate a questa serata
/** Schiera i kart di `line`, già in ordine di griglia: per la gara, o per la sua qualifica. */
function field(line, { now = 'gara', quali = false, intro = 0 } = {}) {
  const human = line.filter((e) => e.human); for (const e of human) { const p = players.get(e.pid); if (track.pure && p) e.gomma = track.moto && p.gomma==="intermedia" ? adatta(laps()) : p.gomma ?? adatta(laps()); }
  if (track.pure) for (const e of line) e.scuderia = scuderiaDi(tones.get(e.char))?.id ?? null;
  race = makeRace(track, line, { laps: quali ? 1 : laps(), mode: now, caos: chaos, level: skill, intro, quali, sky: track.pure ? lastSky : null, ...modeData });
  race.karts.forEach((k, i) => { k.pid = line[i].pid ?? null; const p = players.get(k.pid); k.look = worn(k.char, p?.look ?? looks.get(k.char) ?? randomLook()); if (race.pure && !race.moto && p?.formula) { k.assetto=p.formula.assetto; k.look=equipaggia(k.look.color,p.formula,k.look.hat); }
    if (!k.pid) looks.set(k.char, k.look); if (k.human && !p?.on) k.auto = true; if (k.pid) knowBest(k, bestTimes(season, track.id, k.name)); });
  salgono = false; document.body.classList.remove('finale'); race.senzaSicura = !sicuraOn || race.moto; radio.reset(); zitto(); motore.reset(); racconto = null;
  if (race.pure && !race.moto && !quali) {
    const ids = human.map(k=>k.pid);
    for (const k of race.karts) if (k.pid) {
      const altro = rivalOf(duels,k.pid,ids);
      k.rivale = altro ? players.get(altro)?.name : null;
    }
    race.pro = cup?.pro ?? pro; race.obbligo = !!cup?.plan?.sosta;
    director.open(race);
  }
  tape = quali ? null : makeReplay(race); stand = OPEN && !race.pure ? makeStand(standEvents, bestow) : null; // sul pianeta Formula nessun regalo dalla tribuna
  phase = 'count'; lastCount = 4; scene.setRace(race); setGhost(false); setSolo(!race.pure && now === 'gara' && human.length === 1 && laps() === LAPS ? race.karts.find((k) => k.human) : null); if (race.pure) setGhost(true); // prima si toglie, poi si mette: il kart trasparente è uno solo
}
const looks = new Map(); // i vestiti pescati per i computer: gli stessi in qualifica e in gara
function dareUp(ps, line, now) {
  const table = ranking(series).map((r) => r.pid).filter((id) => ps.some((p) => p.pid === id)), level = (id) => (table.length < 2 || !table.includes(id) ? 0.5 : 1 - table.indexOf(id) / (table.length - 1));
  return pickDares({ people: ps.map((p) => ({ pid: p.pid, char: p.char, level: level(p.pid) })), teams: line ? [0, 1].map((t) => ps.filter((p) => line.teams.get(p.pid) === t).map((p) => p.pid)).filter((t) => t.length === 2) : track.pure ? teamsOf(track).map((t) => ps.filter((p) => scuderiaDi(tones.get(p.char))?.id === t.id).map((p) => p.pid)).filter((t) => t.length === 2) : [], lists, night, used: dared, track, mode: now, laps: laps() });
}
/** Finita la qualifica: la griglia sullo schermo, poi la gara vera con i kart in quell'ordine. */
function showGrid() {
  const rows = griglia(race); mandaGiri(); phase = 'griglia'; hush(); grid = { rows, timer: setTimeout(toRace, 7500) }; saveSeason(); $('big').classList.remove('pop'); $('big').textContent = '';
  paintGrid($('griglia'), rows, { shade, lapTime, track: track.name, laps: laps() }); $('griglia').hidden = false; kick($('griglia'), 'in'); play('premio', 'primo'); say('pole', rows[0].name, 1e6); refresh();
}
function toRace() {
  if (phase !== 'griglia' || !grid || starting) return; clearTimeout(grid.timer); const { rows } = grid; grid = null; starting = true;
  inTurn(async () => {
    await curtain.close(track.name, isGp() ? `${cup.plan.nome}: gara ${cup.race + 1} di ${cup.of}` : 'Si corre', { id: track.base }); if (phase !== 'griglia') return curtain.open(0); $('griglia').hidden = true;
    const ps = rows.filter((r) => r.human && players.get(r.pid)?.on).map((r) => players.get(r.pid)); if (!ps.length) { demo(); return curtain.open(); }
    for (const p of ps) p.input = { s: 0, g: false, b: false };
    const kind = track.moto ? 'moto' : 'formula', fresh = !ruled.has(kind); ruled.add(kind); shownRule = kind; ruleCard(); feud = hottest(duels, ps.map((p) => p.pid));
    field(rows.map(({ char, name, human, pid }) => ({ char, name, human, pid, aid: players.get(pid)?.aid })), { intro: fresh ? 3 : 0 }); if (race.karts[0].human) race.karts[0].stat.pole = 1; dares = dareUp(ps, null, 'gara');
    hush(); setViews(); refresh(); wakeUi(); await curtain.open(300);
  }).finally(() => { starting = false; });
}
/** Il fantasma del pianeta Formula: il giro più veloce mai fatto su questa pista, che riparte a ogni passaggio sul traguardo. */
let ghost = null;
function setGhost(on) {
  if (!on) { if (ghost) scene.setPhantom(null); ghost = null; return; }
  const key = `sgomma.giro.${track.id}`, old = readRecord(ls(key)), io = sfidante(), rival = io && bersaglio(online.giri(track.id), { mio: mioGiro(io), io: io.prof, scelto: io.sfide?.[track.id] ?? null });
  if (rival) { const mine = race, vai = (g) => { if (!g || race !== mine || !ghost) return; ghost.rivale = g; ghost.told = false; scene.setPhantom({ char: charById(g.char)?.id ?? 'volpe', look: cleanLook(g.look) }); }; online.fantasma(track.id, rival.id).then(vai); }
  ghost = { key, old, trail: old && makeTrail(old.data), recs: new Map(race.karts.filter((k) => k.human).map((k) => [k.slot, makeRecorder(k)])), told: false }; scene.setPhantom(old && { char: charById(old.char)?.id ?? 'volpe', look: cleanLook(old.look) });
}
/** La classifica dei giri online. Con una persona sola in gara, o in qualifica, si corre contro il fantasma di chi le sta davanti in classifica (o di chi ha scelto dal telefono). */
const online = makeOnline(() => bridge), sfidante = () => { const hs = race.karts.filter((k) => k.human && !k.auto); return hs.length === 1 ? players.get(hs[0].pid) ?? null : null; };
/** Il giro migliore di `p` su questa pista: quello in classifica o quello rimasto sul Mac. */
const mioGiro = (p) => { const l = [online.giri(track.id).find((g) => g.id === p.prof)?.t, bestTimes(season, track.id, p.name)?.lap].filter(Number.isFinite); return l.length ? Math.min(...l) : null; };
/** I giri migliori di questa gara vanno al telefono di chi li ha fatti, che li mette in classifica col suo profilo. */
function mandaGiri() {
  for (const k of race.karts) { const p = k.human && k.meglio && players.get(k.pid); if (!p?.on || !p.prof) continue; const c = online.giri(track.id).find((g) => g.id === p.prof); if (c && c.t <= k.meglio.t) continue; for (const d of aPezzi(track.id, k.meglio.t, k.meglio.data, randomCode(8))) link.send({ to: k.pid, d }); k.meglio = null; }
}
/** Il telefono ha messo il giro in classifica: lo si dice a tutti. */
function inClassifica(p, d) {
  if (!Number.isInteger(d.posto) || !Number.isInteger(d.di) || !trackById(String(d.k).split('~')[0])) return; const name = trackById(String(d.k).split('~')[0]).name, sotto = typeof d.battuto === 'string' ? d.battuto.slice(0, 12) : null; online.prendi(d.k, true).then(() => refresh());
  setTimeout(() => { if (phase !== 'end' && phase !== 'griglia') return; notice('regalo', d.posto === 1 ? `Record di ${name}!` : `${p.name}: ${d.posto}º giro a ${name}`, sotto ? `${p.name} ha superato ${sotto}` : `Classifica dei giri, ${d.di} ${d.di === 1 ? 'pilota' : 'piloti'}`); play('premio', 'primo'); }, 1200);
}
/** Di chi segue il cronometro: chi corre da solo, o in qualifica la prima persona in pista. In gara in tanti il fantasma non c'è: confonderebbe. */
const haunted = () => { const hs = race.karts.filter((k) => k.human && !k.auto && k.done === null); return race.karts.filter((k) => k.human).length === 1 || race.quali ? hs.sort((a, b) => b.dist - a.dist)[0] : null; };
/** A fine giro: se è il più veloce di sempre diventa il fantasma nuovo. */
function keepGhost(e, k) {
  if (!ghost) return; const rec = ghost.recs.get(k.slot); if (!rec) return; ghost.recs.set(k.slot, makeRecorder(k)); if (e.dirty || k.auto) return;
  if ((race.quali || e.lap > 1) && !race.gialle.some((g) => g.da <= e.lap && g.a >= e.lap) && !(k.meglio?.t <= e.t)) { const data = rec.pack(); if (data.length >= 400) k.meglio = { t: e.t, data }; } // il primo giro parte da fermi: in classifica non vale
  if (ghost.rivale && e.t < ghost.rivale.t) { note(k, `Battuto il fantasma di ${ghost.rivale.name}!`, 2.4); say('record', k.name, race.time); ghost.rivale = null; scene.setPhantom(ghost.old && { char: charById(ghost.old.char)?.id ?? 'volpe', look: cleanLook(ghost.old.look) }); }
  if (ghost.old && e.t >= ghost.old.t) return;
  const data = rec.pack(); if (data.length < 400) return; const first = !ghost.old; ghost.old = { t: e.t, name: k.name, char: k.char, look: k.look, data }; ghost.trail = makeTrail(data); ls(ghost.key, JSON.stringify(ghost.old)); if (ghost.rivale) return; scene.setPhantom({ char: k.char, look: k.look }); if (!first && !(k.noteUntil > race.time)) note(k, 'Battuto il fantasma!', 2);
}
/** Chi corre da solo ha accanto il suo giro migliore su questa pista. */
function setSolo(k) {
  if (!k) { solo = null; return scene.setPhantom(null); }
  const key = `sgomma.record${track.pure ? '3' : track.base === 'foresta' ? '' : '2'}.${track.id}${track.forma ? `.${track.forma}` : ''}`, old = readRecord(ls(key)); solo = { key, old, trail: old && makeTrail(old.data), rec: makeRecorder(k), k, told: false }; scene.setPhantom(old && { char: charById(old.char)?.id ?? k.char, look: cleanLook(old.look) });
}
/** All'arrivo: se è il tempo migliore si salva. */
function closeSolo() {
  if (!solo) return null; const { k, old, key, rec } = solo; solo = null; scene.setPhantom(null); if (k.done === null || k.auto || (old && k.done >= old.t)) return null;
  ls(key, JSON.stringify({ t: k.done, name: k.name, char: k.char, look: k.look, data: rec.pack() })); return old ? old.t - k.done : 0;
}

const clock = (t) => { const m = Math.floor(t / 60), s = (t - m * 60).toFixed(2).padStart(5, '0'); return `${m}:${s}`; };
let star = 0; // chi si vede accanto alla classifica
/** L'arrivo rivisto al rallentatore: circa otto secondi, si salta con un tocco. */
function startFilm() {
  const star = tape.star; if (!star) return false;
  phase = 'replay'; hush(); song(null); const ended = standings(race)[0]; film = tape.start(); film.log = race.log?.at(-1); clip = null;
  filmer.start(race.ball ? `${film.log?.own ? 'Autogol' : 'Gol'} di ${star.name}!` : star.slot === ended.slot ? `Vince ${star.name}!` : `${star.name}: ${star.place}º posto`, race.ball ? `Kart-Calcio, ${race.goals.join(' a ')}` : `${track.name}, ${clock(star.done)}`); film.star = star; film.hit = false; document.body.classList.add('film'); $('film').hidden = false; $('big').classList.remove('pop'); $('big').textContent = '';
  views = [{ slot: null, film: true, star: race.ball ? undefined : star.slot, pose: race.ball ? goalCam(race, tape.side) : race.pure ? grandPrixCam(track, star, film) : finishCam(track, star), x: 0, y: 0, w: 1, h: 1 }]; $('huds').replaceChildren(); huds = []; $('map').hidden = $('teamHud').hidden = $('order').hidden = true; play('replay', 'tow'); setTimeout(() => film && say('replay', star.name, 1e6), 300); refresh(); return true;
}
const filmer = makeFilmer($('game'), tap); let clip = null; // il video dell'ultimo arrivo: { id, type, bytes, n }
function stopFilm() { if (!film) return; filmer.stop().then((v) => { if (!v) return; clip = { ...v, id: randomCode(8), n: pieces(v.bytes) }; refresh(); }).catch(() => {}); film.stop(); film = null; document.body.classList.remove('film'); $('film').hidden = true; }
const skipFilm = () => { if (phase === 'replay') { stopFilm(); endRace(); } };
/** Le monete di questa gara, per chi l'ha corsa: quelle prese in pista e il posto d'arrivo. Le mette nel profilo il telefono (pad/borsa.js). Nel Kart-Calcio vince la squadra intera; senza traguardo niente podio. */
let paghe = new Map();
const paga = (k) => ({ id: raceId, pista: k.monete, posto: race.ball ? (k.team === race.win ? 1 : null) : k.done === null || k.squalificato ? null : k.place, di: race.karts.length }), guadagno = (m) => (m ? m.pista + premio(m.posto, m.di) : 0);
function endRace() {
  const gain = closeSolo(); mandaGiri(); setGhost(false); phase = 'end'; hush(); song(null); $('big').classList.remove('pop'); $('big').textContent = '';
  zitto(); if (race.best?.lap) race.karts[race.best.lap.slot].stat.veloce = 1;
  for (const k of race.karts) { if (race.ball) closeStats(k, null, k.team === race.win, k.team === race.win); else closeStats(k, track.base); }
  addStats(night, race.karts.filter((k) => k.human && k.pid));
  paghe = school ? new Map() : new Map(race.karts.filter((k) => !k.uscito && players.get(k.pid)?.prof).map((k) => [k.pid, paga(k)]));
  const rows = addRace(series, standings(race).map((k) => ({ pid: k.pid, slot: k.slot, char: k.char, name: k.name, done: k.squalificato ? null : k.done, squalificato:k.squalificato, human: k.human }))); checkDares(dares, race.karts, night, true);
  for (const [pid, d] of dares) if (d.done) addBonus(series, pid);
  if (!sides) addDuels(duels, rows.filter((r) => r.pid).map((r) => r.pid)); stand = null;
  for (const [pid, n] of stood) { const p = players.get(pid); if (p) addVotes(night, pid, p.name, p.char ?? freeChar(p.want), n); }
  saveSeries();
  if (cup) { addCupRace(cup, rows); if (race.pure) addScuderie(cup, rows.map((r) => ({ team: scuderiaDi(tones.get(r.char))?.id, done: r.done, human: r.human }))); if (isGp()) { saved = keepCup(saved, cup); ls('sgomma.gp', JSON.stringify(saved)); } }
  const board = cup ? ranking(cup.scores) : ranking(series), won = cup && cupDone(cup);
  const allPairs = cup && (!cup.plan || cup.plan.gare.every((g) => TEAMS.has(g.modo)));
  const duel = sides && (race.ball ? { pts: race.goals, win: race.win } : teamPoints(rows.map((r) => ({ ...r, team: race.karts[r.slot].team })), true)), total = duel && allPairs && addTeamRace(cup, duel), shown = total ?? duel;
  const teamOf = (r) => race.karts.find((k) => (r.pid ? k.pid === r.pid : k.char === r.char))?.team;
  if (won && total) board.sort((a, b) => (teamOf(b) === total.win) - (teamOf(a) === total.win) || b.pts - a.pts);
  winner = duel ? ((won && total) || duel).win : null;
  if (won) { const last = board.filter((r) => players.has(r.pid)); if (last.length > 1) penalty = { pid: last.at(-1).pid, name: last.at(-1).name, text: waiting.penitenze[Math.floor(Math.random() * waiting.penitenze.length)] }; }
  const scored = (k) => { const { pts } = race.karts[k.slot], n = Math.floor(pts), even = race.karts.some((o) => o.slot !== k.slot && Math.floor(o.pts) === n && Math.floor(o.pts * 10) !== Math.floor(pts * 10)); if (even && ['corona', 'patata'].includes(race.mode)) return `${(Math.floor(pts * 10) / 10).toFixed(1).replace('.', ',')} ${race.mode === 'corona' ? 's di corona' : 'punti'}`; return race.ball ? `${n} gol` : race.mode === 'corona' ? `${n} s di corona` : `${n} ${n === 1 ? 'punto' : 'punti'}`; };
  seasonNews(rows, won ? board[0].pid ?? null : null);
  order = (won ? board : rows).map((r) => r.pid).filter((id) => players.has(id));
  evening = board.slice(0, 16).map(({ name, char, pts, wins }) => ({ name, char, pts, wins }));
  results = rows.map((k) => ({ monete: guadagno(paghe.get(k.pid)), dare: !!dares.get(k.pid)?.done, slot: k.slot, char: k.char, name: k.name, cpu: !k.human, team: race.karts[k.slot].team, pts: k.squalificato ? 0 : duel && !k.human ? POINTS[rows.indexOf(k)] : k.pts, time: k.squalificato ? 'Squalifica' : race.limit ? scored(k) : k.done === null ? (k.human ? 'Non arrivato' : '') : `${clock(k.done)}${race.karts[k.slot].pen ? ` (+${race.karts[k.slot].pen} s)` : ''}` }));
  $('endTitle').textContent = won && total ? `Coppa: ${sides[winner]}!` : won ? `Coppa a ${board[0].name}!` : duel && !cup ? `Vince la squadra ${sides[winner]}!` : cup ? `${isGp() ? cup.plan.nome : 'Torneo'}: gara ${cup.race} di ${cup.of}` : gain !== null ? (gain ? `Record! -${gain.toFixed(2).replace('.', ',')} s` : 'Primo record!') : 'Arrivo!';
  if (gain !== null) { play('record', 'primo'); setTimeout(() => phase === 'end' && say('record', results.find((r) => !r.cpu)?.name ?? '', 2e6), 400); }
  { const q = race.best?.lap, ever = race.pure && fastestEver(season, track.id); $('fastest').hidden = !q; if (q) { const who = race.karts[q.slot]; $('fastest').innerHTML = '<span><b>Giro veloce</b><em></em><i></i></span><span><b>Record del circuito</b><em></em><i></i></span>'; const [a, b] = $('fastest').children; a.children[1].textContent = who.name; a.children[2].textContent = lapTime(q.t); b.hidden = !ever; if (ever) { b.children[1].textContent = ever.name; b.children[2].textContent = lapTime(ever.lap); } } }
  $('rankTitle').textContent = isGp() ? cup.plan.nome : cup ? 'Il torneo' : 'La serata'; $('boards').hidden = won; $('podium').hidden = !won;
  $('endTitle').classList.toggle('long', $('endTitle').textContent.length > 20);
  { const all = cup && race.pure ? classificaScuderie(cup) : []; $('scuderie').hidden = !all.length; $('scuderie').classList.toggle('fine', !!won); $('scuderieTitle').textContent = won && all[0] ? `${race.moto ? 'Squadra' : 'Scuderia'} campione: ${teamsOf(race).find((t) => t.id === all[0].id).nome}` : race.moto ? 'Squadre' : 'Scuderie'; paintScuderie($('scuderieList'), all, won ? 3 : rows.length > 12 ? 4 : 6); if (won) $('podium').after($('scuderie')); else $('boards').append($('scuderie')); }
  $('teamEnd').hidden = !duel; if (duel) $('teamEnd').innerHTML = teamLine(shown.pts, total ? (won ? 'Torneo' : 'Totale') : race.byPress ? 'Decide chi ha attaccato di più' : '');
  $('penalty').hidden = !won || !penalty; $('penalty').textContent = penalty ? `Penitenza per ${penalty.name}: ${penalty.text}` : '';
  $('boards').classList.toggle('many', Math.max(rows.length, evening.length) > 5); $('boards').classList.toggle('crowd', Math.max(rows.length, evening.length) > 8); $('boards').classList.toggle('horde', Math.max(rows.length, evening.length) > 12);
  if (won) podium(total ? board.map((r) => ({ ...r, team: teamOf(r) })) : board, total);
  racconto = race.pure && race.laps > 1 ? { race, line: standings(race) } : null; festa(won && !total ? board.slice(0, 3) : null);
  star = won ? race.karts.find((k) => (board[0].pid ? k.pid === board[0].pid : k.char === board[0].char))?.slot ?? 0 : rows[0].slot;
  $('table').replaceChildren(...results.map((r, i) => { const li = document.createElement('li'); li.style.cssText = `--n:${i};--c:${shade(r.char).color}`; li.innerHTML = `<b>${i + 1}º</b>${FACES[r.char]}${r.team === null ? '' : badge(r.team)}<span></span>${r.cpu ? '<u class="cpu">CPU</u>' : ''}<span></span><em>${r.pts ? `+${r.pts}` : ''}${r.dare ? '<small>+1 sfida</small>' : ''}</em>${paghe.size ? `<u class="soldi">${r.monete ? `${MONETA}+${r.monete}` : ''}</u>` : ''}`; const [a, b] = li.querySelectorAll('span'); a.textContent = r.name; b.textContent = r.time; return li; }));
  $('rank').replaceChildren(...evening.map((r, i) => { const li = document.createElement('li'); li.style.cssText = `--n:${i + 2};--c:${shade(r.char).color}`; li.innerHTML = `<b>${i + 1}º</b>${FACES[r.char]}<span></span><em>${r.pts}</em>`; li.querySelector('span').textContent = r.name; return li; }));
  kick($('end'), 'in'); countUp($('rank').querySelectorAll('em')); for (const ms of [500, 1300, 2300]) setTimeout(() => { if (phase === 'end' && !ceremony) { const k = race.karts[star]; scene.confetti(k.x, 3.4, k.z, 60, k.dist); play('coriandoli'); } }, ms);
  for (const p of players.values()) p.wait = p.wait && !race.karts.some((k) => k.pid === p.pid);
  if (duel && (!cup || won)) newNames();
  setViews(); refresh();

}

/** La gara entra nel Campionato: qui si dicono titoli nuovi, record di pista e sorpassi in testa. */
function seasonNews(rows, cupWinner) {
  const people = rows.filter((r) => r.pid).map((r) => { const k = race.karts[r.slot]; return { pid: r.pid, name: r.name, char: r.char, pts: r.pts + (dares.get(r.pid)?.done ? 1 : 0), won: race.ball ? k.team === race.win : rows[0] === r, stat: k.stat, time: !race.limit && race.mode !== 'pazza' && race.laps === LAPS && !k.auto ? k.done : null }; }); if (!people.length) return;
  const news = addToSeason(season, people, { track: race.ball || race.limit ? null : track.base, cup: cupWinner }); saveSeason(); paintSeason(); fresh = news.titles; let wait = 900;
  const later = (job) => { setTimeout(() => { if (phase === 'end' && !ceremony) job(); }, wait); wait += 3700; }, best = news.records.find((r) => r.old !== null);
  for (const t of news.titles.slice(0, 3)) later(() => { notice('regalo', 'Titolo nuovo!', `${t.name}: ${t.nome}`); play('premio', 'primo'); });
  if (best) later(() => { notice('regalo', 'Record della pista!', `${best.name}: ${clock(best.t)}`); play('record', 'primo'); }); if (news.lead) later(() => { say('campionato', news.lead, 3e6); play('primo'); });
}
const hasPrizes = () => night.size > 0 && awards(night, prizeTexts).length > 0;
/** Cerimonia: un premio alla volta, con il pilota vero che esulta davanti al traguardo. */
let ceremony = null;
function showPrizes() {
  director.stop();
  if (phase !== 'end' || !night.size) return;
  if (ceremony) return ceremony.at < given.length - 1 ? nextPrize() : endCeremony(true);
  given = awards(night, prizeTexts).slice(0, 16); if (!given.length) return;
  // Sul palco salgono quattro kart per volta, ognuno col vestito di chi lo guida.
  ceremony = { at: -1, group: -1, race: null, timers: [] }; $('awards').hidden = false; $('awards').className = 'sheet live'; document.body.classList.add('ceremony'); nextPrize();
}
function stageFor(g) {
  const who = given.slice(g * 4, g * 4 + 4), rest = CHARS.filter((c) => !who.some((a) => a.char === c.id)), cast = [0, 1, 2, 3].map((i) => (who[i] ? { char: who[i].char, look: worn(who[i].char, players.get(who[i].pid)?.look) } : { char: rest[i].id, look: worn(rest[i].id) }));
  ceremony.race ??= race; race = makeRace(track, cast.map((c) => ({ char: c.char, name: '', human: false })), { laps: 999, monete: false }); race.karts.forEach((k, i) => { k.look = cast[i].look; }); hall.lineUp(race); ceremony.group = g; scene.setRace(race);
}
function nextPrize() {
  const c = ceremony, at = ++c.at, a = given[at], g = Math.floor(at / 4), later = (ms, job) => c.timers.push(setTimeout(() => { if (ceremony === c && c.at === at) job(); }, ms)); c.timers.forEach(clearTimeout); c.timers = [];
  if (g !== c.group) stageFor(g);
  $('prizeStep').textContent = `Premio ${at + 1} di ${given.length}`; $('prizeName').textContent = a.titolo; $('prizeWho').textContent = 'E il premio va a…'; $('prizeWhy').textContent = ''; $('awards').classList.remove('told'); kick($('prize'), 'deal'); $('prize').dataset.k = at % 4;
  $('awardsNext').textContent = at < given.length - 1 ? 'Avanti' : 'Fine della premiazione'; views = [{ slot: null, pose: hall.stage(at % 4, () => 1 - $('prize').getBoundingClientRect().top / innerHeight), x: 0, y: 0, w: 1, h: 1 }]; play('tamburo', 'count'); refresh();
  later(calm.matches ? 400 : 1500, () => { $('prizeWho').textContent = a.name; $('prizeWhy').textContent = a.motivo; $('awards').classList.add('told'); play('premio', 'primo'); play('tifo', 'tow'); hall.cheer(at % 4); const k = race.karts[at % 4]; scene.confetti(k.x, 3, k.z, 90, k.dist); });
  later(7500, () => (at < given.length - 1 ? nextPrize() : null));
}
function endCeremony(back = false) {
  $('awards').hidden = true; document.body.classList.remove('ceremony'); const c = ceremony; if (!c) return; c.timers.forEach(clearTimeout); ceremony = null; race = c.race ?? race;
  if (back) { scene.setRace(race); if (salgono) festa(ranking(cup.scores).slice(0, 3)); setViews(); refresh(); }
}
const hidePrizes = () => endCeremony(true);
/** « Marmitte 17 – 8 Freni a mano ». */
const teamLine = (pts, label = '') => `${label ? `<small>${label}</small>` : ''}${badge(0)}<span>${sides[0]}</span><b>${pts[0]}</b><s></s><b>${pts[1]}</b><span>${sides[1]}</span>${badge(1)}`;
/** Podio del torneo: secondo, primo, terzo e quarto a terra. A coppie: la squadra che vince al centro, l'altra ai lati. */
function podium(board, teams) {
  $('podium').replaceChildren(...(teams ? [2, 0, 1, 3] : [1, 0, 2, 3]).filter((i) => board[i]).map((n) => {
    const r = board[n], i = teams ? Number(n > 1) : n, li = document.createElement('li'); li.className = `p${i + 1}`;
    li.innerHTML = `<q></q>${FACES[r.char]}<strong></strong><div><b>${i + 1}º</b><small>${teams ? sides[r.team] : `${r.pts} punti`}</small></div>`; if (!r.pid || String(r.pid).startsWith('cpu')) li.querySelector('strong').insertAdjacentHTML('afterend', '<u class="cpu">CPU</u>');
    li.querySelector('strong').textContent = r.name; li.querySelector('q').textContent = i ? '' : quote(r.char, 'vittoria'); return li;
  }));
}
/** Il podio vero: i primi tre salgono sui gradini, dal terzo al primo, poi la coppa e i coriandoli. */
let salgono = false;
function festa(list) {
  salgono = !!list?.length; document.body.classList.toggle('finale', salgono); $('detto').hidden = !salgono; if (!salgono) return void scene.premia(null);
  $('detto').textContent = quote(list[0].char, 'vittoria'); $('boards').hidden = false; $('podium').hidden = true; $('boards').append($('scuderie'));
  scene.premia(list.map((r) => ({ char: r.char, name: r.name, look: worn(r.char, players.get(r.pid)?.look ?? looks.get(r.char)) })), isGp() ? cup.plan.nome : 'Torneo');
}
function tickFesta() {
  for (const k of scene.podio(calm.matches)) { const p = track.at(PODIO), at = (x, z) => [p.x + Math.cos(p.h) * x + Math.sin(p.h) * z, p.z - Math.sin(p.h) * x + Math.cos(p.h) * z]; if (k === 'coppa') { play('premio', 'primo'); play('tifo', 'tow'); for (const [i, x] of [-4, 0, 4].entries()) for (const ms of [0, 900, 1900]) setTimeout(() => { if (salgono) { const [a, b] = at(x, 0.6); scene.confetti(a, 5.2, b, 70); play('coriandoli'); } }, ms + i * 130); } else { play('salto', 'land'); const [a, b] = at([0, -2.75, 2.75][k], 0.4); scene.confetti(a, 2.6, b, 26); } }
}
/** Il riassunto della gara: posizioni giro per giro, soste, dove si è perso tempo. */
function showRacconto() {
  if (!racconto || phase !== 'end') return; if (!$('racconto').hidden) return closeSheets(); const s = storia(racconto.race, racconto.line); $('raccontoGrafico').innerHTML = grafico(s, shade); $('raccontoSchede').replaceChildren(...schedine(racconto.race, racconto.line, shade)); $('raccontoGialla').hidden = !s.gialle.length; openSheet('racconto'); play('conferma', 'votato');
}
const quote = (char, when) => { const l = lines[char]?.[when] ?? []; return l[Math.floor(Math.random() * l.length)] ?? ''; };

/** Colonne e righe dello schermo diviso. */
const gridOf = (n) => (n <= 4 ? [2, 2] : n <= 6 ? [3, 2] : n <= 9 ? [3, 3] : n <= 12 ? [4, 3] : [4, 4]);
function setViews() {
  const hs = race.karts.filter((k) => k.human);
  if (phase === 'end' && salgono) views = [{ slot: null, pose: hall.podio(race.track), x: 0, y: 0, w: 1, h: 1 }];
  else if (phase === 'end') views = [{ slot: null, star, pose: hall.hero(star), x: 0, y: 0, w: 1, h: 1 }];
  else if (phase === 'lobby') views = [{ slot: null, pose: hall.pose, x: 0, y: 0, w: 1, h: 1 }];
  else if (hs.length === 1) views = [{ slot: hs[0].slot, x: 0, y: 0, w: 1, h: 1 }];
  else if (hs.length === 2) views = hs.map((k, i) => ({ slot: k.slot, x: i / 2, y: 0, w: 0.5, h: 1 }));
  else { // da tre in su: una griglia. Se avanza un riquadro ci va una ripresa della gara.
    const [cols, rows] = gridOf(hs.length); views = hs.map((k, i) => ({ slot: k.slot, x: (i % cols) / cols, y: Math.floor(i / cols) / rows, w: 1 / cols, h: 1 / rows }));
    const left = cols * rows - hs.length; if (left) { const i = hs.length; views.push({ slot: null, x: (i % cols) / cols, y: Math.floor(i / cols) / rows, w: left / cols, h: 1 / rows }); }
  }
  document.body.classList.toggle('splitview', !free() && hs.length > 1); document.body.classList.toggle('two', hs.length === 2); document.body.classList.toggle('pitch', !!race.ball); document.body.classList.toggle('mosaic', !free() && hs.length > 4); document.body.style.setProperty('--line', `${100 / gridOf(hs.length)[1]}%`);
  const top = !free() && (!!sides || race.mode !== 'gara'); document.body.classList.toggle('quali', !!race.quali && !free()); document.body.classList.toggle('pairs', top); $('teamHud').hidden = !top; $('teamHud').className = race.mode; teamShown = '';
  huds = [];
  $('huds').replaceChildren();
  for (const v of views) {
    if (v.slot === null) continue;
    const k = race.karts[v.slot], el = document.createElement('div'); el.className = `hud${v.w < 1 ? ' split' : ''}${v.x > 0 && hs.length <= 4 ? ' r' : ''}${k.team === null ? '' : ` t${k.team}`}`;
    const small = hs.length <= 4 ? 1 : hs.length <= 6 ? 0.78 : hs.length <= 9 ? 0.64 : 0.56; // nei riquadri piccoli le scritte rimpiccioliscono tutte insieme
    el.style.cssText = `left:${v.x * 100}%;top:${v.y * 100}%;width:${v.w * 100 / small}%;height:${v.h * 100 / small}%;transform:scale(${small});transform-origin:0 0;--c:${k.team === null ? shade(k.char).color : TEAM_COLORS[k.team]};border-width:${v.y > 0 ? 3 : 0}px ${v.x + v.w < 0.99 ? 3 : 0}px ${v.y + v.h < 0.99 ? 3 : 0}px ${v.x > 0 ? 3 : 0}px`;
    el.style.setProperty('--p', shade(k.char).color); el.style.setProperty('--px', `${1 / small}px`); el.innerHTML = `<div class="paint" hidden>${SPLATS}</div><div class="who">${FACES[k.char]}<span></span></div><div class="slot" hidden></div><div class="lap"><span></span><u></u></div><div class="gap"></div><div class="radio" role="status" hidden></div><div class="pos"></div><div class="aim"><svg viewBox="0 0 64 64"><path d="M40 8L14 32l26 24V42h14V22H40z" fill="#ffd21f" stroke="#16181d" stroke-width="6" stroke-linejoin="round"/></svg><i></i></div><div class="alert" hidden></div><div class="msg"></div><div class="task" hidden></div>`;
    if (k.team !== null) el.querySelector('.who').insertAdjacentHTML('beforeend', badge(k.team));
    if (race.pure) { el.classList.add('pure'); el.querySelector('.lap').insertAdjacentHTML('beforeend', `<b></b><div class="sett"><i></i><i></i><i></i></div>${race.quali ? '' : GOMMA}`); el.insertAdjacentHTML('beforeend', '<div class="tempo" hidden><b></b><span></span><em></em></div><div class="ers"><div class="leds"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><b class="gear">N</b><b class="kmh"><s>0</s>km/h</b><svg class="name" viewBox="0 0 20 28" role="img" aria-label="Boost"><path d="M12.5 0L1 16h7L6 28 19 10.5h-7.5z"/></svg><div class="cell"><i></i><u></u></div><span></span></div>'); if (race.moto) { el.classList.add('due'); el.querySelector('.ers').insertAdjacentHTML('beforeend', PIEGA); el.insertAdjacentHTML('beforeend', '<div class="lavagna" role="status" hidden></div>'); } }
    if (race.monete.length) el.querySelector('.lap').insertAdjacentHTML('beforeend', `<em class="soldi">${MONETA}<i>0</i></em>`);
    el.querySelector('.who span').textContent = k.name; $('huds').append(el);
    huds.push({ k, el, gap: el.querySelector('.gap'), radio: el.querySelector('.radio'), alert: el.querySelector('.alert'), aim: el.querySelector('.aim'), slot: el.querySelector('.slot'), lap: el.querySelector('.lap'), pos: el.querySelector('.pos'), soldi: el.querySelector('.soldi'), msg: el.querySelector('.msg'), task: el.querySelector('.task'), paint: el.querySelector('.paint'), now: el.querySelector('.lap b'), sett: el.querySelector('.sett'), gomma: el.querySelector('.gomma'), tempo: el.querySelector('.tempo'), ers: el.querySelector('.ers'), carica: el.querySelector('.ers > span'), moto: el.querySelector('.piega'), lavagna: el.querySelector('.lavagna'), seen: {} });
  }
  const m = $('map'), alone = hs.length === 1; m.hidden = phase === 'lobby'; m.classList.toggle('alone', alone && !race.ball); $('order').hidden = !alone || phase === 'lobby' || phase === 'end' || !!race.ball || !!school; $('order').replaceChildren(...($('order').hidden ? [] : race.karts.map((k) => { const li = document.createElement('li'); li.style.setProperty('--c', shade(k.char).color); li.innerHTML = '<span></span><em></em>'; li.firstChild.textContent = k.name; li.classList.toggle('me', k.human); return li; }))); orderAt = 0; $('order').style.setProperty('--rows', race.karts.length); $('order').dataset.t = track.name;
  m.style.cssText = alone ? (race.ball ? 'right:18px;bottom:54px' : '') : hs.length === 2 ? 'left:50%;bottom:12px;transform:translateX(-50%)' : hs.length <= 4 ? 'left:50%;top:50%;transform:translate(-50%,-50%)' : `left:${{ 3: 66.67, 4: 50 }[gridOf(hs.length)[0]]}%;top:${{ 2: 50, 3: 66.67, 4: 50 }[gridOf(hs.length)[1]]}%;transform-origin:100% 50%;transform:translate(-101%,-50%) scale(${hs.length <= 6 ? 0.8 : hs.length <= 12 ? 0.62 : 0.5})`; // a sinistra dell'incrocio: a destra ci sono nomi e posizioni
}
let teamShown = '', orderAt = 0;
/** Chi corre da solo ha accanto l'ordine d'arrivo: al massimo otto righe, la sua compresa. */
function drawOrder(line) {
  const box = $('order'), now = performance.now(); if (box.hidden || now < orderAt) return; orderAt = now + 350; const me = line.findIndex((k) => k.human), from = Math.max(0, Math.min(line.length - 8, me - 5)), first = line[0];
  line.forEach((k, i) => { const li = box.children[k.slot], t = Math.max(0, first.dist - k.dist) / Math.max(12, k.v); li.style.transform = `translateY(${(i - from) * 2.3}rem)`; li.style.opacity = i < from || i >= from + 8 ? 0 : 1; li.classList.toggle('viola', race.pure && race.best.lap?.slot === k.slot); li.dataset.p = i + 1; li.lastChild.textContent = race.quali ? (k.giro === null ? '' : lapTime(k.giro).slice(0, -1)) : k.box ? 'Box' : !i || race.limit || phase !== 'race' || k.done !== null ? '' : `+${t < 99 ? t.toFixed(1).replace('.', ',') : '99'}`; });
}
const mmss = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
/** La riga in alto al centro: squadre, punti e tempo, oppure la mini-regola in corso. */
function topLine(line) {
  if (race.ball) { const left = Math.max(0, Math.ceil(race.limit - Math.max(0, race.time))), pts = race.goals; return [`${pts}|${left}|${race.golden}`, `${badge(0)}<span>${sides?.[0] ?? 'Gialli'}</span><b>${pts[0]}</b><b class="${left <= 30 ? 'hot' : ''} clock">${race.golden ? 'Gol d\'oro ' : ''}${mmss(left)}</b><b>${pts[1]}</b><span>${sides?.[1] ?? 'Blu'}</span>${badge(1)}`]; }
  if (sides) { const { pts } = teamPoints(line); return [pts.join(), teamLine(pts)]; }
  if (race.limit) {
    const left = Math.max(0, Math.ceil(race.limit - Math.max(0, race.time))), twice = doubled(race);
    return [`${left}${twice}${line.map((k) => k.slot + ':' + Math.floor(k.pts) + hasSpud(k))}`, `<b class="${left <= 20 ? 'hot' : ''}">${mmss(left)}</b>${twice ? '<em>Punti doppi!</em>' : ''}${line.slice(0, 6).map((k) => `<i>${FACES[k.char]}${Math.floor(k.pts)}${race.crown?.holder === k.slot ? CROWN : hasSpud(k) ? SPUD : ''}</i>`).join('')}`];
  }
  const m = race.mini ?? race.nextMini, wait = race.mini ? 0 : Math.ceil(race.miniAt - race.time);
  if (!m) return ['', ''];
  if (race.nextMini && race.mini) return [`${m.id}!`, `<span>${m.nome}</span>`];
  if (race.mini) { const left = Math.max(1, Math.ceil(race.miniEnd - race.time)); return [`${m.id}:${left}`, `<strong>${m.avviso}</strong><em>${left} s</em><u style="animation-duration:${m.secondi}s;animation-delay:${(left - m.secondi).toFixed(2)}s"></u>`]; }
  return [`${m.id}${wait}`, `<em>Fra ${wait}</em><strong>${m.avviso}</strong>`];
}
const CROWN = HATS.crown;
const SPUD = HATS.spud;
const hasSpud = (k) => !!race.spuds?.some((s) => s.holder === k.slot);
/** La patata per chi guida `k`: quanto è vicina, o chi si può toccare. */
function spudInfo(k) {
  if (hasSpud(k)) return 'Hai la patata: tocca un kart!';
  const near = race.spuds.filter((s) => s.holder !== null).map((s) => { const h = race.karts[s.holder]; return { h, g: gap(track, h.dist, k.dist) }; }).sort((a, b) => Math.abs(a.g) - Math.abs(b.g))[0]; if (!near) return 'Patata in arrivo…';
  const g = Math.round(near.g / 5) * 5; return `Patata a ${near.h.name}: ${Math.abs(g) < 10 ? 'vicinissima!' : `${Math.abs(g)} m ${g >= 0 ? 'avanti' : 'dietro'}`}`;
}
/** Dov'è la corona per chi guida `k`. */
function crownInfo(k) {
  const c = race.crown, h = c.holder === null ? null : race.karts[c.holder]; if (h === k) return 'Hai la corona: scappa!';
  const g = Math.round(gap(track, h ? h.dist : c.d, k.dist) / 5) * 5; return `Corona${h ? ` a ${h.name}` : ' libera'}: ${Math.abs(g) < 10 ? 'vicinissima!' : `${Math.abs(g)} m ${g >= 0 ? 'avanti' : 'dietro'}`}`;
}
const note = (k, text, sec = 1.6) => { k.note = text; k.noteUntil = race.time + sec; };
const setText = (h, key, val, f) => { if (h.seen[key] !== val) { h.seen[key] = val; f(val); } };
function drawHud() {
  const line = standings(race); drawOrder(line);
  if (!$('teamHud').hidden) { const [key, html] = topLine(line); if (key !== teamShown) { teamShown = key; $('teamHud').innerHTML = html; $('teamHud').classList.toggle('warn', !!race.nextMini && !race.mini); $('teamHud').classList.toggle('empty', !html); } }
  { const s = race.sicura, box = $('sicura'); box.hidden = !s || phase !== 'race'; if (s) { const t = s.fase === 'rientra' ? `Si riparte fra ${Math.max(1, Math.ceil(3 - s.t))}` : 'Niente sorpassi'; if (box.lastChild.textContent !== t) box.lastChild.textContent = t; box.classList.toggle('via', s.fase === 'rientra'); } }
  $('rule').hidden = !(phase === 'count' && race.time < -COUNTDOWN + 0.2);
  for (const h of huds) {
    const { k } = h, now = performance.now();
    setText(h, 'pos', k.place, (v) => { const was = h.place; h.place = v; h.pos.innerHTML = race.pure ? `<b><small>P</small>${v}</b>` : `<b>${v}<small>º</small></b>`; h.pos.classList.toggle('first', v === 1); if (was && phase === 'race') kick(h.pos, v < was ? 'up' : 'down', ['up', 'down']); });
    setText(h, 'lap', school ? `Passo ${lesson(k.slot).n}/${STEPS.length}` : race.ball ? `${k.pts} gol` : race.limit ? `${Math.floor(k.pts)} ${race.mode === 'corona' ? 's' : Math.floor(k.pts) === 1 ? 'punto' : 'punti'}` : race.quali ? 'Qualifica' : `Giro ${k.lap}/${race.laps}`, (v) => { h.lap.firstChild.textContent = v; kick(h.lap, 'bump'); });
    setText(h, 'way', race.limit || school ? 0 : k.done !== null ? 1 : Math.round((((k.dist % track.length) + track.length) % track.length) / track.length * 80) / 80, (v) => { h.lap.children[1].style.transform = `scaleX(${v})`; }); if (race.pure) drawPure(h, k);
    if (h.soldi) setText(h, 'monete', k.monete, (v) => { h.soldi.lastChild.textContent = v; if (v) kick(h.soldi, 'presa'); });
    setText(h, 'item', k.item, (v) => { if (v) { h.slot.innerHTML = `${ITEMS[v].svg}<small>${ITEMS[v].name}</small>`; h.slot.style.setProperty('--ic', ITEMS[v].color); } h.slot.hidden = !v; });
    setText(h, 'roll', k.roll > 0, (v) => { h.slot.classList.toggle('roll', v); h.slot.classList.toggle('ready', !v && !!k.item); });
    setText(h, 'fast', k.boost > 0, (v) => { h.el.classList.toggle('fast', v); });
    setText(h, 'trouble', k.dizzy > 0 ? 'dizzy' : k.glued > 0 ? 'glued' : '', (v) => { h.el.classList.toggle('dizzy', v === 'dizzy'); h.el.classList.toggle('glued', v === 'glued'); });
    // Distacco da chi precede: si aggiorna con calma, altrimenti i decimi ballano.
    if (race.pure && !school) { if (now > (h.gapAt ?? 0)) { h.gapAt = now + 400; const l = phase === 'race' && k.done === null && !race.quali && race.time > 3 ? distacchi(line, k) : []; setText(h, 'gap', JSON.stringify([l, k.done === null ? k.pen : 0]), () => paintGaps(h.gap, l, k.done === null ? k.pen : 0)); } }
    else if (now > (h.gapAt ?? 0)) { h.gapAt = now + 400; const o = line[line.indexOf(k) - 1], t = o && (o.dist - k.dist) / Math.max(12, k.v); setText(h, 'gap', phase === 'race' && race.ball && k.done === null ? `Pallone a ${Math.round(Math.hypot(race.ball.x - k.x, race.ball.z - k.z) / 5) * 5} m` : phase === 'race' && race.crown && k.done === null ? crownInfo(k) : phase === 'race' && race.spuds && k.done === null ? spudInfo(k) : phase === 'race' && !race.limit && k.done === null && o && o.done === null ? `${o.name} a ${t < 9.95 ? t.toFixed(1).replace('.', ',') : Math.round(t)} s` : '', (v) => { h.gap.textContent = v; }); }
    if (race.pure) setText(h, 'radio', k.radio?.until > race.time ? k.radio.n : 0, (v) => { h.radio.hidden = !v; if (v) { h.radio.textContent = k.radio.testo; h.radio.dataset.k = k.radio.che; kick(h.radio, 'in'); } });
    // Il pallone è fuori dalla vista: una freccia dice da che parte girarsi.
    if (race.ball) { const q = Math.atan2(race.ball.x - k.x, race.ball.z - k.z) - (scene.cam(huds.indexOf(h)).yaw ?? 0), off = Math.atan2(Math.sin(q), Math.cos(q)), far = Math.abs(off), eye = scene.cam(huds.indexOf(h)), half = Math.atan(Math.tan((eye.fov * Math.PI) / 360) * eye.aspect); setText(h, 'aim', k.done !== null || phase !== 'race' || far < half * (h.seen.aim ? 0.82 : 0.98) ? '' : far > 2.5 ? 'down' : off > 0 ? 'left' : 'right', (v) => { h.aim.className = `aim ${v}`; }); }
    const danger = k.done === null && threat(race, k), side = danger ? { '-1': '◀ Razzo!', 0: '▼ Razzo!', 1: 'Razzo! ▶' }[danger.side] : '';
    setText(h, 'alert', side, (v) => { if (v && h.alert.hidden) { play('avviso'); fx(k.slot, 'alert'); } h.alert.hidden = !v; h.alert.textContent = v; });
    // In basso al centro: la sfida lampo prima del via, o l'istruzione dell'allenamento.
    const d = dares.get(k.pid), l = school && lesson(k.slot), task = l ? (k.done === null || l.ok ? l.mac : '') : d && phase === 'count' && $('rule').hidden ? d.testo : d && k.dareUntil > race.time ? `Sfida riuscita: ${d.nome}` : '';
    setText(h, 'task', task, (v) => { h.task.hidden = !v; h.task.textContent = v; h.task.classList.toggle('ok', l ? l.ok : !!d?.done); h.task.classList.toggle('dare', !l && !d?.done); });
    setText(h, 'paint', k.paint > 0, (v) => { h.paint.hidden = !v; });
    if (k.paint > 0) h.paint.style.opacity = Math.min(0.85, k.paint / 1.4);
    const flag = segnale(race,k); h.msg.dataset.flag = flag?.[0] || '';
    setText(h, 'msg', flag?.[1] || (school && k.done !== null ? 'Allenamento finito!' : k.done !== null ? (race.ball ? (k.team === race.win ? 'Vittoria!' : 'Partita finita') : race.limit ? 'Tempo scaduto!' : race.quali ? (k.giro === null ? '' : `${lapTime(k.giro)}: ${k.place}º`) : 'Traguardo!') : k.auto ? k.rete ?? 'Guida il computer' : phase === 'count' ? (race.pure && k.teso && race.time < 0 && race.time > -3.5 ? 'Lascia il Boost: si preme quando si spengono le luci' : '') : k.box ? (k.box.fase === 'fermo' ? `Cambio gomme ${Math.max(0, k.box.t).toFixed(1).replace('.', ',')}` : k.box.fase === 'via' ? 'Verde! Premi Boost' : k.box.fase === 'entra' ? 'Ai box' : k.gomma.vita > 0.98 ? `Gomme ${GOMME[k.gomma.k].nome.toLowerCase()} nuove` : '') : k.noteUntil > race.time ? k.note : verso(k) ? verso(k) : k.wrong > 0.7 && !race.crown ? 'Contromano!' : k.dizzy > 0 ? 'Sterzo al contrario!' : k.small > 0 ? 'Rimpicciolito!' : k.lapMsg > 0 && !race.limit ? (k.lap === race.laps ? 'Ultimo giro!' : race.pure ? '' : `Giro ${k.lap}`) : ''), (v) => { h.msg.textContent = v; h.msg.dataset.k = /Contromano|Rimpicc|contrario|Boom|Colpit|Persa|Penalità|Taglio|anticipata|Lascia|-\d/i.test(v) ? 'bad' : phase === 'count' ? 'name' : 'good'; if (v && !(v.startsWith('Cambio gomme') && h.msg.dataset.v)) kick(h.msg, 'in'); h.msg.dataset.v = v.startsWith('Cambio gomme') ? '1' : ''; });
  }
}

/** Chi ha le gomme finite lo legge prima del rettilineo dei box, con la freccia dalla parte giusta. */
const verso = (k) => { if (!race.pure || race.quali || k.gomma.vita > 0.35 || !boxAperti(race, k)) return ''; const L = track.length, q = k.dist - Math.round(k.dist / L) * L; return q > BOX.from - 210 && q < BOX.to ? (track.box > 0 ? 'Box: esci a destra ▶' : '◀ Box: esci a sinistra') : ''; };
/** Tempi del pianeta Formula: 47,832 oppure 1:02,345. */
const lapTime = (t) => { const ms = Math.round(t * 1000), m = Math.floor(ms / 60000), s = ((ms - m * 60000) / 1000).toFixed(3).replace('.', ','); return m ? `${m}:${s.padStart(6, '0')}` : s; };
const plusMinus = (d) => (d === null || d === undefined ? '' : `${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(3).replace('.', ',')}`);
/** Il cartello con la regola, prima del via: sul pianeta Formula spiega il boost. */
function ruleCard() { const m = MODES[modeNow()], [name, text] = { formula: ['Conta solo la guida', 'Premi Boost appena si spengono le luci: chi è pronto scatta meglio. Poi usalo nei rettilinei, in curva si ricarica.'], moto: ['Qui si piega', 'In curva si passa solo se si frena prima: rosso vuol dire frenare. Chi esagera finisce per terra, e le gomme devono durare fino in fondo.'], qualifica: ['Qualifica', 'Un giro lanciato, senza scontri: chi è più veloce parte davanti.'] }[shownRule] ?? [m.name, m.brief]; $('ruleName').textContent = name; $('ruleText').textContent = text; }
/** Fine di un settore o di un giro: cartello nella schermata di chi lo ha fatto, viola a tutti per il giro più veloce, record personali da ricordare. */
/** Il primo che passa è per forza il più veloce: se per lui è un record personale il cartello lo dice col verde. */
const toneOf = (e) => (e.first && e.record ? 'verde' : e.tone);
function timing(e, k) {
  const lap = e.type === 'laptime', top = e.top && !e.first, title = lap ? (top ? (e.record ? 'Giro veloce e tuo record' : 'Giro veloce') : e.record ? 'Giro record personale' : `Giro ${e.lap}`) : top ? (e.record ? `Settore ${e.j + 1} viola e tuo record` : `Settore ${e.j + 1} viola`) : e.record ? `Settore ${e.j + 1} record personale` : `Settore ${e.j + 1}`;
  if (!lap && e.j === 2) k.lastSector = { title, e }; // il terzo settore arriva insieme al giro: si dicono in un cartello solo
  else { const big = top || e.record, s3 = lap ? k.lastSector : null, also = s3 && !big && (s3.e.record || (s3.e.top && !s3.e.first)); k.chip = { title: also ? s3.title : title, t: lapTime(also ? s3.e.t : e.t), d: plusMinus(also ? s3.e.delta : e.delta), tone: toneOf(also ? s3.e : e), until: race.time + (big || also ? 3.4 : 2.2), big: big || also, n: ++chips }; if (k.human && k.chip.big) { fx(k.slot, k.chip.tone); const p = players.get(k.pid), m = { t: 'tempo', x: k.chip.title, v: k.chip.t, c: k.chip.tone, n: ++told }; if (p?.on) { p.direct?.send(m); link.send({ to: k.pid, d: m }); } } }
  if (lap && top) { say('giroveloce', k.name, race.time); for (const o of race.karts) if (o !== k && o.human && !(o.chip?.until > race.time && o.chip.big)) o.chip = { title: `Giro veloce: ${k.name}`, t: lapTime(e.t), d: '', tone: 'viola', until: race.time + 2.8, big: true, n: ++chips }; }
  if (lap && k.human) keepGhost(e, k);
  if (k.pid && k.human && !k.auto) { if (lap && e.record) k.newBest = true; if (keepTimes(season, track.id, k.name, k.tm.best) && lap) saveSeason(); }
}
let chips = 0;
/** Settori, cronometro e batteria nel riquadro di `k`. */
function drawPure(h, k) {
  const tm = k.tm, live = phase === 'race' && k.done === null, j = tm.n % 3, L = track.length, { lines } = study(track), at = ((k.dist % L) + L) % L, from = j ? lines[j - 1] : 0, part = live ? Math.max(0, Math.min(1, (at - from) / (lines[j] - from))) : 0;
  setText(h, 'ora', k.done !== null ? (tm.last ? lapTime(tm.last) : '') : live ? lapTime(Math.max(0, race.time - tm.from)).slice(0, -2) : '0,0', (v) => { h.now.textContent = v; });
  setText(h, 'sett', `${tm.tones}|${live ? j : 3}|${tm.n > 2 && tm.n < 3 * race.laps}`, () => { [...h.sett.children].forEach((i, n) => { i.className = tm.tones[n] ?? ''; i.classList.toggle('ora', live && n === j); }); });
  // Appena finito un giro i tre colori restano accesi finché non si chiude il primo settore di quello nuovo.
  setText(h, 'fin', k.done !== null, (v) => { h.el.classList.toggle('fin', v); });
  if (live) setText(h, 'part', Math.round(part * 50) / 50, (v) => { h.sett.style.setProperty('--f', v); });
  const c = k.chip?.until > race.time ? k.chip : null; setText(h, 'chip', c?.n ?? 0, () => { h.tempo.hidden = !c; if (!c) return; const [t, v, d] = h.tempo.children; t.textContent = c.title; v.textContent = c.t; d.textContent = c.d; h.tempo.dataset.k = c.tone; h.tempo.classList.toggle('big', c.big); kick(h.tempo, 'in'); });
  { const d = dash(k.done === null && (race.time > 0 || race.quali) ? k.v : 0), t = performance.now(); setText(h, 'gear', d.gear, (v) => { h.ers.children[1].textContent = v; }); setText(h, 'leds', Math.round(d.rev * 12), (n) => { [...h.ers.children[0].children].forEach((i, x) => i.classList.toggle('on', x < n)); }); if (t > (h.kmhAt ?? 0)) { h.kmhAt = t + 90; setText(h, 'kmh', d.kmh, (v) => { h.ers.children[2].firstChild.textContent = v; }); } }
  if (h.gomma) setText(h, 'gomma', `${k.gomma.k}${Math.round(k.gomma.vita * 50)}`, () => paintGomma(h.gomma, k.gomma));
  if (h.moto) { const g = k.caduta || k.done !== null ? 0 : gradi(k), l = k.lavagna?.until > race.time ? k.lavagna : null; setText(h, 'gradi', g * (k.piega < 0 ? -1 : 1), (v) => { h.moto.style.setProperty('--g', `${v}deg`); h.moto.lastChild.textContent = `${Math.abs(v)}°`; h.moto.classList.toggle('giu', Math.abs(v) >= 56); }); setText(h, 'lavagna', l?.n ?? 0, () => { h.lavagna.hidden = !l; if (l) { paintLavagna(h.lavagna, l); kick(h.lavagna, 'in'); } }); }
  setText(h, 'duello', !!k.duello && !k.elec && k.ers < ERS.full, (v) => { h.ers.classList.toggle('duello', v); });
  setText(h, 'ers', Math.round(k.ers * 20) / 20, (v) => { h.ers.style.setProperty('--f', v / ERS.full); h.carica.textContent = `${v.toFixed(1).replace('.', ',')} s`; });
  setText(h, 'volt', `${live}${k.elec}${k.empty && !k.elec}${k.refill > 0.12}${k.ers >= ERS.full}`, () => { h.el.classList.toggle('elec', !!k.elec); h.ers.classList.toggle('on', !!k.elec); h.ers.classList.toggle('out', !k.elec && k.ers < 0.3); h.ers.classList.toggle('back', k.refill > 0.12); h.ers.classList.toggle('full', k.ers >= ERS.full); h.ers.hidden = k.done !== null; });
}
/** La carica al telefono: fitta sulla via diretta, che non costa niente; dal ponte solo quando cambia di mezzo secondo o si accende e si spegne. */
function tellCharge(now) {
  if (!race.pure || (phase !== 'race' && phase !== 'count')) return;
  for (const p of players.values()) {
    const k = p.on && !p.fisico && kartOf(p); if (!k) continue; const on = k.elec ? 1 : 0, back = k.refill > 0.12 ? 1 : 0, v = Math.round(k.ers * 10), q = race.time > 0 ? Math.round(Math.abs(k.v) * 10) / 10 : 0, key = `${v}${on}${back}/${q}`, slow = `${Math.ceil(k.ers * 2)}${on}`; if (key === p.ers && now - (p.ersAt ?? 0) < 400) continue; // la via diretta può perdere un messaggio: ogni tanto si ripete
    const d = { t: 'ers', v, on, back, q }; if (p.direct?.send(d)) { p.ers = key; p.ersAt = now; } else if (slow !== p.ersSlow) { p.ersSlow = slow; p.ers = key; link.send({ to: p.pid, d }); }
  }
}

const bounds = new Map();
const boundsOf = (track) => bounds.get(track.id) ?? bounds.set(track.id, (() => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let i = 0; i < track.N; i++) { a = Math.min(a, track.x[i]); b = Math.max(b, track.x[i]); c = Math.min(c, track.z[i]); d = Math.max(d, track.z[i]); } return { cx: (a + b) / 2, cz: (c + d) / 2, s: Math.max(b - a, d - c) }; })()).get(track.id);
function drawMap() {
  const c = $('map'); if (c.hidden) return;
  const mapBounds = race.ball ? { cx: 0, cz: 0, s: (FIELD.L + FIELD.D) * 2 } : boundsOf(track);
  const px = Math.round(c.clientWidth * Math.min(devicePixelRatio, 2)); if (c.width !== px) c.width = c.height = px;
  const x = c.getContext('2d'), f = (px * 0.77) / mapBounds.s, up = race.ball ? -1 : 1, X = (v) => px / 2 + (v - mapBounds.cx) * f * up, Y = (v) => px / 2 + (v - mapBounds.cz) * f * up; // la pista sta nel verso della sua cartolina e del pianeta
  x.clearRect(0, 0, px, px); if (race.ball) drawPitch(x, X, Y, f, px); else { x.beginPath(); for (let i = 0; i <= track.N; i += 6) { const j = i % track.N; i ? x.lineTo(X(track.x[j]), Y(track.z[j])) : x.moveTo(X(track.x[j]), Y(track.z[j])); } x.closePath();
  x.lineJoin = 'round'; x.strokeStyle = 'rgb(7 10 16/.72)'; x.lineWidth = px * 0.06; x.stroke(); x.strokeStyle = '#ffffff'; x.lineWidth = px * 0.014; x.stroke(); if (race.pure) drawSectors(x, X, Y, px);
  x.setLineDash([px * 0.03, px * 0.025]); x.strokeStyle = 'rgb(255 255 255/.6)'; x.lineWidth = px * 0.01; for (const c of track.cuts) { x.beginPath(); for (let s = 0; s <= c.len; s += c.pts ? 6 : c.len) { const p = c.at(s); x.lineTo(X(p.x), Y(p.z)); } x.stroke(); } x.setLineDash([]); }
  for (const s of race.stars ?? []) if (s.off <= 0) { x.beginPath(); x.arc(X(s.x), Y(s.z), px * (s.punti === 3 ? 0.02 : 0.012), 0, 7); x.fillStyle = s.punti === 3 ? '#ff7a1f' : '#e0a800'; x.fill(); }
  if (race.crown) { const h = race.crown.holder, o = h === null ? race.crown : race.karts[h]; x.beginPath(); x.arc(X(o.x), Y(o.z), px * 0.095, 0, 7); x.fillStyle = 'rgb(255 210 31/.75)'; x.fill(); }
  for (const s of race.spuds ?? []) if (s.holder !== null) { const o = race.karts[s.holder]; x.beginPath(); x.arc(X(o.x), Y(o.z), px * 0.095, 0, 7); x.fillStyle = 'rgb(255 90 30/.85)'; x.fill(); }
  if (race.sicura) { const s = race.sicura, r = px * 0.045; x.beginPath(); x.roundRect(X(s.x) - r, Y(s.z) - r, r * 2, r * 2, r * 0.5); x.fillStyle = Math.sin(performance.now() / 90) > 0 ? '#ffb000' : '#ff6a13'; x.fill(); x.strokeStyle = '#0b0d11'; x.lineWidth = px * 0.014; x.stroke(); }
  // Persone grandi e con l'iniziale, così si riconoscono anche senza distinguere i colori.
  const dots = race.karts.map((k) => ({ k, x: X(k.x), y: Y(k.z), R: px * (k.human ? (views.length > 6 ? 0.052 : 0.062) : 0.044) }));
  for (let n = 0; n < 4; n++) for (const a of dots) for (const b of dots) if (a.k.slot < b.k.slot && a.k.human && b.k.human) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), gap = (a.R + b.R) * 0.95 - d; if (gap > 0) { const ux = d > 0.5 ? dx / d : Math.cos(b.k.slot * 2.1), uy = d > 0.5 ? dy / d : Math.sin(b.k.slot * 2.1); a.x -= ux * gap / 2; a.y -= uy * gap / 2; b.x += ux * gap / 2; b.y += uy * gap / 2; } }
  for (const { k, R, x: cx, y: cy } of dots.sort((a, b) => a.k.human - b.k.human || b.k.place - a.k.place)) {
    x.beginPath();
    if (k.team === 1) { const q = R * 1.3; x.moveTo(cx, cy - q); x.lineTo(cx + q, cy); x.lineTo(cx, cy + q); x.lineTo(cx - q, cy); x.closePath(); } else x.arc(cx, cy, R, 0, 7);
    x.lineJoin = 'round'; if (k.human) { x.strokeStyle = k.team === null ? '#ffffff' : TEAM_COLORS[k.team]; x.lineWidth = px * 0.026; x.stroke(); }
    x.fillStyle = shade(k.char).color; x.fill();
    if (k.human) { x.font = `600 ${Math.round(R * 1.5)}px 'Folle'`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = R * 0.3; x.strokeStyle = 'rgb(7 10 16/.75)'; x.strokeText(k.name[0].toUpperCase(), cx, cy + R * 0.08); x.fillStyle = '#fff'; x.fillText(k.name[0].toUpperCase(), cx, cy + R * 0.08); }
  }
  if (race.ball) drawBall(x, X, Y, px);
}
/** I settori sulla mappina, come in tv: chi corre da solo li vede nel colore del suo ultimo passaggio; le tacche dicono dove finiscono. */
const TONES = { viola: '#c07bff', verde: '#3fe08a', giallo: '#ffd21f' };
function drawSectors(x, X, Y, px) {
  const { lines } = study(track), me = huds.length === 1 ? huds[0].k : null, tones = me?.tm.tones ?? [];
  for (let j = 0; j < 3; j++) { const a = Math.round((j ? lines[j - 1] : 0) / track.step), b = Math.round(lines[j] / track.step); if (tones[j]) { x.beginPath(); for (let i = a; i <= b; i += 5) { const n = i % track.N; i > a ? x.lineTo(X(track.x[n]), Y(track.z[n])) : x.moveTo(X(track.x[n]), Y(track.z[n])); } x.strokeStyle = TONES[tones[j]]; x.lineWidth = px * 0.026; x.stroke(); } }
  for (const d of [0, lines[0], lines[1]]) { const p = track.at(d, 0), r = px * 0.035 , c = Math.cos(p.h), s = Math.sin(p.h); x.beginPath(); x.moveTo(X(p.x) - c * r, Y(p.z) + s * r); x.lineTo(X(p.x) + c * r, Y(p.z) - s * r); x.strokeStyle = '#ffffff'; x.lineWidth = px * (d ? 0.016 : 0.028); x.stroke(); }
}
/** Il campo visto dall'alto, con le porte dei due colori e il pallone. */
function drawPitch(x, X, Y, f, px) {
  const { L, W, R, G, D } = FIELD; x.lineJoin = 'round'; for (const s of [1, -1]) { x.fillStyle = TEAM_COLORS[s > 0 ? 1 : 0]; x.strokeStyle = '#16181d'; x.lineWidth = px * 0.02; x.beginPath(); x.rect(X(G), s > 0 ? Y(L + D) : Y(-L), G * 2 * f, D * f); x.fill(); x.stroke(); }
  x.beginPath(); x.roundRect(X(W), Y(L), W * 2 * f, L * 2 * f, R * f); x.fillStyle = 'rgb(74 160 62/.9)'; x.fill(); x.strokeStyle = '#16181d'; x.lineWidth = px * 0.035; x.stroke(); x.strokeStyle = '#fff6e2'; x.lineWidth = px * 0.014; x.stroke(); x.beginPath(); x.moveTo(X(W), Y(0)); x.lineTo(X(-W), Y(0)); x.stroke(); x.beginPath(); x.arc(X(0), Y(0), 11 * f, 0, 7); x.stroke();
}
function drawBall(x, X, Y, px) { const b = race.ball; x.beginPath(); x.arc(X(b.x), Y(b.z), px * 0.05, 0, 7); x.fillStyle = '#ffffff'; x.fill(); x.strokeStyle = '#16181d'; x.lineWidth = px * 0.026; x.stroke(); x.beginPath(); x.arc(X(b.x), Y(b.z), px * 0.016, 0, 7); x.fillStyle = '#16181d'; x.fill(); }
function bigText(t) { const b = $('big'); b.dataset.t = t; b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }

// ---------------------------------------------------------------- ciclo
let idleAt = 0, lookAt = 0, dareAt = 0, cheerAt = 28, last = performance.now(), acc = 0, lastCount = 4, tellAt = 0, opened = false, lamped = 0; // `lamped`: luci del via accese
const leggiPad = gamepads((pid,d)=>{
  onPad(pid,d);
  if (players.has(pid)) players.get(pid).fisico=true;
},()=>phase,(pid,dir)=>{
  const p=players.get(pid);
  if (!p || starting || document.querySelector('dialog[open]')) return;
  if (phase==='count'||phase==='griglia'||phase==='replay') return onPad(pid,{t:'skip'});
  if (phase==='race') return;
  if (dir && stage==='pianeti') {
    if (p!==captain()) return;
    const i=PLANETS.findIndex(a=>a.id===mira);
    mira=PLANETS[i<0 ? (dir>0 ? 0 : PLANETS.length-1) : (i+dir+PLANETS.length)%PLANETS.length].id; play('votato','use'); refresh();
  } else if (!dir && phase==='lobby' && stage==='scelta') onPad(pid,{t:'kind',k:'gp'});
  else if (!dir && phase==='lobby' && stage==='pianeti') onPad(pid,{t:'confirm',k:mira??PLANETS[0].id});
  else if (!dir) onPad(pid,{t:p===captain()?'start':'ready'});
});
function frame(now) {
  if (now-last>180) window.ultimoBloccoMac=Date.now();
  leggiPad(now);
  requestAnimationFrame(frame);
  const real = (now - last) / 1000, dt = Math.min(0.1, real); last = now; acc += dt;
  if (phase !== 'lobby') tuner.frame(real, scene.gpu());
  const inputs = [];
  for (const p of players.values()) { const k = kartOf(p); if (!k) continue;
    if (p.rientro && phase!=='race') p.rientro=0;
    if (p.rientro && k.done===null && p.on && !p.cover) {
      const dt=now-p.rientro;
      if (dt<0) { k.auto=true; k.rete='Riprendi tra '+Math.ceil(-dt/1000); continue; }
      k.auto=false; k.rete=undefined;
      if (dt<600) {
        if ($('proteggiRientro').checked) k.protettoFino=race.time+0.5;
        inputs[k.slot]={...p.input,s:p.input.s*dt/600}; continue;
      }
      p.rientro=0;
    }
    if (phase==='race' && race.pure && p.on && !p.fisico && !k.auto && k.done===null) { // solo a chi sta guidando: ai risultati, o mentre guida il computer, il telefono non deve tremare
      const bordo=!k.box && k.y<=0 && k.v>8 && Math.abs(Math.abs(k.lat)-race.track.halves[k.idx])<.38;
      if(bordo && !p.bordo && now-(p.urtoAt||0)>500) { fx(k.slot,'bordo'); p.urtoAt=now; }
      p.bordo=bordo;
    }
    inputs[k.slot] = p.input; }
  if (phase === 'lobby' || ceremony) { hall.tick(now); acc = 0; }
  if (director.active) acc = 0;
  if (phase==='race' && acc>=DT) for(const p of players.values()) {
    if(p.ingressoFrame && !p.simAt && !p.rientro) p.simAt=performance.now();
  }
  while (acc >= DT) { acc -= DT; if (phase === 'replay') { if (!film.play(DT)) { film.stop = () => {}; stopFilm(); endRace(); break; } if (!film.hit && film.time > tape.finishAt) { film.hit = true; scene.confetti(film.star.x, 2.5, film.star.z, 80); play('tifo', 'tow'); } continue; } step(race, inputs); tape?.record(); solo?.rec.step(race.time); if (ghost && phase === 'race') for (const [slot, rec] of ghost.recs) if (!race.quali || race.karts[slot].tm.on) rec.step(race.time - race.karts[slot].tm.from); if (school) for (const slot of schoolTick(race, school, inputs, DT)) { play('conferma', 'votato'); fx(slot, 'mini'); } for (const k of race.karts) k.lapMsg = Math.max(0, (k.lapMsg ?? 0) - DT); events(); }
  if (phase === 'count' && feud && race.time > -COUNTDOWN) { const { from, to, n } = feud, [a, b] = [to, from].map((id) => players.get(id)?.name); feud = null; if (a && b) { say('rivalita', a, race.time, String(n), b); play('sfida', 'avviso'); } }
  if (race.pure && !race.quali && phase === 'count' && race.time < 0) { const n = lamps(race.time); if (n !== lamped) { lamped = n; const box = $('lamps'); box.hidden = !n; box.classList.remove('off'); [...box.children].forEach((i, x) => i.classList.toggle('on', x < n)); if (n) { play('conto1', 'count'); for (const k of race.karts) if (k.human) fx(k.slot, `l${n}`); } } lastCount = 1; }
  if (race.pure && lamped && race.time >= 0) { lamped = 0; $('lamps').classList.add('off'); setTimeout(() => { if (!lamped) $('lamps').hidden = true; }, 900); }
  if (phase === 'count') { const n = Math.ceil(-race.time); if (n < lastCount && n > 0) { lastCount = n; bigText(String(n)); play(`conto${n}`, 'count'); for (const k of race.karts) if (k.human) fx(k.slot, `n${n}`); } if (race.time >= 0) { for (const k of race.karts) if (k.human) fx(k.slot, 'via'); phase = 'race'; opened = false; cheerAt = 28; } }
  // La partenza si commenta quando c'è davvero qualcuno in testa.
  if (phase === 'race' && !school && !opened && race.time > 2.2) { opened = true; if (!race.ball && !race.quali) say(race.pure ? 'partenzaformula' : 'partenza', standings(race)[0].name, race.time); }
  if (solo) { scene.movePhantom(solo.trail && phase === 'race' ? solo.trail(race.time) : null); if (!solo.told && solo.old && phase === 'count' && race.time > -COUNTDOWN) { solo.told = true; $('cast').textContent = `Record da battere: ${clock(solo.old.t)}`; $('cast').classList.add('on'); clearTimeout(sayOff); sayOff = setTimeout(hush, 3000); } }
  if (ghost) { const G = ghost.rivale ?? (ghost.old && { ...ghost.old, trail: ghost.trail }), k = G && phase === 'race' ? haunted() : null; scene.movePhantom(k && (!race.quali || k.tm.on) ? G.trail(race.time - k.tm.from) : null); if (!ghost.told && G && phase === 'count' && race.time > -COUNTDOWN && (race.quali || race.karts.filter((x) => x.human).length === 1)) { ghost.told = true; $('cast').textContent = `Il fantasma è il giro di ${G.name}: ${lapTime(G.t)}`; $('cast').classList.remove('quip'); $('cast').classList.add('on'); clearTimeout(sayOff); sayOff = setTimeout(hush, 3200); } }
  if (phase === 'race' && stand) { const was = stand.open, news = stand.tick(race, crowd().length); if (stand.open && stand.open !== was) play('votazione'); if (news) standNews(news); }
  // Ogni tanto un incoraggiamento a chi è in fondo.
  if (phase === 'race' && !school && !race.ball && !race.quali && race.time > cheerAt) { cheerAt = race.time + 34; const k = race.karts.find((o) => o.human && !o.auto && o.done === null && o.place === race.karts.length); if (k) say('ultimo', k.name, race.time); }
  if (phase === 'race' && !school && now > dareAt) { dareAt = now + 250; for (const pid of checkDares(dares, race.karts, night)) { const k = race.karts.find((o) => o.pid === pid); k.dareUntil = race.time + 2.6; play('premio', 'primo'); fx(k.slot, 'crown'); } }
  if (phase === 'race' && race.over) { if (school) demo(); else if (race.quali) showGrid(); else if (!startFilm()) endRace(); }
  // Prima della partita si vede solo lo spazio: la pista si prepara lo stesso, ma si disegna di rado.
  const seen = phase !== 'lobby'; cosmo.awake(!seen); if (!seen && now > lookAt) { lookAt = now + 400; aim(now); }
  if (seen || now > idleAt) { idleAt = now + 900; const renderAt=performance.now(); scene.sync(acc / DT, dt, now / 1000, phase === 'race' ? 1 : 0); scene.render(director.frame(race, dt, phase, views, starting), dt, now / 1000);
    for (const p of players.values()) if (p.ingressoFrame && p.simAt && p.rete && phase==='race') {
      const end=performance.now();
      p.tempi=[p.telefono??0,p.rete.ms/2,p.simAt-p.ingressoFrame,renderAt-p.simAt,end-renderAt].map(Math.round);
      p.latenza=p.tempi.reduce((a,b)=>a+b,0);
      p.ingressoFrame=0;
    }
  } if (film) {
    const label = film.extra ? 'Sorpasso · '+film.extra.star.name : 'Replay';
    if (film.label !== label) { $('film').querySelector('b').textContent = label; film.label = label; }
    filmer.frame(film.extra ? label : null);
  } if (seen) { drawHud(); drawMap(); }
  listen();
  const live = phase === 'race' || phase === 'count'; engine(live && !race.pure ? race.karts.filter((k) => k.human).slice(0, 4).map((k) => k.v) : []); motori(live && race.pure ? motore.ascolta(race, dt) : undefined);
  if (phase === 'race' && race.pure && !race.moto && now > radioAt) { radioAt = now + 200; for (const m of radio.guarda(race, standings(race))) trasmetti(m); }
  if (salgono && phase === 'end' && !ceremony) tickFesta();
  if (now - tellAt > 100) { tellAt = now; checkSilent(); tellPads(); tellCharge(now); }
}
/** I motori delle monoposto e la radio dal box. */
const motore = makeMotori(), radio = makeRadio(); let radioAt = 0, voci = 0;
/** Un messaggio della radio: scritto nel riquadro di chi guida e, fino a quattro persone, letto dal Mac. Con più persone comincia col nome, così si sa per chi è. */
function trasmetti(m) {
  if (radioWay === 'spenta') return; const k = race.karts[m.slot], people = race.karts.filter((o) => o.human).length; k.radio = { testo: m.testo, che: m.che, until: race.time + RADIO.show, n: ++voci };
  const tutti = ['sicura', 'sicurabox', 'sicurafine'].includes(m.che); if (people > 4 && !tutti && m.che !== 'vittoria') return; if (tutti && race.radioTutti === m.che) return; if (tutti) race.radioTutti = m.che; // la safety car si annuncia una volta per tutti
  playAt(0.8, 'radio'); if (radioWay === 'voce') setTimeout(() => { if (phase === 'race' || phase === 'replay') di(people > 1 && !tutti ? `${k.name}. ${m.testo}` : m.testo, m.peso, VOLUMES[vol][1]); }, 260);
}
/** Roulette, micce, salti e gomme: si ascolta la gara com'è adesso, solo se nel frattempo è andata avanti. */
const ear = makeEar(); let earRace = null, earAt = 0;
function listen() {
  if (phase !== 'race' && phase !== 'count') { earRace = null; return rub(); }
  if (earRace !== race) { earRace = race; earAt = race.time; ear.reset(); }
  const gone = race.time - earAt; if (gone <= 0) return; earAt = race.time;
  const { cues, flow } = ear.hear(race, gone); flow.pioggia = scene.weather.rain; if (race.pure && scene.weather.rain > 0.25 && !race.wetSaid) { race.wetSaid = true; if (race.time > 8) say('pioggia', standings(race)[0].name, race.time); } for (const c of cues) playAt(c.loud, c.name); rub(flow);
}
/** I fatti del Kart-Calcio. Vero se l'evento è già stato raccontato tutto. */
function match(e, who, human) {
  const all = (job) => { for (const k of race.karts) job(k); };
  if (e.type === 'whistle') return true;
  if (e.type === 'kick') { if (human && e.force > 0.4) fx(e.slot, 'use'); return true; }
  if (e.type === 'post') { scene.clash(e.x, e.z, 14); const k = race.karts[race.ball.from]; if (k) note(k, 'Palo!', 1); return true; }
  if (e.type === 'puff') { scene.gust(e.x, e.z); return true; }
  if (e.type === 'thud' || e.type === 'reset') return true;
  if (e.type === 'golden') { bigText('Gol d\'oro!'); all((k) => note(k, 'Chi segna vince!', 2.4)); return true; }
  if (e.type === 'lastcall') { all((k) => note(k, 'Ultimi 30 secondi!', 2.2)); return true; }
  if (e.type === 'save') { note(who, 'Che parata!', 1.4); say('parata', who.name, race.time); if (human) fx(e.slot, 'block'); return true; }
  if (e.type === 'goal') {
    bigText(e.own ? 'Autogol!' : 'Gol!'); for (const x of [-7, 0, 7]) scene.confetti(x, 6, Math.sign(e.z) * (FIELD.L - 3), 45);
    if (who) { say(e.own ? 'autogol' : 'gol', who.name, race.time); tape?.mark(who, Math.sign(e.z)); } all((k) => { note(k, who ? `${e.own ? 'Autogol' : 'Gol'} di ${who.name}!` : 'Gol!', 2); if (k.human) fx(k.slot, k.team === e.team ? 'crown' : 'crownlost'); }); return true;
  }
  return false;
}
/** I fatti del fine settimana di gara: partenza, tagli, pozzanghere, gomme e box. Vero se è uno di questi. */
function weekend(e, who, human) {
  const sec = (t) => `${t.toFixed(3).replace('.', ',')} s`;
  switch (e.type) {
    case 'scatto': if (!human) return true; note(who, e.come === 'anticipo' ? 'Partenza anticipata' : e.come === 'perfetto' ? `Scatto perfetto! ${sec(e.at)}` : e.come === 'buono' ? `Buono scatto: ${sec(e.at)}` : `Riflessi: ${sec(e.at)}`, 1.8); fx(e.slot, e.come === 'anticipo' ? 'crownlost' : 'boost'); if (e.come === 'perfetto') say('scatto', who.name, race.time); return true;
    case 'taglio': note(who, `Taglio di pista: avviso ${e.n} di 2`, 2.2); if (human) fx(e.slot, 'alert'); return true;
    case 'sosta': note(who,e.testo,1.4); return true;
    case 'penalita': note(who, `Penalità: +${e.sec} secondi`, 2.6); if (human) fx(e.slot, 'crownlost'); say('penalita', who.name, race.time); return true;
    case 'pozza': scene.splash?.(e.x, e.z); if (human) fx(e.slot, 'bump'); return true;
    case 'cascata': scene.splash?.(e.x, e.z, e.d); if (human) fx(e.slot, 'bump'); return true;
    case 'caduta': if (human) { note(who, 'Giù! Si risale in sella', 2); fx(e.slot, 'hit'); } scene.cade?.(e.slot); if (human || who.place <= 3) say('caduta', who.name, race.time); return true;
    case 'risale': if (human) fx(e.slot, 'via'); return true;
    case 'gomme': if (human) { if (race.moto) note(who, 'Gomme alla fine: guida morbido', 2.4); else if (radioWay === 'spenta') note(who, 'Gomme quasi finite: conviene fermarsi ai box', 2.6); fx(e.slot, 'alert'); } return true;
    case 'box': if (human) fx(e.slot, 'mini'); if (human || who.place <= 3) say('box', who.name, race.time); return true;
    case 'boxverde': fx(e.slot, 'via'); return true;
    case 'boxvia': if (human) { fx(e.slot, e.come === 'perfetta' ? 'boost' : 'push'); if (e.come === 'perfetta') note(who, `Sosta perfetta! ${sec(e.at)}`, 1.8); else if (e.come === 'presto') note(who, 'Troppo presto: aspetta il verde', 1.8); } return true;
    case 'passaboost': if (human) { note(who, `Boost da ${race.karts[e.by].name}`, 1.4); fx(e.slot, 'boost'); } return true;
    case 'sicura': say('sicura', who.name, race.time); for (const k of race.karts) if (k.human) fx(k.slot, 'alert'); return true;
    case 'sicurafine': return true;
    case 'verde': race.radioTutti = null; bigText('Via libera!'); say('verde', who.name, race.time); for (const k of race.karts) if (k.human) fx(k.slot, 'via'); return true;
    case 'duello': if (human && who.ers < ERS.full - 0.5 && race.time > (who.duelloDetto ?? -1)) { who.duelloDetto = race.time + 25; note(who, 'Duello: il boost si ricarica', 1.3); } return true;
    case 'boxfermo': case 'boxfuori': return true;
    default: return false;
  }
}
function events() {
  for (const e of race.events.splice(0)) {
    if (e.type === 'boom') scene.boom(e.x, e.z, e.big, e.d);
    if (phase === 'lobby' || phase === 'end' || phase === 'replay' || phase === 'griglia') continue;
    const human = race.karts[e.slot]?.human, who = race.karts[e.slot];
    if (school && ['overtake', 'lead', 'lap', 'finish'].includes(e.type)) continue;
    const heard = voiceOf(race, e, { palla: 'neve' }[track.mover] ?? track.mover); if (heard) for (const n of heard.names) playAt(heard.loud, n); // tutti i suoni dei fatti stanno in ascolto.js
    if (race.ball && match(e, who, human)) continue;
    if (e.type === 'gust') scene.gust(who.x, who.z, who.dist);
    if (e.type === 'mini') continue;
    if (e.type === 'miniwarn') { for (const k of race.karts) fx(k.slot, 'mini'); continue; }
    if (e.type === 'miniend') continue;
    if (e.type === 'crownback') { for (const k of race.karts) note(k, 'La corona è davanti!'); continue; }
    if (e.type === 'lastcall') { if (race.mode === 'stelle') bigText('x2'); continue; }
    if (e.type === 'timeup') { bigText('Stop!'); continue; }
    if (e.type === 'crown') { say('corona', who.name, race.time); note(who, 'Corona presa!'); }
    if (e.type === 'crownlost') { say('coronapersa', who.name, race.time); note(who, 'Corona persa!'); }
    if (e.type === 'star' && human && e.big) { note(who, `+${e.punti}!`, 0.9); say('stella', who.name, race.time); }
    if (e.type === 'starlost') note(who, e.n === 1 ? 'Persa una stella!' : 'Perse due stelle!');
    if (e.type === 'steal' && e.item) note(who, `Rubato: ${ITEMS[e.item].name}!`);
    if (e.type === 'prank') note(who, 'Ci è cascato!');
    if (e.type === 'robbed') note(who, 'Oggetto rubato!');
    if (e.type === 'tow') note(who, 'In scia!', 0.9);
    if (e.type === 'sector' || e.type === 'laptime') { timing(e, who); if (e.type === 'laptime' && !race.moto) for (const m of radio.fatto(race, e)) trasmetti(m); continue; }
    if (e.type === 'elecoff' && e.empty && human) fx(e.slot, 'scarica');
    if (race.pure && !race.moto) for (const m of radio.fatto(race, e)) trasmetti(m);
    if (weekend(e, who, human)) continue;
    if (e.type === 'cut') { note(who, 'Scorciatoia!', 1.2); if (human) fx(e.slot, 'boost'); say('scorciatoia', who.name, race.time); }
    if (e.type === 'cutmiss' && human) say('sbaglia', who.name, race.time);
    if (e.type === 'spud') { note(who, 'Patata! Passala!', 1.4); if (human) fx(e.slot, 'spud'); }
    if (e.type === 'spudpass') { note(who, 'Passata!', 1); if (human) say('patata', who.name, race.time); }
    if (e.type === 'spudboom') { note(who, e.n ? `Boom! -${e.n}` : 'Boom!', 1.6); say('scoppio', who.name, race.time); if (human) fx(e.slot, 'hit'); }
    if (e.type === 'blown') note(who, 'Che folata!', 0.9);
    if (e.type === 'finish' && !school) scene.confetti(who.x, 3, who.z, human ? 70 : 25, who.dist);
    if (e.type === 'finish' && !race.limit && who.place === 2) { const first = !race.quali && race.karts.find((k) => k.place === 1); if (first && who.done - first.done < 0.35) say('fotofinish', first.name, race.time); }
    if (e.type === 'go') bigText(race.quali ? 'Spingi!' : 'Via!');
    else if (e.type === 'overtake' || e.type === 'lead') { tape?.sorpasso(who);
      if (race.pure && !race.moto && human && !race.bandiera && !(who.chip?.until > race.time && who.chip.big)) who.chip = { title:who.rivale && race.karts.some(o=>o.place===who.place+1 && o.name===who.rivale) ? 'Superato '+who.rivale : 'Sorpasso',t:'P'+who.place,d:'',tone:'verde',until:race.time+1.3,big:false,n:++chips }; if (human) { const foe = !race.limit && !sides && who.pid && race.karts.find((k) => k.place === who.place + 1); if (foe?.pid && rivalOf(duels, who.pid, [foe.pid])) say('rivale', who.name, race.time, '', foe.name); else if (!race.limit) say('sorpasso', who.name, race.time); } else if (race.karts.some((k) => k.human && !k.auto && k.done === null && k.place === who.place + 1)) quip(who, 'sorpasso'); }
    else if (e.type === 'zap') { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
    if (e.type === 'bump' && e.other !== undefined) { const o = race.karts[e.other]; scene.clash((who.x + o.x) / 2, (who.z + o.z) / 2, 5 + Math.round((e.force ?? 0) * 12), who.dist); for (const k of [who, o]) if (k.human) fx(k.slot, 'bump'); if (e.force > 0.35) { if (who.human !== o.human) quip(who.human ? o : who, 'sportellata'); else if (who.human && Math.random() < 0.4) say('sportellata', who.name, race.time, '', o.name); } }
    if (e.type === 'push' && human) say('spinta', race.karts[e.slot].name, race.time);
    if (e.type === 'glue' && human) say('colla', race.karts[e.slot].name, race.time);
    if (e.type === 'hit' && human) { const name = race.karts[e.slot].name, m = track.mover; if (e.by !== 'mover') say(e.by === 'pacco' ? e.by : 'colpito', name, race.time); else say(m === 'pecora' ? m : 'ostacolo', name, race.time, MOVER_NAMES[m]); }
    if (e.type === 'lap' && race.moto && human) { const l = lavagna(race, who, standings(race), distacco); if (l) { who.lavagna = { ...l, until: race.time + 4, n: ++voci }; playAt(0.5, 'pistola'); } } // il muretto espone la tabella
    if (e.type === 'lap') { const k = race.karts[e.slot]; k.lapMsg = race.moto ? 0 : 1.8; if (human && k.lap === race.laps && race.laps > 1 && !(race.pure && race.best.lap?.slot === k.slot)) say('ultimogiro', k.name, race.time); }
    if (e.type === 'finish' && !race.quali && race.karts[e.slot].place === 1 && !race.karts[e.slot].pen) say('vittoria', race.karts[e.slot].name, race.time);
    if (human && ['hit', 'pickup', 'boost', 'land', 'shrink', 'paint', 'dizzy', 'block', 'glue', 'push', 'crown', 'crownlost', 'star', 'starlost', 'robbed', 'steal', 'blown', 'tow', 'use'].includes(e.type)) fx(e.slot, e.type);
  }
}

// ---------------------------------------------------------------- schermate
const quota = watchQuota(() => (inApp ? PUBLIC_URL : location.origin), paintQuota); let quotaWas = 'ok', offNet = false;
let where = 'Mi collego…'; const over0 = () => phase === 'end';
function refresh() {
  if (free()) dye();
  document.body.classList.toggle('racing', phase === 'race' || phase === 'count'); document.body.classList.toggle('moto', !!race.moto); document.body.classList.toggle('f1', !!race.pure && (phase === 'race' || phase === 'count' || phase === 'griglia')); if (phase !== 'race' && phase !== 'count') { $('lamps').hidden = true; lamped = 0; } // il tema del pianeta Formula vive solo dal via al traguardo
  $('lobby').hidden = phase !== 'lobby'; $('end').hidden = phase !== 'end'; $('dash').hidden = !free(); $('huds').hidden = phase === 'end'; if (phase === 'end') $('map').hidden = true; $('quit').hidden = !IN_GARA.has(phase); $('quit').classList.toggle('film', phase === 'replay'); if ($('quit').hidden) $('uscita').hidden = true; $('tools').hidden = phase === 'replay'; $('lostPin').hidden = !free();
  const squad = pairs() ? teamsNow() : null, spare = [...(squad?.free ?? [])];
  const ps = seated(), rest = CHARS.filter((c) => !ps.some((p) => p.char === c.id)), wild = rivals(Math.max(1, ps.length));
  plates.forEach((li, i) => {
    li.hidden = i >= inHall() || !(ps[i] || (ps.length && wild > i - ps.length)); if (li.hidden) { li.dataset.k = ''; return; }
    const p = ps[i], c = p ? charById(p.char) : rest[i - ps.length], t = squad ? (p ? squad.teams.get(p.pid) : spare.shift()) : null, key = JSON.stringify([p?.name, p?.on, c.id, t, p === captain(), tones.get(c.id), wild > i - ps.length, stage, p?.ready, p?.look]);
    if (li.dataset.k === key) return; li.dataset.k = key; li.className = p ? (p.on ? '' : 'gone') : 'cpu'; if (t !== null && t !== undefined) li.classList.add(`s${t}`);
    li.innerHTML = `<img alt="">${FACES[c.id]}<i>${CHARS.indexOf(c) + 1}</i><span><b></b><small></small></span>${t === null || t === undefined ? '' : badge(t)}`; li.querySelector('i').style.background = shade(c.id).color; if (phase === 'lobby' && stage === 'pronti') pose(li.firstChild, c.id, worn(c.id, p?.look)); li.style.setProperty('--c', shade(c.id).color); kick(li, 'new');
    li.querySelector('b').textContent = p ? p.name : c.name; li.querySelector('small').textContent = p ? (p.on ? (p === captain() ? 'Comanda' : stage === 'pronti' && phase === 'lobby' ? (p.ready ? 'Pronto' : 'Si prepara') : '') : 'Scollegato') : 'Computer';
  });
  { const more = ps.length ? Math.min(MAX_KARTS, ps.length + wild) - plates.filter((li) => !li.hidden).length : 0; $('seats').dataset.piu = more > 0 ? `+${more} computer` : ''; } // in fila se ne vedono pochi: gli altri si contano
  const next = planned(), pitch = !!MODES[modeNow()].arena, listed0 = pitch ? [] : next ? [trackById(next.pista)] : TRACKS;
  for (const p of document.querySelectorAll('.piste p')) p.textContent = pitch ? 'Si gioca allo stadio: due squadre, tre minuti' : next ? `Prossima gara: ${MODES[next.modo].name}` : chosen ? `Si corre su ${trackById(chosen).name}` : 'Scegliete la pista, o la scelgo io';
  const tiles = listed0.map((t) => `<li class="${chosen === t.id ? 'on' : ''}"><button type="button" data-k="${t.id}" aria-pressed="${chosen === t.id}"${next ? ' disabled' : ''}>${drawing(t.id)}<span>${t.name}</span></button></li>`).join('');
  for (const box of document.querySelectorAll('.tracks')) if (box.dataset.k !== tiles) { box.dataset.k = tiles; const had = box.contains(document.activeElement) ? document.activeElement.dataset.k : null; box.innerHTML = tiles; box.classList.toggle('one', !!next); for (const b of box.querySelectorAll('button')) b.onclick = () => { unlock(); setTrack(b.dataset.k); }; if (had) box.querySelector(`[data-k="${had}"]`)?.focus({ preventScroll: true }); }
  $('saveClip').hidden = !over0() || !clip; $('season').hidden || paintSeason();
  const ready = ps.some((p) => p.on);
  // Finché non c'è nessuno si spiega come entrare; poi arrivano i comandi.
  const over = phase === 'end', live = ready || over; if (!ps.length && phase === 'lobby') stage = 'ingresso'; const classic = over || stage === 'classica'; $('launch').hidden = !live || !classic; $('dash').querySelector('.piste').hidden = $('launch').hidden || (over && isGp()); $('setup').hidden = !live || !(classic || stage === 'pronti') || (over && isGp()); /* in un GP i computer si scelgono una volta sola, prima di partire */ $('mode').hidden = !classic || isGp(); const waiting = stage === 'ingresso'; $('party').hidden = !live || classic || waiting; $('dash').dataset.step = live && !classic && !waiting ? stage : ''; paintPosti(ps); $('toSteps').hidden = over; if (!$('party').hidden) paintParty({ step: stage, boss: captain().name, mira: stage === 'pianeti' ? mira : null, gp, crew: stage === 'pronti' ? crew() : [] }); $('pin').hidden = phase !== 'lobby' || !(stage === 'pronti' || stage === 'classica') || !ps.length; space();
  $('boss').textContent = ready ? `${over && isGp() && cupOn() ? `Prossima pista: ${trackById(cup.plan.gare[cup.race].pista).name}. Si parte anche dal` : 'oppure dal'} telefono di ${captain().name}` : over ? 'Nessun telefono collegato: riaprite il gioco dal telefono.' : '';
  $('start').disabled = !ready; $('start').textContent = !over ? 'Inizia la gara' : cupOn() ? 'Prossima gara' : isGp() ? 'Un altro GP' : cup ? 'Gara singola' : 'Rivincita';
  $('cup').hidden = !!cup || isSoon('cups'); $('school').hidden = over || isSoon('school'); $('prizes').hidden = !over || !hasPrizes(); $('mode').disabled = cupOn();
  const m = MODES[modeNow()], face = `<span><b>${m.name}</b><small>${pairs() ? `${badge(0)}${names[0]} – ${names[1]}${badge(1)}` : m.brief}</small></span>${cupOn() ? '' : '<i>Cambia</i>'}`; if ($('mode').dataset.k !== face) { $('mode').dataset.k = face; $('mode').innerHTML = face; }
  $('caos').parentElement.hidden = onF1(); // sul pianeta Formula non ci sono scatole: il caos non c'entra
  for (const id of ['giri', 'quali', 'sicure','regole']) $(id).parentElement.hidden = !onF1() || phase === 'end' || (id === 'sicure' && onMoto()) || (id === 'regole' && onMoto()); for (const b of $('sicure').children) b.setAttribute('aria-pressed', (b.dataset.n === '1') === sicuraOn); $('radio').hidden = (!(race.pure && !free()) && !onF1()) || onMoto() || (race.moto && !free()); applyRadio(); $('raccontoOpen').hidden = phase !== 'end' || !racconto; for (const b of $('regole').children) b.setAttribute('aria-pressed', (b.dataset.n === '1') === (cup?.pro ?? pro)); for (const b of $('giri').children) { b.disabled = gp?.serie==='endurance'; b.setAttribute('aria-pressed', Number(b.dataset.n) === laps()); }  for (const b of $('quali').children) b.setAttribute('aria-pressed', (b.dataset.n === '1') === qualifica);
  for (const b of $('caos').children) b.setAttribute('aria-pressed', Number(b.dataset.n) === chaos); for (const b of $('level').children) b.setAttribute('aria-pressed', Number(b.dataset.n) === skill);
  { const n = Math.max(1, ps.filter((p) => p.on).length); const k = rivals(n), [less, now, more] = $('bots').children; now.textContent = k; less.disabled = k < 1; more.disabled = k >= MAX_KARTS - n; }
  for (const b of $('modeList').children) b.setAttribute('aria-pressed', b.dataset.id === mode);
  ruleCard();
  if (!leaving) $('back').textContent = cupOn() ? (isGp() ? 'Continua un\'altra sera' : 'Abbandona il torneo') : 'Torna all\'inizio'; $('reset').hidden = cupOn();
  const c = changes(), listed = (l) => l.map((id) => players.get(id).name).join(', '), wait = queue().length;
  const text = c.in.length ? `Prossima gara: tocca a ${listed(c.in)}. Riposa ${listed(c.out)}.` : wait && cupOn() ? `In attesa: ${wait}. Entrano a fine torneo.` : wait ? `In attesa: ${wait}. Entrano dopo la prossima gara.` : '';
  for (const el of document.querySelectorAll('.turns')) { el.hidden = !text; el.textContent = text; }
  const best = ranking(series).slice(0, 3); $('night').hidden = !best.length; $('nightText').textContent = `Serata in corso: ${best.map((r) => `${r.name} ${r.pts}`).join(', ')}`;
  $('where').textContent = where; paintQuota(quota.current());
  if (phase === 'lobby') { parade(); scenery(); }
  if (link) tellPads();
}
setInterval(() => { sweep(); refresh(); }, 3000);
$('start').onclick = () => { unlock(); go(); }; $('avanti').lastElementChild.onclick = () => { unlock(); goStep('scelta'); }; $('toSteps').onclick = () => { unlock(); goStep('scelta'); };
/** Le schede di scelta: si aprono sul primo pulsante, si chiudono anche con Esc. */
let opener = null; const BEHIND = ['lobby', 'end', 'dash', 'tools', 'quit', 'griglia'];
function closeSheets() { let was = false; for (const id of ['cups', 'modes', 'season', 'pins', 'racconto']) { was ||= !$(id).hidden; $(id).hidden = true; } if (!was) return; play('chiudi', 'annulla'); for (const id of BEHIND) $(id).inert = false; if (opener?.isConnected && opener.checkVisibility?.()) opener.focus({ preventScroll: true }); opener = null; }
function openSheet(id) { unlock(); const from = document.activeElement; for (const x of ['cups', 'modes', 'season', 'pins', 'racconto']) $(x).hidden = true; opener = from && from !== document.body ? from : null; for (const k of BEHIND) $(k).inert = true; $(id).hidden = false; play('apri', 'clic'); ($(id).querySelector('[aria-pressed=true]') ?? $(id).querySelector('button')).focus({ preventScroll: true }); }
$('cup').onclick = () => openSheet('cups');
$('modeList').replaceChildren(...MODE_IDS.filter((id) => !isSoon(id)).map((id) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.innerHTML = `<b>${MODES[id].name}</b><small>${MODES[id].brief}</small><em>${{ gara: '3 giri', coppie: 'A squadre', corona: '2 minuti', stelle: '90 secondi', pazza: '3 giri', patata: '2 minuti', calcio: 'A squadre' }[id]}</em>`; b.onclick = () => { closeSheets(); setMode(id); $('mode').focus({ preventScroll: true }); }; return b; }));
$('caos').replaceChildren(...CHAOS.map((name, n) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.n = n; b.textContent = name[0].toUpperCase() + name.slice(1); b.onclick = () => { unlock(); setChaos(n); }; return b; }));
$('bots').innerHTML = '<button type="button" data-d="-1" aria-label="Un computer in meno">−</button><output></output><button type="button" data-d="1" aria-label="Un computer in più">+</button>'; for (const b of $('bots').querySelectorAll('button')) b.onclick = () => { unlock(); setBots(rivals(Math.max(1, seated().filter((p) => p.on).length)) + Number(b.dataset.d)); };
$('level').replaceChildren(...LEVELS.map(({ id }, n) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.n = n; b.textContent = id[0].toUpperCase() + id.slice(1); b.onclick = () => { unlock(); setLevel(n); }; return b; }));
for (const [id, list, job] of [['regole', [[1, 'Sì'], [0, 'No']], (n)=>setPro(!!n)], ['giri', GIRI.map((n) => [n, n]), (n) => setGiri(n)], ['quali', [[1, 'Sì'], [0, 'No']], (n) => setQuali(!!n)], ['sicure', [[1, 'Sì'], [0, 'No']], (n) => setSicura(!!n)]]) $(id).replaceChildren(...list.map(([n, t]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.n = n; b.textContent = t; b.onclick = () => { unlock(); job(n); }; return b; }));
$('griglia').onclick = toRace; $('modesClose').onclick = closeSheets;
addEventListener('keydown', (e) => {
  // In gara sul pianeta Formula, E accende e spegne tutti gli effetti nuovi: per vedere la differenza e se il Mac ce la fa.
  if (e.key?.toLowerCase() === 'e' && !e.metaKey && !e.ctrlKey && race.pure && (phase === 'race' || phase === 'count') && !/INPUT/.test(e.target.tagName)) { const off = mute(); for (const k of race.karts) if (k.human) note(k, off ? 'Effetti spenti' : 'Effetti accesi', 1.4); }
  if (e.key === 'Escape' && IN_GARA.has(phase)) return chiediUscita(); if (!$('uscita').hidden) return;
  if (phase === 'replay') { play('replay'); return skipFilm(); }
  if (phase === 'griglia' && (e.key === 'Enter' || e.key === ' ')) { play('clic'); return toRace(); }
  if (e.key === 'Escape') { openCard(false); if (!$('awards').hidden) hidePrizes(); return closeSheets(); }
  if (e.key === 'Enter' && document.activeElement === document.body && free() && $('awards').hidden && $('cups').hidden && $('modes').hidden && $('season').hidden && $('pins').hidden && $('racconto').hidden) go();
});
// Il torneo libero usa la modalità scelta; quelli pronti hanno già piste e modalità.
$('cupList').replaceChildren(...[null, ...waiting.tornei].map((t) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<b></b><small></small>${t ? `<span>${t.gare.map((g) => `<i style="background-image:url(${img(g.pista)})">${{ gara: 'Gara', coppie: 'Coppie', corona: 'Corona', stelle: 'Stelle', pazza: 'Pazza', patata: 'Patata', calcio: 'Calcio' }[g.modo]}</i>`).join('')}</span>` : ''}`; b.querySelector('b').textContent = t?.nome ?? 'Torneo libero'; b.querySelector('small').textContent = t?.descrizione ?? `${CUP_RACES} gare nella modalità scelta, sulle piste che votate voi.`; b.onclick = () => startRace(true, t); return b; }));
$('school').onclick = () => { unlock(); startSchool(); };
const paintParty = makeParty($('party'), { kind: (k) => { unlock(); choose(k); }, step: goStep, confirm: (id) => { unlock(); confirmPlanet(id); }, maps: setMaps, map: setMap, mini: setMini, start: () => { unlock(); go(); }, school: () => { unlock(); startSchool(); }, cups: () => openSheet('cups'), point: (id) => { pointed = id; tourAt = performance.now() + 2800; aim(); } });
$('cupsClose').onclick = closeSheets;
/** Il Campionato: classifica di sempre, record delle piste e titoli. */
function paintSeason() {
  const all = seasonTable(season), line = (box, list) => box.replaceChildren(...list.map(([html, texts, color], i) => { const li = document.createElement('li'); li.style.cssText = `--n:${i};--c:${color ?? 'transparent'}`; li.innerHTML = html; li.querySelectorAll('[data-t]').forEach((e, j) => { e.textContent = texts[j]; }); return li; }));
  $('seasonEmpty').hidden = all.length > 0; $('seasonGrid').hidden = !all.length; $('seasonNew').hidden = !all.length;
  line($('seasonTable'), all.slice(0, 16).map((p, i) => [`<b>${i + 1}º</b>${FACES[p.char] ?? ''}<span data-t></span><small data-t></small><em>${p.pts}</em>`, [p.name, `${p.wins} vinte su ${p.races}${p.cups ? `, ${p.cups} ${p.cups === 1 ? 'coppa' : 'coppe'}` : ''}`], CHARS.find((c) => c.id === p.char)?.color]));
  line($('seasonTimes'), [...TRACKS, ...PLANET_TRACKS].sort((a, b) => !season.records[a.id] - !season.records[b.id]).map((t) => /* prima le piste che un record ce l'hanno */ { const r = season.records[t.id]; return [`<i style="background-image:url(${img(t.id)})"></i><span data-t></span><small data-t></small><em data-t></em>`, [t.name, r?.name ?? '', r ? clock(r.t) : '–']]; }));
  line($('seasonTitles'), TITLES.map((t) => { const who = all.filter((p) => p.titles.includes(t.id)), near = all.map((p) => ({ p, n: titleProgress(p, t) })).sort((a, b) => b.n - a.n)[0]; return [`<div class="${who.length ? 'got' : ''}"><b data-t></b><small data-t></small><u style="transform:scaleX(${who.length ? 1 : (near?.n ?? 0) / t.quanto})"></u></div>`, [t.nome, who.length ? who.map((p) => p.name).slice(0, 4).join(', ') : t.testo]]; }));
}
$('seasonOpen').onclick = $('campionato').onclick = () => { paintSeason(); openSheet('season'); }; $('seasonClose').onclick = closeSheets;
$('saveClip').onclick = () => { if (!clip) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([clip.bytes], { type: clip.type })); a.download = fileName(clip.type); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
$('prizes').onclick = $('awardsNext').onclick = () => { unlock(); showPrizes(); }; $('awardsClose').onclick = () => { unlock(); endCeremony(true); };
// Un tocco per sbaglio non deve cancellare la serata: serve la conferma. Il campionato vecchio resta da parte.
const newSeason = () => { ls('sgomma.campionato.prima', JSON.stringify(season)); Object.assign(season, emptySeason()); fresh = []; saveSeason(); paintSeason(); refresh(); };
for (const id of ['reset', 'fresh', 'seasonNew']) { const b = $(id), text = b.textContent; let sure; b.onclick = () => {
  if (!sure) { b.textContent = id === 'seasonNew' ? 'Cancello tutto il campionato?' : 'Azzero tutta la serata?'; sure = setTimeout(() => { sure = null; b.textContent = text; }, 4000); return; }
  clearTimeout(sure); sure = null; b.textContent = text; (id === 'seasonNew' ? newSeason : wipe)();
}; }
const wipe = () => { series.clear(); night.clear(); duels.clear(); dared.clear(); saveSeries(); if (!cup) { evening = []; $('rank').replaceChildren(); } refresh(); };
const VOLUMES = [['pieno', 1], ['basso', 0.35], ['spento', 0]];
let vol = Math.max(0, VOLUMES.findIndex(([n]) => n === ls('sgomma.audio')));
/** Un pulsante con la sola icona: il disegno segue `stato`, e la scritta che dice che cosa c'è e che cosa fa il clic compare col mouse sopra o col fuoco della tastiera. */
function iconButton(id, stato, label) { const b = $(id); b.dataset.stato = stato; b.setAttribute('aria-label', label); b.querySelector('.dice').textContent = label; }
function applyVolume() { setVolume(VOLUMES[vol][1]); iconButton('audio', VOLUMES[vol][0], ['Audio pieno: clicca per abbassarlo', 'Audio basso: clicca per spegnerlo', 'Audio spento: clicca per riaccenderlo'][vol]); }
function nextVolume() { vol = (vol + 1) % VOLUMES.length; ls('sgomma.audio', VOLUMES[vol][0]); applyVolume(); play('votato', 'use'); }
$('audio').onclick = () => { unlock(); nextVolume(); }; applyVolume();
/** La radio dal box: a voce, solo scritta, o spenta. Il tasto c'è solo sul pianeta Formula. */
function applyRadio() { $('radio').textContent = `Radio: ${radioWay === 'voce' && !haVoce() ? 'scritta' : radioWay}`; }
$('radio').onclick = () => { unlock(); const all = haVoce() ? ['voce', 'scritta', 'spenta'] : ['scritta', 'spenta'], now = all.includes(radioWay) ? radioWay : all[0]; radioWay = all[(all.indexOf(now) + 1) % all.length]; ls('sgomma.radio', radioWay); if (radioWay !== 'voce') zitto(); applyRadio(); if (radioWay === 'voce') di('Radio accesa. Mi senti?', 1, VOLUMES[vol][1]); };
$('raccontoOpen').onclick = () => { unlock(); showRacconto(); }; $('raccontoClose').onclick = closeSheets;
$('mode').onclick = () => openSheet('modes'); $('film').onclick = skipFilm;
// A metà torneo tornare all'inizio lo cancella: serve un secondo tocco.
$('back').onclick = () => {
  const go = !cupOn() || leaving; clearTimeout(leaving?.timer); leaving = null;
  if (go) return demo();
  leaving = { timer: setTimeout(() => { leaving = null; refresh(); }, 4000) }; refresh(); $('back').textContent = 'Usciamo adesso?';
};
/** Uscire dalla gara la ferma a tutti: il pulsante c'è sempre, in ogni mappa e modalità, e chiede conferma. */
function chiediUscita(si = $('uscita').hidden) {
  if (si && !IN_GARA.has(phase)) return; const was = !$('uscita').hidden; $('uscita').hidden = !si; if (!si) { if (was) play('chiudi', 'annulla'); return; }
  const d = domanda({ gp: cupOn() && isGp(), gare: cup?.race, torneo: cupOn(), scuola: !!school }); $('uscitaTitolo').textContent = d.titolo; $('uscitaPerche').textContent = d.perche; $('resta').textContent = d.resta; $('esce').textContent = d.esce; play('conferma', 'votato'); $('resta').focus();
}
$('quit').onclick = () => { unlock(); chiediUscita(); }; $('resta').onclick = () => chiediUscita(false); $('esce').onclick = () => { $('uscita').hidden = true; demo(); };
$('full').onclick = () => { unlock(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); };
const paintFull = () => iconButton('full', document.fullscreenElement ? 'intero' : 'finestra', document.fullscreenElement ? 'Esci dallo schermo intero' : 'Schermo intero'); document.addEventListener('fullscreenchange', paintFull); paintFull();
let idle; const wakeUi = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => (phase === 'race' || phase === 'count') && document.body.classList.add('idle'), 2500); };
for (const t of ['pointermove', 'pointerdown', 'keydown']) addEventListener(t, () => { wakeUi(); if (t !== 'pointermove') unlock(); });
clickAll(document); unlock();

// ---------------------------------------------------------------- collegamento
const ss = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };
let code = ss('code'), key = ss('key');
function newRoom() { code = randomCode(); key = randomCode(24); ss('code', code); ss('key', key); }
if (!code || !key) newRoom();

/** Il limite gratuito del ponte: si avvisa quando è vicino, e quando è finito si dice fra quanto si torna online. */
function paintQuota(q) {
  const w = warning(q, inApp ? 'app' : 'web'), now = q?.stato ?? 'ok', racing = phase === 'race' || phase === 'count' || phase === 'replay', box = $('quota');
  box.hidden = !w || racing; if (w) { box.className = w.kind; box.children[0].textContent = w.title; box.children[1].textContent = w.text; }
  if (offNet) { $('net').textContent = lost(q); $('net').hidden = now === 'finito' && !box.hidden; } // un avviso solo
  if (now === quotaWas || racing) return; const was = quotaWas; quotaWas = now; // in gara non si disturba: si dice dopo
  if (w) play('avviso');
  if (was === 'finito' && now === 'ok') { notice('regalo', 'Si gioca di nuovo online!', 'Il limite di oggi è ripartito da zero.'); play('conferma', 'votato'); if (inApp && wantsOnline() && !seated().length) { lan = false; goOnline(); } }
}
function lost(q) { return q?.stato === 'finito' ? `Limite online raggiunto: si torna online tra ${howLong(q.manca)}` : 'Collegamento perso: riprovo…'; }
setInterval(() => { if (!lan || wantsOnline()) quota.tick(); }, 15000);
let bridge = location.origin; const loadPins = makeReset($('pins'), () => bridge, () => !(inApp && bridge === location.origin)); $('lostPin').onclick = () => { openSheet('pins'); loadPins(); }; $('pinsClose').onclick = closeSheets;
async function join(origin, padOrigin, label, firstMs) {
  bridge = origin; const mac = await macPrint(); link?.close();
  await showQr(`${padOrigin}/pad?r=${code}${lan ? "&lan=1" : ""}`);
  return new Promise((done) => {
    let settled = false; const settle = (ok) => { if (!settled) { settled = true; done(ok); } };
    const url = (room) => `${origin.replace(/^http/, 'ws')}/ws/${room}?role=host&key=${key}${mac ? `&mac=${mac}` : ''}`, first = {
      maxFirstMs: firstMs, onmessage: onNet, calm: () => phase !== 'race' && phase !== 'count',
      onstate: ({ on, final, code: c }) => {
        offNet = !on && settled; $('net').hidden = !offNet; $('net').textContent = lost(quota.current()); if (!on && !lan) quota.check(true);
        if (on) { where = label; settle(true); }
        if (final && c === 4003) { newRoom(); join(origin, padOrigin, label, firstMs).then(settle); }
        else if (final && c === 4006) { $('net').hidden = false; $('net').textContent = 'Questa partita è aperta in un\'altra finestra.'; }
        else if (final) settle(false);
        refresh();
      },
    };
    // Senza internet: due stanze gemelle, vedi doppia.js. La seconda non parla mai a schermo: se manca, si gioca con la prima.
    link = inApp && origin === location.origin ? twoRooms((n, o) => connect(url(n ? twinRoom(code) : code), n ? { ...o, onstate: () => {} } : { ...first, ...o }), onNet) : connect(url(code), first);
  });
}
async function showQr(url) {
  $('qr').innerHTML = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#16181d', light: '#ffffff' } });
  $('qr').querySelector('svg').setAttribute('role', 'img'); $('qr').querySelector('svg').setAttribute('aria-label', `Codice QR per collegare un telefono: ${url}`);
  $('qr').dataset.url = url; const u = new URL(url); $('code').hidden = false; $('code').firstChild.textContent = `${u.host}`; $('code').lastChild.innerHTML = [...u.searchParams.get('r')].map((c, i) => `${i === 3 ? '<u></u>' : ''}<i>${c}</i>`).join('');
}
let lan = inApp && (!PUBLIC_URL || ls('sgomma.rete') !== 'online');
/** Chi ha scelto Online ci torna appena si può, anche se adesso si gioca in Locale perché il ponte non risponde. */
const wantsOnline = () => !!PUBLIC_URL && ls('sgomma.rete') === 'online';
connessioni(players, () => lan, inApp, () => {
  for (const p of players.values()) if (p.on && !p.fisico) link?.send({to:p.pid,d:{t:'prova'}});
});
const installUrl = (PUBLIC_URL || location.origin) + '/pad';
$('urlInstalla').textContent=installUrl;
QRCode.toString(installUrl,{type:'svg',margin:1}).then(svg=>$('qrInstalla').innerHTML=svg);
let indirizzo='';
async function aggiornaIndirizzi() {
  if (!inApp || !lan || bridge!==location.origin) return;
  const {ip,port,interfaces}=await (await fetch('/lan.json',{cache:'no-store'})).json();
  const select=$('schedeLan'), list=interfaces??(ip?[{ip,name:'Mac'}]:[]);
  if (!list.length) {
    indirizzo='';
    select.hidden=true;
    $('qr').textContent='Rete assente';
    return;
  }
  const scelta=list.find(a=>a.ip===ls('sgomma.ip'))?.ip || list[0].ip;
  const key=JSON.stringify(list)+scelta;
  if (key===indirizzo) return;
  indirizzo=key;
  select.replaceChildren(...list.map(a=>new Option(a.name+' · '+a.ip,a.ip)));
  select.value=scelta; select.hidden=false;
  if (!link) return goOnline();
  await showQr(`http://${scelta}:${port}/pad?r=${code}&lan=1`);
}
$('schedeLan').onchange=e=>{ls('sgomma.ip',e.target.value); aggiornaIndirizzi().catch(()=>{});};
setInterval(()=>aggiornaIndirizzi().catch(()=>{}),5000);
function networkMode(local) {
  lan = local;
  localPeers(local);
  $('locale').setAttribute('aria-pressed', String(local));
  $('online').setAttribute('aria-pressed', String(!local));
}
async function goOnline() {
  networkMode(lan);
  if (!inApp) return join(location.origin, location.origin, 'Da qualsiasi rete: Wi-Fi o dati mobili.', 0);
  if (!lan && await join(PUBLIC_URL, PUBLIC_URL, 'Da qualsiasi rete: Wi-Fi o dati mobili.', 7000)) return;
  const fallback = !lan;
  networkMode(true);
  link?.close();
  bridge=location.origin;
  link=null;
  const info = await (await fetch('/lan.json', {cache:'no-store'})).json();
  const port=info.port, ip=info.interfaces?.find(a=>a.ip===ls('sgomma.ip'))?.ip || info.ip;
  if (!ip) {
    where = 'Collega il Mac alla rete e premi Locale.';
    $('qr').textContent = 'Rete assente';
    $('code').hidden = true;
    return refresh();
  }
  await join(location.origin, `http://${ip}:${port}`, fallback ? 'Online non risponde: metti i telefoni sul Wi-Fi del Mac.' : 'Metti i telefoni sul Wi-Fi del Mac. Usano i dati mobili? Clicca Online.', 0);
}
$('reteMac').hidden = !inApp;
$('online').hidden = !PUBLIC_URL;
for (const id of ['locale','online']) $(id).onclick = () => {
  if (seated().length || phase !== 'lobby') return;
  ls('sgomma.rete', id);
  location.reload();
};
const cacheButton = $('mappeLan');
/** Non sono solo piste: ci sono anche piloti, kart e pianeti. Si scaricano da soli quando c'è rete; il tasto serve a farlo subito e a sapere se si può partire. */
function cacheLabel(n) { cacheButton.textContent = n === FAR.length ? 'Pronto anche senza internet ✓' : `Scarica per giocare senza internet · ${Math.floor(n / FAR.length * 100)}%`; }
const countSaved = () => savedAssets().then((ids) => { if (!cacheButton.disabled) cacheLabel(ids.size); return ids.size; }).catch(() => 0);
if (inApp) { countSaved(); const look = setInterval(async () => { if (document.body.dataset.passo === 'ingresso' && await countSaved() === FAR.length) clearInterval(look); }, 3000); }
cacheButton.onclick = async () => {
  cacheButton.disabled = true;
  try {
    const saved = await savedAssets();
    const pending = FAR.filter(id => !saved.has(id));
    let n = saved.size;
    await Promise.all([0,1,2].map(async () => {
      while (pending.length && phase === 'lobby') {
        try {
          await bring(pending.shift());
          cacheButton.textContent = `Scarico… ${Math.floor(++n / FAR.length * 100)}%`;
        } catch { break; }
      }
    }));
    n = (await savedAssets()).size;
    cacheLabel(n);
    if (n < FAR.length) cacheButton.textContent = `Manca la rete: riprova · ${Math.floor(n / FAR.length * 100)}%`;
  } catch { cacheButton.textContent = 'Manca la rete: riprova'; }
  finally { cacheButton.disabled = false; }
};

$('version').textContent = `Versione ${import.meta.env.VITE_VERSIONE}`;
demo();
requestAnimationFrame(frame);
goOnline().then(() => { if (!lan) quota.check(); });
$('boot').classList.add('via'); setTimeout(() => $('boot').remove(), 700);
document.documentElement.dataset.pronto = '1'; // l'app Mac controlla che il gioco sia partito
