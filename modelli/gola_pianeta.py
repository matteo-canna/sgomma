"""La gola sul mappamondo di Pianeta Terra: lo stesso canyon del gioco, in miniatura.
Uso: PIANTA=pianta.npz python3 modelli/gola.py <cartella vuota>   poi   python3 modelli/gola_pianeta.py pianta.npz <pianeta senza gola> src/pianeti/foresta
Serve: numpy scipy pillow. Il pianeta senza gola: git show 563f536:src/pianeti/foresta/<file>, oppure quello appena rifatto da modelli/albero/pianeta.py. Dopo: node scripts/lontani.mjs.
Tutto e' in radianti: `a` verso est, `b` verso nord dal centro della zona; le quote `h` sono frazioni del raggio, 0 e' il pelo dell'acqua."""
import base64, json, math, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree

CARTA, PRIMA, OUT = np.load(sys.argv[1]), sys.argv[2], sys.argv[3]; ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); rs = np.random.RandomState(11)
LAT, LON, SPAN = 16, -42, .60        # dove sta la zona (come PLACES in src/pianeta3d.js) e quanto e' grande
D = json.load(open(f'{PRIMA}/pianeta.json')); BASSO, ALTO = D['alto']; assert not D.get('altre'), 'serve il pianeta senza la gola'
ease = lambda v: (lambda t: t * t * (3 - 2 * t))(np.clip(v, 0, 1))
def assi(lat, lon): la, lo = math.radians(lat), math.radians(lon); B = np.array([math.cos(la) * math.sin(lo), math.sin(la), math.cos(la) * math.cos(lo)]); E = np.array([math.cos(lo), 0, -math.sin(lo)]); return B, E, np.cross(B, E)
B, E, N_ = assi(LAT, LON)

# ------------------------------------------------ dal gioco al globo
T = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import { makeTrack } from './src/game/track.js'; import { trackById } from './src/game/tracks.js'; const t = makeTrack(trackById('gola')); console.log(JSON.stringify({ x: [...t.x], z: [...t.z], y: [...t.hy], tx: [...t.tx], tz: [...t.tz], w: [...t.walls] }))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
X, Z, Y, TX, TZ, WALL = (np.array(T[k]) for k in ('x', 'z', 'y', 'tx', 'tz', 'w')); n = len(X); MX, MZ = (X.max() + X.min()) / 2, (Z.max() + Z.min()) / 2
SC = .425 / (np.hypot(X - MX, Z - MZ) + WALL * 1.2).max(); SU = SC * 1.55; LARGO = 1.2; WATER = float(CARTA['laguna'])
A_, B_, H_ = lambda x: (np.asarray(x) - MX) * SC, lambda z: -(np.asarray(z) - MZ) * SC, lambda y: (np.asarray(y) - WATER) * SU
PA, PB, PH, PW, RA, RB = A_(X), B_(Z), H_(Y), WALL * SC * LARGO, -TZ, -TX   # RA, RB: la destra di chi corre
HANG, HIGH, LOW, TUNNEL, GALLERY = (470, 700), (2375, 2785), (1352, 1424), (3424, 3530), (1800, 1882); M = np.arange(n); tratto = lambda *q: np.any([(M > a) & (M < b) for a, b in q], 0)
def punto(a, b, h): a, b, h = np.broadcast_arrays(*(np.asarray(v, float) for v in (a, b, h))); r = np.hypot(a, b); k = np.where(r > 1e-6, np.sin(r) / np.maximum(r, 1e-6), 1.); return (np.cos(r)[..., None] * B + (a * k)[..., None] * E + (b * k)[..., None] * N_) * (1 + h)[..., None]
def lungo(d, lat=0., alto=0.): i = np.round(np.asarray(d, float)).astype(int) % n; w = PW[i] * lat; return PA[i] + RA[i] * w, PB[i] + RB[i] * w, PH[i] + alto
def dove(P, q=(B, E, N_)): r = np.linalg.norm(P, axis=-1); p = P / r[..., None]; g = np.arccos(np.clip(p @ q[0], -1, 1)); a, b = p @ q[1], p @ q[2]; k = g / np.maximum(1e-6, np.hypot(a, b)); return a * k, b * k, g, r
aria = tratto(HANG, HIGH, LOW); posa = np.where(~aria & ~tratto(TUNNEL, GALLERY))[0]; strada = cKDTree(np.c_[PA, PB][posa]); tutta = cKDTree(np.c_[PA, PB])

