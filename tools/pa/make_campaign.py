"""Stands leftover campaign signs in Port Angeles: one or two in some front yards, a bunch on busy corners, and big ones beside the main roads. Where they stand is made up; the joke
names are in src/regions/pa/campaign.ts. Every runner gets as many as the other one in the same race. Writes public/data-pa/campaign.json: yard and big, [x, z, turn, runner].
Run from the repository root after make_wires.py; safe to repeat.   python3 tools/pa/make_campaign.py"""
import collections, glob, json, math
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree

OUT = 'public/data-pa'; FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc'); RUNNERS = 18; pairs = lambda p: list(zip(p[::2], p[1::2])); hsh = lambda *a: sum(ord(c) * 131 ** i for i, c in enumerate(','.join(map(str, a)))) % 1000003


def main():
    V = [json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))]; W = [(LineString(pairs(r['p'])), r['w'] / 2, r['c']) for r in {(r['c'], tuple(r['p'])): r for c in V for r in c.get('r', []) if len(r['p']) > 3}.values()]
    B = {b['i']: (Polygon(pairs(b['p'])).buffer(0), b) for c in V for b in c.get('b', []) if len(b['p']) > 5}; paved = [Polygon(pairs(a['p'])).buffer(.35) for c in V for a in c.get('a', []) if a['k'] in 'PACUJHBQMN' or a['k'] == 'D']
    things = [Point(p[1], p[2]).buffer(.9) for c in V for p in c.get('p', [])] + [Point(t[i], t[i + 1]).buffer(.9) for c in V for t in [c.get('t', [])] for i in range(0, len(t), 5)] + [Point(v[0], v[1]).buffer(2.7) for c in V for v in c.get('v', [])] + [LineString(pairs(w['p'])).buffer(.5) for c in V for w in c.get('w', []) if len(w['p']) > 3]
    no = [l.buffer(w + (.35 if k in FOOT else 1)) for l, w, k in W] + [p.buffer(1) for p, _ in B.values()] + paved + things; NT = STRtree(no); S = [q for q in W if q[2] not in FOOT + ('ser', 'all', 'trk', 'mot')]; ST = STRtree([l for l, _, _ in S]); out = dict(yard=[], big=[]); used = collections.Counter()
    def pick(h, but=()):      # whoever has the fewest so far, races in turn, so that both sides of a race stay level
        return min((k for k in range(RUNNERS) if k not in but), key=lambda k: (used[k], (k * 7 + h) % RUNNERS))
    def stand(x, z, big, but=()):
        g = Point(x, z); r = .8 if not big else 1.6
        if len(NT.query(g.buffer(r - .5), predicate='intersects')) or any(math.dist((x, z), q[:2]) < (4 if big else 1.1) for q in out['yard'] + out['big']): return None
        l = S[int(ST.nearest(g))][0]; s = l.project(g); a, b = l.interpolate(max(s - 1, 0)), l.interpolate(min(s + 1, l.length)); k = pick(hsh(round(x), round(z)), but); used[k] += 1; out['big' if big else 'yard'].append([round(x, 2), round(z, 2), round(math.atan2(b.x - a.x, b.y - a.y) + (hsh(x) % 40 - 20) / 130, 2), k]); return k
    def beside(l, w, s, side, o):
        a, b = l.interpolate(max(s - .5, 0)), l.interpolate(min(s + .5, l.length)); L = math.dist((a.x, a.y), (b.x, b.y)) or 1; return ((a.x + b.x) / 2 - (b.y - a.y) / L * (w + o) * side, (a.y + b.y) / 2 + (b.x - a.x) / L * (w + o) * side)
    # big ones along the main roads, the two sides of a race opposite each other in number
    for l, w, k in sorted((q for q in S if q[2] in ('pri', 'sec') and q[0].length > 60), key=lambda q: hsh(round(q[0].centroid.x), round(q[0].centroid.y))):
        if len(out['big']) >= RUNNERS: break
        side = 1 if hsh(round(l.length)) % 2 else -1; m = l.interpolate(.5, normalized=True)
        if all(math.dist((m.x, m.y), q[:2]) > 260 for q in out['big']): next((1 for o in (3, 4, 5, 6, 7) for t in (.5, .4, .6) if stand(*beside(l, w, l.length * t, side, o), True) is not None), None)
    # busy corners: a bunch in the grass by the street
    ends = collections.Counter(); at = collections.defaultdict(list)
    for l, w, k in S:
        for i in (0, -1): c = tuple(round(v, 1) for v in l.coords[i]); ends[c] += 1; at[c].append((l, w, i, k))
    corners = sorted((c for c in ends if ends[c] >= 3 and sum(q[3] in ('pri', 'sec', 'ter') for q in at[c]) >= 2), key=lambda c: hsh(*c)); done = []
    for c in corners:
        if len(done) >= 26: break
        if any(math.dist(c, d) < 170 for d in done): continue
        l, w, i, _ = max(at[c], key=lambda q: q[0].length); got = []
        for side in (1, -1):
            for o in (1.4, 2.2, 3, 4):
                for d in range(12, 30, 2):
                    if len(got) >= 3 + hsh(*c) % 3 or d > l.length: break
                    p = beside(l, w, d if i == 0 else l.length - d, side, o + (d % 4) * .15)
                    k = stand(*p, False, got); got += [k] if k is not None else []
            if len(got) > 2: break
        if got: done.append(c)
    # front yards
    for i, (g, b) in sorted(B.items()):
        if b['s'] != 'house' or hsh(i, 'vote') % 100 >= 5: continue
        c = g.centroid; l, w, _ = S[int(ST.nearest(c))]; d = l.distance(c)
        if d - w > 32: continue
        s = l.project(c); q = l.interpolate(s); side = 1 if beside(l, w, s, 1, 3) and math.dist(beside(l, w, s, 1, 3), (c.x, c.y)) < math.dist(beside(l, w, s, -1, 3), (c.x, c.y)) else -1; n = 1 + (hsh(i) % 4 == 0); got = []
        for o in (3.2, 2.6, 4, 5, 6):
            for t in (0, 2, -2, 4, -4, 1.2, 5.5):
                if len(got) < n and 0 < s + t < l.length: k = stand(*beside(l, w, s + t, side, o), False, got); got += [k] if k is not None else []
    open(OUT + '/campaign.json', 'w', encoding='utf8').write(json.dumps(out, separators=(',', ':'))); print(len(out['yard']), 'yard signs,', len(out['big']), 'big ones,', len(done), 'corners; each runner', sorted(used.values()))


if __name__ == '__main__': main()
