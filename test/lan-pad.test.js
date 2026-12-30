import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createSocket} from 'node:dgram';
import {WebSocket} from 'ws';
import {startServer} from '../server/local.js';
import {passo} from '../src/pad/invio.js';

test('La frequenza si adatta a ogni telefono e torna normale con misure scadute',()=>{
  assert.equal(passo(8,{fresh:true,ms:25,jitter:5}),8);
  assert.equal(passo(8,{fresh:true,ms:25,jitter:15}),1000/45);
  assert.equal(passo(8,{fresh:true,ms:125,jitter:5}),1000/30);
  assert.equal(passo(8,{fresh:false,ms:125,jitter:5}),8);
});

test('Il Mac accetta solo UDP di guida dalla sessione corretta e ignora duplicati', {timeout:5000}, async t=>{
  const server=await startServer({root:'.',port:0,profiles:''});
  const sock=createSocket('udp4');
  t.after(()=>{sock.close(); server.close();});
  const url='ws://127.0.0.1:'+server.port+'/ws/ABCDEF?';
  const host=new WebSocket(url+'role=host&key=12345678');
  const seen=[];
  host.on('message',raw=>{const m=JSON.parse(raw);if(m.t==='m')seen.push(m.d);});
  await once(host,'open');
  const pad=new WebSocket(url+'role=pad&pid=abcdefgh&udp=1');
  const {token,port}=await new Promise(resolve=>pad.on('message',raw=>{
    const d=JSON.parse(raw);if(d.t==='udp')resolve(d);
  }));
  const send=(key,t,q)=>sock.send(key+' '+JSON.stringify({t,q}),port,'127.0.0.1');
  const ack=once(sock,'message');
  send('x'.repeat(32),'in',5);send(token,'start',6);send(token,'in',2);send(token,'in',2);send(token,'in',1);
  assert.equal(String((await ack)[0]),'2');
  await new Promise(resolve=>setTimeout(resolve,100));
  assert.deepEqual(seen,[{t:'in',q:2}]);
});
