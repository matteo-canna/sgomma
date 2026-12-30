"""« Il cuore della Terra »: tutto il mondo, modellato e illuminato in Blender. Dalla stazione dei minatori si scende nella miniera, si esce dalle fauci di un dinosauro di pietra e gli si corre sulla schiena,
poi colate e geyser, il cuore che batte, il geode, la foresta di funghi, la voragine con la cascata, la giungla, e si torna alla stazione da dentro la trivella che gira.
    python3 modelli/terra/cuore.py <pelli di bosco> <pelli nuove> <cartella>      poi node scripts/mondo.mjs cuore <cartella>     (BOZZA=1: luce veloce)"""
import sys
from officina import *
import arredi

BOSCO, TERRA, OUT = sys.argv[1:4]; b = lambda n: f'{BOSCO}/{n}'; t = lambda n: f'{TERRA}/{n}'
M = Mondo('cuore', {'piano': {}, 'luce': dict(luce=6), 'brace': dict(luce=2.2),
    'roccia': dict(foto=b('gola-roccia'), m=(13, 13), ruv=.92), 'basalto': dict(foto=t('basalto'), m=(14, 14), ruv=.8, brace=1.25), 'vena': dict(foto=t('vena'), m=(13, 13), ruv=.8, brace=.7), 'cristallo': dict(foto=t('cristallo'), m=(9, 9), ruv=.35), 'lumini': dict(foto=t('lumini'), m=(10, 10), ruv=.9, brace=1.5),
    'rotaie': dict(foto=t('rotaie'), m=(22, 22), ruv=.9, strada=True), 'assi': dict(foto=b('gola-assi'), m=(12, 12), ruv=.85, strada=True, grana=3), 'tavole': dict(foto=b('gola-assi2'), m=(9, 9), ruv=.88, grana=0), 'legno': dict(foto=b('legno'), m=(3, 6), ruv=.85, grana=0), 'osso': dict(foto=t('statua'), m=(9, 9), ruv=.75), 'ferro': dict(foto=t('ferro'), m=(8, 8), ruv=.55),
    'muschio': dict(foto=b('muschio'), m=(8, 8), ruv=.95), 'prato': dict(foto=b('prato'), m=(8, 8), ruv=.95), 'terra': dict(foto=b('terra2'), m=(10, 10), ruv=.95), 'fronda': dict(foto=t('alga'), m=(3, 6), ruv=.7, grana=0, passa=.6), 'pelle': dict(foto=t('pelle'), m=(5, 5), ruv=.5)})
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
passi = [('+', blocco(alto, -640, 470, -440, 520, -150, 6.))]
passi += [('-', uovo((-336, -46, 132), (126, 62, 150), 21, .13, -116)), ('-', uovo((-312, -44, -50), (122, 38, 80), 23, .12, -92)), ('-', uovo((-100, -58, 44), (62, 36, 60), 25, .10, pavimento(1990, 2200, 1.))), ('-', uovo((-104, -50, -102), (108, 38, 94), 27, .10, pavimento(2170, 2700, 1., FUNGHI))),
    ('-', tondo(SX, SZ, [(0, -74), (34, -74), (48, -64), (58, -56), (SR, -44), (SR - 2, -20), (SR + 3, 0), (SR + 12, 20), (SR + 26, 60), (0, 60)]))]
