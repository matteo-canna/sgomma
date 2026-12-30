"""La gola: canyon, fiume, cascate, ponti e bosco attorno alla pista di src/game/tracks.js.
Uso: python3 modelli/gola.py <cartella>   poi   node scripts/mondo.mjs gola <cartella>
Serve: pip install numpy scipy scikit-image pillow. Non serve Blender: la roccia nasce da una densita' in tre dimensioni (cosi' ci sono
gallerie, archi e cenge), il resto da pezzi semplici. Alberi, lampioni, tribune e materiali di base vengono dal mondo del Grande albero.
Quote e punti si leggono dalla pista: se cambia la strada si rilancia e il canyon la segue. `M` = metri dal via."""
import glob, gzip, json, os, struct, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
for f in glob.glob(f'{OUT}/*'):
    if os.path.basename(f).startswith(('gola.', 'strato', 'foto')): os.remove(f)
rng = np.random.default_rng(7)

# ---------------------------------------------------------------- pista
T = json.loads(subprocess.run(['node', '--input-type=module', '-e', """
import { makeTrack } from './src/game/track.js'; import { trackById } from './src/game/tracks.js'; const t = makeTrack(trackById('gola'));
console.log(JSON.stringify({ L: t.length, x: [...t.x], z: [...t.z], y: [...t.hy], tx: [...t.tx], tz: [...t.tz], tilt: [...t.tilt], w: [...t.walls], h: [...t.halves] }))"""], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
L = T['L']; TX, TZ, TY, HX, HZ, TILT, WALL, HALF = [np.array(T[k]) for k in ('x', 'z', 'y', 'tx', 'tz', 'tilt', 'w', 'h')]; N = len(TX); STEP = L / N
def at(d, lat=0.0):
    """Punto della strada: d metri dal via, lat metri a destra."""
    u = (np.asarray(d, float) / STEP) % N; i = np.floor(u).astype(int) % N; j = (i + 1) % N; f = u - np.floor(u); m = lambda a: a[i] + (a[j] - a[i]) * f
    hx, hz = m(HX), m(HZ); w = m(WALL) + 1
    return np.stack([m(TX) - hz * lat, m(TY) + m(TILT) * np.clip(lat, -w, w), m(TZ) + hx * lat], -1)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import salti
SA = salti.Salti('gola'); CU = SA.cuts[0]; GUADI = [l for l in SA.leaps if l['acqua']]   # salti e scorciatoia, come li sa il gioco
def wide(d, a): u = (np.asarray(d, float) / STEP) % N; i = np.floor(u).astype(int) % N; j = (i + 1) % N; return a[i] + (a[j] - a[i]) * (u - np.floor(u))
# tratti (metri dal via): dove la strada sta in aria, dove passa nella roccia, dove passa dietro la cascata
HANG = (470, 700)      # ponte sospeso
HIGH = (2375, 2785)    # viadotto di tronchi, il punto piu' alto
LOW = (1352, 1424)     # passerella sul lago
BRIDGES = [HANG, HIGH, LOW]
TUNNEL = (3424, 3530)  # galleria sotto l'arco di roccia
GALLERY = (1800, 1882) # dietro la cascata
M = np.arange(N) * STEP; inside = lambda r, more=0: (M > r[0] - more) & (M < r[1] + more)
AIR = inside(HANG) | inside(HIGH) | inside(LOW); CAVE = inside(TUNNEL) | inside(GALLERY)
# la scorciatoia: un ponticello di tronchi, in aria quasi tutto. Per chi cerca spazio libero e' una strada come le altre: i suoi punti si aggiungono in coda
_m = np.arange(6, CU.len - 5, 1.0); _q = CU.at(_m); _h = CU.verso(_m); BR = np.arange(N, N + len(_m))
TX, TZ, TY = (np.r_[a, _q[:, k]] for a, k in ((TX, 0), (TZ, 2), (TY, 1))); HX, HZ = np.r_[HX, np.sin(_h)], np.r_[HZ, np.cos(_h)]; TILT = np.r_[TILT, 0 * _m]; WALL = np.r_[WALL, 0 * _m + CU.half + 0.8]; HALF = np.r_[HALF, 0 * _m + CU.half]
AIR = np.r_[AIR, _m > -1]; CAVE = np.r_[CAVE, _m < -1]; M = np.r_[M, 0 * _m - 1e4]
WATER = -10.0   # la laguna sul fondo del canyon

# pezzi scolpiti e materiali fatti con Blender (modelli/gola_blender.py): se la cartella non c'e' si rifanno
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); BL = os.environ.get('PEZZI', OUT.rstrip('/') + '_blender')
PIANTA = os.environ.get('PIANTA')   # solo la pianta del canyon, per il mappamondo: vedi modelli/gola_pianeta.py
if not PIANTA and (not os.path.exists(f'{BL}/pezzi.npz') or not os.path.exists(f'{BL}/muschio.png')): subprocess.run([sys.executable, f'{ROOT}/modelli/gola_blender.py', BL], check=True)
SCULPT = {}
if not PIANTA:
  with np.load(f'{BL}/pezzi.npz') as z_:
      for k_ in z_.files: n_, l_, a_ = k_.split('|'); SCULPT.setdefault(n_, [{}, {}])[int(l_)][a_] = z_[k_]
sculpted = {}
def stand(name, x, y, z, yaw, s, sy=None): sculpted.setdefault(name, []).append([round(float(v), 3) for v in (x, y, z, yaw, s, sy or s)])

# ---------------------------------------------------------------- rumore
def noise(shape, cell, seed):
    r = np.random.default_rng(seed); g = r.random([int(np.ceil(s / c)) + 4 for s, c in zip(shape, cell)]).astype(np.float32)
    co = np.meshgrid(*[np.arange(s, dtype=np.float32) / c + 1 for s, c in zip(shape, cell)], indexing='ij')
    return (ndi.map_coordinates(g, co, order=2, mode='reflect') - 0.5) * 2
ease = lambda v: (lambda t: t * t * (3 - 2 * t))(np.clip(v, 0, 1))

# ---------------------------------------------------------------- quota naturale del terreno, su una griglia di 2 metri
X0, X1, Z0, Z1, G = -230, 850, -570, 530, 2.0
gx, gz = np.arange(X0, X1 + 1, G), np.arange(Z0, Z1 + 1, G); XX, ZZ = np.meshgrid(gx, gz, indexing='ij'); S2 = XX.shape
tree_all = cKDTree(np.c_[TX, TZ]); D, I = tree_all.query(np.c_[XX.ravel(), ZZ.ravel()]); D = D.reshape(S2); I = I.reshape(S2)
gr = ~AIR; dg, ig = cKDTree(np.c_[TX[gr], TZ[gr]]).query(np.c_[XX.ravel(), ZZ.ravel()], k=48); wg = 1 / (dg + 14) ** 2.4; base = ((TY[gr][ig] * wg).sum(1) / wg.sum(1)).reshape(S2)
n1, n2, n3 = noise(S2, (70, 70), 1), noise(S2, (28, 28), 2), noise(S2, (11, 11), 3); edge = np.maximum(0, D - WALL[I])
near = edge < 58; near = ndi.distance_transform_edt(~near) * G; filled = ndi.binary_fill_holes(near <= 0); inner = ndi.distance_transform_edt(ndi.binary_erosion(filled, iterations=29, border_value=0) == 0) * G  # dentro ai giri della pista
out = ease((inner - 4) / 34); rim = np.clip(58 + 20 * n1 + 8 * n2, 30, 84)                       # fuori: l'altopiano, con le pareti del canyon; dentro: colline basse, cosi' si vedono le altre strade
nat = base + (np.maximum(rim, base + 14) - base) * out * ease((edge - 6 - 6 * n2) / 40) + (1 - out) * (3 + 9 * n1 + 3 * n2) * ease((edge - 6) / 18)
def spot(cx, cz, rx, rz, soft=0.35): return ease((1 - np.hypot((XX - cx) / rx, (ZZ - cz) / rz)) / soft)
def carve(points, half, bottom, bank=1.5):
    """Scava il letto di un fiume lungo una linea."""
    global nat; p = np.array(points, float); q = np.concatenate([np.linspace(a, b, 40, endpoint=False) for a, b in zip(p[:-1], p[1:])] + [p[-1:]]); q = ndi.gaussian_filter1d(q, 9, axis=0, mode='nearest')
    d = cKDTree(q).query(np.c_[XX.ravel(), ZZ.ravel()])[0].reshape(S2); nat = np.minimum(nat, bottom + np.maximum(0, d - half - 4 * n2) * bank)
# un gradone ogni otto metri e mezzo: le pareti del canyon scendono a cenge
def terraces(h, s=13.0, sharp=5.5): q = (h + 3 * n1) / s; k = np.floor(q); f = q - k; return (k + ease((f - 0.5) * sharp / 2 + 0.5)) * s - 3 * n1
nat = nat + (terraces(nat) - nat) * ease((edge - 5) / 12) * (0.35 + 0.6 * out) + n3 * 0.5 * ease((edge - 4) / 10)
# la laguna: dove la strada corre in basso, tutto attorno e' acqua; restano isolotti e, ai lati, le pareti
low = ease((13 - base) / 7); bay = 1 - out * ease((edge - 30 - 16 * n1) / 12); isle = ease((n1 + 0.7 * n2 - 0.42) / 0.2) * ease((edge - 14) / 8); sea = low * bay * (1 - isle) * ease((edge - 5) / 8)
nat = nat * (1 - sea) + np.minimum(nat, -16 + 1.5 * n2) * sea
# pilastri di roccia accanto alla strada: stringono la vista e fanno sentire l'altezza
under = np.isin(I, np.where(AIR)[0]); lowest = base; pillars = []
for d in np.arange(130, L - 90, 31.0):
    for s in rng.permutation([-1, 1]):
        w = float(wide(d, WALL)); q = at(d, s * (w + rng.uniform(12, 17))); g = np.hypot(TX - q[0], TZ - q[2]) - WALL
        if g.min() < 11 or (AIR & (g < 24)).any() or any(np.hypot(q[0] - a[0], q[2] - a[1]) < 74 for a in pillars): continue
        pillars.append((q[0], q[2], q[1] + rng.uniform(17, 33), rng.uniform(8.5, 12.5))); break
# il cuore soltanto: attorno ci va il pilastro scolpito
for x, z, y, rr in pillars: k = ease((rr - 2.6 - np.hypot(XX - x, ZZ - z) - 0.8 * n3) / 2.4 + 0.5); nat = nat * (1 - k) + np.maximum(nat, y + 1.5 * n3) * k
print('pilastri', len(pillars), flush=True)
butte = spot(528, 188, 88, 74, 0.3); nat = nat * (1 - butte) + np.maximum(nat, 36 + 3 * n2) * butte  # il torrione da cui cade la cascata grande
GA, GB = at(GALLERY[0]), at(GALLERY[1]); lip = ease((XX - GA[0] + 6) / 8) * ease((GB[0] + 6 - XX) / 8) * ease((ZZ - GA[2] + 28) / 5) * ease((GA[2] + 60 - ZZ) / 10); lip = np.minimum(1, lip * 1.6) # la tettoia di roccia sopra la strada
RIVER = [(600, 44), (520, 50), (440, 54), (360, 58), (290, 62), (230, 66), (175, 62), (120, 62), (84, 74)]
carve(RIVER, 13, -16); carve([((GA[0] + GB[0]) / 2, 48), ((GA[0] + GB[0]) / 2, 70)], 22, -17, 2.2); lake = spot(80, 74, 34, 74, 0.5); nat = nat * (1 - lake) + np.minimum(nat, -16) * lake; nat = np.where(lip > 0, np.maximum(nat, lip * (34 + 2 * n2)), nat)
stream = [(530, 235), (520, 190), (528, 150), ((GA[0] + GB[0]) / 2, 112)]; carve(stream, 6, 31.5, 1.1)                    # il torrente in cima
# acqua a filo della strada, da tutte e due le parti dove c'e' posto: canali larghi da 5 a 26 metri
rocky = np.any([np.hypot(XX - x, ZZ - z) < rr + 1 for x, z, _, rr in pillars], axis=0) # i pilastri restano, in mezzo all'acqua
LV = np.full(S2, -1e3); DITCH = []; NEAR = 2.3; ds = np.arange(76, L - 74, 4.0)
for sd in (-1, 1):
    wide_ = np.zeros(len(ds))
    for k, d in enumerate(ds):
        i = int(d / STEP) % N
        if (AIR | CAVE)[[(i + e) % N for e in range(-12, 13)]].any(): continue
        for w in (26, 20, 15, 11, 8):
            q = at(d, sd * (WALL[i] + np.array([NEAR + w / 2, NEAR + w, NEAR + w + 5]))); e = tree_all.query(q[:, [0, 2]]); e = e[0] - WALL[e[1]]
            if (e > np.array([NEAR + w / 2, NEAR + w, NEAR + w + 5]) - 1).all(): wide_[k] = w; break
    wide_ = np.where(((ds / 260 + (sd > 0) * 0.5) % 1) < 0.80, wide_, 0)   # ogni tanto una pausa, con gli alberi fin sulla strada
    wide_ = ndi.minimum_filter1d(wide_, 3); cut = np.r_[0, np.where(np.diff((wide_ > 0).astype(int)))[0] + 1, len(ds)]
    for a, b in zip(cut[:-1], cut[1:]):
        if wide_[a] > 0 and b - a > 8: w = np.minimum(ndi.gaussian_filter1d(wide_[a:b], 3), ndi.maximum_filter1d(wide_[a:b], 3)); end = np.minimum(np.arange(b - a), np.arange(b - a)[::-1]); DITCH.append((ds[a:b], sd, w * np.minimum(1, 0.45 + end / 7)))
for d_, sd, w_ in DITCH:
    k = np.where(inside((d_[0], d_[-1])))[0]; d, j = cKDTree(np.c_[TX[k], TZ[k]]).query(np.c_[XX.ravel(), ZZ.ravel()], distance_upper_bound=70); m = np.isfinite(d) & (j > 0) & (j < len(k) - 1); j = k[j[m]]; lat = ((XX.ravel()[m] - TX[j]) * -HZ[j] + (ZZ.ravel()[m] - TZ[j]) * HX[j]) * sd - WALL[j]; w = np.interp(M[j], d_, w_); y = TY[j] + TILT[j] * sd * WALL[j]; f = nat.ravel().copy(); v = f[m]; dry_ = rocky.ravel()[m]; bed = ~dry_ & (lat > NEAR - 0.6) & (lat < NEAR + w); bank = (lat >= NEAR + w) & (lat < NEAR + w + 5); v[bed] = np.minimum(v, y - 3.4)[bed]; v[bed] = np.maximum(v, y - 6)[bed]; v[bank] = np.maximum(v, y - 0.4)[bank]; f[m] = v; nat = f.reshape(S2); g2 = LV.ravel().copy(); w2 = g2[m]; w2[bed] = np.maximum(w2, y - 1.15)[bed]; g2[m] = w2; LV = g2.reshape(S2)
print('acqua lungo la strada, metri', round(sum(a[-1] - a[0] for a, _, _ in DITCH)), 'tratti', len(DITCH), flush=True)
def by_water(d, sd): return any(s_ == sd and a[0] + 4 < d < a[-1] - 4 for a, s_, _ in DITCH)
# laghetti sui piani alti, a filo della strada: [x, z, raggio, quota]
pools = []; cx = rng.uniform(X0 + 40, X1 - 40, 6000); cz = rng.uniform(Z0 + 40, Z1 - 40, 6000); cd, ci = tree_all.query(np.c_[cx, cz]); cr = rng.uniform(12, 25, 6000)
for x, z, d, i, rr in zip(cx, cz, cd - WALL[ci], ci, cr):
    y = TY[i] - abs(TILT[i]) * WALL[i] - 1.4
    if not rr + 6 < d < rr + 13 or AIR[i] or CAVE[i] or TY[i] < -2 or (abs(x) < 85 and abs(z - at(0)[2]) < 95) or np.hypot(x - 540, z - 120) < 90 or any(np.hypot(x - a, z - b) < 30 + rr + c for a, b, c, _ in pools): continue
    if LV[np.hypot(XX - x, ZZ - z) < rr + 5].max() > -900: continue
    j = np.where(np.hypot(TX - x, TZ - z) < rr + WALL + 24)[0]
    if (TY[j] < y - 7).any() or np.ptp(TY[j]) > 9: continue
    q = np.hypot(XX - x, ZZ - z) + 1.2 * n2; nat = np.where(q < rr, np.minimum(nat, y - 4 * ease((rr - q) / 5)), np.maximum(nat, y + 0.9 - np.maximum(0, q - rr - 5) * 1.3)); LV = np.where(q < rr + 1, y, LV); pools.append((x, z, rr, y))
print('laghetti', len(pools), flush=True)
def dry(x, z, y): return y > ndi.map_coordinates(LV, [np.atleast_1d((x - X0) / G), np.atleast_1d((z - Z0) / G)], order=0, mode='nearest') + 0.3
# vincoli della strada: sotto l'asfalto il terreno sta appena piu' basso, di lato sale e scende al massimo cosi' ripido
hi, lo = np.full(S2, 1e3), np.full(S2, -1e3)
for a in range(0, N, 40):
    idx = np.arange(a, a + 41) % N; sel = idx[gr[idx]]; cx, cz = TX[idx].mean(), TZ[idx].mean(); m = (abs(XX - cx) < 120) & (abs(ZZ - cz) < 120); px, pz = XX[m], ZZ[m]
    if len(sel):
        d, k = cKDTree(np.c_[TX[sel], TZ[sel]]).query(np.c_[px, pz]); i = sel[k]; lat = (px - TX[i]) * -HZ[i] + (pz - TZ[i]) * HX[i]; w = WALL[i] + 2.2; y = TY[i] + TILT[i] * np.clip(lat, -w, w) - 0.55; aside = np.maximum(0, d - w)
        # nelle gallerie la roccia sopra resta: la si scava dopo, in tre dimensioni
        up = y + aside * 3.4; cave = CAVE[i]; up[cave] = 1e3; dn = y - aside * 2.1; hi[m] = np.minimum(hi[m], up); lo[m] = np.maximum(lo[m], dn)
    fly = idx[AIR[idx]]
    if len(fly): # sotto ai ponti c'e' il vuoto
        d, k = cKDTree(np.c_[TX[fly], TZ[fly]]).query(np.c_[px, pz]); i = fly[k]; end = np.min([np.minimum(abs(M[i] - r[0]), abs(M[i] - r[1])) for r in BRIDGES], 0); deep = 3 if inside(LOW)[fly[0]] else 11; hi[m] = np.minimum(hi[m], TY[i] - np.minimum(deep, 1.4 + end * 0.9) + np.maximum(0, d - WALL[i] - 5) * 2.4)
m = (abs(XX - TX[BR].mean()) < 190) & (abs(ZZ - TZ[BR].mean()) < 190); d, k = cKDTree(np.c_[TX[BR], TZ[BR]]).query(np.c_[XX[m], ZZ[m]]); end = CU.len - _m[k]; hi[m] = np.minimum(hi[m], TY[BR[k]] - np.minimum(9, 0.9 + np.maximum(0, end - 4) * 0.5) + np.maximum(0, d - CU.half - 3) * 2.4)   # sotto il ponticello c'e' il vuoto, all'uscita la riva
for l in GUADI: # il ruscello che attraversa la strada
    c = l['d'] + sum(l['pit']) / 2; g = (l['pit'][1] - l['pit'][0]) / 2; k = np.arange(int((c - 40) / STEP), int((c + 40) / STEP)); q, j = cKDTree(np.c_[TX[k], TZ[k]]).query(np.c_[XX.ravel(), ZZ.ravel()], distance_upper_bound=60); ok = np.isfinite(q); i = k[np.minimum(j, len(k) - 1)]; s = (M[i] + (XX.ravel() - TX[i]) * HX[i] + (ZZ.ravel() - TZ[i]) * HZ[i] - c); bed = (ok & (abs(s) < g + 1.5) & (q > WALL[i] + 1.2) & (q < WALL[i] + 17)).reshape(S2); hi[bed] = np.minimum(hi[bed], TY[int(c / STEP)] - 2.2); lo[bed] = -1e3
arena = (abs(XX) < 52) & (ZZ > at(0)[2] - 66) & (ZZ < at(0)[2] + 58); soft = ndi.gaussian_filter(arena.astype(float), 2); nat = nat * (1 - soft) + -0.6 * soft                       # spianata delle tribune
top = np.minimum(np.maximum(nat, lo), hi); top = np.where(arena & (edge > 1), np.minimum(top, -0.6), top)
def ground(x, z):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); r = ndi.map_coordinates(top, [np.atleast_1d((x - X0) / G), np.atleast_1d((z - Z0) / G)], order=1, mode='nearest'); return r if x.ndim else float(r[0])

