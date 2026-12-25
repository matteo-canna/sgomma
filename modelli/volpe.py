# Volpe e kart, modellati per intero da qui.
#   Blender -b -P modelli/volpe.py -- [lato texture] [cartella dove lasciare anche il .glb]
# Misure del gioco: x destra, y alto, z avanti. In Blender diventano (x, -z, y).
import base64, bpy, bmesh, json, math, os, struct, sys, tempfile, time
import numpy as np
import openvdb as vdb
from mathutils import Vector, Euler, Matrix

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SIZE = int(ARG[0]) if ARG else 1024
GLB = os.path.join(ARG[1] if len(ARG) > 1 else tempfile.mkdtemp(), 'volpe.glb')
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'src', 'game', 'ricca', 'modelli'); os.makedirs(OUT, exist_ok=True)
T0 = time.time(); say = lambda *a: print(f'[{time.time() - T0:5.0f}s]', *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.cycles.device = 'CPU'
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

def sculpt(name, f, lo, hi, vox, color=None, flow=None):
    n = [int((hi[i] - lo[i]) / vox) + 1 for i in range(3)]; p = np.meshgrid(*[np.linspace(lo[i], lo[i] + (n[i] - 1) * vox, n[i], dtype=np.float32) for i in range(3)], indexing='ij')
    d = f(p).astype(np.float32); band = vox * 4; g = vdb.FloatGrid(band); g.copyFromArray(np.clip(d, -band, band)); pts, quads = g.convertToQuads(0.0); pts = np.asarray(pts) * vox + np.array(lo)
    m = bpy.data.meshes.new(name); m.from_pydata([G(*v) for v in pts.tolist()], [], quads.tolist()); m.update()
    b = bmesh.new(); b.from_mesh(m); bmesh.ops.recalc_face_normals(b, faces=b.faces); parts = []
    b.to_mesh(m); b.free(); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); o = bpy.data.objects.new(name, m); S.collection.objects.link(o)
    co = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3); q = (co[:, 0], co[:, 2], -co[:, 1])
    if color is not None: a = m.color_attributes.new('tinta', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([color(q), np.ones((len(co), 1), np.float32)], 1).astype(np.float32).ravel())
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
def mat(name, color='#ffffff', rough=0.5, metal=0.0, paint=0.0, attr=False, fur=0.0, grain=0.0, grain_scale=60, wear=0.0):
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
    orm = N.new('ShaderNodeRGB'); orm.outputs[0].default_value = (paint, rough, metal, 1); ta = N.new('ShaderNodeTexImage')
    L.new(bs.outputs[0], out.inputs[0]); MATS[name] = dict(m=m, out=out.inputs[0], bs=bs.outputs[0], em=em, col=col, orm=orm.outputs[0], tex=ta); return m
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
def light(high, name, tris):
    o = high.copy(); o.data = high.data.copy(); o.name = name; S.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / (len(o.data.polygons) * 2); bpy.ops.object.modifier_apply(modifier='d'); return o

JOBS = []  # (oggetto leggero, scolpito o None, atlante)
def job(low, high, atlas): JOBS.append((low, high, atlas)); return low

# ================================================================== VOLPE
ORANGE, DEEP, SNOW, DARK = lin('#f47a1c'), lin('#cf4d0c'), lin('#fff1de'), lin('#2c1812')
blend = lambda a, b, t: a + (b - a) * t[:, None]

def skull(p):
    ax = [np.abs(p[0]), p[1], p[2]]; d = ell(p, (0, 0.05, -0.04), (0.55, 0.5, 0.52)); d = join(d, ell(ax, (0.33, -0.15, 0.1), (0.27, 0.24, 0.27)), 0.16); return join(d, horn(p, (0, -0.12, 0.36), (0, -0.13, 0.83), 0.255, 0.1), 0.17)
