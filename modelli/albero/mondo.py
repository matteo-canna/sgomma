# Il mondo del Grande albero. Prende le misure dal gioco (pista.json), costruisce le forme, cuoce ombre e luci, scrive i file.
#   node modelli/albero/pista.mjs > pista.json
#   python3 modelli/albero/mondo.py pista.json <mondo di prima>.mondo <cartella>     serve: numpy scipy scikit-image fast_simplification embreex pillow
#   python3 modelli/pelli.py albero <cartella> <bosco> <cartella vestita>         materiali e modelli fini: vedi pelli.py
#   node scripts/mondo.mjs albero <cartella vestita>
# Il mondo di prima sta nella storia di git: git show f4f9071:public/mondi/albero-2a5aab9f.mondo > prima.mondo
# Ne restano alberi, casa della partenza, tribune, montagne, funghi, lanterne e le immagini dei materiali.
import os, sys, time
from forme import *
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import salti, strati

t0 = time.time(); dove = lambda s: print(f'{time.time() - t0:5.1f}s {s}', flush=True)
P = Pista(json.load(open(sys.argv[1]))); M = Mondo(sys.argv[2]); OUT = sys.argv[3]; os.makedirs(OUT, exist_ok=True); V = M.v; rs = np.random.RandomState(20)
ABETE = [M.leggi(V['blocchi'][i]) for i in range(90)]; g = np.concatenate([q.P for q in ABETE if q.P[:, 0].min() < 200 and q.P[:, 0].max() > -200 and abs(q.P[:, 2]).min() < 200]); from scipy.interpolate import LinearNDInterpolator
_u, _k = np.unique(np.round(g[:, [0, 2]] / 5), axis=0, return_index=True); prima = LinearNDInterpolator(g[_k][:, [0, 2]], g[_k][:, 1], fill_value=0.); SA = salti.Salti('albero'); CU = SA.cuts[0]; GUADI = [l for l in SA.leaps if l['acqua']]
ter = Terreno(P, prima, SA.cuts, [(l['d'] + sum(l['pit']) / 2, l['pit'][1] - l['pit'][0], 15) for l in GUADI]); dove('terreno')
aperti, chiusi, copie = [], [], {}                                       # copie: nome -> [x, y, z, rotazione, scala, scala in alto]
def metti(L): [(chiusi if c else aperti).append((q, k)) for q, k, c in L if len(q.I)]
ALTI = ('Chioma', 'Liana')                                                # questi stanno sopra la testa: sul sentiero ci possono stare
def copia(nome, x, y, z, r=0., s=1., sy=None):
    if not nome.startswith(ALTI) and not CU.libero(x, z, .5 + .7 * s * nome.startswith('Masso'))[()]: return
    copie.setdefault(nome, []).append([round(float(v), 3) for v in (x, y, z, r, s, s if sy is None else sy)])
def su(nome, d, lat, alto=0., r=0., s=1., sy=None): w = float(P.val(P.wall, d)); p = P.at(d, lat, alto + float(SA.bump(d, np.clip(lat, -w, w)))); copia(nome, *p, P.verso(d) + r, s, sy)
def a_terra(nome, x, z, r=0., s=1., sy=None, giu=.3): copia(nome, x, ter.alto(x, z) - giu, z, r, s, sy)

# ------------------------------------------------ forme uniche
TRI = {}
def conta(nome): n = sum(len(q.I) for q, _ in aperti + chiusi); TRI[nome] = n - sum(TRI.values())
metti(ter.pezzi()); conta('terreno'); lande = [(d, n) for d, n in zip(np.arange(P.N) * P.passo, P.land)]; tagli = [0.] + [d for (d, n), (_, m) in zip(lande[1:], lande) if n != m] + [P.L]
def salti_(P):
    """I salti del gioco: la strada che si alza con le sue stesse immagini, piu' legno, sassi e acqua ai cigli."""
    out = []; NOMI = dict(asse=F.legno, legno=F.corteccia, muschio=F.muschio, roccia=F.roccia, terra=F.interno2, crema=F.crema, cappello=F.amanita, chiaro=F.crema, tinta=PIANO)
    for l in SA.leaps:
        C = SA.cuts[l['cut']] if l['cut'] is not None else None; d0 = l['d']; wall = (lambda m: C.half + .6) if C else (lambda m: float(P.val(P.wall, d0 + np.mean(m)))); f = salti.Forme(SA, l, (lambda m, x, up: C.at(d0 + np.asarray(m, float), x, up)) if C else (lambda m, x, up: P.at(d0 + np.asarray(m, float), x, up)), wall); k = l['kind']; dentro = C is None and LEGNO1[0] < d0 < LEGNO1[1]
        land = 'terra' if C else str(P.land[int((d0 + 4) / P.passo)])
        if k == 'radice': f.radice('legno', 'muschio')
        if k == 'pedana': f.pedana('asse', 'legno')
        if k == 'fungo': f.fungo('cappello', 'chiaro', '#ffffff')
        if k in ('gradini', 'fossato'):
            runs, drops = f.tratti(); E = np.array([-1.01, -1, -.86, -.55, -.2, .2, .55, .86, 1, 1.01])
            for a, b in runs:
                if k == 'fossato' and a < l['pit'][0] + .5 < b: b, a = b, l['pit'][1] - .9 # sul fondo resta la strada di sempre
                m = np.unique(np.r_[righe(a, b, 1.6), [p[0] for p in l['pts'] if a < p[0] < b]]); y = SA.alto(l, m, 0. * m) if k == 'fossato' else np.interp(m, [a, b], [0, l['h']]); G = np.broadcast_to
                out.append((tappeto(P, G(d0 + m[:, None], (len(m), 10)), G(E, (len(m), 10)), G(y[:, None] + .025, (len(m), 10)), land), 'base', dentro))
            for m, hi, lo in drops: f.parete(m, hi, lo, 'terra' if land != 'terra' else 'roccia', (.9, .78, .62), 1.2); f.tronco(m - .12, hi - .13, .3, 'legno', (1.1, .95, .8), 1.2, int(m)); land == 'corteccia' and f.schegge(m, 1, hi, 'crema')
            if k == 'fossato' and land == 'corteccia': f.schegge(l['pit'][1] + 1.6, -1, l['pts'][-2][1] - .1, 'crema')
            if l['acqua']: # il ruscello, coi sassi sulle due rive
                (V_, I_), U_ = f.ruscello(); q = Pezzo(V_, I_, U=U_); q.N[:] = (0, 1, 0); q.gira(); ACQUE.append(q)
        out += [(Pezzo(V_, I_, T=lin(t) if isinstance(t, str) else t, S=NOMI[c]).spigoli() if c not in ('legno', 'cappello', 'muschio') else Pezzo(V_, I_, T=t if not isinstance(t, str) else lin(t), S=NOMI[c]), 'base', dentro) for V_, I_, c, t in f.out]
    return out
