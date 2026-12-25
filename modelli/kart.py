# Il kart, uguale per tutti: la vernice prende il colore del personaggio dentro il gioco.
#   Blender -b -P modelli/kart.py
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from attrezzi import *

def shell(p):
    ax = [np.abs(p[0]), p[1], p[2]]; d = ell(p, (0, 0.5, 1.12), (0.6, 0.36, 1.2)); d = join(d, slab(p, (0, 0.46, 0.35), (0.62, 0.2, 0.95), 0.16), 0.2); d = join(d, horn(ax, (0.76, 0.5, 0.52), (0.8, 0.52, -0.5), 0.2, 0.25), 0.1); d = join(d, horn(ax, (0.62, 0.62, 0.3), (0.55, 0.85, -0.72), 0.12, 0.16), 0.16)
    d = cut(d, slab(p, (0, 1.0, -0.16), (0.47, 0.62, 0.76), 0.2), 0.07); d = cut(d, slab(p, (0, 0.5, -1.35), (0.9, 0.7, 0.45), 0.1), 0.04); d = np.maximum(d, 0.24 - p[1])
    d = cut(d, slab([ax[0], p[1], p[2]], (0.79, 0.52, 0.76), (0.13, 0.085, 0.12), 0.05), 0.02)                                                       # prese d'aria
    d = join(d, ell(ax, (0.36, 0.56, 1.86), (0.15, 0.14, 0.2)), 0.05); d = cut(d, ell(ax, (0.37, 0.57, 2.06), (0.105, 0.095, 0.1)), 0.015)           # fari
    seam = np.abs(np.abs(p[2] - 1.0) - 0.36); d = d + 0.012 * np.exp(-(seam / 0.012) ** 2) * (p[1] > 0.5); d = d + 0.011 * np.exp(-((ax[0] - 0.56) / 0.012) ** 2) * (np.abs(p[2] + 0.02) < 0.5) * (p[1] > 0.6)
    q = np.hypot(p[1] - 0.47, p[2] + 1.1); arc = np.maximum(np.abs(q - 0.585) - 0.028, np.abs(ax[0] - 1.06) - 0.285); lip = np.hypot(q - 0.6, np.maximum(np.abs(np.abs(ax[0] - 1.06) - 0.285), 0)) - 0.034; f = both(np.minimum(arc, lip), -(p[1] - 0.47) * 0.86 - (p[2] + 1.1) * 0.35 + 0.1, 0.03); d = np.minimum(d, f)
    q = np.hypot(p[1] - 0.43, p[2] - 1.2); f = both(np.maximum(np.abs(q - 0.52) - 0.024, np.abs(ax[0] - 1.0) - 0.2), -(p[1] - 0.43) + 0.2 + 0.3 * np.abs(p[2] - 1.2), 0.025); d = np.minimum(d, f)
    return d
def shell_color(q):
    x, y, z = q; a = np.abs(x); c = np.ones((len(x), 3), np.float32); return c
sh2 = sculpt('scocca_alta', shell, (-1.42, 0.16, -1.85), (1.42, 1.12, 2.4), 0.0145, shell_color); give(sh2, PAINT); shl = job(light(sh2, 'scocca', 7200), sh2, 'kart', ('telaio', 'motore', 'strisce'))
def band(p): return both(np.maximum(shell(p) - 0.007, -(shell(p) + 0.03)), both(np.abs(np.abs(p[0]) - 0.13) - 0.06, 0.9 - p[2], 0.004), 0.004)
bd = sculpt('strisce_alte', band, (-0.25, 0.45, 0.8), (0.25, 0.95, 2.4), 0.0105); give(bd, CREAM); bdl = job(light(bd, 'strisce', 700), bd, 'kart', ('scocca',))

