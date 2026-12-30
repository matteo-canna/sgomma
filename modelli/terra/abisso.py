"""« In fondo al mare »: tutto il mondo, modellato e illuminato in Blender. Dal molo sotto il faro ci si tuffa: barriera corallina, sottomarino affondato, foresta di alghe, stiva del galeone,
citta' sommersa, fossa coi camini e la piovra, gorgo, ponte del galeone, archi di corallo, e su fino al porto.
    python3 modelli/terra/abisso.py <pelli di bosco> <pelli nuove> <cartella>      poi node scripts/mondo.mjs abisso <cartella>     (BOZZA=1: luce veloce)"""
import sys
from officina import *

BOSCO, TERRA, OUT = sys.argv[1:4]; b = lambda n: f'{BOSCO}/{n}'; t = lambda n: f'{TERRA}/{n}'
M = Mondo('abisso', {'piano': {}, 'luce': dict(luce=6), 'brace': dict(luce=2.2),
    'sabbia': dict(foto=t('sabbia'), m=(12, 12), ruv=.95, forza=1.18), 'grotta': dict(foto=b('grotta'), m=(11, 11), ruv=.92), 'corallo': dict(foto=t('corallo'), m=(5, 5), ruv=.85), 'alga': dict(foto=t('alga'), m=(3, 6), ruv=.6, grana=0, passa=.6),
    'marmo': dict(foto=t('marmo'), m=(22, 22), ruv=.7, strada=True), 'statua': dict(foto=t('statua'), m=(6, 6), ruv=.7), 'pelle': dict(foto=t('pelle'), m=(5, 5), ruv=.45), 'ferro': dict(foto=t('ferro'), m=(8, 8), ruv=.6),
    'assi': dict(foto=b('gola-assi'), m=(12, 12), ruv=.85, strada=True, grana=3), 'tavole': dict(foto=b('gola-assi2'), m=(9, 9), ruv=.88, grana=0), 'legno': dict(foto=b('legno'), m=(3, 6), ruv=.85, grana=0), 'pietra': dict(foto=b('pietra'), m=(9, 9), ruv=.85), 'prato': dict(foto=b('prato'), m=(8, 8), ruv=.95)})
R = M.rng; W = lambda d: M.v('wall', d); H = lambda d: M.v('half', d); sm = lambda v: ease(np.asarray(v, float)); CUT = M.S.cuts[0]
def telo(P, F, U): return (P, normali(P, F), U, F)
M.chiusa = lambda d: float(M.v('y', d)) < 1; M.buio = lambda q: q[1] < -.2
def striscia(d0, d1, passo=8): return np.arange(d0, d1, passo)

# ================================================================ il fondale: quote dalle strade che ci stanno appoggiate, poi dune e scogliere
A_TERRA = [(168, 905), (905, 1186), (1186, 1750), (3205, 3400)]
pt = [np.c_[M.pos(d := striscia(a, b_)), np.full(len(d), 1.)] for a, b_ in A_TERRA]; pt = np.concatenate(pt); pt[:, 1] -= .8; hold = (pt[:, 0] > 430) & (pt[:, 0] < 690) & (np.abs(pt[:, 2] - 180) < 14); pt[hold, 1] -= 9
fisse = [(0, -15, y) for y in (60, 100, 140, 180)] + [(x, -15, z) for x in (-45, 45, 80) for z in (0, 60, 120, 180)] + [(-60, -14, 240), (-60, -13, 150), (-60, -12, 60), (-40, -20, 330), (60, -14, 20)]                                    # la baia
fisse += [(-150, 9, z) for z in (40, 100, 160, 220, 270)] + [(-190, 26, z) for z in (30, 100, 170, 240)] + [(-245, 44, z) for z in (0, 90, 180, 270)] + [(-120, 10, -30), (-90, 13, -52), (-40, 11, -52), (10, 9, -45), (-60, 34, -110), (-160, 38, -80), (40, 4, -70), (60, -10, -110), (-135, 9, 300), (-90, 9, 330), (-170, 18, 330)]   # la costa del porto
fisse += [(105, 1.5, 316), (128, -6, 334), (60, -9, 332), (105, -22, 372), (40, -30, 400), (-100, -20, 400), (180, -52, 420), (260, -62, 480), (420, -72, 520), (560, -92, 540), (760, -92, 480), (860, -86, 300), (860, -78, 120), (740, -70, 90), (640, -70, 60), (560, -66, 40), (640, -72, -80), (480, -66, -110), (376, -62, -130), (240, -60, -80), (130, -48, 20), (100, -40, 100), (90, -34, 180), (200, -46, 160), (290, -52, 180), (380, -57, 130), (300, -56, 100)]
fisse += [(620, -84, 405), (570, -80, 405), (700, -80, 265), (660, -80, 300), (560, -84, 300), (500, -80, 330)]
CP = np.r_[pt[:, :3], np.array(fisse, float)]; CW = np.r_[pt[:, 3], np.full(len(fisse), 2.2)]; CT = cKDTree(CP[:, [0, 2]])
def base(x, z): q = np.c_[np.ravel(x), np.ravel(z)]; g, i = CT.query(q, k=48); w = CW[i] / (g * g + 260) ** 1.7; return ((w * CP[i, 1]).sum(1) / w.sum(1)).reshape(np.shape(x))
CANYON = (2092, 3212)
def alto(x, z):
    y = base(x, z); p = np.c_[np.ravel(x), 0 * np.ravel(x), np.ravel(z)]; e = M.vicino(x, z, k=90)[0]; free = sm(e / 22).reshape(np.shape(x)); n1, n2, n3 = (noise(p, s, k).reshape(np.shape(x)) for s, k in ((95, 3), (38, 4), (15, 5))); rug = np.clip(.35 + .9 * n1, .1, 1.2); return y + free * (7 * n1 + 5.5 * n2 * rug + 2.2 * n3 * rug + 9 * np.maximum(n2 - .28, 0) * (y < -4))
arco = lambda w, h, z=-.55: [(-w - .6, z), (w + .6, z), (w + 1.6, 3), (w + 1.2, 6.5), (w * .86, h * .72), (w * .5, h * .95), (0, h), (-w * .5, h * .95), (-w * .86, h * .72), (-w - 1.2, 6.5), (-w - 1.6, 3)]
def gola(d): w = float(W(d)) + 1.; k = float(sm((d - CANYON[0]) / 120) * sm((CANYON[1] - d) / 90)); j = 1 + .25 * math.sin(d * .021) + .15 * math.sin(d * .057); q = [(w, -.55), (w + 3 + 2 * j, 5), (w + 7 * j, 14), (w + 13 * j, 27), (w + 21 * j, 42), (w + 34 * j, 70), (w + 60, 130)]; return [(-x, y) for x, y in q[:1]] + [(x if y <= 5 else w + 3 + (x - w - 3) * (.35 + .65 * k), y) for x, y in q] + [(-(x if y <= 5 else w + 3 + (x - w - 3) * (.35 + .65 * k)), y) for x, y in reversed(q[1:])]
def letto(spess, oltre): return lambda d: (lambda w: [(-w, -.55), (w, -.55), (w + .5, -3), (w * .72, -spess), (0, -spess * .82), (-w * .72, -spess), (-w - .5, -3)])(float(W(d)) + oltre)
def pilastro(d, r0, r1, lat=0., giu=6): p = M.pos(d, lat, -4.); y0 = float(alto(p[0:1], p[2:3])[0]) - giu; h = p[1] - y0; k = np.linspace(0, 1, 9); return tubo(np.c_[p[0] + 2.2 * np.sin(k * 3 + d), y0 + h * k, p[2] + 2.2 * np.cos(k * 2.6 + d)], r0 + (r1 - r0) * k ** 2 + (r0 * .5) * (1 - k) ** 3, 12)
def tondo(cx, cz, prof, n=40): return tornio([(max(r, .01), y) for r, y in prof], n)[0] + [cx, 0, cz], tornio([(max(r, .01), y) for r, y in prof], n)[1]
GX, GZ = 400 * .94, -22 * .94                                                                  # il centro del gorgo
passi = [('+', blocco(alto, -300, 880, -190, 600, -150)), ('-', M.manica(2096, 2866, gola, 7)), ('-', M.manica(2850, 3206, gola, 7)), ('-', tondo(GX, GZ, [(0, -146), (22, -146), (36, -118), (44, -96), (52, -70), (90, -62), (120, -40), (130, 20), (0, 20)])),
    ('+', M.manica(196, 905, letto(11, 5), 8)), ('+', M.manica(1180, 1300, letto(8, 4), 8)), ('+', M.manica(3180, 3440, letto(15, 4), 8)), ('+', M.manica(3556, 4214, letto(7, 1.5), 8)), ('+', M.manica(4196, 4700, letto(9, 5), 8))]
passi += [('+', pilastro(d, 7.5, 9.5)) for d in (3622, 3732, 3835, 3882, 3930, 3978, 4026, 4074, 4122)] + [('+', pilastro(d, 6, 8)) for d in (3392, 3425)]
passi += [('-', M.manica(a, b_, lambda d: arco(float(W(d)) + 1.2, h), 6)) for a, b_, h in ((168, 1010, 17), (1160, 2110, 19), (2080, 2860, 17), (2840, 3215, 17), (3200, 3440, 17), (3552, 4214, 17), (4196, 4704, 17))]
passi += [('-', chiudi(np.stack([CUT.at(np.full(11, m), np.array(q := arco(CUT.half + 5.2, 17, -4.5))[:, 0], np.array(q)[:, 1]) for m in np.linspace(-6, CUT.len + 6, 30)]))), ('-', scatola((570, -55, 180), (118, 14, 27))), ('-', palla((172, -92, 32), 27, 30, 20))]      # il varco del sottomarino, e il posto del galeone
P, F = scava(passi, 2.4, 1, 170000 if not BOZZA else 170000); dico('scavato', len(P), len(F))
e, dq, yq = M.vicino(P[:, 0], P[:, 2], P[:, 1] + 4, k=80, piano=16); N = normali(P, F); lib = sm((e - .5) / 7) * 1. ; lib = np.where((np.abs(P[:, 1] - yq) > 3) & (P[:, 1] > yq), np.maximum(lib, .8), lib); steep = sm((.82 - N[:, 1]) / .3); P = P + N * (lib * (steep * (1.5 * noise(P, 9, 11) + .8 * noise(P, 3.4, 12)) + .35 * noise(P, 7, 13)))[:, None]; N = normali(P, F)
# --- le pelli: sabbia dove e' piano, roccia e corallo dove e' ripido, erba in alto sul mare
c_, n_ = P[F].mean(1), N[F].mean(1); n1, n2 = noise(c_, 26, 21), noise(c_, 8, 22); y = c_[:, 1]; reef = (sm((c_[:, 0] + 60) / 60) * sm((470 - c_[:, 0]) / 60) * sm((y + 72) / 14) > .5) | (noise(c_, 60, 23) > .35); pel = np.where((n_[:, 1] > .72 + .10 * n2) & (y < 5), 'sabbia', np.where(reef & (n1 + .5 * n2 > -.12) & (y < -1), 'corallo', 'grotta')); pel = np.where((y > 5) & (n_[:, 1] > .70 + .1 * n2), 'prato', pel)
ponte = np.array([(M.vicino(c_[:, 0], c_[:, 2], y + 5, k=30, piano=18)[1])]).ravel(); su_arco = (ponte > 3556) & (ponte < 4190) & (y < 0) & (np.abs(y - M.v('y', ponte)) < 40) & (M.vicino(c_[:, 0], c_[:, 2], y + 5, k=30, piano=60)[0] < 9); pel = np.where(su_arco, 'corallo', pel)
v1, v2, v3 = noise(P, 34, 31)[:, None], noise(P, 11, 32)[:, None], noise(P, 5, 33)[:, None]; TC = {'sabbia': mix(col('#f3e2c4'), col('#ffffff'), np.clip(.5 + .7 * v1, 0, 1)), 'grotta': mix(col('#7f8ea0'), col('#c3b7b0'), np.clip(.5 + .8 * v2, 0, 1)), 'prato': mix(col('#b9cc86'), col('#f0f0b4'), np.clip(.5 + v2, 0, 1))}
arcob = [col(c) for c in ('#ff7d7a', '#ffb25e', '#e96bb0', '#a56be0', '#f7e08c', '#59c9b8')]; h_ = np.clip((.5 + .75 * noise(P, 21, 34) + .22 * noise(P, 6, 35)) * 6, 0, 5.999); i_ = h_.astype(int); arr = np.array(arcob); TC['corallo'] = mix(arr[i_], arr[(i_ + 1) % 6], sm((h_ - i_ - .6) / .4)[:, None]) * (.82 + .25 * v3)
fossa = sm((-78 - P[:, 1]) / 14)[:, None]; TC['grotta'] = mix(TC['grotta'], TC['grotta'] * [.62, .74, 1.0], fossa); TC['sabbia'] = mix(TC['sabbia'], TC['sabbia'] * [.66, .78, .98], sm((-88 - P[:, 1]) / 10)[:, None])
mare = y < 0
for nome in ('sabbia', 'grotta', 'corallo', 'prato'):
    for sotto in (True, False):
        k = (pel == nome) & (mare == sotto)
        if k.any(): used, inv = np.unique(F[k], return_inverse=True); M.pezzo(f"fondale {nome} {'sotto' if sotto else 'sopra'}", (P[used], inv.reshape(-1, 3)), nome, np.clip(TC[nome][used], 0, 1.25), chiuso=sotto, spigolo=0 or 180)
dico('fondale')

# ================================================================ la strada: ogni terreno ha la sua pelle, con le corsie che si leggono
def onde(d, lat, forte=.16): return 1 - forte * np.exp(-((np.abs(lat) - 4.2) / 1.7) ** 2) - forte * .7 * np.exp(-((np.abs(lat) - 11) / 1.6) ** 2)
def orlo(d, lat, largo=2.2): return sm((np.abs(lat) - (H(d) - largo)) / 1.2)
def veste(terra):
    if terra == 'sabbia': return lambda d, lat, P: (mix(col('#ffffff'), col('#ffd6a0'), orlo(d, lat)[:, None])) * onde(d, lat)[:, None] * (.95 + .08 * noise(P, 9, 41))[:, None]
    if terra == 'roccia': return lambda d, lat, P: (mix(col('#c9d6ea'), col('#6f8db0'), orlo(d, lat)[:, None])) * onde(d, lat)[:, None] * (.9 + .2 * noise(P, 7, 42))[:, None]
    if terra == 'corallo': return lambda d, lat, P: (mix(col('#ffe3d6'), col('#ff8f8a'), orlo(d, lat)[:, None])) * onde(d, lat, .10)[:, None] * (.94 + .12 * noise(P, 7, 43))[:, None]
    if terra == 'marmo': return lambda d, lat, P: np.ones((len(d), 3)) * (.97 + .08 * noise(P, 14, 44))[:, None]
    return lambda d, lat, P: np.ones((len(d), 3)) * (.95 + .10 * noise(P, 10, 45))[:, None]
PELLE = {'sabbia': ('sabbia', None), 'roccia': ('sabbia', None), 'corallo': ('corallo', None), 'marmo': ('marmo', (22, 22)), 'legno': ('assi', (12, 12))}
SPAZI = [(l['d'] + l['pit'][0], l['d'] + l['pit'][1]) for l in M.S.leaps if l['pit'] and l['cut'] is None]
def buco(d, lat): return np.any([(d > a + .2) & (d < b_ - .2) for a, b_ in SPAZI], 0) if SPAZI else np.zeros(np.shape(d), bool)
def vuoto_legno(d, lat): return buco(d, lat) | ((d > 161) & (d < 168))
for a, b_, terra in M.tratti():
    p, uv = PELLE[terra]; y0 = M.v('y', np.linspace(a, b_, 9)); alt = 0 if terra != 'legno' else .02
    for i, (s0, s1) in enumerate(zip(np.arange(a, b_, 160), np.minimum(np.arange(a, b_, 160) + 160, b_))): M.nastro(f'strada {terra} {int(s0)}', s0 - (.4 if terra != 'legno' else 0), s1 + .4, lambda d: (np.r_[-1, np.linspace(-1, 1, 15), 1][None] * (W(d) + np.r_[.9, np.full(15, .2), .9][None]), np.r_[-1.6, np.zeros(15), -1.6][None] + .0), p, veste(terra), passo=2.6, buchi=vuoto_legno, uv=uv, chiuso=bool(np.mean(M.v('y', np.linspace(s0, s1, 5))) < 0), ombra=terra == 'legno')
dico('strade')
RG = Raggi(P, F); TONO = lambda c, k=.12: col(c) * (1 + R.uniform(-k, k)); SOTTO = lambda y: y < 0
def terra(d, lat, y0=9.): p = M.pos(d, lat, 0); y, n = RG.giu(p[..., 0], p[..., 2], p[..., 1] + y0); return p[..., 0], y, p[..., 2], n
# ================================================================ modelli che si ripetono
def ramo(seme, liv=4, alto=1.15, r0=.27, apre=.62, tri=1500):
    g = np.random.default_rng(seme); T = []
    def cresce(p, dir_, lungo, r, k):
        q = p + dir_ * lungo; m = (p + q) / 2 + g.normal(0, .06, 3) * lungo; T.append(tubo(curva([p, m, q], 6), np.linspace(r, r * .78, 6), 7)); T.append(palla(q, r * .86, 8, 6))
        if k: [cresce(q, unit(dir_ + g.normal(0, apre, 3) * [1, .45, 1] + [0, .28, 0]), lungo * g.uniform(.66, .9), r * .76, k - 1) for _ in range(2 + (g.random() < .45))]
    [cresce(np.array([0, -.3, 0]), unit(np.array([math.cos(a) * .5, 1, math.sin(a) * .5])), alto, r0, liv - 1) for a in g.uniform(0, 6.28, 2) + [0, 3.1]]; return fondi(T, .10, 1, lambda p, n: .02 * noise(p, .16, seme), tri)
