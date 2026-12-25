import assert from 'node:assert/strict';
import test from 'node:test';

globalThis.document ??= { addEventListener() {}, visibilityState: 'visible' };
globalThis.window ??= { addEventListener() {} };
const busy = (ms) => { const end = Date.now() + ms; while (Date.now() < end); };
/** Come nel browser: la risposta della rete è un messaggio in coda, che passa dopo i timer già scaduti. */
function fakeSocket(answerMs) {
  return class { constructor() { this.readyState = 0; if (answerMs !== null) setTimeout(() => setImmediate(() => { if (this.readyState === 0) { this.readyState = 1; this.onopen(); } }), answerMs); } close() { if (this.readyState < 2) { this.readyState = 3; setImmediate(() => this.onclose({ code: 1006 })); } } send() {} };
}
const { connect } = await import('../src/net.js');
const run = (Socket, during = () => {}) => new Promise((done) => {
  globalThis.WebSocket = Socket; const seen = [];
  const link = connect('ws://x', { slowMs: 240, maxFirstMs: 280, onmessage() {}, onstate: (s) => { seen.push(s); if (s.on || s.final) { link.close(); done(seen); } } }); during();
});

test('se il Mac è impegnato a costruire il mondo, la rete non viene data per morta', async () => {
  const seen = await run(fakeSocket(40), () => busy(600));
  assert.equal(seen.at(-1).on, true); assert.equal(seen.length, 1);
});
test('una rete che davvero non risponde viene ancora lasciata perdere', async () => {
  const seen = await run(fakeSocket(null)); assert.equal(seen.at(-1).final, true);
});
