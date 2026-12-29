# La zona del Grande albero sul mappamondo di Pianeta Terra: la stessa pista del gioco, in miniatura.
#   python3 modelli/albero/pianeta.py pista.json <cartella del pianeta di prima> src/pianeti/foresta     serve: numpy scipy pillow
# Il pianeta di prima (git show 95de72e:src/pianeti/foresta/...) dà il resto del globo, i modelli degli alberi e le montagne con le cascate.
# Sul mappamondo tutto è in radianti: `a` verso est, `b` verso nord dal centro della zona; le quote `h` sono frazioni del raggio.
import base64, io, json, math, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt
from scipy.spatial import cKDTree

PISTA, PRIMA, OUT = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
D = json.load(open(f'{PRIMA}/pianeta.json')); rs = np.random.RandomState(5)
la, lo, SPAN = math.radians(D['mappa'][0]), math.radians(D['mappa'][1]), D['mappa'][2]; BASSO, ALTO = D['alto']
B = np.array([math.cos(la) * math.sin(lo), math.sin(la), math.cos(la) * math.cos(lo)]); E = np.array([math.cos(lo), 0, -math.sin(lo)]); N = np.cross(B, E)

# ------------------------------------------------ dal gioco al globo
X, Z, Y, HALF, WALL, TX, TZ = (np.array(PISTA[k]) for k in ('x', 'z', 'y', 'half', 'wall', 'tx', 'tz')); LAND = np.array(PISTA['land']); n = len(X)
SC = .69 * 2 * SPAN / np.ptp(X); MID = ((X.max() + X.min()) / 2, (Z.max() + Z.min()) / 2); CA, CB = -.018 * 2 * SPAN, -.085 * 2 * SPAN; SU = SC * 1.35; LARGO = 1.22; SUOLO = .036
A_ = lambda x: (np.asarray(x) - MID[0]) * SC + CA
B_ = lambda z: -(np.asarray(z) - MID[1]) * SC + CB
PA, PB = A_(X), B_(Z); PH = SUOLO + Y * SU; PW = WALL * SC * LARGO; RA, RB = -TZ, -TX   # RA, RB: la destra di chi corre
def direzione(a, b): r = np.hypot(a, b); k = np.where(r > 1e-6, np.sin(r) / np.maximum(r, 1e-6), 1.); return np.cos(r)[..., None] * B + (a * k)[..., None] * E + (b * k)[..., None] * N
def punto(a, b, h): a, b, h = np.broadcast_arrays(*(np.asarray(v, float) for v in (a, b, h))); return direzione(a, b) * (1 + h)[..., None]
def lungo(d, lat=0., alto=0.):
    """Un punto della strada: `lat` in larghezze di strada (1 = barriera), `alto` sopra il fondo."""
    i = np.clip(np.round(np.asarray(d, float)).astype(int), 0, n - 1); w = PW[i] * lat; return PA[i] + RA[i] * w, PB[i] + RB[i] * w, PH[i] + alto
def dove(P): r = np.linalg.norm(P, axis=1); p = P / r[:, None]; q = np.arccos(np.clip(p @ B, -1, 1)); a, b = p @ E, p @ N; k = q / np.maximum(1e-6, np.hypot(a, b)); return a * k, b * k, q, r

a_terra = np.r_[0:1100, 2860:n]                                         # i tratti appoggiati al prato
strada = cKDTree(np.stack([PA, PB], -1)[a_terra]); tutta = cKDTree(np.stack([PA, PB], -1))
ALBERO = (float(A_(380.)), float(B_(40.))); TRONCO = 70 * SC; GROTTA = (598, 925); LOG = (372, 545)

