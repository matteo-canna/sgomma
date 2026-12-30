"""In fondo al mare e Il cuore della Terra sul mappamondo di Pianeta Terra, in miniatura: la baia col porto, il galeone, la piovra e il gorgo; il vulcano col cuore che batte dentro, la voragine, la giungla e la trivella.
Uso: python3 modelli/terra/pianeta.py <pianeta con Grande albero e La gola> src/pianeti/foresta      (il pianeta di prima: git show 16ee478:src/pianeti/foresta/<file>, oppure quello rifatto da modelli/gola_pianeta.py)
Serve: numpy scipy pillow. Dopo: node scripts/lontani.mjs. Tutto e' in radianti: `a` verso est, `b` verso nord dal centro della zona; le quote `h` sono frazioni del raggio, 0 e' il pelo dell'acqua."""
import base64, json, math, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

PRIMA, OUT = sys.argv[1:3]; ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); D = json.load(open(f'{PRIMA}/pianeta.json')); BASSO, ALTO = D['alto']; assert len(D.get('altre', [])) == 1, 'serve il pianeta con due mappe'
ease = lambda v: (lambda t: t * t * (3 - 2 * t))(np.clip(v, 0, 1)); B64 = lambda s, t: np.frombuffer(base64.b64decode(s), t); testo = lambda v: base64.b64encode(v.tobytes()).decode(); FOGLI = {}
def assi(lat, lon): la, lo = math.radians(lat), math.radians(lon); B = np.array([math.cos(la) * math.sin(lo), math.sin(la), math.cos(la) * math.cos(lo)]); E = np.array([math.cos(lo), 0, -math.sin(lo)]); return B, E, np.cross(B, E)
def dove(P, q): r = np.linalg.norm(P, axis=-1); p = P / r[..., None]; g = np.arccos(np.clip(p @ q[0], -1, 1)); a, b = p @ q[1], p @ q[2]; k = g / np.maximum(1e-6, np.hypot(a, b)); return a * k, b * k, g, r
def foglio(nome, modo):
    if nome in FOGLI: return FOGLI[nome]
    return np.asarray(Image.open(f'{PRIMA}/{nome}.webp').convert(modo)).astype(float)
def leggi(im, u, v, giro): h, w = im.shape[:2]; c = [v * h - .5, u * w - .5]; f = lambda x: ndi.map_coordinates(np.pad(x, ((1, 1), (1, 1)), mode='wrap') if giro else x, [np.clip(c[0], 0, h - 1) + giro, c[1] + giro], order=1, mode='nearest'); return f(im) if im.ndim == 2 else np.stack([f(im[..., k]) for k in range(3)], -1)
def sotto(PP, globo, nomi, modo): # il pianeta com'e' adesso: il globo, e sopra le zone che ci sono gia'
    out = leggi(foglio(globo, modo), np.arctan2(PP[..., 0], PP[..., 2]) / (2 * math.pi) + .5, .5 - np.arcsin(PP[..., 1] / np.linalg.norm(PP, axis=-1)) / math.pi, 1)
    for (lat, lon, s), nome in zip([D['mappa'], *D['altre']], nomi): a, b, r, _ = dove(PP, assi(lat, lon)); w = 1 - ease((r - s * .84) / (s * .13)); q = leggi(foglio(nome, modo), .5 + a / s / 2, .5 - b / s / 2, 0); w = w if out.ndim == 2 else w[..., None]; out = out * (1 - w) + q * w
    return out
def apri(d): return B64(d['v'], '<i2').reshape(3, -1).T / 32767 * d['s'], np.cumsum(B64(d['i'], '<i2').astype(int)).reshape(-1, 3)
def chiudi(v, i, **more): s = round(float(np.abs(v).max()) * 1.0001, 6); d = np.diff(i.ravel(), prepend=0); assert np.abs(d).max() < 32768; return dict(s=s, v=testo(np.round(v / s * 32767).astype('<i2').T.copy()), **{k: testo(np.round(w).astype('u1').T.copy()) for k, w in more.items()}, i=testo(d.astype('<i2')))
VERDI, CALDI = [(70, 128, 56), (92, 150, 62), (56, 112, 60), (118, 164, 70)], [(238, 186, 70), (232, 150, 48), (214, 92, 34)]; SELV = ('tondo', 'nuvola', 'ombrello', 'alto'); S = 1024

