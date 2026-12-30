"""Puts what street photos show beside the waterfront's roads and trails into the game. The measured places are in tools/pa/roadside_*.py, one file for each stretch.
Writes public/data-pa/roadside.json (fences, guard rails, sea walls, signs, single things; drawn by src/regions/pa/roadside/) and riprap.bin (rocks, drawn with shore.bin), and puts lamps,
benches, trees and the trail's paving into the map squares (public/data-pa/c), and takes out brush (brush.bin) where the photos show none. Only squares along the measured stretches change, and only what this tool owns, so it can run again:
after a merge that touched those squares, take main's and run it once more.   python tools/pa/make_roadside.py"""
import json, math, os, re, struct, sys
import brush_file
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from roadside_kit import Line, Plan
import roadside_airport, roadside_angeles, roadside_beach, roadside_corner, roadside_east101, roadside_ferry, roadside_lauridsen, roadside_marine, roadside_pier, roadside_pierlot, roadside_railroad, roadside_spit, roadside_trail, roadside_truck, roadside_west, roadside_west101, roadside_westend
from shared_lists import save
D = 'public/data-pa'; GONE = (110, 111, 417, 3139494, 3333706, 2015, 2016, 3363999, 3120754, 3330490, 3318778, 3133651, 3019588, 1345, 1637, 1638, 3473202, 3763980); USE = {277: 'open shelter', 479: 'wine bar'}; NAMES = {479: 'Fern Wine Bar', 1235: 'Ferry Tickets', 1236: 'Victoria Ferry Hall'}; LOOK = {6466: dict(c='#8b7f63', rc='#54493f', tr='#4a3d32'), 1300: dict(c='#585b4f', rc='#4a4841'), 4206: dict(c='#a1957c', rc='#6b6358'), 6653: dict(c='#a1957c', rc='#6b6358'), 7195: dict(c='#8d8a80', rc='#66625b'), 1522: dict(s='shed', c='#9d978a', rc='#8f918e'), 8387: dict(s='shed', c='#8d877b', rc='#4d4b48'), 2014: dict(c='#5a2f28', rc='#3b3735'), 1988: dict(c='#a98f66'), 4963: dict(s='industrial', c='#a3aca6', rc='#8d9692'), 4781: dict(c='#cfccc2'), 4163: dict(c='#7c8782', rc='#8b8f8c'), 3647133: dict(c='#85827b'), 4859: dict(c='#7f9184'), 1354: dict(c='#a59a7e', rc='#8f8c84'), 6255: dict(s='industrial', c='#8c9190', rc='#a3a6a3'), 1346: dict(c='#c9cac5', rc='#6f6f6c'), 3174013: dict(c='#dddcd6', rc='#c9c9c3'), 3242240: dict(c='#dddcd6', rc='#c9c9c3'), 3896628: dict(s='shed', c='#d9d8d1', rc='#b9bab5'), 3592956: dict(c='#d9d8d1', rc='#b9bab5'), 6792: dict(c='#d9d8d1', rc='#b9bab5'), 6961: dict(s='workshop', c='#b3a88f', rc='#2d5b45'), 1334: dict(c='#4f7f86', rc='#8d9a9a', bk=[0, 1, 2, 3]), 1335: dict(c='#cdb795', rc='#b9b6ac', bk=list(range(8))), 4582: dict(c='#e3d6c2'), 4672: dict(c='#b5d0a6'), 6345: dict(c='#bcc3c6', rc='#6f88a3'), 3459065: dict(s='shed', c='#54402f', rc='#5f5d58'), 5002: dict(s='shed', c='#84919b', rc='#575755'), 4954: dict(s='shed', c='#8c9caa', rc='#6b6b69'), 4586: dict(c='#9c9f9d', rc='#6f7374'), 4710: dict(s='industrial'), 1340: dict(c='#8a9093', rc='#47484a'), 11100: dict(c='#e0d9c2', rc='#8f9290'), 1362: dict(c='#6f8288', rc='#4f6b57'), 1160345: dict(c='#d9dad6'), 11312: dict(c='#d9d8d2', rc='#6d2a26'), 1360: dict(c='#d6d9d8', rc='#3f5f86'), 3034234: dict(c='#d3d3cb', rc='#6f716e'), 3432174: dict(c='#d9d8d1', rc='#5c5d5b'), 11505: dict(c='#6d6f70', rc='#4a4a4a'), 11506: dict(c='#8a8478', rc='#4f4e4c'), 1356: dict(c='#8d999e', rc='#7f8688'), 1357: dict(c='#97a3a8', rc='#8f9698'), 1361: dict(s='house', c='#cfd6d1', rc='#4b4c4b'), 1364: dict(s='house', c='#6e4d38', rc='#6f675c'), 1365: dict(rc='#5e554d'), 96: dict(c='#70766d', rc='#6b5a4a'), 6364: dict(rc='#7a4437'), 6858: dict(rc='#9ba1a1'), 6537: dict(rc='#a5967c'), 6362: dict(rc='#9a352c'), 6090: dict(rc='#2f6049'), 2068: dict(rc='#83705f'), 2067: dict(rc='#7a4338')}; FURN = ('traillamp', 'hooklamp', 'trailblocks', 'trailbench', 'trailtable'); OLD = ('polelamp', 'polebox', 'bench', 'bin', 'picnic', 'lamp', 'streetlamp')                # the city's own power poles stay: wires hang from them
R = Plan(D); touched = set()
def trail():
    "The middle of the waterfront trail from the hotel to the east edge of the map, out of the map squares."
    P = set()
    for i in range(0, 29):
        for j in range(-2, 5):
            for r in (R.chunk(i, j) or {}).get('r', []):
                if r['c'] == 'cyc': p = r['p']; P |= {(p[k], p[k + 1]) for k in range(0, len(p), 2) if i * 128 <= p[k] <= i * 128 + 128 and j * 128 <= p[k + 1] <= j * 128 + 128}
    P = sorted(q for q in P if q[0] > 306 and not (1016 < q[0] < 1036 and q[1] > 169)); return Line([(101, -152), (128, -135), (156, -117), (184, -100), (211, -83), (238, -65), (266, -48), (293, -32), *P])
def hook():
    "The middle of Ediz Hook Road from the bluff to the gate of the Coast Guard station."
    P = set()
    for i in range(-21, 4):
        for j in range(-21, -14):
            for r in (R.chunk(i, j) or {}).get('r', []):
                if r['c'] == 'unc': p = r['p']; P |= {(p[k], p[k + 1]) for k in range(0, len(p), 2) if i * 128 <= p[k] <= i * 128 + 128 and j * 128 <= p[k + 1] <= j * 128 + 128}
    return Line(sorted({*roadside_spit.MIDDLE, *(q for q in P if q[0] < 393 and q[1] < -1828)}))
def marine():
    "The middle of the trail beside Marine Drive, from the log yard to the mill road, and the middle of the road itself where the two run side by side."
    def pts(kind): return {(p[k], p[k + 1]) for i in range(-20, -8) for j in range(-11, -3) for r in (R.chunk(i, j) or {}).get('r', []) if r['c'] == kind for p in [r['p']] for k in range(0, len(p), 2) if i * 128 <= p[k] <= i * 128 + 128 and j * 128 <= p[k + 1] <= j * 128 + 128}
    N = Line(sorted(q for q in pts('cyc') if -2410 < q[0] <= -1150)); return N, Line(sorted(q for q in pts('ter') if -2420 < q[0] < -1270 and 0 < N.where(*q)[1] < 14))
def west():
    "The middle of Marine Drive's north sidewalk and of the trail it becomes, from the marina to the ferry dock."
    return Line(sorted({(p[k], p[k + 1]) for i in range(-9, 0) for j in range(-5, -2) for r in (R.chunk(i, j) or {}).get('r', []) if r['c'] == 'cyc' for p in [r['p']] for k in range(0, len(p), 2) if i * 128 <= p[k] <= i * 128 + 128 and j * 128 <= p[k + 1] <= j * 128 + 128 and -1150 < p[k] < -110}))
def own(L, old=OLD, reach=11):
    "Clears the made-up furniture along a line: what the photos show takes its place."
    for (i, j), c in ((k, R.chunk(*k)) for k in squares(L)):
        keep = [q for q in c.get('p', []) if q[0] not in FURN and not (q[0] in old and abs(L.where(q[1], q[2])[1]) < reach and L.p[0][0] < q[1] < L.p[-1][0])]
        if len(keep) != len(c.get('p', [])): c['p'] = keep; touched.add((i, j))
def squares(L): return sorted({(math.floor((x + a) / 128), math.floor((z + b) / 128)) for x, z in ((L.l.interpolate(d).x, L.l.interpolate(d).y) for d in range(0, int(L.l.length), 20)) for a in (-40, 40) for b in (-40, 40) if R.chunk(math.floor((x + a) / 128), math.floor((z + b) / 128))})
def leafy(L, a, b, l0, l1, but=()):
    "Trees along a line that are drawn as firs and are none."
    keep = [L.at(*q) for q in but]
    for k in squares(L):
        t = R.chunk(*k).get('t', [])
        for q in range(0, len(t), 5):
            if t[q + 3] not in (1, 3) and not (t[q + 3] == 0 and l1 > 0 and t[q + 2] > 9) or not a < t[q] < b or any(math.dist(t[q:q + 2], p) < .6 for p in keep) or t[q + 3] == 3 and any(math.dist(t[q:q + 2], (x, z)) < .6 for x, z, *_ in R.trees): continue
            l = L.where(t[q], t[q + 1])[1]
            n = [4 if l > 2.5 and t[q + 2] > 7 else 0, round(max(t[q + 4], min(3.2, t[q + 2] * .24)), 1)]
            if l0 < l < l1 and n != t[q + 3:q + 5]: t[q + 3:q + 5] = n; touched.add(k)
