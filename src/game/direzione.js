// La direzione gara vive sull'host. Il telefono riceve solo indicazioni e tempi.

export const TROFEI = [
  { id: 'europa', nome: 'Coppa Europa', piste: ['monza','spa','silverstone','barcellona'] },
  { id: 'notte', nome: 'Notti in pista', piste: ['singapore','lasvegas','lusail'] },
  { id: 'strade', nome: 'Circuiti cittadini', piste: ['monaco','baku','miami','madrid'] },
  { id: 'endurance', nome: 'Endurance', piste: ['suzuka','spa','silverstone'], sosta: true }
];

// I pericoli locali seguono la distanza sul giro, anche a cavallo del traguardo.
export function incidente(r,k,forza) {
  if (!r.pro || r.quali || k.done !== null || forza < .72 || r.time < 3 || k.box || r.time < k.ultimoUrto + 2) return;
  k.ultimoUrto = r.time;
  k.danno = Math.min(3,(k.danno || 0)+1);
  r.rottami = {x:k.x,z:k.z,d:k.dist,da:r.time};
  if (r.sicura || r.time < r.riposo) return;
  const coinvolti = r.karts.filter(o=>r.time-o.ultimoUrto < 2).length;
  if (coinvolti >= 3) {
    r.rossa = 5;
    r.riposo = r.time+20;
    r.bandiera = null;
    return;
  }
  const tipo = coinvolti===2 ? 'vsc' : forza>=.95 ? 'doppia' : 'gialla';
  if (r.bandiera?.tipo==='vsc') return;
  r.bandiera = {tipo,d:k.dist,fino:r.time+(tipo==='vsc'?10:6)};
}

function zona(r,k) {
  const b=r.bandiera;
  if (!b || k.box || k.done!==null) return false;
  const L=r.track.length;
  return b.tipo==='vsc' || ((b.d-k.dist+45)%L+L)%L < 225;
}

export function controllo(r) {
  if (r.sicura) r.bandiera=null;
  if (r.erasicura && !r.sicura) r.verde=r.time+3;
  r.erasicura=!!r.sicura;
  if (r.time>=r.bandiera?.fino) { r.bandiera=null; r.verde=r.time+3; }
  if (r.wet>.35 && !r.viscida) r.strisce=r.time+6;
  r.viscida=r.wet>.35;
  for (const k of r.karts) {
    if (k.tagli>=2 && k.avvertito!==k.tagli) { k.avvertito=k.tagli; k.avvisoTagli=r.time+3; }
    if (!k.tagli) k.avvertito=0;
    if (k.danno>=2 && k.riparaEntro==null) k.riparaEntro=k.dist+r.track.length*1.1;
    if (!k.danno) k.riparaEntro=null;
    if (k.done===null && !k.box && k.riparaEntro!=null && k.dist>k.riparaEntro) {
      k.squalificato=true; k.done=r.time; k.auto=true;
    }
    const attiva=zona(r,k);
    if (!attiva && k.limite!=null) k.verde=r.time+2;
    k.limite=attiva ? ({gialla:39,doppia:24,vsc:29})[r.bandiera.tipo] : null;
    if (!attiva) { k.vietati=null; continue; }
    // Confronta solo vetture già presenti nella stessa zona al momento dell'ingresso.
    if (k.zona!==r.bandiera || !k.vietati) {
      k.zona=r.bandiera;
      k.vietati=r.karts.filter(o=>zona(r,o) && o.dist>k.dist && o.v>12).map(o=>o.slot);
    }
    k.vietati=k.vietati.filter(slot=>{
      const o=r.karts[slot];
      if (!zona(r,o) || o.v<12) return false;
      if (k.dist<=o.dist+3) return true;
      k.pen+=5; k.richiamo=r.time+4;
      r.events.push({type:'penalita',slot:k.slot,sec:5});
      return false;
    });
  }
}

export function segnale(r,k) {
  if (!r.pure || r.moto || r.quali) return null;
  if (k.squalificato) return ['nera','Squalifica · riparazione ignorata'];
  if (k.done!==null) return ['scacchi','Traguardo · '+k.place+'º'];
  if (r.rossa>0) return ['rossa','Gara sospesa · '+Math.ceil(r.rossa)+' s'];
  if (r.sicura) return ['doppia','SC · Mantieni la fila'];
  if (r.pro) {
    if (r.time<1.8 && !k.scatto && !k.auto) return ['',r.time<0?'Boost allo spegnimento':'Premi Boost per partire!'];
    if (r.time<k.richiamo) return ['richiamo','Sorpasso vietato · +5 s'];
    if (zona(r,k)) {
      const tipo=r.bandiera.tipo;
      return [tipo,({vsc:'VSC',doppia:'Pericolo',gialla:'Rallenta'})[tipo]+' · Non sorpassare'];
    }
    if (!k.box && k.danno>=2) return ['guasto','Ala danneggiata · Box obbligatorio'];
    if (r.time<(r.verde??-10) || r.time<(k.verde??-10)) return ['verde','Pista libera'];
    if (r.time<r.strisce) return ['strisce','Asfalto scivoloso'];
    if (r.time<k.avvisoTagli) return ['richiamo','Attenzione ai limiti della pista'];
    if (!k.box && r.time>4) {
      const L=r.track.length;
      for (const o of r.karts) {
        if (o===k || o.done!==null || o.box) continue;
        const d=((o.dist-k.dist)%L+L)%L;
        if (o.dist>k.dist && d>L-55 && o.v>k.v) return ['blu','Doppiaggio · Lascia strada'];
        if (d>0 && d<70 && o.v<12 && k.v>18) return ['bianca','Vettura lenta davanti'];
      }
    }
  }
  if (r.obbligo && !k.soste && k.lap>=r.laps-1 && !k.box) return ['','Sosta obbligatoria · +20 s se salti'];
  return null;
}