def head(p):
    ax = [np.abs(p[0]), p[1], p[2]]; d = skull(p); d = join(d, ell(p, (0, -0.285, 0.44), (0.15, 0.085, 0.27)), 0.035); d = join(d, ell(ax, (0.2, 0.27, 0.36), (0.16, 0.055, 0.1)), 0.09)
    for a, b, r in (((0.46, -0.12, 0.02), (0.74, -0.2, -0.16), 0.13), ((0.44, -0.24, 0.02), (0.68, -0.38, -0.12), 0.12), ((0.36, -0.33, 0), (0.52, -0.52, -0.1), 0.11)): d = join(d, horn(ax, a, b, r, 0.012), 0.07)
    for x, y, z, X, Y, Z in ((0, 0.5, 0.08, 0.02, 0.72, -0.1), (0.1, 0.5, 0.05, 0.17, 0.66, -0.12), (-0.09, 0.5, 0.04, -0.13, 0.68, -0.14), (0, -0.2, -0.45, 0, -0.44, -0.66), (0.2, -0.22, -0.42, 0.26, -0.46, -0.58), (-0.2, -0.22, -0.42, -0.26, -0.46, -0.58)): d = join(d, horn(p, (x, y, z), (X, Y, Z), 0.09, 0.012), 0.07)
    f = (1, 1, 1.9); ear = horn(ax, (0.33, 0.38, -0.05), (0.5, 1.02, -0.12), 0.255, 0.028, f); ear = cut(ear, horn(ax, (0.345, 0.45, 0.115), (0.488, 0.9, 0.0), 0.165, 0.02, f), 0.03); d = join(d, ear, 0.07)
    return cut(d, ell(ax, (0.215, 0.115, 0.56), (0.15, 0.17, 0.12)), 0.05)
def head_color(q):
    x, y, z = q; a = np.abs(x); c = blend(np.repeat(ORANGE[None], len(x), 0), DEEP, step(0.05, 0.6, -z) * 0.45)
    low = step(0.05, -0.05, y + np.maximum(0, z - 0.25) * 0.16 - a * 0.22 + 0.02 * np.sin(x * 40)); c = blend(c, SNOW, low * step(-0.12, 0.08, z + 0.03 * np.sin(y * 45)))
    ear = step(0.62, 0.7, y - 0.05 * np.sin(x * 60)); c = blend(c, DARK, ear * step(0.2, 0.3, a)); inner = step(0.42, 0.5, y) * step(0.03, 0.0, np.abs(a - (0.345 + (y - 0.45) * 0.32)) - 0.13 * (1.02 - y) / 0.6) * step(-0.075, -0.045, z + (y - 0.45) * 0.2); c = blend(c, lin('#f6cdb4'), inner * step(0.94, 0.88, y))
    c = blend(c, lin('#7a2c08'), step(0.05, 0.025, np.hypot((a - 0.225) * 0.32, y - 0.335 - 0.25 * (a - 0.2))) * step(0.3, 0.4, z) * step(0.13, 0.11, np.abs(a - 0.22)))
    return blend(c, lin('#3a1a10'), step(0.016, 0.006, np.abs(y + 0.262 - 1.5 * a * a)) * step(0.42, 0.5, z) * step(0.2, 0.17, a))
hh = sculpt('testa_alta', head, (-0.85, -0.62, -0.78), (0.85, 1.12, 1.0), 0.0095, head_color, around((0, 0.8, 0.6), 2.4, 7)); give(hh, FUR); hl = job(light(hh, 'pelo_testa', 6400), hh, 'volpe')
strap = lambda p: both(np.maximum(skull(p) - 0.03, -(skull(p) + 0.03)), np.abs(p[1] - 0.2 - 0.56 * p[2]) - 0.055, 0.012)
sh = sculpt('cinghia_alta', strap, (-0.68, -0.15, -0.68), (0.68, 0.6, 0.6), 0.0095); give(sh, LEATHER); sl = job(light(sh, 'cinghia', 900), sh, 'volpe')
face = [orb(BLACK, (0, -0.075, 0.93), (0.088, 0.066, 0.062))]
for s in (1, -1):
    t = (0.05, 0.3 * s, 0); u = Vector((math.sin(t[1]), 0.06, math.cos(t[1]))); at = lambda k, x=0, y=0: (0.215 * s + u.x * k + x, 0.115 + y, 0.42 + u.z * k)
    face += [orb(WHITE, at(0), (0.14, 0.168, 0.12), t, 20, 14), orb(IRIS, at(0.078), (0.084, 0.108, 0.05), t), orb(PUPIL, at(0.108), (0.05, 0.072, 0.028), t, 14, 10), orb(SPARK, at(0.128, 0.026, 0.046), (0.022, 0.025, 0.012), t, 8, 6)]
    r = (-0.72, 0.26 * s, 0); g = (0.155 * s, 0.45, 0.37); face += [ring(GOLD, g, 0.135, 0.034, (r[0] + math.pi / 2, 0, -0.26 * s), 22, 8), orb(GLASS, g, (0.128, 0.128, 0.05), r, 18, 8), tube(IRON, (0.315 * s, 0.41, 0.3), 0.034, 0.1, (0, 0, 1.1 * s), 8, 0.006)]
