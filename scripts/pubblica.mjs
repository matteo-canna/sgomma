// Il comando con cui Cloudflare pubblica da solo a ogni novità in main (Workers Builds): se la versione qui è più nuova di quella online
// pubblica e controlla che sia arrivata intera, altrimenti non fa nulla. Le prove le ha già fatte `npm test`, prima.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { newer } from '../electron/aggiorna.js';

const site = process.env.SITO ?? 'https://sgomma.matteo-parkfinder.workers.dev', here = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
const get = async (path) => { const r = await fetch(`${site}/aggiornamento/${path}?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r; };

const online = (await (await get('versione.json')).json()).version;
if (!newer(here, online)) { console.log(`Niente da pubblicare: qui c'è la ${here}, online la ${online}. Per pubblicare bisogna aumentare il numero di versione.`); process.exit(0); }
console.log(`Pubblico la ${here}: online c'è la ${online}.`);
const [cmd, ...args] = (process.env.COMANDO ?? 'npm run deploy').split(' '), done = spawnSync(cmd, args, { stdio: 'inherit' }); if (done.status !== 0) { console.error('Pubblicazione non riuscita.'); process.exit(1); }
let last; for (let i = 0; i < 12; i++) {
  try {
    const v = await (await get('versione.json')).json(); if (v.version !== here) throw new Error(`online c'è ancora la ${v.version}`);
    if (createHash('sha256').update(Buffer.from(await (await get(v.file)).arrayBuffer())).digest('hex') !== v.sha256) throw new Error('il pacchetto online è rovinato');
    console.log(`Pubblicata la ${here}: le app si aggiornano alla prossima apertura.`); process.exit(0);
  } catch (e) { last = e; await new Promise((ok) => setTimeout(ok, Number(process.env.PAUSA ?? 5000))); }
}
console.error(`Pubblicata, ma il controllo non torna: ${last.message}`); process.exit(1);