def sentiero():
    """La scorciatoia nel bosco: terra battuta, un arco di radici all'imbocco, la tavola con la freccia."""
    out = []; h = CU.half + 1.2; E = np.array([-1.01, -1, -.8, -.45, -.12, .12, .45, .8, 1, 1.01]); m = righe(-6, CU.len + 6, 1.5); n = np.where(np.abs(E) > 1, np.sign(E) * (h + 1.3), E * h); Q = CU.at(m[:, None], n[None], np.where(np.abs(E) > 1, -1.2, .012)[None]); U = np.stack([np.sign(E)[None] * np.where(np.abs(E) > 1, 1., np.abs(E) * .92) + 0 * m[:, None], m[:, None] / 50 + 0 * n[None]], -1); inside = np.abs(E) <= 1
    i, lat, D, _ = P.dove(Q[..., 0], Q[..., 2]); giu = liscio(3., -1., D - P.wall[i]) * inside; Q[..., 1] -= .10 * giu   # sotto la strada vera, dove si incontrano
    out.append((fuori(griglia(Q, U=U.reshape(-1, 2), T=np.repeat((.86 + .1 * onde(Q[..., 0] / 19, Q[..., 2] / 19, 0, 2, 4)).reshape(-1, 1), 3, 1), S=0), Q.reshape(-1, 3) - [0, 1, 0]), 'suolo', False))
    for s, k in ((44, 3), (CU.len - 52, 6)): a = np.linspace(-.06, np.pi + .06, 23); V_, I_ = salti.tubo(CU.at(s + 1.2 * np.sin(a * 3 + k), np.cos(a) * (CU.half + 2.6), np.sin(a) * 9.4 - .6), 1.0 + .35 * np.abs(np.cos(a)) + .15 * np.sin(a * 5), 12, .10, k); q = Pezzo(V_, I_, T=.82); S_ = np.where((facce(q, q.N[:, 1]) > .35) & (rumore(*(q.P[q.I].mean(1).T / 3), k) > -.2), F.muschio, F.corteccia); out.append((vesti(q, S_), 'base', False))
    s = 38.; b = CU.at(s, CU.half + 2.6); y = CU.verso(s) + .1; r_, v_ = np.array([-math.cos(y), 0, math.sin(y)]), -np.array([math.sin(y), 0, math.cos(y)]); g_ = np.array([b[0], float(ter.alto(b[0], b[2])), b[2]])
    for V_, I_, c, t in salti.cartello(lambda x, u, z: g_ + r_ * x + np.array([0, u, 0]) + v_ * z): q = Pezzo(V_, I_, T=lin(t) if isinstance(t, str) else t, S={'legno': F.corteccia, 'asse': F.legno, 'tinta': PIANO}[c]); out.append((q if c == 'legno' else q.spigoli(), 'base', False))
    return out
ACQUE = []                                                                # peli d'acqua dei ruscelli
STRADE = []
for a, b in zip(tagli, tagli[1:]):
    land = str(P.land[int((a + b) / 2 / P.passo)]); STRADE.append((a, b, land))
    if land != 'funghi': [(chiusi if GROTTA[0] + 6 < (q.P[:, 0].size and a) < GROTTA[1] else aperti).append((q, 'suolo')) for q in nastro(P, a, b, land, a > 0)]
def tratto(land): return [(a, b) for a, b, l in STRADE if l == land]
dove('strade')
conta('strade'); metti(salti_(P)); metti(sentiero()); conta('salti e scorciatoia'); metti(tronco_caduto(P)); conta('tronco caduto'); metti(grotta(P)); conta('grotta'); L, radici = grande_albero(P); metti(L); conta('albero'); dove('tronco, grotta, albero')
for C, R, k in radici: y = ter.alto(C[:, 0], C[:, 2]); C[:, 1] = y + R * .15; C[-1, 1] = y[-1] - 1.2; m = tubo(C, R, 13, (16, 32), .14, k); m.S[:] = F.corteccia; m.T[:] = .8; S = np.where((facce(m, m.N[:, 1]) > .4) & (rumore(*(m.P[m.I].mean(1).T / 6), 3) > -.2), F.muschio, F.corteccia); metti([(vesti(m, S, m.U * (16, 32)), 'base', False)])
r1, r2 = tratto('corteccia'); f1, = tratto('foglie'); u1, = tratto('funghi'); metti(ramo(P, r1[0] - 6, r1[1] + 14)); metti(ramo(P, r2[0] - 14, r2[1] + 4)); conta('rami'); metti(chioma(P, *f1)); conta('chioma'); FU, gambe = funghi(P, ter, *u1); metti(FU); conta('funghi')
for d, s, h, g_ in ((196, 3, 19, 3.4), (252, 5, 16.5, 2.7), (306, 8, 18, 3.2), (345, 2, 15.5, 2.5), (3245, 9, 17, 3.), (3300, 4, 15.5, 2.5)): metti(arco(P, d, s, h, g_))
for a, b in [(LEGNO1[0] + 4, LEGNO1[1] - 4)]: [metti([(treccia(P, a, b, l, .8, l), 'base', True)]) for l in (-1, 1)]
for a, b, c in ((1066, 1108, False), (1108, 1536, True), (1536, 1552, False)): [metti([(treccia(P, a, b, l, 1., l + 1, (.80, .62, .44) if c else .8), 'base', c)]) for l in (-1, 1)]
conta('archi e trecce'); dove('rami, chioma, funghi')
# funghi giganti accanto a quelli su cui si corre: chi sta più in alto fa da tetto, chi sta più in basso riempie i fianchi
TONI = [('#d42a14', '#fff0d0'), ('#e0701a', '#fff4d8'), ('#c21f2c', '#ffeccc'), ('#e6a22c', '#fff6dc')]; k = 0
for d in np.arange(u1[0] + 24, u1[1] + 40, 23):
    k += 1; l = 1 if k % 2 else -1; R = rs.uniform(11, 19); w = P.val(P.wall, d); p = P.at(d, l * (w + R * rs.uniform(.95, 1.25) + 4)); alto = (rs.uniform(15, 24) if k % 3 else rs.uniform(-5, 1)); i, _, D, _ = P.dove(np.array([p[0]]), np.array([p[2]])); giu = float(ter.alto(p[0], p[2])); i0, _, D0, _ = P.dove(np.array([p[0]]), np.array([p[2]]), ter.terra)
    if D0[0] < P.wall[i0[0]] + 8 or math.hypot(p[0] - CENTRO[0], p[2] - CENTRO[1]) < 100 + R or giu < -4: continue
    metti(fungo(p[0], giu, p[2], p[1] + alto, R, TONI[rs.randint(4)], k)); gambe.append((p[0], p[2], R * .5))

# tronchi che reggono rami e chioma, piantati dove sotto non passa la strada
basse = np.r_[P.tratto(0, 1115), P.tratto(2300, P.L - 1)]; pali = []
def libero(x, z, r, idx=basse, spazio=4.):
    if not CU.libero(x, z, r + spazio)[()]: return False
    i, _, D, _ = P.dove(np.array([x]), np.array([z]), idx); return D[0] > P.wall[i[0]] + r + spazio
