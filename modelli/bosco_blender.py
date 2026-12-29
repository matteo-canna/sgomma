"""Materiali e pezzi del bosco di Pianeta Terra, scolpiti con Blender (il modulo `bpy`): servono al Grande albero e alla Gola.
Uso: python3 modelli/bosco_blender.py <cartella> [nomi]   Scrive per ogni materiale `nome.png` (il colore, fotografato dall'alto) e `nome-alto.png` (l'altezza vera, da cui il
gioco ricava il rilievo), `alti.json` (quanti metri dal punto piu' basso al piu' alto), `bosco.npz` (i modelli) e `bosco.blend`. Senza nomi rifa' tutto: qualche minuto.
Qui Z e' in alto; alla consegna si gira come nel gioco (Y in alto)."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gola_blender import *
from PIL import Image
from scipy.ndimage import gaussian_filter

# ---------------------------------------------------------------- fotografia: colore e altezza dello stesso riquadro
def photo(path, w, h, floor=None, samples=20):
    """Colore e altezza. `floor`: sotto questa quota l'altezza non conta (il fondo delle fessure)."""
    shot(path + '.png', w, h, 1024, samples); s = bpy.context.scene
    hi = max((np.array(o.bound_box)[:, 2].max() for o in bpy.data.objects if o.type == 'MESH')); lo = floor if floor is not None else min((np.array(o.bound_box)[:, 2].min() for o in bpy.data.objects if o.type == 'MESH'))
    m = bpy.data.materials.new('quota'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); g = t.nodes.new('ShaderNodeNewGeometry'); x = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = lo; r.inputs[2].default_value = hi; e = t.nodes.new('ShaderNodeEmission'); u = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(g.outputs['Position'], x.inputs[0]); t.links.new(x.outputs[2], r.inputs[0]); t.links.new(r.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], u.inputs[0])
    for o in bpy.data.objects:
        if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(m)
    s.view_settings.view_transform = 'Raw'; s.cycles.samples = 4; s.render.image_settings.color_mode = 'BW'; s.render.image_settings.color_depth = '16'; tmp = path + '-16.png'; s.render.filepath = tmp; bpy.ops.render.render(write_still=True)
    a = np.asarray(Image.open(tmp)).astype(float) / 65535; os.remove(tmp); b, c = np.percentile(a, (0.4, 99.8)); a = gaussian_filter(np.clip((a - b) / (c - b), 0, 1), 0.6)
    np.savez_compressed(path + '-alto.npz', h=np.round(a * 65535).astype(np.uint16), m=np.array([w, h, (hi - lo) * (c - b)])); print('altezza', os.path.basename(path), round(float((hi - lo) * (c - b)), 3), flush=True)
F2 = lambda x, y: np.array([x, y, 1.0])
def warp(p, by, size, seed): q = p.copy(); q[:, 0] += by * noise(p * [1, 1, 0], size, seed); q[:, 1] += by * noise(p * [1, 1, 0], size, seed + 50); return q
def plates(p, sx, sy, seed, near=2):
    """Placche irregolari larghe circa `sx` per `sy` metri: numero della placca, distanza dal solco in metri, posto dentro la placca."""
    from scipy.spatial import cKDTree
    q = p[:, :2] / [sx, sy]; lo = np.floor(q.min(0)).astype(int) - 2; n = np.ceil(q.max(0)).astype(int) + 3 - lo; r = np.random.default_rng(seed); C = np.stack(np.meshgrid(np.arange(n[0]), np.arange(n[1]), indexing='ij'), -1).reshape(-1, 2) + lo; C = C + [0, .5] * (C[:, :1] % 2) + r.uniform(.08, .92, C.shape)
    d, i = cKDTree(C).query(q, k=max(2, near), workers=-1); g = C[i[:, 1]] - C[i[:, 0]]; u = np.linalg.norm(g, axis=1); e = (d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * u) * np.hypot(g[:, 0] * sx, g[:, 1] * sy) / u; return i[:, 0], e, (q - C[i[:, 0]]) * [sx, sy], r.random(len(C)), (C, d, i, q)
def facets(p, sx, sy, seed, tilt, rise, near=7):
    """Sfaccettature da scalpello: ogni punto sta sul piu' alto dei piani inclinati vicini. Sempre spigoli netti, mai righe curve."""
    _, _, _, own, (C, d, i, q) = plates(p, sx, sy, seed, near); r = np.random.default_rng(seed + 1); T = r.normal(0, tilt, C.shape); O = r.uniform(-rise, rise, len(C)); v = np.stack([O[i[:, k]] + ((q - C[i[:, k]]) * [sx, sy] * T[i[:, k]]).sum(1) - 1.1 * rise * d[:, k] ** 2 for k in range(i.shape[1])], 1); j = v.argmax(1); return v.max(1), i[np.arange(len(q)), j]
def splits(p, rng, n, w, h, long, wide):
    """Crepe del legno: fusi sottili nel verso della vena. 1 dove il legno e' aperto."""
    o = np.zeros(len(p))
    for _ in range(n): x, y, l, k, a = rng.uniform(-w / 2, w / 2), rng.uniform(-h / 2, h / 2), long * rng.uniform(.35, 1), wide * rng.uniform(.5, 1), rng.uniform(-.02, .02); t = np.abs(p[:, 1] - y) / l; m = t < 1; c = k * (1 - t[m] ** 2); o[m] = np.maximum(o[m], 1 - ease(np.abs(p[m, 0] - x - a * (p[m, 1] - y)) / np.maximum(c, 1e-4)))
    return o
even = lambda a: (a - a.mean()) / (a.std() + 1e-9)                          # altezze riportate alla stessa scala, per dare il colore
def shades(v, *stops):
    c = np.array([rgb(s) for _, s in stops]); x = [k for k, _ in stops]; return np.stack([np.interp(v, x, c[:, k]) for k in range(3)], -1)

# foglie vere: sagoma con la nervatura, un poco piegate. Punti nel piano XY, lunghe 1
def leaf(kind):
    if kind == 'acero': a = [(0, -.42, .02), (.10, -.12, .05), (.42, -.26, 0), (.33, -.02, .05), (.62, .16, -.03), (.34, .20, .06), (.36, .46, 0), (.14, .34, .07), (0, .74, -.04)]
    elif kind == 'quercia': a = [(0, -.5, .02), (.09, -.3, .05), (.24, -.22, .02), (.14, -.08, .06), (.31, .04, .01), (.17, .16, .06), (.28, .32, .0), (.13, .42, .05), (0, .58, -.02)]
    else: a = [(0, -.5, .0), (.14, -.32, .05), (.24, -.08, .06), (.24, .14, .05), (.15, .36, .02), (0, .56, -.05)]
    a = np.array(a); k = len(a); mid = np.c_[np.zeros(k), a[:, 1], np.r_[a[0, 2], np.full(k - 2, -.02), a[-1, 2]]]; P = np.r_[mid, a, a * [-1, 1, 1]]; F = []
    for i in range(k - 1): F += [[i, k + i, k + i + 1], [i, k + i + 1, i + 1], [i, 2 * k + i + 1, 2 * k + i], [i, i + 1, 2 * k + i + 1]]
    return P, np.array(F)
