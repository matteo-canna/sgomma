# La moto da corsa del pianeta Moto, e il suo pilota in pezzi snodati. Proporzioni di un prototipo vero (interasse 1,42 m, ruote da 17), ingrandite una volta e mezza come tutto il gioco.
# Le livree non stanno qui: la quarta immagine («livrea») dice la zona di ogni punto (1-9) e il gioco ci mette i colori della squadra (src/contenuti/squadre.json).
#   python modelli/moto.py -- lato=2048 fili=4 livrea=1        (prova=cartella foto=davanti,fianco: solo le foto)
# Posti fissi, li usa anche src/game/ricca/moto.js: assi delle ruote, perno dello sterzo, perno del forcellone, anche, pedane, manopole.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'classico.py')).read(); exec(src[:src.index('# ------------------------------------------------------------------ carrozzeria')].replace('1 / 0.0175', '1 / 0.0105'))  # il carbonio ha una trama più fitta
A = 'moto'; FRONT, REAR, RF, RR, PIVOT, HEAD_ = (0.45, 1.07), (0.48, -1.06), 0.45, 0.48, (0.63, -0.2), (1.38, 0.63)   # (alto, avanti); raggi; perni
NOMI = ['', 'cupolino', 'fianchi', 'serbatoio', 'codone', 'puntale', 'filetti', 'struttura', 'cerchi', 'tuta']
def zona(n, rough=0.2, metal_=0.25):
    m = mat('z_' + NOMI[n], '#ffffff', rough, paint=1.0); N, L, _ = nodes(m); wire(m, blend_(N, L, '#ffffff', '#f1f1f1', noise_(N, L, 8)), 1.0, rough, metal_); ZONES[m.name] = n; return m
Z = [None] + [zona(n) for n in range(1, 9)] + [zona(9, 0.62, 0.0)]
PELLE = [None] * 10
for n in (1, 2, 6, 7): m = mat('pelle_%d' % n, '#ffffff', 0.55, paint=1.0, grain=0.5, grain_scale=70); ZONES[m.name] = n; PELLE[n] = m
PELLE[9] = mat('pelle_9', '#ffffff', 0.55, paint=1.0, grain=0.5, grain_scale=70); ZONES['pelle_9'] = 9
FUME = mat('fume', '#10151c', 0.05, 0.1); ORO = metal('oro_forcella', '#d9a441', '#b98327', 0.24, 60, 0.05); CATENA = metal('catena_m', '#c7a355', '#8b7238', 0.36, 200, 0.3); RAD = mat('radiatore', '#1a1c20', 0.6, 0.6, grain=1.0, grain_scale=190); CARBDISC = metal('disco_c', '#3b3d42', '#26282c', 0.42, 150); SOLE = mat('suola', '#131417', 0.85, grain=0.6, grain_scale=60); SLIDER = metal('saponetta', '#d8dce2', '#a9aeb8', 0.5, 90, 0.3); REAR_L = mat('luce_dietro', '#ff2a1e', 0.2)
def destra(o, x0=0.0):
    """Specchia un pezzo di meccanica. Guardando avanti (+z) la destra è -x: catena a sinistra, scarico, frizione e vaschetta del freno a destra, come sulle vere."""
    o.data.transform(Matrix.Translation(G(2 * x0, 0, 0)) @ Matrix.Diagonal((-1, 1, 1, 1))); o.data.flip_normals(); o.data.update(); return o
GR = 0.0075 if not OPT.get('grezzo') else 0.017
M_ = lambda N, L: (lambda op, a, b=0.0: math_(N, L, op, a, b))
def pick(M, a, t, b): return M('ADD', M('MULTIPLY', a, M('SUBTRACT', 1.0, t)), M('MULTIPLY', t, b))
def zoned(name, fn, rough=0.18, paint=1.0):
    """Una pelle con la zona calcolata dalla posizione: così le strisce passano da un pezzo all'altro senza scalini."""
    m = mat(name, '#ffffff', rough, paint=1.0); N, L, _ = nodes(m); x, y, z = where(N, L); M = M_(N, L); wire(m, blend_(N, L, '#ffffff', '#f2f2f2', noise_(N, L, 8)), paint, rough, 0.25 if paint > 0.5 else 0.0); ZONES[name] = M('DIVIDE', fn(M, M('ABSOLUTE', x), y, z), 10.0); return m
def stripe(M, v, c, w): return M('LESS_THAN', M('ABSOLUTE', M('SUBTRACT', v, c)), w)

def cling(o, f, lift=0.004):
    """Fa aderire una scritta alla superficie scolpita `f`, lungo x: qui i pezzi sono stretti, si cerca da 2 a 45 centimetri."""
    wrapx(o, 0.012); co = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); s = np.sign(co[:, 0].mean()); y_, z_ = co[:, 2].astype(np.float32), -co[:, 1].astype(np.float32); off = co[:, 0] - co[:, 0].mean(); xs = np.linspace(0.45, 0.02, 220, dtype=np.float32); out = np.full(len(co), 0.02, np.float32); found = np.zeros(len(co), bool)
    for x_ in xs: hit = ~found & (f([np.full(len(co), x_ * s, np.float32), y_, z_]) < 0); out[hit] = x_; found |= hit
    co[:, 0] = s * out + s * lift + off; o.data.vertices.foreach_set('co', co.ravel()); o.data.update(); return o