# torrenti giu' dalle pareti: da dove, verso dove (come le strade), larghi quanto. I primi quattro scelti a mano, gli altri dove una parete alta scende dritta nell'acqua
CLIFFS = [(668, 46, -np.pi / 2, 24), (120, 372, np.pi, 13), (-62, -95, np.pi / 2, 13), (-72, 178, np.pi / 2, 12)]
def path(x, z, face, span=85): t = np.arange(0, span, 2.0); px, pz = x + np.sin(face) * t, z + np.cos(face) * t; return ground(px, pz), ndi.map_coordinates(edge, [(px - X0) / G, (pz - Z0) / G], order=1, mode='nearest')
tries = []
def level(px, pz): return np.maximum(WATER, ndi.map_coordinates(LV, [np.clip((np.atleast_1d(px) - X0) / G, 0, S2[0] - 1), np.clip((np.atleast_1d(pz) - Z0) / G, 0, S2[1] - 1)], order=0))   # quota dell'acqua, qualunque sia
for x, z in np.c_[rng.uniform(X0 + 20, X1 - 20, 5000), rng.uniform(Z0 + 20, Z1 - 20, 5000)]:
    if ground(x, z) < 14 or tree_all.query([x, z])[0] > 110: continue
    for face in np.arange(0, 6.28, np.pi / 6):
        h, e = path(x, z, face); t = np.arange(0, 85, 2.0); lv = level(x + np.sin(face) * t, z + np.cos(face) * t); k = np.where(h < lv - 1)[0]
        if len(k) and k[0] < 40 and e[:k[0] + 1].min() > 8 and e[k[0]] < 45 and h[0] - lv[k[0]] > 14 and (np.diff(h[:k[0]]) < 2.5).all(): tries.append(((h[0] - lv[k[0]]) / (k[0] + 9), x, z, face))
for q, x, z, face in sorted(tries, reverse=True):
    end = lambda c: (c[0] + 25 * np.sin(c[2]), c[1] + 25 * np.cos(c[2]))
    if len(CLIFFS) < 38 and all(np.hypot(end((x, z, face))[0] - end(c)[0], end((x, z, face))[1] - end(c)[1]) > 44 for c in CLIFFS): CLIFFS.append((x, z, face, rng.uniform(9, 20)))
SPILL = [] # e dai laghetti, dove trabocca
for x, z, rr, y in pools:
    best = None
    for face in np.arange(0, 6.28, np.pi / 12):
        px, pz = x + np.sin(face) * (rr - 1), z + np.cos(face) * (rr - 1); h, e = path(px, pz, face, 60); k = np.where(h < y - 9)[0]
        if len(k) and e[:k[0] + 2].min() > 7: best = min(best or (99,), (k[0], px, pz, face))
    if best: SPILL.append((*best[1:], 9.0))
CLIFFS += SPILL; print('torrenti dalle pareti', len(CLIFFS), 'di cui dai laghetti', len(SPILL), flush=True)

if PIANTA: np.savez_compressed(PIANTA, quote=top.astype('f4'), acqua=LV.astype('f4'), angolo=[X0, Z0, G], laguna=WATER, cascate=np.array(CLIFFS, float), pilastri=np.array(pillars, float), laghetti=np.array(pools, float)); sys.exit()
if os.environ.get('MAPPA'): # pianta di controllo
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as pl; fig = pl.figure(figsize=(14, 13)); ax = fig.add_axes([0.04, 0.04, 0.95, 0.95]); gyy, gxx = np.gradient(top.T, G); ax.imshow(top.T, origin='lower', extent=[X0, X1, Z0, Z1], cmap='gist_earth', vmin=-40, vmax=90); ax.imshow(np.clip(0.5 + 0.35 * (gxx + gyy), 0, 1), origin='lower', extent=[X0, X1, Z0, Z1], cmap='gray', alpha=0.45); ax.plot(TX, TZ, 'r', lw=1)
    for k in range(0, N, 100): ax.text(TX[k], TZ[k], str(k), fontsize=8, color='w')
    ax.contour(XX.T[0], ZZ.T[:, 0], top.T, [WATER], colors='c'); ax.imshow(np.where((top < WATER) | (LV > top), 1.0, np.nan).T, origin='lower', extent=[X0, X1, Z0, Z1], cmap='cool', vmin=0, vmax=2, alpha=0.6); [ax.plot([c[0], c[0] + 60 * np.sin(c[2])], [c[1], c[1] + 60 * np.cos(c[2])], 'w', lw=3) for c in CLIFFS]; ax.invert_xaxis(); ax.set_xticks(range(-200, 850, 50)); ax.set_yticks(range(-550, 550, 50)); ax.grid(alpha=0.25); fig.savefig(os.environ['MAPPA'], dpi=62); sys.exit()

# ---------------------------------------------------------------- roccia: densita' su cubetti
V = 3.6; vx, vy, vz = np.arange(X0 + 6, X1 - 6, V), np.arange(-22, 96, V * 0.75), np.arange(Z0 + 6, Z1 - 6, V); VY = V * 0.75; S3 = (len(vx), len(vy), len(vz)); print('cubetti', S3, flush=True)
calm = ease((ndi.map_coordinates(edge, np.meshgrid((vx - X0) / G, (vz - Z0) / G, indexing='ij'), order=1) - 5) / 12); AX, AZ = np.meshgrid(vx, vz, indexing='ij'); calm = calm * (1 - 0.9 * ndi.map_coordinates(ndi.gaussian_filter(ndi.binary_dilation(LV > -900, iterations=5).astype(float), 1.5), [(AX - X0) / G, (AZ - Z0) / G], order=1)); solid = np.empty(S3, np.float32)
for x, z, face, w in CLIFFS: # li' la roccia resta liscia, altrimenti buca l'acqua
    s0 = (AX - x) * np.sin(face) + (AZ - z) * np.cos(face); q = abs((AX - x) * np.cos(face) - (AZ - z) * np.sin(face)); calm = calm * np.where((s0 > -10) & (s0 < 100), 0.12 + 0.88 * ease((q - w / 2 - 1) / 8), 1)
wa, wb = noise(S3, (9, 3.2, 9), 5), noise(S3, (9, 3.2, 9), 6)                                    # la roccia sporge e rientra a strati
for j, y in enumerate(vy): solid[:, j] = np.clip(ground(AX + wa[:, j] * 7 * calm, AZ + wb[:, j] * 7 * calm) - y, -9, 9)
def bore(r, left, right, tall, more=3):
    """Toglie la roccia attorno alla strada, con la volta ad arco. left/right: metri liberi oltre la barriera."""
    global solid; i = np.where(inside(r, more))[0]; ax, az = AX.ravel(), AZ.ravel(); d, k = cKDTree(np.c_[TX[i], TZ[i]]).query(np.c_[ax, az], distance_upper_bound=70); ok = np.isfinite(d) & (k > 0) & (k < len(i) - 1); s = i[np.minimum(k, len(i) - 1)]; lat = (ax - TX[s]) * -HZ[s] + (az - TZ[s]) * HX[s]
    a, b = -WALL[s] - left, WALL[s] + right; c, h = (a + b) / 2, (b - a) / 2
    for j, y in enumerate(vy):
        e = np.clip((lat - c) / h, -1.3, 1.3); ceil = TY[s] + tall * np.sqrt(np.maximum(0.12, 1 - 0.75 * np.minimum(1, abs(e)) ** 2.6)) + wa[:, j].ravel() * 1.1; free = np.minimum(np.minimum(h - abs(lat - c) + wb[:, j].ravel(), ceil - y), y - (TY[s] - 0.7)); free[~ok] = -9
        solid[:, j] = np.minimum(solid[:, j], np.clip(-free, -9, 9).reshape(len(vx), len(vz)))
