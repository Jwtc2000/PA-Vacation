"""Lays flat the places downtown where the ground of the lidar survey is blurred or filled in as a slope: the covered level of the garage on Front Street, which is dug into the hill,
and the paved lot beside the old service station, where a building stood until a few years ago, the two levels of the esplanade beside the ferry dock, the edges of the ferry pier, and the ground under City Pier, which must stay below its planks. Heights are set, not added, so it is safe to repeat.
Run from the repository root after everything else that changes the ground (grade_walks.py) and before photo_walls.py and tools/skate/make_rails.py.   python tools/pa/level_lots.py"""
import json
import math
import numpy as np
import roadside_angeles
import roadside_lauridsen
import roadside_truck
from shapely import contains_xy
from shapely.geometry import LineString, Point, Polygon
O = 'public/data-pa/'
# frame (x, z, and the way u runs), u and v from and to, height there: at the corner u0, v0 and how much it climbs per metre along u and along v
LOTS = [((-52, -188, .8543, .5197), -7.6, 11, -43.6, 12.6, 5.07, 0, .008), ((-9, -56, .8536, .521), 1, 22, -20.4, -8.6, 9.45, .038, .006),
        # the esplanade by the ferry dock: the upper walk, and the walk three steps below it at the sea wall
        ((-204.69, -359.59, .8502, .5264), -20, 104, 1.5, 8, 4.76, -.0004, 0), ((-204.69, -359.59, .8502, .5264), -27, -12, -4.4, .9, 4.72, -.026, 0), ((-204.69, -359.59, .8502, .5264), -12, 88, -4.4, .9, 4.33, 0, 0), ((-204.69, -359.59, .8502, .5264), 88, 108, -4.4, .9, 4.33, .0135, 0),
        *[((-204.69, -359.59, .8502, .5264), 18.21 * k + .4, 18.21 * k + 5.1, .2, 1.6, 4.72, 0, 0) for k in range(5)]]

# City Pier: map corners, the height, and whether the ground is set to it or only kept from being higher
UPPER, LOWER = (list(zip(d['p'][::2], d['p'][1::2])) for d in json.load(open('src/regions/pa/fleet/citypier.json', encoding='utf8'))['decks'])
HALL = [(145.6, -249.6), (156.6, -268.4), (166, -277.6), (172, -279), (177.6, -268.4), (192, -258), (184, -262), (171, -260.4), (159, -248), (153.2, -243.5)]                          # the floor under the hall's roof, and the wooden one east of it
LOOKOUT = [(-543.6 + 2.9 * math.sin(i * math.pi / 8), -412.9 + 2.9 * math.cos(i * math.pi / 8)) for i in range(16)]                          # the sunken floor of the round lookout at the creek's mouth, 0.9 m under the trail
SHAPES = [(UPPER, 5.08, 0), (LOOKOUT, 4.35, 1), ([(-543.2, -407), (-541.4, -407), (-542, -410.4), (-544, -410.4)], 4.7, 1), ([(146, -277.4), (146, -292), (182, -300), (182, -281.6), (174, -280.2), (163, -277.6)], -1.4, 0), (HALL, 4.47, 1), (LOWER, 4.47, 0),
          # the ferry pier: its deck is level up to the slab along its edge, open water lies under the arches outside it, and the basin east of the lanes has upright walls, as the aerial photo and the street photos show
          ([(-108.9, -304.2), (-96, -325), (-82.4, -347.4), (-78.4, -354.2), (-73.8, -351.4), (-104.3, -301.4)], 4.5, 1), ([(-106.9, -311.3), (-97.7, -326.1), (-84.1, -348.5), (-80.1, -355.3), (-92.5, -362.9), (-119.4, -318.9)], -.8, 0),
          ([(-42, -298.3), (-36.9, -291.3), (-29.9, -286.7), (-20.7, -280.6), (-12.3, -274.9), (-3, -269.4), (0, -273), (1, -300), (-3, -319), (-15, -318), (-24.4, -314.6), (-29.4, -306.8), (-39, -301.9)], -.9, 0)]


def verge(M, z, X, Z, c):
    """The right side of the Truck Route on the way down: the lidar lets the ground fall away at the edge of the paving, but the photos show a level strip of grass there before the bank drops to the creek. Set to the height of the road's middle out to 8.6 m, then never lower than a steep bank."""
    L = roadside_truck.line(); S = np.arange(560, 1790, 2.); C = [L.on(s, 0) for s in S]; at = lambda x, y: (int((x - M['x0']) / c), int((y - M['z0']) / c)); h = np.array([z[(q := at(*p))[1], q[0]] for p in C], float); h = np.convolve(np.pad(h, 3, 'edge'), np.ones(7) / 7, 'valid'); n = 0
    R = LineString([L.on(s, 0) for s in S]).buffer(20); i0, i1 = at(R.bounds[0], 0)[0], at(R.bounds[2], 0)[0]; j0, j1 = at(0, R.bounds[1])[1], at(0, R.bounds[3])[1]
    for j, i in zip(*np.nonzero(contains_xy(R, X[j0:j1, i0:i1], Z[j0:j1, i0:i1]))):
        j += j0; i += i0; s, l = L.where(X[j, i], Z[j, i])
        if not (S[0] < s < S[-1] and 4.5 < l < 19): continue
        w = min(1, (s - S[0]) / 20, (S[-1] - s) / 20); v = int(round(np.interp(s, S, h) - max(0, l - 8.6) * 1.4 / M['hs'] - (1 - w) * 3 / M['hs']))
        if z[j, i] < v: z[j, i] = v; n += 1
    return n