def leaves(rng, n, w, h, lo, hi, depth, colours, kinds=('acero', 'quercia', 'tonda'), lean=0.55, where=None, name='foglie'):
    """Foglie una sull'altra, girate e inclinate a caso; la tinta e' una per foglia, piu' chiara sulla nervatura."""
    for j, kind in enumerate(kinds):
        P, F = leaf(kind); m = n // len(kinds); at = np.c_[rng.uniform(-w / 2 - .3, w / 2 + .3, m), rng.uniform(-h / 2 - .3, h / 2 + .3, m), rng.uniform(0, 1, m)]
        if where is not None: at = at[where(at) > rng.random(m)]; m = len(at)
        s = rng.uniform(lo, hi, m); a, b, g = rng.uniform(0, 6.283, m), rng.normal(0, lean, m), rng.normal(0, lean, m); q = P[None] * s[:, None, None]; bend = rng.uniform(-.5, .5, m)[:, None]; q[..., 2] += bend * q[..., 1] ** 2 / s[:, None]
        y = q[..., 1] * np.cos(b)[:, None] - q[..., 2] * np.sin(b)[:, None]; z = q[..., 1] * np.sin(b)[:, None] + q[..., 2] * np.cos(b)[:, None]; x = q[..., 0] * np.cos(g)[:, None] + z * np.sin(g)[:, None]; z = -q[..., 0] * np.sin(g)[:, None] + z * np.cos(g)[:, None]
        p = np.stack([x * np.cos(a)[:, None] - y * np.sin(a)[:, None] + at[:, 0:1], x * np.sin(a)[:, None] + y * np.cos(a)[:, None] + at[:, 1:2], z + at[:, 2:3] * depth], -1).reshape(-1, 3); k = len(P); f = (F[None] + np.arange(m)[:, None, None] * k).reshape(-1, 3)
        me = bpy.data.meshes.new(name); me.vertices.add(len(p)); me.vertices.foreach_set('co', p.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel().astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3)); me.update(calc_edges=True); me.shade_smooth(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        c = colours(rng, at, m); vein = np.r_[np.full(k // 3, 1.22), np.full(k - k // 3, .93)]; dye(o, (c[:, None] * vein[None, :, None]).reshape(-1, 3))
def grass(rng, n, w, h, tones, tall, wide, where=None):
    """Fili d'erba curvi, a ciuffi."""
    t = np.linspace(0, 1, 4); P = np.concatenate([np.c_[u * u * .55, s * .5 * wide * (1 - u ** 1.6), u][None] for u in t for s in (-1, 1)]).reshape(-1, 3); F = np.array([[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(3)]); s = spots(rng, n, w, h, tall * .6, tall, 1.)
    if where is not None: s = s[where(s) > rng.random(len(s))]
    m = len(s); clump = noise(s[:, :3] * [1, 1, 0], .55, 9); s[:, 4] *= 1 + .45 * clump; s[:, 6] = rng.uniform(.3, 1.1, m); s[:, 3] = noise(s[:, :3] * [1, 1, 0], .9, 12) * 5 + rng.normal(0, .8, m); c = mixc(rgb(tones[0]), rgb(tones[1]), np.clip(.5 + .4 * clump + rng.normal(0, .16, m), 0, 1)); c = mixc(c, rgb(tones[2]), (rng.random(m) < .1) * 1.); return scatter_mesh('fili', (P, F), s, c)
AUTUNNO = ['#d9601c', '#ee9430', '#f4b843', '#c8401c', '#b02f1c', '#efc558', '#e07a24', '#a89a38', '#8a5a2a']
def autumn(rng, at, m): return np.array([rgb(c) for c in AUTUNNO])[rng.choice(len(AUTUNNO), m, p=[.2, .17, .13, .15, .07, .09, .1, .05, .04])] * rng.uniform(.72, 1.1, (m, 1))

# ---------------------------------------------------------------- i materiali
def m_corteccia(path, rng, w=8, h=16):
    """Corteccia vecchia: scaglie lunghe una sull'altra, spaccature nel verso del tronco, fibre e licheni."""
    wipe(); R = np.random.default_rng(9).random((2, 9999)); seed = int(rng.integers(99))
    def parts(p): q = warp(warp(p, .24, (1.6, 4.5, 1), 3), .04, .35, 23); a, i = facets(q, .80, 5.0, 5, (.20, .03), .17); b, j = facets(q, .27, 1.7, 7, (.18, .025), .05); return q, a, b, R[0][i % 9999], R[1][j % 9999], splits(q, np.random.default_rng(seed), 52, w, h, 3.4, .075)
    def height(p): q, a, b, o1, o2, k = parts(p); return a + b + .035 * noise(q, (.08, 2.0, 1), 7) + .010 * noise(p, .07, 8) - .26 * k
    o, p = ground(w, h, 1250, height); q, a, b, o1, o2, k = parts(p); v = .24 + .20 * o1 + .12 * o2 + .11 * even(a) + .06 * even(b) + .20 * noise(q, (.08, 2.0, 1), 7) + .10 * noise(p, (1.6, 4, 1), 11); c = shades(np.clip(v, 0, 1), (0, '#3a2114'), (.25, '#64402a'), (.5, '#8d6246'), (.75, '#b18a68'), (1, '#d2b08c')); lic = ease((noise(p, (1.3, 2.6, 1), 14) + .5 * noise(p, .22, 15) - .45) / .3); dye(o, (c * (1 - lic * .4)[:, None] + rgb('#8f9860') * (lic * .4)[:, None]) * (1 - .55 * k)[:, None]); photo(path, w, h)
def half_road(p, w): return p[:, 0] + w / 2                                                                     # metri dal centro della strada
def m_terra(path, rng, seed, w=25, h=50):
    """Mezza strada nel bosco: terra battuta con i solchi, sassi piantati dentro, radichette, erba e foglie sul ciglio."""
    wipe(); edge = lambda p: 20.4 + .9 * noise(p * [0, 1, 0], 3.4, seed) + .4 * noise(p * [0, 1, 0], .9, seed + 1) - half_road(p, w); rut = lambda p: sum(np.exp(-((half_road(p, w) - q - .6 * noise(p * [0, 1, 0], 11, seed + k)) / .8) ** 2) for k, q in enumerate((3.6, 7.6, 12.6, 16.4)))
    tread = lambda p: np.sin(p[:, 1] * 9 + 2.2 * np.abs(np.sin(p[:, 0] * 4))) * rut(p) * ease((noise(p, (2, 6, 1), seed + 20) + .15) / .4)
    o, p = ground(w, h, 1250, lambda p: .15 * noise(p, (2.4, 4, 1), seed + 5) + .07 * noise(p, .75, seed + 6) + .03 * noise(p, .22, seed + 16) - .12 * rut(p) + .022 * tread(p)); e, r = edge(p), np.clip(rut(p), 0, 1); wet = ease((noise(p, (3, 5, 1), seed + 9) - .1) / .5)
    c = shades(np.clip(.5 + .34 * noise(p, (3.4, 6, 1), seed + 8) + .22 * noise(p, .5, seed + 9) + .10 * r + .06 * tread(p), 0, 1), (0, '#6b4226'), (.35, '#97663c'), (.6, '#bd8650'), (.85, '#d6a56c'), (1, '#e6c08c')); c = c * (1 - .24 * wet * (1 - r))[:, None]; c = mixc(c, rgb('#6a5226'), ease((2.4 - e) / 2.4) * .55); c = mixc(c, rgb('#53701f'), ease(-e / .5)); dye(o, c * (1 + .12 * noise(p, .16, seed + 10))[:, None])
    s = spots(rng, 15000, w, h, .05, .42, .42, -.03); q = s[:, :3] * [1, 1, 0]; keep = rng.random(len(s)) < .16 + .45 * ease((5 - edge(q)) / 5) + .16 * (1 - np.clip(rut(q), 0, 1)); s = s[keep & (edge(q) > -.6)]; scatter_mesh('sassi', pebble(rng), s, mixc(rgb('#8d7a69'), rgb('#dccdb6'), rng.random(len(s)) ** 1.3))
    grass(rng, 95000, w, h, ('#5f7d26', '#a9b84a', '#d9c868'), .8, .13, lambda s: (edge(s[:, :3] * [1, 1, 0]) < rng.exponential(.4, len(s)) - .15) * 1.)
    leaves(rng, 5200, w, h, .34, .62, .16, autumn, where=lambda a: .035 + .75 * np.exp(-((edge(a * [1, 1, 0]) - .3) / 1.5) ** 2)); photo(path, w, h)
def m_ramo(path, rng, seed, w=25, h=50):
    """Mezza strada sul dorso di un ramo: scaglie lunghe consumate dalle ruote, spaccature, muschio che scende dai lati."""
    wipe(); R = np.random.default_rng(seed).random((2, 9999)); side = lambda p: ease((half_road(p, w) - 13 - 3.5 * noise(p * [1, 1, 0], (4, 7, 1), seed)) / 8); rut = lambda p: sum(np.exp(-((half_road(p, w) - q - .5 * noise(p * [0, 1, 0], 12, seed + k)) / 1.) ** 2) for k, q in enumerate((3.4, 8.2, 13)))
    def parts(p): q = warp(warp(p, .5, (3, 8, 1), seed + 3), .08, .7, seed + 4); a, i = facets(q, 1.45, 8.5, seed + 5, (.12, .012), .13); b, j = facets(q, .50, 3.0, seed + 6, (.13, .014), .045); return q, a, b, R[0][i % 9999], R[1][j % 9999]
    def height(p): q, a, b, o1, o2 = parts(p); return (a + b) * (1 - .45 * np.clip(rut(p), 0, 1)) + .030 * noise(q, (.14, 3.2, 1), seed + 7) + .012 * noise(p, .16, seed + 8) - .20 * splits(q, np.random.default_rng(seed + 1), 90, w, h, 5.5, .10)
    o, p = ground(w, h, 1250, height); q, a, b, o1, o2 = parts(p); k = splits(q, np.random.default_rng(seed + 1), 90, w, h, 5.5, .10); r = np.clip(rut(p), 0, 1); v = .24 + .20 * o1 + .12 * o2 + .10 * even(a) + .05 * even(b) + .18 * noise(q, (.14, 3.2, 1), seed + 7) + .09 * noise(p, (2.6, 7, 1), seed + 11) + .08 * r; dye(o, shades(np.clip(v, 0, 1), (0, '#432617'), (.25, '#6f452c'), (.5, '#9b6d49'), (.75, '#c39a6d'), (1, '#e4c294')) * (1 - .5 * k)[:, None])
    def moss(s): a = parts(s[:, :3] * [1, 1, 0])[1]; return np.clip(side(s[:, :3]) * 1.1 * ease((.3 - even(a)) / 1.4) + (.5 * (even(a) < -.7) + .15) * ease((noise(s[:, :3] * [1, 1, 0], (2.2, 5, 1), seed + 14) - .2) / .3), 0, 1) * (.2 + .8 * (1 - np.clip(rut(s[:, :3]), 0, 1)))
    grass(rng, 210000, w, h, ('#4c7024', '#93ad3e', '#cfc05a'), .42, .20, moss); leaves(rng, 2600, w, h, .34, .6, .22, autumn, where=lambda a: .06 + .55 * side(a)); photo(path, w, h)
def m_legno(path, rng, w=12, h=24):
    """Il pavimento dentro i tronchi: vena lunga nel verso della strada, nodi con gli anelli, crepe, zone lucidate dalle ruote."""
    wipe(); knots = [(rng.uniform(-w / 2, w / 2), rng.uniform(-h / 2, h / 2), rng.uniform(.15, .30)) for _ in range(8)]; seed = int(rng.integers(99))
    def flow(p):
        x = p[:, 0] + .30 * noise(p * [1, 1, 0], (3, 7, 1), 2); k = np.zeros(len(p)); g = np.zeros(len(p))
        for a, b, r in knots: d = np.hypot(p[:, 0] - a, (p[:, 1] - b) / 2.4) / r; x = x + np.sign(p[:, 0] - a) * -.55 * r * np.exp(-(d / 2.4) ** 2); k = np.maximum(k, 1 - ease((d - .55) / .5)); g = g + np.sin(d * 11) * np.exp(-(d / 1.5) ** 2)
        return np.c_[x, p[:, 1], np.zeros(len(p))], k, g
    open_ = lambda q: splits(q, np.random.default_rng(seed), 46, w, h, 3.2, .035)
    def height(p): q, k, g = flow(p); return .07 * noise(q, (.30, 9, 1), 3) + .035 * noise(q, (.085, 4, 1), 4) + .012 * noise(q, (.03, 1.6, 1), 14) - .15 * open_(q) - .05 * k + .012 * g + .03 * noise(p, (1.8, 3, 1), 9)
    o, p = ground(w, h, 1250, height); q, k, g = flow(p); v = .50 + .26 * noise(q, (.30, 9, 1), 3) + .22 * noise(q, (.085, 4, 1), 4) + .10 * noise(q, (.03, 1.6, 1), 14) + .14 * noise(p, (2.4, 6, 1), 8) - .10 * g; c = shades(np.clip(v, 0, 1), (0, '#8f5527'), (.3, '#c18545'), (.55, '#e0ac65'), (.8, '#f0c886'), (1, '#fae0ae')); c = c * (1 - .75 * k)[:, None] + shades(np.clip(.5 + .4 * g, 0, 1), (0, '#5e2f14'), (1, '#a86430')) * (.75 * k)[:, None]; dye(o, c * (1 - .6 * open_(q))[:, None]); photo(path, w, h)
def m_interno(path, rng, w=9, h=18):
    """Le pareti dentro il tronco: legno strappato a fibre lunghe, schegge una sull'altra, crepe."""
    wipe(); seed = int(rng.integers(99))
    def parts(p): q = warp(p, .14, (1.6, 5, 1), 3); a, i = facets(q, .55, 5.2, 4, .10, .16); b, j = facets(q, .20, 2.4, 9, .10, .05); return q, a, b, np.random.default_rng(5).random(9999)[i % 9999], np.random.default_rng(6).random(9999)[j % 9999], splits(q, np.random.default_rng(seed), 30, w, h, 3.4, .06)
    def height(p): q, a, b, o1, o2, k = parts(p); return a + b + .03 * noise(q, (.09, 3.2, 1), 5) + .012 * noise(q, (.035, 1.2, 1), 7) - .24 * k
    o, p = ground(w, h, 1250, height); q, a, b, o1, o2, k = parts(p); v = .28 + .26 * o1 + .14 * o2 + .20 * noise(q, (.09, 3.2, 1), 5) + .12 * noise(q, (.035, 1.2, 1), 7) + .14 * noise(p, (2, 5, 1), 8) + .5 * a; dye(o, shades(np.clip(v, 0, 1), (0, '#6e3d1b'), (.3, '#a86a34'), (.55, '#cf9552'), (.8, '#e6b673'), (1, '#f5d59a')) * (1 - .7 * k)[:, None]); photo(path, w, h)
def m_panna(path, rng, w=6, h=12):
    """Gambo di fungo: fibre sottili, squamette arricciate."""
    wipe(); f = lambda p: warp(p, .08, (.9, 2, 1), 2)
    def parts(p): q = f(p); a, i = facets(q, .42, 1.3, 5, .07, .05); return q, a, np.random.default_rng(3).random(9999)[i % 9999]
    o, p = ground(w, h, 1100, lambda p: .9 * parts(p)[1] + .05 * noise(f(p), (.16, 5, 1), 3) + .03 * noise(f(p), (.05, 2, 1), 4) + .05 * noise(p, 1.4, 6)); q, a, own = parts(p); v = .50 + .18 * own + .18 * noise(q, (.16, 5, 1), 3) + .12 * noise(q, (.05, 2, 1), 4) + .12 * noise(p, (1.6, 3, 1), 7) + 1.2 * a; dye(o, shades(np.clip(v, 0, 1), (0, '#cbb08a'), (.4, '#e8d6b4'), (.75, '#f7ecd4'), (1, '#fffaf0'))); photo(path, w, h)
def m_cappello(path, rng, w=9, h=9):
    """Pelle di fungo, quasi bianca (il colore lo danno i vertici): squame larghe e sottili, pori, fibre."""
    wipe()
    def parts(p): q = warp(warp(p, .25, 1.8, 2), .05, .3, 12); a, i = facets(q, .85, .85, 5, .05, .045); return q, a, np.random.default_rng(3).random(9999)[i % 9999]
    o, p = ground(w, h, 1200, lambda p: parts(p)[1] + .05 * noise(p, 1.2, 4) + .020 * noise(p, .16, 5) + .012 * noise(p, .06, 6)); q, a, own = parts(p); v = .52 + .20 * own + .15 * noise(p, 2.2, 7) + .12 * noise(p, .16, 5) + .08 * noise(p, .06, 6) + 1.6 * a; dye(o, shades(np.clip(v, 0, 1), (0, '#a2958f'), (.45, '#d8cec8'), (.8, '#f2ebe6'), (1, '#ffffff'))); photo(path, w, h)
def m_amanita(path, rng, w=4, h=4):
    """Cappello rosso con le verruche bianche in rilievo."""
    wipe(); o, p = ground(w, h, 700, lambda p: .02 * noise(p, .5, 1) + .008 * noise(p, .08, 2)); dye(o, shades(np.clip(.5 + .4 * noise(p, .8, 3) + .2 * noise(p, .07, 4), 0, 1), (0, '#a81a10'), (1, '#dc3a1e'))); s = []
    while len(s) < 78:
        q = rng.uniform(-2.1, 2.1, 2); r = rng.uniform(.035, .15) * (1 if rng.random() < .6 else .5)
        if all(np.hypot(q[0] - a[0], q[1] - a[1]) > r + a[4] + .07 for a in s): s.append([q[0], q[1], -.01, rng.uniform(0, 6.28), r, .55, 0])
    scatter_mesh('verruche', pebble(rng), s, np.array([rgb('#fff2da')] * len(s)) * rng.uniform(.85, 1.05, (len(s), 1))); photo(path, w, h)
def m_prato(path, rng, w=9, h=9):
    """Prato d'autunno: erba a ciuffi, trifoglio, qualche foglia caduta."""
    wipe(); o, p = ground(w, h, 220, lambda p: .12 * noise(p, 1.4, 1)); dye(o, rgb('#5a6a24') * .5); grass(rng, 100000, w, h, ('#6f8f2e', '#b4bf52', '#e2c967'), .42, .085); leaves(rng, 260, w, h, .22, .4, .25, autumn); photo(path, w, h)
def m_muschio(path, rng, w=5, h=5):
    """Muschio a cuscinetti, coi fili corti e fitti."""
    wipe()
    def hill(p): q = warp(p, .12, .6, 2); _, e, d, own, _ = plates(q, .78, .78, 3); _, e2, _, _, _ = plates(warp(p, .05, .3, 5), .30, .30, 8); return .17 * np.sqrt(np.clip(e / .36, 0, 1)) + .05 * np.sqrt(np.clip(e2 / .14, 0, 1)) + .04 * noise(p, .5, 4)
    o, p = ground(w, h, 420, hill); dye(o, rgb('#3c5a1c') * .55); s = spots(rng, 90000, w, h, .07, .13, 1.); s[:, 2] = hill(s[:, :3] * [1, 1, 0]); s[:, 6] = rng.uniform(-.2, .9, len(s)); P = np.array([[0, -.18, 0], [0, .18, 0], [.12, .10, .6], [.12, -.10, .6], [.4, 0, 1.]]); F = np.array([[0, 1, 2], [0, 2, 3], [3, 2, 4]]); t = np.clip(.22 + 2.4 * (s[:, 2] - .06) + .16 * noise(s[:, :3] * [1, 1, 0], 1.1, 7) + rng.normal(0, .15, len(s)), 0, 1); c = shades(t, (0, '#476f22'), (.5, '#7ba335'), (1, '#c3cc5c')); scatter_mesh('muschio', (P, F), s, c); photo(path, w, h)
def m_grotta(path, rng, w=14, h=14):
    """Roccia di grotta spaccata a facce: blocchi, scaglie e crepe, con venature piu' calde."""
    wipe(); R = np.random.default_rng(9).random((3, 9999))
    def parts(p): q = warp(p, .35, (3, 2, 1), 3); a, i = facets(q, 2.5, 1.7, 4, .34, .42); b, j = facets(warp(p, .12, .9, 13), .85, .60, 6, .30, .12); c, k = facets(p, .28, .22, 8, .28, .035); _, e, _, own, _ = plates(warp(q, .15, .8, 15), 3.4, 2.4, 12); return q, a, b, c, R[0][i % 9999], R[1][j % 9999], 0 * e
    def height(p): q, a, b, c, o1, o2, k = parts(p); return a + b + c + .05 * noise(q, (1.2, .5, 1), 9) + .014 * noise(p, .06, 10) - .22 * k
    o, p = ground(w, h, 1250, height); q, a, b, c_, o1, o2, k = parts(p); v = .36 + .18 * o1 + .12 * o2 + .22 * a + .5 * b + .9 * c_ + .10 * noise(q, (3.2, .5, 1), 11) + .06 * noise(p, .06, 10); c = shades(np.clip(v, 0, 1), (0, '#54494f'), (.3, '#857679'), (.55, '#b0a09d'), (.8, '#d6c8bf'), (1, '#f0e6da')); rust = ease((noise(p, (2.6, 1.2, 1), 14) - .2) / .4); c = c * (1 - .35 * rust)[:, None] + rgb('#bd9270') * (.35 * rust)[:, None]; dye(o, c * (1 - .5 * k)[:, None]); photo(path, w, h)
def m_pietra(path, rng, w=14, h=14):
    """Lastre di fiume posate a mano: ognuna col suo spessore, bordi smussati, muschio nelle fughe."""
    from scipy.spatial import cKDTree
    wipe(); C = []
    while len(C) < 58:
        q = rng.uniform(-w / 2 - 1.2, w / 2 + 1.2, 2)
        if all(np.hypot(*(q - c)) > 1.72 for c in C): C.append(q)
        elif rng.random() < .0008: break
    C = np.array(C); up = rng.uniform(-.05, .05, len(C)); tilt = rng.normal(0, .022, (len(C), 2)); own = rng.random(len(C)); tree = cKDTree(C)
    def cell(p): q = warp(p, .20, 1.5, 2); q = warp(q, .05, .35, 12); d, i = tree.query(q[:, :2], k=2); a, b = C[i[:, 0]], C[i[:, 1]]; e = ((d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * np.linalg.norm(b - a, axis=1))); return i[:, 0], e, q[:, :2] - a
    chips = lambda p, i: facets(p + own[i][:, None] * [9, 5, 0], .62, .38, 21, .10, .035)[0]
    def height(p): i, e, d = cell(p); top = up[i] + (tilt[i] * d).sum(1); return np.where(e < .07, -.20, 0) + np.where(e >= .07, top - .10 * (1 - ease((e - .07) / .16)) ** 1.5 + .035 * noise(p + own[i][:, None] * 30, (1., .45, 1), 5) + .016 * noise(p, .15, 6) + .008 * noise(p, .05, 7) + .9 * chips(p, i), 0)
    o, p = ground(w, h, 1250, height); i, e, _ = cell(p); v = .36 + .32 * own[i] + .16 * noise(p + own[i][:, None] * 30, (1., .45, 1), 5) + .12 * noise(p, .15, 6) + .06 * noise(p, .05, 7) + .10 * ease((.26 - e) / .1) * (e > .1) + 1.6 * chips(p, i); c = shades(np.clip(v, 0, 1), (0, '#4d4c58'), (.3, '#77757f'), (.55, '#9f9a9c'), (.8, '#c4bab0'), (1, '#e4d8c8')); warm = own[(i * 7 + 3) % len(C)] > .72; c = np.where(warm[:, None], c * [1.10, .97, .84], c); c = np.where((e < .07)[:, None], rgb('#4a3a28'), c); dye(o, c)
    s = spots(rng, 120000, w, h, .07, .16, 1., 0.); j, e, _ = cell(s[:, :3] * [1, 1, 0]); wild = noise(s[:, :3] * [1, 1, 0], 1.8, 15); keep = (e < .045 + .05 * np.clip(wild + .3, 0, 1)) & (wild > -.35); s = s[keep]; s[:, 2] = -.16; s[:, 5] = 1.2; s[:, 6] = rng.uniform(-.3, .8, len(s)); P = np.array([[0, -.18, 0], [0, .18, 0], [.12, .10, .6], [.12, -.10, .6], [.4, 0, 1.]]); F = np.array([[0, 1, 2], [0, 2, 3], [3, 2, 4]]); scatter_mesh('muschio', (P, F), s, shades(rng.random(len(s)), (0, '#4b6f24'), (.6, '#86a63a'), (1, '#c2c45a')))
    g = spots(rng, 260, w, h, .02, .07, .6, .0); scatter_mesh('sassolini', pebble(rng), g, mixc(rgb('#8d8076'), rgb('#d9ccbb'), rng.random(len(g)))); photo(path, w, h)
def m_fronda(path, rng, w=7, h=7):
    """La superficie delle chiome: foglie grandi una sull'altra, quasi grigie; il colore dell'albero lo danno i vertici."""
    wipe(); o, p = ground(w, h, 60, lambda p: p[:, 0] * 0 - .5); dye(o, np.full(3, .10)); tone = lambda rng, at, m: np.clip(rng.normal(.56, .13, (m, 1)) * (.62 + .55 * at[:, 2:3]), .1, 1) * (1 + rng.normal(0, 1, (m, 1)) * [.02, .055, .10])
    leaves(rng, 9000, w, h, .42, .72, .95, tone, kinds=('acero', 'tonda', 'quercia'), lean=.62); photo(path, w, h, floor=-.25)
def m_tappeto(path, rng, w=10, h=10):
    """Tappeto di foglie d'autunno, schiacciate dalle ruote."""
    wipe(); o, p = ground(w, h, 60, lambda p: p[:, 0] * 0 - .1); dye(o, rgb('#6a3a18')); leaves(rng, 9500, w, h, .34, .66, .34, autumn, lean=.22); photo(path, w, h, floor=-.05)
def m_assi(path, rng, w=6, h=12):
    """Legno segato e consumato dal tempo, chiaro: pali, assi, steccati. La tinta la danno i vertici."""
    wipe(); seed = int(rng.integers(99)); f = lambda p: warp(p, .10, (1.2, 4, 1), 2); open_ = lambda q: splits(q, np.random.default_rng(seed), 34, w, h, 1.8, .03)
    o, p = ground(w, h, 1150, lambda p: .09 * noise(f(p), (.30, 5, 1), 3) + .05 * noise(f(p), (.08, 2.6, 1), 4) + .016 * noise(f(p), (.03, 1.1, 1), 14) - .14 * open_(f(p)) + .010 * noise(p, .08, 6)); q = f(p); v = .56 + .22 * noise(q, (.30, 5, 1), 3) + .22 * noise(q, (.08, 2.6, 1), 4) + .10 * noise(q, (.03, 1.1, 1), 14) + .10 * noise(p, (1.5, 4, 1), 7); dye(o, shades(np.clip(v, 0, 1), (0, '#8e6442'), (.35, '#c49a6c'), (.65, '#e6c79a'), (1, '#fbeaca')) * (1 - .6 * open_(q))[:, None]); photo(path, w, h)

MATERIALI = dict(corteccia=m_corteccia, terra=lambda p, r: m_terra(p, r, 31), terra2=lambda p, r: m_terra(p, r, 57), ramo=lambda p, r: m_ramo(p, r, 71), ramo2=lambda p, r: m_ramo(p, r, 93), legno=m_legno, interno=m_interno, panna=m_panna, cappello=m_cappello, amanita=m_amanita, prato=m_prato, muschio=m_muschio, grotta=m_grotta, pietra=m_pietra, fronda=m_fronda, tappeto=m_tappeto, assi=m_assi)

# ---------------------------------------------------------------- modelli: ogni pezzo ha piu' versioni, da vicino a lontano
STRATI = ['piano', 'luce', 'brace', *MATERIALI]; K = {n: i for i, n in enumerate(STRATI)}                                 # che pelle ha ogni faccia: piano = tinta unita, luce e brace = accese
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def soft(p, f): q = p[f]; g = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); n = np.zeros_like(p); [np.add.at(n, f[:, k], g) for k in range(3)]; return unit(n)
class Bit:
    """Un pezzetto: punti, facce, normali, tinta (luce) per punto, pelle per faccia."""
    def __init__(s, p, f, t=1., k='piano', n=None): s.p = np.asarray(p, float).reshape(-1, 3); s.f = np.asarray(f, int).reshape(-1, 3); s.t = np.broadcast_to(np.asarray(t, float), (len(s.p), 3)).copy(); s.k = np.full(len(s.f), K[k]) if isinstance(k, str) else np.asarray(k); s.n = soft(s.p, s.f) if n is None else np.asarray(n, float)
    def hard(s): i = s.f.ravel(); q = s.p[s.f]; g = unit(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])); s.p, s.t, s.n, s.f = s.p[i], s.t[i], np.repeat(g, 3, 0), np.arange(len(i)).reshape(-1, 3); return s
    def move(s, at=(0, 0, 0), yaw=0., k=1.): c, q = np.cos(yaw), np.sin(yaw); M = np.array([[c, -q, 0], [q, c, 0], [0, 0, 1]]); s.p = s.p * k @ M.T + at; s.n = s.n @ M.T; return s
def fuse(L): o = Bit.__new__(Bit); at = np.cumsum([0] + [len(b.p) for b in L]); o.p, o.t, o.n, o.k = (np.concatenate([getattr(b, a) for b in L]) for a in 'ptnk'); o.f = np.concatenate([b.f + k for b, k in zip(L, at)]); return o
def shaded(b, reach, others=(), rays=28, low=.3, strong=1.):
    """Ombra negli angoli, cotta nella tinta."""
    q = fuse([b, *others]); tree = BVHTree.FromPolygons([tuple(v) for v in q.p], [tuple(int(k) for k in v) for v in q.f]); b.t = b.t * (1 - strong + strong * np.clip(occlusion(tree, b.p, b.n, reach, rays=rays), low, 1))[:, None]; return b
def pipe(C, R, sides, t=1., k='corteccia', cap=False, bump=0., seed=0):
    """Tubo lungo i punti `C`; `R` puo' cambiare anche attorno (punti, lati)."""
    C = np.asarray(C, float); D = unit(np.gradient(C, axis=0)); u = np.cross(D[0], (1, 0, 0) if abs(D[0][0]) < .9 else (0, 1, 0)); A = []
    for d in D: u = u - d * (u @ d); u = u / np.linalg.norm(u); A.append(u)
    A = np.array(A); B = np.cross(D, A); a = np.arange(sides) / sides * 2 * np.pi; R = np.asarray(R, float); R = (R[:, None] if R.ndim == 1 else R) * np.ones((1, sides)); p = C[:, None] + (A[:, None] * np.cos(a)[None, :, None] + B[:, None] * np.sin(a)[None, :, None]) * R[..., None]; m = len(C); p = p.reshape(-1, 3)
    if bump: p = p + unit(p - np.repeat(C, sides, 0)) * (bump * noise(p, R.mean() * 1.6 + .05, seed))[:, None]
    i, j = np.meshgrid(np.arange(m - 1), np.arange(sides), indexing='ij'); q, e = i * sides + j, i * sides + (j + 1) % sides; f = np.stack([q, e, q + sides, e, e + sides, q + sides], -1).reshape(-1, 3)
    if cap: p = np.r_[p, C[:1], C[-1:]]; j = np.arange(sides); f = np.r_[f, np.c_[np.full(sides, len(p) - 2), (j + 1) % sides, j], np.c_[np.full(sides, len(p) - 1), (m - 1) * sides + j, (m - 1) * sides + (j + 1) % sides]]
    b = Bit(p, f, t, k); c = np.repeat(C, sides, 0); c = np.r_[c, C[:1], C[-1:]] if cap else c
    if ((b.p - c) * b.n).sum() < 0: b.f = b.f[:, ::-1]; b.n = -b.n
    return b
def box(c, half, t=1., k='assi', bevel=.12, yaw=0., taper=1., lean=(0, 0)):
    """Scatola con gli spigoli smussati: pochi triangoli, ma la luce ci corre sopra."""
    h = np.asarray(half, float); e = bevel * h.min(); p = np.array([[x * (h[0] - (0 if ax == 0 else e)), y * (h[1] - (0 if ax == 1 else e)), z * (h[2] - (0 if ax == 2 else e))] for ax in range(3) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]); from scipy.spatial import ConvexHull; f = ConvexHull(p).simplices; g = 1 + (taper - 1) * (p[:, 2:] / h[2] + 1) / 2; p = np.c_[p[:, :2] * g + (p[:, 2:] / h[2]) * np.asarray(lean), p[:, 2]]
    q = p[f]; f = np.where(((np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) * (q.mean(1))).sum(1) < 0)[:, None], f[:, ::-1], f); return Bit(p, f, t, k).hard().move(c, yaw)
