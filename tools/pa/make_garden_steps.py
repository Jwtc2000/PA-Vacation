"""Garden steps up the bank between a sidewalk and a front yard, where street photos show them (tools/regions/pa-garden-steps.json), drawn by src/regions/pa/gardensteps.ts from the `gs` of a chunk.
A photo tells where the steps are to about a metre. The ground says the rest: they go where it rises, straight away from the street, in line with the front door's path if that is close. No bank, no steps.
Fences are opened for them, and lawn gives way to a strip of concrete. Run from the repository root after make_gardens.py and make_fences.py and before make_yard.py; safe to repeat.   python tools/pa/make_garden_steps.py"""
import collections, glob, json, math, os, sys
import numpy as np
from shapely.geometry import LineString, Point, Polygon, box as box_
from shapely.strtree import STRtree
from brush_file import pack, read

CH, CHEEK = 128, .16


def flight(ground, x, z, u):
    """Where a flight starts along the way u from a place, how long it is and how high it goes, or None on flat ground."""
    S = np.arange(-2, 7.01, .1); H = np.array([ground(x + u[0] * s, z + u[1] * s) for s in S])
    for far, steep, cost in ((5.3, .17, .16), (2.6, .115, .1)):      # a real bank first, else two or three steps in a gentle rise
        best = None
        for i in range(0, len(S), 2):
            for L in np.arange(.6, far, .1):
                j = i + int(round(L * 10))
                if j >= len(S): break
                r = H[j] - H[i]
                if r < .26 or r / L < steep: continue
                v = r - cost * L - .1 * abs(S[i])
                if best is None or v > best[0]: best = v, float(S[i]), float(L), float(r)
        if best: return best[1:]
    return None


def shrubs(bare, path='public/data-pa/garden.bin'):
    """No shrub of make_gardens.py grows on the steps or on the path from there to the door. Returns how many square metres were cleared."""
    v, x0, z0 = read(path); h, w = v.shape; was = int((v > 0).sum())
    for g in bare:
        a, c, d, e = g.bounds
        for j in range(math.floor(c) - z0, math.ceil(e) - z0):
            for i in range(math.floor(a) - x0, math.ceil(d) - x0):
                if 0 <= i < w and 0 <= j < h and v[j, i] and g.contains(Point(x0 + i + .5, z0 + j + .5)): v[j, i] = 0
    gone = was - int((v > 0).sum())
    if gone: open(path, 'wb').write(pack(v, x0, z0))
    return gone


