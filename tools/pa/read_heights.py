"""Finds the buildings of Port Angeles that are drawn too high or too low, and measures their roofs again (tools/regions/pa-roofs.json).
Where the 2017 lidar shows a roof more than a metre off the one in the game, the roof is fitted anew. A home or shed that was built since, or stands under trees, had a guess of 4.5 or 9 metres:
it now gets the height from Overture's building data where that has one (half of those are within 70 cm of the lidar), and one storey where nothing is known. Tagged storeys in OpenStreetMap win.
Run from the repository root after make_buildings.py and make_roofs.py, with lidar_grid.py, fetch_city.py and the raw OpenStreetMap files there; ten seconds. Then make_roofs.py and what follows it.
python tools/pa/read_heights.py"""
import collections, glob, json, math, multiprocessing as mp
import numpy as np
from shapely import contains_xy
from shapely.geometry import Polygon
from shapely.strtree import STRtree
import read_outlines as ro
from read_buildings import MADE, STAY, window
from read_outlines import C, X0, Z0, poly
from read_roofs import solve

OFF = 1.


def height(b, x, z):
    """The roof the game draws over spots x, z, above the ground at the building."""
    t = np.full(len(x), float(b['e']))
    for cx, cz, w, l, a, top, hip, *o in b['r'].get('r', []):
        e = max(b['e'], o[0] if o else 0); c, s = math.cos(a), math.sin(a); u, v = (x - cx) * c + (z - cz) * s, -(x - cx) * s + (z - cz) * c; k = 0 * u if hip == 2 else 1 - abs(v) / (l / 2)
        if hip == 1: k = np.minimum(k, (w / 2 - abs(u)) / max(min(l, w) / 2, .1))
        t = np.where((abs(u) <= w / 2 + .3) & (abs(v) <= l / 2 + .3), np.maximum(t, e + (top - e) * k.clip(0, 1)), t)
    for q in b['r'].get('u', []) or []: t = np.where(contains_xy(Polygon(list(zip(q['p'][::2], q['p'][1::2]))), x, z), q['y1'], t)
    return t


def see(b):
    """Share of the building that is roof in the lidar, share where anything stands, how far the game's roof lies above it, and the roof's middle height."""
    P = poly(b); Q = P.buffer(-.5); w = window(P, 0)
    if Q.is_empty or not w: return None
    s = np.s_[w[0]:w[2], w[1]:w[3]]; t = np.array(TOP[s]); X, Z = np.meshgrid(X0 + (np.arange(w[1], w[3]) + .5) * C, Z0 + (np.arange(w[0], w[2]) + .5) * C); m = contains_xy(Q, X, Z); h = t - b['g']; on = m & ~np.isnan(t) & np.array(ro.R[s]) & (h > 1.7)
    if m.sum() < 20: return None
    up = float((m & (t - b['gm'] > 1.7)).sum() / m.sum()); k = on.sum() / m.sum()
    return (float(k), up, float(np.median(height(b, X[on], Z[on]) - h[on])), float(np.median(h[on]))) if on.sum() > 9 else (0., up, 0., 0.)


def box(P, eave, top, flat=False):
    """One roof over the whole footprint."""
    m = P.minimum_rotated_rectangle; a, d, e = list(m.exterior.coords)[:3]; u, v, t = math.dist(a, d), math.dist(d, e), math.atan2(d[1] - a[1], d[0] - a[0])
    if v > u: u, v, t = v, u, math.atan2(e[1] - d[1], e[0] - d[0])
    return [[round(q, 3) for q in (m.centroid.x, m.centroid.y, u, v, t % math.pi, eave if flat else top)] + [2 if flat else 0, round(eave, 2)]]