class Zona:
    """Un quadrato di 2·span teso sulla sfera, con la pista vera del gioco dentro un cerchio di raggio `raggio`."""
    def __init__(s, id, numero, lat, lon, span, raggio, seme):
        s.id, s.numero, s.lat, s.lon, s.span, s.q = id, numero, lat, lon, span, assi(lat, lon); s.rs = np.random.RandomState(seme); s.dentro = raggio + .055
        T = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import {{ makeTrack }} from './src/game/track.js'; import {{ trackById }} from './src/game/tracks.js'; const t = makeTrack(trackById('{id}')); console.log(JSON.stringify({{ x: [...t.x], z: [...t.z], y: [...t.hy], tx: [...t.tx], tz: [...t.tz], w: [...t.walls], step: t.step }}))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
        s.X, s.Z, s.Y, s.TX, s.TZ, s.W = (np.array(T[k]) for k in ('x', 'z', 'y', 'tx', 'tz', 'w')); s.n, s.step = len(s.X), T['step']; s.mx, s.mz = (s.X.max() + s.X.min()) / 2, (s.Z.max() + s.Z.min()) / 2; s.sc = raggio / (np.hypot(s.X - s.mx, s.Z - s.mz) + s.W * 1.2).max()
        s.PA, s.PB, s.PW = *s.ab(s.X, s.Z), s.W * s.sc * 1.2; s.RA, s.RB = -s.TZ, -s.TX; s.M = np.arange(s.n) * s.step; s.albero = cKDTree(np.c_[s.PA, s.PB]); s.PH = np.zeros(s.n); s.pezzi, s.nuovi, s.cad, s.luci = [], {k: [] for k in D['posti']}, [], []
        g = (np.arange(S) + .5) / S; U, V = np.meshgrid(g, g); s.GA, s.GB = (U - .5) * 2 * span, (.5 - V) * 2 * span; s.R = np.hypot(s.GA, s.GB); s.px = 2 * span / S; PP = s.punto(s.GA, s.GB, 0.); nomi = ['mappa', *[f'mappa-{i + 2}' for i in range(len(D['altre']))]], ['rilievo-mappa', *[f'rilievo-{i + 2}' for i in range(len(D['altre']))]]
        s.quota0 = ndi.gaussian_filter(sotto(PP, 'rilievo', nomi[1], 'L') / 255 * (ALTO - BASSO) + BASSO, 3); s.tinta0 = sotto(PP, 'terra', nomi[0], 'RGB'); s.rumore = lambda sg, k: (lambda v: v / v.std())(ndi.gaussian_filter(np.random.RandomState(seme * 100 + k).randn(S, S), sg)); s.fine, s.grana, s.chiazze = s.rumore(2.2, 1), s.rumore(8, 2), s.rumore(26, 3)
        s.fuori = ease((s.R - raggio * 1.03) / (span * .97 - raggio * 1.03) * 1.15); s.d, i = s.albero.query(np.c_[s.GA.ravel(), s.GB.ravel()]); s.d, s.i = s.d.reshape(S, S), i.reshape(S, S)
    def ab(s, x, z): return (np.asarray(x, float) - s.mx) * s.sc, -(np.asarray(z, float) - s.mz) * s.sc
    def punto(s, a, b, h): B, E, N = s.q; a, b, h = np.broadcast_arrays(*(np.asarray(v, float) for v in (a, b, h))); r = np.hypot(a, b); k = np.where(r > 1e-6, np.sin(r) / np.maximum(r, 1e-6), 1.); return (np.cos(r)[..., None] * B + (a * k)[..., None] * E + (b * k)[..., None] * N) * (1 + h)[..., None]
    def lungo(s, d, lat=0., alto=0.): i = np.round(np.asarray(d, float) / s.step).astype(int) % s.n; w = s.PW[i] * lat; return s.PA[i] + s.RA[i] * w, s.PB[i] + s.RB[i] * w, s.PH[i] + alto
    def tinta(s, c, k1=7, k2=6): return np.array(c, float) + (s.fine * k1 + s.grana * k2)[..., None]
    def quota(s, a, b): return ndi.map_coordinates(s.alt, [np.atleast_1d((.5 - np.asarray(b) / s.span / 2) * S - .5), np.atleast_1d((np.asarray(a) / s.span / 2 + .5) * S - .5)], order=1, mode='nearest')
    def nastro_dipinto(s, out, tratti, bordo, luce=1.): # la strada vista dall'alto: prima i pezzi piu' bassi, poi quelli che ci passano sopra
        ordine = sorted(tratti, key=lambda q: s.Y[(s.M >= q[0]) & (s.M < q[1])].mean())
        for d0, d1, c in ordine:
            k = np.where((s.M >= d0 - 3) & (s.M <= d1 + 3))[0]; d, i = cKDTree(np.c_[s.PA, s.PB][k]).query(np.c_[s.GA.ravel(), s.GB.ravel()], distance_upper_bound=.05); i = k[np.minimum(i, len(k) - 1)].reshape(S, S); d = np.where(np.isfinite(d), d, 9.).reshape(S, S); w = s.PW[i]
            out = out * (1 - (np.clip(1.6 - d / w, 0, 1) * (d < w * 1.6) * .34 * luce)[..., None]); out = sopra(out, s.tinta(bordo, 8, 5), (w * 1.16 - d) / (1.5 * s.px) + .5); out = sopra(out, s.tinta(c, 9, 6) * (1 - .22 * ease((d - w * .74) / (w * .2)))[..., None], (w * .94 - d) / (1.5 * s.px) + .5)
        return out
    # --- forme
    def metti(s, P, C, I, su=1): # `su`: 1 = la faccia guarda il cielo, -1 = il suolo, 0 = forma chiusa
        P = np.asarray(P, float).reshape(-1, 3); I = np.asarray(I, int).reshape(-1, 3); t = P[I]; nn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); m = t.mean(1); v = (nn * m).sum() * su if su else (nn * (m - P.mean(0))).sum(); I = I[:, ::-1] if v < 0 else I; C = np.broadcast_to(np.asarray(C, float), (len(P), 3)); s.pezzi.append((P, np.c_[np.clip(C, 0, 255), np.zeros(len(P))], I))
    def griglia(s, P, C, chiusa=False, su=1): r, c = P.shape[:2]; i = np.arange(r * c).reshape(r, c); i = np.c_[i, i[:, :1]] if chiusa else i; q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, :-1], i[1:, 1:], i[:-1, 1:]], -1); s.metti(P, np.broadcast_to(np.asarray(C, float), (r, c, 3)).reshape(-1, 3) if np.ndim(C) > 1 else C, q, su)
    def var(s, c, dim, k=9): return np.asarray(c, float) + s.rs.randn(*dim, 1) * k
    def tubo(s, C, r, c, lati=6): # C: punti (a, b, h)
        C = np.asarray(C, float); P = s.punto(*C.T); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; u = np.cross(T, P.mean(0)); u = np.where(np.linalg.norm(u, axis=1)[:, None] < 1e-5, np.cross(T, s.q[1]), u); u /= np.linalg.norm(u, axis=1)[:, None]; v = np.cross(T, u); g = np.linspace(0, 2 * math.pi, lati, endpoint=False); r = np.broadcast_to(r, len(C)).astype(float)
        s.griglia(P[:, None] + (u[:, None] * np.cos(g)[None, :, None] + v[:, None] * np.sin(g)[None, :, None]) * r[:, None, None], s.var(c, (len(C), lati), 7) if np.ndim(c) == 1 else np.asarray(c, float)[:, None], True, 0)
    def tornio(s, a, b, prof, c, lati=8, incl=(0, 0)): # prof: [(raggio, quota)]; incl: quanto si sposta in alto
        g = np.linspace(0, 2 * math.pi, lati, endpoint=False)[None]; r, h = (np.array(v, float)[:, None] for v in zip(*prof)); k = (h - h[0]) / max(1e-6, float(np.ptp(h))); s.griglia(s.punto(a + r * np.cos(g) + incl[0] * k, b + r * np.sin(g) + incl[1] * k, h + 0 * g), s.var(c, (len(prof), lati), 6) if np.ndim(c) == 1 else np.asarray(c, float)[:, None], True, 0)
    def palla(s, a, b, h, r, c, schiaccia=1., lati=9): t = np.linspace(.05, math.pi - .05, 6); s.tornio(a, b, [(r * math.sin(v), h - r * schiaccia * math.cos(v)) for v in t], c, lati)
    def scatola(s, a, b, h0, h1, la, lb, giro, c, punta=0.): # `punta`: il tetto si stringe
        co, si = math.cos(giro), math.sin(giro); P = [(x, y, z) for z, k in ((h0, 1.), (h1, 1. - punta)) for x, y in ((-la, -lb * k), (la, -lb * k), (la, lb * k), (-la, lb * k))]; P = np.array(P); s.metti(s.punto(a + P[:, 0] * co - P[:, 1] * si, b + P[:, 0] * si + P[:, 1] * co, P[:, 2]), s.var(c, (8,), 6), [(0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7), (4, 5, 6), (4, 6, 7), (0, 2, 1), (0, 3, 2)], 0)
    def casa(s, a, b, h, r, giro, muro, tetto): s.scatola(a, b, h - .004, h + r * 1.1, r, r * .8, giro, muro); s.scatola(a, b, h + r * 1.05, h + r * 1.95, r * 1.15, r * .95, giro, tetto, .96)
    def strada(s, d0, d1, c, bordo, passo=8, pancia=True): # la strada in rilievo, dove sta all'aria
        d = np.linspace(d0, d1, max(2, int((d1 - d0) / passo) + 1)); L = np.array([-1.08, -1.0, -.9, .9, 1.0, 1.08])[None]; H = np.array([.0005, .0045, .0012, .0012, .0045, .0005])[None]; a, b, h = s.lungo(d[:, None], L, H); C = np.array([bordo, bordo, c, c, bordo, bordo], float)[None] * (1 - .14 * (np.arange(len(d)) % 2))[:, None, None] + s.rs.randn(len(d), 1, 1) * 5; s.griglia(s.punto(a, b, h), C)
        if pancia: a, b, h = s.lungo(d[:, None], np.array([[-1.08, -.8, .8, 1.08]]), np.array([[.0005, -.006, -.006, .0005]])); s.griglia(s.punto(a, b, h), np.array(bordo, float) * .55, False, -1)
    def palma(s, a, b, h, k=1.):
        e = s.rs.uniform(-.004, .004, 2); s.tubo([[a, b, h - .003], [a + e[0] * .5, b + e[1] * .5, h + .014 * k], [a + e[0], b + e[1], h + .026 * k]], [.0026 * k, .0019 * k, .0014 * k], (150, 104, 62), 5)
        for g in np.arange(6) * 1.047 + s.rs.uniform(0, 1): t = np.array([0, .5, 1.])[:, None]; w = np.array([[-1, 0, 1]]) * np.array([[.0012], [.0040], [.0004]]) * k; L = .017 * k; x, y = t * L * math.cos(g) - w * math.sin(g), t * L * math.sin(g) + w * math.cos(g); P = s.punto(a + e[0] + x, b + e[1] + y, h + .026 * k + .004 * k * np.sin(t * 2.6) - .009 * k * t * t - np.abs(w) * .3); C = s.var((92, 158, 56), (3, 3), 10); s.griglia(P, C); s.griglia(P * .9997, C * .7, False, -1)
    def riga(s, a, b, h, m, sy, c): return [*(s.punto(a, b, h) / 1.7 * 32767), s.rs.uniform(-1, 1) * 32767, m * 2 * 32767, sy * 2 * 32767, *c]
    def bosco(s, quanti, dove_ok, passo, colori, modelli): # gli stessi alberi del resto del pianeta
        prova = s.rs.uniform(-s.dentro, s.dentro, (26000, 2)); a, b = prova.T; d, i = s.albero.query(prova); u, v = np.clip(((a / s.span / 2 + .5) * S).astype(int), 0, S - 1), np.clip(((.5 - b / s.span / 2) * S).astype(int), 0, S - 1); prova = prova[(d > s.PW[i] * 1.12 + .009) & (np.hypot(a, b) < s.dentro) & dove_ok[v, u] & (s.quota(a, b) > .003)]; presi = np.zeros((0, 2))
        for a, b in prova:
            if len(presi) >= quanti: break
            if len(presi) and ((presi - (a, b)) ** 2).sum(1).min() < passo ** 2: continue
            presi = np.r_[presi, [(a, b)]]; k = SELV[s.rs.randint(4)]; m = modelli[k][s.rs.randint(len(modelli[k]))]; c = np.array(colori[s.rs.randint(len(colori))]) + s.rs.randint(-10, 11, 3); s.nuovi[k].append(s.riga(a, b, float(s.quota(a, b)[0]) - .002, m[4] / 65534, m[5] / 65534, c))
        return len(presi)
    def salva(s, out):
        out = np.clip(sopra(out, s.tinta0, s.fuori), 0, 255); ril = np.clip((s.alt - BASSO) / (ALTO - BASSO) * 255, 0, 255).round(); Image.fromarray(out.astype('u1')).save(f'{OUT}/mappa-{s.numero}.webp', quality=72, method=6); Image.fromarray(ril.astype('u1')).resize((512, 512), Image.LANCZOS).save(f'{OUT}/rilievo-{s.numero}.webp', quality=92, method=6); FOGLI[f'mappa-{s.numero}'] = out; FOGLI[f'rilievo-{s.numero}'] = np.asarray(Image.open(f'{OUT}/rilievo-{s.numero}.webp').convert('L')).astype(float)
