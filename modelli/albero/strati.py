# Le immagini nuove del Grande albero, disegnate qui: terra battuta, corteccia, strada di legno, lastre di pietra, tappeto di foglie, pelle di fungo.
import io, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from base import onde, rumore, liscio

n = 1024
def _xy(): v = (np.arange(n) + .5) / n; return np.meshgrid(v, v)
def _webp(a, q=86): o = io.BytesIO(); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(o, 'WEBP', quality=q, method=6); return o.getvalue()
def _tinta(v, stops):
    p = [s[0] for s in stops]; c = np.array([[int(s[1][i:i + 2], 16) for i in (1, 3, 5)] for s in stops], float); return np.stack([np.interp(v, p, c[:, k]) for k in range(3)], -1)
def legno():
    """Venature lunghe nel verso della strada, qualche nodo e crepe sottili."""
    x, y = _xy(); w = x + .035 * onde(x * 3, y * 1.2, 0, 2, 3); knots = np.random.RandomState(3).rand(7, 2); bend = 0
    for a, b in knots: d = np.hypot((x - a) * 2.6, y - b); bend = bend + .05 * np.exp(-(d / .055) ** 2) * np.sign(x - a)
    w = w + bend; g = .5 + .30 * onde(w * 9, y * .7, 0, 3, 5) + .20 * onde(w * 34, y * 1.4, 0, 2, 9) + .10 * onde(w * 90, y * 3, 0, 1, 2); crack = liscio(.62, .8, onde(w * 26, y * 1.1, 4., 2, 21))
    for a, b in knots: d = np.hypot((x - a) * 2.6, y - b); g = g - .42 * np.exp(-(d / .022) ** 2) + .08 * np.sin(d * 420) * np.exp(-(d / .06) ** 2)
    return _webp(_tinta(g - .34 * crack, [(0, '#8a5228'), (.3, '#c98a45'), (.55, '#e6b268'), (.8, '#f3cc88'), (1, '#fbe0aa')]))
def pietra():
    """Lastre di fiume incastrate, con muschio nelle fughe."""
    x, y = _xy(); r = np.random.RandomState(8); c = []
    while len(c) < 74:
        p = r.rand(2) * 1.2 - .1
        if all(math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.25) > .088 for q in c): c.append(p)
        elif r.rand() < .002: break
    c = np.array(c); wx, wy = x + .016 * onde(x * 9, y * 9, 0, 2, 1), y + .016 * onde(x * 9, y * 9, 5, 2, 2); d, i = cKDTree(c * [1, 1.25]).query(np.stack([wx, wy * 1.25], -1), k=2); edge = d[..., 1] - d[..., 0]; own = r.rand(len(c))[i[..., 0]]
    v = .34 + .34 * own + .16 * onde(x * 7, y * 16, own * 9, 3, 4) + .10 * onde(x * 40, y * 60, 0, 2, 6); bevel = liscio(.0, .035, edge); v = v * (.45 + .55 * bevel) + .10 * liscio(.012, .03, edge) * (1 - liscio(.03, .07, edge))
    a = _tinta(v, [(0, '#2c2f3d'), (.3, '#5c6073'), (.55, '#8b8c9c'), (.8, '#b3adb3'), (1, '#d6cec8')]); moss = ((1 - liscio(.004, .02, edge)) * liscio(-.1, .3, onde(x * 5, y * 5, 2, 2, 7)))[..., None]; return _webp(a * (1 - moss * .85) + np.array([84, 104, 48]) * moss * .85)
