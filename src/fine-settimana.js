// Sul Mac: le schermate del fine settimana di gara sul pianeta Formula. Griglia dopo la qualifica, distacchi davanti e dietro, gomme, classifica delle scuderie.
import { FACES } from './volti.js';
import { CREWS, TEAMS } from './colori.js';
import { GOMME, tendenza } from './game/weekend.js';

const dec = (t, n = 1) => (t < 9.95 ? t.toFixed(n).replace('.', ',') : String(Math.round(t)));
/**
 * I due distacchi di `k`: [{ su, name, t, d, k }] con `d` = come cambia e `k` = 'good' se va bene per chi guida, 'bad' se va male, '' se è stabile.
 * Davanti va bene quando si accorcia, dietro quando si allunga.
 */
export function distacchi(line, k) {
  const i = line.indexOf(k), out = [];
  for (const su of [true, false]) {
    const o = line[su ? i - 1 : i + 1]; if (!o || o.done !== null) continue; const q = su ? tendenza(o, k) : tendenza(k, o), t = q?.t ?? Math.abs(o.dist - k.dist) / Math.max(12, k.v), d = q?.d ?? 0;
    out.push({ su, name: o.name, t: dec(t), d: Math.abs(d) < 0.05 ? '' : `${d < 0 ? '−' : '+'}${dec(Math.abs(d))}`, k: Math.abs(d) < 0.05 ? '' : (d < 0) === su ? 'good' : 'bad' });
  }
  return out;
}
/** Li scrive nel riquadro, con la penalità se c'è. */
export function paintGaps(box, list, pen) {
  box.replaceChildren(...list.map((r) => { const p = document.createElement('p'); p.className = `${r.su ? 'su' : 'giu'} ${r.k}`; p.innerHTML = '<i></i><span></span><b></b><em></em>'; p.children[1].textContent = r.name; p.children[2].textContent = r.t; p.children[3].textContent = r.d; p.firstChild.setAttribute('aria-label', r.su ? 'Davanti' : 'Dietro'); return p; }));
  if (pen) { const p = document.createElement('p'); p.className = 'pen'; p.textContent = `Penalità +${pen} s`; box.append(p); }
}
/** Il cerchio della gomma: rosso con la M le morbide, bianco con la D le dure; l'anello dice quanto ne resta. */
export const GOMMA = `<svg class="gomma" viewBox="0 0 40 40" aria-hidden="true"><circle class="buco" cx="20" cy="20" r="16"/><circle class="vita" cx="20" cy="20" r="16" pathLength="100"/><text x="20" y="26"></text></svg>`;
/** Quanto si è piegati: una moto vista da dietro che si inclina, e i gradi. */
export const PIEGA = '<div class="piega" role="img" aria-label="Piega"><svg viewBox="0 0 40 30" aria-hidden="true"><path class="arco" d="M3 26A19 19 0 0 1 37 26"/><g><path d="M17.6 28V17h4.8v11zM15.5 17l1.3-6h6.4l1.3 6zM12.5 14.2l3-3.7M27.5 14.2l-3-3.7"/><circle cx="20" cy="7.4" r="3.3"/></g></svg><b>0°</b></div>';
/** La tabella che il muretto espone a ogni passaggio: posizione, giri che mancano, chi c'è davanti e chi dietro. */
export function paintLavagna(box, { p, mancano, su, giu }) {
  const n = (t) => (t === null ? '' : t.toFixed(1).replace('.', ',')), riga = (c, nome, t) => { const r = document.createElement('p'); r.className = c; r.innerHTML = '<span></span><b></b>'; r.firstChild.textContent = nome; r.lastChild.textContent = t; return r; };
  box.replaceChildren(riga('posto', `P${p}`, mancano === 1 ? 'ULTIMO' : `L${mancano}`), ...(su ? [riga('su', su.nome, `+${n(su.t)}`)] : []), ...(giu ? [riga('giu', giu.nome, `-${n(giu.t)}`)] : []));
}
export function paintGomma(svg, g) { svg.dataset.k = g.k; svg.lastChild.textContent = GOMME[g.k].nome[0]; svg.children[1].style.strokeDasharray = `${Math.round(g.vita * 100)} 100`; svg.classList.toggle('fine', g.vita < 0.3); }

/** La griglia di partenza dopo la qualifica: due file sfalsate, come in pista. `rows`: { char, name, human, t }. */
export function paintGrid(box, rows, { shade, lapTime, track, laps }) {
  box.innerHTML = '<h2>Griglia di partenza</h2><p></p><ol></ol>'; box.children[1].textContent = `${track}, ${laps} giri`; const best = rows[0]?.t;
  box.lastChild.replaceChildren(...rows.map((r, i) => { const li = document.createElement('li'); li.className = r.human ? 'me' : ''; li.style.cssText = `--n:${i};--c:${shade(r.char).color}`; li.innerHTML = `<b>${i + 1}</b>${FACES[r.char]}<span></span><em></em>`; li.children[2].textContent = r.name; li.lastChild.textContent = r.t === null ? 'Senza tempo' : i ? `+${(r.t - best).toFixed(3).replace('.', ',')}` : lapTime(r.t); return li; }));
}
/** Classifica delle scuderie, o delle squadre di moto: le prime `most`, col colore della macchina. */
export function paintScuderie(list, rows, most = 6) {
  list.replaceChildren(...rows.slice(0, most).map((r, i) => { const t = [...TEAMS, ...CREWS].find((x) => x.id === r.id), li = document.createElement('li'); li.style.cssText = `--n:${i + 3};--c:${t?.hud ?? '#888'}`; li.innerHTML = '<b></b><i class="livrea"></i><span></span><em></em>'; li.firstChild.textContent = `${i + 1}º`; li.children[1].style.background = `linear-gradient(115deg,${t.c[0]} 0 46%,${t.c[1]} 46% 64%,${t.c[2]} 64%)`; li.children[2].textContent = t.nome; li.lastChild.textContent = r.pts; return li; }));
}
