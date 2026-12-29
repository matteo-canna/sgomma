// La voce della radio, sul Mac: legge ad alta voce le frasi brevi con una voce italiana del computer. Se non c'è, restano scritte.
// Solo voci installate sul computer: quelle che passano da internet manderebbero fuori i nomi di chi gioca.
const BELLE = /alice|federica|emma|paola|luca|cosimo/i;
let voce, sto = 0;
const parla = () => globalThis.speechSynthesis;
/** La voce italiana migliore fra quelle installate, o null. */
export function scegli(list) {
  const it = list.filter((v) => /^it\b/i.test(v.lang) && v.localService); const voto = (v) => (/premium|enhanced|migliorat/i.test(`${v.name} ${v.voiceURI}`) ? 4 : 0) + (BELLE.test(v.name) ? 2 : 0) + (v.default ? 1 : 0);
  return it.sort((a, b) => voto(b) - voto(a))[0] ?? null;
}
const trova = () => { try { voce = scegli(parla()?.getVoices() ?? []); } catch { voce = null; } return voce; };
try { parla()?.addEventListener?.('voiceschanged', trova); } catch { /* niente voce */ }
export const haVoce = () => !!(voce ?? trova());
/** Legge `testo`. Se sta già parlando vince il messaggio più importante. Vero se l'ha preso in carico. */
export function di(testo, peso = 1, volume = 1) {
  const s = parla(); if (!s || volume <= 0 || !haVoce()) return false; if (s.speaking || s.pending) { if (peso <= sto) return false; s.cancel(); }
  const u = new SpeechSynthesisUtterance(testo); u.voice = voce; u.lang = voce.lang; u.rate = 1.12; u.pitch = 0.95; u.volume = volume; sto = peso; u.onend = u.onerror = () => { sto = 0; }; s.speak(u); return true;
}
export const zitto = () => { try { sto = 0; parla()?.cancel(); } catch { /* niente voce */ } };
