"""Puts the windows, doors, garage doors, chimneys and colours that street photos show on the walls of houses and sheds into the map data (BData.op, drawn by src/regions/pa/facades.ts on the house's own siding).
One list for each area of town, tools/regions/openings/<area>.json, made by read_openings.py and review_openings.py. A wall in a list gets nothing made up any more; walls nobody could see stay as they were.
The front door (BData.en) moves to where the photo has it, a shed's way in to its garage door. Run from the repository root after make_porches.py; safe to repeat.   python tools/pa/make_openings.py [area ...]"""
import collections, glob, json, math, sys
import numpy as np
from shapely.geometry import LineString, Point, Polygon

GLASS, WHITE, DARK = '#4a5258', '#e6e3da', '#1d1f22'
ROOFS = {      # roofs the lidar tools could not make out, from the photos: wings as in BData.r; DORMERS on them as in BData.dm
    149: [[-1546.04, -401.17, 10, 6, .538, 6.9, 0, 4.6], [-1541.75, -395.97, 10, 5.2, -1.03, 6.95, 0, 4.6], [-1546.03, -402.39, 19.15, 11.8, .538, 4.4, 1]], 1841: [[-2190.38, -270.94, 11.19, 8.4, .511, 7.0, 0], [-2186.07, -276.48, 5.66, 12.25, .511, 2.55, 2]], 1950: [[-2019.9, -692.91, 11.4, 9.6, .543, 4.7, 0]]}
DORMERS = {1841: [[0, 1, -2.14, 1.9, 3.3, 0, 1., 5.4], [0, 1, 2.46, 1.9, 3.3, 0, 1., 5.4]]}
PHOTO = {int(k): v for k, v in json.load(open('tools/regions/pa-roofs-photos.json', encoding='utf8'))['roofs'].items()}      # the same, measured on the photos: r = wings, dm = all dormers of the house, e = height of its walls
FITTED = {int(k) for f in glob.glob('tools/regions/pa-roofs-south.json') for k in json.load(open(f, encoding='utf8'))['roofs']}      # roofs measured one by one (fit_roofs.py): these stay as they are
ROOFS.update({k: v['r'] for k, v in PHOTO.items() if 'r' in v}); DORMERS.update({k: v['dm'] for k, v in PHOTO.items() if v['dm']})
STUFF = {'brick': ('brick', '#96705f'), 'stone': ('stone', '#8f8c86')}


def wall(b, e):
    p = b['p']; m = len(p) // 2; a, c = p[2 * e:2 * e + 2], (p + p)[2 * e + 2:2 * e + 4]; L = math.dist(a, c); u = ((c[0] - a[0]) / L, (c[1] - a[1]) / L); s = 1 if sum(p[2 * k] * p[(2 * k + 3) % (2 * m)] - p[(2 * k + 2) % (2 * m)] * p[2 * k + 1] for k in range(m)) > 0 else -1; return a, u, (u[1] * s, -u[0] * s), L


def faces(b, e):
    """The faces of a building that look the same way as a wall and go higher than its eave: gable ends and the sides of higher parts, [how far behind the wall, from, to along it, height above b.g at a place along it]."""
    a, u, nn, L = wall(b, e); out = []
    for cx, cz, w, l, t, rh, hip, *m in b['r']['r'] if b['r']['t'] == 'g' else []:
        eave = max(b['e'], m[0] if m else 0); c, s = math.cos(t), math.sin(t)
        for dx, dz, half, side in ((c, s, w / 2, l / 2), (-c, -s, w / 2, l / 2), (-s, c, l / 2, w / 2), (s, -c, l / 2, w / 2)):
            if dx * nn[0] + dz * nn[1] < .97: continue
            back = -((cx + dx * half - a[0]) * nn[0] + (cz + dz * half - a[1]) * nn[1]); mid = (cx + dx * half - a[0]) * u[0] + (cz + dz * half - a[1]) * u[1]; end = (dx, dz) in ((c, s), (-c, -s)) and hip not in (1, 2); high = hip == 5 and (dx, dz) == (s, -c)
            if not -.8 < back < 14 or not (end or high or eave > b['e'] + .25): continue
            way = 1 if -s * u[0] + c * u[1] > 0 else -1      # whether the wing's v runs along the wall or against it
            def top(q, mid=mid, side=side, eave=eave, rh=rh, end=end, hip=hip, high=high, way=way):
                if not end: return rh if high else eave
                v = (q - mid) / side * way; t = max(0, 1 - abs(v))
                return eave + (rh - eave) * max(0, min(1, {3: 1 - .3 * abs(v) / .62 if abs(v) < .62 else .7 * t / .38, 4: min(t, .55), 5: .5 - v / 2}.get(hip, t)))
            out.append((max(0, round(back, 2)), mid - side, mid + side, top))
    return sorted(out, key=lambda q: q[0])


