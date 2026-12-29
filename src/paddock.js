import { TROFEI } from './game/direzione.js';
import { mapsOf, planetById, traits } from './game/pianeti.js';
import { drawing } from './tracciati.js';
import dati from './contenuti/settori-formula.json' with {type:'json'};
import './paddock.css';

const panorami = import.meta.glob('./panorami/*.webp',{eager:true,query:'?url',import:'default'});

export function pannello(titolo, corpo, chiudi) {
  const box = document.createElement('dialog');
  box.className='paddock'; box.setAttribute('aria-label',titolo);
  box.innerHTML='<div class="pTop"><strong></strong><button type="button" aria-label="Chiudi">×</button></div>'+corpo;
  box.querySelector('strong').textContent=titolo;
  box.querySelector('button').onclick=()=>box.close();
  box.addEventListener('keydown',e=>e.stopPropagation());
  box.onclose=()=>{ chiudi?.(); box.remove(); };
  document.body.append(box); box.showModal();
  return box;
}

export const titoloSerie = gp => TROFEI.find(t=>t.id===gp?.serie)?.nome ?? (gp?.serie==='preferite' ? 'Preferite' : 'Piste e coppe');

export function guida({inizio, record, scegli, preferite, stella}) {
  const maps = mapsOf(planetById('formula'));
  const box=pannello('Piste e coppe', `
    <div class="pGiro">
      <button aria-label="Precedente">‹</button><select aria-label="Circuito"></select><button aria-label="Successiva">›</button>
    </div>
    <div class="pPan"><div></div><aside></aside><button aria-label="Preferita"></button></div>
    <div class="pDati"><div><small>Pista</small><b></b></div><div><small>Punta simulata</small><b></b></div><div><small>Record locale</small><b></b></div></div>
    <p class="pNota"></p>
    <div class="pSerie"></div>`);
  const el=s=>box.querySelector(s), sel=el('select'), fav=el('.pPan button'), coppe=el('.pSerie');
  let i=Math.max(0,maps.findIndex(m=>m.id===inizio));
  for (const [j,m] of maps.entries()) sel.add(new Option(m.name,String(j)));
  const aggiorna=()=>{
    fav.setAttribute('aria-pressed',preferite.includes(maps[i].id));
    fav.textContent=preferite.includes(maps[i].id)?'★':'☆';
    if (scegli) { coppe.lastChild.disabled=!preferite.length; coppe.lastChild.lastChild.textContent=preferite.length+' piste'; }
  };
  if (scegli) for (const t of [...TROFEI,{id:'preferite',nome:'Preferite',piste:[]}]) {
    const b=document.createElement('button');
    b.innerHTML='<b>'+t.nome+'</b><small>'+(t.sosta?'8 giri · Sosta obbligatoria':t.piste.map(id=>maps.find(m=>m.id===id).name).join(' · '))+'</small>';
    b.onclick=()=>{scegli(t.id==='preferite' ? preferite : t.id);box.close();}; coppe.append(b);
  }
  fav.onclick=()=>{
    const k=maps[i].id, add=!preferite.includes(k);
    preferite=add ? [...preferite,k] : preferite.filter(id=>id!==k); stella(k,add,preferite); aggiorna();
  };
  function mostra(index) {
    i=(index+maps.length)%maps.length;
    const m=maps[i], {attacco,km}=dati[m.id]; sel.value=String(i);
    const pan=el('.pPan div'); pan.style.backgroundImage='url("'+panorami['./panorami/'+m.id+'.webp']+'")';
    pan.getAnimations().forEach(a=>{a.cancel();a.play();});
    el('aside').innerHTML=drawing(m.id,true);
    const linea=el('path'), L=linea.getTotalLength();
    for (const n of attacco) {
      const {x,y}=linea.getPointAtLength(L*n/100), dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
      dot.setAttribute('r',5); dot.setAttribute('cx',x); dot.setAttribute('cy',y); linea.parentElement.append(dot);
    }
    const items=box.querySelectorAll('.pDati b');
    items[0].textContent=traits(m).slice(0,2).join(' · ');
    items[1].textContent=km+' km/h'; items[2].textContent=record?.[m.id] || 'Da battere';
    el('.pNota').textContent='I punti gialli indicano dove provare il sorpasso in frenata.';
    aggiorna();
  }
  el('.pGiro button').onclick=()=>mostra(i-1); el('.pGiro button:last-child').onclick=()=>mostra(i+1);
  sel.onchange=()=>mostra(Number(sel.value)); mostra(i);
}