def reggi(d, lat, r, sotto, seme):
    p = P.at(d, lat); x, z = p[0], p[2]
    if not libero(x, z, r * 1.7) or math.hypot(x - CENTRO[0], z - CENTRO[1]) < 100 or any(math.hypot(x - a, z - b) < 30 for a, b, _ in pali): return
    y = float(ter.alto(x, z)); alto = p[1] - sotto - y; q, top = tronco((x, y, z), alto, r, seme); metti([(q, 'base', False)]); pali.append((x, z, r))
    for l in (-1, 1): metti([(braccio(np.array([x, y + alto * .62, z]) + 0, P.at(d + rs.uniform(-10, 10), l * (P.val(P.wall, d) - 2), -5.5), r * .55, r * .3, seme + l), 'base', False)])
for d in range(1590, 2320, 14): reggi(d, rs.uniform(-6, 6), 7.2 if f1[0] < d < f1[1] else 6., 7. if f1[0] < d < f1[1] else 6., d)
dove(f'{len(pali)} tronchi di sostegno')
# alberi giganti lontani dalla strada
CHIOME = ['Chioma 1', 'Chioma 2', 'Chioma 3']; tutte = np.arange(P.N); giganti = []
for k in range(4000):
    x, z = rs.uniform(-330, 960), rs.uniform(-560, 560)
    if len(giganti) >= 13: break
    if not libero(x, z, 16, tutte, 46) or math.hypot(x - CENTRO[0], z - CENTRO[1]) < 190 or ter.alto(x, z) < -1 or any(math.hypot(x - a, z - b) < 175 for a, b, *_ in giganti) or max(abs(x), abs(z)) < 170: continue
    r, h = rs.uniform(9, 14), rs.uniform(62, 98); giganti.append((x, z, r, h)); q, top = tronco((x, float(ter.alto(x, z)), z), h, r, k, 16, 7, .5); metti([(q, 'base', False)])
    for j in range(4): e = j * 1.57 + rs.uniform(0, 1); s = rs.uniform(34, 52); q = top + np.array([math.cos(e) * r * 2.6, rs.uniform(-10, 10), math.sin(e) * r * 2.6]) * (j > 0); copia(CHIOME[(k + j) % 3], *(q + [0, 2 if j else 14, 0]), rs.uniform(0, 6.28), s, s * rs.uniform(.55, .75)); j and metti([(braccio(top - [0, h * .28, 0], q, r * .42, r * .2, k + j), 'mid', False)])
# la chioma del Grande albero
for k, (a, R, y, s) in enumerate([(0, 0, 150, 118), (.3, 74, 128, 80), (1.25, 82, 134, 74), (2.2, 78, 126, 84), (3.2, 84, 132, 78), (4.1, 76, 127, 82), (5.2, 84, 135, 74), (.8, 40, 168, 80), (2.9, 44, 172, 78), (5., 42, 166, 82)]): copia(CHIOME[k % 3], CENTRO[0] + math.cos(a) * R, y, CENTRO[1] + math.sin(a) * R, a * 2, s, s * .62)
for k in range(9): a = k * .7; e = np.array([CENTRO[0] + math.cos(a) * 96, 126 + 6 * math.sin(k * 2), CENTRO[1] + math.sin(a) * 96]); metti([(braccio((CENTRO[0] + math.cos(a) * 42, 98, CENTRO[1] + math.sin(a) * 42), e, 9, 4, k), 'base', False)])
# ciuffi di foglie ai fianchi dei rami grandi
for a, b in (r1, r2):
    for d in np.arange(a + 34, b - 8, 17):
        l = rs.choice((-1, 1)); s = rs.uniform(9, 15); p = P.at(d, l * (P.val(P.wall, d) + s * .9 + 4), rs.uniform(-9, -3)); 
        if math.hypot(p[0] - CENTRO[0], p[2] - CENTRO[1]) < 92: continue
        copia(CHIOME[int(d) % 3], *p, rs.uniform(0, 6), s, s * .75); metti([(braccio(P.at(d - 6, l * P.val(P.wall, d) * .8, -4), p + [0, 1, 0], 2.2, .8, int(d)), 'mid', False)])
conta('giganti'); dove('alberi giganti'); print('   triangoli', TRI)

# ------------------------------------------------ lanterne, funghi luminosi, sassi e radici ai bordi
luci = []                                                                 # x, y, z, colore, raggio
def lanterna(p, giro=0.): copia('Lanterna appesa', p[0], p[1], p[2], giro); luci.append((*p, (1., .60, .26), 15.))
def fungo_luce(p, s, r=0., tinta=0): copia(f'Fungo di luce {tinta + 1}', *p, r, s); luci.append((p[0], p[1] + 2.4 * s, p[2], ((.20, .85, 1.), (1., .55, .25), (.70, .35, 1.))[tinta], (17., 11., 15.)[tinta] * s))
for k, d in enumerate(range(398, 536, 23)): lanterna(P.at(d, (-1) ** k * 6., 10.2), k)
for k, d in enumerate(range(1118, 1530, 34)): lanterna(P.at(d, -(P.val(P.wall, d) + .4), 7.4), k)
for k in range(7): a = k * 2.4; lanterna((CENTRO[0] + 13 * math.cos(a), 12 + 8.2 * k, CENTRO[1] + 13 * math.sin(a)), k)
for d in (612, 640, 668, 700, 728, 756, 790, 822, 854, 884, 915):
    for l in (-1, 1):
        if rs.rand() < .8: e = d + rs.uniform(-9, 9); fungo_luce(P.at(e, l * (P.val(P.wall, e) + rs.uniform(1.6, 2.6) + 5.5 * liscio(650, 700, e) * liscio(800, 745, e)), -.7), rs.uniform(1.1, 2.3), rs.uniform(0, 6), 0 if rs.rand() < .62 else 2)
for k in range(26): # cristalli sulle pareti e sulla volta
    d = GROTTA[0] + 24 + k * 11.6; l = (-1) ** k; hall = liscio(640, 690, d) * liscio(800, 745, d); w = P.val(P.wall, d) + 2.2 + 8.5 * hall; p = P.at(d, l * w * .985, rs.uniform(3.5, 8.5) + 3 * hall); t = k % 3 == 1; copia(f'Cristallo {1 + t}', *p, P.verso(d) + (0 if l < 0 else math.pi), rs.uniform(.9, 1.7)); luci.append((p[0], p[1], p[2], (.70, .40, 1.) if t else (.20, .80, 1.), 13.))
