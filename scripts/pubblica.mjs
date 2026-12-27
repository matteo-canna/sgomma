// Pubblica il sito e il pacchetto delle app. Lo lancia Cloudflare a ogni novità in main (Workers Builds), dopo `npm test`; si può usare anche a mano.
// Il numero di versione lo sceglie da solo: vedi impronta.mjs. Nel progetto il file package.json torna com'era.
import { execSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import './lontani.mjs';
import { fingerprint, nextVersion } from './impronta.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), file = `${root}package.json`, kept = readFileSync(file, 'utf8'), site = process.env.SITO ?? 'https://sgomma.matteo-parkfinder.workers.dev';
const get = async (path) => { const r = await fetch(`${site}/aggiornamento/${path}?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r; };
const stop = (text) => { console.error(text); process.exit(1); };

// A mano, da un Mac rimasto indietro, si rimetterebbe online roba vecchia con un numero nuovo.
if (!process.env.WORKERS_CI && !process.env.PROVA) {
  try { execSync('git fetch -q origin main', { cwd: root, stdio: 'ignore' }); } catch { stop('Non riesco a controllare GitHub: riprova quando c\'è rete.'); }
  try { execSync('git merge-base --is-ancestor origin/main HEAD', { cwd: root, stdio: 'ignore' }); } catch { stop('Su GitHub ci sono novità che qui mancano: prima fai git pull.'); }
}
const online = await (await get('versione.json')).json(), version = nextVersion(JSON.parse(kept).version, online, fingerprint(root));
if (!version) { console.log(`Niente da pubblicare: il gioco è uguale alla ${online.version} già online.`); process.exit(0); }
console.log(`Pubblico la ${version}: online c'è la ${online.version}.`);
let done; try {
  writeFileSync(file, kept.replace(/("version":\s*")[^"]+/, `$1${version}`));
  done = spawnSync(process.env.PROVA ?? 'npm run build:app && npx --no-install cf deploy', { cwd: root, stdio: 'inherit', shell: true });
} finally { writeFileSync(file, kept); }
if (done.status !== 0) stop('Pubblicazione non riuscita.');
let last; for (let i = 0; i < 12; i++) {
  try {
    const v = await (await get('versione.json')).json(); if (v.version !== version) throw new Error(`online c'è ancora la ${v.version}`);
    if (createHash('sha256').update(Buffer.from(await (await get(v.file)).arrayBuffer())).digest('hex') !== v.sha256) throw new Error('il pacchetto online è rovinato');
    console.log(`Pubblicata la ${version}: le app si aggiornano alla prossima apertura.`); process.exit(0);
  } catch (e) { last = e; await new Promise((ok) => setTimeout(ok, Number(process.env.PAUSA ?? 5000))); }
}
stop(`Pubblicata, ma il controllo non torna: ${last.message}`);