def bench(M, z, X, Z, c):
    """The left side of Mount Angeles Road below the houses: the lidar blurs the upright wall of rocks there into a slope that reaches into the road. Level with the road's middle out to the wall's foot, never raised."""
    L = roadside_angeles.line(); S = np.arange(0, 122, 2.); C = [L.on(s, 1) for s in S]; at = lambda x, y: (int((x - M['x0']) / c), int((y - M['z0']) / c)); h = np.array([z[(q := at(*p))[1], q[0]] for p in C], float); h = np.convolve(np.pad(h, 3, 'edge'), np.ones(7) / 7, 'valid'); n = 0
    R = LineString([L.on(s, -5) for s in S]).buffer(6); i0, i1 = at(R.bounds[0], 0)[0], at(R.bounds[2], 0)[0]; j0, j1 = at(0, R.bounds[1])[1], at(0, R.bounds[3])[1]
    for j, i in zip(*np.nonzero(contains_xy(R, X[j0:j1, i0:i1], Z[j0:j1, i0:i1]))):
        j += j0; i += i0; s, l = L.where(X[j, i], Z[j, i])
        if not (4 < s < 114 and -9.3 + max(0, min(2, (s - 78) * .2)) < l < -2.5): continue
        v = int(round(np.interp(s, S, h) + (.12 + 2 * max(0, 1 - (s - 4) / 8, 1 - (114 - s) / 8)) / M['hs']))
        if z[j, i] > v: z[j, i] = v; n += 1
    return n


def shelf(M, z, X, Z, c):
    """The walks round the ravine at Lauridsen Boulevard's bridge: the lidar's grid blurs its edge into them. Raised as high as the street beside them out to the parapet, never lowered."""
    n = 0; (x0, y0, z0), (x1, y1, z1) = roadside_lauridsen.BRIDGE; deck = LineString([(x0, z0), (x1, z1)]); wide = deck.buffer(roadside_lauridsen.WIDE / 2 + .4, cap_style=2).buffer(1)      # and it stays under the deck
    for row in roadside_lauridsen.shelves():
        at = lambda x, y: z[int((y - M['z0']) / c), int((x - M['x0']) / c)]; h = np.array([float(at(*q)) for q, _ in row]); P = [p for _, p in row]; q = (P[0][0] * 2.6 - P[1][0] * 1.6, P[0][1] * 2.6 - P[1][1] * 1.6); P, h = [q, *P], np.array([h[0], *h]); L = LineString(P); D = np.array([L.project(Point(p)) for p in P]); a, b = row[1]; k = math.copysign(1, (P[1][0] - P[0][0]) * (a[1] - b[1]) - (P[1][1] - P[0][1]) * (a[0] - b[0]))
        i0, i1 = (int((v - M['x0']) / c) for v in (L.bounds[0] - 6, L.bounds[2] + 6)); j0, j1 = (int((v - M['z0']) / c) for v in (L.bounds[1] - 6, L.bounds[3] + 6)); A = LineString(P).buffer(4.2 * k, single_sided=True).union(LineString(P).buffer(1.3 * -k, single_sided=True))
        for j, i in zip(*np.nonzero(contains_xy(A, X[j0:j1, i0:i1], Z[j0:j1, i0:i1]))):
            v = int(round(np.interp(L.project(Point(X[j + j0, i + i0], Z[j + j0, i + i0])), D, h))); q = Point(X[j + j0, i + i0], Z[j + j0, i + i0])
            if wide.contains(q): v = min(v, int((y0 + (y1 - y0) * deck.project(q, normalized=True) - .06 - M['hmin']) / M['hs']))
            if z[j + j0, i + i0] < v: z[j + j0, i + i0] = v; n += 1
    return n


def main():
    M = json.load(open(O + 'world.json', encoding='utf8')); z = np.fromfile(O + 'terrain.bin', '<u2').reshape(M['h'], M['w']); c = M['cell']; n = 0
    for (x, y, a, b), u0, u1, v0, v1, h, hu, hv in LOTS:
        X, Z = np.meshgrid(M['x0'] + (np.arange(M['w']) + .5) * c - x, M['z0'] + (np.arange(M['h']) + .5) * c - y); u, v = X * a + Z * b, Z * a - X * b
        m = (u > u0) & (u < u1) & (v > v0) & (v < v1); new = np.round((h + hu * (u[m] - u0) + hv * (v[m] - v0) - M['hmin']) / M['hs']).astype('<u2'); n += int((z[m] != new).sum()); z[m] = new
    X, Z = np.meshgrid(M['x0'] + (np.arange(M['w']) + .5) * c, M['z0'] + (np.arange(M['h']) + .5) * c)
    for p, h, put in SHAPES:
        i0, i1 = (int((v - M['x0']) / c) for v in (min(q[0] for q in p) - 3, max(q[0] for q in p) + 3)); j0, j1 = (int((v - M['z0']) / c) for v in (min(q[1] for q in p) - 3, max(q[1] for q in p) + 3)); s = np.s_[j0:j1, i0:i1]
        m = contains_xy(Polygon(p).buffer(0 if put else 1), X[s], Z[s]); v = int(round((h - M['hmin']) / M['hs'])); g = z[s]; m &= (g != v) if put else (g > v); n += int(m.sum()); g[m] = v
    n += verge(M, z, X, Z, c) + bench(M, z, X, Z, c) + shelf(M, z, X, Z, c); z.tofile(O + 'terrain.bin'); print(n, 'cells changed')


if __name__ == '__main__': main()
