"""Second pass over a region's buildings, against the lidar and Overture Maps: which roof shape really fits, what each building is, and
which outlines are missing. Run from the region's raw folder after process.py and fetch_overture.py; safe to repeat.
    REGION=pa python ../../tools/refine_buildings.py [--measure]      (--measure only prints how well the roofs fit)

Roofs: every outline is tried as flat, stepped, gabled and hipped (ridge either way), each fitted to the lidar's roof points, and the
one that misses them least is kept; the simpler shape wins a near tie. Types: businesses standing in a building, address points and
mapped tags replace the guess from size alone. Shop names from Overture only pick a made-up one (brands.py) and are never written out."""
import collections, glob, itertools, json, math, multiprocessing as mp, os, sys, zlib
import numpy as np
from scipy import ndimage as ndi
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
import geo
from geo import CH, H, PLAY, REGION, W, domang, ground, gx0, gz0, hsh, mask, rects, rp, tiers
from brands import brand

OUT = '../../' + REGION['out']; dsm = geo.dsm


def smooth(z):
    """Cells whose 3 x 3 m neighbourhood is a plane to within a few decimetres. The 2017 survey labels no roofs or trees, but leaves are rough and roofs are not."""
    m = lambda a: ndi.uniform_filter(a, 3, mode='nearest'); i = np.arange(3) - 1.; k = lambda v: ndi.correlate(z, v / 9, mode='nearest')
    gx, gz = k(np.tile(i, (3, 1))), k(np.tile(i[:, None], (1, 3))); return m(z * z) - m(z) ** 2 - (gx * gx + gz * gz) / (2 / 3) < .3 ** 2


z0 = dsm.astype(np.float64); ROOF = smooth(z0); del z0
HOUSE = ['#8fa0a6', '#c9c3b2', '#6d7f72', '#b9a488', '#7a5f52', '#dcd8cc', '#556573', '#a77b5d', '#8a8f7d', '#e3dccb', '#4d5a55', '#b0b7b5', '#7d8ea3', '#c2b280']
SHOP = ['#d9d6cf', '#c9bda4', '#b5a78e', '#8d4f3c', '#a5624a', '#cfc7b8', '#7c8b93', '#e4e0d4', '#94604b', '#8c8377', '#b8b4aa', '#6e7c74']
NAMED = {'tan': '#cbb491', 'white': '#e8e5dc', 'green': '#64806a', 'brown': '#7b5b45', 'grey': '#9b9b97', 'gray': '#9b9b97', 'black': '#3b3b3b', 'teal': '#4b8584', 'red': '#9c4437', 'blue': '#5f7f9f', 'yellow': '#d9c27a', 'beige': '#d6c8ab', 'silver': '#b9bdbf'}
STOREY = {'house': 2.9, 'panel': 3.2, 'brick': 3.1, 'stone': 4.2}
# OpenStreetMap is drawn on WGS84 and the lidar is NAD83(2011): in Port Angeles the same corner lies .9 m further east and .45 m further
# south in the lidar. Roofs are read there and written back in the map's own frame
DX, DZ = REGION.get('lidar_shift', (0, 0))
NEW = 1_000_000   # ids of outlines this script adds start here, clear of process.py's


def paint(c):
    """A mapped colour as a house paint: names by table, and pure web colours (#008000) greyed down to something a wall wears."""
    c = (c or '').lower()
    if c in NAMED: return NAMED[c]
    if len(c) != 7 or c[0] != '#': return None
    v = [int(c[i:i + 2], 16) for i in (1, 3, 5)]; m = sum(v) / 3; k = min(1, 80 / max(max(v) - min(v), 1)); return '#%02x%02x%02x' % tuple(int(min(max(max(m, 70) + (q - m) * k, 30), 235)) for q in v)


def poly(b): return Polygon(list(zip(b['p'][::2], b['p'][1::2])), [list(zip(h[::2], h[1::2])) for h in b.get('h', [])]).buffer(0)