# ------------------------------------------------ che cosa c'era prima, qui sotto
S = 1024; g = (np.arange(S) + .5) / S; U, V = np.meshgrid(g, g); GA, GB = (U - .5) * 2 * SPAN, (.5 - V) * 2 * SPAN; R = np.hypot(GA, GB); px = 2 * SPAN / S; PP = punto(GA, GB, 0.)
def foglio(nome, modo): return np.asarray(Image.open(f'{PRIMA}/{nome}.webp').convert(modo)).astype(float)
def leggi(im, u, v, giro): h, w = im.shape[:2]; c = [v * h - .5, u * w - .5]; f = lambda x: ndi.map_coordinates(np.pad(x, ((1, 1), (1, 1)), mode='wrap') if giro else x, [np.clip(c[0], 0, h - 1) + giro, c[1] + giro], order=1, mode='nearest'); return f(im) if im.ndim == 2 else np.stack([f(im[..., k]) for k in range(3)], -1)
qa, qb, qr, _ = dove(PP, assi(D['mappa'][0], D['mappa'][1])); s1 = D['mappa'][2]; m1 = 1 - ease((qr - s1 * .84) / (s1 * .13)); lu, lv = np.arctan2(PP[..., 0], PP[..., 2]) / (2 * math.pi) + .5, .5 - np.arcsin(PP[..., 1]) / math.pi
def sotto(globo, zona, modo): a, b = leggi(foglio(globo, modo), lu, lv, 1), leggi(foglio(zona, modo), .5 + qa / s1 / 2, .5 - qb / s1 / 2, 0); w = m1 if a.ndim == 2 else m1[..., None]; return a * (1 - w) + b * w
quota0 = ndi.gaussian_filter(sotto('rilievo', 'rilievo-mappa', 'L') / 255 * (ALTO - BASSO) + BASSO, 3); tinta0 = sotto('terra', 'mappa', 'RGB')

# ------------------------------------------------ il canyon: la pianta vera, con le sponde piu' basse dal lato di chi guarda
top, acqua = CARTA['quote'].astype(float), CARTA['acqua'].astype(float); X0, Z0, G = CARTA['angolo']; gx, gz = X0 + np.arange(top.shape[0]) * G, Z0 + np.arange(top.shape[1]) * G; XX, ZZ = np.meshgrid(gx, gz, indexing='ij')
colonne = np.zeros(top.shape, bool)
for x, z, _, r in CARTA['pilastri']: colonne |= np.hypot(XX - x, ZZ - z) < r + 5
top = np.where(ndi.binary_dilation(colonne, iterations=2), np.minimum(top, ndi.grey_opening(top, 21)), top)
gu, gv = (GA / SC + MX - X0) / G, (-GB / SC + MZ - Z0) / G; carta = lambda q, o=1: ndi.map_coordinates(q, [gu, gv], order=o, mode='nearest')
y = carta(top); ly = carta(acqua, 0); laguna = y < WATER; canale = (ly > -900) & (ly > y - .4) & ~laguna; terra_ = np.where(canale, ly, y)
q, i_ = strada.query(np.c_[GA.ravel(), GB.ravel()]); q = q.reshape(S, S); i_ = posa[i_].reshape(S, S); w = PW[i_]; nord = (GB - PB[i_]) / np.maximum(q, 1e-6)
ys = ndi.gaussian_filter(Y[i_], 9); su = np.maximum(terra_ - ys, 0); piu = su * (.30 + .70 * ease((nord + .35) / 1.1)); piu = np.where(ndi.gaussian_filter(tratto(TUNNEL, GALLERY).astype(float)[tutta.query(np.c_[GA.ravel(), GB.ravel()])[1]].reshape(S, S), 4) > .2, su, piu)
alt = H_(np.minimum(terra_, ys) + np.minimum(piu, 44)); m = ease(1.35 - (q - w * .92) / (9 * px)); alt = alt * (1 - m) + (PH[i_] - .0010) * m
ponte = cKDTree(np.c_[PA, PB][aria]).query(np.c_[GA.ravel(), GB.ravel()]); pd, pi = ponte[0].reshape(S, S), np.where(aria)[0][ponte[1]].reshape(S, S); m = (pd < PW[pi] * 1.35) & (q > w * 1.05); alt = np.where(m, np.minimum(alt, PH[pi] - .008), alt)   # sotto i ponti c'e' aria
laguna &= q > w * 1.04; giu = np.clip(ndi.distance_transform_edt(laguna) / 5, 0, 1); alt = np.where(laguna, np.minimum(alt, .004) * (1 - giu) - .016 * giu, np.maximum(alt, .0045)); alt = ndi.gaussian_filter(alt, 1.3)
fuori = ease((R - .432) / .060); alt = alt * (1 - fuori) + quota0 * fuori
def quota(a, b): return ndi.map_coordinates(alt, [np.atleast_1d((.5 - np.asarray(b) / SPAN / 2) * S - .5), np.atleast_1d((np.asarray(a) / SPAN / 2 + .5) * S - .5)], order=1, mode='nearest')

