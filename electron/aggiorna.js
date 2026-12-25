// Aggiornamento automatico: si scarica solo il gioco (le pagine), non l'app intera.
// Il pacchetto non contiene codice con accesso al Mac: gira nella finestra come una pagina web.
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { gunzipSync } from 'node:zlib';

/** Cresce solo quando il gioco richiede un'app nuova da installare a mano. */
export const SHELL = 1;
const VERSION = /^\d+\.\d+\.\d+$/, MAX = 40e6;
const FILE = /^(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.(?:html|js|css|json|svg|png|jpg|webp|woff2?|webmanifest)$/;

export function newer(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}
const versionIn = async (dir) => {
  try { const { version } = JSON.parse(await readFile(join(dir, 'versione.json'), 'utf8')); return VERSION.test(version) ? version : null; } catch { return null; }
};

/** Il gioco più recente già sul Mac: quello dentro l'app o uno scaricato. */
export async function installed(bundled, store) {
  let best = { root: bundled, version: (await versionIn(bundled)) ?? '0.0.0', downloaded: false };
  for (const name of await readdir(store).catch(() => [])) {
    const root = join(store, name);
    if (VERSION.test(name) && (await versionIn(root)) === name && newer(name, best.version)) best = { root, version: name, downloaded: true };
  }
  return best;
}

const badList = async (store) => { try { return JSON.parse(await readFile(join(store, 'difettose.json'), 'utf8')); } catch { return []; } };
/** Una versione che non si apre non va riprovata: si torna alla precedente. */
export async function reject(store, version) {
  await mkdir(store, { recursive: true });
  await writeFile(join(store, 'difettose.json'), JSON.stringify([...new Set([...(await badList(store)), version])]));
  await rm(join(store, version), { recursive: true, force: true });
}

/**
 * Confronta con il sito e, se c'è di meglio, scarica e installa.
 * `tell(fase, valore)`: 'controllo' | 'scarico' (0-1) | 'installo'.
 * Restituisce { state: 'uguale' | 'aggiornato' | 'app-nuova' | 'senza-rete' | 'errore', ... }; non lancia mai.
 */
export async function update({ site, current, store, tell = () => {}, checkMs = 4000, stallMs = 15000, shell = SHELL }) {
  let info;
  tell('controllo');
  try {
    const r = await fetch(`${site}/aggiornamento/versione.json?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(checkMs) });
    if (!r.ok) throw new Error(`risposta ${r.status}`);
    info = await r.json();
    if (!VERSION.test(info.version) || !/^[\w.-]+\.pacchetto$/.test(info.file) || !/^[0-9a-f]{64}$/.test(info.sha256)) throw new Error('descrizione non valida');
  } catch (e) { return { state: 'senza-rete', error: e.message }; }
  if (!newer(info.version, current) || (await badList(store)).includes(info.version)) return { state: 'uguale', version: info.version };
  if (info.shell > shell) return { state: 'app-nuova', version: info.version };

  const temp = join(store, `.in-arrivo-${process.pid}`), abort = new AbortController();
  let timer; const alive = () => { clearTimeout(timer); timer = setTimeout(() => abort.abort(new Error('rete troppo lenta')), stallMs); };
  try {
    alive(); tell('scarico', 0);
    const r = await fetch(`${site}/aggiornamento/${info.file}`, { signal: abort.signal });
    if (!r.ok) throw new Error(`risposta ${r.status}`);
    const parts = []; let got = 0;
    for await (const part of r.body) {
      alive(); parts.push(part); got += part.length;
      if (got > MAX) throw new Error('pacchetto troppo grande');
      tell('scarico', Math.min(1, got / (info.size || got)));
    }
    clearTimeout(timer); tell('installo');
    const data = Buffer.concat(parts);
    if (createHash('sha256').update(data).digest('hex') !== info.sha256) throw new Error('file rovinato');
    const files = JSON.parse(gunzipSync(data, { maxOutputLength: MAX * 3 }).toString('utf8'));
    for (const name of Object.keys(files)) if (!FILE.test(name)) throw new Error(`file inatteso: ${name}`);
    // Prima tutto in una cartella provvisoria: se si spegne il Mac a metà, la versione vecchia resta intatta.
    await rm(temp, { recursive: true, force: true });
    for (const [name, body] of Object.entries(files)) { const path = join(temp, name); await mkdir(dirname(path), { recursive: true }); await writeFile(path, Buffer.from(body, 'base64')); }
    if ((await versionIn(temp)) !== info.version || !files['index.html']) throw new Error('pacchetto incompleto');
    const root = join(store, info.version);
    await rm(root, { recursive: true, force: true }); await rename(temp, root);
    // Resta anche la versione usata finora: serve se la nuova non si apre.
    for (const name of await readdir(store)) if (VERSION.test(name) && name !== info.version && name !== current) await rm(join(store, name), { recursive: true, force: true });
    return { state: 'aggiornato', version: info.version, root };
  } catch (e) {
    await rm(temp, { recursive: true, force: true }).catch(() => {});
    return { state: 'errore', version: info.version, error: e.message };
  } finally { clearTimeout(timer); }
}
