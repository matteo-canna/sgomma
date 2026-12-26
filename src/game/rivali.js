// Rivalità: chi ha battuto chi nella serata, e quante volte di fila.
/** `duels`: Map "pid|pid" -> { row }: vittorie di fila del primo sul secondo. Va salvata con la serata. */
export function addDuels(duels, order) {
  for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) { const up = `${order[i]}|${order[j]}`, down = `${order[j]}|${order[i]}`; duels.set(up, (duels.get(up) ?? 0) + 1); duels.delete(down); }
  return duels;
}
/** La rivalità più accesa fra chi corre: { from: chi insegue, to: chi vince sempre, n }. Serve essere stati battuti almeno due volte di fila. */
export function hottest(duels, pids, rng = Math.random) {
  const all = []; for (const to of pids) for (const from of pids) { const n = duels.get(`${to}|${from}`) ?? 0; if (n >= 2) all.push({ from, to, n }); }
  const top = Math.max(0, ...all.map((d) => d.n)), best = all.filter((d) => d.n === top); return best[Math.floor(rng() * best.length)] ?? null;
}
/** Il rivale di ognuno: chi lo ha battuto più volte di fila. */
export const rivalOf = (duels, pid, pids) => pids.filter((o) => (duels.get(`${o}|${pid}`) ?? 0) >= 1).sort((a, b) => duels.get(`${b}|${pid}`) - duels.get(`${a}|${pid}`))[0] ?? null;
