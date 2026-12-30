import React,{useEffect,useRef,useState} from 'react';
import {AppState,View,Text,TextInput,Pressable,StyleSheet,SafeAreaView} from 'react-native';
import {CameraView,useCameraPermissions} from 'expo-camera';
import * as Haptics from 'expo-haptics';
import {useKeepAwake} from 'expo-keep-awake';
import {randomUUID} from 'expo-crypto';
import storage from '@react-native-async-storage/async-storage';
import udp from 'react-native-udp';

function parse(url) {
  const match=/^http:\/\/((?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+):(\d+)\/pad\?r=([A-HJ-NP-Z2-9]{6})&lan=1$/.exec(url);
  if(!match || match[1].split('.').some(v=>+v>255 || String(+v)!==v) || +match[2]>65535) return null;
  return {ip:match[1],port:match[2],code:match[3]};
}
const empty=()=>({t:'in',q:0,s:0,b:false,e:false,g:false,u:0,h:0});
function session(room,name,id,input,show,status) {
  let socket,channel,ready=false,ack=0,config,active=true,state,tick=0,pong=Date.now(),lastFx=0;
  const send=d=>{if(socket?.readyState===1) socket.send(JSON.stringify(d));};
  function stop(){
    send({t:'away'});
    const old=socket;socket=null;old?.close();
    ready=false;ack=0;config=null;state=null;show(null);
    try {channel?.close();} catch {}
    channel=null;
    Object.assign(input,empty());
  }
  function connect(){
    stop();
    status('Cerco il Mac…');
    pong=Date.now();
    const ws=socket=new WebSocket('ws://'+room.ip+':'+room.port+'/ws/'+room.code+'?role=pad&udp=1&pid='+id);
    ws.onopen=()=>{if(socket===ws) send({t:'hello',name,aid:{gas:false,steer:false}});};
    ws.onerror=()=>{};
    ws.onclose=()=>{if(socket===ws) status('Connessione interrotta · riprovo');};
    ws.onmessage=e=>{
      if(socket!==ws) return;
      let m;
      try{m=JSON.parse(e.data);}catch{return;}
      if(m.t==='udp' && !channel && /^[a-f0-9]{32}$/.test(m.token)){
        config=m;
        try {
          const sock=channel=udp.createSocket({type:'udp4'});
          sock.on('error',()=>{if(channel===sock)ready=false;});
          sock.on('message',(_,peer)=>{if(channel===sock && peer.address===room.ip && peer.port===m.port)ack=Date.now();});
          sock.bind(0, '0.0.0.0',()=>{if(channel===sock)ready=true;});
        } catch {ready=false;}
      }
      const d=m.d;
      if(d?.t==='st'){state=d;show(d);}
      if(d?.t==='prova') sample=Date.now()+3200;
      if(d?.t==='pong'){
        pong=Date.now();const ms=Math.max(0,pong-d.n);
        status((pong-ack<350?'UDP':'Wi-Fi')+' · '+ms+' ms');
        jitter+=.25*(Math.abs(ms-rtt)-jitter);rtt=ms;
      }
      if(d?.t==='fx' && (!d.n || d.n>lastFx)){
        lastFx=d.n||0;
        Haptics.impactAsync(d.k==='bordo'?Haptics.ImpactFeedbackStyle.Light:Haptics.ImpactFeedbackStyle.Heavy).catch(()=>{});
      }
    };
  }
  let previousB,previousG,previousU,previousE;
  let rtt=0,jitter=0,sample=0,previous=0,previousAt=0;
  connect();
  const timer=setInterval(()=>{
    if(!active)return;
    const now=Date.now();
    if(now-pong>4500){connect();return;}
    if(++tick%(now<sample?10:30)===0)send({t:'ping',n:now,ms:rtt,jitter:Math.round(jitter),udp:now-ack<350});
    if(!['count','race'].includes(state?.phase) || socket?.readyState!==1)return;
    if((jitter>30 || rtt>120) && tick%2 && input.b===previousB && input.g===previousG && input.e===previousE && input.u===previousU)return;
    previousB=input.b;previousG=input.g;previousU=input.u;previousE=input.e;
    const age=now-previousAt;
    const prediction=age>0 && age<65 && input.s*previous>0 ?
      Math.max(-.1,Math.min(.1,(input.s-previous)*Math.min(45,rtt/2)/age)):0;
    previousAt=now;previous=input.s;
    input.q++;
    const frame={...input,s:Math.min(1,Math.max(-1,input.s+prediction))};
    if(ready) {
      const raw=config.token+' '+JSON.stringify(frame);
      try {channel.send(raw,0,raw.length,config.port,room.ip);}catch{ready=false;}
    }
    if(!ready || now-ack>350 || tick%12===0)send(frame);
  },1000/60);
  const listener=AppState.addEventListener('change',s=>{
    if((s==='active')===active)return;
    active=s==='active';if(active)connect();else stop();
  });
  return {send,close(){listener.remove();clearInterval(timer);stop();}};
}

function Button({children,onPress,...rest}){
  return <Pressable {...rest} onPress={onPress} style={({pressed})=>[css.key,pressed&&{backgroundColor:'#00855a'}]}><Text style={css.label}>{children}</Text></Pressable>;
}
export default function App(){
  useKeepAwake();
  const [permission,request]=useCameraPermissions(),[scan,setScan]=useState(false),[room,setRoom]=useState(null);
  const [name,setName]=useState('Pilota'),[last,setLast]=useState(''),[status,setStatus]=useState('Wi-Fi del Mac'),[game,show]=useState(null);
  const [practice,tryPad]=useState(false),[size,resize]=useState(1),[gain,tune]=useState(1);
  const [reverse,flip]=useState(false), [pos,move]=useState(0);
  const conn=useRef(),id=useRef(null),input=useRef(empty()).current;
  useEffect(()=>{storage.getItem('mac').then(v=>{if(v)setLast(v);}).catch(()=>{});},[]);
  useEffect(()=>{
    if(!room)return;
    id.current??=randomUUID();
    const link=conn.current=session(room,name,id.current,input,show,setStatus);
    return ()=>link.close();
  },[room]);
  function join(url){
    setScan(false);const next=parse(url);
    if(!next){setStatus('Usa il QR di una stanza Locale');return;}
    setRoom(next);setLast(url);storage.setItem('mac',url).catch(()=>{});
  }
  const action=d=>conn.current?.send(d);
  const wheel=e=>{input.s=Math.min(1,Math.max(-1,(e.nativeEvent.locationX-110)*gain/90));move(input.s);};
  const reset=()=>{input.s=0;move(0);};
  useEffect(()=>{storage.getItem('prefs').then(raw=>{if(raw){const p=JSON.parse(raw);resize(p.size);flip(p.reverse);tune(p.gain);}}).catch(()=>{});},[]);
  const race=['race','count'].includes(game?.phase);
  return <SafeAreaView style={css.screen}>
    <View style={[css.row,{flex:0,minHeight:65}]}><Text style={css.title}>FORMULA / PAD</Text><Text style={css.label}>{status}</Text>
    <Button onPress={()=>{flip(!reverse);storage.setItem('prefs',JSON.stringify({reverse:!reverse,gain,size})).catch(()=>{});}}>Inverti lati</Button>
    {(room||scan||practice)&&<Button onPress={()=>{storage.setItem('prefs',JSON.stringify({reverse,gain,size})).catch(()=>{});tryPad(false);reset();Object.assign(input,empty());setRoom(null);setScan(false);setStatus('Wi-Fi del Mac');}}>Esci</Button>}</View>
    {scan?<CameraView style={{flex:1}} barcodeScannerSettings={{barcodeTypes:['qr']}} onBarcodeScanned={e=>join(e.data)}/>:
    !room&&!practice?<View style={css.row}>
      <TextInput value={name} onChangeText={setName} maxLength={12} style={[css.label,{width:155,borderBottomWidth:2,borderColor:'#ef5541'}]}/>
      <Button onPress={async()=>{if(permission?.granted||(await request()).granted)setScan(true);else setStatus('Abilita la fotocamera');}}>Scansiona QR</Button>
      <Button onPress={()=>tryPad(true)}>Prova</Button>
      {!!last&&<Button onPress={()=>join(last)}>Ultima stanza</Button>}</View>:
    race||practice?<View style={[css.row,{flexDirection:reverse?'row-reverse':'row'}]}>
      <View style={{gap:6}}>
      {practice&&<Button onPress={()=>tune(gain===1?1.2:gain===1.2?.8:1)}>Sterzo {Math.round(gain*100)}%</Button>}
      <View style={css.wheel} onStartShouldSetResponder={()=>true} onResponderGrant={wheel} onResponderMove={wheel} onResponderRelease={reset} onResponderTerminate={reset}>
        <View pointerEvents="none" style={{width:36,height:70,borderRadius:18,backgroundColor:'#ff6743',transform:[{translateX:pos*90}]}}/>
      </View>
      {practice&&<Text style={css.label}>Sterzo {Math.round(pos*100)}%</Text>}</View>
      <View style={{gap:10,transform:[{scale:size}]}}><Button onPress={()=>{input.u++;Haptics.selectionAsync().catch(()=>{});}}>Oggetto</Button>
      <Button onPressIn={()=>input.e=true} onPressOut={()=>input.e=false}>Boost</Button></View>
      <View style={{gap:10,transform:[{scale:size}]}}>
      {practice&&<Button onPress={()=>resize(size===1?1.1:size===1.1?.85:1)}>Tasti {Math.round(size*100)}%</Button>}
      <Button onPressIn={()=>input.g=true} onPressOut={()=>input.g=false}>Gas</Button>
      <Button onPressIn={()=>input.b=true} onPressOut={()=>input.b=false}>Freno</Button></View></View>:
    <View style={css.row}><Text style={css.label}>{game?.you?.name||room.code}</Text>
    {game?.step==='pianeti' && ['foresta','formula','moto'].map(k=><Button key={k} onPress={()=>action({t:'planet',k})}>{game.planets?.mine===k?'✓ ':''}{k}</Button>)}
    {game&&<Button onPress={()=>action(!game.cap?{t:'ready'}:game.step==='scelta'?{t:'kind',k:'gp'}:game.step==='pianeti'?{t:'confirm',k:game.planets?.mine||'formula'}:{t:'start'})}>{game.cap?'Conferma':'Pronto'}</Button>}
    </View>}
  </SafeAreaView>;
}
const css=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#101624'},row:{flex:1,flexWrap:'wrap',flexDirection:'row',alignItems:'center',justifyContent:'space-evenly'},
  title:{fontSize:21,fontWeight:'900',color:'#ff6743',fontStyle:'italic'},label:{fontSize:17,fontWeight:'700',color:'white'},
  key:{backgroundColor:'#293752',padding:16,borderRadius:16},wheel:{width:220,height:100,backgroundColor:'#293752',alignItems:'center',justifyContent:'center',borderRadius:45}
});
