# Il kart di serie: un kart da corsa credibile, con vernice, carbonio, motore in vista e gomme scritte.
# La vernice prende il colore del personaggio dentro il gioco. Posti fissi, li usa anche src/game/ricca/kart.js: ruote, volante, scarichi, targa, fari.
# Non sta nel pacchetto delle app: dopo Blender e `node scripts/stringi.mjs` i quattro file classico* si spostano da src/game/ricca/modelli in una cartella e `node scripts/mondo.mjs classico <cartella>` ne fa il file da scaricare.
#   python modelli/classico.py -- lato=2048 fili=4        (con prova=cartella: solo le foto del modello pieno, senza stampare)
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from attrezzi import *
import attrezzi
attrezzi.QUALITY.update(colore=75, materia=60, rilievo=80)
PI = math.pi; X90 = (0, 0, PI / 2); Z90 = (PI / 2, 0, 0)

# ------------------------------------------------------------------ materiali
def nodes(m): t = m.node_tree; return t.nodes, t.links, MATS[m.name]
def math_(N, L, op, a, b=0.0, c=0.0):
    n = N.new('ShaderNodeMath'); n.operation = op
    for i, v in enumerate((a, b, c)): (L.new(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', v))
    return n.outputs[0]
def soft(N, L, v, a, b, x=0.0, y=1.0): r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; L.new(v, r.inputs[0]); [setattr(r.inputs[i + 1], 'default_value', k) for i, k in enumerate((a, b, x, y))]; return r.outputs[0]
def blend_(N, L, a, b, t): n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; [L.new(v, n.inputs[i]) if hasattr(v, 'links') else setattr(n.inputs[i], 'default_value', (*lin(v), 1)) for i, v in ((6, a), (7, b))]; L.new(t, n.inputs[0]); return n.outputs[2]
def wire(m, col, paint, rough, metal):
    """Colore e materia (vernice, ruvido, metallo) calcolati punto per punto, uguali nelle foto e nella stampa."""
    N, L, d = nodes(m); bs = d['bs'].node; L.new(col, bs.inputs['Base Color']); j = N.new('ShaderNodeCombineXYZ')
    for i, v in enumerate((paint, rough, metal)): (L.new(v, j.inputs[i]) if hasattr(v, 'links') else setattr(j.inputs[i], 'default_value', v))
    (L.new(rough, bs.inputs['Roughness']) if hasattr(rough, 'links') else setattr(bs.inputs['Roughness'], 'default_value', rough)); (L.new(metal, bs.inputs['Metallic']) if hasattr(metal, 'links') else setattr(bs.inputs['Metallic'], 'default_value', metal)); d['col'] = col; d['orm'] = j.outputs[0]
def where(N, L): s = N.new('ShaderNodeSeparateXYZ'); L.new(N.new('ShaderNodeNewGeometry').outputs['Position'], s.inputs[0]); return s.outputs[0], s.outputs[2], math_(N, L, 'MULTIPLY', s.outputs[1], -1.0)  # x, y, z del gioco
def noise_(N, L, scale, detail=4): n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; L.new(N.new('ShaderNodeNewGeometry').outputs['Position'], n.inputs['Vector']); return n.outputs[0]

BODY = mat('carrozzeria', '#ffffff', 0.24, paint=1.0); N, L, _ = nodes(BODY); x, y, z = where(N, L); ax = math_(N, L, 'ABSOLUTE', x)
line = lambda c, w, e=0.003: soft(N, L, math_(N, L, 'ABSOLUTE', math_(N, L, 'SUBTRACT', ax, c)), w + e, w - e)
top = soft(N, L, z, 0.6, 0.62); wide = math_(N, L, 'MULTIPLY', line(0.112, 0.052), top); pin = math_(N, L, 'MULTIPLY', line(0.19, 0.007, 0.002), top); low = soft(N, L, y, 0.48, 0.2); dust = math_(N, L, 'MULTIPLY', low, soft(N, L, noise_(N, L, 7), 0.38, 0.72)); chips = soft(N, L, noise_(N, L, 70, 6), 0.71, 0.75)
chips = math_(N, L, 'MULTIPLY', chips, soft(N, L, y, 0.34, 0.26)); c = blend_(N, L, '#ffffff', '#f4ead6', math_(N, L, 'MAXIMUM', wide, pin)); c = blend_(N, L, c, '#3c352c', math_(N, L, 'MULTIPLY', dust, 0.5)); c = blend_(N, L, c, '#4a4d52', chips); lip = math_(N, L, 'MULTIPLY', soft(N, L, y, 0.372, 0.366), soft(N, L, z, 1.7, 1.72)); c = blend_(N, L, c, '#141518', lip)
wire(BODY, c, math_(N, L, 'SUBTRACT', 1.0, math_(N, L, 'MAXIMUM', math_(N, L, 'MAXIMUM', math_(N, L, 'MAXIMUM', wide, pin), lip), math_(N, L, 'MAXIMUM', chips, math_(N, L, 'MULTIPLY', dust, 0.6)))), math_(N, L, 'ADD', math_(N, L, 'MULTIPLY', dust, 0.5), 0.2), math_(N, L, 'MULTIPLY', math_(N, L, 'SUBTRACT', 1.0, math_(N, L, 'MAXIMUM', math_(N, L, 'MAXIMUM', wide, pin), math_(N, L, 'MAXIMUM', dust, lip))), 0.38))

CARBON = mat('carbonio', '#17181b', 0.45); N, L, _ = nodes(CARBON); x, y, z = where(N, L); cell = 1 / 0.0175
u = math_(N, L, 'FLOOR', math_(N, L, 'MULTIPLY', math_(N, L, 'ADD', x, math_(N, L, 'MULTIPLY', y, 0.5)), cell)); v = math_(N, L, 'FLOOR', math_(N, L, 'MULTIPLY', math_(N, L, 'ADD', z, math_(N, L, 'MULTIPLY', y, 0.8)), cell)); t = math_(N, L, 'LESS_THAN', math_(N, L, 'FLOORED_MODULO', math_(N, L, 'ADD', u, v), 4.0), 2.0)
wire(CARBON, blend_(N, L, '#101114', '#33363c', t), 0.45, math_(N, L, 'ADD', math_(N, L, 'MULTIPLY', t, -0.12), 0.54), 0.25)

METAL = {}
def metal(name, a, b, rough, scale=40, dirt=0.0, k=1.0):
    m = mat(name, a, rough, k); N, L, _ = nodes(m); n = noise_(N, L, scale); c = blend_(N, L, a, b, soft(N, L, n, 0.35, 0.68)); r = math_(N, L, 'ADD', math_(N, L, 'MULTIPLY', n, 0.22), rough - 0.1)
    if dirt: g = math_(N, L, 'MULTIPLY', soft(N, L, noise_(N, L, 9), 0.45, 0.7), dirt); c = blend_(N, L, c, '#211b15', g); r = math_(N, L, 'ADD', r, math_(N, L, 'MULTIPLY', g, 0.4))
    wire(m, c, 0.0, r, k); return m
ALU = metal('alluminio', '#b9bec6', '#8d939d', 0.34, 34, 0.25); CAST = metal('fusione', '#8b9098', '#666b73', 0.56, 90, 0.45); POLISH = metal('lucidato', '#e8ebf0', '#cfd4dc', 0.16, 12); FRAME = metal('tubi', '#33363d', '#23252a', 0.38, 30, 0.2, 0.7); DISC = metal('disco', '#a5a9b0', '#74787f', 0.3, 120)
GUN = metal('canna', '#5b6068', '#43474e', 0.3, 20, 0.0); BLACKP = mat('plastica', '#191a1d', 0.58, grain=0.35, grain_scale=120); FOAM = mat('spugna', '#c8281e', 0.95, grain=1.0, grain_scale=95); RED = mat('pinza', '#d4131a', 0.32); BLUEH = mat('raccordo', '#1f5fd0', 0.3, 0.9); REDH = mat('raccordo_r', '#d02a22', 0.3, 0.9); BRAID = metal('treccia', '#a7abb1', '#5e6269', 0.42, 160); INK = mat('scritte', '#f4ead6', 0.5); YEL = mat('giallo', '#ffc21a', 0.55); ALCAN = mat('scamosciato', '#1f2024', 0.96, grain=0.7, grain_scale=130); DEEP = mat('fondo', '#060607', 0.95); LENS = mat('vetro_faro', '#dfe9f2', 0.08); STITCH = mat('cucitura', '#c9a24a', 0.7)
TITAN = mat('titanio', '#c9b9a0', 0.24, 1.0); N, L, _ = nodes(TITAN); x, y, z = where(N, L); r_ = N.new('ShaderNodeValToRGB'); L.new(math_(N, L, 'ADD', soft(N, L, z, -2.12, -1.3), math_(N, L, 'MULTIPLY', math_(N, L, 'SUBTRACT', noise_(N, L, 6), 0.5), 0.22)), r_.inputs[0]); e = r_.color_ramp.elements
for i, (p_, h) in enumerate(((0.0, '#5a4f8c'), (0.1, '#3f6fb0'), (0.2, '#8a63a8'), (0.32, '#c98a4a'), (0.48, '#d6b78a'), (1.0, '#b9ada0'))): q = e[i] if i < 2 else e.new(p_); q.position = p_; q.color = (*lin(h), 1)
wire(TITAN, r_.outputs[0], 0.0, 0.24, 1.0)
SLICK = mat('mescola', '#1a1a1c', 0.86, grain=0.5, grain_scale=85)

# ------------------------------------------------------------------ attrezzi in più
def loft(p, keys, n=3.0):
    """Corpo affusolato lungo z: (z, centro x, mezza larghezza, sotto, sopra)."""
    k = np.array(keys, np.float32).T; o = np.argsort(k[0]); s = [np.interp(p[2], k[0][o], k[i][o]) for i in range(1, 5)]; w = np.maximum(s[1], 0.02); c = (s[2] + s[3]) / 2; h = np.maximum((s[3] - s[2]) / 2, 0.02)
    q = ((np.abs(p[0] - s[0]) / w) ** n + (np.abs(p[1] - c) / h) ** n) ** (1 / n); d = (q - 1) * np.minimum(w, h); return np.maximum(d, np.maximum(k[0].min() - p[2], p[2] - k[0].max()))
def smooth(keys, n=40):
    """Le stesse misure con molte più sezioni e curve morbide."""
    k = np.array(sorted(keys), float); z = np.linspace(k[0, 0], k[-1, 0], n); out = [z]
    for i in range(1, k.shape[1]):
        m = np.gradient(k[:, i], k[:, 0]); j = np.clip(np.searchsorted(k[:, 0], z) - 1, 0, len(k) - 2); h = k[j + 1, 0] - k[j, 0]; t = (z - k[j, 0]) / h; out.append((2 * t**3 - 3 * t**2 + 1) * k[j, i] + (t**3 - 2 * t**2 + t) * h * m[j] + (-2 * t**3 + 3 * t**2) * k[j + 1, i] + (t**3 - t**2) * h * m[j + 1])
    return np.array(out).T.tolist()
def seam(d, s, deep=0.011, wide=0.006): return d + deep * np.exp(-(s / wide) ** 2)
def bolt(at, rot=(0, 0, 0), r=0.014, m=None): return [tube(m or POLISH, at, r, 0.014, rot, 6, 0.002), tube(DEEP, at, r * 0.45, 0.0155, rot, 6, 0)]
def spring(m, a, b, r, wire_, turns, n=14):
    a, b = np.array(a, float), np.array(b, float); d = b - a; d /= np.linalg.norm(d); u = np.cross(d, [0, 0, 1.0]); u /= np.linalg.norm(u); w = np.cross(d, u); k = int(turns * n); return pipe(m, [tuple(a + (b - a) * i / k + r * (u * math.cos(i / n * 2 * PI) + w * math.sin(i / n * 2 * PI))) for i in range(k + 1)], wire_, 1, 2)
def along(m, a, b, r, n=14, r2=None, bevel=0.0):
    """Cilindro da un punto all'altro."""
    a, b = Vector(G(*a)), Vector(G(*b)); d = b - a; o = new(bpy.ops.mesh.primitive_cone_add, radius1=r, radius2=r if r2 is None else r2, depth=d.length, vertices=n); o.data.transform(Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); return give(o, m)
FONT = None
for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
    if FONT is None and os.path.exists(f): FONT = bpy.data.fonts.load(f)
def words(m, text, size, deep=0.006, slant=0.25, wide=1.15):
    c = bpy.data.curves.new('scritta', 'FONT'); c.body = text; c.size = size; c.extrude = deep / 2; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.shear = slant; c.space_character = 1.05
    if FONT: c.font = FONT
    o = bpy.data.objects.new('scritta', c); S.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); o = bpy.data.objects.new('scritta', me); S.collection.objects.link(o); me.transform(Matrix.Diagonal((wide, 1, 1, 1))); return give(o, m)
def stand(o, at, x_, y_):
    """Mette una scritta su un piano: dove guarda la sua destra e il suo alto (assi del gioco)."""
    a, b = Vector(G(*x_)).normalized(), Vector(G(*y_)).normalized(); n = a.cross(b); o.data.transform(Matrix.Translation(G(*at)) @ Matrix((a, b, n)).transposed().to_4x4()); return o
def wrapx(o, step_=0.02):
    b = bmesh.new(); b.from_mesh(o.data)
    for i in range(3): bmesh.ops.subdivide_edges(b, edges=[e for e in b.edges if e.calc_length() > step_], cuts=1)
    bmesh.ops.triangulate(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
def cling(o, f, lift=0.004):
    """Fa aderire una scritta alla superficie scolpita `f`, lungo x."""
    wrapx(o); co = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); s = np.sign(co[:, 0].mean()); y_, z_ = co[:, 2].astype(np.float32), -co[:, 1].astype(np.float32); off = co[:, 0] - co[:, 0].mean(); lo, hi = np.zeros(len(co), np.float32) + 0.45 * s, np.zeros(len(co), np.float32) + 1.3 * s
    for _ in range(18): mid = (lo + hi) / 2; inside = f([mid, y_, z_]) < 0; lo = np.where(inside, mid, lo); hi = np.where(inside, hi, mid)
    co[:, 0] = lo + s * lift + off; o.data.vertices.foreach_set('co', co.ravel()); o.data.update(); return o

# ------------------------------------------------------------------ carrozzeria
NOSE = smooth([(0.66, 0, 0.5, 0.24, 0.9), (1.0, 0, 0.475, 0.23, 0.885), (1.4, 0, 0.42, 0.22, 0.8), (1.8, 0, 0.36, 0.22, 0.66), (2.1, 0, 0.31, 0.23, 0.54), (2.3, 0, 0.23, 0.25, 0.45), (2.42, 0, 0.08, 0.3, 0.38)])
POD = smooth([(-0.55, 0.69, 0.13, 0.27, 0.5), (-0.3, 0.72, 0.185, 0.24, 0.6), (0.1, 0.735, 0.21, 0.23, 0.63), (0.45, 0.73, 0.205, 0.23, 0.6), (0.68, 0.715, 0.17, 0.25, 0.54)])
RAIL = smooth([(-0.82, 0.5, 0.06, 0.3, 0.86), (-0.4, 0.54, 0.075, 0.3, 0.8), (0.1, 0.55, 0.08, 0.3, 0.77), (0.5, 0.52, 0.085, 0.3, 0.83), (0.8, 0.45, 0.08, 0.3, 0.86)])
def nose(p):
    q = [np.abs(p[0]), p[1], p[2]]; d = loft(p, NOSE, 2.7)
    d = join(d, ell(q, (0.3, 0.53, 1.84), (0.125, 0.115, 0.27)), 0.07); d = cut(d, horn(q, (0.325, 0.545, 2.02), (0.33, 0.55, 2.3), 0.088, 0.1), 0.012)                            # fari incassati
    d = cut(d, slab(p, (0, 0.66, 0.5), (0.41, 0.6, 0.25), 0.05), 0.02)
    d = seam(d, p[2] - 1.12); d = np.where(p[1] > 0.4, seam(d, q[0] - 0.335 + 0.05 * (p[2] - 1.4)), d); return d
def wing(p):
    a = np.abs(p[0]); zc = 2.27 - 0.33 * a * a; t = 0.16 + 0.12 * a * a; z_ = p[2] - zc; y_ = p[1] - 0.255 - t * z_ * -0.35; q = [np.abs(z_) - 0.155, np.abs(y_) - 0.026]; d = np.hypot(np.maximum(q[0], 0), np.maximum(q[1], 0)) + np.minimum(np.maximum(q[0], q[1]), 0) - 0.016
    return np.maximum(d, a - 0.99)
def plates(p): a = np.abs(p[0]); z0 = p[2] - 1.95; h = 0.36 + 0.24 * np.clip(-(z0 - 0.17) / 0.4, 0, 1); q = np.maximum(np.abs(a - 0.985) - 0.013, np.maximum(np.abs(z0) - 0.225, np.maximum(0.185 - p[1], p[1] - h))); return q - 0.007
def spoiler(p): return join(wing(p), plates(p), 0.03)
def pods(p):
    q = [np.abs(p[0]), p[1], p[2]]; d = loft(q, POD, 3.4); d = join(d, loft(q, RAIL, 3.0), 0.1)
    d = cut(d, loft(q, [(0.2, 0.74, 0.1, 0.33, 0.47), (0.5, 0.735, 0.148, 0.295, 0.515), (0.8, 0.73, 0.155, 0.285, 0.53)], 4.0), 0.016)                                               # presa del radiatore
    for i in range(3): d = cut(d, slab(turn(q, (0.92, 0.47, -0.2 - 0.085 * i), 'x', 0.5), (0, 0, 0), (0.07, 0.085, 0.02), 0.012), 0.009)                                          # branchie
    d = seam(d, p[2] - 0.42); d = np.where(p[1] < 0.62, seam(d, p[1] - 0.545 + 0.03 * np.abs(p[2])), d); return d
G_ = 0.0105 if not OPT.get('grezzo') else 0.02
hn = give(sculpt('muso_alto', nose, (-0.55, 0.16, 0.6), (0.55, 1.0, 2.48), G_ * 0.8), BODY); ln = light(hn, 'muso', 3600)
hw = give(sculpt('ala_alta', spoiler, (-1.03, 0.14, 1.66), (1.03, 0.68, 2.48), G_ * 0.8), CARBON); lw = light(hw, 'ala', 1500)
hp = give(sculpt('fianchi_alti', pods, (-1.0, 0.18, -0.88), (1.0, 0.96, 0.86), G_ * 0.9), BODY); lp = light(hp, 'fianchi', 5600)

fine = []                                                                                                   # si vedono solo nella stampa: viti, reti, scritte
for s in (1, -1):
    for x_, z_ in ((0.2, 0.75), (0.2, 1.05), (0.24, 1.2), (0.2, 1.75)): fine += bolt((x_ * s, float(np.interp(z_, [k[0] for k in NOSE], [k[4] for k in NOSE])) - 0.006 - 0.05 * x_, z_), (0.2, 0, 0))
hn = merge('muso_alto', [hn, *fine], 35); job(ln, hn, 'classico', ('fianchi', 'ala', 'telaio')); fine = []
fine += [stand(words(INK, 'SGOMMA', 0.085, 0.004), (0.66 * s, 0.292 , 2.27 - 0.33 * 0.44 + 0.03), (1, 0, -0.42 * s), (0, 0.35, -1)) for s in ()]
for s in (1, -1): fine += [cling(stand(words(DEEP, 'SGOMMA', 0.125, 0.006), (0.9 * s, 0.4, 0.115), (0, 0, -s), (0, 1, 0)), pods, 0.009)]
for s in (1, -1):
    for y_, z_ in ((0.58, 0.36), (0.58, -0.05), (0.3, 0.36), (0.3, -0.35)): o = merge('v', bolt((0, 0, 0), X90), 0); o.data.transform(Matrix.Translation(G(0.93 * s, y_, z_))); fine.append(cling(o, pods, 0.0))
    for i in range(-4, 5): fine += [box(BLACKP, (0.735 * s + 0.032 * i, 0.4, 0.36), (0.006, 0.26, 0.01), 0.001), box(BLACKP, (0.735 * s, 0.4 + 0.025 * i, 0.365), (0.3, 0.005, 0.01), 0.001)]
    fine.append(box(ALU, (0.735 * s, 0.4, 0.33), (0.3, 0.24, 0.02), 0.002))
hp = merge('fianchi_alti', [hp, *fine], 35); lp['gabbia'] = 0.026; job(lp, hp, 'classico', ('muso', 'telaio')); fine = []
for s in (1, -1): fine += [stand(words(YEL, 'GP', 0.15, 0.004), (0.999 * s, 0.36, 1.9), (0, 0, -s), (0, 1, 0)), box(YEL, (0.985 * s, 0.6, 1.78), (0.046, 0.012, 0.09), 0.003)]
hw = merge('ala_alta', [hw, *fine], 35); job(lw, hw, 'classico', ('muso',))

def fender(m, r0, r1, half, a0, a1, z0, y0, xc, n=22, crown=0.012):
    """Parafango: fascia bombata con i bordi arrotolati."""
    prof = [(r0, -half + 0.012), (r0 - 0.03, -half), (r0 - 0.03, -half - 0.014), (r1 - 0.02, -half - 0.014), (r1 - 0.004, -half - 0.004), (r1 + crown * 0.5, -half * 0.8), (r1 + crown, 0), (r1 + crown * 0.5, half * 0.8), (r1 - 0.004, half + 0.004), (r1 - 0.02, half + 0.014), (r0 - 0.03, half + 0.014), (r0 - 0.03, half), (r0, half - 0.012)]; k = len(prof); v, f = [], []
    for i in range(n + 1): a = a0 + (a1 - a0) * i / n; v += [(xc + x_, y0 + r * math.cos(a), z0 - r * math.sin(a)) for r, x_ in prof]
    for i in range(n): f += [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for j in range(k)]
    f += [tuple(range(k)), tuple(n * k + j for j in range(k))[::-1]]; o = shape('parafango', v, f, m); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
F = []
for s in (1, -1):
    F += [fender(BODY, 0.585, 0.605, 0.27, -0.72, 1.28, -1.1, 0.47, 1.06 * s, 18)] + [fender(CARBON, 0.572, 0.6, 0.296, a_, b_, -1.1, 0.47, 1.06 * s, n_, 0.022) for a_, b_, n_ in ((-0.8, -0.66, 3), (1.2, 1.38, 4))]
    F += [tube(POLISH, ((1.06 + 0.245 * k) * s, 0.47 + 0.612 * math.cos(a), -1.1 - 0.612 * math.sin(a)), 0.011, 0.01, (-a, 0, 0), 6, 0) for k in (-1, 1) for a in (-0.56, -0.2, 0.16, 1.08)]
    for a in (-0.5, 1.1): F += [along(ALU, (0.7 * s, 0.62, -1.1 - 0.3 * math.sin(a)), (0.82 * s, 0.47 + 0.575 * math.cos(a), -1.1 - 0.575 * math.sin(a)), 0.016, 8)]
top_at = lambda z_: float(np.interp(z_, [k[0] for k in NOSE], [k[4] for k in NOSE]))
for s in (1, -1):
    F += [o for i in range(3) for z_ in (1.3 + 0.115 * i,) for o in (box(DEEP, (0.255 * s, top_at(z_) - 0.034, z_), (0.125, 0.03, 0.07), 0.008, (0.27, 0, -0.32 * s)), box(BODY, (0.255 * s, top_at(z_) - 0.012, z_ - 0.018), (0.145, 0.013, 0.075), 0.006, (0.05, 0, -0.32 * s)))]
F += [box(CARBON, (0, 0.375, 2.375), (0.36, 0.125, 0.12), 0.045, seg=4), box(DEEP, (0, 0.375, 2.434), (0.3, 0.078, 0.012), 0.005)] + [box(ALU, (0, 0.375 + 0.024 * i, 2.441), (0.29, 0.006, 0.01), 0.001) for i in (-1, 0, 1)] + [box(ALU, (0.05 * i, 0.375, 2.441), (0.006, 0.072, 0.008), 0.001) for i in range(-2, 3)]
fd = job(merge('parafanghi', F), None, 'classico', ('fianchi', 'motore'))

# ------------------------------------------------------------------ telaio, sospensioni davanti, sedile
R = [shape('pianale', [(x_, y_, z_) for y_ in (0.2, 0.225) for x_, z_ in ((-0.4, 2.1), (0.4, 2.1), (0.5, 1.5), (0.52, 0.72), (0.9, 0.62), (0.88, -0.5), (0.6, -0.7), (0.6, -1.9), (-0.6, -1.9), (-0.6, -0.7), (-0.88, -0.5), (-0.9, 0.62), (-0.52, 0.72), (-0.5, 1.5))], [tuple(range(14))[::-1], tuple(range(14, 28)), *[(i, (i + 1) % 14, 14 + (i + 1) % 14, 14 + i) for i in range(14)]], CARBON)]
R += [pipe(FRAME, [(-0.62, 0.3, 1.86), (-0.6, 0.32, 2.3), (-0.42, 0.44, 2.5), (0, 0.45, 2.55), (0.42, 0.44, 2.5), (0.6, 0.32, 2.3), (0.62, 0.3, 1.86)], 0.034, 5, 3), box(CARBON, (0, 0.72, 0.68), (0.8, 0.26, 0.03), 0.012, (0.35, 0, 0)), along(ALU, (0, 0.6, 1.0), (0, 1.0, 0.54), 0.026, 10)]
for i, r in ((-0.2, 0.06), (0.2, 0.06), (0, 0.085)): R += [tube(POLISH, (i, 0.8, 0.655), r, 0.03, (PI / 2 + 0.35, 0, 0), 18, 0.006), tube(DEEP, (i, 0.8, 0.65), r * 0.82, 0.032, (PI / 2 + 0.35, 0, 0), 18, 0), box(RED, (i, 0.8 + r * 0.25, 0.633), (0.008, r * 0.8, 0.004), 0.001, (0.35, 0, 0.6))]
for s in (1, -1):
    R += [pipe(FRAME, [(0.44 * s, 0.27, 2.0), (0.5 * s, 0.27, 1.2), (0.56 * s, 0.27, 0.6), (0.58 * s, 0.27, -0.5), (0.52 * s, 0.3, -1.2), (0.5 * s, 0.34, -1.85)], 0.036, 4, 3)]
    R += [pipe(FRAME, [(0.62 * s, 0.27, 0.72), (0.97 * s, 0.29, 0.6), (1.01 * s, 0.29, 0.2), (1.01 * s, 0.29, -0.3), (0.95 * s, 0.29, -0.5), (0.6 * s, 0.27, -0.56)], 0.03, 5, 3)]
    # doppio braccio, montante, molla e tirante dello sterzo
    hub = (0.8 * s, 0.43, 1.2)
    for y_, zs in ((0.33, (0.98, 1.42)), (0.54, (1.04, 1.36))): R += [along(FRAME, (0.4 * s, y_ + 0.02, z_), (0.79 * s, y_, 1.2), 0.017, 8) for z_ in zs]; R.append(orb(POLISH, (0.79 * s, y_, 1.2), (0.027,) * 3, n=10, k=6))
    R += [box(ALU, (0.815 * s, 0.435, 1.2), (0.05, 0.27, 0.09), 0.015), tube(DISC, (0.86 * s, 0.43, 1.2), 0.17, 0.016, X90, 28, 0), box(RED, (0.85 * s, 0.5, 1.06), (0.075, 0.15, 0.08), 0.018, (0.5, 0, 0)), along(ALU, (0.3 * s, 0.4, 1.02), (0.78 * s, 0.42, 1.04), 0.013, 8), orb(POLISH, (0.78 * s, 0.42, 1.04), (0.022,) * 3, n=8, k=5)]
    R += [along(POLISH, (0.62 * s, 0.4, 1.22), (0.45 * s, 0.74, 1.24), 0.018, 8), along(YEL, (0.6 * s, 0.44, 1.22), (0.55 * s, 0.54, 1.225), 0.032, 12), spring(REDH, (0.605 * s, 0.43, 1.22), (0.46 * s, 0.72, 1.24), 0.043, 0.0095, 5, 9), pipe(BRAID, [(0.42 * s, 0.5, 1.0), (0.62 * s, 0.6, 1.0), (0.84 * s, 0.56, 1.06)], 0.009, 5, 2)]
    R += [tube(GUN, (0.325 * s, 0.545, 2.04), 0.09, 0.05, Z90, 20, 0), ring(POLISH, (0.325 * s, 0.545, 2.06), 0.087, 0.011, Z90, 24, 6), orb(LENS, (0.325 * s, 0.545, 2.045), (0.078, 0.078, 0.03), n=16, k=8)]
    R += [pipe(ALU, [(0.12 * s, 0.24, 1.9), (0.16 * s, 0.34, 1.74), (0.16 * s, 0.4, 1.74)], 0.012, 3, 2)]
def seat(p):
    q = [np.abs(p[0]), p[1], p[2]]; back = turn(p, (0, 0.95, -0.76), 'x', 0.16); a = np.abs(back[0]); t = np.clip(back[1] / 0.52, 0, 1); w = 0.45 - 0.09 * t; arch = np.hypot(np.maximum(a - 0.16, 0), np.maximum(back[1] - 0.34, 0)) - 0.21; d = np.maximum(np.maximum(np.maximum(a - w, np.abs(back[1] - 0.06) - 0.52), np.where(back[1] > 0.34, arch, -1)), np.abs(back[2] - 0.55 * a * a) - 0.045); d = join(d, slab(p, (0, 0.44, -0.4), (0.44, 0.06, 0.38), 0.05), 0.12); d = join(d, slab(q, (0.44, 0.55, -0.45), (0.045, 0.16, 0.34), 0.04), 0.08); return d - 0.012
def pads(p):
    q = [np.abs(p[0]), p[1], p[2]]; back = turn(p, (0, 0.95, -0.76), 'x', 0.16); a = np.abs(back[0]); rib = 0.012 * np.cos(back[1] * 2 * PI / 0.13); arch = np.hypot(np.maximum(a - 0.12, 0), np.maximum(back[1] - 0.28, 0)) - 0.18; d = np.maximum(np.maximum(np.maximum(a - 0.3, np.abs(back[1] - 0.05) - 0.41), np.where(back[1] > 0.28, arch, -1)), np.abs(back[2] - 0.55 * a * a - 0.06) - 0.03 - rib); return join(d, slab(p, (0, 0.52, -0.36), (0.33, 0.035, 0.32), 0.03), 0.05) - 0.012
hs = give(sculpt('guscio_alto', seat, (-0.56, 0.32, -1.02), (0.56, 1.56, 0.06), G_), CARBON); lt = light(hs, 'guscio', 2200); hs.hide_render = True; bpy.context.view_layer.objects.active = lt; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(60)); w_ = lt.modifiers.new('n', 'WEIGHTED_NORMAL'); w_.weight = 100; w_.keep_sharp = True; bpy.ops.object.modifier_apply(modifier='n'); job(lt, None, 'classico', ('fianchi', 'imbottitura')); hq = give(sculpt('imbottitura_alta', pads, (-0.4, 0.42, -0.98), (0.4, 1.46, 0.06), G_), ALCAN); lq = light(hq, 'imbottitura', 700)
job(lq, hq, 'classico', ('guscio',))
R += [pipe(POLISH, [(-0.5, 0.32, -0.98), (-0.52, 1.1, -1.03), (-0.44, 1.5, -1.08), (0, 1.57, -1.1), (0.44, 1.5, -1.08), (0.52, 1.1, -1.03), (0.5, 0.32, -0.98)], 0.038, 6, 3), pipe(POLISH, [(-0.505, 0.95, -1.02), (0, 0.98, -1.04), (0.505, 0.95, -1.02)], 0.024, 2, 2), box(ALCAN, (0, 1.5, -1.055), (0.44, 0.11, 0.1), 0.035)] + [along(POLISH, (0.49 * s, 1.2, -1.04), (0.46 * s, 0.4, -1.72), 0.026, 10) for s in (1, -1)]
frame_ = job(merge('telaio', R), None, 'classico', ('muso', 'fianchi', 'motore'))

