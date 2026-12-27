# I sedici piloti. Corpo, guanti e sciarpa nascono dalla stessa creta; testa, colori e coda sono di ciascuno.
#   Blender -b -P modelli/piloti.py -- volpe orso …  (senza nomi: tutti)
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from attrezzi import *

blend = lambda a, b, t: a + (b - a) * np.asarray(t)[:, None]
fill = lambda q, h: np.repeat(lin(h)[None], len(q[0]), 0)
side = lambda p: [np.abs(p[0]), p[1], p[2]]
near = lambda d, a=0.03, b=0.0: step(a, b, d)  # 1 dove si è dentro (o quasi) alla forma d
R = math.radians

def skull(p, r=(0.55, 0.5, 0.52), y=0.05): ax = side(p); return join(ell(p, (0, y, -0.04), r), ell(ax, (r[0] * 0.6, y - 0.2, 0.1), (r[0] * 0.5, 0.24, 0.27)), 0.16)
def tufts(p, d, list_, k=0.07):
    for a, b, r in list_: d = join(d, horn(p, a, b, r, 0.012), k)
    return d
CIUFFO = [((0, 0.5, 0.08), (0.02, 0.72, -0.1), 0.1), ((0.1, 0.5, 0.05), (0.17, 0.66, -0.12), 0.08), ((-0.09, 0.5, 0.04), (-0.13, 0.68, -0.14), 0.08)]
GUANCE = [((0.46, -0.12, 0.02), (0.72, -0.2, -0.14), 0.13), ((0.44, -0.24, 0.02), (0.66, -0.38, -0.12), 0.12), ((0.36, -0.33, 0), (0.5, -0.52, -0.1), 0.11)]
socket = lambda p, d, e=(0.215, 0.115, 0.42), k=1: cut(d, ell(side(p), (e[0], e[1], e[2] + 0.14 * k), (0.15 * k, 0.17 * k, 0.12 * k)), 0.05)
def smile(c, q, y0, curve=1.5, wide=0.17, z0=0.4, color='#3a1a10', w=0.016): a = np.abs(q[0]); return blend(c, lin(color), step(w, w * 0.4, np.abs(q[1] - y0 - curve * a * a)) * step(z0, z0 + 0.08, q[2]) * step(wide + 0.03, wide, a))

def eyes(iris, lid, e=(0.215, 0.115, 0.42), k=1.0, yaw=0.3, mood=-0.25, shut=0.62, slit=False, white='#ffffff', name=''):
    IR, LI = mat('iride' + name, iris, 0.15), mat('palpebra' + name, lid, 0.8, grain=0.4, grain_scale=40); W = WHITE if white == '#ffffff' else mat('bianco' + name, white, 0.2); face = []
    for s in (1, -1):
        t = (0.05, yaw * s, 0); u = Vector((math.sin(yaw * s * 0.45), 0.04, math.cos(yaw * s * 0.45))); at = lambda d, x=0, y=0: (e[0] * s + (u.x * d + x) * k, e[1] + y * k, e[2] + u.z * d * k); z = lambda *v: tuple(i * k for i in v)
        face += [orb(W, at(0), z(0.14, 0.168, 0.12), t, 20, 14), orb(IR, at(0.078), z(0.084, 0.108, 0.05), t), orb(PUPIL, at(0.108), z(0.024 if slit else 0.05, 0.08 if slit else 0.072, 0.028), t, 14, 10), orb(SPARK, at(0.128, 0.026, 0.046), z(0.022, 0.025, 0.012), t, 8, 6)]
        o = orb(LI, (0, 0, 0), (1, 1, 1), n=22, k=16); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=G(0, shut, 0), plane_no=Vector(G(mood * s, 1, 0.1)), clear_inner=True); b.to_mesh(o.data); b.free()
        face.append(place(o, (e[0] * s + 0.006 * s, e[1] + 0.003, e[2] + 0.002), (0.05, yaw * s, 0), z(0.151, 0.181, 0.134)))
    return face
def goggles(rim, y=0.0):
    out = []
    for s in (1, -1): r = (-0.72, 0.26 * s, 0); g = (0.155 * s, 0.45 + y, 0.37); out += [ring(rim, g, 0.135, 0.034, (r[0] + math.pi / 2, 0, -0.26 * s), 22, 8), orb(GLASS, g, (0.128, 0.128, 0.05), r, 18, 8), tube(IRON, (0.315 * s, 0.41 + y, 0.3), 0.034, 0.1, (0, 0, 1.1 * s), 8, 0.006)]
    return out + [box(LEATHER, (0, 0.465 + y, 0.41), (0.09, 0.05, 0.04), 0.012)]
nose = lambda at, size=(0.088, 0.066, 0.062), m=None: orb(m or BLACK, at, size)

def chain(p, pts, fat, k=0.05):
    d = None
    for i in range(len(pts) - 1): h = horn(p, pts[i], pts[i + 1], fat[i], fat[i + 1]); d = h if d is None else join(d, h, k)
    return d

# ================================================================== teste, colori, code
WHO = {}
def who(id): return lambda f: WHO.__setitem__(id, f)

@who('volpe')
def _():
    f = (1, 1, 1.9); muzzle = lambda p: horn(p, (0, -0.12, 0.36), (0, -0.13, 0.83), 0.255, 0.1); base = lambda p: join(skull(p), muzzle(p), 0.17)
    def head(p):
        ax = side(p); d = base(p); d = join(d, ell(p, (0, -0.285, 0.44), (0.15, 0.085, 0.27)), 0.035); d = join(d, ell(ax, (0.2, 0.27, 0.36), (0.16, 0.055, 0.1)), 0.09); d = tufts(ax, d, GUANCE); d = tufts(p, d, CIUFFO)
        ear = cut(horn(ax, (0.33, 0.38, -0.05), (0.5, 1.02, -0.12), 0.255, 0.028, f), horn(ax, (0.345, 0.45, 0.115), (0.488, 0.9, 0.0), 0.165, 0.02, f), 0.03); return socket(p, join(d, ear, 0.07))
    def color(q):
        x, y, z = q; a = np.abs(x); c = blend(fill(q, '#f47a1c'), lin('#cf4d0c'), step(0.05, 0.6, -z) * 0.45); low = step(0.05, -0.05, y + np.maximum(0, z - 0.25) * 0.16 - a * 0.22 + 0.02 * np.sin(x * 40)); c = blend(c, lin('#fff1de'), low * step(-0.12, 0.08, z + 0.03 * np.sin(y * 45)))
        c = blend(c, lin('#2c1812'), step(0.62, 0.7, y - 0.05 * np.sin(x * 60)) * step(0.2, 0.3, a)); c = blend(c, lin('#ffd8c0'), near(horn([a, y, z], (0.345, 0.45, 0.115), (0.488, 0.9, 0.0), 0.165, 0.02, f), 0.02, 0.0) * step(0.42, 0.5, y))
        c = blend(c, lin('#7a2c08'), step(0.05, 0.025, np.hypot((a - 0.225) * 0.32, y - 0.335 - 0.25 * (a - 0.2))) * step(0.3, 0.4, z) * step(0.13, 0.11, np.abs(a - 0.22))); return smile(c, q, -0.262, z0=0.42)
    curl = lambda t: np.array([0.07 * math.sin(t * 5), 0.12 * t + 0.72 * t ** 1.7, -1.32 * t + 0.12 * t ** 3]); fat = lambda t: 0.105 + 0.215 * math.sin(min(1, t * 1.06) ** 1.25 * math.pi) ** 0.9 * (1 if t < 0.6 else 1.04)
    def tail(p):
        T = [i / 9 * 0.93 for i in range(10)]; d = chain(p, [curl(t) for t in T], [fat(t) for t in T]); d = join(d, horn(p, curl(0.9), curl(1.13), 0.12, 0.012), 0.08)
        for i in range(16): t = 0.38 + 0.58 * (i / 16); a = i * 2.4; o = np.array([math.cos(a), math.sin(a), 0]); d = join(d, horn(p, curl(t) + o * fat(t) * 0.62, curl(min(1.1, t + 0.17)) + o * (fat(min(1, t + 0.17)) + 0.075), 0.1, 0.01), 0.06)
        return d
    def tail_color(q): x, y, z = q; e = -z + 0.18 * y; return blend(blend(fill(q, '#f47a1c'), lin('#cf4d0c'), step(0.45, 0.0, e) * 0.6), lin('#fff1de'), step(0.97, 1.05, e + 0.035 * np.sin(x * 50) + 0.035 * np.sin(y * 43)))
    return dict(head=head, color=color, skull=base, face=[nose((0, -0.075, 0.93)), *eyes('#a8571a', '#d9600f', mood=-0.4, shut=0.7), *goggles(GOLD)], strap=True, fur=('#f47a1c', '#fff1de', '#2c1812'), scarf='#1f9fb0', tail=(tail, tail_color, (-0.55, -0.35, -1.75), (0.55, 1.35, 0.2), 2300))

