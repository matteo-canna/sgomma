// I caratteri del gioco sono anche dipinti dentro la scena (striscione, targhe): se la prima richiesta
// si perde per strada il browser non la rifà da solo, e la partita resterebbe con le lettere sbagliate.
import lilita from '@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2?url';
import nunito from '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2?url';
import { insist } from './game/ricca/insisti.js';

async function ready(family, url, weight) {
  try { if ((await document.fonts.load(`${weight.split(' ')[0]} 40px '${family}'`)).length) return; } catch { /* si riprova qui sotto */ }
  let n = 0; await insist(async () => document.fonts.add(await new FontFace(family, `url(${url}?prova=${++n})`, { weight }).load())).catch(() => {});
}
/** Si aspetta solo il carattere dei titoli; quello dei testi arriva quando arriva. */
export function fonts() { ready('Nunito Variable', nunito, '200 1000'); return ready('Lilita One', lilita, '400'); }
