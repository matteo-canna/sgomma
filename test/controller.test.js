import {test} from 'node:test';
import assert from 'node:assert/strict';
import {leggiComando,impacchetta,finestraPing} from '../src/guida-rete.js';
import {gamepads} from '../src/gamepad.js';

test('Il canale dati conserva sterzo, tasti, sequenza e contatori',()=>{
  const d={t:'in',s:-1.25,g:true,b:false,e:true,u:89,h:0,q:91822};
  const b=impacchetta(d);
  assert.equal(b.byteLength,16);
  assert.deepEqual(leggiComando(b),d);
  assert.equal(leggiComando(b.slice(0,5)),null);
  new Uint8Array(b)[0]=7;
  assert.equal(leggiComando(b),null);
});
test('La perdita riguarda solo le sonde scadute degli ultimi 60 secondi',()=>{
  const p=finestraPing();
  p.send(20); p.send(22);p.receive(22,33);
  assert.deepEqual(p.report(80),{tot:1,persi:0,picco:11});
  assert.deepEqual(p.report(2222),{tot:2,persi:1,picco:11});
  assert.equal(p.report(63000).tot,0);
});
test('Due gamepad insieme e scollegamento',t=>{
  const events=[];
  const pads=[0,1].map(index=>({index,connected:true,axes:[.01],buttons:Array.from({length:16},(_,i)=>({pressed:i===0}))}));
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pads});
  t.after(()=>delete navigator.getGamepads);
  const poll=gamepads((pid,d)=>events.push([pid,d]),()=> 'race',()=>{});
  poll(0);poll(100);pads.pop();poll(101);
  assert.equal(events.filter(([,d])=>d.t==='hello').length,2);
  assert.equal(events[2][1].s,0); assert.ok(events[2][1].g);
  assert.deepEqual(events.at(-1),['fisico:1',{t:'away'}]);
});
