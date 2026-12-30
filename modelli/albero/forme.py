# Le forme uniche del Grande albero, una funzione per luogo. Ogni funzione restituisce una lista di (pezzo, classe, chiuso):
# `chiuso` = al coperto: la luce è quella cotta nelle tinte, il sole non c'entra.
from base import *

FERMO = dict(prato=10, muschio=11, roccia=12, arancio=13, giallo=14, rosso=15, pallido=16, oliva=17, corteccia=9, interno=19, interno2=20, legnoV=18, orizz=7, crema=24, amanita=25, legno=26, pietra=27, foglie=28, cappello=29)
F = type('Strati', (), FERMO)
MISURA = {9: (16, 32), 11: (16, 16), 12: (40, 30), 7: (24, 6), 13: (24, 24), 14: (24, 24), 15: (24, 24), 16: (24, 24), 17: (24, 24), 19: (8, 24), 18: (8, 24), 20: (8, 24), 22: (16, 16), 23: (16, 16), 24: (8, 16), 26: (16, 32), 27: (18, 18), 28: (15, 15), 29: (20, 20)}
CENTRO = (380., 40.)                       # il Grande albero
LEGNO1, GROTTA, SPIRALE = (372, 545), (592, 930), (1085, 1590)

def vesti(q, S, uv=None):
    """Uno strato per faccia: dove cambia, i vertici si sdoppiano. `uv` in metri diventa la mappa di quello strato."""
    S = np.asarray(S, int); key = q.I.astype(np.int64) * 512 + S[:, None]; u, inv = np.unique(key, return_inverse=True); old = u // 512; o = Pezzo.__new__(Pezzo); o.P, o.N, o.T, o.S, o.I = q.P[old], q.N[old], q.T[old], (u % 512).astype(int), inv.reshape(-1, 3); uv = q.U if uv is None else uv
    o.U = None if uv is None else uv[old] / np.array([MISURA.get(int(s), (16, 16)) for s in o.S], float); return o
def facce(q, a): return np.asarray(a)[q.I].mean(1)
def sfuma(c, a, b, v): v = np.asarray(v)[..., None]; return np.asarray(a) * (1 - v) + np.asarray(b) * v
def righe(a, b, passo): n = max(1, int(round((b - a) / passo))); return np.linspace(a, b, n + 1)

# ---------------------------------------------------------------- strada
def tappeto(P, D, L, su, land):
    """Strada di un terreno su una griglia: `D` metri dal via, `L` da bordo (-1) a bordo (1), `su` quanto sta sopra; oltre il bordo scende."""
    h, w = P.val(P.half, D), P.val(P.wall, D); l = L * w; edge = np.abs(L) > 1; l = np.where(edge, np.sign(L) * (w + 1.4), l); Q = P.at(D, l, np.where(edge, -.9, su)); A = np.abs(l); fr = np.where(A <= h, A / h * .8, .8 + .2 * np.clip((A - h) / (w - h), 0, 1.5))
    if land == 'terra': U, S = np.stack([np.sign(L + 1e-9) * fr, D / 50], -1), 0
    elif land == 'corteccia': U, S = np.stack([np.sign(L + 1e-9) * fr, D / 100], -1), 2
    else: S = {'legno': 26, 'pietra': 27, 'foglie': 28, 'funghi': 29}[land]; m = MISURA[S]; U = np.stack([l / m[0] + 3.5, D / m[1]], -1)
    g = .9 + .1 * onde(Q[..., 0] / 23, Q[..., 2] / 23, 0, 2, 4); return fuori(griglia(Q, U=U.reshape(-1, 2), T=np.repeat(np.clip(g, 0, 1).reshape(-1, 1), 3, 1), S=S), Q.reshape(-1, 3) - [0, 1, 0])
def nastro(P, a, b, land, prima):
    """La strada di un terreno, fino ai bordi. L'inizio si sovrappone a quella di prima con un orlo irregolare."""
    out = []; lay = lambda D, L, su: tappeto(P, D, L, su, land)
    C = np.array([-1.01, -1, -.86, -.55, -.2, .2, .55, .86, 1, 1.01]); D = righe(a + 6, b, 4); out.append(lay(D[:, None] + 0 * C[None], C[None] + 0 * D[:, None], 0.))
    if b < P.L - 1: D = np.array([b, b + 4, b + 8.]); out.append(lay(D[:, None] + 0 * C[None], C[None] + 0 * D[:, None], np.array([0, -.03, -.05])[:, None] + 0 * C[None])) # continua un poco sotto al terreno che segue
    C = np.r_[-1.01, np.linspace(-1, 1, 49), 1.01]; j = 3.4 * onde(C * 4, a, 0, 2, 2) + .7 * rumore(C * 17, a, 0, 5) if prima else C * 0; t = np.linspace(0, 1, 5)[:, None]; D = (a - (1.5 if prima else 0) + j)[None] * (1 - t) + (a + 6) * t; out.append(lay(D, C[None] + 0 * D, .05 * (1 - t) ** .5 + 0 * D)); return out