# ------------------------------------------------ colori
noise = lambda s, k: (lambda v: v / v.std())(ndi.gaussian_filter(np.random.RandomState(k).randn(S, S), s)); fine, grana, chiazze = noise(2.2, 1), noise(8, 2), noise(26, 3)
def tinta(c, k1=7, k2=6): return np.array(c, float) + (fine * k1 + grana * k2)[..., None]
def sopra(c, d, m): m = np.clip(m, 0, 1)[..., None]; return c * (1 - m) + d * m
out = sopra(tinta((92, 134, 56), 8, 8), tinta((132, 160, 66), 8, 8), ease(chiazze * .5 + .4)); ripido = np.hypot(*np.gradient(ndi.gaussian_filter(alt, 1.2), px)); fasce = .80 + .20 * np.sin(alt * 900 + grana * .9)
out = sopra(out, tinta((172, 142, 108), 9, 9) * fasce[..., None], ease((ripido - .55) / .55)); w0 = laguna | (canale & (q > w * 1.05) & (fuori < .5)); d1, d2 = ndi.distance_transform_edt(~w0), ndi.distance_transform_edt(w0)
out = sopra(out, tinta((196, 176, 124)), ease(1.2 - d1 / 5)); f = np.clip(d2 / 20, 0, 1)[..., None]; out = sopra(out, np.array([98, 206, 208.]) * (1 - f) + np.array([30, 138, 178.]) * f + grana[..., None] * 3, ndi.gaussian_filter(w0.astype(float), 1.1))
base = tinta((212, 170, 120), 9, 7) * (.94 + .06 * np.cos(q / w * 9))[..., None] * (1 - .28 * ease((q - w * .80) / (w * .16)))[..., None]; out = out * (1 - np.clip(1 - (q - w) / (6 * px), 0, 1) * (q > w) * .38)[..., None]; out = sopra(out, base, (w - q) / (1.6 * px) + .5)
cad = []                                                                 # le cascate: (a, b, verso, larghezza, da dove, fino a dove)
for x, z, faccia, largo in CARTA['cascate']:
    da, db = math.sin(faccia), -math.cos(faccia); t = np.arange(-6, 80, 1.) * SC; a, b = A_(x) + da * t, B_(z) + db * t; h = quota(a, b); u, v = np.clip(((a / SPAN / 2 + .5) * S).astype(int), 0, S - 1), np.clip(((.5 - b / SPAN / 2) * S).astype(int), 0, S - 1); k = np.where(w0[v, u])[0]
    if not len(k) or np.hypot(a[0], b[0]) > .47: continue
    k = k[0]; k0 = max(0, int(np.argmax(h[:k + 1]))); 
    if h[k0] - h[k] < .014: continue
    cad.append((a, b, h, k0, min(k + 3, len(t) - 1), da, db, max(largo, 13) * SC * 1.25)); r = np.hypot(GA - a[k + 2 if k + 2 < len(a) else k], GB - b[k + 2 if k + 2 < len(a) else k]); out = sopra(out, np.full(3, 246.) * np.ones((S, S, 1)), ease(1.25 - r / (max(largo, 13) * SC * .95)) * .9 * w0)
