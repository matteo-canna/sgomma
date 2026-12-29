"""Ultimo passaggio per i due mondi di Pianeta Terra: pelli fotografate da forme vere, col rilievo vero, e modelli nuovi per bosco, massi, lampioni e sottobosco.
Prende un mondo gia' costruito (da modelli/albero/mondo.py o modelli/gola.py) e non sposta niente: strade, terreno, pareti e posti degli oggetti restano gli stessi.
    python3 modelli/bosco_blender.py <bosco>                                    una volta: materiali e modelli
    python3 modelli/pelli.py <id> <cartella del mondo> <bosco> <cartella>       poi node scripts/mondo.mjs <id> <cartella>
Serve: numpy scipy scikit-image pillow embreex fast_simplification."""
import io, os, subprocess, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'albero'))
from base import *
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

ID, DA, BOSCO, OUT = sys.argv[1:5]; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(41); ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); CHIUSO = 128
class Mondo_(Mondo):
    def __init__(s, cartella, id): s.file = {n: open(f'{cartella}/{n}', 'rb').read() for n in os.listdir(cartella) if n.endswith('.webp') or n.startswith(id + '.')}; s.v = json.loads(s.file[f'{id}.json']); s.vb = s.file[f'{id}.bin']; s.bin = bytearray(); s.tri = 0; s.info = {k: v for k, v in s.v.items() if k not in ('blocchi', 'tipi', 'piccoli', 'foto', 'strati')} | dict(blocchi=[], tipi=[], piccoli=[], foto=[], strati=[])
M = Mondo_(DA, ID); V = M.v

# ---------------------------------------------------------------- pelli: nome -> immagine, metri per lato, meta' (1: seguita dall'altra meta' della strada; 2: girata, la vena va di traverso), ruvidita', forza del rilievo, luce che attraversa
# La stessa immagine puo' servire a due misure: `corteccia` da vicino e `tronco` sul Grande albero, che e' largo centoquaranta metri.
PELLI = {'albero': dict(terra=('terra', 25, 50, 1, .93, 1.2, 0), terra2=('terra2', 25, 50, 0, .93, 1.2, 0), ramo=('ramo', 25, 50, 1, .88, 1.1, 0), ramo2=('ramo2', 25, 50, 0, .88, 1.1, 0), legno=('legno', 12, 24, 0, .5, 1.3, 0), pietra=('pietra', 14, 14, 0, .55, 1., 0), tappeto=('tappeto', 10, 10, 0, .85, 1., .4), corteccia=('corteccia', 8, 16, 0, .9, 1., 0), tronco=('corteccia', 18, 36, 0, .9, .8, 0), muschio=('muschio', 16 / 3, 16 / 3, 0, .96, 1., .2), prato=('prato', 9, 9, 0, .95, 1., .15), grotta=('grotta', 14, 14, 0, .8, 1., 0), fronda=('fronda', 7, 7, 0, .9, 1., 1), interno=('interno', 9, 18, 0, .62, 1.2, 0), assi=('assi', 6, 12, 0, .66, 1.4, 0), panna=('panna', 6, 12, 0, .6, 1.2, .4), cappello=('cappello', 9, 9, 0, .34, 1.5, .5), amanita=('amanita', 4, 4, 0, .26, 1., .6), monte=('grotta', 95, 70, 0, .9, 1., 0), selva=('fronda', 46, 46, 0, .95, 1., .3), assi_v=('assi', 6, 12, 2, .66, 1.4, 0), corteccia_v=('corteccia', 8, 16, 2, .9, 1., 0), ghiaia=('ghiaia', 1 / .27, 1 / .27, 0, .9, 1.3, 0)),
    'gola': dict(strada=('gola-strada', 25, 50, 1, .88, 1.2, 0), strada2=('gola-strada2', 25, 50, 0, .88, 1.2, 0), tavole=('gola-assi', 14, 12, 1, .72, 1., 0), tavole2=('gola-assi2', 14, 12, 0, .72, 1., 0), roccia=('gola-roccia', 14, 14, 0, .86, .8, 0), erba=('gola-erba', 9, 9, 0, .95, .8, .15), muschio=('gola-muschio', 6, 6, 0, .96, .8, .2), fronda=('fronda', 7, 7, 0, .9, 1., 1), assi=('assi', 6, 12, 0, .66, 1.4, 0), corteccia=('corteccia', 8, 16, 0, .9, 1., 0), panna=('panna', 6, 12, 0, .6, 1.2, .4), cappello=('cappello', 9, 9, 0, .34, 1.5, .5), amanita=('amanita', 4, 4, 0, .26, 1., .6), monte=('gola-roccia', 95, 80, 0, .9, 1., 0), selva=('fronda', 46, 46, 0, .95, 1., .3), assi_v=('assi', 6, 12, 2, .66, 1.4, 0), corteccia_v=('corteccia', 8, 16, 2, .9, 1., 0), ghiaia=('ghiaia', 1 / .27, 1 / .27, 0, .9, 1.3, 0))}[ID]
