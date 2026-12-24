import { fileURLToPath } from 'node:url';
import { BrowserWindow, Menu, app, dialog, powerSaveBlocker, shell } from 'electron';
import { startServer } from '../server/local.js';

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force_high_performance_gpu');
// Senza questo il Mac nasconde il suo indirizzo locale e il canale diretto spesso non si apre.
app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns');

let win, server;
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { win?.restore(); win?.focus(); });

async function openWindow() {
  const home = `http://localhost:${server.port}/`;
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 960, minHeight: 620, backgroundColor: '#1b1e26', title: 'Sgomma',
    webPreferences: { backgroundThrottling: false },
  });
  // Nella finestra gira solo il gioco: tutto il resto si apre nel browser.
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(home)) e.preventDefault(); });
  win.on('closed', () => { win = null; });
  await win.loadURL(`${home}?app=1`);
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' },
    { label: 'Partita', submenu: [{ label: 'Nuova partita', accelerator: 'Cmd+R', click: () => win?.reload() }, { role: 'togglefullscreen', label: 'Schermo intero' }, { role: 'close', label: 'Chiudi' }] },
  ]));
  try {
    server = await startServer({ root: fileURLToPath(new URL('../app-web', import.meta.url)) });
    powerSaveBlocker.start('prevent-display-sleep');
    await openWindow();
  } catch (e) {
    dialog.showErrorBox('Sgomma non riesce ad avviarsi', e.message);
    app.quit();
  }
  app.on('activate', () => { if (!win) openWindow(); });
});
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => server?.close());