# ---------------------------------------------------------------- terreno
class Terreno:
    lo, hi, c = np.array([-520., -720.]), np.array([1144., 752.]), 4.
    def __init__(s, P, prima=None, sentieri=(), fossi=()):
        # `sentieri`: scorciatoie; `fossi`: (metri dal via, larghezza, quanto oltre la barriera) dove un ruscello attraversa
        # `prima`: quote del prato intorno alla partenza, che resta com'era
        s.P = P; n = ((s.hi - s.lo) / s.c).astype(int) + 1; s.x, s.z = s.lo[0] + np.arange(n[0]) * s.c, s.lo[1] + np.arange(n[1]) * s.c; X, Z = np.meshgrid(s.x, s.z, indexing='ij'); s.terra = np.r_[P.tratto(0, 1105), P.tratto(2895, P.L - 1)]
        i, lat, D, _ = P.dove(X, Z, s.terra); s.D, s.i = D, i; w = P.wall[i]; q = P.quota(i, lat); cave = liscio(585, 610, i * P.passo) * liscio(960, 925, i * P.passo)
        wide = w + 3.5 + 11 * cave; R = np.hypot(X - 340, Z - 10); nat = 4.5 * onde(X / 130, Z / 130, 0, 3, 3) + 2 + 20 * liscio(420, 760, R) * (1 + .5 * rumore(X / 150, Z / 150, 0, 8)); bx = np.minimum(np.minimum(X - s.lo[0], s.hi[0] - X), np.minimum(Z - s.lo[1], s.hi[1] - Z)); nat = nat - (nat + 15.5) * liscio(110, 6, bx)
        if prima is not None: k = liscio(190, 125, np.maximum(np.abs(X), np.abs(Z) * .92)); nat = nat * (1 - k) + prima(X, Z) * k
        # lago: una conca a sud dell'ultimo tratto
        s.lago = np.minimum(1, 1.15 * np.exp(-(((X - 395) / 330) ** 2 + ((Z + 480) / 178) ** 2) ** 2.2)); nat = nat * (1 - s.lago) - 13 * s.lago
        # sotto il Grande albero il terreno sale sulle radici; dentro, un pozzo piano
        a = np.hypot(X - CENTRO[0], Z - CENTRO[1]); nat = nat + (3 - nat) * liscio(150, 95, a) ; nat = np.where(a < 60, .5, nat)
        k = D < wide; s.C = np.full(X.shape, 1e3)
        for c in sentieri: m, n_, d = c.dove(X, Z); on = (d < c.half + 3.5) & (m > -2) & (m < c.len + 2) & ~k; q = np.where(on, c.at(m, n_)[..., 1], q); k = k | on; s.C = np.where((m > 0) & (m < c.len), np.minimum(s.C, d), s.C)
        H = np.where(k, q - .35, nat); free = liscio(8, 70, np.minimum(D - wide, s.C - 9)) * .06 + .004
        from scipy.ndimage import gaussian_filter
        for _ in range(260): H = np.where(k, q - .35, gaussian_filter(H, 1.1) * (1 - free) + nat * free)
        # intorno alla cascata due conche d'acqua ai lati della strada
        s.pozze = []
        for lato in (-1, 1): c = P.at(574, lato * (P.val(P.wall, 574) + 15)); b = np.exp(-(((X - c[0]) ** 2 + (Z - c[2]) ** 2) / 12. ** 2) ** 1.6); H = H - 7 * b * (D > w + 3); s.pozze.append(c)
        for c, largo, oltre in fossi: m = i * P.passo + ((X - P.x[i]) * P.tx[i] + (Z - P.z[i]) * P.tz[i]); H = H - 3.2 * liscio(largo / 2 + 3.2, largo / 2 - 1, np.abs(m - c)) * liscio(.6, 4, D - w) * liscio(oltre + 7, oltre, D - w)
        s.H = H
    def alto(s, x, z):
        u, v = (np.asarray(x) - s.lo[0]) / s.c, (np.asarray(z) - s.lo[1]) / s.c; n, m = s.H.shape; i, j = np.clip(u.astype(int), 0, n - 2), np.clip(v.astype(int), 0, m - 2); f, g = np.clip(u - i, 0, 1), np.clip(v - j, 0, 1); H = s.H; return (H[i, j] * (1 - f) + H[i + 1, j] * f) * (1 - g) + (H[i, j + 1] * (1 - f) + H[i + 1, j + 1] * f) * g
    def pezzi(s):
        """Riquadri da 32 m, più fitti vicino alla strada, con una gonna che chiude le fessure."""
        out = []; n = 8
        for a in range(0, s.H.shape[0] - n, n):
            for b in range(0, s.H.shape[1] - n, n):
                D, H = np.minimum(s.D, s.C + 14)[a:a + n + 1, b:b + n + 1], s.H[a:a + n + 1, b:b + n + 1]; steep = np.ptp(H); k = 1 if D.min() < 23 else 2 if D.min() < 75 or steep > 11 else 4 if D.min() < 150 or steep > 7 else 8
                if H.max() < -9.5 and D.min() > 60: k = 8
                i = np.r_[a, np.arange(a, a + n + 1, k), a + n]; j = np.r_[b, np.arange(b, b + n + 1, k), b + n]; I, J = np.meshgrid(i, j, indexing='ij'); Y = s.H[I, J].copy(); Y[0] -= 2.5; Y[-1] -= 2.5; Y[:, 0] -= 2.5; Y[:, -1] -= 2.5; out.append((s.x[I], Y, s.z[J], I, J))
        L = []; gx, gz = np.gradient(s.H, s.c); N = np.stack([-gx, np.ones_like(gx), -gz], -1); N /= np.linalg.norm(N, axis=-1)[..., None]
        for x, y, z, I, J in out: m = griglia(np.stack([x, y, z], -1), N=N[I, J].reshape(-1, 3)); L.append(m)
        q = somma(L); x, y, z = q.P.T; tone = .74 + .22 * onde(x / 60, z / 60, 0, 2, 9); warm = liscio(-.2, .5, rumore(x / 85, z / 85, 0, 5)); q.T = tone[:, None] * sfuma(q.T, (1, 1, 1), (1.12, .98, .74), warm * .7); f = q.P[q.I].mean(1); nf = np.abs(np.cross(q.P[q.I[:, 1]] - q.P[q.I[:, 0]], q.P[q.I[:, 2]] - q.P[q.I[:, 0]])); ny = nf[:, 1] / (np.linalg.norm(nf, axis=1) + 1e-9); rd = np.hypot(f[:, 0] - CENTRO[0], f[:, 2] - CENTRO[1])
        S = np.full(len(q.I), F.prato); S[rumore(f[:, 0] / 38, f[:, 2] / 38, 0, 21) > .33] = F.muschio; S[(rd < 128 + 24 * rumore(f[:, 0] / 30, f[:, 2] / 30, 0, 2))] = F.muschio; S[(ny < .74) | (f[:, 1] < -5.4)] = F.roccia; i, _, D, _ = s.P.dove(f[:, 0], f[:, 2], s.terra); d = i * s.P.passo; S[(d > 566) & (d < 945) & (D < s.P.wall[i] + 15)] = F.roccia; return [(vesti(q, S), 'suolo', False)]