N_ = {n: i for i, n in enumerate(PELLI)}
# strato di prima -> pelle nuova, quanto resta del colore di prima (1: la media non cambia), fattore sulla mappa stesa
VIA = {'albero': {0: ('terra', .0), 1: ('terra2', .0), 2: ('ramo', .0), 3: ('ramo2', .0), 26: ('legno', .4), 27: ('pietra', .3), 28: ('tappeto', .3), 9: ('corteccia', .55), 10: ('prato', .55), 11: ('muschio', .45), 12: ('grotta', .7), 13: ('fronda', 1), 14: ('fronda', 1), 15: ('fronda', 1), 16: ('fronda', 1), 17: ('fronda', 1), 18: ('assi', 1), 19: ('interno', 1), 20: ('interno', 1), 21: ('assi', 1), 24: ('panna', .7), 25: ('amanita', .6), 29: ('cappello', 1)},
    'gola': {0: ('strada', 0), 1: ('strada2', 0), 2: ('tavole', 0), 3: ('tavole2', 0), 4: ('roccia', 1), 5: ('erba', 0), 6: ('muschio', 0), 7: ('fronda', 1), 8: ('fronda', 1), 9: ('fronda', 1), 10: ('fronda', 1), 11: ('fronda', 1), 12: ('fronda', 1), 13: ('assi', 1), 14: ('assi', 1), 15: ('assi', 1), 16: ('corteccia', .55), 17: ('panna', .7), 18: ('amanita', .6), 19: ('roccia', 1)}}[ID]
luce = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
esa = lambda c: '#' + ''.join(f'{int(round(float(v) * 255)):02x}' for v in np.where(np.clip(c, 0, 1) <= .0031308, np.clip(c, 0, 1) * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055))
grande = lambda a: np.asarray(Image.fromarray(a).crop((7, 7, 1017, 1017)).resize((1024, 1024), Image.LANCZOS))
FOTO, ALTI = {}, {}
for n in dict.fromkeys(v[0] for v in PELLI.values()):
    FOTO[n] = grande(np.asarray(Image.open(f'{BOSCO}/{n}.png').convert('RGB'))).astype(float) / 255; z = np.load(f'{BOSCO}/{n}-alto.npz'); ALTI[n] = (np.asarray(Image.fromarray(z['h'].astype(np.float32) / 65535).crop((7, 7, 1017, 1017)).resize((1024, 1024), Image.BILINEAR)).astype(float), float(z['m'][2]))
if ID == 'gola': # terra un filo piu' calda, come prima
    for n in ('gola-strada', 'gola-strada2'): FOTO[n] = np.clip(FOTO[n] * [1.06, 1., .94], 0, 1)
k = np.clip(1 - np.arange(1024) / 110, 0, 1)[None]; k = k * k * (3 - 2 * k)
for a, b in (('terra', 'terra2'), ('ramo', 'ramo2'), ('gola-strada', 'gola-strada2')): # le due meta' della strada si incontrano al centro senza riga
    if b in FOTO: FOTO[b] = FOTO[a] * k[..., None] + FOTO[b] * (1 - k[..., None]); (ha, ma), (hb, mb) = ALTI[a], ALTI[b]; ALTI[b] = (ha * ma * k + hb * mb * (1 - k), 1.)
