"""Salti e scorciatoie del Pianeta Terra: le forme comuni al Grande albero e alla Gola. Le misure arrivano dal gioco (src/game/terra.js, salti.js).
Ogni forma e' (punti, triangoli, materiale, tinta); chi la usa la mette fra i suoi pezzi con le sue immagini. Metri, y in alto."""
import json, math, os, subprocess
import numpy as np
from scipy.spatial import cKDTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
smooth = lambda v: (lambda t: t * t * (3 - 2 * t))(np.clip(v, 0, 1))

class Taglio:
    """Una scorciatoia: `at(s, n, up)` come la strada, `s` metri dall'imbocco e `n` metri a destra del centro."""
    def __init__(s, d): s.__dict__.update({k: v for k, v in d.items() if k != 'rows'}); s.R = np.array(d['rows']); s.R[:, 3] = np.unwrap(s.R[:, 3]); s.tree = cKDTree(s.R[:, 1:3])
    def riga(s, at, k): return np.interp(at, s.R[:, 0], s.R[:, k])
    def at(s, m, n=0., up=0.):
        m, n = np.broadcast_arrays(np.asarray(m, float), np.asarray(n, float)); h = s.riga(m, 3); f = np.clip(n / s.half, -1, 1); y0 = s.riga(m, 5); y = y0 + np.where(f < 0, (y0 - s.riga(m, 4)) * f, (s.riga(m, 6) - y0) * f); return np.stack([s.riga(m, 1) - np.cos(h) * n, y + up, s.riga(m, 2) + np.sin(h) * n], -1)
    def verso(s, m): return s.riga(m, 3)
    def dove(s, x, z):
        """Metri lungo la scorciatoia, metri a destra, distanza dal centro."""
        x, z = np.asarray(x, float), np.asarray(z, float); d, i = s.tree.query(np.c_[x.ravel(), z.ravel()]); q = s.R[i]; dx, dz = x.ravel() - q[:, 1], z.ravel() - q[:, 2]; c, n = np.cos(q[:, 3]), np.sin(q[:, 3]); return (q[:, 0] + dx * n + dz * c).reshape(x.shape), (-dx * c + dz * n).reshape(x.shape), d.reshape(x.shape)
    def libero(s, x, z, r=0., prima=0.):
        """Vero dove non da' fastidio: a piu' di `r` metri dal bordo del sentiero."""
        m, _, d = s.dove(x, z); return (d > s.half + r) | (m < prima) | (m > s.len - prima)

class Salti:
    def __init__(s, pista):
        d = json.loads(subprocess.run(['node', 'modelli/salti.mjs', pista], cwd=ROOT, capture_output=True, text=True, check=True).stdout); s.firma, s.L, s.leaps = d['firma'], d['length'], d['leaps']; s.cuts = [Taglio(c) for c in d['cuts']]
    def alto(s, l, m, x):
        """Altezza del salto `l`, `m` metri dal suo inizio e `x` di lato."""
        m = m - l['skew'] * x
        if l['r']: e = ((m - l['r']) ** 2 + x * x) / l['r'] ** 2; return np.where(e >= 1, 0., l['h'] * np.clip(1 - e, 0, 1) ** .6)
        p = np.array(l['pts']); y = np.interp(m, p[:, 0], p[:, 1], 0, 0); return np.where(np.abs(x) <= (l['w'] or 1e9) / 2 + 1e-6, y, 0.)
    def bump(s, d, lat=0., cut=None):
        """Quanto il suolo sta sopra la strada, come `track.bump` nel gioco."""
        d, lat = np.broadcast_arrays(np.asarray(d, float), np.asarray(lat, float)); up = np.zeros(d.shape)
        for l in s.leaps:
            if l['cut'] == cut: up = np.maximum(up, s.alto(l, (d - l['d'] + 40) % s.L - 40 if cut is None else d - l['d'], lat - l['lat']))
        return up

def griglia(P):
    n, m = P.shape[:2]; i, j = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij'); a = (i * m + j).ravel(); return P.reshape(-1, 3), np.r_[np.c_[a, a + 1, a + m], np.c_[a + 1, a + m + 1, a + m]]
