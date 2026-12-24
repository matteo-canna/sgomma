import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';

// Web app + ponte online (Cloudflare).
export default defineConfig({
  plugins: [cloudflare()],
  server: { watch: { ignored: ['**/app-web/**', '**/release/**', '**/test/**'] } },
  environments: {
    client: { build: { rollupOptions: { input: { index: 'index.html', pad: 'pad.html' } } } },
  },
});