out = sopra(out, tinta0, fuori); Image.fromarray(np.clip(out, 0, 255).astype('u1')).save(f'{OUT}/mappa-2.webp', quality=72, method=6)
Image.fromarray(np.clip((alt - BASSO) / (ALTO - BASSO) * 255, 0, 255).round().astype('u1')).resize((512, 512), Image.LANCZOS).save(f'{OUT}/rilievo-2.webp', quality=92, method=6)

# ------------------------------------------------ forme
pezzi = []                                                                # (vertici, colori con segno, triangoli)
def metti(P, C, I, segno=0, su=1):
    """`su`: 1 = la faccia guarda il cielo, -1 = il suolo, 0 = forma chiusa, che guarda fuori. Le ombre del gioco sbagliano se e' al contrario."""
    P = np.asarray(P, float).reshape(-1, 3); I = np.asarray(I, int).reshape(-1, 3); t = P[I]; nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); m = t.mean(1); verso = (nn * m).sum() * su if su else (nn * (m - P.mean(0))).sum(); I = I[:, ::-1] if verso < 0 else I
    C = np.broadcast_to(np.asarray(C, float), (len(P), 3)); pezzi.append((P, np.c_[np.clip(C, 0, 255), np.full(len(P), segno)], I))
def griglia(P, C, segno=0, chiusa=False, su=1):
    r, c = P.shape[:2]; i = np.arange(r * c).reshape(r, c); i = np.c_[i, i[:, :1]] if chiusa else i; q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, :-1], i[1:, 1:], i[:-1, 1:]], -1); metti(P, np.broadcast_to(np.asarray(C, float), (r, c, 3)).reshape(-1, 3) if np.ndim(C) > 1 else C, q, segno, su)
var = lambda c, s, k=10: np.asarray(c, float) + rs.randn(*s, 1) * k
def palo(a, b, h0, h1, r0, r1, c, lati=6, giri=2, bozze=0.):
    t = np.linspace(0, 1, giri)[:, None]; g = np.linspace(0, 2 * math.pi, lati, endpoint=False)[None]; r = (r0 + (r1 - r0) * t) * (1 + bozze * rs.randn(giri, lati)); griglia(punto(a + r * np.cos(g), b + r * np.sin(g), h0 + (h1 - h0) * t + 0 * g), var(c, (giri, lati)), 0, True, 0)
def nastro(d0, d1, prof, passo=9, k=8, su=1): d = np.linspace(d0, d1, max(2, int((d1 - d0) / passo) + 1)); L, H, C = zip(*prof); a, b, h = lungo(d[:, None], np.array(L)[None], np.array(H)[None]); griglia(punto(a, b, h), np.array(C, float)[None] * (1 - .20 * (np.arange(len(d)) % 2 if k > 10 else 0 * d))[:, None, None] + rs.randn(len(d), 1, 1) * k + rs.randn(len(d), len(L), 1) * 3, 0, False, su)
def scatola(d0, d1, l0, l1, h0, h1, c):
    P = np.array([[d, l, h] for d in (d0, d1) for l in (l0, l1) for h in (h0, h1)], float)
    for f in [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3), (0, 2, 6, 4)]: a, b, h = lungo(P[list(f), 0], P[list(f), 1], P[list(f), 2]); metti(punto(a, b, h), np.asarray(c, float) + rs.randn() * 6, [(0, 1, 2), (0, 2, 3)])
ASSI, LEGNO, SCURO, SASSO = (226, 180, 112), (150, 96, 52), (92, 58, 36), (178, 150, 116)
for d0, d1 in (HANG, HIGH, LOW):                                          # i ponti: assi chiare, sponde, pancia scura
    nastro(d0 - 8, d1 + 8, [(-1.04, .004, LEGNO), (-.97, .007, LEGNO), (-.93, .001, ASSI), (.93, .001, ASSI), (.97, .007, LEGNO), (1.04, .004, LEGNO)], 5, 11); nastro(d0 - 8, d1 + 8, [(-1.04, .004, SCURO), (-.9, -.005, SCURO), (.9, -.005, SCURO), (1.04, .004, SCURO)], 14, 5, -1)