def sopra(c, d, m): m = np.clip(m, 0, 1)[..., None]; return c * (1 - m) + d * m
def fuori_zona(z, v, i, c): # tiene solo i pezzi staccati che non stanno nella zona
    e = np.r_[i[:, :2], i[:, 1:]]; k, p = connected_components(coo_matrix((np.ones(len(e)), e.T), (len(v), len(v))), directed=False); r = dove(v, z.q)[2]; medio = np.bincount(p, r, k) / np.bincount(p, minlength=k); tieni = medio[p] > z.dentro; new = np.cumsum(tieni) - 1; j = i[tieni[i[:, 0]]]; return v[tieni], new[j], c[tieni]
def libera(z): # via cio' che c'era in questa zona; il resto del pianeta non si tocca
    global fissi, cascate, luci
    fissi, cascate = fuori_zona(z, *fissi), fuori_zona(z, *cascate); luci = luci[dove(luci, z.q)[2] > z.dentro]
    for k in posti:
        if k != 'nube': r = dove(posti[k][:, :3], z.q)[2]; posti[k] = posti[k][r > z.dentro + (.05 if k == 'monte' else 0)]
def unisci(z):
    global fissi, cascate, luci
    v, i, c = fissi; base = len(v); V_, I_, C_ = [v], [i], [c]
    for p, q, j in z.pezzi: V_.append(p); C_.append(q); I_.append(j + base); base += len(p)
    fissi = np.concatenate(V_), np.concatenate(I_), np.concatenate(C_); luci = np.concatenate([luci, np.array(z.luci).reshape(-1, 3)])
    for k, l in z.nuovi.items(): posti[k] = np.concatenate([posti[k], np.array(l).reshape(-1, 9)])
    v, i, u = cascate; k = len(v); V_, I_, U_ = [v], [i], [u]
    for P, largo in z.cad: # P: i punti (a, b, h) dall'alto in basso; largo: (da, db) mezza larghezza
        t = np.linspace(0, len(P) - 1, 8); Q = np.stack([np.interp(t, np.arange(len(P)), np.asarray(P, float)[:, m]) for m in range(3)], -1); w = np.linspace(-1, 1, 4)[None]; j = np.arange(32).reshape(8, 4) + k; q = np.stack([j[:-1, :-1], j[1:, :-1], j[1:, 1:], j[:-1, :-1], j[1:, 1:], j[:-1, 1:]], -1).reshape(-1, 3); V_.append(z.punto(Q[:, :1] + w * largo[0], Q[:, 1:2] + w * largo[1], Q[:, 2:3] + 0 * w).reshape(-1, 3)); I_.append(q); U_.append(np.stack([(w + 1) * 127.5 + 0 * t[:, None], np.linspace(255, 0, 8)[:, None] + 0 * w], -1).reshape(-1, 2)); k += 32
    cascate = np.concatenate(V_), np.concatenate(I_), np.concatenate(U_)

v, i = apri(D['fissi']); fissi = v, i, B64(D['fissi']['c'], 'u1').reshape(4, -1).T.astype(float); v, i = apri(D['cascate']); cascate = v, i, B64(D['cascate']['u'], 'u1').reshape(2, -1).T.astype(float); luci = B64(D['luci'], '<i2').reshape(3, -1).T / 32767 * 1.7
posti = {k: B64(v, '<i2').reshape(9, -1).T.astype(float) for k, v in D['posti'].items()}; modelli = {k: v.copy() for k, v in posti.items()}; prima = {k: len(v) for k, v in posti.items()}