def panes(w, h, nw, nh, foot):
    """Panes across and up where nobody noted them: sliders in wide ones, sashes in tall ones."""
    if nw: return nw, max(1, nh)
    return (3, 1) if w / h > 2.3 and w > 2 else (2, 1) if w > h * 1.15 and w > .8 else (1, 2) if h > w * 1.25 and h > .8 and foot > .3 else (1, 1)


def calm(h, much=.2):
    """A wall colour a little greyer where it is strong: the game lights walls more evenly than the sky does."""
    c = [int(h[j:j + 2], 16) for j in (1, 3, 5)]; m = sum(c) / 3; k = 1 - much * min(1, max(0, (max(c) - min(c)) / max(c) - .12) / .15) if max(c) else 1; return '#' + ''.join(f'{round(m + (v - m) * k):02x}' for v in c)


def gapes(col):
    """Whether a garage was seen standing open: nothing but dark in it."""
    words = (col or '').split('.'); hue = next((q for q in words if q[:1] == '#'), None); return max(int(hue[q:q + 2], 16) for q in (1, 3, 5)) < 0x30 if hue else 'black' in words


def bay(b, a, u, nn, x, y, taken):
    """How far in one can drive between x and y of a wall before the other side of the building, or before another open bay of it; None where that is hardly a step."""
    P = Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(0); at = lambda s, o: (a[0] + u[0] * s - nn[0] * o, a[1] + u[1] * s - nn[1] * o)
    for k in range(26, 5, -1):
        q = Polygon([at(x, .02), at(y, .02), at(y, k / 4 + .12), at(x, k / 4 + .12)])
        if q.difference(P).area < .05 * (y - x) and all(q.intersection(t).area < .02 for t in taken): taken.append(q); return k / 4


def room(x, y, hi, far, b, frame):
    """An open garage or carport: the wall is left out there, and one can look and walk in (O in facades.ts), with a frame round it."""
    r = lambda *v: [round(q, 2) if isinstance(q, float) else q for q in v]; x, y, hi = float(x), float(y), float(hi); inside = '#' + ''.join(f'{round(int(b["c"][q:q + 2], 16) * .62 + 14):02x}' for q in (1, 3, 5))
    return [r('O', x, y, 0, hi, inside, far, 1)] + [r('B', p, q, 0, h, frame, 'plaster', 0, .07) for p, q, h in ((x - .1, x, hi + .1), (y, y + .1, hi + .1))] + [r('B', x - .1, y + .1, hi, hi + .1, frame, 'plaster', 0, .07)]


