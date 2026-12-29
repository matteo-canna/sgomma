// Il certificato della porta sicura, fatto su questo Mac con l'openssl di sistema. Serve solo all'inclinazione quando si gioca senza internet:
// i telefoni la concedono soltanto alle pagine https. Se non riesce, si gioca lo stesso sterzando col dito.
import { execFile } from 'node:child_process';
import { X509Certificate } from 'node:crypto';
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile), DAYS = 397, WEEK = 7 * 864e5;
const CONF = '[req]\ndistinguished_name=dn\nx509_extensions=v3\nprompt=no\n[dn]\nCN=Formula Folle\n[v3]\nsubjectAltName=DNS:formula-folle.local\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n';

/** { key, cert }, o null. Resta lo stesso finché non scade: chi l'ha già accettato non deve rifarlo. */
export async function certificate(dir, { openssl = '/usr/bin/openssl', now = Date.now() } = {}) {
  const key = join(dir, 'chiave.pem'), cert = join(dir, 'certificato.pem'), read = async () => ({ key: await readFile(key, 'utf8'), cert: await readFile(cert, 'utf8') });
  try { const had = await read(); if (Date.parse(new X509Certificate(had.cert).validTo) - now > WEEK) return had; } catch { /* si fa adesso */ }
  try {
    await mkdir(dir, { recursive: true, mode: 0o700 }); const conf = join(dir, 'openssl.cnf'); await writeFile(conf, CONF); await writeFile(key, '', { mode: 0o600 });
    await run(openssl, ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-sha256', '-days', String(DAYS), '-config', conf, '-keyout', key, '-out', cert], { timeout: 15000 });
    await chmod(key, 0o600); return await read();
  } catch (e) { console.log(`porta sicura non disponibile: ${e.message}`); return null; }
}