# ------------------------------------------------------------------ motore a vista, scarichi, assale, estrattore
X = []; E = [box(CAST, (0, 0.46, -1.42), (0.56, 0.24, 0.52), 0.05, seg=3), box(CAST, (0, 0.62, -1.42), (0.44, 0.16, 0.46), 0.04), box(BLACKP, (0, 0.335, -1.42), (0.46, 0.08, 0.44), 0.03)]
E += [tube(FRAME, (0, 0.47, -1.1), 0.04, 1.75, X90, 14, 0), tube(CAST, (0, 0.47, -1.1), 0.12, 0.2, X90, 20, 0.02), tube(BLACKP, (-0.3, 0.48, -1.42), 0.13, 0.06, X90, 22, 0.012), tube(POLISH, (-0.335, 0.48, -1.42), 0.075, 0.03, X90, 18, 0.006)]
E += bolt((-0.355, 0.48, -1.42), X90, 0.02)
for i in range(7): a = i / 7 * 2 * PI; E.append(tube(POLISH, (-0.333, 0.48 + 0.105 * math.cos(a), -1.42 + 0.105 * math.sin(a)), 0.012, 0.012, X90, 6, 0))
for s in (1, -1):
    a = 0.52 * s; ux, uy = math.sin(a), math.cos(a)
    for z_ in (-1.29, -1.55):
        at = lambda k, o=0.0: (0.09 * s + ux * k + uy * o, 0.66 + uy * k - ux * o, z_)
        E += [tube(CAST, at(0.13), 0.082, 0.3, (0, 0, -a), 14, 0)] + [tube(ALU, at(0.045 + 0.03 * i), 0.122 - 0.0015 * i, 0.011, (0, 0, -a), 16, 0) for i in range(7)] + [box(CAST, at(0.275), (0.22, 0.05, 0.215), 0.014, (0, 0, -a)), box(BODY, at(0.325), (0.16, 0.055, 0.2), 0.02, (0, 0, -a), 3)]
        E += [tube(INK, at(0.365), 0.017, 0.05, (0, 0, -a), 8, 0), tube(BLACKP, at(0.395), 0.022, 0.04, (0, 0, -a), 8, 0.004), pipe(REDH, [at(0.41), at(0.47, 0.03 * s), (0.05 * s, 1.06, z_), (0.02 * s, 0.98, -1.2)], 0.0095, 5, 2)]
        E += [o for k in (-1, 1) for o in bolt(at(0.303, 0.092 * k), (0, 0, -a), 0.011)]
        E += [pipe(TITAN, [at(0.24, 0.1 * s), (0.4 * s, 0.7, z_), (0.5 * s, 0.6, z_ - 0.06), (0.53 * s, 0.68, -1.72), (0.5 * s, 0.9, -1.8)], 0.035, 6, 3)]
        E += [along(ALU, (0.05 * s, 0.86, z_), (0.055 * s, 1.0, z_), 0.034, 14, 0.042), ring(BLUEH, (0.052 * s, 0.93, z_), 0.041, 0.007, (0, 0, 0), 16, 5)]
    # scarico: silenziatore in titanio con fascette, rete e bocca lucida
    d = (0, math.sin(0.2), -math.cos(0.2)); P = lambda k: (0.5 * s, 0.9 + d[1] * k, -1.66 + d[2] * k); T = (PI / 2 + 0.2, 0, 0)
    n_ = len(E); E += [lathe(TITAN, [(0.05, 0.0), (0.112, -0.05), (0.13, -0.09), (0.13, -0.36), (0.118, -0.395)], 26)]; o = E[-1]; place(o, (0, 0, 0), (0, PI / 2, 0)); f_ = min(v_.co.y for v_ in o.data.vertices); back_ = abs(min(v_.co.y for v_ in o.data.vertices)) < abs(max(v_.co.y for v_ in o.data.vertices)); (None if back_ else place(o, (0, 0, 0), (0, PI, 0))); place(o, P(0.0), (0.2, 0, 0))
    E += [ring(ALU, P(k), 0.131, 0.0085, T, 26, 5) for k in (0.1, 0.35)] + [ring(POLISH, P(0.425), 0.122, 0.021, T, 28, 8), tube(DEEP, P(0.385), 0.114, 0.02, T, 20, 0), ring(GUN, P(0.41), 0.052, 0.006, T, 16, 4)] + [box(FRAME, P(k), (0.05, 0.02, 0.03), 0.004, (0.2, 0, 0)) for k in ()]
    E += [box(GUN, tuple(np.array(P(0.42)) + [0, 0, 0]), (0.2, 0.008, 0.008), 0.001, (0.2, 0, a_)) for a_ in (0.5, 2.07)]; X += E[n_:]; del E[n_:]
    # sospensione dietro, disco con pinza
    E += [along(FRAME, (0.42 * s, 0.4, -0.82), (0.8 * s, 0.44, -1.08), 0.022, 8), along(FRAME, (0.4 * s, 0.4, -1.5), (0.8 * s, 0.44, -1.14), 0.022, 8), along(POLISH, (0.72 * s, 0.5, -1.2), (0.46 * s, 0.98, -1.2), 0.02, 10), along(YEL, (0.7 * s, 0.54, -1.2), (0.61 * s, 0.7, -1.2), 0.042, 14), spring(REDH, (0.705 * s, 0.53, -1.2), (0.49 * s, 0.93, -1.2), 0.062, 0.013, 6, 10), tube(ALU, (0.48 * s, 0.94, -1.2), 0.07, 0.02, (0, 0, 0.5 * s), 14, 0)]
    E += [tube(DISC, (0.8 * s, 0.47, -1.1), 0.2, 0.018, X90, 30, 0), tube(ALU, (0.8 * s, 0.47, -1.1), 0.08, 0.03, X90, 16, 0.004), box(RED, (0.795 * s, 0.6, -0.97), (0.085, 0.16, 0.09), 0.02, (-0.55, 0, 0)), pipe(BRAID, [(0.79 * s, 0.66, -0.94), (0.66 * s, 0.74, -0.96), (0.5 * s, 0.6, -0.95)], 0.01, 5, 2)]
    E += [box(DEEP, (0.8 * s + 0.0105 * s, 0.47 + 0.15 * math.cos(k * PI / 6), -1.1 + 0.15 * math.sin(k * PI / 6)), (0.004, 0.02, 0.02), 0.002) for k in range(12)]
    E += [box(CARBON, (0.78 * s, 0.58, -1.915), (0.35, 0.16, 0.075), 0.026, seg=3), box(DEEP, (0.78 * s, 0.58, -1.953), (0.315, 0.125, 0.01), 0.004), along(FRAME, (0.6 * s, 0.58, -1.9), (0.44 * s, 0.6, -1.72), 0.024, 8)]
