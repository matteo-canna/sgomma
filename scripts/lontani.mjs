// Mappe, piloti, kart e pianeti non stanno nel pacchetto delle app: ognuno diventa un file solo in public/mondi, che il gioco scarica dal sito e tiene sul Mac.
// Gira da solo prima di ogni prova e di ogni build (vite.config.js, vite.app.config.js, package.json): chi aggiunge un modello non deve fare niente.
// Il nome segue il contenuto: chi ha già un file uguale non lo riscarica. Niente compressione: immagini e modelli sono già compressi, e così il file è identico su ogni computer.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..'), MODELS = 'src/game/ricca/modelli', PLANETS = 'src/pianeti', to = path.join(root, 'public/mondi'), list = path.join(root, 'src/contenuti/lontani.json');
/** Restano nel pacchetto: il telaio di riserva, gli alberi e il pubblico. Così anche senza rete, la prima volta, si corre. Gli stessi nomi stanno in modelli.js. */
export const NEAR = ['kart', 'natura', 'folla'];

export function gather() {
  const sets = new Map(), put = (id, name, file) => { if (!sets.has(id)) sets.set(id, []); sets.get(id).push([name, path.join(root, file)]); };
  for (const f of fs.readdirSync(path.join(root, MODELS)).sort()) { const m = /^([a-z]+)(\.gz\.json|-(colore|materia|rilievo|livrea)\.webp)$/.exec(f); if (m && !NEAR.includes(m[1])) put(m[1], f, `${MODELS}/${f}`); }
  for (const p of fs.readdirSync(path.join(root, PLANETS)).filter((n) => !n.startsWith('.')).sort()) for (const f of fs.readdirSync(path.join(root, PLANETS, p)).filter((n) => /\.(json|webp)$/.test(n)).sort()) put(`pianeta-${p}`, f, `${PLANETS}/${p}/${f}`);
  return sets;
}
export function pour() {
  const all = {}, wanted = new Set(); fs.mkdirSync(to, { recursive: true });
  for (const [id, files] of gather()) {
    const parts = files.map(([, f]) => fs.readFileSync(f)), index = Buffer.from(JSON.stringify(files.map(([n], i) => [n, parts[i].length]))), head = Buffer.alloc(4); head.writeUInt32LE(index.length);
    const data = Buffer.concat([head, index, ...parts]), sha256 = createHash('sha256').update(data).digest('hex'), file = `${id}-${sha256.slice(0, 8)}.pezzo`, full = path.join(to, file);
    all[id] = { file, size: data.length, sha256 }; wanted.add(file); if (!fs.existsSync(full) || fs.statSync(full).size !== data.length) fs.writeFileSync(full, data);
  }
  for (const n of fs.readdirSync(to)) if (n.endsWith('.pezzo') && !wanted.has(n)) fs.rmSync(path.join(to, n));
  const text = `${JSON.stringify(all, null, 1)}\n`; if (!fs.existsSync(list) || fs.readFileSync(list, 'utf8') !== text) fs.writeFileSync(list, text); // solo se cambia: altrimenti il server di sviluppo ricaricherebbe
  return all;
}
pour();