def foglie():
    """Foglie d'autunno una sull'altra."""
    r = np.random.RandomState(4); im = Image.new('RGB', (n, n), '#b0501a'); tones = ['#e2761f', '#ef9430', '#f6b545', '#d9531f', '#c23a1c', '#f3c95a', '#e8882a', '#b9a83c']
    def maple(s): p = []; [p.append((s * k * math.cos(a), s * k * math.sin(a))) for a, k in [(math.radians(g), k) for g, k in [(90, 1.), (74, .55), (52, .62), (48, .86), (30, .5), (8, .84), (0, .55), (-28, .60), (-40, .36), (-90, .46), (-140, .36), (-152, .60), (180, .55), (172, .84), (150, .5), (132, .86), (128, .62), (106, .55)]]]; return p
    def oval(s): return [(s * .46 * math.sin(t) * (1 - .25 * math.cos(t)), s * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 18)]
    for k in range(3000):
        s = r.uniform(24, 46) * (1 if k > 900 else 1.25); shape = maple(s) if r.rand() < .55 else oval(s * .95); a = r.rand() * 6.28; c, q = math.cos(a), math.sin(a); x, y = r.rand(2) * (n + 80) - 40; pts = [(x + u * c - v * q, y + u * q + v * c) for u, v in shape]; tone = np.array([int(tones[r.randint(len(tones))][i:i + 2], 16) for i in (1, 3, 5)]) * r.uniform(.80, 1.08) * (.72 + .28 * min(1, k / 1500))
        d = ImageDraw.Draw(im); d.polygon([(u + 2.5, v + 4) for u, v in pts], fill=tuple(int(v) for v in np.clip(tone * .42, 0, 255))); d.polygon(pts, fill=tuple(int(v) for v in np.clip(tone, 0, 255))); d.line([(x - s * .8 * -q, y - s * .8 * c), (x + s * .8 * -q, y + s * .8 * c)], fill=tuple(int(v) for v in np.clip(tone * 1.22 + 12, 0, 255)), width=2)
    x, y = _xy(); a = np.asarray(im.filter(ImageFilter.GaussianBlur(.8)), float); return _webp(a * (1 + .14 * onde(x * 4, y * 4, 0, 2, 3))[..., None], 82)
def cappello():
    """Pelle di fungo, quasi bianca: il colore glielo danno i vertici."""
    x, y = _xy(); v = .78 + .16 * onde(x * 5, y * 5, 0, 3, 2) + .07 * onde(x * 30, y * 9, 0, 2, 5) - .25 * liscio(.45, .7, onde(x * 11, y * 11, 3, 2, 8)); return _webp(_tinta(v, [(0, '#a89c96'), (.5, '#d6cbc4'), (1, '#ffffff')]))
def _sassi(x, y, passo, seme):
    """Celle grandi `passo` metri: distanza dal seme più vicino, dal secondo, e un numero a caso per cella."""
    r = np.random.RandomState(seme); a, b = x.min() - passo, y.min() - passo; n_, m_ = int((np.ptp(x) + 2 * passo) / passo) + 1, int((np.ptp(y) + 2 * passo) / passo) + 1; c = np.stack(np.meshgrid(np.arange(n_), np.arange(m_), indexing='ij'), -1).reshape(-1, 2) * passo + [a, b] + r.uniform(.12, .88, (n_ * m_, 2)) * passo; d, i = cKDTree(c).query(np.stack([x, y], -1), k=2, workers=-1); return d[..., 0], d[..., 1], r.rand(len(c))[i[..., 0]]
def _bordo(a, lat, y, seme):
    """Erba e foglie che invadono il ciglio, oltre gli otto decimi della mezza larghezza."""
    e = liscio(19.2, 21.2, np.abs(lat) + 1.5 * onde(lat / 2.2, y / 2.2, seme, 3, 5)); blade = .5 + .5 * rumore(lat * 5, y * 1.7, seme, 3); g = _tinta(.35 + .4 * blade + .25 * onde(lat / 3, y / 3, 1, 2, 9), [(0, '#4d6420'), (.4, '#7c9234'), (.75, '#a8b44a'), (1, '#cfca6a')]); d, _, own = _sassi(lat, y, 1.25, 31); leaf = (liscio(.46, .40, d * (1 + .5 * rumore(lat * 4, y * 4, 2, 6))) * (own > .52))[..., None] * liscio(17.5, 20, np.abs(lat))[..., None]; a = a * (1 - e[..., None] * (1 - .25 * (1 - blade[..., None]))) + g * e[..., None] * (1 - .25 * (1 - blade[..., None])); return a * (1 - leaf) + _tinta(own, [(0, '#c8401c'), (.65, '#d9541d'), (.8, '#e98a28'), (1, '#f2bf48')]) * leaf
