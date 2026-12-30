"""What every building in Port Angeles is, from four public records put together: the county assessor's use code for the land it stands on (parcels.json), the
city's own building types (city.json), the businesses listed there (Overture, overture.json) and the shapes on the map. A home on residential land stops
looking like a shop, apartments, motels, warehouses and repair shops look the part, and a listed business gets its sign: a listing that lies out in the
car park belongs to the main building of its piece of land. Real names only pick the trade (trades.py) and are never written.
Writes the chunks, pois.json and uses.json (type -> building numbers; a building with several businesses is in several lists).
Run from the project folder after place_business.py and before make_drives.py; safe to repeat.   python tools/pa/land_use.py"""
import collections, glob, hashlib, json, math, os, re, sys, types
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
sys.path.insert(0, 'tools')
hsh = lambda i: int(hashlib.md5(str(i).encode()).hexdigest()[:8], 16); g = types.ModuleType('geo'); g.hsh = hsh; sys.modules['geo'] = g   # the real one opens the lidar, which is not needed here
from trades import CIVIC, LAST, name, trade
from shared_lists import save

O, RAW, ROOM = 'public/data-pa', 'data/raw-pa/', 836      # signs the sheet holds (materials.ts), less a few
HOUSE = ['#8fa0a6', '#c9c3b2', '#6d7f72', '#b9a488', '#7a5f52', '#dcd8cc', '#556573', '#a77b5d', '#8a8f7d', '#e3dccb', '#4d5a55', '#b0b7b5', '#7d8ea3', '#c2b280']   # as in refine_buildings.py
SHOP = ['#d9d6cf', '#c9bda4', '#b5a78e', '#8d4f3c', '#a5624a', '#cfc7b8', '#7c8b93', '#e4e0d4', '#94604b', '#8c8377', '#b8b4aa', '#6e7c74']
STOREY = {'house': 2.9, 'panel': 3.2, 'brick': 3.1, 'stone': 4.2}
HOME, FEW, MANY = {11, 18, 19, 81, 83, 88, 94, 95}, {12}, {13, 14}; WORKS = {*range(21, 40), 41, 42, 44, 48, 51, 66, 85, 86}
# what the assessor's code says when no business is listed
LAND = {15: 'mobile home', 16: 'motel', 17: 'group home', 43: 'airport', 46: 'parking', 47: 'telephone exchange', 48: 'utility', 51: 'warehouse', 52: 'hardware store', 53: 'general store', 54: 'food store', 55: 'car dealer', 56: 'clothes shop', 57: 'furniture shop', 58: 'restaurant', 59: 'shop',
        61: 'office', 62: 'personal services', 63: 'business services', 64: 'repair shop', 65: 'professional office', 66: 'contractor', 67: 'public building', 68: 'school', 69: 'services', 71: 'museum', 72: 'hall', 73: 'amusements', 74: 'recreation', 75: 'camp', 76: 'park building', 86: 'farm building'}
CITY = {'Garage': 'garage', 'Carport': 'garage', 'Storage': 'shed', 'Residence': 'home', 'Mobile': 'mobile home', '2plex': 'duplex', '3plex': 'apartments', '4plex': 'apartments', 'Mplex': 'apartments', 'Condo': 'apartments', 'Church': 'church', 'Commercial': 'commercial'}
SCHOOL = {'elementary_school': 'school', 'middle_school': 'school', 'high_school': 'school', 'college_university': 'college', 'campus_building': 'college'}; CARE = {'hospital': 'hospital'}
PLAIN = (2648, 3130, 3132, 4314)      # a business is listed here, but the street photos show a plain house without a sign
AT_HOME = {'home_service', 'building_or_construction_service', 'design_service', 'private_lodging', 'bed_and_breakfast', 'family_service', 'event_or_party_service', 'farm', 'technical_service', 'media_service', 'b2b_service'}
OUT = {'cafe', 'coffee_shop', 'restaurant', 'casual_eatery', 'fast_food_restaurant', 'bar', 'brewery', 'automotive_service', 'vehicle_service', 'museum', 'christian_place_of_worship', 'gym', *CIVIC}     # businesses that are more than somebody's front room
ring = lambda p: list(zip(p[::2], p[1::2]))


