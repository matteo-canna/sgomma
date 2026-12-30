// Banco indipendente dalla stanza. I tocchi di prova non arrivano al kart.
export function banco(root, hold, store, layout, buzz) {
  const scale = () => Math.min(110,Math.max(80,+store('ff.diametro') || 100));
  const box=document.createElement('section');
  box.innerHTML=`<label class="opt">Dimensione tasti <input type="range" min="80" max="110" step="5"><output></output></label>
    <details id="banco"><summary>Prova comandi</summary>
    <div><label>Sterzo<input aria-label="Sterzo di prova" type="range" min="-100" max="100" value="0"><output>0%</output></label>
    <section><button type="button">Gas</button><button type="button">Freno</button></section></div>
    <small>Prova anche due dita insieme. In gara con il telefono il gas è automatico.</small></details>`;
  root.append(box);
  const [size,wheel]=box.querySelectorAll('input'), [value,angle]=box.querySelectorAll('output');
  size.value=scale(); value.textContent=size.value+'%';
  size.oninput=()=>{store('ff.diametro',size.value);value.textContent=size.value+'%';layout();};
  const panel=box.querySelector('details');
  const paint=()=>{
    panel.firstElementChild.nextElementSibling.style.flexDirection=hold.swap?'row-reverse':'row';
    for(const b of panel.querySelectorAll('button')) b.style.width=b.style.height=scale()*.54+'px';
    angle.textContent=Math.round(+wheel.value*hold.turn/100)+'%';
  };
  panel.ontoggle=wheel.oninput=paint;
  wheel.onchange=()=>{wheel.value=0;paint();};
  for(const b of panel.querySelectorAll('button')){
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);b.classList.add('attivo');buzz(25);};
    b.onlostpointercapture=()=>b.classList.remove('attivo');
  }
  root.addEventListener('click',()=>queueMicrotask(paint));
  return ()=>scale()/100;
}