def di_punta(PF, base_, cima): h = np.clip(PF[0][:, 1] / PF[0][:, 1].max(), 0, 1); return mix(col(base_), col(cima), sm(h * 1.25 - .2)[:, None]) * (.9 + .16 * noise(PF[0], .5, 9))[:, None]
for i, (a, b_) in enumerate((('#d8384e', '#ffb09a'), ('#e8782a', '#ffe08a'), ('#8a3fc0', '#f0a8ff'))): q = ramo(20 + i); M.modello(f'Corallo a rami {i + 1}', [(q, 'corallo', di_punta(q, a, b_))], fino=170, vicino=34, sonda=1.5)
def ventaglio(seme):
    g = np.random.default_rng(seme); T = []
    def cresce(p, a, lungo, r, k):
        q = p + np.array([math.sin(a), math.cos(a), 0]) * lungo; T.append(tubo([p, (p + q) / 2 + [0, 0, g.normal(0, .05)], q], [r, r * .9, r * .75], 5, False))
        if k: [cresce(q, a + g.uniform(.16, .5) * s_, lungo * g.uniform(.72, .92), r * .72, k - 1) for s_ in (-1, 1)]
    T.append(tubo([[0, -.4, 0], [0, .5, 0]], [.2, .15], 6)); [cresce(np.array([0, .4, 0]), a, .75, .12, 5) for a in (-.45, .1, .55)]; return unisci(*T)
for i, (a, b_) in enumerate((('#b02a78', '#ff9ad8'), ('#e6a02a', '#fff0a0'))): q = ventaglio(40 + i); M.modello(f'Ventaglio {i + 1}', [(q, 'corallo', di_punta(q, a, b_))], fino=150, vicino=30, vento=True)
def tavola(seme): g = np.random.default_rng(seme); L_ = [tubo(curva([[0, -.4, 0], [.1, .8, .05], [0, 1.5, 0]], 7), np.linspace(.55, .34, 7), 10)]; [L_.append(sposta(tornio([(.02, .0), (r * .5, .02), (r * .85, .16), (r, .30), (r * .93, .36), (r * .5, .22), (.02, .16)], 26), (x, y, z), g.uniform(0, 6), 1, g.uniform(-.1, .1), g.uniform(-.1, .1))) for x, y, z, r in ((0, 1.35, 0, 2.3), (.7, .75, .5, 1.3), (-.7, 1.9, -.3, 1.25))]; return fondi(L_, .11, 1, lambda p, n: .07 * noise(p, .6, seme) + .03 * noise(p, .2, seme + 1), 1300)
for i, (a, b_) in enumerate((('#2aa58e', '#b8f5cf'), ('#c06a3a', '#ffd0a0'))): q = tavola(60 + i); M.modello(f'Corallo a tavola {i + 1}', [(q, 'corallo', di_punta(q, a, b_))], fino=170, vicino=34)
q = fondi([(palla((0, .35, 0), 1.25, 22, 14)[0] * [1, .78, 1], palla((0, .35, 0), 1.25, 22, 14)[1]), sposta(palla((0, 0, 0), .7, 16, 10), (1.1, .1, .5))], .11, 1, lambda p, n: .05 * np.abs(noise(p, .34, 71)), 900); M.modello('Corallo cervello', [(q, 'corallo', di_punta(q, '#c8a03a', '#fff2a8'))], fino=160, vicino=30)
def canne(seme, colori):
    g = np.random.default_rng(seme); L_ = []
    for k in range(8): a, d_, h, r = g.uniform(0, 6.28), g.uniform(.1, .75), g.uniform(1.1, 3.1), g.uniform(.20, .36); t_ = tornio([(r * .7, -.4), (r * .85, h * .3), (r, h * .7), (r * 1.18, h), (r * .92, h + .03), (r * .7, h - .5), (.03, h - .8)], 12); L_.append((sposta(t_, (math.cos(a) * d_, 0, math.sin(a) * d_), 0, 1, .22 * math.sin(a), -.22 * math.cos(a)), 'corallo', dipinge(t_[0], (0, colori[0]), (h * .8, colori[1]), (h, colori[2]))))
    return L_
for i, c in enumerate((('#3a56c8', '#6fa8ff', '#dff6ff'), ('#c8a020', '#ffdc50', '#fffbd0'))): M.modello(f'Spugne {i + 1}', canne(80 + i, c), fino=150, vicino=30)
def anemone(seme, c0, c1):
    g = np.random.default_rng(seme); L_ = [(tornio([(.75, -.2), (.62, .3), (.80, .62), (.4, .60), (.02, .5)], 16), 'pelle', c0)]
    for k in range(38): a = k * 2.399; d_ = .74 * math.sqrt((k + .5) / 38); x, z = math.cos(a) * d_, math.sin(a) * d_; o = .5 + d_; q = curva([[x, .55, z], [x * (1 + .3 * o), 1.1, z * (1 + .3 * o)], [x * (1 + .9 * o) + g.normal(0, .1), 1.55 + g.uniform(-.2, .2), z * (1 + .9 * o) + g.normal(0, .1)]], 5); L_.append((tubo(q, [.085, .08, .075, .07, .06], 5, False), 'pelle', c1)); L_.append((palla(q[-1], .115, 6, 5), 'brace', '#ffd0ea' if seme % 2 else '#c8fff0'))
    return L_
M.modello('Anemone 1', anemone(91, '#c8406a', '#ff8fb0'), fino=130, vicino=26, vento=True); M.modello('Anemone 2', anemone(92, '#2a8a7a', '#7fe8c0'), fino=130, vicino=26, vento=True)
def foglia(p, a, lungo, largo, cade): k = np.linspace(0, 1, 6); w = largo * np.sin(np.pi * np.clip(k * .94 + .05, 0, 1)) ** .6; dx, dz = math.cos(a), math.sin(a); C = np.stack([p[0] + dx * lungo * k, p[1] + lungo * (.55 * k - cade * k * k), p[2] + dz * lungo * k], -1); Q_ = np.stack([C + np.stack([-dz * w, w * .4, dx * w], -1), C, C + np.stack([dz * w, w * .4, -dx * w], -1)], 1); return griglia(Q_)
def kelp(seme, h):
    g = np.random.default_rng(seme); y = np.linspace(-.6, h, 16); C = np.stack([.5 * np.sin(y * .22 + seme), y, .5 * np.cos(y * .19 + seme * 2)], -1); L_ = [(tubo(C, np.linspace(.17, .07, 16), 5, False), 'alga', '#8a7a2a')]; yy = np.arange(1.2, h, .78)
    for k, v in enumerate(yy): p = np.array([np.interp(v, y, C[:, j]) for j in range(3)]); a = k * 2.4 + g.normal(0, .3); l_ = 2.7 * (.75 + .5 * g.random()) * (1 - .35 * v / h); L_.append((foglia(p, a, l_, .30, .9), 'alga', TONO(mix(col('#6f8a2a'), col('#e8d860'), v / h)))); L_.append((palla(p + [math.cos(a) * .16, .12, math.sin(a) * .16], .13, 5, 4), 'alga', '#e0d070')) if k % 2 else None
    return L_
M.modello('Alga gigante 1', kelp(1, 30), .3, fino=235, vicino=55, vento=True, sonda=12); M.modello('Alga gigante 2', kelp(2, 22), .3, fino=235, vicino=55, vento=True)
def ciuffo(seme, c): g = np.random.default_rng(seme); L_ = []; [L_.append((foglia([g.normal(0, .28), -.1, g.normal(0, .28)], g.uniform(0, 6.28), g.uniform(1.1, 2.1), .10, -.35 + g.uniform(-.2, .2)), 'alga', TONO(c))) for _ in range(13)]; return L_
M.modello('Erba di mare 1', ciuffo(3, '#8fc85a'), None, fino=95, vicino=40, vento=True); M.modello('Erba di mare 2', ciuffo(4, '#d87a6a'), None, fino=95, vicino=40, vento=True)
for i, (h, c) in enumerate((((1.5, 1.1, 1.3), '#a8b0ba'), ((1.1, 1.5, 1.), '#b8a8a0'), ((2.4, 1.2, 1.7), '#98a4b4'))): q = masso(100 + i, h); M.modello(f'Scoglio {i + 1}', [(q, 'grotta', col(c) * (.95 + .12 * noise(q[0], .8, 5))[:, None])], fino=220, vicino=30)
q = [(tornio([(.95, -.3), (.8, .5), (.52, 1.5), (.46, 2.6), (.34, 2.9), (.22, 2.6), (.03, 2.2)], 11), 'grotta', '#6a6a78')]; q[0] = ((q[0][0][0] * (1 + .14 * noise(q[0][0][0], .6, 8))[:, None], q[0][0][1]), 'grotta', '#7a7480'); M.modello('Camino', q + [(palla((0, 2.55, 0), .24, 8, 5), 'luce', '#ff7a24')], fino=200, vicino=40)
def vermi(seme): g = np.random.default_rng(seme); L_ = []; [(lambda x, z, h: (L_.append((tubo(curva([[x, -.2, z], [x * 1.15, h * .5, z * 1.15], [x * 1.4 + g.normal(0, .1), h, z * 1.4]], 5), .09, 6, False), 'pelle', '#f2ead8')), L_.append((palla((x * 1.4, h + .1, z * 1.4), .19, 7, 5), 'brace', '#ff3a4a'))))(*g.normal(0, .42, 2), g.uniform(.9, 2.3)) for _ in range(11)]; return L_
M.modello('Vermi rossi', vermi(5), fino=140, vicino=28, vento=True)
def lucerna(c): return [(tubo(curva([[0, -.2, 0], [.1, 1., 0], [.35, 1.8, .1]], 6), [.12, .1, .09, .08, .07, .06], 6, False), 'pelle', '#4a6a8a'), (palla((.38, 1.95, .1), .34, 10, 8), 'brace', c), *[(foglia([0, .1, 0], a, 1.1, .16, .5), 'alga', '#3a7a8a') for a in (0, 1.6, 3.1, 4.7)]]
M.modello('Lucerna azzurra', lucerna('#4ae8ff'), None, fino=170, vicino=40, vento=True); M.modello('Lucerna viola', lucerna('#c86aff'), None, fino=170, vicino=40, vento=True)
def conchiglia(seme, c): a = np.linspace(-1.25, 1.25, 25); k = np.linspace(0, 1, 9); A, K = np.meshgrid(a, k, indexing='ij'); rr = K * (1 + .055 * np.cos(A * 15)); y = .45 * np.sin(K * np.pi * .62) * (1 + .12 * np.cos(A * 15) * K); return griglia(np.stack([np.sin(A) * rr, y, np.cos(A) * rr], -1)), 'statua', c
M.modello('Conchiglia 1', [conchiglia(0, '#ffd8c0')], None, fino=80); M.modello('Conchiglia 2', [conchiglia(0, '#d8b0ff')], None, fino=80)
# ---------------- rovine
def colonna(h, rotta=0):
    n = 32; a = np.arange(n) / n * 2 * np.pi; y = np.r_[0, np.linspace(.0, h, 9)]; R_ = np.interp(y, [0, h * .4, h], [1.02, 1., .84]); fl = 1 - .07 * (np.arange(n) % 2); P_ = np.stack([R_[:, None] * fl * np.cos(a), np.broadcast_to(y[:, None], (len(y), n)), R_[:, None] * fl * np.sin(a)], -1)
    if rotta: P_[-1, :, 1] += .9 * np.sin(a * 2 + rotta) + .5 * np.sin(a * 5 + rotta); P_[-2, :, 1] = np.minimum(P_[-2, :, 1], P_[-1, :, 1] - .3)
    L_ = [fuori(*griglia(P_, True)), scatola((0, -.45, 0), (1.5, .45, 1.5)), tornio([(1.42, 0), (1.42, .2), (1.2, .34), (1.3, .5), (1.05, .66)], 20)]
    if rotta: L_.append(fuori(np.r_[P_[-1], [P_[-1].mean(0) - [0, .5, 0]]], np.c_[np.arange(n), (np.arange(n) + 1) % n, np.full(n, n)]))
    else: L_ += [tornio([(.86, h - .2), (1.0, h), (1.5, h + .5), (1.55, h + .75)], 20), scatola((0, h + 1.05, 0), (1.62, .32, 1.62))]
    return [(unisci(*L_), 'statua', '#fff6e6')]
M.modello('Colonna', colonna(12), .3, fino=330, vicino=60, sonda=6, spigolo=30); M.modello('Colonna rotta 1', colonna(7, 1), .3, fino=300, vicino=50, spigolo=30); M.modello('Colonna rotta 2', colonna(3.4, 2.4), .3, fino=260, vicino=50, spigolo=30)
q = colonna(8, 1.4)[0]; M.modello('Colonna a terra', [((lambda P_: (np.stack([P_[:, 1] - 3.6, P_[:, 0] + .72, P_[:, 2]], -1), q[0][1]))(q[0][0]), 'statua', '#f2ead8')], .3, fino=260, vicino=50, spigolo=30)
q = tornio([(.02, -.05), (.34, 0), (.30, .14), (.62, .7), (.78, 1.25), (.66, 1.75), (.30, 2.1), (.27, 2.5), (.42, 2.62), (.30, 2.64), (.2, 2.3)], 16); M.modello('Anfora', [(q, 'statua', np.where(((q[0][:, 1] > 1.) & (q[0][:, 1] < 1.5))[:, None], col('#2a4a5a'), col('#d87a48'))), (tubo(curva([[.27, 2.4, 0], [.75, 2.2, 0], [.68, 1.7, 0]], 7), .07, 6), 'statua', '#d87a48'), (tubo(curva([[-.27, 2.4, 0], [-.75, 2.2, 0], [-.68, 1.7, 0]], 7), .07, 6), 'statua', '#d87a48')], fino=120, vicino=26)
M.modello('Balaustro', [(tornio([(.34, -.3), (.34, .12), (.2, .2), (.33, .5), (.17, .86), (.30, .98), (.30, 1.12)], 9), 'statua', '#fff4e2')], None, fino=130)
def figura(alto=1., arma='tridente', tri=5200, voxel=.14, corona=True):
    """Un re del mare di marmo, alto dieci metri: veste a pieghe, mantello, barba di onde, corona di corallo."""
    a = np.arange(40) / 40 * 2 * np.pi; y = np.linspace(-.2, 6.1, 12); rr = np.interp(y, [-.2, 1, 3.4, 4.6, 5.6, 6.1], [1.9, 1.75, 1.12, 1.25, 1.35, .9]); f_ = 1 + .10 * np.cos(a[None] * 11 + y[:, None] * .3) * np.interp(y, [0, 3.6, 4.4], [1, .7, 0])[:, None]; L_ = [chiudi(np.stack([rr[:, None] * f_ * np.cos(a), np.broadcast_to(y[:, None], (12, 40)), rr[:, None] * f_ * np.sin(a) * .8], -1))]
    L_ += [palla((s_ * 1.35, 5.7, 0), .62, 14, 9) for s_ in (-1, 1)] + [tubo(curva([[1.4, 5.7, 0], [2.3, 5.5, .7], [2.5, 6.6, 1.3], [2.45, 7.6, 1.5]], 12), np.linspace(.52, .32, 12), 10), palla((2.45, 7.7, 1.5), .42, 12, 8), tubo(curva([[-1.4, 5.7, 0], [-2.2, 4.6, .3], [-1.9, 3.8, 1.3]], 12), np.linspace(.52, .32, 12), 10), palla((-1.85, 3.8, 1.4), .4, 12, 8)]
    L_ += [tubo([[0, 6, 0], [0, 6.9, .05]], [.55, .45], 12), palla((0, 7.6, .12), .86, 20, 14), palla((0, 7.5, .98), .16, 8, 6)] + [tubo(curva([[x, 7.15, .62], [x * 1.5, 6.4, .95], [x * 1.3 + .1 * math.sin(k), 5.5 - .3 * abs(math.cos(k * 1.3)), 1.05]], 8), np.linspace(.27, .07, 8), 8) for k, x in enumerate(np.linspace(-.5, .5, 7))] + [tubo(curva([[x, 8.1, -.2], [x * 1.7, 7.2, -.6], [x * 1.9, 6.0, -.8]], 8), np.linspace(.34, .12, 8), 8) for x in np.linspace(-.62, .62, 6)] + [palla((s_ * .32, 7.72, .84), .13, 8, 6) for s_ in (-1, 1)]
    k = np.linspace(-1, 1, 13); L_.append(chiudi(np.stack([np.r_[np.stack([1.75 * k * w, np.full(13, y_), -.75 - .45 * np.cos(k * 9) * .4 * w - z_], -1), np.stack([1.75 * k[::-1] * w, np.full(13, y_), -1.05 - .45 * np.cos(k[::-1] * 9) * .4 * w - z_], -1)] for y_, w, z_ in ((6., .75, 0), (4, .95, .2), (2, 1.15, .5), (-.1, 1.35, .9))])))
    if corona: L_ += [tubo(curva([[.78 * math.cos(v), 8.15, .12 + .78 * math.sin(v)], [1.0 * math.cos(v), 8.8, .12 + 1.0 * math.sin(v)], [.92 * math.cos(v + .15), 9.5, .12 + .92 * math.sin(v + .15)]], 6), np.linspace(.2, .06, 6), 7) for v in np.arange(9) * .698]
    if arma == 'tridente': L_ += [tubo([[2.45, -.2, 1.5], [2.45, 10.2, 1.5]], .15, 9), tubo([[1.65, 10.2, 1.5], [3.25, 10.2, 1.5]], .15, 9), *[tubo([[2.45 + x, 10.2, 1.5], [2.45 + x, 11.7 + (x == 0) * .5, 1.5]], [.15, .04], 8) for x in (-.8, 0, .8)]]
    return fondi(L_, voxel, 1, lambda p, n: .03 * noise(p, .5, 7), tri)