# ------------------------------------------------------------------ carena: cupolino, fianchi, puntale. Una pelle sola, vuota dentro
NOSE = smooth([(1.38, 0, 0.055, 1.2, 1.28), (1.3, 0, 0.13, 1.12, 1.38), (1.15, 0, 0.205, 1.04, 1.5), (0.95, 0, 0.262, 0.98, 1.58), (0.7, 0, 0.3, 0.94, 1.56), (0.45, 0, 0.3, 0.92, 1.42), (0.22, 0, 0.275, 0.9, 1.3)])
SIDE = smooth([(0.98, 0, 0.2, 0.86, 1.2), (0.78, 0, 0.262, 0.62, 1.25), (0.56, 0, 0.292, 0.36, 1.26), (0.3, 0, 0.302, 0.235, 1.24), (0.0, 0, 0.292, 0.2, 1.16), (-0.28, 0, 0.262, 0.205, 0.98), (-0.52, 0, 0.21, 0.225, 0.72), (-0.74, 0, 0.15, 0.27, 0.5)])
def inset(k, w, h): return [(z, c, max(0.02, a - w), b + h, t - h) for z, c, a, b, t in k]
def skin(p):
    q = [np.abs(p[0]), p[1], p[2]]; d = join(loft(p, NOSE, 2.5), loft(p, SIDE, 2.9), 0.1)
    d = join(d, horn(q, (0.235, 1.33, 0.86), (0.3, 1.18, 0.3), 0.055, 0.05), 0.06)                                                                   # spalla che copre le mani dal vento
    inside = np.minimum(loft([p[0], p[1], p[2] + 0.07], inset(NOSE, 0.04, 0.05), 2.5), loft([p[0], p[1], np.minimum(p[2], 0.7)], inset(SIDE, 0.036, 0.045), 2.9)); d = cut(d, inside, 0.008)
    arch = np.sqrt((p[1] - FRONT[0]) ** 2 + (p[2] - FRONT[1]) ** 2) - 0.545; d = np.maximum(d, -arch); d = np.minimum(d, np.maximum(np.maximum(np.abs(arch - 0.008) - 0.009, np.minimum(loft(p, NOSE, 2.5), loft(p, SIDE, 2.9)) - 0.006), 0.05 - np.maximum(np.abs(p[0]) - 0.0, 0) * 0.42))                                                               # posto della ruota davanti, col bordo ripiegato
    d = cut(d, slab(p, (0, 1.235, 1.36), (0.075, 0.042, 0.14), 0.03), 0.016)                                                                       # presa d'aria centrale
    d = cut(d, slab(p, (0, 1.72, 0.3), (0.2, 0.36, 0.46), 0.08), 0.02)                                                                             # dietro al plexiglas è aperto
    d = cut(d, slab(p, (0, 1.12, 0.12), (0.205, 0.4, 0.42), 0.05), 0.02)                                                                           # posto del serbatoio
    v = turn(q, (0.3, 0.86, -0.16), 'x', 0.5); d = cut(d, slab(v, (0, 0, 0), (0.12, 0.13, 0.2), 0.05), 0.02)                                        # finestra sul telaio
    for i in range(3): v = turn(q, (0.3, 0.62 - 0.075 * i, 0.3 - 0.05 * i), 'x', 0.62); d = cut(d, slab(v, (0, 0, 0), (0.1, 0.019, 0.13 - 0.012 * i), 0.016), 0.009)   # branchie
    d = cut(d, slab(turn(q, (0.27, 1.05, 0.66), 'x', 0.95), (0, 0, 0), (0.08, 0.022, 0.12), 0.016), 0.01)
    s1 = p[1] - (0.98 + 0.12 * (p[2] - 0.3)); s2 = p[1] - (0.5 - 0.1 * (p[2] - 0.0)); d = np.where(p[2] < 0.9, seam(seam(d, s1, 0.006, 0.0045), s2, 0.006, 0.0045), d); return d
def carena_z(M, ax, y, z):
    lo = M('LESS_THAN', y, M('SUBTRACT', 0.5, M('MULTIPLY', z, 0.1))); hi = M('GREATER_THAN', y, M('ADD', 0.944, M('MULTIPLY', z, 0.12))); v = M('SUBTRACT', y, M('MULTIPLY', z, 0.46)); s = stripe(M, v, 0.5, 0.03); s2 = stripe(M, v, 0.425, 0.011); c = M('MULTIPLY', stripe(M, ax, 0.0, 0.045), M('GREATER_THAN', y, 1.3))
    return pick(M, pick(M, pick(M, pick(M, pick(M, 2.0, hi, 1.0), lo, 5.0), s, 6.0), s2, 6.0), c, 6.0)
CARENA = zoned('carena', carena_z)
hs = give(sculpt('carena_alta', skin, (-0.38, 0.17, -0.8), (0.38, 1.66, 1.42), GR), CARENA); ls = light(hs, 'carena_', 6400 if not OPT.get('grezzo') else 6000); fine = []
for s in (1, -1):
    for z_, y_ in ((0.62, 1.045), (0.36, 1.012), (0.5, 0.425), (0.14, 0.455), (-0.2, 0.49), (-0.5, 0.5)):
        hit = [x_ for x_ in np.linspace(0.36, 0.1, 131) if skin([np.array([x_ * s], np.float32), np.array([y_], np.float32), np.array([z_], np.float32)])[0] < 0]
        if hit: fine += bolt((hit[0] * s, y_, z_), (0, 0, PI / 2), 0.013)
    fine += [cling(stand(words(INK, 'FORMULA FOLLE', 0.088, 0.006), (0.29 * s, 0.345, 0.1), (0, 0, -s), (0, 1, 0)), skin, 0.007), cling(stand(words(Z[6], 'FF', 0.17, 0.006), (0.28 * s, 1.17, 0.52), (0, 0.1, -s), (0, 1, 0)), skin, 0.007)]
fine += [box(DEEP, (0, 1.235, 1.24), (0.14, 0.075, 0.02), 0.006), *[box(CARBON, (0, 1.235 + k * 0.024, 1.3), (0.15, 0.006, 0.05), 0.002) for k in (-1, 0, 1)]]
hs = merge('carena_alta', [hs, *fine], 35); job(ls, hs, A, ('telaio_', 'serbatoio', 'ali_'))

# plexiglas fumé, col bordo e le viti
GL = smooth([(1.17, 0, 0.12, 1.4, 1.505), (1.05, 0, 0.19, 1.42, 1.6), (0.88, 0, 0.228, 1.44, 1.7), (0.7, 0, 0.238, 1.46, 1.765), (0.56, 0, 0.232, 1.48, 1.79)])
glass = lambda p: np.maximum(cut(loft(p, GL, 2.2), loft([p[0], p[1] + 0.012, p[2] + 0.03], inset(GL, 0.012, 0.0), 2.2), 0.004), np.maximum(1.49 - p[1], (0.5 + 0.78 * np.maximum(p[1] - 1.5, 0) ** 1.05 - 0.5 * np.abs(p[0]) * (p[1] - 1.5) * 4) - p[2]))
hg = give(sculpt('plexi_alto', glass, (-0.27, 1.38, 0.5), (0.27, 1.82, 1.22), 0.006 if not OPT.get('grezzo') else 0.012), FUME); lg = light(hg, 'plexi', 900); fine = [*bolt((0.17, 1.5, 1.06), (0.5, 0, -0.6), 0.011), *bolt((-0.17, 1.5, 1.06), (0.5, 0, 0.6), 0.011), *bolt((0.226, 1.5, 0.78), (0, 0, -PI / 2), 0.011), *bolt((-0.226, 1.5, 0.78), (0, 0, PI / 2), 0.011)]; hg = merge('plexi_alto', [hg, *fine], 35); job(lg, hg, A, ('carena_',))

# ------------------------------------------------------------------ ali e alette
def blade(m, a, b, ca, cb, thick=0.013, tilt=0.12, n=7):
    """Ala da `a` a `b` (bordo d'attacco), corda `ca`..`cb`."""
    v, f = [], []; k = 6; prof = [(i / k, 0.5 * math.sin(PI * (i / k) ** 0.6)) for i in range(k + 1)] + [(i / k, -0.32 * math.sin(PI * (i / k) ** 0.6)) for i in range(k - 1, 0, -1)]
    for i in range(n + 1):
        t = i / n; c = ca + (cb - ca) * t; o = [a[j] + (b[j] - a[j]) * t for j in range(3)]
        for u, h in prof: v.append((o[0], o[1] - u * c * math.sin(tilt) + h * thick * 2, o[2] - u * c * math.cos(tilt)))
    c_ = len(prof)
    for i in range(n): f += [(i * c_ + j, i * c_ + (j + 1) % c_, (i + 1) * c_ + (j + 1) % c_, (i + 1) * c_ + j) for j in range(c_)]
    f += [tuple(range(c_)), tuple(n * c_ + j for j in range(c_))[::-1]]; o = shape('lama', v, f, m); b_ = bmesh.new(); b_.from_mesh(o.data); bmesh.ops.recalc_face_normals(b_, faces=b_.faces); b_.to_mesh(o.data); b_.free(); return o
