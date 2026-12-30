"""Le pelli nuove di « In fondo al mare » e « Il cuore della Terra »: ognuna e' una scena di Blender scolpita e fotografata dall'alto, colore e altezza vera.
Uso: python3 modelli/terra/pelli.py <cartella> [nomi]   Senza nomi le rifa' tutte. Le altre pelli (assi, grotta, muschio, prato...) arrivano da modelli/bosco_blender.py."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from bosco_blender import *

flat = lambda p: p * [1, 1, 0]
def m_sabbia(path, rng, w=12, h=12):
    """Fondo di sabbia: increspature che si biforcano, conchiglie, sassolini, qualche stella marina."""
    wipe(); rip = lambda p: np.sin((p[:, 1] + .55 * noise(flat(p), 2.6, 3) + .16 * noise(flat(p), .7, 4)) * 9.2); amp = lambda p: .55 + .45 * noise(flat(p), 3.4, 5)
    def height(p): r = rip(p); return .055 * amp(p) * (np.sign(r) * np.abs(r) ** .8) + .10 * noise(flat(p), 3, 6) + .012 * noise(p, .09, 7) + .008 * noise(p, .035, 8)
    o, p = ground(w, h, 1150, height); r = rip(p) * amp(p); v = np.clip(.52 + .22 * r + .16 * noise(flat(p), 2.1, 9) + .10 * noise(p, .05, 10), 0, 1); dye(o, shades(v, (0, '#dcbd97'), (.4, '#f1dab6'), (.75, '#fcefd6'), (1, '#ffffff')))
    g = spots(rng, 2600, w, h, .02, .10, .55, .0); g[:, 2] = height(g[:, :3] * [1, 1, 0]); scatter_mesh('sassolini', pebble(rng), g, shades(rng.random(len(g)), (0, '#8f7a66'), (.5, '#d8b999'), (.8, '#f3d9c0'), (1, '#e89a86')))
    a = np.linspace(-1.15, 1.15, 13); P = [np.r_[[[0, 0, .05]], np.c_[np.sin(a) * q * (1 + .05 * np.cos(a * 11)), np.cos(a) * q * (1 + .05 * np.cos(a * 11)), z + .06 * np.cos(a * 11) * q]] for q, z in ((.5, .30), (1., .02))]; P = np.r_[P[0], P[1][1:]]; F = np.r_[[[0, i + 2, i + 1, i + 1] for i in range(12)], [[i + 1, i + 2, i + 15, i + 14] for i in range(12)]]; s = spots(rng, 70, w, h, .10, .30, .9, .02); s[:, 2] = height(s[:, :3] * [1, 1, 0]) + .01; c = shades(rng.random(len(s)), (0, '#fff4e4'), (.4, '#ffc9b0'), (.7, '#e98f86'), (1, '#c9a0d8')); scatter_mesh('conchiglie', (P, F), s, c)
    t = np.linspace(0, 2 * np.pi, 41)[:-1]; q = .30 + .70 * np.abs(np.cos(t * 2.5)) ** 2.2; P = np.r_[[[0, 0, .20]], np.c_[np.cos(t) * q * .5, np.sin(t) * q * .5, .15 * (1 - .3 * q)], np.c_[np.cos(t) * q, np.sin(t) * q, 0 * t]]; F = np.r_[[[0, 1 + i, 1 + (i + 1) % 40, 1 + (i + 1) % 40] for i in range(40)], [[1 + i, 41 + i, 41 + (i + 1) % 40, 1 + (i + 1) % 40] for i in range(40)]]
    s = spots(rng, 7, w * .9, h * .9, .30, .46, 1., .02); s[:, 2] = height(s[:, :3] * [1, 1, 0]) + .02; scatter_mesh('stelle', (P, F), s, shades(rng.random(len(s)), (0, '#f0592e'), (.5, '#f9a03c'), (1, '#d8406a'))); photo(path, w, h)
def m_corallo(path, rng, w=6, h=6):
    """Corallo duro: solchi a labirinto e polipi tondi. Quasi bianco: il colore lo da' chi lo usa."""
    wipe(); mz = lambda p: noise(warp(p, .32, .9, 3), .42, 5) + .45 * noise(warp(p, .2, .5, 13), .21, 6); W_ = lambda p: ease((noise(flat(p), 2.3, 8) + .15) / .3)
    def pol(p): _, e, d, own, _ = plates(p, .34, .34, 9); q = np.linalg.norm(d, axis=1) / .17; return np.where(q < 1, np.sqrt(np.clip(1 - q * q, 0, 1)) * .14 - .10 * (q < .36) * (1 - q / .36), 0) - .03
    def height(p): k = W_(p); m = 1 - ease(np.abs(mz(p)) / .30); return (1 - k) * (.16 - .17 * m + .02 * noise(p, .06, 10)) + k * (pol(p) + .02 * noise(p, .08, 11)) + .12 * noise(flat(p), 1.8, 12)
    o, p = ground(w, h, 1150, height); k = W_(p); m = 1 - ease(np.abs(mz(p)) / .30); q = pol(p); v = np.clip((1 - k) * (.86 - .60 * m) + k * (.50 + 3. * np.clip(q, -.1, .16)) + .06 * noise(p, .05, 13), 0, 1); dye(o, shades(v, (0, '#6d5d62'), (.4, '#b9a5a3'), (.75, '#ece0da'), (1, '#ffffff'))); photo(path, w, h)
