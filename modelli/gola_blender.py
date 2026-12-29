"""Pezzi e materiali della Gola scolpiti con Blender (il modulo `bpy`, lo stesso programma senza finestra: `pip install bpy`).
Uso: python3 modelli/gola_blender.py <cartella>   Scrive `pezzi.npz` (modelli da vicino e da lontano), le immagini dei materiali e `gola.blend`, da aprire con Blender.
Lo chiama da solo `modelli/gola.py` se la cartella non c'e'. Qui Z e' in alto; alla consegna si gira come nel gioco (Y in alto)."""
import os, sys
import numpy as np
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ease = lambda v: (lambda t: t * t * (3 - 2 * t))(np.clip(v, 0, 1))
def wipe(): bpy.ops.wm.read_factory_settings(use_empty=True)
def hash3(i, seed): h = (i[..., 0] * 374761393 + i[..., 1] * 668265263 + i[..., 2] * 2147483647 + seed * 1274126177) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; return ((h ^ (h >> 16)) & 0xffffff) / 0xffffff
def noise(p, size, seed=0):
    """Rumore morbido fra -1 e 1; `size`: grandezza delle macchie, anche diversa sui tre assi."""
    q = np.asarray(p, float) / size; i = np.floor(q).astype(np.int64); f = q - i; f = f * f * (3 - 2 * f); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + hash3(i + [a, b, c], seed) * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
    return o * 2 - 1
def mesh_of(o): d = bpy.context.evaluated_depsgraph_get(); m = bpy.data.meshes.new_from_object(o.evaluated_get(d)); return m
def arrays(m):
    m.calc_loop_triangles(); p = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', p); n = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('normal', n); f = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('vertices', f); return p.reshape(-1, 3), n.reshape(-1, 3), f.reshape(-1, 3)
def thing(name, p, f, at=None): m = bpy.data.meshes.new(name); m.from_pydata([tuple(q) for q in p], [], [tuple(int(k) for k in q) for q in f]); m.update(); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); return o
def modify(o, kind, **k):
    m = o.modifiers.new(kind.lower(), kind)
    for a, b in k.items(): setattr(m, a, b)
    return m
def apply(o): m = mesh_of(o); o.modifiers.clear(); o.data = m; return o

def block(rng, c, half, sides=4, lean=0.12):
    """Un masso squadrato a mano: prisma con gli angoli spostati a caso. Restituisce punti e facce."""
    a = np.arange(sides) / sides * 2 * np.pi + np.pi / 4 + rng.uniform(-0.16, 0.16, sides); k = 1 / np.maximum(abs(np.cos(a)), abs(np.sin(a))) if sides == 4 else np.ones(sides); r = k * rng.uniform(0.9, 1.06, sides); tilt = rng.uniform(-lean, lean, 2)
    ring = lambda z, s: np.c_[np.cos(a) * r * half[0] * s, np.sin(a) * r * half[1] * s, z + (np.cos(a) * tilt[0] + np.sin(a) * tilt[1]) * half[2]]
    p = np.r_[ring(-half[2], rng.uniform(0.94, 1.02)), ring(half[2], rng.uniform(0.88, 0.99))] + c; n = sides; f = [list(range(n))[::-1], [n + i for i in range(n)]] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]; return p, f
def heap(name, parts):
    p, f, k = [], [], 0
    for a, b in parts: p.append(a); f += [[i + k for i in q] for q in b]; k += len(a)
    return thing(name, np.concatenate(p), f)
