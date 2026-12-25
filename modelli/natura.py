# Alberi, cespugli, sassi, nuvole, tifosi e gomme del Prato. Ogni cosa si scolpisce grande circa 1 e prende la misura vera alla consegna.
#   Blender -b -P modelli/natura.py -- [natura] [folla]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from attrezzi import *

blend = lambda a, b, t: a + (b - a) * np.asarray(t)[:, None]
fill = lambda q, h: np.repeat(lin(h)[None], len(q[0]), 0)
side = lambda p: [np.abs(p[0]), p[1], p[2]]
near = lambda d, a=0.03, b=0.0: step(a, b, d)
# Le parti con «paint» prendono la tinta del singolo oggetto dentro il gioco; il resto tiene la sua.
LEAF = mat('foglia', rough=0.82, paint=1.0, attr=True, grain=0.5, grain_scale=38); BARK = mat('corteccia', '#7a4f33', 0.95, grain=1.0, grain_scale=22, wear=0.4); STONE = mat('sasso', rough=0.9, attr=True, grain=0.8, grain_scale=14, wear=0.3); FLUFF = mat('nuvola', rough=1.0, attr=True)
CLOTH = mat('maglia', '#ffffff', 0.85, paint=1.0, grain=0.4, grain_scale=40); PLUSH = mat('peluche', rough=0.9, attr=True, grain=0.35, grain_scale=36); TYRE = mat('pneumatico', rough=0.72, paint=1.0, attr=True, grain=0.3, grain_scale=30); HOLE = mat('buio', '#17181c', 0.9)
KEEP = []
def clay(name, f, lo, hi, vox, m, tris, color, atlas, cage=0.045, close=()): h = sculpt(name + '_alto', f, lo, hi, vox, color); give(h, m); l = light(h, name, tris); l['gabbia'] = cage; return job(l, h, atlas, close)
def thing(name, names, k): KEEP.append((name, names, k))
def finish(atlas):
    triangles(); stamp(atlas); final = []
    for name, names, k in KEEP: o = pack(name, names); o['scala'] = k; o['quota'] = 0.45 if atlas == 'folla' else 0.22; final.append(o)
    deliver(atlas, final); KEEP.clear()

def balls(p, list_, k): 
    d = None
    for x, y, z, r in list_: h = ell(p, (x, y, z), (r, r * 0.92, r)); d = h if d is None else join(d, h, k)
    return d
leafy = lambda p, d, a=0.075, s=9.0, seed=3: d + a * (cells(p, s, seed) - 0.62) + a * 0.35 * (cells(p, s * 2.3, seed + 1) - 0.6)
def green(y0, y1, seed=3, s=9.0):
    def f(q): t = np.clip((q[1] - y0) / (y1 - y0), 0, 1); c = blend(fill(q, '#7e9a68'), lin('#ffffff'), t * 0.75 + 0.1); k = cells(q, s, seed); c = blend(c, c * 0.62, step(0.45, 0.85, k)); return blend(c, lin('#fffbd2'), step(0.4, 0.1, k) * t * 0.6)
    return f

