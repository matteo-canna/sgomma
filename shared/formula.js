// Eventi privati di un profilo. La stessa gara ritrasmessa dal Mac conta una volta sola.
export function carriera() {
  return { gare:0, podi:0, vittorie:0, veloci:0, pulite:0, contratti:0, recenti:[], preferite:[], contratto:null, config:null };
}
const codice = s => typeof s === 'string' && /^[a-z0-9_-]{1,28}$/i.test(s);
export function configurazione(o, c) {
  const ok = (k,ids) => ids.includes(o?.[k]) ? o[k] : ids[0];
  const livrea = ok('livrea',['classica','notte','oro']);
  return {
    numero: Number.isInteger(o?.numero) && o.numero>0 && o.numero<=99 ? o.numero : 1,
    assetto: ok('assetto',['neutro','carico','scarico']),
    casco: ok('casco',['pilota','casco','bianco','nero']),
    stemma: ok('stemma',['nessuno','stella','saetta','scacchi','fiamma']),
    livrea: c && ((livrea==='notte' && !c.gare) || (livrea==='oro' && !c.contratti)) ? 'classica' : livrea
  };
}
export function aggiorna(c,e) {
  if (e?.tipo==='box') return {...c,config:configurazione(e.config,c)};
  if (e?.tipo==='preferita' && codice(e.id)) {
    const lista = c.preferite.filter(id=>id!==e.id);
    return {...c,preferite:e.si===true ? [...lista,e.id].slice(-30) : lista};
  }
  if (e?.tipo==='firma' && codice(e.team) && !c.contratto) return {...c,contratto:{team:e.team,gare:0,podi:0}};
  if (e?.tipo!=='gara' || !codice(e.id) || c.recenti.includes(e.id) || !Number.isInteger(e.pos) || e.pos<1 || e.pos>24) return c;
  const podio = Number(e.pos<=3);
  const next = {...c, gare:c.gare+1, recenti:[e.id,...c.recenti].slice(0,32),
    vittorie:c.vittorie+Number(e.pos===1), podi:c.podi+podio,
    veloci:c.veloci+Number(e.veloce===true), pulite:c.pulite+Number(e.pulita===true)};
  const t = c.contratto;
  if (t && e.team===t.team) {
    const progress = {...t,gare:t.gare+1,podi:t.podi+podio};
    if (progress.gare===3) {
      next.contratto = null;
      if (progress.podi) next.contratti++;
    } else next.contratto = progress;
  }
  return next;
}
export function equipaggia(colore, cfg, hat = null) {
  if (!cfg) return {color:colore,hat};
  return {color:colore, formula:cfg, hat:cfg.casco==='pilota' ? hat : 'casco'};
}