def weather(o, voxel, amount, seed, beds=1.1, soft=3):
    """Fonde i blocchi, consuma gli spigoli e incide strati e crepe."""
    modify(o, 'REMESH', mode='VOXEL', voxel_size=voxel, use_smooth_shade=True); modify(o, 'SMOOTH', factor=0.5, iterations=soft); apply(o); p, n, f = arrays(o.data)
    side = 1 - np.clip(abs(n[:, 2]) * 1.3, 0, 1); h = p[:, 2] + 0.5 * noise(p, beds * 5, seed); line = np.abs(((h / beds) % 1) - 0.5) * 2; groove = ease((line - 0.72) / 0.28)
    d = -groove * 0.55 * side + 0.55 * noise(p, (beds * 2.2, beds * 2.2, beds * 0.8), seed + 1) + 0.25 * noise(p, beds * 0.7, seed + 2); crack = 1 - ease(np.abs(noise(p * [1, 1, 0.35], beds * 2.4, seed + 3)) / 0.09); d = d - 0.6 * crack * side
    p = p + n * (d * amount)[:, None]; o.data.vertices.foreach_set('co', p.ravel()); o.data.update(); return o
def occlusion(tree, p, n, reach, floor=None, rays=28):
    r = np.random.default_rng(4); o = np.empty(len(p)); g = r.normal(size=(rays, 3)); g /= np.linalg.norm(g, axis=1)[:, None]
    for i in range(len(p)):
        s = Vector(p[i] + n[i] * reach * 0.012); hit = 0.0
        for q in g:
            q = q if q @ n[i] > 0 else -q; t = tree.ray_cast(s, Vector(q), reach)
            if t[0] is not None: hit += 1 - t[3] / reach * 0.7
        o[i] = 1 - hit / rays
    return np.clip(o * 1.25 + 0.02, 0.3, 1)
def deliver(o, near, far, reach, cut=None, paint=None):
    """Due versioni leggere del pezzo scolpito, con le curve della scultura fine e l'ombra negli angoli."""
    hp, hn, hf = arrays(o.data); tree = BVHTree.FromPolygons([tuple(q) for q in hp], [tuple(int(k) for k in q) for q in hf]); out = []
    for want in (near, far):
        c = o.copy(); c.data = o.data.copy(); bpy.context.collection.objects.link(c); modify(c, 'DECIMATE', ratio=min(1, want / len(hf)), use_collapse_triangulate=True); apply(c); p, n, f = arrays(c.data); bpy.data.objects.remove(c)
        if cut is not None: f = f[~cut(p[f].mean(1))]; used, f = np.unique(f, return_inverse=True); p, n, f = p[used], n[used], f.reshape(-1, 3)
        fine = np.empty_like(n)
        for i, q in enumerate(p): t = tree.find_nearest(Vector(q)); fine[i] = t[1] if t[1] is not None else n[i]
        n2 = n * 0.55 + fine * 0.45; n2 /= np.maximum(np.linalg.norm(n2, axis=1), 1e-9)[:, None]; ao = occlusion(tree, p, n2, reach); out.append((p, n2, f, ao))
    print(o.name, len(hf), '->', [len(q[2]) for q in out], flush=True); return out
turn = lambda v: np.c_[v[:, 0], v[:, 2], -v[:, 1]]

# ---------------------------------------------------------------- modelli
def boulder(rng, i):
    parts = [block(rng, np.r_[rng.uniform(-0.12, 0.12, 2), 0.18], np.array([0.72, 0.6, 0.5]) * rng.uniform(0.85, 1.1, 3), int(rng.integers(5, 8)), 0.35)]
    for _ in range(rng.integers(1, 4)): a = rng.uniform(0, 6.28); parts.append(block(rng, [np.cos(a) * 0.55, np.sin(a) * 0.5, rng.uniform(-0.1, 0.15)], rng.uniform(0.2, 0.42, 3), int(rng.integers(4, 7)), 0.4))
    return weather(heap(f'Masso {i}', parts), 0.035, 0.07, i * 7, 0.34, 4)