def wall(b, P, S, lines, taken, T, PP, near):
    """The spot on a wall that best faces a street and the listing, as nearest_wall in refine_buildings.py."""
    best = None; c = list(P.exterior.coords)
    for a, d in zip(c, c[1:]):
        l = math.dist(a, d)
        if l < 3.4: continue
        n = ((d[1] - a[1]) / l, -(d[0] - a[0]) / l); m = ((a[0] + d[0]) / 2, (a[1] + d[1]) / 2)
        if P.contains(Point(m[0] + n[0] * .2, m[1] + n[1] * .2)): n = (-n[0], -n[1])
        t = 1.7
        while t < l - 1.6:
            x, z = a[0] + (d[0] - a[0]) * t / l, a[1] + (d[1] - a[1]) * t / l; o = Point(x + n[0] * 2, z + n[1] * 2); t += 3
            if any(math.hypot(x - u, z - v) < 5.5 for u, v in taken) or any(PP[k].contains(o) for k in T.query(o)): continue
            f = Point(x + n[0] * 6, z + n[1] * 6); s = lines[int(S.nearest(f))].distance(f) * 1.3 + math.dist((x, z), near) * .6
            if best is None or s < best[0]: best = (s, x, z, *n)
    return best and [round(float(v), 3) for v in best[1:]]


