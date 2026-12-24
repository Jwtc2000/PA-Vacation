"""Clears what the lidar and the outlines got wrong along Port Angeles harbour, so that the things src/regions/pa/works/ builds there stand on clean ground.
The laser cannot tell a pile of logs, a crane or a moored boat from a tree, so firs grew in the log yards, on the piers and out of the water; the marina's floating docks are
an outline like any building's and stood there as concrete walls; and its boathouses were drawn as houses with doors. This takes the trees and those walls out, writes the boathouses'
measured outlines to src/regions/pa/works/sheds.json, and turns the slabs under the yards into gravel and asphalt.
Run from the repository root after fill_woods.py and before far_woods.py; safe to repeat. Needs numpy, shapely and opencv.   python3 tools/pa/make_waterfront.py"""
import glob, json, math
import cv2, numpy as np
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union
from shapely.prepared import prep

D, SHEDS = 'public/data-pa/', 'src/regions/pa/works/sheds.json'
DOCKS = {3092426, 3631625}   # the east half of the marina, floats and all, as one outline; the west pier on Ediz Hook the same way
# the closed paper mill's blocks and tanks, which the map had as houses with windows; works/mill.ts draws them
WORKS = {*range(23, 29), 1455, 1456, *range(1994, 2014), 8174, 8703, 3743081, 3177425, 3975580}
# outlines that were never houses: containers and a crane on the terminal, a boat on its stand, and the steel roof over the ferry's lanes
BOXES = {4272, 4273, 4274, 4275, 1004917, 1234}
# halls and sheds of sheet metal, which have no rows of windows, and their paint (a guess)
HALLS = {1334: '#b4bbbc', 1335: '#bcc4c6', 1336: '#a9b1b0', 1337: '#b9bfbc', 1342: '#aab0ad', 4709: '#b3b7b1', 1538658: '#b0b3ad', 1557485: '#b0b3ad'}
# a shop sign hangs on this one, so it keeps its front
SIGNED = {1557485}
# Terminal 1's deck, as in works/yardplan.ts
TERMINAL = Polygon([(-888.5, -720.9), (-766, -750.9), (-688, -770), (-638, -782.2), (-560.4, -801.2), (-556.9, -790.4), (-638, -770.9), (-677.9, -761.4), (-669.5, -728.4), (-766, -704.9), (-818.3, -692.2), (-817.4, -687.2), (-887.7, -670.4)])
# No tree stands in these on the aerial photograph. Metres, x east and z south.
YARD = Polygon([(-2400, -1700), (-2290, -1705), (-2170, -1500), (-1890, -1150), (-1925, -1040), (-2110, -1040), (-2250, -1120), (-2345, -1190), (-2225, -1330), (-2392, -1640)])
MILL = Polygon([(-2880, -1840), (-2700, -1755), (-2580, -1800), (-2490, -1808), (-2250, -1890), (-2250, -2110), (-2330, -2115), (-2600, -1990), (-2880, -1860)])
BARE = [YARD, MILL, Polygon([(-1620, -905), (-1130, -650), (-1130, -590), (-1290, -590), (-1400, -560), (-1460, -640)]), Polygon([(-1080, -650), (-1030, -672), (-915, -672), (-915, -598), (-960, -560), (-1015, -560), (-1035, -600), (-1080, -618)]),
        # the Coast Guard station: its radio mast, a flagpole, a lamp and the trailers by the runway
        Polygon([(1415, -2415), (1510, -2430), (1500, -2415), (1430, -2398)]), Polygon([(1425, -2480), (1435, -2480), (1435, -2470), (1425, -2470)]), Polygon([(900, -2540), (945, -2540), (945, -2518), (900, -2518)])]
MARINA = Polygon([(-1930, -1010), (-1640, -905), (-1580, -800), (-1650, -745), (-1930, -930)])
PORT = Polygon([(-1150, -900), (-500, -900), (-500, -430), (-1150, -430)])

W = json.load(open(D + 'world.json')); T = np.fromfile(D + 'terrain.bin', '<u2').reshape(W['h'], W['w'])
ground = lambda x, z: T[min(max(round((z - W['z0']) / W['cell']), 0), W['h'] - 1), min(max(round((x - W['x0']) / W['cell']), 0), W['w'] - 1)] * W['hs'] + W['hmin']
poly = lambda p: Polygon(np.array(p).reshape(-1, 2)).buffer(0)


