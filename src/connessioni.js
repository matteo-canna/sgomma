import './connessioni.css';

// Le misure viaggiano nei ping già previsti dal controller.
export function aggiornaRete(p, d) {
  if (!Number.isFinite(d.ms) || !Number.isFinite(d.jitter)) return;
  p.rete = {
    ms: Math.max(0, Math.min(9999, Math.round(d.ms))),
    jitter: Math.max(0, Math.min(9999, Math.round(d.jitter))),
    diretta: d.diretta === true, at: Date.now()
  };
}

export function connessioni(players, locale) {
  const box = document.createElement('dialog');
  box.id = 'connessioni';
  box.setAttribute('aria-labelledby','titoloRete');
  box.innerHTML = `<form method="dialog"><button class="chip">Chiudi</button></form>
    <h2 id="titoloRete">Stato connessioni</h2>
    <div class="invito"><div></div><p></p></div>
    <p>Ping di andata e ritorno · Variazione tra misure successive</p>
    <div class="pilotiRete"></div><p class="consiglio"></p>
    <details><summary>Gioca senza router · Hotspot Mac</summary>
    <ol><li>Prepara le piste offline prima di partire. Se il Mac ha una sorgente condivisibile, ad esempio Ethernet, apri Impostazioni di Sistema → Generali → Condivisione → Condivisione Internet.</li>
    <li>Scegli la sorgente, condividi tramite Wi-Fi e imposta nome della rete e password nelle opzioni Wi-Fi. Attiva la condivisione.</li>
    <li>Collega i telefoni alla rete creata. Se la condivisione non è disponibile, usa un hotspot di un altro dispositivo o un router da viaggio, anche senza accesso a Internet.</li>
    <li>Prima di collegare i piloti riapri il gioco in Locale e inquadra il nuovo QR. Se il Mac mostra l’indirizzo Ethernet, usa sul telefono l’indirizzo Wi-Fi della rete condivisa con la stessa porta e lo stesso codice.</li></ol></details>`;
  document.body.append(box);
  const rows = box.querySelector('.pilotiRete');
  function paint() {
    const active = [...players.values()].filter(p=>p.on || Date.now()-p.left<30000);
    let debole = false;
    rows.replaceChildren(...active.map(p=>{
      const r = p.rete, line = document.createElement('div');
      const live = p.on && !p.cover && r && Date.now()-r.at < 9500;
      const lenta = live && (r.ms>110 || r.jitter>30);
      const stato = !p.on ? 'Scollegato' : p.cover ? 'Guida automatica' : !live ? 'In attesa' :
        lenta ? 'Instabile' : r.ms<45 && r.jitter<12 ? 'Ottima' : 'Buona';
      debole ||= lenta || p.cover;
      const via = live ? (r.diretta ? 'WebRTC' : locale() ? 'Locale' : 'Online') : '—';
      for (const value of [p.name+(p.spettatore?' · Tribuna':''),live?r.ms+' ms':'—',live?'± '+r.jitter+' ms':'—',via,stato]) {
        const cell = document.createElement('span'); cell.textContent=value; line.append(cell);
      }
      line.dataset.stato=stato;
      return line;
    }));
    box.querySelector('.consiglio').textContent = !active.length ? 'Inquadra il QR per collegare il primo telefono.' :
      debole ? 'Avvicinati al router, preferisci il Wi-Fi a 5 GHz e collega il Mac via cavo se possibile.' :
      locale() ? 'Usa la stessa rete del Mac. Evita le reti ospiti con isolamento dei dispositivi.' : 'Se siete nella stessa stanza, scegli Locale prima della prossima partita.';
    const qr = document.getElementById('qr'), url = qr.dataset.url;
    const frame = box.querySelector('.invito div');
    if (frame.dataset.url!==url) {
      frame.dataset.url=url;
      frame.replaceChildren(...Array.from(qr.children, el=>el.cloneNode(true)));
      box.querySelector('.invito p').textContent=url || 'QR in preparazione';
    }
  }
  let timer;
  document.getElementById('vediRete').onclick=()=>{
    paint(); box.showModal(); timer=setInterval(paint,1000);
  };
  box.onclose=()=>clearInterval(timer);
}