def bear(coat, light_, ear_in, patch=None, dark=None):
    muzzle = lambda p: ell(p, (0, -0.15, 0.42), (0.27, 0.205, 0.27)); ears = lambda ax: ell(ax, (0.43, 0.44, -0.04), (0.205, 0.205, 0.115)); inner = lambda ax: ell(ax, (0.435, 0.445, 0.07), (0.13, 0.13, 0.075))
    base = lambda p: skull(p, (0.6, 0.53, 0.54))
    def head(p): ax = side(p); d = join(base(p), muzzle(p), 0.06); d = join(d, ell(p, (0, -0.29, 0.4), (0.15, 0.08, 0.2)), 0.03); d = join(d, ell(ax, (0.2, 0.28, 0.38), (0.15, 0.05, 0.08)), 0.09); d = tufts(ax, d, [((0.5, -0.12, 0.02), (0.7, -0.22, -0.08), 0.13), ((0.46, -0.26, 0.02), (0.6, -0.42, -0.08), 0.12)]); d = tufts(p, d, CIUFFO); return socket(p, join(d, cut(ears(ax), inner(ax), 0.03), 0.05))
    def color(q):
        x, y, z = q; a = np.abs(x); ax = [a, y, z]; c = fill(q, coat); c = blend(c, c * 0.72, step(0.0, 0.6, -z) * 0.6)
        if patch: c = blend(c, lin(patch), near(ell(ax, (0.245, 0.08, 0.42), (0.2, 0.235, 0.3)), 0.02, 0.0)); c = blend(c, lin(patch), near(ears(ax), 0.02, 0.0))
        else: c = blend(c, lin(light_), near(ell(ax, (0.21, 0.36, 0.4), (0.1, 0.05, 0.1)), 0.02, 0.0) * 0.75)
        c = blend(c, lin(light_), near(muzzle(p := q), 0.022, 0.004)); c = blend(c, lin(ear_in), near(inner(ax), 0.02, 0.0)); return smile(c, q, -0.27, 1.6, 0.13, 0.42)
    return dict(head=head, color=color, skull=base, muzzle=muzzle)

@who('orso')
def _(): b = bear('#8a4b27', '#f0c79a', '#e3a878'); return dict(**b, face=[nose((0, -0.045, 0.675), (0.11, 0.078, 0.06)), *eyes('#5b3413', '#74401f', mood=-0.1, shut=0.84)], fur=('#8a4b27', '#d9a26c', '#5d3018'), scarf='#ffc21f', wide=1.12)
@who('panda')
def _(): b = bear('#fbf8f2', '#fffdf8', '#4a4e5a', '#23262f'); return dict(**b, face=[nose((0, -0.045, 0.675), (0.1, 0.07, 0.055)), *eyes('#6b4423', '#2b2f39', mood=0.0, shut=0.88)], sleeves=True, fur=('#fbf8f2', '#fbf8f2', '#23262f'), scarf='#e8353c', wide=1.12)

@who('rana')
def _():
    base = lambda p: join(ell(p, (0, -0.05, -0.02), (0.63, 0.42, 0.55)), ell(p, (0, -0.16, 0.12), (0.6, 0.28, 0.5)), 0.12); lobe = lambda ax: ell(ax, (0.31, 0.36, 0.1), (0.235, 0.25, 0.24)); lip = lambda q: q[1] + 0.13 - 0.42 * q[0] ** 2
    def head(p): ax = side(p); d = join(base(p), lobe(ax), 0.07); d = np.maximum(d, -np.maximum(np.maximum(np.abs(lip(p)) - 0.013, -(d + 0.03)), 0.05 - p[2])) if 0 else cut(d, both(np.maximum(np.abs(lip(p)) - 0.016, 0.02 - p[2]), -(base(p) + 0.045), 0.01), 0.02); d = cut(d, ell(ax, (0.09, 0.08, 0.545), (0.028, 0.02, 0.05)), 0.02); return socket(p, d, (0.31, 0.4, 0.2), 1.05)
    def color(q):
        x, y, z = q; a = np.abs(x); c = blend(fill(q, '#3fbf4e'), lin('#1f8f3c'), step(-0.05, 0.6, -z) * 0.7); c = blend(c, lin('#8fe35a'), step(0.1, 0.45, z) * step(-0.15, 0.1, y) * 0.55); c = blend(c, lin('#f2f7b8'), step(0.02, -0.03, lip(q)) * step(-0.35, 0.05, z))
        for X, Y, Z, r in ((0.0, 0.33, -0.18, 0.09), (0.2, 0.3, -0.32, 0.075), (0.42, 0.14, -0.22, 0.085), (0.14, 0.16, -0.5, 0.08), (0.36, -0.02, -0.42, 0.065), (0.5, 0.0, 0.12, 0.05)): c = blend(c, lin('#147a33'), step(r, r * 0.75, np.sqrt((a - X) ** 2 + (y - Y) ** 2 + (z - Z) ** 2)) * 0.9)
        c = blend(c, lin('#ff9d8a'), step(0.12, 0.03, np.hypot(a - 0.42, y + 0.05)) * step(0.1, 0.25, z) * 0.55); return blend(c, lin('#17572a'), step(0.017, 0.006, np.abs(lip(q))) * step(0.02, 0.08, z))
    return dict(head=head, color=color, smooth=0.42, face=eyes('#f0a21a', '#2f9f42', (0.31, 0.4, 0.2), 1.05, 0.22, -0.1, 0.8), fur=('#3fbf4e', '#f2f7b8', '#24983f'), scarf='#ff7a26', wide=1.08)

@who('pinguino')
def _():
    base = lambda p: skull(p, (0.56, 0.54, 0.52)); beak = lambda p: join(horn([p[0], (p[1] + 0.1) * 1.5, p[2]], (0, 0.0, 0.42), (0, -0.09, 0.8), 0.17, 0.035), horn([p[0], (p[1] + 0.19) * 1.6, p[2]], (0, 0.0, 0.4), (0, -0.02, 0.62), 0.13, 0.04), 0.012)
    def head(p): ax = side(p); d = tufts(p, base(p), [((0, 0.5, 0.05), (0.02, 0.8, -0.06), 0.09), ((0.07, 0.5, 0.0), (0.2, 0.72, -0.14), 0.075), ((-0.06, 0.5, 0.0), (-0.16, 0.74, -0.16), 0.075)]); return socket(p, join(d, beak(p), 0.025))
    def color(q):
        x, y, z = q; a = np.abs(x); ax = [a, y, z]; c = blend(fill(q, '#26365f'), lin('#16203f'), step(0.0, 0.5, -z)); mask = np.minimum(np.hypot((a - 0.2) / 0.27, (y - 0.09) / 0.29), np.hypot(a / 0.42, (y + 0.24) / 0.27)); c = blend(c, lin('#fffaf0'), step(1.05, 0.95, mask + 0.03 * np.sin(x * 50 + y * 20)) * step(0.02, 0.12, z))
        c = blend(c, lin('#ffb3a0'), step(0.13, 0.03, np.hypot(a - 0.37, y + 0.14)) * step(0.15, 0.25, z) * 0.6); c = blend(c, lin('#ff9c1c'), near(beak(q), 0.02, 0.006) * step(0.36, 0.4, z)); return blend(c, lin('#a8480a'), step(0.012, 0.004, np.abs(y + 0.187 - 0.06 * (z - 0.6))) * step(0.5, 0.55, z))
    return dict(head=head, color=color, skull=base, face=[*eyes('#3f6fd8', '#26365f', (0.205, 0.115, 0.395), mood=-0.12, shut=0.86), *goggles(mat('rosso', '#e2342f', 0.35), 0.03)], strap=True, fur=('#26365f', '#fffaf0', '#1a264a'), scarf='#e8353c', wide=1.12)