bore(TUNNEL, 2.4, 2.4, 14.5, 14); bore(GALLERY, 30, 2.2, 16, 14)
# l'altra strada passa sopra la galleria: li' la roccia deve arrivare fin sotto l'asfalto (l'arco)
v, f, _, _ = marching_cubes(np.pad(solid, ((0, 0), (1, 0), (0, 0)), constant_values=9).transpose(0, 2, 1), 0); P = np.c_[v[:, 0] * V + vx[0], (v[:, 2] - 1) * VY + vy[0], v[:, 1] * V + vz[0]]
F = f.astype(np.int64); F = F[P[F][:, :, 1].max(1) > WATER - 2.6]
from gola_blender import polish
used, F = np.unique(F, return_inverse=True); P = P[used]; F = F.reshape(-1, 3); near_ = ndi.map_coordinates(edge, [(P[:, 0] - X0) / G, (P[:, 2] - Z0) / G], order=1, mode='nearest'); P, F = polish(P, F, 0.62, 1 - ease((near_ - 1.5) / 4))
a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; nrm = np.cross(b - a, c - a); area = np.linalg.norm(nrm, axis=1)
mid = (a + b + c) / 3; q = np.round([(mid[:, 0] - vx[0]) / V, (mid[:, 1] - vy[0]) / VY, (mid[:, 2] - vz[0]) / V]).astype(int); q = [np.clip(o, 1, s - 2) for o, s in zip(q, S3)]
gy = solid[q[0], q[1] + 1, q[2]] - solid[q[0], q[1] - 1, q[2]]; gx3 = solid[q[0] + 1, q[1], q[2]] - solid[q[0] - 1, q[1], q[2]]; gz3 = solid[q[0], q[1], q[2] + 1] - solid[q[0], q[1], q[2] - 1]
if ((nrm[:, 0] * gx3 + nrm[:, 1] * gy + nrm[:, 2] * gz3) > 0).mean() > 0.5: F = F[:, ::-1]; nrm = -nrm
keep = (area > 1e-4) & (mid[:, 1] > WATER - 2.6); F, nrm, area, mid = F[keep], nrm[keep], area[keep], mid[keep]; un = nrm / area[:, None]; print('roccia', len(P), len(F), flush=True)

# ---------------------------------------------------------------- luce che manca negli angoli: quanta roccia c'e' attorno
full = (solid > 0).astype(np.float32); deck = np.zeros(S3, np.float32)
for r in BRIDGES:
    for lat in np.linspace(-1, 1, 15):
        d = np.arange(r[0], r[1], 2.0); p = at(d, lat * wide(d, WALL)); i = [np.clip(np.round(o).astype(int), 0, s - 1) for o, s in zip(((p[:, 0] - vx[0]) / V, (p[:, 1] - 1 - vy[0]) / VY, (p[:, 2] - vz[0]) / V), S3)]; deck[i[0], i[1], i[2]] = 1
occ1, occ2 = ndi.gaussian_filter(np.maximum(full, deck), 1.6), ndi.gaussian_filter(np.maximum(full, deck), 4.5)
def shade(p, n):
    q = p + n * 4; s = lambda o, p: ndi.map_coordinates(o, [(p[:, 0] - vx[0]) / V, (p[:, 1] - vy[0]) / VY, (p[:, 2] - vz[0]) / V], order=1, mode='nearest')
    return np.clip(1.22 - 0.75 * s(occ1, q) - 0.85 * s(occ2, p + n * 11), 0.34, 1.0)

# ---------------------------------------------------------------- raccolta dei pezzi
# strati (materiali con immagine): 3-4 strada, 5-6 assi dei ponti, poi quelli semplici
LAY = {n: i + 3 for i, n in enumerate(['strada', 'strada2', 'assi', 'assi2', 'roccia', 'erba', 'muschio', 'arancio', 'ambra', 'rosso', 'giallo', 'oliva', 'verde', 'legno', 'legnoscuro', 'legnochiaro', 'corteccia', 'panna', 'amanita', 'roccia2', 'ghiaia'])}
OLD = {12: 'corteccia', 13: 'erba', 14: 'muschio', 15: 'roccia2', 16: 'arancio', 17: 'ambra', 18: 'rosso', 19: 'giallo', 20: 'oliva', 21: 'legno', 22: 'legnoscuro', 23: 'legnochiaro', 24: 'legnochiaro', 25: 'legnoscuro', 26: 'legno', 27: 'panna', 28: 'amanita'}
OLDLAY = np.array([0, 1, 2] + [LAY[OLD.get(i, 'legno')] for i in range(3, 29)] + [0] * 226 + [255])
def lin(c): c = np.asarray(c, float); return c
def hexa(s): return np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])
class Pile:
    def __init__(s): s.p, s.n, s.c, s.l, s.u, s.f, s.k = [], [], [], [], [], [], 0
    def add(s, p, n, c, l, f, u=None):
        m = len(p); s.p.append(np.asarray(p, float)); s.n.append(np.asarray(n, float)); s.c.append(np.broadcast_to(np.asarray(c, float), (m, 3))); s.l.append(np.broadcast_to(np.asarray(l, int), (m,))); s.u.append(np.zeros((m, 2)) if u is None else np.asarray(u, float)); s.f.append(np.asarray(f, int).reshape(-1, 3) + s.k); s.k += m
    def flat(s, p, f, c, l, shaded=True):
        """Facce con lo spigolo vivo: ogni triangolo ha i suoi vertici."""
        p = np.asarray(p, float); f = np.asarray(f, int).reshape(-1, 3); q = p[f]; n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]; c = np.asarray(c, float)
        c = np.repeat(np.broadcast_to(c, (len(f), 3)) if c.ndim == 1 or len(c) == len(f) else c[f].reshape(-1, 3), 1 if c.ndim > 1 and len(c) != len(f) else 3, axis=0); s.add(q.reshape(-1, 3), np.repeat(n, 3, axis=0), c, l, np.arange(len(f) * 3))
    def all(s): return [np.concatenate(o) for o in (s.p, s.n, s.c, s.l, s.u, s.f)]
piles = {k: Pile() for k in ('terra', 'strada', 'base', 'fine')}

# colori della roccia a fasce: rosso bruno in basso, ocra e crema salendo
BANDS = np.array([hexa(c) for c in ('#6c7f78', '#98968a', '#c0a988', '#a38c76', '#d6c4a0', '#b89f86', '#e2d4b4', '#c6af92', '#e8e0c8')])
def stone(p, n):
    y = p[:, 1] + 2.2 * np.sin(p[:, 0] * 0.021 + 1) + 1.8 * np.sin(p[:, 2] * 0.027); q = np.clip((y + 16) / 7.2, 0, len(BANDS) - 1.001); i = q.astype(int); f = ease((q - i - 0.5) * 3 + 0.5)[:, None]; c = BANDS[i] * (1 - f) + BANDS[np.minimum(i + 1, len(BANDS) - 1)] * f
    wet = ease((WATER + 9 - p[:, 1]) / 8)[:, None]; return c * (1 - wet) + c * np.array([0.55, 0.62, 0.62]) * wet
vn = np.zeros_like(P); [np.add.at(vn, F[:, k], nrm) for k in range(3)]; vn /= np.maximum(np.linalg.norm(vn, axis=1), 1e-9)[:, None]; ao = shade(P, vn)
q = P[F]; ff = np.repeat(un, 3, axis=0); fn = vn[F].reshape(-1, 3); mix = np.where(np.repeat(un[:, 1] > 0.72, 3)[:, None], 0.85, 0.35); nn = ff * (1 - mix) + fn * mix; nn /= np.linalg.norm(nn, axis=1)[:, None]
wob = np.sin(mid[:, 0] * 0.09) * np.cos(mid[:, 2] * 0.075) + 0.6 * np.sin(mid[:, 0] * 0.031 + mid[:, 2] * 0.043); up = un[:, 1]
roof = shade(mid, np.tile([0, 1.0, 0], (len(mid), 1))) < 0.62; roof_ = roof
lay = np.full(len(F), LAY['roccia']); lay[(up > 0.6 + 0.07 * wob) & ~roof] = LAY['erba']; lay[(up > 0.42) & (mid[:, 1] < 3 + 5 * wob) & (lay == LAY['roccia']) & ~roof] = LAY['muschio']; lay[mid[:, 1] < WATER + 0.4] = LAY['roccia2']
lay[(lay == LAY['erba']) & (mid[:, 1] < -1 + 3 * wob)] = LAY['muschio']
col = stone(q.reshape(-1, 3), nn); L3 = np.repeat(lay, 3); green = np.where(np.repeat(wob > 0.7, 3)[:, None], hexa('#f2e2b0'), hexa('#eef0d8')); col[L3 == LAY['erba']] = green[L3 == LAY['erba']]; col[L3 == LAY['muschio']] = hexa('#d6e6c8'); col[L3 == LAY['roccia2']] = hexa('#8fa09a'); col = col * ao[F].reshape(-1)[:, None]
# facce uguali che si toccano condividono i vertici, dove si puo'
key = np.c_[np.repeat(np.arange(len(F)), 3) * 0 + F.reshape(-1), L3, np.round(nn * 12)]; _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
piles['terra'].add(q.reshape(-1, 3)[first], nn[first], col[first], L3[first], inv.reshape(-1, 3)); print('vertici terra', len(first), flush=True)

# ---------------------------------------------------------------- strada
def ribbon(d0, d1, cross, layer, colour, pile, step=2.5, long=50.0, normal_up=True, uv=True):
    """Nastro lungo la pista. cross(d) -> elenco di (lat, sopra la strada, u)."""
    n = max(2, int(round((d1 - d0) / step)) + 1); d = np.linspace(d0, d1, n); rows = cross(d); m = len(rows); p = np.stack([at(d, lat) + np.array([0, 1, 0]) * np.broadcast_to(h, (n,))[:, None] for lat, h, _ in rows], 1)
    du = np.gradient(p, axis=0); dv = np.gradient(p, axis=1); nn = np.cross(du, dv); nn /= np.maximum(np.linalg.norm(nn, axis=2), 1e-9)[..., None]
    if normal_up: nn = np.where((nn[..., 1] < 0)[..., None], -nn, nn)
    i, j = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij'); a = i * m + j; b = a + 1; c = a + m; e = c + 1; f = np.stack([a, b, c, b, e, c], -1).reshape(-1, 3); u = np.stack([np.stack([np.broadcast_to(uu, (n,)), d / long], -1) for _, _, uu in rows], 1).reshape(-1, 2)
    pp, nn = p.reshape(-1, 3), nn.reshape(-1, 3); tri = pp[f[0]]; g = np.cross(tri[1] - tri[0], tri[2] - tri[0]); f = f[:, ::-1] if (g * nn[f[0, 0]]).sum() < 0 else f
    cc = colour(pp, nn) if callable(colour) else np.broadcast_to(colour, pp.shape); pile.add(pp, nn, cc, layer, f, u if uv else None)
def road_cross(d): w = wide(d, WALL); return [(k * w, 0.0, k) for k in (-1, -0.86, -0.6, -0.3, 0, 0.3, 0.6, 0.86, 1)]
def road_tone(p, n): s = shade(p, n * 0 + [0, 1, 0]); return np.clip(0.35 + 0.65 * s, 0, 1)[:, None] * np.ones(3)
cuts = sorted(BRIDGES); grounds, a = [], 0.0
for r in cuts: grounds.append((a, r[0])); a = r[1]
grounds.append((a, L)); LONG = L / round(L / 50)
for a, b in grounds:
    ribbon(a, b, road_cross, LAY['strada'], road_tone, piles['strada'], long=LONG)
    for s in (-1, 1): # bordo che scende nel terreno, e argine di muschio
        ribbon(a, b, lambda d: [(s * wide(d, WALL), 0.0, 0), (s * (wide(d, WALL) + 1.5), -0.3, 0), (s * (wide(d, WALL) + 2.6), -2.6, 0)], LAY['muschio'], lambda p, n: hexa('#c9d6a8') * shade(p, n)[:, None], piles['terra'], uv=False)
def berm(a, b, s):
    if s == CU.side: # l'argine si apre dove sbuca la scorciatoia
        d = np.arange(a, b, 1.0); q = at(d, s * (wide(d, WALL) + 0.5)); on = ~CU.libero(q[:, 0], q[:, 2], 0.4)
        if on.any() and b - a > 40: k = np.where(on)[0]; d[k[0]] - 1 > a + 3 and berm(a, d[k[0]] - 1, s); return berm(d[k[-1]] + 1, b, s)
    shore = lambda d: np.array([0.3 if by_water(q, s) else 1.0 for q in d]); UP = lambda d: SA.bump(d, s * wide(d, WALL)); lump = lambda d, k: (0.75 + 0.35 * np.sin(d * 0.31 + k * 2) + 0.25 * np.sin(d * 0.83 + s)) * shore(d)   # basso dove c'e' l'acqua, cosi' si vede
    ribbon(a, b, lambda d: [(s * (wide(d, WALL) - 0.75), -0.1 + UP(d), 0), (s * (wide(d, WALL) - 0.55), 0.7 * lump(d, 0) + UP(d), 0), (s * (wide(d, WALL) + 0.1), 1.05 * lump(d, 0) + UP(d), 0), (s * (wide(d, WALL) + 0.9), 0.75 * lump(d, 1) + UP(d), 0), (s * (wide(d, WALL) + 1.6), -0.5, 0)], LAY['muschio'], lambda p, n: (np.array([0.86, 0.9, 0.66]) * (0.7 + 0.3 * np.clip(n[:, 1], 0, 1))[:, None]) * shade(p, n)[:, None], piles['base'], step=1.6, uv=False)