for s in (1, -1): # palpebre: calotte appena più grandi dell'occhio, inclinate verso il muso
    o = orb(LID, (0, 0, 0), (1, 1, 1), n=22, k=16); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=G(0, 0.6, 0), plane_no=Vector(G(-0.42 * s, 1, 0.1)), clear_inner=True); b.to_mesh(o.data); b.free()
    face.append(place(o, (0.215 * s + 0.006 * s, 0.118, 0.422), (0.05, 0.3 * s, 0), (0.151, 0.181, 0.134)))
face.append(box(LEATHER, (0, 0.465, 0.41), (0.09, 0.05, 0.04), 0.012)); fl = job(merge('occhi', face), None, 'volpe')

def body(p):
    ax = [np.abs(p[0]), p[1], p[2]]; d = horn(p, (0, 0.68, -0.42), (0, 1.2, -0.33), 0.375, 0.29); d = join(d, ell(p, (0, 0.98, -0.2), (0.27, 0.33, 0.24)), 0.12); d = join(d, horn(ax, (0.27, 1.24, -0.32), (0.53, 1.0, -0.02), 0.145, 0.115), 0.09); d = join(d, horn(ax, (0.53, 1.0, -0.02), (0.31, 1.06, 0.34), 0.115, 0.1), 0.06)
    d = join(d, horn(ax, (0.21, 0.6, -0.2), (0.27, 0.68, 0.62), 0.16, 0.12), 0.08)
    for X, Y, x in ((0.1, 0.92, 0), (-0.12, 0.9, 0.02), (0, 0.78, 0)): d = join(d, horn(p, (X, Y + 0.2, -0.62), (X, Y - 0.02, -0.82), 0.09, 0.012), 0.08)
    return d
def body_color(q):
    x, y, z = q; a = np.abs(x); c = blend(np.repeat(ORANGE[None], len(x), 0), DEEP, step(0.9, 0.5, y) * 0.5); c = blend(c, SNOW, step(0.23, 0.17, a + 0.02 * np.sin(y * 40)) * step(-0.16, -0.08, z) * step(0.7, 0.78, y)); return blend(c, DARK, step(0.1, 0.18, z + 0.03 * np.sin(x * 60 + y * 30)) * step(0.8, 0.86, y))
bh = sculpt('corpo_alto', body, (-0.75, 0.2, -0.95), (0.75, 1.62, 0.82), 0.011, body_color, around((0, 1, 0.05), 2.2, 6, (0, 0, -0.35))); give(bh, FUR); bl = job(light(bh, 'pelo_corpo', 3000), bh, 'volpe')
def hands(p):
    ax = [np.abs(p[0]), p[1], p[2]]; d = ell(ax, (0.285, 1.08, 0.43), (0.105, 0.1, 0.115))
    for i in range(3): d = join(d, horn(ax, (0.30, 1.13 - i * 0.055, 0.47), (0.225, 1.12 - i * 0.055, 0.545), 0.047, 0.04), 0.018)
    d = join(d, horn(ax, (0.26, 1.13, 0.4), (0.19, 1.17, 0.45), 0.045, 0.036), 0.03); return join(d, np.maximum(horn(ax, (0.345, 1.055, 0.3), (0.325, 1.06, 0.37), 0.135, 0.13), -1), 0.03)
gh = sculpt('guanti_alti', hands, (-0.52, 0.86, 0.12), (0.52, 1.3, 0.64), 0.0085); give(gh, LEATHER); gl = job(light(gh, 'guanti', 1300), gh, 'volpe')

def curl(t): return np.array([0.07 * math.sin(t * 5), 0.12 * t + 0.72 * t ** 1.7, -1.32 * t + 0.12 * t ** 3])
def fat(t): return 0.105 + 0.215 * math.sin(min(1, t * 1.06) ** 1.25 * math.pi) ** 0.9 * (1 if t < 0.6 else 1.04)
def tail(p):
    d = None
    for i in range(9): a, b = i / 9 * 0.93, (i + 1) / 9 * 0.93; h = horn(p, curl(a), curl(b), fat(a), fat(b)); d = h if d is None else join(d, h, 0.05)
    d = join(d, horn(p, curl(0.9), curl(1.13), 0.12, 0.012), 0.08)
    for i in range(16):
        t = 0.38 + 0.58 * (i / 16); a = i * 2.4; o = np.array([math.cos(a), math.sin(a), 0]); r = fat(t); d = join(d, horn(p, curl(t) + o * r * 0.62, curl(min(1.1, t + 0.17)) + o * (fat(min(1, t + 0.17)) + 0.075), 0.1, 0.01), 0.06)
    return d
