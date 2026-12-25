"""Marine Drive and its trail from the log yard to the mill road, measured from 192 Mapillary photos of April 2026 taken from a bicycle, both ways along it (CC BY-SA 4.0, see NOTICE.md).
A ground grid was drawn on every photo, so each thing here is a place along the trail (its x) and metres to the side of the trail's middle: below 0 toward the harbour, above 0 toward the road.
The photos end at x -1205 in the east and miss x -1837 to -1781; what stands there is from the photos either side and the lidar's trees."""
import random
from roadside_kit import board

SKIP = 11                                                                                                              # a single broken yellow line: src/regions/pa/lanes.ts
WHITE, RED, GOLD, INK, YELLOW, GREEN, KERB = '#eceee9', '#b8202a', '#f2b51d', '#17191a', '#c9a227', '#28392f', '#6e6c66'
# x, to the side, height, kind (0 leafy, 1 fir, 2 cherry in bloom, 3 round evergreen), half the crown
TREES = ((-1508, -3, 6.5, 0, 1.6), (-1534, -3.6, 7, 0, 2.2), (-1543, -3.2, 5.5, 0, 1.7), (-1552, -4, 9, 0, 3), (-1565, -3.2, 6, 0, 2), (-1567.5, -4.4, 6, 0, 1.9), (-1573, -2.6, 4, 0, 1.3), (-1575.5, -3, 7, 0, 2.2), (-1579.5, -2.6, 9, 0, 2.6),
         (-1583.5, -4.3, 10, 0, 2.8), (-1587, -3.3, 7, 0, 2.2), (-1593, -4.6, 6, 0, 3), (-1597, -3.6, 6, 0, 2), (-1600.5, -3, 4, 0, 1.4), (-1606, -6.5, 4, 0, 1.5), (-1628, -3.8, 4.5, 0, 1.5), (-1630, -5.2, 4.5, 1, 1.3), (-1640, -3.6, 5, 2, 3),
         (-1647, -4.6, 9, 0, 2.8), (-1657, -5, 7, 2, 3.4), (-1660.5, -3.3, 5, 2, 2.6), (-1664, -3.8, 6, 0, 1.4), (-1670, -3.8, 5, 0, 2), (-1684.5, -4.6, 7, 0, 2.2), (-1691, -3, 8, 0, 2.8), (-1713, -3.6, 5.5, 2, 3), (-1719, -5.6, 5, 0, 2.6),
         (-1732.5, -4.2, 8, 0, 3), (-1777, -5, 6.5, 2, 4), (-1792.5, -2.4, 5.5, 0, 1.9), (-1808.5, -2.5, 6, 0, 2), (-1836, -4.6, 10, 0, 3.4), (-1838.5, -2.8, 9, 0, 2.6), (-1842, -5.4, 5, 2, 2.4), (-1847, -3.4, 7, 0, 2.2), (-1853, -3.8, 7, 2, 3.2),
         (-1868, -3.4, 6, 2, 3), (-1871.5, -3.8, 5.5, 0, 1.9), (-1884, -2.6, 6, 2, 3), (-1891, -4.2, 14, 0, 2.4), (-1899, -4.2, 6, 2, 3), (-1916.5, -4.8, 8, 0, 2.8), (-1960, -4.4, 8, 3, 4.4), (-1980, -4.8, 5.5, 0, 1.9),
         (-2001.5, -4.4, 2.6, 3, 2.4), (-2005, -5.6, 2.4, 3, 2), (-2008, -4.8, 9, 0, 3.6), (-2015.5, -4.6, 5.5, 2, 3), (-2020, -5.4, 5, 2, 2.6), (-2024, -4, 8.5, 0, 3), (-2031.5, -3.8, 6, 0, 2.4), (-2036, -4.5, 10, 0, 3.6), (-2041, -3, 8, 0, 2.8),
         (-2052, -5.6, 8, 0, 2.8), (-2061.5, -5.2, 7, 0, 2.8), (-2069, -3.4, 6.5, 0, 2.2), (-2077, -3.4, 6, 0, 2.4), (-2086.5, -4.8, 8, 0, 3), (-2097, -3.4, 5.5, 0, 1.8), (-2100, -4.8, 7.5, 0, 2.6), (-2108, -3.4, 6, 2, 2.6), (-2115, -3, 5, 0, 1.8),
         (-2128.5, -3.6, 7, 0, 2.2), (-2134, -4.8, 7, 2, 3), (-2139, -3.8, 5.5, 0, 2.6), (-2144, -3, 4.5, 0, 1.6), (-2148, -5.6, 8.5, 0, 2.6), (-2154, -3.4, 5, 0, 1.8), (-2160.5, -3.4, 6, 2, 3), (-2167, -4.8, 5, 2, 3), (-2172, -3.8, 5, 0, 2.6),
         (-2176.5, -2.6, 4.5, 0, 1.6), (-2180, -7, 6.5, 0, 2.4), (-2251, -7, 7, 2, 3), (-2253, -3, 5, 0, 2), (-2259, -3.8, 5, 0, 1.8), (-2262, -6.6, 4.5, 0, 2.2), (-2265.5, -4.1, 7, 0, 2.4), (-2274, -7.2, 9, 0, 3), (-2276, -3.8, 6, 0, 2),
         (-2289, -2.8, 6, 0, 2), (-2291.5, -6.2, 7, 0, 3), (-2295.5, -4.9, 8, 0, 2.8), (-2304, -8.6, 9, 0, 3), (-2307, -3.4, 6, 0, 2), (-2311.5, -4.2, 7, 2, 3), (-2314, -7.6, 6, 0, 2.4))

