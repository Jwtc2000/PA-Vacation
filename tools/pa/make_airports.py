"""Lays out the airfields that joined the map with their districts: Fairchild airport, the grass strip of Lawson Airpark, and the helipad of the hospital.
Pavement and taxiway lines come from tools/regions/pa-airports.json (read_airports.py); lengths, markings, lights, the displaced threshold and the wind indicators from the FAA's
airport records. Runway numbers are today's (09/27; the lidar and photographs still show 08/26). Where planes stand is from aerial photographs; which planes they are, the beacon's
place, the white markers on the grass strip and the lights' spacing are made up. Run from the repository root after join_districts.py; safe to repeat.   python3 tools/pa/make_airports.py"""
import collections, json, math, os
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

OUT, CH = 'public/data-pa/c', 128
OURS = ('rwylight', 'rwygreen', 'rwyred', 'windsock', 'papi', 'approach', 'beacon', 'strip', 'plane', 'planeb', 'planec', 'planed')
# a digit is 6 wide and 18.3 tall: bars (x0, x1, y0, y1) from its foot, and slanted strokes
BARS = {'0': [(0, 6, 0, 1.6), (0, 6, 16.7, 18.3), (0, 1.6, 0, 18.3), (4.4, 6, 0, 18.3)], '9': [(0, 6, 0, 1.6), (0, 6, 16.7, 18.3), (0, 6, 8.3, 9.9), (0, 1.6, 8.3, 18.3), (4.4, 6, 0, 18.3)], '2': [(0, 6, 0, 1.6), (0, 6, 16.7, 18.3), (4.4, 6, 9.5, 18.3), (0, 1.6, 13.6, 18.3)],
        '7': [(0, 6, 16.7, 18.3)], '1': [(2.2, 3.8, 0, 18.3)], '3': [(0, 6, 0, 1.6), (0, 6, 16.7, 18.3), (1.6, 6, 8.3, 9.9), (4.4, 6, 0, 18.3)]}
SLANT = {'2': [(0, 1.6), (2, 1.6), (6, 9.5), (4.4, 10.6)], '7': [(1, 0), (2.7, 0), (6, 16.7), (4.3, 16.7)], '1': [(2.2, 18.3), (2.2, 16), (.6, 14.6), (.6, 16.4)]}


class Runway:
    """A straight strip: s metres along it from its first end, t metres to the right of its middle."""
    def __init__(r, a, b, half): r.a, r.half, r.L = a, half, math.dist(a, b); r.u = ((b[0] - a[0]) / r.L, (b[1] - a[1]) / r.L)
    def at(r, s, t): return r.a[0] + r.u[0] * s - r.u[1] * t, r.a[1] + r.u[1] * s + r.u[0] * t
    def rect(r, s0, s1, t0, t1): return Polygon([r.at(s0, t0), r.at(s1, t0), r.at(s1, t1), r.at(s0, t1)])
    def yaw(r, way=1): return math.atan2(r.u[0] * way, r.u[1] * way)
    def end(r, s, way):
        """Shapes for a pilot who lands at s flying way (1 toward the second end): x to the right, y ahead."""
        return lambda p: Polygon([r.at(s + way * y, way * x) for x, y in p])
    def number(r, text, s, way, gap=2):
        put = r.end(s, way); w = len(text) * 6 + (len(text) - 1) * gap; out = []
        for k, c in enumerate(text):
            x = -w / 2 + k * (6 + gap); out += [put([(x + a, c0), (x + b, c0), (x + b, c1), (x + a, c1)]) for a, b, c0, c1 in BARS[c]] + ([put([(x + a, b) for a, b in SLANT[c]])] if c in SLANT else [])
        return out


