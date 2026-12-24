"""Gives the houses of Port Angeles the roofs the 2017 lidar shows: which way each part slopes, and low garages beside two storeys (tools/regions/pa-roofs.json, from read_roofs.py).
A flat house the lidar tells nothing about, under trees or newer than 2017, gets a plain gable: nearly every house in the street photos has a pitched roof.
Run from the repository root after small_roofs.py and before make_motels.py; safe to repeat.   python tools/pa/make_roofs.py"""
import collections, glob, json, math
from shapely.geometry import Polygon

LOW = 2.45      # the lowest eave a door fits under
KEEP = {357, 322, 302, 74, 22, 107, 1310, 1001, 1369, 498, 246, 72, 402, 1318, 332, 423, 327, 433, 101}      # shops and flats with rooms inside (stores/plans.ts, trade/rooms.ts), the theater, walls with a mural, and a roof the lidar cannot have seen


def plain(b):
    p = Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(0); m = p.minimum_rotated_rectangle
    if m.geom_type != 'Polygon' or p.area < .7 * m.area or not 30 < p.area < 400: return None
    a, d, e = list(m.exterior.coords)[:3]; u, v, t = math.dist(a, d), math.dist(d, e), math.atan2(d[1] - a[1], d[0] - a[0])
    if v > u: u, v, t = v, u, math.atan2(e[1] - d[1], e[0] - d[0])
    y = min(b['e'], 3.2 if p.area < 160 else 5.6); return [[round(q, 3) for q in (m.centroid.x, m.centroid.y, u, v, t % math.pi, y + v * .2)] + [0, y]]


def nested(p, q):
    """A steeper gable p in the middle of a wider one q: eaves that reach far out, seen from above. One gable to the higher ridge is what a house has."""
    c, s = math.cos(q[4]), math.sin(q[4]); u, v = (p[0] - q[0]) * c + (p[1] - q[1]) * s, -(p[0] - q[0]) * s + (p[1] - q[1]) * c
    return p is not q and p[6] == q[6] == 0 and abs(math.sin(p[4] - q[4])) < .05 and p[3] < q[3] and abs(v) < .9 and abs(u) + p[2] / 2 < q[2] / 2 + .8 and p[2] > .55 * q[2] and abs(p[7] - q[7]) < .7


def main():
    n = collections.Counter(); D = json.load(open('tools/regions/pa-roofs.json', encoding='utf8')); R, S = [{int(k): v for k, v in D[t].items()} for t in ('roofs', 'shops')]
    for f in sorted(glob.glob('public/data-pa/c/*.json')):
        c = json.load(open(f, encoding='utf8')); seen = 0
        for b in c.get('b', []):
            w = R.get(b['i'])
            if b.get('mo') or b.get('bg') and not w: continue
            if b['s'] != 'house': w = S.get(b['i']) if b['i'] not in KEEP and not b.get('ov') and not b.get('h') else None
            if b['s'] != 'house' and not w: continue
            if not w and b['r']['t'] == 'f' and not b['r']['u']: w = plain(b)
            if not w: continue
            w = [list(q) for q in w]
            for p in list(w):
                q = next((q for q in w if nested(p, q)), None)
                if q: q[5] = max(q[5], p[5]); w.remove(p); n['nested gables made one'] += 1
            shop = b['s'] != 'house'; e = max(LOW + .2 * shop, min(q[7] for q in w))
            for q in w:
                q[7] = max(q[7], e); q[7] = e if q[7] < e + (.5 if shop else .3) else q[7]
                if q[6] != 2: q[5] = max(q[5], round(q[7] + .25, 2))
                else: q[5] = q[7]
            tp = max(q[5] for q in w); r = {'t': 'f', 'u': []} if len(w) == 1 and w[0][6] == 2 else {'t': 'g', 'r': [q[:7] if q[7] == e else q for q in w]}; seen += 1
            if shop:
                n['shops and offices'] += 1; storey = b['e'] / max(1, b['f']); b.update(e=round(e, 2), tp=round(tp, 1), f=max(1, round(e / storey)))
                if all(q[6] == 2 and q[7] == e for q in w): r = {'t': 'f', 'u': []}
                b['r'] = r; continue
            n['houses'] += 1; n['with parts of different heights'] += any(len(q) > 7 for q in r.get('r', [])); n['flat'] += r['t'] == 'f'; b.update(e=round(e, 2), tp=round(tp, 1), r=r, f=max(1, round(e / 2.75)))
        if seen: s = json.dumps(c, separators=(',', ':'), ensure_ascii=False); open(f, 'w', encoding='utf8').write(s)
    print(dict(n))


if __name__ == '__main__': main()
