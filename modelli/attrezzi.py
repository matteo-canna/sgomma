# Attrezzi comuni a tutti i modelli del gioco: creta, materiali, pezzi meccanici, stampa delle texture, consegna.
# Misure del gioco: x destra, y alto, z avanti. In Blender diventano (x, -z, y).
import base64, bpy, bmesh, json, math, os, struct, sys, tempfile, time
import numpy as np
import openvdb as vdb
from mathutils import Vector, Euler, Matrix

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OPT = dict(a.split('=') for a in ARG if '=' in a); WHAT = [a for a in ARG if '=' not in a]  # es.  -- orso panda lato=1024 glb=/cartella
SIZE = int(OPT.get('lato', 1024)); TMP = OPT.get('glb') or tempfile.mkdtemp()
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'src', 'game', 'ricca', 'modelli'); os.makedirs(OUT, exist_ok=True)
T0 = time.time(); say = lambda *a: print(f'[{time.time() - T0:5.0f}s]', *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.cycles.device = 'CPU'; S.render.threads_mode = 'FIXED'; S.render.threads = int(OPT.get('fili', 6))
W = bpy.data.worlds.new('w'); S.world = W; W.light_settings.distance = 0.55
G = lambda x, y, z: (x, -z, y)
lin = lambda h: np.array([((c / 255 + 0.055) / 1.055) ** 2.4 if c > 10 else c / 255 / 12.92 for c in (int(h[i:i + 2], 16) for i in (1, 3, 5))], np.float32)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ------------------------------------------------------------------ creta: forme che si fondono
def ell(p, c, r):
    q = [(p[i] - c[i]) / r[i] for i in range(3)]; k0 = np.sqrt(sum(v * v for v in q)) + 1e-6; k1 = np.sqrt(sum((q[i] / r[i]) ** 2 for i in range(3))) + 1e-6; return k0 * (k0 - 1) / k1
def horn(p, a, b, ra, rb, flat=(1, 1, 1)):
    A = [a[i] * flat[i] for i in range(3)]; d = [b[i] * flat[i] - A[i] for i in range(3)]; q = [p[i] * flat[i] - A[i] for i in range(3)]; t = np.clip(sum(q[i] * d[i] for i in range(3)) / sum(v * v for v in d), 0, 1)
    return (np.sqrt(sum((q[i] - d[i] * t) ** 2 for i in range(3))) - (ra + (rb - ra) * t)) / max(flat)
def slab(p, c, h, r):
    q = [np.abs(p[i] - c[i]) - (h[i] - r) for i in range(3)]; return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def join(a, b, k=0.08): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def cut(a, b, k=0.04): return -join(-a, b, k)
def both(a, b, k=0.03): return -join(-a, -b, k)

def cells(p, scale, seed=1):
    """Distanza dal seme più vicino in una griglia di semi sparsi: fa ciuffi di foglie, sassi, batuffoli."""
    q = [np.asarray(v, np.float32) * scale for v in p]; i = [np.floor(v).astype(np.int32) for v in q]; best = np.full(q[0].shape, 9, np.float32)
    R_ = np.random.default_rng(seed).random((4096, 3)).astype(np.float32)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                j = (i[0] + a, i[1] + b, i[2] + c); s = R_[(j[0] * 73856093 ^ j[1] * 19349663 ^ j[2] * 83492791) & 4095]; best = np.minimum(best, sum((j[k] + s[..., k] - q[k]) ** 2 for k in range(3)))
    return np.sqrt(best)

def dye(m, c):
    """Colore per vertice: r, g, b, quanto prende la tinta del singolo oggetto, quanto è acceso."""
    c = np.asarray(c, np.float32); c = np.concatenate([c, np.zeros((len(c), 5 - c.shape[1]), np.float32)], 1) if c.shape[1] < 5 else c
    a = m.color_attributes.new('tinta', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', c[:, :4].ravel()); a = m.attributes.new('acceso', 'FLOAT', 'POINT'); a.data.foreach_set('value', c[:, 4].copy())
def sculpt(name, f, lo, hi, vox, color=None, flow=None):
    n = [int((hi[i] - lo[i]) / vox) + 1 for i in range(3)]; p = np.meshgrid(*[np.linspace(lo[i], lo[i] + (n[i] - 1) * vox, n[i], dtype=np.float32) for i in range(3)], indexing='ij')
    d = f(p).astype(np.float32); band = vox * 4; g = vdb.FloatGrid(band); g.copyFromArray(np.clip(d, -band, band)); pts, quads = g.convertToQuads(0.0); pts = np.asarray(pts) * vox + np.array(lo)
    m = bpy.data.meshes.new(name); m.from_pydata([G(*v) for v in pts.tolist()], [], quads.tolist()); m.update()
    b = bmesh.new(); b.from_mesh(m); bmesh.ops.recalc_face_normals(b, faces=b.faces); parts = []
    b.to_mesh(m); b.free(); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); o = bpy.data.objects.new(name, m); S.collection.objects.link(o)
    co = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3); q = (co[:, 0], co[:, 2], -co[:, 1])
    if color is not None: dye(m, color(q))
    if flow is not None: a = m.attributes.new('flusso', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.stack(flow(q), 1).astype(np.float32).ravel())
    say(name, len(m.polygons)); return o