# ---------------------------------------------------------------- tronco caduto
def tronco_caduto(P):
    a, b = LEGNO1; hole = [(404, -.95, 6.), (437, 1.05, 7.), (468, -.6, 6.5), (503, .75, 7.), (520, -1.35, 5.)]
    def f(p):
        l, u, d = p; n = onde(l / 9, u / 9, d / 26, 3, 2); w = P.val(P.wall, np.clip(d, a, b)); A, B = w + 1.35, 12.6; r = np.sqrt((l / A) ** 2 + ((u - 4.4) / B) ** 2); inn = (r - 1) * B * .9 - .55 * n; g = 2.9 + 1.0 * n + .7 * np.sin(np.arctan2(l, u - 4.4) * 13 + 2 * n)
        shell = np.maximum(inn - g, -inn); rag = 7 * rumore(np.arctan2(l, u - 4.4) * 2.2, d * 0 + 3, 0, 4) + 3 * rumore(np.arctan2(l, u - 4.4) * 7, d * 0, 0, 9); shell = np.maximum(shell, np.maximum(a + 5 + rag - d, d - (b - 5 + rag)))
        for c, g_, R in hole: e = np.sqrt(((d - c) / (R * 1.5)) ** 2 + ((l - A * 1.1 * np.sin(g_)) / R) ** 2 + ((u - 4.4 - B * 1.1 * np.cos(g_)) / R) ** 2); shell = np.maximum(shell, -(e - 1) * R - .5 * n)
        return shell
    M = lambda q: P.at(q[:, 2], q[:, 0], q[:, 1]); V, I, N, g = scolpisci(f, (-22, -9, a - 9), (22, 24, b + 9), (1.15, 1.15, 1.9), 21000, M); q = Pezzo(V, I, N); an = np.arctan2(g[:, 0], g[:, 1] - 4.4); w = P.val(P.wall, g[:, 2]) + 1.35; r = np.sqrt((g[:, 0] / w) ** 2 + ((g[:, 1] - 4.4) / 12.6) ** 2); inside = r < 1.13; uv = np.c_[an * 16, g[:, 2]]
    q.T = np.where(inside[:, None], sfuma(q.T, (1., .86, .66), (.74, .60, .46), .5 + .5 * rumore(g[:, 2] / 11, an * 2)), .82 + .1 * rumore(g[:, 2] / 9, an * 3)[:, None]); fr, fu, fd = facce(q, r), facce(q, g[:, 1]), facce(q, g[:, 2]); up = facce(q, q.N[:, 1])
    S = np.where(fr < 1.13, F.legno, F.corteccia); S[(fr >= 1.13) & (up > .45) & (onde(fd / 13, facce(q, g[:, 0]) / 13, 0, 2, 3) > -.25)] = F.muschio; ins = fr < 1.13; out = []
    for k, c in ((ins, True), (~ins, False)): m = Pezzo.__new__(Pezzo); m.__dict__.update(q.__dict__); m.I = q.I[k]; out.append((vesti(m, S[k], uv), 'base', c))
    # mozziconi di ramo
    for d, l, L, r in ((395, 1, 13, 2.6), (446, -1, 16, 3.), (487, 1, 11, 2.2), (531, -1, 9, 2.4)): p0, p1 = P.at(d, l * 14.5, 9.), P.at(d + 5, l * (17 + L * .7), 13 + L * .7); t = np.linspace(0, 1, 6)[:, None]; m = tubo(p0 * (1 - t) + p1 * t + np.array([0, 1, 0]) * (t * (1 - t) * 5), np.linspace(r * 1.3, r * .8, 6), 9, (16, 32), .16, d); m.S[:] = F.corteccia; m.T[:] = .8; out.append((m, 'base', False)); V2 = palla(1); out.append((Pezzo(p1 + V2[0] * np.array([1, 1, 1]) * r * .84, V2[1], T=(.95, .78, .52), S=F.crema), 'fine', False))
    return out

