// Un nome usato e mai dichiarato non ferma la build: si scopre solo quando quella riga gira, a partita aperta. È successo unendo due rami (`count`, il vecchio conteggio dei voti), e i telefoni non entravano più.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { parseAst } from 'rolldown/parseAst';

const root = new URL('../', import.meta.url);
const CASA = new Set(`undefined NaN Infinity arguments window self document location navigator history screen localStorage sessionStorage indexedDB caches matchMedia getComputedStyle devicePixelRatio innerWidth innerHeight scrollTo
  addEventListener removeEventListener dispatchEvent requestAnimationFrame cancelAnimationFrame isSecureContext visualViewport Image Audio AudioContext OfflineAudioContext Option FileReader IntersectionObserver ResizeObserver MutationObserver
  MediaRecorder MediaStream RTCPeerConnection VideoFrame ImageCapture BarcodeDetector OffscreenCanvas createImageBitmap Element HTMLElement HTMLCanvasElement HTMLVideoElement HTMLImageElement Node NodeFilter DOMMatrix CSS
  FontFace PointerEvent KeyboardEvent DeviceOrientationEvent DeviceMotionEvent ScreenOrientation SpeechSynthesisUtterance speechSynthesis Worker ServiceWorkerGlobalScope clients skipWaiting registration WebSocketPair DurableObject HTMLRewriter
  confirm alert print open close focus name top parent`.split(/\s+/));
const nomi = (p, out) => { if (!p) return; switch (p.type) { case 'Identifier': out.add(p.name); break; case 'ObjectPattern': for (const q of p.properties) nomi(q.type === 'RestElement' ? q.argument : q.value, out); break; case 'ArrayPattern': for (const q of p.elements) nomi(q, out); break; case 'AssignmentPattern': nomi(p.left, out); break; case 'RestElement': nomi(p.argument, out); } };
/** I nomi che un file usa senza averli mai dichiarati, da nessuna parte. */
function orfani(text) {
  const had = new Set(), used = new Set();
  const walk = (n, up, key) => {
    if (Array.isArray(n)) { for (const x of n) walk(x, up, key); return; } if (!n || typeof n.type !== 'string' || n.type === 'ImportAttribute') return;
    if (n.type === 'VariableDeclarator') nomi(n.id, had); if (/Function/.test(n.type)) { if (n.id) had.add(n.id.name); for (const p of n.params) nomi(p, had); } if (/^Class/.test(n.type) && n.id) had.add(n.id.name); if (n.type === 'CatchClause') nomi(n.param, had); if (/^Import.*Specifier$/.test(n.type)) { had.add(n.local.name); return; }
    if (n.type === 'Identifier') { const nome = (up.type === 'MemberExpression' && key === 'property' && !up.computed) || (/^(Property|MethodDefinition|PropertyDefinition)$/.test(up.type) && key === 'key' && !up.computed) || /^(LabeledStatement|BreakStatement|ContinueStatement|ExportSpecifier|MetaProperty)$/.test(up.type); if (!nome) used.add(n.name); return; }
    for (const [k, v] of Object.entries(n)) if (v && typeof v === 'object') walk(v, n, k);
  };
  walk(parseAst(text), null, ''); return [...used].filter((x) => !had.has(x) && !CASA.has(x) && !(x in globalThis));
}
test('nomi: la prova trova davvero un nome mai dichiarato', () => { assert.deepEqual(orfani('const a = ({ b }, [c]) => { for (const d of c) if (count) b.count = { count: d }; }; a();'), ['count']); });
test('nomi: nel gioco nessun file usa un nome che non esiste', () => {
  for (const dir of ['src/', 'shared/', 'server/']) for (const f of readdirSync(new URL(dir, root), { recursive: true })) if (f.endsWith('.js')) assert.deepEqual(orfani(readFileSync(new URL(dir + f, root), 'utf8')), [], dir + f);
});