def main():
    global TOP
    ro.R = ro.roofs(); TOP = np.load('data/cache/grid/one.npy', mmap_mode='r'); n = collections.Counter(); D = json.load(open(MADE, encoding='utf8')); out = {}; todo = []; mot = json.load(open('tools/regions/pa-motels.json', encoding='utf8')); own = set(STAY) | {int(i) for q in ('motels', 'flats') for i in mot[q]}
    B = {b['i']: b for f in sorted(glob.glob('public/data-pa/c/*.json')) for b in json.load(open(f, encoding='utf8')).get('b', [])}
    O = [(Polygon(q['p']).buffer(0), q['height']) for q in json.load(open('data/raw-pa/overture.json', encoding='utf8'))['buildings'] if q.get('height') and len(q['p']) > 2]; T = STRtree([p for p, _ in O])
    E = json.load(open('data/raw-pa/osm_buildings.json', encoding='utf8'))['elements']; NODE = {e['id']: (e['lon'], e['lat']) for e in E if e['type'] == 'node'}; W = [e for e in E if e.get('tags', {}).get('building:levels') and e.get('nodes')]; R = json.load(open('tools/regions/pa.json', encoding='utf8'))
    from pyproj import Transformer
    tr = Transformer.from_crs(4326, 32610, always_xy=True); L, LEV = [], []
    for e in W:
        q = [tr.transform(*NODE[p]) for p in e['nodes'] if p in NODE]
        if len(q) > 3: LEV.append(float(e['tags']['building:levels'].split(';')[0])); L.append(Polygon([(x - R['origin'][0], R['origin'][1] - y) for x, y in q]).representative_point())
    LT = STRtree(L)
    for i, b in B.items():
        if i in own or b.get('mo') or b.get('h') or b.get('ov') or b['s'] in ('canopy', 'firehall', 'stone', 'concrete'): continue
        P = poly(b); s = see(b)
        if not s: continue
        on, up, off, mid = s; small = b['s'] == 'shed'
        if on > .5 and abs(off) > OFF: todo.append((i, P, mid)); continue
        if b['s'] not in ('house', 'shed') or on > .3 or up > .35: continue
        tag = LT.query(P, predicate='contains')
        k = max(T.query(P), key=lambda k: O[k][0].intersection(P).area, default=None); h = O[k][1] if k is not None and O[k][0].intersection(P).area > .5 * P.area else None
        if small:
            if b['e'] <= (3.2 if P.area < 60 else 4) or h and h > 5: continue
            e = 2.5 if P.area < 60 else 3; v = min(P.minimum_rotated_rectangle.length / 4, 7); out[i] = box(P, e, e + v * .2); n['sheds nothing is known of'] += 1; continue
        old = {8.: 2, 11.5: 3, 15.: 4}.get(b['e'])      # tools/p_buildings.py makes 3.5 m a storey and one more of a tag
        f = max(1, round(LEV[tag[0]])) if len(tag) else old if old else 1 if not h or h < 6 else 2 if h < 7.8 else 3; e = 2.7 * f + .3
        if b['f'] == f and abs(b['e'] - e) < .8: continue
        m = P.minimum_rotated_rectangle; q = list(m.exterior.coords); v = min(math.dist(q[0], q[1]), math.dist(q[1], q[2])); out[i] = box(P, e, e + min(v * .2, 2.4)); n[f'homes by their tag, now {f}' if len(tag) else f'homes by their known height, now {f}' if h else 'homes nothing is known of, now 1'] += 1
    jobs = []
    for i, P, mid in todo:
        w = window(P, 1); t = np.array(TOP[w[0]:w[2], w[1]:w[3]]); a, d = np.nonzero(~np.isnan(t)); jobs.append((B[i], np.stack([0 * a, X0 + (w[1] + d + .5) * C, Z0 + (w[0] + a + .5) * C, t[a, d], 0 * a + 1], 1), (0, 0)))
    with mp.Pool(4) as p: S = {i: r for i, r, _, *e in p.map(solve, jobs, chunksize=8) if r and e[0] <= .6}
    for i, P, mid in todo:
        gable = B[i]['s'] in ('house', 'shed') and mid > 2.6; v = min(P.minimum_rotated_rectangle.length / 4, 8); rise = v * .2; r = S.get(i)
        if r and B[i]['s'] == 'shed' and any(q[6] == 2 for q in r): r = None
        out[i] = r or (box(P, max(2.3, mid - rise / 2), mid + rise / 2) if gable else box(P, mid, mid, True)); n['fitted anew' if r else 'one plain roof at the measured height'] += 1
    for k in ('roofs', 'shops'): D[k].update({str(i): v for i, v in out.items() if (B[i]['s'] == 'house') == (k == 'roofs')})
    open(MADE, 'w').write('{"about":' + json.dumps(D['about']) + ',\n' + ',\n'.join(f'"{k}":{{\n' + ',\n'.join(f'"{i}":' + json.dumps(v, separators=(',', ':')) for i, v in sorted(D[k].items(), key=lambda q: int(q[0]))) + '}' for k in ('roofs', 'shops')) + '}\n')
    print(dict(n)); print([(i, B[i]['s'], B[i]['e'], v[0][7], v[0][5]) for i, v in out.items()][:30])


if __name__ == '__main__': main()