# ================================================================ In fondo al mare: una baia dall'acqua chiara, si vede la strada sul fondo
z = Zona('abisso', 3, -33, -9, .56, .36, 21); libera(z); med = lambda d0, d1: tuple(float(np.mean(v[(z.M >= d0) & (z.M <= d1)])) for v in (z.PA, z.PB)); aria = ((z.M < 150) | (z.M > 4185)); z.PH = np.where(aria, .011, -.004)
porto = cKDTree(np.c_[z.PA, z.PB][(z.M > 4215) & (z.M < 4700)]); dp = porto.query(np.c_[z.GA.ravel(), z.GB.ravel()])[0].reshape(S, S); ca, cb = med(4215, 4700); oltre = (z.GA * ca + z.GB * cb) / math.hypot(ca, cb) - math.hypot(ca, cb) # dalla parte opposta al mare
costa = .030 + .010 * z.chiazze * .5 - dp + np.clip(oltre + .004, -.02, .055) * 1.5; collina = np.clip(costa, 0, .09); mare = costa < 0; vicino = z.albero.query(np.c_[z.GA.ravel(), z.GB.ravel()])[0].reshape(S, S)
alt = np.where(mare, -.017 * ease(-costa / .02), .010 + .75 * np.clip(collina - .02, 0, 1) + .003 * z.grana * ease(collina / .03)); m = ease(1.5 - z.d / z.PW[z.i]) * (z.PH[z.i] > 0) * ~mare; alt = alt * (1 - m) + .0100 * m; z.alt = ndi.gaussian_filter(alt * (1 - z.fuori) + z.quota0 * z.fuori, 1.3)
bagnato = z.alt < 0; riva = ndi.distance_transform_edt(bagnato) * z.px; f = ease(riva / .10 + z.chiazze * .10)[..., None]; out = np.array([120, 226, 216.]) * (1 - f) + np.array([34, 146, 190.]) * f + (z.fine * 2.2 + z.grana * 4)[..., None]; fossa = cKDTree(np.c_[z.PA, z.PB][(z.M > 2060) & (z.M < 2830)]).query(np.c_[z.GA.ravel(), z.GB.ravel()])[0].reshape(S, S); out = sopra(out, z.tinta((16, 62, 122), 4, 6), .92 * ease(1.25 - fossa / .075)); out = sopra(out, np.full((S, S, 3), 244.), ease(1 - riva / .0045) * .8 * bagnato)
GA_, GB_ = (float(v) for v in z.ab(376, -20.7)); r = np.hypot(z.GA - GA_, z.GB - GB_); g = np.arctan2(z.GB - GB_, z.GA - GA_); giri = .5 + .5 * np.sin(g * 4 + np.log(np.maximum(r, .002)) * 9 + z.grana * .25); out = sopra(out, z.tinta((20, 92, 150), 3, 3), ease(1.2 - r / .080) * .95) # il gorgo
SABBIA, ASSI, MARMO, ROCCIA, CORALLO = (238, 214, 152), (196, 146, 88), (236, 232, 218), (96, 120, 168), (255, 152, 156)
out = z.nastro_dipinto(out, [(148, 905, SABBIA), (905, 1186, ASSI), (1186, 2060, MARMO), (2060, 2830, ROCCIA), (2830, 3430, (150, 224, 240)), (3430, 3560, ASSI), (3560, 4185, CORALLO)], (92, 190, 196), .7); velo = np.array([60, 178, 204.]); fondo = np.interp(z.Y[z.i], [-65, 0], [.42, .12]); sul = (z.d < z.PW[z.i] * 1.2) & bagnato; out = np.where(sul[..., None], out * (1 - fondo[..., None]) + velo * fondo[..., None], out); out = sopra(out, np.full((S, S, 3), 248.), giri ** 3 * ease(1.25 - r / .080) * ease(r / .012) * .75)
erba = sopra(z.tinta((112, 158, 70), 8, 8), z.tinta((170, 178, 84), 8, 8), ease(z.chiazze * .5 + .3)); terra_ = sopra(z.tinta((240, 220, 164), 6, 4), erba, ease((z.alt - .0125) / .006)); out = np.where(bagnato[..., None], out, terra_); base = out
z.strada(-12, 150, (222, 178, 118), (150, 98, 56)); z.strada(4185, 4806, (232, 214, 184), (176, 128, 84)); 
for d in np.r_[np.arange(0, 150, 14.), np.arange(4190, 4800, 16.)]: # i pali del molo, e i lampioni
    for l in (-1.05, 1.05): a, b, h = (float(v) for v in z.lungo(d, l)); z.tubo([[a, b, -.012], [a, b, h + .006]], .0021, (120, 80, 50), 5)
z.luci += [z.punto(*z.lungo(np.array([d]), l, .020))[0] for d in np.r_[np.arange(0, 150, 36.), np.arange(4200, 4800, 40.)] for l in (-1.05, 1.05)]
presi = []; TINTE = [(250, 214, 150), (244, 150, 120), (150, 206, 220), (252, 240, 220), (240, 184, 96), (196, 220, 160)] # il paese sulla collina
for a, b in z.rs.uniform(-.30, .30, (9000, 2)) + np.array([ca, cb]):
    h = float(z.quota(a, b)[0]); d, i = z.albero.query([a, b])
    if len(presi) >= 60 or h < .0105 or h > .062 or d < z.PW[i] * 1.2 + .008 or porto.query([a, b])[0] > .085 or any((a - x) ** 2 + (b - y) ** 2 < .0235 ** 2 for x, y in presi): continue
    presi.append((a, b)); z.casa(a, b, h, z.rs.uniform(.0088, .0112), z.rs.uniform(-.4, .4), TINTE[z.rs.randint(6)], [(206, 84, 52), (222, 104, 58), (188, 70, 56)][z.rs.randint(3)]); (len(presi) % 3 == 0) and z.luci.append(z.punto(a, b, h + .008))