passi += [('+', M.manica(702, 716, letto(9, 3), 7)), ('+', M.manica(1000, 1412, letto(11, 3.5), 7)), ('+', M.manica(1396, 1920, letto(9, 2.5), 7)), ('+', M.manica(2716, 3290, letto(9, 3), 7)), ('+', in_cut(-6, 54, [(-9, -.6), (9, -.6), (8, -4), (4, -10), (-4, -10), (-8, -4)])), ('+', in_cut(102, CUT.len + 6, [(-9, -.6), (9, -.6), (8, -4), (4, -10), (-4, -10), (-8, -4)]))]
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
PELLE = {'legno': ('assi', (12, 12), due('#ffffff', '#f2e2c8', 0)), 'terra': ('rotaie', (22, 22), due('#ffffff', '#f0d8bc', 0)), 'osso': ('osso', None, due('#fff0d2', '#e8c088', .20)), 'basalto': ('basalto', None, due('#f2e4de', '#c89a88', .12)), 'roccia': ('terra', None, due('#e8d2c0', '#b88a72')), 'cristallo': ('cristallo', None, due('#d8c8ff', '#7ab8ff', .14)), 'muschio': ('muschio', None, due('#c8f0d0', '#5fc8b0', .22)), 'prato': ('terra', None, due('#ffe8c4', '#b8d080', .14)), 'ferro': ('ferro', None, due('#e0ecec', '#f0b040', .10))}
veste = lambda k, d: due('#ffeccc', '#b8d890', .16) if k == 'roccia' and d > 2660 else PELLE[k][2]
SPAZI = [(l['d'] + l['pit'][0], l['d'] + l['pit'][1]) for l in M.S.leaps if l['pit'] and l['cut'] is None]
def buco(d, lat): return np.any([(d > a + .2) & (d < b_ - .2) for a, b_ in SPAZI], 0)
for a, b_, terra in M.tratti():
    p, uv, _ = PELLE[terra]
    for s0, s1 in zip(np.arange(a, b_, 160), np.minimum(np.arange(a, b_, 160) + 160, b_)): M.nastro(f'strada {terra} {int(s0)}', s0 - .3, s1 + .3, lambda d: (np.r_[-1, np.linspace(-1, 1, 15), 1][None] * (W(d) + np.r_[.9, np.full(15, .2), .9][None]), np.r_[-1.6, np.zeros(15), -1.6][None] + (.0 if terra != 'legno' else .02)), p, veste(terra, (s0 + s1) / 2), passo=2.6, buchi=buco, uv=uv, chiuso=M.chiusa((s0 + s1) / 2), ombra=False)
v = np.arange(-6, CUT.len + 7, 1.5); x_ = np.linspace(-1, 1, 9); q = CUT.at(v[:, None], x_[None] * (CUT.half + .4), .03); de, _, yy = M.vicino(q[..., 0], q[..., 2], q[..., 1] + 1, piano=8); q[..., 1] -= np.where(de.reshape(q.shape[:2]) < -.3, .22, 0); PF = griglia(q); mc = np.repeat(v, 9)[PF[1]].mean(1); lc = next(l for l in M.S.leaps if l['cut'] is not None and l['pit']); k = (mc < lc['d'] + lc['pit'][0]) | (mc > lc['d'] + lc['pit'][1]); M.pezzo('strada scorciatoia', (PF[0], PF[1][k]), 'roccia', '#d8a890', chiuso=True)
dico('strade'); RG = Raggi(P, F); TONO = lambda c, k=.12: col(c) * (1 + R.uniform(-k, k))
def suolo(x, z, y0): y, n = RG.giu(x, z, y0); return float(y) if np.isfinite(y) else float(y0) - 40
def terra_(d, lat, y0=9.): p = M.pos(d, lat, 0); y, n = RG.giu(p[..., 0], p[..., 2], p[..., 1] + y0); return p[..., 0], y, p[..., 2], n
def libero(x, z, y, r_): e = M.vicino(np.atleast_1d(x), np.atleast_1d(z), np.atleast_1d(y) + 3., k=80, piano=15)[0]; return e > r_
#COSE
# ================================================================ luce, consegna
for a in np.arange(0, 6.28, .62): # la lava illumina da sotto
    for r in (34, 88): M.lume((CX + r * math.cos(a), LAVA1 + 7, CZ + r * 1.15 * math.sin(a)), '#ff7a2a', 26000, 9.)