def thin(p, f, want):
    """Meno triangoli, dove servono meno: il decimatore di Blender."""
    o = thing('sfoltito', p, f); modify(o, 'DECIMATE', ratio=min(1, want / len(f)), use_collapse_triangulate=True); apply(o); q, n, g = arrays(o.data); bpy.data.objects.remove(o); return q, n, g

def volume(E, p, k=.55):
    """Distanza (circa) dalla somma di tanti ellissoidi: centro, raggio in largo, raggio in alto, lobi sull'orlo."""
    v = None
    for (x, y, z), rx, rz, lobi, fase in E:
        q = p - [x, y, z]; a = np.arctan2(q[:, 1], q[:, 0]); g = rx * (1 + lobi * np.cos(5 * a + fase) + .5 * lobi * np.cos(8 * a + 2 * fase)); u = np.sqrt((q[:, 0] / g) ** 2 + (q[:, 1] / g) ** 2 + (q[:, 2] / rz) ** 2) + 1e-6; n = np.sqrt((q[:, 0] / g ** 2) ** 2 + (q[:, 1] / g ** 2) ** 2 + (q[:, 2] / rz ** 2) ** 2) + 1e-6; d = u * (u - 1) / n
        if v is None: v = d
        else: h = np.clip(.5 + .5 * (v - d) / k, 0, 1); v = v * (1 - h) + d * h - k * h * (1 - h)
    return v
