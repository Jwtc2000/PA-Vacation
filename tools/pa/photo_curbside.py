"""Moves the hydrants of a part of Port Angeles to where street photos show them, adds those that were missing, and stands the green transformer boxes of the photos (tools/regions/pa-curbside-<area>.json).
signs.json follows along, because it lists the hydrants that came from photos.
Run from the repository root before make_trailers.py, make_carts.py, make_mail.py and make_yard.py; safe to repeat.   python tools/pa/photo_curbside.py south"""
import collections, glob, json, math, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from make_carts import KINDS as CARTS
from make_mail import KINDS as MAIL
from make_trailers import SIZE as BIG, shape

OUT, CH, FOOT = 'public/data-pa/c', 128, ('foo', 'pat', 'ste', 'ped', 'cyc'); n = collections.Counter(); pairs = lambda p: list(zip(p[::2], p[1::2]))


def main(area):
    D = json.load(open(f'tools/regions/pa-curbside-{area}.json', encoding='utf8')); C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/*.json'))}; V = list(C.values()); LATER = {*CARTS, *MAIL}
    file = lambda x, z: f'{OUT}/{math.floor(x / CH)}_{math.floor(z / CH)}.json'; G = 'public/data-pa/signs.json'; signs = json.load(open(G, encoding='utf8'))
    for kind, seen, far, room in (('hydrant', D['hydrant'], 11, .25), ('padbox3', [q[1:] for q in D['box']], 8, .9)):
        had = [(p, c) for c in V for p in c.get('p', []) if p[0] == kind or kind[:6] == p[0][:6] == 'padbox']; pick = sorted((math.dist(q, p[1:3]), i, j) for i, q in enumerate(seen) for j, (p, _) in enumerate(had) if math.dist(q, p[1:3]) < far); of, used = {}, set()
        for _, i, j in pick:
            if i not in of and j not in used: of[i] = j; used.add(j)
        ways = [(LineString(pairs(r['p'])), r['w'] / 2) for c in V for r in c.get('r', []) if r['c'] not in FOOT and len(r['p']) > 3]; S = STRtree([l for l, _ in ways])
        for i, (x, z) in enumerate(seen):
            me = had[of[i]][0] if i in of else None
            if me and math.dist(me[1:3], (x, z)) < .4: n[kind + ' right already'] += 1; continue
            if me and kind != 'hydrant': n[kind + ' there already'] += 1; continue
            p = Point(x, z); near = [ways[j] for j in S.query(p.buffer(20))]
            no = [l.buffer(w + .45 + room) for l, w in near] + [Polygon(pairs(b['p'])).buffer(room + .1) for c in V for b in c.get('b', []) if len(b['p']) > 5 and math.dist(b['p'][:2], (x, z)) < 60] + [LineString(pairs(w['p'])).buffer(room + .1) for c in V for w in c.get('w', []) if len(w['p']) > 3 and any(math.dist(w['p'][a:a + 2], (x, z)) < 40 for a in range(0, len(w['p']), 2))]
            no += [shape(*q[:4], .3 + room) if q[0] in BIG else Point(q[1], q[2]).buffer(.72 + room / 2) for c in V for q in c.get('p', []) if q is not me and q[0] not in LATER and math.dist(q[1:3], (x, z)) < 9] + [Point(t[a], t[a + 1]).buffer(.4 + room) for c in V for t in [c.get('t', [])] for a in range(0, len(t), 5) if math.dist(t[a:a + 2], (x, z)) < 5] + [Point(v[0], v[1]).buffer(4.1) for c in V for v in c.get('v', []) if math.dist(v[:2], (x, z)) < 9]
            s = next((q for d in (0, .3, .6, .9, 1.2, 1.6, 2, 2.5) for a in range(1 if not d else 16) for q in [Point(x + d * math.cos(a * .3927), z + d * math.sin(a * .3927))] if not any(o.contains(q) for o in no)), None)
            if s is None: n['no room for a ' + kind] += 1; continue
            l = min(near, key=lambda q: q[0].distance(s) - q[1])[0] if near else None; o = l.interpolate(l.project(s)) if l else p; new = [kind, round(s.x, 2), round(s.y, 2), round(math.atan2(o.x - s.x, o.y - s.y), 2)]
            if me and math.dist(me[1:3], new[1:3]) < .02: n[kind + ' right already'] += 1; continue
            if me: had[of[i]][1]['p'].remove(me); n[kind + ' moved'] += 1
            else: n[kind + ' added'] += 1
            C[file(s.x, s.y)].setdefault('p', []).append(new)
            if kind == 'hydrant': signs['put'] = [q for q in signs['put'] if not me or q[:3] != me[:3]] + [new[:3]]
    json.dump(signs, open(G, 'w', encoding='utf8'), separators=(',', ':'))
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main(*sys.argv[1:])