MEDIA = {n: luce(a).mean((0, 1)) for n, a in FOTO.items()}; PRIMA = [luce(np.asarray(Image.open(io.BytesIO(M.file[f'strato{i:02d}.webp'])).convert('RGB')) / 255.).mean((0, 1)) for i in range(len(V['strati']))]
print('medie', {n: m.round(3).tolist() for n, m in MEDIA.items()})
def rapporto(vecchio): n, k = VIA[vecchio]; r = PRIMA[vecchio] / MEDIA[PELLI[n][0]]; return r ** k
def rivesti(q, pelle=None):
    """Pelli nuove al posto delle vecchie: cambia numero, tinta e misura della mappa, mai la forma."""
    s = q.S; shut = (s >= 125) & (s < 240); base = np.where(shut, s - CHIUSO, s); S = s.copy(); T = q.T.copy(); U = None if q.U is None else q.U.copy()
    for v in np.unique(base[base >= 0]):
        if v == 252: continue
        m = base == v; n, _ = VIA[int(v)]
        if pelle and pelle.get(n): n = pelle[n]
        T[m] *= rapporto(int(v)); S[m] = N_[n] + CHIUSO * shut[m]
        if U is not None:
            f = np.array(V['strati'][v][:2], float) / np.array(PELLI[n][1:3], float); U[m] = U[m] * f if PELLI[n][3] == 0 else U[m] * [1, f[1]]
    q.S, q.T, q.U = S, T, U; return q
def foglie_vive(q, forza=1.):
    """Le chiome grandi non sono di un colore solo: macchie piu' chiare, piu' rosse, piu' verdi."""
    m = (q.S % CHIUSO) == N_['fronda']; p = q.P[m]
    if len(p): a, b = rumore(p[:, 0] / 5.5, p[:, 1] / 5.5, p[:, 2] / 5.5, 3), rumore(p[:, 0] / 19, p[:, 1] / 15, p[:, 2] / 19, 8); q.T[m] *= np.stack([1 + forza * (.16 * a + .05 * b), 1 + forza * (.22 * a + .20 * b), 1 + forza * .15 * a], -1)
    return q
def vena(q):
    """La vena del legno e della corteccia corre lungo travi, rami e radici: dove il verso non torna, la faccia passa alla stessa pelle girata."""
    if q.U is not None: return q
    s = q.S[q.I[:, 0]]; base = np.where((s >= 125) & (s < 240), s - CHIUSO, s); w = np.flatnonzero(np.isin(base, (N_['assi'], N_['corteccia'])))
    if not len(w): return q
    T = q.P[q.I[w]]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); area = np.linalg.norm(n, axis=1); n /= area[:, None] + 1e-12; c = T.mean(1); _, v = np.unique(np.round(T.reshape(-1, 3), 2), axis=0, return_inverse=True); v = v.ravel().reshape(-1, 3); g = connected_components(coo_matrix((np.ones(len(w) * 2), (np.r_[v[:, 0], v[:, 0]], np.r_[v[:, 1], v[:, 2]])), shape=(v.max() + 1,) * 2))[1][v[:, 0]]
    d, j = cKDTree(c).query(c, k=min(18, len(w))); j = j.reshape(len(w), -1); k = area[j] * (g[j] == g[:, None]); e, V = np.linalg.eigh(np.einsum('ij,ija,ijb->iab', k, n[j], n[j])); asse = np.abs(V[:, :, 0]); chiaro_ = e[:, 1] > .04 * e[:, 2]; a = np.abs(n); dy = (a[:, 1] > a[:, 0]) & (a[:, 1] > a[:, 2]); dx = ~dy & (a[:, 0] > a[:, 2])
    largo = np.where(dy, asse[:, 0], np.where(dx, asse[:, 2], asse[:, 0])); lungo = np.where(dy, asse[:, 2], asse[:, 1]); m = chiaro_ & (largo > lungo); S = s.copy(); S[w[m]] += np.where(base[w[m]] == N_['assi'], N_['assi_v'] - N_['assi'], N_['corteccia_v'] - N_['corteccia'])
    u, i = np.unique(q.I.astype(np.int64) * 512 + S[:, None] + 3, return_inverse=True); old = u // 512; return Pezzo(q.P[old], i.reshape(-1, 3), q.N[old], q.T[old], u % 512 - 3)