def foliage(E, voxel, seed=0, puff=.16):
    """La pelle della chioma, appena bozzuta, e la normale liscia dei volumi: la luce resta morbida e tonda anche con pochi triangoli."""
    from skimage.measure import marching_cubes
    lo = np.min([np.subtract(c, (r * 1.2, r * 1.2, z)) for c, r, z, *_ in E], 0) - 1; hi = np.max([np.add(c, (r * 1.2, r * 1.2, z)) for c, r, z, *_ in E], 0) + 1; ax = [np.arange(a, b, voxel) for a, b in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); v = volume(E, g); m = np.abs(v) < 1.4; v[m] += puff * noise(g[m], 1.15, seed) + .4 * puff * noise(g[m], .5, seed + 1); q, f, _, _ = marching_cubes(v.reshape([len(a) for a in ax]).astype(np.float32), 0., spacing=(voxel,) * 3); a, b, c = (q[f[:, j]] for j in range(3)); return q + lo, f if (a * np.cross(b, c)).sum() > 0 else f[:, ::-1] # volume col segno giusto: le facce guardano fuori
def smooth_normals(E, p, own=None, k=.25):
    e = .25; g = np.stack([volume(E, p + np.eye(3)[j] * e, 1.4) - volume(E, p - np.eye(3)[j] * e, 1.4) for j in range(3)], -1); g = unit(g); return g if own is None else unit(g + k * own)
