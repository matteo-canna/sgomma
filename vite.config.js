import { controllerPwa } from './scripts/controller-pwa.mjs';
import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';
import './scripts/lontani.mjs';
import pkg from './package.json' with { type: 'json' };

// Web app + ponte online (Cloudflare).
export default defineConfig({
  define: { 'import.meta.env.VITE_VERSIONE': JSON.stringify(pkg.version) },
  plugins: [cloudflare(), controllerPwa()],
  server: { watch: { ignored: ['**/app-web/**', '**/release/**', '**/test/**'] } },
  environments: {
    client: { build: { rollupOptions: { input: { index: 'index.html', pad: 'pad.html' } } } },
  },
});