def tubo(C, r, lati=9, storto=0., seme=0, capi=True):
    C = np.asarray(C, float); n = len(C); r = np.broadcast_to(np.asarray(r, float), (n,)); D = np.gradient(C, axis=0); D /= np.linalg.norm(D, axis=1)[:, None] + 1e-9; u = np.cross(D, [0, 1, 0]); u /= np.linalg.norm(u, axis=1)[:, None] + 1e-9; v = np.cross(u, D); a = np.arange(lati + 1) / lati * 2 * np.pi; k = 1 + storto * np.sin(a[None] * 3 + np.arange(n)[:, None] * .9 + seme) * np.cos(np.arange(n)[:, None] * .7 + seme * 2)
    P, I = griglia(C[:, None] + (u[:, None] * np.cos(a)[None, :, None] + v[:, None] * np.sin(a)[None, :, None]) * (r[:, None] * k)[..., None])
    if capi: # i due tondi in cima
        for e, o in ((0, 0), (n - 1, (n - 1) * (lati + 1))): I = np.r_[I, np.c_[np.full(lati, len(P)), o + np.arange(lati), o + np.arange(lati) + 1]]; P = np.r_[P, C[e][None]]
    return P, I

def gira(P, I, verso):
    """I triangoli guardano in su (`su`), verso l'esterno di una forma chiusa (`fuori`) o dalla parte di un vettore."""
    P, I = np.asarray(P, float), np.asarray(I, int).reshape(-1, 3); q = P - P.mean(0); a, b, c = (q[I[:, k]] for k in range(3)); n = np.cross(b - a, c - a); k = (a * np.cross(b, c)).sum() if isinstance(verso, str) and verso == 'fuori' else n[:, 1].sum() if isinstance(verso, str) else (n @ np.asarray(verso)).sum(); return P, I if k >= 0 else I[:, ::-1]
def lisce(P, I):
    """Normali morbide."""
    a, b, c = (P[I[:, k]] for k in range(3)); n = np.cross(b - a, c - a); N = np.zeros_like(P); [np.add.at(N, I[:, k], n) for k in range(3)]; return N / (np.linalg.norm(N, axis=1)[:, None] + 1e-12)

