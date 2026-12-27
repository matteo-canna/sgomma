# Gli arredi dei circuiti del pianeta Formula. Si modellano piccoli e prendono la misura vera alla consegna (`thing`). Davanti = +z, verso la pista.
#   python modelli/formula.py -- lato=2048 fili=4        (prova=cartella: una foto di tutti i pezzi)
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from attrezzi import *
import attrezzi
attrezzi.QUALITY.update(colore=80, materia=72, rilievo=82)
PI = math.pi; A = 'formula'; X90 = (0, 0, PI / 2); Z90 = (PI / 2, 0, 0)
TINTA = mat('tinta_', '#ffffff', 0.6, paint=1.0, grain=0.15, grain_scale=60); MURO = mat('muro', '#ffffff', 0.86, paint=1.0, grain=0.35, grain_scale=22); CEM = mat('cemento', '#b9b8b2', 0.9, grain=0.5, grain_scale=18); CEM2 = mat('cemento2', '#8b8d90', 0.92, grain=0.5, grain_scale=18)
FER = mat('ferro_b', '#e9ebee', 0.4, 0.3); FERS = mat('ferro_s', '#3a3e47', 0.45, 0.5); VET = mat('vetrata', '#22384a', 0.12, 0.35); VET2 = mat('vetrata2', '#3d6078', 0.1, 0.35); NERO = mat('nero_', '#0d0e11', 0.8); LUCE = mat('luce_', '#ffe6b0', 0.0); BLU_ = mat('luce_b', '#8fd8ff', 0.0); TEGO = mat('tegole', '#b5613c', 0.88, grain=0.8, grain_scale=30); BIA = mat('bianco_', '#f7f7f4', 0.35); LEG = mat('teak', '#a87343', 0.6, grain=0.5, grain_scale=40); PIE = mat('pietra', '#cfae7c', 0.93, grain=0.9, grain_scale=15, wear=0.3); ROS = mat('rosso_', '#d3202a', 0.4); PERS = mat('persiane', '#4f7f72', 0.7); ORO = mat('oro_', '#e0b04a', 0.3, 0.8)
rng = np.random.default_rng(5); R = lambda a=0.0, b=1.0: a + (b - a) * rng.random()
B = lambda m, x, y, z, w, h, d, r=0.0: box(m, (x, y, z), (w, h, d), r or 0.004, seg=1)

def twin(o): q = o.copy(); q.data = o.data.copy(); S.collection.objects.link(q); return q
def printed(name, solid, detail, peso=1.0, cage=0.026):
    """Un volume semplice con i dettagli stampati sopra: finestre, insegne, luci."""
    hi = merge(name + '_alto', [twin(o) for o in solid] + detail, 40); lo = merge(name, solid, 40); lo['gabbia'] = cage; lo['peso'] = peso; return job(lo, hi, A)