def pave(L, parts):
    "Cuts the trail in each square where its surface changes, and gives each piece its surface and width."
    for k in squares(L):
        c = R.chunk(*k); out = []; was = json.dumps(c.get('r', []))
        for r in c.get('r', []):
            p = r['p']; q = [(p[i], p[i + 1]) for i in range(0, len(p), 2)]
            if r['c'] != 'cyc' or sorted(abs(L.where(*v)[1]) for v in q)[len(q) // 2] > 2.2 or max(q[0][0], q[-1][0]) <= parts[0][0] or min(q[0][0], q[-1][0]) >= parts[-1][1]: out.append(r); continue
            if q[0][0] > q[-1][0]: q.reverse()
            for a, b, s, w in [*([(-1e9, parts[0][0], r['k'], r['w'])] if q[0][0] < parts[0][0] else []), *parts, *([(parts[-1][1], 1e9, r['k'], r['w'])] if q[-1][0] > parts[-1][1] else [])]:           # what lies past the measured stretch stays as it is
                v = [(x, z) for x, z in q if a <= x <= b]
                for e, front in ((a, True), (b, False)):
                    if q[0][0] < e < q[-1][0]: m = next((A, B) for A, B in zip(q, q[1:]) if A[0] <= e <= B[0] and A[0] < B[0]); t = (e - m[0][0]) / (m[1][0] - m[0][0]); y = (e, round(m[0][1] + (m[1][1] - m[0][1]) * t, 2)); v = [y, *v] if front else [*v, y]
                if len(v) > 1: out.append({**r, 'k': s, 'w': w, 'p': [round(n, 2) for y in v for n in y]})
        # pieces that an earlier run cut come together again first, so nothing changes the second time
        seen, new = set(), []
        for r in out:
            key = json.dumps([r['k'], r['w'], r['p']]) if r['c'] == 'cyc' else None
            if key and key in seen: continue
            seen.add(key); new.append(r)
        if json.dumps(new) != was: c['r'] = new; touched.add(k)
def wide(L, a, b, w):
    for k in squares(L):
        for d in R.chunk(*k).get('d', []):
            p = d['p']
            if d['c'] == 'cyc' and min(p[0], p[-3]) < b and max(p[0], p[-3]) > a and d['w'] != w: d['w'] = w; touched.add(k)
def only(L, spans, l0, l1):
    "Beside open water every tree is in a photo, so one that no photo shows goes."
    mine = {(round(t[0], 2), round(t[1], 2)) for t in R.trees}
    for k in squares(L):
        c = R.chunk(*k); t = c.get('t', []); keep = [v for q in range(0, len(t), 5) if (round(t[q], 2), round(t[q + 1], 2)) in mine or not any(a < t[q] < b for a, b in spans) or not l0 < L.where(t[q], t[q + 1])[1] < l1 for v in t[q:q + 5]]
        if len(keep) != len(t): c['t'] = keep; touched.add(k)
def ramp(L, x0, y0, x1, y1):
    "Lengthens a trail's deck down to the ground, where the ground beside it dips away."
    for k in squares(L):
        for d in R.chunk(*k).get('d', []):
            p = d['p']; a = L.at(x0, 0); west = p[0] < p[-3]
            if d['c'] == 'cyc' and abs(p[0 if west else -3] - x1) < 1.5: d['p'] = [a[0], y0, a[1], *p] if west else [*p, a[0], y0, a[1]]; touched.add(k); return
def brush():
    "brush.bin is rows of 2 m squares, packed as read_brush.py does: where it starts, and the height of the brush in each square in 25 cm steps."
    b = open(f'{D}/brush.bin', 'rb').read(); X0, Z0, W, H = (int(v) for v in np.frombuffer(b[:8], '<i2')); v = np.zeros(W * H, np.uint8); i, k = 8, 0
    while i < len(b):
        h = b[i] >> 4
        if h: m = (b[i] & 15) + 1; v[k:k + m] = h
        else: m = ((b[i] & 15) << 8 | b[i + 1]) + 1; i += 1
        k += m; i += 1
    assert k == W * H; return b[:8], X0, Z0, v.reshape(H, W)
def unbrush(head, v):
    out = bytearray(); q = v.ravel(); at = np.concatenate([[0], np.flatnonzero(np.diff(q)) + 1]); run = np.diff(np.concatenate([at, [q.size]]))
    for h, r in zip(q[at].tolist(), run.tolist()):
        m = 16 if h else 4096
        while r > 0: c = min(r, m); r -= c; c -= 1; out += bytes((h << 4 | c,)) if h else bytes((c >> 8, c & 255))
    open(f'{D}/brush.bin', 'wb').write(head + bytes(out))
def near(L, v, X0, Z0):
    "The squares of brush.bin near a line, with where each lies along it."
    A, B = min(q[0] for q in L.p) - L.pad, max(q[0] for q in L.p) + L.pad; zs = [q[1] for q in L.p]; j0, i0 = max(0, int(min(zs) - 40 - Z0) // 2), max(0, int(A - X0) // 2)
    for j in range(j0, min(v.shape[0], int(max(zs) + 40 - Z0) // 2)):
        for i in range(i0, min(v.shape[1], int(B - X0) // 2)): yield j, i, X0 + i * 2 + 1, Z0 + j * 2 + 1
def bush(L, spans):
    "Brush of the lidar where the photos show mown grass or paving. Each span is from, to, left edge and right edge, or the corners of a patch alone."
    head, X0, Z0, v = brush(); n = 0; patch = [Polygon(list(zip(p[::2], p[1::2]))) for p, in (q for q in spans if len(q) == 1)]; spans = [q for q in spans if len(q) == 4]
    for P in patch:
        x0, z0, x1, z1 = P.bounds
        for j in range(int(z0 - Z0) // 2, int(z1 - Z0) // 2 + 1):
            for i in range(int(x0 - X0) // 2, int(x1 - X0) // 2 + 1):
                if v[j, i] and P.contains(Point(X0 + i * 2 + 1, Z0 + j * 2 + 1)): v[j, i] = 0; n += 1
    for j, i, x, z in near(L, v, X0, Z0):
        if v[j, i] and any(a < x < e for a, e, *_ in spans):
            l = L.where(x, z)[1]
            if any(a < x < e and l0 < l < l1 for a, e, l0, l1 in spans): v[j, i] = 0; n += 1
    if n: unbrush(head, v)
    print(n, 'squares of brush taken out')
def thicket(L, spans):
    "Brush the photos show and the 2017 lidar did not: each span is from, to, left edge, right edge and the height in metres, or a height and the corners of a patch. None on a street, a path or a building."
    head, X0, Z0, v = brush(); was = v.copy(); patch = [(h, Polygon(list(zip(p[::2], p[1::2])))) for h, p in (q for q in spans if len(q) == 2)]; spans = [q for q in spans if len(q) == 5]
    ways = [(LineString(list(zip(r['p'][::2], r['p'][1::2]))), r['w'] / 2 + 1.3) for k in squares(L) for r in R.chunk(*k).get('r', []) if len(r['p']) > 3]
    walls = [Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(1.5) for k in squares(L) for b in R.chunk(*k).get('b', [])]
    for j, i, x, z in near(L, v, X0, Z0):
        q = Point(x, z); h = next((h for h, P in patch if P.contains(q)), 0)
        if not h and any(a < x < e for a, e, *_ in spans): l = L.where(x, z)[1]; h = next((h for a, e, l0, l1, h in spans if a < x < e and l0 < l < l1), 0)
        if h and all(w.distance(q) > r for w, r in ways) and not any(w.contains(q) for w in walls): v[j, i] = max(1, min(15, round(h * 4 * (.7 + .6 * ((i * 7 + j * 13) % 10) / 10))))
    n = int((v != was).sum())
    if n: unbrush(head, v)
    print(n, 'squares of brush planted')
def box(p): return min(p[::2]), max(p[::2]), min(p[1::2]), max(p[1::2])
def meets(k, p): a, b, c, d = box(p); return a < k[0] * 128 + 132 and b > k[0] * 128 - 4 and c < k[1] * 128 + 132 and d > k[1] * 128 - 4
def paint(L, a, b, kind, lines):
    "Painted lines of a road's pieces, by where each piece lies."
    for k in squares(L):
        for r in R.chunk(*k).get('r', []):
            p = r['p']
            if r['c'] == kind and min(p[0], p[-2]) > a - 60 and max(p[0], p[-2]) < b + 60 and all(abs(L.where(*q)[1]) < 1 for q in (p[:2], p[-2:])):
                m = lines(*sorted((p[0], p[-2])))
                if p[0] > p[-2]: m = [v * (-1 if i % 2 else 1) for i, v in enumerate(m)]
                if r.get('lm') != m: r['lm'] = m; touched.add(k)
def ground(L, kind, a, b, l0, l1, top=False, rs=1):
    "What the ground is beside a line; `rs` marks it as this tool's. It lies under what the map knows, or with `top` over it."
    A, B = L.s_of(a), L.s_of(b); n = math.ceil(abs(B - A) / 48)
    for i in range(n):
        d = [A + (B - A) * (i + j / 4) / n for j in range(5)]; p = [v for q in d for v in L.on(q, l0)] + [v for q in d[::-1] for v in L.on(q, l1)]
        for k in squares(L):
            if meets(k, p): c = R.chunk(*k).setdefault('a', []); q = dict(k=kind, rs=rs, p=p); c.append(q) if top else c.insert(0, q)
def patch(kind, p, rs=1):
    "What the ground is inside corners given as map places, over what the map knows."
    for k in {(math.floor(x / 128) + i, math.floor(z / 128) + j) for x, z in zip(p[::2], p[1::2]) for i in (-1, 0, 1) for j in (-1, 0, 1)}:
        if meets(k, p) and R.chunk(*k): R.chunk(*k).setdefault('a', []).append(dict(k=kind, rs=rs, p=list(p)))
def unlawn(L, a, b, l0, l1):
    "Lawns on the map where the photos show gravel and weeds."
    for k in squares(L):
        c = R.chunk(*k)
        if 'a' in c: c['a'] = [q for q in c['a'] if q['k'] != 'L' or not (a < sum(q['p'][::2]) / len(q['p'][::2]) < b and l0 < L.where(sum(q['p'][::2]) / len(q['p'][::2]), sum(q['p'][1::2]) / len(q['p'][1::2]))[1] < l1)]
def undrive(L, *at):
    "Driveways on the map that are grass in the photos: the ones these places lie in."
    for k in squares(L):
        c = R.chunk(*k)
        if 'a' in c: c['a'] = [q for q in c['a'] if not (q.get('dw') and any(Polygon(list(zip(q['p'][::2], q['p'][1::2]))).buffer(.5).contains(Point(*v)) for v in at))]
def cut(L, kinds, a, b, l0, l1):
    "Gravel or concrete on the map where the photos show grass and trees beside a line: that strip is cut out of it."
    A, B = L.s_of(a), L.s_of(b); n = math.ceil(abs(B - A) / 12); d = [A + (B - A) * i / n for i in range(n + 1)]; S = Polygon([L.on(q, l0) for q in d] + [L.on(q, l1) for q in d[::-1]]).buffer(0); flat = lambda r: [round(v, 2) for q in r.coords[:-1] for v in q]
    for k in squares(L):
        c = R.chunk(*k); out = []
        for q in c.get('a', []):
            P = Polygon(list(zip(q['p'][::2], q['p'][1::2])), [list(zip(h[::2], h[1::2])) for h in q.get('h', [])]).buffer(0) if q['k'] in kinds and not q.get('rs') else None
            if not P or P.intersection(S).area < .3: out.append(q); continue
            g = P.difference(S.buffer(.02, join_style=2)); out += [{**{e: v for e, v in q.items() if e not in 'ph'}, 'p': flat(m.exterior), **({'h': [flat(h) for h in m.interiors]} if m.interiors else {})} for m in getattr(g, 'geoms', [g]) if m.geom_type == 'Polygon' and m.area > 1]
        if len(out) != len(c.get('a', [])) or any(u is not v for u, v in zip(out, c.get('a', []))): c['a'] = out; touched.add(k)
def unstall(L, a, b, l0, l1, cars=0):
    "Painted parking places where there is only gravel; with `cars`, the cars the map parked in them go too."
    for k in squares(L):
        c = R.chunk(*k)
        for key in ('l', 'v') if cars else ('l',):
            if key in c: c[key] = [q for q in c[key] if not (a < q[0] < b and l0 < L.where(q[0], q[1])[1] < l1 and (key == 'l' or q[3] == 1))]
def aside(L, a, b, reach, to):
    "Signposts that the map stood in a trail's paving move to its edge, and their plates (signs.json) with them."
    S = json.load(open(f'{D}/signs.json', encoding='utf8')); n = 0
    for k in squares(L):
        for p in list(R.chunk(*k).get('p', [])):
            d, l = L.where(p[1], p[2])
            if p[0] != 'signpost' or not a < p[1] < b or abs(l) > reach or abs(l - to) < .05: continue
            x, z = L.on(d, to); h = (math.floor(x / 128), math.floor(z / 128)); n += 1; touched.update((k, h))
            for q in S['at']:
                if q[:2] == p[1:3]: q[:2] = [x, z]
            if h != k: R.chunk(*k)['p'].remove(p); R.chunk(*h).setdefault('p', []).append(p)
            p[1:3] = [x, z]
    if n: json.dump(S, open(f'{D}/signs.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
UNSIGNED = set()
def clear(L, kinds, a, b, reach, lo=None):
    "Things of the map that the photos show elsewhere or not at all: on both sides of a line, or with `lo` only from there to `reach`. The plates of signposts go with them."
    for k in squares(L):
        c = R.chunk(*k); keep = [p for p in c.get('p', []) if p[0] not in kinds or not a < p[1] < b or not (-reach if lo is None else lo) <= L.where(p[1], p[2])[1] <= reach]
        if len(keep) != len(c.get('p', [])): UNSIGNED.update((p[1], p[2]) for p in c['p'] if p[0] == 'signpost' and p not in keep); c['p'] = keep; touched.add(k)
def swap(L, a, b, reach, was, to, face=0):
    "Things of the map that are another kind in the photos; with `face` they turn toward the line."
    for k in squares(L):
        for p in R.chunk(*k).get('p', []):
            if p[0] in (was, to) and a < p[1] < b and abs(L.where(p[1], p[2])[1]) < reach:
                d, l = L.where(p[1], p[2]); t = L.dir(d); n = [to, p[1], p[2], round(math.atan2(-t[1] * -l, t[0] * -l), 3) if face else p[3]]
                if p != n: p[:] = n; touched.add(k)
def unmark(x, z, reach):
    "Paint on the road that the photos do not show."
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            k = (math.floor(x / 128) + i, math.floor(z / 128) + j); c = R.chunk(*k) or {}; keep = [m for m in c.get('mk', []) if math.dist(m[1:3], (x, z)) > reach]
            if len(keep) != len(c.get('mk', [])): c['mk'] = keep; touched.add(k)
BARE = []
def shoreless(L, a, b, l0, l1): BARE.append((L, a, b, l0, l1))
def bare(L, *spans):
    "Bridges whose railings are in the plan."
    for k in squares(L):
        for d in R.chunk(*k).get('d', []):
            x = (d['p'][0] + d['p'][-3]) / 2
            if d['c'] == 'cyc' and any(a < x < b for a, b in spans) and not d.get('nr'): d['nr'] = 1; touched.add(k)
def nofence(L, a, b, reach):
    "Fences of the map along a stretch where the photos show none, or another one that this tool draws."
    for k in squares(L):
        c = R.chunk(*k); w = c.get('w', []); keep = [q for q in w if not (a < q['p'][0] < b and min(abs(L.where(q['p'][i], q['p'][i + 1])[1]) for i in range(0, len(q['p']), 2)) < reach)]
        if len(keep) != len(w): c['w'] = keep; touched.add(k)
def unstep(L, a, b, reach):
    "Stairs of the map beside a line that this tool draws itself."
    for k in squares(L):
        c = R.chunk(*k); on = lambda p: a < (p[0] + p[-2]) / 2 < b and abs(L.where(*p[:2])[1]) < reach
        for e, keep in (('s', [q for q in c.get('s', []) if not on(q['p'])]), ('r', [q for q in c.get('r', []) if q['c'] != 'ste' or not on(q['p'])])):
            if len(keep) != len(c.get(e, [])): c[e] = keep; touched.add(k)
def narrow(a, b, w):
    "The width of a street between two places, given by their x, where the photos show parking beside it that the map took for street."
    for k in squares(W):
        for r in R.chunk(*k).get('r', []):
            if r['c'] == 'res' and a - 25 < min(r['p'][::2]) and max(r['p'][::2]) < b + .1 and W.p[0][0] < r['p'][0] and all(abs(W.where(*r['p'][i:i + 2])[1]) < 13 for i in range(0, len(r['p']), 2)) and r['w'] > w: r['w'] = w; touched.add(k)
def slim(p, w):
    "Drives of the map whose middle lies inside corners are this wide in the photos."
    K, on = within(p)
    for k in K:
        for q in R.chunk(*k).get('r', []):
            if q['c'] == 'ser' and q['w'] > w and sum(on(*q['p'][i:i + 2]) for i in range(0, len(q['p']), 2)) * 4 > len(q['p']): q['w'] = w; touched.add(k)
def cars(L, a, b, l0, l1, new):
    "Cars parked on one side of a street: the ones the map guessed go, the ones on the painted places of the photos come."
    for k in squares(L):
        c = R.chunk(*k); v = [q for q in c.get('v', []) if not (len(q) == 3 and a < q[0] < b and min(-l1, l0 * -1) - 1e-6 <= L.where(q[0], q[1])[1] <= max(-l1, -l0) + 3)] + [[x, z, y] for x, z, y in new if (math.floor(x / 128), math.floor(z / 128)) == k]
        if v != c.get('v', []): c['v'] = v; touched.add(k)
def resurface(x0, x1, z0, z1):
    "Drives of the map, inside a box, that are paved with concrete in the photos."
    for k in squares(W):
        for r in R.chunk(*k).get('r', []):
            if r['c'] == 'ser' and r['k'] != 'C' and all(x0 < v < x1 for v in r['p'][::2]) and all(z0 < v < z1 for v in r['p'][1::2]): r['k'] = 'C'; touched.add(k)
def pits(at):
    "Openings in the paving for street trees: x, z and half the width of each. A hair-thin slit runs from the opening to the edge of the paving, since a test for what lies in an area looks at its outline alone."
    flat = lambda r: [round(v, 2) for q in r.coords[:-1] for v in q]
    for x, z, r in at:
        S = Point(x, z).buffer(r, quad_segs=2)
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                k = (math.floor(x / 128) + i, math.floor(z / 128) + j); c = R.chunk(*k); out = []
                for q in (c or {}).get('a', []):
                    P = Polygon(list(zip(q['p'][::2], q['p'][1::2]))).buffer(0) if q['k'] in 'CD' or q.get('dw') else None
                    if not P or not P.contains(Point(x, z)): out.append(q); continue
                    n = P.exterior.interpolate(P.exterior.project(Point(x, z))); d = math.dist((x, z), (n.x, n.y)) or 1; e = (n.x + (n.x - x) / d * .1, n.y + (n.y - z) / d * .1)
                    whole = Polygon(P.exterior, [list(zip(h[::2], h[1::2])) for h in q.get('h', [])]).buffer(0); g = whole.difference(S.union(LineString([(x, z), e]).buffer(.03)))
                    out += [{**{o: v for o, v in q.items() if o not in 'ph'}, 'p': flat(m.exterior), **({'h': [flat(h) for h in m.interiors]} if m.interiors else {})} for m in getattr(g, 'geoms', [g]) if m.geom_type == 'Polygon' and m.area > .5]
                if c and out != c.get('a', []): c['a'] = out; touched.add(k)
def within(p):
    "The squares that some map corners reach into, and whether a place lies inside them."
    P = Polygon(list(zip(p[::2], p[1::2]))); x0, z0, x1, z1 = P.bounds
    return [(i, j) for i in range(math.floor(x0 / 128) - 1, math.floor(x1 / 128) + 2) for j in range(math.floor(z0 / 128) - 1, math.floor(z1 / 128) + 2) if R.chunk(i, j)], lambda x, z: P.contains(Point(x, z))
def fell(p):
    "Every tree inside map corners that no photo shows goes."
    K, on = within(p); mine = {(round(t[0], 2), round(t[1], 2)) for t in R.trees}
    for k in K:
        c = R.chunk(*k); t = c.get('t', []); keep = [v for q in range(0, len(t), 5) if (round(t[q], 2), round(t[q + 1], 2)) in mine or not on(t[q], t[q + 1]) for v in t[q:q + 5]]
        if len(keep) != len(t): c['t'] = keep; touched.add(k)
def strip(p, kinds):
    "Furniture of these kinds inside map corners goes, for what the photos show there."
    K, on = within(p)
    for k in K:
        c = R.chunk(*k); keep = [q for q in c.get('p', []) if q[0] not in kinds or not on(q[1], q[2])]
        if len(keep) != len(c.get('p', [])): UNSIGNED.update((q[1], q[2]) for q in c['p'] if q[0] == 'signpost' and q not in keep); c['p'] = keep; touched.add(k)
    if 'nameplate' in kinds:                                                   # and what they say
        f = f'{D}/names.json'; N = json.load(open(f, encoding='utf8')); a = N['at']; b = [v for i in range(0, len(a), 5) if not on(a[i], a[i + 1]) for v in a[i:i + 5]]
        if len(a) != len(b): N['at'] = b; json.dump(N, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
def unbed(x, z):
    "A raised bed of the city's survey that lies at this place goes, where the photos show cars."
    c = R.chunk(math.floor(x / 128), math.floor(z / 128)); keep = [q for q in c.get('a', []) if not (q.get('bd') and Polygon(list(zip(q['p'][::2], q['p'][1::2]))).buffer(0).contains(Point(x, z)))]
    if len(keep) != len(c.get('a', [])): c['a'] = keep; touched.add((math.floor(x / 128), math.floor(z / 128)))
def unbush(p):
    "Hedges and bushes of front yards (tools/pa/photo_bushes.py) with their middle inside map corners go, where round photos show them elsewhere."
    K, on = within(p)
    for k in K:
        c = R.chunk(*k); keep = [q for q in c.get('bu', []) if not on(q[0], q[1])]
        if len(keep) != len(c.get('bu', [])): c['bu'] = keep; touched.add(k)
def reramp(was, to):
    "A curb ramp follows its curb, where the road is wider in the photos than on the map. Both places lie in one square."
    k = tuple(math.floor(v / 128) for v in was)
    for q in R.chunk(*k).get('cr', []):
        if math.dist(q[:2], was) < .1: q[:2] = to; touched.add(k)
def redeck(x, z, w, lm):
    "The road bridge that ends at this place is this wide in the photos, of pale concrete, with these lines; its walls and railings are runs of the plan."
    K = [(math.floor(x / 128) + i, math.floor(z / 128) + j) for i in (-1, 0, 1) for j in (-1, 0, 1)]; D = [(k, d) for k in K for d in (R.chunk(*k) or {}).get('d', []) if d['c'] not in ('foo', 'cyc') and min(math.dist((d['p'][0], d['p'][2]), (x, z)), math.dist((d['p'][-3], d['p'][-1]), (x, z))) < 1]
    ends = [(d['p'][q], d['p'][q + 2], d['w'] / 2 - 1.2) for _, d in D if d['w'] != w for q in (0, -3)]
    for k in K:                                                                 # the sidewalks on both banks still lead to those of the deck
        for r in (R.chunk(*k) or {}).get('r', []):
            for q in (0, len(r['p']) - 2) if r['c'] == 'foo' else ():
                a = next((e for e in ends if abs(math.dist(r['p'][q:q + 2], e[:2]) - e[2]) < .05), None)
                if a: f = (w / 2 - 1.2) / a[2]; r['p'][q:q + 2] = [round(a[0] + (r['p'][q] - a[0]) * f, 2), round(a[1] + (r['p'][q + 1] - a[1]) * f, 2)]; touched.add(k)
    for k, d in D:
        if (d['w'], d.get('lm'), d.get('ct')) != (w, list(lm), 1): d.update(w=w, lm=list(lm), nr=1, ct=1); touched.add(k)
def unpole(was, to):
    "A power pole of the map that no photo shows goes, and its wires run on from the pole at the second place."
    k = tuple(math.floor(v / 128) for v in was); c = R.chunk(*k); p = next((p for p in c.get('p', []) if p[0] in ('pole', 'polelamp') and math.dist(p[1:3], was) < .3), None)
    if not p: return
    c['p'].remove(p); touched.add(k); f = f'{D}/wires.json'; N = json.load(open(f, encoding='utf8')); P = N['poles']; a, b = (min(range(0, len(P), 2), key=lambda i: math.dist(P[i:i + 2], v)) // 2 for v in (was, to)); new = lambda i: (b if i == a else i) - ((b if i == a else i) > a)
    del P[2 * a:2 * a + 2]; q = N['lines']; N['lines'] = [v for i in range(0, len(q), 3) for u in [(new(q[i]), new(q[i + 1]), q[i + 2])] if u[0] != u[1] for v in u]
    for e, n in (('drops', 4), ('cans', 3), ('guys', 3)): N[e][::n] = [new(i) for i in N[e][::n]]
    save(f, N)
def unbridge(x0, z0, x1, z1):
    "A footbridge of the map inside a frame goes, where a gangway is modelled by hand."
    for k in within((x0, z0, x1, z0, x1, z1, x0, z1))[0]:
        c = R.chunk(*k); keep = [d for d in c.get('d', []) if not (x0 < d['p'][0] < x1 and z0 < d['p'][2] < z1)]
        if len(keep) != len(c.get('d', [])): c['d'] = keep; touched.add(k); _ = keep or c.pop('d')
def relot(p, lines, cars):
    "A parking lot inside map corners painted anew: its lines (middle, and the way a car stands), five metres long, and the cars in it."
    K, on = within(p)
    for k in K:
        c = R.chunk(*k); x0, z0 = k[0] * 128, k[1] * 128
        for e, new in (('l', [[round(x - math.cos(t) * -1.325, 2), round(z - math.sin(t) * 1.325, 2), t, 0] for x, z, t in lines if x0 - 3 < x < x0 + 131 and z0 - 3 < z < z0 + 131]), ('v', [[x, z, round(t, 2), m, *([None, *own] if own else [])] for x, z, t, m, *own in cars if (math.floor(x / 128), math.floor(z / 128)) == k])):
            v = [q for q in c.get(e, []) if not on(q[0], q[1])] + new
            if v != c.get(e, []): c[e] = v; touched.add(k)
def rewalk(p, kind):
    "Footpaths of the map inside corners that are of another kind in the photos, or with None are no paths of their own but part of a plaza."
    S = Polygon(list(zip(p[::2], p[1::2])))
    for k in within(p)[0]:
        c = R.chunk(*k); out = []
        for r in c.get('r', []):
            l = LineString(list(zip(r['p'][::2], r['p'][1::2]))) if r['c'] == 'foo' and len(r['p']) > 3 else None
            if not l or r['k'] == kind or l.intersection(S).length < .5: out.append(r); continue
            for g, to in ((l.difference(S), r['k']), (l.intersection(S), kind)): out += [{**r, 'k': to, 'p': [round(v, 2) for q in m.coords for v in q]} for m in getattr(g, 'geoms', [g]) if m.geom_type == 'LineString' and m.length > .4 and to]
        if len(out) != len(c.get('r', [])) or any(a is not b for a, b in zip(out, c.get('r', []))): c['r'] = out; touched.add(k)
def unfenced(p):
    "The map's fences with their middle inside corners go, where the photos show another one."
    K, on = within(p)
    for k in K:
        c = R.chunk(*k); keep = [q for q in c.get('w', []) if not on(sum(q['p'][::2]) / len(q['p'][::2]), sum(q['p'][1::2]) / len(q['p'][1::2]))]
        if len(keep) != len(c.get('w', [])): c['w'] = keep; touched.add(k)
def mown(p, h=0):
    "Brush of the lidar inside map corners goes, where the photos show an open bed, or is this many metres high."
    head, X0, Z0, v = brush(); K, on = within(p); x0, x1, z0, z1 = box(p); n = 0
    for j in range(max(0, int(z0 - Z0) // 2 - 1), min(v.shape[0], int(z1 - Z0) // 2 + 2)):
        for i in range(max(0, int(x0 - X0) // 2 - 1), min(v.shape[1], int(x1 - X0) // 2 + 2)):
            if v[j, i] != round(h * 4) and on(X0 + i * 2 + 1, Z0 + j * 2 + 1): v[j, i] = round(h * 4); n += 1
    if n: unbrush(head, v)
    print(n, 'squares of brush set')
def prune(p):
    "Garden shrubs inside map corners go, where the photos show a bank or a wall without them. garden.bin has squares of 1 m."
    v, X0, Z0 = brush_file.read(f'{D}/garden.bin'); K, on = within(p); x0, x1, z0, z1 = box(p); n = 0
    for j in range(max(0, int(z0 - Z0) - 1), min(v.shape[0], int(z1 - Z0) + 2)):
        for i in range(max(0, int(x0 - X0) - 1), min(v.shape[1], int(x1 - X0) + 2)):
            if v[j, i] and on(X0 + i + .5, Z0 + j + .5): v[j, i] = 0; n += 1
    if n: open(f'{D}/garden.bin', 'wb').write(brush_file.pack(v, X0, Z0))
    print(n, 'squares of garden shrubs taken out')
def unpath(p, kinds):
    "The part of the map's footpaths and trails that lies inside corners goes, where the photos show a whole sidewalk that the ground areas draw."
    S = Polygon(list(zip(p[::2], p[1::2])))
    for k in within(p)[0]:
        c = R.chunk(*k); out = []
        for r in c.get('r', []):
            l = LineString(list(zip(r['p'][::2], r['p'][1::2]))) if r['c'] in kinds and len(r['p']) > 3 else None
            if not l or l.intersection(S).length < .3: out.append(r); continue
            out += [{**r, 'p': [round(v, 2) for q in m.coords for v in q]} for m in getattr(l.difference(S), 'geoms', [l.difference(S)]) if m.geom_type == 'LineString' and m.length > .4]; touched.add(k)
        c['r'] = out
def strollers(L, a, b, lo, hi, to):
    "The ways that people on foot take (walks.json) beside a line, moved to where the photos show the walk: points between `lo` and `hi` from it go to `to`."
    F = f'{D}/walks.json'; J = json.load(open(F, encoding='utf8')); n = 0; N = J['n']
    def move(p):
        nonlocal n
        for i in range(0, len(p), 2):
            x, z = p[i] / 10, p[i + 1] / 10
            if a < x < b:
                d, l = L.where(x, z)
                if lo < l < hi and abs(l - to) > .06: p[i:i + 2] = [round(v * 10) for v in L.on(d, to)]; n += 1
    move(N)
    for e in J['e']:
        if len(e) > 4: move(e[4])
    if n: json.dump(J, open(F, 'w', encoding='utf8'), separators=(',', ':'))
    print(n, 'points of walks moved')
def stroll(a, b, wide, mid):
    "One way of people on foot (walks.json), found by the map places of its two ends, bends through `mid` and is this wide: round trees that stand in the sidewalk."
    F = f'{D}/walks.json'; J = json.load(open(F, encoding='utf8')); N = J['n']; end = lambda i: (N[2 * i] / 10, N[2 * i + 1] / 10); new = [round(v * 10) for q in mid for v in q]
    e = min((e for e in J['e'] if e[2] != 2), key=lambda e: math.dist(end(e[0]), a) + math.dist(end(e[1]), b)); assert math.dist(end(e[0]), a) + math.dist(end(e[1]), b) < 2, ('no such way', a, b)
    if e[3:] != [round(wide * 10), new]: e[3:] = [round(wide * 10), new]; json.dump(J, open(F, 'w', encoding='utf8'), separators=(',', ':'))
def bend(L, a, b, most, w, lm):
    "A road that the map draws with long straight pieces follows its true bends, from the metres `a` to `b` of the line; up to `most` it is this wide and has these painted lines. The way that traffic takes (nav.json) bends with it."
    def curve(p):
        q = [L.where(*p[i:i + 2]) for i in range(0, len(p), 2)]; on = [i for i, (d, l) in enumerate(q) if a - .1 <= d <= b - .5 and abs(l) < 1.6]
        if len(on) < 2 or on != list(range(on[0], on[-1] + 1)) or len(on) < len(q) and not (on[0] == 0 or on[-1] == len(q) - 1): return None, None
        A, B = q[on[0]][0], q[on[-1]][0]; n = max(1, round(abs(B - A) / 4.5)); return [round(v, 2) for v in p[:2 * on[0]]] + [v for i in range(n + 1) for v in L.on(A + (B - A) * i / n, 0)] + p[2 * on[-1] + 2:], (min(A, B), max(A, B), len(on) == len(q))
    for k in squares(L):
        for r in R.chunk(*k).get('r', []):
            if r['c'] != 'sec': continue
            p, on = curve(r['p'])
            if not p: continue
            was = json.dumps(r); r['p'] = p
            if on[2] and on[1] < most + 60: r['w'] = w; r['lm'] = lm; r.pop('pk', None); r.pop('tp', None)
            if json.dumps(r) != was: touched.add(k)
    F = f'{D}/nav.json'; J = json.load(open(F, encoding='utf8')); was = json.dumps(J)
    for e in J['car']['e']:
        if e['c'] == 'sec': p, on = curve(e['p'])
        else: continue
        if p and on[2]: e['p'] = p
    if json.dumps(J) != was: json.dump(J, open(F, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    F = f'{D}/campaign.json'; J = json.load(open(F, encoding='utf8')); was = json.dumps(J)                                              # campaign signs that stood on what is a paved shoulder
    for v in J.values():
        for q in v if isinstance(v, list) else ():
            if isinstance(q, list) and len(q) > 2 and a < L.s_of(q[0]) < b and L.p[0][0] < q[0] < L.p[-1][0]:
                d, l = L.where(*q[:2])
                if v is J.get('big') and d > 100 and abs(l) < 20: q[:2] = L.on(29 if d < 1000 else 35.5, 11)                             # no photo shows a big one farther down: these stand with the boards at the top
                elif 3 < abs(l) < 8.2: q[:2] = L.on(10 if 14.4 < d < 20 else 26.2 if 20 <= d < 25.6 else d, 8.6 if l > 0 else -8.6)     # clear of the lane that leaves there
    if json.dumps(J) != was: json.dump(J, open(F, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
def slender(L, a, b, l0, l1, kinds=(0,), most=99):
    "The map's tall trees of these kinds beside a line are thin alders in the photos, and no higher than `most`."
    for k in squares(L):
        t = R.chunk(*k).get('t', [])
        for q in range(0, len(t), 5):
            if t[q + 3] in (*kinds, *((4,) if most < 99 else ())) and t[q + 2] > 7.5 and a < t[q] < b and l0 < abs(L.where(t[q], t[q + 1])[1]) < l1:
                if any(math.dist(t[q:q + 2], v[:2]) < .6 for v in R.trees): continue
                h = round(min(t[q + 2], most * (.8 + .2 * (int(t[q] * 7) % 10) / 9)), 1); t[q + 2:q + 5] = [h, 4, round(max(1, h * .18), 1)]; touched.add(k)
def widen(L, s, kind, w):
    "The mouth of a side way, found by where it leaves the line, has this paving and is this wide."
    for k in squares(L):
        for r in R.chunk(*k).get('r', []):
            if r['c'] == 'ser' and any(abs(d - s) < 5 and abs(l) < 3 for d, l in (L.where(*r['p'][:2]), L.where(*r['p'][-2:]))) and (r['k'], r['w']) != (kind, w): r['k'], r['w'] = kind, w; touched.add(k)
def surface(p, kind, ways=('ser',), w=None):
    "Service ways (or ways of other classes) inside map corners have this paving in the photos, and are this wide."
    K, on = within(p)
    for k in K:
        for r in R.chunk(*k).get('r', []):
            if r['c'] in ways and (r['k'], r['w']) != (kind, w or r['w']) and on(*r['p'][len(r['p']) // 4 * 2:len(r['p']) // 4 * 2 + 2]): r['k'], r['w'] = kind, w or r['w']; touched.add(k)
def part(kind, *at):
    "Roads that run on past these corners of theirs are cut there into two pieces, so that each piece can have its own lanes."
    for k in {(math.floor(x / 128) + u, math.floor(z / 128) + v) for x, z in at for u in (-1, 0, 1) for v in (-1, 0, 1)}:
        c = R.chunk(*k) or {}; out = []
        for r in c.get('r', []):
            p = r['p']; i = next((i for i in range(2, len(p) - 2, 2) if r['c'] == kind and any(math.dist(p[i:i + 2], q) < .4 for q in at)), None)
            while i: out.append({**r, 'p': p[:i + 2]}); p = p[i:]; i = next((i for i in range(2, len(p) - 2, 2) if any(math.dist(p[i:i + 2], q) < .4 for q in at)), None)
            out.append(r if p is r['p'] else {**r, 'p': p})
        if len(out) != len(c.get('r', [])): c['r'] = out; touched.add(k)
def onto(L, a, b, reach, one=None, kind='ter'):
    "A road that the map draws up to `reach` metres beside its true place follows the line, bends and all, from the metres `a` to `b`: its one-way pieces only (`one` = 1), or only the others (0). The streets and drives that end on it come along, and so does the way that traffic takes (nav.json)."
    K = sorted({(i + u, j + v) for i, j in squares(L) for u in (-1, 0, 1) for v in (-1, 0, 1) if R.chunk(i + u, j + v)}); F = f'{D}/nav.json'; J = json.load(open(F, encoding='utf8')); was = json.dumps(J); N, E = J['car']['n'], J['car']['e']; moved = {}
    mine = lambda r: r['c'] == kind and (one is None or bool(r.get('o')) == bool(one)); ends = {tuple(e) for k in K for r in R.chunk(*k).get('r', []) if not mine(r) for e in (r['p'][:2], r['p'][-2:])} | {tuple(N[i:i + 2]) for i in range(0, len(N), 2)}
    def follow(p):
        q = [L.where(*p[i:i + 2]) for i in range(0, len(p), 2)]; on = [i for i, (d, l) in enumerate(q) if a - .05 <= d <= b + .05 and abs(l) < reach]
        if len(on) < 2 or on[-1] - on[0] != len(on) - 1: return None
        put = lambda i: tuple(p[2 * i:2 * i + 2]) if abs(q[i][1]) < .05 else L.on(q[i][0], 0); moved.update({tuple(p[2 * i:2 * i + 2]): put(i) for i in on})
        at = [(q[i][0], put(i)) for i in on if i in (on[0], on[-1]) or tuple(p[2 * i:2 * i + 2]) in ends]; lo, hi = sorted((at[0][0], at[-1][0]))
        at += [(d, L.on(d, 0)) for n in range(math.ceil(lo / 4.5), math.floor(hi / 4.5) + 1) for d in [n * 4.5] if all(abs(d - e) > 1.6 for e, _ in at)]; at.sort(key=lambda v: v[0], reverse=q[on[0]][0] > q[on[-1]][0])
        return p[:2 * on[0]] + [v for _, e in at for v in e] + p[2 * on[-1] + 2:]
    ways = [(k, r) for k in K for r in R.chunk(*k).get('r', [])]; edges = [(None, e) for e in E]
    for k, r in ways + edges:
        if mine(r):
            p = follow(r['p'])
            if p and (p != r['p'] or k and r['k'] != 'A'): r['p'] = p; touched.add(k); r.update(k='A') if k else None
    for k, r in ways + edges:
        for e in (slice(0, 2), slice(-2, None)):
            v = moved.get(tuple(r['p'][e]))
            if v and list(v) != r['p'][e]: r['p'][e] = list(v); touched.add(k)
        if not k: r['l'] = round(sum(math.dist(r['p'][i:i + 2], r['p'][i + 2:i + 4]) for i in range(0, len(r['p']) - 2, 2)), 1) if any(tuple(r['p'][i:i + 2]) in moved.values() for i in (0, len(r['p']) - 2)) else r['l']
    for i in range(0, len(N), 2): N[i:i + 2] = moved.get(tuple(N[i:i + 2]), N[i:i + 2])
    touched.discard(None)
    if json.dumps(J) != was: json.dump(J, open(F, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    print(len(moved), 'corners of a road moved to its true course')
def crisp(L, kind, lines=None):
    "The edge lines of a road's pieces are shapes instead of paint close by (STRIP of src/regions/pa/lanes.ts); `lines` gives other lines for the metres from and to of a piece."
    for k in squares(L):
        for r in R.chunk(*k).get('r', []):
            if r['c'] != kind or not r.get('lm') and not lines or any(abs(L.where(*q)[1]) > 1.2 for q in (r['p'][:2], r['p'][-2:])): continue
            a, b = (L.where(*q)[0] for q in (r['p'][:2], r['p'][-2:])); m = (lines and lines(min(a, b), max(a, b))) or r.get('lm')
            if lines and m is not r.get('lm') and a > b: m = [v * (-1 if i % 2 else 1) for i, v in enumerate(m)]
            if not m: continue
            m = [10 if i % 2 == 0 and v == 1 else v for i, v in enumerate(m)]
            if r.get('lm') != m: r['lm'] = m; touched.add(k)
def relane(L, kind, lanes, oneway=None):
    "The lanes of a road as the aerial picture shows them, each from, to, width and lines (src/regions/pa/lanes.ts). The road's pieces are cut where the lanes change; with `oneway` only its one-way pieces (1) or only the others (0)."
    for k in squares(L):
        c = R.chunk(*k); out = []
        for r in c.get('r', []):
            p = r['p']; q = [L.where(*p[i:i + 2]) for i in range(0, len(p), 2)]
            if r['c'] != kind or oneway is not None and bool(r.get('o')) != bool(oneway) or any(abs(v[1]) > 1.2 for v in (q[0], q[-1])) or abs(q[0][0] - q[-1][0]) < 1: out.append(r); continue
            back = q[0][0] > q[-1][0]; pts = list(zip([v[0] for v in q], zip(p[::2], p[1::2]))); lo, hi = pts[0 if not back else -1][0], pts[-1 if not back else 0][0]; at = sorted({lo, hi, *(v for a, b, *_ in lanes for v in (a, b) if lo + 1.5 < v < hi - 1.5)})
            if not any(a < hi - 1 and b > lo + 1 for a, b, *_ in lanes): out.append(r); continue
            for a, b in zip(at, at[1:]):
                w, m = next(((w, m) for u, v, w, m in lanes if u - .1 <= (a + b) / 2 <= v + .1), (r['w'], r.get('lm'))); g = [xy for d, xy in pts if a + .3 < d < b - .3]; g = [*(tuple(pts[0 if not back else -1][1]) if a == lo else L.on(a, 0),), *(g[::-1] if back else g), *(tuple(pts[-1 if not back else 0][1]) if b == hi else L.on(b, 0),)]
                n = {**{x: y for x, y in r.items() if x != 'tp' and not (x == 'pk' and w - 2 * y < 3)}, 'w': w, 'p': [v for xy in (g[::-1] if back else g) for v in xy]}
                if m is not None: n['lm'] = [v * (-1 if i % 2 and back else 1) for i, v in enumerate(m)]
                out.append(n)
        if out != c.get('r', []): c['r'] = out; touched.add(k)
def unbroken(*at):
    "Streets that end on a road at these places without a break in its lines: no crossroads for lanes.ts."
    for x, z in at:
        for k in {(math.floor((x + i) / 128), math.floor((z + j) / 128)) for i in (-2, 2) for j in (-2, 2)}:
            for r in (R.chunk(*k) or {}).get('r', []):
                if min(math.dist(r['p'][:2], (x, z)), math.dist(r['p'][-2:], (x, z))) < 2 and (r['c'] != 'pri' or r.get('o')) and not r.get('lt'): r['lt'] = 1; touched.add(k)
def outback(x):
    "The map of brush starts this far west."
    head, X0, Z0, v = brush(); n = max(0, (X0 - x) // 2)
    if n: w, h = v.shape[1], v.shape[0]; unbrush(struct.pack('<4h', X0 - 2 * n, Z0, w + n, h), np.concatenate([np.zeros((h, n), np.uint8), v], axis=1))
STOOD = []
def resign(was, *new):
    "The map's signposts at these places go, plates and all, and the new ones stand where the photos show them: each is x, z, the heading it faces and its plates (kinds of src/regions/pa/roadsigns.ts)."
    for x, z in (*was, *(q[:2] for q in new)):
        for k in {(math.floor((x + i) / 128), math.floor((z + j) / 128)) for i in (-1, 1) for j in (-1, 1)}:
            c = R.chunk(*k) or {}; out = [p for p in c.get('p', []) if p[0] == 'signpost' and math.dist(p[1:3], (x, z)) < .7]
            if out: UNSIGNED.update((p[1], p[2]) for p in out); c['p'] = [p for p in c['p'] if p not in out]; touched.add(k)
    for x, z, yaw, *kinds in new: k = (math.floor(x / 128), math.floor(z / 128)); R.chunk(*k).setdefault('p', []).append(['signpost', x, z, yaw]); STOOD.append([x, z, yaw, *kinds]); touched.add(k)
def culvert(x0, z0, x1, z1):
    "A bridge of the map inside a frame is a pipe under the road in the photos: the road runs on over the ground, which is as high as the deck was."
    for k in within((x0, z0, x1, z0, x1, z1, x0, z1))[0]:
        c = R.chunk(*k); on = lambda x, z: x0 < x < x1 and z0 < z < z1
        for d in [d for d in c.get('d', []) if on(d['p'][0], d['p'][2]) and on(d['p'][-3], d['p'][-1])]:
            p = [v for i in range(0, len(d['p']), 3) for v in (d['p'][i], d['p'][i + 2])]; r = next(r for r in c['r'] if r['c'] == d['c'] and min(math.dist(r['p'][:2], e) for e in (p[:2], p[-2:])) < .3 or r['c'] == d['c'] and min(math.dist(r['p'][-2:], e) for e in (p[:2], p[-2:])) < .3)
            c['r'].append({**r, 'p': p}); c['d'].remove(d); touched.add(k)
        if c.get('d') == []: del c['d']
def restand(kind, was, to):
    "A stop sign, a street's name plate or a power pole of the map stands at another place in the photos; names.json, which holds what a plate says, or wires.json, which holds the wires from pole to pole, follows."
    k, n = ((math.floor(x / 128), math.floor(z / 128)) for x, z in (was, to)); p = next((p for p in R.chunk(*k).get('p', []) if p[0] == kind and math.dist(p[1:3], was) < .3), None)
    if not p: return
    R.chunk(*k)['p'].remove(p); R.chunk(*n).setdefault('p', []).append([kind, *to, *p[3:]]); touched.update((k, n))
    if kind.startswith('pole'):
        f = f'{D}/wires.json'; N = json.load(open(f, encoding='utf8')); i = min(range(0, len(N['poles']), 2), key=lambda i: math.dist(N['poles'][i:i + 2], was)); math.dist(N['poles'][i:i + 2], was) < 1 and (N['poles'].__setitem__(slice(i, i + 2), to), save(f, N))      # some carry no wire
    if kind == 'nameplate':
        f = f'{D}/names.json'; N = json.load(open(f, encoding='utf8')); i = min(range(0, len(N['at']), 5), key=lambda i: math.dist(N['at'][i:i + 2], was)); N['at'][i:i + 2] = to; json.dump(N, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
def retree(p, was, to, grow=1, crown=None, over=0):
    "The map's trees of these kinds inside map corners are of another kind in the photos. `over`: only those taller than this, so that trees which keep their kind are not cut shorter by every run."
    K, on = within(p)
    for k in K:
        t = R.chunk(*k).get('t', [])
        for q in range(0, len(t), 5):
            if t[q + 3] in was and t[q + 2] > over and on(t[q], t[q + 1]) and not any(math.dist(t[q:q + 2], v[:2]) < .6 for v in R.trees): t[q + 2:q + 5] = [round(t[q + 2] * grow, 1), to, round(max(1, t[q + 2] * crown), 1) if crown else t[q + 4]]; touched.add(k)
def railless(x, z):
    "A road's bridge whose railings are in the plan: the deck nearest to a place."
    k = (math.floor(x / 128), math.floor(z / 128)); d = min((d for i in (-1, 0, 1) for j in (-1, 0, 1) for d in (R.chunk(k[0] + i, k[1] + j) or {}).get('d', [])), key=lambda d: abs((d['p'][0] + d['p'][-3]) / 2 - x) + abs((d['p'][2] + d['p'][-1]) / 2 - z))
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for q in (R.chunk(k[0] + i, k[1] + j) or {}).get('d', []):
                if q['p'] == d['p'] and not q.get('nr'): q['nr'] = 1; touched.add((k[0] + i, k[1] + j))
def unsign(*at):
    "Shop signs on poles that the photos show as something else or not at all, with the footing of each."
    F = f'{D}/shopsigns.json'; J = json.load(open(F, encoding='utf8')); near = lambda x, z, d: any(math.dist((x, z), q) < d for q in at); keep = [q for q in J['at'] if not near(q[0], q[1], 1.5)]
    if len(keep) != len(J['at']): J['at'] = keep; json.dump(J, open(F, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    for x, z in at:
        for k in {(math.floor((x + i) / 128), math.floor((z + j) / 128)) for i in (-2, 2) for j in (-2, 2)}:
            c = R.chunk(*k); q = [p for p in c.get('p', []) if p[0] != 'signfoot' or not near(p[1], p[2], 1.6)]
            if len(q) != len(c.get('p', [])): c['p'] = q; touched.add(k)
def unfence(L, k0, h, reach):
    "Railings that the map only knew as `fence` and the photos show as something else."
    for k in squares(L):
        c = R.chunk(*k); w = c.get('w', [])
        keep = [q for q in w if not (q['k'] == k0 and L.p[0][0] < q['p'][0] and min(abs(L.where(q['p'][i], q['p'][i + 1])[1]) for i in range(0, len(q['p']), 2)) < reach)]
        if len(keep) != len(w): c['w'] = keep; touched.add(k)

T = trail(); own(T); roadside_trail.trail(R, T); bare(T, (300, 330), (1830, 1880), (3150, 3172)); unfence(T, 'fence', 0, 9)
H = hook(); own(H, ('bench', 'bin', 'picnic', 'hydrant', 'mailbox', 'maillock', 'mailwhite', 'mailgrey'), 34); M = roadside_spit.roads(R); N, MD = marine(); W = west(); PL = Line([(104, -206), (150, -232), (200, -262)]); HB = Line(list(roadside_beach.WAY)); RA = Line([(-112, -286), (-62, -259), (0, -222), (60, -190)]); TR = roadside_truck.line(); HW, HL, HE, MA, LB = roadside_west101.line(), roadside_west101.loop(), roadside_east101.line(), roadside_angeles.line(), roadside_lauridsen.line(); AF, AB = roadside_airport.lines(); FS = roadside_corner.line(); WAS = {k: json.dumps(R.chunk(*k)) for k in sorted({*squares(H), *squares(M), *squares(N), *squares(W), *squares(PL), *squares(HB), *squares(RA), *squares(TR), *squares(HW), *squares(HL), *squares(HE), *squares(MA), *squares(LB), *squares(AF), *squares(AB), *squares(FS)})}      # M: the road down to the mill. N: the trail beside Marine Drive, MD: the drive
for k in WAS:                                                                                                        # what an earlier run laid on the ground goes first
    c = R.chunk(*k)
    if 'a' in c: c['a'] = [q for q in c['a'] if not q.get('rs')]
    if 'pt' in c: c['pt'] = [q for q in c['pt'] if not H.p[0][0] < q[1][0] < H.p[-1][0] or abs(H.where(*q[1][:2])[1]) > 9]
roadside_spit.spit(R, H); roadside_marine.marine(R, N, MD); roadside_west.drive(R, W); roadside_westend.park(R, W); roadside_ferry.dock(R, W); roadside_pier.pier(R); roadside_pierlot.lot(R); roadside_beach.beach(R, HB); roadside_beach.hotel(R, HB); roadside_beach.forecourt(R); roadside_railroad.avenue(R); roadside_railroad.terminal(R); roadside_truck.truck(R, TR); roadside_west101.highway(R, HW, HL); roadside_east101.highway(R, HE); roadside_angeles.road(R, MA); roadside_lauridsen.road(R, LB); roadside_airport.roads(R, AF, AB); roadside_corner.corner(R, FS)
for q, p in R.shapes:
    for k in WAS:
        if meets(k, p) and [q, p] not in R.chunk(*k).setdefault('pt', []): R.chunk(*k)['pt'].append([q, p])
for m in R.marks:
    c = R.chunk(math.floor(m[1] / 128), math.floor(m[2] / 128)); q = c.setdefault('mk', [])
    if not any(o[0] == m[0] and math.dist(o[1:3], m[1:3]) < 1 for o in q): q.append(m)
for n, a, k in R.edits: {'unbush': unbush, 'redeck': redeck, 'unpole': unpole, 'unbed': unbed, 'reramp': reramp, 'onto': onto, 'part': part, 'culvert': culvert, 'restand': restand, 'relane': relane, 'unbroken': unbroken, 'outback': outback, 'crisp': crisp, 'resign': resign, 'retree': retree, 'railless': railless, 'slim': slim, 'bend': bend, 'slender': slender, 'widen': widen, 'surface': surface, 'unsign': unsign, 'leafy': leafy, 'pave': pave, 'only': only, 'bush': bush, 'ramp': ramp, 'paint': paint, 'ground': ground, 'patch': patch, 'unlawn': unlawn, 'unstall': unstall, 'undrive': undrive, 'cut': cut, 'shoreless': shoreless, 'aside': aside, 'clear': clear, 'unmark': unmark, 'thicket': thicket, 'swap': swap, 'nofence': nofence, 'unstep': unstep, 'narrow': narrow, 'cars': cars, 'pits': pits, 'resurface': resurface, 'strollers': strollers, 'stroll': stroll, 'fell': fell, 'strip': strip, 'unbridge': unbridge, 'rewalk': rewalk, 'relot': relot, 'unpath': unpath, 'unfenced': unfenced, 'mown': mown, 'prune': prune}[n](*a, **k) if n != 'wide' else wide(T, *a)
for k, x, z, yaw, reach in R.props:
    q = (math.floor(x / 128), math.floor(z / 128)); c = R.chunk(*q)
    if k == 'stop': c['p'] = [p for p in c.get('p', []) if p[0] != k or math.dist(p[1:3], (x, z)) > reach]                 # the one an earlier run stood here
    c['p'] = [p for p in c.get('p', []) if p[:3] != [k, x, z]] + [[k, x, z, yaw]]; touched.add(q)
for k, v in WAS.items():
    c = R.chunk(*k)
    for e in ('a', 'pt', 'l'):
        if e in c and not c[e]: del c[e]
    if json.dumps(c) != v: touched.add(k)
PAVED = [(LineString(list(zip(r['p'][::2], r['p'][1::2]))), r['w'] / 2) for c in R.C.values() if c for r in c.get('r', []) if r['c'] == 'cyc']                       # no rock rolls onto the trail
R.stones = [q for q in R.stones if all(l.distance(Point(q[0], q[1])) > w + min(.5, q[4] * .3) for l, w in PAVED)]
AREA = {(i, j) for L in (T, H, M, N, W, PL, HB, RA, TR, HW, HL, HE, MA, LB, AF, AB) for i, j in squares(L)}; mark = lambda x, z: (round(x, 2), round(z, 2)); made = {mark(t[0], t[1]) for t in R.trees}
for k in AREA:                                                                                                       # trees: what an earlier run planted goes first
    c = R.chunk(*k); t = c.get('t', []); keep = [v for q in range(0, len(t), 5) if mark(*t[q:q + 2]) not in made for v in t[q:q + 5]]
    if len(keep) != len(t): c['t'] = keep; touched.add(k)
for x, z, h, kind, crown, room in R.trees:
    if any(l.distance(Point(x, z)) < w + .5 for l, w in PAVED): continue
    q = (math.floor(x / 128), math.floor(z / 128)); near = [t for i in (-1, 0, 1) for j in (-1, 0, 1) for t in [(R.chunk(q[0] + i, q[1] + j) or {}).get('t', [])]]
    if room and any(math.dist(t[i:i + 2], (x, z)) < room for t in near for i in range(0, len(t), 5)): continue
    if not room:                                                                                                       # a tree seen in a photo stands in for the lidar's guess at the same place
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                c = R.chunk(q[0] + i, q[1] + j); t = (c or {}).get('t', []); keep = [v for n in range(0, len(t), 5) if math.dist(t[n:n + 2], (x, z)) > 2.2 or mark(*t[n:n + 2]) in made for v in t[n:n + 5]]
                if len(keep) != len(t): c['t'] = keep; touched.add((q[0] + i, q[1] + j))
    R.chunk(*q).setdefault('t', []).extend([x, z, h, kind, crown]); touched.add(q)
for k in AREA:                                                                                                       # the open lookout at Francis Street was a closed shed on the map (also in `gone` of pa-outlines.json)
    c = R.chunk(*k); n = len(c.get('b', []))
    for b in c.get('b', []):
        if b['i'] in LOOK and any(b.get(q) != v for q, v in LOOK[b['i']].items()): b.update(LOOK[b['i']]); touched.add(k)
        if b['i'] in LOOK and b.get('bk') and b['s'] not in ('store', 'industrial', 'panel'): del b['bk']; touched.add(k)                 # only shops have back walls
    c['b'] = [b for b in c.get('b', []) if b['i'] not in GONE]; touched |= {k} if len(c['b']) != n else set()
J = json.load(open(f'{D}/wires.json', encoding='utf8')); wires = json.dumps(J); poles = {tuple(J['poles'][i:i + 2]): i // 2 for i in range(0, len(J['poles']), 2)}; spans = {(*sorted(J['lines'][i:i + 2]),) for i in range(0, len(J['lines']), 3)}      # power lines of the photos: each pole stands on the map too
def pole_at(x, z):
    q = (math.floor(x / 128), math.floor(z / 128)); c = R.chunk(*q); near = [p for p in c.get('p', []) if p[0] in ('pole', 'polelamp') and math.dist(p[1:3], (x, z)) < 2.5]
    if not near: near = [['pole', x, z, 0]]; c.setdefault('p', []).append(near[0]); touched.add(q)
    k = tuple(near[0][1:3])
    if k not in poles: poles[k] = len(J['poles']) // 2; J['poles'] += k
    return poles[k]
for a, b, kind in R.wires:
    a, b = pole_at(*a), pole_at(*b)
    if (*sorted((a, b)),) not in spans: spans.add((*sorted((a, b)),)); J['lines'] += [a, b, kind]
for i, j in sorted(touched): open(f'{D}/c/{i}_{j}.json', 'w', encoding='utf8').write(json.dumps(R.C[f'{i}_{j}'], separators=(',', ':'), ensure_ascii=False))
d = J['drops']; walls = [Polygon(list(zip(b['p'][::2], b['p'][1::2]))).exterior for k in sorted({(i + a, j + e) for i, j in AREA for a in (-1, 0, 1) for e in (-1, 0, 1)}) for b in (R.chunk(*k) or {}).get('b', [])]          # and the wires to them
keep = [v for i in range(0, len(d), 4) for v in d[i:i + 4] if (math.floor(d[i + 1] / 128), math.floor(d[i + 3] / 128)) not in AREA or any(w.distance(Point(d[i + 1], d[i + 3])) < .3 for w in walls)]
J['drops'] = keep
if json.dumps(J) != wires: save(f'{D}/wires.json', J)
U = json.load(open(f'{D}/uses.json', encoding='utf8')); V = {k: [i for i in v if i not in GONE and USE.get(i, k) == k] + [i for i, u in USE.items() if u == k and i not in v] for k, v in U.items()}                      # their uses go too
if V != U: save(f'{D}/uses.json', V)
DOORS = {(1361, 'Snowcap Imaging & Lab'): dict(x=-2948.05, z=1257.3, nx=1.0, nz=.002)}          # a door that the photos do not show on the wall where the map had its sign
P = json.load(open(f'{D}/pois.json', encoding='utf8')); hung = json.dumps(P); [p.update(DOORS[p['b'], p['n']]) for p in P if (p['b'], p['n']) in DOORS]; Q = [p for p in P if p['b'] not in GONE]; new = [p for p in Q if NAMES.get(p['b'], p['n']) != p['n']]; [p.update(n=NAMES[p['b']]) for p in new]; Q = [p for i, p in enumerate(Q) if p['b'] not in NAMES or not any(o['b'] == p['b'] for o in Q[:i])]
if len(Q) != len(P) or json.dumps(P) != hung: save(f'{D}/pois.json', Q)
S = json.load(open(f'{D}/signs.json', encoding='utf8')); up = {tuple(p[:3]) for i, j in AREA for p in R.chunk(i, j).get('p', [])}; put = [q for q in S['put'] if (math.floor(q[1] / 128), math.floor(q[2] / 128)) not in AREA or tuple(q[:3]) in up]
new = {tuple(q[:2]) for q in STOOD}; at = [q for q in S['at'] if (q[0], q[1]) not in UNSIGNED and (q[0], q[1]) not in new] + STOOD
if len(put) != len(S['put']) or at != S['at']: S['put'], S['at'] = put, at; json.dump(S, open(f'{D}/signs.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)                  # benches the trail's own replace
json.dump(dict(runs=R.runs, things=R.things), open(f'{D}/roadside.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
open(f'{D}/riprap.bin', 'wb').write(b''.join(struct.pack('<4h', round(x * 8), round(z * 8), k << 8 | int(y * 255), round(s * 50)) for x, z, k, y, s in R.stones))
b = open(f'{D}/shore.bin', 'rb').read(); q = [list(struct.unpack('<4h', b[i:i + 8])) for i in range(0, len(b), 8)]                          # the shore's guessed boulders are low rubble where photos show it
for a, e, most in ((500, 900, 1), (900, 1010, .7), (2600, 2760, .8)):
    A, B = T.at(a, 0), T.at(e, 0)
    for r in q:
        if r[2] >> 8 > 2 and A[0] - 5 < r[0] / 8 < B[0] + 5 and -30 < T.where(r[0] / 8, r[1] / 8)[1] < 0 and r[3] > most * 50: r[3] = round(most * 50 * (.55 + .45 * (r[3] % 7) / 6))
for L, a, e, l0, l1 in BARE:
    n = len(q); q = [r for r in q if not a < r[0] / 8 < e or not l0 < L.where(r[0] / 8, r[1] / 8)[1] < l1]; print(n - len(q), 'guessed rocks and logs taken out')
open(f'{D}/shore.bin', 'wb').write(b''.join(struct.pack('<4h', *r) for r in q))
print(len(R.runs), 'runs,', len(R.things), 'things,', len(R.stones), 'rocks,', len(R.props), 'lamps and seats,', len(R.trees), 'trees;', len(touched), 'squares changed')
