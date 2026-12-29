import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BrowserWindow, Menu, app, dialog, powerSaveBlocker, shell } from 'electron';
import { startServer } from '../server/local.js';
import { certificate } from './certificato.js';
import { installed, reject, update } from './aggiorna.js';

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force_high_performance_gpu');
// Senza questo il Mac nasconde il suo indirizzo locale e il canale diretto spesso non si apre.
app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns');

// Solo in sviluppo: un sito finto e una cartella a parte per provare gli aggiornamenti.
const dev = app.isPackaged ? {} : process.env;
// L'app si chiamava Sgomma: la cartella dei dati resta quella, o profili, campionato e album sparirebbero.
app.setPath('userData', dev.SGOMMA_DATI ?? join(app.getPath('appData'), 'Sgomma'));
const SITE = dev.SGOMMA_SITO ?? 'https://sgomma.matteo-parkfinder.workers.dev';
const BUNDLED = fileURLToPath(new URL('../app-web', import.meta.url)), STORE = join(app.getPath('userData'), 'giochi');
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

let win, server, home = null, leaving = false, secure = null;
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { win?.restore(); win?.focus(); });

function openWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 960, minHeight: 620, backgroundColor: '#07090e', title: 'Formula Folle',
    webPreferences: { backgroundThrottling: false },
  });
  // Nella finestra gira solo il gioco: tutto il resto si apre nel browser.
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!home || !url.startsWith(home)) e.preventDefault(); });
  win.on('closed', () => { win = null; });
}

/** Scrive sulla schermata di caricamento; `part` da 0 a 1, o niente se non si sa quanto manca. */
const show = (text, part, version) => win?.webContents.executeJavaScript(`{
  const $ = (id) => document.getElementById(id), text = ${JSON.stringify(text)}, part = ${JSON.stringify(part ?? null)}, version = ${JSON.stringify(version ?? null)};
  if (text) $('testo').textContent = text;
  if (version) $('versione').textContent = 'Versione ' + version;
  $('avvio').classList.toggle('attesa', part === null);
  $('quanto').textContent = part === null ? '' : Math.round(part * 100) + '%';
  $('barra').style.transform = part === null ? '' : 'translateX(' + (part * 100 - 100) + '%)';
}`).catch(() => {});

/** Avvia il gioco da una cartella; falso se la pagina non parte. */
async function play(root) {
  server?.close(); server = await startServer({ root, profiles: join(app.getPath('userData'), 'profili.json'), secure: await (secure ??= certificate(join(app.getPath('userData'), 'porta-sicura'))) }); home = `http://localhost:${server.port}/`;
  try {
    await win.loadURL(`${home}?app=1`);
    return await win.webContents.executeJavaScript("document.documentElement.dataset.pronto === '1'");
  } catch { return false; }
}

/** Schermata di caricamento, controllo della versione, eventuale aggiornamento, poi il gioco. */
async function boot() {
  await win.loadFile(fileURLToPath(new URL('./avvio.html', import.meta.url)));
  let game = await installed(BUNDLED, STORE);
  await show('Controllo se c\'è una versione nuova…', null, game.version);
  const calm = wait(1200); // il tempo di leggere la versione, senza lampi
  const r = await update({ site: SITE, current: game.version, store: STORE, tell: (step, part) => {
    if (step === 'scarico') show('Scarico l\'aggiornamento…', part);
    if (step === 'installo') show('Installo l\'aggiornamento…', 1);
  } });
  if (r.state === 'aggiornato') {
    game = await installed(BUNDLED, STORE);
    await show(`Aggiornato! Riavvio il gioco…`, 1, game.version); await wait(900);
  } else {
    await show({ uguale: 'Hai l\'ultima versione. Si parte!', 'senza-rete': 'Nessun collegamento: si parte lo stesso.', errore: 'Aggiornamento rimandato: si parte lo stesso.', 'app-nuova': `Per la ${r.version} serve l'app nuova: scaricala appena puoi.` }[r.state], 1);
    if (r.state === 'app-nuova') await wait(3000);
  }
  if (r.error) console.log(`aggiornamento: ${r.state}, ${r.error}`);
  await calm;
  if (!win) return;
  // Se una versione scaricata non si apre, si torna all'ultima buona (alla peggio quella dentro l'app).
  // Se invece si sta chiudendo l'app, la pagina interrotta non è una versione difettosa.
  while (!(await play(game.root)) && game.downloaded && win && !win.isDestroyed() && !leaving) { await reject(STORE, game.version); game = await installed(BUNDLED, STORE); }
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' },
    { label: 'Partita', submenu: [{ label: 'Nuova partita', accelerator: 'Cmd+R', click: () => { if (home) win?.reload(); } }, { role: 'togglefullscreen', label: 'Schermo intero' }, { role: 'close', label: 'Chiudi' }] },
  ]));
  try {
    powerSaveBlocker.start('prevent-display-sleep');
    openWindow(); await boot();
  } catch (e) {
    if (!win) return; // finestra chiusa durante il caricamento
    dialog.showErrorBox('Formula Folle non riesce ad avviarsi', e.message);
    app.quit();
  }
});
app.on('before-quit', () => { leaving = true; });
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => server?.close());