# ---------------------------------------------------------------- grotta
def grotta(P):
    a, b = GROTTA; idx = P.tratto(a - 25, b + 25)
    def misure(d): hall = liscio(640, 690, d) * liscio(800, 745, d); return P.val(P.wall, d) + 2.6 + 8.5 * hall + .9 * np.sin(d / 9), 15.5 + 7.5 * hall + 1.2 * np.sin(d / 13)
    luci = [(676, -.62), (742, .66), (846, -.2)]
    def f(p):
        x, y, z = p; i, lat, D, al = P.dove(x, z, idx); d = i * P.passo; q = P.quota(i, lat); u = y - q; n = onde(x / 22, y / 14, z / 22, 3, 6); W, H = misure(d); top = 27 + 9 * rumore(x / 48, z / 48, 0, 3) + 4 * n; steps = 1.1 * np.sin(y * .9 + 2 * n)
        mass = unisci(D - (W + 14 + 7 * n + steps), u - top, -6) if False else np.maximum(D - (W + 14 + 7 * n + steps), u - top) ; mass = np.maximum(mass, np.maximum(a - 1 + 3 * n - (d + al), (d + al) - (b + 2 + 4 * n)))
        cav = (((np.abs(lat) / W) ** 2.8 + (np.maximum(u + 3, 0) / (H + 3)) ** 2.8) ** (1 / 2.8) - 1) * np.minimum(W, H) - 1.1 * n; cav = np.where(u < -4, np.maximum(cav, -4 - u), cav); s = togli(mass, cav, 1.6)
        for c, l in luci: o = P.at(c, l * misure(c)[0] * .72); s = np.maximum(s, -(np.maximum(np.hypot(x - o[0], z - o[2]) - 6.2 - 1.4 * n, o[1] + 6 - y)))
        return s.astype(np.float32)
    X, Z = P.x[idx], P.z[idx]; V, I, N, _ = scolpisci(f, (X.min() - 46, -12, Z.min() - 46), (X.max() + 46, 40, Z.max() + 46), (1.9, 1.5, 1.9), 37000); q = Pezzo(V, I, N); i, lat, D, al = P.dove(V[:, 0], V[:, 2], idx); d = i * P.passo; W, H = misure(d); u = V[:, 1] - P.quota(i, lat); inside = (np.abs(lat) < W + 3.4) & (u < H + 2.5) & (d + al > a + 1.5) & (d + al < b - 1.5)
    tone = .66 + .2 * onde(V[:, 0] / 17, V[:, 1] / 9, V[:, 2] / 17, 2, 2); q.T = np.where(inside[:, None], sfuma(q.T, (.60, .72, .92), (.86, .76, .84), .5 + .5 * rumore(V[:, 0] / 25, V[:, 2] / 25, 0, 4)), (1.05, .98, .90)) * tone[:, None]; fi = facce(q, inside.astype(float)) > .5; up = facce(q, q.N[:, 1]); fx = V[q.I].mean(1); S = np.full(len(q.I), F.roccia); S[(up > .62) & ~fi & (onde(fx[:, 0] / 15, fx[:, 2] / 15, 0, 2, 8) > -.45)] = F.prato; S[(up > .3) & (up <= .62) & ~fi & (rumore(fx[:, 0] / 9, fx[:, 1] / 9, fx[:, 2] / 9, 8) > .05)] = F.muschio; out = []
    for k, c in ((fi, True), (~fi, False)): m = Pezzo.__new__(Pezzo); m.__dict__.update(q.__dict__); m.I = q.I[k]; out.append((vesti(m, S[k]).spigoli() if False else vesti(m, S[k]), 'base', c))
    # stalattiti e stalagmiti
    r = np.random.RandomState(6); L = []
    for k in range(120):
        d = r.uniform(a + 14, b - 14); W, H = misure(d); l = r.uniform(-1, 1); l = np.sign(l) * abs(l) ** .5; down = r.rand() < .62; lat = l * W * (.80 if down else .92); 
        if not down and abs(lat) < P.val(P.wall, d) + 2.2: continue
        if any(abs(d - c) < 11 and abs(lat - g * W * .72) < 10 for c, g in luci) and down: continue
        s = r.uniform(.8, 1.9); h = r.uniform(3, 6.5) if down else r.uniform(1.6, 4.2); y = (H * (1 - (abs(lat) / W) ** 2.8) ** (1 / 2.8) + 1.4) if down else -.8; t = np.linspace(0, 1, 10); dr = -1 if down else 1; C = np.stack([np.repeat(P.at(d, lat)[0], 10) + t * r.uniform(-.4, .4), P.at(d, lat)[1] + y + dr * h * t, np.repeat(P.at(d, lat)[2], 10) + t * r.uniform(-.4, .4)], -1)
        if down and y - h < 8.5: continue
        L.append(Pezzo.__new__(Pezzo)); m = tubo(C, (s * (1 - t) ** .8 + .05) * (1 + .13 * np.sin(t * h * 5 + k)), 11, None, .18, k); m.T[:] = np.array([.62, .68, .82]) * r.uniform(.8, 1.1); m.S[:] = F.roccia; L[-1] = m
    out.append((somma(L), 'mid', True)); return out

# ---------------------------------------------------------------- il Grande albero, cavo
def grande_albero(P):
    A, B = P.tratto(1090, 1318), P.tratto(1318, 1590); cx, cz = CENTRO; ent, usc = P.tratto(1030, 1185), P.tratto(1500, 1600); holes = [(-38, 34, 8.5), (-72, 52, 6.5), (4, 56, 7), (118, 30, 6), (205, 47, 7.5), (160, 60, 5.5), (-20, 66, 5.5)]
    def outer(a, y, n): return 71.5 + 3.2 * n + 27 * np.exp(-np.maximum(y + 2, 0) / 12.5) * (.45 + .55 * np.cos(a * 7 + 1.6 * np.sin(a * 2 + 1))) - 9 * liscio(62, 100, y) - 6 * liscio(100, 150, y) + 1.5 * np.sin(a * 23 + 3 * n)
    def f(p):
        x, y, z = p; dx, dz = x - cx, z - cz; r = np.hypot(dx, dz); a = np.arctan2(dz, dx); n = onde(np.cos(a) * 5, np.sin(a) * 5, y / 26, 3, 4); o = (r - outer(a, y, n)) * .86
        Rin = (62.2 + 1.2 * n + .7 * np.sin(a * 19)) * np.sqrt(np.clip(1 - (np.maximum(y - 46, 0) / 33) ** 2, 0, 1)); cav = np.where(y > 78, 5., np.maximum(r - Rin, y - 78)); s = np.maximum(o, -cav)
        for idx in (A, B): i, lat, D, al = P.dove(x, z, idx); q = P.quota(i, lat); w = P.wall[i]; th = 3. + 3.6 * liscio(12, -16, lat) + 1.2 * n; led = np.maximum(np.maximum(y - (q - .3), q - .3 - th - y), np.maximum(lat - (w + .8 + .5 * n), np.abs(al) - 1.6)); s = np.minimum(s, np.maximum(led, o))
        for idx, h in ((ent, 15.5), (usc, 15.)): i, lat, D, al = P.dove(x, z, idx); u = y - P.quota(i, lat); W = P.wall[i] + 2.1; cor = ((np.abs(lat) / W) ** 3 + (np.maximum(u + 2, 0) / (h + 2)) ** 3) ** (1 / 3) - 1; cor = np.maximum(np.maximum(cor * W * .8 - .7 * n, np.abs(al) - 2), -.3 - u); s = np.maximum(s, -cor)
        for g, h, R in holes: g = np.radians(g); lx, lz = dx * np.cos(g) + dz * np.sin(g), -dx * np.sin(g) + dz * np.cos(g); s = np.maximum(s, -np.maximum((np.sqrt((lz / R) ** 2 + ((y - h) / (R * 1.35)) ** 2) - 1) * R - .5 * n, 40 - lx))
        return s.astype(np.float32)
    V, I, N, _ = scolpisci(f, (cx - 112, -7, cz - 112), (cx + 112, 137, cz + 112), 1.75, 62000); q = Pezzo(V, I, N); dx, dz = V[:, 0] - cx, V[:, 2] - cz; r = np.hypot(dx, dz); a = np.arctan2(dz, dx); n = onde(np.cos(a) * 5, np.sin(a) * 5, V[:, 1] / 26, 3, 4); y = V[:, 1]; out_r = outer(a, y, n); inn = (r < out_r - 4.2) & (y < 84)
    veins = .5 + .5 * np.sin(a * 19); q.T = np.where(inn[:, None], sfuma(q.T, (1., .80, .55), (.80, .56, .36), veins * .6 + .25 * rumore(a * 6, y / 9)), .80 + .13 * n[:, None]); fi = facce(q, inn.astype(float)) > .5; up = facce(q, q.N[:, 1]); fy = facce(q, y); fx = V[q.I].mean(1); mos = onde(fx[:, 0] / 12, fx[:, 1] / 12, fx[:, 2] / 12, 2, 5)
    S = np.where(fi, np.where(rumore(fx[:, 0] / 20, fx[:, 1] / 14, fx[:, 2] / 20, 3) > .1, F.interno, F.interno2), F.corteccia); S[~fi & (up > .28) & (mos > -.25) & (fy < 30)] = F.muschio; S[~fi & (fy < 8) & (mos > .22)] = F.muschio; S[fi & (up > .6) & (mos > .0) & (fy < 60)] = F.muschio; out = []
    for k, c in ((fi, True), (~fi, False)): m = Pezzo.__new__(Pezzo); m.__dict__.update(q.__dict__); m.I = q.I[k]; out.append((vesti(m, S[k]), 'base', c))
    # radici che scendono dal tronco e corrono sul prato
    rr = np.random.RandomState(12); L = []
    for k in range(26):
        g = k / 26 * 2 * np.pi + rr.uniform(-.1, .1); L_ = rr.uniform(38, 72); t = np.linspace(0, 1, 13); R = 80 + t * L_; w = g + .28 * np.sin(t * 5 + k) * t; C = np.stack([cx + R * np.cos(w), 0 * t, cz + R * np.sin(w)], -1); bad = P.dove(C[:, 0], C[:, 2]); high = P.y[bad[0]] > 14
        stop = np.where((bad[2] < P.wall[bad[0]] + 5) & ~high)[0]; m = stop[0] if len(stop) else 13
        if m < 4: continue
        L.append((C[:m], np.interp(t[:m] / t[m - 1], [0, 1], [5.2, .5]) * rr.uniform(.8, 1.15), k))
    return out, L

