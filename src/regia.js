// Le riprese usano la scena di gara. Il cronometro rimane fermo fino alla fine della sigla.
import { drawing } from './tracciati.js';
import './regia.css';

export function makeDirector(scene) {
  const panel = document.createElement('button');
  panel.id = 'regia'; panel.hidden = true;
  panel.innerHTML = '<div><i></i><strong></strong><span></span></div><aside></aside><small>Salta  ›</small>';
  document.body.append(panel);
  const [tag, title, caption] = panel.firstChild.children, art = panel.children[1];
  let shot;
  function stop() {
    if (!shot) return;
    shot = null; panel.hidden = true; document.body.classList.remove('ripresa');
  }
  panel.onclick = stop;
  addEventListener('keydown', e => { if (shot && ['Escape', 'Enter', ' '].includes(e.key)) { e.stopImmediatePropagation(); e.preventDefault(); stop(); } }, true);
  function open(race) {
    stop();
    if (!race.pure || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    shot = { race, elapsed: 0 };
    art.innerHTML = drawing(race.track.base);
    title.textContent = race.track.name;
    tag.textContent = 'Pianeta Formula   /   Gran Premio';
    caption.textContent = race.laps+' giri   ·   '+race.karts.length+' piloti'+(race.obbligo?'   ·   Sosta obbligatoria':'');
    document.body.classList.add('ripresa'); panel.hidden = false;
  }
  function frame(race, dt, phase, views, frozen) {
    const s = shot;
    if (!s) return views;
    if (s.race !== race || phase !== 'count') { stop(); return views; }
    if (!frozen) s.elapsed += dt;
    const t = s.elapsed, drivers = race.karts, featured = drivers.filter(k=>k.human).slice(0,3);
    if (t >= (3.2+1.4*featured.length)) { stop(); return views; }
    const grid = t >= 3.2;
    const who = featured[Math.floor((t-3.2)/1.4)];
    if (grid && who) {
      tag.textContent = 'Griglia   /   P'+(who.slot+1);
      title.textContent = who.name;
      caption.textContent = [race.track.name,who.look?.formula && '#'+who.look.formula.numero,who.rivale && 'Rivale '+who.rivale].filter(Boolean).join('   ·   ');
    }
    function pose(cam) {
      const tr = race.track;
      let a,b,h,fov;
      if (grid && who) {
        a = tr.at(who.dist+6,who.lat+(who.lat>0?-4:4)); b = tr.at(who.dist,who.lat); h = 2.3; fov = 44;
      } else {
        const u = t/3.2;
        a = tr.at(-108+u*66, -17+u*13); b = tr.at(-8+20*u); h = 68-45*u; fov = 50;
      }
      cam.fov = fov; cam.position.set(a.x,a.y+h,a.z); cam.lookAt(b.x,b.y+1,b.z); cam.updateProjectionMatrix();
    }
    return [{ slot:null, pose, x:0, y:0, w:1, h:1 }];
  }
  return { open, stop, frame, get active(){return !!shot;} };
}