def faro(a, b, h): [z.tornio(a, b, [(.0088 - .0011 * k, h + .013 * k), (.0077 - .0011 * k, h + .013 * (k + 1))], (226, 62, 44) if k % 2 else (252, 248, 238), 9) for k in range(5)]; z.tornio(a, b, [(.0062, h + .065), (.0062, h + .067)], (70, 74, 84), 9); z.tornio(a, b, [(.0034, h + .067), (.0034, h + .075)], (255, 232, 150), 8); z.tornio(a, b, [(.0050, h + .075), (.0004, h + .083)], (196, 50, 40), 8); z.luci.append(z.punto(a, b, h + .071))
a, b = (float(v) for v in z.ab(-76, -58)); ang = math.atan2(cb, ca); k = np.array([math.cos(ang), math.sin(ang)]) * (math.hypot(ca, cb) + .075); faro(*k, float(z.quota(*k)[0]) - .003)
def galeone(d0, d1, incl): # scafo, tre alberi, vele strappate; la strada gli corre sopra
    a0, b0, _ = z.lungo(d0); a1, b1, _ = z.lungo(d1); u = np.array([a1 - a0, b1 - b0]); L = np.hypot(*u); u /= L; v = np.array([-u[1], u[0]]); t = np.linspace(-.12, 1.12, 15)[:, None]; w = .034 * np.sin(np.clip(t * .92 + .10, 0, 1) * math.pi) ** .42; g = np.linspace(0, 1, 7)[None]; lato = np.cos(g * math.pi) * w; fondo_ = -.010 + .034 * (np.abs(np.cos(g * math.pi)) ** 1.6) + .020 * np.abs(t - .5) ** 3 * 4; s0 = incl * .3
    P = lambda t, l, h: z.punto(a0 + u[0] * L * t + v[0] * l, b0 + u[1] * L * t + v[1] * l, h + l * s0); C = np.where((np.arange(7) % 2 == 0)[None, :, None], np.array([134, 84, 48.]), np.array([164, 108, 62.])) + z.rs.randn(15, 7, 1) * 8; z.griglia(P(t, lato, fondo_), C, False, -1); z.griglia(P(t, lato * .97, fondo_ + .0006), C * .8); z.griglia(P(t, np.linspace(-1, 1, 5)[None] * w * .93, .012 + 0 * t + .020 * np.abs(t - .5) ** 3 * 4), z.var((206, 158, 100), (15, 5), 8))
    for tt, hh in ((.16, .085), (.48, .112), (.80, .076)):
        q = lambda l, h: (a0 + u[0] * L * tt + v[0] * (l + h * s0 * 1.6), b0 + u[1] * L * tt + v[1] * (l + h * s0 * 1.6), h); z.tubo([q(.0, .008), q(.0, hh * .6), q(0, hh)], [.0040, .0032, .0018], (120, 76, 44), 6)
        for f0, w0 in ((.42, .030), (.72, .022)): z.tubo([q(-w0, hh * f0), q(w0, hh * f0)], .0018, (120, 76, 44), 5); e = np.linspace(-1, 1, 5)[None]; j = np.linspace(0, 1, 4)[:, None]; bb = .010 * np.sin(j * 2.6) * (1 - .4 * e * e); l = e * w0 * .94; h = hh * f0 - j * hh * .27 * (1 - .22 * np.abs(np.sin(e * 4 + tt * 9))); A, Bb, Hh = q(l, h); PP = z.punto(A + u[0] * bb, Bb + u[1] * bb, Hh); Cc = z.var((244, 236, 212), (4, 5), 7); z.griglia(PP, Cc, False, 0); z.griglia(PP * 1.0004, Cc * .92, False, -1)
    z.tubo([(a0 + u[0] * L * 1.10, b0 + u[1] * L * 1.10, .034), (a0 + u[0] * L * 1.34, b0 + u[1] * L * 1.34, .052)], [.0034, .0012], (120, 76, 44), 5)
galeone(3425, 3565, .5)
OA, OB = (float(v) for v in z.ab(172, 32)); oct_ = np.array([(172, 74, 152), (214, 104, 184), (150, 60, 140)]) # la piovra: testa fuori dall'acqua e otto braccia
z.palla(OA, OB, .020, .034, np.linspace((230, 130, 190), (168, 70, 150), 6), 1.25, 12); [z.palla(OA + .017 * s_, OB - .024, .026, .0085, (255, 244, 220)) for s_ in (-1, 1)]; [z.palla(OA + .018 * s_, OB - .0312, .0255, .0042, (34, 20, 50)) for s_ in (-1, 1)]
for k in range(8): g = k * math.pi / 4 + .3; t = np.linspace(0, 1, 16); R_ = .030 + .062 * t + .010 * np.sin(t * 5 + k); alza = .050 + .020 * math.sin(k * 2.4); gg = g + .8 * t * t * (-1) ** k; C = np.stack([OA + R_ * np.cos(gg), OB + R_ * np.sin(gg), -.008 + alza * np.sin(np.clip(t * 1.15, 0, 1) * math.pi) ** 1.2 + .030 * t ** 4], -1); z.tubo(C, .0098 * (1 - t) ** .75 + .0009, oct_[k % 3], 7)
TA, TB = med(1480, 1700) # la citta' sommersa: colonne, una cupola e la grande statua che spuntano
for k in range(18): g = k * .349; a, b = TA + .058 * math.cos(g), TB + .046 * math.sin(g); h = (.034, .024, .030, .014)[k % 4]; d, i = z.albero.query([a, b]); d > z.PW[i] * 1.1 and (z.tornio(a, b, [(.0044, -.010), (.0036, h)], (240, 232, 212), 7), z.scatola(a, b, h, h + .0035, .0056, .0056, 0, (250, 244, 228)))
z.tornio(TA, TB, [(.0215, -.010), (.0205, .020)], (238, 230, 210), 12); z.tornio(TA, TB, [(.0235, .020), (.0215, .027), (.0150, .036), (.0060, .0415), (.0004, .0430)], (120, 206, 190), 12); z.tubo([[TA, TB, .042], [TA, TB, .056]], .0012, (255, 214, 90), 5)
for d in np.arange(3575, 4180, 17.): # il giardino dei coralli
    for l in (-1, 1):
        a, b, _ = (float(v) for v in z.lungo(d, l * z.rs.uniform(1.25, 1.9))); q, i = z.albero.query([a, b]); c = [(255, 110, 130), (255, 164, 84), (214, 104, 220), (255, 206, 110)][z.rs.randint(4)]
        if q < z.PW[i] * 1.12: continue
        for e in range(z.rs.randint(3, 6)): g = z.rs.uniform(0, 6.28); r_, h = z.rs.uniform(.006, .014), z.rs.uniform(.014, .034); z.tubo([[a, b, -.008], [a + r_ * .5 * math.cos(g), b + r_ * .5 * math.sin(g), h * .5], [a + r_ * math.cos(g), b + r_ * math.sin(g), h]], [.0030, .0024, .0010], c, 5)
ka, kb, _ = (float(v) for v in z.lungo(590, 0)); C = [[ka - .05 + .1 * t, kb - .060 + .012 * t, .006 + .004 * math.sin(t * 3)] for t in np.linspace(0, 1, 10)]; q, i = z.albero.query(np.array(C)[:, :2]) # il sottomarino giallo
z.tubo(C, .0125 * np.sin(np.linspace(.12, math.pi - .12, 10)) ** .5, (252, 200, 50), 10); z.tornio(C[5][0], C[5][1], [(.0062, .012), (.0058, .026), (.0004, .0275)], (240, 170, 40), 8); z.tubo([[C[5][0], C[5][1], .026], [C[5][0], C[5][1], .036], [C[5][0] + .006, C[5][1], .037]], .0013, (90, 96, 110), 5)
for a, b, g in ((GA_ + .15, GB_ + .05, .6), (OA - .14, OB + .09, 2.4)): # code di balena
    if z.R[int((.5 - b / z.span / 2) * S), int((a / z.span / 2 + .5) * S)] > .37: continue
    z.tubo([[a, b, -.010], [a, b, .012], [a, b, .030]], [.0095, .0056, .0030], (70, 104, 140), 8)
    for l in (-1, 1): t = np.array([0, .5, 1.])[:, None]; w = np.array([[-1, 0, 1]]) * np.array([[.0025], [.0080], [.0008]]); x = l * t * .026; P = z.punto(a + x * math.cos(g) - w * math.sin(g), b + x * math.sin(g) + w * math.cos(g), .030 + .012 * np.sin(t * 2.2)); z.griglia(P, (84, 122, 160)); z.griglia(P * .9995, (190, 206, 214), False, -1)
