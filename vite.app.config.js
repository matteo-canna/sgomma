import { defineConfig } from 'vite';

// Le stesse pagine, impacchettate per l'app Mac e per il server locale.
// PUBLIC_URL è l'indirizzo del ponte online; vuoto = solo rete locale.
const PUBLIC_URL = process.env.PUBLIC_URL ?? 'https://sgomma.matteo-parkfinder.workers.dev';

export default defineConfig({
  define: { 'import.meta.env.VITE_PUBLIC_URL': JSON.stringify(PUBLIC_URL) },
  build: { outDir: 'app-web', emptyOutDir: true, rollupOptions: { input: { index: 'index.html', pad: 'pad.html' } } },
});