def draw(k, a, c, lo, hi, col, nw, nh, b, frame):
    """One opening as pieces of facades.ts."""
    r = lambda *v: [round(q, 2) if isinstance(q, float) else q for q in v]; w = c - a; own = b['c']; words = (col or '').split('.'); hue = next((q for q in words if q[:1] == '#'), None)
    if k in 'WP': return [r('W', a, c, lo, hi, hue or frame, *(panes(w, hi - lo, nw, nh, lo) if k == 'W' else (nw or 2, nh or 1)), GLASS)]
    if k == 'D':
        tone = hue or (own if 'wall' in words else WHITE); g = [1] if 'glass' in words or 'lit' in words else []; return [r('D', a, c, lo, hi, tone, *g)] if w < 1.35 else [r('D', a, a + w / 2 - .03, lo, hi, tone, *g), r('D', a + w / 2 + .03, c, lo, hi, tone, *g)]
    if k == 'G':
        if gapes(col): return [r('P', a, c, lo, hi, DARK, 'stucco', .035)] + [r('B', x, y, lo, h, frame, 'plaster', 0, .07) for x, y, h in ((a - .1, a, hi + .1), (c, c + .1, hi + .1))] + [r('B', a - .1, c + .1, hi, hi + .1, frame, 'plaster', 0, .07)]
        if 'glass' in words: return [r('W', a, c, lo, hi, frame, max(2, round(w / .8)), 4, GLASS)]
        return [r('U', a, c, lo, hi, hue or (own if 'wall' in words else WHITE), max(1, round(w / 1.2)), 4 if hi - lo < 2.9 else 5, int('lit' in words))]
    if k == 'S': return [r('B', a, c, lo, hi, hue or '#26282b', 'planks', 0, .05)]
    if k == 'C': m, t = STUFF.get(words[0], ('stucco', own) if words[0] == 'wall' else ('stucco', hue) if hue in (WHITE, own) else ('brick', hue or '#96705f')); return [r('B', a, c, min(lo, 0.) if lo < .5 else lo, hi, t, m, 0, .45)]
    if k == 'R': return [r('T', a, c, max(0., lo) if lo > .3 else 0., hi, '#8f8c86', 1)] if words[0] == 'stone' and c - a > .4 else [r('P', a, c, 0 if lo < .4 else lo, hi, *((hue, words[1] if len(words) > 1 else 'siding') if hue else STUFF.get(words[0], STUFF['brick'])[::-1]), .025)]
    if k == 'B': return [r('P', a, c, 0 if lo < .2 else lo, hi, hue or '#8a5f3d', 'planks' if hue in ('#6b4a34', '#8a5f3d') else 'plaster', .04)]
    if k == 'L': return [r('B', a - .06, a + .06, lo - .12, lo + .12, '#2b2d30', 'metal', 0, .16)]
    if k == 'A': return [r('B', a, c, lo, hi, '#c9c9c2', 'metal', 0, .28)]
    if k == 'V': return [r('B', a, c, lo, hi, '#a9aba8', 'metal', 0, .05)]
    return []