def tail_color(q):
    x, y, z = q; e = -z + 0.18 * y; c = blend(np.repeat(ORANGE[None], len(x), 0), DEEP, step(0.45, 0.0, e) * 0.6); return blend(c, SNOW, step(0.97, 1.05, e + 0.035 * np.sin(x * 50) + 0.035 * np.sin(y * 43)))
th = sculpt('coda_alta', tail, (-0.55, -0.35, -1.75), (0.55, 1.35, 0.2), 0.0105, tail_color, lambda q: tuple(v for v in ((q[0] - 0) / (np.hypot(q[0], q[1] - 0.12 * -q[2] - 0.5 * q[2] ** 2) + 0.02) * 6, (q[1] - 0.12 * -q[2] - 0.5 * q[2] ** 2) / (np.hypot(q[0], q[1] - 0.12 * -q[2] - 0.5 * q[2] ** 2) + 0.02) * 6, (-q[2] + q[1] * 0.5) * 2.4))); give(th, FUR); tl = job(light(th, 'coda', 2600), th, 'volpe')

def wrap(p):
    a = np.arctan2(p[0], p[2] + 0.31); r = np.hypot(p[0], p[2] + 0.31); y = p[1] - 1.44 - 0.03 * np.cos(a); f = 0.012 * np.sin(a * 7 + y * 26) + 0.012 * np.sin(y * 60 + a * 2)
    d = np.sqrt((r - 0.29) ** 2 + (y * 0.72) ** 2) - 0.095 - f; return join(d, ell(p, (-0.14, 1.47, -0.63), (0.1, 0.09, 0.075)), 0.03)
wh = sculpt('collo_alto', wrap, (-0.48, 1.22, -0.8), (0.48, 1.66, 0.18), 0.0085); give(wh, WOOL); wl = job(light(wh, 'collo', 1100), wh, 'volpe')
def strip(p): x = p[0] - 0.035 * np.sin(p[1] * 9); z = p[2] - 0.035 * np.sin(p[1] * 7.5) - 0.012 * np.sin(p[0] * 32); w = 0.075 + 0.045 * np.clip(-p[1] / 0.8, 0, 1); return slab([x, p[1], z], (0, -0.42, 0), (0, 0, 0), 0) * 0 + np.maximum(np.maximum(np.abs(x) - w, np.abs(p[1] + 0.42) - 0.42), np.abs(z) - 0.017) if 0 else both(both(np.abs(x) - w, np.abs(p[1] + 0.42) - 0.42, 0.02), np.abs(z) - 0.02, 0.016)
def fringe(p):
    d = strip(p)
    for i in range(6): x = -0.095 + i * 0.038; d = join(d, horn(p, (x + 0.03, -0.82, -0.005), (x * 1.15 + 0.045, -0.93, 0.01), 0.016, 0.009), 0.01)
    return d
xh = sculpt('sciarpa_alta', fringe, (-0.22, -0.97, -0.12), (0.22, 0.03, 0.12), 0.0065); give(xh, WOOL); xl = job(light(xh, 'sciarpa', 760), xh, 'volpe')