for k, (d, l) in enumerate(((60, 3.4), (120, -3.2), (4260, -3.4), (4500, -3.6), (30, -3.6))): # le barche in porto
    a, b, _ = (float(v) for v in z.lungo(d, l)); 
    if z.quota(a, b)[0] < -.004: g = k * 1.3; z.tubo([[a - .014 * math.cos(g), b - .014 * math.sin(g), .006], [a, b, .002], [a + .014 * math.cos(g), b + .014 * math.sin(g), .006]], [.0016, .0062, .0010], [(226, 90, 60), (70, 130, 190), (250, 236, 210)][k % 3], 7); z.tubo([[a, b, .004], [a, b, .030]], .0009, (130, 90, 60), 5); P = z.punto(a + np.array([[0, .013 * math.cos(g)], [0, 0.]]), b + np.array([[0, .013 * math.sin(g)], [0, 0.]]), np.array([[.009, .010], [.029, .029]])); z.griglia(P, (252, 248, 236), False, 0); z.griglia(P * 1.0003, (240, 230, 214), False, -1)
lontane = cKDTree(np.array(presi)).query(np.c_[z.GA.ravel(), z.GB.ravel()])[0].reshape(S, S) > .030 # niente alberi davanti alle case
print('alberi baia', z.bosco(150, lontane & (z.alt > .0135) & (z.fuori < .97), .0185, VERDI + VERDI + CALDI[:1], modelli)); [z.palma(a, b, float(z.quota(a, b)[0]), z.rs.uniform(.8, 1.2)) for a, b in [q for q in z.rs.uniform(-.34, .34, (2600, 2)) if .002 < float(z.quota(*q)[0]) < .0125 and z.albero.query(q)[0] > .020][:26]]
z.salva(base); D['altre'].append([z.lat, z.lon, z.span]); unisci(z); print('baia', len(presi), 'case', sum(len(p[0]) for p in z.pezzi), 'punti')

