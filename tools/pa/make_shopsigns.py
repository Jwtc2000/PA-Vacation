"""Stands the shop signs of Port Angeles' main streets on their poles, where street photos show them (tools/regions/pa-shopsigns.json, sorted from read_shopsigns.py).
Each carries the made-up name of the shop next to it, never the real one. Writes public/data-pa/shopsigns.json for src/regions/pa/polesigns.ts:
[x, z, turn, width, height, how high its lower edge is, build, ground colour, names...]  and a `signfoot` prop under every post.
Builds: P one post, D two posts, M a low sign on a stone base, O a round one, B a billboard; then R a board with loose letters under the name, C a panel for each of several shops, L low.
F is a fuel station's price sign (E: one broad column at its edge). A number after the colour turns the sign to face that way, in degrees, instead of along the street.
W, V and N are the town's and the park's own signs.
Run from the repository root after make_carts.py and before make_wires.py; safe to repeat.   python tools/pa/make_shopsigns.py"""
import collections, glob, json, math
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree

OUT, CH, FOOT = 'public/data-pa', 128, ('foo', 'pat', 'ste', 'ped', 'cyc'); n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2])); REACH = 78


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))}; V = list(C.values()); S = json.load(open('tools/regions/pa-shopsigns.json', encoding='utf8')); P = json.load(open(OUT + '/pois.json', encoding='utf8'))
    for c in V:
        if 'p' in c: c['p'] = [p for p in c['p'] if p[0] not in ('signfoot', 'saurus')]
    seen = {(r['c'], tuple(r['p'])): r for c in V for r in c.get('r', []) if len(r['p']) > 3}.values(); ways = [(LineString(pairs(r['p'])), r['w'] / 2, r['c']) for r in seen if r['c'] not in FOOT]; big = [w for w in ways if w[2] not in ('ser', 'all', 'trk')]; BT = STRtree([w[0] for w in big])
    walls = [Polygon(pairs(b['p'])) for c in V for b in c.get('b', []) if len(b['p']) > 5]; WT = STRtree(walls); road = [l.buffer(w) for l, w, _ in ways]; RT = STRtree(road)
    no = [l.buffer(w + .1) for l, w, _ in ways] + [LineString(pairs(r['p'])).buffer(r['w'] / 2 - .1) for r in seen if r['c'] in FOOT and r['w'] > .6] + [LineString(pairs(w['p'])).buffer(.15) for c in V for w in c.get('w', []) if len(w['p']) > 3]
    no += [Point(p[1], p[2]).buffer(.4) for c in V for p in c.get('p', [])] + [Point(v[0], v[1]).buffer(2.3) for c in V for v in c.get('v', [])] + [Point(e[0], e[1]).buffer(1.3) for c in V for b in c.get('b', []) for e in b.get('en', [])]; T = STRtree(no)
    trees = [Point(t[i], t[i + 1]) for c in V for t in [c.get('t', [])] for i in range(0, len(t), 5)]; TT = STRtree(trees); stood, out = [], []; used = collections.Counter()
    posts = lambda k, w: (-.36 * w, .36 * w) if k[0] in 'DMBWVN' else (-w / 2 - .24,) if k[0] == 'E' else (0,)
    for x, z, k, w, h, foot, col, *say in sorted(S, key=lambda s: -s[3]):
        l, half, _ = big[int(BT.nearest(Point(x, z)))]; s = l.project(Point(x, z)); a, b = l.interpolate(max(s - 1, 0)), l.interpolate(min(s + 1, l.length)); turn = math.atan2(b.x - a.x, b.y - a.y)      # its two faces look up and down the street
        if say and not isinstance(say[0], str): turn = math.radians(say.pop(0))
        ux, uz = math.cos(turn), -math.sin(turn); best = None; low = foot < 2
        for d, i, j in sorted((math.hypot(i, j), i, j) for i in [q * .5 for q in range(-18, 19)] for j in [q * .5 for q in range(-18, 19)]):
            if d > 9: break
            X, Z = x + i, z + j; bar = LineString([(X - ux * w / 2, Z - uz * w / 2), (X + ux * w / 2, Z + uz * w / 2)]).buffer(.25); f = f'{OUT}/c/{math.floor(X / CH)}_{math.floor(Z / CH)}.json'
            feet = [Point(X + ux * o, Z + uz * o).buffer(.32) for o in posts(k, w)]
            if f not in C or any(len(T.query(p, predicate='intersects')) or len(WT.query(p, predicate='intersects')) for p in feet) or len(WT.query(bar, predicate='intersects')) or any(q.intersects(bar) for q in stood): continue
            if len(RT.query(bar, predicate='intersects')) if foot < 4.6 else any(road[q].intersection(bar).area > .5 for q in RT.query(bar)): continue
            if low and len(T.query(bar, predicate='intersects')) or len(TT.query(bar.buffer(1.2), predicate='contains')): continue
            best = X, Z; break
        if not best: n['no room'] += 1; print('no room', x, z, k); continue
        X, Z = best; stood.append(LineString([(X - ux * w / 2, Z - uz * w / 2), (X + ux * w / 2, Z + uz * w / 2)]).buffer(1.2)); near = sorted((math.dist((p['x'], p['z']), (x, z)) + 45 * used[p['n']], p['n']) for p in P); near = [q for d, q in near if d < REACH]
        names = say or near[:4 if k[1:] == 'C' and h > 2.2 else 3 if k[1:] == 'C' else 1] or ['For Lease']
        if k == 'B': names = say or []      # what billboards say is up to the game
        for q in names: used[q] += 1
        out.append([round(X, 2), round(Z, 2), round(turn, 3), w, h, foot, k, col, *names]); n['signs'] += 1; n['moved over 4 m'] += math.dist(best, (x, z)) > 4
        for o in posts(k, w):
            A, B = X + ux * o, Z + uz * o; f = f'{OUT}/c/{math.floor(A / CH)}_{math.floor(B / CH)}.json'
            if f in C: C[f].setdefault('p', []).append(['signfoot', round(A, 2), round(B, 2), round(turn, 2)])
    for X, Z, turn, *_, name in out:   # the plum stegosaurus stands at the foot of its sign, on the side of the crossing
        if name != 'Saurus Gas': continue
        back = turn if math.cos(turn - math.pi) > 0 else turn + math.pi; A, B = X + math.sin(back) * 1.3, Z + math.cos(back) * 1.3; f = f'{OUT}/c/{math.floor(A / CH)}_{math.floor(B / CH)}.json'; C[f].setdefault('p', []).append(['saurus', round(A, 2), round(B, 2), 1.17]); n['dinosaurs'] += 1
    open(OUT + '/shopsigns.json', 'w', encoding='utf8').write(json.dumps({'at': sorted(out)}, separators=(',', ':'), ensure_ascii=False))
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
