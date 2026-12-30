"""Helpers for tools/pa/make_roadside.py: a line to measure along, and the plan that the measured areas fill in."""
import json, math, os, random, struct
from shapely.geometry import LineString, Point

def board(w, h, y, c, i, t, b=0): return dict(w=w, h=h, y=y, c=c, i=i, t=t, **({'b': 1} if b else {}))
class Line:
    "The middle of a trail or road that runs one way in x. A place on it is given by its x."
    pad = 0
    def __init__(s, pts): s.l = LineString(pts); s.p = pts
    def s_of(s, x):
        p = s.p; d = 0
        for a, b in zip(p, p[1:]):
            if (a[0] - x) * (b[0] - x) <= 0 and a[0] != b[0]: return d + math.dist(a, b) * (x - a[0]) / (b[0] - a[0])
            d += math.dist(a, b)
        return 0 if abs(x - p[0][0]) < abs(x - p[-1][0]) else d
    def dir(s, d): a, b = s.l.interpolate(max(0, d - 4)), s.l.interpolate(min(s.l.length, d + 4)); l = math.dist((a.x, a.y), (b.x, b.y)); return (b.x - a.x) / l, (b.y - a.y) / l
    def on(s, d, l): c = s.l.interpolate(d); t = s.dir(d); return round(c.x - t[1] * l, 2), round(c.y + t[0] * l, 2)
    def at(s, x, l): return s.on(s.s_of(x), l)
    def side(s, x, k): "The heading that faces to the right (1) or the left (-1) of the way the line runs."; t = s.dir(s.s_of(x)); return round(math.atan2(-t[1] * k, t[0] * k), 3)
    def along(s, x, k): "The heading along the line (1) or back (-1)."; t = s.dir(s.s_of(x)); return round(math.atan2(t[0] * k, t[1] * k), 3)
    def path(s, a, b, l, step):
        A, B = s.s_of(a), s.s_of(b); n = max(1, math.ceil(abs(B - A) / step)); return [v for i in range(n + 1) for v in s.on(A + (B - A) * i / n, l)]
    def where(s, x, z):
        d = s.l.project(Point(x, z)); c = s.l.interpolate(d); t = s.dir(d); return d, (x - c.x) * -t[1] + (z - c.y) * t[0]
class Way(Line):
    "The middle of a road that turns every way. A place on it is given by its metres, counted from `s0` metres after the first corner; brush.bin is looked at `pad` metres beyond its corners."
    def __init__(s, pts, s0=0, pad=0): super().__init__(pts); s.s0, s.pad = s0, pad
    def s_of(s, d): return d
    def dir(s, d): return super().dir(d + s.s0)
    def on(s, d, l): c = s.l.interpolate(d + s.s0); t = s.dir(d); return round(c.x - t[1] * l, 2), round(c.y + t[0] * l, 2)
    def where(s, x, z): d = s.l.project(Point(x, z)); c = s.l.interpolate(d); t = s.dir(d - s.s0); return d - s.s0, (x - c.x) * -t[1] + (z - c.y) * t[0]