# ================================================================ Il cuore della Terra: il cratere aperto con il cuore dentro, la miniera, il geode, la voragine, la giungla, la trivella
z = Zona('cuore', 4, 14, 88, .58, .40, 31); libera(z); SU = z.sc * .62; VA, VB = (float(v) for v in z.ab(-336, 128)); SA, SB = (float(v) for v in z.ab(131, -64)); sr = 61 * z.sc
sotto_ = (z.M > 190) & (z.M < 3235); z.PH = np.where(sotto_, .004 + np.interp(z.Y, [-85, -25], [0, .012]), .024 + np.clip(z.Y - 5, 0, 30) * SU * .5); z.PH = ndi.gaussian_filter1d(z.PH, 26 / z.step, mode='wrap')
rv = np.hypot(z.GA - VA, z.GB - VB); av = np.arctan2(z.GA - VA, z.GB - VB); rq = np.hypot(z.GA - SA, z.GB - SB); piano_ = .018 + .0035 * z.grana * .6 + .004 * z.chiazze; RC = 104 * z.sc; cono = .098 * ease(1 - (rv - RC) / .19) ** 1.25 * (1 + .05 * np.sin(av * 9 + z.grana * .5)); cono = np.where(rv < RC, .098, cono); ali = np.where(z.GB > VB - .02, 1., 1 - .62 * ease((VB - .02 - z.GB) / .05)); alt = piano_ + cono * ali
k = np.where(sotto_)[0]; ds, js = cKDTree(np.c_[z.PA, z.PB][k]).query(np.c_[z.GA.ravel(), z.GB.ravel()]); ds, js = ds.reshape(S, S), k[js].reshape(S, S); ws = z.PW[js]; scavo = ease(1.0 - (ds - ws * 1.02) / .010); alt = alt * (1 - scavo) + (z.PH[js] - .001) * scavo # la strada sotterranea si vede da una trincea aperta
bocca = ease(1.15 - (rv - RC * .80) / .016); alt = np.where(ds > ws * 1.0, alt * (1 - bocca) + .0005 * bocca, alt); buca = ease(1.1 - (rq - sr * .72) / .008); alt = alt * (1 - buca) - .012 * buca
k = np.where(~sotto_)[0]; du, ju = cKDTree(np.c_[z.PA, z.PB][k]).query(np.c_[z.GA.ravel(), z.GB.ravel()]); du, ju = du.reshape(S, S), k[ju].reshape(S, S); m = ease(1.5 - du / z.PW[ju]); alt = alt * (1 - m) + (z.PH[ju] - .0008) * m; z.alt = ndi.gaussian_filter(alt * (1 - z.fuori) + z.quota0 * z.fuori, 1.2); ripido = np.hypot(*np.gradient(ndi.gaussian_filter(z.alt, 1.2), z.px))
out = sopra(z.tinta((74, 138, 58), 9, 9), z.tinta((130, 172, 66), 9, 9), ease(z.chiazze * .5 + .4)); out = sopra(out, z.tinta((150, 118, 92), 10, 9) * (.84 + .16 * np.sin(z.alt * 700 + z.grana))[..., None], ease((ripido - .45) / .5)); out = sopra(out, z.tinta((112, 84, 78), 9, 8), ease((z.alt - .066) / .03) * (rv < .3))
lava = ease(1.2 - (rv - RC * .74) / .012) * (ds > ws * 1.02); caldo = .5 + .5 * np.sin(z.grana * 2.2 + z.chiazze * 3); LAVA = np.array([255, 196, 70.]) * caldo[..., None] + np.array([232, 74, 18.]) * (1 - caldo[..., None]); out = sopra(out, LAVA, lava)
for a0, l_ in ((2.5, .16), (.4, .15), (-1.2, .17), (3.5, .13), (1.5, .12)): c = np.abs((av - a0 - .16 * np.sin(rv * 46 + a0) + math.pi) % (2 * math.pi) - math.pi) * rv; out = sopra(out, LAVA, ease(1.4 - c / .0048) * (rv > RC * .96) * ease((RC + l_ - rv) / .03) * (scavo < .4)) # le colate sui fianchi
out = sopra(out, z.tinta((66, 196, 190), 3, 4), ease(1.2 - (rq - sr * .66) / .006)); LILLA, TERRA, OSSO, BASALTO, MUSCHIO = (178, 132, 240), (176, 128, 84), (240, 226, 196), (92, 74, 88), (70, 176, 140)
bordo_ = sopra(np.zeros((S, S, 3)) + (128, 92, 68), LAVA, ((js * z.step > 712) & (js * z.step < 1905)).astype(float)); bordo_ = sopra(bordo_, z.tinta((122, 84, 200), 12, 9), ((js * z.step > 1985) & (js * z.step < 2185)).astype(float)); bordo_ = sopra(bordo_, z.tinta((40, 104, 96), 8, 8), ((js * z.step > 2185) & (js * z.step < 2700)).astype(float)); out = sopra(out, bordo_, ease(1.3 - (ds - ws * 1.05) / .007) * (rq > sr * .74)); lago = np.hypot(z.GA - z.ab(-110, -100)[0], z.GB - z.ab(-110, -100)[1]); 
out = z.nastro_dipinto(out, [(190, 712, TERRA), (712, 1022, OSSO), (1022, 1395, BASALTO), (1395, 1905, BASALTO), (1905, 2030, (150, 110, 130)), (2030, 2185, LILLA), (2185, 2700, MUSCHIO), (2700, 2960, (150, 150, 104)), (2960, 3240, (186, 158, 104))], (70, 52, 56)); out = z.nastro_dipinto(out, [(3235, 3655, (206, 160, 100)), (3655, 3800, (168, 176, 182)), (3800, 3878, (222, 178, 118)), (0, 192, (222, 178, 118))], (112, 146, 66), .5); base = out
z.strada(3805, 3877, (222, 178, 118), (150, 98, 56), pancia=False); z.strada(0, 178, (222, 178, 118), (150, 98, 56), pancia=False)
def pal(a, b, h, k): z.palla(a, b, h, k, (92, 74, 82), .95, 8)
HA, HB, hh = VA, VB, .052 # il cuore, con le sue arterie accese
z.palla(HA - .017, HB, hh + .012, .0265, np.linspace((190, 30, 40), (236, 62, 60), 6), 1.15, 12); z.palla(HA + .017, HB, hh + .013, .0255, np.linspace((190, 30, 40), (236, 62, 60), 6), 1.12, 12); z.tornio(HA, HB, [(.0008, hh - .044), (.013, hh - .030), (.0255, hh - .010), (.030, hh + .006), (.026, hh + .018)], np.linspace((170, 24, 36), (226, 50, 54), 5), 14)
for g, l_ in ((.4, .070), (2.2, .066), (4.1, .068), (5.4, .064)): t = np.linspace(0, 1, 8); z.tubo(np.stack([HA + np.cos(g) * (.010 + l_ * t ** 1.5), HB + np.sin(g) * (.010 + l_ * t ** 1.5), hh + .030 + .030 * np.sin(t * 2.7) - .012 * t], -1), .0062 - .0022 * t, (214, 52, 50), 7)
for k in range(7): g = k * .9; t = np.linspace(0, 1, 7); R_ = .0312 * np.sin(np.clip(.35 + t * 2.2, 0, 3.1)) ** .8; z.tubo(np.stack([HA + np.cos(g + t * .5) * R_, HB + np.sin(g + t * .5) * R_, hh + .022 - t * .050], -1), .0019 * (1 - .6 * t), (255, 176, 60), 5)
z.luci += [z.punto(VA + RC * .62 * math.cos(g), VB + RC * .62 * math.sin(g), .012) for g in np.arange(12) * .5236] + [z.punto(VA, VB, .115)] * 3
for k in range(15): g, u = k * 2.4, k / 14; pal(VA - .045 + (.006 + .020 * u) * math.cos(g) - .05 * u, VB + RC * .95 + (.006 + .016 * u) * math.sin(g) + .035 * u, .100 + .085 * u, .0085 + .0125 * u) # il fumo sale dal bordo lontano, cosi' il cuore si vede
def costola(d, k): t = np.linspace(-1, 1, 11); a, b, h = z.lungo(np.full(11, d), 1.25 * np.sin(t * 1.62), .030 * k * np.cos(t * 1.5)); z.tubo(np.stack([a, b, h], -1), .0030, (250, 240, 214), 6)
for d in np.arange(860, 1000, 17.): costola(d, 1.)
for d in np.arange(745, 1016, 12.): [z.tubo(np.stack([v.ravel() for v in z.lungo(np.full(2, d), l * np.array([1.04, 1.16]), np.array([.000, .012]))], -1), [.0026, .0005], (250, 240, 214), 5) for l in (-1, 1)]
a, b, h = (float(v) for v in z.lungo(722)); a1, b1, _ = (float(v) for v in z.lungo(700)); g = math.atan2(b1 - b, a1 - a); co, si = math.cos(g), math.sin(g) # il teschio, a bocca aperta sulla strada
for l in (-1, 1): z.palla(a - .004 * co - l * .013 * si, b - .004 * si + l * .013 * co, h + .034, .0150, (246, 234, 206), .9, 9); z.palla(a + .010 * co - l * .010 * si, b + .010 * si + l * .010 * co, h + .041, .0046, (255, 150, 40), 1., 7); z.tubo([[a - .010 * co - l * .013 * si, b - .010 * si + l * .013 * co, h + .044], [a - .004 * co - l * .024 * si, b - .004 * si + l * .024 * co, h + .058], [a + .010 * co - l * .026 * si, b + .010 * si + l * .026 * co, h + .066]], [.0042, .0030, .0006], (226, 206, 170), 6)
z.palla(a + .020 * co, b + .020 * si, h + .030, .0155, (250, 238, 212), .55, 9); [z.tubo([[a + .031 * co - l * si, b + .031 * si + l * co, h + .025], [a + .033 * co - l * si, b + .033 * si + l * co, h + .013]], [.0022, .0003], (255, 252, 240), 5) for l in (-.012, -.006, 0., .006, .012)]
LT = [(196, 140, 255), (130, 210, 255), (255, 150, 236), (160, 176, 255)] # il geode
for d in np.arange(2036, 2184, 9.):
    for l in (-1, 1):
        a, b, h = (float(v) for v in z.lungo(d, l * z.rs.uniform(1.12, 1.4))); q, i = z.albero.query([a, b])
        for e in range(3): g = z.rs.uniform(0, 6.28); r_, H = z.rs.uniform(.002, .010), z.rs.uniform(.014, .040); z.tornio(a, b, [(.0034, h - .004), (.0042, h + H * .7), (.0003, h + H)], LT[z.rs.randint(4)], 6, (r_ * math.cos(g), r_ * math.sin(g)))
    z.luci.append(z.punto(*z.lungo(np.array([d]), 1.2, .016))[0])
CAP = [((255, 120, 190), .9), ((110, 224, 210), 1.2), ((150, 130, 255), 1.05), ((255, 190, 90), .8)] # i funghi giganti
for d in np.arange(2196, 2690, 11.):
    l = (-1) ** int(d / 11) * z.rs.uniform(1.25, 2.3); a, b, h = (float(v) for v in z.lungo(d, l)); q, i = z.albero.query([a, b]); c, k = CAP[z.rs.randint(4)]; k *= z.rs.uniform(.8, 1.25)
    if q > z.PW[i] * 1.1: h = float(z.quota(a, b)[0]); z.tornio(a, b, [(.0036 * k, h - .003), (.0026 * k, h + .024 * k)], (232, 240, 236), 7); z.tornio(a, b, [(.0030 * k, h + .0215 * k), (.0135 * k, h + .0225 * k), (.0118 * k, h + .0290 * k), (.0064 * k, h + .0335 * k), (.0003, h + .0350 * k)], c, 10); z.luci.append(z.punto(a, b, h + .018 * k))