for d in np.arange(HIGH[0] + 30, HIGH[1] - 10, 48.):                      # il viadotto sta su cavalletti di tronchi
    a1, b1, h1 = (float(v) for v in lungo(d, -.8, -.004)); a2, b2, h2 = (float(v) for v in lungo(d, .8, -.004)); z1, z2 = max(-.004, float(quota(a1, b1)[0])), max(-.004, float(quota(a2, b2)[0]))
    if min(np.min(np.hypot(PA[posa] - a, PB[posa] - b) - PW[posa]) for a, b in ((a1, b1), (a2, b2))) < .004: continue
    for a, b, h, z in ((a1, b1, h1, z1), (a2, b2, h2, z2)): palo(a, b, z - .004, h, .0052, .0042, LEGNO)
    for f in (.35, .72): u = np.array([[0, 0], [1, 1]]); hh = np.array([[0, .004], [0, .004]]) + (min(z1, z2) + (h1 - min(z1, z2)) * f); griglia(punto(a1 + (a2 - a1) * u, b1 + (b2 - b1) * u, hh), SCURO)
for l in (-1, 1):                                                         # il ponte sospeso: due portali e le funi
    d = np.linspace(HANG[0], HANG[1], 25)[:, None]; t = np.abs(((d - HANG[0]) / (HANG[1] - HANG[0]) * 3 + .5) % 1 - .5) * 2; a, b, h = lungo(d + np.zeros((1, 2)), l * 1.04, .007 + .026 * (1 - t) ** 2 + np.array([[0, .0028]])); griglia(punto(a, b, h), var((120, 84, 54), (25, 2), 6))
for d in (HANG[0], HANG[0] + 77, HANG[0] + 153, HANG[1]):
    for l in (-1.06, 1.06): a, b, h = (float(v) for v in lungo(d, l)); palo(a, b, max(-.004, float(quota(a, b)[0]) - .004), h + .036, .0056, .0044, SCURO)
    scatola(d - 2, d + 3, -1.12, 1.12, .029, .034, LEGNO)
gt = np.linspace(-.1, math.pi + .1, 13)[None]                             # le bocche della galleria e della grotta dietro la cascata
for (d0, d1), alto in ((TUNNEL, .019), (GALLERY, .034)):
    for d, v in ((d0, -1), (d1, 1)): a, b, h = lungo(np.full((2, 13), d) + v * 2., np.array([1., 1.55])[:, None] * np.cos(gt), np.array([1., 1.4])[:, None] * alto * np.sin(gt) - .002); griglia(punto(a, b, h), var(SASSO, (2, 13), 12)); a, b, h = lungo(np.full((2, 13), d) + v * 1., np.array([0., 1.02])[:, None] * np.cos(gt), np.array([0., 1.02])[:, None] * alto * np.sin(gt)); griglia(punto(a, b, h), (26, 24, 34))
    if d0 == TUNNEL[0]: continue                                          # sopra la galleria passa l'altra strada: la volta e' il terreno
    d = np.linspace(d0, d1, 9)[:, None]; k = 1 + rs.randn(9, 13) * .05; a, b, h = lungo(d + 0 * gt, 1.55 * np.cos(gt) * k, 1.4 * alto * np.sin(gt) * k - .003); C = np.where((np.sin(gt) > .8)[..., None], np.array([112, 146, 62.]), np.array(SASSO, float)) + rs.randn(9, 13, 1) * 12; griglia(punto(a, b, h), C)
for l in (-1.25, 1.02):                                                   # la partenza
    for d in (-6, 8): scatola(d, d + 5, l, l + .23, -.004, .036, LEGNO)
