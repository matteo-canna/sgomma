"""I percorsi di « In fondo al mare » e « Il cuore della Terra », disegnati con Blender (il modulo `bpy`: `pip install bpy`).
Uso: python3 modelli/terra/piste.py   Mette in scena la strada (una curva, con quota e larghezza in ogni punto), la scorciatoia, i salti, le strisce turbo e i cubi (assi vuoti), salva
`modelli/terra/percorsi.blend` e poi rilegge tutto DALLA SCENA e lo scrive in src/contenuti/terra.json, da cui lo prende il gioco.
Con `python3 modelli/terra/piste.py apri` non ridisegna: legge il .blend com'e', anche ritoccato a mano. Metri; in Blender Z e' in alto e il nord del gioco (z) e' -Y."""
import json, math, os, subprocess, sys
import bpy

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); FILE = os.path.join(HERE, 'percorsi.blend'); OUT = os.path.join(ROOT, 'src', 'contenuti', 'terra.json')
G = lambda x, y, z: (x, -z, y)

def giro(cx, cz, r, a0, a1, y0, y1, n, half):
    """Un pezzo di spirale: da `a0` ad `a1` gradi, salendo da `y0` a `y1`."""
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cz + r * math.sin(math.radians(a0 + (a1 - a0) * i / n)), y0 + (y1 - y0) * i / n, half) for i in range(n)]

# ---------------------------------------------------------------- In fondo al mare: x, z, quota, mezza strada. Il pelo dell'acqua e' a zero
MARE = [(0, 60, 7, 20), (0, 115, 7, 20), (0, 165, 6.5, 19), (0, 212, 1, 18), (0, 260, -7, 18), (3, 310, -15.5, 18), (27, 360, -22, 18), (78, 390, -28, 19), (130, 368, -33, 19), (155, 312, -37, 18), (188, 262, -40, 18), (242, 245, -43, 18), (290, 278, -46, 17), (312, 335, -48, 15),
    (355, 380, -50, 13), (412, 376, -52, 13), (440, 328, -54, 13), (432, 270, -56, 13), (458, 215, -58, 15), (512, 190, -60, 17), (575, 188, -62, 17), (635, 188, -64, 17), (695, 190, -66, 17), (755, 204, -69, 18),
    (798, 248, -72, 18), (802, 308, -75, 19), (765, 354, -78, 20), (710, 368, -80, 20), (645, 368, -82, 20), (580, 370, -84, 20), (528, 400, -83, 17), (515, 450, -79, 15), (552, 492, -74, 15), (612, 492, -69, 15), (660, 455, -65, 15), (680, 400, -63, 14), (682, 340, -62.5, 14), (655, 290, -65, 15), (595, 272, -70, 16), (525, 280, -77, 15),
    (455, 300, -83, 14), (385, 310, -89, 13), (315, 305, -95, 12), (250, 300, -100, 12), (190, 268, -105, 13), (148, 212, -109, 15), (142, 150, -111, 17), (172, 98, -112, 18), (222, 66, -111, 18), (272, 56, -109, 17), (330, 46, -106, 16),
    *giro(400, -22, 64, 90, -215, -102, -73, 13, 16),
    (350, 20, -70, 15), (383, 74, -63, 15), (440, 106, -56, 15), (510, 108, -49, 16), (572, 118, -44, 17), (612, 158, -41, 18), (626, 215, -40, 18), (616, 275, -38.5, 17), (590, 335, -36.5, 15), (560, 392, -33.5, 15), (522, 444, -30, 15), (462, 474, -26.5, 16), (395, 470, -22.5, 16), (325, 440, -17.5, 16), (262, 405, -12, 16), (200, 372, -6, 16), (132, 342, 0, 16),
    (66, 324, 5.5, 16), (0, 314, 8.5, 16), (-60, 296, 8.5, 16), (-105, 252, 7.5, 16), (-122, 192, 7, 17), (-122, 130, 7, 17), (-120, 75, 7, 16), (-104, 20, 7, 15), (-62, -18, 7, 15), (-14, 2, 7, 17)]
