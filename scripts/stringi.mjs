// Dopo Blender (modelli/*.py scrive .json leggibili): li trasforma nel formato stretto che usa il gioco, controlla che non cambi un numero e toglie gli originali.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { pack, unpack } from '../src/game/ricca/stretto.js';

const dir = path.resolve(import.meta.dirname, '../src/game/ricca/modelli'), KIND = { p: Int16Array, n: Int8Array, u: Uint16Array, i: Uint16Array };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
let was = 0, now = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json') && !n.endsWith('.gz.json'))) {
  const text = fs.readFileSync(path.join(dir, f), 'utf8'), parts = Object.fromEntries(Object.entries(JSON.parse(text)).map(([name, s]) => [name, { size: s.size, l: s.l, ...Object.fromEntries(Object.entries(KIND).map(([k, K]) => [k, new K(Uint8Array.from(Buffer.from(s[k], 'base64')).buffer)])) }]));
  const out = gzipSync(pack(parts), { level: 9 }), back = unpack(new Uint8Array(gunzipSync(out)));
  for (const [name, s] of Object.entries(parts)) for (const k of ['p', 'n', 'u', 'i']) if (!same(s[k], back[name][k]) || s.size !== back[name].size || s.l !== back[name].l) throw new Error(`${f} ${name}: ${k} non torna uguale`);
  fs.writeFileSync(path.join(dir, f.replace('.json', '.gz.json')), out); fs.unlinkSync(path.join(dir, f)); was += text.length; now += out.length;
}
console.log(`${(was / 1e6).toFixed(1)} MB -> ${(now / 1e6).toFixed(1)} MB, numeri identici`);
