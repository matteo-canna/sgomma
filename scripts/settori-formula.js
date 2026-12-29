// Eseguire con node scripts/settori-formula.js dopo modifiche al tracciato o alla fisica.
// Un giro lanciato del computer in condizioni ripetibili. La frenata dopo il tratto
// più veloce di ogni settore è un suggerimento di attacco, non un dato del GP reale.
import { writeFileSync } from 'node:fs';
import { PLANETS, mapsOf } from '../src/game/pianeti.js';
import { makeTrack } from '../src/game/track.js';
import { makeRace, step } from '../src/game/sim.js';
import { CHARS } from '../src/game/characters.js';
import { trackById } from '../src/game/tracks.js';
const dati = {};
for (const {id} of mapsOf(PLANETS.find(p=>p.monoposto))) {
  const t = makeTrack(trackById(id));
  const r = makeRace(t,[{char:CHARS[0].id,human:false,name:'Test'}],{rng:()=>.31, laps:3});
  const k = r.karts[0], L = t.length, samples = [];
  for(let i=0;i<60*240 && k.dist<2*L;i++) {
    step(r,[]); r.events.length=0;
    if(k.dist>=L && k.dist<2*L) samples.push({v:k.v,d:k.dist-L});
  }
  if(!samples.length) throw Error(id);
  const a = samples.filter((s,i)=>s.v-samples[(i+65)%samples.length].v>4).sort((a,b)=>b.v-a.v);
  const punti = [];
  for (const s of a) {
    if(punti.every(d=>Math.abs(s.d-d)>L*.17 && Math.abs(s.d-d)<L*.83)) punti.push(s.d);
    if(punti.length===2) break;
  }
  dati[id] = { km:Math.round(Math.max(...samples.map(s=>s.v))*3.6), attacco:punti.map(d=>Math.round(d/L*100)).sort((a,b)=>a-b) };
}
writeFileSync('src/contenuti/settori-formula.json', JSON.stringify(dati,null,2)+'\n');