MARE = [(x * .94, z * .94, y, h) for x, z, y, h in MARE]
# ---------------------------------------------------------------- Il cuore della Terra: la stazione dei minatori e' a zero, il cuore batte a (-330, 130), la voragine e' aperta sul cielo
CUORE = [(0, -20, 0, 20), (0, 40, 0, 20), (0, 100, 0, 20), (0, 155, -1, 18), (-12, 212, -4, 16), (-56, 258, -7.5, 14), (-112, 258, -11, 13), (-152, 222, -14.5, 13), (-196, 206, -18, 13), (-240, 232, -21, 13), (-262, 284, -24, 13), (-302, 326, -26.5, 14), (-354, 330, -28.5, 15),
    (-394, 296, -30, 15), (-404, 238, -31.5, 14), (-404, 175, -32.5, 14), (-404, 110, -33.5, 14), (-404, 45, -35, 14), (-396, -18, -37.5, 15), (-364, -72, -41, 18), (-312, -102, -45, 20), (-254, -98, -48.5, 20), (-214, -60, -52, 18), (-212, -2, -55.5, 16), (-232, 54, -58.5, 15),
    *giro(-330, 130, 82, -22, 286, -61, -76, 14, 15),
    (-262, 44, -78, 15), (-204, 58, -79.5, 16), (-150, 84, -80, 19), (-98, 72, -79, 18), (-74, 24, -77, 16), (-94, -30, -75, 15), (-146, -62, -73.5, 15), (-178, -112, -72, 15), (-152, -164, -70, 15), (-96, -176, -67.5, 15), (-54, -138, -65, 15), (-50, -80, -62.5, 15), (-46, -26, -60, 15), (-6, 8, -57, 15), (56, 14, -54, 15),
    *giro(131, -64, 80, 90, -352, -51, 13, 20, 15),
    (218, -108, 17.5, 17), (200, -170, 20, 18), (142, -206, 20.5, 18), (80, -210, 18.5, 18), (28, -180, 13, 17), (4, -128, 6, 17), (0, -74, 1, 19)]

def L(kind, d, lat=0, **k): return dict(kind=kind, d=d, lat=lat, **k)
PISTE = {
    'abisso': dict(name='In fondo al mare', punti=MARE, soft=18, glide=16, gravity=.86, forma=1, mover='granchione', mare=0, cascate=[172, 4184],
        terre=[(0, 'legno'), (168, 'sabbia'), (905, 'legno'), (1186, 'marmo'), (2060, 'roccia'), (2830, 'corallo'), (3430, 'legno'), (3560, 'corallo'), (4205, 'marmo'), (4690, 'legno')],
        salti=[L('pedana', 138, w=16, h=1.8), L('conchiglia', 442, -7), L('conchiglia', 466, 6), L('conchiglia', 490, -2), L('gradini', 1006, len=22, h=1.4, n=3), L('pedana', 1172, w=14, h=1.6), L('fossato', 1462, h=1.5, gap=13), L('gradini', 1782, len=20, h=1, n=2),
            L('getto', 2136, -5), L('getto', 2176, 5), L('getto', 2290, 0), L('tentacolo', 2676, skew=.2), L('tentacolo', 2706, skew=-.18), L('tentacolo', 2738, skew=.12), L('fossato', 3478, h=1.4, gap=12), L('pedana', 3905, -6, w=9), L('pedana', 3905, 6, w=9), L('fossato', 4418, h=1.4, gap=12, acqua=True),
            L('tentacolo', 60, cut=0, h=.45, skew=.2), L('pedana', 128, cut=0, w=8, h=1.2)],
        taglio=(400, 700, dict(side=1, turn=[.45, .55], half=5.4, pads=[.2, .8])),
        turbo=[(236, 0), (560, 6), (560, -6), (1240, 0), (1390, 7), (1390, -7), (1640, 0), (2090, 0), (2420, 0), (2600, 5), (2600, -5), (3270, 0), (3640, 0), (3800, 5), (3800, -5), (4110, 0), (4560, 0)],
        correnti=[(2868, 3180, 0, 13)], mobili=[(585, 21, .55), (4530, 20, .6)]),
    'cuore': dict(name='Il cuore della Terra', punti=CUORE, soft=18, glide=16, gravity=1, forma=1, mover='carrello', cascate=[3012],
        terre=[(0, 'legno'), (176, 'terra'), (712, 'osso'), (1022, 'basalto'), (1395, 'basalto'), (1905, 'roccia'), (2030, 'cristallo'), (2180, 'muschio'), (2700, 'roccia'), (3270, 'prato'), (3655, 'ferro'), (3800, 'legno')],
        salti=[L('radice', 506, skew=.12), L('radice', 530, skew=-.12), L('gradini', 372, len=20, h=1.1, n=2), L('vertebra', 772), L('vertebra', 796), L('vertebra', 820), L('fossato', 872, h=1.4, gap=12), L('geyser', 1118, -8), L('geyser', 1150, 7), L('geyser', 1184, -1), L('fossato', 1862, h=1.5, gap=13, lava=True),
            L('pedana', 1984, -7, w=9, h=1.7), L('pedana', 1984, 7, w=9, h=1.7), L('fungo', 2496, -4), L('fungo', 2518, 4.5), L('fungo', 2540, -1), L('fossato', 2986, h=1.2, gap=11), L('radice', 3408, skew=.2), L('radice', 3434, skew=-.16), L('pedana', 3598, w=16, h=1.8),
            L('fossato', 78, cut=0, h=1.2, gap=10, lava=True)],
        taglio=(1012, 1336, dict(side=1, turn=[.45, .55], half=5.4, pads=[.2, .8])),
        turbo=[(200, 0), (470, 0), (640, 4), (640, -4), (1040, 0), (1240, 6), (1240, -6), (1470, 0), (1590, 0), (1710, 0), (1980, 0), (2350, 0), (2640, 0), (2790, 0), (2930, 0), (3110, 0), (3230, 0), (3500, 6), (3500, -6), (3720, 0)],
        correnti=[(1440, 1760, -7.5, 5)], mobili=[(230, 19, .8), (585, 19, .7), (3828, 24, .6)]),
}

