// Per la pubblicazione automatica: dice se la versione qui è più nuova di quella online; con «verifica» controlla che sia arrivata intera.
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import { newer } from '../electron/aggiorna.js';

const site = process.env.SITO, here = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
const get = async (path) => { const r = await fetch(`${site}/aggiornamento/${path}?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r; };
const tell = (kind, text) => { console.log(`::${kind}::${text}`); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`); };

if (process.argv[2] === 'verifica') {
  let last; for (let i = 0; i < 12; i++) {
    try {
      const v = await (await get('versione.json')).json(); if (v.version !== here) throw new Error(`online c'è ancora la ${v.version}`);
      if (createHash('sha256').update(Buffer.from(await (await get(v.file)).arrayBuffer())).digest('hex') !== v.sha256) throw new Error('il pacchetto online è rovinato');
      tell('notice', `Pubblicata la ${here}: le app si aggiornano alla prossima apertura.`); process.exit(0);
    } catch (e) { last = e; await new Promise((ok) => setTimeout(ok, 5000)); }
  }
  tell('error', `Pubblicazione non riuscita: ${last.message}`); process.exit(1);
}
const online = (await (await get('versione.json')).json()).version, fresh = newer(here, online), key = process.env.CHIAVE === 'true';
if (!fresh) tell('notice', `Niente da pubblicare: qui c'è la ${here}, online la ${online}. Per pubblicare bisogna aumentare il numero di versione.`);
else if (!key) tell('warning', `La ${here} è pronta ma non pubblicata: manca il segreto CLOUDFLARE_API_TOKEN.`);
else tell('notice', `Si pubblica la ${here}: online c'è la ${online}.`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `si=${fresh && key}\n`);