@who('leone')
def _():
    muzzle = lambda p: join(ell(side(p), (0.095, -0.17, 0.5), (0.16, 0.13, 0.16)), horn(p, (0, -0.08, 0.35), (0, -0.05, 0.58), 0.17, 0.1), 0.06)
    def mane(p):
        d = ell(p, (0, 0.05, -0.22), (0.68, 0.66, 0.42))
        for i in range(15): a = i / 15 * 2 * math.pi + 0.2; c, s = math.cos(a), math.sin(a); k = 0.88 + 0.07 * (i % 2); d = join(d, horn(p, (0.5 * c, 0.05 + 0.5 * s, -0.08), (k * c, 0.05 + k * s, -0.26), 0.17, 0.02), 0.05); d = join(d, horn(p, (0.45 * c, 0.05 + 0.45 * s, -0.35), (0.78 * math.cos(a + 0.2), 0.05 + 0.78 * math.sin(a + 0.2), -0.6), 0.17, 0.02), 0.05)
        return d
    face_ = lambda p: skull(p, (0.52, 0.49, 0.54)); ears = lambda ax: ell(ax, (0.44, 0.52, 0.02), (0.15, 0.15, 0.08)); inner = lambda ax: ell(ax, (0.44, 0.52, 0.09), (0.09, 0.09, 0.05))
    def head(p): ax = side(p); d = join(face_(p), mane(p), 0.03); d = join(d, muzzle(p), 0.05); d = join(d, ell(p, (0, -0.3, 0.42), (0.13, 0.08, 0.17)), 0.03); d = join(d, ell(ax, (0.2, 0.28, 0.39), (0.15, 0.05, 0.08)), 0.08); return socket(p, join(d, cut(ears(ax), inner(ax), 0.02), 0.03))
    def color(q):
        x, y, z = q; a = np.abs(x); ax = [a, y, z]; c = blend(fill(q, '#c4581a'), lin('#8a3710'), step(-0.1, 0.5, -z)); f = np.minimum(face_(q), muzzle(q)); c = blend(c, lin('#f8bd3c'), near(f, 0.025, 0.004) * step(-0.02, 0.06, z)); c = blend(c, lin('#f8bd3c'), near(ears(ax), 0.02, 0.0)); c = blend(c, lin('#ffe6c0'), near(inner(ax), 0.02, 0.0))
        c = blend(c, lin('#fff3d8'), near(np.minimum(ell(ax, (0.095, -0.17, 0.5), (0.16, 0.13, 0.16)), ell(q, (0, -0.3, 0.42), (0.13, 0.08, 0.17))), 0.022, 0.005)); c = blend(c, lin('#a34d12'), near(ell(ax, (0.2, 0.33, 0.43), (0.11, 0.035, 0.1)), 0.02, 0.0)); return smile(c, q, -0.235, 1.2, 0.14, 0.45)
    P = [(0.05 * math.sin(i), 0.05 + 0.55 * (i / 8) ** 1.6 + 0.05 * math.sin(i * 0.9), -0.15 * i) for i in range(9)]
    def tail(p): d = chain(p, P, [0.075, 0.07, 0.065, 0.06, 0.06, 0.06, 0.06, 0.07, 0.08]); return tufts(p, d, [((P[7]), (P[8][0] + 0.16 * math.cos(i * 1.05), P[8][1] + 0.16 + 0.13 * math.sin(i * 1.05), P[8][2] - 0.28), 0.1) for i in range(6)], 0.05)
    tail_color = lambda q: blend(fill(q, '#f8bd3c'), lin('#a8481a'), step(-1.0, -1.1, q[2]))
    return dict(head=head, color=color, face=[nose((0, -0.045, 0.66), (0.1, 0.066, 0.055), mat('naso_leone', '#6a2c12', 0.3)), *eyes('#3f8f3a', '#e0a02a', mood=-0.3, shut=0.72)], fur=('#f8bd3c', '#fff3d8', '#d98f22'), scarf='#c9302c', tail=(tail, tail_color, (-0.35, -0.2, -1.6), (0.35, 1.2, 0.15), 1300), wide=1.06)

@who('maiale')
def _():
    snout = lambda p: both(np.hypot(p[0], (p[1] + 0.1) * 1.2) - 0.215, np.abs(p[2] - 0.5) - 0.175, 0.07); f = (1, 1, 1)
    ear = lambda ax: both(horn(ax, (0.36, 0.38, 0.02), (0.64, 0.6, 0.3), 0.21, 0.03), np.abs((ax[1] - 0.44) - 0.75 * (ax[2] - 0.06) - 0.28 * (ax[0] - 0.4)) - 0.055, 0.03)
    def head(p): ax = side(p); d = join(skull(p, (0.59, 0.53, 0.53)), snout(p), 0.06); d = cut(d, ell(ax, (0.085, -0.09, 0.69), (0.04, 0.062, 0.05)), 0.02); d = join(d, ell(p, (0, -0.3, 0.33), (0.24, 0.12, 0.17)), 0.08); d = join(d, ear(ax), 0.05); return socket(p, tufts(p, d, [((0, 0.5, 0.1), (0.04, 0.7, 0.14), 0.07), ((-0.05, 0.5, 0.06), (-0.1, 0.66, 0.02), 0.06)]))
    def color(q):
        x, y, z = q; a = np.abs(x); ax = [a, y, z]; c = blend(fill(q, '#ff9cc0'), lin('#f0709f'), step(0.0, 0.6, -z) * 0.7); c = blend(c, lin('#ff7aa8'), near(snout(q), 0.02, 0.004) * step(0.42, 0.5, z)); c = blend(c, lin('#a02a58'), near(ell(ax, (0.085, -0.09, 0.69), (0.04, 0.062, 0.05)), 0.015, 0.0)); c = blend(c, lin('#f0568c'), near(ear(ax), 0.02, 0.0) * step(0.5, 0.62, y) * 0.8)
        c = blend(c, lin('#ff5f8f'), step(0.15, 0.03, np.hypot(a - 0.4, y + 0.1)) * step(0.1, 0.25, z) * 0.55); return smile(c, q, -0.335, 1.1, 0.17, 0.32, '#8c1b52')
    P = [(0.11 * math.cos(i * 0.75), 0.05 + 0.11 * math.sin(i * 0.75) + 0.012 * i, -0.1 - 0.026 * i) for i in range(18)]
    return dict(head=head, color=color, smooth=0.55, face=eyes('#3a7fd0', '#f07ba6', mood=-0.05, shut=0.86), fur=('#ff9cc0', '#ffd0df', '#f0709f'), scarf='#24a5d6', tail=(lambda p: chain(p, [(0.1, 0, 0.05), *P], [0.045] * 17 + [0.04, 0.02], 0.01), lambda q: fill(q, '#ff86b2'), (-0.25, -0.2, -0.7), (0.25, 0.5, 0.15), 900), wide=1.14)