# ================================================================== KART
def shell(p):
    ax = [np.abs(p[0]), p[1], p[2]]; d = ell(p, (0, 0.5, 1.12), (0.6, 0.36, 1.2)); d = join(d, slab(p, (0, 0.46, 0.35), (0.62, 0.2, 0.95), 0.16), 0.2); d = join(d, horn(ax, (0.76, 0.5, 0.52), (0.8, 0.52, -0.5), 0.2, 0.25), 0.1); d = join(d, horn(ax, (0.62, 0.62, 0.3), (0.55, 0.85, -0.72), 0.12, 0.16), 0.16)
    d = cut(d, slab(p, (0, 1.0, -0.16), (0.47, 0.62, 0.76), 0.2), 0.07); d = cut(d, slab(p, (0, 0.5, -1.35), (0.9, 0.7, 0.45), 0.1), 0.04); d = np.maximum(d, 0.24 - p[1])
    d = cut(d, slab([ax[0], p[1], p[2]], (0.79, 0.52, 0.76), (0.13, 0.085, 0.12), 0.05), 0.02)                                                       # prese d'aria
    d = join(d, ell(ax, (0.36, 0.56, 1.86), (0.15, 0.14, 0.2)), 0.05); d = cut(d, ell(ax, (0.37, 0.57, 2.06), (0.105, 0.095, 0.1)), 0.015)           # fari
    seam = np.abs(np.abs(p[2] - 1.0) - 0.36); d = d + 0.012 * np.exp(-(seam / 0.012) ** 2) * (p[1] > 0.5); d = d + 0.011 * np.exp(-((ax[0] - 0.56) / 0.012) ** 2) * (np.abs(p[2] + 0.02) < 0.5) * (p[1] > 0.6)
    q = np.hypot(p[1] - 0.47, p[2] + 1.1); arc = np.maximum(np.abs(q - 0.585) - 0.028, np.abs(ax[0] - 1.06) - 0.285); lip = np.hypot(q - 0.6, np.maximum(np.abs(np.abs(ax[0] - 1.06) - 0.285), 0)) - 0.034; f = both(np.minimum(arc, lip), -(p[1] - 0.47) * 0.86 - (p[2] + 1.1) * 0.35 + 0.1, 0.03); d = np.minimum(d, f)
    q = np.hypot(p[1] - 0.43, p[2] - 1.2); f = both(np.maximum(np.abs(q - 0.52) - 0.024, np.abs(ax[0] - 1.0) - 0.2), -(p[1] - 0.43) + 0.2 + 0.3 * np.abs(p[2] - 1.2), 0.025); d = np.minimum(d, f)
    return d
def shell_color(q):
    x, y, z = q; a = np.abs(x); c = np.ones((len(x), 3), np.float32); return c
sh2 = sculpt('scocca_alta', shell, (-1.42, 0.16, -1.85), (1.42, 1.12, 2.4), 0.0145, shell_color); give(sh2, PAINT); shl = job(light(sh2, 'scocca', 7200), sh2, 'kart')
def band(p): return both(np.maximum(shell(p) - 0.007, -(shell(p) + 0.03)), both(np.abs(np.abs(p[0]) - 0.13) - 0.06, 0.9 - p[2], 0.004), 0.004)
bd = sculpt('strisce_alte', band, (-0.25, 0.45, 0.8), (0.25, 0.95, 2.4), 0.0105); give(bd, CREAM); bdl = job(light(bd, 'strisce', 700), bd, 'kart')

R = [box(IRON, (0, 0.27, 0.1), (1.5, 0.1, 3.3), 0.04), pipe(CHROME, [(-0.98, 0.36, 1.86), (-0.72, 0.36, 2.24), (0, 0.36, 2.42), (0.72, 0.36, 2.24), (0.98, 0.36, 1.86)], 0.062, 6), box(IRON, (0, 0.6, 0.5), (0.7, 0.3, 0.12), 0.05)]
for s in (1, -1):
    R += [tube(IRON, (0.72 * s, 0.43, 1.2), 0.045, 0.7, (0, 0, math.pi / 2), 10), pipe(STEEL, [(0.45 * s, 0.6, 1.2), (0.86 * s, 0.46, 1.2)], 0.03, 2, 2), pipe(STEEL, [(0.3 * s, 0.33, 1.7), (0.36 * s, 0.35, 2.34)], 0.036, 2, 2), pipe(STEEL, [(0.6 * s, 0.6, 1.0), (0.86 * s, 0.93, 1.2)], 0.026, 2, 2), ring(CHROME, (0.37 * s, 0.57, 2.03), 0.108, 0.02, (math.pi / 2, 0, 0), 18, 6), pipe(STEEL, [(0.98 * s, 0.32, 0.7), (1.07 * s, 0.34, 0.5), (1.07 * s, 0.34, -0.35), (0.98 * s, 0.32, -0.55)], 0.045, 4, 2)]
