# Icone 3D degli oggetti di Formula Folle, modellate e renderizzate in Blender (Cycles, stile Mario Kart).
# Uso:
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P modelli/icone_oggetti.py
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P modelli/icone_oggetti.py -- turbo banana lato=320 campioni=64
#   Opzioni: lato=320  campioni=64  out=src/img  blend=/percorso/file.blend  tavola=/percorso/anteprima.png
import bpy, bmesh, math, os, sys, time
import numpy as np
import openvdb as vdb
from mathutils import Vector, Euler, Matrix

PI = math.pi
TAU = 2 * PI

ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OPT = dict(a.split('=', 1) for a in ARG if '=' in a)
WHAT = [a for a in ARG if '=' not in a]

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = OPT.get('out') or os.path.join(HERE, '..', 'src', 'img')
os.makedirs(OUT_DIR, exist_ok=True)
SIZE = int(OPT.get('lato', 320))
SAMPLES = int(OPT.get('campioni', 64))
BLEND_OUT = OPT.get('blend', '')
SHEET_OUT = OPT.get('tavola', '')

T0 = time.time()
say = lambda *a: print(f'[{time.time() - T0:5.1f}s]', *a, flush=True)


def srgb_to_lin(h):
    h = h.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92)
    return tuple(out)


# ------------------------------------------------------------------ scena & luci da studio Mario Kart
def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = SAMPLES
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    s.cycles.diffuse_bounces = 3
    s.cycles.glossy_bounces = 4
    s.cycles.transmission_bounces = 6
    s.cycles.transparent_max_bounces = 6
    s.render.resolution_x = SIZE
    s.render.resolution_y = SIZE
    s.render.resolution_percentage = 100
    s.render.film_transparent = True
    s.render.image_settings.file_format = 'WEBP'
    s.render.image_settings.color_mode = 'RGBA'
    s.render.image_settings.quality = 92
    # Color management saturo, contrastato e lucido (stile Mario Kart 8 / Tour)
    s.view_settings.view_transform = 'AgX'
    try:
        s.view_settings.look = 'AgX - Punchy'
    except Exception:
        s.view_settings.look = 'None'
    s.view_settings.exposure = -0.35

    # Mondo studio morbido per riflessi curvi sui clearcoat senza lavare via i colori
    w = bpy.data.worlds.new('Studio')
    s.world = w
    w.use_nodes = True
    N, L = w.node_tree.nodes, w.node_tree.links
    N.clear()
    out = N.new('ShaderNodeOutputWorld')
    bg = N.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = 0.36
    tc = N.new('ShaderNodeTexCoord')
    sep = N.new('ShaderNodeSeparateXYZ')
    ramp = N.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (0.09, 0.13, 0.24, 1.0)
    el[1].position, el[1].color = 0.50, (0.55, 0.68, 0.90, 1.0)
    e2 = ramp.color_ramp.elements.new(0.78)
    e2.color = (1.0, 0.98, 0.94, 1.0)
    e3 = ramp.color_ramp.elements.new(1.0)
    e3.color = (0.62, 0.78, 1.0, 1.0)
    L.new(tc.outputs['Generated'], sep.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange')
    mr.inputs[1].default_value = -0.45
    mr.inputs[2].default_value = 0.9
    L.new(sep.outputs['Z'], mr.inputs[0])
    L.new(mr.outputs[0], ramp.inputs['Fac'])
    L.new(ramp.outputs['Color'], bg.inputs['Color'])
    L.new(bg.outputs['Background'], out.inputs['Surface'])

    # Studio 4-point rig bilanciato (camera su -Y che guarda +Y, Z alto)
    def area(name, loc, target, energy, sx, sy, color='#ffffff', spread=1.35):
        ld = bpy.data.lights.new(name, 'AREA')
        ld.shape = 'RECTANGLE'
        ld.size = sx
        ld.size_y = sy
        ld.energy = energy
        ld.color = srgb_to_lin(color)
        if hasattr(ld, 'spread'):
            ld.spread = spread
        lo = bpy.data.objects.new(name, ld)
        s.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        return lo

    # Key light: riflesso glossy netto in alto a sinistra, ombre ricche e colorate
    area('Key', (-3.0, -4.4, 3.6), (0, 0, 0), 210, 2.2, 1.8, '#fff7eb', 1.3)
    # Fill light: morbida e fredda a destra per volume plastico
    area('Fill', (3.8, -3.2, 0.8), (0, 0, 0), 58, 3.2, 2.6, '#b8dcff', 1.8)
    # Rim light: stacco luminoso netto sui bordi stile Nintendo
    area('Rim', (2.6, 3.6, 3.3), (0, 0, 0), 290, 2.2, 1.8, '#ffffff', 1.1)
    # Rim secondario caldo sinistro
    area('RimL', (-3.1, 2.6, -0.5), (0, 0, 0), 95, 2.4, 1.8, '#ffe2b8', 1.4)
    # Leggero bounce dal basso
    area('Bounce', (0.0, -2.0, -3.8), (0, 0, 0), 34, 3.8, 3.8, '#dce8ff', 2.0)

    cam_d = bpy.data.cameras.new('Cam')
    cam_d.lens = 72
    cam_d.sensor_width = 36
    cam_o = bpy.data.objects.new('Cam', cam_d)
    s.collection.objects.link(cam_o)
    s.camera = cam_o
    return s, cam_o


# ------------------------------------------------------------------ libreria materiali Mario Kart
def make_enamel(name, hex_col, rough=0.16, coat=1.0, coat_rough=0.04, metal=0.0, sub=0.03, emit=0.0, rim_hex=None, rim_amt=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    N.clear()
    out = N.new('ShaderNodeOutputMaterial')
    bs = N.new('ShaderNodeBsdfPrincipled')
    base = (*srgb_to_lin(hex_col), 1.0)
    if rim_hex and rim_amt > 0:
        lw = N.new('ShaderNodeLayerWeight')
        lw.inputs['Blend'].default_value = 0.28
        mix = N.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.inputs[6].default_value = base
        mix.inputs[7].default_value = (*srgb_to_lin(rim_hex), 1.0)
        mul = N.new('ShaderNodeMath')
        mul.operation = 'MULTIPLY'
        mul.inputs[1].default_value = rim_amt
        L.new(lw.outputs['Facing'], mul.inputs[0])
        L.new(mul.outputs[0], mix.inputs['Factor'])
        L.new(mix.outputs[2], bs.inputs['Base Color'])
    else:
        bs.inputs['Base Color'].default_value = base
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metal
    if 'Coat Weight' in bs.inputs:
        bs.inputs['Coat Weight'].default_value = coat
        bs.inputs['Coat Roughness'].default_value = coat_rough
    if 'Subsurface Weight' in bs.inputs and sub > 0:
        bs.inputs['Subsurface Weight'].default_value = sub
        bs.inputs['Subsurface Scale'].default_value = 0.04
    if emit > 0 and 'Emission Strength' in bs.inputs:
        bs.inputs['Emission Color'].default_value = base
        bs.inputs['Emission Strength'].default_value = emit
    L.new(bs.outputs[0], out.inputs[0])
    return m


def make_glow(name, core_hex, edge_hex=None, strength=3.6):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    N.clear()
    out = N.new('ShaderNodeOutputMaterial')
    em = N.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = strength
    if edge_hex:
        lw = N.new('ShaderNodeLayerWeight')
        lw.inputs['Blend'].default_value = 0.45
        mix = N.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.inputs[6].default_value = (*srgb_to_lin(core_hex), 1.0)
        mix.inputs[7].default_value = (*srgb_to_lin(edge_hex), 1.0)
        L.new(lw.outputs['Facing'], mix.inputs['Factor'])
        L.new(mix.outputs[2], em.inputs['Color'])
    else:
        em.inputs['Color'].default_value = (*srgb_to_lin(core_hex), 1.0)
    L.new(em.outputs[0], out.inputs[0])
    return m


def make_crystal(name, core_hex, rim_hex, rough=0.05, emit=0.28):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    N.clear()
    out = N.new('ShaderNodeOutputMaterial')
    bs = N.new('ShaderNodeBsdfPrincipled')
    lw = N.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.42
    mix = N.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs[6].default_value = (*srgb_to_lin(core_hex), 1.0)
    mix.inputs[7].default_value = (*srgb_to_lin(rim_hex), 1.0)
    L.new(lw.outputs['Facing'], mix.inputs['Factor'])
    L.new(mix.outputs[2], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = 0.14
    if 'Coat Weight' in bs.inputs:
        bs.inputs['Coat Weight'].default_value = 1.0
        bs.inputs['Coat Roughness'].default_value = 0.02
    if 'Emission Color' in bs.inputs and emit > 0:
        L.new(mix.outputs[2], bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value = emit
    L.new(bs.outputs[0], out.inputs[0])
    return m


def make_vcol_enamel(name, rough=0.16, coat=1.0, coat_rough=0.04, sub=0.04, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    N.clear()
    out = N.new('ShaderNodeOutputMaterial')
    bs = N.new('ShaderNodeBsdfPrincipled')
    at = N.new('ShaderNodeAttribute')
    at.attribute_name = 'Col'
    L.new(at.outputs['Color'], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = rough
    if 'Coat Weight' in bs.inputs:
        bs.inputs['Coat Weight'].default_value = coat
        bs.inputs['Coat Roughness'].default_value = coat_rough
    if 'Subsurface Weight' in bs.inputs and sub > 0:
        bs.inputs['Subsurface Weight'].default_value = sub
        bs.inputs['Subsurface Scale'].default_value = 0.04
    if emit > 0 and 'Emission Color' in bs.inputs:
        L.new(at.outputs['Color'], bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value = emit
    L.new(bs.outputs[0], out.inputs[0])
    return m


# ------------------------------------------------------------------ geometria & helper 3D
def link(obj, mat=None, smooth=True):
    bpy.context.scene.collection.objects.link(obj)
    if mat is not None:
        obj.data.materials.clear()
        obj.data.materials.append(mat)
    if smooth and obj.type == 'MESH' and len(obj.data.polygons):
        obj.data.polygons.foreach_set('use_smooth', [True] * len(obj.data.polygons))
    return obj


def set_xform(o, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    o.location = loc
    o.rotation_euler = rot
    o.scale = scale
    return o


def rotate_group(objs, rot_xyz):
    """Applica una rotazione d'insieme a `objs` preservando location/rotation/scale di ciascun pezzo."""
    bpy.context.view_layer.update()
    pivot = Euler(rot_xyz, 'XYZ').to_matrix().to_4x4()
    for o in objs:
        o.matrix_world = pivot @ o.matrix_world
    bpy.context.view_layer.update()


def mesh_from_bm(name, bm, mat, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    set_xform(o, loc, rot, scale)
    return link(o, mat, smooth)


def sphere(name, mat, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), seg=32, ring=20):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=1.0)
    return mesh_from_bm(name, bm, mat, loc, rot, scale)


def cyl(name, mat, r1, r2, h, loc=(0, 0, 0), rot=(0, 0, 0), seg=32, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h)
    if bevel > 0:
        edges = [e for e in bm.edges if e.calc_face_angle(0) > 0.7]
        if edges:
            bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=3, profile=0.5, affect='EDGES')
    return mesh_from_bm(name, bm, mat, loc, rot)


def rbox(name, mat, size=(1, 1, 1), bevel=0.08, seg=4, loc=(0, 0, 0), rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * 0.45), segments=seg, profile=0.5, affect='EDGES')
    return mesh_from_bm(name, bm, mat, loc, rot)


def torus_obj(name, mat, major=1.0, minor=0.2, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), maj_seg=48, min_seg=20):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=maj_seg, minor_segments=min_seg)
    o = bpy.context.active_object
    o.name = name
    set_xform(o, loc, rot, scale)
    o.data.materials.clear()
    o.data.materials.append(mat)
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    return o


def lathe_z(name, prof, mat, seg=40, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    """Profilo [(r, z), ...] ruotato attorno all'asse Z."""
    bm = bmesh.new()
    rings = []
    for r, z in prof:
        if r <= 1e-5:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(i / seg * TAU), r * math.sin(i / seg * TAU), z)) for i in range(seg)])
    for j in range(len(rings) - 1):
        a, b = rings[j], rings[j + 1]
        if len(a) == 1 and len(b) > 1:
            for i in range(seg):
                bm.faces.new((a[0], b[(i + 1) % seg], b[i]))
        elif len(b) == 1 and len(a) > 1:
            for i in range(seg):
                bm.faces.new((a[i], a[(i + 1) % seg], b[0]))
        elif len(a) > 1 and len(b) > 1:
            for i in range(seg):
                bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    return mesh_from_bm(name, bm, mat, loc, rot, scale)


