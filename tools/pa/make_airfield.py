"""Paves and paints the Coast Guard airfield on Ediz Hook: the runway, the apron with its helicopter pads, the taxiway and the old runway with its yellow cross.
Every place was read from the 2017 lidar's echo strength, in which paint, concrete, asphalt and grass each stand out (USGS 3DEP, public domain). The runway's lights,
the windsock and which pads have a helicopter are made up. Run from the repository root after make_lots.py and before make_wires.py; safe to repeat.
python3 tools/pa/make_airfield.py"""
import glob, json, math
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

OUT, CH = 'public/data-pa/c', 128
W, E, HALF = (581.5, -2593), (1947, -2502), 22.9      # the middle of the runway's two ends
L = math.hypot(E[0] - W[0], E[1] - W[1]); U = ((E[0] - W[0]) / L, (E[1] - W[1]) / L)
at = lambda s, t: (W[0] + U[0] * s - U[1] * t, W[1] + U[1] * s + U[0] * t)      # s metres from the west end, t to the south
rect = lambda s0, s1, t0, t1: Polygon([at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)])
APRON = [(1587, -2503), (1603, -2497), (1585, -2460), (1571, -2443), (1560, -2412), (1580, -2404), (1600, -2387.5), (1655, -2389), (1758.7, -2359.5), (1782.5, -2408.7), (1987, -2312), (2004, -2352.5), (1935, -2387), (1945.7, -2481), (1918.5, -2481), (1915, -2442), (1912, -2417), (1900, -2403.7), (1710, -2493.7), (1708, -2496)]
OLD = [(1487.5, -2575), (1548.7, -2572), (1590, -2551), (1481, -2560)]
OLDEND = Polygon([(1980, -2312), (2005, -2356), (2075, -2320), (2054, -2278)])
PADS = [(1635.5, -2460.2), (1669.3, -2443.7), (1702.5, -2427.5), (1752.5, -2420.5), (1787.8, -2417.5)]; TURN = math.radians(25)
YELLOW = [[(1603.7, -2495.7), (1630.5, -2481), (1733.7, -2482.5)], [(1653.7, -2495), (1718.7, -2465), (1787.5, -2433.7)], [(1651, -2493.7), (1641, -2472.5)], [(1681, -2482), (1674, -2454)], [(1718.7, -2465), (1710, -2440)], [(1761, -2445), (1764, -2435), (1772.5, -2423.7)],
          [(1628.7, -2448.7), (1628.7, -2440), (1641, -2431), (1638.7, -2414)], [(1645, -2430), (1691, -2411)], [(1658.7, -2387.5), (1757, -2360)], [(1924, -2478), (1924, -2420), (1920.6, -2383)], [(1899, -2400), (1887, -2372)]]
DIGIT = {'8': [(0, 6, 0, 1.6), (0, 6, 8.35, 9.95), (0, 6, 16.7, 18.3), (0, 1.6, 0, 18.3), (4.4, 6, 0, 18.3)], '2': [(0, 6, 0, 1.6), (0, 6, 16.7, 18.3), (4.4, 6, 9.5, 18.3), (0, 1.6, 13.6, 18.3)], '6': [(0, 6, 0, 1.6), (0, 6, 8.4, 10), (0, 6, 16.7, 18.3), (0, 1.6, 0, 18.3), (4.4, 6, 0, 10), (4.4, 6, 14, 18.3)]}


def digit(c, foot, left, way):
    """One figure, its foot `foot` metres from the west end. way: 1 for pilots who fly east, -1 for those who fly west. left: how far left of the middle it starts, as they see it."""
    q = [rect(*sorted((foot + way * y0, foot + way * y1)), *sorted((way * (x0 - left), way * (x1 - left)))) for x0, x1, y0, y1 in DIGIT[c]]
    if c == '2': p = lambda x, y: at(foot + way * y, way * (x - left)); q.append(Polygon([p(0, 1.6), p(2, 1.6), p(6, 9.5), p(4.4, 10.6)]))
    return q


