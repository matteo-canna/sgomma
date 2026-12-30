"""L'officina delle mappe fatte tutte in Blender (il modulo `bpy`): qui stanno gli attrezzi comuni di abisso.py e cuore.py.
Ogni cosa del mondo e' un oggetto della scena: strada, bordi, terreno, grotte, statue, animali, luci. La luce la calcola Cycles e resta cotta nei vertici (attributo `luce`).
Alla fine la scena si salva in <id>.blend e, letta da li', diventa i file del gioco (json, bin, strati, rilievi) da impacchettare con scripts/mondo.mjs.
Le misure sono quelle del gioco: metri, y in alto, avanti = (sin h, cos h), destra = (-cos h, sin h); in Blender Z e' in alto (x, -z, y)."""
import json, math, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); sys.path[:0] = [HERE, os.path.join(ROOT, 'modelli')]
import numpy as np, bpy
from mathutils import Matrix, Vector
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from gola_blender import noise, ease, modify, apply, arrays, wipe
import salti as SALTI

BOZZA = os.environ.get('BOZZA') == '1'; CHIUSO = 128; T0 = time.time()
def dico(*a): print(f'{time.time() - T0:6.1f}s', *a, flush=True)
hexa = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])
col = lambda c: hexa(c) if isinstance(c, str) else np.asarray(c, float)
dec = lambda c: c * c * (c * .305 + .695)                                                     # come la legge il gioco: colore scritto -> luce
def enc(v): c = np.sqrt(np.clip(v, 0, 1)); [c := np.clip(c - (dec(c) - v) / np.maximum(2 * c * .695 + 3 * c * c * .305, 1e-3), 0, 1) for _ in range(4)]; return c
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
mix = lambda a, b, t: a + (b - a) * t
su_b = lambda P: np.stack([P[..., 0], -P[..., 2], P[..., 1]], -1)                             # gioco -> Blender
su_g = lambda P: np.stack([P[..., 0], P[..., 2], -P[..., 1]], -1)                             # Blender -> gioco

# ---------------------------------------------------------------- forme semplici: punti e triangoli, gia' nelle misure del gioco
def griglia(P, chiusa=False):
    n, m = P.shape[:2]; i, j = np.meshgrid(np.arange(n - 1), np.arange(m if chiusa else m - 1), indexing='ij'); a, b = (i * m + j).ravel(), (i * m + (j + 1) % m).ravel(); return P.reshape(-1, 3), np.r_[np.c_[a, b, a + m], np.c_[b, b + m, a + m]]
def unisci(*L): P, F, k = [], [], 0; [(P.append(p), F.append(np.asarray(f) + sum(len(q) for q in P[:-1]))) for p, f in L]; return np.concatenate(P), np.concatenate(F)
def terna(D):
    """Due direzioni di traverso a ogni direzione, senza torcersi."""
    D = unit(D); u = np.empty_like(D); a = np.array([0, 1., 0]) if abs(D[0, 1]) < .9 else np.array([1., 0, 0]); u[0] = unit(np.cross(a, D[0]))
    for i in range(1, len(D)): v = u[i - 1] - D[i] * (u[i - 1] @ D[i]); u[i] = v / max(np.linalg.norm(v), 1e-9)
    return u, np.cross(D, u)
def tubo(C, R, lati=10, capi=True, piatto=1., giro=0.):
    """Tubo lungo i punti C, raggio R punto per punto; `piatto` schiaccia un verso."""
    C = np.asarray(C, float); R = np.broadcast_to(np.asarray(R, float), (len(C),)); u, v = terna(np.gradient(C, axis=0)); a = np.arange(lati) / lati * 2 * np.pi + giro; P = C[:, None] + (u[:, None] * np.cos(a)[None, :, None] + v[:, None] * np.sin(a)[None, :, None] * piatto) * R[:, None, None]; P, F = griglia(P, True)
    if capi: n = len(P); P = np.r_[P, C[:1], C[-1:]]; k = np.arange(lati); k2 = (k + 1) % lati; o = (len(C) - 1) * lati; F = np.r_[F, np.c_[np.full(lati, n), k2, k], np.c_[np.full(lati, n + 1), o + k, o + k2]]
    return fuori(P, F)
def fuori(P, F): a, b, c = (P[F[:, k]] - P.mean(0) for k in range(3)); return (P, F) if (a * np.cross(b, c)).sum() > 0 else (P, F[:, ::-1])
def palla(c, r, n=16, m=10): t, f = np.meshgrid(np.linspace(0, np.pi, m), np.arange(n) / n * 2 * np.pi, indexing='ij'); return fuori(*griglia(np.stack([np.sin(t) * np.cos(f), np.cos(t), np.sin(t) * np.sin(f)], -1) * r + np.asarray(c, float), True))
def scatola(c, half, yaw=0., incl=0., rollio=0.):
    P = np.array([[i, j, k] for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)], float) * half; F = np.array([[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]]); return fuori(gira(P, yaw, incl, rollio) + np.asarray(c, float), F)