def cells(P, g):
    """Lidar over a footprint: cell centres, heights above its ground, the share of it that is roof, and how steep it is."""
    r = mask(affinity.translate(P, DX, DZ), -.9)
    if r is None or r[0].sum() < 8: return None
    m, s = r; ok = m & ROOF[s] & (dsm[s] - g > 1.8); cov = ok.sum() / m.sum()
    if cov < .3 or ok.sum() < 8: return dict(cov=cov)
    h = dsm[s] - g; zs, xs = np.nonzero(ok); med = ndi.median_filter(h, 3); gy, gx = np.gradient(med); st = np.hypot(gx, gy); inn = ndi.binary_erosion(ok)
    return dict(cov=cov, x=xs + s[1].start + gx0 + .5 - DX, z=zs + s[0].start + gz0 + .5 - DZ, h=h[ok], steep=float(np.median(st[inn])) if inn.sum() > 5 else 0.)


def surface(b, x, z):
    """Height of the roof the game draws (src/world/gen.worker.ts) at these points."""
    y = np.full(len(x), float(b['e'])); r = b['r']
    if r['t'] == 'g':
        for cx, cz, w, l, a, rh, hip in r['r']:
            c, s = math.cos(a), math.sin(a); u, v = (x - cx) * c + (z - cz) * s, -(x - cx) * s + (z - cz) * c; ins = (np.abs(u) <= w / 2 + .3) & (np.abs(v) <= l / 2 + .3)
            k = 1 - np.abs(v) / (l / 2)
            if hip: k = np.minimum(k, (w / 2 - np.abs(u)) / max(w / 2 - max(w / 2 - l / 2, .05), .1))
            y = np.where(ins, np.maximum(y, b['e'] + (rh - b['e']) * k.clip(0, 1)), y)
    elif r['t'] == 'f':
        for q in r['u']:
            P = Polygon(list(zip(q['p'][::2], q['p'][1::2]))).buffer(0); m = mask(P)
            if m is None: continue
            i, j = (z - gz0).astype(int) - m[1][0].start, (x - gx0).astype(int) - m[1][1].start; o = (i >= 0) & (j >= 0) & (i < m[0].shape[0]) & (j < m[0].shape[1])
            o[o] = m[0][i[o], j[o]]; y = np.where(o, np.maximum(y, q['y1']), y)
    return y


miss = lambda b, c: float(np.minimum(np.abs(surface(b, c['x'], c['z']) - c['h']), 4).mean())


def steps(P, g, e):
    u = tiers(affinity.translate(P, DX, DZ), g, domang(P), e)
    for q in u:
        for r in [q['p'], *q.get('h', [])]: r[::2] = [round(v - DX, 2) for v in r[::2]]; r[1::2] = [round(v - DZ, 2) for v in r[1::2]]
    return u


def flat(P, g, c):
    h = c['h']; hi, ed = np.histogram(h, bins=np.arange(0, max(h.max(), 3) + 1, .5)); hi = ndi.gaussian_filter1d(hi.astype(float), 1)
    e = float(np.median(h))
    if P.area > 200:
        k = next((i for i in range(len(hi)) if ed[i] >= 2 and hi[i] > .08 * len(h) and hi[i] >= hi[i - 1:i + 2].max()), None)
        if k is not None: q = h[np.abs(h - ed[k] - .25) < 1]; e = float(np.median(q)) if len(q) else e
    e = max(e, 2.3); return dict(e=e, r={'t': 'f', 'u': steps(P, g, e) if P.area > 120 else []})


def pitched(P, c):
    """The best of several ways to split the footprint into roof wings."""
    m = P.minimum_rotated_rectangle; q = [gable(P, c, k) for k in (1, 2, 5)]
    if m.geom_type == 'Polygon' and P.area > .72 * m.area:
        a, b_, d = list(m.exterior.coords)[:3]; q.append(gable(P, c, 1, [[m.centroid.x, m.centroid.y, math.dist(a, b_), math.dist(b_, d)]], math.atan2(b_[1] - a[1], b_[0] - a[0])))
    q = [g for g in q if g]; return min(q, key=lambda g: miss(g, c) + .015 * len(g['r']['r'])) if q else None


