import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Una cache per build. Solo risorse statiche, mai risposte con profili o PIN.
export function controllerPwa() {
  return {
    name: 'controller-offline', apply: 'build', enforce: 'post',
    generateBundle(_, bundle) {
      if (!bundle['pad.html']) return;
      const assets = Object.keys(bundle).filter(f => f.startsWith('assets/') && /\.(js|css|woff2?|png|webp|svg|jpg)$/.test(f)).map(f=>'/'+f);
      const files = ['/pad','/telefono.webmanifest','/icona-180.png','/icona-64.png','/icona-512.png','/icona-android.png','/avvio/folle.woff2','/avvio/logo.webp','/avvio/pianeta.webp','/avvio/avvio.css',...assets];
      const source = readFileSync(new URL('./controller-sw.js',import.meta.url),'utf8');
      const id = createHash('sha256').update(source+JSON.stringify(files)+bundle['pad.html'].source).digest('hex').slice(0,16);
      this.emitFile({type:'asset',fileName:'controller-sw.js',source:'const files='+JSON.stringify(files)+', cacheName="ff-pad-'+id+'";\n'+source});
    }
  };
}
