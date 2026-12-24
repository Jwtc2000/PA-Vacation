"""Clears the map for The Wharf's parking deck, which src/regions/pa/wharf.ts builds from src/regions/pa/wharf.json: takes off the two loose ramps, the footbridge that hung at roof height,
the paths and steps that belong upstairs but were drawn on the ground, and two "trees" that were really the edge of the deck in the lidar. The lanes across the lot lose their street kerbs, which lay across the foot of the ramp down.
It also gives the building its real outline and roofs beside the entrance tower.
Run from the repository root after clear_trees.py and before make_drives.py, then tools/skate/make_rails.py pa; safe to repeat.   python tools/pa/make_wharf.py"""
import collections, json, math
W = json.load(open('src/regions/pa/wharf.json', encoding='utf8')); (X, Z), (AX, AZ) = W['at'], W['along']
MEET, LANE, SPLIT = [47.4, -226.42], [31.35, -237.97], -212.0
HALL, YARD = 224, [round(v, 2) for s, o in ((37.8, 1.5), (55.5, 1.5), (55.5, -7.9), (37.8, -7.9)) for v in (X + AX * s - AZ * o, Z + AZ * s + AX * o)]


def local(x, z): return (x - X) * AX + (z - Z) * AZ, -(x - X) * AZ + (z - Z) * AX


def under(x, z, more=1.5):
    """On the deck, or within `more` metres of it."""
    s, o = local(x, z); return -more < s < W['outline'][3][0] + more and W['outline'][0][1] - more < o < W['outline'][1][1] + more


def near(x, z, p, r=1.5): return any(math.hypot(x - q[0], z - q[1]) < r for q in p)


def main():
    n = collections.Counter(); ramps = [(47.4, -226.4)] + [q[:2] for r in W['ramps'].values() for q in r['p']]; walk = W['walk']; steps = [(64.12, -279.92), (64.56, -273.85)]
    for f in ('0_-3', '0_-2'):
        f = f'public/data-pa/c/{f}.json'; was = open(f, encoding='utf8').read(); c = json.loads(was)
        def keep(k, test):
            old = c.get(k, []); new = [q for q in old if not test(q)]; n[k] += len(old) - len(new)
            if k in c: c[k] = new
            if k in c and not new: del c[k]
        ends = lambda p, d: [(p[0], p[1 if d == 2 else 2]), (p[-d], p[-1])]
        keep('d', lambda d: all(under(x, z, 6) or near(x, z, ramps, 3) or near(x, z, walk, 3) for x, z in ends(d['p'], 3)))
        keep('s', lambda s: near(*s['p'][:2], steps))
        keep('r', lambda r: r['c'] in ('foo', 'ste') and (near(*r['p'][:2], steps) or all(under(x, z, 1) for x, z in ends(r['p'], 2))) and max(r['p'][::2]) < 75)
        t = c.get('t', []); left = [v for i in range(0, len(t), 5) if not under(t[i], t[i + 1]) for v in t[i:i + 5]]; n['t'] += (len(t) - len(left)) // 5
        if t: c['t'] = left
        for r in list(c.get('r', [])):      # `sv`: a lane in a parking lot, without kerbs
            p = r['p']
            if r['c'] != 'ser' or r.get('sv') or p[-2:] != MEET: continue
            if p[:2] != LANE:      # the way in from the street keeps its kerbs as far as the lot
                i = next(i for i in range(2, len(p), 2) if p[i + 1] < SPLIT); t = (SPLIT - p[i - 1]) / (p[i + 1] - p[i - 1]); q = [round(p[i - 2] + (p[i] - p[i - 2]) * t, 2), SPLIT]
                c['r'].append({**r, 'p': q + p[i:], 'sv': 'par'}); r['p'] = p[:i] + q
            else: r['sv'] = 'par'
            n['lanes'] += 1
        for b in c.get('b', []):      # the building steps back beside the entrance tower, and has a second, lower gable along the deck
            if b['i'] != HALL: continue
            at = lambda s, o: [round(X + AX * s - AZ * o, 2), round(Z + AZ * s + AX * o, 2)]; a = b['r']['r'][0][4]; was_b = json.dumps(b)
            b['p'][12:16] = at(37.8, -1.45) + at(37.8, -7.9); (mx, mz), (fx, fz) = at(30.35, -18), at(18.75, -5.4)
            b['r']['r'] = [[mx, mz, 76.0, 16.8, a, 16.9, 0, 13.2], [fx, fz, 38.1, 8.4, a, 14.65, 0, 12.75]]
            b['bk'] = [i for i in b['bk'] if i != 6]      # the short wall beside the tower door is no back wall: no meter and pipe there
            for e in b['en']:
                if local(e[0], e[1])[0] > 38: e[:2] = at(47, -7.9)
            n['building'] += was_b != json.dumps(b)
            if not any(q.get('p') == YARD for q in c['a']): c['a'].append({'k': 'P', 'p': YARD})
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != was: open(f, 'w', encoding='utf8').write(s)
    print('taken off:', dict(n))


if __name__ == '__main__': main()
