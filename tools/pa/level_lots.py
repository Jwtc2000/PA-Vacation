"""Lays flat the places downtown where the ground of the lidar survey is blurred or filled in as a slope: the covered level of the garage on Front Street, which is dug into the hill,
and the paved lot beside the old service station, where a building stood until a few years ago, the two levels of the esplanade beside the ferry dock, the edges of the ferry pier, and the ground under City Pier, which must stay below its planks. Heights are set, not added, so it is safe to repeat.
Run from the repository root after everything else that changes the ground (grade_walks.py) and before photo_walls.py and tools/skate/make_rails.py.   python tools/pa/level_lots.py"""
import json
import numpy as np
from shapely import contains_xy
from shapely.geometry import Polygon
O = 'public/data-pa/'
# frame (x, z, and the way u runs), u and v from and to, height there: at the corner u0, v0 and how much it climbs per metre along u and along v
LOTS = [((-52, -188, .8543, .5197), -7.6, 11, -43.6, 12.6, 5.07, 0, .008), ((-9, -56, .8536, .521), 1, 22, -20.4, -8.6, 9.45, .038, .006),
        # the esplanade by the ferry dock: the upper walk, and the walk three steps below it at the sea wall
        ((-204.69, -359.59, .8502, .5264), -20, 104, 1.5, 8, 4.76, -.0004, 0), ((-204.69, -359.59, .8502, .5264), -27, -12, -4.4, .9, 4.72, -.026, 0), ((-204.69, -359.59, .8502, .5264), -12, 88, -4.4, .9, 4.33, 0, 0), ((-204.69, -359.59, .8502, .5264), 88, 108, -4.4, .9, 4.33, .0135, 0),
        *[((-204.69, -359.59, .8502, .5264), 18.21 * k + .4, 18.21 * k + 5.1, .2, 1.6, 4.72, 0, 0) for k in range(5)]]

# City Pier: map corners, the height, and whether the ground is set to it or only kept from being higher
UPPER, LOWER = (list(zip(d['p'][::2], d['p'][1::2])) for d in json.load(open('src/regions/pa/fleet/citypier.json', encoding='utf8'))['decks'])
HALL = [(145.6, -249.6), (156.6, -268.4), (166, -277.6), (172, -279), (177.6, -268.4), (192, -258), (184, -262), (171, -260.4), (159, -248), (153.2, -243.5)]                          # the floor under the hall's roof, and the wooden one east of it
SHAPES = [(UPPER, 5.08, 0), ([(146, -277.4), (146, -292), (182, -300), (182, -281.6), (174, -280.2), (163, -277.6)], -1.4, 0), (HALL, 4.47, 1), (LOWER, 4.47, 0),
          # the ferry pier: its deck is level up to the slab along its edge, open water lies under the arches outside it, and the basin east of the lanes has upright walls, as the aerial photo and the street photos show
          ([(-108.4, -303.9), (-95.5, -324.7), (-81.9, -347.1), (-77.9, -353.9), (-73.8, -351.4), (-104.3, -301.4)], 4.5, 1), ([(-106.9, -311.3), (-97.7, -326.1), (-84.1, -348.5), (-80.1, -355.3), (-92.5, -362.9), (-119.4, -318.9)], -.8, 0),
          ([(-42, -298.3), (-36.9, -291.3), (-29.9, -286.7), (-20.7, -280.6), (-12.3, -274.9), (-3, -269.4), (0, -273), (1, -300), (-3, -319), (-15, -318), (-24.4, -314.6), (-29.4, -306.8), (-39, -301.9)], -.9, 0)]


def main():
    M = json.load(open(O + 'world.json', encoding='utf8')); z = np.fromfile(O + 'terrain.bin', '<u2').reshape(M['h'], M['w']); c = M['cell']; n = 0
    for (x, y, a, b), u0, u1, v0, v1, h, hu, hv in LOTS:
        X, Z = np.meshgrid(M['x0'] + (np.arange(M['w']) + .5) * c - x, M['z0'] + (np.arange(M['h']) + .5) * c - y); u, v = X * a + Z * b, Z * a - X * b
        m = (u > u0) & (u < u1) & (v > v0) & (v < v1); new = np.round((h + hu * (u[m] - u0) + hv * (v[m] - v0) - M['hmin']) / M['hs']).astype('<u2'); n += int((z[m] != new).sum()); z[m] = new
    X, Z = np.meshgrid(M['x0'] + (np.arange(M['w']) + .5) * c, M['z0'] + (np.arange(M['h']) + .5) * c)
    for p, h, put in SHAPES:
        i0, i1 = (int((v - M['x0']) / c) for v in (min(q[0] for q in p) - 3, max(q[0] for q in p) + 3)); j0, j1 = (int((v - M['z0']) / c) for v in (min(q[1] for q in p) - 3, max(q[1] for q in p) + 3)); s = np.s_[j0:j1, i0:i1]
        m = contains_xy(Polygon(p).buffer(0 if put else 1), X[s], Z[s]); v = int(round((h - M['hmin']) / M['hs'])); g = z[s]; m &= (g != v) if put else (g > v); n += int(m.sum()); g[m] = v
    z.tofile(O + 'terrain.bin'); print(n, 'cells changed')


if __name__ == '__main__': main()
