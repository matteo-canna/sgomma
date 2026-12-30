// Mappatura standard del browser. Un indice fisico mantiene lo stesso posto al rientro.
export function gamepads(send, fase, seleziona) {
  const devices=new Map();
  return now=>{
    if (!navigator.getGamepads) return;
    const present=new Set();
    let pads;
    try { pads=navigator.getGamepads(); } catch { return; }
    for (const pad of pads) {
      if (!pad?.connected || pad.buttons.length<2) continue;
      const pid='fisico:'+pad.index;
      present.add(pid);
      const held=i=>!!pad.buttons[i]?.pressed;
      let d=devices.get(pid);
      if (!d) {
        if (!held(0) && !held(9)) continue;
        d={q:0,u:0,h:0,keys:[],at:-Infinity,axis:0};
        devices.set(pid,d);
        send(pid,{t:'hello', name:'Pad '+(pad.index+1),aid:{gas:false,steer:false},fisico:true});
        d.keys=pad.buttons.map(b=>b.pressed);
        continue;
      }
      const pressed=i=>held(i)&&!d.keys[i];
      const axis=pad.axes[0]||0;
      const s=held(14)?-1:held(15)?1:Math.sign(axis)*Math.max(0,(Math.abs(axis)-.12)/.88);
      const nav=held(14)||axis<-.65?-1:held(15)||axis>.65?1:0;
      if (fase()==='lobby' && nav && !d.axis) seleziona(pid,nav);
      d.axis=nav;
      if (pressed(9) || (fase()!=='race' && fase()!=='count' && pressed(0))) seleziona(pid,0);
      if (pressed(2)) d.u++;
      if (pressed(3)) d.h++;
      const dirty=pad.buttons.some((b,i)=>b.pressed!==d.keys[i]);
      if (dirty || now-d.at>=100 || s!==d.s) {
        send(pid,{t:'in',q:++d.q,s,g:held(0)||held(7),b:held(1)||held(6),e:held(2)||held(5),u:d.u,h:d.h});
        d.at=now; d.s=s; d.keys=pad.buttons.map(b=>b.pressed);
      }
    }
    for (const pid of devices.keys()) if (!present.has(pid)) {
      send(pid,{t:'away'}); devices.delete(pid);
    }
  };
}
