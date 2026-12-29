// La Tribuna: chi aspetta il turno vota dal telefono un regalo o un dispetto per chi corre.
/** Per ora non si vota in nessuna schermata, e la Tribuna vive di voti: per riaccenderla basta `true`. */
export const OPEN = false;
export const STAND = { first: 8, every: 20, vote: 6, shown: 3 };

/** Chi colpirà l'evento, fra i kart ancora in gara. I regali non vanno al primo, i dispetti non vanno all'ultimo. */
export function target(race, ev, rng = Math.random) {
  if (ev.bersaglio === 'tutti') return null;
  const line = race.karts.filter((k) => k.done === null).sort((a, b) => a.place - b.place); if (line.length < 2) return undefined;
  if (ev.bersaglio === 'primo') return line[0]; if (ev.bersaglio === 'ultimo') return line.at(-1);
  const fit = ev.tipo === 'regalo' ? line.slice(1) : line.slice(0, -1), people = fit.filter((k) => k.human && !k.auto), pool = people.length ? people : fit;
  return pool[Math.floor(rng() * pool.length)];
}

/**
 * `list` = eventi { id, nome, avviso, tipo, bersaglio, secondi, effetti }. `apply(race, kart | null, evento)` lo mette in gioco.
 * Ogni 20 secondi tre proposte, sei secondi per votare; senza voti non succede nulla.
 */
export function makeStand(list, apply, rng = Math.random) {
  let next = STAND.first, open = null; const used = new Set();
  /** Tre eventi diversi, almeno un regalo e un dispetto, non ancora visti in questa gara finché ce n'è. */
  function deal(race) {
    const out = [], take = (fit) => { const all = list.filter((e) => fit(e) && !out.some((o) => o.ev === e)), fresh = all.filter((e) => !used.has(e.id)), pool = fresh.length ? fresh : all, ev = pool[Math.floor(rng() * pool.length)]; if (!ev) return; const k = target(race, ev, rng); if (k === undefined) return; used.add(ev.id); out.push({ ev, slot: k?.slot ?? null }); };
    take((e) => e.tipo === 'regalo'); take((e) => e.tipo === 'dispetto'); while (out.length < STAND.shown) { const n = out.length; take(() => true); if (out.length === n) break; }
    return out;
  }
  return {
    /** Le proposte in corso: { cards: [{ ev, slot }], until, votes: Map(pid -> indice) }, o null. */
    get open() { return open; },
    vote(pid, i) { if (!open || !open.cards[i]) return false; open.votes.set(pid, i); return true; },
    /** Restituisce l'evento appena partito { ev, kart, by }, o null. `voters` = quanti stanno guardando. */
    tick(race, voters) {
      if (open && race.time >= open.until) {
        const { cards, votes } = open, n = cards.map((_, i) => [...votes.values()].filter((v) => v === i).length), top = Math.max(...n); open = null;
        if (!top) return null;
        const best = cards.filter((_, i) => n[i] === top), won = best[Math.floor(rng() * best.length)]; let kart = won.slot === null ? null : race.karts[won.slot];
        if (kart?.done !== null && kart) kart = target(race, won.ev, rng) ?? undefined; // intanto è arrivato: tocca a un altro
        if (kart === undefined) return null;
        apply(race, kart, won.ev); return { ev: won.ev, kart, by: [...votes].filter(([, i]) => cards[i] === won).map(([pid]) => pid) };
      }
      if (!open && race.time >= next) { next = race.time + STAND.every; if (voters && !race.over && race.karts.some((k) => k.human && k.done === null)) { const cards = deal(race); if (cards.length > 1) open = { cards, until: race.time + STAND.vote, votes: new Map() }; } }
      return null;
    },
  };
}