# ------------------------------------------------ terreno e disegno
im = np.asarray(Image.open(f'{PRIMA}/mappa.webp').convert('RGB')).astype(float); T = im.shape[0]; g = (np.arange(T) + .5) / T; U, V = np.meshgrid(g, g); GA, GB = (U - .5) * 2 * SPAN, (.5 - V) * 2 * SPAN
acqua0 = (im[..., 2] > im[..., 0] * 1.35) & (im[..., 2] > 80); terra0 = (im[..., 0] > 125) & (im[..., 0] > im[..., 2] * 1.75) & (im[..., 0] < im[..., 1] * 1.55); terra0 = gaussian_filter(terra0.astype(float), 5) > .55
sasso0 = gaussian_filter((np.abs(im[..., 0] - im[..., 2]) < 42).astype(float) * ~acqua0, 3) > .4
q, i_ = strada.query(np.stack([GA, GB], -1).reshape(-1, 2)); q = q.reshape(T, T); i_ = a_terra[i_].reshape(T, T); px = 2 * SPAN / T
ril0 = np.asarray(Image.open(f'{PRIMA}/rilievo-mappa.webp').convert('L').resize((T, T), Image.BICUBIC)).astype(float) / 255 * (ALTO - BASSO) + BASSO; monte = gaussian_filter((ril0 > .085).astype(float), 2) > .3
lago = (acqua0 & (V < .235) & (U > .3)) | ((np.abs(U - .60) / .33) ** 2.6 + (np.abs(V - .165) / .062) ** 2.2 < 1); lago &= q > PW[i_] + 10 * px; lago &= ~monte; lago = gaussian_filter(lago.astype(float), 5) > .5
# il prato vecchio copre strada, lago e sassi di prima: si copia da dove l'erba c'è già
buono = ~(gaussian_filter((acqua0 | terra0 | sasso0).astype(float), 7) > .06) & ~monte; peso = gaussian_filter(buono.astype(float), 4) * buono; col = im * peso[..., None]; som = peso.copy()
for k in range(60):
    if (som > .2).all(): break
    sx, sy = rs.randint(-420, 420, 2); m = np.roll(peso, (sy, sx), (0, 1)) * np.clip(1 - som, 0, 1); m = np.where(m > .03, m, 0); col += np.roll(im, (sy, sx), (0, 1)) * m[..., None]; som += m
prato = col / np.maximum(som, 1e-3)[..., None]; tieni = gaussian_filter((monte | ((U > .985) | (V > .985) | (U < .012) | (V < .012))).astype(float), 6)[..., None]; prato = prato * (1 - tieni) + im * tieni
noise = lambda s, k: (lambda v: v / v.std())(gaussian_filter(np.random.RandomState(k).randn(T, T), s)); fine, grana = noise(3, 1), noise(9, 2)
def stendi(c, m): m = m[..., None]; return c * (1 - m) + m * 0 + 0
def tinta(base, k1=7, k2=6): return np.array(base, float) + (fine * k1 + grana * k2)[..., None]
riva = np.clip(1 - np.abs(distance_transform_edt(~lago) - 3) / 6, 0, 1) * ~lago; fondo = np.clip(distance_transform_edt(lago) / 26, 0, 1); out = prato * (1 - riva[..., None]) + tinta((206, 176, 120)) * riva[..., None]
blu = np.array([86, 176, 184.]) * (1 - fondo[..., None]) + np.array([26, 120, 152.]) * fondo[..., None] + grana[..., None] * 2.5; m = np.clip(gaussian_filter(lago.astype(float), 1.2), 0, 1)[..., None]; out = out * (1 - m) + blu * m
STRADA = dict(terra=(198, 152, 84), pietra=(150, 148, 156), legno=(214, 168, 104)); w = PW[i_]; base = np.zeros((T, T, 3))
for k, c in STRADA.items(): base += (LAND[i_] == k)[..., None] * tinta(c, 9, 7)
base = np.where(base.sum(-1, keepdims=True) > 0, base, tinta(STRADA['terra'], 9, 7)); base *= (.93 + .07 * np.cos(q / w * 9))[..., None]; bordo = np.clip((q - w * .80) / (w * .16), 0, 1)[..., None]; base = base * (1 - bordo * .30)
m = np.clip((w - q) / (1.6 * px) + .5, 0, 1)[..., None]; ombra = np.clip(1 - (q - w) / (7 * px), 0, 1)[..., None] * (1 - m) * .42; out = out * (1 - ombra); out = out * (1 - m) + base * m
r_ = np.hypot(GA - ALBERO[0], GB - ALBERO[1]); m = np.clip(1.5 - r_ / (TRONCO * 1.35), 0, 1)[..., None] * .55 * (q > w)[..., None]; out = out * (1 - m) + tinta((88, 74, 40)) * m
Image.fromarray(np.clip(out, 0, 255).astype('u1')).save(f'{OUT}/mappa.webp', quality=82, method=6)