def pillar(rng, i):
    """Alto 40 metri, largo 20: pile di blocchi consumati, piu' larghe alla base e in cima."""
    parts = []; z = -20.0; x = y = 0.0
    while z < 20:
        h = rng.uniform(1.5, 4.4); t = (z + 20) / 40; r = 9.2 * (1.16 - 0.5 * t + 0.42 * t ** 3) * rng.uniform(0.86, 1.08); x = x * 0.8 + rng.uniform(-0.7, 0.7); y = y * 0.8 + rng.uniform(-0.7, 0.7); top = min(z + h, 20)
        parts.append(block(rng, [x, y, (z + top) / 2], [r, r, (top - z) / 2 + 0.15], int(rng.integers(7, 10)), 0.05))
        for _ in range(rng.integers(0, 3)): a = rng.uniform(0, 6.28); q = rng.uniform(1.4, 3.0); parts.append(block(rng, [x + np.cos(a) * r * 0.92, y + np.sin(a) * r * 0.92, (z + top) / 2], [q, q, (top - z) / 2 * rng.uniform(0.6, 1)], int(rng.integers(4, 7)), 0.2))
        z = top
    return weather(heap(f'Pilastro {i}', parts), 0.42, 0.55, 20 + i, 2.6, 3)
def wall(rng, i):
    """Pezzo di parete, 13 metri per 11: file di blocchi che sporgono piu' o meno. Davanti e' -Y."""
    parts = [block(rng, [0, 2.0, 0], [5.6, 2.2, 4.7], 7, 0.02)]; z = -5.5
    while z < 5.2:
        h = rng.uniform(1.6, 3.6); w = 6.4 * (1 - 0.45 * abs((z + h / 2) / 6) ** 2.2) * rng.uniform(0.85, 1); x = -w; shelf = rng.uniform(-0.35, 0.55)
        while x < w - 0.6: q = min(rng.uniform(2.6, 6.0), w - x); parts.append(block(rng, [x + q / 2, 2.0 - shelf - rng.uniform(0, 0.5) + 0.9 * (x / 6.4) ** 2, z + h / 2], [q / 2 + 0.35, 2.2, h / 2 + 0.22], 4, 0.09)); x += q
        z += h
    return weather(heap(f'Parete {i}', parts), 0.2, 0.24, 40 + i, 1.9, 4)
def pier(rng, i):
    """Spalla di pietre squadrate alla testa dei ponti: 3,4 metri di lato, alta 9."""
    parts = []
    for k in range(9):
        for sx in (-1, 1):
            for sy in (-1, 1): g = rng.uniform(-0.25, 0.25); parts.append(block(rng, [sx * 0.86 + (g if k % 2 else 0), sy * 0.86 + (0 if k % 2 else g), -8 + k + 0.5], [0.88, 0.88, 0.5], 4, 0.03))
    parts.append(block(rng, [0, 0, 1.3], [2.15, 2.15, 0.34], 4, 0.01)); o = heap('Spalla', parts); modify(o, 'BEVEL', width=0.09, segments=2); apply(o); p, n, f = arrays(o.data); p += n * (0.05 * noise(p, 0.6, 5))[:, None]; o.data.vertices.foreach_set('co', p.ravel()); o.data.update(); return o
def post(rng, i):
    """Paletto della ringhiera: tronco scortecciato, cappello smussato e due giri di corda."""
    a = np.arange(10) / 10 * 2 * np.pi; rows = [(-0.9, 0.19), (0.2, 0.175), (0.9, 0.17), (1.18, 0.172), (1.24, 0.21), (1.36, 0.215), (1.44, 0.15), (1.46, 0.0)]; p = np.concatenate([np.c_[np.cos(a) * r * (1 + 0.05 * np.sin(a * 3 + k)), np.sin(a) * r, np.full(10, z)] for k, (z, r) in enumerate(rows)]); f = [[k * 10 + j, k * 10 + (j + 1) % 10, k * 10 + 10 + (j + 1) % 10, k * 10 + 10 + j] for k in range(len(rows) - 1) for j in range(10)]; o = thing('Paletto', p, f); parts = [o]
    for z in (0.55, 1.06):
        for k in (-0.055, 0.055): bpy.ops.mesh.primitive_torus_add(major_radius=0.19, minor_radius=0.042, major_segments=12, minor_segments=5, location=(0, 0, z + k), rotation=(rng.uniform(-0.1, 0.1), rng.uniform(-0.1, 0.1), 0)); parts.append(bpy.context.object)
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in parts]; bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); return o

