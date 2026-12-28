// Gli effetti in più del pianeta Formula: quali sono accesi, il cielo che cambia durante la gara, la pioggia che cade.
import * as THREE from 'three';
import { CLOCK, CLOUDY, COPERTO, LUCE, RAIN, SOFT, WET } from './base.js';
import { skyAt } from '../meteo.js';

/** Gli interruttori. Fuori dal pianeta Formula sono come tutti spenti; col tasto E, in gara, si confronta con e senza. */
export const FX = { nuvole: true, meteo: true, pelo: true, erba: true, velocita: true, ruote: true, ombra: true, molla: true, sguardo: true, lente: true, tinta: true, sfocato: true, lontane: true, solchi: true };
let live = false, muted = false;
export const on = (name) => live && !muted && FX[name];
export const mute = (v = !muted) => (muted = v);

const C = (list) => list.map((c) => new THREE.Color(c)), GREY = { sun: C(['#e6ebf0'])[0], hemi: C(['#c2ccd6', '#8b9094']), fog: C(['#a7b2bc'])[0], sky: C(['#b2bcc5', '#8c99a6', '#6b7a89', '#c8d0d8']) }, GOLD = { sun: C(['#ffae68'])[0], hemi: C(['#d2c4ee', '#b88862']), fog: C(['#e8ae86'])[0], sky: C(['#ffbd80', '#a591c8', '#435aa8', '#ffa850']) };
const DULL = new THREE.Color(0.5, 0.55, 0.6), WARM = new THREE.Color(1.02, 0.8, 0.66);
const mix = (a, b, k) => a + (b - a) * k;