mosso = SUOLO + .0035 * noise(38, 3) + .0016 * noise(14, 4); su = gaussian_filter(monte.astype(float), 7); far = np.clip((np.maximum(np.abs(U - .5), np.abs(V - .5)) - .44) / .05, 0, 1); bordo0 = np.where(acqua0 & ~lago & (far < .5), SUOLO, ril0)
alt = np.where(su > .02, np.maximum(ril0, mosso) * np.clip(su * 3, 0, 1) + mosso * (1 - np.clip(su * 3, 0, 1)), mosso); alt = alt * (1 - far) + bordo0 * far
m = np.clip(1.6 - (q - w) / (9 * px), 0, 1); m = m * m * (3 - 2 * m); alt = alt * (1 - m) + (PH[i_] - .0012) * m; giu = np.clip(distance_transform_edt(lago) / 7, 0, 1); alt = np.where(lago, alt * (1 - giu) - .016 * giu, alt); alt = gaussian_filter(alt, 1.6)
Image.fromarray(np.clip((alt - BASSO) / (ALTO - BASSO) * 255, 0, 255).round().astype('u1')).resize((512, 512), Image.LANCZOS).save(f'{OUT}/rilievo-mappa.webp', quality=90, method=6)
def quota(a, b): u = np.clip(((np.asarray(a) / SPAN / 2 + .5) * T).astype(int), 0, T - 1); v = np.clip(((.5 - np.asarray(b) / SPAN / 2) * T).astype(int), 0, T - 1); return alt[v, u]

# ------------------------------------------------ forme
pezzi = []                                                                # (vertici, colori con segno, triangoli)
def metti(P, C, I, segno=0, su=1):
    """`su`: 1 = la faccia guarda il cielo, -1 = il suolo, 0 = forma chiusa, che guarda fuori. Le ombre del gioco sbagliano se è al contrario."""
    P = np.asarray(P, float).reshape(-1, 3); I = np.asarray(I, int).reshape(-1, 3); t = P[I]; nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); m = t.mean(1); verso = (nn * m).sum() * su if su else (nn * (m - P.mean(0))).sum(); I = I[:, ::-1] if verso < 0 else I; C = np.broadcast_to(np.asarray(C, float), (len(P), 3)); pezzi.append((P, np.c_[np.clip(C, 0, 255), np.full(len(P), segno)], np.asarray(I, int).reshape(-1, 3)))
def griglia(P, C, segno=0, chiusa=False, su=1):
    r, c = P.shape[:2]; i = np.arange(r * c).reshape(r, c); i = np.c_[i, i[:, :1]] if chiusa else i; q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, :-1], i[1:, 1:], i[:-1, 1:]], -1); metti(P, np.broadcast_to(np.asarray(C, float), (r, c, 3)).reshape(-1, 3) if np.ndim(C) > 1 else C, q, segno, su)
var = lambda c, s, k=10: np.asarray(c, float) + rs.randn(*s, 1) * k
def nastro(d0, d1, prof, passo=9, segno=0, k=8, su=1):
    """Una striscia lungo la strada: `prof` = [(larghezza, alto, tinta)] da sinistra a destra."""
    d = np.linspace(d0, d1, max(2, int((d1 - d0) / passo) + 1)); L, H, C = zip(*prof); a, b, h = lungo(d[:, None], np.array(L)[None], np.array(H)[None]); griglia(punto(a, b, h), np.array(C, float)[None] + rs.randn(len(d), len(L), 1) * k, segno, False, su)
def palo(a, b, h0, h1, r0, r1, c, lati=7, segno=0, pieghe=0.):
    t = np.linspace(0, 1, 5)[:, None]; g = np.linspace(0, 2 * math.pi, lati, endpoint=False)[None]; r = (r0 + (r1 - r0) * t ** .6) * (1 + pieghe * np.cos(g * 3 + 1)); griglia(punto(a + r * np.cos(g), b + r * np.sin(g), h0 + (h1 - h0) * t + 0 * g), var(c, (5, lati)), segno, True, 0)
def cappello(a, b, h, r, alto, c, sotto=(240, 222, 190), lati=18):
    g = np.linspace(0, 2 * math.pi, lati, endpoint=False)[None]; t = np.array([0, .35, .65, .86, 1., .97, .5, .12])[:, None]; H = np.array([1, .93, .72, .42, .06, -.10, -.02, 0])[:, None]; C = np.where((np.arange(8) > 4)[:, None, None], np.array(sotto, float), np.array(c, float)) * np.ones((1, lati, 1)); C = C + rs.randn(8, lati, 1) * 5; rr = r * t; griglia(punto(a + rr * np.cos(g), b + rr * np.sin(g), h + alto * H + 0 * g), C, 0, True, 0)