FIG = figura(tri=1500, voxel=.17); M.modello('Guardiano', [(sposta(FIG, (0, 1.6, 0), 0, .62), 'statua', '#fff2de'), (scatola((0, .5, 0), (1.9, 1.1, 1.9)), 'statua', '#e8dcc8'), (scatola((0, 1.62, 0), (1.6, .14, 1.6)), 'statua', '#fff2de')], .22, fino=280, vicino=45, sonda=5)
def muro(seme):
    g = np.random.default_rng(seme); L_ = []; n = 7
    for i in range(n):
        h = 8.5 * (.35 + .65 * abs(math.sin(i * .8 + seme))) + g.uniform(-.6, .6); x = (i - n / 2 + .5) * 2.2; fin = i % 3 == 1 and h > 5
        L_ += [(scatola((x, h / 2 - .4, 0), (1.09, h / 2 + .4, .62), n=2), 'statua', TONO('#efe2cc', .08))] if not fin else [(scatola((x, .8, 0), (1.09, 1.2, .62)), 'statua', TONO('#efe2cc', .08)), (scatola((x, 4.6 + (h - 4.6) / 2, 0), (1.09, (h - 4.6) / 2, .62)), 'statua', TONO('#efe2cc', .08)), (scatola((x - .95, 3.3, 0), (.14, 1.35, .62)), 'statua', '#e0d2ba'), (scatola((x + .95, 3.3, 0), (.14, 1.35, .62)), 'statua', '#e0d2ba')]
    for z in (1, 2, 3): L_.append((scatola((-n * 1.1 + .6, 2.2 - z * .4, z * 2.1), (.6, 2.8 - z * .4, 1.05)), 'statua', TONO('#e8dac2', .08)))
    return L_
for k in (1, 2, 3): M.modello(f'Muro antico {k}', muro(k), .5, fino=320, vicino=60, sonda=4)
# ---------------- legno, nave, porto
def botte(): y = np.linspace(0, 2.1, 9); r_ = .62 + .24 * np.sin(np.pi * y / 2.1); t_ = tornio(np.c_[r_, y], 14); cer = np.zeros(len(t_[0]), bool); return [(t_, 'tavole', '#c89a68'), *[(tornio([(np.interp(v, y, r_) + .03, v - .09), (np.interp(v, y, r_) + .03, v + .09)], 14), 'ferro', '#8a7a6a') for v in (.35, .95, 1.75)], (tornio([(.62, 2.06), (.02, 2.06)], 14), 'tavole', '#b88a58')]
M.modello('Botte', botte(), .5, fino=130, vicino=30); M.modello('Cassa', [(scatola((0, .95, 0), (.95, .95, .95)), 'tavole', '#c8a070'), *[(scatola((x, .95, z), (.13, 1., .13)), 'legno', '#8a6a48') for x in (-.92, .92) for z in (-.92, .92)], *[(scatola((0, y, z), (1., .12, .06)), 'legno', '#8a6a48') for y in (.1, 1.8) for z in (-.98, .98)]], .6, fino=140, vicino=30)
M.modello('Cannone', [(tubo([[0, .95, -1.2], [0, .98, -.9], [0, 1.02, .4], [0, 1.08, 1.7], [0, 1.09, 1.85]], [.30, .46, .38, .29, .36], 14), 'ferro', '#5a6468'), (scatola((0, .45, -.3), (.5, .28, 1.)), 'legno', '#9a7448'), *[(tubo([[x * .52, .3, z], [x * .74, .3, z]], .32, 12), 'legno', '#7a5a38') for x in (-1, 1) for z in (-.9, .4)]], .4, fino=130, vicino=30)
M.modello('Lanterna', [(tornio([(.30, 0), (.34, .1), (.26, .16)], 8), 'ferro', '#6a5a3a'), (tornio([(.02, .17), (.25, .17), (.29, .5), (.24, .84), (.02, .84)], 8), 'luce', '#ffb84a'), (tornio([(.36, .84), (.16, 1.1), (.05, 1.3)], 8), 'ferro', '#6a5a3a'), *[(tubo([[.31 * math.cos(a), .1, .31 * math.sin(a)], [.33 * math.cos(a), .9, .33 * math.sin(a)]], .035, 4), 'ferro', '#6a5a3a') for a in (.4, 1.97, 3.54, 5.1)]], None, fino=260)
M.modello('Paletto', [(tubo([[0, -1.6, 0], [0, .6, 0], [0, 1.55, 0]], [.24, .22, .21], 8), 'legno', '#c8a078'), (palla((0, 1.6, 0), .27, 8, 6), 'legno', '#e0c090')], None, fino=170); M.modello('Bitta', [(tornio([(.5, -.2), (.42, .1), (.34, .7), (.52, .95), (.5, 1.15), (.02, 1.25)], 14), 'ferro', '#4a545a')], None, fino=150)
M.modello('Boa', [(tornio([(.02, -1.1), (1.1, -.6), (1.35, .1), (1., .7), (.42, 1.3), (.3, 2.6)], 16), 'pelle', '#ff4a30'), (palla((0, 2.9, 0), .38, 10, 8), 'luce', '#ffd04a')], None, fino=400)
def casa(seme, muri_, tetto):
    g = np.random.default_rng(seme); w, h, p_ = g.uniform(3.4, 4.6), g.uniform(5.2, 8.6), g.uniform(3.2, 4.2); L_ = [(scatola((0, h / 2 - 2, 0), (w, h / 2 + 2, p_), n=2), 'statua', muri_)]; q = np.array([[-w - .5, h - .2, -p_ - .5], [w + .5, h - .2, -p_ - .5], [w + .5, h - .2, p_ + .5], [-w - .5, h - .2, p_ + .5], [-w - .5, h + 2.6, 0], [w + .5, h + 2.6, 0]]); L_ += [((q[f][:, :], np.array([[0, 1, 2], [0, 2, 3]])), 'tavole', tetto) for f in ([3, 2, 5, 4], [1, 0, 4, 5])] + [((q[[0, 3, 4]] * [.92, 1, .9], [[0, 1, 2]]), 'statua', muri_), ((q[[1, 5, 2]] * [.92, 1, .9], [[0, 1, 2]]), 'statua', muri_)]
    for z in (-1, 1):
        for y in np.arange(2.0, h - 1.4, 2.7):
            for x in (-w * .55, 0, w * .55):
                if y < 2.5 and x == 0: L_ += [(scatola((x, 1.1, z * (p_ + .05)), (.75, 1.35, .08)), 'legno', '#7a4a2a')]; continue
                L_ += [(scatola((x, y + .5, z * (p_ + .02)), (.5, .75, .06)), 'piano', '#2a3a4a'), *[(scatola((x + s_ * .82, y + .5, z * (p_ + .06)), (.28, .8, .06)), 'legno', ('#3a8a9a', '#d85a3a', '#4a9a5a')[seme % 3]) for s_ in (-1, 1)]]
    return L_ + [(scatola((w * .5, h + 1.9, -p_ * .4), (.4, 1.1, .4)), 'statua', '#c89a80')]
for k, (a, b_) in enumerate((('#ffe2b0', '#d86a42'), ('#ffb8a0', '#b8583a'), ('#c8e8f0', '#d87a4a'), ('#fff4dc', '#c85a3a'))): M.modello(f'Casa {k + 1}', casa(k + 1, a, b_), None, sonda=6)
def pino(seme): g = np.random.default_rng(seme); t_ = curva([[0, -.5, 0], [.3, 3, .1], [.1, 6.4, -.1], [.5, 8.6, 0]], 9); ch = fondi([sposta((lambda q: (q[0] * [1, .42, 1], q[1]))(palla((0, 0, 0), g.uniform(1.6, 2.5), 14, 9)), (g.normal(.4, 1.7), 8.9 + g.normal(0, .5), g.normal(0, 1.7))) for _ in range(9)], .34, 1, lambda p, n: .35 * noise(p, .9, seme) + .18 * noise(p, .35, seme), 900); return [(tubo(t_, np.linspace(.42, .22, 9), 9), 'legno', '#a87a58'), (ch, 'prato', dipinge(ch[0], (7.5, '#5a7a3a'), (10.5, '#c8e07a')))]
M.modello('Pino 1', pino(1), .22, vicino=50); M.modello('Pino 2', pino(2), .22, vicino=50); dico('modelli')
#COSE
# ================================================================ i salti
BORDO = {'sabbia': ('corallo', '#ffb08a'), 'legno': ('legno', '#c8a078'), 'marmo': ('statua', '#fff2de'), 'roccia': ('grotta', '#8fa4c0'), 'corallo': ('corallo', '#ff9a90')}
for l in M.S.leaps:
    if l['cut'] is not None: M.vesti(l, 'ferro', '#b8c4c0', ('ferro', '#8fa8a0'), 'ferro', (.6, .7, .7), 'tavole', asse='ferro', trave='ferro', corpo='pelle', muschio='pelle'); continue
    k = str(M.land[int(l['d'] / M.step)]); p, uv = PELLE[k]; M.vesti(l, p, veste(k), BORDO[k], *{'marmo': ('statua', (1., .94, .84), 'statua'), 'legno': ('tavole', (.8, .66, .52), 'legno'), 'roccia': ('grotta', (.72, .74, .86), 'grotta')}.get(k, ('corallo', (1., .72, .62), 'corallo')), uv=uv, corpo='pelle', muschio='pelle', cappello='#ff8fa0', segno='brace')
    if l['kind'] == 'conchiglia': # la valva di dietro, spalancata, e la perla che brilla dentro
        a = np.linspace(-1.35, 1.35, 41); kk = np.linspace(0, 1, 9); A, K = np.meshgrid(a, kk, indexing='ij'); r_ = 5.4 * K * (1 + .07 * np.cos(A * 13)); y_ = r_ * np.cos(A) * .96 + .1; z_ = -1.9 * np.sin(K * 2.2) * (1 + .1 * np.cos(A * 13)); pc = M.pos(l['d'] + 7.6, l['lat'] - math.copysign(1, l['lat']) * 0, 0)
        h_ = float(M.verso(l['d'])); s_ = 1 if l['lat'] > 0 else -1; q = M.pos(l['d'] + 3.4, s_ * (float(W(l['d'])) + .8), -.4); PF = griglia(np.stack([np.sin(A) * r_, y_, z_], -1)); PF = (PF[0], np.r_[PF[1], PF[1][:, ::-1]]) if False else PF
        M.pezzo(f"valva {l['d']}", sposta(PF, q, h_ + s_ * math.pi / 2 + math.pi, 1.05, -.25), 'statua', dipinge(PF[0], (0, '#ff9ab0'), (3, '#ffd8c8'), (5.4, '#b86ad0')), chiuso=True, vede=300); M.pezzo(f"valva sotto {l['d']}", sposta((PF[0] * [1, .8, .8], PF[1]), q, h_ + s_ * math.pi / 2 + math.pi, 1.05, -1.62), 'statua', '#d890c0', chiuso=True, vede=300); M.pezzo(f"perla {l['d']}", palla(q + M.pos(l['d'] + 3.4, 0, 1.2) * 0 + [0, 1.5, 0], 1.05, 18, 12), 'brace', '#fff0ff', chiuso=True, vede=300); M.lume(q + [0, 1.8, 0], '#ffd8ff', 900, 1.)
dico('salti')
# ================================================================ cordoli e parapetti lungo la strada
def orlo_vivo(d0, d1, pelle, tinta, alto=1.05, largo=2.6, dentro=.6, seme=0):
    for s_ in (-1, 1):
        def sez(d): n_ = lambda k: (.75 + .5 * noise(np.c_[d.ravel() * .16, 0 * d.ravel() + s_ * 9 + k, 0 * d.ravel()], 1, 50 + seme))[:, None]; w = W(d); return np.concatenate([s_ * (w - dentro), s_ * (w - dentro * .4), s_ * (w + .5 * n_(1)), s_ * (w + largo * .62 * n_(2)), s_ * (w + largo)], 1), np.concatenate([-.25 + 0 * w, .55 * alto * n_(3), alto * n_(4), .8 * alto * n_(5), -1.4 + 0 * w], 1)
        for a in np.arange(d0, d1, 120): M.nastro(f'orlo {pelle} {int(a)} {s_}', a, min(a + 120, d1), sez, pelle, tinta, passo=1.6, buchi=lambda d, lat: M.aperto(d, lat), chiuso=bool(M.v('y', a + 20) < 0), vede=520)
def coralli_tinta(d, lat, P_): h = np.clip((.5 + .8 * noise(P_, 13, 61)) * 6, 0, 5.99); i = h.astype(int); return mix(arr[i], arr[(i + 1) % 6], sm((h - i - .5) / .5)[:, None]) * (.9 + .15 * noise(P_, 1.4, 62))[:, None]
orlo_vivo(170, 903, 'corallo', coralli_tinta, seme=1); orlo_vivo(2062, 2832, 'grotta', lambda d, lat, P_: np.ones((len(d), 3)) * col('#8fa6c8') * (.9 + .2 * noise(P_, 3, 63))[:, None], 1.25, 3., seme=2); orlo_vivo(2832, 3428, 'corallo', coralli_tinta, seme=3); orlo_vivo(3562, 4203, 'corallo', coralli_tinta, 1.3, 2.4, seme=4)
def corrente_fila(d0, d1, passo, f, lati=(-1, 1)):
    for i, d in enumerate(np.arange(d0, d1, passo)):
        for s_ in lati: f(float(d), s_, i)
def parapetto(d0, d1, alto=1.15):
    for s_ in (-1, 1):
        for a in np.arange(d0, d1, 90): M.nastro(f'parapetto {int(a)} {s_}', a, min(a + 90, d1), lambda d: (lambda w: (np.concatenate([s_ * (w - .1), s_ * (w - .1), s_ * (w + .85), s_ * (w + .85)], 1), np.concatenate([alto - .28 + 0 * w, alto + 0 * w, alto + 0 * w, alto - .28 + 0 * w], 1)))(W(d)), 'statua', '#fff4e2', passo=2.2, buchi=lambda d, lat: M.aperto(d, lat) | (noise(np.c_[d * .05, 0 * d + s_ * 3, 0 * d], 1, 71) > .33) & (d < 2100), chiuso=bool(M.v('y', a + 20) < 0), vede=420, spigolo=30)
    corrente_fila(d0 + 1, d1, 2.4, lambda d, s_, i: M.metti('Balaustro', *M.pos(d, s_ * (float(W(d)) + .38), 0), 0, 1, alto=alto / 1.12) if not M.aperto(np.array([d]), np.array([s_ * float(W(d))]))[0] and not (d < 2100 and noise(np.array([[d * .05, s_ * 3, 0]]), 1, 71)[0] > .38) else None)
parapetto(1190, 2058); parapetto(4207, 4688)
def corda(d0, d1, passo=4.4, alto=1.35):
    for s_ in (-1, 1):
        dd = np.arange(d0, d1 + .1, passo); [M.metti('Paletto', *M.pos(d, s_ * (float(W(d)) + .3), 0), R.uniform(0, 6), 1) for d in dd]; C = []
        for a, b_ in zip(dd, dd[1:]): k = np.linspace(0, 1, 5)[:-1]; C.append(M.pos(a + (b_ - a) * k, s_ * (W(a + (b_ - a) * k) + .3), alto - .32 * 4 * k * (1 - k)))
        if C: M.pezzo(f'corda {int(d0)} {s_}', tubo(np.concatenate(C), .10, 6), 'legno', '#f0d8b0', chiuso=bool(M.v('y', d0) < 0), vede=260)
corda(2, 158); corda(4694, 4798); corda(3436, 3474); corda(3496, 3556)
# ================================================================ il molo: assi, travi, piloni nell'acqua
L_ = []
for a, b_ in ((0, 161), (4690, M.L)):
    for s_ in (-1, 1): M.nastro(f'fianco molo {int(a)} {s_}', a, b_, lambda d: (np.concatenate([s_ * (W(d) + .9), s_ * (W(d) + .95), s_ * (W(d) + .2)], 1), np.concatenate([.1 + 0 * d, -1.5 + 0 * d, -1.6 + 0 * d], 1)), 'legno', '#a88058', chiuso=False)
    for d in np.arange(a + 4, b_, 11.5):
        w = float(W(d)); L_ += [(tubo(M.pos(np.full(7, d), np.linspace(-w - 1, w + 1, 7), -1.2), .42, 8), 'legno', '#9a7450')]
        for x in (-w + .6, -w * .35, w * .35, w - .6): p = M.pos(d, x, -1.1); L_.append((tubo(np.stack([p, p * [1, 0, 1] + [0, p[1] * .3 - 3, 0], p * [1, 0, 1] + [0, -20, 0]]), .52, 9), 'legno', TONO('#8a6a4a')))
for s_ in (-1, 0, 1): d = np.r_[np.arange(4692, M.L, 6), np.arange(M.L, M.L + 158, 6)]; L_.append((tubo(M.pos(d, s_ * W(d) * .8, -.95), .34, 6), 'legno', '#a07a55'))
M.gruppo('molo', L_)
# il traguardo: due alberi di nave con lo striscione, e la scacchiera sulle assi
w = float(W(0)); q0, q1 = M.pos(2, -w - 1.6, -1.5), M.pos(2, w + 1.6, -1.5); L_ = [(tubo([q, q + [0, 8, 0], q + [0, 17, 0]], [.62, .55, .42], 10), 'legno', '#c89a68') for q in (q0, q1)] + [(palla(q + [0, 17.4, 0], .8, 12, 9), 'pelle', '#ffc81f') for q in (q0, q1)] + [(tubo([q0 + [0, 14.6, 0], (q0 + q1) / 2 + [0, 14.1, 0], q1 + [0, 14.6, 0]], .3, 8), 'legno', '#c89a68')]
k = np.linspace(0, 1, 25); y_ = np.linspace(0, 1, 5); K, Y = np.meshgrid(k, y_, indexing='ij'); B_ = q0 + (q1 - q0) * K[..., None] + np.stack([0 * K, 14.2 - .5 * 4 * K * (1 - K) - Y * (3.2 + .5 * np.abs(np.sin(K * 25))), .25 * np.sin(K * 14 + Y)], -1); L_.append((griglia(B_), 'pelle', '#e8402a')); M.gruppo('traguardo', L_)
for i in range(16):
    for j in range(3): x0 = -w + i * w / 8; c = '#fff8ea' if (i + j) % 2 else '#1d1f26'; M.pezzo(f'scacco {i} {j}', griglia(np.stack([M.pos(np.array([4 + j * 1.9, 4 + j * 1.9]), np.array([x0, x0 + w / 8]), .035), M.pos(np.array([5.9 + j * 1.9, 5.9 + j * 1.9]), np.array([x0, x0 + w / 8]), .035)])), 'piano', c, vede=260, ombra=False)