for x in (-400, -360, -320, -280, -240): [M.lume((x, LAVA2 + 6, z), '#ff7a2a', 11000, 6.) for z in (-85, -45, -5)]
M.lume((CX, CY + 34, CZ), '#ff5a3a', 90000, 16.); [M.lume((CX + 62 * math.cos(a), CY + 6, CZ + 62 * math.sin(a)), '#ff4a3a', 30000, 8.) for a in np.arange(6) * 1.047]
def telaio(x0, x1, z0, z1, y, f, passo=14, **dati): g1, g2 = np.arange(x0, x1 + passo, passo), np.arange(z0, z1 + passo, passo); X, Z = np.meshgrid(g1, g2, indexing='ij'); Pm, Fm = griglia(np.stack([X, 0 * X + y, Z], -1)); Fm = Fm if normali(Pm, Fm)[0, 1] > 0 else Fm[:, ::-1]; M.foto.append(dict(f=f, g=telo(Pm, Fm, Pm[:, [0, 2]]), dati=dati))
telaio(-480, -196, -30, 296, LAVA1, 'lava'); telaio(-440, -188, -138, 40, LAVA2, 'lava'); telaio(-160, -46, -166, -56, LAGO1, 'lago', fondo='#083a4a', luce='#3affd8'); telaio(SX - 64, SX + 64, SZ - 64, SZ + 64, LAGO2, 'lago', fondo='#1a6a6a', luce='#c8fff0')
M.cielo('#bfe0ff', 1.05); M.sole((.38, .86, -.34), '#fff0cc', 3.6); M.cuoci(48, 4)
if not BOZZA: M.salva(os.path.join(HERE, 'cuore.blend'))
# l'aria: metro, nebbia (colore, da, a), luce dall'alto, dal basso, quanta, sole, quanto, riflessi, foschia, bagliore, volta celeste
ARIA = [(150, '#cfe6da', 220, 1400, '#e8f4e2', '#7f9a5a', 1.25, '#fff2cf', 4., .5, .3, '#ffe6b4', 1), (205, '#3a2414', 10, 190, '#ffd8a0', '#6a4020', 1.5, '#ffd08a', 1.1, .25, .3, '#ffb45a', 0), (660, '#3a2012', 10, 190, '#ffd8a0', '#6a4020', 1.5, '#ffd08a', 1.1, .25, .3, '#ffb45a', 0), (760, '#4a160c', 20, 340, '#ffb890', '#c04a20', 1.7, '#ffb07a', 1.5, .3, .4, '#ff7a3a', 0), (1030, '#4a160c', 20, 330, '#ffb48c', '#c84a1e', 1.7, '#ffac74', 1.5, .3, .45, '#ff7a3a', 0), (1890, '#4a140e', 18, 320, '#ffb48c', '#c84a24', 1.7, '#ffa47a', 1.5, .3, .45, '#ff6a3a', 0),
    (1985, '#241640', 10, 190, '#d8b8ff', '#5a3a8a', 1.6, '#e8c8ff', 1.2, .4, .2, '#c89aff', 0), (2160, '#2a1c54', 10, 200, '#d8c0ff', '#5a4aa0', 1.7, '#e0d0ff', 1.4, .5, .2, '#b8a8ff', 0), (2240, '#0a3040', 10, 230, '#a8f0e8', '#2a6a70', 1.6, '#b8fff0', 1.2, .35, .3, '#6affd8', 0), (2640, '#0a3040', 10, 230, '#a8f0e8', '#2a6a70', 1.6, '#b8fff0', 1.2, .35, .3, '#6affd8', 0), (2750, '#7fa89a', 14, 320, '#d8f4e0', '#5a8a5a', 1.6, '#f4ffd8', 1.8, .4, .5, '#e0ffc0', .3), (2830, '#a8d0c4', 20, 520, '#e4f8ea', '#6a9a60', 1.6, '#fff6d8', 2.6, .45, .5, '#fff0c0', 1), (3200, '#c0e0d2', 60, 900, '#e8f8e6', '#7a9a5a', 1.45, '#fff4d2', 3.4, .5, .4, '#ffeab8', 1), (3300, '#cfe6da', 200, 1300, '#e8f4e2', '#7f9a5a', 1.3, '#fff2cf', 4., .5, .35, '#ffe6b4', 1)]
M.consegna(OUT, 1.3, ARIA, lato=95, piano=36)