LEGNO, SCURO, CHIARO, CORT, MUSCO = (150, 96, 52), (92, 58, 36), (226, 180, 112), (112, 70, 44), (112, 140, 52)
def ramo(d0, d1, su_, orlo, spesso=.022): # una strada sospesa, tonda di sotto
    nastro(d0, d1, [(-1.04, .004, orlo), (-.97, .010, orlo), (-.88, .001, su_), (-.3, .0, su_), (.3, .0, su_), (.88, .001, su_), (.97, .010, orlo), (1.04, .004, orlo)])
    nastro(d0, d1, [(-1.04, .004, SCURO), (-.95, -spesso * .45, CORT), (-.5, -spesso, SCURO), (0, -spesso * 1.12, SCURO), (.5, -spesso, SCURO), (.95, -spesso * .45, CORT), (1.04, .004, SCURO)], su=-1)
# tronco caduto: galleria tonda, bocche chiare
g = np.linspace(-.15, math.pi + .15, 13); R1, R2 = 1.10, .036
nastro(*LOG, [(R1 * 1.12 * math.cos(t), R2 * 1.12 * math.sin(t), MUSCO if 1.0 < t < 2.0 else CORT) for t in g], 7, k=9); nastro(*LOG, [(R1 * .98 * math.cos(t), R2 * .98 * math.sin(t), CHIARO) for t in g[::-1]], 12, su=-1)
for d in LOG: a, b, h = lungo(np.full((3, 13), d), np.array([.98, 1.06, 1.16])[:, None] * R1 * np.cos(g)[None], np.array([.98, 1.06, 1.16])[:, None] * R2 * np.sin(g)[None]); griglia(punto(a, b, h), var(CHIARO, (3, 13), 14))
# grotta: una schiena di roccia sopra la strada
d = np.linspace(*GROTTA, 34)[:, None]; t = np.linspace(-.1, math.pi + .1, 17)[None]; gonfio = 1 + .16 * np.sin(d * .043 + 1) * np.sin(t * 3) + .12 * np.sin(d * .021 + t * 5) + rs.randn(34, 17) * .045; a, b, h = lungo(d + 0 * t, 1.62 * np.cos(t) * gonfio, .052 * np.sin(t) * gonfio - .004); C = np.where((np.sin(t) > .9)[..., None], np.array([122, 134, 70.]), np.array([134, 122, 118.])) + rs.randn(34, 17, 1) * 13; griglia(punto(a, b, h), C)
for d, v in ((GROTTA[0], -1), (GROTTA[1], 1)):
    a, b, h = lungo(np.full((2, 17), d) + v * 1., np.array([.94, 1.72])[:, None] * np.cos(t), np.array([.034, .056])[:, None] * np.sin(t) - .002); griglia(punto(a, b, h), var((118, 108, 106), (2, 17), 12)); a, b, h = lungo(np.full((2, 17), d) - v * 5., np.array([0., 1.])[:, None] * np.cos(t), np.array([0., .035])[:, None] * np.sin(t)); griglia(punto(a, b, h), (26, 24, 34))
# archi di radici, sulla terra battuta e vicino al lago
def arco(d, k=1., storto=0.):
    t = np.linspace(-.1, math.pi + .1, 13)[:, None]; g = np.linspace(0, 2 * math.pi, 6, endpoint=False)[None]; r = .0068 * k * (1.5 - .6 * np.sin(np.clip(t, 0, math.pi))); a, b, h = lungo(d + storto * np.cos(t) * 14 + r * np.cos(g) / SC, np.cos(t) * 1.25 + r * np.sin(g) * np.cos(t) / PW[int(d)], .044 * k * np.sin(t) + r * np.sin(g)); C = np.where((np.sin(t) > .8)[..., None], np.array(MUSCO, float), np.array(CORT, float)) * np.ones((1, 6, 1)) + rs.randn(13, 6, 1) * 8; griglia(punto(a, b, h), C, 0, True, 0)
for d, k, s in ((178, 1., .5), (236, 1.12, -.6), (296, 1.1, .4), (3120, 1.05, -.5), (3440, 1., .5)): arco(d, k, s)
# la casa della partenza, a cavallo della strada
def scatola(d0, d1, l0, l1, h0, h1, c, tetto=0.):
    P = np.array([[d, l, h] for d in (d0, d1) for l in (l0, l1) for h in (h0, h1)], float); F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3), (0, 2, 6, 4)]
    for f in F: a, b, h = lungo(P[list(f), 0] % n, P[list(f), 1], P[list(f), 2]); metti(punto(a, b, h), np.asarray(c, float) + rs.randn() * 6, [(0, 1, 2), (0, 2, 3)])