# ---------------------------------------------------------------- rami, chioma, archi
def ramo(P, a, b, capo=0., coda=0.):
    """Ramo grande quanto una strada: sotto è tondo, ai lati la corteccia si alza e fa da sponda."""
    def f(p):
        l, u, d = p; w = P.val(P.wall, d); n = onde(l / 8, u / 8, d / 24, 3, 3); W = w + 2.7 + .8 * n; Dp = 8.5 + 2.4 * rumore(d / 40, 0, 0, 2) + n; body = np.maximum((np.sqrt((l / W) ** 2 + (np.minimum(u, 0) / Dp) ** 2) - 1) * np.minimum(W, Dp) * .8 - .6 * np.sin(np.arctan2(u, l) * 14 + n) * (u < -1), u + .3)
        lip = np.hypot(np.abs(l) - (w + 1.5), (u - .1) * .8) - (1.35 + .55 * rumore(d / 6, np.sign(l) * 3, 0, 7)); s = unisci(body, lip, .5); return np.maximum(s, np.maximum(a - d, d - b))
    M = lambda q: P.at(q[:, 2], q[:, 0], q[:, 1]); V, I, N, g = scolpisci(f, (-24, -13, a - 2), (24, 4, b + 2), (1.2, 1., 2.2), int((b - a) * 48), M); q = Pezzo(V, I, N); an = np.arctan2(g[:, 0], -g[:, 1] + 1.); q.T = .80 + .14 * onde(g[:, 2] / 9, an * 3, 0, 2, 3)[:, None] * np.ones(3); up = facce(q, q.N[:, 1]); S = np.full(len(q.I), F.corteccia); S[(up > .4) & (onde(facce(q, g[:, 2]) / 8, facce(q, g[:, 0]) / 8, 0, 2, 4) > -.1)] = F.muschio; return [(vesti(q, S, np.c_[an * 13, g[:, 2]]), 'base', False)]
class Nuvole:
    """Fogliame: tante palle fuse insieme."""
    def __init__(s, C, R): s.C, s.R = np.array(C, float), np.array(R, float); s.t = cKDTree(s.C)
    def __call__(s, p, k=9):
        q = np.stack(np.broadcast_arrays(*p), -1).reshape(-1, 3); d, i = s.t.query(q, k=min(k, len(s.C)), workers=-1); e = d - s.R[i]; m = e.min(1); v = m - 1.1 * np.log(np.exp(-(e - m[:, None]) / 1.1).sum(1)); return (v + .9 * onde(q[:, 0] / 3.4, q[:, 1] / 3.4, q[:, 2] / 3.4, 2, 5)).reshape(np.broadcast(*p).shape)
