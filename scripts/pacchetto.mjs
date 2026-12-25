// Dopo la build dell'app: prepara il pacchetto che le app installate scaricano da sole.
// Va in public/aggiornamento, quindi online ci finisce insieme al sito, mai prima.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { SHELL } from '../electron/aggiorna.js';

const root = path.resolve(import.meta.dirname, '..'), from = path.join(root, 'app-web'), to = path.join(root, 'public/aggiornamento');
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
fs.rmSync(path.join(from, 'aggiornamento'), { recursive: true, force: true }); // copiato da public: il pacchetto non contiene se stesso
fs.writeFileSync(path.join(from, 'versione.json'), JSON.stringify({ version }));
const files = {};
for (const name of fs.readdirSync(from, { recursive: true }).sort()) { const f = path.join(from, name); if (fs.statSync(f).isFile() && !path.basename(f).startsWith('.')) files[name] = fs.readFileSync(f).toString('base64'); }
const data = gzipSync(JSON.stringify(files), { level: 9 }), sha256 = createHash('sha256').update(data).digest('hex'), file = `sgomma-${version}-${sha256.slice(0, 8)}.pacchetto`;
fs.rmSync(to, { recursive: true, force: true }); fs.mkdirSync(to, { recursive: true });
fs.writeFileSync(path.join(to, file), data);
fs.writeFileSync(path.join(to, 'versione.json'), JSON.stringify({ version, shell: SHELL, file, size: data.length, sha256 }));
console.log(`pacchetto ${version}: ${Object.keys(files).length} file, ${(data.length / 1e6).toFixed(2)} MB`);
