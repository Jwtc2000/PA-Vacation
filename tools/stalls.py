"""Rows of parking stalls in a lot, for place_business.py and pa/make_lots.py."""
import math
import cv2, numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

STALL, DEEP, AISLE = 2.65, 5.2, 5.6
parts = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and not q.is_empty]


def domang(P):
    """Dominant wall direction in radians, folded to 90 degrees."""
    c = np.array(P.exterior.coords); d = np.diff(c, axis=0); l = np.hypot(*d.T); a = np.degrees(np.arctan2(d[:, 1], d[:, 0]))
    off = lambda q: ((a - q + 45) % 90) - 45
    best = max(np.arange(0, 90, 1.), key=lambda q: np.sum(l * (np.abs(off(q)) < 2.5)))
    m = np.abs(off(best)) < 2.5
    return math.radians(best + np.average(off(best)[m], weights=l[m])) if m.any() else 0.


def stalls(A, aisles, no):
    """Rows of stalls in a lot: along its drives, then along its edges, then in double rows across what is left. Each stall needs room behind it."""
    x0, z0, x1, z1 = A.bounds; S = 4; w, h = int((x1 - x0 + 4) * S), int((z1 - z0 + 4) * S)
    if w * h > 4e6: return []
    px = lambda c: np.round((np.array([q[:2] for q in c]) - (x0 - 2, z0 - 2)) * S).astype(np.int32); M = np.zeros((h, w), np.uint8)
    cv2.fillPoly(M, [px(A.exterior.coords)] + [px(i.coords) for i in A.interiors], 1)
    for g in parts(no): cv2.fillPoly(M, [px(g.exterior.coords)], 0)
    drive = np.zeros_like(M)
    for l, hw in aisles: cv2.polylines(drive, [px(l.coords)], False, 1, max(1, int(2 * hw * S)))
    taken = np.zeros_like(M); rows = []
    def box(x, z, fx, fz, a, b, ww): u = (fz * ww / 2, -fx * ww / 2); return px([(x + fx * a + u[0], z + fz * a + u[1]), (x + fx * b + u[0], z + fz * b + u[1]), (x + fx * b - u[0], z + fz * b - u[1]), (x + fx * a - u[0], z + fz * a - u[1])])
    def read(G, q):
        a, b = q.min(0).clip(0), q.max(0) + 1
        if b[0] <= a[0] or b[1] <= a[1] or a[0] >= w or a[1] >= h: return np.zeros(0, np.uint8)
        m = np.zeros((b[1] - a[1], b[0] - a[0]), np.uint8); cv2.fillPoly(m, [q - a], 1); v = G[a[1]:b[1], a[0]:b[0]]; return v[m[:v.shape[0], :v.shape[1]] > 0]
    def fits(x, z, fx, fz):    # (fx, fz) points the way the car faces: away from the aisle behind it
        q = box(x, z, fx, fz, -DEEP / 2 + .1, DEEP / 2 - .1, STALL - .2); s = read(M, q)
        if not len(s) or s.mean() < .97 or read(taken, q).any() or read(drive, q).mean() > .03: return False
        b = box(x, z, fx, fz, -DEEP / 2 - AISLE + .4, -DEEP / 2 - .1, STALL - .6); s = read(M, b); return len(s) and s.mean() > .93 and not (read(taken, b) == 1).any()
    def run(p, d, f):          # stalls side by side from p along d, facing f
        k = []; rot = math.atan2(f[0], f[1]); lat = (f[1], -f[0]); sg = 1 if lat[0] * d[0] + lat[1] * d[1] > 0 else -1
        def close():
            if len(k) >= 2:
                a = k[0] if sg > 0 else k[-1]; rows.append([round(a[0], 2), round(a[1], 2), round(rot, 3), len(k)])
                for q in k: cv2.fillPoly(taken, [box(*q, *f, -DEEP / 2, DEEP / 2, STALL)], 1); cv2.fillPoly(taken, [box(*q, *f, -DEEP / 2 - AISLE + .5, -DEEP / 2 - .3, STALL - .4)], 2)
            k.clear()
        L, s = p[2], STALL / 2
        while s <= L - STALL / 2:
            x, z = p[0] + d[0] * s, p[1] + d[1] * s
            if fits(x, z, *f): k.append((x, z)); s += STALL
            elif k: close(); s += .5
            else: s += .5
        close()
    for l, hw in aisles:
        c = list(l.coords)
        for a, b in zip(c, c[1:]):
            m = math.dist(a, b)
            if m < 6: continue
            d = ((b[0] - a[0]) / m, (b[1] - a[1]) / m)
            for sd in (1, -1): f = (-d[1] * sd, d[0] * sd); o = hw + .1 + DEEP / 2; run((a[0] + f[0] * o, a[1] + f[1] * o, m), d, f)
    ring = list(A.simplify(.6).exterior.coords)
    for a, b in sorted(zip(ring, ring[1:]), key=lambda e: -math.dist(*e)):
        m = math.dist(a, b)
        if m < 6: continue
        d = ((b[0] - a[0]) / m, (b[1] - a[1]) / m); f = (d[1], -d[0])
        if A.contains(Point((a[0] + b[0]) / 2 + f[0], (a[1] + b[1]) / 2 + f[1])): f = (-f[0], -f[1])
        o = DEEP / 2 + .25; run((a[0] - f[0] * o, a[1] - f[1] * o, m), d, f)
    if A.area > 900:
        t = domang(A); d, f = (math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t)); c = A.centroid; r = math.hypot(x1 - x0, z1 - z0) / 2
        for v in np.arange(-r, r, 1.):
            for g in (f, (-f[0], -f[1])): run((c.x - d[0] * r + f[0] * v, c.y - d[1] * r + f[1] * v, 2 * r), d, g)
    return rows