# ================================================================ il sottomarino affondato: ci si passa dentro
A0, A1 = 26, 127; m = np.linspace(A0, A1, 52); a = np.linspace(0, 2 * np.pi, 41)[:-1]; rag = lambda m: 8.6 * np.interp(m, [A0, A0 + 14, A0 + 30, A1 - 26, A1 - 8, A1], [.86, .95, 1, 1, .97, .90]); cy = lambda a_: np.where(np.sin(a_) < 0, .60, 1.) * np.sin(a_)
def scafo(r_, extra=0.): Rm = rag(m)[:, None] + r_; return CUT.at(m[:, None] + (m[:, None] > A1 - 1) * (1.5 * np.sin(a * 7) + .8 * np.sin(a * 13)) - (m[:, None] < A0 + 1) * (1.8 * np.sin(a * 6 + 1) + .9 * np.sin(a * 11)), Rm * np.cos(a)[None], 3.3 + Rm * cy(a)[None])
P1, F1 = griglia(scafo(0), True); P2, F2 = griglia(scafo(-.45), True); M.pezzo('sottomarino fuori', (P1, F1), 'ferro', mix(col('#7fb8a8'), col('#c8a080'), np.clip(.5 + noise(P1, 7, 81), 0, 1)[:, None]) * np.where(np.abs(((np.tile(a, len(m)) + .4) % (2 * np.pi)) - 3.5) < 9, 1, 1)[:, None], chiuso=True); M.pezzo('sottomarino dentro', (P2, F2[:, ::-1]), 'ferro', '#b8c8c0', chiuso=True)
L_ = [(tubo(CUT.at(np.full(33, v), (rag(v) - .5) * np.cos(np.linspace(-.42, np.pi + .42, 33)), 3.3 + (rag(v) - .5) * cy(np.linspace(-.42, np.pi + .42, 33))), .30, 7), 'ferro', '#9ab0a8') for v in np.arange(A0 + 3, A1 - 2, 7.)]
for x, y_, r_, c in ((-5.6, 8.6, .32, '#d8a040'), (-6.5, 7.4, .24, '#c86a4a'), (5.8, 8.4, .38, '#8ab0c0'), (6.8, 6.8, .22, '#d8a040'), (-7.6, 4.2, .2, '#8ab0c0')): v = np.arange(A0 + 2, A1 - 2, 3.); L_.append((tubo(CUT.at(v, x, y_ + .06 * np.sin(v)), r_, 8), 'ferro', c))
for i, v in enumerate(np.arange(A0 + 6.5, A1 - 4, 7.)): p = CUT.at(v, 0, 3.3 + rag(v) - 1.0); L_.append((sposta(tornio([(.02, .3), (.5, .22), (.62, -.1), (.45, -.35), (.02, -.45)], 10), p), 'luce', '#ff5a3a' if i % 3 == 2 else '#ffe0a0')); M.lume(p - [0, .9, 0], '#ff6a4a' if i % 3 == 2 else '#ffd89a', 1500, .5)
for i, v in enumerate(np.arange(A0 + 10, A1 - 6, 7.)): # oblo': la luce del mare dentro, quella del sottomarino fuori
    for s_ in (-1, 1):
        for r_, c in ((rag(v) + .12, '#ffd070'), (rag(v) - .52, '#6ff0ff')): an = np.linspace(0, 2 * np.pi, 15)[:-1]; e_ = .42; q = CUT.at(v + .95 * np.cos(an), s_ * r_ * np.cos(e_ + .11 * np.sin(an)), 3.3 + r_ * np.sin(e_ + .11 * np.sin(an))); L_.append(((np.r_[q, [CUT.at(v, s_ * r_ * math.cos(e_), 3.3 + r_ * math.sin(e_))]], np.c_[np.arange(14), (np.arange(14) + 1) % 14, np.full(14, 14)]), 'luce', c)); L_.append((tubo(np.r_[q, q[:1]], .14, 5, False), 'ferro', '#d8b070'))
for s_ in (-1, 1): L_.append((scatola(CUT.at(76, s_ * 6.2, 1.2), (.9, 1.5, 3.4), float(CUT.verso(76)), n=2), 'ferro', '#7a9088')); [L_.append((sposta(tornio([(.02, .06), (.30, .05), (.34, -.05)], 12), CUT.at(73.6 + j * 1.15, s_ * 5.25, 1.9 + .5 * (j % 2)), float(CUT.verso(76)) , 1, 0, s_ * 1.57), 'luce', ('#7aff8a', '#ff8a4a', '#6ad8ff')[j % 3])) for j in range(5)]
vt = 66.; t_ = CUT.at(vt, 0, 3.3 + rag(vt)); h_ = float(CUT.verso(vt)); k = np.linspace(0, 2 * np.pi, 25)[:-1]; L_ += [(sposta(chiudi(np.stack([np.stack([1.9 * f * np.cos(k), np.full(24, y_), 5.2 * f * np.sin(k) - .3 * y_], -1) for y_, f in ((-1.6, 1.12), (1.5, 1), (4.6, .92), (5.4, .8))])), t_, h_), 'ferro', '#8ac0b0'), (tubo([t_ + [0, 5, 0], t_ + [0, 10.5, 0], t_ + [0, 11.2, 0]], .24, 8), 'ferro', '#c8d0c8'), (scatola(t_ + [0, 11.3, 0], (.35, .35, .7), h_ + .6), 'ferro', '#c8d0c8'), (scatola(t_ + [0, 2.6, 0], (4.2, .18, 1.1), h_), 'ferro', '#7ab0a0')]
v = np.arange(-6, CUT.len + 7, 1.5); x_ = np.linspace(-1, 1, 9); q = CUT.at(v[:, None], x_[None] * (CUT.half + .4), .03); de, _, yy = M.vicino(q[..., 0], q[..., 2], q[..., 1] + 1, piano=8); q[..., 1] -= np.where(de.reshape(q.shape[:2]) < -.3, .22, 0); PF = griglia(q); mc = np.repeat(v, 9)[PF[1]].mean(1); dentro_ = (mc > A0) & (mc < A1)
for nome, k in (('ferro', dentro_), ('sabbia', ~dentro_)): used, inv = np.unique(PF[1][k], return_inverse=True); M.pezzo(f'pavimento scorciatoia {nome}', (PF[0][used], inv.reshape(-1, 3)), nome, '#c8d0c8' if nome == 'ferro' else '#fff0d0', chiuso=True)
for v in (*np.arange(4, A0, 4.5), *np.arange(A1 + 4, CUT.len - 4, 4.5)):
    for s_ in (-1, 1): p = CUT.at(v, s_ * (CUT.half + 1.3)); M.metti('Scoglio 3', *(p - [0, .5, 0]), R.uniform(0, 6), .8) if M.vicino(p[0:1], p[2:3], p[1:2])[0][0] > 1.5 else None
M.gruppo('sottomarino cose', L_, chiuso=True, vede=300)
def freccia(d, lat, verso_):
    h = float(M.verso(d)); o = M.pos(d, lat, 0); rt, fw = np.array([-math.cos(h), 0, math.sin(h)]), np.array([math.sin(h), 0, math.cos(h)]); [M.pezzo(f'cartello {int(d)} {i}', (P_, I), {'tinta': 'brace'}.get(c, 'legno'), t_, chiuso=bool(o[1] < 0), vede=260) for i, (P_, I, c, t_) in enumerate(SALTI.cartello(lambda x, y, z: o + rt * x * -verso_ + [0, y, 0] - fw * z))]
freccia(CUT.d0 - 26, (float(W(CUT.d0 - 26)) + 2.2), -1)
dico('sottomarino')
# ================================================================ il galeone: stiva, ponte, castello, alberi
def ponte_y(x, z): e, d, y = M.vicino(x, z, np.full(np.size(x), -41.), piano=14); y = np.where((d > 3400) & (d < 3600), y, -41.2); k = sm((e - 3) / 14); return np.where(e < 900, (y - .32) * (1 - k) + (-41.4) * k, -41.4).reshape(np.shape(x))
G0, G1 = 948, 1176; gd = np.arange(G0, G1 + 1, 3.); gx = lambda d, lat, y: (lambda p: np.stack(np.broadcast_arrays(p[..., 0], y, p[..., 2]), -1))(M.pos(d, lat, 0)); wi = lambda d: W(d) + 1.3
def fila_scafo(s_, f): # f: 0 chiglia .. 1 murata
    d = gd[:, None]; y0 = M.v('y', d); y1 = -39.6; k = f[None]; y = mix(y0 - 7.5, y1, k); lat = wi(d) + np.interp(k, [0, .10, .27, .55, .8, 1], [-13, -4, .9, 4.6, 5.0, 3.6]); jag = (d < G0 + 1) * (-4 * np.abs(np.sin(k * 9)) - 2 * np.sin(k * 23)) + (d > G1 - 2) * (5 * np.abs(np.sin(k * 8 + 1)) + 2 * np.sin(k * 21)); return gx(d + jag, s_ * lat, y)
f_ = np.linspace(0, 1, 19); 
for s_ in (-1, 1):
    Pq, Fq = griglia(fila_scafo(s_, f_)); buchi_ = (lambda c: (noise(c, 8, 91) > .47) & (c[:, 1] > -58) & (c[:, 1] < -45))(Pq[Fq].mean(1)); cannoni = np.zeros(len(Fq), bool); M.pezzo(f'scafo {s_}', (Pq, Fq[~buchi_]), 'tavole', mix(col('#8a6a4a'), col('#c8a878'), np.clip(.5 + .8 * noise(Pq, 9, 92), 0, 1)[:, None]), chiuso=True); C = fila_scafo(s_, f_)
    M.pezzo(f'murata {s_}', tubo(C[:, -1] + [0, .1, 0], .45, 8), 'legno', '#d8a868', chiuso=True); [M.pezzo(f'cinta {s_} {j}', tubo(C[:, j] , .34, 7), 'legno', '#a87a4a', chiuso=True) for j in (9, 13, 16)]
L_ = []
for i, d in enumerate(np.arange(G0 + 4, G1 - 2, 8.)): # le costole della nave, e le travi del ponte
    y0 = float(M.v('y', d)); w = float(wi(d))
    for s_ in (-1, 1): ks = np.linspace(.05, .98, 12); L_.append((tubo(gx(np.full(12, d), s_ * (w + np.interp(ks, [0, .10, .27, .55, .8, 1], [-13, -4, .9, 4.6, 5.0, 3.6]) - .5), mix(y0 - 7.5, -39.6, ks)), .52, 8), 'legno', TONO('#9a7448')))
    x = np.linspace(-w - 4.4, w + 4.4, 13); q = gx(np.full(13, d), x, 0.); yy = ponte_y(q[:, 0], q[:, 2]) - 1.0; q[:, 1] = yy; ok = ~np.any([np.abs(M.pos(l['d'] + 8, 0, 0)[0] - q[:, 0]) < 9 for l in M.S.leaps if l['d'] == 3478], 0) | (np.abs(q[:, 2] - M.pos(3486, 0, 0)[2]) > 9); L_.append((tubo(q, .48, 8), 'legno', TONO('#9a7448')))
    for s_ in (-1, 1): L_.append((tubo(np.stack([gx(d, s_ * (w + 3.6), yy[0] - 4.6), gx(d, s_ * (w + 1.4), yy[0] - 1.6), gx(d, s_ * (w - 1.6), yy[0] - .6)]), .36, 6), 'legno', '#8a6640'))
    if i % 2 == 0:
        for s_ in (-1, 1): p = gx(d + 1.5, s_ * (w - .6), yy[0] - 4.2); M.metti('Lanterna', *p, i, 1.5); M.lume(p + [0, .4, 0], '#ffb45a', 5200, .7); L_.append((tubo([p + [0, 1.8, 0], p + [0, 3.4, 0]], .06, 4), 'ferro', '#8a7a5a'))
# il ponte, con le assi che mancano e la luce che scende
dx = np.arange(G0 + 1, G1 + 1, 2.); lx = np.linspace(-1, 1, 23); q = gx(dx[:, None], lx[None] * (wi(dx)[:, None] + 4.6), 0.); q[..., 1] = ponte_y(q[..., 0], q[..., 2]); PF = griglia(q); c = PF[0][PF[1]].mean(1); eb, db, _ = M.vicino(c[:, 0], c[:, 2], c[:, 1], piano=10); leap = next(l for l in M.S.leaps if l['d'] == 3478); buca = (eb < 1.2) & (db > 3478 + leap['pit'][0] - 1.) & (db < 3478 + leap['pit'][1] + 1.); manca = (eb > 3) & (noise(c, 11, 93) > .40); M.pezzo('ponte', (PF[0], PF[1][~buca & ~manca]), 'assi', '#e8cca0', uv=PF[0][:, [2, 0]] / 12, chiuso=True)
# la passerella che sale sul ponte dal gorgo, e quella che ne scende
for a, b_ in ((3430, 3466), (3540, 3560)):
    for d in np.arange(a + 3, b_, 8.):
        w = float(W(d))
        for s_ in (-.8, .8): p = M.pos(d, s_ * w, -.6); y, _, = RG.giu(p[0], p[2], p[1] - 2); y = -60. if not np.isfinite(y) else float(y); L_.append((tubo([[p[0], y - 2, p[2]], p], .55, 8), 'legno', '#9a7448'))
        L_.append((tubo(M.pos(np.full(5, d), np.linspace(-w, w, 5), -.6), .42, 7), 'legno', '#9a7448'))
# alberi, pennoni e vele strappate
for i, (d, lat, alto_, inc) in enumerate(((986, -3, 33, .05), (1046, 9, 47, -.03), (1146, 2, 38, .10))):
    p = gx(d, lat, -41.4); h = float(M.verso(d)); fw = np.array([math.sin(h), 0, math.cos(h)]); rt = np.array([-math.cos(h), 0, math.sin(h)]); top = p + [0, alto_, 0] + fw * alto_ * inc; L_.append((tubo(np.linspace(p - [0, 6, 0], top, 9), np.linspace(1.35, .5, 9), 12), 'legno', '#c8a070')); L_.append((sposta(tornio([(1.1, 0), (2.5, .5), (2.7, 1.5), (2.4, 1.5), (1.0, .6)], 14), p + (top - p) * .74), 'tavole', '#c8a070'))
    for j, (f, lung, storta) in enumerate(((.46, 15, .06), (.86, 9.5, -.09))):
        c = p + (top - p) * f; y_ = np.linspace(-1, 1, 9); yd = c + rt * y_[:, None] * lung + np.array([0, 1, 0]) * (y_[:, None] * storta * lung); L_.append((tubo(yd, .42 * (1.2 - np.abs(y_) * .6), 8), 'legno', '#b08a5a')); giu = 11.5 if j == 0 else 9.; U_, V_ = np.meshgrid(np.linspace(-.93, .93, 17), np.linspace(0, 1, 11), indexing='ij'); pancia = np.sin(V_ * np.pi * .9) * (1 - U_ ** 2) * 3.4; Pv = c + rt * (U_ * lung * (1 - .10 * V_))[..., None] + np.array([0, 1, 0]) * (U_ * storta * lung - V_ * giu)[..., None] + fw * (pancia + .5)[..., None]; PFv = griglia(Pv); cv = PFv[0][PFv[1]].mean(1); vv = np.repeat(np.linspace(0, 1, 11)[None], 17, 0).ravel()[PFv[1]].mean(1); strappo = noise(cv, 3.6, 94 + i * 3 + j) > .42 - .62 * np.maximum(vv - .55, 0) * 1.6; M.pezzo(f'vela {i} {j}', (PFv[0], PFv[1][~strappo]), 'pelle', mix(col('#f2e8d0'), col('#c8d8b8'), np.clip(.5 + noise(PFv[0], 4, 95), 0, 1)[:, None]), chiuso=True, spigolo=180)
    for s_ in (-1, 1): [L_.append((tubo(curva([gx(d + e, s_ * (float(wi(d)) + 3.4), -39.8), (gx(d + e, s_ * (float(wi(d)) + 3.4), -39.8) + p + (top - p) * .74) / 2 - [0, 1.2, 0], p + (top - p) * .74], 7), .09, 4, False), 'legno', '#d8c8a0')) for e in (-6, -2, 2, 6)]
M.pezzo('bandiera', griglia(np.stack([gx(1046, 9, 5.8) + np.array([[k * 5.2, .5 * math.sin(k * 5) - y_ * (2.6 - .6 * k) + 0, .5 * math.sin(k * 6)] for y_ in (0, .5, 1)]) + [0, -.4, 0] for k in np.linspace(0, 1, 9)])), 'pelle', '#e8402a')
# il castello di poppa sopra l'entrata: finestre accese, balconata, lanternone
d = G0 + 2; w = float(wi(d)); h = float(M.verso(d)); o = gx(d, 0, -41.4); bx = lambda x, y, z, hx, hy, hz, p_, c, n=1: L_.append((sposta(scatola((x, y, z), (hx, hy, hz), n=n), o, h), p_, c)); 
for y_, hy, hz, sp in ((3.6, 3.6, 9, 0), (10.4, 3.2, 7, .8)):
    for s_ in (-1, 1): bx(s_ * (w + 3.4 - sp), y_, hz, .35, hy, hz, 'tavole', '#c89a62', 3)
    bx(0, y_, .2 + sp, w + 3.4 - sp, hy, .35, 'tavole', '#c89a62', 5); bx(0, y_ + hy, hz + sp, w + 4 - sp, .3, hz + .4, 'assi' if False else 'tavole', '#d8b07a', 4); bx(0, y_ - hy, -.4 + sp, w + 4.2 - sp, .35, .5, 'legno', '#e8b850'); bx(0, y_ + hy, -.4 + sp, w + 4.2 - sp, .35, .5, 'legno', '#e8b850')
    for i, x in enumerate(np.linspace(-w + 1.5, w - 1.5, 9)): bx(x, y_ - .2, -.25 + sp, 1.35, 1.75, .12, 'luce', '#ffc45a'); bx(x, y_ - .2, -.4 + sp, .10, 1.8, .1, 'legno', '#7a5630'); bx(x, y_ - .2, -.4 + sp, 1.4, .10, .1, 'legno', '#7a5630'); [bx(x + e_, y_ - .2, -.35 + sp, .14, 1.95, .14, 'legno', '#e8b850') for e_ in (-1.45, 1.45)]; M.lume(o + gira(np.array([[x, y_, -3.]]), h)[0], '#ffb85a', 2600, 1.) if i % 3 == 1 else None
