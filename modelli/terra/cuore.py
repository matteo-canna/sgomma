"""« Il cuore della Terra »: tutto il mondo, modellato e illuminato in Blender. Dalla stazione dei minatori si scende nella miniera, si esce dalle fauci di un dinosauro di pietra e gli si corre sulla schiena,
poi colate e geyser, il cuore che batte, il geode, la foresta di funghi, la voragine con la cascata, la giungla, e si torna alla stazione da dentro la trivella che gira.
    python3 modelli/terra/cuore.py <pelli di bosco> <pelli nuove> <cartella>      poi node scripts/mondo.mjs cuore <cartella>     (BOZZA=1: luce veloce)"""
import sys
from officina import *
import arredi
import scipy.ndimage as ndi

BOSCO, TERRA, OUT = sys.argv[1:4]; b = lambda n: f'{BOSCO}/{n}'; t = lambda n: f'{TERRA}/{n}'
M = Mondo('cuore', {'piano': {}, 'luce': dict(luce=6), 'brace': dict(luce=2.2),
    'roccia': dict(foto=b('gola-roccia'), m=(13, 13), ruv=.92), 'basalto': dict(foto=t('basalto'), m=(14, 14), ruv=.8, brace=1.25), 'vena': dict(foto=t('vena'), m=(13, 13), ruv=.8, brace=.7), 'cristallo': dict(foto=t('cristallo'), m=(9, 9), ruv=.35), 'lumini': dict(foto=t('lumini'), m=(10, 10), ruv=.9, brace=1.5),
    'rotaie': dict(foto=t('rotaie'), m=(22, 22), ruv=.9, strada=True), 'assi': dict(foto=b('gola-assi'), m=(12, 12), ruv=.85, strada=True, grana=3), 'tavole': dict(foto=b('gola-assi2'), m=(9, 9), ruv=.88, grana=0), 'legno': dict(foto=b('legno'), m=(3, 6), ruv=.85, grana=0), 'osso': dict(foto=t('statua'), m=(9, 9), ruv=.75), 'ferro': dict(foto=t('ferro'), m=(8, 8), ruv=.55),
    'muschio': dict(foto=b('muschio'), m=(8, 8), ruv=.95), 'prato': dict(foto=b('prato'), m=(8, 8), ruv=.95), 'terra': dict(foto=b('terra2'), m=(10, 10), ruv=.95), 'fronda': dict(foto=t('alga'), m=(3, 6), ruv=.7, grana=0, passa=.6), 'pelle': dict(foto=t('pelle'), m=(5, 5), ruv=.5), 'tronco': dict(foto=b('corteccia'), m=(6, 9), ruv=.9)})
R = M.rng; W = lambda d: M.v('wall', d); H = lambda d: M.v('half', d); sm = lambda v: ease(np.asarray(v, float)); CUT = M.S.cuts[0]
def telo(P, F, U): return (P, normali(P, F), U, F)
SX, SZ, SR = 131., -64., 61.                                                                   # la voragine
CX, CY, CZ = -330., -60., 130.                                                                 # il cuore
FUORI = lambda d: (np.asarray(d) % M.L < 172) | (np.asarray(d) % M.L > 3262)
M.chiusa = lambda d: not bool(FUORI(d))
SOTTOTERRA = lambda q: q[1] < float(alto(np.array([q[0]]), np.array([q[2]]))[0]) - 9
M.buio = lambda q: SOTTOTERRA(q) or math.hypot(q[0] - SX, q[2] - SZ) < SR + 6
LAVA1, LAVA2, LAGO1, LAGO2 = -104., -78., -84.6, -66.                                            # il lago di lava sotto il cuore e quello dei basalti, il lago dei funghi e quello della voragine

# ================================================================ la superficie: la pianura della stazione, le colline, il vulcano, l'orlo della voragine che segue la strada della giungla
sd = np.r_[np.arange(3262, M.L, 5), np.arange(0, 176, 5)]; SP = M.pos(sd); ST = cKDTree(SP[:, [0, 2]])
def alto(x, z):
    q = np.c_[np.ravel(x), np.ravel(z)]; p = np.c_[q[:, 0], 0 * q[:, 0], q[:, 1]]; g, i = ST.query(q, k=12); w = 1 / (g + 1.) ** 3; y = (w * SP[i, 1]).sum(1) / w.sum(1); e = g[:, 0] - 24
    colle = 16 + 22 * noise(p, 130, 3) + 9 * noise(p, 46, 4) + 3 * noise(p, 17, 5); colle = np.maximum(colle, 1 + 2 * noise(p, 40, 6)); staz = np.exp(-(np.maximum(np.abs(q[:, 0]) - 30, 0) ** 2 + np.maximum(np.maximum(-30 - q[:, 1], q[:, 1] - 120), 0) ** 2) / 50 ** 2); colle = colle * (1 - .93 * staz) + 1.2 * staz
    monte = 46 * np.exp(-((q[:, 0] + 10) ** 2 / 120 ** 2 + (q[:, 1] - 262) ** 2 / 70 ** 2)) # la montagna dove entra la miniera
    rv = np.hypot(q[:, 0] - CX + 10, q[:, 1] - CZ + 6) + 14 * noise(p, 60, 7) + 5 * noise(p, 20, 8); vul = np.where(rv > 40, 175 * np.exp(-np.maximum(rv - 40, 0) / 118) - 14, 161 - 34 * (1 - (rv / 40) ** 2)); y = y - .7 + (np.maximum(colle + monte, vul) - y) * sm(e / 60) ; r = np.hypot(q[:, 0] - SX, q[:, 1] - SZ)
    return y.reshape(np.shape(x))
arco = lambda w, h, z=-.55: [(-w - .6, z), (w + .6, z), (w + 1.8, 3), (w + 1.4, 6.5), (w * .88, h * .74), (w * .5, h * .96), (0, h), (-w * .5, h * .96), (-w * .88, h * .74), (-w - 1.4, 6.5), (-w - 1.8, 3)]
def tunnel(h, oltre=1.2): return lambda d: arco(float(W(d)) + oltre + .8 * math.sin(d * .09), h + 1.2 * math.sin(d * .061 + 1))
def letto(spess, oltre): return lambda d: (lambda w: [(-w, -.55), (w, -.55), (w + .5, -3), (w * .72, -spess), (0, -spess * .82), (-w * .72, -spess), (-w - .5, -3)])(float(W(d)) + oltre)
def uovo(c, r, seme, forte=.12, fondo=None): # una caverna: un uovo bitorzoluto, col fondo piano a `fondo` o dove dice una funzione
    P, F = palla((0, 0, 0), 1, 72, 40); n = 1 + forte * noise(P * 100, 62, seme) + forte * .5 * noise(P * 100, 26, seme + 1); P = P * n[:, None] * r + np.array(c); 
    if fondo is not None: y = fondo(P[:, 0], P[:, 2]) if callable(fondo) else fondo; P[:, 1] = np.maximum(P[:, 1], y)
    return P, F
def pavimento(d0, d1, giu, conca=None): # il fondo di una caverna segue le strade che ci passano; `conca` = (x, z, raggio, quota): la buca di un lago
    p = M.pos(np.arange(d0, d1, 6)); T_ = cKDTree(p[:, [0, 2]])
    def f(x, z):
        q = np.c_[x, z]; g, i = T_.query(q, k=8); w = 1 / (g + 2) ** 3; y = (w * p[i, 1]).sum(1) / w.sum(1) - giu
        if conca: r = np.hypot(x - conca[0], z - conca[1]) / conca[2] + .12 * noise(np.c_[x, 0 * x, z], 22, 12); y = np.where(r < 1.25, y + (conca[3] - y) * sm((1.25 - r) / .45), y)
        return y
    return f
def pilastro(d, r0, r1, giu, lat=0.): p = M.pos(d, lat, -4.); h = p[1] - giu; k = np.linspace(0, 1, 9); return tubo(np.c_[p[0] + 2.2 * np.sin(k * 3 + d), giu + h * k, p[2] + 2.2 * np.cos(k * 2.6 + d)], r0 + (r1 - r0) * k ** 2 + (r0 * .5) * (1 - k) ** 3, 12)
def in_cut(m0, m1, profilo, passo=6.): return chiudi(np.stack([(lambda q: CUT.at(np.full(len(q), m), q[:, 0], q[:, 1]))(np.asarray(profilo, float)) for m in np.linspace(m0, m1, max(2, int((m1 - m0) / passo) + 1))]))
FUNGHI = (-104., -112., 40., LAGO1 - 6); tondo = lambda cx, cz, prof, n=56: (lambda q: (q[0] + [cx, 0, cz], q[1]))(tornio([(max(r, .01), y) for r, y in prof], n))
CAMERE = {292: 1, 442: -1, 552: 1} # le camere d'oro ai lati della miniera: metro e lato
passi = [('+', blocco(alto, -640, 470, -440, 520, -150, 6.))]
passi += [('-', uovo((-336, -46, 132), (126, 62, 150), 21, .13, -116)), ('-', uovo((-312, -44, -50), (122, 38, 80), 23, .12, -92)), ('-', uovo((-100, -58, 44), (62, 36, 60), 25, .10, pavimento(1990, 2200, 1.))), ('-', uovo((-104, -50, -102), (108, 38, 94), 27, .10, pavimento(2170, 2700, 1., FUNGHI))),
    ('-', tondo(SX, SZ, [(0, -74), (34, -74), (48, -64), (58, -56), (SR, -44), (SR - 2, -20), (SR + 3, 0), (SR + 12, 20), (SR + 26, 60), (0, 60)]))]
passi += [('-', uovo(tuple(M.pos(d, s_ * (float(W(d)) + 13), 2)), (15, 12, 19), int(d), .10, float(M.v('y', d)) - .8)) for d, s_ in CAMERE.items()] + [('-', tubo([M.pos(d, -float(W(d)) - 21, 2.6), M.pos(d, float(W(d)) + 21, 2.6)], 5.6, 12)) for d in (230, 585)]
def sala(d): e = float(sm((d - 606) / 40) * sm((772 - d) / 20)); w = float(W(d)) + 1.2 + 26 * e; return arco(w, 13.5 + 33 * e) # la grotta dove aspetta il teschio
passi += [('-', M.manica(602, 776, sala, 5))]
passi += [('+', M.manica(702, 716, letto(9, 3), 7)), ('+', M.manica(1000, 1412, letto(11, 3.5), 7)), ('+', M.manica(1396, 1920, letto(9, 2.5), 7)), ('+', M.manica(2716, 3290, letto(9, 3), 7)), ('+', in_cut(-6, CUT.len + 6, [(-9, -.6), (9, -.6), (8, -4), (4, -10), (-4, -10), (-8, -4)]))]
passi += [('+', pilastro(d, 8, 9, -120)) for d in (1430, 1482, 1536, 1592, 1648, 1702, 1760, 1816)] + [('+', pilastro(d, 7, 9, -96)) for d in (1044, 1096, 1168, 1230, 1290, 1348)]
passi += [('-', M.manica(a, b_, tunnel(h, o), 6)) for a, b_, h, o in ((150, 720, 13, .6), (996, 1420, 17, 1.6), (1390, 1925, 18, 1.6), (1890, 2060, 15, 1.2), (2040, 2190, 17, 1.6), (2170, 2660, 17, 1.6), (2630, 2790, 15, 1.4), (2760, 3290, 17, 1.4), (3255, 3300, 30, 3))]
passi += [('-', in_cut(-8, CUT.len + 8, arco(CUT.half + 3.2, 15)))] + [('-', in_cut(l['d'] + l['pit'][0], l['d'] + l['pit'][1], [(-22, -40), (22, -40), (18, 2), (-18, 2)])) for l in M.S.leaps if l['cut'] is not None and l['pit']]
passi += [('-', M.manica(l['d'] + l['pit'][0], l['d'] + l['pit'][1], lambda d: [(-W(d) - 8, 2), (W(d) + 8, 2), (W(d) + 8, -24), (-W(d) - 8, -24)], 4)) for l in M.S.leaps if l['cut'] is None and l['pit'] and l['d'] > 1000]
P, F = scava(passi, 2.6, 1, 190000); c_ = P[F].mean(1); q = np.abs(c_[:, 1] + 150) < 6; q |= (c_[:, 0] < -632) | (c_[:, 0] > 462) | (c_[:, 2] < -432) | (c_[:, 2] > 512); q &= (c_[:, 1] < alto(c_[:, 0], c_[:, 2]) - 3); F = F[~q]; dico('scavato', len(P), len(F))
E_, D_, Y_ = M.vicino(P[:, 0], P[:, 2], P[:, 1] + 4, k=80, piano=16); N = normali(P, F); lib = sm((E_ - .5) / 7); lib = np.where((np.abs(P[:, 1] - Y_) > 3) & (P[:, 1] > Y_), np.maximum(lib, .8), lib); steep = sm((.82 - N[:, 1]) / .3); P = P + N * (lib * (steep * (1.6 * noise(P, 9, 11) + .9 * noise(P, 3.4, 12)) + .3 * noise(P, 7, 13)))[:, None]; N = normali(P, F)
# --- le pelli, luogo per luogo
c_, n_ = P[F].mean(1), N[F].mean(1); sopra = c_[:, 1] > alto(c_[:, 0], c_[:, 2]) - 7; ed, dd, _ = M.vicino(c_[:, 0], c_[:, 2], c_[:, 1] + 2, k=120, piano=45); n1, n2 = noise(c_, 26, 21), noise(c_, 8, 22); piatto = n_[:, 1] > .70 + .1 * n2; sotto = n_[:, 1] < -.25; buca = np.hypot(c_[:, 0] - SX, c_[:, 2] - SZ) < SR + 30
pel = np.where((dd > 690) & (dd < 1930), np.where((c_[:, 1] < -58 + 12 * n1) | (n2 > .30), 'basalto', 'roccia'), 'roccia'); pel = np.where((dd > 165) & (dd < 705), np.where(n1 + .5 * n2 > -.05, 'vena', 'terra'), pel); pel = np.where((dd > 2012) & (dd < 2196) & (c_[:, 1] < -14), 'cristallo', pel)
funghi = (dd >= 2196) & (dd < 2668); pel = np.where(funghi, np.where(piatto, 'muschio', np.where(sotto | (n1 > .1), 'lumini', 'roccia')), pel); pel = np.where((dd >= 2668) & (dd < 3300) & piatto, 'muschio', pel); vulc = np.hypot(c_[:, 0] - CX + 10, c_[:, 2] - CZ + 6); pel = np.where(sopra, np.where(piatto & (vulc > 105 + 26 * n1), 'prato', np.where((vulc < 60) & (n2 > -.1), 'basalto', 'roccia')), pel); pel = np.where(sopra & (n_[:, 1] > .5) & (n2 > .1) & (vulc > 120), 'prato', pel)
v1, v2, v3 = noise(P, 34, 31)[:, None], noise(P, 11, 32)[:, None], noise(P, 5, 33)[:, None]; fuoco = np.clip((1 - np.hypot(P[:, 0] - CX, P[:, 2] - CZ) / 330), 0, 1)[:, None] * (P[:, 1:2] < 20)
ros = mix(col('#c9a184'), col('#f0cfa8'), np.clip(.5 + .8 * v2, 0, 1)); ros = np.where((P[:, 1] < alto(P[:, 0], P[:, 2]) - 7)[:, None], mix(mix(col('#a89a94'), col('#cbbcae'), np.clip(.5 + .8 * v2, 0, 1)), col('#a8685a'), fuoco), ros); vicina_f = np.isin(np.arange(len(P)), np.unique(F[funghi]))[:, None]; ros = np.where(vicina_f, mix(col('#7fa0b0'), col('#a8b8c8'), np.clip(.5 + v2, 0, 1)), ros)
geo = np.clip((np.sin(P[:, 0] * .06 + v1[:, 0] * 2.4) * .5 + .5), 0, 1)[:, None]; TC = {'roccia': ros, 'basalto': mix(col('#a89c9c'), col('#e8d4cc'), np.clip(.5 + .7 * v2, 0, 1)), 'vena': mix(col('#d8b890'), col('#fff0d8'), np.clip(.5 + .7 * v2, 0, 1)), 'terra': mix(col('#c8a482'), col('#f2dab8'), np.clip(.5 + .8 * v2, 0, 1)), 'cristallo': mix(mix(col('#b07aff'), col('#5ad8ff'), geo), col('#ff9ae8'), np.clip(v2 * 1.4, 0, .75)),
    'muschio': np.where(vicina_f, mix(col('#4fb8a0'), col('#9ae8c0'), np.clip(.5 + .8 * v2, 0, 1)), mix(col('#a8d070'), col('#e8ffa8'), np.clip(.5 + .8 * v2, 0, 1))), 'lumini': np.ones((len(P), 3)) * (.9 + .1 * v2), 'prato': mix(col('#a8d474'), col('#f0f8a0'), np.clip(.5 + .7 * v1 + .3 * v2, 0, 1))}
for nome in TC:
    for su_ in (True, False):
        k = (pel == nome) & (sopra == su_)
        if k.any(): used, inv = np.unique(F[k], return_inverse=True); M.pezzo(f"terreno {nome} {'sopra' if su_ else 'sotto'}", (P[used], inv.reshape(-1, 3)), nome, np.clip(TC[nome][used], 0, 1.25), chiuso=not su_, spigolo=180)
