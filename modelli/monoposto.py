# La monoposto del pianeta Formula: proporzioni del regolamento 2026 (passo 3,4 m, larghezza 1,9 m, ali a tre elementi, halo), appena accorciata per la pista.
# I colori non stanno qui: una quarta immagine («livrea») dice a quale zona appartiene ogni punto e il gioco ci mette quelli della squadra (src/contenuti/scuderie.json).
#   python modelli/monoposto.py -- lato=2048 fili=4        (prova=cartella: solo le foto)
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import re
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'classico.py')).read(); exec(src[:src.index('# ------------------------------------------------------------------ carrozzeria')])  # materiali e attrezzi del kart di serie
A = 'monoposto'
NOMI = ['', 'muso', 'fiancate', 'cofano', 'ala_davanti', 'ala_dietro', 'filetti', 'fondo', 'cerchi', 'specchi']
def zona(n):
    m = mat('z_' + NOMI[n], '#ffffff', 0.22, paint=1.0); N, L, _ = nodes(m); wire(m, blend_(N, L, '#ffffff', '#f2f2f2', noise_(N, L, 8)), 1.0, 0.2, 0.28); ZONES[m.name] = n; return m
Z = [None] + [zona(n) for n in range(1, 10)]
# La scocca: una sola pelle, la zona si calcola dalla posizione. Muso e abitacolo 1, cofano motore 3, filetti 6, sotto 7.
SHELL = mat('scocca', '#ffffff', 0.22, paint=1.0); N, L, _ = nodes(SHELL); x, y, z = where(N, L); ax = math_(N, L, 'ABSOLUTE', x); M = lambda op, a, b=0.0: math_(N, L, op, a, b)
back = M('LESS_THAN', M('ADD', z, M('MULTIPLY', y, 0.55)), 0.02); zone_ = M('ADD', 1.0, M('MULTIPLY', back, 2.0)); edge = M('ABSOLUTE', M('SUBTRACT', M('ADD', z, M('MULTIPLY', y, 0.55)), 0.02)); keel = M('LESS_THAN', y, 0.3); stripe = M('LESS_THAN', edge, 0.022); spine = M('MULTIPLY', M('LESS_THAN', ax, 0.028), M('GREATER_THAN', z, 1.15))
def pick(a, t, b): return M('ADD', M('MULTIPLY', a, M('SUBTRACT', 1.0, t)), M('MULTIPLY', t, b))
zone_ = pick(pick(pick(zone_, stripe, 6.0), spine, 6.0), keel, 7.0); wire(SHELL, blend_(N, L, '#ffffff', '#f2f2f2', noise_(N, L, 8)), 1.0, 0.2, 0.28); ZONES['scocca'] = M('DIVIDE', zone_, 10.0)
SIDE = mat('fianco', '#ffffff', 0.22, paint=1.0); N, L, _ = nodes(SIDE); x, y, z = where(N, L); M = lambda op, a, b=0.0: math_(N, L, op, a, b); w = M('SUBTRACT', y, M('ADD', 0.6, M('MULTIPLY', z, 0.17))); zone_ = pick(pick(2.0, M('LESS_THAN', w, -0.13), 7.0), M('LESS_THAN', M('ABSOLUTE', M('ADD', w, 0.13)), 0.017), 6.0); wire(SIDE, blend_(N, L, '#ffffff', '#f2f2f2', noise_(N, L, 8)), 1.0, 0.2, 0.28); ZONES['fianco'] = M('DIVIDE', zone_, 10.0)
G_ = 0.0095 if not OPT.get('grezzo') else 0.02

