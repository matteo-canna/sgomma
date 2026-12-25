# Il garage: sei carrozzerie (un atlante l'una, si caricano solo se servono) e gli otto cappelli (un atlante solo).
#   Blender -b -P modelli/garage.py -- vasca scarpa cappelli
# Le carrozzerie prendono il posto della scocca del kart: motore, sedile e ruote restano. I cappelli hanno l'origine al centro della testa.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from attrezzi import *

PI = math.pi
VELLUTO = mat('velluto', rough=0.78, attr=True, grain=0.35, grain_scale=48, spots=True); TELA = mat('tela', rough=0.72, attr=True, grain=0.55, grain_scale=60, spots=True); FELTRO = mat('feltro', rough=0.85, attr=True, grain=0.4, grain_scale=55, spots=True)

def rbox(x, z, a, b, r): u, v = np.abs(x) - (a - r), np.abs(z) - (b - r); return np.hypot(np.maximum(u, 0), np.maximum(v, 0)) + np.minimum(np.maximum(u, v), 0) - r
def bar(m, a, b, r, n=6):
    """Tondino dritto fra due punti."""
    A, B = np.array(a, float), np.array(b, float); d = (B - A) / np.linalg.norm(B - A); u = np.cross(d, [0, 0, 1] if abs(d[2]) < 0.9 else [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(d, u)
    v = [tuple(P + r * (math.cos(i / n * 2 * PI) * u + math.sin(i / n * 2 * PI) * w)) for P in (A, B) for i in range(n)]
    return shape('tondino', v, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))], m)
def guards(p, front=True):
    """Parafanghi: da dietro sono la macchia di colore che fa riconoscere il giocatore."""
    ax = np.abs(p[0]); q = np.hypot(p[1] - 0.47, p[2] + 1.1); arc = np.maximum(np.abs(q - 0.585) - 0.028, np.abs(ax - 1.06) - 0.285); lip = np.hypot(q - 0.6, np.abs(np.abs(ax - 1.06) - 0.285)) - 0.034
    d = both(np.minimum(arc, lip), -(p[1] - 0.47) * 0.86 - (p[2] + 1.1) * 0.35 + 0.1, 0.03)
    if front: q = np.hypot(p[1] - 0.43, p[2] - 1.2); d = np.minimum(d, both(np.maximum(np.abs(q - 0.52) - 0.024, np.abs(ax - 1.0) - 0.2), -(p[1] - 0.43) + 0.2 + 0.3 * np.abs(p[2] - 1.2), 0.025))
    return d
def on_guard(q): return (np.abs(q[0]) > 0.795) & ((np.abs(np.hypot(q[1] - 0.47, q[2] + 1.1) - 0.59) < 0.07) | (np.abs(np.hypot(q[1] - 0.43, q[2] - 1.2) - 0.52) < 0.05))
def frame(bumper=True):
    """Assali, bracci e paraurti: quello che nella scocca di serie sta sotto."""
    R = [box(IRON, (0, 0.26, 0.05), (1.1, 0.1, 2.7), 0.03), tube(IRON, (0, 0.43, 1.2), 0.05, 1.75, (0, 0, PI / 2), 10)]
    if bumper: R += [pipe(CHROME, [(-0.98, 0.36, 1.86), (-0.72, 0.36, 2.3), (0, 0.36, 2.52), (0.72, 0.36, 2.3), (0.98, 0.36, 1.86)], 0.06, 6)]
    for s in (1, -1): R += [bar(STEEL, (0.5 * s, 0.55, 1.0), (0.88 * s, 0.93, 1.2), 0.026), bar(STEEL, (0.5 * s, 0.55, 1.4), (0.88 * s, 0.93, 1.2), 0.026), bar(STEEL, (0.55 * s, 0.6, -0.85), (0.95 * s, 1.05, -1.05), 0.028)] + ([bar(STEEL, (0.5 * s, 0.4, 1.7), (0.6 * s, 0.36, 2.34), 0.034)] if bumper else [])
    return R
def star(u, v, r, n=5):
    a = np.arctan2(u, v); k = np.abs(np.mod(a / (2 * PI) * n + 0.5, 1) - 0.5) * 2; return np.hypot(u, v) - r * (1 - 0.52 * k ** 0.85)
def duck(p, c, k):
    q = [(p[i] - c[i]) / k for i in range(3)]; d = ell(q, (0, 0.3, 0), (0.42, 0.32, 0.55)); d = join(d, horn(q, (0, 0.4, -0.35), (0, 0.72, -0.72), 0.2, 0.05), 0.15); d = join(d, ell(q, (0, 0.82, 0.3), (0.29, 0.28, 0.29)), 0.08)
    d = join(d, ell(side(q), (0.38, 0.38, -0.05), (0.1, 0.18, 0.3)), 0.04); return np.minimum(d, ell(q, (0, 0.76, 0.6), (0.15, 0.06, 0.17))) * k