def main():
    ground = [('P', rect(0, L, -HALF, HALF)), ('P', Polygon(APRON)), ('P', Polygon(OLD))] + [('C', Polygon([(x + 9.2 * (a * math.cos(TURN) - b * math.sin(TURN)), z + 9.2 * (a * math.sin(TURN) + b * math.cos(TURN))) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])) for x, z in PADS]
    white = [rect(s, s + 45.7, *sorted((e * (2.44 + i * 4.57), e * (6.1 + i * 4.57)))) for s in (6, L - 51.7) for e in (-1, 1) for i in range(4)] + [rect(s, s + 45.7, *t) for s in (311, L - 356.7) for t in ((-21.5, -11), (11, 21.5))] + digit('8', 63.5, 3, 1) + digit('2', L - 63.5, 7, -1) + digit('6', L - 63.5, -1, -1)
    s = 97
    while s < L - 95: white.append(rect(s, min(s + 36.6, L - 90), -.45, .45)); s += 61
    yellow = [LineString(l).buffer(.17, cap_style='flat', join_style='mitre') for l in YELLOW] + [Point(1600, -2466).buffer(9).exterior.buffer(.17), LineString([(2016, -2338), (2030, -2298)]).buffer(1.5, cap_style='flat'), LineString([(2003, -2311), (2043, -2325)]).buffer(1.5, cap_style='flat')]
    cross = unary_union(yellow[-2:]).buffer(2.5)
    lights = [('rwylight', *at(60 * i + (L % 60) / 2, e * (HALF + 2.5)), 0) for i in range(int(L // 60) + 1) for e in (-1, 1)] + [('rwygreen', *at(s, e * t), 0) for s in (-3, L + 3) for e in (-1, 1) for t in (9, 13.5, 18, 22.5)]
    props = lights + [('windsock', 1850, -2458, 0), ('copter', *PADS[0], math.pi - TURN), ('copter', *PADS[3], math.pi - TURN)]; NEW = {p[0] for p in props}
    wet = rect(0, L, -HALF, HALF).union(Polygon(APRON)); n = 0
    every = unary_union([q for _, q in ground]); f = 'public/data-pa/world.json'; M = json.load(open(f, encoding='utf8')); have = {tuple(q) for q in M['chunks']}; x0, z0, x1, z1 = (int(v // CH) for v in every.bounds)
    new = [[i, j] for i in range(x0, x1 + 1) for j in range(z0, z1 + 1) if (i, j) not in have and every.intersects(box(i * CH, j * CH, i * CH + CH, j * CH + CH))]      # squares the map had nothing in
    for i, j in new: open(f'{OUT}/{i}_{j}.json', 'w').write('{}')
    if new: M['chunks'] += new; open(f, 'w', encoding='utf8').write(json.dumps(M, separators=(',', ':'), ensure_ascii=False))
    for f in sorted(glob.glob(OUT + '/*.json')):
        i, j = map(int, f.replace('\\', '/').split('/')[-1][:-5].split('_')); here = box(i * CH, j * CH, i * CH + CH, j * CH + CH)
        if not here.intersects(every.buffer(300)): continue      # make_airports.py has paint and lights of its own elsewhere
        c = json.load(open(f, encoding='utf8')); old = json.dumps(c)
        if 'a' in c: c['a'] = [a for a in c['a'] if not a.get('af')]
        if 'p' in c: c['p'] = [p for p in c['p'] if p[0] not in NEW]
        c.pop('pt', None)
        if here.intersects(wet.buffer(300)):
            for k, q in ground:
                q = q.intersection(here.buffer(3, join_style='mitre'))
                for g in getattr(q, 'geoms', [q]):
                    if g.area > 1: c.setdefault('a', []).append(dict(k=k, p=[round(v, 2) for p in g.exterior.coords[:-1] for v in p], af=1))
            pt = [[y, [round(v, 2) for p in ring for v in p]] for y, l in ((0, white), (1, yellow)) for q in l if q.intersects(here.buffer(1)) for ring in rings(q)]
            if pt: c['pt'] = pt
            c.setdefault('p', []).extend([p[0], round(p[1], 2), round(p[2], 2), round(p[3], 2)] for p in props if i * CH <= p[1] < i * CH + CH and j * CH <= p[2] < j * CH + CH)
            if not c['p']: del c['p']
            if c.get('l'): c['l'] = [q for q in c['l'] if not OLDEND.contains(Point(q[0], q[1]))]      # no stalls are painted on the end of the old runway
            if c.get('v'): c['v'] = [v for v in c['v'] if not cross.contains(Point(v[0], v[1]))]
            t = c.get('t', []); keep = [t[k:k + 5] for k in range(0, len(t), 5) if not wet.buffer(4).contains(Point(t[k], t[k + 1]))]
            if len(keep) * 5 < len(t): c['t'] = [v for q in keep for v in q]
        if json.dumps(c) != old: open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); n += 1
    print(n, 'chunks written,', len(white), 'white and', len(yellow), 'yellow marks,', len(props), 'things')


def rings(q):
    """A ring of paint has a hole, which one outline can't have: cut it in two."""
    if not q.interiors: return [q.exterior.coords[:-1]]
    x, z = q.centroid.coords[0]; return [g.exterior.coords[:-1] for h in (box(x - 99, z - 99, x, z + 99), box(x, z - 99, x + 99, z + 99)) for p in [q.intersection(h)] for g in getattr(p, 'geoms', [p])]


if __name__ == '__main__': main()