def m_alga(path, rng, w=3, h=6):
    """Lamina d'alga: nervature ondulate nel verso della foglia, bolle, bordi piu' chiari."""
    wipe(); r = lambda p: np.sin((p[:, 0] + .10 * noise(flat(p), (.8, 2.4, 1), 3)) * 14 + 1.4 * noise(flat(p), (.5, 1.4, 1), 4)); o, p = ground(w, h, 900, lambda p: .035 * r(p) + .05 * noise(flat(p), (.35, .8, 1), 5) + .008 * noise(p, .05, 6)); v = np.clip(.5 + .20 * r(p) + .30 * noise(flat(p), (.5, 1.6, 1), 7) + .10 * noise(p, .06, 8), 0, 1); dye(o, shades(v, (0, '#5b5a1a'), (.4, '#93932a'), (.75, '#c9c24a'), (1, '#f0e88a'))); s = spots(rng, 160, w, h, .02, .06, .8, .02); scatter_mesh('bolle', pebble(rng), s, np.broadcast_to(rgb('#e8dc7a'), (len(s), 3))); photo(path, w, h)
def m_marmo(path, rng, w=22, h=22):
    """Mezzo viale antico, da 0 (centro) a 22 metri: lastre grandi, una greca verso il bordo, crepe, sabbia nelle fughe."""
    wipe(); S_ = 2.2; X = lambda p: p[:, 0] + w / 2; own = rng.random(4000)
    def cell(p): x, y = X(p), p[:, 1] + h / 2; row = np.floor(x / S_); y2 = y + (row % 2) * S_ * .5; col = np.floor(y2 / S_); ex = np.minimum(x % S_, S_ - x % S_); ey = np.minimum(y2 % S_, S_ - y2 % S_); return np.minimum(ex, ey), ((row * 37 + (col % 10) * 11) % 4000).astype(int), row
    U = np.array([[1, 1, 1, 1, 1, 1, 1, 0], [1, 0, 0, 0, 0, 0, 1, 0], [1, 0, 1, 1, 1, 0, 1, 0], [1, 0, 1, 0, 1, 0, 1, 0], [1, 0, 1, 0, 0, 0, 1, 0], [1, 0, 1, 1, 1, 1, 1, 0], [1, 0, 0, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1, 1, 1]])   # un modulo della greca
    band = lambda p: (X(p) > 13.2) & (X(p) < 15.4)
    def fret(p): i = np.clip(((X(p) - 13.3) / 2. * 8).astype(int), 0, 7); j = (((p[:, 1] + h / 2) / 2.2 * 8) % 8).astype(int); return U[i, j]
    crack = lambda p: 1 - ease(np.abs(noise(warp(p, .3, 1.2, 21), 3.4, 22)) / .018)
    def height(p): e, i, _ = cell(p); b = band(p); return np.where(b, .02 * fret(p), .05 * (own[i] - .5) - .07 * (1 - ease(e / .09))) + .012 * noise(p, .35, 5) - .05 * crack(p) - .05 * ((X(p) > 13.) & (X(p) < 13.2) | (X(p) > 15.4) & (X(p) < 15.6))
    o, p = ground(w, h, 1200, height); e, i, _ = cell(p); vein = 1 - ease(np.abs(noise(warp(p, .5, 1.5, 31), (1.8, 3.2, 1), 32)) / .08); v = np.clip(.60 + .26 * (own[i] - .5) + .14 * noise(flat(p), 1.6, 33) - .20 * vein + .05 * noise(p, .08, 34), 0, 1); c = shades(v, (0, '#a89d92'), (.45, '#d6cabb'), (.8, '#f4ebdd'), (1, '#fffaf0')); f = fret(p)[:, None]; c = np.where(band(p)[:, None], np.where(f > 0, rgb('#2f7f8e'), rgb('#efe2c8')) * (.86 + .16 * noise(p, .5, 36))[:, None], c); sand = np.clip(ease((.12 - e) / .1) * ~band(p) + ease((noise(flat(p), 2.8, 41) - .42) / .2) * .8, 0, 1)[:, None]; dye(o, (c * (1 - sand) + rgb('#dcb67e') * sand) * (1 - .55 * crack(p))[:, None]); photo(path, w, h)