# ------------------------------------------------------------------ carrozzerie
def vasca():
    wipe(); A = 'vasca'; tall = lambda z: 0.94 + 0.3 * step(-0.35, -1.05, z) + 0.09 * step(1.2, 1.85, z)
    def plan(p): k = 0.8 + 0.2 * step(0.15, 0.95, p[1]); return rbox(p[0], p[2] - 0.38, 0.715 * k, 1.545 * (0.55 + 0.45 * k), 0.62 * k)
    def tub(p):
        d2, h = plan(p), tall(p[2]); d = both(both(d2, 0.2 - p[1], 0.14), p[1] - h, 0.02); d = cut(d, both(d2 + 0.06, 0.4 - p[1], 0.12), 0.02); d = np.minimum(d, np.hypot(d2 + 0.005, p[1] - h) - 0.058)
        return np.minimum(d, guards(p))
    def paint(q):
        d2, h = plan(q), tall(q[2]); g = on_guard(q); inside = np.where(g, 0, np.maximum(step(-0.03, -0.045, d2), step(-0.1, -0.085, q[1] - h))); c = base(q, '#ffffff', 1)
        for z, y, r in ((1.42, 0.66, 0.085), (1.2, 0.5, 0.05), (1.08, 0.72, 0.06), (0.62, 0.62, 0.1), (0.36, 0.48, 0.06), (0.3, 0.76, 0.055), (-0.1, 0.66, 0.08), (-0.36, 0.52, 0.05), (-0.42, 0.8, 0.065)): t = np.hypot(q[2] - z, q[1] - y); on = (np.abs(q[0]) > 0.45) & ~g; c = lay(c, on & (t < r), '#fffaf0'); c = lay(c, on & (t < r * 0.72) & (np.hypot(q[2] - z - r * 0.3, q[1] - y - r * 0.3) > r * 0.28), '#ffffff', 1)
        return lay(c, inside, '#fffaf0')
    clay('vasca', tub, (-1.42, 0.12, -1.85), (1.42, 1.34, 2.04), 0.0145, LUCIDA, 6400, paint, A, 0.03, ('telaio',))
    B = [(0.0, 0.8, 1.2, 0.34), (0.32, 0.82, 1.0, 0.26), (-0.34, 0.82, 1.05, 0.28), (0.2, 0.86, 1.5, 0.27), (-0.22, 0.88, 1.5, 0.26), (0.42, 0.86, 1.3, 0.2), (-0.45, 0.86, 1.32, 0.18), (0.0, 1.08, 1.0, 0.2), (-0.28, 1.08, 1.16, 0.2), (-0.12, 1.02, 1.5, 0.17), (0.5, 0.98, 1.05, 0.13), (-0.55, 0.97, 0.98, 0.12)]
    clay('schiuma', lambda p: both(join(balls(p, B, 0.05), slab(p, (0, 0.78, 1.22), (0.6, 0.12, 0.52), 0.1), 0.06) - 0.03 * (1 - cells(p, 7, 4)), np.maximum(0.62 - p[1], plan(p) + 0.03), 0.03), (-0.72, 0.6, 0.62), (0.72, 1.28, 1.86), 0.0145, FLUFF, 1300, lambda q: shade(base(q, '#ffffff'), 0.86 + 0.16 * step(0.7, 1.05, q[1])), A, 0.05, ('vasca',))
    clay('papera', lambda p: duck(p, (0.27, 1.03, 1.35), 0.3), (0.08, 1.0, 1.05), (0.46, 1.4, 1.62), 0.0085, LUCIDA, 700, lambda q: lay(base(q, '#ffd21f'), step(1.505, 1.515, q[2]) * (q[1] < 1.29) * (q[1] > 1.22), '#ff7a1a'), A, 0.02)
    F = frame(); F += [orb(PUPIL, (0.27 + 0.055 * s, 1.31, 1.505), (0.014, 0.018, 0.012), n=8, k=6) for s in (1, -1)]
    F += [pipe(CHROME, [(0, 0.9, 1.93), (0, 1.42, 1.96), (0, 1.56, 1.8), (0, 1.5, 1.6), (0, 1.32, 1.58)], 0.052, 7), ring(CHROME, (0, 1.06, 1.935), 0.066, 0.02, (0, 0, 0), 16, 6), tube(CHROME, (0, 1.33, 1.58), 0.066, 0.05, n=14)]
    for s in (1, -1):
        F += [tube(CHROME, (0.24 * s, 1.12, 1.9), 0.04, 0.2, n=10), orb(GOLD, (0.24 * s, 1.26, 1.9), (0.04, 0.03, 0.04), n=10, k=6)] + [bar(CHROME, (0.24 * s - 0.11 * math.cos(a), 1.235, 1.9 - 0.11 * math.sin(a)), (0.24 * s + 0.11 * math.cos(a), 1.235, 1.9 + 0.11 * math.sin(a)), 0.024, 8) for a in (0.5, 0.5 + PI / 2)]
        F += [pipe(GOLD, [(0.52 * s, 0.4, z), (0.66 * s, 0.3, z), (0.6 * s, 0.19, z), (0.7 * s, 0.14, z)], 0.05, 4) for z in (0.4, -0.5)]
    made('telaio', F, A, ('vasca',)); thing('Scocca', ['vasca', 'schiuma', 'papera', 'telaio'], 1, 0.2); finish(A, True)

def scarpa():
    wipe(); A = 'scarpa'; Z0, Z1 = -0.52, 1.36
    def plan(p): t = np.clip((p[2] - Z0) / (Z1 - Z0), 0, 1); r = 0.57 + 0.11 * step(0.35, 1, t) - 0.035 * np.sin(t * PI); return np.hypot(p[0], p[2] - (Z0 + t * (Z1 - Z0))) - r
    rise = lambda z: 0.98 + 0.34 * step(-0.45, -1.05, z) + 0.1 * step(0.35, 0.75, z)
    def upper(p):
        d2 = plan(p); h = np.where(p[2] < 0.72, rise(p[2]), 1.08 - 0.46 * step(0.72, 1.75, p[2])); lean = 0.1 * np.clip(p[1] - 0.45, 0, 1) ** 1.4; d = both(d2 + 0.03 + lean, p[1] - h, 0.16); d = join(d, ell(p, (0, 0.5, 1.42), (0.63, 0.4, 0.62)), 0.08); d = np.maximum(d, 0.3 - p[1])
        d = cut(d, np.maximum(np.maximum(d2 + 0.13, 0.42 - p[1]), p[2] - 0.7), 0.05); d = join(d, np.maximum(np.hypot(d2 + 0.1 + lean, p[1] - rise(p[2]) + 0.03) - 0.075, p[2] - 0.72), 0.04)
        q = turn(p, (0, 1.12, 0.79), 'x', -0.5); d = join(d, slab(q, (0, 0, 0), (0.31, 0.3, 0.055), 0.05), 0.03); d = join(d, slab(p, (0, 1.36, -1.08), (0.13, 0.16, 0.05), 0.045), 0.05)
        seam = np.abs(p[2] - (1.62 - 0.5 * np.abs(p[0]))); d = d + 0.014 * np.exp(-(seam / 0.016) ** 2) + 0.012 * np.exp(-((p[1] - 0.62 - 0.12 * p[2]) / 0.014) ** 2) * (p[2] < 0.3); return d
    def shoe(p):
        d2 = plan(p) - 0.045; s = both(d2, np.abs(p[1] - 0.33) - 0.15, 0.05); s = s + 0.02 * step(0.3, 0.15, np.abs(np.mod(p[2] * 7, 1) - 0.5)) * (p[1] < 0.27); s = s + 0.012 * np.exp(-((p[1] - 0.38) / 0.014) ** 2); return np.minimum(np.minimum(upper(p), s), guards(p))
    bolt = [(-0.42, 0.98), (0.12, 0.98), (0.0, 0.8), (0.5, 0.82), (-0.2, 0.5), (-0.02, 0.7), (-0.56, 0.68)]
    def inside(z, y):
        n, o = len(bolt), np.zeros(z.shape, bool)
        for i in range(n): (a, b), (c, d) = bolt[i], bolt[i - 1]; o ^= ((b > y) != (d > y)) & (z < (c - a) * (y - b) / (d - b + 1e-9) + a)
        return o
    def paint(q):
        x, y, z = q; g = on_guard(q); c = base(q, '#ffffff', 1); toe = step(0.012, -0.012, 1.62 - 0.5 * np.abs(x) - z) * step(0.2, 0.22, 1.0 - y); c = lay(c, toe, '#fff4de'); g = g | (np.abs(x) > 0.79); c = lay(c, inside(z, y) & (np.abs(x) > 0.3) & (z < 0.6), '#fff4de'); c = lay(c, (z < -1.0) & (y > 0.75) & (np.abs(x) < 0.2), '#fff4de')
        c = lay(c, (plan(q) < -0.12) & (z < 0.68), '#3a3f52'); c = lay(c, (y < 0.485) & (plan(q) > -0.03), '#fffaf0'); c = lay(c, (y < 0.245), '#33384a'); return np.where(g[:, None], base(q, '#ffffff', 1), c)
    clay('scarpa', shoe, (-1.42, 0.14, -1.85), (1.42, 1.56, 2.14), 0.0145, TELA, 6800, paint, A, 0.03, ('telaio', 'lacci'))
    top = lambda z: 1.1 - 0.46 * float(step(0.72, 1.75, np.float32(z))); L = []
    for i in range(4):
        z = 0.96 + 0.15 * i; w = 0.27 + 0.015 * i
        for s in (1, -1): L += [pipe(BIANCO, [(-w * s, top(z) - 0.06, z), (-w * 0.5 * s, top(z) + 0.035, z + 0.04), (w * 0.5 * s, top(z + 0.1) + 0.04, z + 0.09), (w * s, top(z + 0.15) - 0.06, z + 0.14)], 0.026, 5, 2), ring(GOLD, (w * s, top(z) - 0.05, z), 0.036, 0.013, (0.4, 0, -0.5 * s), 12, 5)]
    for s in (1, -1): L += [pipe(BIANCO, [(0, 1.14, 0.97), (0.16 * s, 1.34, 1.02), (0.36 * s, 1.3, 1.1), (0.3 * s, 1.12, 1.08), (0, 1.12, 0.99)], 0.027, 7, 2), pipe(BIANCO, [(0, 1.13, 0.98), (0.12 * s, 1.08, 1.14), (0.24 * s, 1.0, 1.3)], 0.024, 4, 2)]
    L += [orb(BIANCO, (0, 1.14, 0.98), (0.06, 0.05, 0.05), n=10, k=7)]; made('lacci', L, A, ('scarpa',)); made('telaio', frame(), A, ('scarpa',)); thing('Scocca', ['scarpa', 'lacci', 'telaio'], 1, 0.2); finish(A, True)