# ---------------------------------------------------------------- in scena
def vuoto(nome, posto, padre, segno='PLAIN_AXES', **dati):
    o = bpy.data.objects.new(nome, None); o.empty_display_type = segno; o.empty_display_size = 3; o.location = posto; padre.objects.link(o)
    for k, v in dati.items(): o[k] = v
    return o
def curva(nome, punti, padre):
    c = bpy.data.curves.new(nome, 'CURVE'); c.dimensions = '3D'; c.resolution_u = 12; s = c.splines.new('BEZIER'); s.bezier_points.add(len(punti) - 1); s.use_cyclic_u = True
    for b, (x, z, y, h) in zip(s.bezier_points, punti): b.co = G(x, y, z); b.radius = h; b.handle_left_type = b.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(nome, c); padre.objects.link(o); return o
def campioni(def_):
    """La strada come la vede il gioco, un campione al metro: la fa src/game/track.js partendo dalla curva."""
    js = "import { makeTrack } from './src/game/track.js'; import { readFileSync } from 'node:fs'; const t = makeTrack(JSON.parse(readFileSync(0, 'utf8'))); console.log(JSON.stringify({ L: t.length, x: [...t.x], z: [...t.z], y: [...t.hy], tx: [...t.tx], tz: [...t.tz], half: [...t.halves] }));"
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=ROOT, input=json.dumps(def_), capture_output=True, text=True, check=True).stdout)
def cubi(p, T):
    """Dove stanno i cubi: una forma ogni 62 metri, diversa ogni volta, piu' quelli sospesi sopra i salti."""
    out, forme, k, half = [], [('punta', 7), ('fila', 7), ('onda', 7), ('anello', 8), ('coda', 3), ('scala', 6), ('fila', 5), ('punta', 5)], 0, lambda d: T['half'][int(d / T['L'] * len(T['half'])) % len(T['half'])]
    corsa = [s for s in p['salti'] if 'cut' not in s]; lungo = {'pedana': 9, 'gradini': 60, 'fossato': 49}; d = 108
    while d < T['L'] - 50:
        if any(s['d'] - 34 < d < s['d'] + lungo.get(s['kind'], 7) + 12 for s in corsa): d += 14; continue
        f, n = forme[k % len(forme)]; k += 1; stretta = half(d) < 14.6
        if f == 'coda': out += [(d, f, n, dict(lat=-half(d) * .38)), (d, f, n, dict(lat=half(d) * .38))]
        else: out.append((d, f, min(n, 5) if stretta and f in ('fila', 'punta') else n, dict(a=5) if stretta and f in ('onda', 'anello') else {}))
        d += 62
    for s in corsa:
        if s['kind'] == 'pedana': out.append((s['d'] + 26, 'fila', 3, dict(a=3.2, lat=s['lat'], y=4)))
        elif s['kind'] == 'fossato': out.append((s['d'] + 28, 'fila', 5, dict(a=3.6, y=2.6)))
        elif s['kind'] in ('fungo', 'conchiglia'): out.append((s['d'] + 17, 'fila', 1, dict(lat=s['lat'], y=3.2)))
        elif s['kind'] in ('getto', 'geyser'): out.append((s['d'] + 30, 'fila', 1, dict(lat=s['lat'], y=6)))
    return out + [(40, 'coda', 2, dict(cut=0)), (150, 'fila', 2, dict(a=3, cut=0))]