WING = []
for s in (1, -1):
    WING += [blade(Z[5], (0.2 * s, 1.345, 1.2), (0.43 * s, 1.27, 1.06), 0.27, 0.2), blade(CARBON, (0.235 * s, 1.16, 1.14), (0.43 * s, 1.1, 1.02), 0.24, 0.19), blade(Z[5], (0.427 * s, 1.262, 1.07), (0.434 * s, 1.09, 1.05), 0.215, 0.2, 0.01, 0.1), box(Z[6], (0.442 * s, 1.19, 0.97), (0.004, 0.028, 0.15), 0.001, (0.1, 0, 0))]
    WING += [blade(CARBON, (0.292 * s, 0.6, 0.55), (0.372 * s, 0.57, 0.46), 0.34, 0.24, 0.012, 0.06), blade(CARBON, (0.37 * s, 0.575, 0.465), (0.372 * s, 0.49, 0.45), 0.25, 0.22, 0.008, 0.06)]            # ali basse, quelle dell'effetto suolo
    WING += [blade(Z[4], (0.055 * s, 1.5, -1.16), (0.235 * s, 1.61, -1.3), 0.2, 0.13, 0.011, -0.1), blade(CARBON, (0.12 * s, 1.36, -1.2), (0.25 * s, 1.4, -1.32), 0.17, 0.11, 0.01, -0.05)]             # alette sul codone
wings = job(merge('ali_', WING, 40), None, A, ('carena_', 'codone'))

# ------------------------------------------------------------------ serbatoio, sella, codone
TANK = smooth([(0.52, 0, 0.12, 1.2, 1.36), (0.38, 0, 0.19, 1.14, 1.475), (0.18, 0, 0.226, 1.08, 1.53), (-0.05, 0, 0.222, 1.06, 1.515), (-0.25, 0, 0.17, 1.08, 1.4), (-0.42, 0, 0.115, 1.1, 1.26)])
def tank(p):
    q = [np.abs(p[0]), p[1], p[2]]; d = loft(p, TANK, 2.6); d = cut(d, ell(q, (0.36, 1.2, -0.2), (0.2, 0.22, 0.3)), 0.05); d = join(d, horn(q, (0.14, 1.47, 0.3), (0.165, 1.5, 0.02), 0.045, 0.04), 0.05); d = cut(d, ell(p, (0, 1.63, 0.0), (0.12, 0.13, 0.34)), 0.06)
    d = seam(d, np.sqrt(p[0] ** 2 + (p[2] - 0.32) ** 2) - 0.075, 0.006, 0.005); return seam(d, p[1] - 1.17, 0.006, 0.0045)
def tank_z(M, ax, y, z): c = stripe(M, ax, 0.0, 0.045); s = stripe(M, M('SUBTRACT', y, M('MULTIPLY', z, 0.46)), 1.26, 0.022); return pick(M, pick(M, 3.0, s, 6.0), c, 6.0)
ht_ = give(sculpt('serbatoio_alto', tank, (-0.3, 1.02, -0.46), (0.3, 1.6, 0.56), GR), zoned('serbatoio_', tank_z)); lt = light(ht_, 'serbatoio', 2300); fine = [tube(ALU, (0, 1.505, 0.32), 0.058, 0.03, (-0.12, 0, 0), 24, 0.006), ring(BLUEH, (0, 1.52, 0.318), 0.045, 0.006, (-0.12, 0, 0), 24, 6), *[bolt((0.05 * math.cos(a), 1.512, 0.32 + 0.05 * math.sin(a)), (0, 0, 0), 0.007)[0] for a in np.arange(6) * PI / 3]]
for s in (1, -1): fine += [cling(stand(words(INK, 'FOLLE', 0.09, 0.006), (0.21 * s, 1.345, 0.2), (0, 0.1, -s), (0, 1, 0)), lambda p: tank(p), 0.007)]
ht_ = merge('serbatoio_alto', [ht_, *fine], 35); job(lt, ht_, A, ('carena_', 'telaio_'))
TAIL = smooth([(-0.34, 0, 0.11, 1.12, 1.2), (-0.5, 0, 0.165, 1.13, 1.225), (-0.72, 0, 0.172, 1.17, 1.265), (-0.9, 0, 0.16, 1.22, 1.33), (-1.02, 0, 0.15, 1.27, 1.5), (-1.18, 0, 0.125, 1.33, 1.55), (-1.34, 0, 0.085, 1.4, 1.53), (-1.46, 0, 0.04, 1.45, 1.5)])
def tail(p):
    q = [np.abs(p[0]), p[1], p[2]]; d = loft(p, TAIL, 2.7); d = cut(d, slab(q, (0.17, 1.36, -1.16), (0.05, 0.022, 0.12), 0.015), 0.01); d = cut(d, slab(p, (0, 1.3, -1.36), (0.05, 0.05, 0.16), 0.03), 0.015); return seam(d, p[2] + 0.98 + 0.5 * (p[1] - 1.35), 0.006, 0.0045)
def tail_z(M, ax, y, z): c = stripe(M, ax, 0.0, 0.04); s = stripe(M, M('SUBTRACT', y, M('MULTIPLY', z, -0.3)), 1.67, 0.018); return pick(M, pick(M, 4.0, s, 6.0), M('MULTIPLY', c, M('LESS_THAN', z, -0.95)), 6.0)
hc = give(sculpt('codone_alto', tail, (-0.22, 1.08, -1.5), (0.22, 1.6, -0.3), GR), zoned('codone_', tail_z)); lc = light(hc, 'codone', 2100); fine = [box(FOAM, (0, 1.235, -0.62), (0.27, 0.035, 0.42), 0.016, (0.12, 0, 0), 3), box(ALCAN, (0, 1.42, -0.965), (0.22, 0.13, 0.03), 0.014, (0.35, 0, 0), 3), box(REAR_L, (0, 1.475, -1.455), (0.05, 0.028, 0.02), 0.006, (0, 0, 0)), *[box(STITCH, (0, 1.2555, -0.62 + k * 0.1), (0.25, 0.003, 0.005), 0.001, (0.12, 0, 0)) for k in (-1, 0, 1)]]
for s in (1, -1): fine += [cling(stand(words(INK, 'FF', 0.085, 0.006), (0.14 * s, 1.435, -1.08), (0, -0.3 * -s * s, -s), (0, 1, 0)), tail, 0.007)]
hc = merge('codone_alto', [hc, *fine], 35); job(lc, hc, A, ('ali_', 'telaio_'))