g = np.linspace(-1, 1, 71); g = np.sign(g) * np.abs(g) ** 1.35 * 1750; X, Z = np.meshgrid(g - 85, g + 40, indexing='ij'); lon = np.stack([X, alto(X, Z) + sm((np.hypot(X + 85, Z - 40) - 620) / 500) * (70 + 90 * noise(np.stack([X.ravel(), 0 * X.ravel(), Z.ravel()], -1), 300, 9).reshape(X.shape)), Z], -1); PL, FL = griglia(lon); cl = PL[FL].mean(1); k = (cl[:, 0] > -600) & (cl[:, 0] < 432) & (cl[:, 2] > -402) & (cl[:, 2] < 482); FL = FL[~k]; FL = FL if normali(PL, FL)[:, 1].sum() > 0 else FL[:, ::-1]; PL[:, 1] -= 1.2; M.pezzo('monti lontani', (PL, FL), 'prato', mix(col('#6fae5a'), col('#c8e08a'), np.clip(.5 + .8 * noise(PL, 160, 10), 0, 1)[:, None]), ombra=False, spigolo=180)
dico('terreno')

# ================================================================ la strada: ogni luogo la sua pelle, con le corsie che si leggono
def onde(d, lat, forte=.16): return (1 - forte * np.exp(-((np.abs(lat) - 4.2) / 1.7) ** 2) - forte * .7 * np.exp(-((np.abs(lat) - 11) / 1.6) ** 2))[:, None]
def orlo(d, lat, largo=2.2): return sm((np.abs(lat) - (H(d) - largo)) / 1.2)[:, None]
def due(c0, c1, forte=.16, macchie=.10): return lambda d, lat, P: mix(col(c0), col(c1), orlo(d, lat)) * onde(d, lat, forte) * (1 - macchie / 2 + macchie * noise(P, 8, 41))[:, None]
PELLE = {'legno': ('assi', (12, 12), due('#ffffff', '#f2e2c8', 0)), 'terra': ('rotaie', (22, 22), due('#ffffff', '#f0d8bc', 0)), 'osso': ('osso', None, due('#fffaf0', '#f0d8b0', .16)), 'basalto': ('basalto', None, due('#f2e4de', '#c89a88', .12)), 'roccia': ('terra', None, due('#e8d2c0', '#b88a72')), 'cristallo': ('cristallo', None, due('#d8c8ff', '#7ab8ff', .14)), 'muschio': ('muschio', None, due('#f0ffe0', '#6ae8d8', .18)), 'prato': ('terra', None, due('#ffe8c4', '#b8d080', .14)), 'ferro': ('ferro', None, due('#e0ecec', '#f0b040', .10))}
veste = lambda k, d: due('#ffeccc', '#b8d890', .16) if k == 'roccia' and d > 2660 else due('#f0e4f8', '#b8a0d8', .14) if k == 'roccia' else PELLE[k][2]
SPAZI = [(l['d'] + l['pit'][0], l['d'] + l['pit'][1]) for l in M.S.leaps if l['pit'] and l['cut'] is None]
def buco(d, lat): return np.any([(d > a + .2) & (d < b_ - .2) for a, b_ in SPAZI], 0)
for a, b_, terra in M.tratti():
    p, uv, _ = PELLE[terra]
    for s0, s1 in zip(np.arange(a, b_, 160), np.minimum(np.arange(a, b_, 160) + 160, b_)): M.nastro(f'strada {terra} {int(s0)}', s0 - .3, s1 + .3, lambda d: (np.r_[-1, np.linspace(-1, 1, 15), 1][None] * (W(d) + np.r_[.9, np.full(15, .2), .9][None]), np.r_[-1.6, np.zeros(15), -1.6][None] + (.0 if terra != 'legno' else .02)), p, veste(terra, (s0 + s1) / 2), passo=2.6, buchi=buco, uv=uv, chiuso=M.chiusa((s0 + s1) / 2), ombra=False)
v = np.arange(-6, CUT.len + 7, 1.5); x_ = np.linspace(-1, 1, 9); q = CUT.at(v[:, None], x_[None] * (CUT.half + .4), .03); de, _, yy = M.vicino(q[..., 0], q[..., 2], q[..., 1] + 1, piano=8); q[..., 1] -= np.where(de.reshape(q.shape[:2]) < -.3, .22, 0); PF = griglia(q); mc = np.repeat(v, 9)[PF[1]].mean(1); lc = next(l for l in M.S.leaps if l['cut'] is not None and l['pit']); k = (mc < lc['d'] + lc['pit'][0]) | (mc > lc['d'] + lc['pit'][1]); M.pezzo('strada scorciatoia', (PF[0], PF[1][k]), 'roccia', '#d8a890', chiuso=True)
dico('strade')
RG = Raggi(P, F); TONO = lambda c, k=.12: col(c) * (1 + R.uniform(-k, k))
# ================================================================ gli oggetti che si ripetono
def prisma(base, verso, lungo, r, n=6, punta=.78): # un cristallo: colonna a facce piane con la cima a punta
    v = unit(np.asarray(verso, float)); u, w = terna(np.stack([v, v])); a = np.arange(n) / n * 2 * np.pi; an = np.cos(a)[:, None] * u[0] + np.sin(a)[:, None] * w[0]; b0 = np.asarray(base, float); P = np.r_[b0 + an * r * .86, b0 + v * lungo * punta + an * r, (b0 + v * lungo + an * r * .06)]; k = np.arange(n); j = (k + 1) % n; F = np.concatenate([np.r_[np.c_[k + q, j + q, k + q + n], np.c_[j + q, j + q + n, k + q + n]] for q in (0, n)]); return fuori(P, F)
def grappolo(seme, verso, n, lungo, r, acceso=.14):
    g = np.random.default_rng(seme); v = np.array(verso, float); L_ = []
    for i in range(n):
        d_ = unit(v + g.normal(0, .42, 3) * (0 if i == 0 else 1)); h = lungo * (1 if i == 0 else g.uniform(.28, .8)); o = g.normal(0, r * 1.1, 3) * (0 if i == 0 else 1); o = o - v * (o @ v) - v * .5; c = mix(col('#e4d8ff'), col('#ffffff'), g.random()); L_.append((prisma(o, d_, h, r * (1 if i == 0 else g.uniform(.35, .75))), 'brace' if i and g.random() < acceso else 'cristallo', c * .5 if False else c))
    return L_
for n_, v_, k_ in (('su 1', (0, 1, 0), 9), ('su 2', (.25, .97, 0), 7), ('giu', (0, -1, 0), 8), ('lato 1', (0, .15, 1), 9), ('lato 2', (.2, -.1, 1), 6)): M.modello(f'Cristallo {n_}', grappolo(len(n_) * 7 + k_, v_, k_, 6., .9), .5, fino=230, vicino=60, spigolo=20)
def oro(seme): g = np.random.default_rng(seme); return [(sposta(masso(seme + i, (g.uniform(.4, .8),) * 3, tri=60), (g.normal(0, .8), .2, g.normal(0, .8))), 'brace' if i % 2 else 'pelle', TONO('#ffbf2e' if i % 2 else '#e8a02a')) for i in range(6)] + [(prisma((g.normal(0, .5), 0, g.normal(0, .5)), (g.normal(0, .5), 1, g.normal(0, .5)), g.uniform(1., 2.2), .22, 5), 'brace', '#ffd24a') for _ in range(5)]
M.modello('Oro 1', oro(1), .5, fino=130); M.modello('Oro 2', oro(9), .5, fino=130)
def ruota(x, z, r=.62): P_, F_ = tornio([(.02, -.13), (r * 1.15, -.13), (r * 1.15, -.03), (r, 0), (r, .13), (.02, .13)], 14); return (np.stack([x + P_[:, 1], r + P_[:, 2], z + P_[:, 0]], -1), F_[:, ::-1])
def carrello(carico='#ffc23a'): # il muso verso z
    q = lambda y, a, b_: np.array([[-a, y, -b_], [a, y, -b_], [a, y, b_], [-a, y, b_]]); C_ = np.stack([q(.75, 1.05, 1.6), q(.95, 1.25, 1.9), q(2.5, 1.65, 2.5), q(2.62, 1.8, 2.65), q(2.5, 1.5, 2.35), q(1.9, 1.4, 2.2)]); P_, F_ = griglia(C_, True); L_ = [((P_, np.r_[F_, [[0, 1, 2], [0, 2, 3]]]), 'ferro', dipinge(P_, (.7, '#6a5a50'), (2.4, '#c8683a'), (2.6, '#e8b04a')))]
    L_ += [(ruota(s_ * 1.2, z), 'ferro', '#4a4448') for s_ in (-1, 1) for z in (-1.25, 1.25)] + [(scatola((0, .6, 0), (.95, .16, 2.)), 'legno', '#8a6a48')] + [(scatola((s_ * 1.7, 1.6, z), (.09, .95, .13), 0, 0, -s_ * .24), 'ferro', '#e8b04a') for s_ in (-1, 1) for z in (-1.3, 0, 1.3)]
    g = np.random.default_rng(4); L_ += [(sposta(masso(20 + i, (g.uniform(.5, .85),) * 3, tri=70), (g.uniform(-.9, .9), 2.45 + .35 * g.random(), g.uniform(-1.6, 1.6))), 'brace' if i % 3 == 0 else 'pelle', TONO(carico)) for i in range(9)]; return L_ + [(sposta(q_[0], (0, 1.7, 2.75), 0, .9), q_[1], q_[2]) for q_ in arredi.lanterna('#ffe08a')]
M.modello('Carrello', carrello(), .3, fino=240, vicino=40)
M.modello('Lanterna', arredi.lanterna('#ffc05a'), None, fino=260); M.modello('Botte', arredi.botte(), .5, fino=170, vicino=40); M.modello('Cassa', arredi.cassa(), .6, fino=170, vicino=40); M.modello('Paletto', arredi.paletto(), None, fino=170)
for i in range(3): M.modello(f'Sasso {i + 1}', [(masso(60 + i, [(1.3, .9, 1.1), (1.9, 1.1, 1.4), (1., 1.3, .9)][i], tri=220), 'roccia', '#d8c4b4')], .3, fino=230, vicino=50)
# la schiena: una vertebra con le sue costole che scendono verso la lava
def vertebra(giu_=33.):
    L_ = [fondi([(tornio([(5.2, 0), (4.3, 2.2), (4.3, 4.4), (5.2, 6.6), (.02, 6.6), (.02, 0)], 20)[0][:, [0, 2, 1]] * [1, .72, 1] + [0, -6.4, -3.3], tornio([(5.2, 0), (4.3, 2.2), (4.3, 4.4), (5.2, 6.6), (.02, 6.6), (.02, 0)], 20)[1]), *[tubo(curva([[s_ * 2, -5, 0], [s_ * 10, -3.6, 0], [s_ * 18.5, -2.4, .4]], 9), np.linspace(2.3, 1.2, 9), 9) for s_ in (-1, 1)], tubo([[0, -8, 0], [0, -13, -1.5]], [2.2, .9], 9)], .62, 2, lambda p, n: .16 * noise(p, 2.2, 3), 1500)]
    t_ = np.linspace(0, 1, 15); return [(L_[0], 'osso', dipinge(L_[0][0], (-13, '#c89a78'), (-3, '#fff0d4')))] + [((lambda q: (q, 'osso', dipinge(q[0], (-38, '#d88a5a'), (-20, '#e0b890'), (-4, '#fff0d4'))))(tubo(np.stack([s_ * (18.6 + 10.5 * np.sin(t_ * 2.5)) * (1 - .16 * t_ ** 3), -2.8 - giu_ * t_ ** 1.25, 1.2 - 7 * t_ ** 1.6], -1), .95 + .55 * np.sin(np.pi * np.clip(t_ * .8 + .12, 0, 1)) - .5 * t_ ** 4, 9))) for s_ in (-1, 1)]
M.modello('Vertebra', vertebra(), .3, fino=420, vicino=110, sonda=-8); M.modello('Vertebra corta', vertebra(13.), .3, fino=420, vicino=110, sonda=-8) # dove sotto passa un'altra strada
M.modello('Spina', [((lambda q: (q, 'osso', dipinge(q[0], (0, '#d8b48a'), (3.4, '#fffbe8'))))(tubo(curva([[0, -.8, 0], [0, 1.4, .25], [0, 3.5, 1.5]], 8), np.linspace(.66, .05, 8), 7)))], .5, fino=260, vicino=50)
def esagoni(seme, n, alto_, giu=False): # colonne di basalto accostate
    g = np.random.default_rng(seme); L_, k = [], 0; q = [(x * 1.75 + (z % 2) * .875, z * 1.52) for x in range(-3, 4) for z in range(-3, 4)]; q.sort(key=lambda v: math.hypot(*v)); a = np.arange(6) / 6 * 2 * np.pi + math.pi / 6
    for x, z in q[:n]: h = alto_ * max(.12, (1 - math.hypot(x, z) / 7.5)) * g.uniform(.7, 1.15); C_ = np.stack([np.stack([x + np.cos(a), 0 * a + y_, z + np.sin(a)], -1) for y_ in (-1.5, h * .5, h)]); P_, F_ = griglia(C_, True); F_ = np.r_[F_, [[12, 13, 14], [12, 14, 15], [12, 15, 16], [12, 16, 17]]]; P_ = P_ * [1, -1, 1] if giu else P_; t_ = mix(col('#4a4048'), col('#a89490'), g.random()); L_.append((fuori(P_, F_), 'roccia', t_))
    return L_ + ([] if giu else [(sposta(tornio([(4.6, 0), (3., .35), (.02, .35)], 12), (0, -.4, 0)), 'brace', '#ff6a1e')])
for i, (n, h, g_) in enumerate(((19, 9, False), (13, 6, False), (24, 15, False), (17, 11, True))): M.modello(f'Esagoni {i + 1}', esagoni(80 + i, n, h, g_), None, fino=300, spigolo=20)
def goccia(seme, h, r): k = np.linspace(0, 1, 12); q = tubo(np.c_[.25 * np.sin(k * 5 + seme), h * k - .6, .25 * np.cos(k * 4 + seme) - .25], r * (1 - k) ** 1.15 * (1 + .16 * np.sin(k * 21 + seme)) + .06, 11); q = (q[0] + normali(*q) * (.14 * r * noise(q[0], r * .9, seme))[:, None], q[1]); return q
for i, (h, r) in enumerate(((5, 1.1), (8.5, 1.5), (3, .9))): q = goccia(i + 1, h, r); M.modello(f'Stalagmite {i + 1}', [(q, 'roccia', '#d8d0d0')], .4, fino=230, vicino=50); M.modello(f'Stalattite {i + 1}', [(fuori(q[0] * [1, -1, 1], q[1]), 'roccia', '#c8c4cc')], .4, fino=230, vicino=50, sonda=-h * .5)
# funghi che fanno luce
def fungo(seme, h, r, sopra, luce, gambo='#e8f0f0', n=26):
    g = np.random.default_rng(seme); C_ = curva([[0, -.8, 0], [g.normal(0, .06) * h, h * .45, g.normal(0, .06) * h], [0, h * .93, 0]], 10); k = np.linspace(0, 1, 9 if n > 12 else 5); cap = tornio(np.c_[r * np.sin(k * 1.62), h + r * .62 * np.cos(k * 1.62) - .04 * r], n); on = 1 + .035 * np.sin(np.arctan2(cap[0][:, 2], cap[0][:, 0]) * 7 + seme); cap = (cap[0] * np.stack([on, 0 * on + 1, on], -1), cap[1]); lam = tornio([(r * .16, h - r * .06), (r * .55, h - .14 * r), (r * .97, h - .06 * r)], n); lam = (lam[0], lam[1][:, ::-1] if normali(*lam)[:, 1].sum() > 0 else lam[1])
    macchia = np.clip(noise(cap[0], r * .38, seme) * 4 - .9, 0, 1)[:, None]; L_ = [(tubo(C_, h * .062 * (1.35 - .55 * np.linspace(0, 1, 10)) + .05, 10), 'pelle', gambo), (cap, 'pelle', mix(dipinge(cap[0], (h, luce), (h + r * .3, sopra), (h + r * .62, sopra)), col('#fffbe8'), macchia)), (lam, 'brace', luce), (sposta(tornio([(r * .16, 0), (r * .30, -.10 * r), (r * .34, -.16 * r)], 14), (0, h * .78, 0)), 'pelle', gambo)]; return L_
FU = [('Fungo 1', 9, 5., '#ff5ab0', '#ffb8f0'), ('Fungo 2', 15, 8., '#1fc8bc', '#8affee'), ('Fungo 3', 22, 11., '#7a58ff', '#c8b0ff'), ('Fungo 4', 11.5, 6.5, '#ff9a2a', '#ffe08a')]
for i, (n_, h, r, c0, c1) in enumerate(FU): M.modello(n_, fungo(i + 3, h, r, c0, c1), .35, fino=420, vicino=80)
for i, (c0, c1) in enumerate((('#38d8c8', '#a8fff0'), ('#c06aff', '#e8c0ff'), ('#ff6a9a', '#ffd0e0'))):
    g = np.random.default_rng(i + 30); L_ = []; [L_.extend((sposta(q[0], (o[0], 0, o[1])), q[1], q[2]) for q in fungo(i * 9 + j, g.uniform(.8, 2.6), g.uniform(.4, .95), c0, c1, n=10)) for j in range(6) for o in [g.normal(0, .95, 2)]]; M.modello(f'Funghetti {i + 1}', L_, .3, fino=150, vicino=35)