def crown_of(rng, form):
    j = lambda a, b: rng.uniform(a, b); ring = lambda n, r, z, s, t: [((r * np.cos(a) + j(-.4, .4), r * np.sin(a) + j(-.4, .4), z + j(-.5, .5)), s * j(.88, 1.1), t * j(.9, 1.1), .03, j(0, 6)) for a in np.arange(n) / n * 2 * np.pi + j(0, 6)]
    if form == 'tondo': return [((0, 0, 13.6), 6.0, 5.6, .03, j(0, 6)), *ring(5, 3.9, 10.9, 3.5, 2.9), *ring(3, 2.4, 16.6, 3.0, 2.6)]
    if form == 'nuvola': return [((0, 0, 13.0), 4.8, 4.4, .03, j(0, 6)), *ring(5, 5.2, 10.9, 3.6, 3.1), *ring(3, 2.9, 15.9, 3.4, 3.1)]
    if form == 'ombrello': return [((0, 0, 12.7), 7.7, 2.7, .06, j(0, 6)), ((.3, -.2, 14.9), 5.7, 2.5, .06, j(0, 6)), ((0, .2, 16.7), 3.2, 1.7, .05, j(0, 6)), *ring(6, 6.0, 12.0, 2.3, 1.9)]
    return [((j(-.3, .3), j(-.3, .3), z), r, t, .07, j(0, 6)) for z, r, t in ((8.0, 6.0, 2.5), (11.7, 5.2, 2.4), (15.1, 4.1, 2.2), (18.1, 3.0, 2.0), (20.6, 1.7, 1.6))]
def tones(rng, p, size, seed):
    """Ogni ciuffo ha la sua luce: chiazze larghe circa `size` metri."""
    from scipy.spatial import cKDTree; g = np.floor(p / size).astype(int); c = np.stack(np.meshgrid(*[np.arange(a - 1, b + 2) for a, b in zip(g.min(0), g.max(0))], indexing='ij'), -1).reshape(-1, 3); r = np.random.default_rng(seed); C = (c + r.uniform(.1, .9, c.shape)) * size; d, i = cKDTree(C).query(p, k=2); return r.random(len(C))[i[:, 0]], ease((d[:, 1] - d[:, 0]) / (.45 * size))
def tufts(rng, p, n, f, t, count, size):
    """Foglie singole a embrice sopra la chioma: due triangoli l'una, piegati sulla nervatura, illuminate come la chioma."""
    q = p[f]; area = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1); i = rng.choice(len(f), count, p=area / area.sum()); w = rng.dirichlet((1, 1, 1), count); at = (q[i] * w[..., None]).sum(1); nn = unit((n[f[i]] * w[..., None]).sum(1)); tone = (t[f[i]] * w[..., None]).sum(1)
    down = unit(np.array([0, 0, -1.]) - nn * (nn @ [0, 0, -1.])[:, None] + rng.normal(0, .45, (count, 3))); go = unit(down + nn * rng.uniform(.30, .80, (count, 1))); wide = unit(np.cross(go, nn)); up = np.cross(wide, go); up = up * np.sign((up * nn).sum(1, keepdims=True)); L = size * rng.uniform(.7, 1.3, (count, 1)); at = at - nn * L * .10; P = np.stack([at - go * L * .30, at + go * L * .22 + wide * L * .36 + up * L * .05, at + go * L * .85 - up * L * .05, at + go * L * .22 - wide * L * .36 + up * L * .05], 1).reshape(-1, 3); F = (np.array([[0, 1, 2], [0, 2, 3]])[None] + np.arange(count)[:, None, None] * 4).reshape(-1, 3)
    T = np.repeat(tone * rng.uniform(.90, 1.22, (count, 1)), 4, 0) * np.tile([.80, 1., 1.16, 1.], count)[:, None]; return Bit(P, F, T, 'fronda', np.repeat(nn, 4, 0))
def trunk(rng, sides, rings, top, r=.78, arms=0, crown=()):
    z = np.r_[-1.5, np.linspace(0, 1, rings) ** 1.7 * top]; a = np.arange(sides) / sides * 2 * np.pi; e = rng.uniform(0, 6); flare = np.exp(-np.maximum(z, 0) / 1.0)[:, None] * (.55 + .5 * np.cos(a * 5 + e))[None]; R = r * (1.12 - .5 * np.maximum(z, 0) / top)[:, None] + .82 * r / .62 * flare; C = np.c_[.45 * np.sin(z / top * 3 + e) * np.maximum(z, 0) / top, .45 * np.cos(z / top * 2.4 + e) * np.maximum(z, 0) / top, z]; b = pipe(C, R, sides, .92, 'corteccia', bump=.05 if sides > 8 else 0, seed=int(e * 9)); c = b.p[b.f].mean(1)
    if sides > 8: b.k = np.where((c[:, 2] < 1.4) & (noise(c, .8, int(e * 7)) > .05), K['muschio'], b.k)
    out = [b]
    for j in range(arms): c, q = crown[1 + j % (len(crown) - 1)]; t = np.linspace(0, 1, 4)[:, None]; h = C[-1] * [1, 1, 0] * .8 + [0, 0, top * rng.uniform(.50, .68)]; out.append(pipe(h * (1 - t) + np.asarray(c) * t + [0, 0, .7] * np.sin(np.pi * t) * -1, np.linspace(.30, .13, 4) * r / .62, 6, .86, 'corteccia'))
    return fuse(out)