# ------------------------------------------------------------------ telaio, motore, radiatore, pedane, scarichi
R = []
for s in (1, -1):
    R += [pipe(ALU, [(0.07 * s, 1.3, 0.6), (0.15 * s, 1.2, 0.45), (0.195 * s, 1.06, 0.15), (0.2 * s, 0.9, -0.1), (0.17 * s, 0.68, -0.22), (0.155 * s, 0.5, -0.24)], 0.05, 6, 3), box(ALU, (0.185 * s, 0.98, 0.02), (0.035, 0.12, 0.44), 0.014, (0.5, 0, 0), 3), *[box(CAST, (0.204 * s, 1.03 - 0.075 * i, 0.12 - 0.12 * i), (0.012, 0.06, 0.05), 0.008, (0.5, 0, 0)) for i in range(3)]]    # travi scavate
    R += [*bolt((0.215 * s, 0.63, -0.2), (0, 0, PI / 2), 0.034), *bolt((0.225 * s, 0.84, -0.1), (0, 0, PI / 2), 0.018), along(FRAME, (0.1 * s, 1.12, -0.34), (0.08 * s, 1.36, -1.0), 0.019, 10), along(FRAME, (0.13 * s, 0.86, -0.22), (0.09 * s, 1.28, -0.86), 0.016, 10)]                                                       # telaietto
    # pedane: piastra traforata, paratacchi, leva, perno zigrinato
    R += [box(CARBON, (0.2 * s, 0.73, -0.44), (0.016, 0.2, 0.17), 0.012, (0.25, 0, 0), 3), tube(ALU, (0.285 * s, 0.66, -0.5), 0.021, 0.15, X90, 12, 0.004), *[ring(FRAME, ((0.24 + 0.025 * i) * s, 0.66, -0.5), 0.022, 0.0028, X90, 12, 4) for i in range(5)], box(CARBON, (0.215 * s, 0.77, -0.58), (0.01, 0.13, 0.1), 0.02, (0.2, 0, 0), 3), along(ALU, (0.225 * s, 0.655, -0.42), (0.235 * s, 0.645, -0.22), 0.011, 8), tube(ALU, (0.265 * s, 0.645, -0.215), 0.013, 0.07, X90, 10, 0.003), *bolt((0.212 * s, 0.8, -0.4), (0, 0, PI / 2), 0.012), *bolt((0.212 * s, 0.68, -0.4), (0, 0, PI / 2), 0.012)]
# motore: carter, testate a V, coperchi, frizione a secco
R += [box(CAST, (0, 0.55, 0.02), (0.36, 0.34, 0.46), 0.05, (0.1, 0, 0), 3), box(CAST, (0, 0.84, 0.22), (0.3, 0.26, 0.22), 0.04, (0.5, 0, 0), 3), box(BLACKP, (0, 0.96, 0.3), (0.31, 0.08, 0.24), 0.02, (0.5, 0, 0), 3), box(CAST, (0, 0.62, 0.36), (0.28, 0.2, 0.24), 0.04, (-0.5, 0, 0), 3), box(CAST, (0, 0.33, 0.0), (0.24, 0.14, 0.4), 0.04, seg=3)]
R += [*[box(CAST, (0, 0.76 + 0.026 * i, 0.2 + 0.013 * i), (0.32, 0.007, 0.24), 0.002, (0.5, 0, 0)) for i in range(5)], tube(CAST, (0.195, 0.56, -0.04), 0.125, 0.06, X90, 28, 0.014), tube(DEEP, (0.227, 0.56, -0.04), 0.092, 0.006, X90, 26, 0), *[tube(ORO, (0.23, 0.56 + 0.058 * math.cos(a), -0.04 + 0.058 * math.sin(a)), 0.013, 0.012, X90, 10, 0.003) for a in np.arange(6) * PI / 3], ring(ORO, (0.228, 0.56, -0.04), 0.082, 0.006, X90, 28, 6), tube(CAST, (-0.195, 0.52, 0.02), 0.115, 0.05, X90, 26, 0.014), *[bolt((-0.222, 0.52 + 0.095 * math.cos(a), 0.02 + 0.095 * math.sin(a)), (0, 0, PI / 2), 0.009)[0] for a in np.arange(7) * PI / 3.5], destra(stand(words(ALU, 'FF', 0.075, 0.01), (-0.222, 0.52, 0.02), (0, 0, 1), (0, 1, 0)), -0.222), tube(REDH, (-0.18, 0.7, -0.12), 0.024, 0.05, X90, 14, 0.005)]
R += [box(RAD, (0, 0.72, 0.565), (0.42, 0.42, 0.045), 0.012, (0.28, 0, 0)), box(ALU, (0, 0.93, 0.5), (0.44, 0.03, 0.06), 0.01, (0.28, 0, 0)), box(ALU, (0, 0.51, 0.63), (0.44, 0.03, 0.06), 0.01, (0.28, 0, 0)), *[box(ALU, (0, 0.55 + 0.05 * i, 0.64 - 0.0144 * i), (0.4, 0.005, 0.004), 0.0, (0.28, 0, 0), 1) for i in range(8)], box(RAD, (0, 0.36, 0.5), (0.3, 0.13, 0.04), 0.01, (0.1, 0, 0)), pipe(BLACKP, [(0.2, 0.93, 0.49), (0.22, 0.86, 0.38), (0.16, 0.78, 0.3)], 0.022, 5, 3), pipe(BLACKP, [(-0.2, 0.5, 0.62), (-0.23, 0.46, 0.5), (-0.17, 0.44, 0.3)], 0.022, 5, 3)]
# scarichi: due collettori che girano sotto e un silenziatore basso a destra; il terzo e il quarto escono dal codone
R += [pipe(TITAN, [(0.08, 0.62, 0.47), (0.1, 0.42, 0.52), (0.11, 0.27, 0.34), (0.13, 0.25, 0.0), (0.18, 0.3, -0.28), (0.225, 0.42, -0.46)], 0.034, 7, 4), pipe(TITAN, [(-0.08, 0.62, 0.47), (-0.1, 0.42, 0.52), (-0.08, 0.27, 0.32), (0.02, 0.25, 0.02), (0.14, 0.29, -0.26), (0.2, 0.4, -0.44)], 0.034, 7, 4), along(TITAN, (0.222, 0.41, -0.44), (0.29, 0.61, -0.98), 0.062, 24, 0.07), ring(GUN, (0.225, 0.42, -0.465), 0.063, 0.008, (PI / 2 + 0.35, 0, 0), 24, 6), along(GUN, (0.29, 0.61, -0.98), (0.294, 0.622, -1.012), 0.071, 24, 0.056), along(DEEP, (0.2935, 0.62, -1.008), (0.2945, 0.6235, -1.016), 0.047, 20), box(CARBON, (0.296, 0.545, -0.72), (0.012, 0.11, 0.34), 0.02, (-0.35, -0.12, 0), 3), box(CARBON, (0.24, 0.66, -0.74), (0.012, 0.2, 0.05), 0.006, (0.3, 0, 0.18))]
for s in (1, -1): R += [along(TITAN, (0.05 * s, 1.27, -0.98), (0.052 * s, 1.36, -1.4), 0.036, 20, 0.04), ring(GUN, (0.052 * s, 1.36, -1.402), 0.038, 0.005, (PI / 2 + 0.2, 0, 0), 20, 6), along(DEEP, (0.052 * s, 1.3595, -1.398), (0.052 * s, 1.361, -1.405), 0.032, 18)]
# cruscotto, cavi, sensori, ammortizzatore, serbatoio dell'olio
R += [box(BLACKP, (0, 1.47, 0.79), (0.24, 0.14, 0.03), 0.014, (-0.9, 0, 0), 3), box(mat('schermo', '#0c1a24', 0.06), (0, 1.476, 0.777), (0.2, 0.105, 0.008), 0.004, (-0.9, 0, 0)), *[box(mat('led_%d' % i, h, 0.2), (-0.075 + 0.025 * i, 1.523, 0.742), (0.014, 0.006, 0.008), 0.002, (-0.9, 0, 0)) for i, h in enumerate(('#33e06a', '#33e06a', '#ffd21f', '#ffd21f', '#ff3b30', '#ff3b30', '#3f8bff'))], along(ORO, (0, 0.62, -0.42), (0.02, 0.92, -0.3), 0.032, 16), spring(YEL, (0, 0.62, -0.42), (0.02, 0.92, -0.3), 0.05, 0.011, 7), tube(BLUEH, (0.13, 1.0, -0.36), 0.026, 0.09, (0.3, 0, 0), 14, 0.006), pipe(BRAID, [(-0.17, 1.1, 0.42), (-0.21, 0.95, 0.3), (-0.2, 0.8, 0.1)], 0.009, 5, 2), pipe(REDH, [(0.12, 1.1, 0.4), (0.17, 1.0, 0.32), (0.16, 0.9, 0.24)], 0.007, 5, 2)]
frame_ = job(destra(merge('telaio_', R)), None, A, ('carena_', 'serbatoio', 'codone'))

