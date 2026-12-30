// La rete mobile: una connessione che tace senza chiudersi si sostituisce senza perdere il controller.
import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';

globalThis.document ??= { addEventListener() {}, visibilityState: 'visible' };
globalThis.window ??= { addEventListener() {} };
const { BEAT, QUIET, connect } = await import('../src/net.js');
const dorme = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** Un ponte finto: `beats` = sa rispondere al battito. Le connessioni si possono far tacere, e la nuova fa chiudere la vecchia come sul ponte vero. */
function bridge({ beats = true } = {}) {
  const all = [];
  class Sock {
    constructor() { this.readyState = 0; this.bufferedAmount = 0; this.sent = []; this.mute = false; all.push(this); setTimeout(() => { if (this.readyState) return; this.readyState = 1; for (const o of all) if (o !== this && o.readyState === 1) o.shut(4006); this.onopen?.(); }, 30); }
    send(d) { this.sent.push(d); if (d === BEAT.ask && beats && !this.mute) setTimeout(() => this.readyState === 1 && this.onmessage?.({ data: BEAT.reply }), 10); }
    shut(code) { if (this.readyState > 1) return; this.readyState = 3; this.onclose?.({ code }); }
    close() { this.shut(1000); }
  }
  globalThis.WebSocket = Sock; return all;
}
const links = []; afterEach(() => { for (const l of links.splice(0)) l.close(); }); // anche se una prova va male
const start = (opts) => { const all = bridge(opts), seen = [], link = connect('ws://x', { calm: opts?.calm, slowMs: 3600, patient: 300, onmessage() {}, onstate: (s) => seen.push(s) }); links.push(link); return { all, seen, link }; };

test('una connessione morta in silenzio si cambia, e nel frattempo nessuno risulta scollegato', async () => {
  const { all, seen, link } = start(); await dorme(800); assert.ok(link.beats() && link.fine()); all[0].mute = true; await dorme(QUIET.dead + 900);
  assert.equal(all.length, 2, 'una sola di scorta'); assert.equal(all[0].readyState, 3); assert.ok(link.fine()); assert.deepEqual(seen.map((s) => s.on), [true, true]); assert.ok(link.send({ t: 'in' })); assert.ok(all[1].sent.some((d) => d.includes('in'))); link.close();
});
test('la vecchia chiusa dal ponte perché è entrata la nostra nuova non è «aperto in un\'altra scheda»', async () => {
  const { all, seen, link } = start(); await dorme(700); link.renew(); await dorme(200); assert.equal(all.length, 2); assert.ok(!seen.some((s) => s.final)); link.close();
});
test('un\'altra scheda che prende il posto ferma davvero', async () => { const { all, seen, link } = start(); await dorme(200); all[0].shut(4006); await dorme(50); assert.equal(seen.at(-1).final, true); assert.equal(seen.at(-1).code, 4006); link.close(); });
test('con un ponte che non conosce il battito non si cambia connessione per niente', async () => { const { all, link } = start({ beats: false }); await dorme(QUIET.dead + 1000); assert.equal(all.length, 1); assert.ok(link.fine()); assert.ok(!link.busy()); link.close(); });
test('mentre la rete tace non si mettono in coda comandi vecchi', async () => { const { all, link } = start(); await dorme(800); assert.ok(!link.busy()); all[0].mute = true; await dorme(QUIET.slow + 400); assert.ok(link.busy()); link.close(); });
test('se cade del tutto ci si ricollega da capo', async () => { const { all, seen, link } = start(); await dorme(200); all[0].shut(1006); assert.equal(seen.at(-1).on, false); await dorme(700); assert.equal(seen.at(-1).on, true); assert.equal(all.length, 2); link.close(); });
const asks = (sock) => sock.sent.filter((d) => d === BEAT.ask).length;
test('se dal ponte arriva già altro non si chiede niente: ogni messaggio pesa sul limite del giorno', async () => {
  const { all, link } = start(); await dorme(700); const before = asks(all[0]), chat = setInterval(() => all[0].onmessage({ data: '{"t":"m"}' }), 60); await dorme(1700); clearInterval(chat); assert.equal(asks(all[0]), before); assert.ok(link.fine() && !link.busy());
  all[0].mute = true; await dorme(QUIET.dead + 1300); assert.equal(all.length, 2, 'se poi tace ce ne si accorge lo stesso'); link.close();
});
test('quando va tutto bene si chiede di rado, e una connessione morta si scopre comunque', async () => {
  const { all, link } = start({ calm: () => true }); await dorme(700); const before = asks(all[0]); await dorme(2200); assert.equal(asks(all[0]), before); assert.ok(link.fine() && !link.busy(), 'il silenzio voluto non è una rete ferma');
  all[0].mute = true; await dorme(3300); assert.equal(all.length, 2); link.close();
});
test('finita la calma, il silenzio di prima non fa cambiare connessione', async () => {
  let calm = true; const { all, link } = start({ calm: () => calm }); await dorme(3000); calm = false; await dorme(120); assert.ok(link.fine() && !link.busy()); await dorme(900); assert.equal(all.length, 1); link.close();
});
test('il ponte viene a sapere quante domande sono passate', async () => {
  const { tell, every } = BEAT; Object.assign(BEAT, { tell: 3, every: 60, heard: 40 }); const { all, link } = start(); await dorme(900); Object.assign(BEAT, { tell, every, heard: 250 });
  const told = all[0].sent.filter((d) => d === '?3').length; assert.ok(told >= 1 && told <= asks(all[0]) / 3, `${told} su ${asks(all[0])}`); link.close();
});