for l in (-1.25, 1.02):
    for d in (-6, 8): scatola(d, d + 5, l, l + .23, -.004, .036, LEGNO)
scatola(-8, 15, -1.3, 1.3, .034, .046, SCURO); scatola(-5, 12, -.85, .85, .046, .064, LEGNO)
for v in (-1, 1): a, b, h = lungo(np.array([[3.5, 3.5], [3.5 + v * 14] * 2]) % n, np.array([[-1.05, 1.05]] * 2), np.array([[.086] * 2, [.060] * 2])); griglia(punto(a, b, h), var((46, 128, 128), (2, 2), 6))
# il Grande albero: radici larghe, tronco solcato, una porta scura dove entra la strada
g = np.linspace(0, 2 * math.pi, 40, endpoint=False)[None]; h = np.linspace(0, 1, 15)[:, None]; r = TRONCO * (.80 + .75 * np.exp(-h * 8) * (1 + .55 * np.cos(g * 7 + .6)) + .10 * np.cos(g * 7 + .6 + h * 2) + .05 * np.cos(g * 13 + h * 5) - .16 * h + .34 * np.clip(h - .72, 0, 1) * 3); A, H = ALBERO, SUOLO - .012 + h * .205
C = np.where((np.cos(g * 7 + .6 + h * 2) > .25)[..., None], np.array([140, 90, 56.]), np.array([104, 66, 42.])) + rs.randn(15, 40, 1) * 7; C = np.where((np.cos(g * 3 + h * 9) > .86)[..., None] & (h < .4)[..., None], np.array(MUSCO, float), C); griglia(punto(A[0] + r * np.cos(g), A[1] + r * np.sin(g), H + 0 * g), C, 0, True, 0)
def apertura(d, alto=.034): # buio dentro, orlo chiaro
    i = int(d); u = np.array([PA[i], PB[i]]) - A; f = math.atan2(u[1], u[0]); t = np.linspace(0, math.pi, 11); 
    for k, c, o in ((1.22, (190, 134, 78), .0), (1., (30, 20, 18), .003)):
        s = np.array([0., 1.])[:, None]; w = PW[i] * 1.12 * k * np.cos(t)[None] * s; hh = PH[i] - .003 + alto * k * np.sin(t)[None] * s; R = np.sqrt(np.maximum((TRONCO * 1.06) ** 2 - w ** 2, 0)) + o + .30 * TRONCO * np.exp(-np.clip(hh - SUOLO, 0, 1) * 26); griglia(punto(A[0] + R * math.cos(f) - w * math.sin(f), A[1] + R * math.sin(f) + w * math.cos(f), hh), c)
dist = np.hypot(PA - A[0], PB - A[1]); dentro = [i for i in range(1064, 1700) if dist[i] < TRONCO * 1.12]; IN, FUORI = min(dentro), max(dentro)
apertura(IN); apertura(FUORI)
for f, hh in ((.9, .075), (2.3, .10), (3.6, .06), (4.6, .115), (5.5, .085)):
    t = np.linspace(0, 2 * math.pi, 10, endpoint=False)[None]; s = np.array([0., 1.])[:, None]; w = .012 * np.cos(t) * s; R = np.sqrt((TRONCO * 1.0) ** 2 - w ** 2) + .001; griglia(punto(A[0] + R * math.cos(f) - w * math.sin(f), A[1] + R * math.sin(f) + w * math.cos(f), SUOLO + hh + .015 * np.sin(t) * s), (255, 196, 96), 253, True)