def marine(R, L, D):
    "R: the plan being written. L: the middle of the trail. D: the middle of the road."
    at, r = L.at, random.Random(1862); E, W, N, S = (lambda x: L.along(x, 1)), (lambda x: L.along(x, -1)), (lambda x: L.side(x, -1)), (lambda x: L.side(x, 1))             # the way a thing faces
    # ---- the trail: asphalt 3.4 m wide with a raised curb on the road's side, which the road's paving runs up to; a worn sidewalk east of the marina road
    R.pave(L, [(-2410, -1262, 'A', 3.4), (-1262, -1150, 'C', 2.6)])
    for a, b in ((-2322, -2222), (-2203, -1686), (-1676, -1483), (-1475, -1334)): R.ground(L, 'P', a, b, 1.6, 4.8, rs=2)
    for a, b, c in ((-2322, -2222, 0), (-2203, -1999, 0), (-1978, -1968, RED), (-1968, -1712, 0), (-1712, -1705, GOLD), (-1705, -1693, RED), (-1693, -1686, 0), (-1676, -1503, 0), (-1503, -1495, RED), (-1495, -1483, 0), (-1475, -1336, 0), (-1330, -1297, 0)):
        R.run('curb', L.path(a, b, 1.78, 10), h=.2, c={0: KERB, RED: '#7d4a44', GOLD: '#9a843e'}[c])
    R.run('curb', L.path(-1313, -1297, -1.72, 8), h=.16, c=KERB);
    R.ground(L, 'C', -1482.5, -1476, -1.7, 2.9, top=True); R.ground(L, 'P', -2223, -2202, -1.6, -17, top=True, rs=2)                                 # the concrete landing of a crossing; the log yard's drive
    for x, l, w, d in ((-1259.5, 0, 2.4, 1), (-1274, .4, 2.4, 1), (-1282.5, .2, 2.4, 1), (-1293, 0, 2.6, 1), (-1479, 2.4, 1.5, 1.1), (-1680.5, 2.3, 1.5, 1.1)): R.thing('slab', *at(x, l), S(x), [w, .02, d], c=YELLOW)   # the bumpy yellow plates before a crossing
    # ---- the road: one broken yellow line and no white ones
    R.paint(D, D.p[0][0], D.p[-1][0], 'ter', lambda a, b: [SKIP, 0])
    for x, z in ((-1969.57, -891.74), (-1691.56, -720.6), (-1473.48, -586.34)): R.unmark(x, z, 3)                                                                           # crossings that the photos do not show
    R.mark('Z', *at(-1286.1, 0), S(-1286.1), 11.5); R.mark('Z', *at(-1275.7, 0), 1.033, 5.2); R.mark('B', *at(-1431, -.5), W(-1431), 0); R.mark('B', *at(-1425, .6), E(-1425), 0)
    # ---- fences: the boat yard's white slats under barbed wire, the fuel depot's wire and green slats, the stock fence along the port's lawn
    R.run('slats', [*at(-1476, -8), *L.path(-1475, -1331, -2.15, 6), *at(-1330.5, -9)], h=2.4, c='#a6a59f', s=2); R.run('weeds', L.path(-1470, -1336, -1.95, 8), h=.12, s=.2)
    R.run('slats', L.path(-1214, -1180, -2.9, 8), h=2.4, c=GREEN); R.run('link', [*at(-1214, -2.9), *at(-1219.6, -5.4)], h=1.9); R.run('link', L.path(-1222, -1246.5, -2.9, 8), h=1.9, s=2); R.run('link', L.path(-1246.5, -1251.5, -2.5, 6), h=1.8)
    R.run('weeds', L.path(-1246, -1182, -2, 8), h=.3, s=.7); R.run('daisies', L.path(-1244, -1226, -1.9, 6), c='#d8b720'); R.run('daisies', L.path(-1693, -1685, -3.4, 4), c='#e2c21c')
    R.run('link', L.path(-2322, -2225, -9.5, 12), h=1.25); R.run('link', L.path(-2200, -2090, -9, 12), h=1.25)
    # ---- the marina's edge: a strip of grass, then rocks down to the water
    for a, b in ((-1955, -1682), (-1676, -1500)): R.rocks(L, a, b, -4.3, -5.1, 1.1, (.75, 1.15)); R.rocks(L, a, b, -4.6, -8.6, 2, (.45, 1.05))
    # ---- signs. The posts the map already has along here keep their plates and move off the paving (make_roadside.py's `aside`)
    for x, l, f in ((-1262, -2.7, E), (-1295, -2.6, W), (-1976.8, -2.6, E), (-1999.4, -2.8, W)):
        R.prop('stop', *at(x, l), f(x), .5); R.thing('sign', *at(x, l), f(x), [0], b=[board(.45, .6, 1.5, WHITE, INK, ['BIKES', 'YIELD', 'TO', 'PEDS'], 1)])
    R.prop('stop', *at(-1993.6, -7.4), N(-1993.6))
    R.ground(L, 'P', -1998.6, -1978, -1.6, -17, top=True, rs=2)                                                                                              # the port's drive is 20 m wide where the trail crosses it, eight white bars on the trail
    for i in range(8): x = -1978.7 - i * 2.6; R.shape(0, [*at(x, -1.6), *at(x - .55, -1.6), *at(x - .55, 1.6), *at(x, 1.6)])
    R.thing('slab', *at(-1979.6, -4.8), E(-1979.6), [1.2, .02, 3], c=YELLOW)
    R.thing('sign', *at(-1480, -2.4), E(-1480), [0], b=[board(.3, .45, 1.7, WHITE, RED, ['NO', 'PARKING', 'BIKE', 'LANE'], 1), board(.3, .42, 1.2, '#e6c21f', INK, ['CAUTION'], 1)])
    R.thing('sign', *at(-1999.4, -2.8), E(-1999.4), [0], b=[board(.3, .45, 1.75, WHITE, RED, ['NO', 'PARKING', 'BIKE', 'LANE'], 1)])
    R.thing('sign', *at(-1298.4, 5.2), E(-1298.4), [2.7], b=[dict(board(.76, .76, 2.25, GOLD, INK, ['TRUCKS', '\u25e3']), f='dia'), board(.3, .42, 1.45, WHITE, RED, ['NO', 'PARKING', 'THIS', 'SIDE'], 1)])
    R.thing('sign', *at(-1295, -2.6), E(-1295), [0], b=[board(.3, .45, 1.7, WHITE, RED, ['NO', 'PARKING', 'BIKE', 'LANE'], 1)])
    for f in (E, W): R.thing('sign', *at(-1273, 2.6), f(-1273), [1.9], b=[board(1.2, .6, 1.55, GOLD, INK, ['<<<' if f is E else '>>>'], 1)])
    R.thing('slab', *at(-1272, 2.6), E(-1272), [2.2, .22, 7.6], c='#b99a2c')                                                                               # the yellow island between the two halves of the marina road
    R.thing('board', *at(-1995.5, -5.6), W(-1995.5), [1.5, .5], b=[board(.95, .7, 1.1, '#e3e4df', INK, [])]); R.thing('board', *at(-1994.2, -6.6), W(-1994.2), [1.5, .5], b=[board(.95, .7, 1.1, '#e3e4df', INK, [])])
    R.thing('steelbox', *at(-1300, -11.5), S(-1300), [.95, 4.2, .3], c='#dcdedb')                                                                             # the marina's white sign tower, its words left off
    # ---- single things
    R.thing('siren', *at(-1301, 6), 0); R.clear(L, ('stop',), -1294, -1291, 3); R.thing('panel', *at(-1531.5, -5.2), S(-1531.5)); R.thing('steelbox', *at(-1697, -3.5), S(-1697), [1, 1.7, .55], c='#c9ccc7'); R.thing('slab', *at(-1694, -3.2), S(-1694), [.62, .16, .42])
    for x, l in ((-2019, -6.4),): R.thing('slab', *at(x, l), S(x), [5, .12, 3.2], c='#8d8b84')                                                             # what is left of the pub: a slab in the lawn, a row of short posts
    for x in (-2026, -2023.5, -2021, -2018.5): R.thing('post', *at(x, -3.4), 0, [.55, .09])
    R.clear(L, ('hydrant',), -2330, -1500, 5.5); R.aside(L, -2335, -1296, 2.25, -2.3); R.aside(L, -1262, -1250, 2.25, -1.75)
    for x, l in ((-1510, -4.6), (-1662, -2.5), (-1817, -2.5), (-1974.4, -2.6), (-2110, -2.6), (-2255, -2.7)): R.prop('hydrant', *at(x, l), S(x))
    R.thing('kiosk', *at(-1677.2, -5.3), S(-1677.2))
    for x, l, s in ((-1686.5, -5.4, 1), (-1689, -6.2, .9), (-1675.5, -5.6, 1.05), (-1673, -6.4, .95)): R.rock(*at(x, l), s)                                # boulders by the foot of the pier
    # ---- trees: every one north of the trail is in a photo, so the map's guesses there go
    R.cut(L, 'D', -2322, -2088, -1.5, -9.6); R.ground(L, 'L', -2322, -2088, -1.75, -9.6)                                                  # the port's lawn: the map had the log yard's gravel run up to the trail
    R.only(L, [(-2322, -1500)], -15, 1.9)
    for x, l, h, k, c in TREES: R.tree(*at(x, l), h, k, c * {0: .8, 2: .72}.get(k, 1))                                                                   # the game's crowns are fuller than these young street trees
    R.leafy(L, -2330, -1500, 9, 30)                                                                                                                          # the foot of the bluff is alder and maple, not fir
