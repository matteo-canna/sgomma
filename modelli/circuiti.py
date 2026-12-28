# Dai tracciati reali (bacinger/f1-circuits, MIT) alle piste del gioco: stessa forma, curve percorribili, tratti separati.
import json, sys, numpy as np
# Monaco: i dati partono dal Casinò. La partenza vera (43.7350 N, 7.4209 E, sul porto) si rimette dopo, ruotando i punti: è già così in formula.json.
D = {f['properties']['id']: f for f in json.load(open('c.geojson'))['features']}
# id gioco: (id dati, tipo, verso atteso: 1 orario, -1 antiorario, 0 otto)
C = dict(melbourne=('au-1953','parco',1), shanghai=('cn-2004','parco',1), suzuka=('jp-1962','parco',0), miami=('us-2022','citta',-1), montreal=('ca-1978','parco',1), monaco=('mc-1929','citta',1), barcellona=('es-1991','parco',1), spielberg=('at-1969','parco',1), silverstone=('gb-1948','parco',1), spa=('be-1925','parco',1), budapest=('hu-1986','parco',1), zandvoort=('nl-1948','parco',1), monza=('it-1922','parco',1), madrid=('es-2026','citta',1), baku=('az-2016','citta',-1), sepang=('my-1999','parco',1), singapore=('sg-2008','citta',-1), austin=('us-2012','parco',-1), messico=('mx-1962','parco',1), interlagos=('br-1940','parco',-1), lasvegas=('us-2023','citta',-1), lusail=('qa-2004','parco',1), yasmarina=('ae-2009','parco',-1))
W = dict(parco=(12, 17), citta=(11, 14))
def resample(p, n):
    q = np.vstack([p, p[:1]]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; t = np.linspace(0, s[-1], n, endpoint=False); return np.c_[np.interp(t, s, q[:, 0]), np.interp(t, s, q[:, 1])], s[-1]
def smooth(a, k, times=1):
    for _ in range(times): a = sum(np.roll(a, i, 0) for i in range(-k, k + 1)) / (2 * k + 1)
    return a
def curv(p, ds, k=1): t = np.roll(p, -k, 0) - np.roll(p, k, 0); h = np.unwrap(np.arctan2(t[:, 1], t[:, 0])); d = np.roll(h, -1) - np.roll(h, 1); d = (d + np.pi) % (2 * np.pi) - np.pi; return d / (2 * ds)
def cross(p):
    n = len(p); a, b = p, np.roll(p, -1, 0); r = []
    for i in range(n):
        d = b[i] - a[i]; e = b - a; den = d[0] * e[:, 1] - d[1] * e[:, 0]; w = a - a[i]
        with np.errstate(all='ignore'): t = (w[:, 0] * e[:, 1] - w[:, 1] * e[:, 0]) / den; u = (w[:, 0] * d[1] - w[:, 1] * d[0]) / den
        for j in np.where((t > 0) & (t < 1) & (u > 0) & (u < 1))[0]:
            if j > i + 2 and not (i == 0 and j >= n - 2): r.append((i, int(j)))
    return r
def one(k):
    src, kind, turn = C[k]
    f = D[src]; g = np.array(f['geometry']['coordinates'], float)[:, :2]; g = g[:-1] if np.allclose(g[0], g[-1]) else g; la = np.radians(g[:, 1].mean()); p = np.c_[(g[:, 0] - g[0, 0]) * np.cos(la) * 111320, (g[:, 1] - g[0, 1]) * 110540]
    p = np.vstack([p[:1], p[1:][::-1]]) if k in ('singapore',) else p; real = f['properties']['length']; L = 1650 + 0.25 * real + (1150 if k == 'monaco' else 260 if k == 'shanghai' else 0); half, wall = W[kind]; area = 0.5 * np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]); way = -1 if area > 0 else 1
    ds = 6; n = int(L / ds); p, l0 = resample(p, n * 4); p = smooth(p, 3); p, l0 = resample(p, n); p *= L / l0; p0 = p.copy(); rmin = wall + 6; sep = 2 * wall + 6; x = cross(p)
    keep = np.ones((n, n), bool); idx = np.arange(n); arc = np.abs(idx[:, None] - idx[None]); arc = np.minimum(arc, n - arc) * ds
    for i, j in x:
        a = np.abs(idx - i); a = np.minimum(a, n - a) * ds; b = np.abs(idx - j); b = np.minimum(b, n - b) * ds; m = (a[:, None] < 90) & (b[None] < 90); keep &= ~(m | m.T)
    far = (arc > np.pi * rmin * 0.8) & keep; f_ = np.zeros_like(p); N_ = 1500
    for it in range(N_):
        end = it / N_
        if it % 3 == 0:
            d = p[:, None] - p[None]; q = np.hypot(d[..., 0], d[..., 1]) + 1e-9; close = (q < sep) & far; push = d / q[..., None] * ((sep - q) * close)[..., None]; big = np.abs(push).max(1); f_ = smooth(push.sum(1) / np.maximum(close.sum(1), 1)[:, None], 5, 2) * 0.5
        c = curv(p, ds); nrm = np.roll(p, -1, 0) - np.roll(p, 1, 0); nrm = np.c_[-nrm[:, 1], nrm[:, 0]] / (np.hypot(*nrm.T)[:, None] + 1e-9)
        over = np.sign(c) * np.clip(np.abs(c) - 0.92 / rmin, 0, None); r_ = smooth(over[:, None], 1); mv = nrm * r_ * ds * ds * 0.5 - nrm * smooth(over[:, None], 9, 2) * ds * ds * 0.42  # allarga la curva spostando anche i tratti prima e dopo
        c0 = p0 - p0.mean(0); c1 = p - p.mean(0); u, _, vt = np.linalg.svd(c1.T @ c0); back = c0 @ (u @ vt).T + p.mean(0) - p
        p = p + mv + f_ + smooth(back, 5) * 0.02 * (1 - end) ** 0.5 + ((np.roll(p, 1, 0) + np.roll(p, -1, 0)) / 2 - p) * 0.03
        if it % 8 == 7: p, l = resample(p, n); ds_ = l / n
    p, l = resample(p, n); q = np.hypot(*(p[:, None] - p[None]).transpose(2, 0, 1)); dev = np.hypot(*back.T).max()
    gap = q[far].min(); p, l = resample(p, int(l / 12)); q, _ = resample(smooth(resample(p, len(p) * 4)[0], 2, 2), int(l / 3)); cc = curv(q, l / len(q), 2)
    # La griglia vuole un dritto: la partenza si sposta di poco fino al punto migliore.
    m = len(q); st = l / m; bend = np.abs(cc); best, at = 9e9, 0
    for o in range(-int(260 / st), int(60 / st)):
        v = max(bend[(o + e) % m] for e in range(-int(75 / st), int(70 / st))) + abs(o) * st * 0.00002; best, at = min((best, at), (v, o))
    q = np.roll(q, -at, 0); cc = np.roll(cc, -at); p, _ = resample(np.roll(smooth(resample(p, len(p) * 4)[0], 1, 1), -int(round(at / m * len(p) * 4)), 0), len(p))
    t = q[3] - q[-3]; a = np.arctan2(t[1], t[0]); rot = np.pi / 2 - a; M = np.array([[np.cos(rot), -np.sin(rot)], [np.sin(rot), np.cos(rot)]]); p = (p - p[0]) @ M.T; p = np.c_[-p[:, 0], p[:, 1]]
    return k, dict(points=np.round(p, 1).tolist(), half=half, wall=wall, real=real, way=way, north=round(float(rot), 3)), f'{k:12s} vero {real} -> {l:.0f} m, raggio {1/np.abs(cc).max():.0f} (>{wall}), distanza {gap:.0f} (>{2*wall+2}), scarto {dev:.0f}, partenza {at*st:.0f} m {best:.4f}, verso {way}{"" if turn in (0, way) else " <<< GIRARE"}, incroci {len(cross(p))}, {np.ptp(p,0).round()}'
if __name__ == '__main__':
    from multiprocessing import Pool
    out = {}
    with Pool(4) as P:
        for k, v, t in P.imap(one, sys.argv[1:] or list(C)): out[k] = v; print(t, flush=True)
    old = json.load(open('piste.json')) if sys.argv[1:] else {}; old.update(out); json.dump({k: old[k] for k in C}, open('piste.json', 'w'))
