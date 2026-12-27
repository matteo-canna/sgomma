// Sulla sola rete di casa il ponte sta dentro l'app installata, che non si aggiorna da sola: le app fino alla 2.0.1 fanno entrare 8 telefoni per stanza.
// Il gioco invece si aggiorna, quindi apre due stanze: chi trova piena la prima passa da solo alla seconda.
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** La stanza gemella di `code`: tutti la calcolano allo stesso modo, nessuno la deve scrivere. */
export const twinRoom = (code) => [...code].map((c) => { const i = ABC.indexOf(c); return i < 0 ? c : ABC[(i + 13) % ABC.length]; }).join('');

/**
 * Due collegamenti che per il gioco sembrano uno. `open(n, { onmessage })` apre il collegamento `n` (0 o 1); `onmessage` riceve i messaggi di tutti e due.
 * Chi sta in una stanza sola non viene dato per uscito quando l'altra dice chi c'è.
 */
export function twoRooms(open, onmessage) {
  const home = new Map(), heard = (n) => (m) => {
    if (m.t === 'open') { const gone = [...home].filter(([pid, at]) => at === n && !m.pads.includes(pid)).map(([pid]) => pid); for (const pid of m.pads) home.set(pid, n); for (const pid of gone) { home.delete(pid); onmessage({ t: 'leave', pid }); } onmessage({ t: 'open', pads: [...home.keys()] }); return; }
    if (m.t === 'leave') { if (home.get(m.pid) !== n) return; home.delete(m.pid); } else if (m.pid) home.set(m.pid, n); // vale l'ultima stanza da cui si è fatto sentire
    onmessage(m);
  };
  const links = [0, 1].map((n) => open(n, { onmessage: heard(n) }));
  return { send: (o) => links[home.get(o.to) ?? 0].send(o), busy: () => links.some((l) => l.busy()), reset: () => links.forEach((l) => l.reset()), close: () => links.forEach((l) => l.close()) };
}
