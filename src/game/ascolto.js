// Che cosa si sente in gara. Qui si decide solo quale suono e quanto forte: a farlo uscire pensa audio.js.
// `voiceOf` risponde ai fatti (scatola presa, razzo usato), `makeEar` guarda lo stato (roulette, micce, salti, gomme).
import { SLIDE, TOP, threat } from './sim.js';

/** Fatti che riguardano tutti: si sentono sempre, chiunque li abbia causati. */
const ALWAYS = new Set(['go', 'mini', 'miniwarn', 'miniend', 'crownback', 'lastcall', 'timeup', 'crown', 'spudboom', 'zap', 'boom', 'whistle', 'post', 'puff', 'golden', 'save', 'goal', 'thud', 'reset', 'sicura', 'sicurafine', 'verde']);
/** Fatti che si sentono anche se capitano a un computer, purché vicino a una persona. */
const NEARBY = new Set(['use', 'caduta', 'hit', 'block', 'bump', 'kick', 'pickup', 'boxpop', 'glue']);
export const FAR = 45; // metri oltre i quali un kart del computer non si sente

/** Per ogni fatto i suoni che partono insieme. `[]` = lo racconta già un altro fatto dello stesso momento. */
export const SOUNDS = {
  go: ['via'], lap: (e, { race, k }) => [k.lap === race.laps && race.laps > 1 ? 'ultimogiro' : 'lap'], finish: (e, { k }) => [k?.place === 1 ? 'traguardo-primo' : (k?.place ?? 1) <= 3 ? 'traguardo-podio' : 'traguardo-fondo', ...(k?.place === 1 ? ['urlo'] : [])], lead: ['primo'], overtake: ['sorpasso'], timeup: ['traguardo'], lastcall: ['scade'],
  pickup: ['pickup'], boxpop: ['scatola'], moneta: ['moneta'], use: (e) => [`usa-${e.item}`], gust: [],
  hit: (e, { mover }) => (e.by === 'mover' ? [mover, 'hit'] : e.by === 'banana' ? ['scivolata'] : e.by === 'pacco' ? ['sorpresa', 'hit'] : e.by === 'travolto' ? ['travolto'] : ['hit']),
  boom: ['boom'], block: ['block'], zap: ['zap'], shrink: ['shrink'], paint: ['paint'], dizzy: ['dizzy'], glue: ['impiccicato'], blown: ['folata'], steal: ['preso'], robbed: ['rubato'], prank: ['pacco'],
  boost: (e) => [e.pad ? 'striscia' : 'boost'], drift: ['derapa'], slide: [], land: ['land'], tow: ['tow'], push: ['spinta'], cut: ['scorciatoia'], stacco: [], cutmiss: ['mancata'], respawn: ['ripesca'],
  bump: (e) => [e.other === undefined ? 'bump' : e.force > 0.55 ? 'sportellatona' : 'tamponamento'],
  sector: (e) => (e.j === 2 ? [] : [e.top && !e.first ? 'viola' : e.record ? 'verde' : 'settore']), laptime: (e) => [e.top && !e.first ? 'viola' : e.record ? 'verde' : 'settore'], elec: ['elettrico'], elecoff: (e) => [e.empty ? 'scarica' : 'elettricofine'], elecfull: ['piena'],
  scatto: (e) => [e.come === 'anticipo' ? 'mancata' : e.come === 'perfetto' ? 'striscia' : 'boost'], pozza: ['folata'], cascata: ['folata'], caduta: ['scivolata', 'sportellatona'], risale: ['spinta'], taglio: ['avviso'], penalita: ['scade'], duello: [], gomme: ['avviso'], box: ['regola'], boxfermo: ['pistola'], boxverde: ['pistola'], boxvia: (e) => [e.come === 'perfetta' ? 'striscia' : 'spinta'], boxfuori: [], passaboost: ['piena'], sicura: ['sicura'], sicurafine: ['avviso'], verde: ['verde'],
  crown: ['corona'], crownlost: ['coronapersa'], crownback: ['stellona'], star: (e) => [e.big ? 'stellona' : 'stella'], starlost: ['stellapersa'],
  spud: ['patata'], spudpass: ['passata'], spudboom: ['scoppio'], mini: ['regola'], miniwarn: ['avviso'], miniend: ['regolafine'],
  whistle: ['fischio'], kick: ['pallone'], post: ['palo'], puff: ['usa-soffio'], golden: ['sfida'], save: ['parata'], goal: (e, { k }) => ['gol', 'tifo', ...(k?.human && !e.own ? ['urlo'] : [])], thud: ['sponda'], reset: ['rientro'],
};

/** Quanto è vicino il kart alla persona più vicina: 1 = è lei, 0 = troppo lontano. */
export function nearness(race, k) {
  if (!k || k.human) return 1;
  const d = Math.min(...race.karts.filter((o) => o.human).map((o) => Math.hypot(o.x - k.x, o.z - k.z)));
  return d < FAR ? 0.7 * (1 - d / FAR) : 0;
}
/** I suoni di un fatto: { names, loud }, o null se non si deve sentire. `mover` = l'ostacolo di questa pista. */
export function voiceOf(race, e, mover) {
  const k = race.karts[e.slot], what = SOUNDS[e.type]; if (!what) return null;
  // Nelle sportellate conta anche chi le riceve.
  const loud = ALWAYS.has(e.type) || k?.human ? 1 : NEARBY.has(e.type) ? Math.max(nearness(race, k), e.type === 'bump' && race.karts[e.other]?.human ? 1 : 0) : 0;
  if (loud < 0.05) return null;
  const names = typeof what === 'function' ? what(e, { race, k, mover }) : what;
  return names.length ? { names, loud: e.type === 'thud' ? 0.4 + 0.6 * e.force : loud } : null;
}