def around(axis, along=2.2, across=9.0, center=(0, 0, 0)):
    """Il pelo scende dal polo `axis`: rumore fitto di traverso, lungo nel verso del pelo."""
    a = np.array(axis, float); a /= np.linalg.norm(a); u = np.cross(a, [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(a, u)
    def f(q):
        v = [q[i] - center[i] for i in range(3)]; h = sum(v[i] * a[i] for i in range(3)); x = sum(v[i] * u[i] for i in range(3)); y = sum(v[i] * w[i] for i in range(3)); r = np.sqrt(x * x + y * y) + 1e-5
        return x / r * across, y / r * across, h * along
    return f

# ------------------------------------------------------------------ materiali: ogni canale si può stampare
MATS = {}
def mat(name, color='#ffffff', rough=0.5, metal=0.0, paint=0.0, attr=False, fur=0.0, grain=0.0, grain_scale=60, wear=0.0, spots=False):
    """`spots`: vernice e luce si decidono vertice per vertice (quarta e quinta colonna del colore). Ruvido zero = parte accesa."""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); em = N.new('ShaderNodeEmission')
    if attr: c = N.new('ShaderNodeAttribute'); c.attribute_name = 'tinta'; col = c.outputs['Color']
    else: c = N.new('ShaderNodeRGB'); c.outputs[0].default_value = (*lin(color), 1); col = c.outputs[0]
    h = None
    def noise(vec, scale, detail=3): n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; (vec and L.new(vec, n.inputs['Vector'])); return n.outputs['Fac' if 'Fac' in n.outputs else 0]
    def ramp(v, a, b, x, y): r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = a, b, x, y; L.new(v, r.inputs[0]); return r.outputs[0]
    def mul(col, fac): x = N.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; L.new(col, x.inputs[0]); L.new(fac, x.inputs['Scale']); return x.outputs[0]
    pos = N.new('ShaderNodeNewGeometry').outputs['Position']
    if fur: a = N.new('ShaderNodeAttribute'); a.attribute_name = 'flusso'; h = noise(a.outputs['Vector'], 3.2, 4); big = noise(a.outputs['Vector'], 0.9, 2); col = mul(mul(col, ramp(h, 0.3, 0.7, 0.76, 1.16)), ramp(big, 0.3, 0.7, 0.86, 1.1))
    elif grain: h = noise(pos, grain_scale); col = mul(col, ramp(h, 0.3, 0.7, 1 - grain * 0.35, 1 + grain * 0.2))
    if wear: e = N.new('ShaderNodeBevel'); e.inputs['Radius'].default_value = 0.02; d = N.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; L.new(e.outputs[0], d.inputs[0]); L.new(N.new('ShaderNodeNewGeometry').outputs['Normal'], d.inputs[1]); col = mul(col, ramp(d.outputs['Value'], 0.82, 0.98, 1 + wear, 1))
    if h is not None: bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = fur or grain; bp.inputs['Distance'].default_value = 0.02 if fur else 0.006; L.new(h, bp.inputs['Height']); L.new(bp.outputs[0], bs.inputs['Normal'])
    L.new(col, bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = rough; bs.inputs['Metallic'].default_value = metal
    orm = N.new('ShaderNodeRGB'); orm.outputs[0].default_value = (paint, rough, metal, 1); ta = N.new('ShaderNodeTexImage'); orm = orm.outputs[0]
    if spots: lit = N.new('ShaderNodeAttribute'); lit.attribute_name = 'acceso'; j = N.new('ShaderNodeCombineXYZ'); L.new(c.outputs['Alpha'], j.inputs[0]); L.new(ramp(lit.outputs['Fac'], 0, 1, rough, 0), j.inputs[1]); j.inputs[2].default_value = metal; orm = j.outputs[0]
    L.new(bs.outputs[0], out.inputs[0]); MATS[name] = dict(m=m, out=out.inputs[0], bs=bs.outputs[0], em=em, col=col, orm=orm, tex=ta); return m
def mode(kind):
    for d in MATS.values():
        L = d['m'].node_tree.links
        if kind in ('col', 'orm'): L.new(d[kind], d['em'].inputs[0]); L.new(d['em'].outputs[0], d['out'])
        else: L.new(d['bs'], d['out'])

FUR = mat('pelo', rough=0.88, attr=True, fur=0.55); SKIN = mat('liscio', rough=0.6, attr=True); PAINT = mat('vernice', '#ffffff', 0.3, paint=1.0, attr=True); BLACK = mat('nero', '#101116', 0.18); LEATHER = mat('cuoio', '#4a2b1a', 0.6, grain=0.8, grain_scale=45, wear=0.7); SEAT = mat('sedile', '#25272f', 0.6, grain=0.7, grain_scale=50, wear=0.5)
WOOL = mat('lana', '#1f9fb0', 0.95, grain=1.0, grain_scale=70); CHROME = mat('cromo', '#d5dae3', 0.18, 1.0); STEEL = mat('acciaio', '#8f96a3', 0.38, 1.0, grain=0.4, grain_scale=35); IRON = mat('ghisa', '#2a2d35', 0.55, 0.5, grain=0.7, grain_scale=40, wear=1.4); RUBBER = mat('gomma', '#1d1e23', 0.92, grain=0.6, grain_scale=45, wear=0.7)
GOLD = mat('ottone', '#e8a828', 0.28, 1.0); CREAM = mat('crema', '#fff0d2', 0.42); GLASS = mat('vetro', '#3cc4f0', 0.06, 0.4); WHITE = mat('bianco', '#ffffff', 0.15); IRIS = mat('iride', '#a8571a', 0.15); PUPIL = mat('pupilla', '#0a0a0c', 0.08); LID = mat('palpebra', '#d9600f', 0.8, grain=0.4, grain_scale=40); SPARK = mat('luce', '#ffffff', 0.05)

# ------------------------------------------------------------------ pezzi meccanici
def give(o, m, name=None):
    o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.name = name or o.name; return o
def place(o, at, rot=(0, 0, 0), size=(1, 1, 1)):
    """Rotazione e scala si danno negli assi del gioco."""
    B = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))); R = Euler(rot, 'XYZ').to_matrix(); o.data.transform((B @ Matrix.Diagonal(size) @ B.inverted()).to_4x4()); o.data.transform((B @ R @ B.inverted()).to_4x4()); o.data.transform(Matrix.Translation(G(*at))); o.data.update(); return o