def extrude_poly_2d(name, pts_2d, depth, mat, bevel=0.05, bevel_seg=4, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    """Poligono 2D nel piano XZ, estruso lungo Y con bevel bombato."""
    c = bpy.data.curves.new(name, 'CURVE')
    c.dimensions = '2D'
    c.fill_mode = 'BOTH'
    c.extrude = depth * 0.5
    c.bevel_depth = bevel
    c.bevel_resolution = bevel_seg
    sp = c.splines.new('POLY')
    sp.use_cyclic_u = True
    sp.points.add(len(pts_2d) - 1)
    for i, (x, z) in enumerate(pts_2d):
        sp.points[i].co = (x, z, 0, 1)
    o = bpy.data.objects.new(name, c)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    bpy.data.curves.remove(c)
    me.transform(Matrix.Rotation(PI / 2, 4, 'X'))
    mo = bpy.data.objects.new(name, me)
    set_xform(mo, loc, rot, scale)
    return link(mo, mat, True)


def tube_curve(name, pts, radii, mat, seg=18, closed=False, poly=False, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Tubo 3D liscio (NURBS) o spigoloso/elettrico (`poly=True`) con raggio variabile."""
    c = bpy.data.curves.new(name, 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = 1.0
    c.bevel_resolution = max(3, seg // 4)
    c.resolution_u = 16
    c.use_fill_caps = not closed
    sp = c.splines.new('POLY' if poly else 'NURBS')
    sp.points.add(len(pts) - 1)
    sp.use_cyclic_u = closed
    if not poly:
        sp.use_endpoint_u = not closed
        sp.order_u = min(4, len(pts))
    for i, p in enumerate(pts):
        sp.points[i].co = (p[0], p[1], p[2], 1.0)
        sp.points[i].radius = radii[i] if isinstance(radii, (list, tuple)) else radii
    o = bpy.data.objects.new(name, c)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    bpy.data.curves.remove(c)
    mo = bpy.data.objects.new(name, me)
    set_xform(mo, loc, rot)
    return link(mo, mat, True)


def star3d(name, r_out, r_in, thick, mat, n=5, loc=(0, 0, 0), rot=(0, 0, 0)):
    pts = []
    for i in range(n * 2):
        a = i / (n * 2) * TAU + PI / 2
        r = r_out if i % 2 == 0 else r_in
        pts.append((r * math.cos(a), r * math.sin(a)))
    return extrude_poly_2d(name, pts, thick * 0.45, mat, bevel=thick * 0.35, bevel_seg=4, loc=loc, rot=rot)


def sparkle4(name, r, thick, mat, loc=(0, 0, 0), rot=(0, 0, 0)):
    return star3d(name, r, r * 0.24, thick, mat, n=4, loc=loc, rot=rot)


# ------------------------------------------------------------------ SDF OpenVDB helpers (Blender X, Y, Z)
def smin(a, b, k=0.12):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0.0, 1.0)
    return b * (1.0 - h) + a * h - k * h * (1.0 - h)


def sd_ell(p, c, r):
    q = [(p[i] - c[i]) / r[i] for i in range(3)]
    k0 = np.sqrt(q[0] ** 2 + q[1] ** 2 + q[2] ** 2) + 1e-6
    k1 = np.sqrt((q[0] / r[0]) ** 2 + (q[1] / r[1]) ** 2 + (q[2] / r[2]) ** 2) + 1e-6
    return k0 * (k0 - 1.0) / k1


def sd_cap(p, a, b, ra, rb):
    pa = [p[i] - a[i] for i in range(3)]
    ba = [b[i] - a[i] for i in range(3)]
    denom = ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2 + 1e-8
    h = np.clip((pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / denom, 0.0, 1.0)
    dx, dy, dz = pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h
    return np.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h)


def sculpt_vdb(name, fn, lo, hi, vox, mat, color_fn=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    n = [int((hi[i] - lo[i]) / vox) + 1 for i in range(3)]
    p = np.meshgrid(*[np.linspace(lo[i], lo[i] + (n[i] - 1) * vox, n[i], dtype=np.float32) for i in range(3)], indexing='ij')
    d = fn(p).astype(np.float32)
    band = vox * 4.0
    g = vdb.FloatGrid(band)
    g.copyFromArray(np.clip(d, -band, band))
    pts, quads = g.convertToQuads(0.0)
    pts = np.asarray(pts, np.float32) * vox + np.array(lo, np.float32)
    me = bpy.data.meshes.new(name)
    me.from_pydata(pts.tolist(), [], quads.tolist())
    me.update()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    if color_fn is not None:
        co = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3)
        cols = color_fn((co[:, 0], co[:, 1], co[:, 2]))
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        rgba = np.concatenate([cols, np.ones((len(cols), 1), np.float32)], axis=1)
        ca.data.foreach_set('color', rgba.ravel())
    o = bpy.data.objects.new(name, me)
    set_xform(o, loc, rot)
    return link(o, mat, True)


def mk_eye_pair(prefix, cx, y, z, sep, r, yaw=0.18, angry=0.0, glowing=False, brow_hex='#4a1c08'):
    """Occhi Mario Kart (angry > 0 = sopracciglia a V agguerrite/furbe, angry < 0 = spaventate)."""
    objs = []
    m_white = make_glow(prefix + '_ew', '#ffffff', '#cdeaff', 2.8) if glowing else make_enamel(prefix + '_ew', '#ffffff', 0.08, 1.0, 0.02)
    m_pupil = make_enamel(prefix + '_ep', '#08090d', 0.04, 1.0, 0.02)
    m_shine = make_glow(prefix + '_es', '#ffffff', strength=3.4)
    m_brow = make_enamel(prefix + '_br', brow_hex, 0.22, 0.8) if angry != 0 and not glowing else None
    for s in (-1, 1):
        ex = cx + s * sep
        if glowing:
            # Sguardo fiero a V verso il centro: in Blender attorno a Y, rotazione positiva inclina +X verso -Z!
            # Quindi per occhio destro (s=+1) vogliamo lato interno (-X) basso -> rot_y NEGATIVA!
            objs.append(sphere(f'{prefix}_g{s}', m_white, (ex, y, z), (r * 0.92, r * 0.36, r * 1.24), (0, -s * angry * 0.32, -s * yaw)))
        else:
            objs.append(sphere(f'{prefix}_w{s}', m_white, (ex, y, z), (r, r * 0.44, r * 1.32), (0, 0, -s * yaw)))
            objs.append(sphere(f'{prefix}_p{s}', m_pupil, (ex - s * r * 0.08, y - r * 0.34, z - r * 0.04), (r * 0.62, r * 0.30, r * 0.88), (0, 0, -s * yaw)))
            objs.append(sphere(f'{prefix}_s{s}', m_shine, (ex - r * 0.22, y - r * 0.58, z + r * 0.36), (r * 0.22, r * 0.14, r * 0.24)))
        if m_brow is not None:
            # rot_y = -s * angry * 0.36 -> per angry > 0, il lato verso il naso scende a V!
            objs.append(rbox(f'{prefix}_b{s}', m_brow, (r * 2.25, r * 0.55, r * 0.48), r * 0.18, 3, (ex, y - r * 0.36, z + r * 1.24), (0, -s * angry * 0.36, -s * yaw)))
    return objs


# ------------------------------------------------------------------ 14 MODELLI 3D DEGLI OGGETTI

def build_turbo():
    """Saetta d'oro 3D lucida con doppi mini-reattori cromati e fiamme turbo."""
    objs = []
    gold = make_enamel('turbo_gold', '#ffaa00', 0.14, 1.0, 0.03, metal=0.30, rim_hex='#ffe84a', rim_amt=0.50)
    chrome = make_enamel('turbo_chrome', '#c4d0e2', 0.14, 0.9, 0.04, metal=0.96)
    dark = make_enamel('turbo_dark', '#1c2230', 0.30, 0.6, 0.08, metal=0.80)
    crimson = make_enamel('turbo_red', '#e01422', 0.15, 1.0, 0.04)
    flame_in = make_glow('turbo_fin', '#fff8c0', '#ffaa10', 4.4)
    flame_out = make_glow('turbo_fout', '#ff7c08', '#e82200', 3.0)
    spark = make_glow('turbo_sp', '#fff080', '#ffaa00', 4.2)

    bolt_pts = [
        (0.24, 1.12), (-0.68, 0.04), (-0.06, 0.04),
        (-0.48, -1.12), (0.72, 0.14), (0.12, 0.14),
    ]
    objs.append(extrude_poly_2d('bolt', bolt_pts, 0.34, gold, bevel=0.085, bevel_seg=5, loc=(0, 0, 0.06), rot=(0.08, -0.10, -0.22)))

    # Doppi mini-reattori cromati con fiamma incandescente
    for sx, sy, sz in ((-0.46, -0.22, -0.40), (0.12, -0.28, -0.48)):
        rot_j = (0.26, 1.24, -0.32)
        prof = [
            (0.0, -0.36), (0.20, -0.34), (0.25, -0.10), (0.25, 0.24),
            (0.22, 0.30), (0.17, 0.30), (0.16, 0.14), (0.0, 0.14),
        ]
        objs.append(lathe_z('jet', prof, chrome, 32, (sx, sy, sz), rot_j))
        objs.append(torus_obj('jet_band', crimson, 0.255, 0.038, (sx, sy, sz), rot_j))
        objs.append(cyl('jet_cone', dark, 0.095, 0.015, 0.18, (sx - 0.18, sy - 0.06, sz - 0.07), rot_j))
        f_prof = [(0.0, 0.0), (0.19, 0.12), (0.14, 0.48), (0.05, 0.80), (0.0, 0.96)]
        objs.append(lathe_z('flame_o', f_prof, flame_out, 22, (sx + 0.32, sy + 0.10, sz + 0.09), rot_j))
        fi_prof = [(0.0, 0.0), (0.11, 0.09), (0.07, 0.36), (0.0, 0.58)]
        objs.append(lathe_z('flame_i', fi_prof, flame_in, 18, (sx + 0.30, sy + 0.09, sz + 0.08), rot_j))

    for loc, r in (((0.74, -0.16, 0.56), 0.16), ((-0.74, -0.14, -0.12), 0.12), ((0.64, -0.22, -0.18), 0.11)):
        objs.append(sparkle4('sp', r, 0.05, spark, loc))
    return objs


def build_banana():
    """Buccia di banana Mario Kart: collo alto giallo lucido con occhi furbi e 4 petali bicolore."""
    objs = []
    vcol_mat = make_vcol_enamel('ban_mat', rough=0.16, coat=1.0, coat_rough=0.04, sub=0.05)
    skin = np.array(srgb_to_lin('#ffc800'), np.float32)
    pulp = np.array(srgb_to_lin('#fff0a8'), np.float32)
    tip = np.array(srgb_to_lin('#5c3808'), np.float32)
    green_top = np.array(srgb_to_lin('#98b80c'), np.float32)

    bm = bmesh.new()
    # 4 petali che si aprono dalla metà inferiore (z = 0.22) così il collo con gli occhi resta tutto ben visibile!
    peels = [
        (-2.28, 1.08, 0.34),
        (-0.84, 1.18, 0.38),
        (0.84, 1.18, 0.38),
        (2.28, 1.08, 0.34),
    ]
    N_U, N_V = 22, 8
    vert_cols = []
    for ang, reach, width in peels:
        for side_idx, thick_off in enumerate((-0.036, 0.036)):
            grid = []
            for iu in range(N_U + 1):
                u = iu / N_U
                r = 0.24 + reach * (u ** 1.15)
                # Scende morbido dal collo e si arriccia bene in su alle punte!
                z = 0.26 - 0.88 * (u ** 1.25) + 0.56 * (max(0.0, u - 0.50) / 0.50) ** 2.0
                w = (0.14 + width * math.sin(min(1.0, u * 0.90 + 0.10) * PI)) * (1.0 - 0.58 * (u ** 2.2))
                row = []
                for iv in range(N_V + 1):
                    v = (iv / N_V) * 2.0 - 1.0
                    cup = 0.08 * (v * v) * (0.3 + 0.7 * u)
                    local_r = r - cup * 0.2
                    # side_idx == 1 è il lato SUPERIORE (interno crema quando il petalo si apre a terra!)
                    # side_idx == 0 è il lato INFERIORE/ESTERNO (buccia gialla lucida!)
                    local_z = z + cup + thick_off * (0.45 + 0.55 * (1.0 - u))
                    ca, sa = math.cos(ang), math.sin(ang)
                    x = ca * local_r - sa * (v * w)
                    y = sa * local_r + ca * (v * w)
                    vert = bm.verts.new((x, y, local_z))
                    row.append(vert)
                    if side_idx == 1:
                        # Interno crema morbido con bordi gialli
                        col = pulp * (1.0 - 0.45 * abs(v)) + skin * (0.45 * abs(v))
                    else:
                        col = skin.copy()
                    if u > 0.84:
                        t = (u - 0.84) / 0.16
                        col = col * (1 - t) + tip * t
                    vert_cols.append(col)
                grid.append(row)
            for iu in range(N_U):
                for iv in range(N_V):
                    v00, v10 = grid[iu][iv], grid[iu + 1][iv]
                    v11, v01 = grid[iu + 1][iv + 1], grid[iu][iv + 1]
                    if side_idx == 1:
                        bm.faces.new((v00, v10, v11, v01))
                    else:
                        bm.faces.new((v00, v01, v11, v10))

    # Collo pieno e paffuto della banana (giallo oro vivo con sfumatura verde-oliva in cima!)
    neck_prof = [
        (0.0, -0.32), (0.34, -0.30), (0.44, -0.05), (0.46, 0.25),
        (0.42, 0.58), (0.33, 0.86), (0.20, 1.06), (0.12, 1.18), (0.0, 1.20),
    ]
    objs.append(lathe_z('ban_neck', neck_prof, make_enamel('ban_y', '#ffc600', 0.14, 1.0, 0.03, sub=0.05, rim_hex='#fff066', rim_amt=0.35), 40))

    # Picciolo marrone-oliva in cima
    stem_m = make_enamel('ban_stem', '#5e3c0c', 0.36, 0.4)
    objs.append(tube_curve('ban_stem', [(0, 0, 1.10), (0.02, -0.02, 1.32), (0.09, -0.04, 1.46)], [0.115, 0.09, 0.105], stem_m))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('ban_peels')
    bm.to_mesh(me)
    bm.free()
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    rgba = np.concatenate([np.array(vert_cols, np.float32), np.ones((len(vert_cols), 1), np.float32)], axis=1)
    ca.data.foreach_set('color', rgba.ravel())
    objs.append(link(bpy.data.objects.new('ban_peels', me), vcol_mat, True))

    # Occhi Mario Kart super riconoscibili (ovali neri lucidi con puntino bianco!) + sorrisetto
    m_pup = make_enamel('ban_ep', '#08090c', 0.04, 1.0, 0.02)
    m_sh = make_glow('ban_sh', '#ffffff', strength=3.4)
    for s in (-1, 1):
        objs.append(sphere(f'ban_e{s}', m_pup, (s * 0.16, -0.405, 0.62), (0.078, 0.055, 0.14), (0, 0, -s * 0.25)))
        objs.append(sphere(f'ban_s{s}', m_sh, (s * 0.16 - 0.022, -0.46, 0.675), (0.028, 0.022, 0.038)))
    smile_m = make_enamel('ban_sm', '#5a3206', 0.20, 0.8)
    objs.append(tube_curve('ban_smile', [(-0.13, -0.435, 0.42), (0.0, -0.465, 0.365), (0.13, -0.435, 0.42)], 0.022, smile_m))

    rotate_group(objs, (0.16, 0.0, -0.18))
    return objs


def build_razzo():
    """Razzo da corsa Mario Kart rosso/oro/panna con occhi agguerriti stile Bullet Bill e fiamma turbo."""
    objs = []
    red = make_enamel('rz_red', '#e4161e', 0.14, 1.0, 0.03, rim_hex='#ff5840', rim_amt=0.35)
    cream = make_enamel('rz_cream', '#fff4d8', 0.16, 1.0, 0.03)
    gold = make_enamel('rz_gold', '#ffb800', 0.15, 1.0, 0.03, metal=0.35)
    dark = make_enamel('rz_dark', '#1e2430', 0.28, 0.6, 0.08, metal=0.85)
    glass = make_crystal('rz_glass', '#0ca8ff', '#aef2ff', 0.04, 0.30)
    flame_o = make_glow('rz_fo', '#ff7808', '#e82000', 3.4)
    flame_i = make_glow('rz_fi', '#fff8be', '#ffc010', 4.8)

    body_prof = [
        (0.0, -0.82), (0.28, -0.80), (0.44, -0.44), (0.49, 0.06),
        (0.45, 0.46), (0.40, 0.56), (0.0, 0.56),
    ]
    nose_prof = [
        (0.0, 0.52), (0.41, 0.52), (0.34, 0.82), (0.21, 1.08),
        (0.08, 1.24), (0.0, 1.28),
    ]
    noz_prof = [
        (0.0, -0.78), (0.22, -0.78), (0.33, -1.04), (0.26, -1.04), (0.18, -0.84), (0.0, -0.84),
    ]
    objs.append(lathe_z('rz_body', body_prof, red, 44))
    objs.append(lathe_z('rz_nose', nose_prof, cream, 44))
    objs.append(torus_obj('rz_ring', gold, 0.42, 0.058, (0, 0, 0.52)))
    objs.append(lathe_z('rz_noz', noz_prof, dark, 32))

    fin_pts = [(0.34, -0.18), (0.90, -0.68), (0.88, -0.96), (0.32, -0.74)]
    for i in range(4):
        ang = i * PI / 2 + PI / 4
        f = extrude_poly_2d(f'rz_fin{i}', fin_pts, 0.09, gold, bevel=0.035, bevel_seg=3)
        f.rotation_euler = (0, 0, ang)
        objs.append(f)

    # Oblò azzurro in basso + occhi agguerriti sopra!
    objs.append(torus_obj('rz_port_r', gold, 0.16, 0.038, (0, -0.47, -0.22), (PI / 2, 0, 0)))
    objs.append(sphere('rz_port_g', glass, (0, -0.46, -0.22), (0.15, 0.075, 0.15)))

    objs += mk_eye_pair('rz_eye', 0.0, -0.45, 0.22, 0.18, 0.12, yaw=0.34, angry=1.0, brow_hex='#6b0a10')

    fo = lathe_z('rz_flame_o', [(0.0, 0.0), (0.28, -0.16), (0.22, -0.56), (0.08, -0.96), (0.0, -1.18)], flame_o, 28, (0, 0, -0.98))
    fi = lathe_z('rz_flame_i', [(0.0, 0.0), (0.16, -0.12), (0.11, -0.46), (0.0, -0.76)], flame_i, 22, (0, 0, -0.98))
    objs += [fo, fi]

    # Inclinazione eroica in diagonale (punta verso alto-destra, faccia verso la camera!)
    rotate_group(objs, (0.14, 0.68, -0.22))
    return objs


def build_scudo():
    """Scudo olografico azzurro-ciano cristallino con bordo cromato e stella dorata al centro."""
    objs = []
    chrome = make_enamel('sc_chr', '#c8daf0', 0.12, 1.0, 0.03, metal=0.95)
    crystal = make_crystal('sc_crys', '#0088f5', '#6ce4ff', 0.04, 0.30)
    deep = make_enamel('sc_deep', '#073cb8', 0.14, 1.0, 0.04, metal=0.22, emit=0.14)
    gold = make_enamel('sc_gold', '#ffba00', 0.12, 1.0, 0.03, metal=0.55, emit=0.18)
    spark = make_glow('sc_sp', '#ffffff', '#4ad8ff', 4.0)

    outer = [
        (0.0, 1.08), (0.52, 0.94), (0.94, 0.72), (0.92, 0.16),
        (0.76, -0.38), (0.42, -0.82), (0.0, -1.10),
        (-0.42, -0.82), (-0.76, -0.38), (-0.92, 0.16), (-0.94, 0.72), (-0.52, 0.94),
    ]
    inner = [(x * 0.80, z * 0.80) for x, z in outer]

    objs.append(extrude_poly_2d('sc_rim', outer, 0.24, chrome, bevel=0.09, bevel_seg=5, loc=(0, 0.04, 0)))
    objs.append(extrude_poly_2d('sc_core', inner, 0.28, crystal, bevel=0.085, bevel_seg=5, loc=(0, -0.05, 0)))
    objs.append(extrude_poly_2d('sc_back', [(x * 0.60, z * 0.60) for x, z in outer], 0.16, deep, bevel=0.05, bevel_seg=3, loc=(0, -0.14, 0)))
    objs.append(star3d('sc_star', 0.48, 0.22, 0.22, gold, 5, (0, -0.25, 0.04)))
    for loc, r in (((-0.78, -0.26, 0.74), 0.19), ((0.84, -0.20, -0.24), 0.14), ((0.44, -0.28, 0.82), 0.11)):
        objs.append(sparkle4('sc_sp', r, 0.05, spark, loc))

    rotate_group(objs, (0.12, 0.0, -0.22))
    return objs


def build_bomba():
    """Bob-omba blu-notte lucida con fascia rossa, miccia a corda accesa e occhi bianchi luminosi."""
    objs = []
    navy = make_enamel('bm_navy', '#131d36', 0.11, 1.0, 0.03, metal=0.28, rim_hex='#3b6fd4', rim_amt=0.45)
    red = make_enamel('bm_red', '#e81828', 0.15, 1.0, 0.03)
    chrome = make_enamel('bm_chr', '#c6d0de', 0.16, 0.9, 0.04, metal=0.95)
    rope = make_enamel('bm_rope', '#ba8644', 0.50, 0.2)
    spark_core = make_glow('bm_sc', '#ffffff', '#ffda28', 5.2)
    spark_out = make_glow('bm_so', '#ff8008', '#e61e00', 3.6)

    objs.append(sphere('bm_body', navy, (0, 0, -0.08), (0.94, 0.94, 0.94), seg=44, ring=28))
    objs.append(torus_obj('bm_belt', red, 0.925, 0.088, (0, 0, -0.14), (0.14, -0.06, 0)))
    objs.append(cyl('bm_cap', chrome, 0.34, 0.31, 0.26, (0.04, 0.0, 0.84), (0.0, 0.12, 0), 36, 0.045))
    objs.append(torus_obj('bm_lip', chrome, 0.32, 0.052, (0.05, 0.0, 0.95), (0.0, 0.12, 0)))

    fuse_pts = [(0.05, 0.0, 0.95), (0.12, -0.04, 1.24), (0.36, -0.06, 1.42), (0.64, -0.04, 1.36)]
    objs.append(tube_curve('bm_fuse', fuse_pts, 0.08, rope, 16))
    for k in range(10):
        t = k / 9.0
        px = 0.05 + 0.58 * t + 0.08 * math.sin(t * PI)
        pz = 0.95 + 0.44 * math.sin(t * 1.95)
        objs.append(torus_obj(f'bm_r{k}', rope, 0.076, 0.026, (px, -0.04, pz), (0.4, 0.8 * t, 0)))

    tip = (0.68, -0.05, 1.36)
    objs.append(star3d('bm_sp1', 0.40, 0.11, 0.14, spark_out, 8, tip, (0, 0, 0.1)))
    objs.append(star3d('bm_sp2', 0.24, 0.08, 0.16, spark_core, 6, (tip[0], tip[1] - 0.05, tip[2]), (0, 0, 0.35)))
    for loc, r in (((0.96, -0.08, 1.56), 0.065), ((0.90, -0.06, 1.10), 0.055), ((0.44, -0.10, 1.66), 0.055)):
        objs.append(sphere('bm_dot', spark_out, loc, (r, r, r), seg=12, ring=8))

    # Occhi bianchi luminosi fieri stile Bob-omba + taglio sopraccigliare a V!
    objs += mk_eye_pair('bm_eye', -0.04, -0.84, 0.08, 0.27, 0.19, yaw=0.28, angry=0.95, glowing=True)
    for s in (-1, 1):
        objs.append(rbox(f'bm_brow{s}', navy, (0.44, 0.22, 0.16), 0.06, 3, (-0.04 + s * 0.27, -0.85, 0.27), (0.1, -s * 0.38, -s * 0.28)))

    rotate_group(objs, (0.12, 0.0, -0.22))
    return objs


def build_fulmine():
    """Nuvola temporalesca cartoon corrucciata con grande fulmine giallo-oro neon e scariche seghettate."""
    objs = []
    cloud_m = make_enamel('fl_cld', '#394678', 0.34, 0.65, 0.16, sub=0.06, rim_hex='#7a94f0', rim_amt=0.50)
    puffs = [
        (0.0, 0.04, 0.66, 0.58), (-0.56, 0.06, 0.56, 0.46), (0.56, 0.06, 0.56, 0.46),
        (-0.90, 0.08, 0.36, 0.36), (0.90, 0.08, 0.36, 0.36),
        (-0.34, -0.04, 0.90, 0.40), (0.34, -0.02, 0.88, 0.38),
        (0.0, 0.02, 0.36, 0.48), (-0.50, 0.02, 0.32, 0.38), (0.50, 0.02, 0.32, 0.38),
    ]
    def cloud_sdf(p):
        d = sd_ell(p, puffs[0][:3], (puffs[0][3], puffs[0][3] * 0.72, puffs[0][3] * 0.86))
        for x, y, z, r in puffs[1:]:
            d = smin(d, sd_ell(p, (x, y, z), (r, r * 0.72, r * 0.86)), 0.15)
        return d
    objs.append(sculpt_vdb('fl_cloud', cloud_sdf, (-1.38, -0.60, -0.10), (1.38, 0.64, 1.42), 0.026, cloud_m))

    # Occhi gialli accesi + sopracciglia a V agguerrite!
    ey_g = make_glow('fl_ey', '#fff270', '#ff9800', 3.4)
    br_m = make_enamel('fl_br', '#1b2240', 0.24, 0.7)
    for s in (-1, 1):
        objs.append(sphere(f'fl_e{s}', ey_g, (s * 0.26, -0.36, 0.62), (0.12, 0.07, 0.15), (0, -s * 0.30, -s * 0.15)))
        objs.append(rbox(f'fl_b{s}', br_m, (0.34, 0.16, 0.11), 0.04, 3, (s * 0.26, -0.40, 0.76), (0, -s * 0.36, -s * 0.15)))

    # Fulmine gigante oro-elettrico brillante
    bolt_m = make_enamel('fl_bolt', '#ffbe00', 0.10, 1.0, 0.02, emit=0.52, rim_hex='#fff890', rim_amt=0.65)
    bolt_pts = [
        (0.06, 0.36), (-0.44, -0.34), (0.04, -0.34),
        (-0.28, -1.20), (0.54, -0.14), (0.06, -0.14), (0.40, 0.36),
    ]
    objs.append(extrude_poly_2d('fl_zap', bolt_pts, 0.26, bolt_m, bevel=0.065, bevel_seg=4, loc=(0.0, -0.24, -0.02)))

    # Scariche elettriche seghettate (poly=True!)
    arc_m = make_glow('fl_arc', '#e6fbff', '#1cd0ff', 4.4)
    objs.append(tube_curve('fl_a1', [(-0.82, -0.22, 0.04), (-0.52, -0.24, -0.18), (-0.72, -0.22, -0.42), (-0.44, -0.22, -0.68)], 0.042, arc_m, 10, poly=True))
    objs.append(tube_curve('fl_a2', [(0.80, -0.20, 0.06), (0.54, -0.22, -0.18), (0.76, -0.22, -0.42), (0.46, -0.20, -0.66)], 0.042, arc_m, 10, poly=True))
    return objs


def build_vernice():
    """Schizzo 3D ultra-glossy multicolore (fucsia, ciano, giallo) con occhietti furbi stile Blooper."""
    objs = []
    vcol_m = make_vcol_enamel('vn_mat', rough=0.07, coat=1.0, coat_rough=0.02, sub=0.04)
    c_pink = np.array(srgb_to_lin('#eb1074'), np.float32)
    c_cyan = np.array(srgb_to_lin('#00b4ff'), np.float32)
    c_yell = np.array(srgb_to_lin('#ffb800'), np.float32)
    c_purp = np.array(srgb_to_lin('#7e22f5'), np.float32)

    arms = [
        (0.0, 0.92, 0.24, 0.16),
        (0.74, 0.62, 0.22, 0.15),
        (0.96, -0.10, 0.25, 0.16),
        (0.62, -0.78, 0.24, 0.16),
        (-0.18, -0.94, 0.23, 0.16),
        (-0.84, -0.52, 0.25, 0.16),
        (-0.86, 0.34, 0.24, 0.15),
    ]
    def splat_sdf(p):
        d = sd_ell(p, (0, 0, 0), (0.64, 0.30, 0.62))
        for ax, az, r_tip, r_mid in arms:
            d = smin(d, sd_cap(p, (0, 0, 0), (ax, 0.02, az), 0.22, r_mid), 0.14)
            d = smin(d, sd_ell(p, (ax, 0.0, az), (r_tip, r_tip * 0.68, r_tip)), 0.10)
        return d

    def splat_col(q):
        x, y, z = q
        col = np.repeat(c_pink[None], len(x), axis=0)
        w_cyan = np.clip((x * 0.7 + z * 0.5 - 0.32) * 2.2, 0.0, 1.0)
        w_yell = np.clip((-x * 0.6 - z * 0.7 - 0.25) * 2.2, 0.0, 1.0)
        w_purp = np.clip((-x * 0.6 + z * 0.7 - 0.35) * 2.0, 0.0, 1.0)
        col = col * (1 - w_cyan[:, None]) + c_cyan * w_cyan[:, None]
        col = col * (1 - w_yell[:, None]) + c_yell * w_yell[:, None]
        col = col * (1 - w_purp[:, None]) + c_purp * w_purp[:, None]
        return col

    objs.append(sculpt_vdb('vn_splat', splat_sdf, (-1.25, -0.42, -1.25), (1.25, 0.42, 1.25), 0.024, vcol_m, splat_col))

    drops = [
        ((1.06, -0.06, 0.84), 0.14, '#00b4ff'),
        ((-1.06, -0.06, 0.72), 0.13, '#ffb800'),
        ((0.96, -0.05, -0.82), 0.12, '#eb1074'),
        ((-0.78, -0.06, -0.96), 0.11, '#4cd620'),
    ]
    for i, (loc, r, hx) in enumerate(drops):
        objs.append(sphere(f'vn_d{i}', make_enamel(f'vn_dm{i}', hx, 0.07, 1.0, 0.02), loc, (r, r * 0.72, r * 1.08), (0, 0.3 * i, 0)))

    # Occhi furbi/dispettosi (sopracciglia a V!)
    objs += mk_eye_pair('vn_eye', 0.0, -0.26, 0.08, 0.22, 0.145, yaw=0.12, angry=0.68, brow_hex='#4a0828')
    sm_m = make_enamel('vn_sm', '#28061a', 0.14, 1.0)
    objs.append(tube_curve('vn_smile', [(-0.20, -0.28, -0.18), (0.0, -0.32, -0.27), (0.20, -0.28, -0.18)], 0.034, sm_m))
    return objs


def build_pacco():
    """Pacco regalo trappola finto: cubo giallo-oro bombato, fiocco rosso lucido, ghigno dispettoso."""
    objs = []
    gold = make_enamel('pk_gold', '#ffae00', 0.15, 1.0, 0.03, rim_hex='#ffe850', rim_amt=0.35)
    red = make_enamel('pk_red', '#e41426', 0.13, 1.0, 0.03, rim_hex='#ff5864', rim_amt=0.30)
    spark = make_glow('pk_sp', '#fff290', '#ffb800', 4.2)

    objs.append(rbox('pk_box', gold, (1.36, 1.36, 1.12), 0.18, 5, (0, 0, -0.22)))
    objs.append(rbox('pk_lid', gold, (1.46, 1.46, 0.34), 0.12, 4, (0, 0, 0.38)))

    objs.append(rbox('pk_rib1', red, (0.28, 1.42, 1.18), 0.04, 3, (0, 0, -0.22)))
    objs.append(rbox('pk_rib2', red, (1.42, 0.28, 1.18), 0.04, 3, (0, 0, -0.22)))
    objs.append(rbox('pk_lrib1', red, (0.30, 1.51, 0.38), 0.04, 3, (0, 0, 0.38)))
    objs.append(rbox('pk_lrib2', red, (1.51, 0.30, 0.38), 0.04, 3, (0, 0, 0.38)))

    objs.append(sphere('pk_knot', red, (0, 0, 0.62), (0.18, 0.16, 0.15)))
    for s in (-1, 1):
        pts_a = [(0, 0, 0.62), (s * 0.34, -0.10, 0.98), (s * 0.62, -0.02, 0.78), (s * 0.38, 0.06, 0.56), (0, 0, 0.60)]
        objs.append(tube_curve(f'pk_bow{s}', pts_a, [0.07, 0.14, 0.15, 0.11, 0.07], red, 16))
        pts_b = [(0, 0, 0.62), (s * 0.24, 0.24, 0.92), (s * 0.48, 0.28, 0.72), (s * 0.26, 0.14, 0.56), (0, 0, 0.60)]
        objs.append(tube_curve(f'pk_bowb{s}', pts_b, [0.06, 0.11, 0.12, 0.09, 0.06], red, 14))

    # Occhi furbi con sopracciglia a V + ghigno sornione!
    objs += mk_eye_pair('pk_eye', 0.0, -0.66, -0.08, 0.34, 0.155, yaw=0.06, angry=0.95, brow_hex='#6b1c06')
    sm_m = make_enamel('pk_sm', '#5a1806', 0.18, 0.8)
    objs.append(tube_curve('pk_smile', [(-0.38, -0.69, -0.32), (-0.14, -0.72, -0.46), (0.14, -0.72, -0.45), (0.40, -0.68, -0.28)], [0.026, 0.04, 0.04, 0.026], sm_m, 12))

    for loc, r in (((-0.96, -0.30, 0.48), 0.15), ((0.96, -0.25, 0.34), 0.13), ((0.88, -0.32, -0.48), 0.11)):
        objs.append(sparkle4('pk_sp', r, 0.04, spark, loc))

    rotate_group(objs, (0.16, 0.0, -0.34))
    return objs


def build_colla():
    """Pozza/blob 3D di gomma rosa-magenta lucida con bolle e fili appiccicosi che si allungano."""
    objs = []
    goo_m = make_enamel('cl_goo', '#eb1a7e', 0.06, 1.0, 0.02, sub=0.14, rim_hex='#ff92cc', rim_amt=0.55)
    bub_m = make_enamel('cl_bub', '#ff6eb8', 0.04, 1.0, 0.02, sub=0.20, emit=0.08)

    def goo_sdf(p):
        d = sd_ell(p, (0.0, 0.0, -0.34), (0.98, 0.88, 0.28))
        for cx, cy, rx, ry, rz in (
            (0.70, -0.28, 0.42, 0.38, 0.21), (-0.74, -0.18, 0.44, 0.36, 0.21),
            (0.32, 0.56, 0.42, 0.36, 0.20), (-0.42, 0.50, 0.38, 0.38, 0.19),
            (0.05, -0.62, 0.38, 0.32, 0.19),
        ):
            d = smin(d, sd_ell(p, (cx, cy, -0.36), (rx, ry, rz)), 0.20)
        # 3 fili appiccicosi tirati verso l'alto con gocce paffute in cima!
        d = smin(d, sd_cap(p, (-0.18, -0.04, -0.24), (-0.28, -0.08, 0.72), 0.24, 0.075), 0.16)
        d = smin(d, sd_ell(p, (-0.30, -0.08, 0.78), (0.21, 0.20, 0.23)), 0.08)
        d = smin(d, sd_cap(p, (0.34, 0.06, -0.24), (0.48, 0.02, 0.48), 0.20, 0.068), 0.14)
        d = smin(d, sd_ell(p, (0.50, 0.02, 0.54), (0.17, 0.17, 0.18)), 0.07)
        d = smin(d, sd_cap(p, (0.04, -0.22, -0.24), (0.06, -0.24, 0.28), 0.17, 0.058), 0.12)
        d = smin(d, sd_ell(p, (0.06, -0.24, 0.32), (0.14, 0.14, 0.15)), 0.06)
        return d

    objs.append(sculpt_vdb('cl_puddle', goo_sdf, (-1.28, -1.12, -0.72), (1.28, 1.08, 1.12), 0.024, goo_m))

    for i, (loc, r, m) in enumerate((
        ((-0.56, -0.26, -0.14), 0.17, bub_m),
        ((0.46, -0.34, -0.16), 0.13, bub_m),
        ((-0.02, 0.28, -0.12), 0.15, bub_m),
        ((-0.82, -0.22, 0.38), 0.12, goo_m),
        ((0.86, -0.14, 0.26), 0.10, goo_m),
        ((0.14, -0.10, 0.94), 0.11, goo_m),
    )):
        objs.append(sphere(f'cl_b{i}', m, loc, (r, r, r)))

    rotate_group(objs, (0.44, 0.0, -0.14))
    return objs


def build_capogiro():
    """Vortice ipnotico 3D viola-lilla e bianco perla con 3 stelline dorate orbitanti."""
    objs = []
    violet = make_enamel('cg_vio', '#7c1cf2', 0.12, 1.0, 0.03, emit=0.18, rim_hex='#e090ff', rim_amt=0.55)
    pearl = make_enamel('cg_prl', '#f8eeff', 0.12, 1.0, 0.03, emit=0.06)
    pink = make_enamel('cg_pnk', '#ff18b0', 0.12, 1.0, 0.03, emit=0.25)
    gold = make_enamel('cg_gld', '#ffb800', 0.12, 1.0, 0.03, metal=0.35, emit=0.24)

    for k, (phase, mat) in enumerate(((0.0, violet), (PI, pearl))):
        pts, rads = [], []
        N = 48
        for i in range(N):
            t = i / (N - 1)
            ang = phase + t * 2.85 * TAU
            r = 0.06 + 0.96 * (t ** 0.95)
            y = -0.26 * (1.0 - t) + 0.18 * math.sin(t * PI)
            pts.append((r * math.cos(ang), y, r * math.sin(ang)))
            rads.append(0.058 + 0.098 * math.sin(t * PI * 0.85 + 0.15))
        objs.append(tube_curve(f'cg_sp{k}', pts, rads, mat, 16))

    objs.append(sphere('cg_core', pink, (0, -0.24, 0), (0.18, 0.15, 0.18)))

    stars_cfg = [
        ((-0.78, -0.34, 0.72), 0.27, (0.1, -0.2, 0.22)),
        ((0.86, -0.28, 0.44), 0.22, (-0.1, 0.25, -0.18)),
        ((0.28, -0.32, -0.88), 0.20, (0.15, -0.15, 0.35)),
    ]
    for i, (loc, r, rot) in enumerate(stars_cfg):
        objs.append(star3d(f'cg_st{i}', r, r * 0.46, 0.12, gold, 5, loc, rot))

    rotate_group(objs, (0.16, 0.0, -0.18))
    return objs


def build_calamita():
    """Magnete a ferro di cavallo rosso Ferrari con punte cromate e archi elettrici seghettati."""
    objs = []
    red = make_enamel('cm_red', '#e01020', 0.13, 1.0, 0.03, rim_hex='#ff5864', rim_amt=0.35)
    chrome = make_enamel('cm_chr', '#c6d2e4', 0.14, 0.95, 0.04, metal=0.96)
    dark = make_enamel('cm_dk', '#1c202a', 0.28, 0.6, metal=0.7)
    arc_y = make_glow('cm_ay', '#fff270', '#ffaa00', 4.8)
    arc_c = make_glow('cm_ac', '#d8faff', '#00c4ff', 4.2)

    R, T = 0.60, 0.20
    u_pts = []
    for i in range(25):
        a = PI + (i / 24.0) * PI
        u_pts.append((R * math.cos(a), 0.0, -0.15 + R * math.sin(a)))
    u_pts = [(-R, 0.0, 0.22)] + u_pts + [(R, 0.0, 0.22)]
    objs.append(tube_curve('cm_u', u_pts, T, red, 24))

    for s in (-1, 1):
        objs.append(cyl(f'cm_seam{s}', dark, T * 1.03, T * 1.03, 0.06, (s * R, 0.0, 0.24), (0, 0, 0), 28))
        objs.append(cyl(f'cm_tip{s}', chrome, T, T, 0.44, (s * R, 0.0, 0.48), (0, 0, 0), 28, 0.055))

    # Scariche elettriche affilate a zigzag tra i poli (poly=True!)
    objs.append(tube_curve('cm_z1', [(-0.44, -0.02, 0.56), (-0.18, -0.10, 0.84), (0.02, -0.08, 0.58), (0.22, -0.10, 0.86), (0.44, -0.02, 0.56)], 0.044, arc_y, 12, poly=True))
    objs.append(tube_curve('cm_z2', [(-0.42, 0.04, 0.40), (-0.14, -0.04, 0.28), (0.04, -0.06, 0.48), (0.20, -0.04, 0.28), (0.42, 0.04, 0.40)], 0.032, arc_c, 10, poly=True))
    for loc, r in (((0.0, -0.12, 0.98), 0.16), ((-0.38, -0.14, 0.92), 0.11), ((0.38, -0.14, 0.92), 0.11)):
        objs.append(sparkle4('cm_sp', r, 0.04, arc_y, loc))

    rotate_group(objs, (0.16, -0.18, -0.26))
    return objs


def build_soffio():
    """Soffio 3D stile Mario Kart: 3 scie di vento azzurro-turchese e bianco perla con riccioli e stelle."""
    objs = []
    cyan = make_crystal('sf_cy', '#0098ff', '#8aefff', 0.05, 0.30)
    sky = make_crystal('sf_sk', '#26c4ff', '#d8faff', 0.04, 0.35)
    ice = make_enamel('sf_ic', '#dff8ff', 0.08, 1.0, 0.02, emit=0.14)
    gold = make_glow('sf_gl', '#fff078', '#ffb400', 4.0)

    def curl_ribbon(name, y_off, z0, x0, x1, curl_r, curl_dir, r_max, mat):
        pts, rads = [], []
        for i in range(18):
            t = i / 17.0
            x = x0 + (x1 - x0) * t
            z = z0 + 0.09 * math.sin(t * PI * 1.4)
            y = y_off - 0.10 * math.sin(t * PI)
            pts.append((x, y, z))
            rads.append(r_max * (0.30 + 0.70 * math.sin(t * PI * 0.72 + 0.2)))
        cx, cz = x1, z0 + curl_dir * curl_r
        for j in range(1, 22):
            u = j / 21.0
            ang = (-PI / 2 if curl_dir > 0 else PI / 2) + curl_dir * u * 1.42 * TAU
            rr = curl_r * (1.0 - 0.58 * u)
            pts.append((cx + rr * math.cos(ang), y_off - 0.08 * u, cz + rr * math.sin(ang)))
            rads.append(r_max * (0.85 * (1.0 - 0.72 * u)))
        return tube_curve(name, pts, rads, mat, 16)

    objs.append(curl_ribbon('sf_1', -0.06, 0.36, -0.96, 0.36, 0.36, 1, 0.12, cyan))
    objs.append(curl_ribbon('sf_2', 0.04, -0.04, -1.06, 0.58, 0.42, -1, 0.14, sky))
    objs.append(curl_ribbon('sf_3', -0.10, -0.44, -0.78, 0.02, 0.28, -1, 0.10, ice))

    for loc, r in (((0.84, -0.18, 0.62), 0.18), ((-0.74, -0.16, 0.64), 0.13), ((0.90, -0.14, -0.48), 0.12)):
        objs.append(sparkle4('sf_sp', r, 0.045, gold, loc))
    return objs


def build_corona():
    """Corona reale d'oro lucido con cuscino rosso velluto, perle e gemme sfaccettate."""
    objs = []
    gold = make_enamel('cr_gold', '#ffba08', 0.15, 1.0, 0.04, metal=0.90, rim_hex='#ffe860', rim_amt=0.30)
    velvet = make_enamel('cr_vel', '#c81028', 0.46, 0.25, sub=0.06)
    ruby = make_crystal('cr_rub', '#f50c3c', '#ff7c98', 0.04, 0.26)
    emer = make_crystal('cr_eme', '#0ab854', '#7affaa', 0.04, 0.26)
    sapp = make_crystal('cr_sap', '#1064f0', '#7cc4ff', 0.04, 0.26)

    def crown_sdf(p):
        r = np.sqrt(p[0] ** 2 + p[1] ** 2) + 1e-6
        a = np.arctan2(p[1], p[0])
        rad = 0.66 + 0.24 * np.clip((p[2] + 0.38) / 0.95, 0.0, 1.0)
        h_top = 0.18 + 0.48 * (np.abs(np.cos(a * 3.0)) ** 1.45)
        wall = np.maximum(np.abs(r - rad) - 0.078, np.maximum(p[2] - h_top, -0.42 - p[2]))
        rim = np.sqrt((r - 0.66) ** 2 + (p[2] + 0.38) ** 2) - 0.12
        return smin(wall, rim, 0.05)

    objs.append(sculpt_vdb('cr_body', crown_sdf, (-1.08, -1.08, -0.58), (1.08, 1.08, 0.78), 0.022, gold))
    # Cuscino di velluto rosso bombato bene all'interno della corona
    objs.append(sphere('cr_velvet', velvet, (0, 0, -0.06), (0.60, 0.60, 0.36), seg=32, ring=20))
    gems = [ruby, emer, sapp]
    for i in range(6):
        a = i / 6.0 * TAU
        objs.append(sphere(f'cr_p{i}', gold, (0.90 * math.cos(a), 0.90 * math.sin(a), 0.70), (0.115, 0.115, 0.115), seg=20, ring=14))
        ga = a + PI / 6.0
        objs.append(sphere(f'cr_g{i}', gems[i % 3], (0.75 * math.cos(ga), 0.75 * math.sin(ga), -0.18), (0.12, 0.075, 0.14), (0, 0, ga + PI / 2), seg=16, ring=10))

    rotate_group(objs, (0.34, -0.16, 0.28))
    return objs


def build_patata():
    """Patata bollente 3D incandescente, bitorzoluta, con occhi spaventati, goccia di sudore e fiamme."""
    objs = []
    vcol_m = make_vcol_enamel('pt_mat', rough=0.30, coat=0.75, coat_rough=0.10, sub=0.06, emit=0.12)
    c_base = np.array(srgb_to_lin('#c47824'), np.float32)
    c_hot = np.array(srgb_to_lin('#f02a08'), np.float32)
    c_spot = np.array(srgb_to_lin('#683610'), np.float32)

    def spud_sdf(p):
        d = sd_ell(p, (0, 0, -0.06), (0.72, 0.64, 0.86))
        d = smin(d, sd_ell(p, (0.28, 0.04, 0.28), (0.42, 0.38, 0.42)), 0.24)
        d = smin(d, sd_ell(p, (-0.28, -0.04, -0.34), (0.44, 0.38, 0.40)), 0.24)
        d += 0.03 * np.sin(p[0] * 5.2 + 1.0) * np.cos(p[2] * 4.4)
        return d

    def spud_col(q):
        x, y, z = q
        heat = np.clip(0.36 - z * 0.48, 0.0, 0.78)
        col = c_base * (1 - heat[:, None]) + c_hot * heat[:, None]
        for sx, sy, sz, sr in ((0.52, -0.32, -0.30, 0.10), (-0.54, -0.25, 0.34, 0.09), (0.44, -0.28, 0.48, 0.08)):
            m = np.clip(1.0 - np.sqrt((x - sx) ** 2 + (y - sy) ** 2 + (z - sz) ** 2) / sr, 0.0, 1.0)
            col = col * (1 - m[:, None] * 0.7) + c_spot * (m[:, None] * 0.7)
        return col

    objs.append(sculpt_vdb('pt_body', spud_sdf, (-1.05, -0.88, -1.10), (1.05, 0.88, 1.05), 0.024, vcol_m, spud_col))

    # Occhi spalancati con sopracciglia preoccupate (angry < 0!) + bocca a O!
    objs += mk_eye_pair('pt_eye', 0.0, -0.56, 0.14, 0.23, 0.155, yaw=0.14, angry=-0.65, brow_hex='#4a1c08')
    mouth_m = make_enamel('pt_mo', '#340c06', 0.18, 0.7)
    objs.append(sphere('pt_mouth', mouth_m, (0.0, -0.60, -0.22), (0.145, 0.08, 0.18)))

    sweat_m = make_crystal('pt_sw', '#10b8ff', '#d6f8ff', 0.04, 0.28)
    sw_prof = [(0.0, -0.15), (0.11, -0.09), (0.12, -0.01), (0.06, 0.09), (0.0, 0.20)]
    objs.append(lathe_z('pt_sweat', sw_prof, sweat_m, 20, (0.58, -0.44, 0.42), (0, -0.28, 0)))

    # Fiammette incandescenti in testa!
    fire_o = make_glow('pt_fo', '#ff7808', '#e61c00', 3.6)
    fire_i = make_glow('pt_fi', '#fff8bc', '#ffb800', 4.8)
    for k, (x, z, sc) in enumerate(((-0.24, 0.80, 0.88), (0.04, 0.88, 1.12), (0.30, 0.76, 0.82))):
        pts = [(x, 0.0, z), (x + 0.09 * (1 if k % 2 else -1), -0.04, z + 0.30 * sc), (x, 0.0, z + 0.62 * sc)]
        objs.append(tube_curve(f'pt_fl{k}', pts, [0.15 * sc, 0.10 * sc, 0.015], fire_o, 12))
    objs.append(tube_curve('pt_fli', [(0.04, -0.07, 0.86), (0.09, -0.08, 1.10), (0.04, -0.06, 1.32)], [0.09, 0.055, 0.01], fire_i, 10))
    return objs


BUILDERS = {
    'turbo': build_turbo,
    'banana': build_banana,
    'razzo': build_razzo,
    'scudo': build_scudo,
    'bomba': build_bomba,
    'fulmine': build_fulmine,
    'vernice': build_vernice,
    'pacco': build_pacco,
    'colla': build_colla,
    'capogiro': build_capogiro,
    'calamita': build_calamita,
    'soffio': build_soffio,
    'corona': build_corona,
    'patata': build_patata,
}


# ------------------------------------------------------------------ auto-inquadratura precisa della camera
def frame_objects(cam, objs, fill=0.84):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in objs:
        if o.type != 'MESH':
            continue
        eo = o.evaluated_get(dg)
        me = eo.to_mesh()
        M = eo.matrix_world
        for v in me.vertices:
            pts.append(M @ v.co)
        eo.to_mesh_clear()
    arr = np.array([[p.x, p.y, p.z] for p in pts], np.float64)
    center = Vector(((arr[:, 0].min() + arr[:, 0].max()) * 0.5,
                     (arr[:, 1].min() + arr[:, 1].max()) * 0.5,
                     (arr[:, 2].min() + arr[:, 2].max()) * 0.5))
    dir_v = Vector((0.0, -1.0, 0.14)).normalized()
    fov = 2.0 * math.atan(cam.data.sensor_width / (2.0 * cam.data.lens))
    tan_h = math.tan(fov * 0.5)

    dist = 5.0
    target = center.copy()
    for _ in range(4):
        cam.location = target + dir_v * dist
        cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.view_layer.update()
        inv = cam.matrix_world.inverted()
        rel = np.array([inv @ Vector(p) for p in arr])
        depth = -rel[:, 2]
        ux = rel[:, 0] / (depth * tan_h)
        uz = rel[:, 1] / (depth * tan_h)
        cx = 0.5 * (ux.min() + ux.max())
        cz = 0.5 * (uz.min() + uz.max())
        span = max(ux.max() - ux.min(), uz.max() - uz.min())
        right = cam.matrix_world.to_3x3() @ Vector((1, 0, 0))
        up = cam.matrix_world.to_3x3() @ Vector((0, 1, 0))
        d_mean = float(depth.mean())
        target += right * (cx * d_mean * tan_h) + up * (cz * d_mean * tan_h)
        dist *= (span / (2.0 * fill))
    cam.location = target + dir_v * dist
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()


def render_one(name):
    s, cam = reset_scene()
    objs = BUILDERS[name]()
    frame_objects(cam, objs, fill=0.84)
    out_path = os.path.join(OUT_DIR, f'item-{name}.webp')
    s.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    kb = os.path.getsize(out_path) / 1024.0
    say(f'{name:10s} -> {out_path} ({kb:.1f} KB)')
    return out_path


def save_showcase_blend(names, path):
    """Salva un unico file .blend con tutti gli oggetti 3D allineati in griglia, apribile in Blender GUI."""
    s, cam = reset_scene()
    cols = 5
    for idx, name in enumerate(names):
        col = bpy.data.collections.new(name)
        s.collection.children.link(col)
        objs = BUILDERS[name]()
        gx = (idx % cols) * 3.0 - (cols - 1) * 1.5
        gz = -(idx // cols) * 3.0 + 3.0
        for o in objs:
            s.collection.objects.unlink(o)
            col.objects.link(o)
            o.location.x += gx
            o.location.z += gz
    bpy.ops.wm.save_as_mainfile(filepath=path)
    say('blend salvato ->', path)


def build_contact_sheet(paths, out_png):
    """Compone una tavola PNG fedele (senza doppio gamma) su sfondo blu notte per ispezione visiva."""
    cols = 5
    rows = math.ceil(len(paths) / cols)
    pad = 24
    cell = SIZE + pad
    W, H = cols * cell + pad, rows * cell + pad
    canvas = np.zeros((H, W, 4), np.float32)
    # Sfondo blu notte Formula Folle (#0b1224) in sRGB diretto
    bg_srgb = np.array([11 / 255.0, 18 / 255.0, 36 / 255.0, 1.0], np.float32)
    canvas[:] = bg_srgb
    for idx, p in enumerate(paths):
        im = bpy.data.images.load(p)
        im.colorspace_settings.name = 'Non-Color'
        px = np.empty(im.size[0] * im.size[1] * 4, np.float32)
        im.pixels.foreach_get(px)
        px = px.reshape(im.size[1], im.size[0], 4)
        bpy.data.images.remove(im)
        r = rows - 1 - (idx // cols)
        c = idx % cols
        y0 = pad + r * cell
        x0 = pad + c * cell
        a = px[..., 3:4]
        canvas[y0:y0 + SIZE, x0:x0 + SIZE, :3] = px[..., :3] * a + canvas[y0:y0 + SIZE, x0:x0 + SIZE, :3] * (1.0 - a)
        canvas[y0:y0 + SIZE, x0:x0 + SIZE, 3] = 1.0
    out_im = bpy.data.images.new('sheet', W, H)
    out_im.colorspace_settings.name = 'Non-Color'
    out_im.pixels.foreach_set(canvas.ravel())
    s = bpy.context.scene
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGB'
    s.view_settings.view_transform = 'Raw'
    s.view_settings.look = 'None'
    s.view_settings.exposure = 0.0
    out_im.save_render(out_png, scene=s)
    say('tavola salvata ->', out_png)


targets = WHAT or list(BUILDERS.keys())
rendered = [render_one(k) for k in targets if k in BUILDERS]
if SHEET_OUT and rendered:
    build_contact_sheet(rendered, SHEET_OUT)
if BLEND_OUT:
    save_showcase_blend(targets, BLEND_OUT)
say('fatto:', len(rendered), 'icone')