const ROLL = 0.09;                       // secondi fra uno scatto e l'altro della roulette
const pace = (left, slow, quick, from) => quick + (slow - quick) * Math.min(1, left / from);
/** Chi guarda la gara un fotogramma alla volta e dice che cosa si sente. */
export function makeEar() {
  let was = new Map(), wait = {};
  /** Ripete un suono ogni `every` secondi finché la causa dura; `id` la distingue dalle altre. */
  const beat = (out, live, id, name, every, dt, loud = 1) => { live.add(id); wait[id] = (wait[id] ?? 0) - dt; if (wait[id] <= 0) { wait[id] = every; out.push({ name, loud }); } };
  return {
    reset() { was = new Map(); wait = {}; },
    /** Restituisce { cues: [{ name, loud }], flow: { gomme, freni, erba, aria } }: suoni singoli e livelli (0-1) di quelli continui. */
    hear(race, dt) {
      const cues = [], flow = { gomme: 0, freni: 0, erba: 0, aria: 0 }, live = new Set(), people = race.karts.filter((k) => k.human), top = (what, v) => { flow[what] = Math.max(flow[what] ?? 0, Math.min(1, v)); };
      if (dt <= 0) return { cues, flow };
      for (const k of people) {
        const p = was.get(k.slot), level = k.drift ? (k.charge > SLIDE.huge ? 3 : k.charge > SLIDE.big ? 2 : k.charge > SLIDE.small ? 1 : 0) : 0, now = { v: k.v, y: k.y, level, item: k.item, rolling: !!k.item && k.roll > 0, shield: k.shield > 0, small: k.small > 0, dizzy: k.dizzy > 0, paint: k.paint > 0, glued: k.glued > 0, place: k.place };
        was.set(k.slot, now); if (!p || k.done !== null) continue;
        const say = (name) => cues.push({ name, loud: 1 }), fast = Math.abs(k.v) / TOP;
        // Oggetti: la roulette gira, si ferma, e lo scudo avvisa quando sta per finire.
        if (now.rolling) beat(cues, live, `roll${k.slot}`, 'giostra', ROLL, dt); else if (now.item && (p.rolling || !p.item)) say('pronto-oggetto');
        if (now.shield) { if (k.shield < 2) beat(cues, live, `scudo${k.slot}`, 'scudocala', 0.4, dt); } else if (p.shield && k.safe <= 0) say('scudofine');
        if (k.pull > 0) beat(cues, live, `pull${k.slot}`, 'traino', 0.16, dt);
        // Malanni che passano.
        if (p.small && !now.small) say('cresce');
        if ((p.dizzy && !now.dizzy) || (p.paint && !now.paint)) say('passato');
        if (p.glued && !now.glued) say('scollato');
        // Guida.
        if (p.y <= 0.05 && now.y > 0.05 && k.vy > 2.5 && !k.drift) say('salto');
        if (level > p.level) say(`carica${level}`);
        if (race.time > 5 && now.place > p.place && race.limit === null) say('superato');
        if (k.wrong > 0.7 && !race.crown) beat(cues, live, `verso${k.slot}`, 'contromano', 0.7, dt);
        if (k.y <= 0.05) {
          if (k.drift || k.spin > 0) top('gomme', 0.3 + fast);
          else if ((p.v - k.v) / dt > TOP * 0.79 && k.v > 5 && !(k.bounced > 0)) top('freni', 0.3 + fast);
          if (race.moto && !k.caduta && k.frena > 0.6 && k.v > 14) top('freni', 0.18 + fast * 0.5); if (race.moto && !k.off && Math.abs(k.piega) > 0.86 && k.v > 16) top('gomme', 0.16);
          if (k.off) top('erba', fast * 1.4); else if (!k.drift) { const land = race.track.landAt?.(k.dist); if (land) top(land, fast * 0.8); } // ogni terreno ha il suo fruscio
          if (race.track.mare !== null && race.track.hy[k.idx] + k.y < race.track.mare) top('fondale', 0.35 + fast * 0.4); // sott'acqua, il rombo del mare
        }
        if (k.elec) beat(cues, live, `corrente${k.slot}`, 'corrente', 0.13, dt, 0.8);
        if (k.tow > 0.3 || k.boost > 0 || k.elec || k.y > 0.4) top('aria', Math.max(k.tow * 0.7, k.boost > 0 || k.elec ? 0.9 : 0, k.y > 0.4 ? 0.5 : 0) * Math.min(1, fast));
        // Pericoli in arrivo: più sono vicini, più il suono è fitto.
        const t = threat(race, k); if (t) beat(cues, live, `razzo${k.slot}`, 'razzoarriva', pace(t.d, 0.42, 0.1, 80), dt);
        const s = race.spuds?.find((o) => o.holder === k.slot); if (s) beat(cues, live, `patata${s.id}`, 'ticchetta', pace(s.fuse, 0.9, 0.16, 9), dt);
      }
      for (const b of race.bombs) { const loud = people.length ? Math.max(...people.map((k) => 1 - Math.hypot(k.x - b.x, k.z - b.z) / FAR)) : 0; if (loud > 0.1) beat(cues, live, `bomba${b.id}`, 'miccia', pace(b.life, 0.4, 0.1, 4), dt, loud); }
      for (const id of Object.keys(wait)) if (!live.has(id)) delete wait[id];
      return { cues, flow };
    },
  };
}