def razzino():
    wipe(); A = 'razzino'
    def fat(z): return np.where(z > 0.1, 0.665 * np.sqrt(np.clip(1 - ((z - 0.1) / 2.48) ** 2, 0, 1)), 0.665 - 0.05 * ((z - 0.1) / 1.1) ** 2)
    def tubo(p): return (np.hypot(p[0], (p[1] - 0.62) * 1.1) - fat(p[2])) * 0.85
    def fin(p):
        ax = side(p); q = turn(ax, (0.55, 0.78, -1.0), 'z', 0.72); u, v, w = q; d = both(np.abs(v) - 0.05 + 0.028 * np.clip(u, 0, 1), u - 0.92, 0.04); d = both(d, (w - 0.42 + 0.95 * u) * 0.72, 0.05); return both(d, (-w - 0.3 - 0.75 * u) * 0.8, 0.05)
    def rocket(p):
        d = tubo(p); d = np.maximum(np.maximum(d, 0.2 - p[1]), -1.02 - p[2]); hole = slab(p, (0, 1.06, -0.18), (0.45, 0.6, 0.76), 0.24); d = cut(d, hole, 0.05); d = join(d, np.maximum(np.abs(hole) - 0.03, np.abs(d) - 0.035), 0.03); d = cut(d, slab(p, (0, 0.5, -1.5), (0.95, 0.75, 0.5), 0.08), 0.03)
        for z in (-0.72, 0.86, 1.62): d = d + 0.012 * np.exp(-((p[2] - z) / 0.013) ** 2)
        a = np.arctan2(p[0], p[1] - 0.62) * 26 / (2 * PI)
        for z in (-0.65, 0.93, 1.55): d = d - 0.011 * step(0.02, 0.008, np.hypot((np.mod(a, 1) - 0.5) * 0.15, p[2] - z))
        return np.minimum(np.minimum(d, fin(p)), guards(p))
    def paint(q):
        x, y, z = q; g = on_guard(q); c = lay(base(q, '#ffffff', 1), step(1.612, 1.628, z), '#fff1d6'); c = lay(c, step(2.2, 2.215, z), '#ffc21c'); c = lay(c, (z > 0.868) & (z < 1.0), '#fff1d6'); g = g | (np.abs(x) > 0.8) & (y < 1.12); f = (tubo(q) > 0.03) & ~g & (z < -0.5); u = turn(side(q), (0.55, 0.78, -1.0), 'z', 0.72)[0]
        c = lay(c, f, '#fff1d6'); c = lay(c, f & (u > 0.62), '#ffffff', 1); c = lay(c, (slab(q, (0, 1.06, -0.18), (0.45, 0.6, 0.76), 0.24) < 0.035) & ~g & ~f, '#3a3f52'); return np.where(g[:, None], base(q, '#ffffff', 1), c)
    clay('razzo', rocket, (-1.5, 0.12, -2.35), (1.5, 1.66, 2.62), 0.0155, LUCIDA, 6600, paint, A, 0.03, ('telaio',))
    clay('parabrezza', lambda p: both(both(np.abs(ell(p, (0, 0.92, 0.3), (0.5, 0.52, 0.62))) - 0.018, 0.97 - p[1], 0.01), 0.56 - p[2] + 0.35 * (p[1] - 1.0), 0.01), (-0.56, 0.92, 0.46), (0.56, 1.5, 0.98), 0.0105, LUCIDA, 420, lambda q: lay(base(q, '#58d3ff'), step(1.02, 1.0, q[1]), '#e8a828'), A, 0.03)
    F = frame(False) + [tube(GOLD, (0, 0.62, 2.6), 0.035, 0.2, (PI / 2, 0, 0), 10), orb(LAMPA, (0, 0.62, 2.72), (0.055, 0.055, 0.055), n=12, k=8)]
    for s in (1, -1):
        F += [ring(GOLD, (0.6 * s, 0.78, 0.66), 0.15, 0.034, (0, 0, PI / 2 + 0.3 * s), 24, 8), orb(GLASS, (0.6 * s, 0.78, 0.66), (0.14, 0.05, 0.14), (0, 0, PI / 2 + 0.3 * s), 18, 8)]
        F += [ring(GOLD, (0.46 * s, 0.9, 1.3), 0.1, 0.026, (0.25, 0, -0.85 * s), 20, 7), orb(GLASS, (0.46 * s, 0.9, 1.3), (0.09, 0.035, 0.09), (0.25, 0, -0.85 * s), 14, 7)]
    made('telaio', F, A, ('razzo',)); thing('Scocca', ['razzo', 'parabrezza', 'telaio'], 1, 0.2); finish(A, True)

