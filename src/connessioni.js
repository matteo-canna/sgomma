import './connessioni.css';

// Le misure viaggiano nei ping già previsti dal controller.
export function aggiornaRete(p, d) {
  if (!Number.isFinite(d.ms) || !Number.isFinite(d.jitter)) return;
  const now=Date.now();
  const hist=p.campioni??=[];
  if (!hist.length || now-hist.at(-1).at>=750) hist.push({at:now,ms:Math.min(9999,Math.max(0,d.ms))});
  while(hist.length && now-hist[0].at>60000) hist.shift();
  if (Number.isFinite(d.tot) && d.tot>0 && Number.isFinite(d.persi)) {
    p.perdita=Math.min(100,Math.max(0,d.persi/d.tot*100));
    p.picco=Math.max(0,Math.min(10000,d.picco||0));
  }
  if(Number.isFinite(d.telefono)) p.telefono=Math.min(500,Math.max(0,d.telefono));
  p.udp=d.udp===true;
  p.rete = {
    ms: Math.max(0, Math.min(9999, Math.round(d.ms))),
    jitter: Math.max(0, Math.min(9999, Math.round(d.jitter))),
    diretta: d.diretta === true, at: Date.now()
  };
}

/** Lo stato di un telefono in una parola. `now` = adesso. */
export function statoRete(p, now = Date.now()) {
  if (!p.on) return 'Scollegato'; if (p.cover) return 'Guida il computer'; const r = p.rete; if (!r || now - r.at >= 9500) return 'In attesa';
  return r.ms > 110 || r.jitter > 30 ? 'Instabile' : r.ms < 45 && r.jitter < 12 ? 'Ottima' : 'Buona';
}

