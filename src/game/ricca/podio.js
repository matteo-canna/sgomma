// Il podio di fine GP: tre gradini, i piloti in piedi con la tuta della loro scuderia, la coppa, il fondale e la macchina di chi ha vinto parcheggiata davanti.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { hue, teamOf } from '../../colori.js';
import { put, std } from './base.js';
import { makeHead } from './kart.js';

/** Gradini: [di lato, altezza]. Il primo sta al centro, il secondo alla sinistra di chi guarda. */
const GRADINI = [[0, 1.75], [-2.75, 1.2], [2.75, 0.8]], BASE = 0.35, LARGO = 2.6;
/** Secondi a cui salta su ognuno, dal terzo al primo, e quando arriva la coppa. */
export const TEMPI = { sale: [2.5, 1.45, 0.4], coppa: 3.35, durata: 0.55 };
const tela = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/** Un pilota in piedi: tuta, guanti, testa grande. `braccia`: due perni alle spalle, 0 = lungo i fianchi, 1 = in alto. */
function pilota(char, look) {
  const g = new THREE.Group(), t = teamOf(look.color), c = hue(char, look.color), uno = std(t ? t.c[0] : c.color, { roughness: 0.62 }), due = std(t ? t.c[5] : '#fff6e2', { roughness: 0.62 }), scuro = std('#1b1e25', { roughness: 0.7 }), guanto = std('#f4f1ea', { roughness: 0.6 }), add = (o, p = g) => { o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  for (const s of [1, -1]) { add(put(new THREE.CapsuleGeometry(0.17, 0.34, 5, 12), uno, 0.2 * s, 0.44, 0)); add(put(new RoundedBoxGeometry(0.3, 0.2, 0.48, 3, 0.09), scuro, 0.2 * s, 0.1, 0.06)); add(put(new THREE.BoxGeometry(0.03, 0.42, 0.12), due, 0.372 * s, 0.46, 0)); }
  const busto = add(put(new THREE.CapsuleGeometry(0.36, 0.34, 6, 18), uno, 0, 1.02, 0)); busto.scale.z = 0.82; add(put(new THREE.CylinderGeometry(0.372, 0.372, 0.1, 20), scuro, 0, 0.8, 0)).scale.z = 0.83; add(put(new THREE.CylinderGeometry(0.2, 0.24, 0.12, 16), due, 0, 1.4, 0)); add(put(new RoundedBoxGeometry(0.34, 0.12, 0.04, 2, 0.02), due, 0, 1.16, 0.29));
  g.braccia = [1, -1].map((s) => { const b = new THREE.Group(); b.position.set(0.36 * s, 1.28, 0); add(put(new THREE.CapsuleGeometry(0.115, 0.42, 4, 10), uno, 0, -0.27, 0), b); add(put(new THREE.SphereGeometry(0.15, 14, 10), guanto, 0, -0.6, 0), b); b.lato = s; g.add(b); return b; });
  const testa = makeHead(char, look); if (testa) { testa.position.y = 1.9; testa.scale.setScalar(1.12); g.add(testa); } g.testa = testa; return g;
}
/** La coppa: due manici, la base nera. */
function coppa() {
  const oro = new THREE.MeshPhysicalMaterial({ color: '#ffc234', roughness: 0.16, metalness: 1, clearcoat: 1, emissive: '#5a3500', emissiveIntensity: 0.35 }), g = new THREE.Group(), p = [[0, 0], [0.2, 0], [0.18, 0.05], [0.06, 0.1], [0.05, 0.24], [0.1, 0.3], [0.27, 0.46], [0.33, 0.7], [0.34, 0.8], [0.3, 0.8], [0.27, 0.62], [0.1, 0.42], [0, 0.4]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(put(new THREE.LatheGeometry(p, 36), oro, 0, 0.14, 0), put(new THREE.CylinderGeometry(0.23, 0.25, 0.14, 28), std('#15171c', { roughness: 0.35 }), 0, 0.07, 0)); for (const s of [1, -1]) g.add(put(new THREE.TorusGeometry(0.17, 0.032, 10, 24, Math.PI * 1.15), oro, 0.31 * s, 0.7, 0, [0, 0, s > 0 ? -Math.PI * 0.58 : Math.PI * 0.42])); g.traverse((o) => { o.castShadow = true; }); return g;
}
/**
 * `list`: i primi tre, dal primo: [{ char, look, name }]. `auto`: la macchina di chi ha vinto, già montata. `nome`: il GP, scritto sul fondale.
 * Il gruppo guarda verso +z. `tick(t, calma)`: secondi dall'inizio; restituisce chi è appena salito (0, 1, 2) o 'coppa'.
 */
export function makePodio(list, { nome = '', auto = null } = {}) {
  const g = new THREE.Group(), add = (o, p = g) => { o.castShadow = o.receiveShadow = true; p.add(o); return o; }, chiaro = std('#f3f4f6', { roughness: 0.5 }), scuro = std('#12151b', { roughness: 0.6 }), rosso = std('#e8263c', { roughness: 0.5 });
  add(put(new RoundedBoxGeometry(10.4, BASE, 5, 3, 0.1), scuro, 0, BASE / 2, -0.4)); add(put(new THREE.BoxGeometry(10.2, 0.05, 0.06), rosso, 0, BASE - 0.02, 2.11)); add(put(new THREE.BoxGeometry(2.4, 0.02, 2.2), rosso, 0, BASE + 0.012, 1.0));
  // I gradini, col numero e la fascia della scuderia.
  const piloti = list.slice(0, 3).map(({ char, look, name = '' }, i) => {
    const [x, h] = GRADINI[i], t = teamOf(look.color), tono = hue(char, look.color).color; add(put(new RoundedBoxGeometry(LARGO, h, 2.3, 3, 0.07), chiaro, x, BASE + h / 2, -0.55));
    const targa = tela(512, Math.round(512 * h / LARGO), (c, w, q) => { const sf = c.createLinearGradient(0, 0, 0, q); sf.addColorStop(0, '#fbfcfd'); sf.addColorStop(1, '#d9dde4'); c.fillStyle = sf; c.fillRect(0, 0, w, q); c.fillStyle = tono; c.fillRect(0, 0, w, 30); if (t) { c.fillStyle = t.c[1]; c.fillRect(w * 0.62, 0, w * 0.38, 30); c.fillStyle = t.c[5]; c.fillRect(w * 0.58, 0, w * 0.05, 30); } c.fillStyle = '#12151b'; const n = String(i + 1), riga = (s, x, y, px, most, align) => { c.font = `italic 800 ${px}px 'Folle',sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; const k = Math.min(1, most / c.measureText(s).width); c.save(); c.translate(x, y); c.scale(k, 1); c.fillText(s, 0, 0); c.restore(); }; if (i < 2) { riga(n, w / 2 - 6, i ? 122 : 150, i ? 130 : 190, w, 'center'); riga(name.toUpperCase(), w / 2, i ? 204 : 284, i ? 54 : 66, w - 60, 'center'); } else { riga(n, 70, 96, 110, 90, 'center'); riga(name.toUpperCase(), 140, 98, 58, w - 170, 'left'); } });
    g.add(put(new THREE.PlaneGeometry(LARGO - 0.16, h - 0.1), std('#ffffff', { map: targa, roughness: 0.55 }), x, BASE + h / 2, 0.606)); const p = pilota(char, look); p.position.set(x, BASE + h, -0.5); p.suolo = BASE + h; p.visible = false; p.rotation.y = -x * 0.05; g.add(p); return p;
  });
  // Il fondale: una parete di scritte piccole come alle premiazioni, due strisce di lato, e sopra l'insegna col nome del GP, più in alto della coppa.
  const scrivi = (c, s, x, y, px, col, most) => { c.font = `italic 800 ${px}px 'Folle',sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const k = Math.min(1, most / c.measureText(s).width); c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); };
  const fondo = tela(1536, 768, (c, w, h) => {
    c.fillStyle = '#141924'; c.fillRect(0, 0, w, h); for (let j = 0; j < 7; j++) for (let i = -1; i < 5; i++) scrivi(c, (i + j) % 2 ? 'FORMULA FOLLE' : 'GP', i * 380 + (j % 2) * 190 + 190, 62 + j * 98, 36, (i + j) % 2 ? 'rgba(255,255,255,.2)' : 'rgba(255,210,31,.34)', 300);
    c.save(); c.transform(1, 0, -0.26, 1, 0, 0); for (const [x, l, k] of [[-20, 120, '#e8263c'], [120, 26, '#ffd21f'], [w + 82, 130, '#e8263c'], [w + 36, 26, '#ffd21f']]) { c.fillStyle = k; c.fillRect(x, 0, l, h); } c.restore();
  }), insegna = tela(1536, 192, (c, w, h) => { c.fillStyle = '#e8263c'; c.fillRect(0, 0, w, h); const q = 32; for (let i = 0; i < 7; i++) for (let j = 0; j * q < h; j++) { c.fillStyle = (i + j) % 2 ? '#f4f5f7' : '#0b0d11'; c.fillRect(i * q, j * q, q, q); c.fillRect(w - (i + 1) * q, j * q, q, q); } scrivi(c, nome.toUpperCase(), w / 2, h * 0.54, 128, '#ffffff', w - 560); });
  add(put(new RoundedBoxGeometry(10.6, 5.5, 0.24, 2, 0.05), scuro, 0, 3.05, -2.62)); g.add(put(new THREE.PlaneGeometry(10.4, 5.2), std('#ffffff', { map: fondo, roughness: 0.6, emissive: '#ffffff', emissiveMap: fondo, emissiveIntensity: 0.16 }), 0, 3.05, -2.49));
  add(put(new RoundedBoxGeometry(9.2, 1.18, 0.34, 2, 0.06), scuro, 0, 6.72, -2.5)); g.add(put(new THREE.PlaneGeometry(9, 1.02), std('#ffffff', { map: insegna, roughness: 0.5, emissive: '#ffffff', emissiveMap: insegna, emissiveIntensity: 0.25 }), 0, 6.72, -2.32));
  for (const s of [1, -1]) { add(put(new THREE.CylinderGeometry(0.1, 0.1, 7.3, 10), std('#8d96a1', { roughness: 0.35, metalness: 0.7 }), 5.42 * s, 3.65, -2.6)); add(put(new THREE.SphereGeometry(0.19, 14, 10), rosso, 5.42 * s, 7.36, -2.6)); add(put(new THREE.BoxGeometry(1.1, 0.1, 0.1), scuro, 4.95 * s, 6.72, -2.6)); }
  const cup = coppa(); cup.visible = false; cup.scale.setScalar(1.35); g.add(cup); if (auto) { auto.position.set(-1.1, 0, 5.9); auto.rotation.y = -1.18; g.add(auto); }
  const fatti = new Set();
  g.tick = (t, calma = false) => {
    const nuovi = [], segna = (k) => { if (!fatti.has(k)) { fatti.add(k); nuovi.push(k); } };
    piloti.forEach((p, i) => {
      const s = calma ? 9 : t - TEMPI.sale[i], f = s / TEMPI.durata; p.visible = s > 0; if (!p.visible) return; segna(i); const primo = i === 0, su = f < 1 ? Math.sin(f * Math.PI) * 1.3 : 0, festa = calma || f < 1 ? 0 : Math.max(0, Math.sin(t * (primo ? 6.2 : 5) + i * 1.9)) * (primo ? 0.2 : 0.13), y = p.suolo - (f < 1 ? (1 - f) * (p.suolo - BASE) : 0) + su + festa;
      p.position.y = y; p.position.z = -0.5 + (f < 1 ? (1 - f) * 1.4 : 0); p.scale.y = f > 1 && f < 1.5 ? 1 - Math.sin((f - 1) * Math.PI * 2) * 0.09 : 1; const alza = calma ? 1 : Math.min(1, Math.max(0, (t - TEMPI.coppa + (primo ? 0.1 : -0.5)) * 2.4));
      for (const b of p.braccia) { const base = primo ? 2.72 : b.lato > 0 ? 2.5 + (calma ? 0 : Math.sin(t * 7 + i) * 0.28) : 0.5; b.rotation.z = b.lato * (0.22 + (base - 0.22) * alza); b.rotation.x = primo ? -0.12 * alza : 0; }
      if (p.testa) { p.testa.rotation.z = calma ? 0 : Math.sin(t * 2.6 + i * 2) * 0.09; p.testa.rotation.y = calma ? 0 : Math.sin(t * 1.3 + i) * 0.22; p.testa.lids.visible = p.testa.lids.rotation.x > -0.5; }
    });
    const c = calma || t > TEMPI.coppa; cup.visible = c && !!piloti[0]; if (c) { segna('coppa'); const f = calma ? 1 : Math.min(1, (t - TEMPI.coppa) / 0.4); cup.position.set(piloti[0].position.x, piloti[0].position.y + 2.62 + (1 - f) * 1.8, piloti[0].position.z + 0.08); cup.rotation.y = calma ? 0.3 : t * 0.9; }
    return nuovi;
  };
  return g;
}