class Forme:
    """Le forme di un salto. `pos(m, x, up)`: dai metri lungo la strada, di lato e in alto al mondo. `largo(m)`: fin dove arriva la strada, barriera compresa."""
    def __init__(s, S, l, pos, largo, seme=0): s.S, s.l, s.pos, s.largo, s.r, s.out = S, l, pos, largo, np.random.RandomState(int(l['d']) + seme), []
    def add(s, PI, che, tinta=(1, 1, 1), verso='fuori'): s.out.append((*gira(*PI, verso), che, tinta if isinstance(tinta, str) else np.asarray(tinta, float))); return s
    def su(s, m, x, extra=0.): return s.pos(m, s.l['lat'] + x, s.S.alto(s.l, m, x) + extra)
    def tratti(s):
        """Le rampe continue del profilo e, fra l'una e l'altra, i salti in verticale: ([(da, a)], [(dove, sopra, sotto)])."""
        p = s.l['pts']; runs, drops, a = [], [], p[0][0]
        for q, o in zip(p, p[1:]):
            if o[0] - q[0] < .1: runs.append((a, q[0])); drops.append((q[0], q[1], o[1])); a = o[0]
        runs.append((a, p[-1][0])); return [(a, b) for a, b in runs if b - a > .1], drops
    def mezza(s, m): return (s.l['w'] / 2) if s.l['w'] else s.largo(m)
    def parete(s, m, su, giu, che, tinta, oltre=0., n=25):
        """Faccia verticale sotto un ciglio, un po' irregolare."""
        w = s.mezza(m) + oltre; x = np.linspace(-w, w, n); j = s.r.uniform(-.12, .12, n) * (0 if s.l['w'] else 1); P = np.stack([s.pos(m + k, s.l['lat'] + x, y) for k, y in ((-.05 + j, su), (.04 + j, (su + giu) / 2), (.0 + j * 0, giu - .3))]); return s.add(griglia(P), che, tinta, s.pos(m + 1., 0., 0.) - s.pos(m, 0., 0.))
    def tronco(s, m, y, r, che, tinta=(1, 1, 1), oltre=1.4, seme=0):
        """Tronco di traverso sul ciglio."""
        w = s.mezza(m) + oltre; x = np.linspace(-w, w, 15); return s.add(tubo(s.pos(np.full(15, float(m)), s.l['lat'] + x, y + .05 * np.sin(x * .8 + seme)), r * (1 + .08 * np.sin(x * .5 + seme)), 9, .06, seme), che, tinta)
    def radice(s, che, muschio):
        """Radice o tronco: segue il profilo del gioco, ai lati si infila nel terreno."""
        l = s.l; W = s.mezza(l['len'] / 2) + 4.5; x = np.linspace(-W, W, 61); t = np.r_[-.09, np.linspace(0, 1, 15), 1.09]; end = smooth((np.abs(x) - W + 5) / 5); X, T = np.meshgrid(x, t, indexing='ij'); m = T * l['len'] + l['skew'] * X; y = l['h'] * np.sin(np.pi * np.clip(T, 0, 1)) ** .6; y = np.where((T < 0) | (T > 1), -.35, y) * (1 + .5 * end[:, None] * np.sin(np.clip(end, 0, 1) * np.pi)[:, None]) - 1.6 * end[:, None] ** 2 + .03 * np.sin(X * 2.1 + T * 7) * (T > 0) * (T < 1)
        P, I = griglia(s.pos(m, l['lat'] + X, y)); c = P[I].mean(1); mos = np.sin(c[:, 0] * .55 + l['d']) * np.cos(c[:, 2] * .47) + .5 * np.sin(c[:, 0] * 1.9 + c[:, 2] * 1.3) + .3 * np.sin(c[:, 0] * 4.1 - c[:, 2] * 3.3) > .5; s.add((P, I[~mos]), che, (.96, .9, .84), 'su'); s.add((P, I[mos]), muschio, (1., 1., .92), 'su'); return s
    def pedana(s, asse, trave, segno='#ffc81f'):
        """Pedana di assi con le frecce."""
        l = s.l; w = l['w'] / 2; L, h = l['len'], l['h']; n = max(6, int(L / .75)); e = np.linspace(0, L, n + 1)
        for k in range(n): # un'asse per volta, con la fessura
            a, b = e[k] + .03, e[k + 1] - .03; j = s.r.uniform(-.14, .14); x = np.array([-w + j, w + j]); q = np.stack([np.concatenate([s.pos(np.full(2, m), l['lat'] + x, h * m / L + o) for o in ((.02, -.14) if True else ())]) for m in (a, b)]); P = q.reshape(-1, 3); s.add((P, [[0, 1, 4], [1, 5, 4], [2, 6, 3], [3, 6, 7], [0, 4, 2], [4, 6, 2], [1, 3, 5], [5, 3, 7], [0, 2, 1], [1, 2, 3], [4, 5, 6], [5, 7, 6]]), asse, np.array([1.06, 1., .92]) * s.r.uniform(.82, 1.08))
        for x in (-w + .25, 0, w - .25): s.add(tubo(s.pos(np.array([.2, L * .5, L]), l['lat'] + x, h * np.array([.02, .5, 1.]) - .3), .2, 7), trave, (.8, .74, .7)); s.add(tubo(np.stack([s.pos(L - .25, l['lat'] + x, h - .2), s.pos(L - .25, l['lat'] + x, -.4)]), .22, 7), trave, (.8, .74, .7))
        s.add(tubo(s.pos(np.full(5, L - .02), l['lat'] + np.linspace(-w - .2, w + .2, 5), h - .12), .17, 8), trave, (1.05, .9, .7))
        for m in (L * .16, L * .42, L * .68): # frecce
            for d in (-1, 1): a = np.array([[m, 0], [m + 1.05, 0], [m - 1.05 + .55, d * w * .62], [m - 1.05 - .5, d * w * .62]]); s.add((np.stack([s.pos(u, l['lat'] + v, h * u / L + .055) for u, v in a]), [[0, 1, 2], [0, 2, 3]]), 'tinta', segno, 'su')
        return s
    def fungo(s, cappello, segno, tinta='#ff7a3c'):
        """Cappello che rimbalza, con le macchie chiare e l'orlo."""
        l = s.l; R, h = l['r'], l['h']; rho = np.r_[np.linspace(0, .9, 9), .97, 1., 1.]; a = np.linspace(0, 2 * np.pi, 33); y = np.r_[h * np.clip(1 - rho[:-1] ** 2, 0, 1) ** .6, -.35]; A, Q = np.meshgrid(a, rho); s.add(griglia(s.pos(R + Q * R * np.cos(A), l['lat'] + Q * R * np.sin(A), y[:, None] + 0 * A)), cappello, tinta, 'su')
        for k in range(11):
            q, g, r0 = (0, 0, .62) if k == 0 else ((.42, k * 2.094, .42) if k < 4 else (.74, k * .8976, .3)); b = np.linspace(0, 2 * np.pi, 13)[:-1]; pts = np.r_[[[q * R * math.cos(g), q * R * math.sin(g)]], np.stack([q * R * math.cos(g) + r0 * np.cos(b), q * R * math.sin(g) + r0 * np.sin(b)], -1)]; up = np.array([float(s.S.alto(l, R + u, v)) for u, v in pts]) + np.r_[.10, np.full(12, .025)]; s.add((s.pos(R + pts[:, 0], l['lat'] + pts[:, 1], up), np.c_[np.zeros(12, int), 1 + np.arange(12), 1 + (np.arange(12) + 1) % 12]), segno, (1., .95, .84), 'su')
        return s
    def schegge(s, m, verso, su, che, tinta=(1., .84, .6), n=26, lungo=(.5, 1.7)):
        """Legno spezzato che sporge da un ciglio, verso avanti (1) o indietro (-1)."""
        w = s.mezza(m); P, I = [], []
        for k in range(n): x = -w + (k + .5) * 2 * w / n + s.r.uniform(-.2, .2); b = w / n * 1.05; g = s.r.uniform(*lungo); y = su - s.r.uniform(.12, .5); q = np.stack([s.pos(m, s.l['lat'] + x - b, y), s.pos(m, s.l['lat'] + x + b, y), s.pos(m, s.l['lat'] + x + b, y - .3), s.pos(m, s.l['lat'] + x - b, y - .3), s.pos(m + verso * g, s.l['lat'] + x + s.r.uniform(-b, b), y - s.r.uniform(.05, .3))]); I += [np.array(f) + len(P) * 5 for f in ([0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4])]; P.append(q)
        return s.add((np.concatenate(P), np.array(I)), che, tinta, 'fuori')
    def ruscello(s, oltre=15., su=.22):
        """Il pelo dell'acqua nel fossato: punti, triangoli e metri per l'immagine. Oltre la strada scende."""
        a, b = s.l['pit']; w = s.largo((a + b) / 2); x = np.r_[np.linspace(-w - oltre, -w, 7)[:-1], np.linspace(-w, w, 13), np.linspace(w, w + oltre, 7)[1:]]; k = np.linspace(0, 1, 6); X, K = np.meshgrid(x, k, indexing='ij'); f = np.maximum(0, np.abs(X) - w) / oltre; m = (a + b + .4) / 2 + (K - .5) * (b - a + .6) * (1 + .5 * f) + 1.6 * f * np.sin(X * .4); return griglia(s.pos(m, X, su - 1.9 * smooth(f * 1.15))), np.stack([X, m], -1).reshape(-1, 2)