def tree(rng, form):
    """Un albero: tronco con le radici, rami, chioma tonda coperta di foglie. Verso 20 metri, largo 15."""
    E = crown_of(rng, form); P, F = foliage(E, .34, int(rng.integers(999))); z0, z1 = P[:, 2].min(), P[:, 2].max(); top = 13. if form != 'alto' else 15.; out = []; sd = int(rng.integers(999))
    big = Bit(*thin(P, F, 3000)[::2]); L = [(c, r) for c, r, *_ in E]; stem = trunk(rng, 13, 9, top, arms=5, crown=L); state = rng.bit_generator.state
    for want, leaves_, size, sides, rings in ((1900, 1300, 1.25, 13, 9), (440, 180, 1.75, 6, 4), (230, 0, 0, 5, 3), (76, 0, 0, 3, 2)):
        p, n, f = thin(P, F, want); n = smooth_normals(E, p, n, .30 if want > 1000 else .1); own, rim = tones(rng, p, 1.7, sd); b = Bit(p, f, 1., 'fronda', n); b.t[:] = ((.74 + .26 * ease((p[:, 2] - z0) / (z1 - z0) * 1.15)) * ((.86 + .22 * own) * (.88 + .12 * rim) if want > 200 else .92))[:, None]; shaded(b, 3.4, [big, stem], low=.46); rng.bit_generator.state = state; w = stem if sides == 13 else trunk(rng, sides, rings, top); w = Bit(w.p, w.f, w.t, w.k, w.n); shaded(w, 5., [big], low=.4); out.append(fuse([b, w] + ([tufts(rng, p, n, f, b.t, leaves_, size)] if leaves_ else [])))
    return out
def canopy(rng):
    """La chioma degli alberi giganti, larga due: il gioco la ingrandisce fino a cento metri."""
    j = rng.uniform; E = [((0, 0, 3.6), 6.6, 4.6, .04, j(0, 6))] + [((6.2 * np.cos(a) + j(-.6, .6), 6.2 * np.sin(a) + j(-.6, .6), j(1.8, 3.4)), j(3., 4.), j(2.4, 3.2), .04, j(0, 6)) for a in np.arange(7) / 7 * 6.283 + j(0, 1)] + [((3.4 * np.cos(a), 3.4 * np.sin(a), j(6.2, 7.4)), j(3., 3.8), j(2.4, 3.), .04, j(0, 6)) for a in np.arange(4) / 4 * 6.283 + j(0, 1)]; P, F = foliage(E, .30, int(rng.integers(999)), .20); big = Bit(*thin(P, F, 6000)[::2]); out = []; sd = int(rng.integers(999))
    for want, many in ((3200, 1000), (800, 0)): p, n, f = thin(P, F, want); n = smooth_normals(E, p, n, .35); own, rim = tones(rng, p, 1.5, sd); b = Bit(p, f, 1., 'fronda', n); b.t[:] = ((.72 + .28 * ease(p[:, 2] / 8)) * (.84 + .26 * own) * (.86 + .14 * rim))[:, None]; shaded(b, 3.4, [big], low=.42); b = fuse([b, tufts(rng, p, n, f, b.t, many, .95)]) if many else b; b.p = b.p / 10; out.append(b)
    return out
def rock(rng, i):
    o = boulder(rng, i); hp, hn, hf = arrays(o.data); out = []
    for p, n, f, ao in deliver(o, 420, 64, .9, lambda q: q[:, 2] < -.34):
        b = Bit(p, f, .92 + .10 * noise(p, .5, i)[:, None], 'grotta', n); b.t = np.clip(b.t * ao[:, None], 0, 1); c, m = p[f].mean(1), n[f].mean(1)
        b.k = np.where((m[:, 2] > (.22 if i % 3 else .60) + .30 * noise(c, .5, i + 9)), K['muschio'], b.k)
        out.append(b)
    bpy.data.objects.remove(o); return out
