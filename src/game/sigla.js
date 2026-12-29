// Una musica da file: la sigla d'apertura o quella di una pista. Parte da capo ogni volta, si ripete e sfuma quando finisce il suo momento.
const FADE = 0.8, STEP = 40;

/** `urls`: dove cercarla, in ordine. Le app aggiornate da sole non hanno il file in casa e la prendono dal sito. */
export function makeTheme(urls, make = () => new Audio()) {
  let el = null, at = 0, wanted = false, level = 0.5, fade = 1, duckLevel = 1, timer = 0, duckTimer = 0;
  const loud = () => { el.volume = Math.min(1, Math.max(0, level * fade * duckLevel)); };
  /** Nel browser serve prima un tocco: `wake` riprova. */
  const go = () => { Promise.resolve(el.play()).catch(() => {}); };
  function build() {
    el = make(); el.preload = 'auto'; el.src = urls[at];
    el.addEventListener('error', () => { if (++at < urls.length) { el.src = urls[at]; if (wanted) go(); } });
    el.addEventListener('ended', () => { if (wanted) { el.load(); go(); } }); // da capo: riavvolgere non riesce con tutti i server
  }
  return {
    on() { if (wanted) return; wanted = true; clearInterval(timer); fade = 1; if (!el) build(); else if (at < urls.length) { el.pause(); el.load(); } loud(); if (at < urls.length) go(); },
    off() { if (!wanted) return; wanted = false; clearInterval(timer); const from = performance.now(); timer = setInterval(() => { fade = 1 - (performance.now() - from) / 1000 / FADE; if (fade > 0) return loud(); clearInterval(timer); fade = 0; loud(); el.pause(); }, STEP); },
    wake() { if (wanted && el.paused && at < urls.length) go(); },
    volume(v) { level = v; if (el) loud(); },
    /** Abbassa dolcemente la musica durante un jingle importante e la riporta su. */
    duck(factor = 0.35, holdMs = 700) {
      if (!el || !wanted) return;
      clearTimeout(duckTimer);
      duckLevel = factor;
      loud();
      duckTimer = setTimeout(() => {
        const from = performance.now(), start = duckLevel;
        const back = setInterval(() => {
          const k = Math.min(1, (performance.now() - from) / 420);
          duckLevel = start + (1 - start) * k;
          loud();
          if (k >= 1) clearInterval(back);
        }, STEP);
      }, holdMs);
    },
  };
}
