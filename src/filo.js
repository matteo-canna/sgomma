// Sulla pagina sicura del Mac (https con un certificato fatto in casa) Safari può accettare la pagina e rifiutare lo stesso il WebSocket.
// Questo fa le stesse cose passando da normali richieste: una risposta che resta aperta porta i messaggi al telefono, i comandi partono a gruppi.
const LOCAL = /^\d{1,3}(\.\d{1,3}){3}$/;
/** La pagina arriva dal Mac con la porta sicura, non dal sito. */
export const fromMac = (l = globalThis.location) => l?.protocol === 'https:' && LOCAL.test(l.hostname);

export class Filo {
  readyState = 0; bufferedAmount = 0; #url; #stop = new AbortController(); #queue = []; #busy = false;
  constructor(url) { this.#url = url.replace(/^ws/, 'http').replace('/ws/', '/filo/'); this.#listen(); }
  async #listen() {
    let code = 1006;
    try {
      const r = await fetch(this.#url, { cache: 'no-store', signal: this.#stop.signal }); if (!r.ok) throw new Error(`risposta ${r.status}`);
      const from = r.body.pipeThrough(new TextDecoderStream()).getReader(); let rest = '';
      for (;;) {
        const { done, value } = await from.read(); if (done) break;
        const lines = (rest + value).split('\n'); rest = lines.pop();
        for (const line of lines) {
          if (this.readyState > 1) return;
          if (line === 'aperto') { this.readyState = 1; this.onopen?.(); } else if (line.startsWith('chiuso ')) code = Number(line.slice(7)); else if (line) this.onmessage?.({ data: line });
        }
      }
    } catch { /* si chiude qui sotto */ }
    this.#end(code);
  }
  #end(code) { if (this.readyState === 3) return; this.readyState = 3; this.#queue = []; this.#stop.abort(); this.onclose?.({ code }); }
  send(text) { this.#queue.push(text); this.bufferedAmount += text.length; this.#flush(); }
  async #flush() {
    if (this.#busy || !this.#queue.length || this.readyState !== 1) return; this.#busy = true;
    const body = this.#queue.splice(0).join('\n');
    try { const r = await fetch(this.#url, { method: 'POST', body, headers: { 'content-type': 'text/plain' }, signal: this.#stop.signal }); if (!r.ok) throw new Error(`risposta ${r.status}`); this.bufferedAmount = this.#queue.reduce((n, t) => n + t.length, 0); }
    catch { return this.#end(1006); } finally { this.#busy = false; }
    this.#flush();
  }
  close() { if (this.readyState < 2) { this.readyState = 2; queueMicrotask(() => this.#end(1000)); } }
}