# ---------------------------------------------------------------- materiali: si modella un riquadro vero e lo si fotografa dall'alto
def shot(path, w, h, size=1024, samples=20):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = False; s.cycles.max_bounces = 2; s.render.resolution_x = s.render.resolution_y = size; s.render.resolution_percentage = 100; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'
    s.world = bpy.data.worlds.new('cielo'); s.world.use_nodes = True; bg = s.world.node_tree.nodes.get('Background') or s.world.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.0
    c = bpy.data.cameras.new('foto'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); c.clip_end = 100; o = bpy.data.objects.new('foto', c); o.location = (0, 0, 40); bpy.context.collection.objects.link(o); s.camera = o
    s.render.pixel_aspect_x, s.render.pixel_aspect_y = (1, h / w) if h >= w else (w / h, 1); s.render.filepath = path; bpy.ops.render.render(write_still=True); print('materiale', os.path.basename(path), flush=True)
def dye(o, colours):
    """Tinta per vertice, presa cosi' com'e' dal materiale."""
    a = o.data.color_attributes.new('tinta', 'FLOAT_COLOR', 'POINT'); c = np.c_[np.broadcast_to(colours, (len(o.data.vertices), 3)), np.ones(len(o.data.vertices))]; a.data.foreach_set('color', c.astype(np.float32).ravel())
    m = bpy.data.materials.get('tinta') or bpy.data.materials.new('tinta'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); q = t.nodes.new('ShaderNodeVertexColor'); q.layer_name = 'tinta'; d = t.nodes.new('ShaderNodeBsdfDiffuse'); u = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(q.outputs[0], d.inputs[0]); t.links.new(d.outputs[0], u.inputs[0]); o.data.materials.clear(); o.data.materials.append(m)
rgb = lambda s: np.array([(lambda v: v / 12.92 if v < 0.04045 else ((v + 0.055) / 1.055) ** 2.4)(int(s[i:i + 2], 16) / 255) for i in (1, 3, 5)])
def ground(w, h, n, height):
    x, y = np.meshgrid(np.linspace(-w / 2, w / 2, n), np.linspace(-h / 2, h / 2, n), indexing='ij'); p = np.c_[x.ravel(), y.ravel(), np.zeros(n * n)]; p[:, 2] = height(p); i = np.arange(n * n).reshape(n, n); f = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); m = bpy.data.meshes.new('suolo'); m.vertices.add(len(p)); m.vertices.foreach_set('co', p.ravel()); m.loops.add(f.size); m.loops.foreach_set('vertex_index', f.ravel()); m.polygons.add(len(f)); m.polygons.foreach_set('loop_start', np.arange(0, f.size, 4)); m.update(calc_edges=True); m.shade_smooth(); o = bpy.data.objects.new('suolo', m); bpy.context.collection.objects.link(o); return o, p
def scatter_mesh(name, base, where, colours):
    """Tante copie di un pezzetto in una mesh sola. where: x, y, z, giro, misura, schiacciamento, inclinazione."""
    P, F = base; k = len(P); W = np.asarray(where); c, s = np.cos(W[:, 3]), np.sin(W[:, 3]); q = np.repeat(P[None], len(W), 0) * W[:, None, 4:5]; q[..., 2] *= W[:, None, 5]; lean = W[:, 6][:, None]; x = q[..., 0] + q[..., 2] * lean; y = q[..., 1]; p = np.stack([x * c[:, None] - y * s[:, None] + W[:, 0:1], x * s[:, None] + y * c[:, None] + W[:, 1:2], q[..., 2] + W[:, 2:3]], -1).reshape(-1, 3); f = (F[None] + np.arange(len(W))[:, None, None] * k).reshape(-1, F.shape[1])
    m = bpy.data.meshes.new(name); m.vertices.add(len(p)); m.vertices.foreach_set('co', p.ravel()); m.loops.add(f.size); m.loops.foreach_set('vertex_index', f.ravel().astype(np.int32)); m.polygons.add(len(f)); m.polygons.foreach_set('loop_start', np.arange(0, f.size, F.shape[1])); m.update(calc_edges=True); m.shade_smooth(); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); dye(o, np.repeat(colours, k, 0)); return o