scatola(-8, 15, -1.3, 1.3, .034, .046, SCURO); scatola(-5, 12, -.85, .85, .046, .060, LEGNO)
for v in (-1, 1): a, b, h = lungo(np.array([[3.5, 3.5], [3.5 + v * 14] * 2]), np.array([[-1.05, 1.05]] * 2), np.array([[.082] * 2, [.056] * 2])); griglia(punto(a, b, h), var((46, 128, 128), (2, 2), 6))
cime = []                                                                 # i pilastri di roccia, con un ciuffo in cima
for x, z, yy, r in CARTA['pilastri']:
    a, b = float(A_(x)), float(B_(z)); d, i = tutta.query([a, b]); z0 = float(quota(a, b)[0]); r = r * SC * 1.05
    if d < PW[i] + r * 1.1 or math.hypot(a, b) > .43: continue
    h = max(z0 + .022, float(H_(yy)) * .92); palo(a, b, z0 - .006, h, r * 1.12, r * .92, SASSO, 7, 5, .09); g = np.linspace(0, 2 * math.pi, 7, endpoint=False)[None]; griglia(punto(a + np.array([[.9], [.05]]) * r * np.cos(g), b + np.array([[.9], [.05]]) * r * np.sin(g), h + np.array([[0.], [.003]]) + 0 * g), var((112, 146, 62), (2, 7)), 0, True); cime.append((a, b, h, r))