def tidy(town):
    """Forgets the removed outlines where other files name them: the building types and the power lines' last spans."""
    U = json.load(open(D + 'uses.json')); V = {k: [i for i in v if i in town] for k, v in U.items()}
    if V != U: json.dump({k: v for k, v in V.items() if v}, open(D + 'uses.json', 'w'), separators=(',', ':'))
    L = json.load(open(D + 'wires.json')); d = L['drops']; spans = [d[i:i + 4] for i in range(0, len(d), 4)]; P = [Polygon(np.array(b['p']).reshape(-1, 2)).exterior for b in town.values() if MILL.buffer(30).contains(Point(b['p'][:2]))]
    off = lambda p: MARINA.contains(p) and ground(p.x, p.y) < W['lake'] or MILL.contains(p) and all(q.distance(p) > .3 for q in P); dry = [q for q in spans if not off(Point(q[1], q[3]))]
    if len(dry) < len(spans): L['drops'] = [v for q in dry for v in q]; json.dump(L, open(D + 'wires.json', 'w'), separators=(',', ':'))


def dig():
    """Terminal 1 is a deck on piles, not a bank of earth. The ground keeps a core under the deck, for whatever drives there, and the sea comes in under its edges."""
    n = 0; x0, z0, x1, z1 = TERMINAL.bounds; edge = TERMINAL.exterior
    for j in range(int((z0 - 24 - W['z0']) / W['cell']), int((z1 + 4 - W['z0']) / W['cell'])):
        for i in range(int((-866 - W['x0']) / W['cell']), int((x1 + 24 - W['x0']) / W['cell'])):
            p = Point(W['x0'] + i * W['cell'], W['z0'] + j * W['cell']); d = edge.distance(p); inside = TERMINAL.contains(p)
            if not inside and (d > 22 or p.y > -665 - (p.x + 866) * -.45 - 8): continue      # not the beach behind it
            h = 4.8 if inside and d > 6 else -3.5; v = round((h - W['hmin']) / W['hs'])
            if T[j, i] > v: T[j, i] = v; n += 1
    if n: T.tofile(D + 'terrain.bin')
    print(n, 'points of ground dug out')


def main():
    files = {f: json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(D + 'c/*.json'))}; sheds = []; dirty = set(); trees = gone = areas = 0
    piers = prep(unary_union([poly(a['p']) for d in files.values() for a in d.get('a', []) if a['k'] == 'J'])); bare = prep(unary_union(BARE))
    for f, d in files.items():
        t = np.array(d.get('t', []), float).reshape(-1, 5)
        if len(t):
            keep = [not (bare.contains(Point(q[:2])) or piers.contains(Point(q[:2])) or (q[1] < 400 and ground(q[0], q[1]) < W['lake'] + .1)) for q in t]
            if not all(keep): trees += len(t) - sum(keep); raw = d['t']; d['t'] = [v for i, k in enumerate(keep) if k for v in raw[i * 5:i * 5 + 5]]; dirty.add(f)
        left = []
        for b in d.get('b', []):
            p = np.array(b['p'], np.float32).reshape(-1, 2); c = p.mean(0); own = b['i'] not in WORKS | BOXES and MARINA.contains(Point(c)) and b['g'] < W['lake'] + .3 and ground(*c) < W['lake']
            if b['i'] in HALLS:
                was = json.dumps(b); b['c'] = HALLS[b['i']]
                if b['s'] == 'house': b['s'] = 'industrial'
                if b['i'] in SIGNED: b.pop('bk', None)
                else: b['bk'] = list(range(len(p)))
                if json.dumps(b) != was: dirty.add(f)
            if b['i'] not in DOCKS | WORKS | BOXES and not own: left.append(b); continue
            gone += 1; dirty.add(f)
            if not own: continue
            (x, z), (w, l), a = cv2.minAreaRect(p)
            if w > l: w, l, a = l, w, a + 90
            r = math.radians(a); sheds.append([round(float(x), 1), round(float(z), 1), round(w, 1), round(l, 1), round(min(6.4, max(3.4, b['e'])), 1), round(math.atan2(-math.sin(r), math.cos(r)), 3)])
        if len(left) < len(d.get('b', [])): d['b'] = left
        for a in d.get('a', []):
            if a['k'] != 'U': continue
            q = poly(a['p']); k = 'D' if q.intersection(YARD).area > .3 * q.area else 'P' if q.intersects(MILL) or q.intersects(PORT) else None
            if k: a['k'] = k; areas += 1; dirty.add(f)
    town = {b['i']: b for d in files.values() for b in d.get('b', [])}; tidy(town)
    for f in dirty: json.dump(files[f], open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    if sheds: json.dump(sorted(sheds), open(SHEDS, 'w'), separators=(',', ':'))   # none on a second run: the file stands
    print(trees, 'trees,', gone, 'buildings out,', areas, 'yards repaved,', len(sheds), 'boathouses,', len(dirty), 'chunks')


dig()
main()