# filtri d'aria, radiatore dell'olio, catena, batteria, serbatoietto
E += [o for z_ in (-1.29, -1.55) for o in (tube(BLACKP, (0, 1.015, z_), 0.09, 0.03, (0, 0, 0), 20, 0.008), tube(FOAM, (0, 1.075, z_), 0.098, 0.1, (0, 0, 0), 22, 0.02, 0.078), tube(POLISH, (0, 1.132, z_), 0.07, 0.016, (0, 0, 0), 20, 0.005), tube(BLUEH, (0, 1.145, z_), 0.018, 0.02, (0, 0, 0), 6, 0.003))]
E += [tube(GUN, (0.2, 0.47, -1.1), 0.15, 0.014, X90, 26, 0), tube(GUN, (0.2, 0.47, -1.42), 0.06, 0.018, X90, 16, 0), *[box(GOLD, (0.2, 0.47 + 0.0 + s * (0.105 - 0.045 * 0), -1.26), (0.026, 0.014, 0.33), 0.003, (-0.27 * s, 0, 0)) for s in (1, -1)]]
E += [box(GOLD, (0.2, 0.47 + 0.152 * math.cos(a), -1.1 + 0.152 * math.sin(a)), (0.028, 0.013, 0.03), 0.003, (a, 0, 0)) for a in np.linspace(-1.3, 1.3 + PI * 0.55, 18)]
E += [box(ALU, (0, 0.88, -1.7), (0.42, 0.012, 0.09), 0.003), box(CARBON, (0, 0.68, -1.875), (0.5, 0.45, 0.022), 0.012), box(POLISH, (0, 0.68, -1.889), (0.43, 0.43, 0.012), 0.012), box(INK, (0, 0.68, -1.896), (0.4, 0.4, 0.014), 0.008)] + [o for i in (-1, 1) for j in (-1, 1) for o in bolt((0.228 * i, 0.68 + 0.205 * j, -1.888), Z90, 0.013)] + [along(FRAME, (0.18 * s, 0.6, -1.87), (0.2 * s, 0.5, -1.66), 0.016, 8) for s in (1, -1)]
E += [pipe(FRAME, [(-0.98, 0.36, -1.72), (-0.86, 0.36, -2.0), (-0.5, 0.36, -2.1), (0, 0.36, -2.13), (0.5, 0.36, -2.1), (0.86, 0.36, -2.0), (0.98, 0.36, -1.72)], 0.043, 5, 4), pipe(FRAME, [(-0.62, 0.36, -2.07), (-0.56, 0.24, -2.04), (0, 0.22, -2.06), (0.56, 0.24, -2.04), (0.62, 0.36, -2.07)], 0.026, 4, 3)] + [along(FRAME, (0.5 * s, 0.34, -1.8), (0.5 * s, 0.36, -2.08), 0.032, 10) for s in (1, -1)] + [tube(BLACKP, (0.985 * s, 0.36, -1.715), 0.047, 0.03, (PI / 2, 0, 0), 14, 0.008) for s in (1, -1)]
E += [box(CARBON, (0, 0.215, -1.93), (1.1, 0.018, 0.3), 0.006, (0.32, 0, 0)), box(YEL, (0, 0.268, -2.072), (1.1, 0.008, 0.012), 0.002, (0.32, 0, 0))] + [box(CARBON, (0.18 * i, 0.19, -1.94), (0.014, 0.12, 0.28), 0.004, (0.2, 0, 0)) for i in range(-3, 4)]
E += [tube(ALU, (-0.34, 0.86, -1.22), 0.055, 0.17, (0, 0, 0), 16, 0.012), tube(BLUEH, (-0.34, 0.955, -1.22), 0.03, 0.03, (0, 0, 0), 10, 0.005), pipe(BRAID, [(-0.34, 0.79, -1.22), (-0.36, 0.66, -1.24), (-0.28, 0.6, -1.36)], 0.013, 5, 2), pipe(BLACKP, [(0.3, 0.6, -1.64), (0.42, 0.72, -1.4), (0.46, 0.62, -1.0), (0.5, 0.5, -0.78)], 0.024, 6, 2), pipe(BRAID, [(-0.24, 0.55, -1.64), (-0.4, 0.5, -1.62), (-0.44, 0.52, -1.1), (-0.5, 0.46, -0.78)], 0.016, 6, 2)]
def thin(o, k): m = o.modifiers.new('d', 'DECIMATE'); m.ratio = k; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(42)); return o
thin(frame_, 0.64); tail = job(merge('scarichi', X), None, 'classico', ('motore',)); rear = job(thin(merge('motore', E), 0.5), None, 'classico', ('fianchi', 'telaio', 'parafanghi'))

