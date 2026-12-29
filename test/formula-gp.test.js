import {test} from 'node:test';
import assert from 'node:assert/strict';
import {carriera, aggiorna, configurazione} from '../shared/formula.js';
import {DT, makeRace, step} from '../src/game/sim.js';
import {controllo, incidente, segnale, TROFEI} from '../src/game/direzione.js';
import {condizioni, aiBox} from '../src/game/weekend.js';
import {makeReplay} from '../src/game/replay.js';
import {makeTrack} from '../src/game/track.js';
import {trackById} from '../src/game/tracks.js';
import {CHARS} from '../src/game/characters.js';
import {mapsOf,planetById} from '../src/game/pianeti.js';
import dati from '../src/contenuti/settori-formula.json' with {type:'json'};
import {existsSync} from 'node:fs';

const gara = (umano=true) => makeRace(makeTrack(trackById('silverstone')),CHARS.slice(0,2).map((c,i)=>({char:c.id,human:umano && i===0,name:c.name,aid:{gas:true,steer:true}})),{rng:()=>.42});
test('Formula, le coppe e le anteprime corrispondono al calendario',()=>{
  const ids = mapsOf(planetById('formula')).map(m=>m.id);
  for(const coppa of TROFEI) for(const id of coppa.piste) assert.ok(ids.includes(id));
  for (const id of ids) {
    assert.ok(dati[id].attacco.length && dati[id].km>0);
    assert.ok(existsSync(new URL('../src/panorami/'+id+'.webp',import.meta.url)));
  }
});
test('Contratto e ricompense restano associati alla scuderia e alla singola gara',()=>{
  let c=carriera();
  assert.equal(configurazione({numero:999,livrea:'oro'},c).numero,1);
  assert.equal(configurazione({livrea:'oro'},c).livrea,'classica');
  c=aggiorna(c,{tipo:'firma',team:'papaya'});
  for(let i=0;i<4;i++) {
    const e={tipo:'gara',id:'gp'+i,team:i===1?'altro':'papaya',pos:i+1};
    c=aggiorna(c,e); assert.equal(aggiorna(c,e),c);
  }
  assert.equal(c.podi,3); assert.equal(c.vittorie,1); assert.equal(c.contratti,1);
  assert.equal(configurazione({livrea:'oro'},c).livrea,'oro');
  assert.equal(c.contratto,null);
});
test('Pro, partenza con Boost e cambio gomme con un solo tentativo',()=>{
  const r=gara(), k=r.karts[0]; r.pro=true; r.time=.05;
  for(let i=0;i<12;i++) step(r,[]);
  assert.equal(k.v,0); step(r,[{s:0,g:true,e:true}]); assert.ok(k.v>0);
  k.box={fase:"fermo",di:2.4,t:.5,j:1};r.wet=.8;k.danno=1;aiBox(r,k,.8);
  assert.equal(k.gomma.k,'intermedia');assert.equal(k.danno,0);assert.equal(k.soste,1);
});
test('Intermedie e assetti modificano la tenuta in funzione della pista',()=>{
  const r=gara(), k=r.karts[0]; r.wet=r.rain=1;
  k.gomma.k='intermedia'; const bagnato=condizioni(r,k); k.gomma.k='dura';
  assert.ok(bagnato.presa>condizioni(r,k).presa);
  r.wet=0;k.assetto='carico';const carico=condizioni(r,k);
  k.assetto='scarico';const veloce=condizioni(r,k);
  assert.ok(carico.presa>veloce.presa && carico.v<veloce.v);
  r.sky='temporale';k.dist=r.track.length*1.1;
});
test('Pro, neutralizzazione e penalità una volta sola. Nelle gare normali è disattivata',()=>{
  const r=gara(),[a,b]=r.karts;r.time=12;a.v=b.v=36;
  incidente(r,a,1);assert.ok(!r.bandiera);
  r.pro=true;incidente(r,a,1);assert.equal(segnale(r,a)[0],"doppia");
  controllo(r);assert.equal(a.limite,24);
  b.dist=a.dist+5;controllo(r);controllo(r);assert.equal(b.pen,5);
  r.time+=15;controllo(r);assert.equal(segnale(r,a)[0],"verde");
  r.time+=40;incidente(r,b,.78);assert.equal(segnale(r,b)[0],"gialla");
});
test('Endurance, saltare la sosta costa 20 secondi soltanto a chi non è entrato',()=>{
  const r=gara(false);r.obbligo=true;r.laps=1;r.karts[1].soste=1;
  for(let i=0;i<10000 && !r.karts.every(k=>k.done);i++) step(r,[]);
  assert.ok(r.karts.every(k=>k.done));assert.deepEqual(r.karts.map(k=>k.pen),[20,0]);
});
test('La regia monta il sorpasso prima del traguardo e ripristina la simulazione',()=>{
  const r=gara(), [a,b]=r.karts; const tape=makeReplay(r);
  for(let i=0;i<1320;i++){
    r.time=DT*i;a.x=i;a.dist=i;b.dist=i-1;a.v=40;
    if (i===480) tape.sorpasso(a);
    if (i===1160) a.done=r.time;
    tape.record();
  }
  const time=r.time, film=tape.start();assert.equal(film.extra.star,a);
  let arrived=false;
  for(let i=0;i<3000 && film.play(DT);i++) if (!film.extra) arrived=true;
  assert.ok(arrived);assert.equal(r.time,time);assert.equal(a.x,1319);
});