# ---------------------------------------------------------------- pezzi semplici
def beam(a, b, r, pile, layer, tint=(1, 1, 1), sides=6, r2=None, caps=True):
    a, b = np.asarray(a, float), np.asarray(b, float); w = b - a; l = np.linalg.norm(w)
    if l < 1e-3: return
    w /= l; s = np.cross(w, [0, 1, 0] if abs(w[1]) < 0.9 else [1, 0, 0]); s /= np.linalg.norm(s); t = np.cross(w, s); an = np.arange(sides) / sides * 2 * np.pi + np.pi / sides; ring = np.cos(an)[:, None] * s + np.sin(an)[:, None] * t; r2 = r if r2 is None else r2
    p = np.r_[a + ring * r, b + ring * r2]; i = np.arange(sides); j = (i + 1) % sides; f = np.r_[np.c_[i, i + sides, j], np.c_[j, i + sides, j + sides]]; pile.add(p, np.r_[ring, ring], tint, layer, f if np.dot(np.cross(p[f[0, 1]] - p[f[0, 0]], p[f[0, 2]] - p[f[0, 0]]), ring[0]) > 0 else f[:, ::-1])
    if caps:
        for c, q, n in ((a, p[:sides], -w), (b, p[sides:], w)): k = np.r_[[c], q]; g = np.c_[np.zeros(sides, int), 1 + i, 1 + j]; pile.add(k, np.tile(n, (len(k), 1)), np.asarray(tint) * 0.95, layer, g if np.dot(np.cross(k[g[0, 1]] - k[0], k[g[0, 2]] - k[0]), n) > 0 else g[:, ::-1])
def rope(points, r, pile, layer, tint, sides=5):
    for a, b in zip(points[:-1], points[1:]): beam(a, b, r, pile, layer, tint, sides, caps=False)
def box(c, half, pile, layer, tint, yaw=0.0):
    x, y, z = half; p = np.array([[i, j, k] for i in (-x, x) for j in (-y, y) for k in (-z, z)]); s, co = np.sin(yaw), np.cos(yaw); p = np.c_[p[:, 0] * co + p[:, 2] * s, p[:, 1], -p[:, 0] * s + p[:, 2] * co] + c; pile.flat(p, [[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]], tint, layer)
WOOD, DARK, PALE = LAY['legno'], LAY['legnoscuro'], LAY['legnochiaro']; lamps, hanging = [], []
def planks(r, tint=1.0):
    ribbon(r[0], r[1], lambda d: [(k * wide(d, WALL), 0.0, k) for k in (-1, -0.5, 0, 0.5, 1)], LAY['assi'], lambda p, n: road_tone(p, n) * tint, piles['strada'], long=12.0)
    ribbon(r[0], r[1], lambda d: [(k * wide(d, WALL), -0.7, 0) for k in (-1, 0, 1)], LAY['legnoscuro'], hexa('#8c7a70'), piles['base'], normal_up=False, uv=False)
    for s in (-1, 1): ribbon(r[0], r[1], lambda d: [(s * (wide(d, WALL) + 0.02), 0.12, 0), (s * (wide(d, WALL) + 0.02), -1.1, 0)], LAY['legno'], hexa('#d8c2ae'), piles['base'], normal_up=False, uv=False)
def rail(r, every=4.0, high=1.25):
    d = np.arange(r[0], r[1] + 0.1, (r[1] - r[0]) / round((r[1] - r[0]) / every))
    for s in (-1, 1):
        p = at(d, s * (wide(d, WALL) - 0.15)); p[:, 1] += SA.bump(d, s * (wide(d, WALL) - 0.2)); ok = CU.libero(p[:, 0], p[:, 2], 0.2) | (s != CU.side)
        for q in p[ok]: stand('Paletto', *q, rng.uniform(0, 6), 1)
        for h, rr in ((high - 0.1, 0.11), (high * 0.5, 0.09)):
            for k in np.split(np.arange(len(p)), np.where(np.diff(ok.astype(int)))[0] + 1): ok[k[0]] and len(k) > 1 and rope(p[k] + [0, h, 0], rr, piles['base'], WOOD, (0.9, 0.84, 0.78))
def low_at(x, z, below):
    """Quota della roccia in (x, z), sotto una certa altezza."""
    i, k = int(np.clip(round((x - vx[0]) / V), 0, S3[0] - 1)), int(np.clip(round((z - vz[0]) / V), 0, S3[2] - 1)); j = int(np.clip((below - vy[0]) / VY, 0, S3[1] - 1))
    while j > 0 and solid[i, j, k] <= 0: j -= 1
    return vy[0] + j * VY
def clear(x, z, y, r=2.0):
    """Nessuna strada piu' bassa passa di qui."""
    i = np.where(TY < y - 6)[0]; return not len(i) or (np.hypot(TX[i] - x, TZ[i] - z) - WALL[i]).min() > r