resto = lambda d, *via: {k: v for k, v in d.items() if k not in ('c', 'r', 'v', 'p', 'n', 'k', 'i', 'm', 'w', 'u', 'nome', 'cut', *via)}
fatti = []                                                                 # (dove va, scheda, pezzo, nome, taglio): prima si raccoglie tutto, poi si sa quanto forte deve poter essere ogni pelle

# ---------------------------------------------------------------- pezzi unici
def monti(q):
    """Le montagne: roccia dove e' ripido, bosco dove e' piano, creste piu' chiare. Il colore di fondo resta quello."""
    I = q.I; a, b, c = (q.P[I[:, k]] for k in range(3)); f = np.cross(b - a, c - a); ny = np.abs(f[:, 1]) / (np.linalg.norm(f, axis=1) + 1e-9); mid = q.P[I].mean(1); s0 = q.S[I[:, 0]]; T = q.T[I].mean(1)
    if ID == 'gola': T = T * np.stack([PRIMA[v] if v >= 0 else np.ones(3) for v in s0])
    green = T[:, 1] > T[:, 0] * .98; steep = ny < .80 + .10 * rumore(mid[:, 0] / 60, mid[:, 1] / 60, mid[:, 2] / 60, 2); n = np.where(steep & (s0 != 252), N_['monte'], N_['selva']); P, first, inv = np.unique(np.round(q.P, 2), axis=0, return_index=True, return_inverse=True); J = inv.ravel()[I]; N = normali(P, J); up = N[:, 1].mean(); N = N if up > 0 else -N
    # la tinta di ogni punto e' la media delle facce che lo toccano: niente piu' triangoli in vista
    C = np.zeros((len(P), 3)); w = np.zeros(len(P)); [np.add.at(C, J[:, k], T) for k in range(3)]; [np.add.at(w, J[:, k], 1) for k in range(3)]; C /= np.maximum(w, 1)[:, None]; key = J.astype(np.int64) * 64 + n[:, None]; u, i2 = np.unique(key, return_inverse=True); old, S = u // 64, u % 64; t = C[old] * (1 + .16 * onde(P[old][:, 0] / 90, P[old][:, 1] / 60, P[old][:, 2] / 90, 3, 5))[:, None]; t = t / np.where((S == N_['monte'])[:, None], MEDIA[PELLI['monte'][0]], MEDIA['fronda']); return Pezzo(P[old], i2.reshape(-1, 3), N[old], t, S)
for d in V['blocchi']:
    q = M.leggi(d)
    if d['cl'] == 'lontano': q = monti(q)
    else: q = foglie_vive(rivesti(q, {'corteccia': 'tronco'} if ID == 'albero' and 'u' not in d and d['cl'] != 'lontano' else None))
    fatti.append(('blocchi', resto(d), q, None, None))

# ---------------------------------------------------------------- modelli nuovi
Z = np.load(f'{BOSCO}/pezzi.npz'); NOMI = [str(s) for s in Z['strati']]; DI = {'piano': PIANO, 'luce': LUCE, 'brace': BRACE} | {n: N_[n] for n in N_} | {'grotta': N_.get('grotta', N_.get('roccia'))}
def modello(nome, lod=0, k=1., su=0.):
    p, n, t, s, f = (Z[f'{nome}|{lod}|{a}'] for a in 'pntsf'); return Pezzo(p.astype(float) * k + [0, su, 0], f, n, t.astype(float), np.array([DI.get(m, PIANO) for m in NOMI])[s])