def gable(P, c, wings, rs=None, a0=None):
    """Best gables and hips over the footprint's rectangles: eave and ridge heights by least squares."""
    if rs is None: a0 = domang(P); rs, _ = rects(P, a0, wings)
    if not rs: return None
    x, z, h = c['x'], c['z'], c['h']; own = np.full(len(x), -1); best = []
    loc = lambda q: ((x - q[0]) * math.cos(q[4]) + (z - q[1]) * math.sin(q[4]), -(x - q[0]) * math.sin(q[4]) + (z - q[1]) * math.cos(q[4]))
    for k, (cx, cz, w, l) in enumerate(rs):
        opts = []
        for q, hip in itertools.product([(cx, cz, w, l, a0), (cx, cz, l, w, a0 + math.pi / 2)], (0, 1)):
            if hip and q[2] < q[3]: continue
            u, v = loc(q); i = (np.abs(u) <= q[2] / 2) & (np.abs(v) <= q[3] / 2) & (own < 0)
            if i.sum() < 6: continue
            s = 1 - np.abs(v[i]) / (q[3] / 2)
            if hip: s = np.minimum(s, (q[2] / 2 - np.abs(u[i])) / (q[3] / 2))
            s = s.clip(0, 1); A = np.stack([1 - s, s], 1); t = h[i]; o = np.ones(len(t), bool)
            for _ in range(3): sol = np.linalg.lstsq(A[o], t[o], rcond=None)[0]; d = np.abs(A @ sol - t); o = d <= max(3 * np.median(d), .3)
            opts.append((float(np.minimum(d, 3).mean()) + .03 * (q[2] < q[3]), q, hip, i, s))
        if opts: o = min(opts, key=lambda o: o[0]); own[o[3]] = len(best); best.append(o)
    if not best: return None
    n = len(best); A = np.zeros((len(x), n + 1))
    for k, o in enumerate(best): A[o[3], 0] = 1 - o[4]; A[o[3], k + 1] = o[4]
    i = own >= 0; o = i.copy()
    for _ in range(3): sol = np.linalg.lstsq(A[o], h[o], rcond=None)[0]; d = np.abs(A @ sol - h); o = i & (d <= max(3 * np.median(d[i]), .3))
    e = max(float(sol[0]), 2.2); r = []
    for k, (_, q, hip, _i, _s) in enumerate(best): rise = min(max(float(sol[k + 1]) - e, .06 * q[3]), .65 * q[3]); r.append([round(v, 3) for v in (*q[:4], q[4], e + rise)] + [hip])
    return dict(e=e, r={'t': 'g', 'r': r})


def finish(b):
    b['e'] = round(b['e'], 2); r = b['r']; b['tp'] = round(max([b['e']] + [u['y1'] for u in r.get('u', [])] + [q[5] for q in r.get('r', [])]), 1)


def fit(b):
    """The roof that fits the lidar best, as (error before, error after, new roof or None when the old one stays)."""
    P = poly(b); c = cells(P, b['g'])
    if c is None or 'h' not in c or np.median(c['h']) < 1.8: return None if c is None else ('bare', round(c['cov'], 2))
    old = miss(b, c); F = flat(P, b['g'], c); f = miss(F, c); G = pitched(P, c) if P.area < 4200 else None; g = miss(G, c) if G else 9
    pick, m = (G, g) if G and (g < f - .1 or (g < f + .12 and c['steep'] > .16)) else (F, f)
    if m > old - .02 and (b['r']['t'] == pick['r']['t'] or old < m - .1): return old, old, None
    return old, m, dict(e=pick['e'], r=pick['r'])