# la giungla
def foglia(p, a, lungo, largo, cade, su_=.55): k = np.linspace(0, 1, 6); w = largo * np.sin(np.pi * np.clip(k * .94 + .05, 0, 1)) ** .6; dx, dz = math.cos(a), math.sin(a); C = np.stack([p[0] + dx * lungo * k, p[1] + lungo * (su_ * k - cade * k * k), p[2] + dz * lungo * k], -1); Q_ = np.stack([C + np.stack([-dz * w, w * .4, dx * w], -1), C, C + np.stack([dz * w, w * .4, -dx * w], -1)], 1); return griglia(Q_)
def palma(seme, h): g = np.random.default_rng(seme); C_ = curva([[0, -.8, 0], [g.normal(0, .9), h * .5, g.normal(0, .9)], [g.normal(0, 1.6), h, g.normal(0, 1.6)]], 12); t_ = tubo(C_, np.linspace(.62, .32, 12) * (1 + .10 * (np.arange(12) % 2)), 9); c = C_[-1]; return [(t_, 'legno', '#b8906a')] + [(foglia(c, a + g.uniform(-.2, .2), g.uniform(5., 6.6), .85, g.uniform(.9, 1.25), .5), 'fronda', TONO(('#a8e05a', '#78c840')[i % 2])) for i, a in enumerate(np.linspace(0, 6.28, 14)[:-1])] + [(palla(c + [.5 * math.cos(a), -.35, .5 * math.sin(a)], .34, 8, 6), 'pelle', '#c87a3a') for a in (0, 2, 4)]
M.modello('Palma 1', palma(1, 9), .4, fino=360, vicino=60); M.modello('Palma 2', palma(2, 13), .4, fino=360, vicino=60)
def gigante(seme, h): # l'albero della giungla: contrafforti alla base, chioma a piani
    g = np.random.default_rng(seme); tr = fondi([tubo(curva([[0, -1, 0], [.4, h * .4, .2], [0, h * .82, 0]], 10), np.linspace(1.7, .9, 10), 12)] + [tubo(curva([[math.cos(a) * 4.2, -1.2, math.sin(a) * 4.2], [math.cos(a) * 1.9, .9, math.sin(a) * 1.9], [math.cos(a) * .7, 4.6, math.sin(a) * .7]], 7), np.linspace(.5, .8, 7), 7) for a in np.arange(5) * 1.257 + g.uniform(0, 1)] + [tubo(curva([[0, h * .7, 0], [math.cos(a) * 3, h * .84, math.sin(a) * 3], [math.cos(a) * 6, h * .92, math.sin(a) * 6]], 7), np.linspace(.7, .3, 7), 7) for a in np.arange(4) * 1.571 + .4], .42, 2, lambda p, n: .14 * noise(p, 1.1, seme), 1300)
    ch = fondi([sposta((lambda q: (q[0] * [1, .62, 1], q[1]))(palla((0, 0, 0), r_, 14, 9)), (x, y, z)) for x, y, z, r_ in [(math.cos(a) * d_, h * (.92 + g.uniform(-.05, .09)), math.sin(a) * d_, g.uniform(3., 4.4)) for a, d_ in zip(np.arange(9) * .7 + g.uniform(0, 1), [5.6] * 7 + [2.4, 0])] + [(0, h * 1.03, 0, 4.4)]], .62, 1, lambda p, n: .62 * noise(p, 1.7, seme) + .3 * noise(p, .7, seme + 1), 1700); return [(tr, 'legno', dipinge(tr[0], (0, '#8a7a58'), (h, '#c8a888'))), (ch, 'prato', dipinge(ch[0], (h * .84, '#4a8a34'), (h * 1.1, '#d8f080')))]
M.modello('Gigante 1', gigante(1, 21), .22, fino=520, vicino=70, vento=True); M.modello('Gigante 2', gigante(2, 16), .22, fino=520, vicino=70, vento=True)
def tondo_(seme, h, c0, c1): g = np.random.default_rng(seme); ch = fondi([palla((g.normal(0, 1.1), h * .72 + g.normal(0, .8), g.normal(0, 1.1)), g.uniform(1.5, 2.2), 14, 9) for _ in range(7)], .36, 1, lambda p, n: .34 * noise(p, 1., seme) + .16 * noise(p, .4, seme), 900); return [(tubo(curva([[0, -.6, 0], [.15, h * .3, .1], [0, h * .62, 0]], 7), np.linspace(.46, .26, 7), 9), 'legno', '#b08a68'), (ch, 'prato', dipinge(ch[0], (h * .45, c0), (h * 1.0, c1)))]
M.modello('Albero 1', tondo_(3, 7, '#4a8a34', '#c8e878'), .25, fino=420, vicino=60, vento=True); M.modello('Albero 2', tondo_(4, 8.6, '#5a7a2a', '#e8e070'), .25, fino=420, vicino=60, vento=True)
def abete(seme): g = np.random.default_rng(seme); L_ = [tornio([(r_ * 1.0, y_), (r_ * .62, y_ + 1.1), (.12, y_ + 2.9)], 13) for r_, y_ in ((2.7, 1.6), (2.2, 3.3), (1.65, 4.9), (1.1, 6.4))]; ch = unisci(*[(q[0] + normali(*q) * (.26 * noise(q[0], .9, seme))[:, None], q[1]) for q in L_]); return [(tubo([[0, -.6, 0], [0, 2.4, 0]], [.36, .28], 8), 'legno', '#9a7458'), (ch, 'prato', dipinge(ch[0], (1.5, '#2f6a3a'), (9, '#a8d078')))]
M.modello('Abete', abete(5), .5, fino=460, vicino=60, vento=True)
def felce(seme, n, l_, c): g = np.random.default_rng(seme); return [(foglia([0, -.1, 0], a + g.uniform(-.2, .2), l_ * g.uniform(.8, 1.15), l_ * .15, g.uniform(.75, 1.), .72), 'fronda', TONO(c, .16)) for a in np.linspace(0, 6.28, n + 1)[:-1]]
M.modello('Felcione 1', felce(1, 11, 2.7, '#9ae05a'), None, fino=170); M.modello('Felcione 2', felce(2, 9, 3.8, '#6ac850'), None, fino=200); M.modello('Felce scura', felce(3, 9, 2.4, '#4fc8a8'), None, fino=150)
def fiore(c): return [(foglia([0, 0, 0], a, 1.3, .2, .4), 'fronda', '#7ac84a') for a in (0, 2.1, 4.2)] + [(tubo([[0, 0, 0], [.1, 1.3, 0]], .07, 5, False), 'fronda', '#7ac84a')] + [(foglia([.1, 1.25, 0], a, .75, .26, .5, .75), 'pelle', c) for a in np.arange(6) * 1.047] + [(palla((.1, 1.45, 0), .17, 7, 5), 'brace', '#ffe04a')]
for i, c in enumerate(('#ff4a7a', '#ff9a2a', '#b86aff')): M.modello(f'Fiore {i + 1}', fiore(c), None, fino=120)
def liana(seme, h): g = np.random.default_rng(seme); C_ = np.c_[.3 * np.sin(np.linspace(0, 5, 9) + seme), -np.linspace(0, h, 9), .3 * np.cos(np.linspace(0, 4, 9))]; return [(tubo(C_, .10, 5, False), 'legno', '#7a9a4a')] + [(foglia(C_[int(i)] + [0, g.uniform(-.8, .4), 0], g.uniform(0, 6.28), g.uniform(.9, 1.6), .30, 1.1, .1), 'fronda', TONO('#8ad050', .2)) for i in np.repeat(np.arange(9), 3)]
M.modello('Liana 1', liana(1, 8), None, fino=230, sonda=-4); M.modello('Liana 2', liana(2, 13), None, fino=230, sonda=-6)
M.modello('Nido', [(tornio([(1.7, -.2), (2.4, .1), (2.3, .8), (1.7, .7), (.02, .3)], 16), 'legno', '#c8a060')] + [((lambda q: (sposta((q[0] * [.62, .85, .62], q[1]), (x, 1., z), 0, 1, i_), 'pelle', mix(col('#fff0d0'), col('#6ac8b8'), np.clip(noise(q[0] * 6, 2.2, 5) * 3, 0, 1)[:, None])))(palla((0, 0, 0), 1, 14, 10))) for x, z, i_ in ((-.7, .2, .2), (.7, .4, -.2), (.1, -.8, .3))], .6, fino=170)
# la stazione dei minatori
def baracca(seme, w, h, p, muro, tetto):
    g = np.random.default_rng(seme); L_ = [(scatola((0, h / 2 - .4, 0), (w, h / 2 + .4, p), n=2), 'tavole', muro)]; q = np.array([[-w - .7, h - .15, p + .9], [w + .7, h - .15, p + .9], [w + .7, h + 2.1, 0], [-w - .7, h + 2.1, 0], [-w - .7, h - .15, -p - .9], [w + .7, h - .15, -p - .9]]); L_.append((((q, [[0, 1, 2], [0, 2, 3], [3, 2, 5], [3, 5, 4]])), 'ferro', tetto)); L_.append(((q - [0, .22, 0], [[2, 1, 0], [3, 2, 0], [5, 2, 3], [4, 5, 3]]), 'legno', '#8a6a4a')); L_ += [((np.array([[s_ * w, h, p], [s_ * w, h, -p], [s_ * w, h + 1.95, 0]]), [[0, 1, 2]] if s_ > 0 else [[2, 1, 0]]), 'tavole', muro) for s_ in (-1, 1)]
    L_ += [(scatola((x, h * .52, p + .02), (.62, .7, .08)), 'luce', '#ffd078') for x in (-w * .55, w * .6)] + [(scatola((x, h * .52, p + .09), (.75, .08, .06)), 'legno', '#f0e0c0') for x in (-w * .55, w * .6)] + [(scatola((x + v, h * .52, p + .09), (.07, .8, .06)), 'legno', '#f0e0c0') for x in (-w * .55, w * .6) for v in (-.68, 0, .68)] + [(scatola((0, 1.25, p + .04), (.72, 1.45, .08)), 'legno', '#7a4a30'), (scatola((0, .05, p + 1.2), (w * .9, .12, 1.2)), 'tavole', '#d8b48a')] + [(tubo([[x, 0, p + 2.2], [x, h - .3, p + 2.1]], .13, 6), 'legno', '#a07a54') for x in (-w * .85, w * .85)] + [(scatola((0, h - .28, p + 1.35), (w, .08, 1.3), 0, .16), 'ferro', tetto), (tubo([[w * .5, h, -p * .4], [w * .5, h + 3.3, -p * .4]], .28, 8), 'ferro', '#5a5a60')]; return L_
for i, q in enumerate(((3.4, 3.6, 2.7, '#e8b48a', '#c8583a'), (4.6, 4.2, 3., '#f0cc9a', '#5a8a8a'), (2.8, 5.6, 2.8, '#d89a6a', '#d8a03a'))): M.modello(f'Baracca {i + 1}', baracca(i, *q), .6, fino=420, vicino=70)
M.modello('Serbatoio', [(tornio([(3.1, 8.6), (3.2, 8.8), (3.0, 13.4), (3.3, 13.6), (1.8, 15.2), (.02, 16.2)], 20), 'tavole', '#d89a68'), *[(tornio([(3.24, y - .14), (3.24, y + .14)], 20), 'ferro', '#5a5a60') for y in (9.4, 11, 12.6)], (scatola((0, 8.4, 0), (3.2, .25, 3.2)), 'legno', '#a07a54'), *[(tubo([[x * 1.35, -.6, z * 1.35], [x, 8.4, z]], .26, 7), 'legno', '#a07a54') for x in (-2.4, 2.4) for z in (-2.4, 2.4)], *[(tubo([[-2.9 * a, 2, 2.9 * b_], [2.6 * a, 7, 2.6 * b_]], .13, 5), 'legno', '#8a6a4a') for a, b_ in ((1, 1), (-1, 1), (1, -1), (-1, -1))], (tubo(curva([[0, 9, 3], [0, 8.4, 5], [0, 6.2, 5.6]], 8), .28, 8), 'ferro', '#5a5a60')], .6, fino=460, vicino=70)
g = np.random.default_rng(8); q = tornio([(3.4, -.3), (2.7, .7), (1.5, 1.9), (.02, 2.5)], 16); M.modello('Mucchio', [((q[0] + normali(*q) * (.3 * noise(q[0], .7, 8))[:, None], q[1]), 'roccia', '#7a6a68')] + [(sposta(masso(300 + i, (.4, .4, .4), tri=40), (math.cos(a) * r_, .4 + .5 * (3 - r_), math.sin(a) * r_)), 'brace', '#ffb82a') for i, (a, r_) in enumerate(zip(g.uniform(0, 6.28, 8), g.uniform(.6, 2.8, 8)))], .5, fino=240)
dico('modelli')
def suolo(x, z, y0): y, n = RG.giu(x, z, y0); return float(y) if np.isfinite(y) else float(y0) - 40
def terra_(d, lat, y0=9.): p = M.pos(d, lat, 0); y, n = RG.giu(p[..., 0], p[..., 2], p[..., 1] + y0); return p[..., 0], y, p[..., 2], n
def libero(x, z, y, r_): e = M.vicino(np.atleast_1d(x), np.atleast_1d(z), np.atleast_1d(y) + 3., k=80, piano=15)[0]; return e > r_
#COSE
c_, n_ = P[F].mean(1), N[F].mean(1); AREA = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1); LC = CUT.libero(c_[:, 0], c_[:, 2], 8)
def semina(n, dove, metti, stacco=2.): # semina sulla roccia vera: `dove` sceglie i triangoli, `metti(i, x, y, z, normale)` dice che cosa
    k = np.where(dove & (AREA > 1e-6))[0]
    if not len(k): dico('semina a vuoto', n); return 0
    i = R.choice(k, min(n * 3, 60000), p=AREA[k] / AREA[k].sum()); q = c_[i] + (P[F[i, 0]] - c_[i]) * R.uniform(-.3, .3, (len(i), 1)); tenuti, T_ = [], []
    for j, p in zip(i, q):
        if len(tenuti) >= n: break
        if T_ and min(((np.array(T_[-400:]) - p) ** 2).sum(1)) < stacco * stacco: continue
        T_.append(p); tenuti.append(j); metti(len(tenuti), *map(float, p), n_[j])
    return len(tenuti)
PIANA, SOFFITTO, MURO = n_[:, 1] > .72, n_[:, 1] < -.45, np.abs(n_[:, 1]) < .42; QUOTA = c_[:, 1] - M.v('y', dd); qui = lambda a, b_: (dd > a) & (dd < b_)
def lungo(d0, d1, passo, f, lati=(-1, 1)): [f(float(d), s_, i) for i, d in enumerate(np.arange(d0, d1, passo)) for s_ in lati]
def lato(d, s_, oltre, su_=0.): return M.pos(d, s_ * (float(W(d)) + oltre), su_)
def piega(PF, d0, asse=None): # una forma pensata dritta (x a destra, y in alto, z avanti) si mette lungo la strada, o lungo la scorciatoia
    Q_ = PF[0]; return fuori(M.pos(d0 + Q_[:, 2], Q_[:, 0], Q_[:, 1]) if asse is None else asse.at(d0 + Q_[:, 2], Q_[:, 0], Q_[:, 1]), PF[1])
uo = lambda c, r, n=30, m=20: palla(c, np.array(r, float), n, m)
# ================================================================ i salti
BORDO = {'legno': ('tavole', '#d8b48a'), 'terra': ('legno', '#a8845c'), 'osso': ('osso', '#f0d8b0'), 'basalto': ('basalto', '#d8c4bc'), 'roccia': ('roccia', '#b89a88'), 'cristallo': ('cristallo', '#c8a8ff'), 'muschio': ('muschio', '#7ad8b0'), 'prato': ('terra', '#d8b48a'), 'ferro': ('ferro', '#e0b050')}
PARETE = {'legno': ('tavole', (.8, .66, .52), 'legno'), 'terra': ('vena', (.9, .78, .62), 'legno'), 'osso': ('osso', (.92, .78, .6), 'osso'), 'basalto': ('basalto', (.86, .74, .7), 'roccia'), 'muschio': ('lumini', (.8, .9, .9), 'roccia'), 'prato': ('terra', (.8, .64, .46), 'legno')}
corteccia = lambda P_: mix(col('#8a6a48'), col('#d8b484'), np.clip(.5 + .8 * noise(P_, 3, 121), 0, 1)[:, None]); ossea = lambda P_: mix(col('#d8b080'), col('#fff4d8'), np.clip(.6 + .8 * noise(P_, 3, 122), 0, 1)[:, None])
for l in M.S.leaps:
    if l['cut'] is not None: M.vesti(l, 'roccia', '#d8a890', ('basalto', '#c8a89c'), 'basalto', (.9, .66, .58), 'roccia'); continue
    k = str(M.land[int(l['d'] / M.step)]); p, uv, _ = PELLE[k]; M.vesti(l, p, veste(k, l['d']), BORDO[k], *PARETE.get(k, ('roccia', (.8, .7, .62), 'roccia')), uv=uv, corpo='osso' if l['kind'] == 'vertebra' else 'legno', muschio='osso' if l['kind'] == 'vertebra' else 'legno', cappello='#ff5ab0' if l['lat'] else '#ffb02a', segno='brace', tinta_corpo=ossea if l['kind'] == 'vertebra' else corteccia)