def metti(nome, l, *q, **piu): fatti.append(('tipi', dict(albero=False, vento=False, l=l) | piu, somma(list(q)), nome, len(q[0].I) * 3 if len(q) > 1 else None))
arrotonda = lambda a: [round(float(v), 3) for v in a]
gia = {}; [gia.setdefault(d['nome'], d) for d in V['tipi']]
# alberi: quattro forme, due versioni ciascuna; il colore lo porta ogni albero, non il modello
FOGLIE = {'albero': (13, 14, 15, 16, 17), 'gola': (7, 8, 9, 10, 12)}[ID]; per = {}
CHIOMA = lambda v, piu=1.: PRIMA[v] / MEDIA['fronda'] * piu
for d in V['tipi']:
    w = d['nome'].split()
    if w[0] == 'Albero': [per.setdefault((w[1], int(rng.integers(1, 3))), []).append((a, FOGLIE[int(w[2]) - 1])) for a in d['l']]
VICINO, MEZZO = 40, 125
tinte_ = []                                                                # le tinte per albero si finiscono di calcolare quando si sa la forza della pelle
for (forma, v), L in sorted(per.items()):
    n = f'Albero {forma} {v}'; l = []
    for a, s in L: c = CHIOMA(s) * rng.uniform(.84, 1.10) * np.array([1 + rng.normal(0, .03), 1 + rng.normal(0, .09), 1 + rng.normal(0, .05)]); r = arrotonda(a[:6]) + [None]; tinte_.append((r, c)); l.append(r)
    metti(n, l, modello(n, 0), modello(n, 1), albero=True, vicino=VICINO, fino=MEZZO); metti(n + ' lontano', l, modello(n, 2), modello(n, 3), albero=True, da=MEZZO, vicino=215)
def al_posto(vecchio, nuovo, **piu):
    """Lo stesso oggetto, negli stessi posti, col modello nuovo portato alla misura di prima."""
    d = gia[vecchio]; q = M.leggi(d); a, b = modello(nuovo, 0), modello(nuovo, 1); k = 1.
    if piu.pop('misura', False): f = lambda p: np.ptp(p, 0); k = float(np.mean(f(q.P)[[0, 2]] / f(a.P)[[0, 2]])); a, b = (modello(nuovo, j, k) for j in (0, 1)); g = q.P[:, 1].min() - a.P[:, 1].min(); a.P[:, 1] += g; b.P[:, 1] += g
    for e, c in piu.pop('tinte', {}).items(): a.T[a.S == N_[e]] *= c; b.T[b.S == N_[e]] *= c
    metti(vecchio, d['l'], a, b, **piu)
nuovi = {'Lampione', 'Lanterna appesa'}; al_posto('Lampione', 'Lampione', vicino=46); al_posto('Lanterna appesa', 'Lanterna appesa', vicino=46)
if ID == 'albero':
    for j in range(1, 5): al_posto(f'Masso {j}', f'Masso {j}', misura=True, tinte=dict(grotta=(.74, .62, .51), muschio=(1.25, 1.3, 1.2)), vicino=34); nuovi.add(f'Masso {j}')
    for j in range(1, 4): al_posto(f'Fungo di luce {j}', f'Fungo di luce {j}', vicino=46); nuovi.add(f'Fungo di luce {j}')
    for j, s in ((1, 13), (2, 14), (3, 15)): # chiome dei giganti: chiazze di due colori
        a, b = modello(f'Chioma {j}', 0), modello(f'Chioma {j}', 1); nuovi.add(f'Chioma {j}'); c0, c1 = CHIOMA(s), CHIOMA((14, 16, 13)[j - 1])
        for q in (a, b): m = q.S == N_['fronda']; f = liscio(-.15, .35, rumore(q.P[m][:, 0] * 2.6, q.P[m][:, 1] * 2.6, q.P[m][:, 2] * 2.6, j))[:, None]; q.T[m] *= (c0 * (1 - f) + c1 * f) * (1 + .14 * rumore(q.P[m][:, 0] * 9, q.P[m][:, 1] * 9, q.P[m][:, 2] * 9, j + 4))[:, None]
        x, z, r, y0, y1 = ((70, -3, 54, 57.7, 105), (-67.2, -90.9, 52, 48.3, 93.7), (66.1, 134.2, 48, 55.3, 97.8))[j - 1]; h = (y1 - y0) / 1.2 # tre giganti vicino alla partenza avevano solo foglie sparse, senza il pieno dentro
        metti(f'Chioma {j}', gia[f'Chioma {j}']['l'] + [arrotonda((x, y0 + .22 * h, z, j, r * .90, h * .92))], a, b, albero=True, vicino=170)