def m_statua(path, rng, w=7, h=7):
    """Marmo di statue e colonne: liscio, venato, mangiato dal tempo, con macchie d'alga negli incavi."""
    wipe(); pit = lambda p: ease((noise(warp(p, .1, .3, 3), .22, 4) - .34) / .2) * ease((noise(flat(p), 1.6, 5) + .1) / .3); crack = lambda p: 1 - ease(np.abs(noise(warp(p, .3, .8, 6), 2.6, 7)) / .014); height = lambda p: .05 * noise(flat(p), 1.4, 8) + .015 * noise(p, .18, 9) - .07 * pit(p) - .06 * crack(p); o, p = ground(w, h, 1050, height); vein = 1 - ease(np.abs(noise(warp(p, .4, 1.1, 10), (1.4, 2.6, 1), 11)) / .06); v = np.clip(.70 + .16 * noise(flat(p), 1.3, 12) - .22 * vein + .05 * noise(p, .06, 13) - .25 * pit(p), 0, 1); c = shades(v, (0, '#8f8c84'), (.45, '#ccc5b8'), (.8, '#f2ece0'), (1, '#fffdf6')); a = np.clip(.75 * ease((noise(warp(p, .3, .7, 14), 1.7, 15) - .22) / .25) + .5 * pit(p), 0, 1); dye(o, mixc(c, rgb('#7f9a72'), a * .6) * (1 - .55 * crack(p))[:, None]); photo(path, w, h)
def m_pelle(path, rng, w=4, h=4):
    """Pelle di animale marino: liscia, pori e bollicine, macchie scure. Quasi bianca: si tinge."""
    wipe(); 
    def bub(p, s, seed): _, e, d, own, _ = plates(p, s, s, seed); q = np.linalg.norm(d, axis=1) / (s * .42); return np.sqrt(np.clip(1 - q * q, 0, 1)) * s * .30, own
    height = lambda p: bub(p, .22, 3)[0] * .55 + bub(p, .09, 4)[0] * .6 + .06 * noise(flat(p), .9, 5) - .03 * (1 - ease(np.abs(noise(warp(p, .1, .3, 6), .5, 7)) / .08)); o, p = ground(w, h, 1100, height); a = bub(p, .22, 3)[0]; spot = ease((noise(warp(p, .2, .4, 8), .85, 9) - .22) / .12); v = np.clip(.72 + 1.6 * (a - .02) + .12 * noise(p, .3, 10) - .34 * spot, 0, 1); dye(o, shades(v, (0, '#7c6d74'), (.45, '#bfaeb2'), (.8, '#efe6e6'), (1, '#ffffff'))); photo(path, w, h)
