"""Stands the camping trailers, motorhomes, boats and other trailers of Port Angeles where street photos show them (tools/regions/pa-trailers.json, from read_trailers.py).
One at the curb lines up with the street. One in a yard stands along the street or across it, whichever fits how wide it looks in the photo, a few metres aside where
the game's house, fence or tree is in the way. Made-up parked cars give way to it.
Run from the repository root after make_fences.py and before make_carts.py and make_wires.py; safe to repeat.   python tools/pa/make_trailers.py [south]
With a name it does that part of town alone (part.py)."""
import collections, glob, json, math, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from part import part
from make_carts import KINDS as LATER       # these are placed last, round everything else

OUT, CH, FOOT = 'public/data-pa/c', 128, ('foo', 'pat', 'ste', 'ped', 'cyc'); n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2]))
# width, and how far it reaches to the back and to the front, hitch included (src/regions/pa/trailers.ts)
SIZE = {'camper': (2.4, 3, 3.7), 'camper2': (2.4, 2.7, 3.4), 'campercover': (2.5, 3.1, 3.7), 'motorhome': (2.4, 3.9, 3.95), 'boxtrailer': (2.4, 2, 3), 'flattrailer': (2.2, 1.8, 2.7), 'boat': (2.2, 3.1, 3.3), 'boat2': (2.2, 3.1, 3.3), 'boatcover': (2.2, 2.8, 3.3)}