else:
    L = gia['Funghi luminosi']['l']; nuovi.add('Funghi luminosi')
    for j in range(3): l = [a for i, a in enumerate(L) if i % 3 == j]; metti(f'Fungo di luce {j + 1}', l, modello(f'Fungo di luce {j + 1}', 0), modello(f'Fungo di luce {j + 1}', 1), vicino=46)
for d in V['tipi']:
    if d['nome'].startswith('Albero') or d['nome'] in nuovi: continue
    q = rivesti(M.leggi(d))
    if d['nome'].startswith('Cristallo') and not d.get('cut'): # sfaccettati: ogni faccia prende una luce sua
        I = q.I; n = np.cross(q.P[I[:, 1]] - q.P[I[:, 0]], q.P[I[:, 2]] - q.P[I[:, 0]]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9; k = .34 + .66 * liscio(-.7, .9, n @ [.45, .75, .48]) ; q = Pezzo(q.P[I].reshape(-1, 3), np.arange(len(I) * 3).reshape(-1, 3), np.repeat(n, 3, 0), q.T[I].reshape(-1, 3) * np.repeat(k, 3)[:, None], q.S[I].ravel())
    fatti.append(('tipi', resto(d), q, d['nome'], d.get('cut')))

# ---------------------------------------------------------------- sottobosco: dove c'e' gia' l'erba il posto e' libero di sicuro
from embreex import rtcore_scene as rs_; from embreex.mesh_construction import TriangleMesh
terra = [q for g, d, q, *_ in fatti if g == 'blocchi' and d['cl'] in ('suolo', 'base')]; scena = rs_.EmbreeScene(); TRI_ = np.concatenate([q.P[q.I] for q in terra]).astype(np.float32); TriangleMesh(scena, TRI_)
def sotto(x, y, z, alto=2.): o = np.stack([x, np.asarray(y) + alto, z], -1).astype(np.float32); t = scena.run(o, np.tile(np.float32([0, -1, 0]), (len(o), 1)), query='DISTANCE'); return o[:, 1] - t
PI = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import {{ makeTrack }} from './src/game/track.js'; import {{ trackById }} from './src/game/tracks.js'; const t = makeTrack(trackById('{ID}')); console.log(JSON.stringify({{ x: [...t.x], z: [...t.z], y: [...t.hy], w: [...t.walls] }}))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout); PX, PZ, PY, PW = (np.array(PI[k]) for k in 'xzyw'); PT = cKDTree(np.c_[PX, PZ])
erba = next(d for d in V['piccoli'] if d['nome'] == 'erba'); E = np.array([a[:5] for a in erba['l']], float); E = E[E[:, 4] < 2.45] if ID == 'gola' else E
def stacco(x, z, y): d, i = PT.query(np.c_[x, z], k=40); near = np.abs(PY[i] - np.asarray(y)[:, None]) < 14; return np.where(near, d - PW[i], 99).min(1)
def piano_(x, y, z, r): h = np.stack([sotto(x + r * np.cos(a), y, z + r * np.sin(a)) for a in np.arange(5) * 1.2566], 1); return np.ptp(h, 1), h.min(1)
grossi = np.array([[a[0], a[2], (1.6 if d['nome'].startswith('Albero') else 1.3) * a[4]] for d in V['tipi'] for a in d['l'] if not d['nome'].startswith(('Ninfee', 'Schiuma', 'Chioma', 'Liana', 'Cristallo'))] + [[a[0], a[2], 1.] for d in V['gioco'] if d['p'] in ('Amanita', 'Cespuglio', 'Orsetto', 'Micio', 'Coniglietto', 'Sasso') for a in d['l']]); presi = []
for nome, quanti, r, st, (s0, s1), via in (('Tronco a terra', 46, 3.2, 3.4, (.8, 1.35), 60), ('Ceppo 1', 34, 1.3, 1.6, (.8, 1.5), 60), ('Ceppo 2', 34, 1.3, 1.6, (.8, 1.5), 60), ('Funghetti 1', 60, .8, .9, (.8, 1.7), 40), ('Funghetti 2', 60, .8, .9, (.8, 1.7), 40)):
    quanti = quanti if ID == 'albero' else int(quanti * .8); c = E[rng.permutation(len(E))[:quanti * 60]]; ok = (stacco(c[:, 0], c[:, 2], c[:, 1]) > st + (r if nome[0] == 'T' else r * .5)); g, h = piano_(c[:, 0], c[:, 1], c[:, 2], r * .8); ok &= (g < .28 * r + .15) & (np.abs(h - c[:, 1]) < 1.); l = []
    for (x, y, z, *_), k_, h_ in zip(c, ok, h):
        if not k_ or len(l) >= quanti: continue
        s = rng.uniform(s0, s1)
        if (np.hypot(grossi[:, 0] - x, grossi[:, 1] - z) < grossi[:, 2] + r * s * .8).any() or any(math.hypot(x - a, z - b) < 7 for a, b in presi): continue
        presi.append((x, z)); l.append(arrotonda((x, h_ + .02, z, rng.uniform(0, 6.28), s, s)))
    print(nome, len(l)); metti(nome, l, modello(nome, 0), modello(nome, 1), vicino=30, fino=150)