@who('gatto')
def _():
    f = (1, 1, 1.9); muzzle = lambda p: join(ell(side(p), (0.085, -0.16, 0.46), (0.15, 0.115, 0.13)), ell(p, (0, -0.1, 0.42), (0.13, 0.12, 0.15)), 0.05); hole = lambda ax: horn(ax, (0.36, 0.44, 0.1), (0.47, 0.76, 0.02), 0.165, 0.02, f)
    def head(p): ax = side(p); d = join(skull(p, (0.57, 0.49, 0.52)), muzzle(p), 0.05); d = join(d, ell(p, (0, -0.27, 0.4), (0.11, 0.07, 0.14)), 0.03); d = tufts(ax, d, GUANCE[:2]); d = tufts(p, d, CIUFFO); return socket(p, join(d, cut(horn(ax, (0.34, 0.36, -0.05), (0.49, 0.9, -0.1), 0.25, 0.03, f), hole(ax), 0.03), 0.07), k=1.04)
    def stripes(c, v, on): return blend(c, lin('#4f22a0'), step(0.1, 0.35, np.sin(v)) * on * 0.9)
    def color(q):
        x, y, z = q; a = np.abs(x); ax = [a, y, z]; c = blend(fill(q, '#9a62f2'), lin('#7038cc'), step(0.0, 0.6, -z) * 0.7); c = stripes(c, a * 32 + 1.6, step(0.33, 0.4, y) * step(0.22, 0.16, a)); c = stripes(c, y * 30 + a * 6, step(0.4, 0.47, a) * step(0.32, 0.2, y) * step(0.3, 0.1, z)); c = stripes(c, y * 26, step(0.1, 0.25, -z) * step(0.5, 0.3, a) * step(0.4, 0.3, y))
        c = blend(c, lin('#fff2e8'), near(np.minimum(muzzle(q), ell(q, (0, -0.27, 0.4), (0.13, 0.09, 0.16))), 0.02, 0.003)); c = blend(c, lin('#ffb0d8'), near(hole(ax), 0.02, 0.0) * step(0.38, 0.45, y)); return smile(c, q, -0.215, 1.7, 0.13, 0.4)
    wh = [pipe(WHITE, [(0.16 * s, -0.13 - 0.035 * i, 0.55), (0.42 * s, -0.09 - 0.07 * i, 0.55), (0.68 * s, -0.09 - 0.11 * i, 0.44)], 0.0055, 4, 3) for s in (1, -1) for i in range(3)]
    P = [(0.1 * math.sin(i * 0.7), 0.02 + 0.95 * (i / 10) ** 1.5, -0.115 * i + 0.006 * i * i) for i in range(11)]
    return dict(head=head, color=color, face=[nose((0, -0.07, 0.585), (0.058, 0.042, 0.04), mat('naso_gatto', '#ff6fae', 0.3)), *eyes('#ffd21f', '#8450dc', k=1.04, mood=-0.35, shut=0.7, slit=True), *wh], fur=('#9a62f2', '#fff2e8', '#7038cc'), scarf='#ffc928', tail=(lambda p: chain(p, P, [0.09, 0.09, 0.09, 0.09, 0.095, 0.1, 0.105, 0.11, 0.115, 0.11, 0.08], 0.04), lambda q: stripes(blend(fill(q, '#9a62f2'), lin('#fff2e8'), step(0.86, 0.94, q[1])), q[2] * 22 + q[1] * 12, step(0.86, 0.8, q[1])), (-0.35, -0.2, -1.0), (0.35, 1.25, 0.15), 1200), wide=0.94)

@who('coniglio')
def _():
    f = (1, 1, 1.9); muzzle = lambda p: join(ell(side(p), (0.08, -0.15, 0.45), (0.145, 0.115, 0.14)), ell(p, (0, -0.09, 0.42), (0.12, 0.11, 0.14)), 0.05); hole = lambda ax: horn(ax, (0.245, 0.55, 0.09), (0.36, 1.12, 0.0), 0.085, 0.045, f)
    def head(p): ax = side(p); d = join(skull(p, (0.55, 0.51, 0.52)), muzzle(p), 0.05); d = join(d, ell(ax, (0.36, -0.2, 0.22), (0.2, 0.17, 0.2)), 0.06); d = tufts(ax, d, [((0.48, -0.16, 0.02), (0.68, -0.26, -0.08), 0.12)]); d = tufts(p, d, CIUFFO); ear = join(horn(ax, (0.22, 0.42, -0.06), (0.31, 0.85, -0.12), 0.13, 0.165, f), horn(ax, (0.31, 0.85, -0.12), (0.39, 1.2, -0.08), 0.165, 0.05, f), 0.03); return socket(p, join(d, cut(ear, hole(ax), 0.03), 0.05))
    def color(q):
        x, y, z = q; a = np.abs(x); ax = [a, y, z]; c = blend(fill(q, '#fff6e6'), lin('#e6d3ba'), step(0.0, 0.6, -z) * 0.7); c = blend(c, lin('#ffa9b8'), near(hole(ax), 0.02, 0.0) * step(0.45, 0.55, y)); c = blend(c, lin('#ffab9e'), step(0.15, 0.03, np.hypot(a - 0.36, y + 0.13)) * step(0.1, 0.25, z) * 0.6); c = blend(c, lin('#d8b48e'), step(1.0, 1.1, y) * 0.8); return smile(c, q, -0.2, 1.7, 0.13, 0.4)
    teeth = [box(CREAM, (0.036 * s, -0.27, 0.53), (0.066, 0.11, 0.035), 0.012) for s in (1, -1)]; puff = lambda p: tufts(p, ell(p, (0, 0.05, -0.12), (0.19, 0.19, 0.19)), [((0.1 * math.cos(i * 2.4), 0.05 + 0.1 * math.sin(i * 2.4), -0.14), (0.24 * math.cos(i * 2.4), 0.05 + 0.24 * math.sin(i * 2.4), -0.2 - 0.02 * i), 0.09) for i in range(9)], 0.04)
    return dict(head=head, color=color, face=[nose((0, -0.06, 0.565), (0.06, 0.042, 0.04), mat('naso_coniglio', '#ff7d92', 0.3)), *eyes('#18a89c', '#f0dfc8', (0.205, 0.115, 0.39), mood=0.0, shut=0.9), *teeth], fur=('#fff6e6', '#ffffff', '#ead7bf'), scarf='#ff6355', tail=(puff, lambda q: fill(q, '#fffdf6'), (-0.4, -0.35, -0.55), (0.4, 0.45, 0.15), 900), wide=0.96)

