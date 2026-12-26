// Il video dell'arrivo sul telefono: lo si chiede al Mac a pezzetti, per la strada che c'è, e quelli persi si richiedono.
const MANY = 24;
/** `ask(list)` chiede i pezzi; `tell(parte)` da 0 a 1. */
export function makeFetch({ id, n, type }, ask, tell, { every = 100, late = 900, now = () => performance.now() } = {}) {
  const got = new Array(n), asked = new Map(); let left = n, timer = null, end; const done = new Promise((ok) => { end = ok; });
  function pull() {
    const t = now(); for (const [i, at] of asked) if (t - at > late) asked.delete(i); if (asked.size > MANY / 2) return;
    const list = []; for (let i = 0; i < n && asked.size < MANY; i++) if (got[i] === undefined && !asked.has(i)) { asked.set(i, t); list.push(i); } if (list.length) ask(list);
  }
  timer = setInterval(pull, every); pull();
  return {
    id, done, stop() { clearInterval(timer); end(null); },
    take(i, text) { if (!(i >= 0 && i < n) || got[i] !== undefined) return; got[i] = Uint8Array.from(atob(text), (c) => c.charCodeAt(0)); asked.delete(i); left--; tell(1 - left / n); if (left) return pull(); clearInterval(timer); end(new Blob(got, { type })); },
  };
}
