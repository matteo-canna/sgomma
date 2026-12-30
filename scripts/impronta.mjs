// L'impronta di ciò che finisce davanti a chi gioca. Uguale = non c'è niente da pubblicare. Documenti, prove e numero di versione non contano.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { SHELL, newer } from '../electron/aggiorna.js';

const PARTS = ['src', 'public', 'shared', 'worker', 'index.html', 'pad.html', 'vite.config.js', 'vite.app.config.js', 'cloudflare.config.ts', 'scripts/pacchetto.mjs', 'scripts/controller-pwa.mjs', 'scripts/controller-sw.js'];
export function fingerprint(root) {
  const hash = createHash('sha256'), add = (name, data) => hash.update(`${name}\0${createHash('sha256').update(data).digest('hex')}\n`);
  for (const part of PARTS) {
    const full = path.join(root, part); if (!existsSync(full)) continue;
    const names = statSync(full).isFile() ? [''] : readdirSync(full, { recursive: true }).filter((n) => statSync(path.join(full, n)).isFile());
    for (const n of names.map((n) => n.split(path.sep).join('/')).sort()) if (!`/${part}/${n}`.includes('/.') && !`${part}/${n}`.startsWith('public/aggiornamento/')) add(`${part}/${n}`, readFileSync(path.join(full, n)));
  }
  const json = (n) => JSON.parse(readFileSync(path.join(root, n), 'utf8')), { packages } = json('package-lock.json'), { version, ...top } = packages[''];
  add('dipendenze', JSON.stringify({ ...packages, '': top })); add('app', String(SHELL)); return hash.digest('hex').slice(0, 16);
}
/**
 * Che numero dare: quello scritto nel progetto se è già più alto di quello online, altrimenti l'ultima cifra di quello online più uno.
 * null = il gioco non è cambiato e nessuno ha chiesto un numero nuovo.
 */
export function nextVersion(here, online, print) {
  if (newer(here, online.version)) return here; if (online.fonte === print) return null;
  const [a, b, c] = online.version.split('.').map(Number); return `${a}.${b}.${c + 1}`;
}