dico('salti')
# ================================================================ i bordi, luogo per luogo
piu = lambda c0, c1, s0=9, seme=61: lambda d, lat, P_: mix(col(c0), col(c1), np.clip(.5 + .9 * noise(P_, s0, seme), 0, 1)[:, None]) * (.92 + .14 * noise(P_, 1.6, seme + 1))[:, None]
M.cordolo(722, 1020, 'osso', piu('#d8b080', '#fff0d0'), 1.1, 1.9, seme=1); M.cordolo(1022, 1903, 'basalto', piu('#b8a09a', '#f0d8cc'), 1.25, 2.8, seme=2); M.cordolo(1905, 2030, 'roccia', piu('#8a7a8a', '#c8b0c8'), 1.2, 2.6, seme=3); M.cordolo(2032, 2178, 'cristallo', piu('#a86aff', '#6ae0ff', 14), 1.4, 2.6, seme=4); M.cordolo(2180, 2698, 'muschio', piu('#38a898', '#a8f0b8'), 1.1, 2.6, seme=5); M.cordolo(2700, 3268, 'muschio', piu('#8ab068', '#d8e8a0'), 1.2, 2.6, seme=6); M.cordolo(3270, 3652, 'prato', piu('#6aa848', '#d8e880'), 1., 2.4, seme=7)
def sponda(d0, d1, pelle, tinta, alto_=.95, largo=.55):
    for s_ in (-1, 1):
        for a in np.arange(d0, d1, 90): M.nastro(f'sponda {pelle} {int(a)} {s_}', a, min(a + 90, d1), lambda d: (lambda w: (np.concatenate([s_ * (w - .15), s_ * (w - .1), s_ * (w + largo), s_ * (w + largo)], 1), np.concatenate([-.3 + 0 * w, alto_ + 0 * w, alto_ + 0 * w, -.6 + 0 * w], 1)))(W(d)), pelle, tinta, passo=3., chiuso=M.chiusa(a + 5), vede=420, spigolo=30, buchi=lambda d, lat: M.aperto(d, lat))
sponda(178, 720, 'tavole', '#e0b078'); sponda(3655, 3800, 'ferro', '#f0b040', 1.1, .7); M.corda(2, 168); M.corda(3804, M.L - 2)
dico('bordi')
# ================================================================ la stazione: il castelletto del pozzo sopra la partenza, tribune, baracche, serbatoio
w0 = float(W(4)) + 2.2; L_ = []
for z in (-7, 7):
    A = [M.pos(4 + z, s_ * w0, -1.5) for s_ in (-1, 1)]; B_ = [M.pos(4 + z * .55, s_ * (w0 - 7), 21) for s_ in (-1, 1)]; C_ = [M.pos(4 + z * .4, s_ * 5.2, 29) for s_ in (-1, 1)]
    for a, b1, c1 in zip(A, B_, C_): L_ += [(tubo([a, b1], .72, 4, giro=.785), 'legno', '#d8a06a'), (tubo([b1, c1], .6, 4, giro=.785), 'legno', '#d8a06a')]
    L_ += [(tubo([B_[0], B_[1]], .62, 4, giro=.785), 'legno', '#c88f5c'), (tubo([C_[0], C_[1]], .6, 4, giro=.785), 'legno', '#c88f5c')]; m_ = [a + (b1 - a) * .62 for a, b1 in zip(A, B_)]; L_ += [(tubo([m_[0], B_[1]], .26, 4), 'legno', '#a87a4c'), (tubo([m_[1], B_[0]], .26, 4), 'legno', '#a87a4c')]
for s_ in (-1, 1):
    a0, a1, b0, b1 = M.pos(-3, s_ * w0, -1.5), M.pos(11, s_ * w0, -1.5), M.pos(.15, s_ * (w0 - 7), 21), M.pos(7.85, s_ * (w0 - 7), 21)
    for u0, u1, v0, v1 in ((.12, .42, .12, .42), (.42, .72, .42, .72), (.72, .98, .72, .98)): L_ += [(tubo([a0 + (b0 - a0) * u0, a1 + (b1 - a1) * u1], .2, 4), 'legno', '#a87a4c'), (tubo([a1 + (b1 - a1) * u0, a0 + (b0 - a0) * u1], .2, 4), 'legno', '#a87a4c'), (tubo([a0 + (b0 - a0) * u1, a1 + (b1 - a1) * u1], .24, 4), 'legno', '#c88f5c')]
L_ += [(scatola(M.pos(4, 0, 29.4), (7.2, .3, 4.2)), 'tavole', '#e0b078'), (scatola(M.pos(4, 0, 21.4), (11, .25, 5.4)), 'tavole', '#e0b078')]
k = np.linspace(-1, 1, 25); y_ = np.linspace(0, 1, 5); K, Y = np.meshgrid(k, y_, indexing='ij'); tela_ = M.pos(4 - 4.2, K * (w0 - 8), 20.4 - Y * 4.2 - .5 * (1 - K * K)); tela_[..., 2] -= .3 * np.sin(K * 9 + Y); L_.append((griglia(tela_), 'pelle', '#ffb81f')); L_.append((griglia(tela_[:, ::-1] + [0, 0, .02]), 'pelle', '#ffb81f'))
pic = lambda c, r_, z: [(tubo([c + [-r_ * .8, -r_ * .8, z], c + [r_ * .7, r_ * .7, z]], .17, 7), 'legno', '#7a4a2a'), (tubo(curva([c + [r_ * .05, r_ * 1.15, z], c + [r_ * .72, r_ * .72, z], c + [r_ * 1.15, r_ * .05, z]], 9), .26 * np.sin(np.linspace(.12, 3.02, 9)) + .03, 6), 'ferro', '#eef2f2')]; cp = tela_[12, 2]; L_ += pic(cp, 1.9, -.35) + [((q[0] * [-1, 1, 1] + [2 * cp[0], 0, 0], q[1][:, ::-1]), b_, c) for q, b_, c in pic(cp, 1.9, -.55)]
M.gruppo('castelletto', L_)
def cerchione(r_): t_ = np.linspace(0, 2 * np.pi, 33); return [(tubo(np.c_[r_ * np.cos(t_), r_ * np.sin(t_), 0 * t_], .34, 7, False), 'ferro', '#e8a83a'), (sposta(tornio([(.02, -.5), (.7, -.5), (.7, .5), (.02, .5)], 12), incl=math.pi / 2), 'ferro', '#5a5a60')] + [(tubo([[0, 0, 0], [r_ * math.cos(a), r_ * math.sin(a), 0]], .15, 5, False), 'ferro', '#c85a3a') for a in np.arange(8) * .785]
hs = float(M.verso(4)); M.vivo('gira', 'Ruota del pozzo', cerchione(4.4), [dict(x=float(p[0]), y=float(p[1]), z=float(p[2]), g=round(hs, 3), v=v_) for p, v_ in ((M.pos(4, -2.3, 33.6), .9), (M.pos(4, 2.3, 33.6), -.9))], ombra=True, lontano=None)
M.gruppo('perno', [(tubo([M.pos(4 + z, x, 29.4), M.pos(4, x, 33.6)], .24, 5), 'legno', '#a87a4c') for x in (-3.4, -1.2, 1.2, 3.4) for z in (-3, 3)])
sc = [M.pos(2.2 + 1.7 * (np.array([0, 0, 1, 1]) + j), -float(W(2)) + .3 + 1.96 * (np.array([0, 1, 1, 0]) + i), .055) for i in range(int(float(W(2)) * 2 / 1.96)) for j in range(3) if (i + j) % 2 == 0]; sb = [M.pos(2.2 + 1.7 * (np.array([0, 0, 1, 1]) + j), -float(W(2)) + .3 + 1.96 * (np.array([0, 1, 1, 0]) + i), .055) for i in range(int(float(W(2)) * 2 / 1.96)) for j in range(3) if (i + j) % 2]
for nome, q, c in (('neri', sc, '#22201e'), ('bianchi', sb, '#fffaf0')): PF = unisci(*[(v, np.array([[0, 1, 2], [0, 2, 3]])) for v in q]); PF = PF if normali(*PF)[0, 1] > 0 else (PF[0], PF[1][:, ::-1]); M.pezzo(f'scacchi {nome}', PF, 'piano', c, ombra=False)
L_, posti = [], []
for a, b_ in ((3806, 3872), (22, 150)):
    for s_ in (-1, 1):
        for r_ in range(4):
            d = np.arange(a, b_ + .1, 6.); off = 3.4 + r_ * 1.9; h_ = .5 + r_ * 1.15; L_ += [(griglia(np.stack([M.pos(d, s_ * (W(d) + off - .95), h_), M.pos(d, s_ * (W(d) + off + .95), h_)], 1)), 'tavole', TONO('#ffe4bc', .06)), (griglia(np.stack([M.pos(d, s_ * (W(d) + off - .95), h_), M.pos(d, s_ * (W(d) + off - .95), h_ - 1.2)], 1)), 'tavole', '#f0c890')]
            for v in np.arange(a + 1, b_ - 1, 1.75):
                if R.random() < .74: p = M.pos(v + R.uniform(-.3, .3), s_ * (float(W(v)) + off), h_); posti.append((*p, math.atan2(*(M.pos(v, 0, 0) - p)[[0, 2]])))
        d = np.arange(a, b_ + .1, 6.); L_.append((griglia(np.stack([M.pos(d, s_ * (W(d) + 10.1), 4.2), M.pos(d, s_ * (W(d) + 10.1), -1.5)], 1)), 'tavole', '#e0b078')); t_ = np.array([M.pos(d, s_ * (W(d) + 10.6), 9.2), M.pos(d, s_ * (W(d) + 3.2), 10.6)]).transpose(1, 0, 2); L_ += [(griglia(t_), 'pelle', '#e8553a' if s_ > 0 else '#3a9ab8'), (griglia(t_[:, ::-1] - [0, .06, 0]), 'pelle', '#fff0d8')]
        for v in np.arange(a, b_ + 1, 12.): L_ += [(tubo([lato(v, s_, 10.3, -1.5), lato(v, s_, 10.4, 9.2)], .2, 6), 'legno', '#c89a68'), (tubo([lato(v, s_, 10.3, 7.6), lato(v, s_, 3.4, 10.5)], .13, 5), 'legno', '#c89a68')]
M.gruppo('gradinate', L_); M.gioco = arredi.folla(posti, 9) + [arredi.nuvole(-80, 20, 640, 210)]
def lontano_(p, r_): return float(M.vicino(p[0:1], p[2:3], p[1:2], k=300, piano=26)[0][0]) > r_
for d, s_, o_, k, g_ in ((34, 1, 22, 1, 0), (62, 1, 25, 2, .2), (92, 1, 22, 3, -.2), (122, 1, 26, 1, .1), (150, 1, 22, 2, -.1), (110, 1, 42, 2, .3), (70, 1, 46, 1, -.3), (36, -1, 24, 2, .1), (140, -1, 23, 1, -.2), (3840, 1, 24, 3, .1), (3820, -1, 24, 1, 0), (3866, -1, 28, 3, .2)): p = lato(d, s_, o_); lontano_(p, 11) and M.metti(f'Baracca {k}', p[0], suolo(p[0], p[2], p[1] + 30) - .1, p[2], float(M.verso(d)) + s_ * math.pi / 2 + g_, 1.25)
for d, s_, o_ in ((104, -1, 24), (3850, 1, 40)): p = lato(d, s_, o_); lontano_(p, 9) and M.metti('Serbatoio', p[0], suolo(p[0], p[2], p[1] + 30), p[2], .3, 1.35)
for d, s_, o_ in ((50, 1, 13.5), (108, 1, 14), (128, -1, 14), (3834, 1, 14.5), (78, -1, 14)): p = lato(d, s_, o_); lontano_(p, 6) and M.metti('Mucchio', p[0], suolo(p[0], p[2], p[1] + 20), p[2], R.uniform(0, 6), R.uniform(.9, 1.4))
for d in (20, 60, 100, 146, 3812, 3862):
    for s_ in (-1, 1): p = lato(d, s_, 1.6); M.gruppo(f'lampione {d} {s_}', [(tubo([p, p + [0, 6.2, 0]], [.26, .18], 6), 'legno', '#b8865a')], vede=360); M.metti('Lanterna', *(p + [0, 6.1, 0]), 0, 1.5)
# la « Talpa »: la macchina che scava, in mostra accanto alla partenza
def talpa():
    c = tornio([(.02, -8), (3.2, -8), (3.9, -6.6), (3.9, 3.6), (3.4, 4.6), (.02, 4.6)], 26); L_ = [(sposta(c, (0, 5, 0), incl=math.pi / 2), 'ferro', '#ffb02a')] + [(sposta(tornio([(4.05, y - .3), (4.05, y + .3)], 26), (0, 5, 0), incl=math.pi / 2), 'ferro', '#5a5a60') for y in (-5, -1.6, 2.4)]
    for s_ in (-1, 1):
        t_ = np.linspace(0, 2 * np.pi, 29)[:-1]; q = np.stack([0 * t_, 1.5 + 1.5 * np.sin(t_) * (1 + .06 * (np.arange(28) % 2)), np.clip(np.cos(t_) * 9, -5.6, 5.6) + 1.2 * np.cos(t_)], -1); L_.append((chiudi(np.stack([q + [s_ * 2.6, 0, 0], q + [s_ * 4.4, 0, 0]])), 'ferro', '#4a464a')); L_ += [(sposta(tornio([(.02, -.2), (.9, -.2), (.9, .2), (.02, .2)], 12), (s_ * 4.5, 1.5, z), rollio=math.pi / 2), 'ferro', '#c85a3a') for z in (-4.8, -2.4, 0, 2.4, 4.8)]
        L_ += [(uo((s_ * 2.6, 7.4, 2.2), (.7, .9, .9), 14, 10), 'luce', '#fff0b0')]
    L_ += [(scatola((0, 9.3, -3.2), (2.2, 1.6, 2.4)), 'ferro', '#e85a3a'), (scatola((0, 9.6, -.75), (1.8, .9, .1)), 'luce', '#a8e8ff'), (scatola((0, 11.05, -3.2), (2.6, .18, 2.8)), 'ferro', '#5a5a60'), (tubo([[1.4, 8, -6.4], [1.4, 12.6, -6.4]], [.4, .5], 9), 'ferro', '#5a5a60'), (tubo([[-1.4, 8, -6.4], [-1.4, 11.6, -6.4]], [.4, .5], 9), 'ferro', '#5a5a60')]; return L_
def punta_(r0, h, giri, denti=0): # un cono che si avvita verso +z
    k = np.linspace(0, 1, 90); L_ = [(sposta(tornio([(.02, 0), (r0 * .93, 0), (r0 * .02 + .05, h)], 22), incl=math.pi / 2), 'ferro', '#a8acb0')]; r_ = r0 * (1 - k) + .12; a = k * giri * 6.2832; q = np.stack([np.stack([r_ * v * np.cos(a), r_ * v * np.sin(a), h * k + o], -1) for v, o in ((.86, 0), (1.22, .16 * r0 * .3), (.86, .5 * r0 * .3))], 1); L_.append((fuori(*griglia(q)), 'ferro', '#ffd070')); return L_