def barca():
    wipe(); A = 'barca'; edge = lambda z: 0.93 + 0.36 * np.clip(z / 2.45, 0, 1) ** 2 + 0.07 * step(-0.6, -1.1, z)
    def plan(p): t = np.clip((p[2] - 0.2) / 2.3, 0, 1); w = 0.745 * (1 - t ** 2.3) - 0.03 * step(0, -1.1, p[2]); return (np.abs(p[0]) - w * (0.6 + 0.4 * step(0.05, 0.95, p[1]) ** 0.8)) * 0.84
    def hull(p):
        d2, h = plan(p), edge(p[2]); d = both(both(d2, 0.2 + 0.32 * step(1.3, 2.5, p[2]) - p[1], 0.1), np.maximum(p[1] - h, -1.14 - p[2]), 0.02); d = np.maximum(d, p[2] - 2.44)
        d = cut(d, np.maximum(np.maximum(d2 + 0.06, 0.42 - p[1]), np.maximum(p[2] - 0.7, -1.07 - p[2])), 0.02); d = cut(d, np.maximum(d2 + 0.06, np.maximum(h - 0.09 - p[1], 0.66 - p[2])), 0.015)
        d = d + 0.012 * np.exp(-((np.mod(p[1] * 6.2 - 0.5 * edge(p[2]), 1) - 0.5) / 0.09) ** 2) * (d2 > -0.03); d = np.minimum(d, np.maximum(np.hypot(d2 + 0.012, p[1] - h) - 0.05, -1.16 - p[2])); d = np.minimum(d, horn(p, (0, 0.55, 2.36), (0, 1.42, 2.5), 0.05, 0.06)); return np.minimum(d, guards(p))
    def paint(q):
        x, y, z = q; g = on_guard(q); h = edge(z); grain = 0.82 + 0.3 * wave(z * 1.2 + 3 * np.floor(x * 7), y * 9 + x * 14, 3.0, 4); c = base(q, '#ffffff', 1); c = lay(c, step(-0.23, -0.225, y - h), '#fff4de'); c = lay(c, step(-0.17, -0.165, y - h), '#c98548'); c = lay(c, y < 0.36, '#fff4de'); deck = (plan(q) < -0.035); c = lay(c, deck, '#d9a066')
        c = np.where((deck | (y - h > -0.16))[:, None], shade(c, grain), c); c = lay(c, deck & (np.abs(np.mod(x * 7, 1) - 0.5) > 0.46), '#6d4526'); c = lay(c, (np.hypot(plan(q) + 0.012, y - h) < 0.056) | ((z > 2.3) & (np.abs(x) < 0.09)), '#7a4524'); return np.where(g[:, None], base(q, '#ffffff', 1), c)
    clay('barca', hull, (-1.42, 0.12, -1.85), (1.42, 1.52, 2.6), 0.015, LUCIDA, 6600, paint, A, 0.03, ('telaio', 'salvagente'))
    def buoy(p): q = turn(p, (0, 1.14, 1.2), 'x', 0.3); return np.hypot(np.hypot(q[0], q[2]) - 0.27, q[1]) - 0.088
    def buoy_paint(q): v = turn(q, (0, 1.14, 1.2), 'x', 0.3); return lay(base(q, '#fff6e6'), np.mod(np.arctan2(v[0], v[2]) / (2 * PI) * 4 + 0.25, 1) < 0.42, '#f0392e')
    clay('salvagente', buoy, (-0.4, 0.92, 0.8), (0.4, 1.36, 1.6), 0.0095, LUCIDA, 800, buoy_paint, A, 0.025, ('barca',))
    F = frame(False) + [tube(GOLD, (0, 1.45, 2.5), 0.07, 0.04, n=12), orb(LAMPA, (0, 1.55, 2.5), (0.065, 0.085, 0.065), n=12, k=8), tube(GOLD, (0, 1.65, 2.5), 0.08, 0.06, n=12, r2=0.02)] + [bar(GOLD, (0.07 * math.cos(a), 1.46, 2.5 + 0.07 * math.sin(a)), (0.07 * math.cos(a), 1.63, 2.5 + 0.07 * math.sin(a)), 0.009, 5) for a in (0.8, 2.36, 3.94, 5.5)]
    for s in (1, -1):
        F += [tube(LEGNO, (0.86 * s, 1.16, 0.0), 0.034, 2.5, (PI / 2, 0, 0), 10, 0), box(BIANCO, (0.86 * s, 1.16, -1.5), (0.24, 0.035, 0.62), 0.016), box(TELO, (0.86 * s, 1.162, -1.72), (0.246, 0.04, 0.14), 0.016), ring(GOLD, (0.86 * s, 1.16, 0.3), 0.05, 0.016, (PI / 2, 0, 0), 14, 6), bar(GOLD, (0.76 * s, 0.94, 0.3), (0.86 * s, 1.11, 0.3), 0.018)]
        F += [ring(GOLD, (0.655 * s, 0.66, 0.38), 0.095, 0.024, (0, 0, PI / 2 + 0.25 * s), 20, 7), orb(GLASS, (0.652 * s, 0.66, 0.38), (0.085, 0.03, 0.085), (0, 0, PI / 2 + 0.25 * s), 14, 7)]
    F += [bar(LEGNO, (-0.62, 0.9, -1.12), (-0.66, 1.98, -1.16), 0.024, 8), orb(GOLD, (-0.66, 2.0, -1.16), (0.04, 0.04, 0.04), n=10, k=7), shape('bandierina', [(-0.655, 1.95, -1.16), (-0.65, 1.6, -1.15), (-1.12, 1.78, -1.3), (-0.655, 1.95, -1.145), (-0.65, 1.6, -1.135), (-1.12, 1.78, -1.285)], [(0, 1, 2), (4, 3, 5), (0, 2, 5, 3), (1, 4, 5, 2)], TELO)]
    made('telaio', F, A, ('barca',)); thing('Scocca', ['barca', 'salvagente', 'telaio'], 1, 0.2); finish(A, True)