# ------------------------------------------------------------------ avantreno (gira con lo sterzo): canne, piastre, semimanubri, parafango, pinze
def on(t, x=0.0, off=0.0):  # punto sull'asse della forcella: t=0 perno ruota, t=1 piastra alta
    a, b = np.array([x, FRONT[0], FRONT[1] - 0.03]), np.array([x, HEAD_[0] + 0.06, HEAD_[1] - 0.02]); d = b - a; n = np.array([0, d[2], -d[1]]) / np.hypot(d[1], d[2]); return tuple(a + d * t - n * off)
F = []
for s in (1, -1):
    x_ = 0.155 * s; F += [along(CHROME, on(0.02, x_), on(0.34, x_), 0.029, 18), along(ORO, on(0.3, x_), on(1.02, x_), 0.041, 22), along(ALU, on(0.27, x_), on(0.315, x_), 0.045, 22), along(BLUEH, on(1.02, x_), on(1.045, x_), 0.03, 6), along(REDH, on(1.04, x_), on(1.052, x_), 0.014, 10), box(ALU, on(0.02, x_), (0.05, 0.1, 0.09), 0.018, (-0.42, 0, 0), 3)]
    F += [box(CARBON, (0.2 * s, 0.5, 0.98), (0.012, 0.2, 0.13), 0.02, (-0.3, 0, 0), 3), box(RED, (0.135 * s, 0.56, 0.86), (0.07, 0.17, 0.1), 0.024, (-0.55, 0, 0), 3), *[bolt((0.172 * s, 0.56 + d * 0.8, 0.86 + d * 0.5), (0, 0, PI / 2), 0.014)[0] for d in (-0.06, 0, 0.06)], pipe(BRAID, [(0.15 * s, 0.66, 0.85), (0.19 * s, 0.85, 0.83), (0.19 * s, 1.1, 0.74), (0.1 * s, 1.3, 0.68)], 0.007, 5, 2)]
    # semimanubrio, manopola, leva e paraleva
    g0, g1 = np.array(on(0.86, x_)), np.array([0.47 * s, 1.26, 0.6]); m_ = lambda t: tuple(g0 + (g1 - g0) * t); F += [along(ALU, m_(0.0), m_(0.34), 0.02, 14), ring(ALU, m_(0.02), 0.045, 0.014, (-0.42, 0, 0), 20, 6), along(SEAT, m_(0.42), m_(0.98), 0.027, 16), *[ring(SEAT, m_(0.46 + 0.075 * i), 0.0275, 0.0035, (0, 0.23 * s, PI / 2 + 0.14 * s), 14, 4) for i in range(7)], along(POLISH, m_(0.98), m_(1.03), 0.03, 14), box(BLACKP, m_(0.38), (0.05, 0.055, 0.05), 0.012, seg=3), pipe(ALU, [tuple(g0 + (g1 - g0) * 0.4 + [0, 0, 0.05]), tuple(g0 + (g1 - g0) * 0.6 + [0, 0.004, 0.085]), tuple(g0 + (g1 - g0) * 0.98 + [0, 0, 0.075])], 0.009, 6, 3), pipe(CARBON, [m_(1.02), tuple(g1 + [0.012 * s, 0, 0.09]), tuple(g1 + [-0.05 * s, 0, 0.13])], 0.012, 6, 3)]
F += [box(ALU, on(0.95), (0.4, 0.035, 0.11), 0.014, (-0.42, 0, 0), 3), box(CAST, on(0.68), (0.4, 0.05, 0.13), 0.016, (-0.42, 0, 0), 3), tube(POLISH, on(0.99), 0.032, 0.03, (-0.42, 0, 0), 6, 0.005), tube(BLACKP, (0.25, 1.41, 0.7), 0.03, 0.07, (0, 0, 0), 16, 0.008), tube(REDH, (0.25, 1.45, 0.7), 0.031, 0.014, (0, 0, 0), 16, 0.004), along(ALU, (-0.13, 1.27, 0.7), (0.13, 1.27, 0.7), 0.018, 14), along(CHROME, on(0.0, -0.2), on(0.0, 0.2), 0.02, 16)]
def mud(p): q = np.sqrt((p[1] - FRONT[0]) ** 2 + (p[2] - FRONT[1]) ** 2); a = np.arctan2(p[2] - FRONT[1], p[1] - FRONT[0]); w = 0.115 - 0.028 * step(0.2, 1.15, a) - 0.02 * step(-0.6, -1.5, a); r = np.maximum(np.abs(q - 0.5 + 0.35 * p[0] ** 2 / 0.1) - 0.0085, np.abs(p[0]) - w); e = np.maximum(np.maximum(a - 1.12, -1.5 - a), r); f = np.maximum(slab([np.abs(p[0]), p[1], p[2]], (0.122, 0.62, 0.98), (0.011, 0.2, 0.12), 0.01), 0.36 - q); return join(e, np.maximum(f, q - 0.56), 0.02)
hp = give(sculpt('parafango_alto', mud, (-0.16, 0.4, 0.5), (0.16, 1.0, 1.6), 0.0065 if not OPT.get('grezzo') else 0.012), Z[1]); lp = light(hp, 'parafango', 900); fine = [box(Z[6], (0, 0.951, 1.09), (0.03, 0.004, 0.34), 0.001, (0.05, 0, 0))]; hp = merge('parafango_alto', [hp, *fine], 35); job(lp, hp, A)
fork = job(destra(merge('forcella_', F)), None, A, ('parafango',))