# ------------------------------------------------------------------ volante
V = [ring(ALCAN, (0, 0, 0), 0.27, 0.036, Z90, 32, 9), box(CARBON, (0, -0.01, -0.012), (0.3, 0.15, 0.03), 0.02, seg=3), tube(ALU, (0, 0, 0.03), 0.06, 0.07, Z90, 18, 0.008), box(DEEP, (0, 0.025, -0.03), (0.13, 0.055, 0.01), 0.004), box(YEL, (0, 0.27, 0), (0.035, 0.078, 0.078), 0.02)]
V += [box(ALU, (0.18 * s, 0.0, 0), (0.15, 0.055, 0.016), 0.006) for s in (1, -1)] + [box(ALU, (0, -0.16, 0), (0.055, 0.17, 0.016), 0.006)] + [tube(m, (x_, y_, -0.034), 0.014, 0.016, Z90, 10, 0.003) for m, x_, y_ in ((RED, -0.11, 0.03), (YEL, 0.11, 0.03), (BLUEH, -0.11, -0.035), (LENS, 0.11, -0.035))] + [ring(STITCH, (0, 0, -0.036), 0.27, 0.003, Z90, 40, 4)]
steer = job(merge('volante', V), None, 'classico')

# ------------------------------------------------------------------ ruota: gomma scolpita e scritta, cerchio a razze doppie
prof = [(0.262, -0.17), (0.29, -0.2), (0.33, -0.222), (0.385, -0.222), (0.42, -0.2), (0.436, -0.15), (0.44, -0.05), (0.44, 0.05), (0.436, 0.15), (0.42, 0.2), (0.385, 0.222), (0.33, 0.222), (0.29, 0.2), (0.262, 0.17)]
tyre = lathe(SLICK, prof, 34); tyre.name = 'copertone'
curve = np.array(prof); K = np.linspace(0, len(prof) - 1, 160); full = [(float(np.interp(k, range(len(prof)), curve[:, 0])), float(np.interp(k, range(len(prof)), curve[:, 1]))) for k in K]
groove = [(r - (0.013 if min(abs(abs(x_) - 0.055), abs(abs(x_) - 0.135)) < 0.0085 and r > 0.4 else 0) + (0.004 if r < 0.42 and any(abs(r - q) < 0.004 for q in (0.302, 0.398)) else 0), x_) for r, x_ in full]
hi = [lathe(SLICK, groove, 150)]
for i in range(30):
    a = i / 30 * 2 * PI
    for s in (1, -1): hi += [box(DEEP, (0.095 * s, 0.4385 * math.cos(a + 0.05 * s), 0.4385 * math.sin(a + 0.05 * s)), (0.075, 0.004, 0.011), 0.001, (a + 0.05 * s, 0.45 * s, 0)), box(DEEP, (0.178 * s, 0.429 * math.cos(a), 0.429 * math.sin(a)), (0.05, 0.004, 0.011), 0.001, (a, 0, -0.35 * s))]