/** Gocce: strisce sottili in una scatola che segue chi guarda; le muove tutte la scheda grafica. `pace`: quanto si corre, così la pioggia viene incontro. */
function makeRain(n) {
  const g = new THREE.BufferGeometry(), seed = new Float32Array(n * 12), corner = new Float32Array(n * 8), ix = []; for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; for (let j = 0; j < 4; j++) { seed.set(a, (i * 4 + j) * 3); corner.set([j & 1 ? 1 : -1, j >> 1], (i * 4 + j) * 2); } const k = i * 4; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(seed, 3)); g.setAttribute('corner', new THREE.BufferAttribute(corner, 2)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { uT: CLOCK, uRain: RAIN, pace: { value: new THREE.Vector3() }, tone: { value: new THREE.Color('#dfe8f2') } },
    vertexShader: `attribute vec2 corner; varying vec2 c; varying float f; uniform float uT,uRain; uniform vec3 pace; const vec3 B=vec3(34.,20.,34.);
      void main(){ c=corner; vec3 fall=vec3(-2.2,-23.,1.4)*(.85+fract(position.x*37.7+position.z*91.3)*.3) /* la velocità non segue il posto: se no col tempo le gocce si ammassano */,p=position*B+fall*uT; p=mod(p-cameraPosition+B*.5,B)-B*.5+cameraPosition; float d0=distance(p,cameraPosition); vec3 way=normalize(fall-pace*.55),eye=normalize(cameraPosition-p); p-=way*corner.y*(.7+.6*position.z)*(1.+length(pace)*.014); p+=normalize(cross(way,eye))*corner.x*(.011+d0*.0011);
        float d=distance(p,cameraPosition); f=smoothstep(1.4,4.,d)*smoothstep(17.,11.,d)*step(fract(position.y*7.13+position.x),uRain); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(f<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: 'varying vec2 c; varying float f; uniform vec3 tone; void main(){ gl_FragColor=vec4(tone,f*(1.-abs(c.x))*smoothstep(0.,.25,c.y)*smoothstep(1.,.6,c.y)*.6); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7; o.visible = false; o.onBeforeRender = (r, s, cam) => { m.uniforms.pace.value.copy(cam.userData.pace ?? ZERO); m.uniformsNeedUpdate = true; }; return o;
}
const ZERO = new THREE.Vector3();

/**
 * `lights`: { sun, hemi, stage, haze, sky } della scena. `set(world, sky)` all'inizio di ogni pista; `tick(dt, p)` a ogni fotogramma, con `p` = quanta gara è passata.
 */
export function makeAtmosphere({ sun, hemi, stage, haze, sky }) {
  const rain = makeRain(2600), now = { cloud: 0, grey: 0, gold: 0, rain: 0, wet: 0 }, was = { key: '' }, base = { sun: new THREE.Color(), hemi: C([0, 0]), fog: new THREE.Color(), sky: C([0, 0, 0, 0]), glow: new THREE.Color() }, tmp = new THREE.Color(); stage.add(rain); let W = null, lamp = null, name = 'sereno', fresh = true, envs = null, puffs = []; const puff = new THREE.Color();
  const blend = (to, from, grey, gold, k, q) => to.copy(from).lerp(gold, q).lerp(grey, k);
  return {
    now, rain, get name() { return name; },
    /** `air`: la luce del cielo riflessa, dal sereno al coperto in quattro passi: così il cambio non si nota. */
    set(world, next, air) { W = world.W; lamp = world.lamp; puffs = world.puffs ?? []; live = !!W.f1; name = next ?? 'sereno'; envs = air; fresh = true; was.key = ''; const L = W.light; base.sun.set(L.sun[0]); base.hemi[0].set(L.hemi[0]); base.hemi[1].set(L.hemi[1]); base.fog.set(L.fog[0]); base.sky[0].set(W.sky.low); base.sky[1].set(W.sky.mid); base.sky[2].set(W.sky.high); base.sky[3].set(W.sky.halo); base.glow.set(W.luce.glow); },
    tick(dt, p) {
      if (!W) return; const to = on('meteo') ? skyAt(name, p) : skyAt('sereno', 0), k = fresh ? 1 : 1 - Math.exp(-dt * 0.9); fresh = false; for (const q in now) now[q] += (to[q] - now[q]) * k;
      if (!on('meteo')) for (const q of ['grey', 'gold', 'rain', 'wet']) now[q] = 0;
      const night = !!W.night, grey = now.grey * (night ? 0.35 : 1), gold = night ? 0 : now.gold; CLOUDY.value = on('nuvole') && !night ? now.cloud * 0.3 * (1 - grey) : 0; WET.value = now.wet; RAIN.value = now.rain; COPERTO.value = grey; LUCE.value.setRGB(1, 1, 1).lerp(DULL, night ? now.grey * 0.3 : grey).multiply(tmp.setRGB(1, 1, 1).lerp(WARM, gold)); SOFT.value = on('pelo') ? 0.28 : 0; rain.visible = now.rain > 0.02;
      rain.material.uniforms.tone.value.set(night ? '#aebbe0' : '#dfe8f2').multiplyScalar(night ? 0.7 : 1);
      const key = `${grey.toFixed(3)}|${gold.toFixed(3)}|${now.rain.toFixed(2)}|${now.wet.toFixed(2)}`; if (key === was.key) return; was.key = key; const L = W.light, u = sky.material.uniforms, dim = night ? 0.6 : 1;
      if (!live) return;
      blend(sun.color, base.sun, GREY.sun, GOLD.sun, night ? 0 : grey, gold); sun.intensity = L.sun[1] * mix(1, night ? 0.85 : 0.34, now.grey) * mix(1, 0.92, gold); for (const i of [0, 1]) blend(i ? hemi.groundColor : hemi.color, base.hemi[i], GREY.hemi[i], GOLD.hemi[i], night ? 0 : grey, gold); hemi.intensity = L.hemi[2] * mix(1, night ? 1 : 1.42, now.grey) * mix(1, 1.12, gold);
      if (envs) stage.environment = envs[Math.round((night ? now.wet : grey) * (envs.length - 1))]; stage.environmentIntensity = L.env * mix(1, 0.86, now.grey);
      blend(tmp, base.fog, GREY.fog, GOLD.fog, night ? 0 : grey, gold); if (night) tmp.lerp(GREY.fog, now.grey * 0.12); haze.copy(tmp); stage.fog.color.copy(tmp); stage.fog.near = L.fog[1] * mix(1, 0.42, now.rain); stage.fog.far = L.fog[2] * mix(1, 0.62, now.rain) * mix(1, 0.9, now.grey);
      ['a', 'b', 'c', 'h'].forEach((q, i) => { blend(u[q].value, base.sky[i], GREY.sky[i], GOLD.sky[i], night ? 0 : grey * 0.96, gold); if (night) u[q].value.multiplyScalar(mix(1, 0.75, now.grey) * (i === 3 ? 1 : 1)); }); u.rays.value = (W.luce.rays ?? 0) * (1 - now.grey); u.stars.value = (W.sky.stars ?? 0) * (1 - now.grey) * dim; u.disc.value = 1 - (W.luce.disc ?? 0.0012) * (now.grey > 0.6 ? 0 : 1); u.moon.value = now.grey > 0.8 ? 0 : W.sky.moon ?? 0;
      for (const m of puffs) { m.color.setScalar(mix(1, 0.5, now.grey)); m.emissiveIntensity = 0.62 * mix(1, 0.42, now.grey); if (!night) m.emissive.copy(puff.set(W.clouds?.emissive ?? '#ffffff')).lerp(GOLD.sun, gold * 0.5); }
      if (lamp) blend(lamp.lGlow.value, base.glow, GREY.fog, GOLD.sky[3], night ? 0 : grey, gold * 0.7);
    },
  };
}