tp = lato(74, -1, 30); ty = suolo(tp[0], tp[2], tp[1] + 30); tg = float(M.verso(74)) + .5; M.gruppo('talpa', [(sposta(q, (tp[0], ty, tp[2]), tg, 1.35), b_, c if np.ndim(c) else col(c)) for q, b_, c in talpa()]); cz = gira(np.array([[0, 5, 4.7]]) * 1.35, tg)[0] + [tp[0], ty, tp[2]]; M.vivo('gira', 'Punta della Talpa', punta_(3.7, 8.4, 4), [dict(x=round(float(cz[0]), 2), y=round(float(cz[1]), 2), z=round(float(cz[2]), 2), g=round(tg, 3), v=2.2, s=1.35)], ombra=True, lontano=None)
dico('stazione')
# ================================================================ la miniera: il portale, i telai di legno, l'oro, i binari di traverso
L_ = []; p0 = 175.
for z in (0, 3.4): w = float(W(p0)) + 1.4; L_ += [(tubo(M.pos(p0 + z, [s_ * w, s_ * w, s_ * w * .55], [-1.2, 9, 14.5]), 1.05, 4, giro=.785), 'legno', '#c8905a') for s_ in (-1, 1)] + [(tubo(M.pos(p0 + z, [-w * .62, w * .62], [14.6, 14.6]), 1.1, 4, giro=.785), 'legno', '#d8a06a')]
L_ += [(scatola(M.pos(p0 - 1.2, 0, 17.6), (9.5, 2.3, .4), float(M.verso(p0))), 'tavole', '#ffd890')] + pic(M.pos(p0 - 1.9, 0, 17.5), 1.7, 0) + [((q[0] * [-1, 1, 1] + [2 * M.pos(p0 - 1.9, 0, 0)[0], 0, -.2], q[1][:, ::-1]), b_, c) for q, b_, c in pic(M.pos(p0 - 1.9, 0, 17.5), 1.7, 0)]; M.gruppo('portale', L_)
for s_ in (-1, 1): p = lato(p0 - 2, s_, .3, 9.4); M.metti('Lanterna', *p, 0, 2.2)
telai = [d for d in np.arange(188, 604, 10.5) if min(abs(d - v) for v in (230, 585)) > 7 and min(abs(d - v) for v in CAMERE) > 13]
for j in range(0, len(telai), 7):
    L_ = []
    for d in telai[j:j + 7]:
        w = float(W(d)) + 1.05; c = TONO('#c08a58', .10); L_ += [(tubo(M.pos(d + R.uniform(-.15, .15), [s_ * w, s_ * (w + .15)], [-1, 7.6]), .58, 4, giro=.785), 'legno', c) for s_ in (-1, 1)] + [(tubo(M.pos(d, [s_ * (w + .1), s_ * w * .52], [7.2, 12.1]), .5, 4, giro=.785), 'legno', c) for s_ in (-1, 1)] + [(tubo(M.pos(d, [-w * .56, w * .56], [12.1, 12.1]), .6, 4, giro=.785), 'legno', c * 1.06)] + [(tubo(M.pos(d, [s_ * (w - .1), s_ * (w * .72)], [4.6, 10.1]), .24, 4), 'legno', c * .85) for s_ in (-1, 1)]
    M.gruppo(f'telai {j}', L_, chiuso=True, vede=520)
for i, d in enumerate(telai):
    s_ = 1 if i % 2 else -1; p = lato(d, s_, -1.4, 6.); M.metti('Lanterna', *p, 0, 1.45); M.lume(p + [0, .4, 0] - (p - M.pos(d, 0, 6.)) * .12, '#ffc27a', 9000, .6)
    if i % 3 == 0: p = lato(d + 4, -s_, .9); M.metti(R.choice(['Botte', 'Cassa']), p[0], p[1] - .1, p[2], R.uniform(0, 6), 1.)
for s_ in (-1, 1): d = np.arange(182, 604, 5.); M.pezzo(f'cavo {s_}', tubo(M.pos(d, s_ * W(d) * .42, 11.6 - .5 * np.abs(np.sin(d * .3))), .07, 4), 'legno', '#5a4a3a', chiuso=True, vede=200)
semina(120, qui(180, 700) & (MURO | SOFFITTO) & (QUOTA > 1) & (ed < 8), lambda i, x, y, z, n: M.metti(R.choice(['Oro 1', 'Oro 2']), x - n[0] * .3, y - n[1] * .3 - .2, z - n[2] * .3, R.uniform(0, 6), R.uniform(.8, 1.7)), 4.)
for d in CAMERE: # le camere laterali: mucchi d'oro, carrelli fermi, casse
    s_ = CAMERE[d]; q = lato(d, s_, 14); y = suolo(q[0], q[2], q[1] + 5); M.lume((q[0], y + 7, q[2]), '#ffd07a', 15000, 1.); h_ = float(M.verso(d))
    for _ in range(9): p = lato(d + R.uniform(-9, 9), s_, R.uniform(8, 22)); M.metti(R.choice(['Oro 1', 'Oro 2']), p[0], suolo(p[0], p[2], p[1] + 5) - .1, p[2], R.uniform(0, 6), R.uniform(1.2, 2.6))
    p = lato(d - 3, s_, 6.4); M.metti('Carrello', p[0], suolo(p[0], p[2], p[1] + 4), p[2], h_ + s_ * 1.9, 1.05); p = lato(d + 6, s_, 5.2); M.metti('Cassa', p[0], suolo(p[0], p[2], p[1] + 4), p[2], .4, 1.1); M.metti('Mucchio', *(lambda p: (p[0], suolo(p[0], p[2], p[1] + 5) - .2, p[2]))(lato(d + 4, s_, 14)), 0, 1.5)
def binari(d, lungo_): # i binari su cui passa il carrello
    L_ = []; x = np.linspace(-lungo_, lungo_, int(lungo_ * 1.4))
    for o in (-1.2, 1.2): q = np.stack([M.pos(d + o + a, x, h_) for a, h_ in ((-.13, .02), (-.09, .15), (.09, .15), (.13, .02))], 1); L_.append((griglia(q), 'ferro', '#d8dce0'))
    return L_ + [(griglia(np.stack([M.pos(d + a, v + o, .07) for a in (-2, 2) for o in (-.28, .28)]).reshape(2, 2, 3)), 'legno', '#8a6444') for v in np.arange(-lungo_ + .5, lungo_, 1.7)]
for d, l_ in ((230, float(W(230)) + 14), (585, float(W(585)) + 14), (3828, float(W(3828)) + 2)):
    L_ = binari(d, l_); L_ = [((q[0], q[1] if normali(*q)[:, 1].sum() > 0 else q[1][:, ::-1]), b_, c) for q, b_, c in L_]; M.gruppo(f'binari {d}', L_, chiuso=M.chiusa(d), vede=300, ombra=False)
    if M.chiusa(d):
        for s_ in (-1, 1): M.lume(lato(d, s_, 9, 5.), '#ffa04a', 5200, .8); w = float(W(d)) + 1.; M.gruppo(f'bocca {d} {s_}', [(tubo([M.pos(d + o, s_ * w, -1), M.pos(d + o * .92, s_ * (w + .1), 6.8)], .55, 4, giro=.785), 'legno', '#d8a06a') for o in (-5, 5)] + [(tubo([M.pos(d - 5.6, s_ * (w + .1), 7), M.pos(d + 5.6, s_ * (w + .1), 7)], .6, 4, giro=.785), 'legno', '#d8a06a')], chiuso=True, vede=360)
M.vivo('mobile', 'carrello', [(sposta(q, k=1.2), b_, c) for q, b_, c in carrello()], [dict(x=0, y=-300, z=0)], lontano=None)
dico('miniera')
# ================================================================ il dinosauro: si entra dalla bocca e si corre sulla schiena
D0 = 722.; W0 = float(W(D0)) + 1.4; dentro = lambda d: arco(W0, 13.6 + 3.2 * float(sm((d - D0 + 34) / 40)), -1.2)
due_ = lambda f: [f(s_) for s_ in (-1, 1)]
testa = [('+', piega(q, D0)) for q in [uo((0, 19, 14), (28, 16, 24)), uo((0, 15.5, -14), (25.5, 9.5, 27)), uo((0, 23, -24), (7, 4, 10)), uo((0, 25, -12), (8, 5, 10))]
    + due_(lambda s: tubo(curva([[s * 5, 27, -15], [s * 15, 32, -7], [s * 26, 26, 7]], 12), 3.6, 12)) + due_(lambda s: tubo(curva([[s * 25.5, 13, -20], [s * 28.5, 9, 4], [s * 26, 16, 27]], 12), 3.4, 12)) + due_(lambda s: tubo(curva([[s * 15, 31, -3], [s * 20, 37.5, -7], [s * 21, 41, -15], [s * 19, 42.5, -23]], 14), np.linspace(4., .5, 14), 12))
    + due_(lambda s: tubo(curva([[s * 27, 9, 24], [s * 26.4, 3, 9], [s * 25.6, .6, -12], [s * 23, -2.6, -30], [s * 12, -6.4, -42], [0, -7.4, -44.5]], 26), 3.3, 12))]
testa += [('-', M.manica(D0 - 62, D0 + 62, dentro, 4))] + [('-', piega(q, D0)) for q in due_(lambda s: uo((s * 14, 25.5, -9), (6.6, 5.4, 10))) + due_(lambda s: uo((s * 7.5, 21.5, -39), (3.2, 2.2, 7))) + due_(lambda s: uo((s * 29, 21, 9), (9, 6, 8))) + due_(lambda s: uo((s * 27, 17, -18), (7, 3.6, 6)))]
TP, TF = scava(testa, .8, 1, None, 'teschio'); TN = normali(TP, TF); TP = TP + TN * (.42 * noise(TP, 5, 151) + .22 * noise(TP, 1.8, 152))[:, None]; TP, TF = leggera(TP, TF, 15000); ty = M.pos(D0, 0, 0)[1]; M.pezzo('teschio', (TP, TF), 'osso', dipinge(TP, (ty - 6, '#b8845c'), (ty + 8, '#f0d4a8'), (ty + 34, '#fffaea')) * (.9 + .16 * noise(TP, 4, 153))[:, None], chiuso=True, spigolo=60)
def dente(p, giu_, lungo_, r, fuori_=0.): p = np.asarray(p, float); k = np.linspace(0, 1, 7); C_ = p + np.stack([fuori_ * lungo_ * .28 * k * k, giu_ * lungo_ * k, -.18 * lungo_ * k * k], -1); q = piega(tubo(C_, r * (1 - k) ** .8 + .05, 8), D0); return q, 'osso', dipinge(q[0], tuple(sorted([(M.pos(D0, 0, p[1])[1], '#e8c890'), (M.pos(D0, 0, p[1] + giu_ * lungo_)[1], '#fffdf4')])[0]), tuple(sorted([(M.pos(D0, 0, p[1])[1], '#e8c890'), (M.pos(D0, 0, p[1] + giu_ * lungo_)[1], '#fffdf4')])[1]))
L_ = [dente((x, 15.6 - 5.4 * (abs(x) / W0) ** 4, -33.5 + 4 * (abs(x) / W0) ** 2), -1, 5.6 - 2.2 * (i % 2) + 2.4 * (abs(x) / W0) ** 3, 1.35 - .3 * (i % 2)) for i, x in enumerate(np.linspace(-W0 * .93, W0 * .93, 13))]
for s in (-1, 1): L_ += [dente((s * (W0 + 1.6), 12.4, z), -1, 4.8 - 1.5 * (i % 2), 1.15) for i, z in enumerate(np.arange(-27, 12, 4.2))] + [dente((s * (W0 + 3.2), -.4, z), 1, 6.2 - 2. * (i % 2), 1.35, s) for i, z in enumerate(np.arange(-29, 8, 4.6))]
M.gruppo('denti', L_, chiuso=True)
for s in (-1, 1): p = M.pos(D0 - 3.5, s * 14, 25.5); M.pezzo(f'occhio del teschio {s}', palla(p, 2.5, 16, 12), 'brace', '#ff8a1e', chiuso=True); M.lume(M.pos(D0 - 9, s * 14, 25.5), '#ff7a1e', 16000, 2.2); M.lume(M.pos(D0 - 66, s * 26, 26), '#ffe6cc', 60000, 4.); M.lume(M.pos(D0 + 6, s * 9, 12.5), '#ffc090', 6000, 1.2)
for d in np.arange(756, 1016, 9.): # sotto passa l'anello: le costole che lo abbracciano restano lunghe, quelle che ci cadrebbero sopra si accorciano
    k = float(W(d)) / 18.4; q = np.concatenate([M.pos(np.full(4, d - 5.), s_ * k * np.array([27.4, 26., 23.6, 21.]), -1.7 - np.array([25., 28.5, 32.5, 35.8])) for s_ in (-1, 1)]); M.metti('Vertebra corta' if (M.vicino(q[:, 0], q[:, 2], q[:, 1], k=300, piano=13)[0] < .9).any() else 'Vertebra', *M.pos(d, 0, -1.7), float(M.verso(d)), k, alto=1.)
for a in np.arange(752, 1018, 90): M.nastro(f'sotto osso {int(a)}', a, min(a + 90, 1018), lambda d: (lambda w: (np.concatenate([-w - .9, -w * .6, w * .6, w + .9], 1), np.concatenate([-1.6 + 0 * w, -3.4 + 0 * w, -3.4 + 0 * w, -1.6 + 0 * w], 1)))(W(d)), 'osso', '#c89a70', passo=5, buchi=buco, chiuso=True, ombra=False)
lungo(758, 1012, 3.6, lambda d, s_, i: None if M.aperto(np.array([d]), np.array([s_ * float(W(d))]))[0] else M.metti('Spina', *lato(d, s_, .75, .3), float(M.verso(d)) + s_ * -math.pi / 2, R.uniform(.85, 1.25)))
L_ = []
for i, d in enumerate(np.arange(908, 994, 8.6)): # la gabbia delle costole
    u = np.linspace(0, 1, 18); w = float(W(d)) + 1.7; h_ = 19 + 2 * math.sin(i * .6)
    for s in (-1, 1): q = tubo(M.pos(d + 3 * np.sin(u * 3), s * w * (1 + .34 * np.sin(u * 2.7)) * np.cos(u * 1.52) ** .62, -1.6 + (h_ + 1.6) * np.sin(u * 1.55)), .5 + .75 * np.sin(np.pi * np.clip(u * .82 + .14, 0, 1)), 10); L_.append((q, 'osso', dipinge(q[0], (M.pos(d, 0, -2)[1], '#e8c8a0'), (M.pos(d, 0, 18)[1], '#fff6e0'))))
    q = piega((palla((0, h_ + .2, 2), np.array([3.4, 2.1, 3.]), 14, 10)), d); L_.append((q, 'osso', '#f4e0bc')); L_.append((piega(tubo([[0, h_ + 1, 2], [0, h_ + 6.5, 4.5]], [1.7, .5], 8), d), 'osso', '#fff0d0'))
M.gruppo('costole', L_, chiuso=True)
cd = np.linspace(760, 1016, 60); tail = tubo(M.pos(1000 + 14 * np.linspace(0, 1, 10), 0, -4 - 5 * np.linspace(0, 1, 10)), np.linspace(5, 2.2, 10), 12); dico('dinosauro')
# ================================================================ la caverna: colate di lava, colonne di basalto, geyser
LST = 8.8
def pende(nome, lungo_, x, y, z, k): # quello che pende sopra la strada resta alto almeno 14 metri
    e, _, hy = M.vicino(np.array([x]), np.array([z]), np.array([y]), piano=60); k = min(k, (y - float(hy[0]) - 14) / lungo_) if e[0] < 4 else k
    if k > .35: M.metti(nome, x, y + .6, z, R.uniform(0, 6), k)
def cade(cx, cz, ang, largo, y0, y1, stacco=1.): # una lingua che scende aderente alla parete; dice anche quanto resta lontana dalle strade
    ys, us = np.arange(y0, y1 - .1, -3.), np.linspace(-1, 1, 9); Yy, U = np.meshgrid(ys, us, indexing='ij'); s, c = math.sin(ang), math.cos(ang); ox, oz = cx + c * U * largo / 2, cz - s * U * largo / 2; y, _ = RG.giu(ox, oz, Yy, (s, 0, c)); g = np.where(np.isfinite(y), Yy - y, np.nan)
    e, _, hy = M.vicino((ox + s * np.nan_to_num(g, nan=60.)).ravel(), (oz + c * np.nan_to_num(g, nan=60.)).ravel(), Yy.ravel(), k=120, piano=13); strada = (e < 4) | (g.ravel() < 24); g = np.where(strada.reshape(g.shape), np.nan, g)
    if np.isnan(g).mean() > .3: return None, -1
    for k in range(9): v = g[:, k]; ok = np.isfinite(v); g[:, k] = np.interp(np.arange(len(v)), np.where(ok)[0], v[ok]) if ok.sum() > 3 else np.nanmedian(g)
    g = ndi.gaussian_filter(ndi.minimum_filter(g, 3), 1.1) - stacco; Pq = np.stack([ox + s * g, Yy, oz + c * g], -1); q = Pq.reshape(-1, 3); T_ = np.c_[M.T['x'], M.T['z']]; near = M.tree.query(q[:, [0, 2]], k=60); wl = M.T['wall'][near[1]]; hh = q[:, 1:2] - M.T['y'][near[1]]; largo_ = np.where((hh > -3) & (hh < 15), near[0] - wl, 99).min()
    return (Pq, U, Yy - y0, largo), float(largo_)
def colate(cx, cz, quante, y0, y1, spazio=.62):
    prove = [(a, R.uniform(11, 19)) for a in np.arange(0, 6.283, .1)]; buone = []
    for a, l_ in prove:
        f, e = cade(cx, cz, a, l_, y0 + R.uniform(-5, 5), y1)
        if f is not None and e > 2.5: buone.append((a, f))
    R.shuffle(prove); scelte = []
    for a, f in sorted(buone, key=lambda q: math.sin(q[0] * 7.3)):
        if len(scelte) < quante and all(abs((a - b_ + math.pi) % (2 * math.pi) - math.pi) > spazio for b_, _ in scelte): scelte.append((a, f))
    for a, (Pq, U, giu_, l_) in scelte:
        PF = griglia(Pq); n = normali(*PF); PF = PF if (n[:, 0] * -math.sin(a) + n[:, 2] * -math.cos(a)).sum() > 0 else (PF[0], PF[1][:, ::-1]); M.foto.append(dict(f='colata', g=telo(*PF, np.stack([U.ravel() * l_ / 2, giu_.ravel()], -1)), dati={})); [M.lume(q - [6 * math.sin(a), 0, 6 * math.cos(a)], '#ff8a3a', 8000, 3.) for q in Pq[4::9, 4]]
    dico('colate', len(scelte), 'su', len(buone))
