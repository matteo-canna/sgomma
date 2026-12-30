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
def scatola(c, half, yaw=0., incl=0., rollio=0., n=1):
    """Ogni faccia ha i suoi punti: cosi' prende la sua luce. `n`: in quanti pezzi si divide un lato."""
    k = np.linspace(-1, 1, n + 1); A, B = np.meshgrid(k, k, indexing='ij'); L = []
    for ax in range(3):
        for sg in (-1, 1): q = np.empty((n + 1, n + 1, 3)); q[..., ax] = sg; q[..., (ax + 1) % 3] = A * sg; q[..., (ax + 2) % 3] = B; L.append(griglia(q))
    P, F = unisci(*L); return fuori(gira(P * half, yaw, incl, rollio) + np.asarray(c, float), F)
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
def scava(passi, voxel=2.5, leviga=1, tri=None, nome='scavo'):
    """Il terreno si scava coi volumi di Blender: `passi` = [('+' o '-', (punti, triangoli)), ...], forme chiuse, una dopo l'altra. Restituisce punti e triangoli della roccia che resta."""
    c = bpy.context.collection; g = bpy.data.node_groups.new(nome, 'GeometryNodeTree'); [g.interface.new_socket('forma', in_out=k, socket_type='NodeSocketGeometry') for k in ('INPUT', 'OUTPUT')]; N, L = g.nodes.new, g.links.new; obs = []; last = None; k = 0
    def campo(PF): o = bpy.data.objects.new(f'{nome} {len(obs)}', maglia(f'{nome} {len(obs)}', *fuori(*PF))); c.objects.link(o); obs.append(o); q = N('GeometryNodeObjectInfo'); q.inputs[0].default_value = o; q.transform_space = 'ORIGINAL'; n = N('GeometryNodeMeshToSDFGrid'); n.inputs['Voxel Size'].default_value = voxel; n.inputs['Band Width'].default_value = 3; L(q.outputs['Geometry'], n.inputs['Mesh']); return n.outputs[0]
    while k < len(passi):
        op = passi[k][0]; group = []
        while k < len(passi) and passi[k][0] == op: group.append(campo(passi[k][1])); k += 1
        b = N('GeometryNodeSDFGridBoolean'); b.operation = 'UNION' if op == '+' else 'DIFFERENCE'; i1, i2 = b.inputs[0], b.inputs[1]
        if op == '-': L(last, i1); [L(q, i2) for q in group]
        else: [L(q, i2) for q in ([last] if last else []) + group]
        last = b.outputs[0]
    if leviga: f = N('GeometryNodeSDFGridMean'); f.inputs['Iterations'].default_value = leviga; L(last, f.inputs[0]); last = f.outputs[0]
    m = N('GeometryNodeGridToMesh'); L(last, m.inputs[0]); L(m.outputs[0], N('NodeGroupOutput').inputs[0]); o = bpy.data.objects.new(nome, bpy.data.meshes.new(nome)); c.objects.link(o); q = o.modifiers.new('scavo', 'NODES'); q.node_group = g; modify(o, 'TRIANGULATE')
    if tri: # prima si alleggerisce dove e' piatto
        dg = bpy.context.evaluated_depsgraph_get(); n = len(o.evaluated_get(dg).data.polygons); modify(o, 'DECIMATE', ratio=min(1., tri / max(n, 1)), use_collapse_triangulate=True)
    apply(o); P, _, F = legge(o.data); [bpy.data.objects.remove(q) for q in (*obs, o)]; bpy.data.node_groups.remove(g); return P, F
def chiudi(R):
    """Una fila di sezioni con lo stesso numero di punti (n, m, 3), girate tutte allo stesso modo: forma chiusa con i due tappi."""
    P, F = griglia(R, True); n, m = R.shape[:2]; P = np.r_[P, R[0].mean(0)[None], R[-1].mean(0)[None]]; k = np.arange(m); k2 = (k + 1) % m; o = (n - 1) * m; return fuori(P, np.r_[F, np.c_[np.full(m, n * m), k2, k], np.c_[np.full(m, n * m + 1), o + k, o + k2]])
