"""Stands the curbside mailboxes of Port Angeles where street photos show them (tools/regions/pa-mail.json, from read_mail.py). Boxes that stand together make a row that faces
the street. Houses on streets nobody has photographed get one of a like kind three times in four, about as often as in the photos.
Run from the repository root after make_flags.py and before make_wires.py; safe to repeat.   python tools/pa/make_mail.py [south]
With a name it does that part of town alone (part.py)."""
import collections, glob, json, math, random, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from part import part
from make_trailers import SIZE as BIG, shape

OUT, CH, FOOT = 'public/data-pa/c', 128, ('foo', 'pat', 'ste', 'ped', 'cyc'); n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2]))
KINDS = ('mailblack', 'mailgrey', 'mailwhite', 'mailtint', 'mailtube', 'mailtube2', 'maillock', 'mailbank', 'booknook')
TINT = {'blue': 0x3f6ea8, 'green': 0x3f6b52, 'red': 0xa83a34, 'yellow': 0xd8a52c, 'violet': 0x8f84c4, 'pink': 0xc25a86, 'copper': 0xb8754f, 'brown': 0x6d4a35, 'teal': 0x4f9a9a}
SHARE = .75


def kind(s, c, tube):
    if s == 'book': return ['booknook']
    if s == 'bank': return ['mailbank']
    if s == 'lock': return ['maillock']
    if tube: return ['mailtube' if c == 'black' else 'mailtube2']
    return ['mailtint', f'#{TINT[c]:06x}'] if c in TINT else ['mail' + c]


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/*.json'))}; V = list(C.values()); D = json.load(open('tools/regions/pa-mail.json', encoding='utf8')); IN = part(sys.argv[1:])
    for c in V:
        if 'p' in c: c['p'] = [p for p in c['p'] if p[0] not in KINDS or not IN(p[1], p[2])]
    seen = {(r['c'], tuple(r['p'])): r for c in V for r in c.get('r', []) if len(r['p']) > 3}.values(); ways = [(LineString(pairs(r['p'])), r['w'] / 2, r['c']) for r in seen if r['c'] not in FOOT]; S = STRtree([q[0] for q in ways]); streets = [q for q in ways if q[2] != 'ser' and q[1] >= 1.9]; SS = STRtree([q[0] for q in streets])
    hard = [l.buffer(w + .25) for l, w, _ in ways] + [Polygon(pairs(b['p'])).buffer(.35) for c in V for b in c.get('b', []) if len(b['p']) > 5] + [LineString(pairs(w['p'])).buffer(.16) for c in V for w in c.get('w', []) if len(w['p']) > 3]
    hard += [Point(p[1], p[2]).buffer(.8 if p[0].startswith('padbox') else .72) for c in V for p in c.get('p', []) if p[0] not in BIG] + [shape(*p[:4], .3) for c in V for p in c.get('p', []) if p[0] in BIG] + [Point(t[i], t[i + 1]).buffer(.45) for c in V for t in [c.get('t', [])] for i in range(0, len(t), 5)] + [Point(v[0], v[1]).buffer(2.2) for c in V for v in c.get('v', []) if len(v) > 3 and v[3] in (1, 3)] + [Point(e[0], e[1]).buffer(1.2) for c in V for b in c.get('b', []) for e in b.get('en', [])]
    paved = [LineString(pairs(r['p'])).buffer(r['w'] / 2 + .1) for r in seen if r['c'] in FOOT and r['w'] > .6] + [Polygon(pairs(a['p'])).buffer(.08) for c in V for a in c.get('a', []) if a['k'] in 'CA' and len(a['p']) > 5]; H, W = STRtree(hard), STRtree(paved); done = collections.defaultdict(list)
    file = lambda x, z: f'{OUT}/{math.floor(x / CH)}_{math.floor(z / CH)}.json'

    def free(x, z, row, r=.12):
        s = Point(x, z)
        return file(x, z) in C and not len(H.query(s, predicate='within')) and not len(W.query(s, predicate='within')) and all(math.dist((x, z), q) > r + .3 or q in row for i in (-1, 0, 1) for j in (-1, 0, 1) for q in done[int(x // 4) + i, int(z // 4) + j])

    def road(x, z, tree, L):
        """The nearest street: the place on it, its direction, the way from it to the box, its half width, how far off the box is."""
        p = Point(x, z); l, w, _ = L[int(tree.nearest(p))]; s = l.project(p); a, b = l.interpolate(max(s - .5, 0)), l.interpolate(min(s + .5, l.length)); d = a.distance(b) or 1; u = ((b.x - a.x) / d, (b.y - a.y) / d); o = l.interpolate(s); g = 1 if (x - o.x) * -u[1] + (z - o.y) * u[0] >= 0 else -1; return o, u, (-u[1] * g, u[0] * g), w, o.distance(p)

    def stand(row, x, z, tree, L, reach=4.):
        o, u, v, w, off = road(x, z, tree, L)
        if off > 24: n['far from any street'] += 1; return False
        step = .34; base = max(off, w + .5); at = lambda a, b: [(o.x + u[0] * (a + (i - (len(row) - 1) / 2) * step) + v[0] * b, o.y + u[1] * (a + (i - (len(row) - 1) / 2) * step) + v[1] * b) for i in range(len(row))]
        for _, a, b in sorted((abs(a) + abs(b - off) * .8, a, b) for a in [i * .4 for i in range(-int(reach / .4), int(reach / .4) + 1)] for b in {base + j * .25 for j in range(-8, 13)} | {w + .5} if b >= w + .4):
            s = at(a, b)
            if all(free(*q, s) for q in s): break
        else: n['no room'] += len(row); return False
        for (k, *tint), (X, Z) in zip(row, s):
            yaw = math.atan2(-v[0], -v[1]) + (((X * 7.3 + Z * 3.1) % 1) - .5) * (.16 if len(row) < 3 else .04); done[int(X // 4), int(Z // 4)].append((X, Z)); C[file(X, Z)].setdefault('p', []).append([k, round(X, 2), round(Z, 2), round(yaw, 2), *tint]); n[k] += 1
        return True
    plain = [b for b in D['boxes'] if b[0] in ('box', 'lock')]
    for s, c, many, tube, x, z in sorted(D['boxes'], key=lambda b: (-b[2], b)):
        if not IN(x, z): continue
        R = random.Random(f'{x} {z}'); row = [kind(s, c, tube)] + [kind('box', R.choice(('black', 'black', c if c in ('grey', 'white') else 'white', 'grey')), 0) for _ in range(many - 1)]
        n['from photos'] += many * stand(row, x, z, S, ways)
    photo = {(x, r[0]) for r in D['seen'] for i in range(1, len(r), 2) for x in range(r[i], r[i + 1] + 1)}
    for b in sorted((b for c in V for b in c.get('b', []) if b.get('s') == 'house' and not b.get('bg') and len(b['p']) > 5), key=lambda b: b['i']):
        q = Polygon(pairs(b['p'])); R = random.Random(b['i'])
        if q.area < 55 or R.random() > SHARE: continue
        q = q.centroid
        if not IN(q.x, q.y): continue
        o, u, v, w, off = road(q.x, q.y, SS, streets)
        if off > 34 or any((math.floor(o.x / 16) + i, math.floor(o.y / 16) + j) in photo for i in (-1, 0, 1) for j in (-1, 0, 1)): continue
        s, c, _, tube, *_ = R.choice(plain); a = R.uniform(-5, 5); X, Z = o.x + u[0] * a + v[0] * (w + .7), o.y + u[1] * a + v[1] * (w + .7); n['made up'] += stand([kind(s, c, tube)], X, Z, SS, streets, 6)
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