# ------------------------------------------------ via cio' che c'era in questa zona; il resto del pianeta non si tocca
B64 = lambda s, t: np.frombuffer(base64.b64decode(s), t); testo = lambda v: base64.b64encode(v.tobytes()).decode(); DENTRO = .485
def apri(d): return B64(d['v'], '<i2').reshape(3, -1).T / 32767 * d['s'], np.cumsum(B64(d['i'], '<i2').astype(int)).reshape(-1, 3)
def fuori_zona(v, i, c):
    """Tiene solo i pezzi staccati che non stanno nella zona."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    e = np.r_[i[:, :2], i[:, 1:]]; k, p = connected_components(coo_matrix((np.ones(len(e)), e.T), (len(v), len(v))), directed=False); r = dove(v)[2]; medio = np.bincount(p, r, k) / np.bincount(p, minlength=k); tieni = medio[p] > DENTRO; new = np.cumsum(tieni) - 1; j = i[tieni[i[:, 0]]]; return v[tieni], new[j], c[tieni]
v, i = apri(D['fissi']); v, i, c = fuori_zona(v, i, B64(D['fissi']['c'], 'u1').reshape(4, -1).T.astype(float)); pezzi.insert(0, (v, c, i))
posti = {k: B64(v, '<i2').reshape(9, -1).T.astype(float) for k, v in D['posti'].items()}; modelli = {k: v.copy() for k, v in posti.items()}; prima = {k: len(v) for k, v in posti.items()}
for k in posti:
    if k == 'nube': continue
    r = dove(posti[k][:, :3])[2]; posti[k] = posti[k][r > DENTRO + (.05 if k == 'monte' else 0)]

# ------------------------------------------------ bosco: verde, con qualche albero d'autunno; piu' giallo e rosso verso il bosco del Grande albero
nuovi = {k: [] for k in posti}; SELV = ('tondo', 'nuvola', 'ombrello', 'alto'); pieno = ndi.gaussian_filter(w0.astype(float), 3); pend = ndi.gaussian_filter(ripido, 2)
def riga(a, b, h, s, sy, c): return [*(punto(a, b, h) / 1.7 * 32767), rs.uniform(-1, 1) * 32767, s * 2 * 32767, sy * 2 * 32767, *c]
def libero(a, b, r): d, i = tutta.query(np.c_[a, b]); u, v = np.clip(((a / SPAN / 2 + .5) * S).astype(int), 0, S - 1), np.clip(((.5 - b / SPAN / 2) * S).astype(int), 0, S - 1); return (d > PW[i] * 1.12 + r) & (pieno[v, u] < .1) & (np.hypot(a, b) < DENTRO) & (pend[v, u] < 1.1) & (quota(a, b) > .003)
VERDI, CALDI = [(70, 128, 56), (92, 150, 62), (56, 112, 60), (118, 164, 70)], [(238, 186, 70), (232, 150, 48), (214, 92, 34), (196, 60, 34)]; prova = rs.uniform(-DENTRO, DENTRO, (24000, 2)); prova = prova[libero(prova[:, 0], prova[:, 1], .009)]; presi = np.zeros((0, 2))
for a, b in prova:
    if len(presi) >= 470: break
    if len(presi) and ((presi - (a, b)) ** 2).sum(1).min() < .0205 ** 2: continue
    presi = np.r_[presi, [(a, b)]]; k = SELV[rs.randint(4)]; m = modelli[k][rs.randint(len(modelli[k]))]; caldo = rs.rand() < .22 + .5 * ease((math.hypot(a, b) - .36) / .12); c = np.array((CALDI if caldo else VERDI)[rs.randint(4)]) + rs.randint(-10, 11, 3); nuovi[k].append(riga(a, b, float(quota(a, b)[0]) - .002, m[4] / 65534, m[5] / 65534, c))
for k, (a, b, h, r) in enumerate(cime): nuovi['chioma'].append(riga(a, b, h + .004, .0165, .0130, (CALDI if k % 3 == 0 else VERDI)[rs.randint(4)]))
def insieme(k): q = np.concatenate([posti[k], np.array(nuovi[k]).reshape(-1, 9)]); return q[rs.permutation(len(q))] if k in SELV else q   # mescolati: il telefono disegna solo i primi, e cosi' il bosco si dirada dappertutto
D['posti'] = {k: testo(np.clip(np.round(insieme(k)), -32767, 32767).astype('<i2').T.copy()) for k in posti}

# ------------------------------------------------ cascate, lanterne e fine
v, i = apri(D['cascate']); v, i, u = fuori_zona(v, i, B64(D['cascate']['u'], 'u1').reshape(2, -1).T.astype(float)); V_, I_, U_, k = [v], [i], [u], len(v)
for a, b, h, k0, k1, da, db, largo in cad:
    t = np.linspace(k0, k1, 8).round().astype(int); s = np.linspace(-.5, .5, 4)[None]; hh = np.maximum.accumulate(h[t][::-1])[::-1]; hh = np.maximum(hh, .001) + .0035; A = a[t][:, None] + db * s * largo + da * .003; Bb = b[t][:, None] - da * s * largo + db * .003
    j = np.arange(32).reshape(8, 4) + k; q = np.stack([j[:-1, :-1], j[1:, :-1], j[1:, 1:], j[:-1, :-1], j[1:, 1:], j[:-1, 1:]], -1).reshape(-1, 3); V_.append(punto(A, Bb, hh[:, None] + 0 * s).reshape(-1, 3)); I_.append(q); U_.append(np.stack([(s + .5) * 255 + 0 * A, np.linspace(255, 0, 8)[:, None] + 0 * s], -1).reshape(-1, 2)); k += 32
def chiudi(v, i, **more): s = round(float(np.abs(v).max()) * 1.0001, 6); d = np.diff(i.ravel(), prepend=0); assert np.abs(d).max() < 32768; return dict(s=s, v=testo(np.round(v / s * 32767).astype('<i2').T.copy()), **{k: testo(np.round(w).astype('u1').T.copy()) for k, w in more.items()}, i=testo(d.astype('<i2')))
D['cascate'] = chiudi(np.concatenate(V_), np.concatenate(I_), u=np.concatenate(U_)); base = np.cumsum([0] + [len(p[0]) for p in pezzi]); D['fissi'] = chiudi(np.concatenate([p[0] for p in pezzi]), np.concatenate([p[2] + o for p, o in zip(pezzi, base)]), c=np.concatenate([p[1] for p in pezzi]))
l = B64(D['luci'], '<i2').reshape(3, -1).T / 32767 * 1.7; l = l[dove(l)[2] > DENTRO]; nuove = [punto(*lungo(np.array([d]), s, .012))[0] for d in np.r_[0:n:92] if not tratto(TUNNEL, GALLERY)[d] for s in (-1.05, 1.05)]; D['luci'] = testo(np.round(np.concatenate([l, nuove]) / 1.7 * 32767).astype('<i2').T.copy())
D['altre'] = [[LAT, LON, SPAN]]; open(f'{OUT}/pianeta.json', 'w').write(json.dumps(D, separators=(',', ':')))
for f in ('terra', 'rilievo', 'mappa', 'rilievo-mappa'): os.path.abspath(PRIMA) != os.path.abspath(OUT) and open(f'{OUT}/{f}.webp', 'wb').write(open(f'{PRIMA}/{f}.webp', 'rb').read())
print('fissi', base[-1], 'punti; alberi prima', prima, 'adesso', {k: len(posti[k]) + len(nuovi[k]) for k in posti}, '; cascate', len(cad), 'pilastri', len(cime), '; cartella', round(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) / 1000), 'KB')