def blocco(alto, x0, x1, z0, z1, fondo, passo=5.):
    """Il terreno prima dello scavo: un blocco pieno che in cima segue `alto(x, z)`."""
    x, z = np.arange(x0, x1 + passo, passo), np.arange(z0, z1 + passo, passo); X, Z = np.meshgrid(x, z, indexing='ij'); n, m = X.shape; T = np.stack([X, alto(X, Z), Z], -1); B = T.copy(); B[..., 1] = fondo; P1, F1 = griglia(T); P2, F2 = griglia(B); r = np.r_[np.arange(m), np.arange(1, n) * m + m - 1, (n - 1) * m + np.arange(m - 2, -1, -1), np.arange(n - 2, 0, -1) * m]; r2 = np.roll(r, -1); o = n * m; return fuori(np.r_[P1, P2], np.r_[F1, F2[:, ::-1] + o, np.c_[r, r2, r + o], np.c_[r2, r2 + o, r + o]])
def leggera(P, F, tri):
    if len(F) <= tri: return P, F
    o = bpy.data.objects.new('l', maglia('l', P, F)); bpy.context.collection.objects.link(o); modify(o, 'DECIMATE', ratio=tri / len(F), use_collapse_triangulate=True); apply(o); p, _, f = legge(o.data); bpy.data.objects.remove(o); return p, f
def normali(P, F, angolo=None):
    a, b, c = (P[F[:, k]] for k in range(3)); g = np.cross(b - a, c - a); N = np.zeros_like(P); [np.add.at(N, F[:, k], g) for k in range(3)]; return unit(N)

def sposta(PF, c=(0, 0, 0), yaw=0., k=1., incl=0., rollio=0.): return gira(PF[0] * k, yaw, incl, rollio) + np.asarray(c, float), PF[1]
def dipinge(P, *tappe):
    """Sfumatura dal basso in alto: (quota, colore), ..."""
    y = [t[0] for t in tappe]; c = np.array([col(t[1]) for t in tappe]); return np.stack([np.interp(P[:, 1], y, c[:, k]) for k in range(3)], -1)
def masso(seme, half, voxel=None, tri=420, forte=.16):
    """Un sasso: qualche uovo fuso insieme e scheggiato."""
    g = np.random.default_rng(seme); half = np.asarray(half, float); m = half.max(); L = [sposta(palla((0, 0, 0), 1, 14, 9), g.normal(0, .32, 3) * half * [1, .5, 1]) for _ in range(5)]; L = [(q[0] * half * g.uniform(.55, .85) + q[0].mean(0) * 0, q[1]) for q in L]; return fondi(L, voxel or m * .11, 2, lambda p, n: m * forte * (noise(p, m * .7, seme) + .4 * noise(p, m * .25, seme + 1)), tri)