bx(0, -3.2, -.6, w + 4.6, .7, .6, 'legno', '#e8b850'); [L_.append((sposta(tubo(curva([[s_ * (w + 3.8), -4, -.4], [s_ * (w + 2.6), -11, -.6], [s_ * (w + .2), -17, -.3]], 9), np.linspace(1.1, .7, 9), 8), o, h), 'legno', '#d8a044')) for s_ in (-1, 1)]; [M.metti('Lanterna', *(o + gira(np.array([[x, 14.6, -.6]]), h)[0]), 0, 3.2) for x in (-w, 0, w)]
# prua: il bompresso spezzato, il drago di legno e lo squarcio da cui si salta fuori
d = G1 - 1; h = float(M.verso(d)); o = gx(d, 0, -41.4); L_ += [(sposta(tubo([[0, .5, -14], [0, 4, 4], [0, 8, 21]], [.95, .8, .5], 10), o, h), 'legno', '#c8a070')]; dr = fondi([tubo(curva([[0, 2.2, 6], [0, 1.2, 11], [0, 4.2, 15.5], [0, 8.2, 16.4], [0, 9.6, 19]], 16), np.interp(np.linspace(0, 1, 16), [0, .6, 1], [1.9, 1.2, .9]), 12), palla((0, 9.7, 19.8), 1.45, 16, 11), tubo([[0, 9.6, 20.4], [0, 9.3, 22.6]], [1.15, .6], 12), tubo([[0, 8.6, 20.2], [0, 7.7, 22.]], [.75, .4], 10), *[tubo(curva([[s_ * .7, 10.8, 19.4], [s_ * 1.5, 12.3, 18.2], [s_ * 1.3, 13.4, 16.6]], 8), np.linspace(.42, .08, 8), 8) for s_ in (-1, 1)], *[palla((0, 4.8 + k * .9 + 2.2 * (k > 3), 14.4 - .1 * k), .5, 8, 6) for k in range(6)]], .30, 1, lambda p, n: .10 * noise(p, .7, 96), 2600); L_ += [(sposta(dr, o, h), 'legno', '#e8b050'), *[(sposta(palla((s_ * .95, 10.2, 20.6), .34, 10, 8), o, h), 'luce', '#8affc0') for s_ in (-1, 1)]]
M.gruppo('galeone', L_, chiuso=True)
def tesoro(p, r_, seme):
    g = np.random.default_rng(seme); n = 170; P_, F_ = palla((0, 0, 0), 1, 26, 12); P_ = P_ * [r_, r_ * .42, r_] ; P_ = P_ + .16 * noise(P_, .35, seme)[:, None] * np.array([1, 1.4, 1]); M.pezzo(f'oro {seme}', (P_ + p, F_), 'pelle', mix(col('#c87a10'), col('#ffd84a'), np.clip(.5 + .9 * noise(P_, .22, seme + 2), 0, 1)[:, None]), chiuso=True, vede=220, spigolo=12); L_ = []
    for _ in range(46): a_, q_ = g.uniform(0, 6.28), math.sqrt(g.random()) * r_ * 1.15; y_ = .42 * r_ * math.sqrt(max(0, 1 - (q_ / r_) ** 2)) if q_ < r_ else 0; L_.append((sposta(tornio([(.02, .05), (.26, .04), (.28, -.04)], 9), p + [math.cos(a_) * q_, y_ + .06, math.sin(a_) * q_], g.uniform(0, 6), 1, g.uniform(-.7, .7)), 'pelle', '#ffe070'))
    L_ += [(sposta(masso(seme + k, (.3, .34, .3), tri=24, forte=0), p + [g.uniform(-r_, r_) * .6, r_ * .42, g.uniform(-r_, r_) * .6]), 'brace', c) for k, c in enumerate(('#ff3a5a', '#3affb0', '#5a9aff', '#ff3a5a'))]; M.gruppo(f'monete {seme}', L_, chiuso=True, vede=160); M.lume(p + [0, r_ * .9, 0], '#ffc040', 1500, .8)
for i, (d, s_) in enumerate(((1030, 1), (1088, -1), (1130, 1))): tesoro(M.pos(d, s_ * (float(W(d)) - 1.6), 0), 2.6, 200 + i * 11)
for d in np.arange(958, 1170, 5.2):
    for s_ in (-1, 1):
        n = R.choice(['Botte', 'Cassa', 'Botte', 'Cannone', '-']); w = float(W(d)); 
        if n != '-' and min(abs(d - q) for q in (1030, 1088, 1130)) > 4.5: M.metti(n, *M.pos(d + R.uniform(-1, 1), s_ * (w + (.9 if n != 'Cannone' else 1.4)), 0), float(M.verso(d)) + (-s_ * math.pi / 2 if n == 'Cannone' else R.uniform(0, 6)), 1.15 if n != 'Cannone' else 1.35)
for d, lat, n in ((1120, -26, 'Cannone'), (1000, 22, 'Cannone'), (1020, 22, 'Cannone'), (1150, 22, 'Cassa'), (1012, -20, 'Botte'), (1016, -21, 'Botte'), (1124, 23, 'Botte')): p = gx(d, lat, -41.4); M.metti(n, *p, float(M.verso(d)) + (math.pi / 2 if lat < 0 else -math.pi / 2), 1.3) if M.vicino(p[0:1], p[2:3], p[1:2])[0][0] > 2 else None
dico('galeone')
# ================================================================ la citta' sommersa
def suolo(x, z, y0=-40.): y, n = RG.giu(x, z, y0); return float(y) if np.isfinite(y) else -80.
def libero(x, z, y, r_): e = M.vicino(np.atleast_1d(x), np.atleast_1d(z), np.atleast_1d(y) + 3., k=80, piano=15)[0]; return e > r_
def colonnato(d0, d1, passo, lati=(-1, 1), oltre=4.2, trav=True):
    for s_ in lati:
        prima = None
        for i, d in enumerate(np.arange(d0, d1, passo)):
            p = M.pos(d, s_ * (float(W(d)) + oltre), 0); y = suolo(p[0], p[2], p[1] + 12); g = R.random(); h = float(M.verso(d)); e = M.vicino(p[0:1], p[2:3], np.array([p[1] + 8]), piano=11)[0][0]
            if e < 2.: prima = None; continue
            if g < .66: M.metti('Colonna', p[0], y, p[2], h, 1.); q = np.array([p[0], y + 13.4, p[2]]); (M.gruppo(f'architrave {int(d)} {s_}', [(scatola((prima + q) / 2 + [0, .75, 0], (1.5, .75, np.linalg.norm(q - prima) / 2 + 1.4), math.atan2(*(q - prima)[[0, 2]]), n=3), 'statua', '#f6ead4'), (scatola((prima + q) / 2 + [0, 1.75, 0], (2., .28, np.linalg.norm(q - prima) / 2 + 1.8), math.atan2(*(q - prima)[[0, 2]]), n=2), 'statua', '#fff6e4')], chiuso=True, vede=420) if trav and prima is not None and abs(prima[1] - q[1]) < 1.2 and R.random() < .75 else None); prima = q
            else: M.metti('Colonna rotta 1' if g < .86 else 'Colonna rotta 2', p[0], y, p[2], h, 1.); prima = None
            if g > .80: q = M.pos(d + 3, s_ * (float(W(d)) + oltre + 4), 0); M.metti('Colonna a terra', q[0], suolo(q[0], q[2], q[1] + 12), q[2], R.uniform(0, 6), 1.)
colonnato(1396, 1606, 10.5); colonnato(1196, 1238, 10.5); colonnato(1640, 1730, 11, trav=False)
# la porta della citta'
def porta(d, alto_=17.):
    w = float(W(d)); h = float(M.verso(d)); o = M.pos(d, 0, 0); a = np.linspace(0, np.pi, 25); r0 = w + 1.4; L_ = []
    for z, r1, c in ((0, r0 + 3.2, '#f2e4cc'),): 
        din = np.stack([r0 * np.cos(a), 5 + (alto_ - 5) * .82 * np.sin(a)], -1); ext = np.stack([r1 * np.clip(np.cos(a) * 1.35, -1, 1), np.where(np.sin(a) > .05, alto_ + 1.5, 5.)], -1); sez = np.stack([np.c_[din, np.full(25, -2.)], np.c_[ext, np.full(25, -2.)], np.c_[ext, np.full(25, 2.)], np.c_[din, np.full(25, 2.)]], 1); L_.append((sposta(chiudi(sez), o, h), 'statua', c))
    for s_ in (-1, 1): L_ += [(sposta(scatola((s_ * (r0 + 1.6), 1., 0), (1.6, 5., 2.), n=4), o, h), 'statua', '#f2e4cc'), (sposta(tornio([(1.2, -2), (1.1, 12), (1.6, 12.6), (1.6, 13.3), (.02, 13.3)], 18), o + gira(np.array([[s_ * (r0 + 1.2), 0, -3.2]]), h)[0]), 'statua', '#fff4e0'), (sposta(palla((0, 0, 0), 1.5, 16, 11), o + gira(np.array([[s_ * (r0 + 1.2), 14.6, -3.2]]), h)[0]), 'luce', '#5affea')]; M.lume(o + gira(np.array([[s_ * (r0 - 1), 13, -5]]), h)[0], '#6affea', 5200, 1.2)
    L_ += [(sposta(scatola((0, alto_ + 2.4, 0), (r0 + 5, 1., 2.8), n=6), o, h), 'statua', '#fff4e0'), (sposta((lambda k: chiudi(np.stack([np.stack([k * r0, alto_ + 3.4 + 4.6 * (1 - np.abs(k)), 0 * k + z], -1) for z in (-2.2, 2.2)])))(np.r_[np.linspace(-1, 1, 9), [0]] if False else np.array([-1, -.5, 0, .5, 1., .3, -.3])), o, h), 'statua', '#f2e4cc')]
    k = np.linspace(-.45, .45, 9); [L_.append((sposta(tubo(curva([[x * 6, alto_ + 4., -2.4], [x * 9, alto_ + 5.6, -2.5], [x * 5, alto_ + 6.8 - abs(x) * 2, -2.4]], 6), [.3, .28, .24, .2, .14, .08], 7), o, h), 'pelle', '#ffc83a')) for x in k]; M.gruppo(f'porta {d}', L_, chiuso=True)
porta(1192)
# il colosso al tornante, con il mare in mano
cx, cz = 818., 206.; y0 = min(suolo(cx, cz, -30) - 1, -72.); COL = figura(tri=9000, voxel=.105); hc = math.atan2(680 - cx, 190 - cz) - .25; k_ = 4.3
M.pezzo('colosso', sposta(COL, (cx, y0 + 8, cz), hc, k_), 'statua', '#fff2dc', chiuso=True); [M.pezzo(f'colosso base {i}', sposta(tornio([(r_, 0), (r_, h_), (.02, h_)], 48), (cx, y0 + y_, cz)), 'statua', c, chiuso=True, spigolo=30) for i, (r_, h_, y_, c) in enumerate(((19, 3.4, -1.5, '#e8dac2'), (16, 3.2, 1.5, '#f2e4cc'), (13, 4., 4.4, '#fff2dc')))]
sf = gira(np.array([[2.45 * k_, 12.9 * k_ + 3, 1.5 * k_]]), hc)[0] + [cx, y0 + 8, cz]; M.pezzo('colosso sfera', palla(sf, 3.4, 28, 18), 'luce', '#48e8ff', chiuso=True); M.lume(sf - [0, 1, 0], '#58e8ff', 60000, 3.); [M.pezzo(f'colosso anello {i}', tubo(sf + gira(np.stack([4.8 * np.cos(np.linspace(0, 6.2832, 33)), 0 * np.linspace(0, 1, 33), 4.8 * np.sin(np.linspace(0, 6.2832, 33))], -1), i, .5 + i * .9), .22, 7), 'pelle', '#ffcc4a', chiuso=True) for i in range(2)]
# i bracieri d'oro lungo il viale, con la fiamma che sott'acqua non si spegne
M.modello('Braciere', [(tornio([(1.1, -.5), (1.1, .3), (.45, .7), (.34, 2.3), (.5, 2.6), (1.25, 3.3), (1.4, 3.7), (1.15, 3.6), (.02, 3.3)], 14), 'pelle', '#e8a83a'), (sposta(masso(9, (.75, 1.25, .75), tri=60), (0, 4.4, 0)), 'luce', '#ffb43a')], None, fino=330)
for d in np.arange(1222, 2050, 34):
    for s_ in (-1, 1): p = M.pos(d, s_ * (float(W(d)) + 2.6), 0); y = suolo(p[0], p[2], p[1] + 10); (M.metti('Braciere', p[0], max(y, p[1] - 2.2), p[2], 0, 1.15), M.lume((p[0], max(y, p[1] - 2.2) + 6.6, p[2]), '#ffb45a', 6500, .8)) if libero(p[0], p[2], p[1], 1.2)[0] or d > 1700 else None
for i in range(10): a = i * .628; x, z = cx + 23.5 * math.cos(a), cz + 23.5 * math.sin(a); M.metti('Guardiano' if i % 5 == 0 else 'Colonna rotta 2' if i % 3 == 0 else 'Anfora', x, suolo(x, z, -55), z, -a + math.pi / 2, 1 if i % 5 == 0 else 1.2) if M.vicino([x], [z], [y0 + 8])[0][0] > 2.5 else None
# il tempio nel mezzo dell'anello
tx, tz = 578., 408.; ty = min(suolo(tx + a, tz + b_, -45) for a in (-14, 0, 14) for b_ in (-20, 0, 20)); L_ = [(sposta(scatola((0, 1 + i * 1.1, 0), (17 - i * 1.3, 1.1, 24 - i * 1.3), n=6), (tx, ty, tz)), 'statua', TONO('#f0e2ca', .05)) for i in range(4)]; top = ty + 5.4
for i in range(8):
    for s_ in (-1, 1): M.metti('Colonna' if (i * 3 + s_) % 7 else 'Colonna rotta 1', tx + s_ * 10.6, top, tz - 18.4 + i * 5.25, 0, 1.05)
for x in (-6.4, -2.1, 2.1, 6.4): [M.metti('Colonna', tx + x, top, tz + z, 0, 1.05) for z in (-18.4, 18.4)]
tt = top + 14.4; L_ += [(scatola((tx + s_ * 10.6, tt + .9, tz), (1.6, .9, 20.4), n=5), 'statua', '#f6ead4') for s_ in (-1, 1)] + [(scatola((tx, tt + .9, tz + z), (12.2, .9, 1.6), n=4), 'statua', '#f6ead4') for z in (-18.8, 18.8)]
for z in (-19.4, 19.4): L_.append(((lambda q: chiudi(np.stack([q + [0, 0, -.9], q + [0, 0, .9]])))(np.array([[tx - 12.6, tt + 1.8, tz + z], [tx, tt + 7.2, tz + z], [tx + 12.6, tt + 1.8, tz + z]])), 'statua', '#fff2dc'))
q = griglia(np.stack([np.array([[tx - 13, tt + 1.9, z], [tx - 6.5, tt + 4.7, z], [tx, tt + 7.5, z]]) for z in np.linspace(tz - 20, tz + 20, 15)])); cc = q[0][q[1]].mean(1); L_.append(((q[0], q[1][noise(cc, 7, 101) < .30]), 'tavole', '#c8b8a0')); q = griglia(np.stack([np.array([[tx, tt + 7.5, z], [tx + 6.5, tt + 4.7, z], [tx + 13, tt + 1.9, z]]) for z in np.linspace(tz - 20, tz + 20, 15)])); cc = q[0][q[1]].mean(1); L_.append(((q[0], q[1][noise(cc, 6, 102) < .02]), 'tavole', '#c8b8a0'))
L_ += [(sposta(tornio([(2.4, 0), (1.2, .8), (1., 2.4), (2.6, 3.4), (2.9, 4.), (2.2, 3.7), (.02, 3.4)], 22), (tx, top, tz)), 'pelle', '#d8a040'), (sposta(masso(7, (1.7, 2.2, 1.7), tri=300), (tx, top + 5.2, tz)), 'luce', '#3affd0')]; M.lume((tx, top + 7.6, tz), '#4affd8', 26000, 2.); M.gruppo('tempio', L_, chiuso=True, spigolo=30)
# l'acquedotto sotto l'anello: due ordini di archi
AQ0, AQ1 = 1752, 2076; passo_ = 13.5; nb = int((AQ1 - AQ0) / passo_); L_ = []
for i in range(nb + 1):
    d = AQ0 + i * passo_; w = float(W(d)); p = M.pos(d, 0, 0); ys = [suolo(*M.pos(d, s_ * w, 0)[[0, 2]], p[1] - 3) for s_ in (-.9, 0, .9)]; giu = min(ys) - 1.5; alto_ = p[1] - giu
    basso = M.vicino(np.array([p[0]] * 3), np.array([p[2]] * 3), np.full(3, p[1] - 16), k=90, piano=10)[0].min(); 
    if alto_ < 5: continue
    if basso > 1.5: # il pilone, solo dove sotto non passa la strada
        for s_ in (-1, 1): c = M.pos(d, s_ * (w - 1.6), 0); L_ += [(scatola((c[0], (giu + p[1] - 1.2) / 2, c[2]), (2.4, (p[1] - 1.2 - giu) / 2, 1.7), float(M.verso(d)), n=4), 'statua', TONO('#eadcc4', .06)), (scatola((c[0], giu + 1.4, c[2]), (2.8, 1.4, 2.2), float(M.verso(d))), 'statua', '#dccdb4')]
    if i < nb: # l'arco fra un pilone e l'altro, visto di fianco, e la volta
        dd = np.linspace(d, d + passo_, 13); u = np.linspace(-1, 1, 13); fr = -2.0 - 5.2 * (1 - np.sqrt(np.clip(1 - (u * .93) ** 2, 0, 1))) ; fr = np.maximum(fr, -(alto_ - 1.)); 
        for s_ in (-1, 1): L_.append((griglia(np.stack([M.pos(dd, s_ * (W(dd) + .95), -.9), M.pos(dd, s_ * (W(dd) + .95), (fr - .9) / 2), M.pos(dd, s_ * (W(dd) + .95), fr)], 1)), 'statua', '#f0e2ca')); L_.append((tubo(M.pos(dd, s_ * (W(dd) + 1.15), -.75), .42, 6, False), 'statua', '#fff2dc'))
        L_.append((griglia(np.stack([M.pos(dd, x * (W(dd) + .95), fr) for x in np.linspace(-1, 1, 7)], 1)), 'statua', '#d8cab2'))
