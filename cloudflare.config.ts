import { defineConfig, exports } from 'cf/config';
import * as entrypoint from './worker/index.js' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'sgomma',
    compatibilityDate: '2026-11-20',
    entrypoint,
    exports: { Room: exports.durableObject({ storage: 'sqlite' }), Meter: exports.durableObject({ storage: 'sqlite' }), Profiles: exports.durableObject({ storage: 'sqlite' }) },
  },
});