CLM = Runway((-6008.2, -340.8), (-4139.9, 158.5), 22.9); CROSS = Runway((-5500.7, -951.2), (-4975.9, -112.6), 12.5); LAWSON = Runway((2097.8, 4610.3), (2607, 4084.5), 10.7)
SHIFTED = CLM.L - 412.7                                          # runway 27's threshold stands 1,354 feet in from the pavement's end
PAD = (1294.6, 320.4)
# planes in the aerial photographs: x, z, heading, kind
PLANES = [(-5214, 36, .4, 'plane'), (-5232, 96, 2.2, 'planeb'), (-5200, 111, 2.6, 'planec'), (-5190, 105, 2.6, 'plane'), (-5050, 229, .3, 'planec'), (-5054, 246, .3, 'planeb'), (-5016, 219, -1.2, 'plane'), (-5007, 100, .2, 'planeb'), (-4885, 147, .25, 'planed'), (-4569, 222, 1.35, 'planed')]


def marks():
    """White paint, yellow paint."""
    R = CLM; white, yellow = [], []
    for s, way, text in ((0, 1, '09'), (SHIFTED, -1, '27')):
        put = R.end(s, way); b = lambda x0, x1, y0, y1: put([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
        white += [b(*sorted((e * (.9 + 3.5 * i), e * (2.65 + 3.5 * i))), 6, 51.7) for e in (-1, 1) for i in range(6)] + R.number(text, s + way * 63.5, way)                       # threshold bars and the number
        white += [b(*sorted((e * 11, e * 20.1)), 311, 356.7) for e in (-1, 1)]                                                                                      # aiming point
        if way > 0: white += [b(*sorted((e * (11 + 3.3 * i), e * (12.8 + 3.3 * i))), y, y + 22.9) for y, n in ((152, 3), (457, 2), (610, 2), (762, 1), (914, 1)) for i in range(n) for e in (-1, 1)]   # touchdown zone, for the instrument approach
    s = 97
    while s < SHIFTED - 100: white.append(R.rect(s, min(s + 36.6, SHIFTED - 90), -.45, .45)); s += 61
    white += [R.rect(0, R.L, *t) for t in ((-22.3, -21.4), (21.4, 22.3))] + [R.rect(SHIFTED, SHIFTED + 3, -21.4, 21.4)]
    back = R.end(SHIFTED, -1)                                       # ahead of a displaced threshold: a row of arrowheads, then arrows down the middle
    head = lambda x, y, w, h: back([(x, y), (x - w, y - h), (x - w * .55, y - h), (x, y - h * .42), (x + w * .55, y - h), (x + w, y - h)])
    white += [head(x, -5, 1.6, 12) for x in (-16, -8, 0, 8, 16)]
    for k in range(6): y = -(38 + 61 * k); white += [head(0, y, 2.3, 13), back([(-.45, y - 6), (.45, y - 6), (.45, y - 33), (-.45, y - 33)])]
    r = CROSS; white += r.number('13', 6, 1) + r.number('31', r.L - 6, -1); s = 43
    while s < r.L - 45: white.append(r.rect(s, min(s + 36.6, r.L - 40), -.23, .23)); s += 61
    return white, yellow


def main():
    J = jl('tools/regions/pa-airports.json')
    strip = CLM.rect(-4, CLM.L + 2, -CLM.half, CLM.half); cross = unary_union([CROSS.rect(-3, 190, -12.5, 12.5), CROSS.rect(185, CROSS.L + 25, -17, 17)]); rough = CROSS.rect(20, CROSS.L - 40, -60, 20)
    taxi = [LineString(pts(l)) for l in J['taxi']]; lanes = unary_union([l.buffer(5.5) for l in taxi if l.length > 60])
    paved = unary_union([Polygon(pts(q[0]), [pts(h) for h in q[1:]]).buffer(0) for q in J['paved']]).buffer(-3).buffer(3, join_style='mitre').difference(rough)
    paved = unary_union([paved, strip, cross, lanes.intersection(paved.buffer(9))]).buffer(1.5).buffer(-1.5); paved = unary_union([g for g in getattr(paved, 'geoms', [paved]) if g.area > 700]).simplify(.4)
    white, yellow = marks(); runways = unary_union([strip, cross]); lead = unary_union([l.buffer(.17, cap_style='flat', join_style='mitre') for l in taxi]).difference(runways).intersection(paved); yellow += [g for g in getattr(lead, 'geoms', [lead]) if g.geom_type == 'Polygon' and g.area > .3]
    # hold lines: four stripes across a taxiway, 46 m from the edge of the big runway and 30 m from the small one, the two nearer the runway broken
    holds = 0; seen = []
    for area, d in ((strip, 46), (cross, 30)):
        ring = area.buffer(d, join_style='mitre').exterior
        for l in taxi:
            if l.length < 25: continue
            for p in getattr(l.intersection(ring), 'geoms', [l.intersection(ring)]):
                if p.geom_type != 'Point' or runways.distance(p) < d - 1 or not paved.contains(p) or any(p.distance(q) < 30 for q in seen): continue
                s = l.project(p); a, b = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); m = math.hypot(b.x - a.x, b.y - a.y); ux, uz = (b.x - a.x) / m, (b.y - a.y) / m
                if area.distance(Point(p.x + ux * 3, p.y + uz * 3)) > d: ux, uz = -ux, -uz      # ux, uz now point at the runway
                bar = lambda o, t0, t1: Polygon([(p.x + ux * (o + q) - uz * t, p.y + uz * (o + q) + ux * t) for q, t in ((0, t0), (.3, t0), (.3, t1), (0, t1))]); seen.append(p); holds += 1
                yellow += [q for q in [bar(o, -7, 7).intersection(paved) for o in (0, .6)] + [bar(o, t, t + .9).intersection(paved) for o in (1.2, 1.8) for t in [-7 + 1.8 * k for k in range(8)]] if q.geom_type == 'Polygon' and q.area > .05]
    R = CLM; props = [('rwylight', *R.at(min(60.4 * i, R.L), e * (R.half + 2.5)), 0) for i in range(int(R.L // 60.4) + 1) for e in (-1, 1)] + [('rwygreen', *R.at(s, e * t), 0) for s, ts in ((-3, (3, 7, 11, 15, 19, 22)), (SHIFTED + 1.5, (25.5, 28.5, 31.5, 34.5))) for e in (-1, 1) for t in ts] + [('rwyred', *R.at(R.L + 3, e * t), 0) for e in (-1, 1) for t in (3, 9, 15, 22)]
    props += [('papi', *R.at(311, -(R.half + 15 + 9 * i)), R.yaw(-1)) for i in range(4)] + [('papi', *R.at(SHIFTED - 311, R.half + 15 + 9 * i), R.yaw(1)) for i in range(4)] + [('approach', *R.at(-61 * k, t * 1.1), R.yaw(-1)) for k in range(1, 6) for t in (-2, -1, 0, 1, 2)]
    sock = (-5207.5, -254.5); props += [('windsock', *sock, 0), ('beacon', -5306, 62, 0)]
    dots = lambda c, r, n: [(c[0] + r * math.cos(k * 2 * math.pi / n), c[1] + r * math.sin(k * 2 * math.pi / n), -k * 2 * math.pi / n) for k in range(n)]
    props += [('strip', x, z, a) for x, z, a in dots(sock, 14, 12)]                    # the segmented circle round the windsock
    q = LAWSON; props += [('strip', *q.at(min(61 * i, q.L), e * (q.half + 1)), q.yaw() + math.pi / 2) for i in range(int(q.L // 61) + 1) for e in (-1, 1)] + [('strip', *q.at(91, e * t), q.yaw()) for e in (-1, 1) for t in (12.5, 14.5, 16.5)]
    props += [('windsock', *q.at(q.L * .55, 26), 0), ('planeb', 2561, 3978, 2.9), ('plane', 2578, 3981, 2.7)]
    rows = [(x, z, k) for k, (x0, z0, n) in enumerate(((-4540, 193, 7), (-4536, 228, 6))) for i in range(n) for x, z in [(x0 + i * 13.5 * .966, z0 + i * 13.5 * .258)]]      # painted tie-downs on the visitors' ramp
    props += [(kind, x, z, h) for x, z, h, kind in PLANES] + [(('plane', 'planec', 'planeb')[i % 3], x, z, R.yaw() + (math.pi / 2 if k else -math.pi / 2)) for i, (x, z, k) in enumerate(rows) if i in (0, 2, 3, 6, 8, 11)]
    yellow += [LineString([(x - 4.5 * .966, z - 4.5 * .258), (x + 4.5 * .966, z + 4.5 * .258)]).buffer(.1, cap_style='flat') for x, z, _ in rows]
    # the hospital's helipad: a ring round a white cross with a dark H
    pad = Point(PAD).buffer(15.5); a = -.52; turn = lambda c: [(PAD[0] + x * math.cos(a) - z * math.sin(a), PAD[1] + x * math.sin(a) + z * math.cos(a)) for x, z in c]; bx = lambda x0, x1, z0, z1: Polygon(turn([(x0, z0), (x1, z0), (x1, z1), (x0, z1)]))
    H = unary_union([bx(-1.5, -.95, -1.7, 1.7), bx(.95, 1.5, -1.7, 1.7), bx(-.95, .95, -.28, .28)]); plus = unary_union([bx(-2.3, 2.3, -6, 6), bx(-6, 6, -2.3, 2.3)]).difference(H); white += pieces(Point(PAD).buffer(11.6).difference(Point(PAD).buffer(11.1))) + pieces(plus)
    clear = unary_union([paved.buffer(6), LAWSON.rect(-20, LAWSON.L + 20, -22, 22), CLM.rect(-300, CLM.L + 90, -60, 60)]); lawn = LAWSON.rect(-10, LAWSON.L + 10, -14, 14); every = unary_union([clear, pad, *[Point(p[1], p[2]) for p in props]]); n = collections.Counter(); W = {tuple(c) for c in jl('public/data-pa/world.json')['chunks']}
    x0, z0, x1, z1 = (int(v // CH) for v in every.bounds)
    for i in range(x0, x1 + 1):
        for j in range(z0, z1 + 1):
            here = box(i * CH, j * CH, i * CH + CH, j * CH + CH); f = f'{OUT}/{i}_{j}.json'
            if (i, j) not in W or not every.intersects(here): continue
            c = jl(f); edge = here.buffer(3, join_style='mitre'); inside = lambda p: i * CH <= p[1] < i * CH + CH and j * CH <= p[2] < j * CH + CH
            if 'a' in c: c['a'] = [a for a in c['a'] if not a.get('ap')]
            for k, g in (('P', paved), ('L', lawn)):
                for q in pieces(g.intersection(edge), cut=False):
                    d = dict(k=k, p=flat(q.exterior), ap=1); h = [flat(r) for r in q.interiors if Polygon(r).area > 1]
                    if h: d['h'] = h
                    c.setdefault('a', []).append(d); n['areas'] += 1
            pt = [[y, flat(q.exterior)] for y, l in ((0, white), (1, yellow)) for g in l if g.intersects(here.buffer(1)) for q in pieces(g)]; c.pop('pt', None)
            if pt: c['pt'] = pt; n['marks'] += len(pt)
            c['p'] = [p for p in c.get('p', []) if p[0] not in OURS and not (p[0] in ('pole', 'polelamp') and runways.buffer(12).contains(Point(p[1], p[2])))] + [[p[0], *(round(v, 2) for v in p[1:])] for p in props if inside(p)]; n['things'] += sum(p[0] in OURS for p in c['p'])
            t = c.get('t', []); keep = [t[k:k + 5] for k in range(0, len(t), 5) if not clear.contains(Point(t[k], t[k + 1]))]; n['trees out'] += len(t) // 5 - len(keep); c['t'] = [v for q in keep for v in q]
            if 'v' in c: z = pad.union(runways); c['v'] = [q for q in c['v'] if not z.contains(Point(q[0], q[1]))]
            if 'l' in c and pad.intersects(here): c['l'] = rows_off(c['l'], pad)
            if c.get('w'): c['w'] = [w for w in c['w'] if not LineString(pts(w['p'])).intersects(runways)]
            open(f, 'w', encoding='utf8').write(json.dumps({k: v for k, v in c.items() if v}, separators=(',', ':'), ensure_ascii=False)); n['chunks'] += 1
    print('hangars and works', metal(J['works']))
    M = jl('public/data-pa/world.json'); names = {'Fairchild International Airport': (-4640, 205), 'Lawson Airpark': (2560, 4010)}; M['places'] = [p for p in M['places'] if p['n'] not in names] + [dict(n=k, x=x, z=z) for k, (x, z) in names.items()]
    open('public/data-pa/world.json', 'w', encoding='utf8').write(json.dumps(M, separators=(',', ':'), ensure_ascii=False)); print(dict(n), 'hold lines', holds, 'paved', round(paved.area), 'm2')


pts = lambda p: list(zip(p[::2], p[1::2])); jl = lambda f: json.load(open(f, encoding='utf8'))


def metal(works):
    """Gives hangars and factories the steel walls and big doors they have; the map's tool took them for shops and brick houses by their size. The colours are made up."""
    done = 0
    for f, l in collections.OrderedDict((f'{OUT}/{int(x // CH) + a}_{int(z // CH) + b}.json', 0) for x, z, _ in works for a in (-1, 0, 1) for b in (-1, 0, 1)).items():
        if not os.path.exists(f): continue
        c = jl(f); was = done
        for b in c.get('b', []):
            q = pts(b['p']); g = Polygon(q).buffer(1); k = next((k for x, z, k in works if g.contains(Point(x, z))), None)
            if k is None: continue
            b['s'] = 'workshop' if k else 'industrial'; b['f'] = 1; b['c'] = ('#b0aac0', '#c4bdcc', '#9d9ab8', '#bcaeb8', '#a8a2b6')[b['i'] % 5]; b.pop('mt', None); b.pop('bk', None); e, L = max(((i, math.dist(q[i], q[(i + 1) % len(q)])) for i in range(len(q))), key=lambda v: v[1])
            if k: n = max(1, min(9, int(L // 12.5))); b['ro'] = [e, n, 10 if L > 13 else 4]
            done += 1
        if done > was: open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False))
    return done


def rows_off(l, pad):
    """Rows of painted stalls without the stalls that would lie in the way."""
    out = []
    for x, z, h, n in l:
        run = 0
        for i in range(n + 1):
            free = i < n and not pad.contains(Point(x + math.cos(h) * 2.65 * i, z - math.sin(h) * 2.65 * i))
            if free: run += 1; continue
            if run: s = i - run; out.append([round(x + math.cos(h) * 2.65 * s, 2), round(z - math.sin(h) * 2.65 * s, 2), h, run])
            run = 0
    return out


flat = lambda r: [round(v, 2) for q in r.coords[:-1] for v in q]


def pieces(q, cut=True):
    """Its polygons; a mark has a single outline, so one with a hole is cut in two."""
    out = []
    for g in getattr(q, 'geoms', [q]):
        if g.geom_type != 'Polygon' or g.area < .02: continue
        if cut and g.interiors:
            x0, z0, x1, z1 = g.bounds; h = Polygon(g.interiors[0]).centroid; w = x1 - x0 > z1 - z0; x, z = h.x, h.y
            for b in ((box(x0 - 1, z0 - 1, x, z1 + 1), box(x, z0 - 1, x1 + 1, z1 + 1)) if w else (box(x0 - 1, z0 - 1, x1 + 1, z), box(x0 - 1, z, x1 + 1, z1 + 1))): out += pieces(g.intersection(b))
        else: out.append(g)
    return out


if __name__ == '__main__': main()