@who('elefante')
def _():
    T = [(0, -0.04, 0.38), (0, -0.12, 0.56), (0, -0.25, 0.7), (0, -0.4, 0.77), (0, -0.52, 0.86), (0, -0.52, 1.0), (0, -0.42, 1.08)]; trunk = lambda p: chain(p, T, [0.2, 0.17, 0.145, 0.125, 0.11, 0.1, 0.095], 0.06) - 0.006 * np.sin(p[1] * 60 + p[2] * 25)
    ear = lambda ax: join(ell(ax, (0.76, 0.12, -0.14 + 0.12 * (ax[0] - 0.7)), (0.33, 0.4, 0.075)), ell(ax, (0.66, -0.16, -0.12), (0.22, 0.26, 0.07)), 0.08); hole = lambda ax: join(ell(ax, (0.79, 0.12, -0.04), (0.235, 0.29, 0.07)), ell(ax, (0.69, -0.13, -0.04), (0.14, 0.17, 0.06)), 0.06)
    def head(p): ax = side(p); d = join(skull(p, (0.56, 0.55, 0.52)), ell(ax, (0.17, 0.4, 0.05), (0.25, 0.2, 0.3)), 0.1); d = join(d, trunk(p), 0.06); d = join(d, cut(ear(ax), hole(ax), 0.03), 0.06); return socket(p, tufts(p, cut(d, ell(ax, (0.035, -0.4, 1.165), (0.022, 0.022, 0.04)), 0.01), CIUFFO))
    def color(q):
        x, y, z = q; a = np.abs(x); ax = [a, y, z]; c = blend(fill(q, '#93b4d8'), lin('#6c8db8'), step(0.0, 0.5, -z) * 0.7); c = blend(c, lin('#ffb0c4'), near(hole(ax), 0.02, 0.0) * step(0.5, 0.58, a)); c = blend(c, lin('#ff9fb0'), step(0.13, 0.03, np.hypot(a - 0.38, y + 0.12)) * step(0.1, 0.25, z) * 0.5); return blend(c, lin('#5c7ba6'), step(0.3, 0.8, np.sin(y * 48 + z * 22)) * near(trunk(q), 0.02, 0.0) * step(0.5, 0.6, z) * 0.45)
    tusk = [pipe(CREAM, [(0.2 * s, -0.22, 0.38), (0.26 * s, -0.33, 0.55), (0.25 * s, -0.33, 0.7)], 0.045, 8, 4) for s in (1, -1)] + [orb(CREAM, (0.25 * s, -0.33, 0.7), (0.045, 0.045, 0.06)) for s in (1, -1)]
    P = [(0.03 * math.sin(i), -0.02 - 0.05 * i + 0.012 * i * i, -0.085 * i) for i in range(8)]
    return dict(head=head, color=color, smooth=0.7, face=[*eyes('#4a86d8', '#7f9fc6', mood=0.0, shut=0.82), *tusk], fur=('#93b4d8', '#c4d8ee', '#7091bd'), scarf='#ff8420', tail=(lambda p: tufts(p, chain(p, P, [0.06] * 8), [(P[7], (0.08 * math.cos(i * 1.6), P[7][1] + 0.08 * math.sin(i * 1.6), P[7][2] - 0.22), 0.06) for i in range(4)], 0.04), lambda q: blend(fill(q, '#86a6cc'), lin('#3b4a66'), step(-0.6, -0.66, q[2])), (-0.25, -0.35, -1.0), (0.25, 0.5, 0.15), 700), wide=1.18)

@who('gufo')
def _():
    disc = lambda p: ell(side(p), (0.215, 0.1, 0.36), (0.275, 0.29, 0.15)); beak = lambda p: horn(p, (0, 0.0, 0.46), (0, -0.2, 0.6), 0.085, 0.015)
    def head(p): ax = side(p); d = skull(p, (0.58, 0.52, 0.5)); d = join(d, disc(p), 0.03); d = join(d, beak(p), 0.012); d = tufts(ax, d, [((0.32, 0.4, 0.05), (0.58, 0.92, -0.06), 0.15), ((0.28, 0.42, 0.0), (0.42, 0.8, -0.18), 0.12), ((0.5, -0.15, 0), (0.7, -0.3, -0.1), 0.13), ((0.42, -0.28, 0), (0.55, -0.48, -0.08), 0.12)], 0.06); return socket(p, tufts(p, d, CIUFFO), k=1.2)
    def feathers(c, q, on): x, y, z = q; r = np.arctan2(x, z + 0.3); return blend(c, lin('#6d3a14'), step(0.35, 0.75, np.abs(np.sin(r * 9 + np.floor(y * 9) * 1.57)) * step(0.15, 0.5, np.mod(y * 9, 1))) * on * 0.75)
    def color(q):
        x, y, z = q; a = np.abs(x); c = feathers(fill(q, '#bd7434'), q, step(0.15, 0.0, z)); c = blend(c, lin('#8f4f1e'), step(0.5, 0.62, y) * step(0.2, 0.3, a)); k = near(disc(q), 0.025, 0.006) * step(0.3, 0.36, z); r = np.hypot(a - 0.215, y - 0.1); c = blend(c, lin('#fff0d0'), k); c = blend(c, lin('#d9a25c'), k * step(0.2, 0.27, r + 0.012 * np.sin(np.arctan2(y - 0.1, a - 0.215) * 24))); return blend(c, lin('#ffa21c'), near(beak(q), 0.015, 0.004) * step(0.44, 0.47, z))
    def tail(p):
        d = None
        for i in range(5): u = (i - 2) * 0.16; h = horn([p[0], (p[1] - 0.12 * -p[2]) * 2.6, p[2]], (u * 0.25, 0, 0.05), (u * 1.15, 0, -0.62 + abs(u) * 0.35), 0.07, 0.085); d = h if d is None else join(d, h, 0.012)
        return d
    return dict(head=head, color=color, face=eyes('#ffb81c', '#a8632a', k=1.2, mood=-0.38, shut=0.66, yaw=0.22), fur=('#bd7434', '#fbe3b8', '#8f4f1e'), body_paint=feathers, scarf='#2f9c5c', tail=(tail, lambda q: blend(fill(q, '#a8632a'), lin('#5f3110'), step(0.2, 0.6, np.sin(q[2] * 32))), (-0.45, -0.25, -0.9), (0.45, 0.4, 0.2), 700), wide=1.02)

@who('camaleonte')
def _():
    base = lambda p: join(skull(p, (0.52, 0.46, 0.52), 0.0), ell(p, (0, -0.12, 0.36), (0.33, 0.24, 0.34)), 0.14); lobe = lambda ax: ell(ax, (0.4, 0.14, 0.24), (0.225, 0.235, 0.22)); lip = lambda q: q[1] + 0.17 - 0.32 * q[0] ** 2 - 0.12 * np.maximum(0, 0.35 - q[2]); e = (0.44, 0.15, 0.33)
    def head(p):
        ax = side(p); d = join(base(p), horn([p[0] * 1.6, p[1], p[2]], (0, 0.25, 0.05), (0, 0.78, -0.42), 0.34, 0.06), 0.12); d = join(d, lobe(ax), 0.035)
        for i in range(6): d = join(d, horn(p, (0, 0.38 + 0.075 * i, 0.2 - 0.1 * i), (0, 0.47 + 0.08 * i, 0.2 - 0.12 * i), 0.05, 0.02), 0.03)
        d = cut(d, both(np.maximum(np.abs(lip(p)) - 0.014, 0.05 - p[2]), -(base(p) + 0.04), 0.01), 0.02); d = cut(d, ell(ax, (0.075, 0.03, 0.68), (0.022, 0.016, 0.04)), 0.015); return cut(d, ell(ax, (e[0] + 0.07, e[1], e[2] + 0.1), (0.13, 0.13, 0.1)), 0.04)
    def skin(c, q): x, y, z = q; s = np.sin(x * 21 + 1.3 * np.sin(y * 13)) * np.sin(y * 19 + z * 7) * np.sin(z * 17 + x * 5); return blend(blend(c, lin('#4aa80e'), step(0.12, 0.3, s) * 0.85), lin('#ffe14a'), step(0.12, 0.3, -s) * 0.7)
    def color(q):
        x, y, z = q; a = np.abs(x); ax = [a, y, z]; c = skin(blend(fill(q, '#a8e01e'), lin('#63b012'), step(0.0, 0.6, -z) * 0.7), q); c = blend(c, lin('#f4ffc0'), step(0.02, -0.03, lip(q)) * step(-0.25, 0.1, z)); c = blend(c, lin('#ff8a2a'), step(0.06, 0.0, a) * step(0.34, 0.44, y + 0.6 * z * 0) * step(0.32, 0.2, z)); r = np.hypot(np.hypot(a - e[0] - 0.05, y - e[1]), z - e[2] - 0.08); c = blend(c, lin('#37b8a0'), near(lobe(ax), 0.02, 0.0) * step(0.3, 0.6, np.sin(r * 75)) * 0.8); return blend(c, lin('#3d6b08'), step(0.016, 0.006, np.abs(lip(q))) * step(0.05, 0.1, z))
    def spiral(i): t = i / 26; a = -1.57 + max(0, t - 0.3) * 13.5; r = 0.36 * (1 - max(0, t - 0.3) / 0.7) ** 0.8 + 0.05; return (0.0, 0.0 + 0.0 * t, -0.9 * t / 0.3) if t < 0.3 else (0.02 * i / 26, 0.41 + r * math.sin(a), -0.9 - r * math.cos(a))
    P = [spiral(i) for i in range(27)]
    return dict(head=head, color=color, smooth=0.5, face=eyes('#ff9a1c', '#8fcb1c', e, 0.8, 0.62, 0.0, 0.66), fur=('#a8e01e', '#f4ffc0', '#63b012'), body_paint=lambda c, q, on: blend(c, skin(c, q), on), scarf='#8a3fe0', tail=(lambda p: chain(p, P, [0.12 - 0.0034 * i for i in range(27)], 0.02), lambda q: skin(blend(fill(q, '#a8e01e'), lin('#63b012'), step(0.2, 0.7, np.sin(q[2] * 14 + q[1] * 9)) * 0.7), q), (-0.25, -0.25, -1.55), (0.25, 0.95, 0.2), 1500), wide=0.94)