BODY_ = smooth([(2.98, 0, 0.09, 0.33, 0.45), (2.7, 0, 0.135, 0.3, 0.55), (2.2, 0, 0.18, 0.28, 0.7), (1.6, 0, 0.235, 0.25, 0.82), (1.0, 0, 0.3, 0.22, 0.9), (0.4, 0, 0.375, 0.2, 0.95), (-0.2, 0, 0.4, 0.2, 0.97), (-0.8, 0, 0.36, 0.2, 0.93), (-1.4, 0, 0.27, 0.21, 0.76), (-2.0, 0, 0.17, 0.23, 0.6), (-2.42, 0, 0.1, 0.27, 0.5)])
COWL = smooth([(-0.52, 0, 0.17, 0.7, 1.4), (-0.8, 0, 0.165, 0.6, 1.36), (-1.2, 0, 0.13, 0.5, 1.17), (-1.7, 0, 0.09, 0.4, 0.88), (-2.3, 0, 0.055, 0.35, 0.62)])
def shell(p):
    q = [np.abs(p[0]), p[1], p[2]]; d = loft(p, BODY_, 2.9); d = join(d, loft(p, COWL, 2.3), 0.09);
    d = join(d, horn(q, (0.32, 0.93, 0.25), (0.3, 1.06, -0.5), 0.07, 0.11), 0.07)                                                               # bordo imbottito dell'abitacolo
    d = cut(d, ell(p, (0, 1.02, 0.02), (0.29, 0.42, 0.56)), 0.03); d = cut(d, ell(p, (0, 1.24, -0.47), (0.1, 0.09, 0.2)), 0.012)                 # abitacolo, presa d'aria sopra la testa
    for i in range(5): d = cut(d, slab(turn(q, (0.3 - 0.012 * i, 0.77 - 0.028 * i, -1.0 - 0.11 * i), 'z', 0.75), (0, 0, 0), (0.09, 0.02, 0.022), 0.012), 0.007)  # sfoghi del cofano
    d = seam(d, p[2] - 1.32, 0.007, 0.005); return np.where(p[1] > 0.45, seam(d, p[2] + 0.62 + 0.4 * (p[1] - 0.9), 0.007, 0.005), d)
POD_ = smooth([(0.62, 0.57, 0.23, 0.52, 0.86), (0.3, 0.6, 0.285, 0.44, 0.87), (-0.2, 0.6, 0.3, 0.34, 0.83), (-0.7, 0.53, 0.29, 0.25, 0.72), (-1.2, 0.4, 0.22, 0.21, 0.56), (-1.75, 0.24, 0.12, 0.2, 0.42)])
def pods(p):
    q = [np.abs(p[0]), p[1], p[2]]; d = loft(q, POD_, 3.0); d = cut(d, slab(q, (0.6, 0.74, 0.66), (0.17, 0.055, 0.2), 0.04), 0.014); d = cut(d, horn(q, (0.95, 0.36, 0.7), (0.72, 0.3, -0.7), 0.17, 0.09), 0.06)      # bocca del radiatore, scavo sotto
    for i in range(6): d = cut(d, slab(turn(q, (0.6 - 0.022 * i, 0.845 - 0.026 * i, -0.12 - 0.1 * i), 'x', 0.35), (0, 0, 0), (0.1, 0.04, 0.02), 0.012), 0.007)
    return seam(d, p[2] - 0.4, 0.007, 0.005)
hb = give(sculpt('scocca_alta', shell, (-0.55, 0.14, -2.5), (0.55, 1.5, 3.06), G_), SHELL); lb = light(hb, 'scocca_', 5200); fine = []
for s in (1, -1): fine += [o for z_ in (2.35, 1.75, 1.45) for o in bolt((0.1 * s, float(np.interp(z_, [k[0] for k in BODY_], [k[4] for k in BODY_])) - 0.006, z_), (0.2, 0, 0), 0.011)]
fine += [box(DEEP, (0, 1.24, -0.6), (0.18, 0.16, 0.02), 0.002)]
hb = merge('scocca_alta', [hb, *fine], 35); job(lb, hb, A, ('pance', 'fondo_', 'halo'))
hp = give(sculpt('pance_alte', pods, (-0.98, 0.14, -1.85), (0.98, 0.95, 0.72), G_), SIDE); lp = light(hp, 'pance', 4200); fine = []
for s in (1, -1): fine += [box(DEEP, (0.6 * s, 0.74, 0.48), (0.36, 0.13, 0.01), 0.001), cling(stand(words(Z[6], 'SGOMMA', 0.15, 0.006), (0.85 * s, 0.63, -0.1), (0, 0.17 * -s, -s), (0, 1, 0.0)), pods, 0.009)]
hp = merge('pance_alte', [hp, *fine], 35); lp['gabbia'] = 0.026; job(lp, hp, A, ('scocca_', 'fondo_'))

