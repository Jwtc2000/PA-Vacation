"""Manhole lids and storm drain grates in the streets of Port Angeles, where the city's storm water maps have them, as public/data-pa/covers.json for
src/regions/pa/covers.ts. A drain drawn near the kerb is set into the gutter. Those that would lie on grass or under a building are left out.
The city's sewer manholes are published without their positions; those that street photos show are added from tools/regions/pa-curbside-<area>.json ("covers": cover, drain
for a round one with bars, grate for a square one), and a drain seen there takes the shape it has in the photo.
Run from the repository root after tools/pa/make_drives.py; safe to repeat. Needs data/raw-pa/city.json.   python tools/pa/make_covers.py [south]
With a name it does that part of town alone (part.py)."""
import collections, glob, json, math, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from part import part

FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2]))


def main():
    D = json.load(open('data/raw-pa/city.json')); C = [json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))]
    R = [(LineString(pairs(r['p'])), r['w'] / 2) for c in C for r in c.get('r', []) if r['c'] not in FOOT and len(r['p']) > 3]; TR = STRtree([l for l, _ in R])
    lots = [Polygon(pairs(a['p'])).buffer(-.45) for c in C for a in c.get('a', []) if a['k'] in 'AP' and len(a['p']) > 5]; TL = STRtree(lots); B = STRtree([Polygon(pairs(b['p'])).buffer(.4) for c in C for b in c.get('b', []) if len(b['p']) > 5]); out = []; done = collections.defaultdict(list)
    IN = part(sys.argv[1:]); names = ('manhole', 'drain', 'drain'); seen = []; F = 'public/data-pa/covers.json'
    town = [(k, *q['p'][0]) for k, name in enumerate(names[:2]) for q in sorted(D[name], key=lambda q: q['p'][0]) if q['t']['LifeCycleStatus'] == 'Active']
    for f in sorted(glob.glob('tools/regions/pa-curbside-*.json')):       # what photos show: each stands for the city's nearest within 3 m, the rest are new
        a = part([f.split('-')[-1][:-5]]); S = [({'cover': 0, 'grate': 1, 'drain': 2}[k], x, z) for k, x, z in json.load(open(f, encoding='utf8'))['covers']]; near = sorted((math.dist(s[1:], t[1:]) + (1.5 if (s[0] > 0) != (t[0] > 0) else 0), i, j) for i, s in enumerate(S) for j, t in enumerate(town) if math.dist(s[1:], t[1:]) < 3); I, J = set(), {}
        for _, i, j in near:
            if i not in I and j not in J: I.add(i); J[j] = S[i][0]
        town = [(J.get(j, 2 if t[0] and a(*t[1:]) and (t[1] * 7.3 + t[2] * 3.1) % 1 < .88 else t[0]), *t[1:]) for j, t in enumerate(town)] + [s for i, s in enumerate(S) if i not in I]; n['only in photos'] += len(S) - len(I)       # seven in eight of the drains in the photos are round
    for k, x, z in town:
        name = names[k]; p = Point(x, z)
        if not IN(x, z): continue
        near = sorted((R[i][0].distance(p) - R[i][1], int(i)) for i in TR.query(p.buffer(14))); off, i = near[0] if near else (99, -1); yaw = 0
        if i >= 0:
            l, h = R[i]; s = l.project(p); a, b = l.interpolate(max(s - 1, 0)), l.interpolate(min(s + 1, l.length)); d = math.hypot(b.x - a.x, b.y - a.y) or 1; yaw = math.atan2(b.x - a.x, b.y - a.y); o = l.interpolate(s); r = o.distance(p)
            if off < 1.6 and off > (-1.6 if k else -.5) and r > .5 and .05 < s < l.length - .05:       # to the gutter, or off the kerb
                m = h - (.38 if k else .75); p = Point(o.x + (p.x - o.x) / r * m, o.y + (p.y - o.y) / r * m); off = m - h
                if any(R[j][0].distance(p) < R[j][1] - .9 for _, j in near[1:]): off = -1      # in the mouth of a side street: still on the tarmac
        if off > -.3 and not TL.query(p, predicate='within').size: n[name + ' off the tarmac'] += 1; continue
        if B.query(p, predicate='within').size: n[name + ' under a building'] += 1; continue
        c = (round(p.x / 2), round(p.y / 2))
        if any(math.dist((p.x, p.y), z) < 1.1 for a in (-1, 0, 1) for b in (-1, 0, 1) for z in done[c[0] + a, c[1] + b]): n['two in one place'] += 1; continue
        done[c].append((p.x, p.y)); out += [round(p.x, 2), round(p.y, 2), round(yaw, 2), k]; n[('manhole', 'square drain', 'round drain')[k]] += 1
    old = json.load(open(F)); new = out[:]; out += [v for i in range(0, len(old), 4) if not IN(*old[i:i + 2]) and not any(math.dist(old[i:i + 2], new[j:j + 2]) < 1.1 for j in range(0, len(new), 4)) for v in old[i:i + 4]]
    json.dump(out, open(F, 'w'), separators=(',', ':'))
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