@who('squalo')
def _():
    base = lambda p: join(skull(p, (0.57, 0.5, 0.52)), horn([p[0], p[1] * 1.15, p[2]], (0, 0.02, 0.32), (0, 0.06, 0.82), 0.36, 0.13), 0.16); jaw = lambda p: ell(p, (0, -0.27, 0.34), (0.3, 0.13, 0.3)); lip = lambda q: q[1] + 0.2 - 0.5 * q[0] ** 2 - 0.05 * q[2]; e = (0.33, 0.13, 0.33)
    fin = lambda p: both(horn([p[0] * 2.4, p[1], p[2]], (0, 0.34, -0.02), (0, 0.98, -0.46), 0.33, 0.05), -ell(p, (0, 0.72, -0.86), (0.6, 0.42, 0.36)), 0.03); side_fin = lambda ax: horn([ax[0], (ax[1] + 0.06 - 0.2 * (ax[0] - 0.5)) * 2.2, ax[2]], (0.48, 0, -0.08), (0.94, 0, -0.42), 0.17, 0.03)
    def head(p):
        ax = side(p); d = join(base(p), jaw(p), 0.06); d = join(d, fin(p), 0.07); d = join(d, side_fin(ax), 0.06); d = cut(d, both(np.maximum(np.abs(lip(p)) - 0.03, 0.12 - p[2]), -(np.minimum(base(p), jaw(p)) + 0.075), 0.01), 0.02)
        for i in range(3): d = cut(d, ell(ax, (0.57 - 0.012 * i, -0.02, 0.06 - 0.1 * i), (0.07, 0.13 - 0.012 * i, 0.016)), 0.012)
        return socket(p, cut(d, ell(ax, (0.075, 0.13, 0.93), (0.025, 0.016, 0.05)), 0.015), e)
    def color(q):
        x, y, z = q; a = np.abs(x); ax = [a, y, z]; c = blend(fill(q, '#4f86a8'), lin('#2c5674'), step(0.05, 0.6, y) * 0.6 + step(0.0, 0.6, -z) * 0.3); c = blend(c, lin('#f4fbff'), step(0.02, -0.03, y + 0.09 - 0.12 * a - 0.09 * np.maximum(0, z - 0.3)) * step(-0.45, -0.2, z) * step(0.56, 0.5, a)); c = blend(c, lin('#7a1f33'), step(0.035, 0.022, np.abs(lip(q))) * step(0.14, 0.2, z) * step(-0.012, -0.03, np.minimum(base(q), jaw(q)))); return blend(c, lin('#ff9fa8'), step(0.12, 0.03, np.hypot(a - 0.42, y + 0.06)) * step(0.1, 0.25, z) * 0.45)
    teeth = []
    for i in range(9):
        u = (i - 4) * 0.066; zt = 0.7 - 1.5 * u * u; teeth += [tube(CREAM, (u, -0.165 + 0.5 * u * u + 0.05 * zt - 0.012, zt - 0.05), 0.034, 0.07, (math.pi / 2, 0, 0), 4, 0.003, 0.004)]
    P = [(0.02 * math.sin(i), 0.03 * i, -0.13 * i) for i in range(6)]
    def tail(p): d = chain(p, P, [0.17, 0.15, 0.13, 0.11, 0.095, 0.085]); t = [p[0] * 2.6, p[1], p[2]]; d = join(d, horn(t, P[5], (0, 0.72, -1.05), 0.17, 0.03), 0.05); return join(d, horn(t, P[5], (0, -0.2, -0.88), 0.14, 0.03), 0.05)
    return dict(head=head, color=color, smooth=0.36, face=[*eyes('#1d9fc4', '#3a6c8c', e, 0.94, 0.5, -0.35, 0.68), *teeth], fur=('#4f86a8', '#f4fbff', '#3a6c8c'), scarf='#ffc21f', tail=(tail, lambda q: blend(fill(q, '#4f86a8'), lin('#2c5674'), step(-0.5, -1.0, q[2])), (-0.3, -0.35, -1.25), (0.3, 0.85, 0.25), 900), wide=1.08)

@who('unicorno')
def _():
    f = (1, 1, 1.8); muzzle = lambda p: join(ell(p, (0, -0.2, 0.46), (0.205, 0.165, 0.33)), ell(p, (0, -0.02, 0.34), (0.17, 0.2, 0.22)), 0.08); hole = lambda ax: horn(ax, (0.4, 0.46, 0.06), (0.5, 0.76, 0.0), 0.095, 0.02, f); RAIN = ('#ff5fa8', '#ffb52e', '#38c8d8', '#9a62f2')
    LOCKS = [((0.04, 0.5, 0.16), (0.36, 0.2, 0.46), 0.15), ((-0.05, 0.52, 0.14), (-0.24, 0.33, 0.52), 0.14), ((0, 0.55, 0.0), (0.16, 0.78, -0.12), 0.14), ((0, 0.5, -0.2), (-0.14, 0.66, -0.5), 0.16), ((0, 0.35, -0.42), (0.13, 0.4, -0.78), 0.17), ((0, 0.12, -0.5), (-0.12, 0.08, -0.84), 0.17), ((0, -0.12, -0.46), (0.1, -0.22, -0.8), 0.16)]; mane = lambda p: tufts(p, ell(p, (0, 0.2, -0.32), (0.17, 0.44, 0.27)), LOCKS, 0.05)
    def head(p): ax = side(p); d = join(skull(p, (0.54, 0.5, 0.52)), muzzle(p), 0.08); d = cut(d, ell(ax, (0.085, -0.155, 0.755), (0.017, 0.026, 0.03)), 0.02); d = join(d, cut(horn(ax, (0.36, 0.38, -0.04), (0.52, 0.86, -0.08), 0.17, 0.02, f), hole(ax), 0.03), 0.05); return socket(p, join(d, mane(p), 0.02))
    def color(q):
        x, y, z = q; a = np.abs(x); ax = [a, y, z]; c = blend(fill(q, '#fffafc'), lin('#e4d4ea'), step(0.0, 0.6, -z) * 0.7); c = blend(c, lin('#f3dff0'), near(ell(q, (0, -0.22, 0.56), (0.25, 0.17, 0.27)), 0.03, 0.0) * step(0.45, 0.62, z)); c = blend(c, lin('#b07aa8'), near(ell(ax, (0.085, -0.155, 0.755), (0.017, 0.026, 0.03)), 0.015, 0.0)); c = blend(c, lin('#ff9cc0'), near(hole(ax), 0.02, 0.0) * step(0.44, 0.5, y)); c = blend(c, lin('#ff8fb4'), step(0.14, 0.03, np.hypot(a - 0.38, y + 0.1)) * step(0.1, 0.25, z) * 0.6)
        best = ell(q, (0, 0.2, -0.32), (0.17, 0.44, 0.27)); hair = np.repeat(lin(RAIN[3])[None], len(x), 0)
        for i, (A, B, r) in enumerate(LOCKS): h = horn(q, A, B, r, 0.012); hair = np.where((h < best)[:, None], lin(RAIN[i % 4]), hair); best = np.minimum(best, h)
        c = blend(c, hair, near(best, 0.03, 0.01)); return smile(c, q, -0.285, 1.3, 0.13, 0.55, '#8a4a80')
    H = lambda t: (0, 0.44 + 0.62 * t, 0.36 + 0.2 * t); spire = [tube(GOLD, H(i / 9), 0.098 * (1 - i / 9.6), 0.082, (0.31, 0, 0), 14, 0.014, 0.098 * (1 - (i + 0.75) / 9.6)) for i in range(9)]
    P = [(0.06 * math.sin(i * 0.8), 0.1 + 0.16 * math.sin(i * 0.5) - 0.02 * i, -0.12 * i) for i in range(9)]; S_ = lambda p, k: chain([p[0] - 0.09 * math.cos(k * 1.57), p[1] - 0.09 * math.sin(k * 1.57), p[2]], P, [0.06, 0.1, 0.13, 0.145, 0.145, 0.13, 0.1, 0.06, 0.015])
    def tail(p): d = S_(p, 0); [d := join(d, S_(p, k), 0.02) for k in (1, 2, 3)]; return d
    def tail_color(q): D = np.stack([S_(q, k) for k in range(4)]); return np.stack([lin(h) for h in RAIN])[D.argmin(0)]
    return dict(head=head, color=color, face=[*eyes('#8a4fd8', '#eec4dc', (0.21, 0.13, 0.4), mood=0.0, shut=0.88), *spire], fur=('#fffafc', '#ffffff', '#ead9ee'), scarf='#38b8e0', tail=(tail, tail_color, (-0.45, -0.4, -1.15), (0.45, 0.6, 0.2), 1300), wide=0.96)

