import { aggiorna, carriera, configurazione, equipaggia } from '../../shared/formula.js';
import { TEAMS } from '../colori.js';
import { makeSpin } from './giostra.js';
import { pannello } from '../paddock.js';

// Una coda per profilo. Se il Mac non ha rete la gara rimane sul telefono fino al prossimo accesso.
export function libretto(store, account) {
  let id, base, c=carriera(), coda=[], busy=false;
  const salva=()=>store('sgomma.formula.'+id,JSON.stringify({base,coda}));
  const ricalcola=()=>{ c=coda.reduce(aggiorna,base); salva(); };
  async function invia() {
    if (busy || !account()?.salvaFormula || !id || !coda.length) return;
    busy=true;
    const owner=id;
    try {
      while (owner===id && coda.length) {
        const prossimo=await account().salvaFormula(id,coda[0]);
        if (owner!==id) break;
        base=prossimo; coda.shift(); ricalcola();
      }
    } catch { /* prossima connessione */ }
    finally { busy=false; if (owner!==id) invia(); }
  }
  window.addEventListener('online',invia);
  return {
    apri(p) {
      id=p.id;
      let saved;
      try { saved=JSON.parse(store('sgomma.formula.'+id)); } catch {}
      base=p.formula ?? saved?.base ?? carriera();
      coda=Array.isArray(saved?.coda) ? saved.coda : [];
      ricalcola(); invia();
    },
    evento(e) {
      const next=aggiorna(c,e);
      if (c===next) return;
      c=next;
      if (!id || !account()?.salvaFormula) base=c;
      else coda.push(e);
      salva(); invia();
    },
    leggi:()=>c
  };
}

let spin, palco;
export function garageGP({libro,team,tone,char,hat,send}) {
  if (!team) return;
  const c=libro.leggi(), cfg=configurazione(c.config,c);
  const lista=(key,label,nomi)=>'<label>'+label+'<select name="'+key+'">'+Object.entries(nomi).map(([v,n])=>'<option value="'+v+'"'+(v===cfg[key]?' selected':'')+(n.startsWith('🔒')?' disabled':'')+'>'+n+'</option>').join('')+'</select></label>';
  const trofei=[[c.gare,'Debutto'],[c.podi,'Podio'],[c.vittorie,'Vittoria'],[c.veloci,'Giro veloce'],[c.pulite,'Gara pulita'],[c.contratti,'Contratto']].filter(([n])=>n);
  const box=pannello(team.nome,`
    <div class="pVista"></div>
    <div class="pFila">
      <label>Numero<input type="number" inputmode="numeric" name="numero" value="${cfg.numero}" min="1" max="99"></label>
      ${lista('casco','Casco',{pilota:'Pilota',casco:'Scuderia',bianco:'Bianco',nero:'Nero'})}
      ${lista('stemma','Adesivo',{nessuno:'Nessuno',stella:'Stella',saetta:'Saetta',scacchi:'Scacchi',fiamma:'Fiamma'})}
    </div>
    <div class="pFila">
      ${lista('livrea','Livrea',{classica:'Scuderia',notte:c.gare?'Notte':'🔒 Notte · 1 gara',oro:c.contratti?'Oro':'🔒 Oro · Contratto'})}
      ${lista('assetto','Assetto',{neutro:'Bilanciato',carico:'Più aderenza',scarico:'Più velocità'})}
    </div>
    <p class="pNota pInfo"></p>
    <button class="pGo">Salva la monoposto</button>
    <h3>Carriera</h3>
    <div class="pDati">${[['Gare',c.gare],['Vittorie',c.vittorie],['Podi',c.podi],['Giri veloci',c.veloci]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')}</div>
    <div class="pPremi">${trofei.map(([,n])=>'★ '+n).join('　') || 'Finisci una gara per sbloccare la livrea Notte.'}</div>
    <p class="pNota">Concludi tre gare con la stessa scuderia e sali sul podio almeno una volta per vincere la livrea Oro.</p>
    <button class="pFirma"></button>`,()=>spin?.awake(false));
  const el=s=>box.querySelector(s), firma=el('.pFirma');
  if (!palco) {
    palco=document.createElement('div'); palco.className='pSpin';
    palco.innerHTML='<canvas aria-label="Monoposto 3D"></canvas><small>Trascina per ruotare</small>';
    spin=makeSpin(palco.firstChild,palco,true);
  }
  el('.pVista').append(palco);
  function paint() {
    const n=el('input'); cfg.numero=Math.max(1,Math.min(99,Math.round(Number(n.value)||1))); n.value=cfg.numero;
    for (const s of box.querySelectorAll('select')) cfg[s.name]=s.value;
    const note = palco.lastChild;
    note.textContent='Carico la monoposto…';
    spin.show(char,equipaggia(tone,{...cfg},hat)).then(()=>{
      note.textContent=spin.ready() ? 'Trascina per ruotare' : 'Anteprima 3D non disponibile';
    });
    spin.awake(true);
    el('.pInfo').textContent={neutro:'Un compromesso fra curve e rettilinei.',carico:'Migliore tenuta in curva, meno velocità di punta.',scarico:'Più veloce sul dritto, meno stabile in curva.'}[cfg.assetto];
    const t=libro.leggi().contratto;
    firma.textContent=t ? (TEAMS.find(o=>o.id===t.team)?.nome ?? 'Contratto')+' · '+t.gare+'/3 gare · '+t.podi+' podi' : 'Firma con '+team.nome;
    firma.disabled=!!t;
  }
  firma.onclick=()=>{libro.evento({tipo:'firma',team:team.id});paint();};
  box.onchange=paint;
  el('.pGo').onclick=()=>{paint(); libro.evento({tipo:'box',config:{...cfg}});send({t:'formula',k:cfg});box.close();};
  paint();
}