def pebble(rng): bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); m = bpy.data.meshes.new('sasso'); bm.to_mesh(m); p, n, f = arrays(m); return p * (1 + 0.16 * noise(p, 0.8, int(rng.integers(99))))[:, None], f
def spots(rng, n, w, h, lo, hi, tall=0.5, z=0.0): s = lo * (hi / lo) ** (rng.random(n) ** 2.2); return np.c_[rng.uniform(-w / 2 - 0.2, w / 2 + 0.2, n), rng.uniform(-h / 2 - 0.2, h / 2 + 0.2, n), np.full(n, z), rng.uniform(0, 6.28, n), s, np.full(n, tall) * rng.uniform(0.7, 1.2, n), np.zeros(n)]
mixc = lambda a, b, t: a * (1 - t)[:, None] + b * t[:, None]

def m_rock(path, rng):
    wipe(); w = 14; parts = []; y = -w / 2 - 1   # file di blocchi viste di fronte: x lungo la parete, y in alto, z verso chi guarda
    while y < w / 2 + 1:
        h = rng.uniform(0.6, 2.3); x = -w / 2 - 1 - rng.uniform(0, 2); jut = rng.uniform(-0.25, 0.25)
        while x < w / 2 + 1: q = rng.uniform(0.9, 2.6) * (0.5 + h * 0.75); a = rng.uniform(-0.26, 0.26, 8); d = 0.8 + jut + rng.uniform(-0.25, 0.25); p = np.array([[x + a[0], y + a[1], -1], [x + q + a[2], y + a[3], -1], [x + q + a[4], y + h + a[5], -1], [x + a[6], y + h + a[7], -1]]) + 0; m = p.mean(0); up = m + (p - m) * [1.0, 1.0, 1]; low = m + (p - m) * [1.12, 1.16, 1]; up[:, 2] = d + rng.uniform(-0.12, 0.12, 4); parts.append((np.r_[low, up], [[3, 2, 1, 0], [4, 5, 6, 7]] + [[k, (k + 1) % 4, 4 + (k + 1) % 4, 4 + k] for k in range(4)])); x += q
        y += h
    for b_, _ in parts: b_[:, 0] += 0.55 * noise(b_ * [1, 1, 0], 2.6, 21); b_[:, 1] += 0.75 * noise(b_ * [1, 1, 0], 3.4, 22)   # file mai dritte
    parts.append((np.array([[a, b, c] for c in (-1, 0.25) for a, b in ((-9, -9), (9, -9), (9, 9), (-9, 9))], float), [[3, 2, 1, 0], [4, 5, 6, 7]] + [[k, (k + 1) % 4, 4 + (k + 1) % 4, 4 + k] for k in range(4)]))
    o = heap('strati', parts); modify(o, 'REMESH', mode='VOXEL', voxel_size=0.035, use_smooth_shade=True); modify(o, 'SMOOTH', factor=0.5, iterations=5); apply(o); p, n, f = arrays(o.data); chip = noise(p, (0.9, 0.35, 0.9), 3) * 0.05 + noise(p, 0.16, 4) * 0.018 + np.minimum(0, noise(p, (2.6, 1.4, 2), 6) + 0.15) * 0.12; crack = 1 - ease(np.abs(noise(p * [1, 0.45, 1], 1.7, 8)) / 0.05); p = p + n * (chip - crack * 0.07)[:, None]; o.data.vertices.foreach_set('co', p.ravel()); o.data.update()
    t = np.clip(0.5 + 0.45 * noise(p, (5, 1.1, 5), 11) + 0.35 * noise(p, (1.3, 1.0, 9), 13), 0, 1); c = mixc(rgb('#c2b9ab'), rgb('#fdf8ee'), t) * (1 + 0.10 * noise(p, 0.3, 12))[:, None] * (0.72 + 0.28 * ease((p[:, 2] - 0.2) / 0.7))[:, None]; dye(o, c); shot(path, w, w)
