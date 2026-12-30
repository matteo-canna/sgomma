"""Gli oggetti che tornano in tutti e due i mondi: botti, casse, lanterne, paletti. Ognuno restituisce [(forma, pelle, tinta)], con la base a terra nell'origine."""
from officina import *

def botte(): y = np.linspace(0, 2.1, 9); r = .62 + .24 * np.sin(np.pi * y / 2.1); return [(tornio(np.c_[r, y], 14), 'tavole', '#c89a68'), *[(tornio([(np.interp(v, y, r) + .03, v - .09), (np.interp(v, y, r) + .03, v + .09)], 14), 'ferro', '#8a7a6a') for v in (.35, .95, 1.75)], (tornio([(.62, 2.06), (.02, 2.06)], 14), 'tavole', '#b88a58')]
def cassa(): return [(scatola((0, .95, 0), (.95, .95, .95)), 'tavole', '#c8a070'), *[(scatola((x, .95, z), (.13, 1., .13)), 'legno', '#8a6a48') for x in (-.92, .92) for z in (-.92, .92)], *[(scatola((0, y, z), (1., .12, .06)), 'legno', '#8a6a48') for y in (.1, 1.8) for z in (-.98, .98)]]
def lanterna(luce='#ffb84a'): return [(tornio([(.30, 0), (.34, .1), (.26, .16)], 8), 'ferro', '#6a5a3a'), (tornio([(.02, .17), (.25, .17), (.29, .5), (.24, .84), (.02, .84)], 8), 'luce', luce), (tornio([(.36, .84), (.16, 1.1), (.05, 1.3)], 8), 'ferro', '#6a5a3a'), *[(tubo([[.31 * math.cos(a), .1, .31 * math.sin(a)], [.33 * math.cos(a), .9, .33 * math.sin(a)]], .035, 4), 'ferro', '#6a5a3a') for a in (.4, 1.97, 3.54, 5.1)]]
def paletto(tinta='#c8a078'): return [(tubo([[0, -1.6, 0], [0, .6, 0], [0, 1.55, 0]], [.24, .22, .21], 8), 'legno', tinta), (palla((0, 1.6, 0), .27, 8, 6), 'legno', '#e0c090')]
def folla(posti, seme=5):
    """Gli spettatori sulle tribune: [(x, y, z, dove guardano)]."""
    g = np.random.default_rng(seme); L = {k: [] for k in ('Orsetto', 'Micio', 'Coniglietto')}; tinte = ['#ff8fc0', '#ffffff', '#3d8bff', '#ffd21f', '#8ae06a', '#ff9a4a', '#c08aff']
    for x, y, z, h in posti: L[str(g.choice(list(L)))].append([round(float(x), 2), round(float(y), 2), round(float(z), 2), round(float(h), 3), round(k := g.uniform(.95, 1.25), 2), round(k, 2), str(g.choice(tinte))])
    return [dict(a='folla', p=k, l=v) for k, v in L.items()]
def nuvole(cx, cz, raggio, alto, seme=6):
    g = np.random.default_rng(seme); return dict(a='natura', p='Nuvola', l=[[round(cx + raggio * math.cos(a) * k, 1), round(alto + 120 * g.random(), 1), round(cz + raggio * math.sin(a) * k, 1), round(a, 2), round(s, 2), round(s, 2), '#ffffff'] for a, k, s in zip(np.arange(16) * .3927 + g.uniform(-.1, .1, 16), g.uniform(.75, 1.25, 16), g.uniform(.9, 1.7, 16))])