# ------------------------------------------------------------------ forcellone, catena, corona, pinza e parafango dietro
W_ = []
for s in (1, -1): W_ += [pipe(CARBON, [(0.16 * s, 0.63, -0.2), (0.185 * s, 0.665, -0.45), (0.19 * s, 0.6, -0.78), (0.178 * s, 0.5, -1.02), (0.172 * s, 0.48, -1.12)], 0.052, 7, 3), box(CARBON, (0.187 * s, 0.61, -0.68), (0.03, 0.1, 0.42), 0.014, (0.2, 0, 0), 3), box(ALU, (0.185 * s, 0.48, -1.09), (0.04, 0.09, 0.2), 0.016, seg=3), tube(POLISH, (0.212 * s, 0.48, -1.06), 0.034, 0.025, X90, 6, 0.005), *[bolt((0.207 * s, 0.48, -1.0 - 0.17 * i), (0, 0, PI / 2), 0.01)[0] for i in range(2)]]
W_ += [box(CARBON, (0, 0.655, -0.4), (0.34, 0.07, 0.12), 0.03, (0.05, 0, 0), 3), box(CARBON, (-0.17, 0.72, -0.42), (0.02, 0.1, 0.22), 0.01), along(CHROME, (-0.24, 0.48, -1.06), (0.24, 0.48, -1.06), 0.021, 16)]
c0, c1, r0, r1 = (0.6, -0.12), (REAR[0], REAR[1]), 0.062, 0.165; dz, dy = c1[1] - c0[1], c1[0] - c0[0]; D_ = math.hypot(dz, dy); th = math.atan2(dy, dz); ph = math.acos((r0 - r1) / D_); links = []
def pt(c, r, a): return (-0.215, c[0] + r * math.sin(a), c[1] + r * math.cos(a))
for sg in (1, -1): a = pt(c0, r0, th + sg * ph); b = pt(c1, r1, th + sg * ph); n_ = 21; links += [(tuple(np.array(a) + (np.array(b) - np.array(a)) * i / n_), math.atan2(b[1] - a[1], b[2] - a[2])) for i in range(n_ + 1)]
arc = 2 * (PI - ph); links += [(pt(c1, r1, th + ph - PI + 0 + k), k) for k in ()]; a0 = th - ph; n_ = 15
for i in range(1, n_): a = th - ph + (2 * ph) * i / n_ if False else th + (ph - 2 * ph * i / n_) * 1.0; links.append((pt(c1, r1, a), a - PI / 2 if False else -a))
for q_, a in links: W_.append(box(CATENA, q_, (0.024, 0.024, 0.036), 0.007, (-a, 0, 0) if abs(a) < 9 else (0, 0, 0)))
W_ += [box(CARBON, (-0.225, 0.745, -0.58), (0.03, 0.012, 0.6), 0.004, (-0.12, 0, 0)), box(RED, (0.13, 0.36, -1.0), (0.05, 0.09, 0.12), 0.018, (0.4, 0, 0), 3), blade(CARBON, (-0.13, 0.3, -0.62), (0.13, 0.3, -0.62), 0.24, 0.24, 0.012, 0.18, 6), box(CARBON, (0.13, 0.4, -0.66), (0.012, 0.22, 0.06), 0.005), box(CARBON, (-0.13, 0.4, -0.66), (0.012, 0.22, 0.06), 0.005)]
def hug(p): q = np.sqrt((p[1] - REAR[0]) ** 2 + (p[2] - REAR[1]) ** 2); a = np.arctan2(p[2] - REAR[1], p[1] - REAR[0]); return np.maximum(np.maximum(np.abs(q - 0.535 + 0.6 * p[0] ** 2) - 0.0085, np.abs(p[0]) - 0.165 + 0.03 * np.abs(a - 0.6)), np.maximum(a - 1.32, -0.25 - a))
hh = give(sculpt('para_dietro_alto', hug, (-0.2, 0.5, -1.35), (0.2, 1.08, -0.4), 0.0075 if not OPT.get('grezzo') else 0.014), CARBON); lh = light(hh, 'para_dietro', 420); job(lh, hh, A)
swing = job(destra(merge('forcellone_', W_)), None, A, ('para_dietro',))

# ------------------------------------------------------------------ ruote: slick tonde, fascia di colore, cerchi a cinque razze, dischi in carbonio
def wheel(name, R_, wide, front):
    rim = R_ - 0.115; k = [(-1.0, 0.0), (-0.98, 0.02), (-0.9, 0.055), (-0.72, 0.085), (-0.45, 0.106), (0, 0.115), (0.45, 0.106), (0.72, 0.085), (0.9, 0.055), (0.98, 0.02), (1.0, 0.0)]; prof = [(rim + h, wide * u) for u, h in k]; prof = [(rim - 0.012, -wide * 0.86), *prof, (rim - 0.012, wide * 0.86)]
    lo = lathe(SLICK, prof, 40); lo.name = f'copertone_{name}'; K = np.linspace(0, len(prof) - 1, 90); c = np.array(prof); hi = [lathe(SLICK, [(float(np.interp(t, range(len(prof)), c[:, 0])), float(np.interp(t, range(len(prof)), c[:, 1]))) for t in K], 120)]
    global curve; curve = np.array([(0, 0), (0, 0), (rim + 0.012, 0), (rim + 0.07, 0)])
    def bent(m, text, size, r, turn_, s):
        o = wrapx(words(m, text, size, 0.005, 0.0, 1.1), 0.012); co = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); a = co[:, 0] / r * -s + turn_; q = r + co[:, 1]; side_ = c[:7]; x_ = np.interp(q, side_[:, 0], -side_[:, 1]) + 0.0016 + co[:, 2] * 0.6
        o.data.vertices.foreach_set('co', np.stack([x_ * s, -(q * np.sin(a)), q * np.cos(a)], 1).astype(np.float32).ravel()); o.data.update(); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
    for s in (1, -1): hi += [bent(YEL, 'FORMULA FOLLE', 0.04, rim + 0.04, t, s) for t in (0.0, PI)] + [ring(Z[6], (np.interp(rim + 0.069, c[:7, 0], -c[:7, 1]) * s, 0, 0), rim + 0.069, 0.004, X90, 90, 5)]
    hi = merge(f'copertone_{name}_alto', hi, 35); lo['gabbia'] = 0.012; job(lo, hi, A, (f'cerchio_{name}',)); w = wide * 0.86
    C_ = [lathe(Z[8], [(rim - 0.005, -w), (rim + 0.006, -w - 0.006), (rim + 0.004, -w + 0.012), (rim - 0.03, -w * 0.7), (rim - 0.036, 0), (rim - 0.03, w * 0.7), (rim + 0.004, w - 0.012), (rim + 0.006, w + 0.006), (rim - 0.005, w), (rim - 0.045, w * 0.7), (rim - 0.05, 0), (rim - 0.045, -w * 0.7)], 44), tube(GUN, (0, 0, 0), 0.05, 0.17, X90, 20, 0.008), tube(DEEP, (0, 0, 0), 0.02, 0.18, X90, 14, 0)]
    for i in range(5):
        a = i / 5 * 2 * PI
        for e in (-0.13, 0.13): b_ = a + e; C_.append(along(Z[8], (0.03 * (1 if e > 0 else -1), 0.045 * math.cos(a), 0.045 * math.sin(a)), (0.02 * (1 if e > 0 else -1), (rim - 0.034) * math.cos(b_), (rim - 0.034) * math.sin(b_)), 0.019, 8, 0.013))
    if front:
        for s in (1, -1):
            C_ += [lathe(CARBDISC, [(0.15, 0.108 * s), (0.248, 0.108 * s), (0.25, 0.1 * s), (0.248, 0.092 * s), (0.15, 0.092 * s)], 48), tube(ALU, (0.1 * s, 0, 0), 0.075, 0.02, X90, 24, 0.004), *[along(ALU, (0.1 * s, 0.07 * math.cos(a), 0.07 * math.sin(a)), (0.1 * s, 0.155 * math.cos(a + 0.18), 0.155 * math.sin(a + 0.18)), 0.012, 6) for a in np.arange(8) * PI / 4], *[tube(ORO, (0.1 * s, 0.157 * math.cos(a), 0.157 * math.sin(a)), 0.011, 0.03, X90, 8, 0.002) for a in np.arange(8) * PI / 4 + 0.18]]
    else:
        C_ += [lathe(DISC, [(0.075, 0.118), (0.13, 0.118), (0.132, 0.112), (0.13, 0.106), (0.075, 0.106)], 36), lathe(ORO, [(0.11, -0.208), (0.158, -0.208), (0.162, -0.2145), (0.158, -0.221), (0.11, -0.221)], 40), *[along(ORO, (-0.2145, 0.05 * math.cos(a), 0.05 * math.sin(a)), (-0.2145, 0.115 * math.cos(a), 0.115 * math.sin(a)), 0.011, 6) for a in np.arange(5) * 2 * PI / 5], *[box(ORO, (-0.2145, 0.165 * math.cos(a), 0.165 * math.sin(a)), (0.011, 0.018, 0.012), 0.003, (a, 0, 0)) for a in np.arange(38) * 2 * PI / 38], tube(GUN, (-0.15, 0, 0), 0.055, 0.13, X90, 18, 0.006)]
    r = job(merge(f'cerchio_{name}', C_) if front else destra(merge(f'cerchio_{name}', C_)), None, A, (f'copertone_{name}',)); return lo, hi, r
