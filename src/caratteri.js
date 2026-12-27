// Il carattere del gioco, uno solo per tutto: interfaccia, pulsanti, scritte dentro la scena. Ha solo maiuscole e un solo spessore. Lilita One resta nel logo del titolo.
// Se la prima richiesta si perde per strada il browser non la rifà da solo, e la partita resterebbe con le lettere sbagliate.
import lilita from '@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2?url';
import folle from './caratteri/folle.woff2?url';
import { insist } from './game/ricca/insisti.js';

async function ready(family, url, more) {
  let n = 0; await insist(async () => { const u = n++ ? `${url}?prova=${n}` : url; document.fonts.add(await new FontFace(family, `url(${u})`, more).load()); }).catch(() => {});
}
/** Per il telefono e per il Mac. */
export const fonts = () => Promise.all([ready('Folle', folle, { weight: '100 900' }), ready('Lilita One', lilita, { weight: '400' })]);
export const allFonts = fonts;