class Plan:
    def __init__(s, D):
        s.D, s.runs, s.things, s.stones, s.props, s.trees, s.edits, s.shapes, s.marks, s.wires, s.C = D, [], [], [], [], [], [], [], [], [], {}; s.r = random.Random(7)
    def chunk(s, i, j):
        k = f'{i}_{j}'
        if k not in s.C: f = f'{s.D}/c/{k}.json'; s.C[k] = json.load(open(f, encoding='utf8')) if os.path.exists(f) else None
        return s.C[k]
    def run(me, k, p, **o): me.runs.append(dict(k=k, p=[round(v, 2) for v in p], **{a: b for a, b in o.items() if b is not None}))
    def thing(s, k, x, z, yaw=0, n=None, c=None, b=None, y=None): s.things.append({a: v for a, v in dict(k=k, x=x, z=z, yaw=yaw, n=n, c=c, b=b, y=y).items() if v is not None})
    def prop(s, k, x, z, yaw, reach=8): "A `stop` takes the place of one within `reach`."; s.props.append((k, x, z, yaw, reach))
    def tree(s, x, z, h, k, c, room=0): s.trees.append((x, z, round(h, 1), k, round(c, 1), room))
    def rock(s, x, z, size): s.stones.append((x, z, s.r.randrange(3, 9), s.r.random(), size))
    def log(s, x, z, turn, size=1): s.stones.append((x, z, s.r.randrange(0, 3), turn, size))
    def rocks(s, L, a, b, l0, l1, each, size):
        "Heaps rocks beside a line: `each` of them for a metre of it, of these sizes, the big ones first."
        A, B = L.s_of(a), L.s_of(b); n = round(abs(B - A) * each)
        for _ in range(n): s.rock(*L.on(A + (B - A) * s.r.random(), l0 + (l1 - l0) * s.r.random()), size[0] + (size[1] - size[0]) * s.r.random() ** 1.3)
    def deck(s, L, a, b):
        "The height of the bridge between two places on a line, for the railings on it, or None where the trail lies on the ground."
        A, B = L.at(a, 0), L.at(b, 0); H = []
        for q in (A, B):
            best = (3, None)
            for i in range(math.floor(q[0] / 128) - 1, math.floor(q[0] / 128) + 2):
                for j in range(math.floor(q[1] / 128) - 1, math.floor(q[1] / 128) + 2):
                    for d in (s.chunk(i, j) or {}).get('d', []): p = d['p']; best = min([best, *((math.dist(q, (p[k], p[k + 2])), p[k + 1]) for k in range(0, len(p), 3))], key=lambda v: v[0])
            H.append(best[1])
        if None in H: return None
        n = max(1, math.ceil(abs(L.s_of(b) - L.s_of(a)) / (60 if b - a > 30 else 40))); return [round(H[0] + (H[1] - H[0]) * i / n + .05, 2) for i in range(n + 1)]
    def leafy(s, *a, **k): s.edits.append(('leafy', a, k))
    def only(s, *a): s.edits.append(('only', a, {}))
    def bush(s, *a): s.edits.append(('bush', a, {}))
    def thicket(s, *a): s.edits.append(('thicket', a, {}))
    def swap(s, *a): s.edits.append(('swap', a, {}))
    def nofence(s, *a): s.edits.append(('nofence', a, {}))
    def ramp(s, *a): s.edits.append(('ramp', a, {}))
    def pave(s, *a): s.edits.append(('pave', a, {}))
    def wide(s, *a): s.edits.append(('wide', a, {}))
    def shoreless(s, *a): s.edits.append(('shoreless', a, {}))
    def paint(s, *a): s.edits.append(('paint', a, {}))
    def ground(s, *a, **k): s.edits.append(('ground', a, k))
    def patch(s, *a, **k): s.edits.append(('patch', a, k))
    def unlawn(s, *a): s.edits.append(('unlawn', a, {}))
    def unstall(s, *a): s.edits.append(('unstall', a, {}))
    def undrive(s, *a): s.edits.append(('undrive', a, {}))
    def aside(s, *a): s.edits.append(('aside', a, {}))
    def fell(s, *a): s.edits.append(('fell', a, {}))
    def strip(s, *a): s.edits.append(('strip', a, {}))
    def unbed(s, *a): s.edits.append(('unbed', a, {}))
    def reramp(s, *a): s.edits.append(('reramp', a, {}))
    def redeck(s, *a): s.edits.append(('redeck', a, {}))
    def unbush(s, *a): s.edits.append(('unbush', a, {}))
    def unpole(s, *a): s.edits.append(('unpole', a, {}))
    def unbridge(s, *a): s.edits.append(('unbridge', a, {}))
    def clear(s, *a): s.edits.append(('clear', a, {}))
    def unmark(s, *a): s.edits.append(('unmark', a, {}))
    def unstep(s, *a): s.edits.append(('unstep', a, {}))
    def narrow(s, *a): s.edits.append(('narrow', a, {}))
    def pits(s, *a): s.edits.append(('pits', a, {}))
    def strollers(s, *a): s.edits.append(('strollers', a, {}))
    def stroll(s, *a): s.edits.append(('stroll', a, {}))
    def rewalk(s, *a): s.edits.append(('rewalk', a, {}))
    def resurface(s, *a): s.edits.append(('resurface', a, {}))
    def slim(s, *a): s.edits.append(('slim', a, {}))
    def cars(s, *a): s.edits.append(('cars', a, {}))
    def relot(s, *a): s.edits.append(('relot', a, {}))
    def unpath(s, *a): s.edits.append(('unpath', a, {}))
    def unfenced(s, *a): s.edits.append(('unfenced', a, {}))
    def mown(s, *a): s.edits.append(('mown', a, {}))
    def prune(s, *a): s.edits.append(('prune', a, {}))
    def bend(s, *a): s.edits.append(('bend', a, {}))
    def slender(s, *a): s.edits.append(('slender', a, {}))
    def widen(s, *a): s.edits.append(('widen', a, {}))
    def surface(s, *a): s.edits.append(('surface', a, {}))
    def unsign(s, *a): s.edits.append(('unsign', a, {}))
    def cut(s, *a): s.edits.append(('cut', a, {}))
    def onto(s, *a): s.edits.append(('onto', a, {}))
    def part(s, *a): s.edits.append(('part', a, {}))
    def crisp(s, *a): s.edits.append(('crisp', a, {}))
    def resign(s, *a): s.edits.append(('resign', a, {}))
    def retree(s, *a): s.edits.append(('retree', a, {}))
    def culvert(s, *a): s.edits.append(('culvert', a, {}))
    def restand(s, *a): s.edits.append(('restand', a, {}))
    def railless(s, *a): s.edits.append(('railless', a, {}))
    def relane(s, *a): s.edits.append(('relane', a, {}))
    def unbroken(s, *a): s.edits.append(('unbroken', a, {}))
    def outback(s, *a): s.edits.append(('outback', a, {}))
    def wired(s, *a): s.wires.append(a)
    def shape(s, colour, p): s.shapes.append((colour, [round(v, 2) for v in p]))
    def mark(s, k, x, z, yaw, w): s.marks.append([k, x, z, yaw, w])