@who('scimmia')
def _():
    muzzle = lambda p: ell(p, (0, -0.18, 0.4), (0.34, 0.215, 0.25)); mask = lambda ax: ell(ax, (0.17, 0.11, 0.34), (0.24, 0.25, 0.26)); ears = lambda ax: ell(ax, (0.68, 0.06, -0.02), (0.225, 0.25, 0.11)); inner = lambda ax: ell(ax, (0.69, 0.055, 0.075), (0.14, 0.165, 0.07))
    def head(p): ax = side(p); d = join(skull(p, (0.56, 0.52, 0.52)), muzzle(p), 0.05); d = join(d, ell(p, (0, -0.31, 0.38), (0.21, 0.08, 0.19)), 0.03); d = join(d, ell(ax, (0.18, 0.31, 0.4), (0.17, 0.05, 0.08)), 0.06); d = cut(d, ell(ax, (0.04, -0.075, 0.635), (0.022, 0.026, 0.035)), 0.015); d = tufts(p, d, [((0, 0.5, 0.12), (0.05, 0.86, 0.12), 0.11), ((0.09, 0.5, 0.08), (0.24, 0.78, 0.0), 0.09), ((-0.09, 0.5, 0.08), (-0.18, 0.78, 0.02), 0.09)]); return socket(p, join(d, cut(ears(ax), inner(ax), 0.03), 0.05))
    def color(q):
        x, y, z = q; a = np.abs(x); ax = [a, y, z]; c = blend(fill(q, '#6b3d22'), lin('#42230f'), step(0.0, 0.6, -z) * 0.6); skin = np.minimum(np.minimum(muzzle(q), mask(ax)), ell(q, (0, -0.31, 0.38), (0.21, 0.08, 0.19))); c = blend(c, lin('#f6c795'), near(skin, 0.03, 0.006) * step(0.16, 0.24, z)); c = blend(c, lin('#f2b48c'), near(inner(ax), 0.02, 0.0)); c = blend(c, lin('#7a3c22'), near(ell(ax, (0.04, -0.075, 0.635), (0.022, 0.026, 0.035)), 0.014, 0.0)); c = blend(c, lin('#ff8f7a'), step(0.12, 0.03, np.hypot(a - 0.31, y + 0.12)) * step(0.2, 0.3, z) * 0.45); return smile(c, q, -0.28, 1.3, 0.22, 0.42)
    def spiral(i): t = i / 22; a = -1.57 + max(0, t - 0.35) * 9.5; r = 0.2 * (1 - max(0, t - 0.35) * 0.9); return (0.0, 0.25 * t, -0.95 * t / 0.35) if t < 0.35 else (0.0, 0.4 + r * math.sin(a) + 0.5 * (t - 0.35), -0.95 - r * math.cos(a))
    P = [spiral(i) for i in range(23)]
    return dict(head=head, color=color, face=eyes('#7a4a1c', '#a8683c', (0.2, 0.12, 0.45), mood=0.05, shut=0.9), fur=('#6b3d22', '#f0c092', '#4e2a14'), scarf='#2fae5a', tail=(lambda p: chain(p, P, [0.075] * 23, 0.02), lambda q: blend(fill(q, '#6b3d22'), lin('#42230f'), step(-0.2, 0.2, q[1]) * 0.3), (-0.22, -0.25, -1.4), (0.22, 1.1, 0.2), 1100), wide=1.0)

@who('mucca')
def _():
    muzzle = lambda p: ell(p, (0, -0.2, 0.42), (0.32, 0.19, 0.26)); ear = lambda ax: horn([ax[0], ax[1], (ax[2] + 0.05) * 1.5], (0.48, 0.22, 0), (0.92, 0.06, 0.06), 0.13, 0.05); hole = lambda ax: horn([ax[0], ax[1], (ax[2] - 0.07) * 1.5], (0.56, 0.19, 0), (0.86, 0.08, 0.05), 0.085, 0.03); hollow = lambda ax: ell(ax, (0.11, -0.13, 0.655), (0.042, 0.05, 0.05))
    def head(p): ax = side(p); d = join(skull(p, (0.56, 0.52, 0.53)), muzzle(p), 0.06); d = join(d, ell(p, (0, -0.33, 0.36), (0.18, 0.08, 0.18)), 0.03); d = cut(d, hollow(ax), 0.02); d = join(d, cut(ear(ax), hole(ax), 0.02), 0.05); return socket(p, tufts(p, d, [((0, 0.5, 0.14), (0.06, 0.52, 0.46), 0.11), ((-0.08, 0.5, 0.12), (-0.14, 0.48, 0.44), 0.09), ((0.09, 0.5, 0.1), (0.2, 0.52, 0.4), 0.08), ((0, 0.52, 0.05), (0.03, 0.74, 0.06), 0.1)]))
    def spots(c, q, on): x, y, z = q; return blend(c, lin('#2b2430'), step(0.2, 0.3, np.sin(x * 6.3 + 0.9 + np.sin(y * 4)) * np.sin(y * 5.7 + 0.5) + 0.55 * np.sin(z * 6 + x * 3 + 1.2) - 0.1) * on)
    def color(q):
        x, y, z = q; a = np.abs(x); ax = [a, y, z]; c = blend(fill(q, '#fffaf2'), lin('#ded0c4'), step(0.0, 0.6, -z) * 0.6); c = spots(c, q, step(0.05, -0.08, z)); c = blend(c, lin('#2b2430'), step(1.05, 0.96, np.hypot((x - 0.27) / 0.25, (y - 0.14) / 0.3) + 0.04 * np.sin(y * 21 + x * 13)) * step(0.05, 0.15, z)); c = blend(c, lin('#2b2430'), near(ear(ax), 0.02, 0.0) * step(0.52, 0.6, a)); c = blend(c, lin('#ffb3c4'), near(hole(ax), 0.02, 0.0)); c = blend(c, lin('#ffb0c0'), near(np.minimum(muzzle(q), ell(q, (0, -0.33, 0.36), (0.18, 0.08, 0.18))), 0.025, 0.005) * step(0.2, 0.28, z)); c = blend(c, lin('#b04a6a'), near(hollow(ax), 0.015, 0.0)); return smile(c, q, -0.295, 1.0, 0.2, 0.44, '#9c3a58')
    horns = [orb(CREAM, ((0.28 + 0.24 * math.sin(k / 6)) * s, 0.44 + 0.4 * (k / 9) ** 1.25, -0.02 + 0.005 * k), (0.088 * (1 - k / 13),) * 3, n=10, k=7) for s in (1, -1) for k in range(10)]
    P = [(0.03 * math.sin(i), 0.02 + 0.03 * i - 0.012 * i * i, -0.1 * i) for i in range(9)]
    return dict(head=head, color=color, face=[*eyes('#4a7a3a', '#e8c8b4', mood=0.05, shut=0.88), *horns], fur=('#fffaf2', '#ffd5dc', '#2b2430'), body_paint=spots, scarf='#e8353c', tail=(lambda p: tufts(p, chain(p, P, [0.055] * 9), [(P[8], (0.1 * math.cos(i * 1.26), P[8][1] - 0.02 + 0.1 * math.sin(i * 1.26), P[8][2] - 0.28), 0.085) for i in range(5)], 0.04), lambda q: blend(fill(q, '#fffaf2'), lin('#2b2430'), step(-0.78, -0.84, q[2])), (-0.25, -0.8, -1.2), (0.25, 0.4, 0.2), 800), wide=1.14)