def m_ferro(path, rng, w=8, h=8):
    """Lamiera vecchia: pannelli sovrapposti, file di bulloni, ruggine che cola."""
    wipe(); own = rng.random(400)
    def cell(p): y = p[:, 1] + h / 2; r = np.floor(y / 2.0); x = p[:, 0] + w / 2 + (r % 2) * 1.1; c = np.floor(x / 2.66); return np.minimum(x % 2.66, 2.66 - x % 2.66), np.minimum(y % 2., 2. - y % 2.), ((r * 7 + (c % 3)) % 400).astype(int)
    height = lambda p: (lambda a, b, i: .05 * (own[i] - .5) - .06 * (1 - ease(np.minimum(a, b) / .05)) + .03 * noise(flat(p), 1.6, 3) + .012 * noise(p, .2, 4) + .01 * noise(p, .05, 5))(*cell(p)); o, p = ground(w, h, 1100, height); a, b, i = cell(p); rust = np.clip(.5 + .55 * noise(warp(p, .3, .8, 6) * [1, .45, 1], .7, 7) + .4 * noise(p, .18, 8) + .35 * (1 - ease(np.minimum(a, b) / .35)), 0, 1); c = mixc(rgb('#7f8d92'), rgb('#c3ccca'), np.clip(.5 + .3 * own[i] + .2 * noise(p, .3, 9), 0, 1)); q = ease((rust - .52) / .22); c = mixc(c, shades(np.clip(.5 + .5 * noise(p, .22, 10), 0, 1), (0, '#6b2f16'), (.5, '#a8512a'), (1, '#d98a4a')), q); dye(o, c * (1 - .45 * (1 - ease(np.minimum(a, b) / .06)))[:, None])
    B = [];
    for r in range(5):
        for x in np.arange(-w / 2 - .2, w / 2 + .3, .44): B.append((x, -h / 2 + r * 2. + .20)); B.append((x, -h / 2 + r * 2. - .20))
        for c_ in range(-1, 5):
            for k in range(4): x = -w / 2 + c_ * 2.66 - (r % 2) * 1.1; B += [(x + .2, -h / 2 + r * 2. + .45 + k * .37), (x - .2, -h / 2 + r * 2. + .45 + k * .37)]
    B = np.array(B); s = np.c_[B, np.full(len(B), .02), rng.uniform(0, 6, len(B)), np.full(len(B), .07), np.full(len(B), .7), 0 * B[:, 0]]; scatter_mesh('bulloni', pebble(rng), s, mixc(rgb('#9aa3a2'), rgb('#a8623a'), rng.random(len(B)))); photo(path, w, h)
def m_basalto(path, rng, w=12, h=12):
    """Colonne di basalto a sei lati viste da sopra, con la lava accesa nelle fessure."""
    from scipy.spatial import cKDTree
    wipe(); a = 1.15; C = np.array([[i * a * 1.5, (j + (i % 2) * .5) * a * 3 ** .5] for i in range(-8, 9) for j in range(-7, 8)]) + rng.normal(0, .075, (255, 2)); tree = cKDTree(C); own, tilt = rng.random(len(C)), rng.normal(0, .045, (len(C), 2))
    def cell(p): q = warp(p, .05, .5, 3); d, i = tree.query(q[:, :2], k=2); A, B = C[i[:, 0]], C[i[:, 1]]; return i[:, 0], (d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * np.linalg.norm(B - A, axis=1)), q[:, :2] - A
    wide = lambda p: .05 + .075 * ease((noise(flat(p), 3.2, 4) + .25) / .5)
    def height(p): i, e, d = cell(p); w_ = wide(p); return np.where(e < w_, -.34, .22 * (own[i] - .5) + (tilt[i] * d).sum(1) - .10 * (1 - ease((e - w_) / .16)) ** 2 + .02 * noise(p, .25, 5) + .012 * noise(p, .06, 6) + .5 * facets(p, .5, .5, 7, .05, .02)[0])
    o, p = ground(w, h, 1250, height); i, e, _ = cell(p); w_ = wide(p); v = np.clip(.40 + .34 * own[i] + .16 * noise(p, .4, 8) + .10 * noise(p, .07, 9), 0, 1); c = shades(v, (0, '#4a4648'), (.4, '#75706f'), (.75, '#a09a96'), (1, '#c8c2bb')); hot = np.clip(1 - e / w_, 0, 1); c = np.where((e < w_)[:, None], shades(np.clip(.25 + hot + .2 * noise(p, .5, 10), 0, 1), (0, '#c21c02'), (.5, '#ff5a08'), (1, '#ffc23c')), c * (1 - .5 * ease((w_ + .07 - e) / .07))[:, None] + rgb('#ff5a10') * (.25 * ease((w_ + .16 - e) / .16))[:, None]); dye(o, c); photo(path, w, h, floor=-.36)
