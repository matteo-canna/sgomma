// Replay dell'arrivo: tiene gli ultimi secondi di gara e li rimette in scena al rallentatore.
// `dist` dice su che pezzo di strada si era: senza, dove due strade si incrociano il disegno appoggia i kart su quella sbagliata.
const KART = ['x', 'z', 'y', 'ox', 'oz', 'oy', 'h', 'oh', 'v', 'steer', 'drift', 'charge', 'boost', 'spin', 'safe', 'off', 'vy', 'shield', 'small', 'dizzy', 'glued', 'tow', 'wake', 'pull', 'prey', 'own', 'elec', 'refill', 'piega', 'frena', 'sale', 'apre', 'verso', 'caduta', 'done', 'danno', 'su', 'pend', 'dist'];
const LISTS = ['rockets', 'bombs', 'peels', 'glues', 'fakes'];
export const TAKE = { before: 4.8, after: 1.2 }; // secondi prima e dopo il traguardo

export function makeReplay(race) {
  let clip = null, goal = null; // al calcio si rivede l'ultimo gol
  let pass = null, pending = null;
  let tape = [], cut = null, star = null; const every = 2; let n = 0;
  const shot = () => ({ t: race.time, karts: race.karts.map((k) => KART.map((f) => k[f])), lists: LISTS.map((l) => race[l].map((o) => ({ ...o }))), ball: race.ball && { ...race.ball }, boxes: race.boxes.map((b) => b.off), monete: race.monete.map((m) => m.off), movers: race.movers.map((m) => ({ ...m })) });
  const put = (s) => { race.time = s.t; if (s.ball) Object.assign(race.ball, s.ball); s.karts.forEach((vals, i) => KART.forEach((f, j) => { race.karts[i][f] = vals[j]; })); LISTS.forEach((l, i) => { race[l] = s.lists[i].map((o) => ({ ...o })); }); race.boxes.forEach((b, i) => { b.off = s.boxes[i]; }); race.monete.forEach((m, i) => { m.off = s.monete[i]; }); race.movers.forEach((m, i) => Object.assign(m, s.movers[i])); };
  return {
    /** Da chiamare a ogni passo di gara. `star` = il primo al traguardo fra le persone: intorno a lui si taglia il pezzo da rivedere. */
    sorpasso(k) {
      if (!race.pure || race.moto || race.sicura || race.bandiera || !k.human || k.auto || cut !== null || k.box || race.time < 7 || k.v < 12) return;
      const rival = race.karts.find(o => o.place === k.place + 1);
      if (!rival || rival.box || Math.abs(k.dist-rival.dist)>10) return;
      const score = (rival.human ? 50 : 0) + (k.place === 1 ? 30 : 0) + 17 - k.place;
      if (score <= Math.max(pass?.score ?? 0, pending?.score ?? 0)) return;
      pending = { at: race.time, star: k, score, rival, dist: k.dist, side: k.lat > 0 ? -1 : 1 };
    },
    record() {
      if (pending && race.time >= pending.at+1.1) {
        if (pending.star.place < pending.rival.place) pass = { ...pending, shots: tape.filter(s => s.t > pending.at-1.6) };
        pending = null;
      }
      if (race.ball) { if (goal && race.time > goal.at + TAKE.after) { clip = { ...goal, tape: tape.slice() }; goal = null; } if (n++ % every) return; tape.push(shot()); while (tape.length && tape[0].t < (goal?.at ?? race.time) - TAKE.before) tape.shift(); return; }
      if (cut !== null && race.time > cut + TAKE.after) return;
      if (cut === null) { const k = race.karts.filter((o) => o.human && !o.auto && o.done !== null).sort((a, b) => a.done - b.done)[0]; if (k) { cut = k.done - (k.pen ?? 0); star = k; } }
      if (n++ % every) return; tape.push(shot()); while (tape.length && tape[0].t < (cut ?? race.time) - TAKE.before) tape.shift();
    },
    /** Un gol di `k`: è il pezzo da rivedere, finché non ne arriva un altro. */
    mark(k, side) { goal = { at: race.time, star: k, side }; },
    get side() { return clip?.side; },
    /** Chi si rivede, o null se non c'è niente da mostrare. */
    get star() { if (race.ball) return clip && clip.tape.length > 40 ? clip.star : null; return tape.length > 40 ? star : null; },
    get finishAt() { return clip?.at ?? cut; },
    /** Comincia: `play(dt)` avanza e restituisce falso quando è finito; alla fine (o con `stop`) la gara torna com'era. */
    start() {
      if (clip) { tape = clip.tape; cut = clip.at; }
      const end = shot(), finish = tape;
      let extra = pass && pass.at < cut-4 && pass.shots.length>20 ? pass : null;
      let frames = extra?.shots ?? finish, at = frames[0].t, i = 0;
      const stop = () => put(end);
      return { stop, get extra() { return extra; }, get time() { return at; }, play(dt) {
        const near = Math.abs(at - (extra?.at ?? cut)) < (extra ? 0.28 : 0.55); at += dt * (near ? 0.28 : 0.62); // proprio sul traguardo quasi si ferma
        if (extra && at >= frames.at(-1).t) { extra = null; frames = finish; at = frames[0].t; i = 0; }
        while (i < frames.length - 2 && frames[i + 1].t <= at) i++;
        if (at >= frames.at(-1).t) { stop(); return false; }
        const a = frames[i], b = frames[i + 1], f = Math.max(0, Math.min(1, (at - a.t) / (b.t - a.t || 1))); put(a);
        // Fra due istanti registrati si passa morbidi: `o…` è da dove, il resto dove.
        race.karts.forEach((k, j) => { const B = b.karts[j]; k.ox = a.karts[j][0]; k.oz = a.karts[j][1]; k.oy = a.karts[j][2]; k.oh = a.karts[j][6]; k.x = k.ox + (B[0] - k.ox) * f; k.z = k.oz + (B[1] - k.oz) * f; k.y = k.oy + (B[2] - k.oy) * f; k.h = k.oh + Math.atan2(Math.sin(B[6] - k.oh), Math.cos(B[6] - k.oh)) * f; k.ox = k.x; k.oz = k.z; k.oy = k.y; k.oh = k.h; k.osu = k.su; });
        if (a.ball) { const A = a.ball, B = b.ball, far = Math.hypot(A.x - B.x, A.z - B.z) > 6; for (const q of ['x', 'y', 'z']) race.ball[q] = race.ball[`o${q}`] = far ? A[q] : A[q] + (B[q] - A[q]) * f; }
        race.time = at; return true;
      } };
    },
  };
}
/** Telecamera a bordo campo, vicino alla porta del gol: segue il pallone. */
export function goalCam(race, side) { let at = null; return (cam, t, w, h) => { const b = race.ball; cam.fov = w / h < 1.2 ? 62 : 48; at ??= b.x > 0 ? -25 : 25; cam.position.set(at, 4.6, side * 40); cam.lookAt(b.x, b.y * 0.8, b.z); cam.updateProjectionMatrix(); }; }
/** Telecamera a bordo pista, un po' oltre il traguardo: aspetta chi arriva e lo segue. */
export function finishCam(track, star) {
  const side = star.lat > 0 ? -1 : 1, wide = Math.max(1, track.wide), p = track.at(7, side * 11.5 * wide), q = track.at(1, side * 8 * wide);
  return (cam, t, w, h) => { const d = Math.hypot(star.x - p.x, star.z - p.z); cam.fov = Math.max(13, Math.min(56, 820 / Math.max(13, d))) * (w / h < 1.2 ? 1.2 : 1); cam.position.set(p.x + (q.x - p.x) * 0.2, 1.7, p.z + (q.z - p.z) * 0.2); cam.lookAt(star.x, 1.15 + star.y * 0.6 + (track.flat ? 0 : track.over(track.find(star.x, star.z), star.x, star.z)), star.z); cam.updateProjectionMatrix(); };
}

export function grandPrixCam(track, driver, playback) {
  const arrive = finishCam(track, driver);
  return (cam,t,w,h) => {
    const pass = playback.extra;
    if (!pass) return arrive(cam,t,w,h);
    const p = track.at(pass.dist+12, pass.side*(track.half-1)), k = pass.star, r = pass.rival;
    const x = (k.x+r.x)/2, z = (k.z+r.z)/2;
    cam.position.set(p.x,p.y+4.4,p.z);
    cam.fov = Math.max(19,Math.min(74,1080/Math.max(1,Math.hypot(p.x-x,p.z-z))));
    cam.lookAt(x,track.at(pass.dist+(playback.time-pass.at)*k.v).y+1,z);
    cam.updateProjectionMatrix();
  };
}