M.gruppo('acquedotto', L_, chiuso=True, spigolo=30); dico('citta')
# rovine sparse
def sparge(n, d0, d1, l0, l1, scegli, piano_=.62, y1=12., stacco=2., pend=None):
    """Semina lungo la strada: `scegli(d, x, y, z, n)` dice che cosa metterci."""
    d = R.uniform(d0, d1, n); s_ = R.choice([-1, 1], n); lat = s_ * (W(d) + l0 + (l1 - l0) * R.random(n) ** 1.6); x, y, z, nn = terra(d, lat, y1); ok = np.isfinite(y) & (nn > piano_); ok &= libero(x, z, np.where(np.isfinite(y), y, 0), stacco); ok &= CUT.libero(x, z, stacco + 6)
    for i in np.where(ok)[0]: scegli(float(d[i]), float(x[i]), float(y[i]), float(z[i]), float(nn[i]))
for d, l_, k, rot in ((1262, 32, 1, 0), (1330, 30, 2, 1.2), (1420, 24, 3, .1), (1452, 30, 1, .3), (1500, 26, 2, 2.9), (1545, 28, 3, .2), (1580, 34, 1, 1.4), (1665, 27, 2, .6), (1720, 26, 3, 1.), (1810, 34, 1, 2.), (1860, 36, 2, .4), (1960, 38, 3, 1.7), (2030, 36, 1, .2), (1480, -30, 2, .1), (1530, -30, 1, 3.), (1380, -30, 3, .8), (1290, 44, 2, 2.2), (1350, 46, 3, .5)):
    p = M.pos(d, l_ * (1 if d != 1290 else -1), 0); y = suolo(p[0], p[2], p[1] + 14)
    if libero(p[0], p[2], y, 8)[0]: M.metti(f'Muro antico {k}', p[0], y - .6, p[2], float(M.verso(d)) + rot, R.uniform(.9, 1.25))
for d in (1410, 1494, 1590): [M.metti('Guardiano', *(lambda p: (p[0], suolo(p[0], p[2], p[1] + 12), p[2]))(M.pos(d + 5, s_ * (float(W(d)) + 4.2), 0)), float(M.verso(d)) - s_ * math.pi / 2 * 1.0 + math.pi * 0, 1.15) for s_ in (-1, 1)]
sparge(70, 1196, 2050, 3, 40, lambda d, x, y, z, n: M.metti(R.choice(['Anfora', 'Colonna rotta 2', 'Scoglio 1', 'Colonna a terra', 'Anfora']), x, y - .1, z, R.uniform(0, 6), R.uniform(.8, 1.2)))
# ================================================================ la fossa: camini, scheletro di balena, piovra gigante
for i, l in enumerate(q for q in M.S.leaps if q['kind'] == 'getto'):
    p = M.pos(l['d'] + l['r'], l['lat'], .6); M.lume(p + [0, 1.6, 0], '#ff9a4a', 5200, 1.)
    for k in range(7): d = l['d'] + R.uniform(-9, 16); s_ = R.choice([-1, 1]); q = M.pos(d, s_ * (float(W(d)) + R.uniform(3, 10)), 0); y = suolo(q[0], q[2], q[1] + 8); M.metti('Camino', q[0], y - .3, q[2], R.uniform(0, 6), R.uniform(1., 2.7), alto=R.uniform(1.4, 3.4)); M.lume((q[0], y + 7.5, q[2]), '#ff7a30', 1800, .6) if k < 3 else None
def costa(d, s_, k): w = float(W(d)) + 1.6; t_ = np.linspace(0, 1, 14); lat = s_ * (w + 2.6 * np.sin(t_ * 2.6)) * (1 - t_ ** 3.2) ** .5 * np.r_[np.ones(13), .06]; lat[-1] = s_ * .8; return tubo(M.pos(d + 3.2 * np.sin(t_ * 2.2), lat, -1.6 + k * np.sin(t_ * np.pi / 2) ** .8), .34 + .52 * np.sin(np.pi * np.clip(t_ * .8 + .16, 0, 1)), 9)
L_ = []; vd = np.arange(2386, 2462, 6.3); osso = lambda PF: mix(col('#d8c8a8'), col('#fff8e8'), np.clip(.5 + noise(PF[0], 2, 111), 0, 1)[:, None])
for i, d in enumerate(vd):
    kk = 15.6 * (1 - .035 * i); 
    for s_ in (-1, 1): PF = costa(d, s_, kk) if (i, s_) not in ((4, 1), (9, -1)) else tubo(M.pos(np.linspace(d, d + 2, 7), s_ * (float(W(d)) + 1.6 + np.linspace(0, 2, 7)), np.linspace(-1.6, 6, 7)), np.linspace(.75, .3, 7), 9); L_.append((PF, 'statua', osso(PF)))
    c = M.pos(d, 0, -1.6 + kk + .5); h = float(M.verso(d)); PF = fondi([sposta(palla((0, 0, 0), 1, 14, 9), c + 0, h, 1.25), sposta(scatola((0, 1.5, 0), (.28, 1.6, .8), incl=-.3), c, h), *[sposta(scatola((s_ * 1.7, .1, 0), (1.3, .22, .5), rollio=.2 * s_), c, h) for s_ in (-1, 1)]], .22, 1, None, 260); L_.append((PF, 'statua', osso(PF)))
c = M.pos(2372, float(W(2372)) * -1 - 7.5, 0); c[1] = suolo(c[0], c[2], c[1] + 12) + 2.2; h = float(M.verso(2372)) + 2.6; sk = fondi([(palla((0, 1, 0), 1, 22, 14)[0] * [4.6, 3.2, 5.0], palla((0, 0, 0), 1, 22, 14)[1]), tubo(curva([[1.6, .8, 3], [1.9, .5, 9], [.7, .1, 15]], 12), np.linspace(1.9, .5, 12), 10), tubo(curva([[-1.6, .8, 3], [-1.9, .5, 9], [-.7, .1, 15]], 12), np.linspace(1.9, .5, 12), 10), tubo(curva([[3.6, -1.4, 1], [4.2, -1.9, 8], [1., -1.6, 15.5]], 12), np.linspace(.95, .4, 12), 9), tubo(curva([[-3.6, -1.4, 1], [-4.2, -1.9, 8], [-1., -1.6, 15.5]], 12), np.linspace(.95, .4, 12), 9)], .34, 2, lambda p, n: .14 * noise(p, 1.2, 112), 2600); L_.append((sposta(sk, c, h), 'statua', osso(sk))); L_ += [(sposta(palla((s_ * 3.9, 1.5, 2.2), 1.25, 14, 10), c, h), 'piano', '#0c1826') for s_ in (-1, 1)] + [(sposta(palla((s_ * 4.6, 1.5, 2.6), .42, 10, 8), c, h), 'luce', '#58ffe0') for s_ in (-1, 1)]; M.gruppo('balena di ossa', L_, chiuso=True)
# la piovra: testa in una nicchia della parete, tre braccia che passano sotto la strada (sono i salti), le altre si muovono
OX, OZ = 172., 32.; OY = float(M.v('y', 2690)) ; h_o = math.atan2(222 - OX, 74 - OZ); O = np.array([OX, OY + 6, OZ]); viola = lambda P_: mix(mix(col('#b8203a'), col('#ff7a4a'), np.clip(.5 + .8 * noise(P_, 5, 121), 0, 1)[:, None]), col('#6a2a8a'), np.clip(noise(P_, 9, 122) * 1.2, 0, .6)[:, None])
TE = fondi([(palla((0, 0, 0), 1, 30, 20)[0] * [11, 13.5, 11] + [0, 13, -8], palla((0, 0, 0), 1, 30, 20)[1]), (palla((0, 0, 0), 1, 26, 16)[0] * [9.5, 6.5, 8] + [0, 3, 1], palla((0, 0, 0), 1, 26, 16)[1]), *[palla((s_ * 6.2, 7.4, 5.4), 2.9, 18, 12) for s_ in (-1, 1)], tubo(curva([[6, .5, 4], [9, 1.5, 8], [8, 3, 10.5]], 8), [2.2, 2, 1.8, 1.7, 1.6, 1.7, 1.9, 2.1], 12)], .55, 3, lambda p, n: .30 * noise(p, 2.6, 123) + .16 * noise(p, 1., 124), 7000)
M.pezzo('piovra', sposta(TE, O, h_o), 'pelle', viola(TE[0]), chiuso=True); L_ = []
for s_ in (-1, 1): e_ = np.array([s_ * 6.6, 8.2, 7.9]); L_ += [(sposta(palla(e_, 1.9, 22, 14), O, h_o), 'luce', '#ffd23a'), (sposta((palla((0, 0, 0), 1, 16, 10)[0] * [1.35, .42, .5] + e_ + [0, 0, 1.66], palla((0, 0, 0), 1, 16, 10)[1]), O, h_o), 'piano', '#0a0a12')]
M.gruppo('occhi piovra', L_, chiuso=True); M.lume(O + gira(np.array([[0, 14, 22]]), h_o)[0], '#7ad8ff', 42000, 3.); M.lume(O + gira(np.array([[14, 5, 20]]), h_o)[0], '#ff8a5a', 16000, 2.)
def braccio(C, r0, r1, nome_, ventose=True, n=40):
    C = curva(C, n); rr = r0 + (r1 - r0) * np.linspace(0, 1, n) ** .8; PF = tubo(C, rr, 14); u, v_ = terna(np.gradient(C, axis=0)); L__ = [(PF, 'pelle', viola(PF[0]))]
    return L__, C, rr
for i, l in enumerate(q for q in M.S.leaps if q['kind'] == 'tentacolo' and q['cut'] is None):
    w = float(W(l['d'])); va = lambda x: M.pos(l['d'] + l['len'] / 2 + l['skew'] * x, x, .25); s_ = 1 if np.linalg.norm(va(w) - O) < np.linalg.norm(va(-w) - O) else -1; a_ = va(s_ * (w + 3.4)); z_ = va(-s_ * (w + 3.4)); est = unit(z_ - a_); q = z_ + est * 7; q[1] = suolo(q[0], q[2], z_[1] + 10); par, *_ = braccio([O + gira(np.array([[(i - 1) * 7, -3.5, 5]]), h_o)[0], (O + a_) / 2 + [0, 1.2 - 4 * 0, 0], a_ - est * 0 + [0, .3, 0], va(s_ * w * .8) - [0, 1.4, 0]], 2.6, 1.6, f'b{i}'); M.gruppo(f'braccio {i}', par, chiuso=True)
    par, C, rr = braccio([va(-s_ * w * .8) - [0, 1.4, 0], z_ + [0, .2, 0], q + [0, 3.5, 0], q + est * 3 + [0, 9, 0], q - est * 1.5 + [0, 13.5, 0], q - est * 4.5 + [0, 11.5, 0], q - est * 2.2 + [0, 9.4, 0]], 1.5, .28, f'c{i}', n=54); M.gruppo(f'braccio su {i}', par, chiuso=True)
for i, (a, su, lung) in enumerate(((-1.25, 15, 23), (-.62, 21, 18), (.66, 20, 20), (1.3, 14, 25), (-1.7, 9, 26))): # braccia libere: ondeggiano nel gioco
    o = O + gira(np.array([[math.sin(a) * 6, -2, math.cos(a) * 5]]), h_o)[0]; f_a = np.array([math.sin(h_o + a), 0, math.cos(h_o + a)]); C = curva([[0, 0, 0], f_a * lung * .35 + [0, su * .25, 0], f_a * lung * .62 + [0, su * .8, 0], f_a * lung * .5 + [0, su * 1.15, 0], f_a * lung * .28 + [0, su * 1.05, 0], f_a * lung * .34 + [0, su * .86, 0]], 40); PF = tubo(C, 2.3 * (1 - np.linspace(0, 1, 40)) ** .75 + .2, 14); M.vivo('fermo', f'Braccio {i + 1}', [(PF, 'pelle', viola(PF[0]) * 1.05)], [dict(x=float(o[0]), y=float(o[1]), z=float(o[2]))], moto='braccio', lontano=.35, vicino=90)
sparge(150, 2090, 2840, 1.8, 26, lambda d, x, y, z, n: M.metti(R.choice(['Vermi rossi', 'Lucerna azzurra', 'Lucerna viola', 'Scoglio 1', 'Scoglio 2', 'Lucerna azzurra']), x, y - .15, z, R.uniform(0, 6), R.uniform(1., 2.1)), .5)
for d in np.arange(2100, 2840, 26): s_ = 1 if int(d / 26) % 2 else -1; p = M.pos(d, s_ * (float(W(d)) + 2.2), 0); y = suolo(p[0], p[2], p[1] + 5); k = 2.6; M.metti('Lucerna azzurra' if int(d / 26) % 4 < 2 else 'Lucerna viola', p[0], y, p[2], R.uniform(0, 6), k); M.lume((p[0], y + 2.1 * k, p[2]), '#58e0ff' if int(d / 26) % 4 < 2 else '#c07aff', 3400, .8)
dico('fossa')
# ================================================================ il gorgo
a = np.linspace(0, 2 * np.pi, 65); y = np.linspace(0, 1, 40); A, Y = np.meshgrid(a, y, indexing='ij')
for i, (r0, r1, r2, y0_, y1_) in enumerate(((4, 26, 78, -138, -1.5), (2.5, 15, 46, -138, -6))):
    rr = r0 + (r1 - r0) * Y ** .8 + (r2 - r1) * Y ** 5; PF = griglia(np.stack([GX + rr * np.cos(A) + 6 * np.sin(Y * 5 + i), y0_ + (y1_ - y0_) * Y, GZ + rr * np.sin(A) + 6 * np.cos(Y * 4 + i)], -1)); M.foto.append(dict(f='gorgo', g=telo(*PF, np.c_[A.ravel() / (2 * np.pi), Y.ravel()])))
M.lume((GX, -92, GZ), '#6af0ff', 60000, 6.); M.lume((GX, -60, GZ), '#6af0ff', 50000, 6.)
# ================================================================ alghe, coralli, spugne: la barriera
def barriera(d, x, y, z, n):
    g = R.random(); k = R.uniform(.8, 1.7) * (1.25 if g < .5 else 1.); nome = R.choice(['Corallo a rami 1', 'Corallo a rami 2', 'Corallo a rami 3', 'Corallo a tavola 1', 'Corallo a tavola 2', 'Corallo cervello', 'Spugne 1', 'Spugne 2', 'Ventaglio 1', 'Ventaglio 2', 'Anemone 1', 'Anemone 2', 'Erba di mare 1', 'Erba di mare 2', 'Scoglio 1', 'Scoglio 2', 'Conchiglia 1', 'Conchiglia 2'], p=[.1, .1, .1, .06, .05, .07, .07, .06, .06, .05, .04, .04, .07, .06, .02, .02, .015, .015]); M.metti(nome, x, y - .12, z, R.uniform(0, 6), k * (1.5 if nome.startswith('Vent') else 1))
sparge(620, 185, 905, 1.6, 34, barriera, .55); sparge(380, 2840, 3430, 1.6, 30, barriera, .5); sparge(420, 3560, 4200, -.2, 3.2, barriera, .3, 6., -.6); sparge(150, 1190, 2060, 4, 44, lambda *a: barriera(*a) if R.random() < .75 else None); sparge(200, 4214, 4700, 1.5, 30, lambda d, x, y, z, n: barriera(d, x, y, z, n) if y < -2 else None, y1=6.)
d = R.uniform(642, 915, 420); s_ = R.choice([-1, 1], 420); lat = s_ * (W(d) + 2.4 + 34 * R.random(420) ** 1.3); x, y, z, nn = terra(d, lat, 14.); ok = np.isfinite(y) & libero(x, z, np.where(np.isfinite(y), y, 0), 2.) & CUT.libero(x, z, 7)
for i in np.where(ok)[0]: M.metti('Alga gigante 1' if i % 3 else 'Alga gigante 2', x[i], y[i] - .2, z[i], R.uniform(0, 6), R.uniform(.85, 1.2), alto=min(R.uniform(.8, 1.35), (-2 - y[i]) / 31))
dico('barriera')
# ================================================================ il porto
def SOTTO_PASSA(d): return (np.abs(d - 4301) < 34) | (np.abs(d - 4418) < 9) # qui sotto passa la strada (e si vede l'acqua nel fossato)
def FONDO(d, s_): p = M.pos(d, s_ * (W(d) + 4), 0); y, _ = RG.giu(p[..., 0], p[..., 2], -1.); y = np.reshape(np.where(np.isfinite(y), y, -20.), np.shape(d)); return np.minimum(y - 2 - p[..., 1].reshape(np.shape(d)), -6.)
for d in (4267, 4335): w = float(W(d)) + 1.4; x = np.linspace(-w, w, 9); M.pezzo(f'spalla {d}', griglia(np.stack([np.stack([M.pos(np.full(9, d), x, 0) * [1, 0, 1] + [0, y_, 0] for y_ in np.linspace(-.5, -24, 7)], 1)])[0]), 'pietra', '#a8c8c0', chiuso=True)
for s_ in (-1, 1): # la banchina di pietra, fin sott'acqua
    for a in np.arange(4206, 4690, 80): b_ = min(a + 80, 4690); [M.nastro(f'banchina {int(a)} {s_} {sotto}', a, b_, (lambda d, sotto=sotto: (np.concatenate([s_ * (W(d) + .95), s_ * (W(d) + (1.0 if not sotto else 1.4))], 1), np.concatenate([-.2 + 0 * d, -M.v('y', d)], 1) if not sotto else np.concatenate([-M.v('y', d) - .02, np.where(SOTTO_PASSA(d), -M.v('y', d) - .4, FONDO(d, s_))], 1))), 'pietra', '#e8dcc8' if not sotto else '#a8c8c0', passo=3, chiuso=sotto, ombra=not sotto) for sotto in (False, True)]
