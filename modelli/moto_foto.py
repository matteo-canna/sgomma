# Le foto di prova della moto, col pilota in sella: la eseguono solo le prove di modelli/moto.py.
LIV = {1: '#e0101c', 2: '#f4f5f7', 3: '#e0101c', 4: '#e0101c', 5: '#16181c', 6: '#ffd21f', 7: '#16181c', 8: '#ffb000', 9: '#f4f5f7'}
for name, v in ZONES.items():
    N, L, d = nodes(MATS[name]['m']); bs = d['bs'].node; [L.remove(l) for l in list(bs.inputs['Base Color'].links)]
    if hasattr(v, 'links'):
        r_ = N.new('ShaderNodeValToRGB'); r_.color_ramp.interpolation = 'CONSTANT'; L.new(v, r_.inputs[0]); e = r_.color_ramp.elements; e[0].color = (*lin(LIV[1]), 1); e[1].position = 0.15; e[1].color = (*lin(LIV[2]), 1)
        for n in range(3, 10): q = e.new(n / 10 - 0.05); q.color = (*lin(LIV[n]), 1)
        L.new(r_.outputs[0], bs.inputs['Base Color'])
    else: bs.inputs['Base Color'].default_value = (*lin(LIV[v]), 1)
    if not name.startswith('tuta') and not name.startswith('pelle'): bs.inputs['Coat Weight'].default_value = 1
for j in JOBS: (j[1] and setattr(j[0], 'hide_render', True))
def copy(o, at, k=(1, 1, 1), M=None):
    q = o.copy(); q.data = o.data.copy(); S.collection.objects.link(q); q.hide_render = False; B = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
    q.data.transform((B @ Matrix.Diagonal(k) @ B.inverted()).to_4x4()); (M and q.data.transform((B @ M @ B.inverted()).to_4x4())); q.data.transform(Matrix.Translation(G(*at))); return q
copy(ha, (0, *FRONT)); copy(ra, (0, *FRONT)); copy(hq, (0, *REAR)); copy(rp, (0, *REAR)); [setattr(o, 'hide_render', True) for o in (ha, ra, hq, rp, ta, tp)]
def bone(o, a, b, hint, s=1):
    """Mette un pezzo lungo -y da `a` verso `b`; `hint` = dove guarda il suo davanti (+z)."""
    y = (Vector(a) - Vector(b)).normalized(); z = Vector(hint); z = (z - y * z.dot(y)).normalized(); x = y.cross(z); copy(o, a, (s, 1, 1), Matrix((x, y, z)).transposed())
def knee(a, b, l0, l1, pole): a, b, p = Vector(a), Vector(b), Vector(pole); d = b - a; r = min(d.length, (l0 + l1) * 0.999); u = d.normalized(); k = (l0 * l0 - l1 * l1 + r * r) / (2 * r); h = math.sqrt(max(0, l0 * l0 - k * k)); w = p - u * p.dot(u); return a + u * k + w.normalized() * h
hip, lean = Vector((0, 1.36, -0.5)), 0.98; up = Vector((0, math.cos(lean), math.sin(lean))); bone(hb, hip, hip - up, Vector((0, -math.sin(lean), math.cos(lean))))
for s in (1, -1):
    sh = hip + up * 0.5 + Vector((0.215 * s, 0, 0)); hand = Vector((0.4 * s, 1.29, 0.6)); el = knee(sh, hand + Vector((0, 0.02, -0.02)), 0.4, 0.4, (0.9 * s, -0.55, -0.5)); bone(hA, sh, el, (0, 0, 1), s); bone(hf, el, hand, (0, 0.9, 0.35), s)
    h0 = hip + Vector((0.12 * s, -0.04, 0.03)); foot = Vector((0.31 * s, 0.7, -0.5)); kn = knee(h0, foot + Vector((0, 0.03, 0)), 0.58, 0.58, (0.35 * s, 0.35, 1)); bone(hth, h0, kn, (0, 0.6, 1), s); bone(hn, kn, foot + Vector((0, -0.03, -0.06)), (0.12 * s, 0.35, 1), s)
[setattr(o, 'hide_render', True) for o in (hb, hA, hf, hth, hn)]
orb(CREAM, hip + up * 0.93 + Vector((0, 0.06, 0)), (0.3, 0.3, 0.3))
i_ = src.index('    bpy.ops.mesh.primitive_plane_add(size=60)'); body = src[i_:src.index("    sys.exit()", i_)]
body = body[:body.index("    for nm, at, to in")] + """    for nm, at, to, lens in (('davanti', (3.1, 1.9, 4.6), (0, 0.86, 0.05), 62), ('dietro', (-2.4, 2.1, -4.8), (0, 0.9, -0.1), 62), ('fianco', (7.4, 1.2, 0.1), (0, 0.92, 0), 80), ('sinistra', (-7.4, 1.2, 0.1), (0, 0.92, 0), 80), ('muso', (1.5, 1.6, 2.9), (0, 1.12, 0.8), 60), ('sopra', (1.6, 4.2, -2.2), (0, 1.1, 0), 55)):
        if OPT.get('foto') and nm not in OPT['foto'].split(','): continue
        cam.lens = lens; co.location = G(*at); co.rotation_euler = (Vector(G(*to)) - Vector(G(*at))).to_track_quat('-Z', 'Y').to_euler(); S.render.filepath = os.path.join(OPT['prova'], nm + '.png'); bpy.ops.render.render(write_still=True); say(nm)"""
exec('\n'.join(l[4:] for l in body.split('\n')))