# le strade alte
ramo(1062, IN + 30, CHIARO, LEGNO, .012); ramo(FUORI - 30, 1742, (172, 118, 78), MUSCO, .030); ramo(2086, 2325, (172, 118, 78), MUSCO, .030)
FOG = [(226, 110, 38), (240, 164, 56), (204, 66, 34), (232, 138, 44)]
d = np.linspace(1730, 2098, 46)[:, None]; L = np.linspace(-1.02, 1.02, 11)[None]; a, b, h = lungo(d + 0 * L, L + 0 * d, .001 + .003 * (np.abs(L) > .9)); griglia(punto(a, b, h), np.array(FOG, float)[rs.randint(0, 4, (46, 11))] * .35 + np.array([240, 150, 58.]) * .65, 0)
# funghi giganti: una fila di cappelli che scende fino al prato
k = 0; d = 2338.
while d < 2925:
    i = int(d); r = PW[i] * (1.52 if k % 2 == 0 else 1.34); a, b, h = lungo(d, 0., -.0085 - .002 * (k % 2)); c = [(206, 48, 38), (238, 196, 128), (214, 82, 44)][k % 3]; cappello(float(a), float(b), float(h), r, .0085, c); z = float(quota(a, b)); h > z + .008 and palo(float(a), float(b), z - .004, float(h) + .001, r * .36, r * .26, (238, 222, 192), 9)
    if k % 3 != 1: [metti(punto(a + r * .66 * math.cos(q_) + .0042 * np.cos(np.linspace(0, 6.28, 7)[:-1]), b + r * .66 * math.sin(q_) + .0042 * np.sin(np.linspace(0, 6.28, 7)[:-1]), h + .0072), (250, 240, 222), [(0, j, j + 1) for j in range(1, 5)]) for q_ in rs.uniform(0, 6.28, 5)]
    d += r * 1.25 / SC; k += 1
# sostegni sotto le strade alte: tronchi con la chioma che le regge
sostegni = [(1650, .0), (1760, .5), (1850, -.4), (1950, .3), (2040, -.3), (2150, .2), (2250, -.2)]
for d, l in sostegni: a, b, h = lungo(d, l, -.012); palo(float(a), float(b), float(quota(a, b)) - .004, float(h), .013, .009, CORT, 8, 0, .15)

# ------------------------------------------------ ciò che resta del pianeta di prima
B64 = lambda s, t: np.frombuffer(base64.b64decode(s), t); testo = lambda v: base64.b64encode(v.tobytes()).decode()
def apri(d): v = B64(d['v'], '<i2').reshape(3, -1).T / 32767 * d['s']; return v, np.cumsum(B64(d['i'], '<i2').astype(int)).reshape(-1, 3)
fv, fi = apri(D['fissi']); fc = B64(D['fissi']['c'], 'u1').reshape(4, -1).T.astype(float); radice = np.arange(len(fv))
def capo(a):
    while radice[a] != a: radice[a] = radice[radice[a]]; a = radice[a]
    return a
for t in fi: a, b, c = map(capo, t); radice[b] = a; radice[capo(c)] = a
R0 = np.array([capo(i) for i in range(len(fv))]); fa, fb, fq, _ = dove(fv); alberelli = []
for t, k in zip(*np.unique(R0, return_counts=True)):
    m = R0 == t; c = (fa[m].mean(), fb[m].mean())
    if fq[m].mean() < SPAN * .99:
        if k == 140 and np.ptp(fa[m]) < .07: alberelli.append((m, c))    # tronchi degli alberi grandi: si tengono dove c'è posto
        continue
    old = np.where(m)[0]; new = -np.ones(len(fv), int); new[old] = np.arange(len(old)); pezzi.append((fv[old], fc[old], new[fi[m[fi[:, 0]]]]))

# ------------------------------------------------ alberi: via quelli in mezzo, altri dove prima c'era la strada
posti = {k: B64(v, '<i2').reshape(9, -1).T.astype(float) for k, v in D['posti'].items()}; SELV = ('tondo', 'nuvola', 'ombrello', 'alto')
def libero(a, b, r=0., cime=False):
    """Vero dove un albero largo `r` non tocca strade, acqua, grotta, albero e montagne; sotto le strade alte solo se resta basso."""
    a, b = np.asarray(a, float), np.asarray(b, float); q, i = strada.query(np.stack([a, b], -1)); i = a_terra[i]; ok = q > PW[i] * np.where((i > GROTTA[0] - 14) & (i < GROTTA[1] + 14), 1.75, 1.12) + r; q, i = tutta.query(np.stack([a, b], -1)); ok &= (q > PW[i] * 1.25 + r) | (PH[i] < SUOLO + .02); ok &= np.hypot(a - ALBERO[0], b - ALBERO[1]) > TRONCO * 1.75 + r
    u = np.clip(((a / SPAN / 2 + .5) * T).astype(int), 0, T - 1); v = np.clip(((.5 - b / SPAN / 2) * T).astype(int), 0, T - 1); pieno = gaussian_filter((lago | monte).astype(float), 5); return ok & (pieno[v, u] < .08) & (np.hypot(a, b) < SPAN * .97)