FOOD = {'restaurant': 'food', 'casual_eatery': 'food', 'fast_food_restaurant': 'food', 'coffee_shop': 'cafe', 'cafe': 'cafe', 'smoothie_juice_bar': 'cafe', 'bar': 'bar', 'brewery': 'bar', 'lounge': 'bar', 'winery': 'bar', 'distillery': 'bar'}
KIND = dict(FOOD, bank_or_credit_union='bank', convenience_store='grocery', food_and_beverage_store='grocery', gas_station='grocery', market='grocery', pharmacy_and_drug_store='grocery', department_store='clothes', discount_store='grocery',
            fashion_and_apparel_store='clothes', second_hand_store='clothes', sporting_goods_store='clothes', personal_or_beauty_service='beauty', personal_care_and_beauty_store='beauty', books_music_and_video_store='books', flowers_and_gifts_store='books',
            arts_crafts_and_hobby_store='books', art_gallery='books', toys_and_games_store='books', office_supply_store='books', auto_dealer='wheels', vehicle_parts_store='wheels', automotive_service='wheels', vehicle_service='wheels', electronics_store='tech',
            gym='gym', fitness_studio='gym', sport_or_fitness_facility='gym', hardware_home_and_garden_store='service', specialty_store='service', animal_and_pet_store='service', dental_clinic='service', vision_or_eye_care_clinic='service', laundry_service='service', printing_service='service')
TOWN = {'Garage': 'shed', 'Storage': 'shed', 'Residence': 'house', 'Mobile': 'house', '2plex': 'house', '3plex': 'panel', '4plex': 'panel', 'Mplex': 'panel', 'Condo': 'panel', 'Commercial': 'store', 'Church': 'stone'}
BUSINESS = {'food_and_drink', 'shopping', 'services_and_business', 'lifestyle_services', 'health_care', 'travel_and_transportation', 'arts_and_entertainment', 'lodging'}
AT_HOME = {'home_service', 'building_or_construction_service', 'design_service', 'private_lodging', 'bed_and_breakfast', 'family_service', 'event_or_party_service', 'rental_service', 'farm', 'technical_service', 'media_service', 'b2b_service'}