/** `locale()` = si gioca sulla rete del Mac; `app` = siamo nell'app Mac, dove Locale e Online si possono scegliere. */
export function connessioni(players, locale, app, prova) {
  const box = document.createElement('dialog');
  box.id = 'connessioni';
  box.setAttribute('aria-labelledby','titoloRete');
  box.innerHTML = `<form method="dialog"><button class="chip">Chiudi</button></form>
    <h2 id="titoloRete">Controller collegati</h2>
    <select id="schedeLan" hidden aria-label="Interfaccia per il QR della partita"></select>
    <div class="invito"><div></div><p></p></div>
    <div class="pilotiRete testa"><div><span>Pilota</span><span>Ritardo</span><span>Varia di</span><span>Strada</span><span>Rete</span></div></div>
    <div class="pilotiRete righe"></div><p class="consiglio"></p>
    <div class="comandi"><button type="button" class="chip" id="provaRete">Prova la connessione</button>
    <label><input id="proteggiRientro" type="checkbox"><span>Chi rientra in gara non può essere urtato per un secondo</span></label></div>
    <details><summary>Installa sul telefono</summary>
      <div class="invito"><div id="qrInstalla"></div><p><strong id="urlInstalla"></strong><br>iPhone · Safari → Condividi → Aggiungi alla schermata Home → Aggiungi.<br>Android · Chrome → Menu → Installa app.<br>Per la gara locale usa il QR in alto. Chiudi tutte le finestre del controller per attivare gli aggiornamenti scaricati.</p></div>
    </details>
    <details><summary>Gamepad USB o Bluetooth</summary><p>Abbina il pad al computer e premi A o Croce. Frecce per il pianeta, Start per confermare. Stick sinistro per sterzare, R2 per accelerare, L2 per frenare o derapare, X su Xbox o Quadrato su PlayStation per oggetto e Boost. Comandi per mappatura standard.</p></details>
    <details><summary>Non c’è un Wi-Fi? Lo crea il Mac</summary>
    <ol><li>Collega al Mac, col cavo, il telefono che fa da hotspot (o un cavo di rete). Apri Impostazioni di Sistema, Generali, Condivisione, Condivisione Internet.</li>
    <li>Condividi da quel collegamento verso Wi-Fi, scegli nome e password nelle opzioni Wi-Fi, poi accendila.</li>
    <li>Collega a quel Wi-Fi tutti i telefoni che giocano. Se il Mac non lo permette, va bene anche un router da viaggio, pure senza internet.</li>
    <li>Chiudi e riapri il gioco, scegli Locale e inquadra il QR nuovo.</li></ol></details>`;
  document.body.append(box);
  box.addEventListener('keydown', (e) => e.stopPropagation()); // Invio qui dentro non deve far partire la gara
  const test = box.querySelector('#provaRete');
  test.onclick=()=>{
    test.disabled=true; test.textContent='Misuro…'; prova();
    setTimeout(()=>{test.disabled=false;test.textContent='Prova di nuovo';paint();},3800);
  };
  const rows = box.querySelector('.righe'), testa = box.querySelector('.testa');
  function paint() {
    const active = [...players.values()].filter(p=>p.on || Date.now()-p.left<30000);
    let debole = false;
    rows.replaceChildren(...active.map(p=>{
      const r = p.rete, line = document.createElement('div');
      const stato = statoRete(p), live = ['Ottima', 'Buona', 'Instabile'].includes(stato);
      debole ||= stato === 'Instabile' || p.cover;
      const via = live ? (p.udp ? 'UDP' : r.diretta ? 'Diretta' : locale() ? 'Dal Mac' : 'Da internet') : '—';
      for (const value of [p.name+(p.spettatore?' · Tribuna':''),live?r.ms+' ms':'—',live?'± '+r.jitter+' ms':'—',via,stato]) {
        const cell = document.createElement('span'); cell.textContent=value; line.append(cell);
      }
      if (p.fisico) {
        line.children[3].textContent='Gamepad'; line.children[4].textContent=p.on?'Connesso':'Scollegato';
      } else {
        const panel=document.createElement('section'), graph=document.createElement('canvas');
        graph.width=200;graph.height=40;graph.setAttribute('aria-label','Ping degli ultimi 60 secondi');
        const ctx=graph.getContext('2d'), now=Date.now();
        const samples=(p.campioni??[]).filter(s=>now-s.at<=60000);
        const scale=Math.max(100,...samples.map(s=>s.ms));
        for (const s of samples) {
          ctx.fillStyle=s.ms>110?'#ff8558':'#70ecc6';
          ctx.fillRect(197-(now-s.at)/310,40,3,-Math.max(2,s.ms/scale*40));
        }
        const msg=document.createElement('small');
        const perdita=p.perdita==null?'—':p.perdita.toFixed(1)+'%';
        const problema = now-(window.ultimoBloccoMac||0)<5000 ? 'Mac rallentato' :
          p.pausaTelefono ? 'Telefono rallentato' : stato==='Instabile'?'Verifica rete e distanza dal router':'';
        const comandi = now-p.ultimoInput<600 ? Math.round(p.hz||0) : 0;
        msg.textContent=[problema, p.picco!=null&&'Picco '+p.picco+' ms', p.perdita!=null&&'Messaggi persi '+perdita, comandi&&comandi+' comandi al secondo',
          comandi&&p.latenza!=null&&'Dal dito allo schermo circa '+p.latenza+' ms'+(p.tempi?' (telefono '+p.tempi[0]+', rete '+p.tempi[1]+', gioco '+(p.tempi[2]+p.tempi[3]+p.tempi[4])+')':''),
          p.interruzioni?.length&&'Interrotto alle '+p.interruzioni.join(', ')].filter(Boolean).join(' · ') || 'Ultimo minuto';
        panel.append(graph,msg);line.append(panel);
      }
      line.dataset.stato=stato;
      return line;
    }));
    testa.hidden = !active.length;
    box.querySelector('.consiglio').textContent = active.filter(p=>p.on && !p.fisico && !p.pausaTelefono && statoRete(p)==='Instabile').length>=2 ?
      'Più telefoni instabili. Possibile congestione Wi-Fi. Prova la banda 5 GHz vicino al router o collega il Mac via cavo.' :
      !active.length ? 'Inquadra il QR per collegare il primo telefono.' :
      debole ? 'Qualcuno ha la rete debole: avvicinatelo al Wi-Fi, o collegate il Mac col cavo.' :
      locale() ? 'Un telefono non entra? Controlla che sia sullo stesso Wi-Fi del Mac, non su una rete per ospiti.' : app ? 'Siete nella stessa stanza? Con Locale, dalla schermata iniziale, i comandi arrivano prima.' : 'Siete nella stessa stanza? Con lo stesso Wi-Fi per tutti i comandi arrivano prima.';
    const qr = document.getElementById('qr'), url = qr.dataset.url;
    const frame = box.querySelector('.invito div');
    if (frame.dataset.url!==url) {
      frame.dataset.url=url;
      frame.replaceChildren(...Array.from(qr.children, el=>el.cloneNode(true)));
      const u = url && new URL(url), code = u?.searchParams.get('r') ?? '';
      box.querySelector('.invito p').textContent = u ? `Inquadra col telefono, oppure apri ${u.host} e scrivi ${code.slice(0, 3)} ${code.slice(3)}` : 'Il QR arriva fra un attimo';
    }
  }
  let timer;
  document.getElementById('vediRete').onclick=()=>{
    paint(); box.showModal(); timer=setInterval(paint,1000);
  };
  box.onclose=()=>clearInterval(timer);
}