colate(CX, CZ, 7, 0, LAVA1 - 1, .55); colate(-312, -50, 4, -14, LAVA2 - 1, .6)
calda = qui(725, 1930); semina(150, calda & PIANA & (ed > 2.2) & (QUOTA > -45) & LC, lambda i, x, y, z, n: M.metti(f'Esagoni {R.choice([1, 2, 2, 3])}', x, y - .4, z, R.uniform(0, 6), R.uniform(.7, 1.25), alto=R.uniform(.7, 1.6)), 6.)
semina(70, calda & SOFFITTO & (QUOTA > 24) & LC, lambda i, x, y, z, n: M.metti('Esagoni 4', x, y + 1.5, z, R.uniform(0, 6), R.uniform(.9, 1.6), alto=R.uniform(.8, 1.8)), 9.)
semina(60, calda & SOFFITTO & (QUOTA > 16) & LC, lambda i, x, y, z, n: pende(f'Stalattite {R.integers(1, 4)}', LST, x, y, z, R.uniform(1.2, 2.4)), 6.)
lungo(1030, 1900, 13, lambda d, s_, i: M.metti('Esagoni 2', *lato(d + R.uniform(-3, 3), s_, 2.6, -1.8), R.uniform(0, 6), R.uniform(.55, .85), alto=R.uniform(.6, 1.1)) if not M.aperto(np.array([d]), np.array([s_ * float(W(d))]))[0] and bool(CUT.libero(*lato(d, s_, 3)[[0, 2]][:, None], 5)[0]) else None)
# ================================================================ la scorciatoia: il golem di pietra
G0 = 113.; gb = lambda c, h_, n=2: scatola(c, h_, n=n)
golem = [('+', piega(q, G0, CUT)) for q in [uo((0, 12, 7), (17.5, 17, 14)), gb((0, 10, 5), (14.5, 14, 11)), uo((0, -4, 3), (15.5, 9, 13)), gb((0, 23.5, -5), (13.5, 2.6, 5.2)), uo((0, 16.5, -9.5), (2.9, 4.6, 4.2)), uo((0, -24, 16), (30, 22, 19)), gb((0, -3.6, -6), (11, 3.2, 5))]
    + due_(lambda s: uo((s * 13.6, 11, -4.5), (5.6, 6.6, 6))) + due_(lambda s: uo((s * 19, 15, 7), (5, 6, 6))) + due_(lambda s: uo((s * 31, -7, 14), (13, 12, 13))) + due_(lambda s: tubo(curva([[s * 34, -8, 11], [s * 36, -17, -6], [s * 24, -13, -17], [s * 14, -5, -21]], 14), np.linspace(7, 5, 14), 12))]
golem += [('-', in_cut(G0 - 26, min(G0 + 46, CUT.len + 6), arco(6.9, 11.2, -1.4), 3))] + [('-', piega(q, G0, CUT)) for q in due_(lambda s: uo((s * 6.8, 19, -11), (3.5, 2.5, 5)))]
GP, GF = scava(golem, .72, 0, None, 'golem'); GN = normali(GP, GF); GP = GP + GN * (.95 * noise(GP, 6.5, 161) + .5 * noise(GP, 2.6, 162))[:, None]; GP, GF = leggera(GP, GF, 9000); GC = GP[GF].mean(1); M.pezzo('golem', (GP, GF), np.where(noise(GC, 5.5, 164) + .10 * np.sin(GC[:, 1] * .4) > .12, 'basalto', 'roccia'), mix(col('#8a90b0'), col('#e4e4f4'), np.clip(.5 + .8 * noise(GP, 6, 163), 0, 1)[:, None]), chiuso=True, spigolo=28)
L_ = []
for s in (-1, 1):
    for j in range(4): q = piega(tubo(curva([[s * 14.4, -4, -23.5 + j * 2.7], [s * 12, 1.2, -23.8 + j * 2.7], [s * 9.2, 1.5, -24 + j * 2.7], [s * 7.6, -.3, -24 + j * 2.7]], 9), 1.32 - .1 * abs(j - 1.5), 8), G0, CUT); L_.append((q, 'roccia', '#c8cce0'))
    p = piega(uo((s * 6.8, 19, -9.3), (2.2, 1.6, 1.6), 16, 12), G0, CUT); M.pezzo(f'occhio del golem {s}', p, 'luce', '#ffb01e', chiuso=True); M.lume(CUT.at(G0 - 15, s * 7, 18.5), '#ffa01e', 7000, 1.4); M.lume(CUT.at(G0 + 8, s * 3, 9.5), '#ff7a2a', 2600, .8); M.lume(CUT.at(G0 - 26, s * 16, 24), '#d0d0ff', 16000, 2.)
    L_ += [(piega(gb((s * (5.9 - .2 * j), 10.9 - .9 * abs(s * 5.9) * 0, -8.6 + 3.6 * j), (1., 1.7, 1.2)), G0, CUT), 'osso', '#fff6e4') for j in range(3)]
L_ += [(piega(gb((x, 11.6, -8.9), (1., 1.35, .9)), G0, CUT), 'osso', '#fff6e4') for x in (-3.4, -1.2, 1.2, 3.4)]; M.gruppo('golem dita e denti', L_, chiuso=True)
for x, z, k in ((-8, 6, .8), (0, 9, 1.05), (8, 5, .75), (-13, 11, .6), (13, 12, .65), (3, 1, .55)): p = CUT.at(G0 + z, x, 26.5 - .03 * x * x); M.metti('Esagoni 1', *p, R.uniform(0, 6), k, alto=k * 1.2)
for m_ in (12, 40, 66): [M.lume(CUT.at(m_, s * 8, 6), '#ff8a3a', 3200, 1.) for s in (-1, 1)]
v = np.arange(-2, CUT.len + 2, 2.2)
for s in (-1, 1): PF = griglia(np.stack([CUT.at(v, s * (CUT.half + .3), -.2), CUT.at(v, s * (CUT.half + .45), .55 + .2 * np.sin(v * 1.7)), CUT.at(v, s * (CUT.half + 1.3), .5 + .2 * np.sin(v * 1.3 + 1)), CUT.at(v, s * (CUT.half + 2.4), -.9)], 1)); mc = np.repeat(v, 4)[PF[1]].mean(1); k = ((mc < lc['d'] + lc['pit'][0]) | (mc > lc['d'] + lc['pit'][1])) & (mc > 5) & (mc < CUT.len - 5); f = PF[1][k]; f = f if normali(PF[0], f)[:, 1].sum() > 0 else f[:, ::-1]; M.pezzo(f'orlo scorciatoia {s}', (PF[0], f), 'basalto', '#e0c8c0', chiuso=True)
dico('golem')
# ================================================================ il cuore che batte
cq = [uo((-10.5, 10, 0), (16.5, 17, 15)), uo((11.5, 11, 1), (16, 16, 15)), uo((0, -4, 0), (22.5, 19, 17)), uo((3, -17, 0), (14, 15, 12.5)), uo((6.5, -28, 0), (6.5, 8.5, 6.5)), tubo(curva([[4, 18, 0], [5, 33, 2], [-4, 39.5, 2], [-15, 34, 0], [-18, 25, -2]], 18), 5.6, 14), tubo([[14, 18, -4], [16.5, 41, -7]], [4.8, 4.2], 14), tubo(curva([[-5, 18, 6], [-8, 30, 10], [-15, 35, 15]], 9), [4.4, 4.2, 4, 3.8, 3.7, 3.6, 3.5, 3.4, 3.3], 12)]
QP, QF = fondi(cq, 1.15, 3, lambda p, n: .75 * noise(p, 7, 171) + .34 * noise(p, 2.6, 172), 8000); QR = Raggi(QP, QF); QC = QP[QF].mean(1); L_ = [((QP, QF[k]), m, mix(col('#ff5a4a'), col('#c01a34'), np.clip(.5 + .9 * noise(QP, 11, 173), 0, 1)[:, None])) for k, m in ((noise(QC, 6, 174) <= .30, 'pelle'), (noise(QC, 6, 174) > .30, 'basalto'))]
def vena_(a0, y0, y1, giro_, r0, seme):
    u = np.linspace(0, 1, 26); a = a0 + giro_ * u + .16 * np.sin(u * 9 + seme); y = y0 + (y1 - y0) * u; ax = 3 * np.clip(-y / 28, 0, 1.6); t_ = np.array([(lambda q: float(yy - q[0].item()))(QR.giu(np.array([x_]), np.array([0.]), np.array([yy]), (math.sin(aa), 0, math.cos(aa)))) for x_, yy, aa in zip(ax, y, a)]); t_ = np.where(np.isfinite(t_) & (t_ < 40), t_, np.nan); t_ = np.interp(u, u[np.isfinite(t_)], t_[np.isfinite(t_)]); return np.stack([ax + np.sin(a) * (t_ + .15), y, np.cos(a) * (t_ + .15)], -1), r0 * (1 - .8 * u)
for i, a0 in enumerate(np.arange(11) * .571):
    C_, r_ = vena_(a0, 19 - 4 * (i % 3), -30 + 5 * (i % 3), .5 * (-1) ** i, 1.15, i); L_.append((tubo(C_, r_, 7, False), 'brace', '#ff6a1e')); q = C_[9]; a1 = a0 + .5 * (-1) ** i * .35
    for g_ in (.7, -.8): C2, r2 = vena_(a1, q[1], q[1] - 15, g_, .6, i + 5); L_.append((tubo(C2, r2, 6, False), 'brace', '#ff8a2a'))
M.vivo('fermo', 'Cuore', L_, [dict(x=CX, y=CY, z=CZ)], moto='cuore', lontano=None, lungo=70)
L_ = []
for i, (p0_, a, y1) in enumerate((((-18, 24, -2), 5.1, 4), ((16.5, 38, -7), 1.2, 14), ((-15, 34, 15), 5.9, 10), ((5, 34, 0), 2.7, 16), ((-4, 38, 2), 3.9, 12))): # le arterie, fino alla roccia
    y, _ = RG.giu(np.array([CX]), np.array([CZ]), np.array([CY + 60. + y1]), (math.sin(a), 0, math.cos(a))); g_ = float(CY + 60 + y1 - y[0]) if np.isfinite(y[0]) else 110.; g_ = min(g_, 150.) + 5; e_ = np.array([CX + math.sin(a) * g_, CY + 60 + y1, CZ + math.cos(a) * g_]); s0 = np.array([CX, CY, CZ]) + p0_; C_ = curva([s0, s0 + (e_ - s0) * .22 + [0, 16, 0], s0 + (e_ - s0) * .62 + [0, 9 + 5 * math.sin(i * 2), 0], e_], 30); r_ = np.linspace(3.6, 6.2, 30) * (1 + .07 * np.sin(np.arange(30) * 1.9)); L_.append((tubo(C_, r_, 14), 'pelle', '#d8323c')); u_, v_ = terna(np.gradient(C_, axis=0)); an = np.arange(30) * .42 + i
    for f0 in (0, 2.1, 4.2): L_.append((tubo(C_ + (u_ * np.cos(an + f0)[:, None] + v_ * np.sin(an + f0)[:, None]) * (r_ + .1)[:, None], .55, 6, False), 'brace', '#ff6a1e'))
M.gruppo('arterie', L_, chiuso=True)
sco = masso(40, (3., 2.2, 2.6), tri=260); M.vivo('dondola', 'Scogli sospesi', [(sco, 'basalto', '#e8d0c8')], [dict(x=round(CX + r_ * math.cos(a), 1), y=round(y, 1), z=round(CZ + r_ * math.sin(a), 1), g=round(a, 2), h=1.6, a=.10, s=round(s, 2)) for a, r_, y, s in zip(np.arange(26) * 2.4, R.uniform(38, 54, 26), R.uniform(-92, -34, 26), R.uniform(.5, 1.7, 26))], lontano=None, max=330)
dico('cuore')
# ================================================================ il geode: cristalli in ogni verso, e prismi giganti che lo attraversano
TINTE = ['#c08aff', '#8ad8ff', '#ff9af0', '#a8b0ff', '#e0c8ff', '#7affea']
def cristalli(i, x, y, z, n, k=1.):
    t_ = TINTE[int(np.clip((math.sin(x * .06 + z * .05) * .5 + .5) * 4 + R.uniform(-1, 1.9), 0, 5))]; g_ = k * R.uniform(.55, 1.5); o = n * .5
    if n[1] > .55: M.metti(f'Cristallo su {R.integers(1, 3)}', x - o[0], y - o[1], z - o[2], R.uniform(0, 6), g_, tinta=t_)
    elif n[1] < -.45: M.metti('Cristallo giu', x - o[0], y - o[1], z - o[2], R.uniform(0, 6), g_ * 1.2, tinta=t_)
    else: M.metti(f'Cristallo lato {R.integers(1, 3)}', x - o[0], y - o[1], z - o[2], math.atan2(n[0], n[2]), g_, tinta=t_)
gz = qui(2020, 2192) & (c_[:, 1] < -14); semina(230, gz & (ed > 1.6) & ((QUOTA > 13) | (ed > 2.5)) & LC, cristalli, 3.4); semina(60, gz & (ed > 7), lambda *q: cristalli(*q, k=2.1), 8.); semina(46, qui(1915, 2020) & (ed > 1.4) & (QUOTA < 14), lambda *q: cristalli(*q, k=.7), 5.)
L_ = []
for i, (d, s0, s1, y0, y1, r_) in enumerate(((2050, -1, 1, 4, 30, 2.4), (2074, 1, -1, -2, 34, 3.), (2098, -1, 1, 8, 26, 2.), (2112, 1, -1, 2, 38, 2.7), (2132, -1, 1, -4, 33, 3.1), (2152, 1, -1, 5, 27, 2.2))): # da una parete all'altra, sopra la strada
    a, b1 = M.pos(d, s0 * (float(W(d)) + 24), y0), M.pos(d + R.uniform(-14, 14), s1 * (float(W(d)) + 20), y1); v_ = b1 - a; t_ = TINTE[i % 6]; q = prisma(a, v_, np.linalg.norm(v_), r_, 6, .93); pt = a + v_ * np.linspace(0, 1, 40)[:, None]; e, _, hy = M.vicino(pt[:, 0], pt[:, 2], pt[:, 1], piano=60); basso = (e < 1) & (pt[:, 1] - hy < 11.5 + r_)
    if basso.any(): q = (q[0] + [0, float((11.5 + r_ - (pt[:, 1] - hy))[basso].max()), 0], q[1])
    L_.append((q, 'cristallo', t_)); L_.append((prisma(q[0][:6].mean(0), v_, np.linalg.norm(v_) * .98, r_ * .42, 6, .93), 'luce', mix(col(t_), col('#ffffff'), .4)))
    for u in (.2, .5, .8): M.lume(q[0][:6].mean(0) + v_ * u + [0, -r_ - 2.5, 0], t_, 7000, 2.)