def riga(a, b, r, s, sy, c, h=None): p = punto(a, b, quota(a, b) - .002 if h is None else h)[()]; return [*(p / 1.7 * 32767), r * 32767, s * 2 * 32767, sy * 2 * 32767, *c]
nuovi = {k: [] for k in posti}; presi = []
for k, v in posti.items():
    a, b, q, r = dove(v[:, :3] / 32767 * 1.7); zona = q < SPAN * .97
    if k in ('monte', 'nube'): continue
    if k in SELV:
        ok = libero(a, b, .008) & zona; h = quota(a, b); w = v.copy(); p = punto(a, b, h - .002) / 1.7 * 32767; w[ok, :3] = p[ok]; posti[k] = w[~zona | ok]; presi += [(x, y) for x, y in zip(a[ok], b[ok])]
    else: posti[k] = v[~zona]                                            # chiome e funghi della zona si rifanno
modello = {k: posti[k][rs.permutation(len(posti[k]))[:200]] for k in SELV}; prova = rs.uniform(-SPAN * .93, SPAN * .93, (16000, 2)); ok = libero(prova[:, 0], prova[:, 1], .009); tree = list(presi); conta = 0
for a, b in prova[ok]:
    if conta > 330 or min(((a - x) ** 2 + (b - y) ** 2 for x, y in tree), default=1) < .0215 ** 2: continue
    k = SELV[rs.randint(4)]; m = modello[k][rs.randint(200)]; tree.append((a, b)); conta += 1; nuovi[k].append(riga(a, b, rs.uniform(-1, 1), m[4] / 65534, m[5] / 65534, m[6:9]))
AUT = [(214, 92, 34), (232, 150, 48), (196, 60, 34), (238, 180, 66), (222, 118, 40)]
def chioma(a, b, h, s, sy, c=None): nuovi['chioma'].append(riga(a, b, rs.uniform(-1, 1), s, sy, AUT[rs.randint(5)] if c is None else c, h))
for (r, hh, s, sy, k) in ((0, .300, .092, .066, 1), (.062, .262, .070, .046, 6), (.118, .232, .054, .034, 9), (.034, .322, .060, .046, 4)): # la grande chioma
    for j in range(k): f = j / k * 6.283 + r * 9; chioma(ALBERO[0] + r * math.cos(f), ALBERO[1] + r * math.sin(f), SUOLO + hh - .045 + rs.uniform(-.008, .008), s * rs.uniform(.9, 1.1), sy)
for d in np.arange(1738, 2096, 13.):                                      # cespugli di foglie ai lati della strada sulla chioma, e sotto
    for v in (-1, 1): a, b, h = lungo(d + rs.uniform(-4, 4), v * rs.uniform(1.08, 1.22)); chioma(float(a), float(b), float(h) - .008, rs.uniform(.014, .021), rs.uniform(.012, .017))
for d in np.arange(1745, 2090, 19.): a, b, h = lungo(d, rs.uniform(-.6, .6)); chioma(float(a), float(b), float(h) - .026, rs.uniform(.024, .032), .017)
for d in (1800, 1915, 2030):                                              # archi di foglie
    for t in np.linspace(.12, math.pi - .12, 8): a, b, h = lungo(d, 1.12 * math.cos(t), .040 * math.sin(t)); chioma(float(a), float(b), float(h), .0145, .012)
for m, c in alberelli:                                                     # alberi grandi
    if libero(*c, .022) and fq[m].mean() < SPAN * .93 and min((math.hypot(c[0] - x, c[1] - y) for x, y, *_ in [(ALBERO[0], ALBERO[1])])) > .2:
        z = float(quota(*c)); f = fv[m]; h0 = np.linalg.norm(f, axis=1).min() - 1; new = -np.ones(len(fv), int); new[np.where(m)[0]] = np.arange(m.sum()); pezzi.append((f * (1 + z - h0 - .004), fc[m], new[fi[m[fi[:, 0]]]])); top = np.linalg.norm(f, axis=1).max() - 1 + z - h0 - .004
        for j in range(5): f_ = j * 1.257; chioma(c[0] + .019 * math.cos(f_), c[1] + .019 * math.sin(f_), top - .012 + .006 * (j % 2), .024, .015)
        chioma(c[0], c[1], top - .002, .026, .018)