def disegna():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for id_, p in PISTE.items():
        c = bpy.data.collections.new(id_); bpy.context.scene.collection.children.link(c)
        for k in ('name', 'soft', 'glide', 'gravity', 'forma', 'mover'): c[k] = p[k]
        curva(f'{id_} strada', p['punti'], c); T = campioni(traccia(c)); N = len(T['x'])
        def at(d, lat=0., su=0.): i = int(d / T['L'] * N) % N; return G(T['x'][i] - T['tz'][i] * lat, T['y'][i] + su, T['z'][i] + T['tx'][i] * lat)
        for d, t in p['terre']: vuoto(f'{id_} terra {t}', at(d, 0, 3), c, 'SPHERE', d=d, terra=t)
        for s in p['salti']: vuoto(f"{id_} salto {s['kind']}", at(p['taglio'][0] if 'cut' in s else s['d'], s['lat'], 1), c, 'CONE', **s)
        a, b, e = p['taglio']; vuoto(f'{id_} scorciatoia da', at(a, e['side'] * 18), c, 'ARROWS', d=a, **e); vuoto(f'{id_} scorciatoia a', at(b, e['side'] * 18), c, 'ARROWS', d=b)
        for d, lat in p['turbo']: vuoto(f'{id_} turbo', at(d, lat), c, 'SINGLE_ARROW', d=d, lat=lat)
        for a, b, lat, w in p['correnti']: vuoto(f'{id_} corrente', at(a, lat), c, 'CIRCLE', d0=a, d1=b, lat=lat, w=w)
        for d, amp, v in p['mobili']: vuoto(f'{id_} mobile', at(d), c, 'IMAGE', d=d, amp=amp, speed=v)
        for d in p['cascate']: vuoto(f'{id_} acqua', at(d, 0, 4), c, 'CUBE', d=d)
        if 'mare' in p: c['mare'] = p['mare']
        for d, f, n, e in cubi(p, T): vuoto(f'{id_} cubi {f}', at(p['taglio'][0] + d if 'cut' in e else d, e.get('lat', 0), 1.5 + e.get('y', 0)), c, 'CUBE', d=d, forma=f, n=n, extra=json.dumps(e))
    bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=FILE, compress=True)

# ---------------------------------------------------------------- dalla scena al gioco
tondo = lambda v, n=2: int(round(v)) if abs(v - round(v)) < 1e-6 else round(v, n)
def pulito(v): return v.to_list() if hasattr(v, 'to_list') else v
def traccia(c):
    """La curva di Blender diventa l'elenco dei punti: [x, z, quota, mezza strada]."""
    o = next(q for q in c.objects if q.type == 'CURVE'); return dict(id=c.name, theme=c.name, name=c['name'], grip=1, mover=c['mover'], half=17, wall=21, edge=4, pace=1.1, bank=9, soft=c['soft'], glide=c['glide'], gravity=c['gravity'], slancio=1.28, forma=c['forma'], points=[[tondo(b.co.x), tondo(-b.co.y), tondo(b.co.z), tondo(b.radius)] for b in o.data.splines[0].bezier_points], pads=[], ramps=[], movers=[])
def raccogli(c):
    d = traccia(c); L_ = campioni(d)['L']; f = lambda v: round(v / L_, 6); n = c.name; got = lambda k: [o for o in c.objects if o.type == 'EMPTY' and o.name.startswith(f'{n} {k}')]; dati = lambda o, *via: {k: pulito(o[k]) for k in o.keys() if k not in via}
    d['pads'] = [dict(f=f(o['d']), lat=o['lat']) for o in sorted(got('turbo'), key=lambda o: o['d'])]; d['movers'] = [dict(f=f(o['d']), amp=o['amp'], speed=o['speed']) for o in got('mobile')]; d['lands'] = [[f(o['d']), o['terra']] for o in sorted(got('terra'), key=lambda o: o['d'])]
    d['leaps'] = sorted((dati(o) for o in got('salto')), key=lambda s: ('cut' in s, s['d'], s['lat'])); a, b = got('scorciatoia da')[0], got('scorciatoia a')[0]; d['cuts'] = [dict(**{'from': f(a['d']), 'to': f(b['d'])}, **dati(a, 'd'))]
    d['falls'] = [f(o['d']) for o in sorted(got('acqua'), key=lambda o: o['d'])]; d.update({'mare': c['mare']} if 'mare' in c else {})
    d['correnti'] = [dati(o) for o in got('corrente')]; d['cubi'] = [[o['d'], o['forma'], o['n'], json.loads(o['extra'])] for o in sorted(got('cubi'), key=lambda o: ('cut' in json.loads(o['extra']), o['d']))]
    r = lambda v: tondo(v, 6) if isinstance(v, float) else [r(q) for q in v] if isinstance(v, list) else {k: r(q) for k, q in v.items()} if isinstance(v, dict) else v; return r(d)
if __name__ == '__main__':
    if 'apri' in sys.argv: bpy.ops.wm.open_mainfile(filepath=FILE)
    else: disegna()
    tutte = [raccogli(c) for c in bpy.context.scene.collection.children]; open(OUT, 'w').write('[\n' + ',\n'.join(json.dumps(t, ensure_ascii=False, separators=(',', ':')) for t in tutte) + '\n]\n'); print({t['id']: (len(t['points']), len(t['leaps']), len(t['cubi'])) for t in tutte}, os.path.getsize(FILE) // 1024, 'KB')