M.gruppo('prismi', L_, chiuso=True, spigolo=20)
for d in np.arange(2030, 2180, 14): [M.lume(lato(d, s_, 7, 5), TINTE[int(d / 14 + s_) % 6], 5200, 1.4) for s_ in (-1, 1)]
lungo(2036, 2178, 6.5, lambda d, s_, i: M.metti(f'Cristallo su {1 + i % 2}', *lato(d, s_, 1.6, -.4), R.uniform(0, 6), R.uniform(.22, .42), tinta=TINTE[i % 6])); lf = next(l for l in M.S.leaps if l['kind'] == 'fossato' and 1800 < l['d'] < 1920); g_ = np.linspace(lf['d'] + lf['pit'][0] - 2.5, lf['d'] + lf['pit'][1] + 2.5, 7); Dg, Lg = np.meshgrid(g_, np.linspace(-1, 1, 15), indexing='ij'); PF = griglia(M.pos(Dg, Lg * (W(Dg) + 1.5), -3.1)); PF = PF if normali(*PF)[:, 1].sum() > 0 else (PF[0], PF[1][:, ::-1]); M.foto.append(dict(f='lava', g=telo(*PF, PF[0][:, [0, 2]]), dati={})) # il fossato di lava prima del geode
for l_ in (-9, 0, 9): M.lume(M.pos((g_[0] + g_[-1]) / 2, l_, .5), '#ff8a3a', 5000, 2.)
dico('geode')
# ================================================================ la foresta di funghi e il lago
fz = qui(2186, 2690) & (c_[:, 1] < -20)
def fungone(i, x, y, z, n): k = int(R.choice([1, 1, 2, 2, 3, 4, 4])); s_ = R.uniform(.8, 1.2); h_ = FU[k - 1][1] * s_; M.metti(f'Fungo {k}', x, y - .3, z, R.uniform(0, 6), s_); M.lume((x, y + h_ * .72, z), FU[k - 1][4], 900 * FU[k - 1][2] * s_, 1.6) if i % 2 else None
semina(74, fz & PIANA & (ed > 6.5) & (QUOTA < 10), fungone, 9.5); semina(120, fz & PIANA & (ed > 2.2) & (QUOTA < 12), lambda i, x, y, z, n: M.metti(f'Funghetti {R.integers(1, 4)}', x, y - .15, z, R.uniform(0, 6), R.uniform(.7, 1.6)), 4.)
semina(230, fz & PIANA & (ed > 1.8), lambda i, x, y, z, n: M.metti('Felce scura', x, y, z, R.uniform(0, 6), R.uniform(.6, 1.3)), 2.6); semina(90, fz & SOFFITTO & (QUOTA > 14), lambda i, x, y, z, n: pende(f'Stalattite {R.integers(1, 4)}', LST, x, y, z, R.uniform(1., 2.6)), 5.); semina(36, fz & PIANA & (ed > 4), lambda i, x, y, z, n: M.metti(f'Stalagmite {R.integers(1, 4)}', x, y - .3, z, R.uniform(0, 6), R.uniform(1., 2.1)), 7.)
lungo(2200, 2690, 17, lambda d, s_, i: M.metti(f'Funghetti {1 + i % 3}', *lato(d + R.uniform(-4, 4), s_, 1.8, -.4), R.uniform(0, 6), R.uniform(.8, 1.3)))
for d in np.arange(2210, 2690, 26): M.lume(lato(d, (-1) ** int(d / 26), 4, 11), ('#9affe8', '#c0a8ff', '#ffb8e0')[int(d / 26) % 3], 34000, 2.5)
def lumaca(): sp = np.linspace(0, 1, 60); a = sp * 15; r_ = 1.75 * (1 - sp) ** .8; g_ = tubo(np.stack([.1 * sp, 2.1 + r_ * np.sin(a) * .8, -.5 + r_ * np.cos(a) * .8], -1), .18 + .92 * (1 - sp) ** .9, 9); c_1 = tubo(curva([[0, .25, -3.2], [0, .45, -1], [0, .6, 1.4], [0, 1.5, 2.6], [0, 2.4, 3.]], 16), np.r_[np.linspace(.12, .85, 7), np.linspace(.85, .5, 9)], 10); return [(g_, 'brace', mix(col('#ff8ad0'), col('#8affea'), np.clip(.5 + .5 * np.sin(np.arange(len(g_[0])) * .02), 0, 1)[:, None]) * .7), (c_1, 'pelle', '#d8f0e8')] + [(tubo([[s_ * .2, 2.6, 3.], [s_ * .5, 3.9, 3.4]], .07, 5), 'pelle', '#d8f0e8') for s_ in (-1, 1)] + [(palla((s_ * .5, 4., 3.4), .2, 8, 6), 'luce', '#fff8b0') for s_ in (-1, 1)]
lu = []
semina(9, fz & PIANA & (ed > 9) & (ed < 30) & (QUOTA < 6), lambda i, x, y, z, n: lu.append(dict(x=round(x, 1), y=round(y + .1, 1), z=round(z, 1), r=2.2, v=.35 * (-1) ** i, f=i * .9, h=0, s=round(R.uniform(1., 1.9), 2))), 16.); M.vivo('nuota', 'Lumaca', lumaca(), lu, lontano=.4, max=230) if lu else None
dico('funghi')
# ================================================================ la voragine: cascate, liane, radici, uccelli preistorici
def velo_(cx, cz, r_, a0, largo, y0, y1, **dati): us = np.linspace(-1, 1, 13); ys = np.arange(y0, y1 - .1, -4.); Yy, U = np.meshgrid(ys, us, indexing='ij'); A = a0 + U * largo / 2 / r_; rr = r_ - 1.4 * (1 - U * U) - .02 * (y0 - Yy); PF = griglia(np.stack([cx + np.sin(A) * rr, Yy, cz + np.cos(A) * rr], -1)); M.foto.append(dict(f='velo', g=telo(*PF, np.stack([(U.ravel() + 1) * largo / 2, (Yy - y0).ravel()], -1)), dati=dict(largo=largo, **dati)))
for a0, l_, r_ in ((2.62, 17, SR - 4), (.4, 9, SR - 3), (4.7, 12, SR - 3.5)): x, z = SX + math.sin(a0) * (r_ + 14), SZ + math.cos(a0) * (r_ + 14); velo_(SX, SZ, r_, a0, l_, float(alto(np.array([x]), np.array([z]))[0]) - 1.5, LAGO2 - .5, sotto='#5aa8b8', sopra='#f0fffa')
lf = next(l for l in M.S.leaps if l['kind'] == 'fossato' and 2900 < l['d'] < 3100); df = lf['d'] + (lf['pit'][0] + lf['pit'][1]) / 2; w = float(W(df)) + 1.5; us = np.linspace(-1, 1, 15); ys = np.arange(19, -24, -3.); Yy, U = np.meshgrid(ys, us, indexing='ij'); PF = griglia(M.pos(df + .5 * np.sin(U * 5), U * w, Yy)); M.foto.append(dict(f='velo', g=telo(*PF, np.stack([(U.ravel() + 1) * w, (Yy - 19).ravel()], -1)), dati=dict(largo=2 * w, sotto='#6ab8c4', sopra='#f4fffc', forza=.55))) # la cascata che si buca saltando
for d in np.arange(2716, 3264, 5.):
    s_ = min((-1, 1), key=lambda s: float(np.hypot(*(lato(d, s, 3) - [SX, 0, SZ])[[0, 2]]))); p = lato(d, s_, R.uniform(1.6, 4.2), 5.); up, _ = RG.giu(p[0:1], p[2:3], p[1:2], (0, 1, 0)); t_ = float(p[1] - up[0]) if np.isfinite(up[0]) else 99
    if t_ < 15 and abs(d - df) > 12: M.metti(f'Liana {R.integers(1, 3)}', p[0], p[1] + t_ + .3, p[2], R.uniform(0, 6), R.uniform(.7, 1.05))
vz = qui(2690, 3300) & (c_[:, 1] < 2); semina(240, vz & PIANA & (ed > 1.4), lambda i, x, y, z, n: M.metti(R.choice(['Felcione 1', 'Felcione 2']), x, y - .1, z, R.uniform(0, 6), R.uniform(.7, 1.5)), 2.6); semina(60, vz & SOFFITTO & (QUOTA > 12), lambda i, x, y, z, n: M.metti('Liana 1', x, y + .4, z, R.uniform(0, 6), R.uniform(.45, .8)), 6.); semina(40, vz & PIANA & (ed > 2), lambda i, x, y, z, n: M.metti(f'Fiore {R.integers(1, 4)}', x, y - .1, z, R.uniform(0, 6), R.uniform(1., 1.8)), 5.)
def rettile(): # pterosauro
    k = np.linspace(-1, 1, 15); q = np.abs(k); C0 = np.stack([k * 5.2, .5 * np.sin(q * 2.6), .9 - 1.5 * q + 1.1 * np.sin(q * 3.1)], -1); C1 = np.stack([k * 5.2 * (.9 + .1 * q), .3 * np.sin(q * 2.6), -1.9 + 1.1 * q - .55 * np.abs(np.sin(q * 7))], -1); al = griglia(np.stack([C0, (C0 + C1) / 2 + [0, .12, 0], C1], 1)); return [(al, 'pelle', np.repeat(mix(col('#e8a05a'), col('#8a3a4a'), q[:, None]), 3, 0)), (tubo(C0, .15, 5, False), 'pelle', '#6a3a3a'), (tubo([[0, 0, -2.4], [0, .05, -.6], [0, .1, .8], [0, .5, 1.7]], [.08, .46, .5, .3], 8), 'pelle', '#d89a5a'), (tubo(curva([[0, .55, 1.5], [0, .72, 2.3], [0, .55, 4.1]], 8), np.linspace(.40, .05, 8), 7), 'pelle', '#ffc83a'), (tubo([[0, .8, 2.2], [0, 1.6, .7]], [.26, .05], 6), 'pelle', '#e8453a')]
M.vivo('nuota', 'Pterosauro', rettile(), [dict(x=SX, y=y, z=SZ, r=r_, v=v_, f=f_, h=4., s=s_) for y, r_, v_, f_, s_ in ((-6, 30, 11, 0, 1.1), (-22, 36, 10, 2, .9), (-40, 28, -10, 4, 1.), (12, 40, 12, 1, 1.4))] + [dict(x=150., y=62., z=-170., r=70., v=14., f=0., h=8., e=.8, s=2.1), dict(x=40., y=84., z=20., r=110., v=15., f=2., h=9., e=.7, s=2.3), dict(x=170., y=52., z=-130., r=52., v=-13., f=4., h=6., s=1.7)], moto='ali', ombra=True, lontano=None)
dico('voragine')
# ================================================================ la giungla e le colline
fuori_z = lambda a, b_: sopra & PIANA & ((dd > a) & (dd < b_)); gi = fuori_z(3255, 3660) & (np.hypot(c_[:, 0] - SX, c_[:, 2] - SZ) > SR + 13)
def bestia(d, s_, oltre, k, storto): p = lato(d, s_, oltre); y = suolo(p[0], p[2], p[1] + 45); return dict(x=round(float(p[0]), 1), y=round(y + 9.3 * k, 1), z=round(float(p[2]), 1), g=round(float(M.verso(d)) - s_ * math.pi / 2 + storto, 2), s=k)
VERDI, AZZURRI = [bestia(3446, 1, 12, .84, .5), bestia(3582, -1, 13, .92, -.4), bestia(3330, 1, 15, .5, .3)], [bestia(3392, 1, 14, .80, -.5), bestia(3520, 1, 13, 1., .35), bestia(3498, 1, 16, .42, -.6)]; bl = cKDTree(np.array([[q['x'] + t * math.sin(q['g']), q['z'] + t * math.cos(q['g'])] for q in VERDI + AZZURRI for t in (-18, -9, 0, 9)])); gi = gi & (bl.query(c_[:, [0, 2]])[0] > 13)
semina(95, gi & (ed > 7) & (ed < 95), lambda i, x, y, z, n: M.metti(f'Gigante {R.integers(1, 3)}', x, y - .5, z, R.uniform(0, 6), R.uniform(.8, 1.4)), 8.5); semina(150, gi & (ed > 3.2) & (ed < 60), lambda i, x, y, z, n: M.metti(f'Palma {R.integers(1, 3)}', x, y - .3, z, R.uniform(0, 6), R.uniform(.75, 1.25)), 4.6); semina(330, gi & (ed > 1.8) & (ed < 34), lambda i, x, y, z, n: M.metti(f'Felcione {R.integers(1, 3)}', x, y - .1, z, R.uniform(0, 6), R.uniform(.7, 1.5)), 2.4); semina(110, gi & (ed > 1.8) & (ed < 26), lambda i, x, y, z, n: M.metti(f'Fiore {R.integers(1, 4)}', x, y - .1, z, R.uniform(0, 6), R.uniform(1., 1.9)), 3.)
colli = sopra & (n_[:, 1] > .74) & ((dd < 176) | (dd > 3660)); vuoto_ = np.hypot(c_[:, 0] - tp[0], c_[:, 2] - tp[2]) > 20; casa_ = cKDTree(np.array([[q[0], q[2]] for k in ('Baracca 1', 'Baracca 2', 'Baracca 3', 'Serbatoio') for q in M.liste[k]])).query(c_[:, [0, 2]])[0] > 12
semina(190, colli & (ed > 26) & (ed < 190) & vuoto_ & casa_, lambda i, x, y, z, n: M.metti(R.choice(['Abete', 'Abete', 'Albero 1', 'Albero 2']), x, y - .3, z, R.uniform(0, 6), R.uniform(.9, 1.7)), 9.); semina(150, sopra & (n_[:, 1] > .74) & (ed > 95) & (vulc > 130), lambda i, x, y, z, n: M.metti(R.choice(['Abete', 'Albero 1', 'Gigante 2']), x, y - .3, z, R.uniform(0, 6), R.uniform(1., 1.6)), 13.); semina(60, colli & (ed > 16) & (ed < 80) & vuoto_, lambda i, x, y, z, n: M.metti(f'Sasso {R.integers(1, 4)}', x, y - .3, z, R.uniform(0, 6), R.uniform(.8, 2.2)), 7.)
def sauro(seme, c0, c1): # l'origine sta nel ventre: collo e coda ondeggiano, le zampe no
    co = curva([[0, .6, 5.5], [0, 4.2, 10], [0, 10.5, 13], [0, 16.5, 15], [0, 19.6, 18]], 18); cd_ = curva([[0, .8, -5.5], [0, -.4, -11], [0, -3.2, -17], [0, -4.6, -24]], 14); b_ = fondi([uo((0, 0, 0), (4.3, 4.4, 7.6)), tubo(co, np.linspace(2.6, 1.05, 18), 14), tubo(cd_, np.linspace(2.7, .18, 14), 12), uo((0, 19.9, 19.2), (1.35, 1.25, 2.4)), uo((0, 19.4, 21), (1.05, .85, 1.5))] + [tubo(curva([[s_ * 2.7, -1, z], [s_ * 3.3, -5, z + .4], [s_ * 3.2, -9.6, z]], 8), np.linspace(1.75, 1.25, 8), 12) for s_ in (-1, 1) for z in (-4.2, 4.2)], .52, 3, lambda p, n: .10 * noise(p, 1.6, seme), 3200); y, z = b_[0][:, 1], b_[0][:, 2]; ven = np.clip(-normali(*b_)[:, 1] * 1.4 + .1, 0, 1)[:, None]; st = np.clip(np.sin(z * 1.25 + y * .55) * 3 - 1.4, 0, 1)[:, None] * np.clip(normali(*b_)[:, 1:2] + .55, 0, 1)
    return [(b_, 'pelle', mix(mix(mix(col(c0), col(c1), np.clip(.5 + .7 * noise(b_[0], 5, seme), 0, 1)[:, None]), col('#ff9a4a'), st * .8), col('#f8ecc0'), ven))] + [(palla((s_ * 1.18, 20.5, 19.6), .34, 10, 8), 'piano', '#fffaf0') for s_ in (-1, 1)] + [(palla((s_ * 1.40, 20.52, 19.72), .20, 8, 6), 'piano', '#201820') for s_ in (-1, 1)]
def saurino(): b_ = fondi([uo((0, 1.35, 0), (.42, .5, .95)), tubo(curva([[0, 1.5, .7], [0, 2.1, 1.15], [0, 2.55, 1.35]], 7), np.linspace(.32, .22, 7), 9), uo((0, 2.68, 1.68), (.24, .25, .52)), tubo(curva([[0, 1.4, -.7], [0, 1.5, -1.7], [0, 1.75, -2.8]], 8), np.linspace(.32, .04, 8), 8)] + [tubo(curva([[s_ * .3, 1.2, -.1], [s_ * .42, .75, .35], [s_ * .42, .32, -.2], [s_ * .42, .05, .15]], 9), np.linspace(.26, .11, 9), 8) for s_ in (-1, 1)], .10, 1, None, 900); return [(b_, 'pelle', dipinge(b_[0], (.1, '#ffe08a'), (1.2, '#ff8a3a'), (2.8, '#d8402a')))] + [(palla((s_ * .20, 2.78, 1.72), .09, 7, 5), 'piano', '#201820') for s_ in (-1, 1)]
l_ = []
for d, s_, o_ in ((3330, 1, 15), (3500, -1, 15), (3620, 1, 14)): p = lato(d, s_, o_); y = suolo(p[0], p[2], p[1] + 30); [l_.append(dict(x=round(float(p[0]), 1), y=round(y + .05, 1), z=round(float(p[2]), 1), r=round(5.5 + .8 * (j % 3), 1), v=7.5, f=round(j * .62, 2), h=0, s=round(R.uniform(.9, 1.3), 2))) for j in range(5)]; M.metti('Nido', p[0], y, p[2], 0, 1.5)
M.vivo('nuota', 'Dinosaurini', saurino(), l_, moto='zampe', ombra=True, lontano=.4, max=260)
M.vivo('fermo', 'Dinosauro verde', sauro(1, '#3fa86a', '#8ad05a'), VERDI, moto='braccio', ombra=True, lontano=.3, vicino=130); M.vivo('fermo', 'Dinosauro azzurro', sauro(2, '#3a8ab8', '#6ad0c8'), AZZURRI, moto='braccio', ombra=True, lontano=.3, vicino=130)
for i, d in enumerate((3310, 3372, 3438, 3492, 3560, 3622)): # radici giganti: escono da terra, scavalcano la strada e tornano giu', con le liane che pendono
    s_ = (-1) ** i; w = float(W(d)) + 7; u = np.linspace(-1, 1, 27); h_ = R.uniform(17.5, 21); lat = s_ * u * (w + 5 * (1 - u * u)); y = -3 + (h_ + 3) * np.clip(1 - np.abs(u) ** 3.2, 0, 1) ** .8 + 1.1 * np.sin(u * 7 + i) * (1 - u * u); C_ = M.pos(d + 9 * np.sin(u * 1.7 + i) + 2 * np.sin(u * 8), lat, y); r_ = (1.5 + 1.3 * np.abs(u + .25) ** 1.6) * (1 + .10 * np.sin(np.arange(27) * 1.7)); M.pezzo(f'radice gigante {i}', tubo(C_, r_, 11), 'tronco', '#e8c8a0')
    t_ = np.linspace(0, 1, 20); q = C_[4:24]; e_, v_ = terna(np.gradient(q, axis=0)); a_ = t_ * 11 + i; M.pezzo(f'radice avvolta {i}', tubo(q + (e_ * np.cos(a_)[:, None] + v_ * np.sin(a_)[:, None]) * (r_[4:24] + .1)[:, None], np.linspace(.6, .3, 20), 7), 'tronco', '#c8e0a0')
    for q in C_[7:-7:2]: M.metti('Liana 2', q[0], q[1] - .4, q[2], R.uniform(0, 6), R.uniform(.45, .62))