def new(fn, **k): fn(**k); return bpy.context.active_object
def box(m, at, size, r=0.03, rot=(0, 0, 0), seg=2):
    o = new(bpy.ops.mesh.primitive_cube_add, size=1); place(o, (0, 0, 0), size=size); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.bevel(b, geom=b.edges[:], offset=min(r, min(size) * 0.48), segments=seg, profile=0.5, affect='EDGES'); b.to_mesh(o.data); b.free(); return place(give(o, m), at, rot)
def tube(m, at, r, l, rot=(0, 0, 0), n=16, bevel=0.012, r2=None):
    o = new(bpy.ops.mesh.primitive_cone_add, radius1=r, radius2=r if r2 is None else r2, depth=l, vertices=n)
    if bevel: b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.bevel(b, geom=[e for e in b.edges if e.calc_face_angle(0) > 1], offset=bevel, segments=1, affect='EDGES'); b.to_mesh(o.data); b.free()
    return place(give(o, m), at, rot)
def ring(m, at, r, t, rot=(0, 0, 0), n=24, k=8): return place(give(new(bpy.ops.mesh.primitive_torus_add, major_radius=r, minor_radius=t, major_segments=n, minor_segments=k), m), at, rot)
def orb(m, at, size, rot=(0, 0, 0), n=18, k=12): return place(give(new(bpy.ops.mesh.primitive_uv_sphere_add, radius=1, segments=n, ring_count=k), m), at, rot, size)
def pipe(m, pts, r, n=5, k=3):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = k; c.resolution_u = n; c.use_fill_caps = True; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.order_u = 3; s.use_endpoint_u = True
    for i, q in enumerate(pts): s.points[i].co = (*G(*q), 1)
    o = bpy.data.objects.new('t', c); S.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); o = bpy.data.objects.new('tubo', me); S.collection.objects.link(o); return give(o, m)