R = [box(IRON, (0, 0.27, 0.1), (1.5, 0.1, 3.3), 0.04), pipe(CHROME, [(-0.98, 0.36, 1.86), (-0.72, 0.36, 2.24), (0, 0.36, 2.42), (0.72, 0.36, 2.24), (0.98, 0.36, 1.86)], 0.062, 6), box(IRON, (0, 0.6, 0.5), (0.7, 0.3, 0.12), 0.05)]
for s in (1, -1):
    R += [tube(IRON, (0.72 * s, 0.43, 1.2), 0.045, 0.7, (0, 0, math.pi / 2), 10), pipe(STEEL, [(0.45 * s, 0.6, 1.2), (0.86 * s, 0.46, 1.2)], 0.03, 2, 2), pipe(STEEL, [(0.3 * s, 0.33, 1.7), (0.36 * s, 0.35, 2.34)], 0.036, 2, 2), pipe(STEEL, [(0.6 * s, 0.6, 1.0), (0.86 * s, 0.93, 1.2)], 0.026, 2, 2), ring(CHROME, (0.37 * s, 0.57, 2.03), 0.108, 0.02, (math.pi / 2, 0, 0), 18, 6), pipe(STEEL, [(0.98 * s, 0.32, 0.7), (1.07 * s, 0.34, 0.5), (1.07 * s, 0.34, -0.35), (0.98 * s, 0.32, -0.55)], 0.045, 4, 2)]
chassis = job(merge('telaio', R), None, 'kart', ('scocca', 'motore'))
E = [box(SEAT, (0, 0.55, -0.35), (0.86, 0.16, 0.8), 0.07), box(SEAT, (0, 0.98, -0.8), (0.94, 0.86, 0.17), 0.08, (-0.14, 0, 0), 3)]
E += [box(SEAT, (0.16 * k, 0.99, -0.7), (0.13, 0.7, 0.07), 0.03, (-0.14, 0, 0)) for k in (-2, -1, 0, 1, 2)]
E += [pipe(CHROME, [(-0.5, 0.5, -0.92), (-0.52, 1.2, -1.0), (-0.42, 1.52, -1.05), (0, 1.56, -1.06), (0.42, 1.52, -1.05), (0.52, 1.2, -1.0), (0.5, 0.5, -0.92)], 0.042, 5), box(IRON, (0, 0.55, -1.38), (0.86, 0.36, 0.78), 0.07, seg=3), box(STEEL, (0, 0.75, -1.38), (0.5, 0.14, 0.66), 0.04), tube(IRON, (0, 0.47, -1.1), 0.055, 1.7, (0, 0, math.pi / 2), 10)]
for s in (1, -1):
    for z in (-1.2, -1.56):
        a = 0.62 * s; ux, uy = math.sin(a), math.cos(a); at = lambda k: (0.13 * s + ux * k, 0.78 + uy * k, z)
        E.append(tube(IRON, at(0.17), 0.1, 0.36, (0, 0, -a), 12, 0)); E += [tube(STEEL, at(0.07 + 0.052 * i), 0.148, 0.022, (0, 0, -a), 14, 0) for i in range(5)]; E += [tube(CHROME, at(0.375), 0.13, 0.1, (0, 0, -a), 14, 0.03), orb(GOLD, at(0.44), (0.034, 0.034, 0.034), n=8, k=6)]
        E.append(pipe(CHROME, [(0.3 * s, 0.84, z), (0.45 * s, 0.8, z - 0.02), (0.55 * s, 0.7, z - 0.1), (0.52 * s, 0.82, -1.78)], 0.042, 4, 2))
    E += [tube(CHROME, (0.5 * s, 0.9, -1.88), 0.135, 0.42, (math.pi / 2 + 0.2, 0, 0), 20, 0.03), ring(CHROME, (0.5 * s, 0.94, -2.085), 0.118, 0.028, (math.pi / 2 + 0.2, 0, 0), 20, 8), ring(IRON, (0.5 * s, 0.88, -1.75), 0.137, 0.014, (math.pi / 2 + 0.2, 0, 0), 18, 6), tube(BLACK, (0.5 * s, 0.945, -2.092), 0.1, 0.02, (math.pi / 2 + 0.2, 0, 0), 16, 0), tube(STEEL, (0.72 * s, 0.62, -1.42), 0.036, 0.42, (0.5, 0, 0.35 * s), 8, 0)]
    E += [ring(GOLD, (0.72 * s + 0.05 * s * k, 0.62 + 0.055 * k, -1.42 + 0.03 * k), 0.066, 0.015, (0.5, 0, 0.35 * s), 12, 5) for k in (-2, -1, 0, 1, 2)]; E.append(box(IRON, (0.78 * s, 0.58, -1.92), (0.36, 0.17, 0.08), 0.03))