def m_gravel(path, rng):
    wipe(); w = 5.0; o, p = ground(w, w, 700, lambda p: 0.05 * noise(p, 0.9, 1) + 0.025 * noise(p, 0.22, 2) + 0.012 * noise(p, 0.07, 3)); dye(o, np.full(3, 0.52) * (1 + 0.16 * noise(p, 0.5, 5) + 0.12 * noise(p, 0.09, 6))[:, None]); s = spots(rng, 6500, w, w, 0.012, 0.085, 0.5); scatter_mesh('ghiaia', pebble(rng), s, np.full((len(s), 3), 0.5) * rng.uniform(0.75, 1.5, len(s))[:, None]); shot(path, w, w)
def m_planks(path, rng):
    wipe(); w, h, n = 14, 12, 16
    for k in range(n):
        y = -h / 2 + (k + 0.5) * h / n; cut = [-w / 2 - 0.1, *([rng.uniform(-5, 5)] if rng.random() < 0.45 else []), w / 2 + 0.1]
        for a, b in zip(cut[:-1], cut[1:]):
            nx, ny = int((b - a) * 34), 26; g = np.stack(np.meshgrid(np.linspace(a + 0.012, b - 0.012, nx), np.linspace(-1, 1, ny), indexing='ij'), -1).reshape(-1, 2); half = h / n / 2 - 0.028; e = 1 - abs(g[:, 1]); q = np.c_[g[:, 0], y + g[:, 1] * half, np.zeros(len(g))]; ends = np.minimum(g[:, 0] - a, b - g[:, 0]); sd = int(rng.integers(999)); grain = noise(q, (1.6, 0.035, 1), sd); knot = np.exp(-(((q[:, 0] - rng.uniform(a, b)) / 0.22) ** 2 + ((q[:, 1] - y - rng.uniform(-0.15, 0.15)) / 0.07) ** 2)); q[:, 2] = rng.uniform(-0.02, 0.02) - 0.16 * (1 - ease(e / 0.16)) ** 2 - 0.10 * (1 - ease(ends / 0.06)) + 0.014 * grain - 0.03 * knot + 0.012 * noise(q, (0.5, 0.3, 1), sd + 1)
            i = np.arange(nx * ny).reshape(nx, ny); f = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); o = thing(f'asse {k} {a:.1f}', q, f); o.data.shade_smooth(); c = mixc(rgb('#a5703c'), rgb('#dcaa68'), np.clip(0.5 + 0.42 * grain + 0.25 * noise(q, (2.5, 0.12, 1), sd + 2), 0, 1)) * rng.uniform(0.78, 1.12) * (1 - 0.55 * knot)[:, None]; dye(o, c)
            for x in ([a + 0.22, b - 0.22] if b - a > 3 else [a + 0.22]):
                for v in (-0.17, 0.17): bpy.ops.mesh.primitive_cylinder_add(radius=0.05, depth=0.06, vertices=12, location=(x, y + v, 0.02)); dye(bpy.context.object, rgb('#4a4038'))
    o, p = ground(w + 1, h + 1, 4, lambda p: p[:, 0] * 0 - 0.5); dye(o, rgb('#2a1c12')); shot(path, w, h)
