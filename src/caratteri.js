// I caratteri del gioco. Saira serve all'interfaccia; Lilita One è dipinta dentro la scena (striscione, targhe).
// Se la prima richiesta si perde per strada il browser non la rifà da solo, e la partita resterebbe con le lettere sbagliate.
import lilita from '@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2?url';
import saira from '@fontsource-variable/saira/files/saira-latin-wdth-normal.woff2?url';
import { insist } from './game/ricca/insisti.js';

async function ready(family, url, more) {
  let n = 0; await insist(async () => { const u = n++ ? `${url}?prova=${n}` : url; document.fonts.add(await new FontFace(family, `url(${u})`, more).load()); }).catch(() => {});
}
const text = () => ready('Saira Variable', saira, { weight: '100 900', stretch: '50% 125%' });
/** Per il telefono: interfaccia e carattere del titolo 3D. */
export const fonts = () => Promise.all([text(), ready('Lilita One', lilita, { weight: '400' })]);
/** Per il Mac: anche il carattere dipinto nella scena. */
export const allFonts = () => fonts();