E += [tube(CHROME, (0, 0.95, -1.38), 0.085, 0.28, n=14, bevel=0.01), tube(GOLD, (0, 1.12, -1.38), 0.17, 0.1, n=18, bevel=0.03), tube(CHROME, (0, 1.185, -1.38), 0.12, 0.035, n=16, bevel=0.012), pipe(CHROME, [(-0.95, 0.42, -1.72), (-0.8, 0.36, -2.0), (0, 0.34, -2.1), (0.8, 0.36, -2.0), (0.95, 0.42, -1.72)], 0.07, 6), box(IRON, (0, 0.68, -1.86), (0.56, 0.5, 0.05), 0.03), box(CREAM, (0, 0.68, -1.885), (0.5, 0.44, 0.04), 0.03)]
E += [orb(GOLD, (0.215 * i, 0.68 + 0.185 * j, -1.905), (0.018, 0.018, 0.012), n=8, k=5) for i in (-1, 1) for j in (-1, 1)]
rear = job(merge('motore', E), None, 'kart', ('scocca', 'telaio'))
wheelS = [ring(LEATHER, (0, 0, 0), 0.27, 0.042, (math.pi / 2, 0, 0), 24, 8), tube(IRON, (0, 0, -0.01), 0.075, 0.05, (math.pi / 2, 0, 0), 14, 0.012), tube(GOLD, (0, 0, -0.04), 0.045, 0.03, (math.pi / 2, 0, 0), 12, 0.01)] + [box(CHROME, (0.14 * math.cos(a), 0.14 * math.sin(a), 0), (0.24, 0.05, 0.022), 0.008, (0, 0, a)) for a in (0, math.pi, -math.pi / 2)]
steer = job(merge('volante', wheelS), None, 'kart')

prof = [(0.27, -0.175), (0.31, -0.215), (0.375, -0.225), (0.418, -0.195), (0.436, -0.13), (0.44, 0), (0.436, 0.13), (0.418, 0.195), (0.375, 0.225), (0.31, 0.215), (0.27, 0.175)]
tyre = job(lathe(RUBBER, prof, 30), None, 'kart'); tyre.name = 'copertone'
hi = [lathe(RUBBER, [(r - 0.012 if r > 0.4 else r, x) for r, x in prof], 90)]
for i in range(26):
    a = i / 26 * 2 * math.pi
    for s in (1, -1): hi += [box(RUBBER, (0.062 * s, math.cos(a + 0.06 * s) * 0.434, math.sin(a + 0.06 * s) * 0.434), (0.108, 0.026, 0.066), 0.008, (a + 0.06 * s, 0.4 * s, 0)), box(RUBBER, (0.168 * s, math.cos(a + 0.18) * 0.421, math.sin(a + 0.18) * 0.421), (0.075, 0.03, 0.062), 0.008, (a + 0.18, 0, -0.32 * s))]
for s in (1, -1): hi.append(ring(RUBBER, (0.222 * s, 0, 0), 0.345, 0.009, (0, 0, math.pi / 2), 60, 6))
JOBS[-1] = (tyre, merge('copertone_alto', hi, 35), 'kart', ('cerchio',))
H = [lathe(CHROME, [(0.275, -0.18), (0.29, -0.2), (0.265, -0.205), (0.235, -0.15), (0.235, 0.15), (0.265, 0.205), (0.29, 0.2), (0.275, 0.18)], 26)]
for s in (1, -1):
    H += [tube(IRON, (0.1 * s, 0, 0), 0.24, 0.02, (0, 0, math.pi / 2), 20, 0), tube(GOLD, (0.185 * s, 0, 0), 0.062, 0.05, (0, 0, math.pi / 2), 12, 0.014)]
    for i in range(5): a = i / 5 * 2 * math.pi; H.append(box(PAINT, (0.15 * s, math.cos(a) * 0.15, math.sin(a) * 0.15), (0.04, 0.21, 0.075), 0.014, (a, 0, 0))); b = a + 0.63; H.append(orb(STEEL, (0.118 * s, math.cos(b) * 0.095, math.sin(b) * 0.095), (0.016, 0.016, 0.016), n=6, k=4))
rim = job(merge('cerchio', H), None, 'kart', ('copertone',))
triangles(); stamp('kart')
deliver('kart', [pack('Scocca', ['scocca', 'strisce', 'telaio']), pack('Motore', ['motore']), pack('Volante', ['volante']), pack('Ruota', ['copertone', 'cerchio'])])