def blades(rng, path, w, n, tones, tall, wide, flowers=0):
    wipe(); o, p = ground(w, w, 200, lambda p: 0.10 * noise(p, 1.3, 1)); dye(o, rgb(tones[0]) * 0.45); t = np.linspace(0, 1, 4); P = np.concatenate([np.c_[u * u * 0.55, s * 0.5 * wide * (1 - u ** 1.6), u] [None] for u in t for s in (-1, 1)]).reshape(-1, 3); F = np.array([[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(3)]); s = spots(rng, n, w, w, tall * 0.6, tall, 1.0); clump = noise(s[:, :3] * [1, 1, 0], 0.55, 9); s[:, 4] *= 1 + 0.45 * clump; s[:, 6] = rng.uniform(0.3, 1.1, n); s[:, 3] = noise(s[:, :3] * [1, 1, 0], 0.9, 12) * 5 + rng.normal(0, 0.8, n); q = np.clip(0.5 + 0.4 * clump + rng.normal(0, 0.16, n), 0, 1); c = mixc(rgb(tones[0]), rgb(tones[1]), q); c = mixc(c, rgb(tones[2]), (rng.random(n) < 0.08) * 1.0); scatter_mesh('fili', (P, F), s, c); shot(path, w, w)
def m_road(path, rng, seed):
    """Mezza strada, 25 metri per 50: x da 0 (centro) a 25 (bordo, con l'erba che entra)."""
    wipe(); w, h = 25, 50; edge = lambda p: 21.2 + 0.75 * noise(p * [0, 1, 0], 3.2, seed) + 0.35 * noise(p * [0, 1, 0], 0.9, seed + 1) - (p[:, 0] + w / 2)
    rut = lambda p: sum(np.exp(-((p[:, 0] + w / 2 - q - 0.5 * noise(p * [0, 1, 0], 11, seed + k)) / 0.75) ** 2) for k, q in enumerate((3.4, 7.4, 12.2, 16.2)))
    o, p = ground(w, h, 1100, lambda p: 0.16 * noise(p, (2.2, 5, 1), seed + 5) + 0.05 * noise(p, 0.6, seed + 6) - 0.10 * rut(p) + 0.05 * noise(p, (0.25, 2.5, 1), seed + 7) * rut(p)); e = edge(p); r = np.clip(rut(p), 0, 1); c = mixc(rgb('#b98f69'), rgb('#d3ab80'), np.clip(0.5 + 0.6 * noise(p, (3, 7, 1), seed + 8), 0, 1)); c = mixc(c, rgb('#9b7354'), r * 0.28); c = mixc(c, rgb('#7d6a48'), ease((2.2 - e) / 2.2) * 0.6); c = mixc(c, rgb('#4d7a2b'), ease(-e / 0.4)); dye(o, c * (1 + 0.10 * noise(p, 0.35, seed + 9))[:, None])
    s = spots(rng, 9000, w, h, 0.04, 0.34, 0.35, -0.02); q = s[:, :3] * [1, 1, 0]; keep = rng.random(len(s)) < 0.18 + 0.5 * ease((5 - edge(q)) / 5) + 0.12 * (1 - np.clip(rut(q), 0, 1)); s = s[keep & (edge(q) > -0.6)]; t = rng.random(len(s)); scatter_mesh('sassi', pebble(rng), s, mixc(rgb('#a8927a'), rgb('#dccbb0'), t))
    s = spots(rng, 60000, w, h, 0.35, 0.8, 1.0); q = s[:, :3] * [1, 1, 0]; s = s[edge(q) < rng.exponential(0.35, len(s)) - 0.15]; s[:, 6] = rng.uniform(0.2, 1, len(s)); P = np.array([[0, -0.07, 0], [0, 0.07, 0], [0.3, 0.05, 0.6], [0.3, -0.05, 0.6], [0.7, 0, 1.0]]); F = np.array([[0, 1, 2], [0, 2, 3], [3, 2, 4]]); scatter_mesh('erba', (P, F), s, mixc(rgb('#4f8f2c'), rgb('#9cc653'), rng.random(len(s)))); shot(path, w, h)
def m_wood(path, rng):
    wipe(); w, h = 4, 12; o, p = ground(w, h, 900, lambda p: 0.10 * noise(p, (0.35, 4, 1), 1) + 0.045 * noise(p, (0.09, 1.6, 1), 2)); g = 0.5 + 0.5 * noise(p, (0.10, 2.4, 1), 2); dye(o, mixc(rgb('#8a5a36'), rgb('#c79663'), np.clip(g, 0, 1))); shot(path, w, h)

def main(out):
    os.makedirs(out, exist_ok=True); only = os.environ.get('SOLO', 'pezzi,materiali').split(','); save = lambda n: os.path.join(out, n)
    if 'materiali' in only:
        rng = np.random.default_rng(8)
        m_rock(save('roccia.png'), rng); m_gravel(save('ghiaia.png'), rng); m_planks(save('assi.png'), rng); m_planks(save('assi2.png'), rng); m_wood(save('legno.png'), rng); m_road(save('strada.png'), rng, 31); m_road(save('strada2.png'), rng, 57)
        blades(rng, save('erba.png'), 8, 90000, ('#5d9a34', '#a4cf55', '#d6dd7a'), 0.42, 0.085); blades(rng, save('muschio.png'), 5, 60000, ('#3f7f36', '#7fb84a', '#b9d873'), 0.17, 0.35)
    if 'pezzi' in only:
        wipe(); data = {}; rng = np.random.default_rng(3)
        for make, count, near, far, reach, cut in ((boulder, 6, 300, 60, 0.9, lambda q: q[:, 2] < -0.32), (pillar, 4, 2600, 420, 7, lambda q: q[:, 2] < -19.6), (wall, 6, 900, 150, 3, lambda q: q[:, 1] > 2.6), (pier, 1, 900, 120, 1.6, lambda q: q[:, 2] < -7.9), (post, 1, 9999, 70, 0.4, None)):
            for i in range(1, count + 1):
                o = make(rng, i); o.location = (0, 0, 0)
                for k, (p, n, f, ao) in enumerate(deliver(o, near, far, reach, cut)):
                    for a, b in (('p', turn(p)), ('n', turn(n)), ('f', f), ('o', ao)): data[f'{o.name}|{k}|{a}'] = b
                o.location = (i * 26, 40 * ['Masso', 'Pilastro', 'Parete', 'Spalla', 'Paletto'].index(o.name.split()[0]), 0)
        np.savez_compressed(save('pezzi.npz'), **data); bpy.ops.wm.save_as_mainfile(filepath=save('gola.blend'))

def polish(P, F, ratio, fixed):
    """Il terreno: toglie le scalette, poi lascia i triangoli dove servono. `fixed`: quanto ogni punto resta al suo posto (0-1)."""
    wipe(); y = np.c_[P[:, 0], -P[:, 2], P[:, 1]]; o = thing('terra', y, F); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.02); bm.to_mesh(o.data); bm.free(); q, n, f = arrays(o.data)
    from scipy.spatial import cKDTree; keep = fixed[cKDTree(y).query(q)[1]]; g = o.vertex_groups.new(name='morbido'); levels = np.round((1 - keep) * 10).astype(int)
    for k in range(1, 11): g.add(np.where(levels == k)[0].tolist(), k / 10, 'REPLACE')
    modify(o, 'SMOOTH', factor=0.55, iterations=3, vertex_group='morbido'); modify(o, 'DECIMATE', ratio=ratio, use_collapse_triangulate=True); apply(o); p, n, f = arrays(o.data); return np.c_[p[:, 0], p[:, 2], -p[:, 1]], f
if __name__ == '__main__': main(sys.argv[1])