# --- tribuna: 36 m, 9 file. Le file stanno a z = 0.42 - 0.085 i, y = 0.1 + 0.062 (i + 1) (in unità da 12 m): le usa mondo per i tifosi
T = [B(CEM, 0, 0.05, 0.02, 3.0, 0.1, 1.0), B(CEM2, 0, 0.42, -0.45, 3.0, 0.84, 0.05)]
for i in range(9):
    y = 0.1 + 0.062 * (i + 1); z = 0.42 - 0.085 * i; T.append(B(CEM, 0, y / 2, z, 3.0, y, 0.085))
    for j in range(6): T.append(B(TINTA if (j + i // 3) % 3 else BIA, -1.25 + 0.5 * j, y + 0.016, z - 0.012, 0.44, 0.03, 0.034))
T += [B(TINTA, 0, 0.13, 0.475, 3.0, 0.13, 0.02), B(FER, 0, 0.215, 0.475, 3.0, 0.012, 0.02), box(FER, (0, 1.06, 0.02), (3.1, 0.03, 1.12), 0.01, (-0.1, 0, 0), 1), box(TINTA, (0, 1.125, 0.575), (3.1, 0.075, 0.02), 0.004, (0, 0, 0), 1)]
for x in (-1.45, -0.73, 0, 0.73, 1.45): T += [B(FERS, x, 0.52, -0.5, 0.035, 1.04, 0.05), pipe(FERS, [(x, 0.6, -0.5), (x, 0.98, -0.2), (x, 1.05, 0.4)], 0.014, 2, 1), pipe(FERS, [(x, 1.02, -0.5), (x, 1.2, -0.46), (x, 1.1, 0.5)], 0.008, 1, 1)]
for x in (-1.1, -0.37, 0.37, 1.1): T += [B(VET, x, 0.62, -0.478, 0.5, 0.2, 0.01), B(NERO, x, 0.17, -0.478, 0.2, 0.3, 0.012)]
made('tribuna', T, A); thing('Tribuna', ['tribuna'], 12, 0.25)
# --- box: 30 m
P = [B(CEM, 0, 0.02, 0.1, 2.5, 0.04, 1.2), B(BIA, 0, 0.36, -0.05, 2.5, 0.68, 0.86), B(VET, 0, 0.53, 0.386, 2.44, 0.22, 0.02), B(FER, 0, 0.7, 0.06, 2.54, 0.03, 1.12), B(BIA, 0, 0.78, -0.2, 2.3, 0.16, 0.5), B(VET2, 0, 0.79, 0.055, 2.24, 0.12, 0.012), B(FER, 0, 0.87, -0.14, 2.42, 0.02, 0.72), B(TINTA, 0, 0.4, 0.392, 2.5, 0.05, 0.02), B(FER, 0, 0.75, 0.6, 2.5, 0.006, 0.006)]
for i in range(5):
    x = -1 + 0.5 * i; P += [B(NERO, x, 0.18, 0.375, 0.4, 0.3, 0.02), B(TINTA, x, 0.352, 0.394, 0.4, 0.04, 0.022), B(LUCE, x, 0.318, 0.386, 0.34, 0.01, 0.01), B(FERS, x + 0.12, 0.09, 0.387, 0.09, 0.12, 0.01), B(ROS, x - 0.12, 0.07, 0.389, 0.07, 0.08, 0.012), B(FER, x + 0.25, 0.53, 0.398, 0.014, 0.24, 0.02)]
    P += [B(FER, x + 0.25, 0.725, 0.6, 0.006, 0.05, 0.006), B(TINTA, x + 0.1, 0.84, 0.32, 0.18, 0.006, 0.18), tube(FER, (x + 0.1, 0.775, 0.32), 0.005, 0.13, n=6, bevel=0)]
P += [B(FERS, 1.0, 1.05, -0.3, 0.02, 0.36, 0.02), B(FERS, 0.9, 1.0, -0.3, 0.02, 0.26, 0.02), tube(BIA, (-0.8, 0.93, -0.3), 0.07, 0.03, (0.6, 0, 0), 14)]
made('box', P, A); thing('Box', ['box'], 12, 0.3)
# --- palazzo mediterraneo, tinta a scelta: 13 m
def facade(w, d, floors, bays, y0, h, wall, shut=True, lit=0.12):
    E = []
    for f in range(floors):
        for side, (n, L, z) in enumerate(((bays, w, d / 2), (bays, w, -d / 2), (max(2, bays - 1), d, w / 2), (max(2, bays - 1), d, -w / 2))):
            for i in range(n):
                u = (i + 0.5) / n * L - L / 2; y = y0 + h * (f + 0.55); at = (lambda a, o: (a, y, z + (o if z > 0 else -o))) if side < 2 else (lambda a, o: (z + (o if z > 0 else -o), y, a)); g = LUCE if R() < lit else VET; s = (0.42 * L / n, h * 0.56, 0.012) if side < 2 else (0.012, h * 0.56, 0.42 * L / n); E.append(box(g, at(u, 0.002), s, 0.002, seg=1))
                if shut and side < 1:
                    for q in (-1, 1): E.append(box(PERS, at(u + q * 0.33 * L / n, 0.006), (0.2 * L / n, h * 0.58, 0.012), 0.002, seg=1))
                if side == 0 and f and (i + f) % 2 == 0: E += [box(BIA, (u, y - h * 0.32, z + 0.03), (0.62 * L / n, 0.014, 0.07), 0.003, seg=1), box(FERS, (u, y - h * 0.2, z + 0.063), (0.62 * L / n, h * 0.2, 0.004), 0.001, seg=1)]
    return E
Q = [B(MURO, 0, 0.62, 0, 1.0, 1.24, 0.8), B(BIA, 0, 0.23, 0, 1.03, 0.025, 0.83), B(BIA, 0, 1.25, 0, 1.07, 0.035, 0.87), box(TEGO, (0, 1.31, 0), (1.0, 0.1, 0.8), 0.045, seg=1)] + []
for i in range(4): x = -0.375 + 0.25 * i; Q += [box(TINTA if i % 2 else BIA, (x, 0.205, 0.455), (0.22, 0.01, 0.12), 0.002, (0.35, 0, 0), 1)]
Q += [B(CEM, 0.28, 1.4, -0.1, 0.1, 0.14, 0.1), B(CEM, -0.3, 1.39, 0.1, 0.08, 0.12, 0.08)]
printed('palazzo', Q, facade(1.0, 0.8, 4, 4, 0.24, 0.245, MURO) + [B(VET, -0.375 + 0.25 * i, 0.1, 0.402, 0.18, 0.17, 0.012) for i in range(4)], 1.5, 0.03); thing('Palazzo', ['palazzo'], 13, 0.25)
# --- palazzone moderno con terrazze
M_ = [B(MURO, 0, 0.8, 0, 1.0, 1.6, 0.62), B(CEM, 0, 1.63, 0, 0.5, 0.08, 0.4)] + [B(BIA, 0, 0.09 + 0.19 * f, 0.36, 1.02, 0.065, 0.11) for f in range(1, 9)]
printed('condominio', M_, facade(1.0, 0.62, 8, 5, 0.06, 0.19, MURO, False, 0.2) + [B(VET2, 0, 0.1 + 0.19 * f, 0.417, 1.0, 0.04, 0.004) for f in range(1, 9)], 1.4); thing('Condominio', ['condominio'], 15, 0.25)
# --- grattacielo di vetro
G0 = [B(VET, 0, 1.25, 0, 0.6, 2.5, 0.6), B(CEM, 0, 0.06, 0, 0.72, 0.12, 0.72), B(FERS, 0, 2.52, 0, 0.5, 0.06, 0.5), tube(FER, (0, 2.75, 0), 0.012, 0.44, n=6, bevel=0), orb(ROS, (0, 2.98, 0), (0.02,) * 3, n=6, k=4)]; G_ = []
for f in range(24):
    y = 0.16 + 0.1 * f; G_.append(B(FER if f % 6 == 5 else VET2, 0, y, 0, 0.612, 0.018, 0.612))
    for q in range(4):
        for i in range(5):
            if R() < 0.22: a = -0.24 + 0.12 * i; p = ((a, 0.302), (a, -0.302), (0.302, a), (-0.302, a))[q]; G_.append(box(LUCE if R() < 0.8 else BLU_, (p[0], y + 0.05, p[1]), (0.09 if q < 2 else 0.006, 0.05, 0.006 if q < 2 else 0.09), 0.001, seg=1))
G0 += [B(TINTA, x, 1.27, z, 0.03, 2.5, 0.03) for x in (-0.3, 0.3) for z in (-0.3, 0.3)]
printed('torre', G0, G_, 1.3); thing('Torre', ['torre'], 26, 0.2)
# --- albergo con i bordi luminosi: 44 m
H0 = [B(MURO, 0, 0.55, 0, 2.2, 1.1, 0.5), box(MURO, (0.62, 0.85, 0.06), (0.8, 1.7, 0.56), 0.01, seg=1), B(CEM, 0, 0.09, 0.2, 2.5, 0.18, 0.8)]; H_ = [B(TINTA, 0, 0.19, 0.61, 2.5, 0.04, 0.02), B(LUCE, 0, 0.165, 0.605, 2.5, 0.012, 0.02), B(LUCE, 0, 1.105, 0.252, 2.2, 0.018, 0.012), B(BLU_, 0.62, 1.705, 0.342, 0.8, 0.02, 0.012), B(BLU_, 0.22, 0.95, 0.342, 0.014, 1.5, 0.012), B(BLU_, 1.02, 0.95, 0.342, 0.014, 1.5, 0.012)]
for f in range(8):
    for i in range(9): H_.append(B(LUCE if R() < 0.3 else VET, -1.02 + 0.147 * i, 0.27 + 0.103 * f, 0.252, 0.11, 0.06, 0.008))
for f in range(13):
    for i in range(5): H_.append(B(LUCE if R() < 0.35 else VET2, 0.33 + 0.145 * i, 0.3 + 0.103 * f, 0.342, 0.115, 0.066, 0.008))
printed('albergo', H0, H_, 1.6); thing('Albergo', ['albergo'], 20, 0.25)
# --- yacht: 20 m
hull = lambda p: (lambda w, t: np.maximum(np.maximum(np.abs(p[0]) - w * (0.72 + 0.28 * np.clip(p[1] / 0.22, 0, 1)), p[1] - (0.2 + 0.05 * np.clip(p[2], 0, 1))), -0.05 - p[1]))(0.23 * np.sqrt(np.clip(1 - np.clip((p[2] + 0.15) / 1.18, 0, 1) ** 2.4, 0, 1)) + 0.002, 0) * 0.8
hh = give(sculpt('scafo_alto', lambda p: np.maximum(hull(p), -1.0 - p[2]), (-0.28, -0.08, -1.05), (0.28, 0.3, 1.08), 0.012), BIA); lh = light(hh, 'scafo', 700); lh['gabbia'] = 0.04; job(lh, hh, A)
Y = [B(TINTA, 0, 0.02, -0.4, 0.4, 0.03, 1.1), B(LEG, 0, 0.205, -0.55, 0.4, 0.01, 0.85), box(BIA, (0, 0.28, -0.12), (0.34, 0.15, 0.85), 0.04), box(VET, (0, 0.29, -0.1), (0.35, 0.06, 0.8), 0.02), box(BIA, (0, 0.4, -0.2), (0.29, 0.11, 0.55), 0.035), box(VET, (0, 0.41, -0.17), (0.3, 0.045, 0.52), 0.015), box(BIA, (0, 0.485, -0.28), (0.25, 0.02, 0.4), 0.008), pipe(FER, [(-0.1, 0.48, -0.4), (0, 0.62, -0.42), (0.1, 0.48, -0.4)], 0.008, 4, 1), orb(BIA, (0, 0.62, -0.42), (0.04, 0.03, 0.04), n=8, k=6), B(LUCE, 0, 0.36, -0.55, 0.2, 0.008, 0.01)]
made('coperta', Y, A); thing('Yacht', ['scafo', 'coperta'], 11, 0.3)
# --- torre faro: 24 m
L_ = [tube(FER, (0, 1.0, 0), 0.028, 2.0, n=8, r2=0.016, bevel=0), B(CEM, 0, 0.03, 0, 0.12, 0.06, 0.12), box(FERS, (0, 2.0, 0.03), (0.44, 0.24, 0.03), 0.005, (0.35, 0, 0), 1)] + [box(LUCE, (-0.16 + 0.08 * i, 1.945 + 0.1 * j + 0.0, 0.052 - 0.036 * (j - 0.5)), (0.06, 0.07, 0.012), 0.004, (0.35, 0, 0), 1) for i in range(5) for j in range(2)]
made('faro', L_, A); thing('Faro', ['faro'], 12, 0.35)
# --- castello di pietra
def fort(p):
    q = np.hypot(p[0] + 0.55, p[2]); r2 = np.hypot(p[0] - 0.55, p[2]); th = np.arctan2(p[2], p[0] + 0.55); t1 = np.maximum(q - 0.3 + 0.02 * p[1], p[1] - 1.5 + 0.09 * (np.cos(th * 12) > 0)); t2 = np.maximum(r2 - 0.24, p[1] - 0.95 + 0.08 * (np.cos(np.arctan2(p[2], p[0] - 0.55) * 10) > 0)); w = np.maximum(np.maximum(np.abs(p[0]) - 0.6, np.abs(p[2]) - 0.1), p[1] - 0.68 + 0.08 * (np.cos(p[0] * 42) > 0)); d = np.minimum(np.minimum(t1, t2), w); d = np.maximum(d, -np.maximum(np.maximum(np.abs(p[0]) - 0.13, p[1] - 0.36), np.abs(p[2]) - 0.3)); return np.maximum(d + 0.008 * (cells(p, 9, 2) - 0.5), -0.03 - p[1])
hf = give(sculpt('forte_alto', fort, (-0.92, -0.05, -0.38), (0.86, 1.56, 0.38), 0.013), PIE); lf = light(hf, 'forte', 1500); lf['gabbia'] = 0.05; job(lf, hf, A); thing('Castello', ['forte'], 14, 0.35)
# --- torre panoramica rossa, sfera luminosa, motorhome
V = [tube(CEM, (0, 1.2, 0), 0.05, 2.4, n=12, bevel=0)] + [pipe(ROS, [(0.02 * i + 0.06, 0, -0.35), (0.02 * i + 0.05, 1.6, -0.12), (0.02 * i + 0.03, 2.35, 0.02), (0.02 * i, 2.62, 0.35)], 0.012, 6, 1) for i in range(-5, 4)] + [tube(VET, (0, 2.36, 0.05), 0.16, 0.09, n=18), tube(ROS, (0, 2.42, 0.05), 0.19, 0.03, n=18), tube(LUCE, (0, 2.3, 0.05), 0.15, 0.014, n=18, bevel=0)]
made('belvedere', V, A); thing('Belvedere', ['belvedere'], 26, 0.3)
SP = [orb(VET, (0, 0.5, 0), (0.55, 0.55, 0.55), n=30, k=20), tube(CEM, (0, 0.03, 0), 0.5, 0.08, n=26)] + [ring(BLU_ if i % 2 else LUCE, (0, 0.5 + 0.5 * math.sin(a), 0), 0.545 * math.cos(a) + 0.012, 0.012, (0, 0, 0), 34, 4) for i, a in enumerate(np.linspace(-0.6, 1.3, 9))]
made('sfera', SP, A); thing('Sfera', ['sfera'], 46, 0.35)
C_ = [box(TINTA, (0, 0.24, 0), (1.5, 0.32, 0.34), 0.02), B(VET, 0, 0.3, 0.172, 1.2, 0.1, 0.008), B(NERO, 0, 0.09, 0, 1.4, 0.05, 0.3), box(BIA, (0, 0.44, -0.02), (1.1, 0.12, 0.28), 0.015), B(VET, 0, 0.45, 0.122, 1.0, 0.07, 0.006), box(TINTA, (0, 0.4, 0.3), (1.1, 0.012, 0.3), 0.003, (0.12, 0, 0), 1)] + [tube(FER, (x, 0.2, 0.43), 0.006, 0.38, n=6, bevel=0) for x in (-0.52, 0, 0.52)] + [tube(NERO, (x, 0.05, z), 0.05, 0.05, Z90, 14, 0.008) for x in (-0.5, 0.35, 0.5) for z in (-0.15, 0.15)]
made('motorhome', C_, A); thing('Motorhome', ['motorhome'], 9, 0.4)

if OPT.get('prova'):
    S.cycles.samples = 24; S.cycles.use_denoising = True; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (0.5, 0.6, 0.75, 1); l_ = bpy.data.lights.new('l', 'SUN'); l_.energy = 3; o = bpy.data.objects.new('l', l_); S.collection.objects.link(o); o.rotation_euler = (0.7, 0.25, 0.5)
    for j in JOBS: (j[1] and setattr(j[0], 'hide_render', True))
    for i, (n, names, k, q) in enumerate(KEEP):
        for nm in names:
            for ob in (nm, nm + '_alto'):
                if ob in bpy.data.objects: ob_ = bpy.data.objects[ob]; ob_.location = G((i % 6) * 3.4 - 8.5, 0, -(i // 6) * 4.2)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; cam.lens = 38; co.location = G(-3, 6.5, 13); co.rotation_euler = (Vector(G(0, 0.6, -2.6)) - Vector(G(-3, 6.5, 13))).to_track_quat('-Z', 'Y').to_euler(); S.render.resolution_x, S.render.resolution_y = 1700, 950; S.view_settings.view_transform = 'AgX'; S.render.filepath = os.path.join(OPT['prova'], 'arredi.png'); S.render.image_settings.file_format = 'PNG'; S.render.threads = 4; bpy.ops.render.render(write_still=True); say('foto'); sys.exit()
finish(A)