def main():
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(O + '/c/*.json'))}; J = lambda f: json.load(open(f, encoding='utf8')); n = collections.Counter()
    B = sorted((b for c in C.values() for b in c.get('b', [])), key=lambda b: b['i']); P = [Polygon(ring(b['p']), [ring(h) for h in b.get('h', [])]).buffer(0) for b in B]; T = STRtree(P); at = {b['i']: k for k, b in enumerate(B)}
    L = J(RAW + 'parcels.json'); G = [Polygon(q['r'][0], q['r'][1:]).buffer(0) if len(q['r']) == 1 else Polygon(max(q['r'], key=lambda r: Polygon(r).area)).buffer(0) for q in L]; TG = STRtree(G); V = J(RAW + 'overture.json')
    street = {tuple(r['p']): LineString(ring(r['p'])) for c in C.values() for r in c.get('r', []) if r['c'] in ('res', 'ter', 'sec', 'pri', 'unc', 'liv')}; lines = list(street.values()); S = STRtree(lines)
    old = J(O + '/pois.json'); pois = [p for p in old if not p.get('lu')]
    # ---- the land under each building, the city's word for it, and the main building of each piece of land
    land, on = [None] * len(B), collections.defaultdict(list)
    for k, p in enumerate(P):
        i = max((int(i) for i in TG.query(p)), key=lambda i: (G[i].intersection(p).area, -G[i].area, i), default=None)
        if i is not None and G[i].intersection(p).area > .5 * p.area: land[k] = i; on[i].append(k)
    use = [L[i]['u'] if i is not None else None for i in land]; main = {i: max(v, key=lambda k: (P[k].area, -k)) for i, v in on.items()}; big = [land[k] is None or P[k].area > .45 * P[main[land[k]]].area for k in range(len(B))]
    town = {}
    for q in J(RAW + 'city.json')['building']:
        if q['t']['Status'] != 'Active' or q['t']['BldgSubtype'] not in CITY: continue
        r = Polygon(max(q['r'], key=len)).buffer(0); k = max((int(k) for k in T.query(r)), key=lambda k: P[k].intersection(r).area, default=None)
        if k is not None and P[k].intersection(r).area > .5 * P[k].area: town[k] = CITY[q['t']['BldgSubtype']]
    # ---- which business is in which building
    who = collections.defaultdict(list); PL = sorted(V['places'], key=lambda q: (q['p'], q['n']))
    for q in PL:
        p = Point(q['p']); k = min((int(k) for k in T.query(p.buffer(6)) if B[k]['s'] != 'canopy'), key=lambda k: (P[k].distance(p), k), default=None)
        if k is None or P[k].distance(p) > 6 or (not big[k] and P[k].area < 60 and P[k].distance(p) > 0):
            i = next((int(i) for i in TG.query(p, predicate='intersects') if L[i]['u'] not in HOME | FEW | MANY | {None, 91, 45, 76, 93, 97, 15}), None)
            if i is not None and i in main and B[main[i]]['s'] != 'canopy' and P[main[i]].distance(p) < 70 and (trade(q) or q['c'] in SCHOOL): k = main[i]; n['listing out on the lot, given to its building'] += 1
            elif k is None or P[k].distance(p) > 6: continue
        who[k].append(q)
    # ---- one type for every building, and a look that fits it
    use_of, before, quiet = collections.defaultdict(set), collections.Counter(b['s'] for b in B), set(); signed = collections.defaultdict(list)
    for p in pois: signed[at[p['b']]].append(p) if p['b'] in at else None
    school = {i: next(iter(sorted(s))) for i, v in on.items() if (s := {SCHOOL[q['c']] for k in v for q in who[k] if q['c'] in SCHOOL})}; care = {land[k] for k in range(len(B)) for q in who[k] if q['c'] == 'hospital' and P[k].area > 2000}
    def slim(k): r = list(P[k].minimum_rotated_rectangle.exterior.coords); a, c = sorted((math.dist(r[0], r[1]), math.dist(r[1], r[2]))); return P[k].area > 90 and c > 2.1 * a
    rows = {i for i, v in on.items() if L[i]['u'] in (42, 51, 63, 64) and sum(slim(k) for k in v) >= 3}     # long low buildings side by side: rented storage
    for k, b in enumerate(B):
        A, u, t, s, pit = P[k].area, use[k], town.get(k), b['s'], b['r']['t'] == 'g'; homely = u in HOME | FEW | MANY | {15}
        shops = [q for q in who[k] if trade(q) and q['c'] not in AT_HOME]
        if b['i'] in PLAIN or u in HOME | FEW and s not in ('stone', 'canopy', 'firehall') and not any(q['c'] in OUT for q in who[k]) and (t in ('home', 'mobile home', 'duplex') or s in ('house', 'shed')):
            if signed[k]: quiet.add(b['i']); n['sign taken off a home'] += 1
            shops = []
        kinds = set()
        for q in shops: kinds.add((trade(q)[0] or CIVIC[q['c']]).lower())
        if s == 'canopy': kinds = {'fuel station'} if b.get('fu') else {'open shelter'}
        elif land[k] in school and u not in HOME and not (t in ('garage', 'shed') or A < 60): kinds.add(school[land[k]])
        elif land[k] in care and A > 200: kinds.add('hospital')
        elif s == 'firehall': kinds.add('fire station')
        elif t == 'church' or 'church' in kinds or s == 'stone' and u != 11: kinds.add('church')
        elif not kinds and signed[k] and not b['i'] in quiet: kinds.add(LAND.get(u, 'shop'))
        listed = bool(kinds); w = s
        if not kinds:
            back = t in ('garage', 'shed') and A <= 220
            if back or (s == 'shed' and t is None and (homely and A <= 420 or A < 60)): kinds.add(t if back else ('garage' if 18 < A < 80 else 'shed')); w = 'shed'
            elif t == 'mobile home' or u == 15 and A > 30: kinds.add('mobile home'); w = 'house'
            elif u in MANY: kinds.add('apartments'); w = 'panel' if s in ('store', 'house') and A > 130 else s
            elif u in FEW or t == 'duplex': kinds.add('duplex' if A < 330 else 'apartments'); w = 'house' if A < 330 else 'panel'
            elif u in HOME:
                if t == 'apartments' and A > 260: kinds.add('apartments'); w = 'panel'
                elif s in ('store', 'brick', 'panel', 'industrial', 'workshop') and A > 420 and b['f'] < 2 and t is None and any(B[j]['s'] == 'house' and j != k for j in on[land[k]]): kinds.add('barn'); w = 'shed'
                elif s == 'shed' and A <= 420 and (A < 90 or not big[k]): kinds.add('shed')
                elif s == 'shed' and t is None: kinds.add('barn')
                elif s == 'stone': kinds.add('church')
                else: kinds.add('home'); w = 'house'
            elif t == 'home': kinds.add('home'); w = 'house' if s in ('house', 'store', 'brick', 'panel') and (A < 260 or pit) else s
            elif t == 'apartments': kinds.add('apartments'); w = 'panel' if A > 130 and s in ('house', 'store') else s
            elif land[k] in rows and slim(k): kinds.add('self storage'); w = 'industrial'
            elif not big[k] and (A < 60 or s == 'shed'): kinds.add('shed')
            elif u in LAND or u in WORKS:
                kinds.add(LAND.get(u, 'works'))
                if u == 16: w = 'panel' if A > 100 else s
                elif u == 17: w = 'panel' if A > 200 and s in ('house', 'store') else s
                elif u in WORKS: w = 'industrial' if A > 120 and s in ('house', 'store', 'shed') and u != 66 or A > 250 and u == 66 and s in ('house', 'store', 'shed') else s
                elif u == 64: w = 'workshop' if 90 < A < 1200 and s in ('house', 'store', 'shed', 'industrial') else s
                elif 52 <= u <= 73 and A > 60 and s in ('house', 'shed') and (not pit or A > 170): w = 'store'
                elif 52 <= u <= 59 and u != 55 and A > 60 and s in ('house', 'shed'): w = 'store'
            else: kinds.add({'house': 'home', 'shed': 'shed', 'panel': 'apartments', 'industrial': 'works', 'workshop': 'repair shop', 'brickmod': 'public building'}.get(s, 'commercial') if u != 97 else {'shed': 'shed', 'house': 'home' if A < 200 else 'public building', 'industrial': 'works'}.get(s, 'public building'))
        elif s in ('house', 'shed') and any(q['c'] not in LAST for q in shops) and not homely and (not pit or A > 120) and not {'church', 'school', 'college'} & kinds: w = 'store'
        elif s in ('house', 'shed') and shops and not homely and (not pit or A > 170) and not {'church', 'school', 'college'} & kinds: w = 'store'
        if {'motel', 'inn', 'hotel'} & kinds and A > 200 and s in ('store', 'house') and not pit | (len(kinds) > 1): w = 'panel'
        for q in kinds: use_of[q].add(b['i'])
        if w != s:
            h = hsh(b['i']); n[s + ' > ' + w] += 1; b['s'] = w; b['f'] = max(1, round((b['e'] - .4) / STOREY.get(w, 3.9))); b['c'] = HOUSE[h % 14] if w in ('house', 'shed') else SHOP[h % 12] if w in ('store', 'panel') else '#9b9a92'
        # a home stands three storeys or so: a much taller one was measured off the trees above it
        lift = b['e'] - (b['gm'] - b['g']) - 11
        if b['s'] == 'house' and lift > 0:
            d = round(b['e'] - (b['gm'] - b['g']) - 5.8, 2); b['e'] = round(b['e'] - d, 2); b['r'].pop('u', None) if b['r']['t'] == 'g' else b['r'].update(u=[])
            for q in b['r'].get('r', []): q[5] = round(min(q[5] - d, b['e'] + 3), 2)
            b['tp'] = round(max([b['e']] + [q[5] for q in b['r'].get('r', [])]), 1); b['f'] = 2; n['home measured off the trees, lowered'] += 1
    # ---- signs for the businesses that had none
    pois = [p for p in pois if p['b'] not in quiet]; have = collections.defaultdict(list)
    for p in pois: have[at.get(p['b'])].append(p)
    seen = {p['n'] for p in pois}; real = {q['n'].lower() for q in V['places']}; todo = []
    for k, v in who.items():
        if B[k]['i'] in quiet or B[k]['s'] == 'canopy' or use[k] in HOME | FEW and B[k]['s'] == 'house': continue
        done = {' '.join(p['n'].lower().split()[-1:]) for p in have[k]}; m = len(have[k])
        for q in sorted(v, key=lambda q: (q['c'] in LAST, q['c'], q['n'])):
            t = trade(q)
            if not t or q['c'] in AT_HOME or q['c'] == 'gas_station': continue
            says = (t[0] or CIVIC[q['c']]).lower(); nick = name(q, set(), real).lower()
            if says.split()[-1] in done or any(nick == p['n'].lower() for p in have[k]) or m >= max(1, min(6, P[k].length / 22)): n['already signed, or no wall left'] += 1; continue
            done.add(says.split()[-1]); m += 1; todo.append((q['c'] in LAST, m > 2, k, q))
    for *_, k, q in sorted(todo, key=lambda a: (*a[:3], a[3]['n'])):
        if len(pois) >= ROOM: n['no room on the sheet'] += 1; continue
        w = wall(B[k], P[k], S, lines, [(p['x'], p['z']) for p in have[k]], T, P, q['p'])
        if not w: n['no wall for sign'] += 1; continue
        p = dict(n=name(q, seen, real), k='trade', b=B[k]['i'], x=w[0], z=w[1], nx=w[2], nz=w[3], uw=0, lu=1); pois.append(p); have[k].append(p); n['new signs'] += 1
    for f, c in C.items(): json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    save(O + '/pois.json', pois)
    save(O + '/uses.json', {k: sorted(v) for k, v in sorted(use_of.items())})
    print('styles', dict(before), '->', dict(collections.Counter(b['s'] for b in B))); print('signs', len(old), '->', len(pois)); print('types', len(use_of), {k: len(v) for k, v in sorted(use_of.items(), key=lambda t: -len(t[1]))})
    for k, v in sorted(n.items()): print('  ', k, v)


if __name__ == '__main__': main()