CASE = [(4322, -1), (4340, -1), (4358, -1), (4376, -1), (4394, -1), (4416, -1), (4436, -1), (4456, -1), (4478, -1), (4498, -1), (4518, -1), (4538, -1), (4558, -1), (4580, -1), (4600, -1), (4622, -1), (4646, -1), (4666, -1)]
for i, (d, s_) in enumerate(CASE):
    s_ = -s_ if (M.pos(d, 30, 0)[0] < M.pos(d, -30, 0)[0]) != (s_ > 0) else s_
    for fila in range(3): p = M.pos(d + R.uniform(-3, 3) + fila * 8, s_ * (float(W(d)) + 9 + fila * 13 + R.uniform(0, 2)), 0); y = suolo(p[0], p[2], 90); M.metti(f'Casa {R.integers(1, 5)}', p[0], y, p[2], float(M.verso(d)) + math.pi / 2 + R.uniform(-.12, .12), R.uniform(.9, 1.15)) if y > 3 and libero(p[0], p[2], y, 5.5)[0] else None
FX, FZ = -76., -58.; fy = suolo(FX, FZ, 90); L_ = [(sposta(tornio([(4.6 - i * .32, i * 4.4), (4.6 - (i + 1) * .32, (i + 1) * 4.4)], 26), (FX, fy - 1, FZ)), 'statua', '#e8402e' if i % 2 else '#fff8ec') for i in range(7)]; ft = fy - 1 + 30.8; L_ += [(sposta(tornio([(2.4, 0), (3.6, .5), (3.6, .9), (.02, .9)], 24), (FX, ft, FZ)), 'statua', '#fff8ec'), (sposta(tornio([(1.7, .9), (1.7, 4.4), (.02, 4.4)], 16), (FX, ft, FZ)), 'luce', '#ffe08a'), (sposta(tornio([(2.4, 4.3), (1.2, 6.2), (.2, 7.2), (.02, 9.)], 20), (FX, ft, FZ)), 'statua', '#e8402e')] + [(tubo([[FX + 1.85 * math.cos(v), ft + .9, FZ + 1.85 * math.sin(v)], [FX + 1.85 * math.cos(v), ft + 4.4, FZ + 1.85 * math.sin(v)]], .1, 5), 'ferro', '#c8d0d0') for v in np.arange(8) * .785] + [(tubo(np.c_[FX + 3.5 * np.cos(np.linspace(0, 6.2832, 25)), np.full(25, ft + 1.9), FZ + 3.5 * np.sin(np.linspace(0, 6.2832, 25))], .08, 5), 'ferro', '#c8d0d0')]; M.gruppo('faro', L_)
for _ in range(150):
    x, z = R.uniform(-290, 60), R.uniform(-185, 340); y = suolo(x, z, 120)
    if y > 6 and libero(x, z, y, 6)[0] and RG.giu(x, z, 120.)[1] > .8 and (not M.liste['Casa 1'] or min(math.hypot(q[0] - x, q[2] - z) for k in range(1, 5) for q in M.liste[f'Casa {k}']) > 9): M.metti(f'Pino {R.integers(1, 3)}', x, y - .2, z, R.uniform(0, 6), R.uniform(.8, 1.5))
corrente_fila(4215, 4688, 15, lambda d, s_, i: M.metti('Bitta', *M.pos(d, s_ * (float(W(d)) + 1.9), -.2), 0, 1.1) if i % 2 else M.metti(R.choice(['Botte', 'Cassa']), *(M.pos(d, s_ * (float(W(d)) - 1.1), 0)), R.uniform(0, 6), .9) if i % 4 == 0 and d > 4300 else None)
for d in (4238, 4330, 4386, 4500, 4600, 4676): [(M.gruppo(f'lampione {d} {s_}', [(tubo((lambda p: [p, p + [0, 3.4, 0], p + [0, 6.6, 0]])(M.pos(d, s_ * (float(W(d)) + 1.7), 0)), [.24, .16, .13], 8), 'ferro', '#3a4a50')], vede=360), M.metti('Lanterna', *M.pos(d, s_ * (float(W(d)) + 1.7), 6.4), 0, 1.5)) for s_ in (-1, 1)]
for x, z in ((-46, 214), (-70, 120), (30, 150), (44, 96), (-30, 60), (60, 200), (150, 60), (180, 240), (-20, 320)): M.metti('Boa', x, .2, z, 0, 1.)
# la folla sul molo e in porto
folla = {k: [] for k in ('Orsetto', 'Micio', 'Coniglietto')}; tinte = ['#ff8fc0', '#ffffff', '#3d8bff', '#ffd21f', '#8ae06a', '#ff9a4a', '#c08aff']
L_ = [];
for (a, b_, f0) in ((4704, 4800, 0), (8, 118, 1)):
    for s_ in (-1, 1): # gradinate di legno sull'acqua
        for r_ in range(4):
            d = np.arange(a, b_ + .1, 6.); off = 3.2 + r_ * 1.9; h_ = .3 + r_ * 1.15; L_.append((griglia(np.stack([M.pos(d, s_ * (W(d) + off - .95), h_), M.pos(d, s_ * (W(d) + off + .95), h_)], 1)), 'tavole', TONO('#e0b888', .06))); L_.append((griglia(np.stack([M.pos(d, s_ * (W(d) + off - .95), h_), M.pos(d, s_ * (W(d) + off - .95), h_ - 1.2)], 1)), 'tavole', '#a87a50'))
            for v in np.arange(a + 1, b_ - 1, 1.75):
                if R.random() < .72: p = M.pos(v + R.uniform(-.3, .3), s_ * (float(W(v)) + off), h_); k = R.choice(list(folla)); folla[k].append([round(float(p[0]), 2), round(float(p[1]), 2), round(float(p[2]), 2), round(float(M.verso(v)) - s_ * -math.pi / 2 * 1., 2) if False else round(math.atan2(*(M.pos(v, 0, 0) - p)[[0, 2]]), 3), round(R.uniform(.95, 1.25), 2), round(R.uniform(.95, 1.25), 2), str(R.choice(tinte))])
        for v in np.arange(a + 3, b_, 9.): [L_.append((tubo(np.stack([q := M.pos(v, s_ * (float(W(v)) + o_), h_), q * [1, 0, 1] + [0, -18, 0]]), .32, 7), 'legno', '#8a6a4a')) for o_, h_ in ((4, .2), (9.4, 3.4))]
M.gruppo('gradinate', L_); M.gioco = [dict(a='folla', p=k, l=v) for k, v in folla.items()] + [dict(a='natura', p='Nuvola', l=[[round(200 + 900 * math.cos(a) * k, 1), round(150 + 120 * R.random(), 1), round(180 + 900 * math.sin(a) * k, 1), round(a, 2), round(s_, 2), round(s_, 2), '#ffffff'] for a, k, s_ in zip(np.arange(16) * .3927 + R.uniform(-.1, .1, 16), R.uniform(.75, 1.25, 16), R.uniform(.9, 1.7, 16))])]
dico('porto')
# ================================================================ chi ci vive
def corpo(prof, lati=8): z = np.array([p[0] for p in prof]); return tubo(np.c_[0 * z, [p[2] for p in prof], z], [p[1] for p in prof], lati)
def pesce(alto_, c0, c1, coda): # muso verso z
    z = np.linspace(.5, -.36, 8); r_ = np.array([.03, .12, .17, .18, .16, .12, .07, .035]); u = np.arange(8) / 8 * 2 * np.pi; B_ = chiudi(np.stack([np.stack([.55 * q * np.cos(u), alto_ * q * np.sin(u), 0 * u + v], -1) for v, q in zip(z, r_)])); st = np.where((np.sin(B_[0][:, 2] * 17) > .35)[:, None], col(c1), col(c0)); T_ = np.array([[0, 0, -.32], [0, .24 * alto_ + .05, -.56], [0, 0, -.47], [0, -.24 * alto_ - .05, -.56], [0, .17 * alto_, .18], [0, .34 * alto_, -.02], [0, .15 * alto_, -.16]]); return [(B_, 'pelle', st), ((T_, np.array([[0, 1, 2], [0, 2, 3], [4, 5, 6]])), 'pelle', coda), *[(palla((s_ * .065, .035, .37), .028, 5, 4), 'piano', '#101018') for s_ in (-1, 1)]]
R2 = np.random.default_rng(77)
def banco(n, c, r_, v_, s_, h=1.6): return [dict(x=round(c[0] + R2.normal(0, r_ * .16), 2), y=round(c[1] + R2.normal(0, r_ * .16), 2), z=round(c[2] + R2.normal(0, r_ * .16), 2), r=round(r_ * R2.uniform(.6, 1.15), 2), v=round(v_ * R2.uniform(.9, 1.1), 2), f=round(R2.uniform(0, 2.1) if n > 8 else R2.uniform(0, 6.28), 3), h=round(h * R2.random(), 2), s=round(s_ * R2.uniform(.8, 1.25), 2)) for _ in range(n)]
def su(d, lat, y): return tuple(M.pos(d, lat, y))
for i, (c0, c1, cd, al, luoghi) in enumerate((('#ffb01c', '#fff4d8', '#ff7a1c', 1.25, ((300, 30, 11), (610, -26, 10), (3300, 28, 10), (4090, 24, 9))), ('#2a8aff', '#ffe04a', '#ffe04a', 1.5, ((470, -30, 10), (820, 26, 14), (3650, 30, 8), (1560, -34, 16))), ('#ff4a6a', '#ffffff', '#ff4a6a', 1.1, ((720, -28, 12), (3040, 30, 10), (3960, -28, 8), (1300, 40, 15))), ('#c8e8f4', '#7ab8d8', '#a8d0e4', .8, ((360, 44, 20), (1480, 40, 22), (1700, -36, 18), (3120, -20, 18))))):
    for j, (d, lat, y) in enumerate(luoghi): M.vivo('nuota', f'Pesci {i} {j}', pesce(al, c0, c1, cd), banco(34 if i < 3 else 60, su(d, lat, y), 9 if i < 3 else 15, 5.5 if i < 3 else 8, 1.5 if i < 3 else 1.1), moto='pesce', lontano=None, max=150)
def balena():
    z = np.linspace(13, -12, 18); r_ = np.interp(z, [-12, -9, -4, 2, 8, 11.5, 13], [.35, .9, 2.4, 3.6, 3.5, 2.3, .5]); u = np.arange(18) / 18 * 2 * np.pi; B_ = chiudi(np.stack([np.stack([1.05 * q * np.cos(u), .92 * q * np.sin(u) + .3 * math.sin(v * .16), 0 * u + v], -1) for v, q in zip(z, r_)])); tin = np.where((B_[0][:, 1] < -.55 - .06 * B_[0][:, 2] * 0)[:, None] & (B_[0][:, 2] > -6)[:, None], col('#f2f6f4') * (1 - .12 * (np.sin(B_[0][:, 0] * 7) > .3))[:, None], mix(col('#3a5a8a'), col('#6a8ab8'), np.clip(.5 + noise(B_[0], 2.4, 5), 0, 1)[:, None])); al = lambda s_: griglia(np.stack([np.array([[s_ * (3 + 6.4 * k), -1.2 - 2.2 * k, 5.2 - 4.2 * k + 1.6 * (1 - k)], [s_ * (3 + 6.4 * k), -1.05 - 2.2 * k, 5.2 - 4.4 * k - .3], [s_ * (3 + 6.0 * k), -1.2 - 2.2 * k, 5.2 - 4.6 * k - 1.6 * (1 - k * .7)]]) for k in np.linspace(0, 1, 6)])); co = lambda s_: griglia(np.stack([np.array([[s_ * 5. * k, .1, -11.4 - 1.3 * k + .3], [s_ * 5. * k, .3, -12.2 - 1.6 * k], [s_ * 4.8 * k, .1, -13.2 - 1.3 * k]]) for k in np.linspace(0, 1, 5)]))
    return [(B_, 'pelle', tin)] + [(f(s_), 'pelle', '#4a6a9a') for f in (al, co) for s_ in (-1, 1)] + [(palla((s_ * 3.35, .1, 8.6), .28, 9, 7), 'piano', '#0a0a10') for s_ in (-1, 1)]
M.vivo('nuota', 'Balena', balena(), [dict(x=230., y=-12., z=205., r=150., v=7.5, f=1.2, h=5., e=.72, s=1.25), dict(x=250., y=-20., z=215., r=135., v=7.5, f=.86, h=4., e=.72, s=.55), dict(x=560., y=-34., z=330., r=120., v=-6.5, f=3., h=6., e=.8, s=1.05)], moto='balena', lontano=.35, vicino=80)
def manta(): k = np.linspace(-1, 1, 17); c_ = np.linspace(0, 1, 7); K, C = np.meshgrid(k, c_, indexing='ij'); f0 = 1.5 - 1.9 * np.abs(K) ** 1.15; f1 = -1.5 + .9 * np.abs(K) ** .8; Z = f0 + (f1 - f0) * C; sp = .42 * (1 - np.abs(K)) ** 1.3 * np.sin(np.pi * np.clip(C, .02, .98)); su_ = np.stack([K * 3.6, sp, Z], -1); gi = np.stack([K * 3.6, -.55 * sp, Z], -1); return [(griglia(su_), 'pelle', '#33507a'), (griglia(gi), 'pelle', '#f0f4f2'), (tubo([[0, .05, -1.4], [0, .1, -3], [0, .05, -5]], [.10, .06, .02], 5), 'pelle', '#33507a'), *[(tubo(curva([[s_ * .5, 0, 1.2], [s_ * .75, 0, 1.9], [s_ * .5, -.05, 2.3]], 5), .13, 6), 'pelle', '#33507a') for s_ in (-1, 1)]]
M.vivo('nuota', 'Manta', manta(), [dict(x=c[0], y=c[1], z=c[2], r=r_, v=v_, f=f_, h=3., e=1., s=s_) for c, r_, v_, f_, s_ in ((su(520, 0, 16), 34, 6, 0, 1.1), (su(520, 0, 13), 34, 6, .5, .8), (su(1500, 0, 24), 48, 6.5, 2, 1.3), (su(3800, 0, 13), 42, -6, 1, 1.2), (su(3800, 0, 16), 42, -6, 1.5, .9), (su(3120, 0, 20), 30, 7, 3, 1.2))], moto='ali', max=230)
def tarta(): gu = palla((0, 0, 0), 1, 16, 10); G_ = (gu[0] * [1.05, .46, 1.3], gu[1]); ce = plates_(G_[0]) if False else .5 + .5 * np.sin(G_[0][:, 0] * 7) * np.sin(G_[0][:, 2] * 6); return [(G_, 'pelle', mix(col('#4a6a2a'), col('#b8c05a'), ce[:, None])), (sposta(palla((0, .05, 1.65), .36, 10, 8)), 'pelle', '#a8b86a'), *[(griglia(np.stack([np.array([[s_ * (.85 + 1.5 * k), -.1, .75 - .6 * k + .35 * (1 - k)], [s_ * (.85 + 1.5 * k), -.1, .75 - .9 * k - .35 * (1 - k * .4)]]) for k in np.linspace(0, 1, 5)])), 'pelle', '#90a85a') for s_ in (-1, 1)], *[(griglia(np.stack([np.array([[s_ * (.6 + .6 * k), -.1, -1.0 - .5 * k], [s_ * (.4 + .5 * k), -.1, -1.35 - .6 * k]]) for k in (0, .5, 1)])), 'pelle', '#90a85a') for s_ in (-1, 1)]]
M.vivo('nuota', 'Tartaruga', tarta(), [dict(x=c[0], y=c[1], z=c[2], r=r_, v=3., f=f_, h=2., s=s_) for c, r_, f_, s_ in ((su(330, 0, 9), 30, 0, 1.5), (su(330, 0, 11), 30, .4, 1.1), (su(760, 0, 15), 26, 2, 1.4), (su(3980, 0, 9), 34, 4, 1.5), (su(4080, 0, 7), 28, 1, 1.3))], moto='ali', max=170)
def medusa(c0, c1): k = np.linspace(0, 1, 9); cam = tornio(np.c_[np.sin(k * 1.75) * 1., .75 * np.cos(k * 1.75) + .05], 18); L_ = [(cam, 'brace', dipinge(cam[0], (-.1, c1), (.8, c0))), (palla((0, .18, 0), .42, 10, 8), 'luce', c1)]; [L_.append((griglia(np.stack([np.array([[x := math.cos(a) * r_ * (1 - .3 * q), -q * l_, z := math.sin(a) * r_ * (1 - .3 * q)], [x + .10 * math.cos(a + 1.5), -q * l_, z + .10 * math.sin(a + 1.5)]]) for q in np.linspace(0, 1, 8)])), 'brace', c1)) for a, r_, l_ in [(i * .7, .82, 2.3) for i in range(9)] + [(i * 1.57, .28, 2.9) for i in range(4)]]; return L_
for i, (c0, c1, ds) in enumerate((('#5a8aff', '#a8f0ff', (2130, 2210, 2290, 2350, 2470, 2540, 2600, 2790)), ('#ff5ab8', '#ffc0f0', (2160, 2250, 2330, 2500, 2570, 2640, 2760, 2830, 1100, 640)))):
    l_ = []; [(l_.append(dict(x=round(p[0], 2), y=round(p[1], 2), z=round(p[2], 2), r=1.5, v=.25, f=round(R2.uniform(0, 6), 2), h=2.4, s=round(s_ := R2.uniform(1.5, 3.4), 2))), M.lume(p, c1, 1500 * s_, s_) if j < 2 else None) for d in ds for j in range(4) for p in [M.pos(d + R2.uniform(-22, 22), R2.choice([-1, 1]) * R2.uniform(6, 26), R2.uniform(9.5, 22))]]; M.vivo('nuota', f'Meduse {i + 1}', medusa(c0, c1), l_, moto='medusa', lontano=.4, max=240)