test('Segnali individuali, doppiaggi, grip, riparazione e squalifica',()=>{
  const r=gara(),[a,b]=r.karts, flag=()=>segnale(r,a)?.[0];
  r.time=20; r.pro=true; a.dist=10; a.v=22; b.dist=30; b.v=6;
  assert.equal(flag(),'bianca');
  b.dist=r.track.length; b.v=40;
  assert.equal(flag(),'blu');
  r.wet=.6; controllo(r); assert.equal(flag(),'strisce');
  r.time+=7; a.tagli=2; controllo(r); assert.equal(flag(),'richiamo');
  a.danno=2; controllo(r); assert.equal(flag(),'guasto');
  a.dist+=r.track.length*1.2; controllo(r); assert.equal(flag(),'nera');
  b.done=25; assert.equal(segnale(r,b)[0],'scacchi');
  r.moto=true; assert.equal(flag(),undefined);
});

test('VSC, sospensione e ripartenza conservano tempo e posizioni',()=>{
  const r=makeRace(makeTrack(trackById('monza')),CHARS.slice(0,3).map(c=>({char:c.id,name:c.name})));
  r.pro=true; r.time=30;
  const [a,b,c]=r.karts;
  incidente(r,a,.9); incidente(r,b,.8); controllo(r);
  assert.equal(segnale(r,c)[0],'vsc');
  incidente(r,c,.8); assert.equal(segnale(r,a)[0],'rossa');
  const d=a.dist;
  for(let i=0;i<300;i++) step(r,[]);
  assert.equal(r.time,30); assert.equal(a.dist,d);
  step(r,[]); assert.equal(segnale(r,a)[0],'verde');
  r.sicura={}; assert.match(segnale(r,a)[1],/SC/);
});

test('Le gialle locali rispettano il traguardo e non rallentano il resto del circuito',()=>{
  const r=gara(),[a,b]=r.karts;
  r.pro=true; r.time=40; a.dist=15; b.dist=r.track.length-60;
  incidente(r,a,.8); controllo(r);
  assert.equal(b.limite,39);
  b.dist+=160; controllo(r);
  assert.equal(b.limite,null);
  assert.equal(segnale(r,b)[0],'verde');
  assert.equal(segnale(r,a)[0],'gialla');
});

test('La squalifica vale zero punti sia per la serata sia per la coppa',async()=>{
  const {addRace,addCupRace,newCup}=await import('../src/game/series.js');
  const cup=newCup(), serie=new Map();
  const rows=addRace(serie,[{pid:'p',done:24},{pid:'q',done:null,squalificato:true},{char:'volpe',done:null,squalificato:true}]);
  addCupRace(cup,rows);
  assert.equal(serie.get('q').pts,0);
  assert.equal(cup.scores.get('q').pts,0);
  assert.equal(cup.scores.get('cpu:volpe').pts,0);
});
