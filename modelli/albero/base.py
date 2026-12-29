# Attrezzi del mondo del Grande albero: percorso, rumore, forme scolpite, ombre negli angoli, file per il gioco.
# Unità: metri, x e z a terra, y in alto, come nel gioco. Le tinte sono luce (lineari) da 0 a 1; `strato` è il numero dell'immagine.
import json, math, struct, gzip
import numpy as np
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import fast_simplification

PIANO, LUCE, BRACE, TELA = -3, -2, -1, 252        # strati senza immagine: tinta unita, luce forte, luce leggera, stoffa

# ---------------------------------------------------------------- percorso
class Pista:
    def __init__(s, d):
        s.N = d['N']; s.passo = d['step']; s.L = d['length']
        for k in ('x', 'z', 'tx', 'tz', 'y', 'tilt', 'curv', 'half', 'wall'): setattr(s, k, np.array(d[k]))
        s.land = np.array(d['land']); s.pads = d['pads']; s.tree = cKDTree(np.c_[s.x, s.z])
    def _i(s, d):
        u = np.mod(np.asarray(d, float) / s.passo, s.N); i = np.floor(u).astype(int) % s.N; return i, (i + 1) % s.N, u - np.floor(u)
    def val(s, a, d): i, j, f = s._i(d); return a[i] * (1 - f) + a[j] * f
    def at(s, d, lat=0., alto=0.):
        """Punti a `d` metri dalla partenza, `lat` a destra del centro, `alto` sopra la strada."""
        i, j, f = s._i(d); lat = np.asarray(lat, float); m = lambda a: a[i] * (1 - f) + a[j] * f
        tx, tz = m(s.tx), m(s.tz); w = m(s.wall) + 1; y = m(s.y) + m(s.tilt) * np.clip(lat, -w, w)
        return np.stack(np.broadcast_arrays(m(s.x) - tz * lat, y + alto, m(s.z) + tx * lat), -1)
    def verso(s, d): i, j, f = s._i(d); return np.arctan2(s.tx[i] * (1 - f) + s.tx[j] * f, s.tz[i] * (1 - f) + s.tz[j] * f)
    def tratto(s, a, b): return np.arange(int(a / s.passo), int(b / s.passo) + 1) % s.N
    def dove(s, x, z, idx=None):
        """Il punto di strada più vicino (fra i campioni `idx`): indice, lato, distanza dal centro, scarto lungo la strada."""
        if idx is None: d, i = s.tree.query(np.c_[np.ravel(x), np.ravel(z)])
        else: d, k = cKDTree(np.c_[s.x[idx], s.z[idx]]).query(np.c_[np.ravel(x), np.ravel(z)]); i = np.asarray(idx)[k]
        dx, dz = np.ravel(x) - s.x[i], np.ravel(z) - s.z[i]; sh = np.shape(x)
        return i.reshape(sh), (dx * -s.tz[i] + dz * s.tx[i]).reshape(sh), d.reshape(sh), (dx * s.tx[i] + dz * s.tz[i]).reshape(sh)
    def quota(s, i, lat): w = s.wall[i] + 1; return s.y[i] + s.tilt[i] * np.clip(lat, -w, w)

# ---------------------------------------------------------------- rumore
_r = np.random.RandomState(11); _P = np.tile(_r.permutation(256), 3); _G = _r.normal(size=(256, 3)); _G /= np.linalg.norm(_G, axis=1)[:, None]; _G = _G.astype(np.float32)
def rumore(x, y, z=0., seme=0):
    """Rumore morbido fra circa -1 e 1."""
    x, y, z = np.broadcast_arrays(np.asarray(x, np.float32), np.asarray(y, np.float32), np.asarray(z, np.float32) + np.float32(seme * 7.31)); X = [np.floor(a).astype(np.int32) for a in (x, y, z)]; F = [a - b for a, b in zip((x, y, z), X)]; X = [a & 255 for a in X]
    u = [f * f * f * (f * (f * 6 - 15) + 10) for f in F]; out = 0
    for i in (0, 1):
        for j in (0, 1):
            for k in (0, 1):
                g = _G[_P[_P[_P[X[0] + i] + X[1] + j] + X[2] + k]]; w = (u[0] if i else 1 - u[0]) * (u[1] if j else 1 - u[1]) * (u[2] if k else 1 - u[2])
                out = out + w * (g[..., 0] * (F[0] - i) + g[..., 1] * (F[1] - j) + g[..., 2] * (F[2] - k))
    return out * 1.7