def main():
    M = json.load(open('public/data-pa/world.json', encoding='utf8')); H = np.fromfile('public/data-pa/terrain.bin', '<u2').reshape(M['h'], M['w'])
    def ground(x, z): a, c = (x - M['x0']) / M['cell'], (z - M['z0']) / M['cell']; i, j = int(a), int(c); p, q = a - i, c - j; h = H[j:j + 2, i:i + 2] * M['hs'] + M['hmin']; return float((h[0, 0] * (1 - p) + h[0, 1] * p) * (1 - q) + (h[1, 0] * (1 - p) + h[1, 1] * p) * q)
    J = [json.load(open(f'tools/regions/openings/{a}.json', encoding='utf8')) for a in sys.argv[1:] if a[0] != '-'] if len(sys.argv) > 1 else [json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('tools/regions/openings/*.json'))]; n = collections.Counter(); LOST = []; W = collections.defaultdict(dict); K = {}; WAY = collections.defaultdict(dict)      # the wall and place where somebody saw the way in
    POSTS = {i for j in J for i in j.get('posts', [])}      # roofs on posts with nothing under them, seen in a photo
    for i, k, e, *q in json.load(open('tools/regions/pa-porches.json', encoding='utf8'))['found']:
        if k in 'HPQF': WAY[i] = {e: (q[0] - 1.3, q[0] + 1.3) if k == 'H' else q[:2]}
    for j in J:
        K.update(j['colours'])
        for k, v in j['walls'].items(): b, e = map(int, k.split(':')); W[b][e] = v
    PW = 'tools/regions/pa-walls.json'; PAINT = json.load(open(PW, encoding='utf8'))      # and the list wall_colors.py goes by
    HW = 'tools/regions/pa-house-walls.json'; head = open(HW, encoding='utf8').read().split('"walls"')[0]; CLAD = json.load(open(HW, encoding='utf8'))['walls']      # the list make_walls.py goes by: kept in step
    C = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob('public/data-pa/c/*.json'))}; road = lambda c: [LineString(list(zip(q['p'][::2], q['p'][1::2]))) for q in c.get('r', []) if len(q['p']) > 3]
    for f, c in C.items():
        R = None
        for b in c.get('b', []):
            i = b['i']
            if str(i) in K and not b.get('fa') and not b.get('mo'): t = K[str(i)]; b['c'] = calm(t['c']) if 'c' in t else b['c']; PAINT.update({str(i): b['c']} if 'c' in t else {}); b.update({'tr': t['f']} if t.get('f') else {}); m = {'brick': {'mt': 'brick'}, 'stucco': {'sd': 2}, 'up': {'sd': 1}}.get(t.get('m'), {}); b.update(m); b.pop('mt', None) if 'sd' in m else None; CLAD[str(i)] = [b['mt'], b['c']] if b.get('mt') else b['sd'] if 'sd' in m or str(i) in CLAD else None; n['buildings in their colour'] += 1
            if i in POSTS: b['s'] = 'canopy'; [b.pop(q, None) for q in ('op', 'en', 'po', 'dc')]; n['roofs on posts'] += 1; continue      # a carport with no walls at all
            if i not in W or b.get('fa') or b.get('mo') or b.get('gh') or b['s'] not in ('house', 'shed'): b.pop('op', None) if i in W else None; continue
            for q in ('dc', 'op'): b.pop(q, None)
            m = len(b['p']) // 2; frame = K.get(str(i), {}).get('f', WHITE); home = b['s'] == 'house'; V = {e: v for e, v in W[i].items() if e < m and wall(b, e)[3] >= .9}; en = b.get('en') or []; main_ = next((q for q in en if q[4]), en[0] if en else None)
            on = lambda q, e: (lambda a, u, nn, L: abs((q[0] - a[0]) * u[1] - (q[1] - a[1]) * u[0]) < .4 and -.1 < (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1] < L + .1 and q[2] * nn[0] + q[3] * nn[1] > .9)(*wall(b, e)); here = next((e for e in range(m) if main_ and on(main_, e)), None)
            def to(e, at): a, u, nn, L = wall(b, e); at = min(L - .6, max(.6, at)); return [round(a[0] + u[0] * at, 3), round(a[1] + u[1] * at, 3), round(nn[0], 3), round(nn[1], 3)]
            along = lambda e: (main_[0] - wall(b, e)[0][0]) * wall(b, e)[1][0] + (main_[1] - wall(b, e)[0][1]) * wall(b, e)[1][1]
            # the way in: the door the photos show, best where the map already had one or under the porch
            skip = None; po = b.get('po')
            if main_:
                D = [(e, p) for e, v in V.items() for p in v['o'] if (p[0] == 'D' and p[3] < (2.3 if e in WAY[i] else 1.9) + (.6 if po and e == po[0] and po[1] < (p[1] + p[2]) / 2 < po[2] else 0) and p[4] - p[3] < 3 if home else p[0] in 'GD')]
                def worth(q): e, p = q; near = min([abs(p[1] - g[2]) if p[1] > g[1] else abs(g[1] - p[2]) for g in V[e]['o'] if g[0] == 'G'] + [9]); s = WAY[i].get(e, (9, 0)); return (3 if e == here else 0) + (4 if s[0] < (p[1] + p[2]) / 2 < s[1] else 0) + (3 if po and e == po[0] and po[1] < (p[1] + p[2]) / 2 < po[2] else 0) - (1.5 if near < 1.2 else 0) - abs((p[1] + p[2]) / 2 - along(e)) * (.05 if e == here else 0) - (V[e]['eye'][1] / 40) + (0 if home or p[0] != 'G' else 4) - (9 if home and wall(b, e)[3] < 4 else 0)
                sure = next((e for e, v in V.items() if v.get('way')), None); D = [q for q in D if q[0] == sure] if sure is not None else D      # the reader of the photo says it is on this wall
                dark = home and sure is None and po and po[0] in V and here == po[0] and here in WAY[i] and D and not any(e == here for e, _ in D)      # the door in the porch can't be made out; one seen on another wall is a second door
                if dark: n['front doors in a dark porch, with a second door elsewhere'] += 1
                elif D and (best := max(D, key=worth)) and worth(best) > -5:
                    e, p = best; new = to(e, (p[1] + p[2]) / 2)
                    if home: skip = p; words = (p[5] or WHITE).split('.'); b['dc'] = [next((q for q in words if q[0] == '#'), b['c'] if 'wall' in words else WHITE), int('lit' in words or 'glass' in words)]
                    b['en'] = [new + [2 if e == sure else 1 if home else main_[4]]] + [q for q in en if q is not main_]; n['front doors where the photo has them' if home else 'garages opened where the photo shows it'] += 1
                elif home and here in V and here in WAY[i]:      # its door was taken for a window, or stands in the dark
                    at = along(here); skip = next((p for p in V[here]['o'] if p[0] == 'W' and p[1] - .4 < at < p[2] + .4 and p[2] - p[1] < 1.3), None)
                    if skip: b['en'] = [to(here, (skip[1] + skip[2]) / 2) + [1]] + [q for q in en if q is not main_]
                    n['front doors under the roof that was seen'] += 1
                elif here in V and V[here].get('hid', 0) < .3:      # it is on a side nobody saw
                    free = [e for e in range(m) if e not in V and wall(b, e)[3] >= (4 if home else 2.4)]
                    if free:
                        if home or not c.get('r'): e = max(free, key=lambda e: wall(b, e)[3])
                        else: R = R or road(c); e = min(free, key=lambda e: (lambda a, u, nn, L: min(q.distance(Point(a[0] + u[0] * L / 2 + nn[0], a[1] + u[1] * L / 2 + nn[1])) for q in R))(*wall(b, e)))
                        b['en'] = [to(e, wall(b, e)[3] * .5) + [main_[4]]] + [q for q in en if q is not main_]; n['ways in moved to a side not seen'] += 1
                    elif home:      # between the windows
                        L = wall(b, here)[3]; O = [p for p in V[here]['o'] if p[0] in 'WGDP' and p[3] < 2.2]; at = min((abs(x - along(here)), x) for x in np.arange(.7, L - .65, .1) for s in [min([max(p[1] - x, x - p[2]) for p in O] + [9])] if s > .55 or x == .7)[1]; b['en'] = [to(here, at) + [1]] + [q for q in en if q is not main_]; n['front doors between the windows'] += 1
            if 'e' in PHOTO.get(i, {}): b['e'] = PHOTO[i]['e']
            if i in ROOFS: b['r'] = dict(t='g', r=[list(q) for q in ROOFS[i]]); b['tp'] = max(q[5] for q in ROOFS[i]); b.pop('dm', None); b.update({'dm': DORMERS[i]} if i in DORMERS else {})
            elif i in PHOTO: b.pop('dm', None); b.update({'dm': DORMERS[i]} if i in DORMERS else {})
            for e, v in V.items():      # a window high up in the end of a hipped wing: it is a gable
                a, u, nn, L = wall(b, e); up = b['g'] - ground(a[0] + u[0] * L / 2 + nn[0], a[1] + u[1] * L / 2 + nn[1])
                for r in b['r']['r'] if b['r']['t'] == 'g' else []:
                    c_, s_ = math.cos(r[4]), math.sin(r[4]); eave = max(b['e'], r[7] if len(r) > 7 else 0); k = 1 if c_ * nn[0] + s_ * nn[1] > 0 else -1; x, z = r[0] + k * c_ * r[2] / 2 - a[0], r[1] + k * s_ * r[2] / 2 - a[1]
                    if r[6] == 1 and i not in FITTED and k * (c_ * nn[0] + s_ * nn[1]) > .97 and -1 < -(x * nn[0] + z * nn[1]) < 2.5 and any(p[0] == 'W' and p[3] > 2.8 and p[4] > eave + up + .35 and abs((p[1] + p[2]) / 2 - x * u[0] - z * u[1]) < r[3] * .3 for p in v['o']): r[6] = 0; n['hips that are gables'] += 1
            op = {}; BAYS = []
            for e, v in sorted(V.items()):
                a, u, nn, L = wall(b, e); base = sorted(ground(a[0] + u[0] * L * (k + .5) / 9 + nn[0], a[1] + u[1] * L * (k + .5) / 9 + nn[1]) for k in range(9))[4]; deep = collections.defaultdict(list); up = b['g'] - base; F = faces(b, e)
                high = lambda q: up + max([b['e'] - (.04 if b['r']['t'] == 'g' and b['s'] == 'house' else -.12)] + [f(q) for d, x, y, f in F if d < .12 and x - .1 < q < y + .1])
                stair = next((q[3] for q in v['o'] if q[0] == 'D' and .9 < q[3] < 2.9 and po[1] < (q[1] + q[2]) / 2 < po[2]), 0) if po and e == po[0] else 0      # a porch at the top of a flight of steps, which stands at the ground here: all that is on it comes down with it
                for p in v['o']:
                    if p is skip: continue
                    if p[0] == 'Y':      # the triangle of each gable end over this wall, in its own colour
                        for g, f0, f1, hf in F:
                            lo, hi = hf(f0) + up, hf((f0 + f1) / 2) + up
                            if g < 1.5 and hi - lo > .5 and abs(hf((3 * f0 + f1) / 4) + up - (lo + hi) / 2) < .05: d = 0 if g < .12 else g; words = p[5].split('.'); deep[d].insert(0, ['Y', round(f0 + .03, 2), round(f1 - .03, 2), round(lo + .03, 2), round(hi - .03, 2), words[0], round((f0 + f1) / 2, 2), words[1] if len(words) > 1 else 'siding', .05]); n['gables in their own colour'] += 1
                        continue
                    if stair and p[0] in 'WDP' and p[3] > stair - .2 and p[4] < stair + 2.9 and po[1] < (p[1] + p[2]) / 2 < po[2]: p = [*p[:3], round(p[3] - stair, 2), round(p[4] - stair, 2), *p[5:]]; n['brought down with their porch'] += 1
                    top = high
                    k, x, y, lo, hi, col, nw, nh = (p + [0, 0])[:8]; col = col or None; rec = po and e == po[0] and po[1] < (x + y) / 2 < po[2] and (lo + hi) / 2 < 2.5 + max(0, main_ and up or 0) and k in 'WDPGSBRL'
                    d = po[3] if rec else 0; E = v['eye']; push = lambda d: (lambda t: (E[0] + (x - E[0]) * t, E[0] + (y - E[0]) * t, E[2] + (lo - E[2]) * t, E[2] + (hi - E[2]) * t))((E[1] + d) / E[1])
                    if k in 'WDPS' and not rec and hi > min(top(x + .05), top(y - .05)) + .15:       # on a gable or a higher part that stands back from the wall
                        rim = min(top(x + .05), top(y - .05))
                        for g, f0, f1, hf in F:
                            q = push(g)
                            if g >= .12 and min(q[1], f1) - max(q[0], f0) > .45 * (q[1] - q[0]): w = min(q[1] - q[0], f1 - f0 - .1); at = min(f1 - w - .05, max(f0 + .05, q[0])); q = (at, at + w, *q[2:])
                            else: continue
                            if q[2] < rim - .1:      # its foot is behind the wall in front: it stays on that wall, or stands above it
                                if (q[2] + q[3]) / 2 < rim or q[3] < rim + .5: n['on the wall in front'] += 1; break
                                q = (q[0], q[1], rim + .06, q[3])
                            if q[3] < min(hf(q[0]), hf(q[1])) + up + 1: d = g; x, y, lo, hi = q; top = lambda z, hf=hf: hf(z) + up; n['on a part that stands back'] += 1; break
                    if rec:      # seen on the front, but it is on the wall behind the porch
                        x, y, lo, hi = push(d); x, y = max(po[1] + .1, x), min(po[2] - .1, y)
                        if y - x < .3: n['lost behind a porch'] += 1; continue
                    if k in 'GDP' and not rec:      # its foot is often behind a hedge or a car: down to the ground, or as tall as doors are
                        foot = max(0., ground(a[0] + u[0] * (x + y) / 2 + nn[0], a[1] + u[1] * (x + y) / 2 + nn[1]) - base); foot = 0. if foot < .25 else round(foot, 2)
                        if k == 'G' and lo < 1.7 or lo < foot + .35: lo = foot
                        if hi - lo < 1.8: lo = max(foot, hi - 2.); hi = max(hi, lo + 1.95)
                    pf = next((q for q in b.get('pf', []) if q[0] == e and q[5] < 3 and q[1] - .2 < (x + y) / 2 < q[2] + .2), None)
                    if pf and k in 'WPD':      # under a porch, or over its roof: not through it
                        ceil = up + .1 + min(1.05, max(0, b['e'] - (2.95 if b.get('hd') else 2.6) - (max(1, b['f']) - 1) * 2.7 - .1)) + 2.38; ridge = ceil + .25 + pf[6] * (1 if pf[5] else max(.3, 1 - abs((x + y) / 2 - (pf[1] + pf[2]) / 2) / (pf[2] - pf[1]) * 2))
                        if (lo + hi) / 2 < ceil + .2: by = max(0, hi - ceil); lo, hi = max(min(lo, .5), lo - by), hi - by
                        elif lo < ridge: hi = min(hi + min(.5, ridge - lo), min(top(x + .05), top(y - .05)) - .08); lo = min(ridge, hi - .3); n['windows raised over the roof of a porch'] += 1
                    if k in 'WDPG':
                        cap = min(top(x + .05), top(y - .05)) - .08; over = hi - cap
                        if over > 0: by = min(over, 1., max(0, lo - .25)) if k == 'W' else 0; lo, hi = lo - by, min(cap, hi - by); n['openings lowered to fit under the roof'] += 1
                        if hi - lo < (.35 if k == 'W' else 1.4) or y - x < .25: n['openings above the roof, left out'] += 1; LOST.append((i, e, p, round(over, 1))); continue
                    if k in 'RSBAV': hi = min(hi, max(top(x + .05), top(y - .05), up + b['e']) - .02); lo = min(lo, hi - .1)
                    if k == 'C': hi = min(hi, max(top((x + y) / 2) + 1.2, b['tp'] + up + .6)) if hi > top((x + y) / 2) - .8 else hi
                    if k in 'WDPGSRBAV' and y - x < .1: continue
                    if k in 'RB' and main_ and on(b['en'][0] if home else main_, e) and lo < 1.9:      # room for the front door, which is not in the list
                        q = b['en'][0]; at = (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1]; cut = [(x, min(y, at - .6)), (max(x, at + .6), y)] if x < at + .6 and y > at - .6 else [(x, y)]
                    else: cut = [(x, y)]
                    for x, y in cut:
                        if k == 'G' and not d and lo < .35 and gapes(col) and (far := bay(b, a, u, nn, x, y, BAYS)): deep[d].extend(room(x, y, hi, far, b, frame)); n['garages and carports that stand open'] += 1; continue
                        if y - x > .12: deep[d].extend(draw(k, float(x), float(y), float(lo), float(hi), col, nw, nh, b, frame))
                    n[k] += 1
                for P in deep.values():      # two windows moved onto one narrow end
                    P = sorted((q for q in P if q[0] == 'W'), key=lambda q: q[1])
                    for p, q in zip(P, P[1:]):
                        if p[2] > q[1] - .04 and p[3] < q[4] and q[3] < p[4] and p[2] < q[2]: m_ = (max(p[1] + .3, q[1]) + min(p[2], q[2] - .3)) / 2; p[2], q[1] = round(m_ - .06, 2), round(m_ + .06, 2)
                order = lambda P: sorted(P, key=lambda q: 'TPBSUDW'.find(q[0]) if q[0] in 'TP' else 3)
                op[str(e)] = order(deep.pop(0, [])) + [q for d, Q in sorted(deep.items()) for q in [['N', 0, round(L, 2), 0, 1, '', d]] + order(Q)]; n['walls'] += 1
            b['op'] = op; n['houses' if home else 'sheds'] += 1
        s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
        if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
    open(HW, 'w', encoding='utf8').write(head + '"walls":{\n' + ',\n'.join(f'"{k}":{json.dumps(v)}' for k, v in sorted(CLAD.items(), key=lambda q: int(q[0])) if v is not None) + '\n}}\n')
    json.dump({int(k): v for k, v in PAINT.items()}, open(PW, 'w'), separators=(',', ':'), sort_keys=True)
    if '-v' in sys.argv: [print(*q) for q in LOST]
    print(', '.join(f'{v} {k}' for k, v in n.items()))


if __name__ == '__main__': main()