def lean_(o, k):
    """Meno triangoli ai pezzi di meccanica: quasi tutti stanno dietro alla carena."""
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = k; bpy.ops.object.modifier_apply(modifier='d'); return o
ta, ha, ra = wheel('davanti', RF, 0.092, True); tp, hq, rp = wheel('dietro', RR, 0.152, False)

# ------------------------------------------------------------------ il pilota: cinque pezzi, ognuno con lo snodo nell'origine. Tuta di pelle con gobba, protezioni, saponette, guanti e stivali
def cloth(name, f, lo, hi, m, tris, fine, grid=0.0085):
    h = give(sculpt(name + '_alto', f, lo, hi, grid if not OPT.get('grezzo') else 0.016), m); l = light(h, name, tris); h = merge(name + '_alto', [h, *fine], 35); job(l, h, A); return l, h
def folds(d, p, at, k=0.006, n=5): return d + sum(k * np.exp(-((p[1] - at - 0.022 * (i - n / 2)) / 0.007) ** 2) * (0.6 + 0.4 * np.sin(p[2] * 40 + i)) for i in range(n))
def bust(p):  # origine alle anche, collo in alto
    q = [np.abs(p[0]), p[1], p[2]]; d = join(ell(p, (0, 0.08, -0.01), (0.19, 0.17, 0.165)), horn(p, (0, 0.14, 0.0), (0, 0.5, 0.01), 0.165, 0.2, (1, 1, 1.25)), 0.09); d = join(d, ell(q, (0.12, 0.5, 0.0), (0.16, 0.13, 0.135)), 0.07); d = join(d, ell(p, (0, 0.54, -0.155), (0.105, 0.2, 0.1)), 0.05)
    d = join(d, horn(p, (0, 0.58, 0.0), (0, 0.69, 0.02), 0.09, 0.082), 0.04); d = cut(d, horn(p, (0, 0.66, 0.02), (0, 0.8, 0.03), 0.066, 0.075), 0.012); d = folds(d, p, 0.2, -0.004, 6); d = seam(d, p[0], 0.006, 0.004) if False else d; return np.where(p[2] < 0.02, seam(d, np.abs(p[0]) - 0.105 + 0.05 * (p[1] - 0.4), 0.005, 0.004), d)
def bust_z(M, ax, y, z): s = M('GREATER_THAN', M('ADD', y, M('MULTIPLY', ax, 0.55)), 0.5); b = M('LESS_THAN', y, 0.12); c = stripe(M, M('ADD', y, M('MULTIPLY', ax, 0.55)), 0.48, 0.02); w = M('MULTIPLY', M('GREATER_THAN', ax, 0.13), M('LESS_THAN', y, 0.42)); return pick(M, pick(M, pick(M, pick(M, 1.0, w, 9.0), s, 9.0), b, 7.0), c, 6.0)
def suit(name, fn): return zoned(name, fn, 0.56, 0.1)  # pelle: opaca, senza lo strato lucido della carena
fb = [box(BLACKP, (0, 0.33, 0.196), (0.012, 0.42, 0.006), 0.002), tube(ALU, (0, 0.52, 0.203), 0.009, 0.03, (0.2, 0, 0), 8, 0.002), stand(words(INK, 'FORMULA', 0.062, 0.006), (0, 0.6, -0.262), (-1, 0, 0), (0, 1, 0.12)), stand(words(INK, 'FOLLE', 0.062, 0.006), (0, 0.53, -0.265), (-1, 0, 0), (0, 1, 0.0)), box(ALCAN, (0, 0.045, -0.17), (0.2, 0.09, 0.02), 0.01, (0.1, 0, 0), 3)]
for s in (1, -1): fb += [orb(CARBON, (0.235 * s, 0.56, 0.0), (0.052, 0.07, 0.075), (0, 0, -0.5 * s), 18, 10), ring(STITCH, (0.262 * s, 0.57, 0.0), 0.05, 0.0025, (0, 0, PI / 2 - 0.5 * s), 28, 4)]
lb, hb = cloth('busto', bust, (-0.34, -0.12, -0.3), (0.34, 0.75, 0.24), suit('tuta_busto', bust_z), 2300, fb)
def arm(p): d = join(ell(p, (0, -0.02, 0), (0.093, 0.1, 0.095)), horn(p, (0, -0.03, 0), (0, -0.4, 0), 0.088, 0.066), 0.03); d = folds(d, p, -0.33, -0.004, 4); return seam(d, p[1] + 0.13, 0.004, 0.004)
def arm_z(M, ax, y, z): return pick(M, pick(M, 9.0, M('LESS_THAN', y, -0.13), 1.0), stripe(M, y, -0.15, 0.018), 6.0)
la, hA = cloth('braccio', arm, (-0.12, -0.48, -0.12), (0.12, 0.1, 0.12), suit('tuta_braccio', arm_z), 620, [])
def fore(p):  # origine al gomito; il pugno chiuso intorno alla manopola, che passa lungo x
    d = join(ell(p, (0, 0, -0.012), (0.074, 0.08, 0.08)), horn(p, (0, 0, 0), (0, -0.3, 0), 0.068, 0.046), 0.03); d = join(d, horn(p, (0, -0.22, 0), (0, -0.315, 0), 0.066, 0.058), 0.012); h = join(ell(p, (0, -0.375, 0.012), (0.062, 0.066, 0.05)), slab(p, (0, -0.405, 0.01), (0.056, 0.05, 0.05), 0.04), 0.02)
    for i in range(4): x_ = -0.043 + 0.0287 * i; h = join(h, horn(p, (x_, -0.42, -0.03), (x_, -0.445, 0.022), 0.0175, 0.0165), 0.006); h = join(h, horn(p, (x_, -0.445, 0.022), (x_, -0.41, 0.055), 0.0165, 0.015), 0.006)
    h = join(h, horn(p, (-0.055, -0.36, 0.02), (-0.035, -0.41, 0.058), 0.02, 0.016), 0.01); return seam(join(d, h, 0.014), p[1] + 0.225, 0.006, 0.004)