class Raggi:
    """Dove sta il suolo sotto un punto: raggi veri contro la roccia scavata."""
    def __init__(s, P, F): from embreex.mesh_construction import TriangleMesh; from embreex.rtcore_scene import EmbreeScene; s.sc = EmbreeScene(); TriangleMesh(s.sc, P[F].astype(np.float32)); s.P, s.F = P, F; s.n = unit(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]))
    def giu(s, x, z, y0=200., verso=(0, -1, 0)):
        x, z, y0 = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float), np.asarray(y0, float)); O = np.stack([x, y0, z], -1).reshape(-1, 3).astype(np.float32); D = np.broadcast_to(np.asarray(verso, np.float32), O.shape); h = s.sc.run(np.ascontiguousarray(O), np.ascontiguousarray(D), output=True); t, i = h['tfar'], h['primID']; ok = i >= 0; y = np.where(ok, O[:, 1] - t, np.nan); n = np.where(ok, np.abs(s.n[np.maximum(i, 0), 1]), 0); return y.reshape(x.shape), n.reshape(x.shape)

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
        m = maglia(nome, P, F); s._riempi(m, F, pelle, tinta, uv, spigolo); o = bpy.data.objects.new(nome, m); o['chiuso'], o['vede'], o['ombra'] = int(chiuso), 0 if not vede else 300 if vede < 340 else 460, int(ombra); bpy.data.collections['fisso'].objects.link(o); return o
    def gruppo(s, nome, L, **come):
        """Tanti pezzi [(forma, pelle, tinta)], fusi in un oggetto per pelle."""
        for k in dict.fromkeys(q[1] for q in L): G = [q for q in L if q[1] == k]; P, F = unisci(*[q[0] for q in G]); s.pezzo(f'{nome} {k}', (P, F), k, np.concatenate([np.broadcast_to(col(q[2]), (len(q[0][0]), 3)) for q in G]), **come)
    def vivo(s, che, nome, pezzi, l, moto='fermo', lontano=.3, **dati):
        """Una cosa che si muove: la forma sta nell'origine, col muso verso z; `l` dice dove e come va. Il gioco la muove, in Blender sta al suo posto di partenza."""
        s.modello(nome, pezzi, lontano); m = s.modelli.pop(nome); s.liste.pop(nome); s.vivi.append(dict(che=che, m=[q for q in (m['m'], m['l']) if q], dati=dict(nome=nome, moto=moto, l=l, **dati)))
        for q in l[:40]: o = bpy.data.objects.new(nome, m['m']); o.location = (q['x'] + q.get('r', 0), -q['z'], q['y']); o.rotation_euler = (0, 0, q.get('g', 0)); o.scale = [q.get('s', 1)] * 3; bpy.data.collections['vivo'].objects.link(o)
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
    def nastro(s, nome, d0, d1, sezione, pelle, tinta=(1, 1, 1), passo=2.5, buchi=None, uv=None, dentro=False, **come):
        """Una sezione che corre lungo la strada: `sezione(d)` -> (lat, quanto sopra). `buchi(d, lat)` dice dove manca. La faccia guarda lontano dalla strada (`dentro`: verso la strada)."""
        n = max(2, int(math.ceil((d1 - d0) / passo)) + 1); d = np.linspace(d0, d1, n); lat, su = sezione(d[:, None]); lat, su = np.broadcast_arrays(lat, su); lat = np.broadcast_to(lat, (n, lat.shape[1])); P, F = griglia(s.pos(d[:, None], lat, su)); D = np.broadcast_to(d[:, None], lat.shape).ravel()
        c = tinta(D, lat.ravel(), P) if callable(tinta) else tinta; u = None
        if uv: u = np.c_[lat.ravel() / uv[0], D / uv[1]]
        if buchi is not None: F = F[~buchi(D[F].mean(1), lat.ravel()[F].mean(1))]
        a_, b_, c_ = (P[F[:, k]] for k in range(3)); g = np.cross(b_ - a_, c_ - a_); fuori_ = (a_ + b_ + c_) / 3 - s.pos(D[F].mean(1), 0, -3); F = F[:, ::-1] if ((g * fuori_).sum() < 0) != dentro else F
        return s.pezzo(nome, (P, F), pelle, c, uv=u, **come)
    def cordolo(s, d0, d1, pelle, tinta, alto=1.05, largo=2.6, dentro=.6, seme=0):
        """Il bordo vivo della strada, bitorzoluto: corallo, roccia, osso, radici. Manca dove passa l'imbocco di una scorciatoia."""
        for s_ in (-1, 1):
            def sez(d): n_ = lambda k: (.75 + .5 * noise(np.c_[d.ravel() * .16, 0 * d.ravel() + s_ * 9 + k, 0 * d.ravel()], 1, 50 + seme))[:, None]; w = s.v('wall', d); return np.concatenate([s_ * (w - dentro), s_ * (w - dentro * .4), s_ * (w + .5 * n_(1)), s_ * (w + largo * .62 * n_(2)), s_ * (w + largo)], 1), np.concatenate([-.25 + 0 * w, .55 * alto * n_(3), alto * n_(4), .8 * alto * n_(5), -1.4 + 0 * w], 1)
            for a in np.arange(d0, d1, 120): s.nastro(f'orlo {pelle} {int(a)} {s_}', a, min(a + 120, d1), sez, pelle, tinta, passo=1.6, buchi=lambda d, lat: s.aperto(d, lat), chiuso=s.chiusa(a + 20), vede=520)
    def corda(s, d0, d1, passo=4.4, alto=1.35, tinta='#f0d8b0'):
        """Paletti (il modello `Paletto`) e una corda che pende fra l'uno e l'altro."""
        for s_ in (-1, 1):
            dd = np.arange(d0, d1 + .1, passo); [s.metti('Paletto', *s.pos(d, s_ * (float(s.v('wall', d)) + .3), 0), s.rng.uniform(0, 6), 1) for d in dd]; C = []
            for a, b_ in zip(dd, dd[1:]): k = np.linspace(0, 1, 5)[:-1]; C.append(s.pos(a + (b_ - a) * k, s_ * (s.v('wall', a + (b_ - a) * k) + .3), alto - .32 * 4 * k * (1 - k)))
            if C: s.pezzo(f'corda {int(d0)} {s_}', tubo(np.concatenate(C), .10, 6), 'legno', tinta, chiuso=s.chiusa(d0), vede=260)
    def aperto(s, d, lat, r=.4):
        """Vero dove passa l'imbocco di una scorciatoia: li' il bordo non c'e'."""
        p = s.pos(d, lat); o = np.zeros(np.shape(d), bool)
        for c in s.S.cuts: m, n, q = c.dove(p[..., 0], p[..., 2]); near = np.minimum(np.abs(np.asarray(d) - c.d0), np.abs(np.asarray(d) - c.d1)) < 75; o |= near & (np.sign(lat) == c.side) & (np.abs(n) < c.half + 2.2 + r) & (m > -14) & (m < c.len + 14)
        return o
    def manica(s, d0, d1, profilo, passo=6.):
        """Forma chiusa che segue la strada: `profilo(d)` -> [(lat, su), ...] in giro, sempre lo stesso numero di punti. Serve a scavare e a riempire."""
        n = max(2, int(math.ceil((d1 - d0) / passo)) + 1); return chiudi(np.stack([(lambda q: s.pos(np.full(len(q), d), q[:, 0], q[:, 1]))(np.asarray(profilo(d), float)) for d in np.linspace(d0, d1, n)]))
    def vesti(s, l, strada, tinta, bordo, parete, tinta_parete, ciglio='pietra', uv=None, trave='legno', asse='tavole', **che):
        """Un salto con le misure esatte della gara: rampe con la pelle della strada, pareti sotto i cigli, lastre o tronchi sul bordo; radici, funghi e pedane come li fa modelli/salti.py."""
        i = s.S.leaps.index(l); C = s.S.cuts[l['cut']] if l['cut'] is not None else None; d0 = l['d']; pos = (lambda m, x, up: C.at(d0 + np.asarray(m, float), x, up)) if C else (lambda m, x, up: s.pos(d0 + np.asarray(m, float), x, up)); largo = (lambda m: C.half + .35) if C else (lambda m: float(s.v('wall', d0 + np.mean(m))) + .1); f = SALTI.Forme(s.S, l, pos, largo, i); k = l['kind']; chiuso = s.chiusa(C.d0 + d0 if C else d0)
        if k in ('radice', 'tentacolo', 'vertebra'): f.radice(che.get('corpo', 'legno'), che.get('muschio', 'muschio'))
        elif k in ('fungo', 'conchiglia'): f.fungo(che.get('corpo', 'pelle'), che.get('segno', 'piano'), che.get('cappello', '#ff7a3c'))
        elif k == 'pedana': f.pedana(asse, trave)
        elif k in ('getto', 'geyser'):
            R = l['r']; a = np.linspace(0, 2 * np.pi, 33); g = f.r; rho = np.array([1.5, 1.12, .92, .72, .5, .30, .0]); top = np.array([-.3, .16, .42, .40, .18, .02, -.1]); w = 1 + .07 * np.sin(a * 5 + d0) + .05 * np.sin(a * 9); A, Q = np.meshgrid(a, rho); f.add(SALTI.griglia(pos(R + Q * R * np.cos(A) * w, l['lat'] + Q * R * np.sin(A) * w, top[:, None] + 0 * A)), parete, tinta_parete, 'su'); q = np.array([.56, .47, .36, .24, .12, .0])[:, None] * w[None]; ombra = np.stack([col(c) for c in ('#1c0a0c', '#8a1e0c', '#e2480e', '#ff8a1e', '#ffc84a', '#fff0b0')]); f.add(SALTI.griglia(pos(R + q * R * np.cos(a), l['lat'] + q * R * np.sin(a), np.array([.27, .21, .15, .10, .06, .05])[:, None] + 0 * A[:6])), 'brace', np.repeat(ombra, len(a), 0) * (1 + .16 * np.sin(np.tile(a, 6) * 7 + d0))[:, None], 'su') # la gola accesa: nera sul bordo, bianca in fondo
        else:
            runs, drops = f.tratti(); pts = np.array(l['pts'])
            for a, b in runs:
                if k == 'fossato' and a < l['pit'][0] + .5 < b: b, a = b, l['pit'][1] - .9
                m = np.unique(np.r_[np.linspace(a, b, max(2, int((b - a) / 1.4))), pts[(pts[:, 0] > a) & (pts[:, 0] < b), 0]]); alto = np.interp(m, [a, b], [0, l['h']]) if k == 'gradini' else np.interp(m, pts[:, 0], pts[:, 1]); w = np.array([largo(v) for v in m]); x = np.linspace(-1, 1, 13)[None] * w[:, None]; P, F = griglia(pos(m[:, None], x, alto[:, None] + .035)); D = np.repeat(d0 + m, 13); lat = x.ravel()
                s.pezzo(f'salto {k} {i} {a:.0f}', (P, F), strada, tinta(D, lat, P) if callable(tinta) else tinta, uv=np.c_[lat / uv[0], D / uv[1]] if uv else None, chiuso=chiuso, vede=420)
                for sg in (-1, 1): s.pezzo(f'salto fianco {k} {i} {a:.0f} {sg}', griglia(np.stack([pos(m, sg * w, alto + .03), pos(m, sg * (w + .7), alto - .35), pos(m, sg * (w + 1.), -1.2 + 0 * m)], 1)), bordo[0], bordo[1], chiuso=chiuso, vede=420)
            for m, su, giu in drops:
                f.parete(m, su, giu, parete, tinta_parete, .3 if C else .9); w = f.mezza(m)
                if ciglio in ('legno', 'tavole'): f.tronco(m - .12, su - .15, .26, ciglio, (.95, .86, .76), .5, int(m)); f.schegge(m, 1, su, 'legno', (1., .86, .66), 12 if C else 26)
                else:
                    e = np.linspace(-w - .6, w + .6, int(w * 2 / 3.1) + 1)
                    for a_, b_ in zip(e, e[1:]): j = f.r.uniform(0, .22); q = np.array([f.pos(m + t, x, y) for t in (-.95 - j, .10 + j) for x in (a_ + .05, b_ - .05) for y in (su - .55, su + .06)]); f.add((q, [[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [1, 5, 7], [1, 7, 3]]), ciglio, np.asarray(tinta_parete, float) * f.r.uniform(.9, 1.15))
        for j, (P, I, pelle, t) in enumerate(f.out): s.pezzo(f'salto {k} {i}.{j}', (P, I), {'tinta': 'piano'}.get(pelle, pelle), che['tinta_corpo'](P) if 'tinta_corpo' in che and k in ('radice', 'tentacolo', 'vertebra') else t, chiuso=chiuso, vede=300, spigolo=50)
    chiusa = staticmethod(lambda d: False)
    # ------------------------------------------------ luce
    def _tutto(s):
        obs = [o for o in bpy.data.collections['fisso'].objects]; return obs, np.cumsum([0] + [len(o.data.vertices) for o in obs])
    def cuoci(s, campioni=48, rimbalzi=4, filtro=None):
        """Cycles calcola quanta luce arriva a ogni vertice (`luce`) e quanto e' in un angolo (`ombra`), in tre passate su tutta la scena fusa: il sole e il cielo, le lampade, l'occlusione.
        `filtro(P)`: quanto del sole e del cielo passa fin li' (l'acqua se ne mangia, prima il rosso)."""
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.max_bounces = rimbalzi; sc.cycles.diffuse_bounces = rimbalzi; sc.cycles.sample_clamp_indirect = 6; sc.cycles.use_denoising = False; sc.render.threads_mode = 'AUTO'; sc.render.bake.target = 'VERTEX_COLORS'; sc.render.bake.margin = 0
        obs, at = s._tutto(); P, F, C, I = [], [], [], []; nomi = list(s.mat)
        for o, k in zip(obs, at): p, n, f = legge(o.data); c = np.empty(len(p) * 4, np.float32); o.data.color_attributes['tinta'].data.foreach_get('color', c); mi = np.empty(len(o.data.polygons), np.int32); o.data.polygons.foreach_get('material_index', mi); loc = np.array([nomi.index(m.name) for m in o.data.materials]); P.append(p); F.append(f + k); C.append(c.reshape(-1, 4)); I.append(loc[mi])
        copie = [(n, i, q) for n, l in s.liste.items() for i, q in enumerate(l)]; m_ = len(copie); base = at[-1]
        if m_: # cinque sonde attorno a ogni copia, mai dentro: quattro ai fianchi, che guardano in fuori, e una sopra. Contano le tre piu' chiare
            ing = {}
            for n in {q[0] for q in copie}: p_ = legge(s.modelli[n]['m'])[0]; h_ = p_[:, 1].max(); k_ = s.modelli[n].get('sonda', .55 * h_); fascia = np.abs(p_[:, 1] - k_) < max(.35 * h_, .4); ing[n] = (np.hypot(p_[fascia, 0], p_[fascia, 2]).max() if fascia.any() else .5, k_, h_)
            T3 = []; e = .06
            for n, _, q in copie:
                r_, k_, h_ = ing[n]; c = np.array(q[:3], float)
                for a in (.6, 2.17, 3.74, 5.31): o_ = np.array([math.sin(a), 0, math.cos(a)]); t_ = np.array([math.cos(a), 0, -math.sin(a)]); x_ = c + o_ * (r_ * q[4] * 1.08 + .12) + [0, max(.3, k_ * q[5]), 0]; u_ = np.array([0, .8, 0]) - o_ * .6; T3.append([x_ - t_ * e - u_ * e, x_ + t_ * e - u_ * e, x_ + u_ * e])
                x_ = c + [0, h_ * q[5] + .25, 0]; T3.append([x_ + [-e, 0, e], x_ + [e, 0, e], x_ + [0, 0, -e]])
            P.append(np.array(T3).reshape(-1, 3)); k = np.arange(m_ * 5)[:, None] * 3 + base; F.append(k + [0, 1, 2]); C.append(np.ones((m_ * 15, 4), np.float32)); I.append(np.full(m_ * 5, nomi.index('piano')))
        m = maglia('cottura', np.concatenate(P), np.concatenate(F)); [m.materials.append(s.mat[n]) for n in nomi]; m.polygons.foreach_set('material_index', np.concatenate(I).astype(np.int32)); a = m.color_attributes.new('tinta', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate(C).astype(np.float32).ravel()); m.uv_layers.new(name='UVMap'); m.shade_smooth()
        o = bpy.data.objects.new('cottura', m); sc.collection.objects.link(o)
        for q in obs: q.hide_render = True
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; out = {}
        vicini = np.concatenate(F)
        lumi = [q for q in bpy.data.collections['luci'].objects if q.data.type == 'POINT']; soli = [q for q in bpy.data.collections['luci'].objects if q.data.type == 'SUN']; fondo = sc.world.node_tree.nodes['Background'].inputs[1] if sc.world else None; forza = fondo.default_value if fondo else 0; splende = [m for n, m in s.mat.items() if s.pelli[n].get('luce')]
        def accendi(quali):
            for q in soli: q.hide_render = quali == 'lume'
            for q in lumi: q.hide_render = quali == 'sole'
            if fondo: fondo.default_value = 0 if quali == 'lume' else forza
            for m_ in splende: next(q for q in m_.node_tree.nodes if q.type == 'EMISSION').inputs[1].default_value = 0 if quali == 'sole' else s.pelli[m_.name]['luce']
        for nome, tipo, n in (('sole', 'DIFFUSE', campioni), ('lume', 'DIFFUSE', campioni), ('ombra', 'AO', max(16, campioni // 2))):
            if nome != 'ombra': accendi(nome)
            b = m.color_attributes.new(nome, 'FLOAT_COLOR', 'POINT'); m.color_attributes.active_color = b; sc.cycles.samples = 6 if BOZZA else n; sc.render.bake.use_pass_direct = sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False
            if sc.world: sc.world.light_settings.distance = 14
            bpy.ops.object.bake(type=tipo); v = np.empty(len(m.vertices) * 4, np.float32); m.color_attributes[nome].data.foreach_get('color', v); v = v.reshape(-1, 4)[:, :3].astype(float); w = v.copy(); k = np.ones(len(v)) # una levigata leggera toglie i puntini
            for a_, b_ in ((0, 1), (1, 2), (2, 0)): np.add.at(w, vicini[:, a_], v[vicini[:, b_]] * .5); np.add.at(k, vicini[:, a_], .5)
            out[nome] = w / k[:, None]; dico('cotta', nome, len(v), 'vertici', np.percentile(out[nome].max(1), (5, 50, 95)).round(2))
        accendi('tutto'); PP = np.concatenate(P); out['luce'] = out['sole'] * (filtro(PP) if filtro else 1) + out['lume']
        for q, k, k1 in zip(obs, at, at[1:]): q.hide_render = False; q.data.color_attributes['luce'].data.foreach_set('color', np.c_[out['luce'][k:k1], np.ones(k1 - k)].astype(np.float32).ravel()); (q.data.color_attributes.get('ombra') or q.data.color_attributes.new('ombra', 'FLOAT_COLOR', 'POINT')).data.foreach_set('color', np.c_[out['ombra'][k:k1], np.ones(k1 - k)].astype(np.float32).ravel())
        if m_:
            piu = lambda x: (lambda v: np.take_along_axis(v, np.argsort(-v.sum(-1), 1)[:, :3, None], 1).mean(1))(x[base:].reshape(m_, 5, 3, 3).mean(2)); v = piu(out['luce']); g = piu(out['ombra']).mean(1)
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