GALLERIE = [(1790, 1838), (1902, 1932), (2004, 2052)]
def chioma(P, a, b):
    """Un letto di foglie con i bordi gonfi e tre gallerie da attraversare. In coordinate di strada: lato, altezza, metri."""
    r = np.random.RandomState(9); C, R = [], []
    for d in np.arange(a, b, 4.6):
        w = P.val(P.wall, d)
        for l in (-1, 1): s = r.uniform(3.6, 5.8); C.append((l * (w + s * .92 + .5), r.uniform(-1.8, .4), d + r.uniform(-2, 2))); R.append(s)
        for _ in range(2): s = r.uniform(6, 9.5); C.append((r.uniform(-1, 1) * (w + 3), -s - r.uniform(.6, 3.5), d + r.uniform(-3, 3))); R.append(s)
        if r.rand() < .5: l = r.choice((-1, 1)); s = r.uniform(5, 8); C.append((l * (w + s + 5), r.uniform(-6, 5), d)); R.append(s)
    for g0, g1 in GALLERIE:
        for d in np.arange(g0, g1, 5.2):
            w = P.val(P.wall, d)
            for t in np.linspace(0, np.pi, 11):
                if r.rand() < .10 and .5 < t < 2.6: continue
                s = r.uniform(4.2, 6.2); C.append((np.cos(t) * (w + 6.8), np.sin(t) * 20 + 1, d + r.uniform(-1.6, 1.6))); R.append(s)
    N_ = Nuvole(C, R)
    def f(p): l, u, d = p; w = P.val(P.wall, d); v = N_(p); road = (((np.abs(l) / (w + .6)) ** 3.2 + (np.maximum(u, 0) / 15.) ** 3.2) ** (1 / 3.2) - 1) * 14 + .5 * rumore(l / 2.5, u / 2.5, d / 2.5, 8) * (u > 1); road = np.maximum(road, -.35 - u); return np.maximum(np.maximum(v, -road), np.maximum(a - 6 - d, d - b - 6))
    M = lambda q: P.at(q[:, 2], q[:, 0], q[:, 1]); out = []
    for x0, x1 in ((a - 8, (a + b) / 2), ((a + b) / 2, b + 8)): V, I, N, g = scolpisci(f, (-46, -24, x0), (46, 30, x1), (1.45, 1.35, 1.6), 26000, M); q = Pezzo(V, I, N); c = g[q.I].mean(1); v = onde(c[:, 0] / 16, c[:, 1] / 13, c[:, 2] / 19, 2, 6); S = np.select([v > .30, v > .02, v > -.28], [F.rosso, F.arancio, F.giallo], F.pallido); q.T = (.86 + .16 * liscio(-14, 8, g[:, 1]) + .1 * rumore(g[:, 0] / 3, g[:, 1] / 3, g[:, 2] / 3))[:, None] * np.ones(3); out.append((vesti(q, S), 'base', False))
    return out
def arco(P, d, seme, alto=16., grosso=3.):
    """Radici che escono da terra, scavalcano la strada e rientrano dall'altra parte."""
    r = np.random.RandomState(seme); w = float(P.val(P.wall, d)); out = []
    for k in range(3):
        a, b = d + r.uniform(-7, 7), d + r.uniform(-7, 7); l0, l1 = -(w + r.uniform(7, 11)), w + r.uniform(7, 11); t = np.linspace(0, 1, 19); h = alto * r.uniform(.9, 1.15) * (1 - .06 * k); l = l0 + (l1 - l0) * (t - .055 * np.sin(2 * np.pi * t)); u = -4 + (h + 4) * np.sin(np.pi * t) ** .46 + r.uniform(-1.5, 1.5) * np.sin(2 * np.pi * t + k); C = P.at(a + (b - a) * t + 2.2 * np.sin(t * 7 + k * 2), l, u); m = tubo(C, grosso * (1 - .30 * k) * (1.35 - .5 * np.sin(np.pi * t)), 11, (16, 32), .2, seme + k); m.S[:] = F.corteccia; m.T[:] = .8
        um = m.U * (16, 32); S = np.where((facce(m, m.N[:, 1]) > .35) & (rumore(*(m.P[m.I].mean(1).T / 5), 3) > -.3), F.muschio, F.corteccia); out.append((vesti(m, S, um), 'base', False))
    return out
def treccia(P, a, b, lato, r=.95, seme=0, colore=.85, su=.55, strato=9):
    """Radici intrecciate lungo il bordo: la sponda dei tratti di legno."""
    d = righe(a, b, 3.3); w = P.val(P.wall, d) + 1.0; out = []
    for k in range(2): f = d / 5.5 + k * np.pi + seme; m = tubo(P.at(d, lato * (w + .55 * np.cos(f)), su + .42 * np.sin(f)), r * (.72 + .2 * np.sin(d / 9 + k)), 10, (8, 32), .12, seme + k); m.S[:] = strato; m.T[:] = colore; out.append(m)
    q = somma(out); um = q.U * (16, 32); S = np.where((facce(q, q.N[:, 1]) > .5) & (rumore(*(q.P[q.I].mean(1).T / 4), 9) > .05), F.muschio, strato); return vesti(q, S, um)

# ---------------------------------------------------------------- funghi giganti
def lamelle(x, z, r, alto, su, giu, n, tinta):
    """Lamelle a raggiera sotto un cappello, fatte a pieghe: ogni lamella ha due fianchi che guardano in basso. `r` raggi, `su` e `giu` le quote del solco e del taglio, calcolate da `alto(X, Z)`."""
    a = np.arange(2 * n) / (2 * n) * 2 * np.pi; w = r(a); X, Z = x + np.cos(a)[:, None] * w, z + np.sin(a)[:, None] * w; taglio = np.arange(2 * n) % 2 == 1; Y = alto(X, Z) - np.where(taglio[:, None], np.asarray(giu), np.asarray(su)); m = w.shape[1]; Q = np.stack([X, Y, Z], -1); L = np.stack([Q, np.roll(Q, -1, 0)], 1)
    tan = np.c_[-np.sin(a), 0 * a, np.cos(a)] * np.where(taglio, 1., -1.)[:, None]; N = np.repeat(np.repeat((np.array([0, -1., 0]) + .4 * tan) / math.hypot(1, .4), 2, 0), m, 0); luce = np.where(taglio, 1., .34); T = np.repeat(np.stack([luce, np.roll(luce, -1)], 1).ravel(), m)[:, None] * np.asarray(tinta) * [.72, .58, .40]; k = np.arange(m - 1); q = np.concatenate([np.c_[k, k + 1, m + k], np.c_[k + 1, m + k + 1, m + k]]); return Pezzo(L.reshape(-1, 3), (q[None] + np.arange(2 * n)[:, None, None] * 2 * m).reshape(-1, 3), N, T, PIANO)