for d in range(1140, 1530, 48): l = 1 if rs.rand() < .4 else -1; fungo_luce(P.at(d, l * (P.val(P.wall, d) + (2.4 if l < 0 else .4)), -.4), rs.uniform(.8, 1.3), rs.uniform(0, 6), 1)
for k in range(5): a = k * 1.26; fungo_luce((CENTRO[0] + 17 * math.cos(a), .6, CENTRO[1] + 17 * math.sin(a)), rs.uniform(1.6, 2.6), a)
for k, m in enumerate(np.arange(24, CU.len - 20, 17.)): p = CU.at(m, (-1) ** k * (CU.half + 2.3)); D_ = P.dove(p[0:1], p[2:3]); D_[2][0] > P.wall[D_[0][0]] + 1.5 and fungo_luce((p[0], float(ter.alto(p[0], p[2])) - .1, p[2]), rs.uniform(1., 1.7), k, k % 3)
for d in (430, 475, 512): fungo_luce(P.at(d, rs.choice((-1, 1)) * (P.val(P.wall, d) + .3), -.4), 1., d)
def tipo(q, nome, lontano=None):
    """Un oggetto ripetuto fatto qui, con la versione leggera per quando è distante."""
    o = somma([q, lontano]) if lontano is not None else q; N_, k = (np.arange(len(o.P)) for _ in 'ab'); return nome, o, len(q.I) * 3 if lontano is not None else None
