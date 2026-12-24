"""Turns the buildings of tools/regions/pa-greenhouses.json into greenhouses: a pitched roof along the longest wall and `gh`, which src/regions/pa/greenhouse.ts draws as clear sheets on a white frame.
Run from the repository root after make_walls.py and before make_wires.py; safe to repeat.   python tools/pa/make_greenhouses.py"""
import glob, json, math


def main():
    H = json.load(open('tools/regions/pa-greenhouses.json', encoding='utf8'))['at']; n = 0
    for f in sorted(glob.glob('public/data-pa/c/*.json')):
        c = json.load(open(f, encoding='utf8')); seen = 0
        for b in c.get('b', []):
            if str(b['i']) not in H: continue
            e, top = H[str(b['i'])]; p = list(zip(b['p'][::2], b['p'][1::2])); assert len(p) == 4, f"{b['i']} is not a rectangle"
            a, d = max(zip(p, p[1:] + p[:1]), key=lambda s: math.dist(*s)); r = math.atan2(d[1] - a[1], d[0] - a[0]) % math.pi; L = math.dist(a, d); W = abs(sum(u[0] * v[1] - v[0] * u[1] for u, v in zip(p, p[1:] + p[:1]))) / 2 / L
            for k in ('mt', 'bk', 'ro', 'dm', 'po', 'sd', 'jr', 'dk'): b.pop(k, None)
            b.update(gh=1, s='shed', f=1, e=e, tp=top, c='#b9c1bd', rc='#c6ccc9', r={'t': 'g', 'r': [[round(sum(q[0] for q in p) / 4, 3), round(sum(q[1] for q in p) / 4, 3), round(L, 3), round(W, 3), round(r, 3), top, 0]]}); seen += 1
        if seen: open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); n += seen
    print(n, 'greenhouses')


if __name__ == '__main__': main()
