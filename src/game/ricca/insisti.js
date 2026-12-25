/** Una richiesta persa per strada (il Wi-Fi di casa) non deve costare un intero mondo: si riprova, aspettando un po' di più ogni volta. */
export async function insist(ask, tries = 5, wait = 250) {
  for (let i = 1; ; i++) try { return await ask(); } catch (e) { if (i >= tries) throw e; await new Promise((r) => setTimeout(r, wait * i)); }
}