def masso(k, sub): q = bozzo((0, .55, 0), (1.5, 1.05, 1.2), k, sub, .34, 1.3); q.T[:] = (.80 + .16 * rumore(q.P[:, 0], q.P[:, 1], q.P[:, 2], k))[:, None]; S = np.where((facce(q, q.N[:, 1]) > .45) & (k % 3 != 2), F.muschio, F.roccia); return vesti(q, S)
def radice(k, lati, n): t = np.linspace(0, 1, n); C = np.stack([1.1 * np.sin(t * 5 + k * 2), -1.1 + (2.1 + .25 * k) * np.sin(np.pi * t) ** .7, (t - .5) * 9], -1); m = tubo(C, .62 + .3 * np.sin(np.pi * t), lati, None, .18, k); m.T[:] = .8; S = np.where((facce(m, m.N[:, 1]) > .55) & (rumore(*(m.P[m.I].mean(1).T / 2), k) > -.1), F.muschio, F.corteccia); return vesti(m, S)
def fungo_di_luce(tinta, n, m_):
    # tre funghi vicini: cappello che arde piano, più chiaro sotto l'orlo, gambo pallido
    L = []; c0, c1, c2 = ((lin('#0f7f96'), lin('#35e0e6'), lin('#c8fff2')), (lin('#b8420f'), lin('#ff9a3c'), lin('#ffe9b0')), (lin('#5a2ab0'), lin('#b77cff'), lin('#f3dcff')))[tinta]
    for x, z, h, r, e in ((0, 0, 3.1, 1.5, .10), (1.7, .9, 1.9, .95, -.2), (-1.3, 1.2, 1.35, .75, .25)):
        t = np.linspace(0, 1, m_); C = np.stack([x + e * h * t ** 2, h * t, z + 0 * t], -1); g = tubo(C, r * (.26 - .08 * t + .10 * (1 - t) ** 3), max(5, n // 2), None, 0); g.T[:] = c2 * .75; g.S[:] = BRACE; L.append(g)
        a = np.linspace(0, 2 * np.pi, n + 1)[:-1]; pr = np.array([[.02, 1.], [.45, .93], [.80, .66], [1., .26], [1.03, .0], [.86, -.02], [.3, .16]]); w = 1 + .05 * np.sin(a * 5 + h); Q = np.stack([C[-1, 0] + pr[:, :1] * r * np.cos(a) * w, h + (pr[:, 1:] * .82 - .12) * r + 0 * a, C[-1, 2] + pr[:, :1] * r * np.sin(a) * w], -1); q = fuori(griglia(Q, (False, True)), C[-1]); k = np.repeat(np.arange(7), n); q.T = sfuma(0, np.zeros((len(k), 3)) + c1, c0, np.clip([1, .8, .45, .1, 0, 0, 0], 0, 1)[k]); q.T[k >= 4] = c2; q.S[:] = BRACE; L.append(q)
        for j in range(5 if n > 8 else 0): b = j * 2.4 + h; R = (.35 + .4 * (j % 2)); V2, I2 = palla(0); L.append(Pezzo(V2 * [.17 * r, .06 * r, .17 * r] + [C[-1, 0] + R * r * math.cos(b), h + ((.95 if R < .5 else .74) * .82 - .12) * r, C[-1, 2] + R * r * math.sin(b)], I2, T=c2, S=LUCE))
    return somma(L)
def cristallo(k):
    L = []; c0, c1 = (lin('#1b8fb8'), lin('#a8fbff')), (lin('#6a35c8'), lin('#eccbff')); a, b = (c0, c1)[k]; r = np.random.RandomState(3 + k); t = np.linspace(0, 2 * np.pi, 7)[:-1]
    for j in range(7): # prismi a sei facce che escono dalla parete verso +x
        h, s = r.uniform(1.2, 3.4) * (1.25 if j == 0 else 1), r.uniform(.28, .55); v = np.array([1., r.uniform(-.7, .7), r.uniform(-.8, .8)]) * (1 if j else [1, .1, .1]); v /= np.linalg.norm(v); u = np.cross(v, (0, 1, 0)); u /= np.linalg.norm(u); w = np.cross(v, u); Q = np.stack([(u[None] * np.cos(t)[:, None] + w[None] * np.sin(t)[:, None]) * q + v * z for z, q in ((-.8, s * .8), (h * .72, s), (h, .02))]) + [0, r.uniform(-.8, .8) * (j > 0), r.uniform(-1, 1) * (j > 0)]; m = fuori(griglia(Q, (False, True)), Q.mean((0, 1))); f = np.repeat([0, .55, 1.], 6)[:, None]; m.T = a * (1 - f) + b * f; m.S[:] = BRACE; o = m.I.ravel(); m = Pezzo(m.P[o], np.arange(len(o)).reshape(-1, 3), T=m.T[o], S=BRACE); L.append(fuori(m, np.repeat(Q.mean((0, 1))[None], len(o), 0)))
    return somma(L)
def liana(k, n, lati): t = np.linspace(0, 1, n); m = tubo(np.stack([.5 * np.sin(t * 6 + k), -t, .5 * np.cos(t * 5 + k) - .5], -1) * [1, 10, 1], .13, lati); m.T[:] = lin('#6f8a35'); m.S[:] = F.muschio; L = [m]; r = np.random.RandomState(k); [L.append(Pezzo(np.array([[0, 0, 0], [.75, -.35, .12], [.2, -.95, 0], [-.5, -.45, -.1]]) * r.uniform(.7, 1.2) + m.P[r.randint(len(m.P))], [[0, 1, 2], [0, 2, 3]], T=lin(r.choice(['#e88a2b', '#d95b1f', '#a9b23c', '#f0bd45'])) * .9, S=F.giallo)) for _ in range(20 if n > 5 else 8)]; return somma(L)
NUOVI = [tipo(masso(k, 2), f'Masso {k + 1}', masso(k, 1)) for k in range(4)] + [tipo(radice(k, 13, 25), f'Radice {k + 1}', radice(k, 6, 8)) for k in range(3)] + [tipo(liana(k, 11, 5), f'Liana {k + 1}', liana(k, 5, 3)) for k in range(2)] + [tipo(fungo_di_luce(k, 14, 5), f'Fungo di luce {k + 1}', fungo_di_luce(k, 6, 3)) for k in range(3)] + [tipo(cristallo(k), f'Cristallo {k + 1}') for k in range(2)]
TERRA = [(130, LEGNO1[0]), (944, 1064), (u1[1] + 6, P.L - 128)]
for a, b in TERRA:
    for l in (-1, 1):
        d = a
        while d < b:
            w = P.val(P.wall, d)
            if rs.rand() < .30: su(f'Radice {rs.randint(1, 4)}', d + 3.5, l * (w + .7), -.25, rs.uniform(-.12, .12), rs.uniform(.95, 1.25), rs.uniform(1., 1.35)); d += 7.6
            else: s = rs.uniform(.95, 1.5); su(f'Masso {rs.randint(1, 5)}', d, l * (w + .5 + s * .55), -.45, rs.uniform(0, 6.28), s, s * rs.uniform(.85, 1.2)); d += s * rs.uniform(1.7, 2.3)
for l in (-1, 1): # nella grotta la sponda è di pietra
    d = GROTTA[0] - 48
    while d < GROTTA[1] + 16: w = P.val(P.wall, d); s = rs.uniform(.8, 1.35); su(f'Masso {rs.choice((1, 2, 3, 3))}', d, l * (w + .3 + s * .5), -.45, rs.uniform(0, 6.28), s, s * rs.uniform(.8, 1.15)); d += s * rs.uniform(1.8, 2.5)
for d in np.arange(LEGNO1[0] + 12, LEGNO1[1] - 8, 9.): l = rs.uniform(-1, 1); su(f'Liana {rs.randint(1, 3)}', d, l * 10, 4.4 + 12.6 * math.sqrt(1 - (l * 10 / 14.6) ** 2) + .4, rs.uniform(0, 6), rs.uniform(.35, .62))
for k in range(26): a = rs.uniform(0, 6.28); R = rs.uniform(16, 27); copia(f'Liana {k % 2 + 1}', CENTRO[0] + R * math.cos(a), 81 - .012 * R * R, CENTRO[1] + R * math.sin(a), a, rs.uniform(1.6, 3.4))
for d in np.arange(1290, 1530, 13): su(f'Liana {rs.randint(1, 3)}', d - 270 + 0, P.val(P.wall, d) + rs.uniform(-3, .5), float(np.interp(0, [0], [0])) + 17.5, rs.uniform(0, 6), rs.uniform(.4, .7)) if False else None
for d in (640, 668, 706, 742, 770, 812, 858): su(f'Liana {rs.randint(1, 3)}', d, rs.choice((-1, 1)) * (P.val(P.wall, d) - rs.uniform(0, 3)), 14.5 + 6 * liscio(640, 690, d) * liscio(800, 745, d), rs.uniform(0, 6), rs.uniform(.4, .6))
for a, b, passo in ((150, 360, 26), (960, 1050, 30), (u1[1] + 14, P.L - 150, 34)):
    for k, d in enumerate(np.arange(a, b, passo)): l = 1 if k % 2 else -1; su('Lampione', d, l * (P.val(P.wall, d) + 2.6), -.4, math.pi if l < 0 else 0)
dove(f'{len(luci)} luci')

# ------------------------------------------------ la partenza di prima, le montagne
VICINO = [138, 139, 140, 157, 256, 257, 260, 261, 263, 264, 265]; casa = []
for i in VICINO:
    q = M.leggi(V['blocchi'][i]); c = q.P[q.I].mean(1); k = (np.abs(c[:, 2]) < 127) | (c[:, 1] > 24); q.I = q.I[k]; casa.append((q, V['blocchi'][i]['cl'], V['blocchi'][i]['cast']))

# ------------------------------------------------ ombre e luci cotte
pz = [q for q, _ in aperti] + [q for q, _ in chiusi]; ostacoli = [q for q, *_ in casa]
from concurrent.futures import ThreadPoolExecutor
parti = np.array_split(np.argsort([-len(q.P) for q in pz]), 1); LUCE_ = ombre(pz, ostacoli, 44); dove('ombre')
# niente deve sporgere sulla strada: raggi in su e in avanti da ogni punto in cui un kart può passare
from embreex import rtcore_scene as rs_; from embreex.mesh_construction import TriangleMesh
sc = rs_.EmbreeScene(); TriangleMesh(sc, np.concatenate([q.P[q.I] for q in pz + ostacoli]).astype(np.float32)); D, L_ = np.meshgrid(np.arange(0, P.L, 1.5), np.linspace(-1, 1, 15), indexing='ij'); D, L_ = D.ravel(), L_.ravel() * (P.val(P.wall, D.ravel()) - 1.6); SALTA = np.any([(D > l['d'] - 6 - 24 * abs(l['skew'])) & (D < l['d'] + l['len'] + 3 + 24 * abs(l['skew'])) for l in SA.leaps if l['cut'] is None], 0) # i salti sporgono apposta
SU = SA.bump(D, L_) + .35; SV = np.maximum(SU, SA.bump(D + 1.5, L_) + .35); O = P.at(D, L_, SU).astype(np.float32); guai = {}
for nome, W_, lim in (('sopra', np.tile([0, 1, 0], (len(D), 1)), 7.), ('davanti', P.at(D + 1.5, L_, SV) - P.at(D, L_, SU), 3.), ('davanti in alto', P.at(D + 1.5, L_, 4.5) - P.at(D, L_, 4.5), 3.)):
    W_ = (W_ / np.linalg.norm(W_, axis=1)[:, None]).astype(np.float32); O_ = O + np.float32([0, 4.15 if 'alto' in nome else 0, 0]); t_ = sc.run(O_, W_, query='DISTANCE'); bad = (t_ < lim) & ~SALTA; bad[t_ < .02] &= nome != 'sopra'
    for d, l, t in zip(D[bad], L_[bad], t_[bad]): guai.setdefault((nome, int(d // 12) * 12), []).append((round(float(l), 1), round(float(t), 1)))
alberi_ = [cKDTree(q.P) for q in pz + ostacoli] if guai else []
SPORGE = len(guai)
# dalla telecamera al kart non deve esserci una parete, nemmeno per chi striscia lungo la sponda
for alto in (4., 5.9):
    D2, L2 = (a.ravel() for a in np.meshgrid(np.arange(0, P.L, 3.), (-1, -.5, 0, .5, 1), indexing='ij')); L2 = L2 * (P.val(P.wall, D2) - 1); K = P.at(D2, L2, 1.4 + SA.bump(D2, L2)); h = P.verso(D2); sl = (P.at(D2 + 4)[:, 1] - P.at(D2 - 4)[:, 1]) / 8; C = K + np.stack([-np.sin(h) * 9, alto - 1.4 - sl * 9 * .7, -np.cos(h) * 9], -1); v = C - K; n_ = np.linalg.norm(v, axis=1); t_ = sc.run(K.astype(np.float32), (v / n_[:, None]).astype(np.float32), query='DISTANCE'); bad = t_ < n_ + .4
    if bad.any(): z_ = {}; [z_.setdefault(int(d // 30) * 30, []).append(round(float(l))) for d, l in zip(D2[bad], L2[bad])]; print(f'   telecamera a {alto} m coperta:', {k: (len(v), min(v), max(v)) for k, v in z_.items()})
for k, v in sorted(guai.items(), key=lambda q: q[0][1]): p = P.at(k[1] + 6, v[0][0], 1.5); vic = sorted((t.query(p)[0], i) for i, t in enumerate(alberi_) if i < len(pz) and pz[i].P[:, 1].max() - P.val(P.y, k[1]) > .8)[:3]; print('   SPORGE', k, len(v), v[:3], [(round(a, 1), len(pz[i].I), sorted(set(pz[i].S.tolist())), pz[i].P.mean(0).round().tolist()) for a, i in vic])
if SPORGE or '--prova' in sys.argv: sys.exit('qualcosa sporge sulla strada' if SPORGE else 0)
LC = np.array([l[:3] for l in luci]); LK = np.array([l[3] for l in luci]); LR = np.array([l[4] for l in luci]); LT = cKDTree(LC)
def ambiente(p):
    d = np.interp(p[:, 1], [0, 60], [1, .8])[:, None]; rt = np.hypot(p[:, 0] - CENTRO[0], p[:, 2] - CENTRO[1]) < 76; i, _, D, _ = P.dove(p[:, 0], p[:, 2], P.tratto(560, 960)); ro = (D < 40) & ~rt; return np.where(rt[:, None], (.42, .28, .17), np.where(ro[:, None], (.40, .52, .72), (.42, .30, .19))) * d
for n, (q, (lit, sky)) in enumerate(zip(pz, LUCE_)):
    if n < len(aperti): q.T = q.T * (.22 + .78 * lit)[:, None]; continue
    L = ambiente(q.P) * (.25 + .9 * lit)[:, None] + np.array([.95, .80, .66]) * (np.clip(sky * 1.9, 0, 1) ** .8)[:, None]
    e, i = LT.query(q.P, k=7); v = LC[i] - q.P[:, None]; near = 1 / (1 + (e / LR[i]) ** 2) ** 2 * (.45 + .55 * np.clip((v * q.N[:, None]).sum(-1) / (e + 1e-6), 0, 1)); L = L + 1.25 * (LK[i] * near[..., None]).sum(1) * (.4 + .6 * lit)[:, None] * 1.05; q.T = np.clip(q.T * L * .62, 0, 1); q.S = np.where(q.S >= 0, q.S + 128, q.S)

# ------------------------------------------------ scrittura
def unisci_per(L):
    """Pezzi con la stessa pelle insieme: meno cose da disegnare."""
    G = {}; [G.setdefault((k, q.U is not None), []).append(q) for q, k in L]; return [(somma(v), k) for (k, _), v in G.items()]
for q, cl in unisci_per(aperti): M.blocco(q, cl, cl not in ('suolo', 'fine'), lod=0 if cl in ('suolo', 'fine') else 120) # terreno, strade e lamelle non fanno ombra su nessuno; le lamelle da lontano spariscono, senza sagoma
for q, cl in unisci_per(chiusi): M.blocco(q, 'dentro' if cl != 'suolo' else cl, cl != 'suolo', lato=110.)
for q, cl, cast in casa: M.blocco(q, cl, cast, 1000., mezzo=.5) # interi: tagliate a meta' lascerebbero uno spigolo
d = V['blocchi'][254]; q = M.leggi(d); e = M.scrivi(q); e.update(cl='lontano', cast=False); M.info['blocchi'].append(e); dove(f'blocchi: {len(M.info["blocchi"])}, triangoli {M.tri}')

# alberi e piante di prima: restano dove non danno fastidio
terra_idx = ter.terra; alte = np.setdiff1d(np.arange(P.N), terra_idx); cave_idx = P.tratto(560, 960); vicini = {}
def tieni(x, z, r, h, start=True):
    """Dice quali posti sono liberi per qualcosa largo `r` e alto `h`."""
    y = ter.alto(x, z); i, _, D, _ = P.dove(x, z, terra_idx); ok = D > P.wall[i] + 3 + r * .72; i, _, D, _ = P.dove(x, z, alte); ok &= (D > P.wall[i] + 5 + r) | (y + h < P.y[i] - 13); ok &= np.hypot(x - CENTRO[0], z - CENTRO[1]) > 100 + r * .5; i, _, D, _ = P.dove(x, z, cave_idx); ok &= D > P.wall[i] + 36 + r * .3; ok &= y > -2.6
    ok &= CU.libero(x, z, 2.2 + r * .72)
    for a, b, R in pali + [g_[:3] for g_ in giganti] + gambe: ok &= np.hypot(x - a, z - b) > R * 1.8 + r * .6
    return ok & (np.abs(x) < 1e4), y
tot = 0
for t in V['tipi']:
    if not t['albero']: continue
    A = np.array(t['l']); near0 = (np.abs(A[:, 0]) < 97) & (np.abs(A[:, 2]) < 128); inn = (A[:, 0] > ter.lo[0] + 8) & (A[:, 0] < ter.hi[0] - 8) & (A[:, 2] > ter.lo[1] + 8) & (A[:, 2] < ter.hi[1] - 8); ok, y = tieni(A[:, 0], A[:, 2], 7.2 * A[:, 4], 20 * A[:, 5]); ok = np.where(inn, ok, True); y = np.where(inn, y - .5, A[:, 1]); t['l'] = [[*a[:1].tolist(), round(float(h), 3), *a[2:].tolist()] for a, h, k in zip(A, y, ok) if k]; tot += len(t['l'])
# nuovi, a riempire i vuoti lasciati dalla strada di prima
posti = [(a[0], a[2], 7. * a[4]) for t in V['tipi'] if t['albero'] for a in t['l']]; PT = np.array(posti); pieni = [t for t in V['tipi'] if t['albero'] and 'con foglie' in t['nome'] and t['m'] < 9000]; lievi = [t for t in V['tipi'] if t['albero'] and 'leggero' in t['nome']]; cand = np.c_[rs.uniform(-330, 1000, 9000), rs.uniform(-600, 600, 9000)]; sc = rs.uniform(.95, 2.1, 9000); ok, y = tieni(cand[:, 0], cand[:, 1], 7.2 * sc, 20 * sc); nuovi = 0
for (x, z), s, k, h in zip(cand, sc, ok, y):
    if not k or nuovi > 760 or (np.hypot(PT[:, 0] - x, PT[:, 1] - z) < PT[:, 2] * .72 + 5.2 * s).any(): continue
    _, D = P.tree.query([x, z])[::-1]; D = P.tree.query([x, z])[0]; T = (pieni if D < 75 else lievi); T[rs.randint(len(T))]['l'].append([round(float(v), 3) for v in (x, h - .5, z, rs.uniform(-3.1, 3.1), s, s * rs.uniform(.95, 1.12))]); PT = np.r_[PT, [[x, z, 7 * s]]]; nuovi += 1
for t in V['tipi']:
    if t['albero'] and t['l']: M.info['tipi'].append(M.copia(t, l=t['l']))
dove(f'alberi: {tot} di prima, {nuovi} nuovi')
# il sentiero: sassi e radici basse ai due lati, funghi che fanno luce, ciuffi
for l in (-1, 1):
    m = 4.
    while m < CU.len - 3:
        s = rs.uniform(.55, .85); p = CU.at(m, l * (CU.half + .75 + s * .5)); i_, _, D_, _ = P.dove(p[0:1], p[2:3])
        if D_[0] > P.wall[i_[0]] + s + .4: copie.setdefault(f'Masso {rs.randint(1, 5)}', []).append([round(float(v), 3) for v in (p[0], ter.alto(p[0], p[2]) - .15, p[2], rs.uniform(0, 6.28), s, s * rs.uniform(.8, 1.1))])
        m += s * rs.uniform(1.9, 3.4)
for l in GUADI: # sassi sulle due rive del ruscello, fuori dalla strada
    for lato in (-1, 1):
        for k in range(16): d = l['d'] + l['pit'][k % 2] + rs.uniform(-1.6, 1.6) + (k % 2) * 1.4; q = P.at(d, lato * (P.val(P.wall, d) + 2.2 + k)); s = rs.uniform(.6, 1.5); copia(f'Masso {rs.randint(1, 5)}', q[0], ter.alto(q[0], q[2]) - .2, q[2], rs.uniform(0, 6.28), s)
# schiuma della cascata, ninfee sul lago, mucchi di foglie
for l in (-1, 1):
    for k in range(9): su('Schiuma', 586 + rs.uniform(-3, 3), l * (P.val(P.wall, 586) + 1 + k * 1.7), -1.4, rs.uniform(0, 6), rs.uniform(1.4, 2.6), rs.uniform(1., 2.))
for k in range(400):
    x, z = rs.uniform(120, 660), rs.uniform(-600, -285)
    if -11 < ter.alto(x, z) < -5.2 and len(copie.get('Ninfee 1', [])) < 24: copia(f'Ninfee {rs.randint(1, 4)}', x, -3.42, z, rs.uniform(0, 6), rs.uniform(.8, 1.4))
for a, b in TERRA:
    for d in np.arange(a + 10, b - 10, 24): l = rs.choice((-1, 1)); su('Mucchio di foglie', d, l * (P.val(P.wall, d) + 4.6), -.5, rs.uniform(0, 6), rs.uniform(.9, 1.5))
for t in V['tipi']:
    if t['albero']: continue
    if t['nome'] in ('Lampione', 'Mucchio di foglie', 'Porticina e finestrelle'): copie.setdefault(t['nome'], []).extend(a for a in t['l'] if abs(a[0]) < 97 and abs(a[2]) < 128)
    if copie.get(t['nome']): M.info['tipi'].append(M.copia(t, l=copie.pop(t['nome'])))
for nome, q, cut in NUOVI:
    if copie.get(nome): e = M.scrivi(q, nome, cut); e.update(albero=False, l=copie.pop(nome)); e['vento'] = nome.startswith('Liana'); M.info['tipi'].append(e)
assert not copie, copie.keys()
# oggetti che il gioco ha già: pubblico, felci, cespugli, sassi, funghi, nuvole
def bordo(n, stacco, r, h): # posti a caso lungo la strada a terra, appena fuori dalla sponda
    D = np.concatenate([rs.uniform(a, b, int(n * (b - a) / sum(q[1] - q[0] for q in TERRA))) for a, b in TERRA]); l = rs.choice((-1, 1), len(D)) * (P.val(P.wall, D) + rs.uniform(*stacco, len(D))); p = P.at(D, l); i, lat, dd, _ = P.dove(p[:, 0], p[:, 2]); ok = dd > P.wall[i] + stacco[0] * .8; return [(x, z) for (x, _, z), k in zip(p, ok & CU.libero(p[:, 0], p[:, 2], 1.2)) if k and ter.alto(x, z) > -3 and math.hypot(x - CENTRO[0], z - CENTRO[1]) > 84]
FACCE = ['#ff8fc0', '#ffffff', '#3d8bff', '#ffd84d', '#ff7b3a', '#8fe06a']; QUANTI = {'Felce': (420, (2.5, 16), (1., 1.9)), 'Cespuglio': (150, (4, 22), (1.2, 2.2)), 'Sasso': (110, (3, 24), (1., 2.6)), 'Amanita': (120, (4, 26), (3., 9.)), 'Orsetto': (46, (2., 3.4), (1., 1.2)), 'Micio': (46, (2., 3.4), (1., 1.2)), 'Coniglietto': (46, (2., 3.4), (1., 1.2))}
for g_ in V['gioco']:
    if g_['p'] != 'Nuvola':
        n, st, (s0, s1) = QUANTI[g_['p']]; tinte = [a[6] for a in g_['l']]; L = [a for a in g_['l'] if abs(a[0]) < 97 and abs(a[2]) < 127]
        for x, z in bordo(n, st, 1, 1): s = rs.uniform(s0, s1); i = P.tree.query([x, z])[1]; folk = g_['a'] == 'folla'; L.append([round(float(v), 3) for v in (x, ter.alto(x, z) - .1, z, math.atan2(P.x[i] - x, P.z[i] - z) + rs.uniform(-.3, .3) if folk else rs.uniform(0, 6.28), s, s)] + [tinte[rs.randint(len(tinte))]])
        if g_['p'] in ('Cespuglio', 'Amanita', 'Felce'):
            for _ in range(130): x, z = rs.uniform(-300, 900), rs.uniform(-330, 460); ok, y = tieni(np.array([x]), np.array([z]), 1., 6.); s = rs.uniform(s0, s1) * 1.2; ok[0] and L.append([round(float(v), 3) for v in (x, y[0] - .1, z, rs.uniform(0, 6.28), s, s)] + [tinte[rs.randint(len(tinte))]])
        if g_['p'] == 'Felce': [L.append([round(float(v), 3) for v in (*P.at(d, rs.choice((-1, 1)) * (P.val(P.wall, d) + rs.uniform(.8, 2.2)), .6), rs.uniform(0, 6), rs.uniform(.7, 1.2), 1.)] + [tinte[rs.randint(len(tinte))]]) for a, b in (r1, r2) for d in np.arange(a + 20, b, 7)]
        g_['l'] = L
    M.info['gioco'].append(g_)
for t in V['piccoli']:
    k = t['nome']; L = [a for a in t['l'] if abs(a[0]) < 97 and abs(a[2]) < 127]; tinte = [a[5] for a in t['l'] if len(a) > 5]
    if k != 'foglie':
        for x, z in bordo(9500 if k == 'erba' else 900, (1.2, 17), 1, 1): L.append([round(float(v), 3) for v in (x, ter.alto(x, z) - .05, z, rs.uniform(0, 6.28), rs.uniform(1.2, 2.4))] + ([tinte[rs.randint(len(tinte))]] if tinte else []))
    else:
        for a, b, l in STRADE:
            n = int((b - a) * {'terra': 4.2, 'legno': 1.6, 'corteccia': 4.5, 'pietra': .6, 'foglie': 1., 'funghi': 1.4}[l]); D = rs.uniform(a, b, n); w = P.val(P.wall, D); lat = np.sign(rs.uniform(-1, 1, n)) * w * rs.uniform(0, 1, n) ** .6 * .99; p = P.at(D, lat, .06); L += [[round(float(v), 3) for v in (*q, rs.uniform(0, 6.28), rs.uniform(.8, 1.4))] + [tinte[rs.randint(len(tinte))]] for q in p]
    M.info['piccoli'].append(M.copia(t, l=L))
# striscioni della partenza, cascata, raggi di luce
for f_ in V['foto']:
    if f_['f'] != 'cascata': M.info['foto'].append(M.copia(f_))
def telo(P0, P1, giu, uv, f, curva=0., nx=14, ny=12):
    s, t = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny), indexing='ij'); q = np.asarray(P0) * (1 - s[..., None]) + np.asarray(P1) * s[..., None] + np.asarray(giu) * t[..., None]; W = np.linalg.norm(np.asarray(P1) - P0); H = np.linalg.norm(giu); n = np.cross(np.asarray(P1) - P0, giu); n = n / np.linalg.norm(n); q = q + n * (curva * np.sqrt(np.clip(1 - (1 - t * 2.2).clip(0) ** 2, 0, 1)) + .7 * np.sin(s * 9))[..., None]; m = griglia(q, U=np.stack([s * W, -t * H], -1) if uv == 'metri' else np.stack([s, t], -1)); d = M.scrivi(m); d['f'] = f; d['largo'] = float(W); return d
dc = GROTTA[0] - 7; w = P.val(P.wall, dc); M.info['foto'].append(telo(P.at(dc, -w - 3.2, 25), P.at(dc, w + 3.2, 25), (0, -27, 0), 'metri', 'velo', -2.5, 22, 14))
for l in (-1, 1): M.info['foto'].append(telo(P.at(dc + 4, l * (w + 3), 26), P.at(dc + 7, l * (w + 17), 24), (0, -29, 0), 'metri', 'cascata', -2. * l, 12, 14))
for q in ACQUE: d = M.scrivi(q); d['f'] = 'lago'; M.info['foto'].append(d)
SOLE = np.array([.6455, .6157, -.452]); SOLE /= np.linalg.norm(SOLE)
def raggio(p, r0, lungo): # un fascio che scende nella direzione del sole
    a = np.cross(SOLE, (0, 1, 0)); a /= np.linalg.norm(a); b = np.cross(SOLE, a)
    for u in (a, (a + b) * .7071, (a - b) * .7071): p0, p1 = np.asarray(p) - u * r0, np.asarray(p) + u * r0; M.info['foto'].append(telo(p0, p1, -SOLE * lungo, 'uv', 'raggi', 0, 4, 6))
for g_, h, R, L_ in ((-38, 34, 8.5, 62), (-72, 52, 6.5, 72), (4, 56, 7, 78), (-20, 66, 5.5, 88)): a = math.radians(g_); raggio((CENTRO[0] + 70 * math.cos(a), h, CENTRO[1] + 70 * math.sin(a)), R * .85, L_)
for d, l in ((676, -.62), (742, .66), (846, -.2)): raggio(P.at(d, l * (P.val(P.wall, d) + 5) , 28), 5.2, 34)
for d, l in ((404, -.8), (437, .85), (503, .7)): raggio(P.at(d, l * 14, 15), 5., 20)
# acqua: il lago e le due conche della cascata; fuori dalle conche il terreno la copre
M.info['acqua'] = [[395, -3.5, -478, 800, 420], *[[float(c[0]), float(c[1]) - 1.5, float(c[2]), 34, 34] for c in ter.pozze]]
M.info['bagnato'] = [GROTTA[0] + 14, 770]; M.info['cascata'] = float(dc); M.info['chiuso'] = [list(LEGNO1), list(GROTTA)]; M.info['cavo'] = [*CENTRO, 60., 76.]; M.info['legno'] = [[round(LEGNO1[0]), round(LEGNO1[1])], [1078, 1530]]
# il gioco controlla che questo mondo sia stato fatto per il percorso di adesso
M.info['salti'] = SA.firma
M.info['pista'] = [[round(float(v), 2) for v in (P.x[i], P.y[i], P.z[i], P.wall[i])] for i in range(0, P.N, 90)]
# immagini
n = len(V['strati']); M.info['strati'] = V['strati'] + [m for _, m in strati.NUOVI.values()]
for k in sorted(M.file):
    if k.endswith('.webp') and not (k.startswith('strato') and int(k[6:8]) in strati.RIFATTE and os.path.exists(f'{OUT}/{k}') and os.path.exists(f'{OUT}/disegni')): open(f'{OUT}/{k}', 'wb').write(M.file[k])
from multiprocessing import Pool
with Pool(4) as pool: # disegnarle prende qualche secondo l'una
    fresco = lambda i: os.path.exists(f'{OUT}/disegni') and os.path.getmtime(f'{OUT}/disegni') > os.path.getmtime(strati.__file__) and os.path.exists(f'{OUT}/strato{i:02d}.webp')
    for i, b in [(n + i, pool.apply_async(f_)) for i, (f_, _) in enumerate(strati.NUOVI.values()) if not fresco(n + i)] + [(i, pool.apply_async(f_, (l,))) for i, (f_, l) in strati.RIFATTE.items() if not fresco(i)]: open(f'{OUT}/strato{i:02d}.webp', 'wb').write(b.get())
open(f'{OUT}/disegni', 'w').close()
for i in strati.RIFATTE: M.info['strati'][i][3:5] = [[.93, 1.5], [.9, 2.1]][i > 1]
open(f'{OUT}/albero.json', 'w').write(json.dumps(M.info, separators=(',', ':'))); open(f'{OUT}/albero.bin', 'wb').write(bytes(M.bin)); dove(f'fatto: {len(M.bin) / 1e6:.1f} MB, {M.tri} triangoli unici')
