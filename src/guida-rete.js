// Le versioni precedenti continuano a ricevere JSON. Solo il canale dati negoziato usa byte.
export function impacchetta(d) {
  const b = new DataView(new ArrayBuffer(16));
  b.setUint8(0,1); b.setUint8(1,+d.g | (+d.b<<1) | (+!!d.e<<2));
  b.setInt16(2,Math.round(d.s*100));
  b.setUint32(4,d.q); b.setUint32(8,d.u); b.setUint32(12,d.h);
  return b.buffer;
}
export function leggiComando(data) {
  if (!(data instanceof ArrayBuffer) || data.byteLength!==16) return null;
  const b = new DataView(data), f=b.getUint8(1);
  if (b.getUint8(0)!==1 || f>7) return null;
  return {t:'in',s:b.getInt16(2)/100,g:!!(f&1),b:!!(f&2),e:!!(f&4),q:b.getUint32(4),u:b.getUint32(8),h:b.getUint32(12)};
}

export function finestraPing() {
  const pending=new Map(), samples=[];
  function trim(t) {
    for (const [n] of pending) if (t-n>1800) { pending.delete(n); samples.push([t,null]); }
    while (samples.length && samples[0][0]<t-60000) samples.shift();
  }
  return {
    send(n) { trim(n); pending.set(n,true); },
    receive(n,t) { if (pending.delete(n)) samples.push([t,t-n]); },
    clear() { pending.clear(); samples.length=0; },
    report(t) {
      trim(t);
      const values=samples.map(x=>x[1]).filter(x=>x!==null);
      return {tot:samples.length, persi:samples.length-values.length, picco:Math.round(Math.max(0,...values))};
    }
  };
}