def m_cristallo(path, rng, w=7, h=7):
    """Parete di geode: punte e facce tagliate, chiare sugli spigoli. Quasi bianca: si tinge."""
    wipe(); f = lambda p: (facets(warp(p, .25, 1.6, 3), 1.7, 1.1, 4, .95, .55), facets(p, .55, .40, 6, .28, .03), facets(p, .16, .14, 8, .06, .004)); height = lambda p: (lambda a, b, c: 1.0 * a[0] + b[0] + c[0])(*f(p)); o, p = ground(w, h, 1250, height); (a, i), (b, j), (c_, k) = f(p); R = np.random.default_rng(9).random((3, 99999)); v = np.clip(.18 + .50 * R[0][i % 99999] + .16 * R[1][j % 99999] + .05 * R[2][k % 99999] + .30 * a, 0, 1); dye(o, shades(v, (0, '#6a5f86'), (.3, '#a79cc4'), (.6, '#ddd6ee'), (1, '#ffffff'))); photo(path, w, h)
def m_vena(path, rng, w=12, h=12):
    """Roccia scura di miniera con vene d'oro che luccicano e pepite."""
    wipe(); vein = lambda p: np.maximum(1 - ease(np.abs(noise(warp(p, .5, 1.4, 21), (5, 2.2, 1), 22)) / .055), .8 * (1 - ease(np.abs(noise(warp(p, .4, 1., 23), (2.2, 4, 1), 24)) / .035)) * (noise(flat(p), 3, 25) > .05))
    def parts(p): q = warp(p, .35, (3, 2, 1), 3); a, i = facets(q, 2.1, 1.5, 4, .34, .38); b, j = facets(warp(p, .12, .9, 13), .75, .55, 6, .30, .12); c, k = facets(p, .26, .22, 8, .26, .03); return a, b, c, i, j
    R = np.random.default_rng(9).random((2, 99999)); height = lambda p: (lambda a, b, c, i, j: a + b + c + .05 * noise(p, .5, 9) + .10 * vein(p))(*parts(p)); o, p = ground(w, h, 1250, height); a, b, c_, i, j = parts(p); v = np.clip(.40 + .20 * R[0][i % 99999] + .14 * R[1][j % 99999] + .25 * a + .5 * b + .10 * noise(p, .07, 10), 0, 1); c = shades(v, (0, '#4b423f'), (.35, '#776a63'), (.7, '#a89a8f'), (1, '#d2c6ba')); g = ease(vein(p) / .5); dye(o, mixc(c, shades(np.clip(.5 + .5 * noise(p, .16, 12), 0, 1), (0, '#b8660c'), (.5, '#ffb01c'), (1, '#fff08a')), g))
    s = spots(rng, 900, w, h, .04, .13, .9, .0); q = s[:, :3] * [1, 1, 0]; s = s[noise(warp(q, .5, 1.4, 21), (5, 2.2, 1), 22).__abs__() < .13]; s[:, 2] = height(s[:, :3] * [1, 1, 0]) + .03; scatter_mesh('pepite', pebble(rng), s, shades(rng.random(len(s)), (0, '#d88410'), (.6, '#ffc02c'), (1, '#fff0a0'))); photo(path, w, h)
