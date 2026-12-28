"""Puts the red and yellow painted curbs of Port Angeles (tools/regions/pa-kerbs.json, read from street photos by read_kerbs.py) in the chunks as `kp`: [colour, x, z, x, z], one per
straight piece, `c` for a raised yellow curb down the middle of a street, `n` where the street has no curb at all and `f` where its paving runs on into more paving, and takes away the cars parked along a red one. src/world/gen.worker.ts paints the curb that lies along each.
`none` in the list was read from the same photos, as the share of outlines (Mapillary's own: road, curb, grass, soil) with a curb between the road and what is beside it, then looked at one by one: 28 stretches, 1.7 km.
Run from the repository root after paint_lanes.py; safe to repeat.   python tools/pa/make_kerbs.py"""
import glob, json, math
from shapely.geometry import LineString, Point

OUT, CH = 'public/data-pa', 128


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(OUT + '/c/*.json'))}; n = gone = 0
    for c in C.values(): c.pop('kp', None)
    K = json.load(open('tools/regions/pa-kerbs.json', encoding='utf8')); at = K['at']; big = [LineString(list(zip(r['p'][::2], r['p'][1::2]))) for c in C.values() for r in c.get('r', []) if r['c'] in ('pri', 'sec', 'ter') and len(r['p']) > 3]
    for ax, az, bx, bz in K['middle']:      # laid on the game's own middle line, in lengths of 2 m
        m = max(2, round(math.dist((ax, az), (bx, bz)) / 2)); q = [Point(ax + (bx - ax) * i / m, az + (bz - az) * i / m) for i in range(m + 1)]; own = lambda p: (lambda l: l.interpolate(l.project(p)))(min(big, key=lambda l: l.distance(p)))
        at.append(['c', *[round(v, 2) for p in map(own, q) for v in (p.x, p.y)]])
    for col, *p in at + [['n', *q] for q in K['none']] + [['f', *q] for q in K.get('flush', [])]:
        q = list(zip(p[::2], p[1::2]))
        for a, b in zip(q, q[1:]):
            n += 1
            for i in range(math.floor((min(a[0], b[0]) - 3) / CH), math.floor((max(a[0], b[0]) + 3) / CH) + 1):      # a chunk also gets the ones just past its edge
                for j in range(math.floor((min(a[1], b[1]) - 3) / CH), math.floor((max(a[1], b[1]) + 3) / CH) + 1):
                    c = C.get(f'{OUT}/c/{i}_{j}.json')
                    if c is not None: c.setdefault('kp', []).append([col, *a, *b])
    for c in C.values():
        def banned(v):
            for k, ax, az, bx, bz in c.get('kp', []):
                dx, dz = bx - ax, bz - az; L = math.hypot(dx, dz) or 1; t = ((v[0] - ax) * dx + (v[1] - az) * dz) / L
                if k == 'r' and -1.5 < t < L + 1.5 and abs((v[0] - ax) * dz - (v[1] - az) * dx) / L < 2.7 and abs(math.sin(v[2]) * dx + math.cos(v[2]) * dz) / L > .8: return True
        if any(banned(v) for v in c.get('v', [])): m = len(c['v']); c['v'] = [v for v in c['v'] if not banned(v)]; gone += m - len(c['v'])
    for f, c in C.items():
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s)
    print(n, 'pieces,', gone, 'cars moved on')


if __name__ == '__main__': main()