def lathe(m, prof, n=28, at=(0, 0, 0)):
    """Profilo (raggio, x) ruotato attorno all'asse delle ruote."""
    v, f = [], []; k = len(prof)
    for i in range(n): a = i / n * 2 * math.pi; v += [G(x, r * math.cos(a), r * math.sin(a)) for r, x in prof]
    for i in range(n):
        for j in range(k - 1): a, b = i * k + j, (i + 1) % n * k + j; f.append((a, a + 1, b + 1, b))
    me = bpy.data.meshes.new('tornio'); me.from_pydata(v, [], f); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); o = bpy.data.objects.new('tornio', me); S.collection.objects.link(o); return place(give(o, m), at)
def merge(name, obs, sharp=40):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); o = bpy.context.active_object; o.name = name
    if sharp: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(sharp))
    return o
FAR = 0.2  # quota di triangoli della versione da lontano
def light(high, name, tris):
    o = high.copy(); o.data = high.data.copy(); o.name = name; S.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / (len(o.data.polygons) * 2) if tris else FAR; bpy.ops.object.modifier_apply(modifier='d'); return o


JOBS = []  # (oggetto leggero, scolpito o None, atlante, vicini che fanno ombra)
def job(low, high, atlas, near=()): JOBS.append((low, high, atlas, near)); return low
def wipe():
    JOBS.clear(); [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; [bpy.data.meshes.remove(m) for m in list(bpy.data.meshes)]; [bpy.data.images.remove(i) for i in list(bpy.data.images)]

# ------------------------------------------------------------------ stampa delle texture
def check(o, im, kind):
    uv = np.empty(len(o.data.loops) * 2, np.float32); o.data.uv_layers[0].data.foreach_get('uv', uv); c = uv.reshape(-1, 3, 2).mean(1); a = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(SIZE, SIZE, 4); i = np.clip((c * SIZE).astype(int), 0, SIZE - 1); full = (a[i[:, 1], i[:, 0], 3] > 0).mean()
    if full < 0.75: say('ATTENZIONE', o.name, kind, f'coperto solo al {full:.0%}')
def spread(a, times=10):
    a = a.reshape(SIZE, SIZE, 4).copy()
    for _ in range(times):
        w = (a[..., 3] > 0).astype(np.float32); t = np.zeros((SIZE, SIZE, 3), np.float32); n = np.zeros((SIZE, SIZE), np.float32)
        for d, x in ((1, 0), (-1, 0), (1, 1), (-1, 1)): v = np.roll(w, d, x); t += np.roll(a[..., :3], d, x) * v[..., None]; n += v
        new = (w == 0) & (n > 0); a[new, :3] = t[new] / n[new, None]; a[new, 3] = 1
    return a.reshape(-1, 4)
ZONES = {}  # materiale -> numero della zona della livrea (1-9), oppure un'uscita di nodi che la calcola
def zones(atlas, jobs, everything):
    """Una quarta immagine, senza perdita: per ogni punto, a quale parte della livrea appartiene (valore * 25). Il gioco la legge e mette il colore della squadra."""
    im = bpy.data.images.new(atlas + '-zon', SIZE, SIZE, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (0, 0, 0, 0); S.cycles.samples = 1
    for name, d in MATS.items():
        t = d['m'].node_tree; v = ZONES.get(name, 0); [t.links.remove(l) for l in list(d['em'].inputs[0].links)]
        if hasattr(v, 'links'): t.links.new(v, d['em'].inputs[0])
        else: d['em'].inputs[0].default_value = (v / 10, v / 10, v / 10, 1)
        t.links.new(d['em'].outputs[0], d['out']); d['tex'].image = im; t.nodes.active = d['tex']
    for low, high, _, near in jobs:
        [setattr(o, 'hide_render', o not in (low, high)) for o in everything]; bpy.ops.object.select_all(action='DESELECT'); low.select_set(True); (high and high.select_set(True)); bpy.context.view_layer.objects.active = low; bpy.context.view_layer.update()
        bpy.ops.object.bake(type='EMIT', use_clear=False, use_selected_to_active=bool(high), cage_extrusion=low.get('gabbia', 0.022), max_ray_distance=low.get('gabbia', 0.022) * 2.7, margin=0)
    a = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); a = spread(a, 6).reshape(SIZE, SIZE, 4)[::2, ::2] if SIZE > 1024 and not OPT.get('livrea') else spread(a, 6).reshape(SIZE, SIZE, 4); n = len(a); z = np.round(a[..., 0] * 10) * 25 / 255; out = bpy.data.images.new(atlas + '-zone', n, n); out.colorspace_settings.name = 'Non-Color'
    out.pixels.foreach_set(np.stack([z, z, z, np.ones_like(z)], -1).astype(np.float32).ravel()); S.render.image_settings.file_format = 'WEBP'; S.render.image_settings.color_mode = 'RGB'; S.render.image_settings.quality = 100; S.view_settings.view_transform = 'Raw'; out.save_render(os.path.join(OUT, f'{atlas}-livrea.webp'), scene=S); say(atlas, 'livrea', sorted(set(np.round(z * 255 / 25).astype(int).ravel().tolist())))
def triangles():
    for o, high, *_ in JOBS:
        if 'tinta' not in o.data.color_attributes: a = o.data.color_attributes.new('tinta', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.ones(len(o.data.vertices) * 4, np.float32))
        b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.triangulate(b, faces=b.faces); b.to_mesh(o.data); b.free()
def stamp(atlas):
    """Distende i pezzi di un atlante e ci stampa sopra colore, materia (vernice, ruvido, metallo) e rilievo degli scolpiti."""
    everything = [o for j in JOBS for o in j[:2] if o]; only = lambda names: [setattr(o, 'hide_render', o.name not in names) for o in everything]
    jobs = sorted((j for j in JOBS if j[2] == atlas), key=lambda j: j[1] is not None); bpy.ops.object.select_all(action='DESELECT'); [j[0].select_set(True) for j in jobs]; bpy.context.view_layer.objects.active = jobs[0][0]
    for j in jobs: (j[0].data.uv_layers or j[0].data.uv_layers.new(name='UV')) and [j[0].data.uv_layers.remove(u) for u in list(j[0].data.uv_layers)[1:]]; j[0].data.uv_layers[0].name = 'UV'
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0.0, area_weight=0.2, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for j in jobs:  # `peso`: quanto spazio nella texture prende un pezzo rispetto agli altri
        if j[0].get('peso', 1) != 1: u = j[0].data.uv_layers[0].data; a = np.empty(len(u) * 2, np.float32); u.foreach_get('uv', a); u.foreach_set('uv', a * j[0]['peso'])
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=0.003, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    img = {}
    for kind, call in (('col', 'EMIT'), ('orm', 'EMIT'), ('nor', 'NORMAL'), ('ao', 'AO')):
        im = img[kind] = bpy.data.images.new(f'{atlas}-{kind}', SIZE, SIZE, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (0, 0, 0, 0); mode(kind); S.cycles.samples = 48 if kind == 'ao' else 8
        for d in MATS.values(): d['tex'].image = im; d['m'].node_tree.nodes.active = d['tex']
        for low, high, _, near in jobs:
            only([low.name, *([high.name] if high else []), *(near if kind == 'ao' else [])]); bpy.ops.object.select_all(action='DESELECT'); low.select_set(True)
            if high: high.select_set(True)
            bpy.context.view_layer.objects.active = low; s2a = bool(high) and kind != 'ao'; low.hide_render = False; bpy.context.view_layer.update()
            if high and kind == 'ao': high.select_set(False); high.hide_render = True
            bpy.ops.object.bake(type=call, use_clear=False, use_selected_to_active=s2a, cage_extrusion=low.get('gabbia', 0.022), max_ray_distance=low.get('gabbia', 0.022) * 2.7, normal_space='TANGENT', margin=0); check(low, im, kind)
    if ZONES: zones(atlas, jobs, everything)
    px = {k: np.empty(SIZE * SIZE * 4, np.float32) for k in img}; [img[k].pixels.foreach_get(px[k]) for k in img]; P = {k: spread(v) for k, v in px.items()}; P['nor'][P['nor'][:, 3] == 0, :3] = (0.5, 0.5, 1)
    ao = np.clip(P['ao'][:, :1], 0, 1); c = np.clip(P['col'][:, :3] * (0.3 + 0.7 * ao), 0, 1); srgb = np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
    for name, data, small in (('colore', srgb, 1), ('materia', P['orm'][:, :3], 1 if FINE else 2), ('rilievo', P['nor'][:, :3], 1)):
        n = SIZE // small; data = np.clip(data, 0, 1).reshape(n, small, n, small, 3).mean((1, 3)).reshape(-1, 3)
        im = bpy.data.images.new(name + atlas, n, n); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.concatenate([data, np.ones((len(data), 1), np.float32)], 1).astype(np.float32).ravel()); S.render.image_settings.file_format = 'WEBP'; S.render.image_settings.color_mode = 'RGB'; S.render.image_settings.quality = QUALITY.get(name, 88); S.view_settings.view_transform = 'Raw'; im.save_render(os.path.join(OUT, f'{atlas}-{name}.webp'), scene=S)
    say(atlas, 'texture salvate')

# ------------------------------------------------------------------ consegna al gioco
def pack(name, names):
    o = merge(name, [bpy.data.objects[n] for n in names if n in bpy.data.objects], 0); o.data.materials.clear(); [o.data.color_attributes.remove(a) for a in list(o.data.color_attributes)]; [o.data.attributes.remove(o.data.attributes[k]) for k in ('flusso', 'acceso') if k in o.data.attributes]; return o
def deliver(file, final):
    """Scrive i pezzi in un .json: l'aggiornamento automatico delle app installate non accetta i .glb (electron/aggiorna.js).
    Poi `node scripts/stringi.mjs` li porta nel formato stretto del gioco.
    Ogni pezzo porta in coda anche la sua versione da lontano: `l` è l'indice da cui comincia."""
    mode('nor'); keep = set(o.name for o in final)
    for o in list(S.objects):
        if o.name not in keep: bpy.data.objects.remove(o)
    both_ = []
    for o in final: k = o.get('scala', 1); o.data.transform(Matrix.Scale(k, 4)); o['gabbia'] = 0; q = light(o, o.name + '~', int(o.get('quota', FAR) * len(o.data.polygons) * 2)); both_ += [o, q]
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in both_]; glb = os.path.join(TMP, file + '.glb')
    bpy.ops.export_scene.gltf(filepath=glb, use_selection=True, export_materials='NONE', export_normals=True, export_texcoords=True, export_attributes=False, export_animations=False, export_yup=True)
    raw = open(glb, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; doc, blob, got, parts = json.loads(raw[20:20 + n]), raw[28 + n:], {}, {}
    def read(i): a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]; t = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(blob, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
    for node in doc['nodes']: m = doc['meshes'][node['mesh']]['primitives'][0]; got[node['name']] = [read(m['attributes'][k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')] + [read(m['indices']).astype(np.int64)]
    b64 = lambda a, t: base64.b64encode(a.astype(t).tobytes()).decode()
    for o in final:
        A, B = got[o.name], got[o.name + '~']; p, nn, uv = (np.concatenate([A[k], B[k]]) for k in range(3)); ix = np.concatenate([A[3], B[3] + len(A[0])]); size = float(np.abs(p).max()); assert len(p) < 65536, (o.name, len(p))
        parts[o.name] = dict(size=size, l=len(A[3]), p=b64(np.round(p / size * 32767), '<i2'), n=b64(np.round(nn * 127), 'i1'), u=b64(np.round(np.clip(uv, 0, 1) * 65535), '<u2'), i=b64(ix, '<u2')); say(file, o.name, len(A[3]) // 3, '->', len(B[3]) // 3, 'triangoli')
    json.dump(parts, open(os.path.join(OUT, file + '.json'), 'w'), separators=(',', ':'))

# ------------------------------------------------------------------ cose che si ripetono nei mondi: si scolpiscono grandi circa 1 e prendono la misura vera alla consegna
blend = lambda a, b, t: a + (b - a) * np.asarray(t)[:, None]
fill = lambda q, h: np.repeat(lin(h)[None], len(q[0]), 0)
side = lambda p: [np.abs(p[0]), p[1], p[2]]
near = lambda d, a=0.03, b=0.0: step(a, b, d)
# Le parti con «paint» prendono la tinta del singolo oggetto dentro il gioco; il resto tiene la sua.
LEAF = mat('foglia', rough=0.82, paint=1.0, attr=True, grain=0.5, grain_scale=38); BARK = mat('corteccia', '#7a4f33', 0.95, grain=1.0, grain_scale=22, wear=0.4); STONE = mat('sasso', rough=0.9, attr=True, grain=0.8, grain_scale=14, wear=0.3); FLUFF = mat('nuvola', rough=1.0, attr=True)
CLOTH = mat('maglia', '#ffffff', 0.85, paint=1.0, grain=0.4, grain_scale=40); PLUSH = mat('peluche', rough=0.9, attr=True, grain=0.35, grain_scale=36); TYRE = mat('pneumatico', rough=0.72, paint=1.0, attr=True, grain=0.3, grain_scale=30); HOLE = mat('buio', '#17181c', 0.9)
QUALITY = {}  # qualità delle immagini, se diversa da 88
KEEP = []; FINE = False  # FINE: la maschera della tinta ha bordi netti e va salvata a piena misura
def clay(name, f, lo, hi, vox, m, tris, color, atlas, cage=0.045, close=()): h = sculpt(name + '_alto', f, lo, hi, vox, color); give(h, m); l = light(h, name, tris); l['gabbia'] = cage; return job(l, h, atlas, close)
def thing(name, names, k, quota=0.22): KEEP.append((name, names, k, quota))
def finish(atlas, fine=False):
    global FINE; FINE = fine; triangles(); stamp(atlas); final = []
    for name, names, k, quota in KEEP: o = pack(name, names); o['scala'] = k; o['quota'] = quota; final.append(o)
    deliver(atlas, final); KEEP.clear()

def balls(p, list_, k): 
    d = None
    for x, y, z, r in list_: h = ell(p, (x, y, z), (r, r * 0.92, r)); d = h if d is None else join(d, h, k)
    return d
leafy = lambda p, d, a=0.075, s=9.0, seed=3: d + a * (cells(p, s, seed) - 0.62) + a * 0.35 * (cells(p, s * 2.3, seed + 1) - 0.6)
def green(y0, y1, seed=3, s=9.0):
    def f(q): t = np.clip((q[1] - y0) / (y1 - y0), 0, 1); c = blend(fill(q, '#7e9a68'), lin('#ffffff'), t * 0.75 + 0.1); k = cells(q, s, seed); c = blend(c, c * 0.62, step(0.45, 0.85, k)); return blend(c, lin('#fffbd2'), step(0.4, 0.1, k) * t * 0.6)
    return f

# Creta con tutto nei vertici: colore, tinta del singolo oggetto, luce propria. `base` prepara le cinque colonne, `lay` ci passa sopra una mano di colore dove `t` vale 1.
CRETA = mat('creta', rough=0.85, attr=True, grain=0.4, grain_scale=34, spots=True); LUCIDA = mat('lucida', rough=0.26, attr=True, spots=True); ROCCIA = mat('roccia', rough=0.92, attr=True, grain=0.9, grain_scale=16, wear=0.3, spots=True)
LAMPA = mat('lampa', '#ffe2a0', 0.0); OCCHIO = mat('occhio', '#ffffff', 0.15); PUPILLO = mat('pupillo', '#0b0b0d', 0.08); LEGNO = mat('legno', '#8a5a34', 0.85, grain=0.9, grain_scale=26, wear=0.6); TELO = mat('telo', '#ffffff', 0.8, paint=1.0, grain=0.25, grain_scale=50); BIANCO = mat('smalto', '#fff6e6', 0.45); SCURO = mat('scuro', '#23262f', 0.5, grain=0.3, wear=0.8)
five = lambda h, a=0, g=0: np.array([*lin(h), a, g], np.float32)
base = lambda q, h, a=0, g=0: np.repeat(five(h, a, g)[None], len(q[0]), 0)
lay = lambda c, t, h, a=0, g=0: c + (five(h, a, g) - c) * np.asarray(t)[:, None]
def shade(c, k): c = c.copy(); c[:, :3] *= np.asarray(k)[:, None]; return c
def turn(p, c, axis, ang):
    """Coordinate di un pezzo girato attorno a `c`: dentro la funzione lo si disegna dritto, centrato in zero."""
    q = [p[i] - c[i] for i in range(3)]; i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[axis]; s, k = math.sin(ang), math.cos(ang); a, b = q[i] * k + q[j] * s, q[j] * k - q[i] * s; q[i], q[j] = a, b; return q
def wave(x, z, s, seed=1):
    """Rumore morbido sul piano, fra 0 e 1."""
    T = np.random.default_rng(seed).random((64, 64)).astype(np.float32); x, z = np.asarray(x) * s + 31.7, np.asarray(z) * s + 17.3; i, j = np.floor(x).astype(int), np.floor(z).astype(int); u, v = x - i, z - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); g = lambda a, b: T[a & 63, b & 63]
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v
ridge = lambda x, z, s, seed=1: 1 - np.abs(2 * wave(x, z, s, seed) - 1)
def strata(q, cols, k, seed=5, soft=0.7):
    v = q[1] * k + 1.3 * (cells(q, 1.6, seed) - 0.5); i = np.floor(v).astype(int); f = step(soft, 1, v - i)[:, None]; P = np.stack([five(h) for h in cols]); n = len(cols); return P[i % n] * (1 - f) + P[(i + 1) % n] * f
def shape(name, verts, faces, m, colors=None):
    """Superficie a mano: punti nelle coordinate del gioco, colore per punto."""
    me = bpy.data.meshes.new(name); me.from_pydata([G(*v) for v in verts], [], faces); me.update(); o = bpy.data.objects.new(name, me); S.collection.objects.link(o); (colors is not None) and dye(me, colors); return give(o, m)
def frond(m, at, yaw, long, rise, drop, wide, n=12, inner='#2f7a3a', outer='#ffffff', a=1, lean=0.35):
    """Foglia di palma o di felce: una nervatura ad arco con le foglioline ai lati."""
    c, s = math.cos(yaw), math.sin(yaw); put = lambda f, w, h: (at[0] + s * f + c * w, at[1] + h, at[2] + c * f - s * w); mid = lambda t: (long * t * (1 - 0.12 * t), rise * t - drop * t * t); v, f, k = [], [], []
    for i in range(n + 1): t = i / n; q, h = mid(t); v.append(put(q, 0, h)); k.append(five(inner, a))
    for e in (1, -1):
        for i in range(n):
            t = (i + 0.5) / n; w = wide * (0.35 + 1.5 * t) * (1 - t) ** 0.55 if t < 0.97 else 0.05; q, h = mid(min(1.05, t + lean * w / long)); v.append(put(q, e * w, h - 0.42 * w - 0.05 * long * t)); k.append(five(outer, a)); f.append((i, i + 1, len(v) - 1) if e > 0 else (i + 1, i, len(v) - 1))
    return shape('fronda', v, f, m, k)
def eyes(name, atlas, x, y, z, r, yaw=0.3, look=(0, 0), k=1.15):
    E = []
    for s in (1, -1): E += [orb(OCCHIO, (x * s, y, z), (r, r * k, r * 0.62), (0, yaw * s, 0), 14, 9), orb(PUPILLO, (x * s + (math.sin(yaw) * r * 0.42 - r * 0.12) * s + look[0] * r, y - r * 0.05 + look[1] * r, z + r * 0.36), (r * 0.52, r * 0.64, r * 0.36), (0, yaw * s, 0), 12, 8), orb(LAMPA, (x * s + r * 0.12, y + r * 0.27, z + r * 0.68), (r * 0.15,) * 3, (0, 0, 0), 6, 4)]
    return job(merge(name, E), None, atlas)
made = lambda name, parts, atlas, close=(), sharp=40: job(merge(name, parts, sharp), None, atlas, close)
