import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeRecorder, makeTrail, readRecord } from '../src/game/record.js';
test('record: la traiettoria torna uguale, anche quando il kart si gira', () => {
  const k = { x: 0, z: 0, h: 0, y: 0, done: null }, r = makeRecorder(k), real = (t) => ({ x: Math.sin(t * 0.1) * 300, z: t * 9 - 300, h: t * 0.9, y: Math.max(0, Math.sin(t * 3)) * 3 }); for (let t = -2; t < 60; t += 1 / 60) { Object.assign(k, real(t)); r.step(t); }
  const text = r.pack(), trail = makeTrail(text); assert.ok(text.length < 8000, `${text.length}`);
  for (let t = 1; t < 58; t += 0.37) { const a = trail(t), b = real(t); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.2, `${t}`); assert.ok(Math.abs(Math.atan2(Math.sin(a.h - b.h), Math.cos(a.h - b.h))) < 0.06); } assert.equal(trail(61), null);
});
test('record: un salvataggio rovinato non blocca il gioco', () => { for (const bad of [null, '', '{', '{}', '{"t":3}', '{"t":"x","data":"aaaa"}']) assert.equal(readRecord(bad), null); });
