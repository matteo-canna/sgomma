import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PODIO, TETTO, accredita, portafoglio } from '../shared/monete.js';

globalThis.addEventListener ??= () => {};
const { borsa } = await import('../src/pad/borsa.js');
const calma = () => new Promise((ok) => setImmediate(ok));
/** Un telefono con la sua memoria e un server che si può spegnere. */
function telefono(inizio = 0) {
  const mem = new Map(), conto = new Map(), t = { rete: true, chiamate: 0, mem, conto }; conto.set('anna', portafoglio({ monete: inizio }));
  const salvaMonete = async (id, e) => { t.chiamate++; await calma(); if (!t.rete) throw new Error('rete'); const w = accredita(conto.get(id) ?? portafoglio(null), e); conto.set(id, w); return w.monete; };
  t.nuova = () => borsa((k, v) => (v === undefined ? mem.get(k) ?? null : void mem.set(k, v)), () => ({ salvaMonete })); return t;
}
const finito = async () => { for (let i = 0; i < 12; i++) await calma(); };

test('borsa: lo schermo ripete la stessa gara, e le monete arrivano una volta sola', async () => {
  const t = telefono(100), b = t.nuova(); b.apri({ id: 'anna', monete: 100 }); for (let i = 0; i < 5; i++) b.gara({ id: 'g1', pista: 9, posto: 1, di: 4 }); assert.equal(b.saldo, 109 + PODIO[0]); await finito();
  assert.equal(t.chiamate, 1); assert.equal(t.conto.get('anna').monete, 139); assert.equal(b.saldo, 139);
});
test('borsa: senza rete restano sul telefono, anche dopo averlo riacceso, e partono dopo', async () => {
  const t = telefono(); t.rete = false; let b = t.nuova(); b.apri({ id: 'anna', monete: 0 }); b.gara({ id: 'g1', pista: 5, posto: null, di: 4 }); b.gara({ id: 'g2', pista: 7, posto: 3, di: 4 }); await finito(); assert.equal(b.saldo, 12 + PODIO[2]); assert.equal(t.conto.get('anna').monete, 0);
  t.rete = true; b = t.nuova(); b.apri({ id: 'anna', monete: 0 }); assert.equal(b.saldo, 12 + PODIO[2]); await finito(); assert.equal(t.conto.get('anna').monete, 12 + PODIO[2]); b.gara({ id: 'g1', pista: 5, posto: null, di: 4 }); await finito(); assert.equal(b.saldo, 12 + PODIO[2]);
});
test('borsa: ogni profilo ha la sua, e una gara da zero monete non si manda', async () => {
  const t = telefono(), b = t.nuova(); b.gara({ id: 'g0', pista: 3 }); assert.equal(b.saldo, 0); b.apri({ id: 'anna', monete: 0 }); b.gara({ id: 'g1', pista: 0, posto: 4, di: 4 }); await finito(); assert.equal(t.chiamate, 0);
  b.gara({ id: 'g2', pista: 8 }); b.apri({ id: 'luca', monete: 40 }); assert.equal(b.saldo, 40); await finito(); assert.equal(b.saldo, 40); b.apri({ id: 'anna', monete: t.conto.get('anna').monete }); await finito(); assert.equal(b.saldo, 8); assert.equal(t.conto.get('luca'), undefined);
});
test('borsa: a 999 ci si ferma', async () => { const t = telefono(990), b = t.nuova(); b.apri({ id: 'anna', monete: 990 }); b.gara({ id: 'g', pista: 50, posto: 1, di: 8 }); assert.equal(b.saldo, TETTO); await finito(); assert.equal(b.saldo, TETTO); });