def terra(lato):
    """Terra battuta: due solchi più chiari, sassolini piantati dentro, zolle più scure."""
    x, y = _xy(); lat, y = x * 25 * lato, y * 50; big = onde(lat / 9, y / 13, 0, 3, 2); fine = onde(lat / 1.1, y / 1.3, 0, 3, 6); rut = np.exp(-((np.abs(lat + 1.2 * rumore(y / 21, 0, 0, 3)) - 6.2) / 2.3) ** 2); tread = .06 * np.sin(y * 7.5 + 2 * np.abs(lat)) * rut * liscio(-.1, .3, rumore(lat / 5, y / 7, 0, 8)); a = _tinta(.46 + .20 * big + .13 * fine + .16 * rut + tread, [(0, '#5d3a22'), (.3, '#8a5a34'), (.55, '#b57c48'), (.8, '#d3a066'), (1, '#e6bf88')])
    for passo, taglio, r0, s in ((1.5, .80, .36, 4), (.62, .70, .17, 5)): d, _, own = _sassi(lat, y, passo, s); q = d * (1 + .28 * rumore(lat * 3 / passo, y * 3 / passo, 0, s)); on = (own > taglio) * liscio(r0, r0 * .82, q); shade = (own > taglio) * liscio(r0 * 1.45, r0 * .9, q); a = a * (1 - .34 * shade[..., None]); a = a * (1 - on[..., None]) + _tinta(own * .5 + .5 * (1 - q / r0) + .1 * fine, [(0, '#6f6258'), (.5, '#a89a8a'), (.8, '#cdbfa9'), (1, '#e9dcc4')]) * on[..., None]
    return _webp(_bordo(a, lat, y, 1.), 84)
def corteccia(lato):
    """Placche di corteccia allungate, crepe profonde, muschio ai lati."""
    x, y = _xy(); lat, y = x * 25 * lato, y * 100; w = lat + .55 * onde(lat / 3, y / 9, 0, 2, 4); d0, d1, own = _sassi(w * 1.0, y / 3.6 + .25 * rumore(lat / 2, y / 6, 0, 7), 1.75, 12); edge = d1 - d0; grain = onde(lat * 2.4, y * .22, own * 7, 3, 3); v = .30 + .34 * own * .8 + .20 * grain + .12 * onde(lat / 8, y / 20, 0, 2, 9); v = v * (.22 + .78 * liscio(.02, .26, edge)) + .13 * liscio(.10, .22, edge) * (1 - liscio(.24, .5, edge)); a = _tinta(v, [(0, '#20130d'), (.2, '#4c2f1f'), (.42, '#7a5038'), (.65, '#a37552'), (1, '#cfa67c')]); m = (liscio(.05, .45, onde(lat / 4, y / 9, 0, 3, 8) + .9 * liscio(12, 24, np.abs(lat)) - .35) * liscio(-.35, .25, grain + .2))[..., None] * .8; return _webp(a * (1 - m) + _tinta(.5 + .5 * grain, [(0, '#3f5418'), (.6, '#728c2f'), (1, '#a7b64c')]) * m, 84)
# quelle che prendono il posto di immagini di prima: numero, disegno, lato
RIFATTE = {0: (terra, -1), 1: (terra, 1), 2: (corteccia, -1), 3: (corteccia, 1)}
# immagine, [metri di larghezza, metri di altezza, due lati, ruvidità, rilievo, quanto passa la luce]
NUOVI = dict(legno=(legno, [16, 32, False, .55, 1.3, 0]), pietra=(pietra, [18, 18, False, .5, 2.0, 0]), foglie=(foglie, [15, 15, False, .85, 1.5, .5]), cappello=(cappello, [20, 20, False, .34, .5, .55]))
if __name__ == '__main__':
    import sys
    L = [Image.open(io.BytesIO(f())) for f, _ in NUOVI.values()] if len(sys.argv) < 3 else [Image.open(io.BytesIO(f(l))) for f, l in RIFATTE.values()]; o = Image.new('RGB', (1640, 410)); [o.paste(q.resize((400, 400)), (i * 410, 0)) for i, q in enumerate(L)]; o.save(sys.argv[1]); print([len(f()) for f, _ in NUOVI.values()])
