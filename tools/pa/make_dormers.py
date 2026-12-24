"""Puts dormers and low cross gables on the houses the 2017 lidar shows them on (tools/regions/pa-dormers.json, from read_dormers.py). A dormer goes with its wing of the roof: where
make_roofs.py has since given the house another roof, it is left out. Run from the repository root after make_roofs.py; safe to repeat.   python tools/pa/make_dormers.py"""
import collections, glob, json, math
from shapely.geometry import Polygon


def block(cx, cz, a, u0, u1, v0, v1):
    c, s = math.cos(a), math.sin(a); return Polygon([(cx + u * c - v * s, cz + u * s + v * c) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))])


def main():
    D = {int(k): v for k, v in json.load(open('tools/regions/pa-dormers.json', encoding='utf8'))['dormers'].items()}; n = collections.Counter()
    for f in sorted(glob.glob('public/data-pa/c/*.json')):
        s = open(f, encoding='utf8').read(); c = json.loads(s)
        for b in c.get('b', []):
            b.pop('dm', None); out = []; there = []
            for x, z, a, *q in D.get(b['i'], []) if b['r']['t'] == 'g' else []:
                i = next((i for i, w in enumerate(b['r']['r']) if math.dist(w[:2], (x, z)) < .05 and abs(w[4] - a) < .002 and w[6] != 2), None)
                if i is None: n['left out'] += 1; continue
                side, u, w, d = q[:4]; me = block(x, z, a, u - w / 2, u + w / 2, *sorted((side * d * .5, side * d))); rest = [block(*r[:2], r[4], -r[2] / 2, r[2] / 2, -r[3] / 2, r[3] / 2) for k, r in enumerate(b['r']['r']) if k != i]
                if any(me.intersection(r).area > .2 * me.area for r in rest + there): n['part of another wing'] += 1      # the roof has that gable already
                else: there.append(me); out.append([i] + q); n['lean-to dormers' if q[4] else 'gables'] += 1
            if out: b['dm'] = out; n['houses'] += 1
        t = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if t != s: open(f, 'w', encoding='utf8').write(t)
    print(dict(n))


if __name__ == '__main__': main()
