import { readQr } from './stanza.js';

export function installazione() {
  if (location.protocol !== 'https:' && !['localhost','127.0.0.1'].includes(location.hostname)) return;
  const note = document.createElement('aside');
  note.id='appPad';
  document.body.append(note);
  const last = readQr(localStorageSafe(),location.host);
  function localStorageSafe() { try { return localStorage.getItem('ff.mac') || ''; } catch { return ''; } }
  function button(label, fn) {
    const b=document.createElement('button'); b.textContent=label; b.onclick=fn; note.append(b); return b;
  }
  if (last?.go) button('Ultimo Mac · '+new URL(last.go).host,()=>location.assign(last.go));
  if (!matchMedia('(display-mode: standalone)').matches && !navigator.standalone) {
    let prompt;
    addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); prompt=e; });
    const install=button('Installa',async()=>{
      if (prompt) { await prompt.prompt(); prompt=null; }
      else alert('iPhone o iPad: in Safari tocca Condividi → Aggiungi alla schermata Home → Aggiungi. Attiva Apri come app web se presente.\nAndroid: nel menu di Chrome scegli Installa app o Aggiungi a schermata Home.');
    });
    addEventListener('appinstalled',()=>install.remove());
  }
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  navigator.serviceWorker.register('/controller-sw.js',{scope:'/pad',updateViaCache:'none'}).then(reg=>{
    let notice;
    const ready=()=>{
      if (!notice && reg.waiting && navigator.serviceWorker.controller)
        notice=button('Aggiornamento pronto',()=>alert('A fine partita chiudi tutte le finestre del controller, poi riaprilo per usare la nuova versione.'));
    };
    ready();
    reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',ready));
    addEventListener('online',()=>reg.update().catch(()=>{}));
  }).catch(()=>{note.title='Cache offline non disponibile';});
}