def divano():
    wipe(); A = 'divano'
    def quilt(a, b, s=0.27): u, v = a / s + b / (s * 0.82), a / s - b / (s * 0.82); f = lambda t: np.abs(t - np.round(t)); return np.minimum(f(u), f(v)), np.hypot(f(u), f(v))
    def puff(a, b, s=0.27): line, knob = quilt(a, b, s); return 0.05 * np.exp(-(line / 0.11) ** 2) + 0.05 * np.exp(-(knob / 0.14) ** 2)
    def sofa(p):
        ax = side(p); d = slab(p, (0, 0.44, 0.3), (0.7, 0.2, 1.3), 0.09); back = turn(p, (0, 1.0, -0.99), 'x', 0.1); b = slab(back, (0, 0.02, 0), (0.76, 0.52, 0.13), 0.11) + puff(back[0], back[1]) * (np.abs(back[0]) < 0.72); b = join(b, horn(back, (-0.7, 0.52, -0.05), (0.7, 0.52, -0.05), 0.16, 0.16), 0.03)
        arm = join(slab(ax, (0.67, 0.66, -0.06), (0.085, 0.34, 0.88), 0.07), horn(ax, (0.69, 1.0, -0.86), (0.69, 1.0, 0.74), 0.155, 0.155), 0.03); nose = slab(p, (0, 0.66, 1.36), (0.7, 0.3, 0.66), 0.17) + puff(p[0], p[2] - 1.36, 0.3) * step(0.78, 0.9, p[1]) + puff(p[0], p[1] - 0.66, 0.3) * step(1.85, 1.95, p[2])
        d = np.minimum(np.minimum(d, b), np.minimum(arm, nose)); d = d - 0.02 * np.exp(-((p[1] - 0.4) / 0.022) ** 2) * (p[1] < 0.5); return np.minimum(d, guards(p))
    def paint(q):
        x, y, z = q; g = on_guard(q); c = base(q, '#ffffff', 1); back = turn(q, (0, 1.0, -0.99), 'x', 0.1); rear = (np.abs(back[2]) < 0.2) & (back[1] < 0.42) & (np.abs(back[0]) < 0.7); lid = (z > 0.72) & (y > 0.84); face = (z > 1.9) & (y > 0.42)
        for on, (line, knob) in ((rear, quilt(back[0], back[1])), (lid, quilt(x, z - 1.36, 0.3)), (face, quilt(x, y - 0.66, 0.3))): c = np.where(on[:, None], lay(shade(c, 0.72 + 0.28 * step(0.02, 0.2, line)), step(0.17, 0.14, knob), '#ffc648'), c)
        c = lay(c, np.exp(-((y - 0.4) / 0.022) ** 2) * (~g) * (y < 0.5) > 0.4, '#ffc648'); c = lay(c, ~g & (np.abs(x) > 0.5) & (z > -0.8) & (z < 0.76) & (np.abs(y - 0.83) < 0.016), '#ffc648'); return np.where(g[:, None], base(q, '#ffffff', 1), c)
    clay('divano', sofa, (-1.42, 0.16, -1.85), (1.42, 1.78, 2.14), 0.015, VELLUTO, 7000, paint, A, 0.035, ('telaio',))
    def pillow(p, c, ry, k): q = turn(turn(p, c, 'y', ry), (0, 0, 0), 'x', 0.35); f = 1 - 0.55 * np.clip((np.abs(q[0]) / k) ** 3 + (np.abs(q[2]) / k) ** 3, 0, 1.6); return (np.maximum(np.maximum(np.abs(q[0]) - k, np.abs(q[2]) - k), np.abs(q[1]) - 0.13 * f)) * 0.7 - 0.02
    C1, C2 = (0.3, 1.09, 1.22), (-0.32, 1.09, 1.36)
    def cushions(q): v = turn(q, C1, 'y', 0.4); c = lay(base(q, '#fff2d6'), np.mod(v[0] * 7, 1) < 0.42, '#ff7a4d'); w = turn(q, C2, 'y', -0.5); t = q[0] < 0; c = np.where(t[:, None], base(q, '#2fc3b4'), c); return lay(c, t & (star(w[0], w[2], 0.15) < 0), '#fff2d6')
    clay('cuscini', lambda p: np.minimum(pillow(p, C1, 0.4, 0.23), pillow(p, C2, -0.5, 0.23)), (-0.72, 0.84, 0.82), (0.7, 1.4, 1.74), 0.0115, VELLUTO, 700, cushions, A, 0.03, ('divano',))
    F = frame(False)
    for s in (1, -1): F += [tube(LEGNO, (0.69 * s, 1.0, 0.9), 0.13, 0.03, (PI / 2, 0, 0), 20), orb(GOLD, (0.69 * s, 1.0, 0.915), (0.04, 0.04, 0.025), n=12, k=6)] + [tube(LEGNO, (0.5 * s, 0.17, z), 0.045, 0.14, n=10, r2=0.075) for z in (1.8, -0.7)]
    F += [bar(GOLD, (-0.88, 1.0, -1.05), (-0.88, 2.02, -1.05), 0.022, 8), pipe(GOLD, [(-0.7, 0.75, -1.05), (-0.88, 0.75, -1.05), (-0.88, 1.05, -1.05)], 0.022, 4, 2), orb(LAMPA, (-0.88, 2.06, -1.05), (0.07, 0.09, 0.07), n=12, k=8), tube(BIANCO, (-0.88, 2.12, -1.05), 0.235, 0.3, n=20, bevel=0, r2=0.13), ring(GOLD, (-0.88, 1.97, -1.05), 0.235, 0.014, (0, 0, 0), 20, 5), ring(GOLD, (-0.88, 2.27, -1.05), 0.13, 0.014, (0, 0, 0), 16, 5)]
    made('telaio', F, A, ('divano',)); thing('Scocca', ['divano', 'cuscini', 'telaio'], 1, 0.2); finish(A, True)

def carrello():
    wipe(); A = 'carrello'; W = lambda y: 0.6 + 0.12 * (y - 0.45) / 0.75
    def tray(p): d = slab(p, (0, 0.4, 0.42), (0.69, 0.085, 1.55), 0.08); d = cut(d, slab(p, (0, 0.52, 0.42), (0.62, 0.1, 1.48), 0.06), 0.02); d = np.minimum(d, slab(p, (0, 0.42, 2.0), (0.74, 0.12, 0.1), 0.09)); return np.minimum(d, guards(p))
    clay('vassoio', tray, (-1.42, 0.2, -1.85), (1.42, 1.12, 2.16), 0.0145, LUCIDA, 3800, lambda q: base(q, '#ffffff', 1), A, 0.03, ('gabbia',))
    F, top, T = frame(False), 1.16, 0.024
    for s in (1, -1):
        F += [bar(CHROME, (W(1.16) * s, 1.16, 2.02), (W(1.16) * s, 1.16, 0.66), T, 8), bar(CHROME, (W(1.16) * s, 1.16, 0.66), (W(0.98) * s, 0.98, 0.42), T, 8), bar(CHROME, (W(0.98) * s, 0.98, 0.42), (W(0.98) * s, 0.98, -0.72), T, 8), bar(CHROME, (W(0.98) * s, 0.98, -0.72), (0.78 * s, 1.44, -1.16), T, 8), bar(CHROME, (0.6 * s, 0.42, -1.05), (0.78 * s, 1.44, -1.16), T, 8)]
        F += [bar(STEEL, (W(y) * s, y, 2.02), (W(y) * s, y, -0.9), 0.012, 5) for y in (0.6, 0.76, 0.9)] + [bar(STEEL, (W(1.04) * s, 1.04, 2.02), (W(1.04) * s, 1.04, 0.52), 0.012, 5)] + [bar(STEEL, (W(0.46) * s, 0.46, z), (W(1.16 if z > 0.6 else 0.98) * s, 1.16 if z > 0.6 else 0.98, z), 0.012, 5) for z in np.arange(-0.62, 2.0, 0.165)]
    F += [bar(CHROME, (-W(1.16), 1.16, 2.02), (W(1.16), 1.16, 2.02), T, 8)] + [bar(STEEL, (-W(y), y, 2.02), (W(y), y, 2.02), 0.012, 5) for y in (0.6, 0.76, 0.9, 1.04)] + [bar(STEEL, (x * 0.86, 0.46, 2.02), (x, 1.16, 2.02), 0.012, 5) for x in np.linspace(-0.6, 0.6, 9)]
    F += [bar(CHROME, (-W(1.16), 1.16, 0.7), (W(1.16), 1.16, 0.7), T * 0.8, 6)] + [bar(STEEL, (x * 0.86, 0.46, 0.7), (x, 1.16, 0.7), 0.011, 5) for x in np.linspace(-0.55, 0.55, 7)]
    F += [tube(TELO, (0, 1.45, -1.17), 0.058, 1.5, (0, 0, PI / 2), 14)] + [tube(SCURO, (0.79 * s, 1.45, -1.17), 0.066, 0.12, (0, 0, PI / 2), 14) for s in (1, -1)] + [box(BIANCO, (0, 1.45, -1.225), (0.5, 0.13, 0.03), 0.014), box(SCURO, (0.52, 1.47, -1.19), (0.16, 0.19, 0.13), 0.03), tube(GOLD, (0.52, 1.6, -1.19), 0.06, 0.022, (PI / 2, 0, 0), 16)]
    made('gabbia', F, A, ('vassoio', 'spesa'), 50)
    def melon(p): return ell(p, (-0.24, 0.82, 1.08), (0.31, 0.29, 0.33))
    def loaves(p): f = lambda a, b: horn(p, a, b, 0.085, 0.075) + 0.022 * np.exp(-((np.mod((p[1] + p[2]) * 6.5, 1) - 0.5) / 0.13) ** 2); return np.minimum(f((0.34, 0.6, 1.02), (0.46, 1.5, 0.92)), f((0.16, 0.6, 1.0), (0.2, 1.56, 0.86)))
    def fruit(p): d = ell(p, (0.4, 0.98, 1.32), (0.15, 0.145, 0.15)); d = np.minimum(d, ell(p, (0.14, 0.94, 1.38), (0.14, 0.14, 0.14))); return np.minimum(d, horn(p, (0.14, 1.06, 1.38), (0.17, 1.13, 1.36), 0.012, 0.016))
    def goods(p): return np.minimum(np.minimum(melon(p), loaves(p)), fruit(p))
    def goods_paint(q):
        x, y, z = q; m, l, f = melon(q), loaves(q), fruit(q); a = np.arctan2(x + 0.24, z - 1.08); c = lay(base(q, '#3f9a3a'), np.abs(np.mod(a / (2 * PI) * 9 + 0.1 * np.sin(y * 24), 1) - 0.5) < 0.2, '#1f5f2c'); bread = lay(shade(base(q, '#e0974a'), 0.85 + 0.3 * cells(q, 9, 2)), np.abs(np.mod((y + z) * 6.5, 1) - 0.5) < 0.11, '#ffe3b0')
        fr = np.where((x < 0.27)[:, None], base(q, '#e8322b'), base(q, '#ff9a1f')); k = np.argmin(np.stack([m, l, f]), 0); return np.where((k == 0)[:, None], c, np.where((k == 1)[:, None], bread, fr))
    clay('spesa', goods, (-0.6, 0.5, 0.72), (0.6, 1.68, 1.6), 0.0115, CRETA, 1500, goods_paint, A, 0.03, ('gabbia',))
    X = [box(BIANCO, (-0.36, 0.86, 1.6), (0.3, 0.6, 0.28), 0.02, (0, 0.2, 0)), box(TELO, (-0.36, 0.84, 1.6), (0.306, 0.2, 0.286), 0.02, (0, 0.2, 0)), box(GLASS, (-0.36, 1.2, 1.6), (0.3, 0.16, 0.05), 0.02, (0, 0.2, 0)), box(TELO, (0.24, 0.86, 1.74), (0.5, 0.72, 0.16), 0.02, (0.06, -0.12, 0)), box(BIANCO, (0.245, 0.98, 1.74), (0.36, 0.24, 0.17), 0.02, (0.06, -0.12, 0)), orb(GOLD, (0.25, 0.72, 1.82), (0.13, 0.1, 0.03), (0.06, -0.12, 0), 16, 8)]
    made('scatole', X, A, ('gabbia',)); thing('Scocca', ['vassoio', 'gabbia', 'spesa', 'scatole'], 1, 0.3); finish(A, True)