def main():
    files = sorted(glob.glob(OUT + '/c/*.json')); C = {f: json.load(open(f, encoding='utf8')) for f in files}
    for c in C.values():
        if 'b' in c: c['b'] = [b for b in c['b'] if not NEW <= b['i'] < 2 * NEW]
    B = [b for c in C.values() for b in c.get('b', [])]; V = json.load(open('overture.json', encoding='utf8')); n = collections.Counter()
    with mp.Pool() as p: R = p.map(fit, B, chunksize=60)
    q = [r for r in R if r and r[0] != 'bare']; o, w = np.array([r[0] for r in q]), np.array([r[1] for r in q])
    print('roofs measured %d of %d | mean miss %.2f m -> %.2f m | over 1 m off %d -> %d | flat/pitched before %s' % (len(q), len(B), o.mean(), w.mean(), (o > 1).sum(), (w > 1).sum(), dict(collections.Counter(b['r']['t'] for b in B))))
    if '--measure' in sys.argv: return
    for b, r in zip(B, R):
        if r and r[0] != 'bare' and r[2] and not (b['i'] >= 3 * NEW and b['s'] == 'shed' and r[2]['e'] > 4.5):   # a branch over a shed is not its roof
            if abs(r[2]['e'] - b['e']) > 1.2: b['f'] = max(1, round((r[2]['e'] - .4) / STOREY.get(b['s'], 3.9)))
            n['roof ' + b['r']['t'] + '>' + r[2]['r']['t']] += 1; b.update(r[2]); finish(b)
    PP = [poly(b) for b in B]; T = STRtree(PP); bare = [bool(r and r[0] == 'bare') for r in R]

    # ---- Overture's outlines: tags and newer heights for ours, and the ones we lack
    tag = {}; lack = []
    for v in V['buildings']:
        Q = Polygon(v['p']).buffer(0)
        if Q.is_empty or Q.geom_type != 'Polygon': continue
        k = max(T.query(Q), key=lambda k: PP[k].intersection(Q).area, default=None); a = PP[k].intersection(Q).area if k is not None else 0
        if a > .5 * min(Q.area, PP[k].area if k is not None else 1): tag[int(k)] = v if int(k) not in tag or 'class' in v else tag[int(k)]
        elif a < .1 * Q.area and Q.area > 25 and v['src'] != 'OpenStreetMap' and PLAY.contains(Q): lack.append((Q, v))
    for k, v in tag.items():
        b = B[k]; ht = v.get('height')
        if bare[k] and ht and 2.4 < ht < 30 and abs(ht - b['tp']) > 1 and b['r']['t'] == 'f' and not b['r']['u']: b['e'] = ht; finish(b); b['f'] = v.get('num_floors') or max(1, round((ht - .4) / STOREY.get(b['s'], 3.9))); n['height, newer than lidar'] += 1
        elif v.get('num_floors'): b['f'] = v['num_floors']
    nav = [e for e in json.load(open(OUT + '/nav.json', encoding='utf8'))['car']['e']]; lines = [LineString(list(zip(e['p'][::2], e['p'][1::2]))) for e in nav]; L = STRtree(lines)
    add = {}
    for Q, v in lack:
        Q = Q.simplify(.15); c = Q.representative_point(); hits = [k for k in L.query(Q) if lines[k].intersects(Q)]
        if hits or not Q.is_valid: n['missing, but on a road'] += 1; continue
        gs = [ground(*p) for p in Q.exterior.coords]; ht = min(max(v.get('height') or 3.2, 2.4), 12); m = mask(Q); rc = np.median(geo.aer[m[1]][m[0]], 0) * .92 if m and m[0].any() else (120, 118, 115)
        # a stable id from the place, so running again on newer data keeps it
        i = NEW + zlib.crc32(('%d,%d' % (round(c.x / 4), round(c.y / 4))).encode()) % 1_000_000
        b = dict(i=i, **rp(Q), g=round(min(gs), 2), gm=round(max(gs), 2), e=ht, tp=ht, r={'t': 'f', 'u': []}, s='house' if Q.area < 260 else 'store', c=HOUSE[i % 14], rc='#%02x%02x%02x' % tuple(int(q) for q in np.clip(rc, 30, 225)), f=max(1, round((ht - .4) / 2.9)), en=[])
        r = fit(b)
        if r and r[0] == 'bare':   # not there in the 2017 lidar: a pitched roof when it is house sized
            rs, left = rects(Q, domang(Q), 3)
            if Q.area < 260 and rs and left < .35:
                a = domang(Q); e = max(ht - 1.4, 2.4); b['e'] = e; b['r'] = {'t': 'g', 'r': [[round(x, 3) for x in ((cx, cz, w, l, a) if w >= l else (cx, cz, l, w, a + math.pi / 2))] + [round(e + min(w, l) * .22, 3), 0] for cx, cz, w, l in rs]}
        elif r and r[2]: b.update(r[2])
        else: n['missing, nothing there'] += 1; continue
        finish(b); add[i] = b; n['outline added'] += 1
        w = nearest_wall(b, Q, L, lines, lambda *_: True)
        if w: b['en'] = [[*w, 1]]
    for b in add.values():
        x, z = Polygon(list(zip(b['p'][::2], b['p'][1::2]))).representative_point().coords[0]; f = OUT + '/c/%d_%d.json' % (math.floor(x / CH), math.floor(z / CH))
        if f in C: C[f].setdefault('b', []).append(b); B.append(b); PP.append(poly(b)); bare.append(True)
    T = STRtree(PP)
    if add:   # trees, street furniture and parked cars that stood where an added building goes
        Z = STRtree([poly(b).buffer(.6) for b in add.values()]); inside = lambda x, z: len(Z.query(Point(x, z), predicate='intersects')) > 0
        for c in C.values():
            t = c.get('t', []); k = [t[i:i + 5] for i in range(0, len(t), 5) if not inside(t[i], t[i + 1])]
            if len(k) * 5 != len(t): n['tree cleared'] += len(t) // 5 - len(k); c['t'] = [v for q in k for v in q]
            for key, at in (('p', 1), ('v', 0)):
                if key in c: k = [q for q in c[key] if not inside(q[at], q[at + 1])]; n['prop or car cleared'] += len(c[key]) - len(k); c[key] = k

    # ---- what each building is; the city's own record (fetch_city.py) settles homes and sheds
    town = {}
    for q in json.load(open('city.json', encoding='utf8'))['building'] if os.path.exists('city.json') else []:
        if q['t']['Status'] != 'Active' or q['t']['BldgSubtype'] not in TOWN: continue
        g = Polygon(max(q['r'], key=len)).buffer(0); k = max(T.query(g), key=lambda k: PP[k].intersection(g).area, default=None)
        if k is not None and PP[k].intersection(g).area > .5 * PP[k].area: town[int(k)] = TOWN[q['t']['BldgSubtype']]
    who = collections.defaultdict(list); addr = collections.Counter()
    for q in V['places']:
        p = Point(q['p']); k = int(T.nearest(p))
        if PP[k].distance(p) < 6: who[k].append(q)
    for a in V['addresses']:
        p = Point(a); k = int(T.nearest(p))
        if PP[k].distance(p) < 3: addr[k] += 1
    trade = [Point(q['p']) for q in V['places'] if q['g'] in BUSINESS and q['c'] not in AT_HOME]; TT = STRtree(trade)
    busy = lambda P: sum(trade[k].distance(P) < 45 for k in TT.query(P.buffer(45)))
    before = collections.Counter(b['s'] for b in B)
    for k, b in enumerate(B):
        P, t = PP[k], tag.get(k, {}); A = P.area; cl = t.get('class'); biz = [q for q in who[k] if q['g'] in BUSINESS and q['c'] not in AT_HOME]; pit = b['r']['t'] == 'g'; h = hsh(b['i']); s = b['s']
        cs = {q['c'] for q in who[k]}
        if cl in ('garage', 'shed', 'carport', 'roof'): s = 'shed'
        elif cl in ('house', 'detached'): s = 'house'
        elif s in ('stone', 'garage', 'industrial'): pass
        elif 'christian_place_of_worship' in cs and A > 180: s = 'stone'
        elif cl in ('school', 'college', 'university', 'hospital') or cs & {'elementary_school', 'middle_school', 'high_school', 'college_university', 'hospital'}: s = 'brickmod' if A > 250 else s
        elif cl in ('industrial', 'warehouse') or (cs & {'automotive_service', 'vehicle_service', 'storage_facility', 'manufacturer', 'supplier_or_distributor', 'wholesaler'} and A > 200): s = 'industrial'
        elif any(q['c'] in KIND for q in biz) and (A > 170 or not pit): s = 'store' if b['f'] <= 2 or s == 'house' else s
        elif k in town and not (town[k] == 'shed' and A > 220): s = 'house' if town[k] == 'panel' and (A <= 260 or pit) else town[k]
        elif biz and A > 170: s = s if s in ('brick', 'panel', 'store') else ('store' if h % 2 else 'brick')
        elif cl in ('retail', 'commercial'): s = 'store'
        elif cl in ('apartments', 'residential', 'dormitory', 'hotel', 'motel') or addr[k] >= 4: s = 'panel' if s == 'house' and A > 260 else s
        elif s in ('store', 'brick', 'panel') and not biz and not cl and pit and A < 700 and busy(P) < 3: s = 'house'
        elif s == 'house' and not pit and A > 90 and not addr[k] and busy(P) >= 4: s = 'store'
        elif s == 'house' and A < 62 and b['tp'] < 5 and not addr[k] and not who[k] and any(PP[j].area > 70 and j != k and PP[j].distance(P) < 25 for j in T.query(P.buffer(25))): s = 'shed'
        if s != b['s']:
            n[b['s'] + ' > ' + s] += 1; b['s'] = s; b['f'] = t.get('num_floors') or max(1, round((b['e'] - .4) / STOREY.get(s, 3.9)))
            if s in ('house', 'shed'): b['c'] = HOUSE[h % 14]
            elif s in ('store', 'panel'): b['c'] = SHOP[h % 12]
            elif s == 'brick': b['c'] = SHOP[(3, 4, 8)[h % 3]]
            elif s == 'brickmod': b['c'] = '#a5735c'
            elif s == 'stone': b['c'] = '#b7a68a'
            else: b['c'] = '#9b9a92'
        col = paint(t.get('facade_color'))
        if t.get('facade_material') == 'brick' and not col: col = SHOP[(3, 4, 8)[h % 3]]
        if col and col != b['c']: b['c'] = col; n['mapped wall colour'] += 1
        rc = paint(t.get('roof_color'))
        if rc: b['rc'] = rc
    print('styles', dict(before), '->', dict(collections.Counter(b['s'] for b in B)))

    # ---- shopfronts: the ones Overture knows of and the map lacks, a made-up name each. The sign sheet holds 590
    pois = json.load(open(OUT + '/pois.json', encoding='utf8')); seen = {p['n'] for p in pois}; at = {b['i']: k for k, b in enumerate(B)}; pois = [p for p in pois if p['b'] in at]; have = collections.Counter((p['b'], p['k']) for p in pois); want = collections.defaultdict(list)
    for k, v in who.items():
        for q in v:
            if q['c'] in KIND and PLAY.contains(Point(q['p'])): want[B[k]['i'], KIND[q['c']]].append(q)
    spot = lambda i: [(p['x'], p['z']) for p in pois if p['b'] == i]
    for (i, kd), v in sorted(want.items(), key=lambda a: (a[0][1] == 'service', a[0])):
        b, P = B[at[i]], PP[at[i]]
        for q in sorted(v, key=lambda q: q['n'])[have[i, kd]:]:
            if len(pois) >= 585: n['no room for sign'] += 1; continue
            clear = lambda x, z: all(math.hypot(x - a, z - c) > 5.5 for a, c in spot(i)); w = nearest_wall(b, P, L, lines, clear, q['p'], T, PP)
            if w: pois.append(dict(n=brand(q['n'], kd, seen), k=kd, b=i, x=w[0], z=w[1], nx=w[2], nz=w[3], uw=0)); n['shopfront'] += 1
            else: n['no wall for sign'] += 1
    for k, v in sorted(n.items()): print('  ', k, v)
    for f, c in C.items(): json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    json.dump(pois, open(OUT + '/pois.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False); print('shops', len(pois))


def nearest_wall(b, P, L, lines, clear, near=None, T=None, PP=None):
    """The wall spot that best faces a street (and the given point), as [x, z, nx, nz]."""
    best = None; c = list(P.exterior.coords)
    for a, d in zip(c, c[1:]):
        l = math.dist(a, d)
        if l < 3.4: continue
        n = ((d[1] - a[1]) / l, -(d[0] - a[0]) / l); m = ((a[0] + d[0]) / 2, (a[1] + d[1]) / 2)
        if P.contains(Point(m[0] + n[0] * .2, m[1] + n[1] * .2)): n = (-n[0], -n[1])
        for t in np.arange(1.7, l - 1.6, 3.): 
            x, z = a[0] + (d[0] - a[0]) * t / l, a[1] + (d[1] - a[1]) * t / l; o = Point(x + n[0] * 2, z + n[1] * 2)
            if not clear(x, z) or (T is not None and any(PP[k].contains(o) for k in T.query(o))): continue
            far = Point(x + n[0] * 6, z + n[1] * 6); s = lines[int(L.nearest(far))].distance(far) * 1.3 + (math.dist((x, z), near) * .6 if near else 0)
            if best is None or s < best[0]: best = (s, x, z, *n)
    return best and [round(float(v), 3) for v in best[1:]]


if __name__ == '__main__': main()