chassis = job(merge('telaio', R), None, 'kart')
E = [box(SEAT, (0, 0.55, -0.35), (0.86, 0.16, 0.8), 0.07), box(SEAT, (0, 0.98, -0.8), (0.94, 0.86, 0.17), 0.08, (-0.14, 0, 0), 3)]
E += [box(SEAT, (0.16 * k, 0.99, -0.7), (0.13, 0.7, 0.07), 0.03, (-0.14, 0, 0)) for k in (-2, -1, 0, 1, 2)]
E += [pipe(CHROME, [(-0.5, 0.5, -0.92), (-0.52, 1.2, -1.0), (-0.42, 1.52, -1.05), (0, 1.56, -1.06), (0.42, 1.52, -1.05), (0.52, 1.2, -1.0), (0.5, 0.5, -0.92)], 0.042, 5), box(IRON, (0, 0.55, -1.38), (0.86, 0.36, 0.78), 0.07, seg=3), box(STEEL, (0, 0.75, -1.38), (0.5, 0.14, 0.66), 0.04), tube(IRON, (0, 0.47, -1.1), 0.055, 1.7, (0, 0, math.pi / 2), 10)]
for s in (1, -1):
    for z in (-1.2, -1.56):
        a = 0.62 * s; ux, uy = math.sin(a), math.cos(a); at = lambda k: (0.13 * s + ux * k, 0.78 + uy * k, z)
        E.append(tube(IRON, at(0.17), 0.1, 0.36, (0, 0, -a), 12, 0)); E += [tube(STEEL, at(0.07 + 0.052 * i), 0.148, 0.022, (0, 0, -a), 14, 0) for i in range(5)]; E += [tube(CHROME, at(0.375), 0.13, 0.1, (0, 0, -a), 14, 0.03), orb(GOLD, at(0.44), (0.034, 0.034, 0.034), n=8, k=6)]
        E.append(pipe(CHROME, [(0.3 * s, 0.84, z), (0.45 * s, 0.8, z - 0.02), (0.55 * s, 0.7, z - 0.1), (0.52 * s, 0.82, -1.78)], 0.042, 4, 2))
    E += [tube(CHROME, (0.5 * s, 0.9, -1.88), 0.135, 0.42, (math.pi / 2 + 0.2, 0, 0), 20, 0.03), ring(CHROME, (0.5 * s, 0.94, -2.085), 0.118, 0.028, (math.pi / 2 + 0.2, 0, 0), 20, 8), ring(IRON, (0.5 * s, 0.88, -1.75), 0.137, 0.014, (math.pi / 2 + 0.2, 0, 0), 18, 6), tube(BLACK, (0.5 * s, 0.945, -2.092), 0.1, 0.02, (math.pi / 2 + 0.2, 0, 0), 16, 0), tube(STEEL, (0.72 * s, 0.62, -1.42), 0.036, 0.42, (0.5, 0, 0.35 * s), 8, 0)]
    E += [ring(GOLD, (0.72 * s + 0.05 * s * k, 0.62 + 0.055 * k, -1.42 + 0.03 * k), 0.066, 0.015, (0.5, 0, 0.35 * s), 12, 5) for k in (-2, -1, 0, 1, 2)]; E.append(box(IRON, (0.78 * s, 0.58, -1.92), (0.36, 0.17, 0.08), 0.03))
E += [tube(CHROME, (0, 0.95, -1.38), 0.085, 0.28, n=14, bevel=0.01), tube(GOLD, (0, 1.12, -1.38), 0.17, 0.1, n=18, bevel=0.03), tube(CHROME, (0, 1.185, -1.38), 0.12, 0.035, n=16, bevel=0.012), pipe(CHROME, [(-0.95, 0.42, -1.72), (-0.8, 0.36, -2.0), (0, 0.34, -2.1), (0.8, 0.36, -2.0), (0.95, 0.42, -1.72)], 0.07, 6), box(IRON, (0, 0.68, -1.86), (0.56, 0.5, 0.05), 0.03), box(CREAM, (0, 0.68, -1.885), (0.5, 0.44, 0.04), 0.03)]
E += [orb(GOLD, (0.215 * i, 0.68 + 0.185 * j, -1.905), (0.018, 0.018, 0.012), n=8, k=5) for i in (-1, 1) for j in (-1, 1)]
rear = job(merge('motore', E), None, 'kart')
wheelS = [ring(LEATHER, (0, 0, 0), 0.27, 0.042, (math.pi / 2, 0, 0), 24, 8), tube(IRON, (0, 0, -0.01), 0.075, 0.05, (math.pi / 2, 0, 0), 14, 0.012), tube(GOLD, (0, 0, -0.04), 0.045, 0.03, (math.pi / 2, 0, 0), 12, 0.01)] + [box(CHROME, (0.14 * math.cos(a), 0.14 * math.sin(a), 0), (0.24, 0.05, 0.022), 0.008, (0, 0, a)) for a in (0, math.pi, -math.pi / 2)]
steer = job(merge('volante', wheelS), None, 'kart')