def minuti(nome, l, *q, **piu): fatti.append(('piccoli', dict(l=l) | piu, somma(list(q)), nome, len(q[0].I) * 3 if len(q) > 1 else None))
for d in V['piccoli']:
    q = M.leggi(d); chiaro = lambda o: (o.T[o.I].mean((0, 1)))
    if d['nome'] == 'erba': a = modello('erba', 0, 1. / 1.12); a.T = np.clip(a.T * chiaro(q) / chiaro(a), 0, 1); minuti('erba', d['l'], a, q, vicino=26)
    elif d['nome'] == 'foglie': a = modello('foglie'); a.T = np.clip(a.T * chiaro(q) / chiaro(a), 0, 1); L = d['l']; minuti('foglie', [L[i] for i in np.sort(rng.permutation(len(L))[:int(len(L) * .62)])], a)
    else: fatti.append(('piccoli', resto(d), q, d['nome'], d.get('cut')))
c = E[rng.permutation(len(E))[:int(len(E) * .42)]]; x, z = c[:, 0] + rng.uniform(-1.1, 1.1, len(c)), c[:, 2] + rng.uniform(-1.1, 1.1, len(c)); y = sotto(x, c[:, 1], z); ok = (np.abs(y - c[:, 1]) < .5) & (stacco(x, z, y) > 1.2); minuti('bosco', [arrotonda((a, b, e, rng.uniform(0, 6.28), rng.uniform(.8, 1.5))) for a, b, e, k_ in zip(x, y, z, ok) if k_], modello('bosco')); print('sottobosco', int(ok.sum()))

# ---------------------------------------------------------------- forza di ogni pelle, scrittura
forza = np.ones(len(PELLI))
for _, _, q, *_ in fatti:
    s = np.where(q.S >= 125, q.S - CHIUSO, q.S); up = q.T.max(1)
    for v in np.unique(s[(s >= 0) & (s < len(PELLI))]): forza[v] = max(forza[v], float(np.percentile(up[s == v], 99.5)))
