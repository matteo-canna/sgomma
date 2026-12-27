// Un mondo modellato in Blender pesa troppo per il pacchetto delle app: i suoi file diventano uno solo, in public/mondi, che il gioco scarica dal sito.
// Uso: node scripts/mondo.mjs <id> <cartella con i file esportati>. Il nome cambia con il contenuto, così nessuno resta con un mondo vecchio.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const [id, from] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..'), to = path.join(root, 'public/mondi'), list = path.join(root, 'src/contenuti/mondi.json');
if (!/^[a-z]+$/.test(id ?? '') || !from) throw new Error('uso: node scripts/mondo.mjs <id> <cartella>');
const names = fs.readdirSync(from).filter((n) => n.startsWith(`${id}.`) || n.endsWith('.webp')).sort(), parts = names.map((n) => fs.readFileSync(path.join(from, n)));
const index = Buffer.from(JSON.stringify(names.map((n, i) => [n, parts[i].length]))), head = Buffer.alloc(4); head.writeUInt32LE(index.length);
const data = gzipSync(Buffer.concat([head, index, ...parts]), { level: 9 }), sha256 = createHash('sha256').update(data).digest('hex'), file = `${id}-${sha256.slice(0, 8)}.mondo`;
if (data.length > 25 * 1024 * 1024) throw new Error(`${(data.length / 1e6).toFixed(2)} MB: Cloudflare rifiuta i file oltre 25 MiB`);
fs.mkdirSync(to, { recursive: true }); for (const n of fs.readdirSync(to)) if (n.startsWith(`${id}-`)) fs.rmSync(path.join(to, n));
fs.writeFileSync(path.join(to, file), data);
const all = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : {}; all[id] = { file, size: data.length, sha256 }; fs.writeFileSync(list, `${JSON.stringify(all, null, 1)}\n`);
console.log(`${file}: ${names.length} file, ${(data.length / 1e6).toFixed(2)} MB`);