prof = [(0.27, -0.175), (0.31, -0.215), (0.375, -0.225), (0.418, -0.195), (0.436, -0.13), (0.44, 0), (0.436, 0.13), (0.418, 0.195), (0.375, 0.225), (0.31, 0.215), (0.27, 0.175)]
tyre = job(lathe(RUBBER, prof, 30), None, 'kart'); tyre.name = 'copertone'
hi = [lathe(RUBBER, [(r - 0.012 if r > 0.4 else r, x) for r, x in prof], 90)]
for i in range(26):
    a = i / 26 * 2 * math.pi
    for s in (1, -1): hi += [box(RUBBER, (0.062 * s, math.cos(a + 0.06 * s) * 0.434, math.sin(a + 0.06 * s) * 0.434), (0.108, 0.026, 0.066), 0.008, (a + 0.06 * s, 0.4 * s, 0)), box(RUBBER, (0.168 * s, math.cos(a + 0.18) * 0.421, math.sin(a + 0.18) * 0.421), (0.075, 0.03, 0.062), 0.008, (a + 0.18, 0, -0.32 * s))]
for s in (1, -1): hi.append(ring(RUBBER, (0.222 * s, 0, 0), 0.345, 0.009, (0, 0, math.pi / 2), 60, 6))
JOBS[-1] = (tyre, merge('copertone_alto', hi, 35), 'kart')
H = [lathe(CHROME, [(0.275, -0.18), (0.29, -0.2), (0.265, -0.205), (0.235, -0.15), (0.235, 0.15), (0.265, 0.205), (0.29, 0.2), (0.275, 0.18)], 26)]
for s in (1, -1):
    H += [tube(IRON, (0.1 * s, 0, 0), 0.24, 0.02, (0, 0, math.pi / 2), 20, 0), tube(GOLD, (0.185 * s, 0, 0), 0.062, 0.05, (0, 0, math.pi / 2), 12, 0.014)]
    for i in range(5): a = i / 5 * 2 * math.pi; H.append(box(PAINT, (0.15 * s, math.cos(a) * 0.15, math.sin(a) * 0.15), (0.04, 0.21, 0.075), 0.014, (a, 0, 0))); b = a + 0.63; H.append(orb(STEEL, (0.118 * s, math.cos(b) * 0.095, math.sin(b) * 0.095), (0.016, 0.016, 0.016), n=6, k=4))
rim = job(merge('cerchio', H), None, 'kart')
for o in (rim, shl): # i cerchi non hanno l'attributo tinta: bianco
    if 'tinta' not in o.data.color_attributes: a = o.data.color_attributes.new('tinta', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.ones(len(o.data.vertices) * 4, np.float32))
for o, _, _ in JOBS:
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.triangulate(b, faces=b.faces); b.to_mesh(o.data); b.free()
say('modelli pronti', sum(len(o.data.loop_triangles) or (o.data.calc_loop_triangles(), len(o.data.loop_triangles))[1] for o, _, _ in JOBS), 'triangoli')

