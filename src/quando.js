// «oggi alle 14:20», «ieri», «il 27 dicembre»: per riconoscere una partita messa da parte.
const giorno = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
export function quando(at, now = Date.now()) {
  const days = Math.round((giorno(now) - giorno(at)) / 864e5), d = new Date(at);
  if (days <= 0) return `oggi alle ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (days === 1) return 'ieri';
  return `${[1, 8, 11].includes(d.getDate()) ? (d.getDate() === 1 ? 'il ' : 'l\'') : 'il '}${d.getDate() === 1 ? '1º' : d.getDate()} ${d.toLocaleDateString('it', { month: 'long' })}`;
}
