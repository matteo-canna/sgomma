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
  if (last?.go) button('Torna all\'ultimo Mac',()=>location.assign(last.go));
  /** Come si mette il controller sulla schermata Home, quando il browser non lo sa fare da solo. */
  function comeSiFa() {
    const box=document.createElement('dialog'); box.id='comeInstalla'; box.setAttribute('aria-labelledby','comeTitolo');
    box.innerHTML='<h2 id="comeTitolo">Metti il controller sulla schermata Home</h2><p><b>iPhone e iPad:</b> in Safari tocca Condividi, poi «Aggiungi alla schermata Home».</p><p><b>Android:</b> apri il menu di Chrome e scegli «Installa app».</p><form method="dialog"><button class="go">Ho capito</button></form>';
    document.body.append(box); box.onclose=()=>box.remove(); box.showModal();
  }
  if (!matchMedia('(display-mode: standalone)').matches && !navigator.standalone) {
    let prompt;
    addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); prompt=e; });
    const install=button('Installa l\'app',async()=>{
      if (prompt) { await prompt.prompt(); prompt=null; }
      else comeSiFa();
    });
    addEventListener('appinstalled',()=>install.remove());
  }
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  navigator.serviceWorker.register('/controller-sw.js',{scope:'/pad',updateViaCache:'none'}).then(reg=>{
    addEventListener('online',()=>reg.update().catch(()=>{})); // la pagina è già quella nuova (vedi controller-sw.js): qui si rinnova solo la copia per quando internet non c'è
  }).catch(()=>{note.title='Cache offline non disponibile';});
}