def funghi(P, ter, a, b):
    n = round((b - a) / 41); D = a + (np.arange(n) + .5) * (b - a) / n; step = (b - a) / n; cap, fine, below, pieghe = [], [], [], []; r = np.random.RandomState(4); idx = P.tratto(a - 60, b + 60); toni = [('#d42a14', '#fff0d0'), ('#e0701a', '#fff4d8'), ('#c21f2c', '#ffeccc'), ('#e0982a', '#fff6dc')]; gambe = []; basse = P.tratto(0, 1120)
    for k, d0 in enumerate(D):
        w = float(P.val(P.wall, d0)); c = P.at(d0); R0 = math.hypot(step / 2 + 3, w + 3.2) + 1.5; th = np.linspace(0, 2 * np.pi, 49)[:-1]; rad = np.r_[0.02, .18, .34, .48, .60, .70, .78, .85, .91, .965, 1., .985, .9, .72, .45, .2]; drop = np.r_[0, 0, 0, 0, 0, 0, 0, 0, .1, .7, 2.0, 3.3, 3.5, 3.1, 2.9, 2.8]; nr = len(rad); wob = 1 + .035 * np.sin(th * 5 + k) + .02 * np.sin(th * 9 + 2 * k); X = c[0] + np.cos(th)[None] * rad[:, None] * R0 * wob; Z = c[2] + np.sin(th)[None] * rad[:, None] * R0 * wob
        i, lat, _, al = P.dove(X, Z, idx); d = i * P.passo + al; top = P.y[i] + P.tilt[i] * np.clip(lat, -P.wall[i] - 1, P.wall[i] + 1); over = np.maximum(np.abs(d - d0) - step / 2 - 2.6, 0); Y = top - drop[:, None] - np.minimum(over * .3, 1.6) + .035 * (k % 2)
        t0, t1 = (lin(h) for h in toni[k % 4]); g = fuori(griglia(np.stack([X, Y, Z], -1), (False, True)), c - [0, 3, 0]); ring = np.repeat(np.arange(nr), 48); g.T = np.where(ring[:, None] < 12, t0 * 1.15, t1 * .92); g.T *= (.92 + .1 * rumore(g.P[:, 0] / 6, g.P[:, 2] / 6))[:, None]; cap.append(vesti(g, np.where(facce(g, ring) < 11.2, F.cappello, F.crema)))
        def sotto(X, Z): i, lat, _, al = P.dove(X, Z, idx); return P.y[i] + P.tilt[i] * np.clip(lat, -P.wall[i] - 1, P.wall[i] + 1) - np.minimum(np.maximum(np.abs(i * P.passo + al - d0) - step / 2 - 2.6, 0) * .3, 1.6)
        rag = np.array([.24, .45, .72, .90, .96]); pieghe.append(lamelle(c[0], c[2], lambda e: rag * R0 * (1 + .035 * np.sin(e * 5 + k) + .02 * np.sin(e * 9 + 2 * k))[:, None], sotto, (2.6, 2.7, 2.9, 3.2, 3.3), (2.9, 4.1, 4.4, 4.0, 3.5), 76, t1))
        # macchie chiare: dischi appena sopra il cappello
        for _ in range(17):
            q, e = R0 * math.sqrt(r.rand()) * .93, r.rand() * 6.283; x, z = c[0] + q * math.cos(e), c[2] + q * math.sin(e); s = r.uniform(1.3, 3.1); i, lat, _, al = P.dove(np.array([x]), np.array([z]), idx); d = i[0] * P.passo + al[0]
            if abs(d - d0) > step / 2 - s * .8 or abs(abs(lat[0]) - P.wall[i[0]] - 1) < s + 1: continue
            on = abs(lat[0]) < P.wall[i[0]]; t = np.linspace(0, 2 * np.pi, 17)[:-1]; rr = np.array([0.02, 1.])[:, None] * s * (1 + .1 * np.sin(t * 3 + e)); X, Z = x + rr * np.cos(t), z + rr * np.sin(t); i, lat, _, _ = P.dove(X, Z, idx); H = np.array([.08, .07] if on else [.5, -.1])[:, None]; cap.append(Pezzo.__new__(Pezzo)); m = griglia(np.stack([X, P.quota(i, lat) + H, Z], -1), (False, True), T=t1, S=F.cappello); cap[-1] = fuori(m, m.P - [0, 1, 0])
        # gambo: scende dove sotto non passa nessuno
        best = None
        for q in np.linspace(0, R0 * .55, 6):
            for e in np.linspace(0, 6.283, 13)[:-1]:
                x, z = c[0] + q * math.cos(e), c[2] + q * math.sin(e); i, _, dd, _ = P.dove(np.array([x]), np.array([z]), basse)
                if dd[0] > P.wall[i[0]] + 15 and best is None: best = (x, z)
        if best is None: best = 'niente'; 
        if best != 'niente':
            gy = float(ter.alto(*best)) - 2; ty = c[1] - 2.6; t = np.linspace(0, 1, 9); C = np.stack([best[0] + (c[0] - best[0]) * t ** 4 * .6, gy + (ty - gy) * t, best[1] + (c[2] - best[1]) * t ** 4 * .6], -1); q = tubo(C, 6.6 * (1.45 - .75 * np.sin(np.pi * np.clip(t * .8 + .1, 0, 1)) + .25 * t ** 4), 16, None, .08, k); i, lat, _, _ = P.dove(q.P[:, 0], q.P[:, 2], idx); q.P[:, 1] = np.minimum(q.P[:, 1], P.quota(i, lat) - 1.4); q.S[:] = F.crema; q.T[:] = lin('#f3dfc0') * .95; below.append(q); gambe.append((best[0], best[1], 8.5))
            s = np.linspace(0, 2 * np.pi, 33)[:-1]; o = C[6]; rr = np.array([5.6, 8.6, 9.4])[:, None] * (1 + .05 * np.sin(s * 6)); q = fuori(griglia(np.stack([o[0] + rr * np.cos(s), o[1] - np.array([-.6, .8, 2.4])[:, None] + .3 * np.sin(s * 9), o[2] + rr * np.sin(s)], -1), (False, True)), o); q.S[:] = F.crema; q.T[:] = lin('#ffe9c9'); below.append(q)
    d = righe(a + 2, b - 2, 2.4)
    for l in (-1, 1): m = tubo(P.at(d, l * (P.val(P.wall, d) + 1.15), .55 + .22 * np.sin(d * .9)), .95 + .22 * np.sin(d * .9 + 1), 8, None, .05, 3); m.S[:] = F.crema; m.T[:] = lin('#ffedd0'); fine.append(m)
    return [(somma(cap), 'base', False), (somma(below), 'base', False), (somma(fine), 'base', False), (somma(pieghe), 'fine', False)], gambe