def natura():
    wipe(); A = 'natura'
    # quercia: chioma a palloni di foglie, tronco che si allarga alla base
    C = [(0, 0.98, 0, 0.37), (0.31, 0.84, 0.08, 0.25), (-0.29, 0.86, -0.1, 0.26), (0.06, 0.82, -0.3, 0.24), (-0.07, 0.8, 0.3, 0.24), (0.1, 1.2, 0.03, 0.24)]
    clay('chioma', lambda p: leafy(p, balls(p, C, 0.035)), (-0.66, 0.46, -0.66), (0.66, 1.54, 0.66), 0.0125, LEAF, 1500, green(0.55, 1.4), A, 0.05)
    def trunk(p):
        a = np.arctan2(p[0], p[2]); d = horn(p, (0, 0, 0), (0.01, 0.75, 0), 0.082, 0.055) - 0.05 * np.exp(-p[1] * 14) * (0.6 + 0.4 * np.sin(a * 5)); d = join(d, horn(p, (0.01, 0.42, 0), (0.24, 0.72, 0.05), 0.045, 0.03), 0.05); d = join(d, horn(p, (0, 0.46, 0), (-0.22, 0.75, -0.08), 0.045, 0.03), 0.05); return d - 0.006 * np.sin(a * 11 + p[1] * 9)
    clay('tronco', trunk, (-0.35, -0.03, -0.35), (0.35, 0.85, 0.35), 0.0095, BARK, 190, None, A, 0.03, ('chioma',)); thing('Quercia', ['chioma', 'tronco'], 5.4)
    # albero alto, chioma a goccia
    D = [(0, 0.8, 0, 0.3), (0.05, 1.02, 0.03, 0.27), (-0.03, 1.24, -0.02, 0.2), (0.0, 1.4, 0.0, 0.12), (0.15, 0.7, 0.1, 0.2), (-0.16, 0.72, -0.08, 0.2)]
    clay('chioma2', lambda p: leafy(p, balls(p, D, 0.06), 0.07, 9.5, 8), (-0.46, 0.38, -0.46), (0.46, 1.62, 0.46), 0.0115, LEAF, 1000, green(0.45, 1.5, 8, 9.5), A, 0.05)
    clay('tronco2', lambda p: horn(p, (0, 0, 0), (0, 0.7, 0), 0.06, 0.045) - 0.035 * np.exp(-p[1] * 16) - 0.004 * np.sin(np.arctan2(p[0], p[2]) * 9 + p[1] * 12), (-0.15, -0.03, -0.15), (0.15, 0.72, 0.15), 0.008, BARK, 90, None, A, 0.025, ('chioma2',)); thing('Pioppo', ['chioma2', 'tronco2'], 5.6)
    # pino a falde
    def pine(p):
        a = np.arctan2(p[0], p[2]); r = np.hypot(p[0], p[2]); d = None
        for i, (y, h, w) in enumerate(((0.3, 0.52, 0.4), (0.54, 0.48, 0.335), (0.76, 0.44, 0.265), (0.97, 0.4, 0.195), (1.16, 0.32, 0.125))):
            t = np.clip((p[1] - y) / h, 0, 1); rim = w * (1 - t) ** 0.85 * (1 + 0.13 * np.sin(a * (9 - i) + i * 1.7) * (1 - t)); droop = y + 0.05 * np.cos(a * (9 - i) + i * 1.7) * (r / w); cone = both((r - rim) * 0.75, droop - p[1], 0.03); d = cone if d is None else join(d, cone, 0.012)
        return d + 0.03 * (cells([p[0], p[1] * 0.6, p[2]], 13, 5) - 0.6)
    def pine_color(q): tier = np.mod((q[1] - 0.3) / 0.22, 1); c = blend(fill(q, '#7fa088'), lin('#ffffff'), step(0.25, 1.4, q[1]) * 0.45 + 0.35 * tier); return blend(c, c * 0.6, step(0.45, 0.85, cells([q[0], q[1] * 0.6, q[2]], 13, 5)))
    clay('aghi', pine, (-0.5, 0.2, -0.5), (0.5, 1.52, 0.5), 0.0115, LEAF, 1100, pine_color, A, 0.045)
    clay('tronco3', lambda p: horn(p, (0, 0, 0), (0, 0.45, 0), 0.065, 0.05) - 0.03 * np.exp(-p[1] * 16), (-0.14, -0.03, -0.14), (0.14, 0.42, 0.14), 0.008, BARK, 70, None, A, 0.025, ('aghi',)); thing('Pino', ['aghi', 'tronco3'], 6.4)
    B = [(0, 0.24, 0, 0.36), (0.33, 0.17, 0.07, 0.26), (-0.3, 0.18, -0.09, 0.27), (0.05, 0.16, 0.3, 0.22), (-0.05, 0.4, -0.05, 0.22)]
    clay('siepe', lambda p: np.maximum(leafy(p, balls(p, B, 0.03), 0.08, 8, 13), -0.04 - p[1]), (-0.68, -0.06, -0.6), (0.7, 0.72, 0.62), 0.0125, LEAF, 620, green(0.0, 0.6, 13, 8), A, 0.05); thing('Cespuglio', ['siepe'], 2.2)
    def rock(p): d = slab(p, (0, 0.2, 0), (0.42, 0.27, 0.33), 0.12); d = join(d, slab([p[0] * 0.9 + p[2] * 0.4, p[1], p[2] * 0.9 - p[0] * 0.4], (0.3, 0.1, 0.2), (0.24, 0.16, 0.2), 0.08), 0.02); return np.maximum(d + 0.22 * (cells(p, 2.3, 21) - 0.6) + 0.03 * (cells(p, 8, 22) - 0.6), -0.05 - p[1])
    clay('masso', rock, (-0.75, -0.07, -0.65), (0.8, 0.75, 0.65), 0.0125, STONE, 260, lambda q: blend(blend(fill(q, '#8d8b88'), lin('#bdb9b0'), step(0.0, 0.5, q[1])), lin('#7fae4e'), step(0.33, 0.45, q[1] + 0.12 * (cells(q, 6, 5) - 0.5)) * 0.8), A, 0.05); thing('Sasso', ['masso'], 1.3)
    N = [(-0.62, 0.12, 0, 0.17), (-0.4, 0.2, 0.05, 0.25), (-0.12, 0.3, -0.03, 0.33), (0.2, 0.26, 0.06, 0.29), (0.46, 0.17, -0.02, 0.22), (0.66, 0.1, 0.03, 0.14), (0.02, 0.16, 0.2, 0.24), (-0.25, 0.15, -0.18, 0.22), (0.05, 0.48, 0, 0.2)]
    clay('batuffoli', lambda p: join(balls(p, N, 0.03) + 0.06 * (cells(p, 6.5, 31) - 0.6), -p[1] - 0.02, 0.0) if 0 else both(balls(p, N, 0.03) + 0.075 * (cells(p, 6.5, 31) - 0.6), -0.02 - p[1], 0.05), (-0.9, -0.05, -0.5), (0.9, 0.78, 0.52), 0.014, FLUFF, 800, lambda q: blend(fill(q, '#dfe8f6'), lin('#ffffff'), step(-0.02, 0.35, q[1])), A, 0.05); thing('Nuvola', ['batuffoli'], 46)
    finish(A)