# ================================================================== pezzi comuni
def body(w):
    def f(p):
        p = [p[0] / (1 + (w - 1) * step(1.3, 0.95, p[1])), p[1], p[2]]; ax = side(p); d = horn(p, (0, 0.68, -0.42), (0, 1.2, -0.33), 0.375, 0.29); d = join(d, ell(p, (0, 0.98, -0.2), (0.27, 0.33, 0.24)), 0.12); d = join(d, horn(ax, (0.27, 1.24, -0.32), (0.53, 1.0, -0.02), 0.145, 0.115), 0.09); d = join(d, horn(ax, (0.53, 1.0, -0.02), (0.31, 1.06, 0.34), 0.115, 0.1), 0.06)
        d = join(d, horn(ax, (0.21, 0.6, -0.2), (0.27, 0.68, 0.62), 0.16, 0.12), 0.08)
        for X, Y in ((0.1, 0.92), (-0.12, 0.9), (0, 0.78)): d = join(d, horn(p, (X, Y + 0.2, -0.62), (X, Y - 0.02, -0.82), 0.09, 0.012), 0.08)
        return d
    return f
def body_color(top, belly, limb, paint, sleeves=False):
    def f(q):
        x, y, z = q; a = np.abs(x); c = blend(fill(q, top), lin(top) * 0.72, step(0.9, 0.5, y) * 0.6)
        if paint: c = paint(c, q, np.ones(len(x)))
        c = blend(c, lin(belly), step(0.25, 0.19, a + 0.02 * np.sin(y * 40)) * step(-0.16, -0.08, z) * step(0.7, 0.78, y)); arm = horn([a, y, z], (0.5, 1.0, 0.03), (0.31, 1.06, 0.34), 0.115, 0.1); arm = np.minimum(arm, horn([a, y, z], (0.3, 1.24, -0.3), (0.53, 1.0, -0.02), 0.145, 0.115)) if sleeves else arm; return blend(c, lin(limb), near(arm, 0.075, 0.045))
    return f
def hands(p):
    ax = side(p); d = ell(ax, (0.285, 1.08, 0.43), (0.105, 0.1, 0.115))
    for i in range(3): d = join(d, horn(ax, (0.30, 1.13 - i * 0.055, 0.47), (0.225, 1.12 - i * 0.055, 0.545), 0.047, 0.04), 0.018)
    d = join(d, horn(ax, (0.26, 1.13, 0.4), (0.19, 1.17, 0.45), 0.045, 0.036), 0.03); return join(d, horn(ax, (0.345, 1.055, 0.3), (0.325, 1.06, 0.37), 0.135, 0.13), 0.03)
def wrap(p):
    a = np.arctan2(p[0], p[2] + 0.31); r = np.hypot(p[0], p[2] + 0.31); y = p[1] - 1.44 - 0.03 * np.cos(a); f = 0.012 * np.sin(a * 7 + y * 26) + 0.012 * np.sin(y * 60 + a * 2)
    return join(np.sqrt((r - 0.29) ** 2 + (y * 0.72) ** 2) - 0.095 - f, ell(p, (-0.14, 1.47, -0.63), (0.1, 0.09, 0.075)), 0.03)
def fringe(p):
    x = p[0] - 0.035 * np.sin(p[1] * 9); z = p[2] - 0.035 * np.sin(p[1] * 7.5) - 0.012 * np.sin(p[0] * 32); w = 0.075 + 0.045 * np.clip(-p[1] / 0.8, 0, 1); d = both(both(np.abs(x) - w, np.abs(p[1] + 0.42) - 0.42, 0.02), np.abs(z) - 0.02, 0.016)
    for i in range(6): X = -0.095 + i * 0.038; d = join(d, horn(p, (X + 0.03, -0.82, -0.005), (X * 1.15 + 0.045, -0.93, 0.01), 0.016, 0.009), 0.01)
    return d

def model(id):
    wipe(); s = WHO[id](); coat = SKIN if 'smooth' in s else FUR; coat = mat('pelle_' + id, rough=s['smooth'], attr=True, grain=0.5, grain_scale=26) if 'smooth' in s else FUR
    wool = mat('lana_' + id, s['scarf'], 0.95, grain=1.0, grain_scale=70); glove = mat('guanto_' + id, s.get('glove', '#4a2b1a'), 0.6, grain=0.8, grain_scale=45, wear=0.7)
    def clay(name, f, lo, hi, vox, m, tris, color=None, flow=None, close=(), cage=None): h = sculpt(name + '_alto', f, lo, hi, vox, color, flow); give(h, m); l = light(h, name, tris); l['gabbia'] = cage or 0.022; return job(l, h, id, close)
    clay('testa', s['head'], (-1.12, -0.78, -0.85), (1.12, 1.32, 1.24), 0.0105, coat, 5200, s['color'], around((0, 0.8, 0.6), 2.4, 7), ('cinghia', 'occhi'))
    if s.get('strap'): K = s['skull']; clay('cinghia', lambda p: both(np.maximum(K(p) - 0.03, -(K(p) + 0.03)), np.abs(p[1] - 0.2 - 0.56 * p[2]) - 0.055, 0.012), (-0.7, -0.15, -0.68), (0.7, 0.64, 0.6), 0.0095, LEATHER, 800, close=('testa', 'occhi'))
    job(merge('occhi', s['face']), None, id, ('testa', 'cinghia'))
    clay('corpo', body(s.get('wide', 1)), (-0.8, 0.2, -0.95), (0.8, 1.62, 0.82), 0.011, coat, 2500, body_color(*s['fur'], s.get('body_paint'), s.get('sleeves', False)), around((0, 1, 0.05), 2.2, 6, (0, 0, -0.35)), ('collo', 'guanti'))
    clay('guanti', hands, (-0.52, 0.86, 0.12), (0.52, 1.3, 0.64), 0.0085, glove, 1200, close=('corpo',)); clay('collo', wrap, (-0.48, 1.22, -0.8), (0.48, 1.66, 0.18), 0.0085, wool, 900, close=('corpo',))
    clay('sciarpa', fringe, (-0.22, -0.97, -0.12), (0.22, 0.03, 0.12), 0.0065, wool, 560, cage=0.012)
    if 'tail' in s: f, col, lo, hi, n = s['tail']; clay('coda', f, lo, hi, 0.0105, coat, n, col, around((0, 0.35, 1), 2.4, 6))
    triangles(); stamp(id); deliver(id, [pack('Testa', ['testa', 'cinghia', 'occhi']), pack('Corpo', ['corpo', 'guanti', 'collo']), pack('Sciarpa', ['sciarpa']), *([pack('Coda', ['coda'])] if 'tail' in s else [])])

for id in WHAT or WHO: model(id)