def fungo(x, y0, z, top, R, tono, seme, bombato=.62, n=24):
    """Un fungo gigante che cresce accanto alla strada: cappello a cupola con macchie, lamelle e gambo."""
    r = np.random.RandomState(seme); t0, t1 = (lin(h) for h in tono); a = np.linspace(0, 2 * np.pi, n + 1)[:-1]; pr = np.array([[.01, 1.], [.25, .96], [.5, .82], [.72, .60], [.88, .34], [.97, .10], [1., -.06], [.95, -.12], [.7, .02], [.4, .08], [.2, .1]]); w = 1 + .04 * np.sin(a * 5 + seme) + .02 * np.sin(a * 11); H = R * bombato; k = np.repeat(np.arange(len(pr)), n)
    q = fuori(griglia(np.stack([x + pr[:, :1] * R * w * np.cos(a), top - H + pr[:, 1:] * H + .04 * R * np.sin(a * 3 + seme) * pr[:, :1], z + pr[:, :1] * R * w * np.sin(a)], -1), (False, True)), (x, top - H * .6, z)); q.T = np.where(k[:, None] < 7, t0 * (1.12 - .25 * pr[k, :1]), t1 * (.95 - .12 * (np.tile(np.arange(n), len(pr)) % 2)[:, None])); L = [vesti(q, np.where(facce(q, k) < 6.6, F.cappello, F.crema))]
    for j in range(15):
        u, b = .16 + .74 * math.sqrt(r.rand()), r.rand() * 6.283; s = R * r.uniform(.06, .13); up = float(np.interp(u, pr[:7, 0], pr[:7, 1])); g_ = np.linspace(0, 2 * np.pi, 9)[:-1]; o = np.array([x + u * R * math.cos(b), top - H + up * H, z + u * R * math.sin(b)]); v = np.array([math.cos(b) * u * .9, 1, math.sin(b) * u * .9]); v /= np.linalg.norm(v); e1 = np.cross(v, (0, 0, 1)); e1 /= np.linalg.norm(e1); e2 = np.cross(v, e1); L.append(fuori(griglia(np.stack([o + (e1 * np.cos(g_)[:, None] + e2 * np.sin(g_)[:, None]) * q * s + v * h * s for q, h in ((.02, .40), (.7, .28), (1.02, -.25))]), (False, True), T=t1, S=F.cappello), o - v * s))
    t = np.linspace(0, 1, 8); bend = r.uniform(-.12, .12, 2) * (top - y0); C = np.stack([x + bend[0] * np.sin(np.pi * t), y0 - 1.5 + (top - H * .92 - y0 + 1.5) * t, z + bend[1] * np.sin(np.pi * t)], -1); g = tubo(C, R * (.30 - .10 * t + .16 * (1 - t) ** 4), 14, None, .05, seme); g.S[:] = F.crema; g.T[:] = lin('#f6e6cc'); L.append(g)
    e = np.linspace(0, 2 * np.pi, 25)[:-1]; o = C[5]; rr = R * np.array([.20, .33, .37])[:, None] * (1 + .05 * np.sin(e * 5)); c = fuori(griglia(np.stack([o[0] + rr * np.cos(e), o[1] + R * np.array([.03, -.03, -.13])[:, None] + .012 * R * np.sin(e * 9), o[2] + rr * np.sin(e)], -1), (False, True)), o - [0, R, 0]); c.S[:] = F.crema; c.T[:] = lin('#ffe9c9'); L.append(c); rag = np.array([.26, .42, .70, .90, .95]); return [(somma(L), 'base', False), (lamelle(x, z, lambda e: rag * R * (1 + .04 * np.sin(e * 5 + seme) + .02 * np.sin(e * 11))[:, None], lambda X, Z: X * 0 + top - H, np.array([-.09, -.08, -.02, .10, .11]) * H, np.array([.0, .16, .20, .22, .15]) * H, n * 3, t1), 'fine', False)]

# ---------------------------------------------------------------- tronchi che reggono, alberi giganti
def tronco(p, alto, r, seme, lati=15, piega=4., cima=.62):
    t = np.linspace(0, 1, 12); rs = np.random.RandomState(seme); e = rs.rand() * 6.28; C = np.stack([p[0] + piega * np.sin(t * 2.6) * math.cos(e), p[1] - 3 + (alto + 3) * t, p[2] + piega * np.sin(t * 2.6) * math.sin(e)], -1); R = r * (1 + 1.15 * np.exp(-t * alto / (r * 1.15)) - (1 - cima) * t); m = tubo(C, R, lati, (16, 32), .12, seme); m.S[:] = F.corteccia; m.T[:] = .82; um = m.U * (16, 32); c = m.P[m.I].mean(1); S = np.where((c[:, 1] < p[1] + r * 1.2) & (rumore(*(c.T / 6), 4) > .0), F.muschio, F.corteccia); return vesti(m, S, um), C[-1]
def braccio(a, b, r0, r1, seme): t = np.linspace(0, 1, 8)[:, None]; C = np.asarray(a) * (1 - t) + np.asarray(b) * t + np.array([0, 1, 0]) * (np.sin(np.pi * t) * -.10 * np.linalg.norm(np.asarray(b) - a)); m = tubo(C, np.linspace(r0, r1, 8), 9, (16, 32), .14, seme); m.S[:] = F.corteccia; m.T[:] = .8; return m