def folla():
    wipe(); A = 'folla'
    def fan(name, coat, belly, ears, y_ear):
        def f(p): ax = side(p); d = horn(p, (0, 0.13, 0), (0, 0.5, 0), 0.24, 0.19); d = join(d, ell(p, (0, 0.88, 0.0), (0.27, 0.25, 0.25)), 0.05); d = join(d, ell(p, (0, 0.82, 0.2), (0.13, 0.1, 0.11)), 0.03); d = join(d, horn(ax, (0.17, 0.52, 0.02), (0.42, 0.98, 0.08), 0.082, 0.072), 0.05); return join(d, ears(ax), 0.03)
        def color(q):
            x, y, z = q; a = np.abs(x); c = fill(q, coat); c = blend(c, lin(belly), near(ell(q, (0, 0.82, 0.2), (0.13, 0.1, 0.11)), 0.025, 0.005)); c = blend(c, lin('#ffb9ae'), step(y_ear, y_ear + 0.03, y) * near(ears([a, y, z - 0.05]), 0.0, -0.015) * step(0.0, 0.03, z))
            for X, Y, r in ((0.105, 0.93, 0.043),): c = blend(c, lin('#15161b'), step(r, r * 0.8, np.hypot(a - X, (y - Y) * 0.75)) * step(0.1, 0.15, z)); c = blend(c, lin('#ffffff'), step(0.015, 0.01, np.hypot(a - X + 0.01, y - Y - 0.02)) * step(0.1, 0.15, z))
            c = blend(c, lin('#2a1a16'), near(ell(q, (0, 0.865, 0.305), (0.045, 0.032, 0.03)), 0.012, 0.004)); return blend(c, lin('#7a2430'), step(0.035, 0.025, np.hypot(x, (y - 0.775) * 1.2)) * step(0.2, 0.24, z))
        clay(name + '_pelo', f, (-0.56, -0.13, -0.32), (0.56, 1.5, 0.36), 0.0095, PLUSH, 430, color, A, 0.03)
        # la maglia è un guscio sopra il busto e le maniche, così prende la tinta del singolo tifoso
        clay(name + '_maglia', lambda p: both(join(horn(p, (0, 0.13, 0), (0, 0.5, 0), 0.24, 0.19), horn(side(p), (0.17, 0.52, 0.02), (0.3, 0.76, 0.05), 0.085, 0.08), 0.05) - 0.022, np.maximum(p[1] - 0.76 + 0.35 * np.abs(p[0]) * 0, 0.06 - p[1]), 0.02), (-0.46, -0.0, -0.34), (0.46, 0.86, 0.34), 0.0095, CLOTH, 170, None, A, 0.03, (name + '_pelo',)); thing(name, [name + '_pelo', name + '_maglia'], 1.0)
    fan('Orsetto', '#a5673a', '#f1cfa4', lambda ax: ell(ax, (0.2, 1.09, -0.02), (0.1, 0.1, 0.055)), 1.02)
    fan('Coniglietto', '#fff3e0', '#ffffff', lambda ax: horn(ax, (0.1, 1.06, -0.02), (0.16, 1.4, -0.04), 0.062, 0.05), 1.12)
    fan('Micio', '#f0a04a', '#fff3e0', lambda ax: horn(ax, (0.17, 1.02, -0.02), (0.25, 1.27, -0.03), 0.105, 0.015), 1.05)
    def stack(p):
        a = np.arctan2(p[0], p[2]); r = np.hypot(p[0], p[2]); d = None
        for i in range(3): y = 0.19 + 0.385 * i; t = both(np.abs(r - 0.37) - 0.165 + 0.012 * step(0.2, 0.6, np.sin(a * 20 + i * 2 + 3 * np.sign(p[1] - y))) * step(0.44, 0.5, r), np.abs(p[1] - y) - 0.19, 0.09); d = t if d is None else np.minimum(d, t)
        return d
    def stack_color(q): r = np.hypot(q[0], q[2]); return blend(blend(fill(q, '#ffffff'), lin('#8b8b8b'), step(0.2, 0.6, np.sin(np.arctan2(q[0], q[2]) * 20)) * 0.25 * step(0.44, 0.5, r)), lin('#2c2d33'), step(0.3, 0.24, r))
    clay('gomme', stack, (-0.58, -0.02, -0.58), (0.58, 1.19, 0.58), 0.0098, TYRE, 300, stack_color, A, 0.03); thing('Gomme', ['gomme'], 1.0)
    E_ = lambda ax: ell(ax, (0.2, 0.66, 0.5), (0.13, 0.045, 0.06)); H = lambda p: join(ell(p, (0, 0.6, 0.58), (0.145, 0.165, 0.2)), ell(p, (0, 0.53, 0.72), (0.1, 0.09, 0.1)), 0.04); O = lambda p: ell(p, (0, 0.47, 0), (0.37, 0.33, 0.48))
    def sheep(p): ax = side(p); w = O(p) + 0.1 * (cells(p, 7.5, 41) - 0.62); w = join(w, ell(p, (0, 0.76, 0.5), (0.14, 0.1, 0.13)) + 0.05 * (cells(p, 11, 43) - 0.6), 0.03); w = join(w, ell(p, (0, 0.52, -0.5), (0.1, 0.1, 0.1)), 0.03); d = join(H(p), E_(ax), 0.02); return join(join(w, d, 0.012), np.minimum(horn(ax, (0.17, 0.3, 0.24), (0.18, 0.03, 0.26), 0.062, 0.055), horn(ax, (0.17, 0.3, -0.26), (0.18, 0.03, -0.26), 0.062, 0.055)), 0.012)
    def sheep_color(q): x, y, z = q; a = np.abs(x); c = blend(fill(q, '#fff8ec'), lin('#d9cbb6'), step(0.35, 0.8, cells(q, 7.5, 41)) * 0.7); k = np.minimum(np.minimum(H(q), E_([a, y, z])), np.where(y < 0.24, -1.0, 1.0)); c = blend(c, lin('#3a3033'), near(k, 0.02, 0.004)); return blend(c, lin('#ff9fae'), near(ell([a, y, z], (0.21, 0.65, 0.54), (0.09, 0.025, 0.05)), 0.012, 0.0) * step(0.15, 0.18, a))
    clay('lana', sheep, (-0.5, -0.05, -0.72), (0.5, 0.98, 0.92), 0.01, PLUSH, 1300, sheep_color, A, 0.04)
    WH, PU = mat('occhio', '#ffffff', 0.15), mat('pupillo', '#0b0b0d', 0.08); job(merge('occhietti', [o for s in (1, -1) for o in (orb(WH, (0.085 * s, 0.655, 0.735), (0.05, 0.06, 0.035), (0, 0.4 * s, 0), 12, 8), orb(PU, (0.088 * s, 0.65, 0.762), (0.026, 0.036, 0.018), (0, 0.4 * s, 0), 10, 6))]), None, A); thing('Pecora', ['lana', 'occhietti'], 2.35)
    finish(A)

for w in WHAT or ('natura', 'folla'): {'natura': natura, 'folla': folla}[w]()