def onde(x, y, z=0., n=3, seme=0): return sum(rumore(np.multiply(x, 2 ** o), np.multiply(y, 2 ** o), np.multiply(z, 2 ** o), seme + o) / 2 ** o for o in range(n))
def liscio(a, b, v): t = np.clip((np.asarray(v, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unisci(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)      # distanza della somma, con raccordo
def togli(a, b, k): return -unisci(-a, b, k)                                                                       # `a` meno `b`
def lin(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def capsula(P, a, b, ra, rb):
    a, b = np.asarray(a, float), np.asarray(b, float); ab = b - a; t = np.clip(sum((P[k] - a[k]) * ab[k] for k in range(3)) / (ab @ ab), 0, 1)
    return np.sqrt(sum((P[k] - a[k] - ab[k] * t) ** 2 for k in range(3))) - (ra + (rb - ra) * t)
def catena(P, punti, raggi, k=2.):
    d = None
    for a, b, ra, rb in zip(punti, punti[1:], raggi, raggi[1:]): q = capsula(P, a, b, ra, rb); d = q if d is None else unisci(d, q, k)
    return d

# ---------------------------------------------------------------- pezzi
class Pezzo:
    """Vertici, normali, tinta (luce), strato, uv e triangoli di una cosa sola."""
    def __init__(s, P, I, N=None, T=1., S=0, U=None):
        s.P = np.asarray(P, float).reshape(-1, 3); s.I = np.asarray(I, int).reshape(-1, 3); n = len(s.P)
        s.T = np.broadcast_to(np.asarray(T, float).reshape(-1, 1) if np.ndim(T) == 1 and len(np.atleast_1d(T)) == n and n != 3 else np.asarray(T, float), (n, 3)).copy(); s.S = np.broadcast_to(np.asarray(S, int), (n,)).copy(); s.U = None if U is None else np.asarray(U, float).reshape(-1, 2)
        s.N = normali(s.P, s.I) if N is None else np.asarray(N, float).reshape(-1, 3); s.gira()
    def gira(s):
        """I triangoli guardano dalla parte della loro normale."""
        a, b, c = (s.P[s.I[:, k]] for k in range(3)); m = s.N[s.I].sum(1); bad = (np.cross(b - a, c - a) * m).sum(1) < 0; s.I[bad] = s.I[bad][:, [0, 2, 1]]; return s
    def muovi(s, p=(0, 0, 0), r=0., k=1.):
        c, n = math.cos(r), math.sin(r); M = np.array([[c, 0, n], [0, 1, 0], [-n, 0, c]]); s.P = (s.P * k) @ M.T + np.asarray(p, float); s.N = s.N @ M.T; return s
    def spigoli(s, gradi=40):
        """Sdoppia i vertici dove le facce fanno uno spigolo: roccia e legno restano netti."""
        a, b, c = (s.P[s.I[:, k]] for k in range(3)); f = np.cross(b - a, c - a); f /= np.linalg.norm(f, axis=1)[:, None] + 1e-12; co = s.I.ravel(); fa = np.repeat(np.arange(len(s.I)), 3)
        # ogni angolo prende la media delle facce vicine che guardano quasi dalla stessa parte
        g = (f[fa] * 1.0); key = co.astype(np.int64) * 64 + (np.round((g + 1) * 1.5).astype(int) @ [16, 4, 1]); _, first, inv = np.unique(key, return_index=True, return_inverse=True); N = np.zeros((len(first), 3)); np.add.at(N, inv, g)
        old = co[first]; s.P, s.T, s.S = s.P[old], s.T[old], s.S[old]; s.U = None if s.U is None else s.U[old]; s.N = N / (np.linalg.norm(N, axis=1)[:, None] + 1e-12); s.I = inv.reshape(-1, 3); return s
def fuori(q, C):
    """Le normali guardano via da `C` (un punto, o uno per vertice)."""
    if ((q.P - C) * q.N).sum() < 0: q.N = -q.N; q.gira()
    return q
def normali(P, I):
    a, b, c = (P[I[:, k]] for k in range(3)); f = np.cross(b - a, c - a); N = np.zeros_like(P); [np.add.at(N, I[:, k], f) for k in range(3)]; return N / (np.linalg.norm(N, axis=1)[:, None] + 1e-12)
def somma(L):
    L = [q for q in L if q is not None and len(q.I)]; at = np.cumsum([0] + [len(q.P) for q in L]); uv = all(q.U is not None for q in L)
    o = Pezzo.__new__(Pezzo); o.P = np.concatenate([q.P for q in L]); o.N = np.concatenate([q.N for q in L]); o.T = np.concatenate([q.T for q in L]); o.S = np.concatenate([q.S for q in L]); o.U = np.concatenate([q.U for q in L]) if uv else None; o.I = np.concatenate([q.I + a for q, a in zip(L, at)]); return o
def griglia(P, chiusa=(False, False), **k):
    """Pelle su una griglia di punti (a, b, 3)."""
    n, m = P.shape[:2]; A = np.arange(n - (not chiusa[0]))[:, None]; B = np.arange(m - (not chiusa[1]))[None]; q = lambda a, b: ((a % n) * m + b % m)
    a, b, c, d = (np.broadcast_to(x, (A.size, B.size)).ravel() for x in (q(A, B), q(A + 1, B), q(A + 1, B + 1), q(A, B + 1))); return Pezzo(P.reshape(-1, 3), np.r_[np.c_[a, b, c], np.c_[a, c, d]], **k)
def scolpisci(f, lo, hi, passo, tri=None, mappa=None):
    """Superficie dove `f` vale zero, sfoltita a `tri` triangoli. `mappa` porta dalle coordinate della griglia al mondo. Restituisce punti, triangoli, normali e i punti nella griglia."""
    p = np.broadcast_to(np.asarray(passo, float), 3); ax = [np.arange(a, b + q, q) for a, b, q in zip(lo, hi, p)]; G = np.meshgrid(*ax, indexing='ij'); v = f(G).astype(np.float32)
    v[0], v[-1], v[:, 0], v[:, -1], v[:, :, 0], v[:, :, -1] = (np.maximum(q, .01) for q in (v[0], v[-1], v[:, 0], v[:, -1], v[:, :, 0], v[:, :, -1])); q, I, _, _ = marching_cubes(v, 0., spacing=tuple(p)); q = q + np.array([a[0] for a in ax]); I = I.astype(int)
    if tri and len(I) > tri: q, I = fast_simplification.simplify(q.astype(np.float32), I.astype(np.int32), target_reduction=1 - tri / len(I), agg=5); q = q.astype(float); I = I.astype(int)
    e = .35; g = np.stack([f([q[:, j] + (e if j == k else 0) for j in range(3)]) - f([q[:, j] - (e if j == k else 0) for j in range(3)]) for k in range(3)], -1).astype(float); g /= np.linalg.norm(g, axis=1)[:, None] + 1e-9
    if mappa is None: return q, I, g, q
    W = mappa(q); return W, I, (mappa(q + g * .2) - W) / .2, q
def tubo(C, r, lati=10, uv=None, storto=0., seme=0, chiudi=True, schiaccia=None):
    """Tubo lungo i punti `C`, raggio `r` (uno per punto), con bozzi grandi `storto` volte il raggio."""
    C = np.asarray(C, float); n = len(C); r = np.broadcast_to(np.asarray(r, float), n); D = np.gradient(C, axis=0); D /= np.linalg.norm(D, axis=1)[:, None] + 1e-9
    u = np.cross(D[0], (0, 1, 0) if abs(D[0][1]) < .9 else (1, 0, 0)); A = []
    for d in D: u = u - d * (u @ d); u /= np.linalg.norm(u) + 1e-9; A.append(u)
    A = np.array(A); Bn = np.cross(D, A); a = np.arange(lati) / lati * 2 * np.pi; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    R = r[:, None] * (1 + storto * onde(np.cos(a)[None] * 1.4 + seme, np.sin(a)[None] * 1.4, s[:, None] / (r.mean() * 3 + .1), 2, seme)); P = C[:, None] + (A[:, None] * np.cos(a)[None, :, None] + Bn[:, None] * np.sin(a)[None, :, None]) * R[..., None]
    U = None
    if uv: a2 = np.arange(lati + 1) / lati; P = np.concatenate([P, P[:, :1]], 1); U = np.stack(np.broadcast_arrays(a2[None] * max(1, round(2 * np.pi * r.mean() / uv[0])), s[:, None] / uv[1]), -1)
    m = fuori(griglia(P, (False, not uv), U=U), np.repeat(C, P.shape[1], 0))
    if uv: # la cucitura non si deve vedere
        k = np.arange(n) * (lati + 1); q = m.N[k] + m.N[k + lati]; q /= np.linalg.norm(q, axis=1)[:, None] + 1e-9; m.N[k] = m.N[k + lati] = q
    return m
def palla(suddivisioni=2):
    t = (1 + 5 ** .5) / 2; V = np.array([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]], float); V /= np.linalg.norm(V[0])
    I = np.array([[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]])
    for _ in range(suddivisioni):
        E = np.sort(np.r_[I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]], 1); u, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel(); M = V[u].mean(1); M /= np.linalg.norm(M, axis=1)[:, None]; n = len(I); a, b, c = inv[:n] + len(V), inv[n:2 * n] + len(V), inv[2 * n:] + len(V); V = np.r_[V, M]
        I = np.r_[np.c_[I[:, 0], a, c], np.c_[I[:, 1], b, a], np.c_[I[:, 2], c, b], np.c_[a, b, c]]
    return V, I
def bozzo(c, r, seme=0, sub=2, forza=.25, grana=1.6, **k):
    """Sasso, zolla o ciuffo: una palla mossa dal rumore."""
    V, I = palla(sub); n = 1 + forza * onde(V[:, 0] * grana + seme * 3.7, V[:, 1] * grana, V[:, 2] * grana, 2, seme); return Pezzo(np.asarray(c) + V * n[:, None] * np.asarray(r, float), I, **k)

# ---------------------------------------------------------------- ombre negli angoli e luci cotte nelle tinte
def ombre(pezzi, ostacoli=(), raggi=40, lungo=38., cielo=.55):
    """Per ogni vertice: quanta luce gli arriva intorno e quanto cielo vede davvero."""
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    sc = rs.EmbreeScene(); tutto = [np.concatenate([q.P[q.I] for q in [*pezzi, *ostacoli]]).astype(np.float32)]; TriangleMesh(sc, tutto[0])
    k = np.arange(raggi) + .5; h = np.sqrt(k / raggi); a = np.pi * (1 + 5 ** .5) * k; D = np.c_[h * np.cos(a), h * np.sin(a), np.sqrt(1 - k / raggi)]; rng = np.random.RandomState(5); out = []
    for q in pezzi:
        N = q.N / (np.linalg.norm(q.N, axis=1)[:, None] + 1e-9); t = np.where(np.abs(N[:, 1:2]) < .9, [[0, 1, 0]], [[1, 0, 0]]); A = np.cross(t, N); A /= np.linalg.norm(A, axis=1)[:, None] + 1e-9; B = np.cross(N, A); w = rng.rand(len(N)) * 6.28; c, s = np.cos(w)[:, None], np.sin(w)[:, None]; A, B = A * c + B * s, B * c - A * s; lit = np.zeros(len(N)); sky = np.zeros(len(N))
        for d in D: v = (A * d[0] + B * d[1] + N * d[2]).astype(np.float32); hit = sc.run((q.P + N * .06).astype(np.float32), v, query='DISTANCE'); up = cielo + (1 - cielo) * liscio(-.35, .7, v[:, 1]); free = hit > 1e6; sky += free; lit += np.where(free, 1, np.clip(hit / lungo, 0, 1) ** .7 * .9) * up
        out.append((np.clip(lit / raggi / .86, 0, 1), sky / raggi))
    return out
def codifica(T):
    """Dalla luce lineare ai byte: il gioco fa il conto inverso, t*t*(t*.305+.695)."""
    x = np.linspace(0, 1, 1025); y = x * x * (x * .305 + .695); return np.round(np.interp(np.clip(T, 0, 1), y, x) * 255).astype(np.uint8)

# ---------------------------------------------------------------- file del gioco
class Mondo:
    def __init__(s, vecchio):
        d = gzip.open(vecchio).read(); n = struct.unpack('<I', d[:4])[0]; at = 4 + n; s.file = {}
        for name, size in json.loads(d[4:at]): s.file[name] = d[at:at + size]; at += size
        s.v = json.loads(s.file['albero.json']); s.vb = s.file['albero.bin']; s.bin = bytearray(); s.info = dict(blocchi=[], tipi=[], gioco=[], foto=[], piccoli=[], acqua=[], strati=[]); s.tri = 0
    def _metti(s, a): s.bin += b'\0' * (-len(s.bin) % 4); at = len(s.bin); s.bin += a.tobytes(); return at
    def leggi(s, d, uv=True):
        """Un pezzo del mondo di prima."""
        g = lambda t, n, at: np.frombuffer(s.vb, t, n, at); v = d['v']; K = g('u1', v * 4, d['k']).reshape(-1, 4); t = K[:, :3] / 255
        S = K[:, 3].astype(int) - 3; q = Pezzo.__new__(Pezzo); q.P = g('<i2', v * 4, d['p']).reshape(-1, 4)[:, :3] / 32767 * d['r'] + np.array(d['c']); q.N = g('i1', v * 4, d['n']).reshape(-1, 4)[:, :3] / 127.; q.T = t * t * (t * .305 + .695); q.S = S; q.I = g('<u4' if d['w'] else '<u2', d['m'], d['i']).reshape(-1, 3).astype(int); q.U = g('<f4', v * 2, d['u']).reshape(-1, 2).astype(float) if 'u' in d else None; return q
    def scrivi(s, q, nome=None, cut=None):
        """Mette un pezzo nel file e ne restituisce la scheda."""
        used, inv = np.unique(q.I, return_inverse=True); P, N, T, S = q.P[used], q.N[used], q.T[used], q.S[used]; I = inv.reshape(-1, 3); c = (P.min(0) + P.max(0)) / 2; r = max(1e-3, float(np.abs(P - c).max())); n = len(P)
        p = np.zeros((n, 4), '<i2'); p[:, :3] = np.round((P - c) / r * 32767); k = np.zeros((n, 4), 'u1'); k[:, :3] = codifica(T); k[:, 3] = S + 3; m = np.zeros((n, 4), 'i1'); m[:, :3] = np.round(N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9) * 127); w = n > 65535
        d = dict(c=[round(float(v), 4) for v in c], r=r, v=n, p=s._metti(p), n=s._metti(m), k=s._metti(k), i=s._metti(I.astype('<u4' if w else '<u2').ravel()), m=int(I.size), w=bool(w))
        if q.U is not None: d['u'] = s._metti(q.U[used].astype('<f4'))
        if nome: d['nome'] = nome
        if cut: d['cut'] = cut
        return d
    def blocco(s, q, cl='base', cast=True, lato=160., lod=0, mezzo=0.):
        """Un pezzo unico, tagliato a riquadri così si disegna solo ciò che è in vista. `mezzo`: 0.5 per tenere intero ciò che sta a cavallo dello zero. `lod`: da quanti metri in poi basta la versione leggera."""
        c = q.P[q.I].mean(1); key = np.floor(c[:, 0] / lato + mezzo).astype(int) * 1000 + np.floor(c[:, 2] / lato + mezzo).astype(int)
        for k in np.unique(key): o = Pezzo.__new__(Pezzo); o.P, o.N, o.T, o.S, o.U, o.I = q.P, q.N, q.T, q.S, q.U, q.I[key == k]; d = s.scrivi(o); d.update(cl=cl, cast=bool(cast)); s.info['blocchi'].append(d); s.tri += len(o.I); lod and len(o.I) > 700 and s.leggero(o, d, lod)
    def leggero(s, q, d, lod, quota=.2):
        """La versione da lontano di un riquadro: un quinto dei triangoli, tinte e strati presi dal punto più vicino."""
        used = np.unique(q.I); u, inv = np.unique(np.round(q.P[used] * 50).astype(np.int64), axis=0, return_inverse=True); at = np.zeros(len(q.P), int); at[used] = inv.ravel(); I = at[q.I]; I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]
        V, J = fast_simplification.simplify((u / 50).astype(np.float32), I.astype(np.int32), target_reduction=1 - quota, agg=6); V, J = V.astype(float), J.astype(int); k = cKDTree(q.P[used]).query(V)[1]; f = cKDTree(q.P[q.I].mean(1)).query(V[J].mean(1))[1]; S = q.S[q.I[f, 0]]
        key = J.astype(np.int64) * 512 + S[:, None]; w, inv = np.unique(key, return_inverse=True); old = w // 512; o = Pezzo.__new__(Pezzo); o.P, o.N, o.T, o.S, o.U, o.I = V[old], q.N[used][k][old], q.T[used][k][old], (w % 512).astype(int), None, inv.reshape(-1, 3); o.gira(); e = s.scrivi(o); e.update(cl='sagoma', cast=False, da=lod, c0=d['c'], r0=d['r']); d['a'] = lod; s.info['blocchi'].append(e)
    def copia(s, d, **more):
        """Porta di qua, tale e quale, un oggetto ripetuto del mondo di prima."""
        o = {k: v for k, v in d.items() if k not in ('p', 'n', 'k', 'i', 'u', 'l')}; g = lambda t, n, at: np.frombuffer(s.vb, t, n, at); o.update(p=s._metti(g('<i2', d['v'] * 4, d['p'])), n=s._metti(g('i1', d['v'] * 4, d['n'])), k=s._metti(g('u1', d['v'] * 4, d['k'])), i=s._metti(g('<u4' if d['w'] else '<u2', d['m'], d['i'])))
        if 'u' in d: o['u'] = s._metti(g('<f4', d['v'] * 2, d['u']))
        o.update(more); return o