for g in (2.62, .4, 4.7): a, b = SA + sr * .80 * math.sin(g), SB - sr * .80 * math.cos(g); da, db = -math.sin(g), math.cos(g); z.cad.append(([[a - da * .010, b - db * .010, .021], [a, b, .019], [a + da * .004, b + db * .004, .008], [a + da * .006, b + db * .006, .0015]], (.0085 * db, -.0085 * da)))
z.strada(2960, 3240, (190, 160, 106), (92, 140, 62), pancia=False)
def sauro(d, l, k, c): # il dinosauro col collo sopra la strada
    a, b, _ = (float(v) for v in z.lungo(d, l)); h = float(z.quota(a, b)[0]); i = int(d / z.step) % z.n; u = -np.sign(l) * np.array([z.RA[i], z.RB[i]]); v = np.array([-u[1], u[0]]); c = np.array(c, float); P = lambda t, q, y: (a + (u[0] * t + v[0] * q) * k, b + (u[1] * t + v[1] * q) * k, h + y * k)
    z.tubo([P(-.044, .006, .004), P(-.028, .003, .010), P(-.012, 0, .019), P(0, 0, .022), P(.012, 0, .021), P(.020, 0, .030), P(.025, 0, .044), P(.030, 0, .055), P(.037, 0, .058), P(.043, 0, .056)], np.array([.0007, .0032, .0082, .0100, .0084, .0050, .0034, .0030, .0040, .0018]) * k, np.array([c * (1.0 if m % 2 else .86) for m in range(10)]), 9); [z.tubo([P(t, q, .016), P(t, q * 1.1, -.002)], .0032 * k, c * .8, 6) for t in (-.008, .008) for q in (-.0062, .0062)]
sauro(3446, 2.0, 1.2, (78, 176, 104)); sauro(3520, 2.1, 1.4, (70, 150, 196)); sauro(3590, 2.1, 1.1, (90, 184, 120))
for d in np.arange(3664, 3800, 11.): t = np.linspace(-1.62, 1.62, 13); a, b, h = z.lungo(d + 7 * t / 1.62, 1.18 * np.sin(t), .034 * np.cos(t) + .001); z.tubo(np.stack([a, b, h], -1), .0034, (236, 172, 52) if int(d / 11) % 2 else (176, 186, 194), 6) # la trivella
t = np.linspace(0, 2 * math.pi, 17)[:-1]
for r_, dd_, n_ in ((1.35, 3652, 12),):
    for g in np.arange(n_) / n_ * math.pi: a, b, h = z.lungo(np.array([3652, 3646.]), 1.3 * math.cos(g), .038 * math.sin(g)); a2, b2, h2 = z.lungo(np.array([3640.]), 1.42 * math.cos(g), .042 * math.sin(g)); z.tubo(np.stack([np.r_[a, a2], np.r_[b, b2], np.r_[h, h2] + .001], -1), [.0050, .0042, .0004], (250, 200, 70), 6)
def torre(a, b, h): # il castelletto della miniera
    for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): z.tubo([[a + x * .012, b + y * .012, h - .003], [a + x * .004, b + y * .004, h + .062]], .0020, (150, 96, 54), 5)
    for f0 in (.3, .62): w = .012 - .008 * f0; z.scatola(a, b, h + .062 * f0, h + .062 * f0 + .002, w * 1.05, w * 1.05, 0, (120, 76, 44))
    g = np.linspace(0, 2 * math.pi, 13); z.tubo(np.stack([a + .0095 * np.cos(g), b + 0 * g, h + .066 + .0095 * np.sin(g)], -1), .0014, (70, 74, 84), 5); z.scatola(a, b, h + .060, h + .064, .0075, .0050, 0, (206, 84, 52))
a, b, _ = (float(v) for v in z.lungo(60, 2.5)); torre(a, b, float(z.quota(a, b)[0]))
for d, l in ((20, -2.3), (52, -2.6), (90, -2.2), (120, 2.5), (150, -2.4), (3840, 2.6), (3850, -2.6), (100, 3.6)): a, b, _ = (float(v) for v in z.lungo(d, l)); q, i = z.albero.query([a, b]); q > z.PW[i] * 1.3 and z.casa(a, b, float(z.quota(a, b)[0]), .0085, .3 * l, (186, 124, 72), (150, 60, 44)); z.luci.append(z.punto(a, b, .034))
z.luci += [z.punto(*z.lungo(np.array([d]), l, .010))[0] for d in np.arange(200, 710, 34.) for l in (-1.05, 1.05)]
verde = (scavo < .05) & (ripido < .8) & (rv > .20) & (rq > sr * 1.1) & (z.alt < .055) & (z.fuori < .97); giung = verde & (cKDTree(np.c_[z.PA, z.PB][(z.M > 3240) & (z.M < 3660)]).query(np.c_[z.GA.ravel(), z.GB.ravel()])[0].reshape(S, S) < .12); print('alberi vulcano', z.bosco(330, verde, .0195, VERDI, modelli)); u = [q for q in z.rs.uniform(-.40, .40, (6000, 2)) if giung[int((.5 - q[1] / z.span / 2) * S), int((q[0] / z.span / 2 + .5) * S)] and z.albero.query(q)[0] > .021][:52]; [z.palma(a, b, float(z.quota(a, b)[0]), z.rs.uniform(1., 1.6)) for a, b in u]
z.salva(base); D['altre'].append([z.lat, z.lon, z.span]); unisci(z); print('vulcano', sum(len(p[0]) for p in z.pezzi), 'punti')

# ================================================================ fine
rs = np.random.RandomState(5); insieme = lambda k: posti[k][rs.permutation(len(posti[k]))] if k in SELV else posti[k]
D['posti'] = {k: testo(np.clip(np.round(insieme(k)), -32767, 32767).astype('<i2').T.copy()) for k in posti}; D['cascate'] = chiudi(cascate[0], cascate[1], u=cascate[2]); D['fissi'] = chiudi(fissi[0], fissi[1], c=fissi[2]); D['luci'] = testo(np.round(luci / 1.7 * 32767).astype('<i2').T.copy())
open(f'{OUT}/pianeta.json', 'w').write(json.dumps(D, separators=(',', ':')))
for f in ('terra', 'rilievo', 'mappa', 'rilievo-mappa', 'mappa-2', 'rilievo-2'): os.path.abspath(PRIMA) != os.path.abspath(OUT) and open(f'{OUT}/{f}.webp', 'wb').write(open(f'{PRIMA}/{f}.webp', 'rb').read())
print('fissi', len(fissi[0]), 'punti; alberi prima', prima, 'adesso', {k: len(posti[k]) for k in posti}, '; cartella', round(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) / 1000), 'KB')