def shape(k, x, z, yaw, more=0.):
    w, back, front = SIZE[k]; w = w / 2 + more; f = (math.sin(yaw), math.cos(yaw)); r = (f[1], -f[0])
    return Polygon([(x + f[0] * a + r[0] * b, z + f[1] * a + r[1] * b) for a, b in ((-back - more, -w), (-back - more, w), (front + more, w), (front + more, -w))])


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/*.json'))}; V = list(C.values()); D = json.load(open('tools/regions/pa-trailers.json', encoding='utf8'))['things']; IN = part(sys.argv[1:])
    for c in V:
        if 'p' in c: c['p'] = [p for p in c['p'] if p[0] not in SIZE or not IN(p[1], p[2])]
    seen = {(r['c'], tuple(r['p'])): r for c in V for r in c.get('r', []) if len(r['p']) > 3}.values(); ways = [(LineString(pairs(r['p'])), r['w'] / 2, r['c']) for r in seen if r['c'] not in FOOT]; L = [q[0] for q in ways]; S = STRtree(L)
    no = [LineString(pairs(r['p'])).buffer(r['w'] / 2 + .1) for r in seen if r['c'] in FOOT] + [Polygon(pairs(b['p'])).buffer(.25) for c in V for b in c.get('b', []) if len(b['p']) > 5] + [LineString(pairs(w['p'])).buffer(.15) for c in V for w in c.get('w', []) if len(w['p']) > 3]
    no += [Point(p[1], p[2]).buffer(.5) for c in V for p in c.get('p', []) if p[0] not in LATER or not IN(p[1], p[2])] + [Point(t[i], t[i + 1]).buffer(.5) for c in V for t in [c.get('t', [])] for i in range(0, len(t), 5)] + [Point(e[0], e[1]).buffer(1.3) for c in V for b in c.get('b', []) for e in b.get('en', [])] + [Point(v[0], v[1]).buffer(2.2) for c in V for v in c.get('v', []) if len(v) > 3 and v[3] in (1, 3)]
    walks = [Polygon(pairs(a['p'])).buffer(0) for c in V for a in c.get('a', []) if a['k'] == 'C' and not a.get('dw') and len(a['p']) > 5]; TW = STRtree(walks); T = STRtree(no); streets = STRtree([l.buffer(w + .3, cap_style='flat') for l, w, _ in ways]); done = []; file = lambda x, z: f'{OUT}/{math.floor(x / CH)}_{math.floor(z / CH)}.json'
    for k, x, z, wide, cx, cz, *way in sorted(D, key=lambda q: len(q) < 7):
        if not IN(x, z): continue
        if way:      # its middle and the way its front looks (degrees from north) are known: it stands just there
            yaw = math.pi - math.radians(way[0]); done.append(shape(k, x, z, yaw, .4)); C[file(x, z)].setdefault('p', []).append([k, x, z, round(yaw % (2 * math.pi), 2)]); n[k] += 1; continue
        p = Point(x, z); i = int(S.nearest(p)); l, w, kind = ways[i]; s = l.project(p); a, b = l.interpolate(max(s - .5, 0)), l.interpolate(min(s + .5, l.length)); d = a.distance(b) or 1; u = ((b.x - a.x) / d, (b.y - a.y) / d); o = l.interpolate(s); side = 1 if (x - o.x) * -u[1] + (z - o.y) * u[0] >= 0 else -1; v = (-u[1] * side, u[0] * side); off = o.distance(p)      # v: from the street to the yard
        if off > 32: n['far from any street'] += 1; continue
        W, back, front = SIZE[k]; long = back + front; e = math.dist((x, z), (cx, cz)) or 1; e = ((x - cx) / e, (z - cz) / e); seed = (x * 7.3 + z * 3.1) % 1; along = math.atan2(*u) + (math.pi if seed > .5 else 0); across = math.atan2(*v) + (math.pi if seed * 7 % 1 > .3 else 0)
        looks = lambda yaw: long * abs(math.sin(yaw) * e[1] - math.cos(yaw) * e[0]) + W * abs(math.sin(yaw) * e[0] + math.cos(yaw) * e[1]); street = off < w + (2.2 if l.distance(Point(cx, cz)) < w else .6) and kind != 'ser' and w >= 3.9; best = None
        for yaw in ((along,) if street else (along, across)):
            f = (math.sin(yaw), math.cos(yaw)); deep = (long / 2 * abs(f[0] * e[0] + f[1] * e[1]) + W / 2 * abs(f[1] * e[0] - f[0] * e[1])) * .9; X, Z = x + e[0] * deep - f[0] * (front - back) / 2, z + e[1] * deep - f[1] * (front - back) / 2; wrong = 0 if street else abs(looks(yaw) - wide) * .9
            if street:              # against the curb
                t = l.project(Point(X, Z))
            steps = [(j * .8, 0) for j in range(-10, 11)] if street else [(i * .5, j * .5) for i in range(-9, 10) for j in range(-9, 10)]
            for i_, j_ in sorted(steps, key=lambda q: math.hypot(*q)):
                cost = wrong + math.hypot(i_, j_)
                if best and cost >= best[0]: break
                x1, z1, turn = X + u[0] * i_ + v[0] * j_, Z + u[1] * i_ + v[1] * j_, yaw
                if street:
                    if not 4 < t + i_ < l.length - 4: continue
                    a, b = l.interpolate(t + i_ - 2), l.interpolate(t + i_ + 2); d = a.distance(b) or 1; r = ((b.x - a.x) / d, (b.y - a.y) / d); m = w - W / 2 - .15; x1, z1 = (a.x + b.x) / 2 - r[1] * side * m, (a.y + b.y) / 2 + r[0] * side * m; turn = math.atan2(*r) + (math.pi if seed > .5 else 0)
                g = shape(k, x1, z1, turn, .1)
                if file(x1, z1) not in C or len(T.query(g, predicate='intersects')) or any(g.intersects(q) for q in done): continue
                if not street and len(streets.query(g, predicate='intersects')): continue
                if street and any(j != i and L[j].distance(g) < ways[j][1] + 2 and abs(L[j].project(Point(x1, z1)) - L[j].length / 2) < L[j].length / 2 - .1 for j in S.query(g.buffer(9)) if L[j].distance(L[i]) > .1 or ways[j][2] != kind): continue
                if not street:          # better off the sidewalk, and off the grass between it and the curb
                    cost += 4 * bool(len(TW.query(g, predicate='intersects'))) + 3 * (kind != 'ser' and l.distance(Point(x1, z1)) < w + 2.6)
                    if best and cost >= best[0]: continue
                best = (cost, x1, z1, turn)
                if street: break
        if not best: n['no room for a ' + k] += 1; continue
        _, x, z, yaw = best; done.append(shape(k, x, z, yaw, .4)); C[file(x, z)].setdefault('p', []).append([k, round(x, 2), round(z, 2), round(yaw % (2 * math.pi), 2)]); n[k] += 1; n['at the curb' if street else 'in a yard'] += 1
    TD = STRtree(done)
    for c in V:
        if c.get('v'):
            m = len(c['v']); c['v'] = [v for v in c['v'] if not len(TD.query(LineString([(v[0] - math.sin(v[2]) * 1.6, v[1] - math.cos(v[2]) * 1.6), (v[0] + math.sin(v[2]) * 1.6, v[1] + math.cos(v[2]) * 1.6)]).buffer(1), predicate='intersects'))]; n['cars that gave way'] += m - len(c['v'])
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