# viadotto: torri di tronchi incrociati, piu' fitte dove non c'e' una strada sotto
planks(HIGH, 0.97); rail(HIGH)
for d in np.arange(HIGH[0] + 14, HIGH[1] - 8, 21.0):
    w = float(wide(d, WALL)); legs = []
    for s in (-1, 1):
        for e in (-3.2, 3.2):
            t = at(d + e, s * (w - 2.2)) - [0, 1.2, 0]; q = at(d + e * 1.5, s * (w + 1.2)); y = low_at(q[0], q[2], t[1] - 2) - 1; legs.append((t, np.array([q[0], y, q[2]])))
    if not all(clear(b[0], b[2], t[1], 2.4) for t, b in legs) or not clear(*at(d)[[0, 2]], at(d)[1], 2.4): # campata sopra un'altra strada: saette verso le torri vicine
        continue
    for t, b in legs: beam(b, t, 0.75, piles['base'], WOOD, (0.86, 0.78, 0.72), 7, 0.6)
    tall = legs[0][0][1] - max(b[1] for _, b in legs); floors = max(1, int(tall // 9)); near = lambda k, f: legs[k][1] + (legs[k][0] - legs[k][1]) * f
    for a, b in ((0, 1), (2, 3), (0, 2), (1, 3)):
        for k in range(floors): f0, f1 = k / floors + 0.03, (k + 1) / floors; beam(near(a, f0), near(b, f1), 0.27, piles['base'], WOOD, (0.8, 0.72, 0.66)); beam(near(b, f0), near(a, f1), 0.27, piles['base'], WOOD, (0.8, 0.72, 0.66)); beam(near(a, f1), near(b, f1), 0.36, piles['base'], WOOD, (0.85, 0.77, 0.7))
for s in (-0.8, -0.3, 0.3, 0.8): dd = np.arange(HIGH[0], HIGH[1] + 1, 10.0); rope(at(dd, s * wide(dd, WALL)) - [0, 1.3, 0], 0.55, piles['base'], WOOD, (0.7, 0.62, 0.56), 6)
for d in np.arange(HIGH[0] + 20, HIGH[1], 42): lamps.append((d, 1)); lamps.append((d + 21, -1))

# ponte sospeso: due torri, due funi grandi e i tiranti
planks(HANG, 1.0); rail(HANG); ta, tb = HANG[0] + 34, HANG[1] - 34; tall = 17
for d in (ta, tb):
    w = float(wide(d, WALL)); feet = []
    for s in (-1, 1):
        t = at(d, s * (w + 1.0)); y = low_at(t[0], t[2], t[1] - 3) - 1; ok = clear(t[0], t[2], t[1], 0.8); b = np.array([t[0], y if ok else t[1] - 4, t[2]]); beam(b, t + [0, tall, 0], 1.0, piles['base'], WOOD, (0.9, 0.82, 0.76), 8, 0.8); beam(t + [0, tall, 0], t + [0, tall + 1.6, 0], 1.05, piles['base'], DARK, (1, 0.9, 0.8), 8, 0.2); feet.append(t)
    for h, r in ((tall - 1.2, 0.62), (tall - 4.6, 0.45)): beam(feet[0] + [0, h, 0] + (feet[0] - feet[1]) * 0.05, feet[1] + [0, h, 0] + (feet[1] - feet[0]) * 0.05, r, piles['base'], WOOD, (0.88, 0.8, 0.74), 7)
    beam(feet[0] + [0, tall - 4.6, 0], feet[1] + [0, tall - 1.2, 0], 0.28, piles['base'], WOOD, (0.8, 0.72, 0.66)); beam(feet[1] + [0, tall - 4.6, 0], feet[0] + [0, tall - 1.2, 0], 0.28, piles['base'], WOOD, (0.8, 0.72, 0.66)); beam(feet[0] - [0, 1.4, 0], feet[1] - [0, 1.4, 0], 0.6, piles['base'], WOOD, (0.8, 0.72, 0.66))
    hanging += [feet[0] * q + feet[1] * (1 - q) + [0, tall - 4, 0] for q in (0.9, 0.1)] # ai lati e un po' più su: in mezzo, chi salta dalla pedana ci finiva contro con la telecamera
for s in (-1, 1):
    d = np.linspace(ta, tb, 37); f = (d - ta) / (tb - ta) * 2 - 1; up = 2.6 + (tall - 2.8) * f ** 2; p = at(d, s * (wide(d, WALL) + 0.9)); rope(p + np.c_[up * 0, up, up * 0], 0.3, piles['base'], PALE, (0.85, 0.75, 0.6), 6)
    for q, h in list(zip(p, up))[1:-1]: beam(q - [0, 0.8, 0], q + [0, h, 0], 0.08, piles['base'], PALE, (0.85, 0.75, 0.6), 4, caps=False)
    for a, b in ((ta, HANG[0] - 6), (tb, HANG[1] + 6)): d = np.linspace(a, b, 9); f = np.linspace(0, 1, 9); p = at(d, s * (wide(d, WALL) + 0.9 + 2.5 * f)); up = (tall - 0.2) * (1 - f) ** 1.25 - 0.6 * f; rope(p + np.c_[up * 0, up, up * 0], 0.3, piles['base'], PALE, (0.85, 0.75, 0.6), 6)
# ---------------------------------------------------------------- salti e scorciatoia
STRAIN = dict(asse=PALE, legno=WOOD, muschio=LAY['muschio'], roccia=LAY['roccia'], crema=PALE, tinta=0, scuro=DARK)
def forma(out):
    for p, f, che, t in out: c = hexa(t) if isinstance(t, str) else np.clip(t, 0, 1); piles['base'].add(p, salti.lisce(p, f), c, STRAIN[che], f) if che in ('legno', 'muschio') else piles['base'].flat(p, f, c, STRAIN[che])
sheets = []   # peli d'acqua dei ruscelli: li prende l'acqua dei canali
for l in SA.leaps:
    C = SA.cuts[l['cut']] if l['cut'] is not None else None; d0 = l['d']; k_ = l['kind']; aria = C is not None or inside((d0, d0 + l['len'])).any() and bool(AIR[int(d0 / STEP)])
    fr = salti.Forme(SA, l, (lambda m, x, up, C=C, d0=d0: C.at(d0 + np.asarray(m, float), x, up)) if C else (lambda m, x, up, d0=d0: at(d0 + np.asarray(m, float), x) + np.stack([0 * np.broadcast_arrays(m, x, up)[2], np.broadcast_arrays(m, x, up)[2], 0 * np.broadcast_arrays(m, x, up)[2]], -1)), (lambda m, C=C: C.half + 0.3) if C else (lambda m, d0=d0: float(wide(d0 + np.mean(m), WALL))))
    if k_ == 'radice': fr.radice('legno', 'muschio')
    if k_ == 'pedana': fr.pedana('asse', 'legno')
    if k_ in ('gradini', 'fossato'):
        runs, drops = fr.tratti(); pts = np.array(l['pts'])
        for a, b in runs:
            if k_ == 'fossato' and a < l['pit'][0] + 0.5 < b: b, a = b, l['pit'][1] - 0.9   # sul fondo resta la strada di sempre
            top_ = lambda d, a=a, b=b: np.interp(d - d0, [a, b], [0, l['h']]) if k_ == 'gradini' else np.interp(d - d0, pts[:, 0], pts[:, 1])
            if C: # assi del ponticello
                m = np.unique(np.r_[np.linspace(a, b, max(2, int((b - a) / 1.5))), pts[(pts[:, 0] > a) & (pts[:, 0] < b), 0]]); x = np.linspace(-1, 1, 5) * (C.half + 0.25); P_, F_ = salti.griglia(C.at(d0 + m[:, None], x[None], top_(d0 + m)[:, None] + 0.03)); piles['strada'].add(P_, np.tile([0, 1.0, 0], (len(P_), 1)), 0.9, LAY['assi'], F_, np.stack([np.tile(np.linspace(-1, 1, 5), len(m)) * 0.5, np.repeat((d0 + m) / 12, 5)], -1)); continue
            u_ = [(q, 0.03, q) for q in (-1, -0.86, -0.6, -0.3, 0, 0.3, 0.6, 0.86, 1)]
            ribbon(d0 + a, d0 + b, lambda d: [(q * wide(d, WALL), top_(d) + 0.03, q) for q, _, _ in u_], LAY['assi' if aria else 'strada'], road_tone, piles['strada'], step=1.0, long=12.0 if aria else L / round(L / 50))
            for s in (-1, 1): ribbon(d0 + a, d0 + b, lambda d: [(s * wide(d, WALL), top_(d) + 0.03, 0), (s * (wide(d, WALL) + 0.6), top_(d) - 0.4, 0), (s * (wide(d, WALL) + 0.9), -1.0, 0)], LAY['legno' if aria else 'muschio'], hexa('#c9d6a8') if not aria else hexa('#d8c2ae'), piles['base'], step=1.0, normal_up=False, uv=False)
        for m, up_, lo_ in drops:
            fr.parete(m, up_, lo_, 'scuro' if aria else 'roccia', (0.8, 0.72, 0.62) if aria else (0.86, 0.78, 0.68), 0.3 if C else 0.9)
            if aria: fr.tronco(m - 0.12, up_ - 0.15, 0.26, 'legno', (0.95, 0.86, 0.76), 0.5, int(m)); fr.schegge(m, 1, up_, 'crema', (1.0, 0.86, 0.66), 12 if C else 26)
            else: # lastre di pietra sul ciglio
                w = fr.mezza(m); n_ = int(w * 2 / 3.1); e = np.linspace(-w - 0.6, w + 0.6, n_ + 1)
                for a_, b_ in zip(e, e[1:]): j = fr.r.uniform(0, 0.22); q = np.array([fr.pos(m + i, x, y) for i in (-0.95 - j, 0.10 + j) for x in (a_ + 0.05, b_ - 0.05) for y in (up_ - 0.55, up_ + 0.055)]); fr.add((q, [[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [1, 5, 7], [1, 7, 3]]), 'roccia', np.array([0.95, 0.86, 0.74]) * fr.r.uniform(0.86, 1.06))
        if k_ == 'fossato' and aria: fr.schegge(l['pit'][1] + 1.7, -1, l['pts'][-2][1] - 0.1, 'crema', (1.0, 0.86, 0.66), 12 if C else 26)
        if l['acqua']: sheets.append(fr.ruscello())
    forma(fr.out)
# il ponticello: assi, corrimano di corda, cavalletti fin sulla roccia
m = np.arange(-5, CU.len + 5.5, 1.0); x = np.linspace(-1, 1, 5) * (CU.half + 0.3); q = CU.at(m[:, None], x[None], 0.0); e_, i_ = cKDTree(np.c_[TX[:N], TZ[:N]]).query(q[..., [0, 2]].reshape(-1, 2)); sotto = ((WALL[i_] - e_) > 0.4).reshape(q.shape[:2]); q[..., 1] += np.where(sotto, -0.12, 0.012); P_, F_ = salti.griglia(q); piles['strada'].add(P_, np.tile([0, 1.0, 0], (len(P_), 1)), road_tone(P_, np.tile([0, 1.0, 0], (len(P_), 1))), LAY['assi2'], F_, np.stack([np.tile(np.linspace(-1, 1, 5), len(m)) * 0.5, np.repeat(m / 12, 5)], -1))
edge_ = lambda s, n: (lambda p: cKDTree(np.c_[TX[:N], TZ[:N]]).query([p[0], p[2]]))(CU.at(s, n))
for s in (-1, 1):
    side = np.array([CU.at(v, s * (CU.half + 0.45)) for v in m]); d_, i_ = cKDTree(np.c_[TX[:N], TZ[:N]]).query(side[:, [0, 2]]); ok = d_ > WALL[i_] + 0.6; run = m[ok & (m > 0) & (m < CU.len)]; a, b = run[0], run[-1]
    P_, F_ = salti.griglia(np.stack([CU.at(run, s * (CU.half + 0.32), 0.1), CU.at(run, s * (CU.half + 0.32), -0.9)], 1)); piles['base'].flat(P_, np.r_[F_, F_[:, ::-1]], hexa('#d8c2ae'), WOOD)
    v = np.arange(a, b, 4.0); p = CU.at(v, s * (CU.half + 0.55)); p[:, 1] += SA.bump(v, 0 * v, 0)
    for o in p: stand('Paletto', *o, rng.uniform(0, 6), 1, 1.1)
    for h, rr in ((1.25, 0.11), (0.68, 0.09)): rope(p + [0, h, 0], rr, piles['base'], PALE, (0.9, 0.8, 0.66))
    rope(CU.at(np.arange(a, b, 6.0), s * (CU.half - 0.9), -0.7), 0.42, piles['base'], WOOD, (0.74, 0.66, 0.6), 7)
for v in np.arange(16, CU.len - 8, 19.0):
    legs = []
    for s in (-1, 1): t = CU.at(v, s * (CU.half - 0.6), -0.9); b = CU.at(v, s * (CU.half + 2.6)); legs.append((t, np.array([b[0], low_at(b[0], b[2], t[1] - 2) - 1, b[2]])))
    beam(legs[0][0] - [0, 0.1, 0], legs[1][0] - [0, 0.1, 0], 0.42, piles['base'], WOOD, (0.8, 0.72, 0.66))
    if any((lambda i: len(i) and (np.hypot(TX[i] - b[0], TZ[i] - b[2]) - WALL[i]).min() < 2)(np.where(TY[:N] < t[1] - 6)[0]) for t, b in legs) or any((np.hypot(TX[:N] - b[0], TZ[:N] - b[2]) < WALL[:N] + 0.8).any() for t, b in legs): continue
    for t, b in legs: beam(b, t, 0.55, piles['base'], WOOD, (0.86, 0.78, 0.72), 7, 0.45)
    tall = legs[0][0][1] - max(b[1] for _, b in legs); floors = max(1, int(tall // 9))
    for k in range(floors): f0, f1 = k / floors + 0.03, (k + 1) / floors; g = lambda i, f: legs[i][1] + (legs[i][0] - legs[i][1]) * f; beam(g(0, f0), g(1, f1), 0.22, piles['base'], WOOD, (0.8, 0.72, 0.66)); beam(g(1, f0), g(0, f1), 0.22, piles['base'], WOOD, (0.8, 0.72, 0.66)); beam(g(0, f1), g(1, f1), 0.28, piles['base'], WOOD, (0.85, 0.77, 0.7))
# all'imbocco: portale di tronchi con le lanterne e la tavola con la freccia
v = 30.0; a, b = CU.at(v, -(CU.half + 1.0)), CU.at(v, CU.half + 1.0)
for q in (a, b): beam(q - [0, 1.6, 0], q + [0, 7.4, 0], 0.5, piles['base'], WOOD, (0.9, 0.82, 0.76), 8, 0.42)
beam(a * 1.08 - b * 0.08 + [0, 6.9, 0], b * 1.08 - a * 0.08 + [0, 6.9, 0], 0.42, piles['base'], WOOD, (0.88, 0.8, 0.74), 7); portal = [(a, h_) for a, h_ in ((a, CU.verso(v) + np.pi), (b, CU.verso(v)))]
b = CU.at(24, CU.half + 2.9, 0.6); h = CU.verso(24) + 0.1; r_, v_ = np.array([-np.cos(h), 0, np.sin(h)]), -np.array([np.sin(h), 0, np.cos(h)]); forma(salti.cartello(lambda x, u, z: b + r_ * x + np.array([0, u, 0]) + v_ * z)); beam(CU.at(24, CU.half - 0.5, -0.8), CU.at(24, CU.half + 5.0, -0.2), 0.3, piles['base'], WOOD, (0.8, 0.72, 0.66))
# passerella sul lago: pali nell'acqua
planks(LOW, 0.95); rail(LOW)
for d in np.arange(LOW[0] + 6, LOW[1], 10.0):
    for s in (-0.95, -0.35, 0.35, 0.95): t = at(d, s * float(wide(d, WALL))) - [0, 0.8, 0]; beam([t[0], -18, t[2]], t, 0.5, piles['base'], WOOD, (0.7, 0.62, 0.56), 7)
for a, b in grounds: # l'argine manca dove ci sono le tribune e dentro le gallerie
    for s in (-1, 1):
        for q, r in ((max(a, 62), b if b < L - 1 else L - 66),):
            if r > q: berm(q, r, s)

# staccionata lungo i precipizi, frecce nelle curve strette
for a, b in grounds:
    for s in (-1, 1):
        run = []
        for d in np.arange(max(a, 66), min(b, L - 66), 4.0):
            w = float(wide(d, WALL)); p = at(d, s * (w + 1.3)); o = at(d, s * (w + 9)); far = ground(o[0], o[2]) < p[1] - 4 and not by_water(d, s)
            far = far and bool(CU.libero(p[0], p[2], 0.6)[()]); p = p + [0, float(SA.bump(d, s * w)), 0]
            if far: run.append(p)
            if (not far or d + 4 >= min(b, L - 66)) and run:
                if len(run) > 2:
                    for q in run: stand('Paletto', *q, rng.uniform(0, 6), 1.2, 1.35)
                    for h in (1.6, 0.95): rope(np.array(run) + [0, h, 0], 0.12, piles['base'], WOOD, (0.9, 0.82, 0.76))
                run = []
kap = np.array([(HX[(i + 6) % N] * HZ[i - 6] - HZ[(i + 6) % N] * HX[i - 6]) / (12 * STEP) for i in range(N)]) # >0: gira a sinistra
last = -99
for i in np.where((abs(kap) > 1 / 75) & ~AIR[:N] & ~CAVE[:N])[0]:
    d = i * STEP
    if d - last < 15 or d < 80 or d > L - 70 or not CU.libero(*at(d, (1 if kap[i] > 0 else -1) * (float(WALL[i]) + 2.6))[[0, 2]], 2.5)[()]: continue
    last = d; s = 1 if kap[i] > 0 else -1; w = float(WALL[i]); p = at(d, s * (w + 2.6)); y = p[1]; t = np.array([HX[i], 0, HZ[i]]); o = np.array([-HZ[i], 0, HX[i]]) * -s; r = np.array([o[2], 0, -o[0]])   # o: verso la strada
    for e in (-1.3, 1.3): beam(p + r * e - [0, 1.5, 0], p + r * e + [0, 4.0, 0], 0.17, piles['base'], WOOD)
    c = p + [0, 3.1, 0]; box(c, (0.14, 1.15, 2.1), piles['base'], LAY['panna'], (0.98, 0.93, 0.84), np.arctan2(-r[2], r[0]) + np.pi / 2)
    go = np.sign((t * r).sum()) or 1
    for k in (-0.95, 0.35):
        for v2 in (-1, 1): a = c + o * 0.2 + r * go * (k + 0.75); b = c + o * 0.2 + r * go * (k - 0.1) + [0, 0.8 * v2, 0]; u = np.array([0, 0.24, 0]); q = np.array([a + u, a - u, b + u, b - u]) + o * 0.02; piles['base'].flat(np.r_[q, q], [[0, 1, 2], [1, 3, 2], [6, 5, 4], [6, 7, 5]], hexa('#c8321e'), 0)

# ---------------------------------------------------------------- pezzi dal Grande albero: partenza, alberi, lampioni
# il Grande albero e' stato rifatto dopo: i pezzi usati qui sono quelli della sua prima versione, che resta nella storia del progetto
raw = gzip.decompress(subprocess.run(['git', 'show', 'f4f9071:public/mondi/albero-2a5aab9f.mondo'], cwd=ROOT, capture_output=True, check=True).stdout)
n0 = struct.unpack('<I', raw[:4])[0]; idx = json.loads(raw[4:4 + n0]); o = 4 + n0; ALB = {}
for name, size in idx: ALB[name] = raw[o:o + size]; o += size
INFO = json.loads(ALB['albero.json']); BIN = ALB['albero.bin']
def piece(d):
    g = lambda t, k, w: np.frombuffer(BIN, t, d['v'] * w, d[k]).reshape(-1, w); k = g(np.uint8, 'k', 4); return dict(p=g(np.int16, 'p', 4)[:, :3] / 32767 * d['r'] + np.array(d['c']), n=g(np.int8, 'n', 4)[:, :3] / 127, c=k[:, :3] / 255, l=k[:, 3].astype(int), u=g(np.float32, 'u', 2) if 'u' in d else None, f=np.frombuffer(BIN, np.uint32 if d['w'] else np.uint16, d['m'], d['i']).reshape(-1, 3).astype(int))
START = at(0); shift = np.array([START[0], 0, START[2]]); near_start = lambda c: (abs(c[:, 0]) < 48) & (c[:, 2] > -64) & (c[:, 2] < 56)
for d in INFO['blocchi']:
    if d['cl'] == 'lontano' or 'u' in d: continue
    m = piece(d); c = m['p'][m['f']].mean(1); l = m['l'][m['f'][:, 0]]; ok = near_start(c) & np.isin(l, [0, 1, 2, 14, 21, 22, 23, 24, 255]) & ~((l == 14) & ((c[:, 1] < 6) | (d['cl'] == 'mid'))) & ~((l == 21) & (abs(c[:, 0]) > 46))
    if d['cl'] == 'fine': continue
    if ok.any(): used, inv = np.unique(m['f'][ok], return_inverse=True); piles['base'].add(m['p'][used] + shift, m['n'][used], m['c'][used], OLDLAY[m['l'][used]], inv.reshape(-1, 3))

# ---------------------------------------------------------------- bosco e oggetti ripetuti
def keep_info(names): return [d for d in INFO['tipi'] if any(d['nome'].startswith(n) for n in names)]
ROUND = [f'Albero {k} {i}{e}' for k in ('tondo', 'nuvola', 'ombrello', 'alto') for i in (1, 2, 3, 4, 5) for e in ('', ' con foglie', ' leggero')]
kinds = {d['nome']: d for d in INFO['tipi'] if d['nome'] in ROUND}; SPREAD = {**{f'{k} {i}': [] for k in ('tondo', 'nuvola', 'ombrello', 'alto') for i in (1, 2, 3, 4, 5)}}
def flatness(x, z): e = 3.0; return np.hypot(ground(x + e, z) - ground(x - e, z), ground(x, z + e) - ground(x, z - e)) / (2 * e)
cand = np.c_[rng.uniform(X0 + 16, X1 - 16, 26000), rng.uniform(Z0 + 16, Z1 - 16, 26000)]; dd, ii = tree_all.query(cand); gap = dd - WALL[ii]; yy = ground(cand[:, 0], cand[:, 1]); fl = flatness(cand[:, 0], cand[:, 1]); wood = ndi.map_coordinates(n1 + 0.5 * n2, [(cand[:, 0] - X0) / G, (cand[:, 1] - Z0) / G], order=1)
taken, spots = [], []; st = START
for (x, z), g, y, s, w in sorted(zip(map(tuple, cand), gap, yy, fl, wood), key=lambda q: q[1]):
    if g < 6 or s > 0.55 or y < WATER + 2.2 or (abs(x) < 60 and st[2] - 72 < z < st[2] + 62) or w < -0.8 or not dry(x, z, y)[0]: continue
    size = rng.uniform(0.85, 1.35) * (1.0 if g < 40 else 1.35); r = 5.2 * size + (0 if g > 40 else 1.5)
    if g < 7.5 * size: size = max(0.55, g / 9.5); r = 5 * size
    # niente chiome che bucano una strada piu' in alto
    j = np.where(np.hypot(TX - x, TZ - z) < WALL + 8 * size)[0]
    if len(j) and ((TY[j] > y - 1) & (TY[j] < y + 26 * size)).any(): continue
    if ((XYT := np.array(taken[-1400:])).size and (np.hypot(XYT[:, 0] - x, XYT[:, 1] - z) < np.maximum(r, XYT[:, 2]) * (1.0 if g < 60 else 1.25)).any()): continue
    if abs(low_at(x, z, y + 8) - y) > 3.5: continue
    taken.append((x, z, r)); spots.append((x, y, z, size, g))
print('alberi', len(spots), flush=True); places = {}
for x, y, z, s, g in spots:
    form = rng.choice(['tondo', 'nuvola', 'ombrello', 'alto'], p=[0.3, 0.22, 0.2, 0.28]); k = int(rng.choice([1, 2, 3, 4, 5], p=[0.07, 0.09, 0.05, 0.11, 0.68])); end = ' leggero' if g > 75 else ' con foglie' if g < 22 and rng.random() < 0.6 else ''
    name = next(o for o in (f'Albero {form} {k}{end}', f'Albero {form} {k} con foglie', f'Albero {form} {k}', f'Albero tondo {k}{end}', 'Albero tondo 1') if o in kinds); places.setdefault(name, []).append([round(x, 2), round(y - 0.5, 2), round(z, 2), round(rng.uniform(-3.1, 3.1), 2), round(s, 3), round(s * rng.uniform(0.92, 1.25), 3)])
def scatter(name, n, gmin, gmax, size, sink=0.1, flat=0.6, ymax=99, ymin=WATER + 1):
    out = []; tries = 0
    while len(out) < n and tries < n * 30:
        tries += 1; d = rng.uniform(70, L - 70); s = rng.choice([-1, 1]); o = wide(d, WALL) + rng.uniform(gmin, gmax); p = at(d, s * o); i = int(d / STEP) % N
        if AIR[i] or CAVE[i] or tree_all.query([p[0], p[2]])[0] < WALL[i] + gmin - 0.3: continue
        y = float(ground(p[0], p[2]))
        if float(flatness(p[0], p[2])) > flat or not ymin < y < ymax: continue
        if abs(low_at(p[0], p[2], y + 5) - y) > 3.2: continue
        if not dry(p[0], p[2], y)[0]: continue
        k = rng.uniform(*size); out.append([round(p[0], 2), round(y - sink * k, 2), round(p[2], 2), round(rng.uniform(-3.1, 3.1), 2), round(k, 3), round(k, 3)])
    return out
for d in np.arange(90, L - 70, 34.0): # lampioni lungo la strada, a lati alterni
    i = int(d / STEP) % N
    if not AIR[i] and not CAVE[i]: lamps.append((d, 1 if int(d / 34) % 2 else -1))
for d, s in lamps: i = int(d / STEP) % N; p = at(d, s * (float(WALL[i]) + 0.55)); a = np.arctan2(HX[i], HZ[i]); places.setdefault('Lampione', []).append([round(p[0], 2), round(p[1] - 0.3, 2), round(p[2], 2), round(a if s > 0 else a + np.pi, 3), 1.15, 1.15])
for p, a in portal: places['Lampione'].append([round(p[0], 2), round(p[1] - 0.3, 2), round(p[2], 2), round(float(a), 3), 1.1, 1.1])
for r, tall in ((TUNNEL, 14.5), (GALLERY, 16)): # lanterne nelle gallerie
    for d in np.arange(r[0] + 14, r[1] - 8, 17.0):
        p = at(d, (0.72 if int(d / 17) % 2 or r is GALLERY else -0.72) * float(wide(d, WALL))); hanging.append(p + [0, 13.4, 0])
for p in hanging: places.setdefault('Lanterna appesa', []).append([round(p[0], 2), round(p[1] - 7.2, 2), round(p[2], 2), 0, 1, 1])
glow = []
for r in (TUNNEL, GALLERY):
    for d in np.arange(r[0] - 4, r[1] + 6, 9.0): s = 1 if r is GALLERY else rng.choice([-1, 1]); p = at(d, s * (float(wide(d, WALL)) + 1.4)); glow.append([round(p[0], 2), round(p[1] - 0.3, 2), round(p[2], 2), round(rng.uniform(-3, 3), 2), round(rng.uniform(0.7, 1.15), 2), 1])
places['Funghi luminosi'] = glow; places['Mucchio di foglie'] = scatter('', 34, 1.5, 6, (0.8, 1.3), 0.05)
for i in (1, 2, 3): # ninfee dappertutto: laguna e laghetti
    q = []; put_ = lambda x, z, y: q.append([round(x, 2), round(y + 0.02, 2), round(z, 2), round(rng.uniform(-3, 3), 2), round(rng.uniform(0.6, 1.15), 2), 1])
    for x, z in np.c_[rng.uniform(X0 + 20, X1 - 20, 9000), rng.uniform(Z0 + 20, Z1 - 20, 9000)]:
        e = tree_all.query([x, z]); e = e[0] - WALL[e[1]]
        if len(q) < 95 and 9 < e < 48 and ground(x, z) < WATER - 1.5 and solid[int((x - vx[0]) / V), int((WATER + 1 - vy[0]) / VY), int((z - vz[0]) / V)] < 0: put_(x, z, WATER)
    for x, z, rr, y in pools: a = rng.uniform(0, 6.28); put_(x + np.sin(a) * rr * 0.55, z + np.cos(a) * rr * 0.55, y)
    places[f'Ninfee {i}'] = q
boats = [] # barche legate vicino a riva
def boat(x, z, yaw, tint):
    c, sn = np.cos(yaw), np.sin(yaw); t = np.linspace(-1, 1, 9); half = 1.35 * (1 - abs(t) ** 2.6); up = 0.55 * abs(t) ** 2; turn_ = lambda q: np.c_[q[:, 0] * c + q[:, 2] * sn, q[:, 1], -q[:, 0] * sn + q[:, 2] * c] + [x, WATER, z]
    rows = np.array([[[-w, 0.75 + u, 3.6 * k], [-w * 0.72, -0.2, 3.3 * k], [w * 0.72, -0.2, 3.3 * k], [w, 0.75 + u, 3.6 * k]] for w, u, k in zip(half, up, t)]).reshape(-1, 3); f = [[i * 4 + j + k for k in o] for i in range(8) for j in range(3) for o in ((0, 1, 4), (1, 5, 4))]
    piles['base'].flat(turn_(rows), f, tint, WOOD)
    for k in (-0.35, 0.3): box(turn_(np.array([[0, 0.45, 3.6 * k]]))[0], (1.15, 0.06, 0.28), piles['base'], PALE, (0.95, 0.88, 0.78), yaw)
for d in rng.permutation(np.arange(90, L - 80, 23.0)):
    s = rng.choice([-1, 1]); q = at(d, s * (float(wide(d, WALL)) + rng.uniform(13, 20))); e = tree_all.query([q[0], q[2]]); ring = [ground(q[0] + 5 * np.sin(k), q[2] + 5 * np.cos(k)) for k in range(6)]
    if len(boats) < 14 and max(ring) < WATER - 1 and e[0] - WALL[e[1]] > 10 and all(np.hypot(q[0] - a, q[2] - b) > 45 for a, b in boats): boats.append((q[0], q[2])); boat(q[0], q[2], rng.uniform(0, 6.28), hexa(rng.choice(['#d8c2ae', '#e07a4a', '#5fb8c4', '#f0d070'])))
print('barche', len(boats), flush=True)

# ---------------------------------------------------------------- cascate: [cima, base, larghezza, verso]
falls = []; foam = []
def fall(x, z, y0, y1, width, face, out=3.0, lean=0.0):
    """Tenda d'acqua larga `width` che cade da y0 a y1 guardando verso `face` (radianti, come le strade)."""
    f = np.array([np.sin(face), 0, np.cos(face)]); r = np.array([f[2], 0, -f[0]]); nu, nv = max(6, int(width / 1.6)), 16; p, u = [], []
    for j in range(nv + 1):
        t = j / nv; y = y0 + 0.5 - (y0 + 0.5 - y1) * t
        for i in range(nu + 1): e = i / nu * 2 - 1; bulge = np.sin(e * 5 + x) * 0.5 + 1.1 * (1 - e * e); w = width / 2 * (1 + 0.10 * t); p.append(np.array([x, y, z]) + r * e * w + f * (out * (1 - (1 - min(1, t * 2.4)) ** 2) + bulge * min(1, t * 4) - (3.5 if j == 0 else 0))); u.append([e * w, (y0 - y1) * t])
    a = np.array([[j * (nu + 1) + i + k for k in (0, 1, nu + 1, 1, nu + 2, nu + 1)] for j in range(nv) for i in range(nu)]).reshape(-1, 3); falls.append((np.array(p), np.tile(f, (len(p), 1)), np.array(u), a))
    for k in np.arange(-width / 2, width / 2 + 0.1, 3.6): q = np.array([x, 0, z]) + r * k + f * (out + 1.5 + rng.uniform(-0.7, 1.2)); foam.append([round(q[0], 2), round(y1 - 0.1, 2), round(q[2], 2), round(rng.uniform(-3, 3), 2), round(rng.uniform(1.4, 2.4), 2), round(rng.uniform(1.2, 2), 2)])
def cliff(x, z, face, width, span=95, lift=1.7):
    """Torrente che scende da una parete seguendone i gradoni: da (x, z) verso `face`, fino alla strada o all'acqua."""
    f = np.array([np.sin(face), np.cos(face)]); s = np.arange(0, span, 1.0); px, pz = x + f[0] * s, z + f[1] * s; h = np.max([ground(px + f[1] * k, pz - f[0] * k) for k in np.linspace(-width / 2, width / 2, 5)], axis=0); h = np.array([max([v] + [low_at(a + f[1] * k, b - f[0] * k, v + 7) + 0.6 for k in np.linspace(-width / 2, width / 2, 7)]) for a, b, v in zip(px, pz, h)]); edge = tree_all.query(np.c_[px, pz])[0] - WALL[tree_all.query(np.c_[px, pz])[1]]
    lv = level(px, pz); lv[:8] = WATER; h = np.maximum(h, lv - lift - 0.3); y = h.copy()
    for i in range(1, len(s)): y[i] = max(h[i], y[i - 1] - 9)
    stop = next((i for i in range(len(s)) if edge[i] < 5.5 or y[i] + lift < lv[i]), len(s) - 1); y = y[:stop + 1]
    if stop < 4 or y[0] - y[-1] < 6: return   # non cade: niente cascata
    y = np.minimum.accumulate(y); y = np.minimum.accumulate(np.r_[y[0], ndi.gaussian_filter1d(ndi.maximum_filter1d(y, 3), 1.5)[1:-1], y[-1]]) + lift + 0.4
    end = max(float(lv[stop]), float(ground(px[stop] + f[0], pz[stop] + f[1]))) - 0.3   # se finisce su un gradino a mezz'aria, l'acqua fa l'ultimo salto
    if y[-1] - end > 1.2: more = np.arange(1, int(np.ceil((y[-1] - end) / 2.0)) + 1); drop = np.minimum(2.0 * more, y[-1] - end); px = np.r_[px[:stop + 1], px[stop] + f[0] * 0.45 * np.sqrt(drop)]; pz = np.r_[pz[:stop + 1], pz[stop] + f[1] * 0.45 * np.sqrt(drop)]; y = np.r_[y, y[-1] - drop]; stop += len(more)
    r = np.array([f[1], -f[0]]); nu = max(5, int(width / 1.7)); vv = np.r_[0, np.cumsum(np.hypot(1, np.diff(y)))]; p, u, n = [], [], []; slope = np.gradient(y)
    for i in range(stop + 1):
        for j in range(nu + 1):
            e = j / nu * 2 - 1; w = width / 2 * (0.86 + 0.14 * np.sin(i * 0.23 + e * 2) + 0.12 * i / (stop + 1)); q = [px[i] + r[0] * e * w, y[i] - 1.7 * abs(e) ** 3 + 0.25 * np.sin(e * 6 + i * 0.4), pz[i] + r[1] * e * w]; p.append(q); u.append([e * w, vv[i]]); m = np.array([-f[0] * slope[i], 1, -f[1] * slope[i]]); n.append(m / np.linalg.norm(m))
    a = np.array([[i * (nu + 1) + j + k for k in (0, 1, nu + 1, 1, nu + 2, nu + 1)] for i in range(stop) for j in range(nu)]).reshape(-1, 3); falls.append((np.array(p), np.array(n), np.array(u), a)); print('cascata', round(px[0]), round(pz[0]), 'da', round(float(y[0]), 1), 'a', round(float(y[-1]), 1), 'lunga', stop, flush=True)
    for i in [stop]: # schiuma dove tocca l'acqua
        for k in np.arange(-width / 2, width / 2 + 0.1, 3.4): foam.append([round(px[i] + r[0] * k + f[0], 2), round(float(y[i]) - 1.3, 2), round(pz[i] + r[1] * k + f[1], 2), round(rng.uniform(-3, 3), 2), round(rng.uniform(1.1, 1.9), 2), round(rng.uniform(1, 1.6), 2)])
g = at((GALLERY[0] + GALLERY[1]) / 2, 0); roof = lambda x: next((z for z in np.arange(g[2] - 45, g[2], 1.0) if low_at(x, z, 60) > 20), g[2] - 20)   # quella grande, davanti alla galleria: piu' teli d'acqua, uno accanto all'altro
for x, w, o in ((-19, 11, 0.6), (-10, 13, -0.6), (-1, 10, 1.4), (7, 12, 0), (16, 12, -0.9), (22, 7, 1.0)): z = min(roof(g[0] + x + k) for k in (-4, 0, 4)); fall(g[0] + x, z + 1.5 - o, min(low_at(g[0] + x, z + 3, 60) + 1.2, 36), WATER, w, np.pi, 5.6)
for k, (x, z, face, w) in enumerate(CLIFFS): cliff(x, z, face, w, lift=1.2 if k >= len(CLIFFS) - len(SPILL) else 1.7)
canals = [(p, np.tile([0, 1.0, 0], (len(p), 1)), u, f if np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])[:, 1].mean() > 0 else f[:, ::-1]) for (p, f), u in sheets]; print('canali', [(int(d[0]), int(d[-1]), sd, round(float(w_.max()))) for d, sd, w_ in DITCH], flush=True)
for d, sd, w_ in DITCH:
    t = np.linspace(0, 1, 7); w = wide(d, WALL); p = np.stack([np.c_[at(d, sd * (w + NEAR - 1.6 + (w_ + 4.2) * e))[:, 0], at(d, sd * w)[:, 1] - 1.15, at(d, sd * (w + NEAR - 1.6 + (w_ + 4.2) * e))[:, 2]] for e in t], 1); n, m = p.shape[:2]; q = np.array([[i * m + j + k for k in ((0, 1, m, 1, m + 1, m) if sd < 0 else (0, m, 1, 1, m, m + 1))] for i in range(n - 1) for j in range(m - 1)]).reshape(-1, 3); t3 = p.reshape(-1, 3)[q]; q = q if np.cross(t3[:, 1] - t3[:, 0], t3[:, 2] - t3[:, 0])[:, 1].mean() > 0 else q[:, ::-1]; canals.append((p.reshape(-1, 3), np.tile([0, 1.0, 0], (n * m, 1)), np.zeros((n * m, 2)), q))
# ---------------------------------------------------------------- pezzi scolpiti: pilastri, pareti, massi, spalle dei ponti
def solid_at(x, y, z): i, j, k = (int(np.clip(round(v), 0, n - 1)) for v, n in zip(((x - vx[0]) / V, (y - vy[0]) / VY, (z - vz[0]) / V), S3)); return float(solid[max(0, i - 1):i + 2, max(0, j - 1):j + 2, max(0, k - 1):k + 2].max())
rock_at = lambda x, y, z, s: (solid_at(x, y - s * 0.3, z) > 0 and low_at(x, z, y + s) > y - 2.2 - s) and stand(f'Masso {rng.integers(1, 7)}', x, y, z, rng.uniform(0, 6.28), s, s * rng.uniform(0.75, 1.15))
clearance = lambda x, z: (lambda q: q[0] - WALL[q[1]])(tree_all.query(np.c_[np.atleast_1d(x), np.atleast_1d(z)]))
for k, (x, z, y, rr) in enumerate(pillars):
    t = np.arange(12) / 12 * 6.283; foot = max(float(ground(x + (rr + 2) * np.sin(t), z + (rr + 2) * np.cos(t)).min()), WATER - 1) - 2.5; tall = y + 0.6 - foot; stand(f'Pilastro {k % 4 + 1}', x, foot + tall / 2, z, rng.uniform(0, 6.28), rr / 9.6, tall / 40)
    for a in rng.uniform(0, 6.28, 5): q = (x + np.sin(a) * (rr + 1), z + np.cos(a) * (rr + 1)); sz = rng.uniform(1.0, 2.2); (clearance(*q)[0] > sz + 0.6) and rock_at(q[0], max(float(ground(*q)), float(level(*q)[0]) - 0.5), q[1], sz)
wet = cKDTree(np.concatenate([f_[0] for f_ in falls])); steep_ = np.where((abs(un[:, 1]) < 0.5) & ~roof_)[0]; e = clearance(mid[steep_, 0], mid[steep_, 2]); steep_ = steep_[(e > 4) & (e < 55)]; pick = rng.choice(steep_, 14000, p=area[steep_] / area[steep_].sum()); done = np.zeros((0, 3)); slabs = 0
for i in pick:
    q, n = mid[i], un[i]; yaw = np.arctan2(n[0], n[2]); f_ = np.array([np.sin(yaw), 0, np.cos(yaw)]); t = np.array([f_[2], 0, -f_[0]])
    if slabs >= 620: break
    if len(done) and np.linalg.norm((done - q) * [1, 1.15, 1], axis=1).min() < 8.2: continue
    lv = float(level(q[0], q[2])[0]); up_ = float(ground(q[0] - f_[0] * 5, q[2] - f_[2] * 5)); sz = min(rng.uniform(0.65, 1.1), (up_ + 1.5 - q[1]) / 5.5)
    if sz < 0.42 or q[1] < lv + 1 or wet.query(q)[0] < 6.5 * sz + 1.5: continue
    ends = np.array([q + t * k * 6.5 * sz + f_ * 1.8 for k in (-1, 0, 1)])
    if clearance(ends[:, 0], ends[:, 2]).min() < 1.6 or (np.hypot(TX - q[0], TZ - q[2]) < 14).any() and inside((TUNNEL[0] - 6, TUNNEL[1] + 6))[tree_all.query([q[0], q[2]])[1]]: continue
    done = np.r_[done, q[None]]; slabs += 1; stand(f'Parete {rng.integers(1, 7)}', *(q - f_ * 0.5), yaw, sz, sz * rng.uniform(0.9, 1.1))
shore = 0
for x, z in np.c_[rng.uniform(X0 + 20, X1 - 20, 60000), rng.uniform(Z0 + 20, Z1 - 20, 60000)]:
    y = ground(x, z); lv = float(level(x, z)[0]); sz = rng.uniform(0.5, 1.1) * rng.choice([1, 1.7], p=[0.8, 0.2])
    if shore < 620 and abs(y - lv) < 1.3 and sz + 0.5 < clearance(x, z)[0] < 45 and abs(low_at(x, z, y + 5) - y) < 3.5: shore += 1; rock_at(x, max(y, lv - 0.5) - 0.1 * sz, z, sz)
for k, q in enumerate(foam): (k % 2 == 0 and clearance(q[0], q[2])[0] > 2.4) and rock_at(q[0] + rng.uniform(-1, 1), q[1] - 0.1, q[2] + rng.uniform(-1, 1), rng.uniform(0.8, 1.7))
for x, z, face, w in CLIFFS: # massi ai due lati di ogni bocca
    for sd in (-1, 1): a, b = x + np.cos(face) * sd * (w / 2 + 1.2) + np.sin(face) * 3, z - np.sin(face) * sd * (w / 2 + 1.2) + np.cos(face) * 3; clearance(a, b)[0] > 4 and rock_at(a, float(ground(a, b)) + 0.4, b, rng.uniform(1.6, 2.7))
for r_ in (HANG, HIGH, LOW):
    for d in (r_[0] - 0.5, r_[1] + 0.5):
        for sd in (-1, 1): q = at(d, sd * (float(wide(d, WALL)) + 2.5)); stand('Spalla', *q, np.arctan2(HX[int(d / STEP) % N], HZ[int(d / STEP) % N]), 1)
for d in (*np.arange(TUNNEL[0] - 14, TUNNEL[0] + 6, 3.0), *np.arange(TUNNEL[1] - 6, TUNNEL[1] + 15, 3.0)): # arco di massi alle bocche del tunnel
    w = float(wide(d, WALL)) + 2.4
    for t in np.linspace(-1, 1, 11): h_ = 14.5 * np.sqrt(max(0.12, 1 - 0.75 * abs(t) ** 2.6)); sz = rng.uniform(1.7, 2.5); q = at(d, t * (w + sz * 0.8)); rock_at(q[0], q[1] + h_ + sz * 0.75, q[2], sz)
    for sd in (-1, 1):
        for h_ in (0.4, 4.0): q = at(d, sd * (w + 2.0)); rock_at(q[0], q[1] + h_, q[2], rng.uniform(1.6, 2.1))
print('scolpiti', {k: len(v) for k, v in sculpted.items()}, flush=True)
places['Schiuma'] = foam

# ---------------------------------------------------------------- lontananza: anello di terra e montagne a gradoni
def outer():
    r = np.concatenate([[0, 1], np.geomspace(1.12, 5.2, 34)]); an = np.linspace(0, 2 * np.pi, 193)[:-1]; cx, cz, hx, hz = (X0 + X1) / 2, (Z0 + Z1) / 2, (X1 - X0) / 2 - 8, (Z1 - Z0) / 2 - 8; p = []
    sq = 1 / np.maximum(abs(np.cos(an)), abs(np.sin(an))); r = r[1:]
    seeds = rng.uniform(0, 6.28, 12)
    for i, k in enumerate(r):
        round_ = ease((k - 1) / 1.2); rad = sq * (1 - round_) + 1.15 * round_; x = cx + np.cos(an) * hx * k * rad; z = cz + np.sin(an) * hz * k * rad
        if i == 0: y = ground(np.clip(x, X0 + 8, X1 - 8), np.clip(z, Z0 + 8, Z1 - 8)) - 1.5
        else:
            m = sum(np.sin(an * (2 + j) + seeds[j] + k * 1.3) / (1 + j * 0.4) for j in range(9)); q = 24 + 14 * np.sin(x * 0.006 + 1) * np.cos(z * 0.007) + 38 * ease((k - 1.02) / 0.3) + np.maximum(0, m + 0.3) * 235 * ease((k - 1.2) / 0.9) + rng.normal(0, 3 + 9 * ease(k - 1.3), len(an)) + 34 * ease((k - 1.5) / 0.8) * np.abs(np.sin(an * 23 + seeds[3])) * np.sin(an * 9 + k); y = np.floor(q / 38) * 38 * 0.7 + q * 0.3 if k > 1.15 else q
        p.append(np.c_[x, y, z])
    p = np.array(p); a, b = p.shape[:2]; i, j = np.meshgrid(np.arange(a - 1), np.arange(b), indexing='ij'); q = i * b + j; e = i * b + (j + 1) % b; f = np.stack([q, e, q + b, e, e + b, q + b], -1).reshape(-1, 3); P2 = p.reshape(-1, 3); t = P2[f]; n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    if n[:, 1].mean() < 0: f = f[:, ::-1]; t = P2[f]; n = -n
    n /= np.linalg.norm(n, axis=1)[:, None]; steep = n[:, 1] < 0.86; c = np.where(steep[:, None], stone(t.mean(1) * [1, 0.32, 1], n) * 0.86, np.where((t.mean(1)[:, 1] > 90)[:, None], hexa('#e6dcb4'), hexa('#d9cfa6') * (0.85 + 0.3 * rng.random(len(n))[:, None]))); pile = Pile(); pile.flat(P2, f, c, np.repeat(np.where(steep, LAY['roccia'], np.where(t.mean(1)[:, 1] > 90, LAY['erba'], LAY['verde'])), 3)); return pile
far = outer(); rough = [[round(float(v), 2) for v in (x, y - 0.6, z, r, s, s * 1.1)] for x, y, z, r, s in zip(*[np.zeros(0)] * 5)]

# ---------------------------------------------------------------- scrittura
blob = bytearray(); info = dict(blocchi=[], tipi=[], gioco=[], foto=[], piccoli=[], acqua=[], strati=[])
def put(a):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return o
def store(p, n, c, l, f, u=None, r=None, centre=None):
    c0 = (p.min(0) + p.max(0)) / 2 if centre is None else centre; c0 = np.round(c0 * 256) / 256; r = float(max(abs(p - c0).max(), 0.01)) * 1.0001 if r is None else r; q = np.zeros((len(p), 4), np.int16); q[:, :3] = np.round((p - c0) / r * 32767); m = np.zeros((len(p), 4), np.int8); m[:, :3] = np.round(n / np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None] * 127); k = np.zeros((len(p), 4), np.uint8); k[:, :3] = np.round(np.clip(c, 0, 1) * 255); k[:, 3] = l
    w = len(p) > 65000; d = dict(c=[float(v) for v in c0], r=r, v=len(p), p=put(q), n=put(m), k=put(k))
    if u is not None: d['u'] = put(u.astype(np.float32))
    d['i'] = put(f.astype(np.uint32 if w else np.uint16)); d['m'] = int(f.size); d['w'] = w; return d
def tiles(pile, cls, cast, size, uv=False):
    p, n, c, l, u, f = pile.all(); g = np.floor(p[f].mean(1)[:, [0, 2]] / size).astype(int); order = np.lexsort(g.T); g, f = g[order], f[order]; cut = np.r_[0, np.where(np.any(np.diff(g, axis=0), axis=1))[0] + 1, len(f)]
    for a, b in zip(cut[:-1], cut[1:]): used, inv = np.unique(f[a:b], return_inverse=True); info['blocchi'].append(dict(store(p[used], n[used], c[used], l[used], inv.reshape(-1, 3), u[used] if uv else None), cast=cast, cl=cls))
tiles(piles['terra'], 'base', True, 130); tiles(piles['strada'], 'base', True, 200, True); tiles(piles['base'], 'mid', True, 110); tiles(far, 'lontano', False, 1e6)
for name, l in places.items():
    if not l: continue
    d = kinds.get(name) or next(x for x in INFO['tipi'] if x['nome'] == name); m = piece(d); lay = OLDLAY[m['l']]; c = m['c'].copy()
    if name.startswith('Albero') and name.split()[2] == '5': lay = np.where(lay == LAY['oliva'], LAY['verde'], lay)   # tanti alberi verdi, fra quelli d'autunno
    e = store(m['p'], m['n'], c, lay, m['f']); e.update(nome=name, l=l, **({'cut': d['cut']} if d.get('cut') else {}), **({'albero': True} if d.get('albero') else {})); info['tipi'].append(e)
for name, l in sculpted.items():
    p, n, c, lay, f, k = [], [], [], [], [], 0
    for q in SCULPT[name]:
        if name.startswith('Paletto'): base_, lay_ = np.broadcast_to(hexa('#f0dcc4'), q['p'].shape), np.full(len(q['p']), LAY['legno'])
        else: base_ = stone(q['p'] + [0, 14, 0], q['n']) if name[0] == 'P' else np.broadcast_to(hexa('#c4b59a'), q['p'].shape); lay_ = np.where((q['n'][:, 1] > 0.74) & (name != 'Spalla') & (name[:5] != 'Masso' or int(name[-1]) > 3), LAY['muschio'], LAY['roccia']); base_ = np.where((lay_ == LAY['muschio'])[:, None], hexa('#dcebcf'), base_)
        p.append(q['p']); n.append(q['n']); c.append(base_ * q['o'][:, None]); lay.append(lay_); f.append(q['f'] + k); k += len(q['p'])
    # lo strato non si puo' mescolare dentro un triangolo: ogni faccia prende quello del primo vertice, sdoppiando dove serve
    p, n, c, lay, f = map(np.concatenate, (p, n, c, lay, f)); cut = len(SCULPT[name][0]['f']) * 3; fl = np.where((lay[f] == LAY['muschio']).sum(1) >= 2, LAY['muschio'], np.where(name == 'Paletto', LAY['legno'], LAY['roccia'])); key = f.reshape(-1) * 64 + np.repeat(fl, 3); u_, inv = np.unique(key, return_inverse=True); v = u_ // 64
    e = store(p[v], n[v], c[v], u_ % 64, inv.reshape(-1, 3)); e.update(nome=name, l=l, cut=int(cut)); info['tipi'].append(e)
for d in INFO['foto']:
    if d['f'] == 'cascata': continue
    m = piece(d); info['foto'].append(dict(store(m['p'] + shift, m['n'], m['c'], m['l'], m['f'], m['u']), f=d['f']))
for name, many in (('cascata', falls), ('lago', canals)):
    p, n, u, f, k = [], [], [], [], 0
    for a, b, c, d in many: p.append(a); n.append(b); u.append(c); f.append(d + k); k += len(a)
    p, n, u, f = map(np.concatenate, (p, n, u, f)); info['foto'].append(dict(store(p, n, np.ones((len(p), 3)), np.zeros(len(p), int), f, u), f=name))
info['salti'] = SA.firma
info['acqua'] = [[(X0 + X1) / 2, WATER, (Z0 + Z1) / 2, X1 - X0 - 40, Z1 - Z0 - 40]] + [[round(x, 2), round(y, 2), round(z, 2), round(rr + 3.5, 2), 0] for x, z, rr, y in pools] # altezza 0: laghetto tondo, il quarto numero e' il raggio
# erba, fiori e foglie cadute
for d in INFO['piccoli']:
    m = piece(d); q = []; want = {'erba': 9000, 'fiori': 900, 'foglie': 3500}[d['nome']]; tone = [t[5] for t in d['l'] if len(t) > 5 and t[5]]
    s = rng.uniform(0, L, want * 3); w = wide(s, WALL); h = wide(s, HALF); sd = rng.choice([-1, 1], len(s)); o = np.where(rng.random(len(s)) < 0.6, rng.uniform(0, 1, len(s)) * w, w + rng.uniform(0, 5, len(s))) if d['nome'] == 'foglie' else w + 1.4 + rng.exponential(5, len(s)); P3 = at(s, sd * o); i = (s / STEP).astype(int) % N; y = np.where(o < w, P3[:, 1] + 0.03, ground(P3[:, 0], P3[:, 2])); ok = (~AIR[i] | (o < w)) & ~CAVE[i] & ((o < w) | ((flatness(P3[:, 0], P3[:, 2]) < 0.5) & (y > WATER + 1) & dry(P3[:, 0], P3[:, 2], y) & (tree_all.query(P3[:, [0, 2]])[0] > WALL[i] + 0.4)))
    for t in np.where(ok)[0][:want]:
        if o[t] > w[t] and abs(low_at(P3[t, 0], P3[t, 2], y[t] + 5) - y[t]) > 3.2: continue
        q.append([round(float(P3[t, 0]), 2), round(float(y[t]), 2), round(float(P3[t, 2]), 2), round(float(rng.uniform(0, 6.2)), 2), round(float(rng.choice([r[4] for r in d['l'][:200]])), 2), str(rng.choice(tone)) if tone else '#ffffff'])
    if d['nome'] == 'erba': # canne alte a riva
        for x, z in np.c_[rng.uniform(X0 + 20, X1 - 20, 60000), rng.uniform(Z0 + 20, Z1 - 20, 60000)]:
            y = ground(x, z); e = edge[int((x - X0) / G), int((z - Z0) / G)]
            if WATER - 1.6 < y < WATER + 0.7 and 4 < e < 50 and len(q) < want + 2600: q.append([round(x, 2), round(max(y, WATER - 0.4), 2), round(z, 2), round(float(rng.uniform(0, 6.2)), 2), round(float(rng.uniform(2.2, 3.8)), 2), str(rng.choice(['#8fbf6a', '#a9cf7c', '#6fae7e']))])
    e = store(m['p'], m['n'], m['c'], OLDLAY[m['l']], m['f']); e.update(nome=d['nome'], l=q); info['piccoli'].append(e)
# personaggi e piante che il gioco ha gia'
for g in INFO['gioco']:
    l = [[round(q[0] + START[0], 2), q[1], round(q[2] + START[2], 2), *q[3:]] for q in g['l'] if abs(q[0]) < 46 and -62 < q[2] < 52] if g['a'] == 'folla' else []
    tint = [q[6] for q in g['l'] if len(q) > 6]
    more = {'Felce': (420, 2.2, 14, (0.9, 1.7)), 'Cespuglio': (190, 3, 14, (1.0, 1.9)), 'Sasso': (90, 2.6, 16, (1.0, 2.8)), 'Amanita': (90, 4, 16, (3, 8))}.get(g['p'])
    if more: l += [q + [str(rng.choice(tint))] for q in scatter(g['p'], *more)]
    if g['p'] == 'Nuvola': l = [[q[0] - 100, q[1], q[2], *q[3:]] for q in g['l']]
    info['gioco'].append(dict(a=g['a'], p=g['p'], l=l))

# ---------------------------------------------------------------- immagini dei materiali
def pic(n): import io; return np.asarray(Image.open(io.BytesIO(ALB[n])).convert('RGB').resize((1024, 1024), Image.LANCZOS)).astype(float) / 255
def tint_to(a, mean, sat=1.0, k=1.0): g = a.mean((0, 1)); d = a - g; return np.clip(np.asarray(mean) + d * sat * k, 0, 1)
def grain(seed, cells, amp):
    r = np.random.default_rng(seed); o = np.zeros((1024, 1024))
    for (cx, cy), a in zip(cells, amp): g = r.random((cy + 1, cx + 1)); g[-1], g[:, -1] = g[0], g[:, 0]; o += a * (ndi.zoom(g, (1024 / (cy + 1), 1024 / (cx + 1)), order=1)[:1024, :1024] - 0.5)
    return o
def roadpic(n):
    a = pic(n); green = ease((a[..., 1] - a[..., 0] + 0.02) / 0.1)[..., None]; way = tint_to(a, hexa('#c39a78'), 0.8, 0.9) * (1 + grain(3, ((40, 40), (160, 160)), (0.12, 0.12)))[..., None]; return way * (1 - green) + np.clip(a * [0.72, 0.86, 0.7], 0, 1) * green
def boards(seed):
    r = np.random.default_rng(seed); a = pic('strato20.webp').transpose(1, 0, 2); out = np.zeros_like(a); n = 16; h = 1024 // n
    for k in range(n): s = r.integers(0, 900); t = np.roll(a, s, 1)[r.integers(0, 900):][:h]; t = t if len(t) == h else a[:h]; out[k * h:(k + 1) * h] = t * (0.80 + 0.26 * r.random()) * [1, 0.98 + 0.04 * r.random(), 0.96]
    y = np.arange(1024) % h; gapy = np.minimum(y, h - 1 - y); out *= (0.30 + 0.70 * ease(gapy / 5))[:, None, None]
    for k in range(n):
        for x in (60, 520, 960): yy2, xx2 = np.ogrid[:1024, :1024]; m = (yy2 - (k + 0.5) * h) ** 2 + (xx2 - x) ** 2 < 36; out[m] *= 0.35
    return out
rock = pic('strato12.webp'); g = rock.mean(2, keepdims=True); rock_new = np.clip(0.80 + (g - g.mean()) * 1.7 + grain(5, ((3, 40), (6, 110)), (0.16, 0.10))[..., None], 0, 1) * [1.0, 0.96, 0.91]
imgs = dict(strada=roadpic('strato00.webp'), strada2=roadpic('strato01.webp'), assi=boards(1), assi2=boards(2), roccia=rock_new, erba=np.clip(pic('strato10.webp') * [0.93, 1.0, 0.85], 0, 1), muschio=np.clip(pic('strato11.webp') * [0.95, 0.98, 0.8], 0, 1), arancio=pic('strato13.webp'), ambra=pic('strato14.webp'), rosso=pic('strato15.webp'), giallo=pic('strato16.webp'), oliva=pic('strato17.webp'), verde=np.clip(pic('strato17.webp') @ np.array([[0.42, 0.14, 0.05], [0.08, 0.70, 0.22], [0.0, 0.0, 0.5]]), 0, 1), legno=pic('strato18.webp'), legnoscuro=pic('strato19.webp') * 0.6, legnochiaro=pic('strato20.webp'), corteccia=pic('strato09.webp'), panna=pic('strato24.webp'), amanita=pic('strato25.webp'), roccia2=rock)
SIZE = dict(strada=[25, 50, True, 0.86, 1.5, 0], strada2=[25, 50, False, 0.86, 1.5, 0], assi=[14, 12, True, 0.72, 1.5, 0], assi2=[14, 12, False, 0.72, 1.5, 0], roccia=[44, 34, False, 0.86, 2.4, 0], erba=[48, 48, False, 0.95, 1.1, 0.15], muschio=[16, 16, False, 0.96, 1.4, 0.2], legno=[8, 24, False, 0.6, 1.4, 0], legnoscuro=[8, 24, False, 0.6, 1.4, 0], legnochiaro=[8, 24, False, 0.6, 1.4, 0], corteccia=[16, 32, False, 0.88, 2.2, 0], panna=[8, 16, False, 0.6, 0.8, 0.4], amanita=[4, 4, False, 0.24, 0.5, 0.7], roccia2=[40, 30, False, 0.74, 2.4, 0])
photo = lambda n: np.asarray(Image.open(f'{BL}/{n}.png').convert('RGB').crop((7, 7, 1017, 1017)).resize((1024, 1024), Image.LANCZOS)).astype(float) / 255   # fotografati dai modelli di Blender
for n in ('roccia', 'erba', 'muschio', 'assi', 'assi2', 'legno', 'strada', 'strada2', 'ghiaia'): imgs[n] = photo(n)
imgs['strada'] = np.clip(imgs['strada'] * [1.06, 1.0, 0.94], 0, 1); imgs['strada2'] = np.clip(imgs['strada2'] * [1.06, 1.0, 0.94], 0, 1); k_ = np.clip(1 - np.arange(1024) / 110, 0, 1)[None, :, None]; k_ = k_ * k_ * (3 - 2 * k_); imgs['strada2'] = imgs['strada'] * k_ + imgs['strada2'] * (1 - k_)   # le due meta' della strada si incontrano al centro senza riga
imgs['legnoscuro'] = photo('legno') * [0.52, 0.48, 0.46]; imgs['roccia2'] = photo('roccia') * [0.62, 0.68, 0.66]
SIZE.update(roccia=[19, 19, False, 0.86, 1.7, 0], roccia2=[19, 19, False, 0.7, 1.7, 0], erba=[9, 9, False, 0.95, 1.0, 0.15], muschio=[6, 6, False, 0.96, 1.0, 0.2], legno=[4, 12, False, 0.66, 1.2, 0], legnoscuro=[4, 12, False, 0.7, 1.2, 0], ghiaia=[5, 5, False, 0.9, 1, 0])
FINE = {'roccia', 'erba', 'muschio', 'assi', 'assi2', 'strada', 'strada2', 'ghiaia'}
for i, n in enumerate(LAY): Image.fromarray((np.clip(imgs[n], 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/strato{i:02d}.webp', quality=66 if n in FINE else 50, method=6); info['strati'].append(SIZE.get(n, [24, 24, False, 0.9, 1.7, 1]))
for n in ('foto1.webp', 'foto2.webp', 'foto3.webp', 'foto4.webp'): open(f'{OUT}/{n}', 'wb').write(ALB[n])
json.dump(info, open(f'{OUT}/gola.json', 'w'), separators=(',', ':')); open(f'{OUT}/gola.bin', 'wb').write(blob)
tri = lambda k: sum(b['m'] // 3 for b in info['blocchi'] if b['cl'] == k); print('blocchi', len(info['blocchi']), {k: tri(k) for k in ('base', 'mid', 'lontano')}, 'bin', round(len(blob) / 1e6, 2), 'MB')