def m_rotaie(path, rng, w=22, h=22):
    """Mezza strada di miniera, da 0 (centro) a 22 metri: terra battuta e carbone, un binario con le traverse fra 5 e 9 metri."""
    wipe(); X = lambda p: p[:, 0] + w / 2; height = lambda p: .13 * noise(flat(p), 2.4, 3) + .05 * noise(p, .5, 4) + .015 * noise(p, .1, 5) - .10 * np.exp(-((X(p) - 7) / 2.6) ** 2); o, p = ground(w, h, 1200, height); v = np.clip(.5 + .35 * noise(flat(p), 2.8, 6) + .2 * noise(p, .4, 7) + .12 * noise(p, .08, 8), 0, 1); c = shades(v, (0, '#5b4030'), (.4, '#8a6446'), (.75, '#b48a62'), (1, '#d2ab7e')); coal = ease((noise(warp(p, .4, 1.2, 9), 2.2, 10) - .30) / .2); dye(o, mixc(c, rgb('#4a3e38'), coal * .7))
    s = spots(rng, 9000, w, h, .03, .22, .5, -.01); q = s[:, :3] * [1, 1, 0]; keep = (np.abs(X(q) - 7) < 2.7) | (rng.random(len(s)) < .22); s = s[keep]; s[:, 2] += height(s[:, :3] * [1, 1, 0]); scatter_mesh('sassi', pebble(rng), s, shades(rng.random(len(s)), (0, '#5a5048'), (.5, '#91857a'), (1, '#c9bcae')))
    def bar(name, x, y, z, a, b, c, col, seed):
        nx, ny = 26, max(4, int(b * 9)); g = np.stack(np.meshgrid(np.linspace(-1, 1, nx), np.linspace(-1, 1, ny), indexing='ij'), -1).reshape(-1, 2); q = np.c_[x + g[:, 0] * a, y + g[:, 1] * b, np.full(len(g), z)]; e = np.minimum(a * (1 - abs(g[:, 0])), b * (1 - abs(g[:, 1]))); q[:, 2] += c - c * (1 - ease(e / .05)) ** 2 + .02 * noise(q, (.9, .05, 1) if a > b else (.05, .9, 1), seed); i = np.arange(nx * ny).reshape(nx, ny); t = thing(name, q, np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)); t.data.shade_smooth(); dye(t, col(q)); return t
    n = 16
    for k in range(n): y = -h / 2 + (k + .5) * h / n; sd = int(rng.integers(999)); m = rng.uniform(.75, 1.12); bar(f'traversa {k}', 7 - w / 2 + rng.uniform(-.1, .1), y, -.03, 2.15, .27, .16, lambda q: mixc(rgb('#5e3f28'), rgb('#a5774c'), np.clip(.5 + .5 * noise(q, (1.6, .06, 1), sd), 0, 1)) * m, sd)
    for x in (5.8, 8.2): bar(f'rotaia {x}', x - w / 2, 0, .06, .11, h / 2 + .4, .20, lambda q: mixc(rgb('#8f9498'), rgb('#dfe4e6'), np.clip(.6 + .4 * noise(q, (.05, .8, 1), 3), 0, 1)) * np.where(np.abs(q[:, 0] - x + w / 2) > .075, .45, 1.)[:, None], 5)
    photo(path, w, h)
def m_lumini(path, rng, w=6, h=6):
    """Muschio scuro di caverna con germogli che fanno luce, azzurri e verdi."""
    wipe(); hh = lambda p: .22 * noise(flat(p), 1.1, 3) + .10 * noise(flat(p), .4, 4); o, p = ground(w, h, 500, hh); dye(o, shades(np.clip(.5 + .5 * noise(p, .5, 5), 0, 1), (0, '#1d2a2c'), (1, '#36484a'))); P = np.array([[0, -.10, 0], [0, .10, 0], [.16, .08, .6], [.16, -.08, .6], [.45, 0, 1.]]); F = np.array([[0, 1, 2], [0, 2, 3], [3, 2, 4]]); s = spots(rng, 90000, w, h, .05, .13, 1.1, 0.); s[:, 2] = hh(s[:, :3] * [1, 1, 0]); s[:, 6] = rng.uniform(-.2, .8, len(s)); scatter_mesh('fili', (P, F), s, shades(np.clip(.5 + .5 * noise(s[:, :3], .4, 6) + rng.normal(0, .15, len(s)), 0, 1), (0, '#3f5552'), (.5, '#6d8784'), (1, '#a4b8b0')))
    s = spots(rng, 520, w, h, .03, .085, 1., 0.); s[:, 2] = hh(s[:, :3] * [1, 1, 0]) + .11; scatter_mesh('germogli', pebble(rng), s, shades(rng.random(len(s)), (0, '#12e0ff'), (.6, '#20ffc0'), (1, '#7aff50'))); photo(path, w, h)
NUOVE = dict(sabbia=m_sabbia, corallo=m_corallo, alga=m_alga, marmo=m_marmo, statua=m_statua, pelle=m_pelle, ferro=m_ferro, basalto=m_basalto, cristallo=m_cristallo, vena=m_vena, rotaie=m_rotaie, lumini=m_lumini)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for i, (n, f) in enumerate(NUOVE.items()):
        if len(sys.argv) < 3 or n in sys.argv[2:]: f(os.path.join(out, n), np.random.default_rng(100 + i))
