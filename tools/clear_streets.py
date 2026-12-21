"""Clears the carriageways of a region's built map: street trees the canopy data put on a road go back to the kerb (or are dropped when
there is no room), and lamps, benches and other street furniture standing on a road or in a junction are moved to the kerb the same way.
Run from the repository root after process.py, with REGION set; safe to repeat.   REGION=pa python tools/clear_streets.py"""
import json, glob, math, collections
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree
from region import R as REGION
O = REGION['out']
E = json.load(open(O + '/nav.json', encoding='utf8'))['car']['e']
R = [(LineString(list(zip(e['p'][::2], e['p'][1::2]))), e['w'] / 2) for e in E]
S = STRtree([r[0] for r in R]); n = collections.Counter()


def bad(x, z, m):
    """The road this point stands on (how far inside its edge, which road), or None."""
    p = Point(x, z); w = None
    for k in S.query(p.buffer(13)):
        d = R[k][0].distance(p)
        if d < R[k][1] + m and (w is None or d - R[k][1] < w[0]): w = (d - R[k][1], k)
    return w


def kerb(x, z, m, out):
    """A place for it beside the road it stands on, or None when that is another road."""
    for _ in range(3):
        w = bad(x, z, m)
        if not w: return x, z
        l, h = R[w[1]]; q = l.interpolate(l.project(Point(x, z))); d = math.hypot(x - q.x, z - q.y)
        if d < .4: return None
        x, z = q.x + (x - q.x) / d * (h + out), q.y + (z - q.y) / d * (h + out)
    return None


for f in glob.glob(O + '/c/*.json'):
    c = json.load(open(f, encoding='utf8')); t = c.get('t', []); o = []; ch = 0
    for i in range(0, len(t), 5):
        q = t[i:i + 5]
        if bad(q[0], q[1], .35):
            ch = 1; k = kerb(q[0], q[1], .35, 1.2)
            if not k: n['trees dropped'] += 1; continue
            q[0], q[1] = round(k[0], 2), round(k[1], 2); n['trees moved'] += 1
        o += q
    P = []
    for p in c.get('p', []):
        if bad(p[1], p[2], -.2):   # well onto the tarmac: a post at the very edge of a road is where it belongs
            ch = 1; k = kerb(p[1], p[2], .3, .7)
            if not k: n[p[0] + ' dropped'] += 1; continue
            p[1], p[2] = round(k[0], 2), round(k[1], 2); n[p[0] + ' moved'] += 1
        P.append(p)
    if ch:
        c['t'] = o
        if 'p' in c: c['p'] = P
        json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(dict(n))