# ================================================================== stampa delle texture
WITH = {'pelo_testa': ['cinghia', 'occhi'], 'cinghia': ['pelo_testa', 'occhi'], 'occhi': ['pelo_testa', 'cinghia'], 'pelo_corpo': ['collo', 'guanti', 'motore'], 'guanti': ['pelo_corpo'], 'collo': ['pelo_corpo'], 'scocca': ['telaio', 'motore', 'strisce'], 'strisce': ['scocca'], 'telaio': ['scocca', 'motore'], 'motore': ['scocca', 'telaio'], 'copertone': ['cerchio'], 'cerchio': ['copertone']}
everything = [o for j in JOBS for o in j[:2] if o]; only = lambda names: [setattr(o, 'hide_render', o.name not in names) for o in everything]
S.render.bake.use_selected_to_active = False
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
for atlas in ('volpe', 'kart'):
    jobs = sorted((j for j in JOBS if j[2] == atlas), key=lambda j: j[1] is not None); bpy.ops.object.select_all(action='DESELECT'); [j[0].select_set(True) for j in jobs]; bpy.context.view_layer.objects.active = jobs[0][0]
    for j in jobs: (j[0].data.uv_layers or j[0].data.uv_layers.new(name='UV')) and [j[0].data.uv_layers.remove(u) for u in list(j[0].data.uv_layers)[1:]]; j[0].data.uv_layers[0].name = 'UV'
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0.0, area_weight=0.2, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=0.003, rotate=True); bpy.ops.object.mode_set(mode='OBJECT'); say(atlas, 'disteso')
    img = {}
    for kind, call in (('col', 'EMIT'), ('orm', 'EMIT'), ('nor', 'NORMAL'), ('ao', 'AO')):
        im = img[kind] = bpy.data.images.new(f'{atlas}-{kind}', SIZE, SIZE, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (0, 0, 0, 0); mode(kind); S.cycles.samples = 48 if kind == 'ao' else 8
        for d in MATS.values(): d['tex'].image = im; d['m'].node_tree.nodes.active = d['tex']
        for low, high, _ in jobs:
            only([low.name, *([high.name] if high else []), *(WITH.get(low.name, []) if kind == 'ao' else [])]); bpy.ops.object.select_all(action='DESELECT'); low.select_set(True)
            if high: high.select_set(True)
            bpy.context.view_layer.objects.active = low; s2a = bool(high) and kind != 'ao'; low.hide_render = False; bpy.context.view_layer.update()
            if high and kind == 'ao': high.select_set(False); high.hide_render = True
            bpy.ops.object.bake(type=call, use_clear=False, use_selected_to_active=s2a, cage_extrusion=0.022 if low.name != 'sciarpa' else 0.012, max_ray_distance=0.06, normal_space='TANGENT', margin=0); check(low, im, kind)
        say(atlas, kind)
    px = {k: np.empty(SIZE * SIZE * 4, np.float32) for k in img}; [img[k].pixels.foreach_get(px[k]) for k in img]; P = {k: spread(v) for k, v in px.items()}; P['nor'][P['nor'][:, 3] == 0, :3] = (0.5, 0.5, 1)
    ao = np.clip(P['ao'][:, :1], 0, 1); c = np.clip(P['col'][:, :3] * (0.3 + 0.7 * ao), 0, 1); srgb = np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
    for name, data in (('colore', srgb), ('materia', P['orm'][:, :3]), ('rilievo', P['nor'][:, :3])):
        im = bpy.data.images.new(name + atlas, SIZE, SIZE); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.concatenate([np.clip(data, 0, 1), np.ones((len(data), 1), np.float32)], 1).astype(np.float32).ravel()); S.render.image_settings.file_format = 'WEBP'; S.render.image_settings.color_mode = 'RGB'; S.render.image_settings.quality = 90; S.view_settings.view_transform = 'Raw'; im.save_render(os.path.join(OUT, f'{atlas}-{name}.webp'), scene=S)
    say(atlas, 'texture salvate')

# ================================================================== consegna al gioco
mode('nor'); lows = {j[0].name: j[0] for j in JOBS}
def pack(name, names): o = merge(name, [lows[n] for n in names], 0); o.data.materials.clear(); [o.data.color_attributes.remove(a) for a in list(o.data.color_attributes)]; ('flusso' in o.data.attributes) and o.data.attributes.remove(o.data.attributes['flusso']); return o
for j in JOBS:
    if j[1]: bpy.data.objects.remove(j[1])
final = [pack('Testa', ['pelo_testa', 'cinghia', 'occhi']), pack('Corpo', ['pelo_corpo', 'guanti', 'collo']), pack('Coda', ['coda']), pack('Sciarpa', ['sciarpa']), pack('Scocca', ['scocca', 'strisce', 'telaio']), pack('Motore', ['motore']), pack('Volante', ['volante']), pack('Ruota', ['copertone', 'cerchio'])]
for o in final: o.data.calc_loop_triangles(); say(o.name, len(o.data.loop_triangles), 'triangoli')
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in final]
bpy.ops.export_scene.gltf(filepath=GLB, use_selection=True, export_materials='NONE', export_normals=True, export_texcoords=True, export_attributes=False, export_animations=False, export_yup=True)
# Il gioco riceve un .json: l'aggiornamento automatico delle app installate non accetta i .glb (electron/aggiorna.js).
raw = open(GLB, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]; doc, blob, parts = json.loads(raw[20:20 + n]), raw[28 + n:], {}
def read(i): a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]; t = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(blob, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
b64 = lambda a, t: base64.b64encode(a.astype(t).tobytes()).decode()
for node in doc['nodes']:
    m = doc['meshes'][node['mesh']]['primitives'][0]; p, nn, uv, ix = read(m['attributes']['POSITION']), read(m['attributes']['NORMAL']), read(m['attributes']['TEXCOORD_0']), read(m['indices']); size = float(np.abs(p).max())
    assert len(p) < 65536; parts[node['name']] = dict(size=size, p=b64(np.round(p / size * 32767), '<i2'), n=b64(np.round(nn * 127), 'i1'), u=b64(np.round(np.clip(uv, 0, 1) * 65535), '<u2'), i=b64(ix, '<u2'))
json.dump(parts, open(os.path.join(OUT, 'volpe.json'), 'w'), separators=(',', ':'))
say('finito')