def cartello(pos, seme=0):
    """Tavola con la freccia che indica la scorciatoia. `pos(x, y, z)`: x verso destra di chi arriva, y in alto, z verso di lui. Punta a sinistra."""
    out = []; B = lambda c, h: (np.array([[i, j, k] for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]) * h + c, np.array([[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]])); w = lambda P: np.array([pos(*p) for p in P])
    for x in (-1.5, 1.5): out.append((*gira(*tubo(w([[x, -1, -.15], [x, 2.4, -.15], [x, 4.7, -.15]]), .2, 8, .05, seme), 'fuori'), 'legno', np.array([.9, .8, .7])))
    for k, y in enumerate((2.25, 3.0, 3.75)): P, I = B(np.array([(-1) ** k * .12, y, .12]), np.array([2.35, .35, .09])); out.append((*gira(w(P), I, 'fuori'), 'asse', np.array([1., .92, .8]) * (.95 + .08 * (k % 2))))
    f = np.array([[-2.0, 3.0], [-.5, 4.0], [-.5, 3.38], [1.9, 3.38], [1.9, 2.62], [-.5, 2.62], [-.5, 2.0]]); out.append((*gira(w(np.c_[f, np.full(7, .25)]), np.array([[0, 2, 1], [0, 5, 2], [0, 6, 5], [2, 4, 3], [2, 5, 4]]), np.array(pos(0, 0, 1)) - pos(0, 0, 0)), 'tinta', '#ffc81f')); return out