def bent(m, text, size, r, turn_, s):
    o = wrapx(words(m, text, size, 0.005, 0.0, 1.1), 0.012); co = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); a = co[:, 0] / r * -s + turn_; q = r + co[:, 1]; x_ = np.interp(q, curve[2:4, 0], [0.222, 0.222]) + 0.0015 + co[:, 2] * 0.6
    o.data.vertices.foreach_set('co', np.stack([x_ * s, -(-q * np.sin(a) * -1) * 1.0, q * np.cos(a)], 1).astype(np.float32).ravel()); o.data.update(); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free(); return o
for s in (1, -1): hi += [bent(YEL, 'SGOMMA', 0.088, 0.352, k, s) for k in (0.0, PI)] + [bent(INK, 'SOFT', 0.05, 0.352, k, s) for k in (PI / 2, -PI / 2)]
ht = merge('copertone_alto', hi, 35); tyre['gabbia'] = 0.012; job(tyre, ht, 'classico', ('cerchio',))
H = [lathe(GUN, [(0.268, -0.17), (0.28, -0.196), (0.268, -0.205), (0.25, -0.196), (0.236, -0.15), (0.222, -0.06), (0.222, 0.06), (0.236, 0.15), (0.25, 0.196), (0.268, 0.205), (0.28, 0.196), (0.268, 0.17)], 34)]
for s in (1, -1):
    H += [ring(BODY, (0.2 * s, 0, 0), 0.262, 0.0085, X90, 34, 5), tube(GUN, (0.125 * s, 0, 0), 0.07, 0.05, X90, 18, 0.01), tube(POLISH, (0.155 * s, 0, 0), 0.032, 0.03, X90, 6, 0.004), tube(DEEP, (0.03 * s, 0, 0), 0.222, 0.01, X90, 24, 0)]
    for i in range(5):
        for k in (-0.13, 0.13):
            a = i / 5 * 2 * PI; b_ = a + k * 1.25; H.append(along(GUN, (0.13 * s, 0.05 * math.cos(a + k * 2.5), 0.05 * math.sin(a + k * 2.5)), (0.165 * s, 0.24 * math.cos(b_), 0.24 * math.sin(b_)), 0.0165, 6, 0.0135))
        b_ = a + PI / 5; H.append(tube(POLISH, (0.153 * s, 0.05 * math.cos(b_), 0.05 * math.sin(b_)), 0.009, 0.014, X90, 6, 0))