forza[N_['fronda']] = max(forza[N_['fronda']], max(float(c.max()) for _, c in tinte_)); forza = np.minimum(forza, 9.); print('forza', {n: round(float(f), 2) for n, f in zip(PELLI, forza)})
for r, c in tinte_: r[6] = esa(c / forza[N_['fronda']])
for g, d, q, nome, cut in fatti:
    q = vena(q); s = np.where(q.S >= 125, q.S - CHIUSO, q.S); m = (s >= 0) & (s < len(PELLI)); a_mano = d.get('albero') and any(len(a) > 6 for a in d.get('l', [])[:1]); g_ = np.where(m, forza[np.clip(s, 0, len(PELLI) - 1)], 1.)
    if a_mano: g_ = np.where(s == N_['fronda'], 1., g_)                      # qui la forza sta gia' nella tinta dell'albero
    q.T = np.clip(q.T / g_[:, None], 0, 1)
    if cut: # `scrivi` rinumera i punti ma non le facce: il taglio resta dov'e'
        e = M.scrivi(q, nome, int(cut))
    else: e = M.scrivi(q, nome)
    e.update(d)
    if g == 'blocchi' and 'da' in d: e.update(c0=M.info[g][-1]['c'], r0=M.info[g][-1]['r'])   # la sagoma si scambia col suo riquadro alla stessa distanza esatta
    M.info[g].append(e)
for d in V['foto']: M.info['foto'].append(M.copia(d))

# ---------------------------------------------------------------- immagini: colore, e accanto pendenza e cavita' prese dall'altezza vera
FETTE = {n: i for i, n in enumerate(FOTO)}; usate = {n: next(v for v in PELLI.values() if v[0] == n) for n in FOTO}
for n, i in FETTE.items():
    Image.fromarray((np.clip(FOTO[n], 0, 1) * 255).round().astype(np.uint8)).save(f'{OUT}/strato{i:02d}.webp', quality=64, method=6)
    h, metri = ALTI[n]; h = h.reshape(512, 2, 512, 2).mean((1, 3)) * metri; _, w, l, _, _, b, _ = usate[n]; k = 512 / min(w, l) * b; e = np.pad(h, 1, 'edge'); nx, ny = -(e[1:-1, 2:] - e[1:-1, :-2]) / 2 * k, -(e[2:, 1:-1] - e[:-2, 1:-1]) / 2 * k; q = 1 / np.sqrt(nx ** 2 + ny ** 2 + 1); g = h - gaussian_filter(h, 7); g = g / (np.abs(g).mean() + 1e-6)
    Image.fromarray((np.concatenate([nx * q * .5 + .5, ny * q * .5 + .5, np.clip(.90 + .06 * g, .5, 1)]) * 255).round().astype(np.uint8)).convert('RGB').save(f'{OUT}/rilievo{i:02d}.webp', quality=72, method=6)
M.info['strati'] = [[round(w, 4), round(h, 4), two, rough, b, th, round(float(f), 3), FETTE[n]] for (n, w, h, two, rough, b, th), f in zip(PELLI.values(), forza)]
# `sasso`: quanto è acceso il colore di un sasso (sotto il primo) e quello della terra (sopra il secondo): la ghiaia vicina non si stampa sui sassi
R = lambda *n: [N_[a] for a in n if a in N_]; M.info['ruoli'] = dict(fronda=N_['fronda'], ghiaia=N_['ghiaia'], terra=R('terra', 'terra2', 'strada', 'strada2'), sasso=(.58, .71) if ID == 'albero' else (.67, .735), grana=[{'terra': 2, 'terra2': 2, 'strada': 2, 'strada2': 2, 'tavole': 3, 'tavole2': 3, 'assi': 0, 'assi_v': 0, 'fronda': 0, 'cappello': 0, 'amanita': 0, 'selva': 0, 'monte': 0}.get(n, 1) for n in PELLI], **({'pietra': N_['pietra'], 'legno': N_['legno']} if ID == 'albero' else {}))
for n in M.file:
    if n.startswith('foto'): open(f'{OUT}/{n}', 'wb').write(M.file[n])
open(f'{OUT}/{ID}.json', 'w').write(json.dumps(M.info, separators=(',', ':'))); open(f'{OUT}/{ID}.bin', 'wb').write(bytes(M.bin)); print('fatto', round(len(M.bin) / 1e6, 1), 'MB', len(M.info['blocchi']), 'blocchi', len(M.info['tipi']), 'tipi')