dico('giungla')
# ================================================================ la trivella che gira: dalla testa coi denti fino alla stazione
def spira(r0, r1, h, a0, da, n=14): k = np.linspace(0, 1, n); a = a0 + da * k; q = np.stack([np.stack([r * np.cos(a + o), r * np.sin(a + o), h * k], -1) for r, o in ((r0, 0), (r1, .035), (r0, .07))], 1); return fuori(*griglia(q))
RT = 27.4; PASSO = 12.; anello = [(fuori(*griglia(np.stack([np.stack([r * np.cos(a := np.linspace(0, 6.2832, 49)), r * np.sin(a), 0 * a + z], -1) for r, z in ((RT, -.8), (RT - .9, -.8), (RT - .9, .8), (RT, .8))]))), 'ferro', '#e8a83a')] + [(spira(RT, RT - 2.4, PASSO, i * 1.0472, 1.0472), 'ferro', ('#ffc04a', '#c8d0d4')[i % 2]) for i in range(6)] + [(uo(((RT - 1.) * math.cos(a), (RT - 1.) * math.sin(a), 0), (.5, .5, .9), 8, 6), 'luce', '#ffe08a') for a in np.arange(6) * 1.0472 + .3]
def su_strada(d, su_=6.): p = M.pos(d, 0, su_); return dict(x=round(float(p[0]), 2), y=round(float(p[1]), 2), z=round(float(p[2]), 2), g=round(float(M.verso(d)), 4), i=round(-math.atan2(float(M.v('y', d + 6) - M.v('y', d - 6)), 12.), 4))
M.vivo('gira', 'Trivella', anello, [dict(**su_strada(d), v=.55) for d in np.arange(3664, 3792, PASSO)], ombra=True, lontano=None, max=420)
pro = [(26.4, 3.5), (27.5, 0), (31.5, .8), (36.5, 4.5), (38, 8.5), (34, 9.5), (28.2, 9.5)]; fr = tornio(pro, 48); fr = (np.stack([fr[0][:, 0], fr[0][:, 2], fr[0][:, 1]], -1), fr[1]); fr = fuori(*fr); testa_ = [(fr, 'ferro', '#b8bcc0')]
for r, z, n, l_1, o in ((28.8, .5, 18, 4.6, 0), (32.2, 1.6, 22, 4.4, .14), (35.8, 4.6, 26, 4., 0)):
    for a in np.arange(n) / n * 2 * np.pi + o: c, s = math.cos(a), math.sin(a); testa_.append((tubo([[r * c, r * s, z + .6], [r * c - .5 * s, r * s + .5 * c, z - l_1 * .55], [r * c - 1.3 * s, r * s + 1.3 * c, z - l_1]], [1.25, .85, .06], 6), 'ferro', '#ffcf4a'))
testa_ += [(uo((30.4 * math.cos(a), 30.4 * math.sin(a), .6), (.8, .8, .8), 9, 7), 'luce', '#ff7a2a') for a in np.arange(9) * .698]
M.vivo('gira', 'Fresa', testa_, [dict(**su_strada(3650), v=.55)], ombra=True, lontano=None, max=620)
L_ = [] # il guscio fermo, con le finestre
for j, d in enumerate(np.arange(3660, 3798, 6.)):
    a = np.linspace(-.12, math.pi + .12, 21)
    for i in range(20):
        if (i % 5) in (1, 2, 3) and j % 4 in (1, 2): continue
        q = np.array([M.pos(d + z, (RT + r) * math.cos(aa), 6 + (RT + r) * math.sin(aa)) for r in (1.2, 2.) for aa in (a[i], a[i + 1]) for z in (0, 6.)]); F_ = [[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6]]; L_.append((fuori(q, np.array(F_)), 'ferro', TONO('#e86a3a' if (i // 5) % 2 else '#f0b040', .06)))
for d in np.arange(3660, 3800, 24.): a = np.linspace(-.15, math.pi + .15, 27); L_.append((tubo(np.stack([M.pos(d, (RT + 2.) * math.cos(v), 6 + (RT + 2.) * math.sin(v)) for v in a]), 1., 6), 'ferro', '#5a6068'))
a = np.linspace(-.2, math.pi + .2, 29); L_.append((tubo(np.stack([M.pos(3799, (RT + 1.) * math.cos(v), 6 + (RT + 1.) * math.sin(v)) for v in a]), 1.8, 8), 'ferro', '#ffb02a')); M.gruppo('guscio', L_)
for v in np.arange(9) * .39 + .02: M.pezzo(f'lume guscio {v:.2f}', palla(M.pos(3797, (RT - .9) * math.cos(v), 6 + (RT - .9) * math.sin(v)), .8, 9, 7), 'luce', '#fff0b0')
dico('trivella')
# ================================================================ il vulcano: lago di fuoco nel cratere, colate sui fianchi, fumo
VX, VZ = CX - 10, CZ - 6; a = np.linspace(0, 2 * np.pi, 41); rr = np.linspace(0, 1, 7); Rr, A = np.meshgrid(rr, a, indexing='ij'); PF = griglia(np.stack([VX + 36 * Rr * np.cos(A), 0 * A + 136, VZ + 36 * Rr * np.sin(A)], -1)); PF = PF if normali(*PF)[:, 1].sum() > 0 else (PF[0], PF[1][:, ::-1]); M.foto.append(dict(f='lava', g=telo(*PF, PF[0][:, [0, 2]]), dati={}))
for a0, lung, l_ in ((1.35, 150, 13), (.65, 120, 9), (2.1, 130, 10), (3.6, 110, 9), (5.2, 125, 11)):
    r_ = np.arange(30, 30 + lung, 5.); ca = a0 + .16 * np.sin(r_ * .045 + a0 * 3); us = np.linspace(-1, 1, 7); Rr, U = np.meshgrid(r_, us, indexing='ij'); Cc = np.broadcast_to(ca[:, None], Rr.shape); lw = l_ / 2 * (1 + .25 * np.sin(Rr * .07 + a0)); x, z = VX + np.sin(Cc) * Rr + np.cos(Cc) * U * lw, VZ + np.cos(Cc) * Rr - np.sin(Cc) * U * lw; y, _ = RG.giu(x, z, 260.); y = np.where(np.isfinite(y), y, alto(x, z)); y = np.where(Rr < 40, np.maximum(y, 137.), y); y = ndi.maximum_filter(y, 3) + .5 - .9 * np.abs(U) ** 3; PF = griglia(np.stack([x, y, z], -1)); PF = PF if normali(*PF)[:, 1].sum() > 0 else (PF[0], PF[1][:, ::-1]); M.foto.append(dict(f='colata', g=telo(*PF, np.stack([U.ravel() * lw.ravel(), -Rr.ravel()], -1)), dati={}))
M.gioco.append(dict(a='natura', p='Nuvola', l=[[round(VX + 34 * k * math.sin(k * 2.1) + 50 * k * k, 1), round(150 + 150 * k, 1), round(VZ + 30 * k * math.cos(k * 1.7), 1), round(k * 5, 2), round(.7 + 1.9 * k, 2), round(.8 + 1.7 * k, 2), c] for k, c in zip(np.linspace(0, 1, 11), ('#8a5a52', '#7a5a58', '#7a6466', '#84706f', '#8c7a7c', '#968688', '#a09294', '#aa9ea0', '#b4aaac', '#beb6b8', '#c8c2c4'))]))
# ================================================================ scintille, lucciole, vapori, raggi
B = []; ind = {id(l): i for i, l in enumerate(M.S.leaps)}
for l in M.S.leaps:
    if l['kind'] == 'geyser': p = M.pos(l['d'] + l['r'], l['lat'], .3); B += [[*p.round(2), 17, 1.6, 150, 26, .62, '!#ff8a2a', ind[id(l)]], [*p.round(2), 13, 1., 70, 22, .9, '!#ffd06a', ind[id(l)]], [*p.round(2), 2.4, 1.2, 14, 2.6, .3, '!#ff6a1e']]; M.lume(p + [0, 2.5, 0], '#ff8a3a', 3600, 1.)
for a in np.arange(8) * .785: B.append([round(CX + 58 * math.cos(a), 1), LAVA1, round(CZ + 60 * math.sin(a), 1), 58, 24, 60, 7, .42, '!#ff7a2a'])
for x, z in ((-380, -50), (-330, -90), (-280, -60), (-240, -20)): B.append([x, LAVA2, z, 44, 20, 44, 6, .38, '!#ff7a2a'])
for d in np.arange(2210, 2690, 34): p = M.pos(d, 0, 1.); B.append([*p.round(1), 15, 22, 34, .9, .26, ('!#8affe0', '!#c8a8ff', '!#ffe08a')[int(d / 34) % 3]])
for d in (2050, 2090, 2130, 2165): p = M.pos(d, 0, .5); B.append([*p.round(1), 18, 20, 40, .7, .24, '!#d8c0ff'])
for a0 in (2.62, .4, 4.7): B.append([round(SX + math.sin(a0) * (SR - 7), 1), LAGO2, round(SZ + math.cos(a0) * (SR - 7), 1), 10, 6, 40, 4, .5, '#e8fffa'])
p = M.pos(df, 0, -15); B.append([*p.round(1), 17, 15, 50, 5, .34, '#f0fffc']); B.append([VX, 134, VZ, 60, 22, 90, 16, 1.3, '!#ff7a2a'])
for c in CAMERE: p = lato(c, CAMERE[c], 13); B.append([*p.round(1), 9, 7, 20, .8, .2, '!#ffd86a'])
M.vivi.append(dict(che='bolle', m=[], dati=dict(l=[[float(v) if isinstance(v, (float, np.floating)) else int(v) if isinstance(v, np.integer) else v for v in q] for q in B])))
def raggio(x, z, y0_, y1_, largo_, giro, incl=(.442, -.395)): h = y0_ - y1_; a_ = np.array([math.cos(giro), 0, math.sin(giro)]) * largo_; dn = np.array([-incl[0] * h, -h, -incl[1] * h]); k = np.linspace(0, 1, 7); Q_ = np.stack([np.array([x, y0_, z]) + s_ * a_ * (1 + .5 * v) + dn * v for v in k for s_ in (-1, 1)]).reshape(7, 2, 3); return telo(*griglia(Q_), np.stack([np.tile([0, 1.], 7), -np.repeat(k, 2)], -1))
for i in range(6): a = i * 1.05; M.foto.append(dict(f='raggi', g=raggio(SX + 22 + 26 * math.cos(a), SZ - 18 + 26 * math.sin(a), 22, LAGO2 + 4, 6 + 2 * (i % 3), a + .8), dati=dict(tono='#fff2c0', forza=.30)))
dico('aria')
# ================================================================ luce, consegna
for a in np.arange(0, 6.28, .62): # la lava illumina da sotto
    for r in (34, 88): M.lume((CX + r * math.cos(a), LAVA1 + 7, CZ + r * 1.15 * math.sin(a)), '#ff8a3a', 24000, 9.)
for x in (-400, -360, -320, -280, -240): [M.lume((x, LAVA2 + 6, z), '#ff8a3a', 12000, 6.) for z in (-85, -45, -5)]
M.lume((CX, CY + 34, CZ), '#ff5a3a', 90000, 16.); [M.lume((CX + 62 * math.cos(a), CY + 6, CZ + 62 * math.sin(a)), '#ff4a3a', 30000, 8.) for a in np.arange(6) * 1.047]
for d in np.arange(735, 1016, 28): M.lume(M.pos(d, 0, 26), '#c8c0ff', 26000, 5.)
for d in np.arange(1036, 1905, 34): M.lume(M.pos(d, 4 * (-1) ** int(d / 34), 14), '#c0b4ff', 9000, 3.)
for a in np.arange(7) * .9: M.lume((CX + 88 * math.cos(a), CY + 44, CZ + 96 * math.sin(a)), '#a8a0ff', 60000, 9.)
for d in np.arange(1900, 2036, 18): M.lume(M.pos(d, 9 * (-1) ** int(d / 18), 10), '#d8a8ff', 15000, 2.)
for d in np.arange(2660, 2790, 22): M.lume(M.pos(d, 0, 9), '#d8ffd8', 8000, 2.)
for d in np.arange(2800, 3250, 30): M.lume(lato(d, 1 if np.hypot(*(lato(d, 1, 0) - [SX, 0, SZ])[[0, 2]]) < np.hypot(*(lato(d, -1, 0) - [SX, 0, SZ])[[0, 2]]) else -1, 6, 9), '#fff4d0', 17000, 3.)
def telaio(x0, x1, z0, z1, y, f, passo=14, **dati): g1, g2 = np.arange(x0, x1 + passo, passo), np.arange(z0, z1 + passo, passo); X, Z = np.meshgrid(g1, g2, indexing='ij'); Pm, Fm = griglia(np.stack([X, 0 * X + y, Z], -1)); Fm = Fm if normali(Pm, Fm)[0, 1] > 0 else Fm[:, ::-1]; M.foto.append(dict(f=f, g=telo(Pm, Fm, Pm[:, [0, 2]]), dati=dati))
telaio(-480, -196, -30, 296, LAVA1, 'lava'); telaio(-440, -188, -138, 23, LAVA2, 'lava'); telaio(-160, -46, -166, -56, LAGO1, 'lago', fondo='#083a4a', luce='#3affd8'); telaio(SX - 64, SX + 64, SZ - 64, SZ + 64, LAGO2, 'lago', fondo='#1a6a6a', luce='#c8fff0')
M.cielo('#bfe0ff', 1.05); M.sole((.38, .86, -.34), '#fff0cc', 3.6); M.cuoci(48, 4)
if not BOZZA: M.salva(os.path.join(HERE, 'cuore.blend'))
# l'aria: metro, nebbia (colore, da, a), luce dall'alto, dal basso, quanta, sole, quanto, riflessi, foschia, bagliore, volta celeste
ARIA = [(150, '#cfe6da', 220, 1400, '#eef4ea', '#a89a78', 1.3, '#fff2cf', 4., .5, .3, '#ffe6b4', 1), (205, '#3a2818', 14, 230, '#ffe4c0', '#8a5a34', 2.1, '#ffdca0', 1.4, .35, .3, '#ffb45a', 0), (590, '#3a2818', 14, 230, '#ffe4c0', '#8a5a34', 2.1, '#ffdca0', 1.4, .35, .3, '#ffb45a', 0), (640, '#3a1c1c', 24, 320, '#ffe8dc', '#a8603a', 1.9, '#ffd8b0', 1.6, .35, .35, '#ff9a5a', 0), (760, '#3c1420', 30, 420, '#f0dcf0', '#c06a3a', 1.9, '#ffd0a0', 1.7, .35, .35, '#ff8a4a', 0), (1030, '#3c1420', 26, 380, '#f0dcf0', '#c8623a', 1.9, '#ffc89a', 1.7, .35, .4, '#ff8a4a', 0), (1890, '#3a1222', 24, 380, '#ecd8f4', '#c8623a', 1.9, '#ffc09a', 1.7, .35, .4, '#ff7a3a', 0),
    (1985, '#241640', 10, 210, '#e0c8ff', '#6a4a9a', 1.8, '#f0d8ff', 1.4, .45, .2, '#c89aff', 0), (2160, '#2a1c54', 10, 220, '#dcccff', '#6a5ab0', 1.8, '#e8d8ff', 1.5, .5, .2, '#b8a8ff', 0), (2240, '#0c3444', 14, 260, '#d0fff4', '#4a8a90', 2.1, '#d8fff4', 1.6, .45, .3, '#6affd8', 0), (2640, '#0c3444', 14, 260, '#d0fff4', '#4a8a90', 2.1, '#d8fff4', 1.6, .45, .3, '#6affd8', 0), (2740, '#8ab4a6', 24, 380, '#e4f8e8', '#7a9a6a', 1.9, '#f4ffd8', 2.2, .45, .5, '#e0ffc0', .3), (2830, '#a8d0c4', 30, 560, '#ecfaf0', '#7a9a6a', 1.8, '#fff6d8', 2.8, .45, .5, '#fff0c0', 1), (3200, '#c0e0d2', 60, 900, '#eaf8ec', '#8a9a6a', 1.5, '#fff4d2', 3.5, .5, .4, '#ffeab8', 1), (3300, '#cfe6da', 200, 1300, '#ecf6ea', '#8f9a68', 1.35, '#fff2cf', 4., .5, .35, '#ffe6b4', 1)]
M.consegna(OUT, 1.3, ARIA, lato=120, piano=48)