def plate(m, pts, y0, y1): n = len(pts); return shape('lastra', [(x_, y_, z_) for y_ in (y0, y1) for x_, z_ in pts], [tuple(range(n))[::-1], tuple(range(n, 2 * n)), *[(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]], m)
def foil(m, span, z0, chord, y0, tilt, camber=0.12, thick=0.1, n=14, sweep=0.0, droop=0.0, k=7):
    """Profilo alare lungo tutta la larghezza: z0 è il bordo davanti, `tilt` quanto si alza dietro, `sweep` quanto arretra alle punte."""
    v, f = [], []; up = [(i / k, 0.5 * thick * math.sqrt(i / k) * (1 - i / k) * 3.2 - camber * 4 * (i / k) * (1 - i / k)) for i in range(k + 1)]; lo = [(a, -camber * 4 * a * (1 - a) - 0.5 * thick * math.sqrt(a) * (1 - a) * 1.6) for a, _ in up[1:-1]][::-1]; prof = up + lo; c = len(prof)
    for i in range(n + 1):
        t = i / n * 2 - 1; ch = chord * (1 - 0.12 * t * t); q = math.cos(tilt), math.sin(tilt)
        for a, b in prof: v.append((t * span, y0 - droop * (1 - t * t) + (a * q[1] + b * q[0]) * ch, z0 - sweep * t * t - (a * q[0] - b * q[1]) * ch))
    for i in range(n): f += [(i * c + j, i * c + (j + 1) % c, (i + 1) * c + (j + 1) % c, (i + 1) * c + j) for j in range(c)]
    f += [tuple(range(c)), tuple(n * c + j for j in range(c))[::-1]]; o = shape('profilo', v, f, m); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
# ali: tre elementi davanti e tre dietro. Il primo è fermo; gli altri due sono pezzi a parte, che il gioco apre col boost: davanti si abbassano dietro (perno sul bordo d'attacco),
# dietro si sdraiano (perno sul bordo d'uscita, come le vere). I perni stanno in src/game/ricca/kart.js, `MONO.flaps`.
F = [foil(CARBON, 1.2, 3.06, 0.3, 0.2, 0.05, 0.05, 0.12, 16, 0.16, 0.0)]
AV = [foil(Z[4], 1.185, 2.84, 0.23, 0.245, 0.3, 0.08, 0.11, 16, 0.12), foil(Z[4], 1.185, 2.66, 0.2, 0.33, 0.52, 0.09, 0.1, 16, 0.08)]
DI = [foil(Z[5], 0.645, -2.62, 0.25, 1.13, 0.45, 0.1, 0.1, 10, 0.0, 0.03), foil(Z[5], 0.645, -2.8, 0.22, 1.265, 0.72, 0.1, 0.1, 10, 0.0, 0.02), box(Z[6], (0, 1.4, -2.958), (1.28, 0.012, 0.018), 0.003, (-0.72, 0, 0))]
DI += [box(CARBON, (x_, 1.205, -2.7), (0.012, 0.06, 0.2), 0.004, (0.45, 0, 0)) for x_ in (-0.3, 0.3)]
for s in (1, -1):
    F += [plate(Z[4], [], 0, 0)] if False else []
    e = shape('paratia', [(1.2 * s, y_, z_) for y_, z_ in ((0.14, 2.98), (0.14, 2.42), (0.42, 2.36), (0.46, 2.5), (0.3, 2.9))] + [(1.232 * s, y_, z_) for y_, z_ in ((0.14, 2.98), (0.14, 2.42), (0.42, 2.36), (0.46, 2.5), (0.3, 2.9))], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), *[(i, 5 + i, 5 + (i + 1) % 5, (i + 1) % 5) for i in range(5)]], Z[4]); b = bmesh.new(); b.from_mesh(e.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(e.data); b.free(); F.append(e)
    F += [box(CARBON, (1.19 * s, 0.135, 2.7), (0.13, 0.014, 0.56), 0.004), box(Z[6], (1.234 * s, 0.32, 2.62), (0.006, 0.03, 0.3), 0.001, (0.12, 0, 0)), box(Z[1], (0.1 * s, 0.3, 2.86), (0.022, 0.15, 0.2), 0.008, (-0.2, 0, 0))]
F += [foil(Z[5], 0.66, -2.36, 0.33, 1.05, 0.14, 0.1, 0.12, 10, 0.02, 0.04), tube(CARBON, (0, 1.155, -2.47), 0.026, 0.24, (PI / 2, 0, 0), 14, 0.008), box(CARBON, (0, 1.09, -2.47), (0.018, 0.1, 0.2), 0.005), along(POLISH, (0, 1.155, -2.58), (0, 1.175, -2.68), 0.009, 8)]  # attuatore
pts = ((0.45, -2.4), (0.94, -2.4), (1.13, -2.08), (1.25, -1.4), (1.3, -0.95), (0.9, -0.95)); FN = shape('pinna', [(e_ * 0.011, *p_) for e_ in (-1, 1) for p_ in pts], [tuple(range(6)), tuple(range(6, 12))[::-1], *[(i, 6 + i, 6 + (i + 1) % 6, (i + 1) % 6) for i in range(6)]], Z[3]); b = bmesh.new(); b.from_mesh(FN.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(FN.data); b.free(); F += [FN, box(Z[6], (0, 1.17, -1.86), (0.026, 0.03, 0.42), 0.002, (-0.16, 0, 0))]
for s in (1, -1):
    pts = ((0.72, -2.52), (0.72, -2.78), (1.0, -3.02), (1.46, -3.04), (1.46, -2.66), (1.26, -2.34), (0.98, -2.3)); e = shape('paratia', [(0.66 * s, *p_) for p_ in pts] + [(0.685 * s, *p_) for p_ in pts], [tuple(range(7)), tuple(range(7, 14))[::-1], *[(i, 7 + i, 7 + (i + 1) % 7, (i + 1) % 7) for i in range(7)]], Z[5]); b = bmesh.new(); b.from_mesh(e.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(e.data); b.free(); F.append(e)
    F += [box(CARBON, (0.09 * s, 0.82, -2.44), (0.02, 0.54, 0.13), 0.007, (0.16, 0, 0)), box(Z[6], (0.688 * s, 1.39, -2.84), (0.005, 0.045, 0.32), 0.001), box(RED, (0.673 * s, 1.09, -3.03), (0.02, 0.26, 0.012), 0.003)]
F += [box(DEEP, (0, 0.47, -2.47), (0.17, 0.2, 0.05), 0.014)]
wings = job(merge('ali', F), None, A, ('scocca_', 'mobili_')); front = job(merge('mobili_av', AV), None, A, ('scocca_', 'ali')); rear = job(merge('mobili_di', DI), None, A, ('scocca_', 'ali'))
# fondo, estrattore, alette davanti alle pance
R = [plate(CARBON, [(0.3, 1.35), (0.36, 0.95), (0.94, 0.75), (0.98, 0.3), (0.98, -0.95), (0.7, -1.2), (0.62, -1.7), (-0.62, -1.7), (-0.7, -1.2), (-0.98, -0.95), (-0.98, 0.3), (-0.94, 0.75), (-0.36, 0.95), (-0.3, 1.35)], 0.115, 0.145), box(CARBON, (0, 0.24, -2.02), (1.24, 0.016, 0.7), 0.005, (0.3, 0, 0)), box(BLACKP, (0, 0.1, -0.2), (0.3, 0.02, 2.6), 0.005)]
for s in (1, -1):
    R += [box(CARBON, (0.62 * s, 0.24, -2.04), (0.018, 0.24, 0.66), 0.005), *[box(CARBON, (x_ * s, 0.2, -2.05), (0.01, 0.17, 0.6), 0.003, (0.2, 0, 0)) for x_ in (0.16, 0.34, 0.5)], box(Z[6], (0.978 * s, 0.155, -0.3), (0.012, 0.02, 1.25), 0.003), box(Z[7], (0.955 * s, 0.24, -0.72), (0.014, 0.17, 0.42), 0.004)]
    R += [box(CARBON, (0.92 * s, 0.32, 0.98), (0.012, 0.36, 0.34), 0.004, (0, 0.22 * s, 0)), box(CARBON, (0.8 * s, 0.3, 1.12), (0.012, 0.3, 0.26), 0.004, (0, 0.3 * s, 0)), along(CARBON, (0.94 * s, 0.48, 0.92), (0.72 * s, 0.6, 0.62), 0.01, 6)]
    # sospensioni: bracci in carbonio a goccia, puntoni, semiassi, dischi e prese dei freni
    fr, rr = (0.93 * s, 1.95), (0.86 * s, -1.75); arm = lambda a, b, r=0.02: along(CARBON, a, b, r, 6)
    R += [arm((0.2 * s, 0.6, 2.2), (fr[0], 0.56, 1.95)), arm((0.24 * s, 0.6, 1.62), (fr[0], 0.56, 1.95)), arm((0.17 * s, 0.34, 2.25), (fr[0], 0.36, 1.95)), arm((0.24 * s, 0.3, 1.6), (fr[0], 0.36, 1.95)), arm((0.24 * s, 0.72, 1.75), (fr[0] - 0.05 * s, 0.38, 1.95), 0.016), arm((0.2 * s, 0.5, 2.1), (fr[0], 0.5, 2.08), 0.014)]
    R += [arm((0.24 * s, 0.56, -1.4), (rr[0], 0.62, -1.75)), arm((0.14 * s, 0.52, -2.1), (rr[0], 0.62, -1.75)), arm((0.26 * s, 0.3, -1.35), (rr[0], 0.36, -1.75)), arm((0.14 * s, 0.3, -2.15), (rr[0], 0.36, -1.75)), arm((0.2 * s, 0.62, -1.6), (rr[0] - 0.05 * s, 0.36, -1.75), 0.016), along(POLISH, (0.15 * s, 0.47, -1.75), (rr[0], 0.49, -1.75), 0.03, 10)]
    for (x_, z_), y_, r_ in ((fr, 0.48, 0.25), (rr, 0.49, 0.24)): R += [tube(DISC, (x_ - 0.02 * s, y_, z_), r_ - 0.03, 0.05, X90, 24, 0), tube(BLACKP, (x_ - 0.07 * s, y_, z_), r_, 0.09, X90, 24, 0.01), box(CARBON, (x_ - 0.13 * s, y_ + 0.03, z_ + 0.2), (0.12, 0.26, 0.12), 0.03)]
    R += [box(Z[9], (0.72 * s, 0.98, 0.52), (0.2, 0.09, 0.07), 0.028, (0, -0.15 * s, 0), 3), box(POLISH, (0.72 * s, 0.98, 0.482), (0.17, 0.065, 0.006), 0.002, (0, -0.15 * s, 0)), along(CARBON, (0.4 * s, 0.86, 0.5), (0.66 * s, 0.96, 0.52), 0.011, 6)]
R += [tube(TITAN, (0, 0.62, -2.42), 0.075, 0.3, (PI / 2 + 0.1, 0, 0), 20, 0), tube(DEEP, (0, 0.632, -2.576), 0.062, 0.012, (PI / 2 + 0.1, 0, 0), 18, 0), ring(POLISH, (0, 0.633, -2.572), 0.07, 0.008, (PI / 2 + 0.1, 0, 0), 20, 5), box(CARBON, (0, 0.38, -2.4), (0.14, 0.16, 0.24), 0.03)]
R += [box(BLACKP, (0, 1.425, -0.7), (0.17, 0.07, 0.09), 0.018, seg=3), box(YEL, (0, 1.43, -0.652), (0.05, 0.03, 0.006), 0.002), along(FRAME, (0, 0.9, 1.05), (0, 1.12, 1.0), 0.005, 5)]
floor = job(merge('fondo_', R), None, A, ('scocca_', 'pance'))
# halo, abitacolo, volante, spalle del pilota
H = [pipe(Z[7], [(-0.35, 1.0, -0.62), (-0.42, 1.2, -0.42), (-0.42, 1.27, -0.05), (-0.3, 1.27, 0.34), (0, 1.26, 0.47), (0.3, 1.27, 0.34), (0.42, 1.27, -0.05), (0.42, 1.2, -0.42), (0.35, 1.0, -0.62)], 0.042, 6, 3), pipe(Z[7], [(0, 1.26, 0.47), (0, 1.14, 0.6), (0, 0.9, 0.78)], 0.034, 5, 3), pipe(Z[6], [(-0.3, 1.315, 0.34), (0, 1.306, 0.47), (0.3, 1.315, 0.34)], 0.008, 6, 1)]
suit = lambda p: join(join(ell(p, (0, 0.76, -0.28), (0.27, 0.26, 0.2)), horn([np.abs(p[0]), p[1], p[2]], (0.22, 0.86, -0.26), (0.2, 0.74, 0.2), 0.085, 0.06), 0.06), ell(p, (0, 0.94, -0.26), (0.12, 0.1, 0.12)), 0.05)
hs = give(sculpt('tuta_alta', suit, (-0.36, 0.45, -0.52), (0.36, 1.06, 0.34), 0.012), ALCAN); ls = light(hs, 'tuta', 700); job(ls, hs, A, ('scocca_',))
H += [box(RED, (0.09 * s, 0.93, -0.12), (0.055, 0.3, 0.012), 0.004, (0.5, 0, 0)) for s in (1, -1)] + [box(ALCAN, (0, 1.12, -0.56), (0.44, 0.24, 0.08), 0.03)]
halo = job(merge('halo', H), None, A, ('scocca_',))
V = [box(CARBON, (0, 0, 0), (0.3, 0.15, 0.03), 0.03, seg=3), box(DEEP, (0, 0.02, -0.02), (0.13, 0.06, 0.01), 0.003)] + [box(ALCAN, (0.155 * s, -0.01, 0), (0.045, 0.16, 0.05), 0.018, seg=3) for s in (1, -1)] + [tube(m, (x_, y_, -0.02), 0.01, 0.014, Z90, 8, 0) for m, x_, y_ in ((RED, -0.1, 0.045), (YEL, 0.1, 0.045), (BLUEH, -0.1, -0.03), (LENS, 0.1, -0.03))]
steer = job(merge('volante', V), None, A)
# ruota: slick larga e liscia con la fascia colorata; cerchio da 18 pollici
prof = [(0.315, -0.19), (0.335, -0.22), (0.38, -0.235), (0.44, -0.228), (0.47, -0.2), (0.48, -0.13), (0.482, 0), (0.48, 0.13), (0.47, 0.2), (0.44, 0.228), (0.38, 0.235), (0.335, 0.22), (0.315, 0.19)]
tyre = lathe(SLICK, prof, 36); tyre.name = 'copertone'; curve = np.array(prof); K = np.linspace(0, len(prof) - 1, 120); hi = [lathe(SLICK, [(float(np.interp(k, range(len(prof)), curve[:, 0])), float(np.interp(k, range(len(prof)), curve[:, 1]))) for k in K], 140)]
i_ = src.index('def bent('); exec(src[i_:src.index('for s in (1, -1): hi += [bent')].replace('curve[2:4, 0], [0.222, 0.222]', 'curve[2:4, 0], [0.235, 0.228]'))
for s in (1, -1): hi += [bent(YEL, 'SGOMMA', 0.07, 0.405, k, s) for k in (0.0, PI)] + [ring(YEL, (0.231 * s, 0, 0), 0.452, 0.0055, X90, 90, 5)]
ht = merge('copertone_alto', hi, 35); tyre['gabbia'] = 0.013; job(tyre, ht, A, ('cerchio',))
C_ = [lathe(GUN, [(0.32, -0.19), (0.332, -0.214), (0.318, -0.222), (0.3, -0.2), (0.285, -0.1), (0.285, 0.1), (0.3, 0.2), (0.318, 0.222), (0.332, 0.214), (0.32, 0.19)], 34)]
for s in (1, -1):
    C_ += [ring(Z[8], (0.21 * s, 0, 0), 0.304, 0.0075, X90, 34, 5), tube(GUN, (0.13 * s, 0, 0), 0.075, 0.06, X90, 18, 0.01), tube(BLUEH if s > 0 else REDH, (0.17 * s, 0, 0), 0.035, 0.04, X90, 6, 0.004), tube(DEEP, (0.02 * s, 0, 0), 0.285, 0.01, X90, 24, 0)]
    for i in range(10): a = i / 10 * 2 * PI; b_ = a + (0.12 if i % 2 else -0.12); C_.append(along(GUN, (0.14 * s, 0.06 * math.cos(a), 0.06 * math.sin(a)), (0.185 * s, 0.295 * math.cos(b_), 0.295 * math.sin(b_)), 0.0135, 5, 0.012))
rim = job(merge('cerchio', C_), None, A, ('copertone',))
for o_, k in ((tyre, 1.5), (rim, 1.0), (lp, 1.15), (lb, 1.1), (floor, 0.62), (steer, 0.7), (ls, 0.5), (wings, 0.95), (front, 0.95), (rear, 1.05), (halo, 0.8)): o_['peso'] = k
say('triangoli', {j[0].name: sum(len(f.vertices) - 2 for f in j[0].data.polygons) for j in JOBS})
if OPT.get('prova'):
    LIV = {1: '#e0101c', 2: '#e0101c', 3: '#f6f6f6', 4: '#e0101c', 5: '#e0101c', 6: '#ffd21f', 7: '#16181c', 8: '#e0101c', 9: '#16181c'}
    for n in range(1, 10): N, L, d = nodes(Z[n]); d['bs'].node.inputs['Base Color'].links and L.remove(d['bs'].node.inputs['Base Color'].links[0]); d['bs'].node.inputs['Base Color'].default_value = (*lin(LIV[n]), 1); d['bs'].node.inputs['Coat Weight'].default_value = 1
    for m in (SHELL, SIDE):
        N, L, d = nodes(m); r_ = N.new('ShaderNodeValToRGB'); r_.color_ramp.interpolation = 'CONSTANT'; L.new(ZONES[m.name], r_.inputs[0]); e = r_.color_ramp.elements; e[0].color = (*lin(LIV[1]), 1); e[1].position = 0.15; e[1].color = (*lin(LIV[2]), 1)
        for n in range(3, 10): q = e.new(n / 10 - 0.05); q.color = (*lin(LIV[n]), 1)
        L.new(r_.outputs[0], d['bs'].node.inputs['Base Color']); d['bs'].node.inputs['Coat Weight'].default_value = 1
    for j in JOBS: (j[1] and setattr(j[0], 'hide_render', True))
    def copy(o, at, k=(1, 1, 1), rot=(0, 0, 0)): q = o.copy(); q.data = o.data.copy(); S.collection.objects.link(q); q.hide_render = False; return place(q, at, rot, k)
    for x_, y_, z_, k in ((1.06, 0.48, 1.95, (0.8, 1, 1)), (-1.06, 0.48, 1.95, (0.8, 1, 1)), (1.03, 0.49, -1.75, (1.12, 1.02, 1.02)), (-1.03, 0.49, -1.75, (1.12, 1.02, 1.02))): copy(ht, (x_, y_, z_), k); copy(rim, (x_, y_, z_), k)
    copy(steer, (0, 0.88, 0.36), (1, 1, 1), (-0.5, 0, 0)); [setattr(o, 'hide_render', True) for o in (ht, rim, steer, tyre)]
    i_ = src.index('    bpy.ops.mesh.primitive_plane_add(size=60)'); body = src[i_:src.index("    sys.exit()", i_)]; body = body.replace("(4.2, 2.3, 6.2), (0, 0.55, 0.1)", "(4.6, 2.6, 6.6), (0, 0.5, 0.2)").replace("(-3.2, 2.4, -6.6), (0, 0.62, -0.3)", "(-3.6, 2.7, -7.2), (0, 0.6, -0.3)").replace("(8, 1.5, 0.6), (0, 0.6, 0.1)", "(9.5, 1.6, 0.4), (0, 0.6, 0)"); exec('\n'.join(l[4:] for l in body.split('\n'))); sys.exit()
triangles(); stamp(A)
deliver(A, [pack('Scocca', ['scocca_', 'pance', 'ali', 'halo', 'tuta']), pack('Motore', ['fondo_']), pack('AlaDavanti', ['mobili_av']), pack('AlaDietro', ['mobili_di']), pack('Volante', ['volante']), pack('Ruota', ['copertone', 'cerchio'])])