def main():
    D = json.load(open('tools/regions/pa-garden-steps.json', encoding='utf8'))['steps']; M = json.load(open('public/data-pa/world.json', encoding='utf8')); G = np.fromfile('public/data-pa/terrain.bin', '<u2').reshape(M['h'], M['w'])
    def ground(x, z): a, c = (x - M['x0']) / M['cell'], (z - M['z0']) / M['cell']; i, j = int(a), int(c); p, q = a - i, c - j; h = G[j:j + 2, i:i + 2] * M['hs'] + M['hmin']; return float((h[0, 0] * (1 - p) + h[0, 1] * p) * (1 - q) + (h[1, 0] * (1 - p) + h[1, 1] * p) * q)
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}; was = {f: json.dumps(c) for f, c in C.items()}; n = collections.Counter()
    pairs = lambda p: list(zip(p[::2], p[1::2])); road, house, door, hard, pave = [], [], [], [], []
    for c in C.values():
        c.pop('gs', None)
        if 'a' in c: c['a'] = [a for a in c['a'] if not a.get('gs')]
        for r in c.get('r', []):
            if r['k'] in 'AG' and not r.get('x'): road += [LineString(q) for q in zip(pairs(r['p']), pairs(r['p'])[1:]) if math.dist(*q) > .5]
        pave += [Polygon(pairs(a['p'])).buffer(0) for a in c.get('a', []) if a['k'] in 'CA' and len(a['p']) > 5] + [LineString(pairs(r['p'])).buffer(r['w'] / 2) for r in c.get('r', []) if not r.get('x') and r['k'] in 'ACG']
        for b in c.get('b', []): house.append(Polygon(pairs(b['p'])).buffer(0)); door += [(e, b) for e in b.get('en', []) if e[4] and b['s'] == 'house']
        hard += [Polygon(pairs(a['p'])).buffer(0) for a in c.get('a', []) if a['k'] in 'AD' and len(a['p']) > 5]
    wall = [LineString([(p[i], p[i + 1]) for i in range(0, len(p), 4)]) for k, *p in M.get('rw', []) if k < 16]; TR, TH, TW, TA, TP = STRtree(road), STRtree(house), STRtree(wall), STRtree(hard), STRtree(pave); done, bare = [], []
    def whose(x, z, u, d):      # the house these steps lead to: its front door looks this way and nothing stands between
        best = 5., 0, None
        for e, b in door:
            v = np.array([e[0] - x, e[1] - z]); f, s = v @ u, abs(v @ d)
            if .8 < f < 22 and s < min(best[0], .8 + f) and e[2] * u[0] + e[3] * u[1] < -.8:
                g = LineString([(x, z), (e[0] + e[2] * .9, e[1] + e[3] * .9)]).buffer(.4)
                if not len(TH.query(g, predicate='intersects')): best = s, b['i'], e
        return best[1:]
    for x, z, w, cheek, rail in D:
        s = np.array(road[TR.nearest(Point(x, z))].coords); d = (s[1] - s[0]) / np.hypot(*(s[1] - s[0])); u = np.array([-d[1], d[0]]); u = u if (np.array([x, z]) - s[0]) @ u > 0 else -u
        for e, _ in door:       # in line with the path to the front door
            v = np.array([e[0] - x, e[1] - z])
            if 1 < v @ u < 24 and abs(v @ d) < 1.5 and e[2] * u[0] + e[3] * u[1] < -.9: x, z = x + d[0] * (v @ d), z + d[1] * (v @ d); n['on the path to a door'] += 1; break
        if len(TW.query(Point(x, z).buffer(4), predicate='intersects')): n['by a wall'] += 1; continue
        f = flight(ground, x, z, u)
        if not f: n['no bank'] += 1; continue
        a, L, r = f; x, z = x + u[0] * a, z + u[1] * a
        while w > .95 and max(abs(ground(x + u[0] * q + d[0] * w / 2, z + u[1] * q + d[1] * w / 2) - ground(x + u[0] * q - d[0] * w / 2, z + u[1] * q - d[1] * w / 2)) for q in (0, L / 2, L)) > .22: w -= .1      # narrow where the bank also leans to the side
        line = LineString([(x, z), (x + u[0] * L, z + u[1] * L)]); box = line.buffer(w / 2 + CHEEK, cap_style='flat')
        land = lambda: LineString([(x, z), (x + u[0] * (L + .8), z + u[1] * (L + .8))]).buffer(w / 2, cap_style='flat')      # room to stand between the top step and the house
        while L > .9 and (len(TH.query(box, predicate='intersects')) or len(TH.query(land(), predicate='intersects'))): L -= .2; line = LineString([(x, z), (x + u[0] * L, z + u[1] * L)]); box = line.buffer(w / 2 + CHEEK, cap_style='flat')
        if len(TH.query(box, predicate='intersects')) or len(TH.query(land(), predicate='intersects')): n['in a house'] += 1; continue
        if sum(hard[k].intersection(box).area for k in TA.query(box)) > .35 * box.area: n['on a driveway'] += 1; continue
        if any(box.distance(q) < .2 for q in done): n['there already'] += 1; continue
        k = f'public/data-pa/c/{math.floor(x / CH)}_{math.floor(z / CH)}.json'
        if k not in C: continue
        done.append(box); bare.append(LineString([(x - u[0] * .6, z - u[1] * .6), (x + u[0] * (L + .6), z + u[1] * (L + .6))]).buffer(w / 2 + .85)); n['flights'] += 1; own, e = whose(x + u[0] * L, z + u[1] * L, u, d); n['with a path to the door'] += own > 0
        C[k].setdefault('gs', []).append([round(float(v), 2) for v in (x, z)] + [round(float(v), 4) for v in u] + [round(L, 2), round(w, 2), cheek, rail, own])
        o = next((o for o in np.arange(0, 4.1, .1) if len(TP.query(Point(x - u[0] * o, z - u[1] * o), predicate='intersects'))), .3) + .2      # paved down to the sidewalk
        pad = LineString([(x - u[0] * o, z - u[1] * o), (x + u[0] * (L + .5), z + u[1] * (L + .5))]).buffer(w / 2, cap_style='flat'); C[k].setdefault('a', []).append(dict(k='C', gs=1, p=[round(v, 2) for q in list(pad.exterior.coords)[:-1] for v in q]))
        f = own and ((x + u[0] * L - e[0]) * e[2] + (z + u[1] * L - e[1]) * e[3])
        if own: bare.append(LineString([(e[0] + e[2] * .5, e[1] + e[3] * .5), (e[0] + e[2] * max(1.4, f * .4), e[1] + e[3] * max(1.4, f * .4)), (x + u[0] * L, z + u[1] * L)]).buffer(1))
        if own and math.floor(e[0] / CH) != math.floor(x / CH) or own and math.floor(e[1] / CH) != math.floor(z / CH):      # porch.ts draws the path to the door, but only inside one square of the map
            m = min(f - .3, max(1.4, f * .4)); way = LineString([(e[0], e[1]), (e[0] + e[2] * m, e[1] + e[3] * m), (x + u[0] * (L + .2), z + u[1] * (L + .2))]).buffer(.55, cap_style='flat', join_style='mitre'); n['path over a border'] += 1
            for g, c in C.items():
                i, j = map(int, os.path.basename(g)[:-5].split('_')); q = way.intersection(box_(i * CH, j * CH, i * CH + CH, j * CH + CH))
                if q.area > .1 and q.geom_type == 'Polygon': c.setdefault('a', []).append(dict(k='C', gs=1, p=[round(v, 2) for q in list(q.exterior.coords)[:-1] for v in q]))
    T = STRtree(done)
    for c in C.values():
        new = []
        for q in c.get('w', []):
            g = LineString(pairs(q['p'])); hit = [done[k].buffer(.12) for k in T.query(g, predicate='intersects')] if len(q['p']) > 3 else []
            if not hit: new.append(q); continue
            for h in hit: g = g.difference(h)
            n['fences opened'] += 1; new += [dict(q, p=[round(v, 2) for p in part.coords for v in p]) for part in getattr(g, 'geoms', [g]) if part.length > .5]
        if 'w' in c: c['w'] = new
        t = c.get('t', []); keep = [v for i in range(0, len(t), 5) if not len(T.query(Point(t[i], t[i + 1]).buffer(.35), predicate='intersects')) for v in t[i:i + 5]]
        if len(keep) < len(t): n['trees gone'] += (len(t) - len(keep)) // 5; c['t'] = keep
    n['shrubs gone'] = shrubs(bare)
    for f, c in C.items():
        if json.dumps(c) != was[f]: open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); n['chunks'] += 1
    print(dict(n))


if __name__ == '__main__': main()