rim = job(merge('cerchio', H), None, 'classico', ('copertone',))

for o_, k in ((tyre, 1.75), (rim, 1.15), (lp, 1.25), (ln, 1.15), (rear, 0.72), (frame_, 0.62), (lt, 0.6), (lq, 0.7), (steer, 0.8), (lw, 0.8)): o_['peso'] = k
say('triangoli', {j[0].name: sum(len(f.vertices) - 2 for f in j[0].data.polygons) for j in JOBS})
if OPT.get('prova'):
    # Le foto del modello pieno, senza stampa: ruote e volante al loro posto.
    for j in JOBS: (j[1] and setattr(j[0], 'hide_render', True))
    def copy(o, at, k=1.0, rot=(0, 0, 0)): q = o.copy(); q.data = o.data.copy(); S.collection.objects.link(q); q.hide_render = False; return place(q, at, rot, (k, k, k))
    for x_, y_, z_, k in ((1, 0.43, 1.2, 1), (-1, 0.43, 1.2, 1), (1.08, 0.47, -1.1, 1.09), (-1.08, 0.47, -1.1, 1.09)): copy(ht, (x_, y_, z_), k); copy(rim, (x_, y_, z_), k)
    copy(steer, (0, 1.05, 0.5), 1, (-0.8, 0, 0)); [setattr(o, 'hide_render', True) for o in (ht, rim, steer, tyre)]
    N, L, d = nodes(BODY); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; sp = N.new('ShaderNodeSeparateXYZ'); L.new(d['orm'], sp.inputs[0]); L.new(sp.outputs[0], mx.inputs[0]); L.new(d['col'], mx.inputs[6]); mx.inputs[7].default_value = (*lin('#e01b24'), 1); L.new(mx.outputs[2], d['bs'].node.inputs['Base Color']); d['bs'].node.inputs['Coat Weight'].default_value = 1
    bpy.ops.mesh.primitive_plane_add(size=60); fl = bpy.context.active_object; fm = bpy.data.materials.new('terra'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.09, 0.095, 0.11, 1); fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.45; fl.data.materials.append(fm)
    W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (0.32, 0.38, 0.48, 1); W.node_tree.nodes['Background'].inputs[1].default_value = 0.7
    for at, e_, sz in (((4, 6, 3), 700, 4), ((-5, 4, -2), 380, 5), ((0, 7, -5), 520, 5)): l_ = bpy.data.lights.new('l', 'AREA'); l_.energy = e_; l_.size = sz; o = bpy.data.objects.new('l', l_); S.collection.objects.link(o); o.location = G(*at); o.rotation_euler = (Vector((0, 0, 0.5)) - Vector(G(*at))).to_track_quat('-Z', 'Y').to_euler()
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; cam.lens = 60; S.cycles.samples = 40; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 1100, 720; S.view_settings.view_transform = 'AgX'; S.render.image_settings.file_format = 'PNG'; S.render.threads = int(OPT.get('fili', 4))
    for nm, at, to in (('davanti', (4.2, 2.3, 6.2), (0, 0.55, 0.1)), ('dietro', (-3.2, 2.4, -6.6), (0, 0.62, -0.3)), ('fianco', (8, 1.5, 0.6), (0, 0.6, 0.1)), ('motore', (0.9, 1.9, -4.4), (0, 0.72, -1.4))):
        if OPT.get('foto') and nm not in OPT['foto'].split(','): continue
        co.location = G(*at); co.rotation_euler = (Vector(G(*to)) - Vector(G(*at))).to_track_quat('-Z', 'Y').to_euler(); S.render.filepath = os.path.join(OPT['prova'], nm + '.png'); bpy.ops.render.render(write_still=True); say(nm)
    sys.exit()
triangles(); stamp('classico')
deliver('classico', [pack('Scocca', ['muso', 'ala', 'fianchi', 'parafanghi', 'telaio', 'guscio', 'imbottitura']), pack('Motore', ['motore', 'scarichi']), pack('Volante', ['volante']), pack('Ruota', ['copertone', 'cerchio'])])