def lanternone(): b_ = fondi([(palla((0, 0, 0), 1, 20, 14)[0] * [.82, .95, 1.15], palla((0, 0, 0), 1, 20, 14)[1]), tubo([[0, 0, -.9], [0, .1, -1.9]], [.5, .16], 10)], .13, 1, lambda p, n: .07 * noise(p, .35, 9), 700); L_ = [(b_, 'pelle', dipinge(b_[0], (-.9, '#7a5a6a'), (.9, '#3a3050')))]; L_ += [(palla((s_ * .5, .42, .85), .20, 10, 8), 'luce', '#d8ff6a') for s_ in (-1, 1)] + [(tubo(curva([[0, .9, .5], [0, 1.7, 1.1], [0, 1.6, 2.]], 8), np.linspace(.07, .04, 8), 5), 'pelle', '#6a5a7a'), (palla((0, 1.5, 2.1), .26, 10, 8), 'luce', '#6affe8'), (griglia(np.stack([[[0, .1, -1.7], [0, .7, -2.5]], [[0, .1, -1.7], [0, -.5, -2.5]]])), 'pelle', '#5a4a6a')]; a = np.linspace(-.95, .95, 11); L_ += [((np.array([[math.sin(v) * .74, y_, math.cos(v) * 1.02], [math.sin(v + .13) * .74, y_, math.cos(v + .13) * 1.02], [math.sin(v + .06) * .80, y_ + e_, math.cos(v + .06) * 1.1]]), np.array([[0, 1, 2]])), 'statua', '#fff8e8') for v in a for y_, e_ in ((-.05, -.24), (-.46, .24))]; L_.append(((palla((0, 0, 0), 1, 16, 8)[0] * [.7, .20, .55] + [0, -.26, .58], palla((0, 0, 0), 1, 16, 8)[1]), 'piano', '#160a14')); return L_
M.vivo('nuota', 'Pesce lanterna', lanternone(), [dict(x=c[0], y=c[1], z=c[2], r=r_, v=v_, f=f_, h=2.5, s=s_) for c, r_, v_, f_, s_ in ((su(2520, 0, 12), 20, 3.5, 0, 3.4), (su(2270, 0, 13), 24, -3.5, 2, 2.8), (su(2800, 0, 14), 26, 4, 4, 3.))], moto='pesce', lontano=.4, max=200)
def squalo(): z = np.linspace(2.6, -2.3, 12); r_ = np.interp(z, [-2.3, -1.4, 0, 1.4, 2.2, 2.6], [.07, .22, .55, .55, .32, .06]); u = np.arange(12) / 12 * 2 * np.pi; B_ = chiudi(np.stack([np.stack([.85 * q * np.cos(u), q * np.sin(u), 0 * u + v], -1) for v, q in zip(z, r_)])); T_ = np.array([[0, .1, -2.1], [0, 1.1, -3.1], [0, .1, -2.6], [0, -.7, -2.9], [0, .45, .5], [0, 1.25, -.35], [0, .45, -.45]]); return [(B_, 'pelle', np.where((B_[0][:, 1] < -.12)[:, None], col('#eef2f0'), col('#6a8098'))), ((T_, np.array([[0, 1, 2], [0, 2, 3], [4, 5, 6]])), 'pelle', '#5a7088'), *[((np.array([[s_ * .4, -.1, 1.], [s_ * 1.7, -.4, .1], [s_ * .4, -.1, .2]]), np.array([[0, 1, 2]])), 'pelle', '#5a7088') for s_ in (-1, 1)], *[(palla((s_ * .34, .16, 1.95), .07, 6, 5), 'piano', '#0a0a10') for s_ in (-1, 1)]]
cs = CUT.at(75, 0, 14); M.vivo('nuota', 'Squalo', squalo(), [dict(x=round(float(cs[0]), 1), y=round(float(cs[1] + k * 3), 1), z=round(float(cs[2]), 1), r=26. + 5 * k, v=6.5 * (-1) ** k, f=k * 2.1, h=3., s=1.6) for k in range(3)] + [dict(x=640., y=-52., z=178., r=52., v=7., f=1., h=4., s=2.1)], moto='pesce', max=200)
def gabbiano(): k = np.linspace(-1, 1, 9); return [(corpo([(.5, .03, 0), (.35, .10, .02), (0, .14, 0), (-.4, .05, 0)], 6), 'pelle', '#ffffff'), (griglia(np.stack([np.stack([k * 1.15, .10 * (1 - np.abs(k)) + .16 * np.sin(np.abs(k) * 3), z - .22 * np.abs(k) ** 2], -1) for z in (.16, -.12)], 1)), 'pelle', np.repeat(np.where(np.abs(k) > .8, 0, 1)[:, None], 2, 0).reshape(-1, 1) * col('#e8f0f4') + .15), (palla((0, .02, .55), .05, 5, 4), 'piano', '#ffb01c')]
M.vivo('nuota', 'Gabbiano', gabbiano(), [dict(x=round(R2.uniform(-110, 40), 1), y=round(R2.uniform(24, 48), 1), z=round(R2.uniform(-20, 260), 1), r=round(R2.uniform(16, 46), 1), v=round(R2.uniform(8, 12) * R2.choice([-1, 1]), 1), f=round(R2.uniform(0, 6), 2), h=3., s=1.7) for _ in range(26)], moto='ali', lontano=None)
def barca(c, vela): u = np.linspace(0, 1, 11); h_ = lambda k: np.array([[s_ * w_ * (1 - (abs(2 * k - 1)) ** 2.6) ** .6 * 1.5, y_ + .5 * (2 * k - 1) ** 2, (2 * k - 1) * 4.2] for s_, w_, y_ in ((-1, 1, .75), (-1, .82, .1), (-1, .4, -.4), (1, .4, -.4), (1, .82, .1), (1, 1, .75))]); L_ = [(griglia(np.stack([h_(k) for k in u])), 'tavole', c), *[(scatola((0, .35, z), (1.25, .06, .3)), 'legno', '#c89a68') for z in (-1.8, .2, 1.8)]]; L_ += [(tubo([[0, -.2, .4], [0, 6.6, .4]], .11, 7), 'legno', '#b08050'), ((np.array([[0, 6.3, .3], [0, 1.2, .3], [.6, 1.3, -1.6], [.35, 3.4, -1.0], [0, 1.2, -3.3]]), np.array([[0, 1, 3], [1, 2, 3], [0, 3, 4], [3, 2, 4]])), 'pelle', vela)] if vela else []; return L_
for i, (c, v_, l_) in enumerate((('#ff8a5a', '#fff8ea', ((-62, 150, .4), (62, 120, 2.), (-40, 260, 1.), (240, 60, 2.6))), ('#4ab0d8', '#ffd84a', ((-58, 200, 2.4), (90, 240, .7), (40, 30, 1.6), (-150, 420, .3))), ('#f2f2ea', None, ((-78, 90, .1), (-74, 176, 0.2), (-62, 232, .5), (30, 200, 1.2), (-20, 90, .9))))): M.vivo('dondola', f'Barca {i + 1}', barca(c, v_), [dict(x=x, y=.15, z=z, g=g, h=.14, a=.06, s=1.35) for x, z, g in l_], ombra=True, lontano=None)
def granchione():
    g = fondi([(palla((0, 0, 0), 1, 24, 16)[0] * [2.1, 1.05, 1.5] + [0, 1.5, 0], palla((0, 0, 0), 1, 24, 16)[1]), *[palla((math.cos(a) * 1.25, 2.05 + .2 * math.sin(a * 3), math.sin(a) * .8), .34, 8, 6) for a in np.arange(7) * .9]], .16, 1, lambda p, n: .05 * noise(p, .4, 131), 1200); L_ = [(g, 'pelle', dipinge(g[0], (.5, '#ffe0b0'), (1.2, '#ff6a3a'), (2.4, '#d8281c')))]
    for s_ in (-1, 1):
        L_ += [(tubo(curva([[s_ * 1.7, 1.2, z], [s_ * 2.9, 2.1, z * 1.35], [s_ * 3.6, .1, z * 1.6]], 9), np.linspace(.27, .08, 9), 7), 'pelle', '#ff6a3a') for z in (-.95, -.35, .3)]; q = fondi([tubo(curva([[s_ * 1.5, 1.5, 1.], [s_ * 2.7, 1.7, 1.7], [s_ * 2.5, 2.5, 2.5]], 8), np.linspace(.34, .3, 8), 8), (palla((0, 0, 0), 1, 14, 10)[0] * [.62, .8, .55] + [s_ * 2.4, 3.1, 2.7], palla((0, 0, 0), 1, 14, 10)[1]), tubo(curva([[s_ * 2.0, 3.5, 2.7], [s_ * 1.75, 4.2, 2.8], [s_ * 2.15, 4.7, 2.8]], 6), np.linspace(.36, .06, 6), 8), tubo(curva([[s_ * 2.75, 3.5, 2.7], [s_ * 3.05, 4.1, 2.8], [s_ * 2.6, 4.6, 2.8]], 6), np.linspace(.3, .05, 6), 8)], .13, 1, None, 700); L_ += [(q, 'pelle', dipinge(q[0], (1.5, '#ff6a3a'), (4.6, '#ffd8b0'))), (tubo([[s_ * .5, 2.3, 1.1], [s_ * .6, 3.1, 1.35]], .12, 7), 'pelle', '#ff6a3a'), (palla((s_ * .6, 3.25, 1.4), .30, 12, 9), 'piano', '#ffffff'), (palla((s_ * .62, 3.27, 1.62), .15, 9, 7), 'piano', '#101018')]
    return L_
M.vivo('mobile', 'granchione', granchione(), [dict(x=0, y=-300, z=0)], moto='zampe', lontano=None)
# rottami nel gorgo, la lente del faro, l'elica del sottomarino
M.vivo('nuota', 'Rottami', [(scatola((0, 0, 0), (.35, .09, 1.6)), 'legno', '#c89a68'), (sposta(tornio([(.5, -.8), (.72, 0), (.5, .8), (.02, .8)], 10), (1.6, .4, .6), 0, 1, 1.2), 'tavole', '#b8854a')], [dict(x=GX, y=round(-104 + 60 * k, 1), z=GZ, r=round(14 + 16 * k + R2.uniform(-3, 6), 1), v=round(20 + 10 * (1 - k), 1), f=round(R2.uniform(0, 6.28), 2), h=3., s=round(R2.uniform(.8, 1.7), 2)) for k in np.linspace(0, 1, 26)], lontano=None)
M.vivo('ruota', 'Lente', [(scatola((0, 0, 1.75), (.9, 1.2, .1)), 'luce', '#fff8d8'), (scatola((0, 0, -1.75), (.9, 1.2, .1)), 'luce', '#fff8d8')], [dict(x=FX, y=ft + 2.7, z=FZ, v=1.1)], lontano=None)
pe = CUT.at(A0 - 5, 6.4, 1.5); M.vivo('gira', 'Elica', [(sposta((palla((0, 0, 0), 1, 12, 8)[0] * [.55, .55, .9], palla((0, 0, 0), 1, 12, 8)[1])), 'ferro', '#d8a850')] + [(sposta((lambda k: griglia(np.stack([np.stack([.5 * np.sin(k * 3) + .25, k * 3.2, -.35 * k + .2], -1), np.stack([-.5 * np.sin(k * 3) - .25, k * 3.2, .35 * k - .2], -1)], 1)))(np.linspace(.1, 1, 8)), rollio=v), 'ferro', '#e0b860') for v in np.arange(4) * 1.5708], [dict(x=round(float(pe[0]), 2), y=round(float(pe[1]), 2), z=round(float(pe[2]), 2), g=round(float(CUT.verso(A0)), 3), v=.5)], lontano=None)
# ================================================================ bolle, raggi di sole
B = []
for l in M.S.leaps:
    if l['kind'] == 'getto': p = M.pos(l['d'] + l['r'], l['lat'], .5); B += [[*p.round(2), 26, 1.7, 90, 15, .34, '#d8fbff'], [*p.round(2), 9, 2.4, 36, 8, .5, '!#ff8a3a']]
for d, lat, h_ in ((300, 24, 16), (520, -26, 26), (700, 24, 26), (880, -22, 26), (1310, 30, 40), (1460, -27, 40), (1640, 27, 40), (1900, -30, 30), (2350, 22, 40), (2560, -23, 40), (3000, 20, 40), (3300, 22, 30), (3700, 18, 20), (4000, -18, 12)): p = M.pos(d, lat, 0); y = suolo(p[0], p[2], p[1] + 10); B.append([round(float(p[0]), 1), round(y, 1), round(float(p[2]), 1), h_, 1.1, 26, 5, .22, '#d8fbff'])
M.vivi.append(dict(che='bolle', m=[], dati=dict(l=[[float(v) if isinstance(v, (float, np.floating)) else v for v in q] for q in B])))
def raggio(x, z, y0_, y1_, largo_, giro, incl=(.42, .34)): h = y0_ - y1_; a_ = np.array([math.cos(giro), 0, math.sin(giro)]) * largo_; dn = np.array([-incl[0] * h, -h, -incl[1] * h]); k = np.linspace(0, 1, 7); Q_ = np.stack([np.array([x, y0_, z]) + s_ * a_ * (1 + .5 * v) + dn * v for v in k for s_ in (-1, 1)]).reshape(7, 2, 3); return telo(*griglia(Q_), np.stack([np.tile([0, 1.], 7), -np.repeat(k, 2)], -1))
for i, d in enumerate([*np.arange(200, 900, 17), *np.arange(3570, 4190, 19), *np.arange(1220, 2040, 46)]): lat = R.uniform(-34, 34); p = M.pos(d, lat, 0); M.foto.append(dict(f='raggi', g=raggio(p[0] + .42 * -p[1] * .9, p[2] + .34 * -p[1] * .9, -.3, p[1] - 1, R.uniform(2., 5.), float(M.verso(d)) + math.pi / 2 + R.uniform(-.5, .5)), dati=dict(tono='#b8fff0', forza=round(.05 + .05 * R.random(), 3)))) if abs(p[1]) > 6 else None
for d in (3486, 3490): p = M.pos(d, R.uniform(-8, 8), 0); M.foto.append(dict(f='raggi', g=raggio(p[0] + 8, p[2] + 6, p[1] + 1, -62, 6., float(M.verso(d)) + (d - 3486) * .4), dati=dict(tono='#c8fff0', forza=.16)))
dico('vita')
# ================================================================ luce, consegna
sotto_mare = lambda P: np.where(P[:, 1:2] < 0, np.exp(np.minimum(P[:, 1:2], 0) * [[.0155, .0068, .0042]]), 1.)
M.cielo('#9fd8ea', .9); M.sole((.42, .84, .34), '#fff0d2', 3.4); M.cuoci(48, 3, sotto_mare)
if not BOZZA: M.salva(os.path.join(HERE, 'abisso.blend'))
q = np.linspace(-1, 1, 41); q = np.sign(q) * np.abs(q) ** 1.8 * 1500; X, Z = np.meshgrid(q + 200, q + 180, indexing='ij'); Pm, Fm = griglia(np.stack([X, 0 * X, Z], -1)); Fm = Fm if normali(Pm, Fm)[0, 1] > 0 else Fm[:, ::-1]; M.foto.append(dict(f='mare', g=telo(Pm, Fm, Pm[:, [0, 2]])))
# l'aria: metro, nebbia (colore, da, a), luce dall'alto, dal basso, quanta, sole, quanto, riflessi, foschia, bagliore
ARIA = [(168, '#35b9c2', 8, 210, '#c8f6f0', '#4f9f96', 1.7, '#eafff4', 2.4, .35, .22, '#a5efe4'), (420, '#249fb4', 8, 215, '#aeeaec', '#3f8a8e', 1.6, '#d8fff4', 1.9, .32, .2, '#8fe6e2'), (760, '#17809e', 6, 200, '#93d6e2', '#2f6f7c', 1.5, '#c2f6ee', 1.4, .28, .2, '#7fdcd8'), (930, '#0f5870', 5, 170, '#c8c4a0', '#4a6a66', 1.4, '#ffe2a8', 1., .25, .15, '#ffc77a'), (1160, '#0f5a74', 5, 170, '#c8c4a0', '#4a6a66', 1.4, '#ffe2a8', 1., .25, .15, '#ffc77a'), (1260, '#1a86a6', 8, 240, '#9fdcea', '#4f8088', 1.6, '#d2fbf4', 1.6, .3, .2, '#8fe6e6'), (1980, '#187c9e', 8, 235, '#9fdcea', '#4a7a88', 1.55, '#ccf6f4', 1.5, .3, .2, '#8fe0e6'),
    (2240, '#0e4f78', 5, 185, '#7fb6dc', '#24486a', 1.35, '#a8d8ee', 1.0, .24, .2, '#6fb8e0'), (2480, '#0a3358', 4, 160, '#6f9cd0', '#1d3a5c', 1.25, '#8fbfe8', .8, .2, .2, '#5fa0dc'), (2800, '#0a3a5e', 4, 165, '#74a8d4', '#1d4262', 1.3, '#98cbea', .9, .22, .2, '#6fb4e0'), (2980, '#0f6a88', 6, 205, '#8fd2e4', '#2c6478', 1.45, '#bcf2f0', 1.2, .28, .22, '#86e0e4'), (3240, '#14789a', 7, 215, '#98d8e6', '#3a7482', 1.5, '#c8f8f2', 1.5, .3, .2, '#8fe6e6'), (3500, '#2093ae', 8, 225, '#aee8ec', '#4a8a8c', 1.6, '#e0fff2', 1.9, .32, .2, '#9ff0e6'), (4060, '#34b4c0', 8, 220, '#c4f4f0', '#58a49c', 1.7, '#eafff4', 2.4, .35, .22, '#a8f2e6')]
M.consegna(OUT, 1.25, [[*a, 0] for a in ARIA], lato=95, piano=40, mare=0)