m0 = D['posti']['fungo']; fu = B64(m0, '<i2').reshape(9, -1).T; prova = rs.uniform(-SPAN * .8, SPAN * .8, (4000, 2)); q, i = strada.query(prova); ok = (q > PW[a_terra[i]] * 1.1 + .006) & (q < PW[a_terra[i]] + .03) & libero(prova[:, 0], prova[:, 1], .002); lista = []
for a, b in prova[ok]:
    if len(lista) < 30 and min((math.hypot(a - x, b - y) for x, y in lista), default=1) > .05: lista.append((a, b)); m = fu[rs.randint(len(fu))]; nuovi['fungo'].append(riga(a, b, rs.uniform(-1, 1), m[4] / 65534 * 1.05, m[5] / 65534 * 1.05, m[6:9]))
D['posti'] = {k: testo(np.clip(np.round(np.concatenate([posti[k], np.array(nuovi[k]).reshape(-1, 9)])), -32767, 32767).astype('<i2').T.copy()) for k in posti}

# ------------------------------------------------ cascate: quelle dei monti restano, una nuova chiude la grotta
cv, ci = apri(D['cascate']); cu = B64(D['cascate']['u'], 'u1').reshape(2, -1).T.astype(float); s = np.linspace(-1.05, 1.05, 9)[:, None]; t = np.linspace(0, 1, 5)[None]; a, b, h = lungo(GROTTA[0] - 6 - 4 * np.sqrt(t) + 0 * s, s + 0 * t, .043 * (1 - t) + 0 * s); base = len(cv); i = np.arange(45).reshape(9, 5) + base; q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 3)
cv = np.concatenate([cv, punto(a, b, h).reshape(-1, 3)]); ci = np.concatenate([ci, q]); cu = np.concatenate([cu, np.stack([(s + 0 * t + 1.05) / 2.1 * 255, (1 - t + 0 * s) * 255], -1).reshape(-1, 2)])
def chiudi(v, i, **more): s = float(np.abs(v).max()) * 1.0001; d = np.diff(i.ravel(), prepend=0); assert np.abs(d).max() < 32768; return dict(s=round(s, 6), v=testo(np.round(v / round(s, 6) * 32767).astype('<i2').T.copy()), **{k: testo(np.round(w).astype('u1').T.copy()) for k, w in more.items()}, i=testo(d.astype('<i2')))
D['cascate'] = chiudi(cv, ci, u=cu)
V_, C_, I_, k = [], [], [], 0
for v, c, i in pezzi: V_.append(v); C_.append(c); I_.append(i + k); k += len(v)
D['fissi'] = chiudi(np.concatenate(V_), np.concatenate(I_), c=np.concatenate(C_))
# lanterne: lungo la strada nuova al posto di quelle di prima
l = B64(D['luci'], '<i2').reshape(3, -1).T / 32767 * 1.7; a, b, q, r = dove(l); l = l[q > SPAN * .97]; P = [punto(*(float(v) for v in lungo(d, s, .010))) for d in np.r_[0:372:46, 2960:n:58] for s in (-1.08, 1.08)] + [punto(*(float(v) for v in lungo(d, s, .012))) for d in np.r_[1600:2300:70] for s in (-1.0, 1.0)] + [punto(*(float(v) for v in lungo(d, 0., .016))) for d in (368, 549)] + [punto(ALBERO[0] + TRONCO * 1.15 * math.cos(f), ALBERO[1] + TRONCO * 1.15 * math.sin(f), SUOLO + h) for f, h in ((.9, .075), (2.3, .10), (3.6, .06), (4.6, .115), (5.5, .085))]
D['luci'] = testo(np.round(np.concatenate([l, np.array(P)]) / 1.7 * 32767).astype('<i2').T.copy())
open(f'{OUT}/pianeta.json', 'w').write(json.dumps(D, separators=(',', ':')))
for f in ('terra.webp', 'rilievo.webp'): os.path.abspath(PRIMA) != os.path.abspath(OUT) and open(f'{OUT}/{f}', 'wb').write(open(f'{PRIMA}/{f}', 'rb').read())
print('fissi', k, 'punti,', sum(len(i) for *_, i in pezzi), 'triangoli; alberi nuovi', {k: len(v) for k, v in nuovi.items()}, 'totale', {k: len(B64(v, '<i2')) // 9 for k, v in D['posti'].items()}, 'cartella', round(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) / 1000), 'KB')