def toadstool(rng, at, h, r, tone, sides=14, lean=.12, gills=True, spots_=0, dot=None):
    """Fungo: cappello tondo con le lamelle sotto, anello e gambo. Tinta del cappello in luce."""
    e = rng.uniform(0, 6.28); L = []; t = np.linspace(0, 1, 5 if sides > 8 else 3); C = np.c_[lean * h * t ** 2 * np.cos(e), lean * h * t ** 2 * np.sin(e), h * t] + at; L.append(pipe(C, r * (.27 - .08 * t + .13 * (1 - t) ** 3), max(5, sides // 2), rgb('#f6e6cc'), 'panna')); o = C[-1]; a = np.arange(sides) / sides * 6.2832; pr = np.array([[.02, .80], [.34, .74], [.66, .54], [.90, .24], [1., .02], [.97, -.08], [.80, -.04]] if sides > 8 else [[.02, .80], [.66, .54], [1., .0], [.8, -.04]]); wob = 1 + .05 * np.sin(a * 5 + e)
    p = np.stack([o[0] + pr[:, :1] * r * wob * np.cos(a), o[1] + pr[:, :1] * r * wob * np.sin(a), o[2] - .1 * r + pr[:, 1:] * r + 0 * a], -1).reshape(-1, 3); m = len(pr); i, j = np.meshgrid(np.arange(m - 1), np.arange(sides), indexing='ij'); q, g = i * sides + j, i * sides + (j + 1) % sides; f = np.stack([q, q + sides, g, g, q + sides, g + sides], -1).reshape(-1, 3); tone = np.asarray(tone); b = Bit(p, f, np.repeat(np.clip(1.12 - .35 * pr[:, :1], 0, 1.1), sides, 0) * tone, 'cappello'); b.n = b.n * np.sign((b.n * (p - o - [0, 0, .1 * r])).sum(1).mean()); L.append(b); u = np.array([[.2, .12], [.85, -.06]]) * r
    under = np.array([[o[0] + k * np.cos(x), o[1] + k * np.sin(x), o[2] - .1 * r + z] for k, z in u for x in a]); L.append(Bit(under, np.stack([j[0], (j[0] + 1) % sides, j[0] + sides, (j[0] + 1) % sides, (j[0] + 1) % sides + sides, j[0] + sides], -1).reshape(-1, 3), rgb('#c9a983'), 'panna'))
    if gills: # lamelle: ventagli sottili appesi sotto il cappello
        k = sides * 2; x = np.arange(k) / k * 6.2832; q = np.stack([np.c_[o[0] + R_ * r * np.cos(x), o[1] + R_ * r * np.sin(x), np.full(k, o[2] - .1 * r + z * r)] for R_, z in ((.24, .12), (.24, -.02), (.62, -.10), (.93, -.05), (.62, .06))], 1).reshape(-1, 3); L.append(Bit(q, (np.array([[0, 1, 2], [0, 2, 4], [4, 2, 3]])[None] + np.arange(k)[:, None, None] * 5).reshape(-1, 3), np.tile([.72, .95, 1., 1., .8], k)[:, None] * rgb('#fbe9cf'), 'panna'))
    for _ in range(spots_): d, x = np.sqrt(rng.uniform(.02, .8)), rng.uniform(0, 6.28); z = np.interp(d, pr[:5, 0], pr[:5, 1]); s = r * rng.uniform(.07, .14); y = np.arange(6) / 6 * 6.283; c = o + [d * r * np.cos(x), d * r * np.sin(x), (z - .1) * r]; v = unit(np.array([np.cos(x) * d, np.sin(x) * d, .9])); w = unit(np.cross(v, (0, 0, 1.01)) + 1e-6); L.append(Bit(np.r_[[c + v * s * .45], c + (w * np.cos(y)[:, None] + np.cross(v, w) * np.sin(y)[:, None]) * s], [[0, 1 + q_, 1 + (q_ + 1) % 6] for q_ in range(6)], rgb('#fff4df') if dot is None else dot, 'cappello', np.repeat(v[None], 7, 0)))
    return fuse(L)
def glow(rng, colours, fine):
    """Funghi che fanno luce: cappello scuro in cima e acceso sull'orlo, lamelle e macchie quasi bianche."""
    c0, c1, c2 = (rgb(c) for c in colours); L = []
    for x, y, h, r, e in ((0, 0, 3.1, 1.5, .10), (1.7, -.9, 1.9, .95, .2), (-1.3, -1.2, 1.35, .75, .25)):
        b = toadstool(rng, (x, y, 0), h, r, (1, 1, 1), 18 if fine else 6, e, fine, 9 if fine else 0, (0, 0, 7.)); z = (b.p[:, 2] - h) / r; cap = b.k == K['cappello']; w = np.zeros(len(b.p), bool); w[b.f[cap].ravel()] = True; k = ease((z + .1) / .75)[:, None]; spot = b.t[:, 2] > 6; T = np.where(w[:, None], c1 * (1 - k) + c0 * k, c2 * (.62 + .38 * ease((z + 1.4) / 1.4))[:, None] * (np.clip(b.t, 0, 1) / np.clip(b.t, 0, 1).max())); b.t = np.where(spot[:, None], c2, T); b.k[:] = K['brace']; L.append(b)
    return fuse(L)
def stump(rng, fine):
    """Ceppo tagliato: corteccia attorno, anelli sul taglio, muschio da una parte, funghetti."""
    n, a0 = (16, 5) if fine else (7, 2), rng.uniform(0, 6); sides, m = n; a = np.arange(sides) / sides * 6.2832; z = np.linspace(-.3, 1.05, m); R = .62 + .75 * np.exp(-(z[:, None] + .3) / .42) * (.5 + .5 * np.cos(a * 5 + a0)) + .03 * np.sin(a * 9); b = pipe(np.c_[0 * z, 0 * z, z], R, sides, .95, 'corteccia', bump=.03 if fine else 0); c = b.p[b.f].mean(1); b.k = np.where((np.cos(np.arctan2(c[:, 1], c[:, 0]) - a0) + .7 * noise(c, .4, 3) > .55), K['muschio'], b.k); L = [b]; k = 6 if fine else 1; r = np.linspace(1, 0, k + 1)[:-1]; top = R[-1]
    for j, q in enumerate(r): inner = r[j + 1] if j + 1 < k else 0.; w = np.r_[np.c_[np.cos(a) * top * q, np.sin(a) * top * q, np.full(sides, 1.05 + .015 * (j % 2))], np.c_[np.cos(a) * top * inner, np.sin(a) * top * inner, np.full(sides, 1.05 + .015 * (j % 2))]]; i = np.arange(sides); L.append(Bit(w, np.r_[np.c_[i, (i + 1) % sides, sides + i], np.c_[(i + 1) % sides, sides + (i + 1) % sides, sides + i]], (rgb('#e2b878'), rgb('#b98448'))[j % 2], 'assi', np.repeat([[0, 0, 1.]], 2 * sides, 0)))
    if fine: L += [toadstool(rng, (.85 * np.cos(x), .85 * np.sin(x), .1), h, r_, rgb('#e08a34'), 9, .3) for x, h, r_ in ((a0 + 2.4, .55, .26), (a0 + 2.8, .36, .18), (a0 + 3.3, .45, .20))]
    return shaded(fuse(L), 1.2)
def log(rng, fine):
    """Tronco caduto nel sottobosco: cavo alle punte, muschio sopra, funghi a mensola."""
    sides, m = (14, 9) if fine else (6, 3); x = np.linspace(-3, 3, m); C = np.c_[x, .18 * np.sin(x * .9), .42 + .05 * np.sin(x * 2)]; R = .55 * (1 - .05 * x[:, None] / 3) + .045 * np.sin(np.arange(sides) / sides * 6.28 * 5 + x[:, None]); b = pipe(C, R, sides, .95, 'corteccia', bump=.03 if fine else 0); c = b.p[b.f].mean(1); up = b.n[b.f].mean(1)[:, 2]; b.k = np.where(up + .5 * noise(c, .7, 4) > .62, K['muschio'], b.k); L = [b]; i = np.arange(sides)
    for e, s in ((0, -1), (-1, 1)): ring = b.p.reshape(m, sides, 3)[e]; o = ring.mean(0); q = np.r_[ring, o + (ring - o) * .72 - [s * .02, 0, 0], np.repeat([o - [s * .5, 0, 0]], 1, 0)]; L.append(Bit(q, np.r_[np.c_[i, (i + 1) % sides, sides + i], np.c_[(i + 1) % sides, sides + (i + 1) % sides, sides + i], np.c_[sides + i, sides + (i + 1) % sides, np.full(sides, 2 * sides)]], np.r_[np.full((sides, 3), 1.) * rgb('#d9ad70'), np.full((sides, 3), 1.) * rgb('#a87544'), [[.03, .015, .008]]], 'assi'))
    if fine:
        for k in range(7): x_ = rng.uniform(-2.4, 2.4); s = rng.uniform(.16, .30); a = np.linspace(-1.5, 1.5, 7); y = .50 * (1 if k % 2 else -1); z = rng.uniform(.35, .7); q = np.r_[[[x_, y * .85, z + s * .15]], np.c_[x_ + np.sin(a) * s, y + np.sign(y) * np.cos(a) * s, np.full(7, z)], [[x_, y * .85, z - s * .35]]]; L.append(Bit(q, np.r_[[[0, j + 1, j + 2] for j in range(6)], [[8, j + 2, j + 1] for j in range(6)]], np.r_[[rgb('#c9702c')], np.repeat([rgb('#f6d49a')], 7, 0), [rgb('#f7e6c8')]], 'cappello'))
        t = np.linspace(0, 1, 4)[:, None]; L.append(pipe(np.array([.9, 0, .8]) * (1 - t) + np.array([1.6, .35, 1.75]) * t, np.linspace(.16, .09, 4), 7, .9, 'corteccia', cap=True))
    return shaded(fuse(L), 1.2)
IRON, DARKWOOD, WARMWOOD = rgb('#3b2d26'), rgb('#7d5230'), rgb('#a8733f'); GLOW, CORE = np.array([1., .339, .04]), np.array([1., .62, .20])
def lantern(at, k=1., fine=True):
    """Lanterna di ferro e vetro: tetto a due falde, traverse sui vetri, anello. Il vetro sta dov'era, 0,85 per 1,7."""
    L = []; B = lambda c, h, t=IRON, l='piano', b=.18, **q: L.append(box(np.asarray(c, float), h, t, l, b, **q)); B((0, 0, 0), (.80, .80, 1.55), GLOW, 'luce', .10)
    if not fine: B((0, 0, 1.9), (1.2, 1.2, .3), taper=.4); B((0, 0, -1.9), (1.1, 1.1, .24)); [B((x, y, 0), (.12, .12, 1.7)) for x in (-.9, .9) for y in (-.9, .9)]; return fuse(L).move(at, 0, k)
    B((0, 0, -.15), (.24, .24, .75), CORE, 'luce', .3)
    for x in (-.92, .92):
        for y in (-.92, .92): B((x, y, 0), (.13, .13, 1.72)); B((x, y, -1.98), (.17, .17, .12))
    for z in (-1.0, .62):
        for s in (-1, 1): B((0, s * .93, z), (.84, .05, .055)); B((s * .93, 0, z), (.05, .84, .055))
    for s in (-1, 1): B((0, s * .93, 0), (.05, .05, 1.6)); B((s * .93, 0, 0), (.05, .05, 1.6))
    B((0, 0, -1.78), (1.16, 1.16, .13)); B((0, 0, 1.74), (1.27, 1.27, .10)); B((0, 0, 2.02), (1.16, 1.16, .20), taper=.62); B((0, 0, 2.38), (.70, .70, .20), taper=.5); B((0, 0, 2.66), (.18, .18, .12)); a = np.linspace(0, 2 * np.pi, 10); L.append(pipe(np.c_[.24 * np.cos(a), 0 * a, 2.98 + .24 * np.sin(a)], np.full(10, .055), 5, IRON, 'piano')); return fuse(L).move(at, 0, k)
def lamp(rng, fine):
    """Lampione di tronco squadrato: zoccolo di pietra, braccio con la saetta, staffe di ferro, lanterna appesa. Il braccio va verso +x."""
    g = lantern((2.2, 0, 5.5), .47, fine)
    if not fine: return fuse([box((0, 0, 3.6), (.26, .26, 3.8), WARMWOOD * 1.3), box((1.1, 0, 7.05), (1.45, .17, .16), WARMWOOD * 1.3), g])
    t = np.linspace(0, 1, 9); L = [box((0, 0, 3.7), (.27, .27, 3.85), WARMWOOD * 1.35, 'assi', .30, taper=.80, lean=(.05, 0)), box((0, 0, 7.66), (.34, .34, .10), DARKWOOD, 'assi', .3), box((0, 0, 7.86), (.24, .24, .13), DARKWOOD, 'assi', .3, taper=.3), box((1.12, 0, 7.10), (1.55, .16, .17), WARMWOOD * 1.25, 'assi', .3), pipe(np.c_[.15 + 1.25 * t, 0 * t, 5.75 + 1.25 * t + .22 * np.sin(np.pi * t)], np.full(9, .11), 6, WARMWOOD * 1.1, 'assi'), box((2.2, 0, 6.98), (.05, .05, .10), IRON, 'piano'), box((0, 0, 7.10), (.33, .33, .06), IRON, 'piano'), box((0, 0, 5.72), (.34, .34, .06), IRON, 'piano'), box((0, 0, .55), (.38, .38, .05), IRON, 'piano')]
    for k in range(7): a = k / 7 * 6.283; s = rng.uniform(.24, .34); V, F = pebble(rng); keep = V * [s, s, s * .8] + [.46 * np.cos(a), .46 * np.sin(a), .05 + .12 * (k % 2)]; q, n, f = thin(keep, F, 40); L.append(Bit(q, f, rng.uniform(.75, 1.), 'grotta', n))
    for x, y in ((-.28, .1), (-.28, -.1), (.1, .28), (.1, -.28)): L += [box((x, y, z), (.035, .035, .035), IRON * 1.6, 'piano') for z in (7.10, 5.72)]
    return fuse([shaded(fuse(L), 1.2, low=.45), g])
def hanging(rng, fine): t = np.linspace(0, 1, 7 if fine else 2); L = [lantern((0, 0, 0), 1., fine), pipe(np.c_[0 * t, 0 * t, 3.1 + 8.9 * t], np.full(len(t), .07), 5 if fine else 3, rgb('#8a6a45'), 'piano')]; L += [pipe(np.c_[.11 * np.cos(np.linspace(0, 6.283, 7)), 0 * np.linspace(0, 1, 7), np.full(7, z)], np.full(7, .04), 4, rgb('#6f5233'), 'piano') for z in ((3.25, 3.45, 3.65) if fine else ())]; return fuse(L)

# cose minute, a migliaia vicino alla strada
def sod(rng):
    """Ciuffo d'erba: quattordici fili curvi, scuri alla radice, e due spighe."""
    L = []
    for k in range(16):
        a, h, r = rng.uniform(0, 6.283), rng.uniform(.5, 1.05) * (1.12 if k > 13 else 1), rng.uniform(.02, .20); w = rng.uniform(.035, .06) if k < 14 else .014; b = rng.uniform(.18, .5) * h * (1 if k < 14 else .4); d, s = np.array([np.cos(a), np.sin(a), 0]), np.array([-np.sin(a), np.cos(a), 0]); t = np.array([0, .4, .75, 1.]); C = d * r + d * (b * t ** 2)[:, None] + np.array([0, 0, 1]) * (h * t * (1 - .14 * t))[:, None]; W = np.array([1, .95, .6, 0]) * w; P = np.r_[C - s * W[:, None], (C + s * W[:, None])[:3]]; c = shades(t, (0, '#40591c'), (.45, '#7f9c35'), (1, '#c9cf69')) * rng.uniform(.85, 1.12); L.append(Bit(P, [[0, 4, 5], [0, 5, 1], [1, 5, 6], [1, 6, 2], [2, 6, 3]], np.r_[c, c[:3]], 'piano', unit(np.r_[np.repeat([[0, 0, 1.]], 7, 0)] + d * .5)))
        if k >= 14: L.append(Bit(C[-1] + np.array([[0, 0, .16], [.035, 0, 0], [-.02, .03, 0], [-.02, -.03, 0], [0, 0, -.1]]), [[0, 1, 2], [0, 2, 3], [0, 3, 1], [4, 2, 1], [4, 3, 2], [4, 1, 3]], rgb('#e7d28a'), 'piano'))
    return fuse(L)
def fallen(rng):
    """Tre foglie cadute, accartocciate ognuna a modo suo."""
    L = []; A = np.array([(0, .74), (.16, .34), (.40, .46), (.36, .18), (.62, .10), (.36, -.04), (.40, -.28), (.10, -.14), (.02, -.44)]); O = np.r_[A, (A * [-1, 1])[1:8][::-1]]; m = len(O)
    for k in range(3): s = rng.uniform(.40, .58); a = rng.uniform(0, 6.283); q = np.c_[O * s, .05 * rng.uniform(.4, 1.6) * np.hypot(O[:, 0], O[:, 1]) * np.where(np.arange(m) % 2, .2, 1.)]; q = np.r_[q, [[0, 0, -.012]]]; q[:, 2] += .012 * k + .02; c, d = np.cos(a), np.sin(a); q = np.c_[q[:, 0] * c - q[:, 1] * d, q[:, 0] * d + q[:, 1] * c, q[:, 2]] + np.r_[np.array([np.cos(k * 2.1 + a), np.sin(k * 2.1 + a)]) * rng.uniform(.25, .85) * (k > 0), 0]; t = np.array([[1, 1, 1], [1, .82, .55], [.86, .62, .52]][k]); L.append(Bit(q, [[m, (i + 1) % m, i] for i in range(m)], np.r_[np.repeat([t * .92], m, 0), [t]], 'piano', np.repeat([[0, 0, 1.]], m + 1, 0) + np.r_[np.c_[O * .5, 0 * O[:, :1]], [[0, 0, 0]]]))
    return fuse(L)
def floor_bits(rng):
    """Un palmo di sottobosco: trifoglio, sassolini, un rametto, una ghianda."""
    L = []
    for k in range(7):
        x, y, s, a0, h = rng.uniform(-.7, .7), rng.uniform(-.7, .7), rng.uniform(.10, .17), rng.uniform(0, 6), rng.uniform(.10, .22)
        for j in range(3): a = a0 + j * 2.094; d, w = np.array([np.cos(a), np.sin(a), 0]), np.array([-np.sin(a), np.cos(a), 0]); o = np.array([x, y, h]); c = rgb(['#5f8a2c', '#7da23a', '#4f7a2a'][k % 3]); L.append(Bit([o, o + d * s * .8 + w * s * .55 + [0, 0, .03], o + d * s * 1.15, o + d * s * .8 - w * s * .55 + [0, 0, .03]], [[0, 2, 1], [0, 3, 2]], [c * .6, c, c * 1.25, c], 'piano', np.repeat([[0, 0, 1.]], 4, 0)))
    for k in range(4): V, F = pebble(rng); q, n, f = thin(V * rng.uniform(.06, .16) * [1, 1.2, .7] + [rng.uniform(-.8, .8), rng.uniform(-.8, .8), .02], F, 16); L.append(Bit(q, f, rgb('#a89884') * rng.uniform(.7, 1.2), 'piano', n))
    t = np.linspace(-.5, .5, 4); L.append(pipe(np.c_[t + .1, .25 * t + .3, .05 + .03 * np.sin(t * 5)], [.028, .026, .022, .012], 4, rgb('#6e4a30'), 'piano')); L.append(pipe(np.c_[.25 + .2 * (t + .5), .35 + .22 * (t + .5), .06 + 0 * t], [.018, .016, .013, .008], 3, rgb('#7b563a'), 'piano')); V, F = pebble(rng); q, n, f = thin(V * [.05, .05, .07] + [-.3, -.2, .07], F, 24); L.append(Bit(q, f, np.where((q[:, 2] > .09)[:, None], rgb('#5b3a20'), rgb('#c98a3e')), 'piano', n)); return fuse(L)

def pezzi():
    """Tutti i modelli, dal piu' ricco al piu' leggero."""
    R = lambda n: np.random.default_rng(n); D = {}
    for i, form in enumerate(('tondo', 'nuvola', 'ombrello', 'alto')):
        for v in (1, 2): D[f'Albero {form} {v}'] = lambda i=i, v=v, form=form: tree(R(40 + i * 7 + v), form)
    for k in (1, 2, 3): D[f'Chioma {k}'] = lambda k=k: canopy(R(80 + k))
    for k in (1, 2, 3, 4, 5): D[f'Masso {k}'] = lambda k=k: rock(R(200 + k), k)
    for k, c in enumerate((('#0c6f8c', '#2fe3ea', '#d2fff6'), ('#b33a0c', '#ff9636', '#ffedc0'), ('#4f22a6', '#b476ff', '#f6e2ff'))): D[f'Fungo di luce {k + 1}'] = lambda c=c, k=k: [glow(R(300 + k), c, fine) for fine in (True, False)]
    for k, c in enumerate(('#c9502a', '#a9682f')): D[f'Funghetti {k + 1}'] = lambda c=c, k=k: [shaded(fuse([toadstool(R(320 + k * 9 + j), at, h, r, rgb(c) * (1 + .15 * j), 14 if fine else 6, .15, fine, (8 if k == 0 else 0) if fine else 0) for j, (at, h, r) in enumerate((((0, 0, -.1), 1.15, .62), ((.75, .3, -.1), .75, .42), ((-.5, .55, -.1), .5, .32), ((.2, -.6, -.1), .42, .25)))]), .9, low=.4) for fine in (True, False)]
    D['Ceppo 1'] = lambda: [stump(R(341), f) for f in (True, False)]; D['Ceppo 2'] = lambda: [stump(R(347), f) for f in (True, False)]; D['Tronco a terra'] = lambda: [log(R(351), f) for f in (True, False)]
    D['Lampione'] = lambda: [lamp(R(361), f) for f in (True, False)]; D['Lanterna appesa'] = lambda: [hanging(R(371), f) for f in (True, False)]
    D['erba'] = lambda: [sod(R(381))]; D['foglie'] = lambda: [fallen(R(391))]; D['bosco'] = lambda: [floor_bits(R(401))]; return D
def make(names):
    wipe(); all_ = pezzi(); out = {}
    for n in names or all_:
        L = all_[n]()
        for k, b in enumerate(L):
            key = b.f.astype(np.int64) * 64 + b.k[:, None]; u, inv = np.unique(key, return_inverse=True); v = u // 64; out |= {f'{n}|{k}|p': turn(b.p[v]).astype(np.float32), f'{n}|{k}|n': turn(b.n[v]).astype(np.float32), f'{n}|{k}|t': np.clip(b.t[v], 0, 1).astype(np.float32), f'{n}|{k}|s': (u % 64).astype(np.uint8), f'{n}|{k}|f': inv.reshape(-1, 3).astype(np.int32)}
        print(n, [len(b.f) for b in L], 'da', L[0].p.min(0).round(1).tolist(), 'a', L[0].p.max(0).round(1).tolist(), flush=True)
    return out

def di_gola(out, want):
    """I materiali della gola, dalle stesse scene di gola_blender.py ma con l'altezza accanto."""
    import gola_blender as G; G.shot = lambda path, w, h, **_: photo(path[:-4], w, h, {'gola-assi': -.12, 'gola-assi2': -.12}.get(os.path.basename(path)[:-4])); go = lambda n, make, *a: n in want and make(os.path.join(out, n + '.png'), np.random.default_rng(700 + len(n) * 7 + ord(n[-1])), *a)
    go('gola-roccia', G.m_rock); go('ghiaia', G.m_gravel); go('gola-assi', G.m_planks); go('gola-assi2', G.m_planks); go('gola-strada', G.m_road, 31); go('gola-strada2', G.m_road, 57)
    if 'gola-erba' in want: G.blades(np.random.default_rng(76), os.path.join(out, 'gola-erba.png'), 8, 90000, ('#5d9a34', '#a4cf55', '#d6dd7a'), 0.42, 0.085)
    if 'gola-muschio' in want: G.blades(np.random.default_rng(77), os.path.join(out, 'gola-muschio.png'), 5, 60000, ('#3f7f36', '#7fb84a', '#b9d873'), 0.17, 0.35)
DI_GOLA = ['gola-roccia', 'ghiaia', 'gola-assi', 'gola-assi2', 'gola-strada', 'gola-strada2', 'gola-erba', 'gola-muschio']
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); want = sys.argv[2].split(',') if len(sys.argv) > 2 else [*MATERIALI, *DI_GOLA, 'pezzi']
    for i, n in enumerate(MATERIALI):
        if n in want: MATERIALI[n](os.path.join(out, n), np.random.default_rng(100 + i))
    di_gola(out, want)
    if 'pezzi' in want: np.savez_compressed(os.path.join(out, 'pezzi.npz'), strati=np.array(STRATI), **make([w[1:] for w in want if w[0] == '+']))