def fore_z(M, ax, y, z): return pick(M, pick(M, 1.0, M('LESS_THAN', y, -0.225), 9.0), stripe(M, y, -0.245, 0.018), 6.0)
fa = [orb(SLIDER, (0, -0.005, -0.078), (0.042, 0.05, 0.02), (0, 0, 0), 14, 8), box(CARBON, (0.0, -0.385, -0.045), (0.085, 0.045, 0.014), 0.007, seg=3), *[box(CARBON, (-0.043 + 0.0287 * i, -0.424, -0.05), (0.02, 0.026, 0.012), 0.005, seg=3) for i in range(4)], box(BLACKP, (0.045, -0.29, 0), (0.035, 0.05, 0.05), 0.008, seg=3)]
lf, hf = cloth('avambraccio', fore, (-0.1, -0.5, -0.12), (0.1, 0.1, 0.1), suit('tuta_avambraccio', fore_z), 1000, fa, 0.006)
def thigh(p): d = horn(p, (0, 0, 0), (0, -0.58, 0.0), 0.125, 0.087); d = join(d, ell(p, (0, -0.02, -0.01), (0.135, 0.13, 0.14)), 0.05); d = join(d, ell(p, (0, -0.58, 0.025), (0.083, 0.1, 0.085)), 0.04); d = folds(d, p, -0.47, -0.005, 5); return seam(d, p[2] - 0.0, 0.0035, 0.004)
def thigh_z(M, ax, y, z): v = M('ADD', y, M('MULTIPLY', z, 0.9)); return pick(M, pick(M, pick(M, 1.0, M('GREATER_THAN', v, -0.18), 9.0), stripe(M, v, -0.2, 0.02), 6.0), M('MULTIPLY', M('LESS_THAN', z, -0.03), M('LESS_THAN', y, -0.3)), 7.0)
ft = [box(ALCAN, (-0.1, -0.2, 0.0), (0.02, 0.26, 0.12), 0.01, (0, 0, 0.05), 3)]
lth, hth = cloth('coscia', thigh, (-0.17, -0.72, -0.17), (0.17, 0.15, 0.17), suit('tuta_coscia', thigh_z), 1000, ft)
def shin(p):  # origine al ginocchio; stivale con la punta avanti
    d = join(ell(p, (0, 0, 0.012), (0.085, 0.1, 0.088)), horn(p, (0, -0.02, -0.005), (0, -0.4, -0.01), 0.083, 0.062), 0.04); b = horn(p, (0, -0.3, -0.008), (0, -0.55, -0.02), 0.076, 0.062); b = join(b, horn(p, (0, -0.575, -0.03), (0, -0.6, 0.17), 0.056, 0.048), 0.045); b = join(b, ell(p, (0, -0.59, -0.055), (0.052, 0.055, 0.05)), 0.02); b = np.maximum(b, -0.652 - p[1]); d = join(d, b, 0.008); return seam(seam(d, p[1] + 0.3, 0.007, 0.005), p[1] + 0.46 - 0.3 * p[2], 0.004, 0.004)
def shin_z(M, ax, y, z): return pick(M, pick(M, pick(M, 1.0, M('LESS_THAN', y, -0.3), 9.0), stripe(M, y, -0.322, 0.02), 6.0), stripe(M, y, -0.51, 0.02), 6.0)
fs = [box(SLIDER, (0.093, -0.005, 0.022), (0.034, 0.13, 0.1), 0.016, (0, 0.18, 0.04), 3), stand(words(DEEP, 'FF', 0.055, 0.004), (0.1115, -0.005, 0.02), (0, 0, -1), (0, 1, 0)), box(CARBON, (0, -0.2, 0.075), (0.09, 0.2, 0.02), 0.01, (-0.06, 0, 0), 3), box(SOLE, (0, -0.655, 0.06), (0.088, 0.02, 0.27), 0.009, seg=3), box(SOLE, (0, -0.65, -0.055), (0.08, 0.035, 0.08), 0.01, seg=3), box(SLIDER, (0.054, -0.595, 0.15), (0.014, 0.032, 0.08), 0.006, (0, -0.15, 0), 3), box(BLACKP, (0.062, -0.42, 0.0), (0.02, 0.07, 0.05), 0.008, seg=3), box(CARBON, (0, -0.42, -0.085), (0.07, 0.16, 0.016), 0.008, seg=3)]
ln, hn = cloth('stinco', shin, (-0.12, -0.67, -0.13), (0.12, 0.12, 0.24), suit('tuta_stinco', shin_z), 1300, fs, 0.0075)

for o_, k in ((ls, 1.35), (lg, 0.6), (lt, 1.2), (lc, 1.15), (wings, 0.95), (frame_, 0.6), (fork, 0.72), (swing, 0.62), (lh, 0.5), (lp, 0.9), (ta, 1.05), (tp, 1.05), (ra, 0.7), (rp, 0.7), (lb, 1.0), (la, 0.8), (lf, 0.95), (lth, 0.8), (ln, 0.9)): o_['peso'] = k
[lean_(o, k) for o, k in ((frame_, 0.55), (swing, 0.6), (rp, 0.62), (fork, 0.75), (wings, 0.7))]
say('triangoli', {j[0].name: sum(len(f.vertices) - 2 for f in j[0].data.polygons) for j in JOBS})
if OPT.get('prova'): exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'moto_foto.py')).read()); sys.exit()
triangles(); stamp(A)
deliver(A, [pack('Carena', ['carena_', 'ali_', 'serbatoio', 'codone']), pack('Plexi', ['plexi']), pack('Telaio', ['telaio_']), pack('Forcella', ['forcella_', 'parafango']), pack('Forcellone', ['forcellone_', 'para_dietro']), pack('RuotaA', ['copertone_davanti', 'cerchio_davanti']), pack('RuotaP', ['copertone_dietro', 'cerchio_dietro']), pack('Busto', ['busto']), pack('Braccio', ['braccio']), pack('Avambraccio', ['avambraccio']), pack('Coscia', ['coscia']), pack('Stinco', ['stinco'])])