def gira(P, yaw=0., incl=0., rollio=0.):
    """Rollio attorno a z, poi inclinazione attorno a x, poi giro attorno a y: come fa il gioco."""
    c, s = math.cos(rollio), math.sin(rollio); P = P @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]); c, s = math.cos(incl), math.sin(incl); P = P @ np.array([[1, 0, 0], [0, c, s], [0, -s, c]]); c, s = math.cos(yaw), math.sin(yaw); return P @ np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])
def tornio(prof, lati=20, capi=False): a = np.arange(lati) / lati * 2 * np.pi; q = np.asarray(prof, float); return fuori(*griglia(np.stack([q[:, :1] * np.cos(a), np.broadcast_to(q[:, 1:2], (len(q), lati)), q[:, :1] * np.sin(a)], -1), True))
def curva(pts, n=24):
    """Curva morbida per i punti dati."""
    P = np.asarray(pts, float); Q = np.r_[[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]; t = np.linspace(0, len(P) - 1 - 1e-6, n); i = t.astype(int); f = (t - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
def maglia(nome, P, F): m = bpy.data.meshes.new(nome); m.vertices.add(len(P)); m.vertices.foreach_set('co', su_b(np.asarray(P, float)).astype(np.float32).ravel()); F = np.asarray(F, np.int32); m.loops.add(F.size); m.loops.foreach_set('vertex_index', F.ravel()); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start', np.arange(0, F.size, 3)); m.update(calc_edges=True); return m
def legge(m): p, n, f = arrays(m); return su_g(p), su_g(n), f
def fondi(parti, voxel, lisci=3, rumore=None, tri=None):
    """Fonde pezzi che si toccano in una sola forma scolpita (Remesh a voxel di Blender), la leviga, la increspa con `rumore(P, N)` in metri e la alleggerisce."""
    P, F = unisci(*parti) if isinstance(parti, list) else parti; o = bpy.data.objects.new('fuso', maglia('fuso', P, F)); bpy.context.collection.objects.link(o); modify(o, 'REMESH', mode='VOXEL', voxel_size=voxel, use_smooth_shade=True)
    if lisci: modify(o, 'SMOOTH', factor=.5, iterations=lisci)
    apply(o); p, n, f = legge(o.data)
    if rumore is not None: p = p + n * rumore(p, n)[:, None]; o.data.vertices.foreach_set('co', su_b(p).astype(np.float32).ravel()); o.data.update()
    if tri and len(f) > tri: modify(o, 'DECIMATE', ratio=tri / len(f), use_collapse_triangulate=True); apply(o); p, n, f = legge(o.data)
    bpy.data.objects.remove(o); return p, f
def leggera(P, F, tri):
    if len(F) <= tri: return P, F
    o = bpy.data.objects.new('l', maglia('l', P, F)); bpy.context.collection.objects.link(o); modify(o, 'DECIMATE', ratio=tri / len(F), use_collapse_triangulate=True); apply(o); p, _, f = legge(o.data); bpy.data.objects.remove(o); return p, f
def normali(P, F, angolo=None):
    a, b, c = (P[F[:, k]] for k in range(3)); g = np.cross(b - a, c - a); N = np.zeros_like(P); [np.add.at(N, F[:, k], g) for k in range(3)]; return unit(N)

class Mondo:
    """Una mappa: la strada come la vede il gioco, la scena di Blender che le cresce attorno, e la consegna."""
    def __init__(s, id, pelli, mezza_uv=()):
        s.id = id; s.pelli = pelli; s.rng = np.random.default_rng(sum(map(ord, id))); wipe(); s.S = SALTI.Salti(id)
        js = f"import {{ makeTrack }} from './src/game/track.js'; import {{ trackById }} from './src/game/tracks.js'; const t = makeTrack(trackById('{id}')); console.log(JSON.stringify({{ L: t.length, step: t.step, x: [...t.x], z: [...t.z], y: [...t.hy], tx: [...t.tx], tz: [...t.tz], tilt: [...t.tilt], half: [...t.halves], wall: [...t.walls], curv: [...t.curv], land: Array.from({{ length: t.N }}, (_, i) => t.landAt(i * t.step)) }}));"
        T = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=ROOT, capture_output=True, text=True, check=True).stdout); s.L, s.step, s.land = T['L'], T['step'], np.array(T['land']); s.T = {k: np.array(T[k]) for k in ('x', 'z', 'y', 'tx', 'tz', 'tilt', 'half', 'wall', 'curv')}; s.N = len(s.T['x']); s.tree = cKDTree(np.c_[s.T['x'], s.T['z']])
        s.liste, s.gioco, s.acqua, s.foto, s.vivi, s.modelli = {}, [], [], [], [], {}
        for n in ('fisso', 'copie', 'vivo', 'luci', 'percorso'): c = bpy.data.collections.new(n); bpy.context.scene.collection.children.link(c)
        s.mat = {n: s._materiale(n, p) for n, p in pelli.items()}
    # ------------------------------------------------ strada
    def v(s, k, d): d = np.asarray(d, float) / s.step % s.N; i = np.floor(d).astype(int) % s.N; f = d - np.floor(d); a = s.T[k]; return a[i] + (a[(i + 1) % s.N] - a[i]) * f
    def pos(s, d, lat=0., su=0.):
        """Dal metro di strada, dai metri a destra e da quanto sta sopra la strada, al punto nel mondo."""
        d, lat, su = np.broadcast_arrays(*(np.asarray(q, float) for q in (d, lat, su))); w = s.v('wall', d) + 1; return np.stack([s.v('x', d) - s.v('tz', d) * lat, s.v('y', d) + s.v('tilt', d) * np.clip(lat, -w, w) + su, s.v('z', d) + s.v('tx', d) * lat], -1)
    def verso(s, d): return np.arctan2(s.v('tx', d), s.v('tz', d))
    def bump(s, d, lat=0.): return s.S.bump(d, lat)
    def vicino(s, x, z, y=None, k=60, piano=14):
        """Dalla strada piu' vicina (allo stesso piano, se si dice `y`): metri dal bordo della barriera, metro di strada, quota li'."""
        q = np.c_[np.ravel(x), np.ravel(z)]; d, i = s.tree.query(q, k=k, workers=-1); e = d - s.T['wall'][i]; h = s.T['y'][i]
        if y is not None: e = np.where(np.abs(h - np.ravel(y)[:, None]) < piano, e, 1e3 + e)
        j = e.argmin(1); r = np.arange(len(q)); return e[r, j], i[r, j] * s.step, h[r, j]
    # ------------------------------------------------ scena
    def _materiale(s, n, p):
        """La pelle anche in Blender: stessa foto, stessa misura, tinta dei vertici. Serve a Cycles per i rimbalzi di colore, e a chi apre il file."""
        m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; out = N('ShaderNodeOutputMaterial'); a = N('ShaderNodeVertexColor'); a.layer_name = 'tinta'; L_ = t.links.new
        if p.get('luce'): e = N('ShaderNodeEmission'); e.inputs[1].default_value = p['luce']; L_(a.outputs[0], e.inputs[0]); L_(e.outputs[0], out.inputs[0]); return m
        b = N('ShaderNodeBsdfDiffuse'); L_(b.outputs[0], out.inputs[0])
        if not p.get('foto'): L_(a.outputs[0], b.inputs[0]); return m
        g = N('ShaderNodeTexImage'); g.image = bpy.data.images.load(p['foto'] + '.png', check_existing=True); g.extension = 'MIRROR'; k = N('ShaderNodeMapping'); q = N('ShaderNodeTexCoord'); w, h = p['m']
        if p.get('strada'): L_(q.outputs['UV'], k.inputs[0])
        else: g.projection = 'BOX'; g.projection_blend = .2; k.inputs['Scale'].default_value = (1 / w, 1 / w, 1 / h); L_(q.outputs['Object'], k.inputs[0])
        L_(k.outputs[0], g.inputs[0]); x = N('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; L_(g.outputs[0], x.inputs[6]); L_(a.outputs[0], x.inputs[7]); L_(x.outputs[2], b.inputs[0]); return m
    def _riempi(s, m, F, pelle, tinta, uv, spigolo):
        F = np.asarray(F); nomi = [pelle] if isinstance(pelle, str) else sorted(set(pelle)); [m.materials.append(s.mat[n]) for n in nomi]
        if not isinstance(pelle, str): m.polygons.foreach_set('material_index', np.array([nomi.index(n) for n in nomi])[np.searchsorted(nomi, pelle)].astype(np.int32))
        c = np.broadcast_to(col(tinta), (len(m.vertices), 3)); a = m.color_attributes.new('tinta', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[dec(np.clip(c, 0, 1.3)), np.ones(len(c))].astype(np.float32).ravel()); m.color_attributes.new('luce', 'FLOAT_COLOR', 'POINT')
        if uv is not None: u = m.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.asarray(uv, np.float32)[F.ravel()].ravel())
        m.shade_smooth() if spigolo is None or spigolo > 0 else m.shade_flat()
        if spigolo: m.set_sharp_from_angle(angle=math.radians(spigolo))
    def pezzo(s, nome, PF, pelle, tinta=(1, 1, 1), chiuso=False, vede=0, ombra=True, uv=None, spigolo=38):
        """Un pezzo unico del mondo. `pelle`: un nome, o uno per triangolo. `chiuso`: prende la luce cotta da Cycles; se no quella del sole, con le ombre vere. `vede`: da quanti metri si disegna (0 sempre)."""
        P, F = PF; F = np.asarray(F)
        if not len(F): return None
        m = maglia(nome, P, F); s._riempi(m, F, pelle, tinta, uv, spigolo); o = bpy.data.objects.new(nome, m); o['chiuso'], o['vede'], o['ombra'] = int(chiuso), vede, int(ombra); bpy.data.collections['fisso'].objects.link(o); return o
    def modello(s, nome, pezzi, lontano=.16, **come):
        """Un oggetto che si ripete: `pezzi` = [(forma, pelle, tinta)], con la base a terra nell'origine. Tiene da se' una versione leggera per quando e' lontano."""
        def fa(nome, L):
            P, F = unisci(*[q[0] for q in L]); pelle = np.concatenate([np.full(len(q[0][1]), q[1]) if isinstance(q[1], str) else q[1] for q in L]); tinta = np.concatenate([np.broadcast_to(col(q[2]), (len(q[0][0]), 3)) for q in L]); m = maglia(nome, P, F); s._riempi(m, F, pelle, tinta, None, come.get('spigolo', 38)); return m
        s.modelli[nome] = dict(m=fa(nome, pezzi), l=fa(nome + ' leggero', [((lambda g: (g, q[1], q[2]) if len(g[0]) == len(q[0][0]) else (g, q[1], s._ricolora(q, g[0])))(leggera(*q[0], max(8, int(len(q[0][1]) * lontano)))) if isinstance(q[1], str) else q) for q in pezzi]) if lontano else None, **come); s.liste[nome] = []; return nome
    @staticmethod
    def _ricolora(q, p): c = np.broadcast_to(col(q[2]), (len(q[0][0]), 3)); return c[cKDTree(q[0][0]).query(p)[1]]
    def metti(s, nome, x, y, z, giro=0., k=1., alto=None, tinta=None):
        """Copie di un modello: ognuna e' un oggetto di Blender che condivide la stessa forma."""
        for a in zip(*(np.broadcast_to(np.asarray(q, float), np.broadcast(x, y, z, giro, k).shape).ravel() for q in (x, y, z, giro, k, k if alto is None else alto))):
            X, Y, Z, r, g, h = map(float, a); o = bpy.data.objects.new(nome, s.modelli[nome]['m']); o.location = (X, -Z, Y); o.rotation_euler = (0, 0, r); o.scale = (g, g, h); bpy.data.collections['copie'].objects.link(o); s.liste[nome].append([X, Y, Z, r, g, h, tinta])
    def lume(s, p, colore, forza, raggio=.6): q = bpy.data.lights.new('lume', 'POINT'); q.color = dec(col(colore)); q.energy = forza; q.shadow_soft_size = raggio; o = bpy.data.objects.new('lume', q); o.location = su_b(np.asarray(p, float)); bpy.data.collections['luci'].objects.link(o)
    def sole(s, verso, colore, forza): q = bpy.data.lights.new('sole', 'SUN'); q.color = dec(col(colore)); q.energy = forza; q.angle = .02; o = bpy.data.objects.new('sole', q); o.rotation_euler = Vector(su_b(np.asarray(verso, float))).to_track_quat('Z', 'Y').to_euler(); bpy.data.collections['luci'].objects.link(o)
    def cielo(s, colore, forza): w = bpy.context.scene.world = bpy.data.worlds.new('cielo'); w.use_nodes = True; b = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (*dec(col(colore)), 1); b.inputs[1].default_value = forza
    # ------------------------------------------------ strada e bordi
    def tratti(s, *quali):
        """I tratti [da, a, terreno] di strada, nell'ordine; con dei nomi, solo quelli."""
        k = np.r_[0, np.where(s.land[1:] != s.land[:-1])[0] + 1, s.N]; return [(a * s.step, b * s.step, str(s.land[a])) for a, b in zip(k[:-1], k[1:]) if not quali or s.land[a] in quali]
    def nastro(s, nome, d0, d1, sezione, pelle, tinta=(1, 1, 1), passo=2.5, buchi=None, uv=None, **come):
        """Una sezione che corre lungo la strada: `sezione(d)` -> (lat, quanto sopra). `buchi(d, lat)` dice dove manca."""
        n = max(2, int(math.ceil((d1 - d0) / passo)) + 1); d = np.linspace(d0, d1, n); lat, su = sezione(d[:, None]); lat, su = np.broadcast_arrays(lat, su); lat = np.broadcast_to(lat, (n, lat.shape[1])); P, F = griglia(s.pos(d[:, None], lat, su)); D = np.broadcast_to(d[:, None], lat.shape).ravel()
        c = tinta(D, lat.ravel(), P) if callable(tinta) else tinta; u = None
        if uv: u = np.c_[lat.ravel() / uv[0], D / uv[1]]
        if buchi is not None: F = F[~buchi(D[F].mean(1), lat.ravel()[F].mean(1))]
        return s.pezzo(nome, (P, F), pelle, c, uv=u, **come)
    def aperto(s, d, lat, r=.4):
        """Vero dove passa l'imbocco di una scorciatoia: li' il bordo non c'e'."""
        p = s.pos(d, lat); o = np.zeros(np.shape(d), bool)
        for c in s.S.cuts: m, n, q = c.dove(p[..., 0], p[..., 2]); near = np.minimum(np.abs(np.asarray(d) - c.d0), np.abs(np.asarray(d) - c.d1)) < 75; o |= near & (np.sign(lat) == c.side) & (np.abs(n) < c.half + 2.2 + r) & (m > -14) & (m < c.len + 14)
        return o
    def forme(s, **che):
        """I salti: rampe, cigli e pareti con le misure esatte della gara. `che[kind](forma, salto)` li veste."""
        for i, l in enumerate(s.S.leaps):
            if l['cut'] is None: pos = lambda m, x, up, l=l: s.pos(l['d'] + np.asarray(m, float), x, up); largo = lambda m, l=l: float(s.v('wall', l['d'] + m)) - .5
            else: c = s.S.cuts[l['cut']]; pos = lambda m, x, up, l=l, c=c: c.at(l['d'] + np.asarray(m, float), x, up); largo = lambda m, c=c: c.half + .4
            f = SALTI.Forme(s.S, l, pos, largo, i); che[l['kind']](f, l); at = l['d'] if l['cut'] is None else s.S.cuts[l['cut']].d0 + l['d']; buio = come if (come := s.chiusa(at)) else False
            for k, (P, I, pelle, tinta) in enumerate(f.out): s.pezzo(f"salto {l['kind']} {i}.{k}", (P, I), 'piano' if pelle == 'tinta' else pelle, tinta, chiuso=buio, vede=300, spigolo=50)
    chiusa = staticmethod(lambda d: False)
    # ------------------------------------------------ luce
    def _tutto(s):
        obs = [o for o in bpy.data.collections['fisso'].objects]; return obs, np.cumsum([0] + [len(o.data.vertices) for o in obs])
    def cuoci(s, campioni=48, rimbalzi=4, sonde=True, prende=1.):
        """Cycles calcola quanta luce arriva a ogni vertice (`luce`) e quanto e' in un angolo (`ombra`), in due passate su tutta la scena fusa."""
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.max_bounces = rimbalzi; sc.cycles.diffuse_bounces = rimbalzi; sc.cycles.sample_clamp_indirect = 6; sc.cycles.use_denoising = False; sc.render.threads_mode = 'AUTO'; sc.render.bake.target = 'VERTEX_COLORS'; sc.render.bake.margin = 0
        obs, at = s._tutto(); P, F, C, I = [], [], [], []; nomi = list(s.mat)
        for o, k in zip(obs, at): p, n, f = legge(o.data); c = np.empty(len(p) * 4, np.float32); o.data.color_attributes['tinta'].data.foreach_get('color', c); mi = np.empty(len(o.data.polygons), np.int32); o.data.polygons.foreach_get('material_index', mi); loc = np.array([nomi.index(m.name) for m in o.data.materials]); P.append(p); F.append(f + k); C.append(c.reshape(-1, 4)); I.append(loc[mi])
        copie = [(n, i, q) for n, l in s.liste.items() for i, q in enumerate(l)]; m_ = len(copie); base = at[-1]
        if m_: # una sonda per ogni copia: due faccine, una in su e una di lato, sospese a meta' altezza
            X = np.array([[q[0], q[1] + max(.35, s.modelli[n].get('sonda', .5) * q[5]), q[2]] for n, _, q in copie]); e = .05; q1 = np.stack([X + v for v in ([-e, 0, -e], [e, 0, -e], [0, 0, e])], 1); P.append(q1.reshape(-1, 3)); k = np.arange(m_)[:, None] * 3 + base; F.append(k + [0, 2, 1]); C.append(np.ones((m_ * 3, 4), np.float32)); I.append(np.full(m_, nomi.index('piano')))
        m = maglia('cottura', np.concatenate(P), np.concatenate(F)); [m.materials.append(s.mat[n]) for n in nomi]; m.polygons.foreach_set('material_index', np.concatenate(I).astype(np.int32)); a = m.color_attributes.new('tinta', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate(C).astype(np.float32).ravel()); m.uv_layers.new(name='UVMap'); m.shade_smooth()
        o = bpy.data.objects.new('cottura', m); sc.collection.objects.link(o)
        for q in obs: q.hide_render = True
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; out = {}
        vicini = np.concatenate(F)
        for nome, tipo, n in (('luce', 'DIFFUSE', campioni), ('ombra', 'AO', max(16, campioni // 2))):
            b = m.color_attributes.new(nome, 'FLOAT_COLOR', 'POINT'); m.color_attributes.active_color = b; sc.cycles.samples = 6 if BOZZA else n; sc.render.bake.use_pass_direct = sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False
            if sc.world: sc.world.light_settings.distance = 14
            bpy.ops.object.bake(type=tipo); v = np.empty(len(m.vertices) * 4, np.float32); m.color_attributes[nome].data.foreach_get('color', v); v = v.reshape(-1, 4)[:, :3].astype(float); w = v.copy(); k = np.ones(len(v)) # una levigata leggera toglie i puntini
            for a_, b_ in ((0, 1), (1, 2), (2, 0)): np.add.at(w, vicini[:, a_], v[vicini[:, b_]] * .5); np.add.at(k, vicini[:, a_], .5)
            out[nome] = w / k[:, None]; dico('cotta', nome, len(v), 'vertici', np.percentile(out[nome].max(1), (5, 50, 95)).round(2))
        for q, k, k1 in zip(obs, at, at[1:]): q.hide_render = False; q.data.color_attributes['luce'].data.foreach_set('color', np.c_[out['luce'][k:k1], np.ones(k1 - k)].astype(np.float32).ravel()); (q.data.color_attributes.get('ombra') or q.data.color_attributes.new('ombra', 'FLOAT_COLOR', 'POINT')).data.foreach_set('color', np.c_[out['ombra'][k:k1], np.ones(k1 - k)].astype(np.float32).ravel())
        if m_:
            v = out['luce'][base:].reshape(m_, 3, 3).mean(1); g = out['ombra'][base:].reshape(m_, 3, 3).mean((1, 2))
            for (n, i, q), a, b in zip(copie, v, g): q[7:] = [a, b]
        bpy.data.objects.remove(o); bpy.data.meshes.remove(m)
    def salva(s, dove): bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=dove, compress=True); dico('salvato', dove, os.path.getsize(dove) // 1024, 'KB')
    # ------------------------------------------------ consegna: dalla scena ai file del gioco
    def consegna(s, out, esposizione=1., umori=(), lato=110, piano=46, vede=0, **piu):
        os.makedirs(out, exist_ok=True); [os.remove(os.path.join(out, n)) for n in os.listdir(out)]; blob = bytearray(); veri = [n for n, p in s.pelli.items() if p.get('foto')]; LAY = {'piano': 0, 'luce': 1, 'brace': 2} | {n: 3 + i for i, n in enumerate(veri)}
        info = dict(gioco=s.gioco, acqua=s.acqua, salti=s.S.firma, blocchi=[], tipi=[], piccoli=[], foto=[], vivi=[], umori=list(umori), **piu); expo = lambda e: 1 - np.exp(-np.maximum(e, 0) * esposizione / 1.55)
        def put(a): blob.extend(b'\0' * (-len(blob) % 4)); at = len(blob); blob.extend(np.ascontiguousarray(a).tobytes()); return at
        def store(p, n, c, l, f, u=None):
            c0 = np.round((p.min(0) + p.max(0)) / 2 * 256) / 256; r = float(max(np.abs(p - c0).max(), .01)) * 1.0001; q = np.zeros((len(p), 4), np.int16); q[:, :3] = np.round((p - c0) / r * 32767); m = np.zeros((len(p), 4), np.int8); m[:, :3] = np.round(n * 127); k = np.zeros((len(p), 4), np.uint8); k[:, :3] = np.round(np.clip(c, 0, 1) * 255); k[:, 3] = l; w = len(p) > 65000; d = dict(c=[float(v) for v in c0], r=r, v=len(p), p=put(q), n=put(m), k=put(k))
            if u is not None: d['u'] = put(u.astype(np.float32))
            d['i'] = put(f.astype(np.uint32 if w else np.uint16)); d['m'] = int(f.size); d['w'] = bool(w); return d
        def angoli(m, acceso):
            """Un vertice per ogni angolo diverso (normale, pelle, uv): tinta gia' moltiplicata per la luce o per l'ombra."""
            m.calc_loop_triangles(); nt = len(m.loop_triangles); lp, mi = np.empty(nt * 3, int), np.empty(nt, int); m.loop_triangles.foreach_get('loops', lp); m.loop_triangles.foreach_get('material_index', mi); lv = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', lv); cn = np.empty(len(m.loops) * 3, np.float32); m.corner_normals.foreach_get('vector', cn); P = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', P); P = su_g(P.reshape(-1, 3).astype(float)); cn = su_g(cn.reshape(-1, 3).astype(float))
            get = lambda n: (lambda v: (m.color_attributes[n].data.foreach_get('color', v), v.reshape(-1, 4)[:, :3].astype(float))[1])(np.empty(len(m.vertices) * 4, np.float32)); c = get('tinta'); lay = np.array([LAY[q.name] for q in m.materials])[mi]
            if acceso is not None: c = c * (expo(get('luce')) if acceso else np.clip(.18 + .95 * get('ombra').mean(1), 0, 1)[:, None])
            u = None
            if m.uv_layers: u = np.empty(len(m.loops) * 2, np.float32); m.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2)
            v = lv[lp]; L_ = np.repeat(lay, 3); q = np.round(cn[lp] * 24).astype(np.int64) + 32; key = v.astype(np.int64) * 64 ** 4 + ((q[:, 0] * 64 + q[:, 1]) * 64 + q[:, 2]) * 64 + L_; _, one, inv = np.unique(key, return_index=True, return_inverse=True); luminoso = (L_[one] == 1) | (L_[one] == 2)
            t = c[v[one]]; t = np.where(luminoso[:, None], get('tinta')[v[one]], t); return P[v[one]], cn[lp[one]], enc(t), L_[one] + (CHIUSO * (~luminoso & (L_[one] > 0)) if acceso else 0), inv.reshape(-1, 3), None if u is None else u[lp[one]]
        gruppi = {}
        for o in bpy.data.collections['fisso'].objects: p, n, c, l, f, u = angoli(o.data, bool(o['chiuso'])); gruppi.setdefault((u is not None, int(o['vede'] or vede), int(o['ombra']) and not o['chiuso']), []).append((p, n, c, l, f, u))
        s.blocchi = []
        for (con_uv, reach, cast), L_ in gruppi.items():
            at = np.cumsum([0] + [len(q[0]) for q in L_]); p, n, c, l = (np.concatenate([q[k] for q in L_]) for k in range(4)); f = np.concatenate([q[4] + k for q, k in zip(L_, at)]); u = np.concatenate([q[5] for q in L_]) if con_uv else None; m = p[f].mean(1); g = np.c_[np.floor(m[:, [0, 2]] / lato), np.floor(m[:, 1] / piano)].astype(int); order = np.lexsort(g.T); g, f = g[order], f[order]; k = np.r_[0, np.where(np.any(np.diff(g, axis=0), axis=1))[0] + 1, len(f)]
            for a, b in zip(k[:-1], k[1:]): used, inv = np.unique(f[a:b], return_inverse=True); e = store(p[used], n[used], c[used], l[used], inv.reshape(-1, 3), u[used] if con_uv else None); e.update(cast=bool(cast), cl='mondo', fin=reach); info['blocchi'].append(e); s.blocchi.append((p[f[a:b]].mean(1), p[f[a:b]]))
        for nome, l in s.liste.items():
            if not l: continue
            M = s.modelli[nome]; parti = [q for q in (angoli(M['m'], None), M['l'] and angoli(M['l'], None)) if q]; p, n, c, lay = (np.concatenate([q[k] for q in parti]) for k in range(4)); f = np.concatenate([q[4] + (0 if i == 0 else len(parti[0][0])) for i, q in enumerate(parti)]); per = {}
            for q in l: per.setdefault(bool(s.buio(q)) if hasattr(s, 'buio') else False, []).append(q)
            for buio, gr in per.items():
                e = store(p, n, c, np.where(lay > 2, lay + (CHIUSO if buio else 0), lay), f); lum = lambda q: enc(expo(q[7]) if buio else np.full(3, np.clip(.25 + .85 * q[8], 0, 1))) * (col(q[6]) if q[6] is not None else 1)
                e.update(nome=nome + (' buio' if buio else ''), albero=False, vento=bool(M.get('vento')), fino=M.get('fino', 240), vicino=M.get('vicino', 40), l=[[*(round(v, 2) for v in q[:3]), round(q[3], 3), round(q[4], 3), round(q[5], 3), '#%02x%02x%02x' % tuple(np.clip(np.round(lum(q) * 255), 0, 255).astype(int))] for q in gr])
                if len(parti) > 1: e['cut'] = int(parti[0][4].size)
                info['tipi'].append(e)
        for q in s.foto: P, N_, U, F = q['g']; info['foto'].append(dict(store(P, N_, q.get('t', np.ones((len(P), 3))), np.zeros(len(P), int), F, U), f=q['f'], **q.get('dati', {})))
        for q in s.vivi: # cose che si muovono: la forma sta nell'origine, il gioco la muove
            L_ = [angoli(m, None) for m in q['m']]; e = [store(*(a if a[5] is not None else a[:5])) for a in L_]; info['vivi'].append(dict(che=q['che'], g=e, **q.get('dati', {})))
        # pelli: colore, e accanto pendenza e cavita' prese dall'altezza vera
        foto = list(dict.fromkeys(s.pelli[n]['foto'] for n in veri))
        for i, f in enumerate(foto):
            im = Image.open(f + '.png').convert('RGB').crop((7, 7, 1017, 1017)).resize((1024, 1024), Image.LANCZOS); im.save(f'{out}/strato{i:02d}.webp', quality=66, method=6); z = np.load(f + '-alto.npz'); h, metri = z['h'].astype(float) / 65535, float(z['m'][2]); h = np.asarray(Image.fromarray(h.astype(np.float32)).resize((512, 512), Image.BOX)).astype(float) * metri; w, l_ = next(s.pelli[n]['m'] for n in veri if s.pelli[n]['foto'] == f); k = 512 / min(w, l_) * 1.1; e = np.pad(h, 1, 'edge'); nx, ny = -(e[1:-1, 2:] - e[1:-1, :-2]) / 2 * k, -(e[2:, 1:-1] - e[:-2, 1:-1]) / 2 * k; q = 1 / np.sqrt(nx ** 2 + ny ** 2 + 1); g = h - gaussian_filter(h, 7); g = g / (np.abs(g).mean() + 1e-6)
            Image.fromarray((np.concatenate([nx * q * .5 + .5, ny * q * .5 + .5, np.clip(.90 + .06 * g, .5, 1)]) * 255).round().astype(np.uint8)).convert('RGB').save(f'{out}/rilievo{i:02d}.webp', quality=72, method=6)
        info['strati'] = [[*s.pelli[n]['m'], s.pelli[n].get('meta', 0), s.pelli[n].get('ruv', .9), 1.1, s.pelli[n].get('brace', 0) * -1 or s.pelli[n].get('passa', 0), s.pelli[n].get('forza', 1), foto.index(s.pelli[n]['foto'])] for n in veri]; info['ruoli'] = dict(fronda=99, ghiaia=0, terra=[], sasso=[.67, .735], grana=[s.pelli[n].get('grana', 1) for n in veri]); s._vista(info)
        open(f'{out}/{s.id}.json', 'w').write(json.dumps(info, separators=(',', ':'))); open(f'{out}/{s.id}.bin', 'wb').write(bytes(blob)); tri = sum(b['m'] for b in info['blocchi']) // 3; dico('fatto', s.id, round(len(blob) / 1e6, 1), 'MB', len(info['blocchi']), 'blocchi', tri, 'triangoli', len(info['tipi']), 'tipi', sum(len(t['l']) for t in info['tipi']), 'copie')
    def _vista(s, info, tratto=40., raggi=90):
        """Per ogni riquadro, da quali tratti di strada si vede davvero: gli altri non si disegnano. Si prova con raggi veri, dall'altezza della telecamera."""
        from embreex.mesh_construction import TriangleMesh; from embreex.rtcore_scene import EmbreeScene
        tri = np.concatenate([t for _, t in s.blocchi]).astype(np.float32); sc = EmbreeScene(); TriangleMesh(sc, tri); n = int(math.ceil(s.L / tratto)); r = np.random.default_rng(5); q = np.concatenate([c[r.integers(0, len(c), raggi)] for c, _ in s.blocchi]); own = np.repeat(np.arange(len(s.blocchi)), raggi); vis = np.zeros((len(s.blocchi), n), bool)
        for k in range(n):
            for d, lat, up in ((k * tratto + 4, 0, 5.2), (k * tratto + 24, -9, 3.6), (k * tratto + 24, 9, 6.5), (k * tratto + 14, 0, 9.)):
                e = s.pos(d, lat, up); D = q - e; g = np.linalg.norm(D, axis=1); O = np.broadcast_to(e, D.shape).astype(np.float32); h = sc.run(np.ascontiguousarray(O), (D / g[:, None]).astype(np.float32), query='DISTANCE'); vis[own[h > g - 1.6], k] = True
        big = vis | np.roll(vis, 1, 1) | np.roll(vis, -1, 1)
        for b, v in zip(info['blocchi'], big): b['da_dove'] = ''.join('%x' % int(''.join('1' if x else '0' for x in v[i:i + 4]).ljust(4, '0'), 2) for i in range(0, n, 4))
        info['tratto'] = tratto; dico('vista', round(float(big.mean()) * 100), '% dei riquadri da un punto qualsiasi')
