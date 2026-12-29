// Telecronaca: poche frasi, mai una sull'altra, mai la stessa due volte di fila.
import { commentary } from '../contenuti/schermo.js';

const RANK = { sorpasso: 1, giroveloce: 3, pioggia: 3, partenzaformula: 3, pole: 5, box: 2, penalita: 3, caduta: 3, scatto: 4, sicura: 6, verde: 5, colpito: 2, pecora: 2, ostacolo: 2, pacco: 2, colla: 2, spinta: 2, ultimo: 1, stella: 2, coronapersa: 1, corona: 3, partenza: 3, ultimogiro: 4, vittoria: 5, fotofinish: 6, patata: 2, scoppio: 4, regalo: 4, dispetto: 4, rivale: 3, rivalita: 5, scorciatoia: 2, sbaglia: 1, record: 5, replay: 6, schianto: 2, sportellata: 1, gol: 6, autogol: 6, parata: 3, campionato: 6 };
export function makeCaster(show, { lines = commentary, gap = 5, rng = Math.random } = {}) {
  let until = 0, level = 0; const lastLine = {};
  return (kind, name, now, thing = '', other = '') => {
    const rank = RANK[kind];
    if (now < until && rank <= level) return false;
    const all = lines[kind] ?? [], pool = all.length > 1 ? all.filter((l) => l !== lastLine[kind]) : all;
    if (!pool.length) return false;
    const line = pool[Math.floor(rng() * pool.length)];
    lastLine[kind] = line; until = now + gap; level = rank; show(line.replaceAll('{nome}', name).replaceAll('{cosa}', thing).replaceAll('{altro}', other)); return true;
  };
}