# ------------------------------------------------------------------ cappelli: origine al centro della testa, cima del cranio a y = 0.55
def cappelli():
    wipe(); A = 'cappelli'; tip = lambda p, a=0.12, c=(0, 0.4, 0): (lambda q: [q[0], q[1] + c[1], q[2]])(turn(p, c, 'z', a))
    # corona
    def crown(p): q = tip(p, -0.1); a = np.arctan2(q[0], q[2]); r = np.hypot(q[0], q[2]); w = 0.36 + 0.13 * (q[1] - 0.4); h = 0.6 + 0.17 * np.abs(np.cos(a * 3)) ** 1.5; d = both(np.abs(r - w) - 0.026, np.maximum(q[1] - h, 0.38 - q[1]) * 0.7, 0.02); d = np.minimum(d, np.hypot(r - 0.36, q[1] - 0.4) - 0.045); d = np.minimum(d, np.hypot(r - 0.372, q[1] - 0.53) - 0.018); return d
    clay('corona', crown, (-0.52, 0.3, -0.52), (0.52, 0.86, 0.52), 0.0095, GOLD, 1500, None, A, 0.025, ('velluto_c',)); clay('velluto_c', lambda p: ell(tip(p, -0.1), (0, 0.46, 0), (0.34, 0.2, 0.34)), (-0.4, 0.3, -0.4), (0.4, 0.74, 0.4), 0.0125, VELLUTO, 260, lambda q: base(q, '#ffffff', 1), A, 0.03, ('corona',))
    J = []; un = lambda x, y, z, a=-0.1: (x * math.cos(a) - (y - 0.4) * math.sin(a), 0.4 + x * math.sin(a) + (y - 0.4) * math.cos(a), z)
    RUBY, EMER, SAPP = mat('rubino', '#f0264a', 0.08), mat('smeraldo', '#1fc46a', 0.08), mat('zaffiro', '#2f7bff', 0.08)
    for i in range(6): a = i / 6 * 2 * PI; J += [orb(GOLD, un(0.405 * math.sin(a), 0.79, 0.405 * math.cos(a)), (0.042, 0.042, 0.042), n=12, k=8), orb((RUBY, EMER, SAPP)[i % 3], un(0.4 * math.sin(a), 0.465, 0.4 * math.cos(a)), (0.045, 0.052, 0.03), (0, a, 0), 12, 8)]
    made('gemme', J, A, ('corona',)); thing('Coroncina', ['corona', 'velluto_c', 'gemme'], 1, 0.3)
    # cilindro da prestigiatore, con le orecchie che spuntano
    def silk(p): q = tip(p, 0.14); r = np.hypot(q[0], q[2]); w = 0.36 + 0.07 * step(0.6, 1.05, q[1]); d = both(r - w, np.maximum(q[1] - 1.05, 0.4 - q[1]), 0.03); d = cut(d, np.maximum(r - w + 0.045, 0.94 - q[1]), 0.015); curl = 0.42 + 0.1 * np.abs(q[0]) ** 2 * 3; b = both(np.abs(q[1] - curl) - 0.022, r - 0.59, 0.02); return np.minimum(d, b)
    def silk_paint(q): v = tip(q, 0.14); r = np.hypot(v[0], v[2]); c = lay(base(q, '#2b2740'), (v[1] > 0.45) & (v[1] < 0.6) & (r < 0.47) & (r > 0.33), '#ffffff', 1); return lay(c, (v[1] > 0.93) & (r < 0.4) & (v[1] < 1.03), '#e0264a')
    clay('cilindro', silk, (-0.72, 0.28, -0.66), (0.72, 1.24, 0.66), 0.0115, FELTRO, 1500, silk_paint, A, 0.03)
    def ears(p): q = tip(p, 0.14); f = lambda x, a: horn(turn(q, (x, 0.94, 0), 'z', a), (0, 0, 0), (0, 0.42, 0.02), 0.062, 0.085, (1, 1, 1.9)); d = np.minimum(f(-0.1, 0.1), f(0.12, -0.32)); return np.minimum(d, ell(q, (0, 0.93, 0), (0.24, 0.1, 0.24)))
    def ears_paint(q): v = tip(q, 0.14); a, b = turn(v, (-0.1, 0.94, 0), 'z', 0.1), turn(v, (0.12, 0.94, 0), 'z', -0.32); return lay(base(q, '#ffffff'), (q[2] > 0.02) & (v[1] > 1.04) & ((np.abs(a[0]) < 0.045) | (np.abs(b[0]) < 0.045)), '#ff9db4')
    clay('orecchie', ears, (-0.5, 0.8, -0.28), (0.36, 1.52, 0.28), 0.0095, FLUFF, 520, ears_paint, A, 0.025, ('cilindro',)); thing('Cilindro', ['cilindro', 'orecchie'], 1, 0.3)
    # berretto con l'elica
    def cap(p): a = np.arctan2(p[0], p[2]); d = both(ell(p, (0, 0.26, -0.01), (0.565, 0.47, 0.55)), 0.3 - p[1], 0.03); d = d + 0.014 * np.exp(-((np.abs(np.mod(a / (2 * PI) * 6, 1) - 0.5) - 0.5) / 0.022) ** 2); r = np.hypot(p[0], p[2]); d = join(d, np.hypot(r - 0.53, p[1] - 0.33) - 0.045, 0.02); return np.minimum(d, ell(p, (0, 0.74, 0), (0.075, 0.05, 0.075)))
    def cap_paint(q): a = np.arctan2(q[0], q[2]); r = np.hypot(q[0], q[2]); i = np.floor(np.mod(a / (2 * PI) * 6, 6)).astype(int); c = lay(base(q, '#ffffff', 1), i % 3 == 1, '#fff2d6'); c = lay(c, i % 3 == 2, '#ffc21c'); return lay(c, ((np.hypot(r - 0.53, q[1] - 0.33) < 0.052) | (q[1] > 0.735)), '#2f6bff')
    clay('berretto', cap, (-0.64, 0.24, -0.64), (0.64, 0.84, 0.64), 0.0105, TELA, 1300, cap_paint, A, 0.03); made('perno', [tube(CHROME, (0, 0.86, 0), 0.022, 0.2, n=10)], A); thing('Berretto', ['berretto', 'perno'], 1, 0.3)
    P = [orb(GOLD, (0, 0.02, 0), (0.05, 0.045, 0.05), n=12, k=8)]
    for s, m in ((1, RUBY), (-1, SAPP)): P += [box(m, (0.23 * s, 0, 0), (0.38, 0.022, 0.13), 0.01, (0.42 * s, 0, 0), 3), orb(m, (0.41 * s, 0, 0), (0.075, 0.012, 0.066), (0.42 * s, 0, 0), 14, 6)]
    made('pale', P, A); thing('Elica', ['pale'], 1, 0.5)
    # cuoco
    def toque(p):
        q = tip(p, 0.1); a = np.arctan2(q[0], q[2]); r = np.hypot(q[0], q[2]); d = both(r - 0.385 - 0.006 * np.cos(a * 26), np.maximum(q[1] - 0.72, 0.36 - q[1]), 0.02); B = [(0.0, 1.0, 0.0, 0.33)] + [(0.27 * math.sin(i / 7 * 2 * PI), 0.9 + 0.03 * (i % 2), 0.27 * math.cos(i / 7 * 2 * PI), 0.22) for i in range(7)]
        return join(d, balls(q, B, 0.035), 0.05)
    clay('cuoco', toque, (-0.62, 0.28, -0.62), (0.62, 1.4, 0.62), 0.012, FELTRO, 1500, lambda q: lay(base(q, '#fffdf6'), (lambda v: (v[1] > 0.4) & (v[1] < 0.47))(tip(q, 0.1)), '#ffffff', 1), A, 0.035); thing('Cuoco', ['cuoco'], 1, 0.3)
    # pirata
    crest = lambda x: 0.42 + 0.46 * np.clip(1 - (x / 0.74) ** 2, 0, 1) ** 0.8 + 0.05 * np.exp(-(x / 0.16) ** 2)
    def flap(p, s): z = 0.4 - 0.36 * p[0] ** 2 + 0.16 * (p[1] - 0.4); return np.maximum(np.abs(p[2] * s - z) * 0.9 - 0.024, np.maximum(p[1] - crest(p[0]), 0.34 - p[1] + 0.02 * np.abs(p[0])) * 0.72)
    def skull_(u, v): d = np.hypot(u, (v - 0.66) * 1.08) - 0.118; d = np.minimum(d, np.maximum(np.abs(u) - 0.062, np.abs(v - 0.55) - 0.05)); eyes_ = np.minimum(np.hypot(np.abs(u) - 0.047, v - 0.65) - 0.03, np.maximum(np.abs(u) - 0.012, np.abs(v - 0.605) - 0.014)); bones = np.minimum(np.abs(u * 0.45 + (v - 0.55)), np.abs(u * 0.45 - (v - 0.55))) - 0.02; bones = np.maximum(bones, np.abs(u) - 0.23); return np.maximum(np.minimum(d, np.maximum(bones, -(d - 0.018))), -eyes_)
    def tricorn(p): d = both(ell(p, (0, 0.36, -0.01), (0.46, 0.4, 0.42)), 0.33 - p[1], 0.03); d = np.minimum(d, np.minimum(flap(p, 1), flap(p, -1))); return d - 0.012 * step(0.004, -0.008, skull_(p[0], p[1])) * (p[2] > 0.1)
    def tricorn_paint(q): edge_ = (crest(q[0]) - q[1] < 0.05) & (np.abs(q[2]) > 0.05); c = lay(base(q, '#2a2636'), edge_ | (q[1] < 0.365), '#ffc021'); return lay(c, (skull_(q[0], q[1]) < 0) & (q[2] > 0.2), '#fff6e0')
    clay('pirata', tricorn, (-0.8, 0.28, -0.6), (0.8, 1.0, 0.6), 0.0105, FELTRO, 1900, tricorn_paint, A, 0.025)
    def plume(p): q = turn(p, (-0.36, 0.62, -0.06), 'z', 0.55); t = np.clip(q[1] / 0.72, 0, 1); x = q[0] + 0.16 * t * t; w = 0.115 * np.sin(PI * np.clip(t * 0.93 + 0.07, 0, 1)) ** 0.7 + 0.012; return np.maximum((np.hypot(x, (q[2] + 0.12 * t * t) * 2.6) - w - 0.012 * np.sin((q[1] - np.abs(x)) * 60)) * 0.6, np.abs(q[1] - 0.36) - 0.37)
    clay('piuma', plume, (-1.02, 0.52, -0.42), (-0.2, 1.36, 0.14), 0.0098, VELLUTO, 420, lambda q: base(q, '#ffffff', 1), A, 0.03); thing('Pirata', ['pirata', 'piuma'], 1, 0.3)
    # mago
    K = [(0, 0.44, 0), (0.0, 0.72, 0.0), (0.03, 0.98, -0.03), (0.13, 1.2, -0.12), (0.3, 1.32, -0.2)]; KR = [0.41, 0.29, 0.18, 0.105, 0.035]
    def wizard(p):
        a = np.arctan2(p[0], p[2]); r = np.hypot(p[0], p[2]); d = None
        for i in range(4): h = horn(p, K[i], K[i + 1], KR[i], KR[i + 1]); d = h if d is None else join(d, h, 0.04)
        d = np.maximum(d, 0.38 - p[1]); d = d + 0.012 * np.sin(p[1] * 34 + 2.4 * np.sin(a * 2)) * step(0.62, 0.8, p[1]); b = both(np.abs(p[1] - 0.42 - 0.05 * np.sin(a * 3 + 0.6) * step(0.4, 0.75, r)) - 0.024, r - 0.71, 0.02); return join(d, b, 0.05)
    def wizard_paint(q):
        a = np.arctan2(q[0], q[2]); r = np.hypot(q[0], q[2]); c = base(q, '#4a34c8'); w = np.interp(q[1], [0.44, 0.72, 0.98, 1.3], [0.4, 0.29, 0.18, 0.05]); c = lay(c, (q[1] > 0.47) & (q[1] < 0.575) & (r < 0.46), '#ffffff', 1)
        for y, t, s in ((0.7, 0.35, 0.075), (0.68, 1.6, 0.06), (0.74, 2.7, 0.075), (0.69, 3.9, 0.065), (0.74, 5.1, 0.07), (0.9, 0.9, 0.055), (0.93, 2.2, 0.05), (0.9, 3.4, 0.055), (0.92, 4.7, 0.05), (1.08, 0.2, 0.045), (1.1, 3.0, 0.04)): u = (np.mod(a - t + PI, 2 * PI) - PI) * w; c = lay(c, star(u, q[1] - y, s) < 0, '#ffd23a', 0, 0.25)
        return lay(c, (r > 0.665) & (q[1] < 0.55), '#ffc021')
    clay('mago', wizard, (-0.78, 0.3, -0.78), (0.78, 1.42, 0.78), 0.0115, FELTRO, 1900, wizard_paint, A, 0.03); made('fibbia', [box(GOLD, (0.075 * x, 0.525 + 0.065 * y, 0.415), (0.15 if y else 0.03, 0.03 if y else 0.15, 0.03), 0.01) for x, y in ((1, 0), (-1, 0), (0, 1), (0, -1))], A, ('mago',)); thing('Mago', ['mago', 'fibbia'], 1, 0.3)
    # casco
    def helmet(p): d = ell(p, (0, 0.03, -0.03), (0.665, 0.635, 0.655)); d = np.maximum(d, -(d + 0.05)); d = cut(d, slab(p, (0, -0.32, 0.55), (0.9, 0.52, 0.5), 0.16), 0.03); d = np.maximum(d, -0.2 - p[1]); return d
    def helmet_paint(q): x, y, z = q; c = base(q, '#ffffff', 1); c = lay(c, (np.abs(x) < 0.17), '#fff4de'); c = lay(c, (np.abs(x) < 0.1), '#ffffff', 1); inn = ell(q, (0, 0.03, -0.03), (0.665, 0.635, 0.655)); c = lay(c, inn < -0.02, '#2b2f3a'); return lay(c, (slab(q, (0, -0.32, 0.55), (0.9, 0.52, 0.5), 0.16) < 0.045) | (y < -0.155), '#2b2f3a')
    clay('casco', helmet, (-0.72, -0.24, -0.74), (0.72, 0.72, 0.7), 0.0118, LUCIDA, 2100, helmet_paint, A, 0.025, ('visiera',))
    clay('visiera', lambda p: both(both(np.abs(ell(turn(p, (0, 0.03, -0.03), 'x', 0.0), (0, 0, 0), (0.695, 0.665, 0.685))) - 0.014, np.abs(p[1] - 0.4) - 0.115, 0.012), 0.1 - p[2], 0.01), (-0.76, 0.24, 0.06), (0.76, 0.56, 0.72), 0.0105, LUCIDA, 520, lambda q: lay(lay(base(q, '#25b7f0'), step(0.3, 0.55, q[1] + 0.25 * q[0]), '#c9f4ff'), np.abs(q[1] - 0.4) > 0.09, '#2b2f3a'), A, 0.03, ('casco',))
    made('bulloni', [tube(CHROME, (0.675 * s, 0.24, 0.06), 0.06, 0.05, (0, 0, PI / 2), 16) for s in (1, -1)], A); thing('Casco', ['casco', 'visiera', 'bulloni'], 1, 0.3)
    # fiore
    N = (0, 0.86, 0.02); lean = 0.5
    def daisy(p):
        q = turn(p, N, 'x', lean); a = np.arctan2(q[0], q[2]); r = np.hypot(q[0], q[2]); d = None
        for ring_, (n, L_, w, up, off) in enumerate(((9, 0.6, 0.15, 0.1, 0), (9, 0.46, 0.13, 0.22, 0.5))):
            t = (np.mod(a / (2 * PI) * n + off, 1) - 0.5) * 2 * PI / n; u, v = r * np.cos(t), r * np.sin(t); f = np.clip(u / L_, 0, 1); wide = w * np.sin(PI * np.clip(f * 0.86 + 0.1, 0, 1)) ** 0.7; h = q[1] - up * f + 0.16 * up * f * f - 0.175 * v * v / w; k = np.maximum((np.abs(v) - wide) * 0.8, np.maximum(np.abs(h) - 0.026 * (1.1 - 0.5 * f), u - L_)); d = k if d is None else np.minimum(d, k)
        return d * 0.8 - 0.008
    def daisy_paint(q): v = turn(q, N, 'x', lean); r = np.hypot(v[0], v[2]); return blend(base(q, '#ff5f9a'), five('#ffffff')[None], step(0.12, 0.42, r))
    clay('petali', daisy, (-0.68, 0.42, -0.62), (0.68, 1.32, 0.66), 0.0098, FLUFF, 2100, daisy_paint, A, 0.025, ('cuore',))
    def core(p): q = turn(p, N, 'x', lean); return ell(q, (0, 0.05, 0), (0.18, 0.105, 0.18)) - 0.008 * (1 - cells(q, 16, 3))
    def core_paint(q): v = turn(q, N, 'x', lean); x, z = v[0], v[2]; c = base(q, '#ffc21c'); on = v[1] > 0.04; c = lay(c, on & (np.hypot(np.abs(x) - 0.06, (z + 0.035) * 0.8) < 0.024), '#3a2412'); return lay(c, on & (np.abs(np.hypot(x, z - 0.0) - 0.095) < 0.015) & (z > 0.035), '#3a2412')
    clay('cuore', core, (-0.22, 0.66, -0.22), (0.22, 1.1, 0.24), 0.0072, CRETA, 460, core_paint, A, 0.025)
    def stalk(p): d = horn(p, (0, 0.44, -0.04), (0, 0.84, 0.0), 0.04, 0.035); ax = side(p); q = turn(ax, (0.02, 0.52, -0.02), 'z', 0.35); leaf = np.maximum(np.maximum(np.abs(q[2]) - 0.13 * np.sin(PI * np.clip(q[0] / 0.42, 0, 1)) ** 0.8, np.abs(q[1] + 0.25 * q[2] ** 2 * 4 * 0.5) - 0.02), np.abs(q[0] - 0.21) - 0.21) * 0.8; return np.minimum(d, leaf)
    clay('gambo', stalk, (-0.48, 0.4, -0.2), (0.48, 0.9, 0.2), 0.0088, CRETA, 420, lambda q: shade(base(q, '#4fae45'), 0.8 + 0.35 * step(0.0, 0.1, np.abs(q[2]))), A, 0.025, ('petali',)); thing('Fiore', ['petali', 'cuore', 'gambo'], 1, 0.3)
    finish(A, True)

for w in WHAT: globals()[w]()
