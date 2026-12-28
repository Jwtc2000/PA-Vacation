"""Ediz Hook Road from the mill to the end of the photos, measured from 79 Mapillary photos of March 2015 and later (CC BY-SA 4.0, see NOTICE.md).
A ground grid was drawn on every photo, so each thing here is a place along the road (its x) and metres to the side of its middle: below 0 toward the open strait, above 0 toward the harbour."""
import math, random
from roadside_kit import board, Line

YEL, BLK, WHT, INK = '#e0a21b', '#16181a', '#e9eae5', '#1d2326'
MIDDLE = [(-2566.2, -1807.8), (-2563.78, -1819.16), (-2560.53, -1830.44)]                # where the road leaves the bluff; the rest is read out of the map squares
WALL = (-2215, -200)                                                                     # the rock wall runs along the strait side between these

def dia(y, t, s=.75): return dict(board(s, s, y, YEL, BLK, t, 1), f='dia')
def limit(n, y=2.5): return board(.61, .76, y, WHT, INK, ['SPEED', 'LIMIT', str(n)], 1)

def roads(R):
    "The road between the foot of the bluff and the mill, which Ediz Hook Road goes on from."
    P = {MIDDLE[0]}
    for j in (-15, -14, -13):
        for r in (R.chunk(-21, j) or {}).get('r', []):
            if r['c'] == 'ter': p = r['p']; P |= {(p[k], p[k + 1]) for k in range(0, len(p), 2) if -1808 <= p[k + 1] <= -1524}
    return Line(sorted(P, key=lambda q: -q[1]))
def mill(R, L):
    "The road through the paper mill, from the bluff to the tanks."
    at = L.at; W, E, N, S = lambda x: L.along(x, -1), lambda x: L.along(x, 1), lambda x: L.side(x, -1), lambda x: L.side(x, 1)
    CREAM, GREY, WALL = '#b0a684', '#7f878c', '#7b7970'
    # ---- fences, guard rails and walls
    R.run('slats', L.path(-2563, -2551, -8.5, 6), h=2.1, c='#989ea1'); R.run('slats', L.path(-2475, -2459, 6.6, 6), h=2, c=GREY); R.run('slats', L.path(-2455, -2417, 7.4, 6), h=2.2, c=GREY)
    for a, b, l in ((-2508, -2492, -7), (-2488, -2466, -7), (-2452, -2438, -7)): R.run('guard', L.path(a, b, l, 6), h=.75, s=-1, c=CREAM)
    R.run('wall', [*L.path(-2375, -2344, 7.4, 7), *L.path(-2338, -2327, 5.4, 6)], h=2.2, c=WALL); R.run('link', L.path(-2392, -2385, 9.3, 7), h=2.2); R.ground(L, 'L', -2302, -2233, -3.7, -7.4, top=True); R.ground(L, 'X', -2229, -2205, -3, -16, top=True)
    for a, b, l in ((-2562, -2303, -7.2), (-2562, -2302, 7.2)): R.ground(L, 'P', a, b, l / abs(l) * 3.8, l, rs=2)
    R.run('wall', L.path(-2350, -2302, -7.4, 7), h=3.1, c='#74777a'); R.run('wall', L.path(-2302, -2250, -7.4, 7), h=3.7, c='#74777a', s=3); R.run('wall', [*L.path(-2250, -2236, -7.4, 7), *L.at(-2232, -5.6)], h=2.9, c='#74777a')
    R.thing('stripes', *at(-2230.6, -10.4), E(-2231), [9.6, 2.7]); R.run('guard', L.path(-2205, -2168, -5.6, 8), h=.75, s=-1); R.run('guard', L.path(-2229.5, -2216, -6.4, 6), h=.75, s=-1)
    for x, l in ((-2205.8, -5.4), (-2205.2, -6)): R.thing('stick', *at(x, l), E(x), [1.1, .02], c='#b3271f')
    for x in (-2329.5, -2327.6): R.thing('stick', *at(x, -7.1), 0, [2.6, 0])
    # ---- signs
    R.thing('sign', *at(-2465.5, 6.2), W(-2465), [3.5], b=[dia(3, [], .82), dict(board(.42, .42, 2.94, '#a3202c', '#a3202c', []), f='round'), board(.16, .2, 3.36, YEL, BLK, ['\u25b2'])])
    R.prop('stop', *at(-2414, 5.9), W(-2414)); R.prop('stop', *at(-2403, -4.9), E(-2403)); R.thing('cone', *at(-2403.4, -5.4))
    R.thing('sign', *at(-2349, -7.05), E(-2349), [4.1], b=[dia(3.35, [], .85), dict(board(.44, .44, 3.3, '#a3202c', '#a3202c', []), f='round'), board(.16, .2, 3.72, YEL, BLK, ['\u25b2'])])
    R.thing('sign', *at(-2350.2, -7.05), E(-2350), [3], b=[dia(2.55, ['DANGER', 'LOOK OUT', 'FOR', 'FORKLIFT'], .85) | dict(c='#a8332c', i='#241616')]); R.thing('mirror', *at(-2350.2, -7.3), E(-2350)); R.thing('cone', *at(-2348, -6.4)); R.thing('post', *at(-2349, -6.1), 0, [1.3, .09], c='#c4b276')
    R.thing('sign', *at(-2496, -7.2), E(-2496), [3.2], b=[dict(dia(2.75, [], .82), f='walk'), board(.6, .3, 2.0, YEL, BLK, ['\u2199'], 1)]); R.thing('cone', *at(-2499, -6))
    R.thing('sign', *at(-2333, -7.1), S(-2333), [0], b=[board(1.35, .24, 3.2, '#0f6a4a', '#f1f4ee', ['EDIZ HOOK RD'], 1)])
    for x, y, w, h, c, t in ((-2341, 1.9, .5, .6, '#dcdcd6', ['NOTICE']), (-2337.5, 2.05, .95, .6, '#dcdcd6', ['ALL VISITORS', 'CHECK IN']), (-2334.5, 2.1, .95, .5, '#dcdcd6', ['NO', 'ENTRY']), (-2337.5, 1.45, .95, .35, '#dcdcd6', ['TRUCK ROUTE'])): R.thing('sign', *at(x, -7.2), S(x), [0], b=[board(w, h, y, c, '#8c2a2a' if t[0] == 'NO' else INK, t, 1)])
    R.thing('sign', *at(-2288, -7.1), S(-2288), [0], b=[dict(board(.42, .42, 2.8, WHT, '#a3202c', ['!'], 1), f='dia')]); R.thing('sign', *at(-2229.8, -7.2), E(-2230), [3.6], b=[limit(15, 3.2)])
    R.thing('sign', *at(-2449, 7.2), N(-2449), [0], b=[board(.5, .7, 1.6, WHT, INK, ['GATE'], 1)])
    # ---- crossings, buttons, the light over the crossing
    for x in (-2511,): R.mark('Z', *at(x, 0), E(x), 7.2)
    for x, l in ((-2472, 1.9), (-2489, -1.9)): R.thing('buttons', *at(x, l), W(x), [3.3])
    x, z = at(-2417, .4); R.thing('beacon', x, z, W(-2417), [9, 26], y=10.6)
    # ---- the bridge's leg, docks and what stands about
    R.thing('bridgeleg', *at(-2380.5, 8.8), N(-2380), [9.9]); R.thing('post', *at(-2386, 8), 0, [1.2, .13], c='#b3914a')
    R.thing('dockstair', *at(-2356, -8.2), S(-2356)); R.thing('steelbox', *at(-2388, 10.3), N(-2388), [.8, .8, .5], c='#a3221c')
    R.thing('beams', *at(-2527, 8.2), W(-2527), [5.4]); R.thing('beams', *at(-2524, 8.4), W(-2524), [5]); R.thing('beams', *at(-2600, -10), 0, [6])
    R.thing('skip', *at(-2476, -17), S(-2476), [6.4, 2.4, 2.4]); R.thing('skip', *at(-2469, -18.5), S(-2469), [6.4, 2.3, 2.4], c='#24282a')
    for i, c in enumerate(('#1f5a3c', '#1f5a3c', '#5e6a72', '#5e6a72')): R.thing('skip', *at(-2492 + i * 2.4, -16), S(-2490), [1.9, 1.25, 1.5], c=c)
    R.thing('skip', *at(-2471, 8.4), W(-2471), [2.1, 1.9, 1.6], c='#3b2c22'); R.thing('tub', *at(-2427, -7.6)); R.thing('tub', *at(-2425.4, -8.6))
    for i, (x, l, c) in enumerate(((-2447, -17, '#7a5a3a'), (-2444, -17.4, '#7a5a3a'), (-2440, -17.8, '#8a3b32'))): R.thing('steelbox', *at(x, l), S(x), [2.2, 1.1, 1.4], c=c, y=None)
    R.thing('trailer', *at(-2299, 13), W(-2299), [13]); R.thing('skip', *at(-2304, 7.2), W(-2304), [2.6, 1.7, 2.2], c='#6d2a22'); R.thing('steelbox', *at(-2237, 12.5), S(-2237), [5, 2.6, 2.4], c='#2b3238'); R.prop('hydrant', *at(-2308, 7.4), N(-2308))
    R.thing('skip', *at(-2294, 15), W(-2294), [6, 1.2, 2.2], c='#7a2a20')
    # ---- the way in from the bluff: orange boards, shrubs by a white sign, a row of pines on the grass, power poles in pairs
    for x, z, w in ((-2577, -1776, 2.9), (-2569.5, -1766, 2.9)): R.thing('aframe', x, z, w)
    for x, l in ((-2541, -8.3), (-2534, -8.2)): R.thing('aframe', *at(x, l), W(x))
    R.thing('board', -2553.5, -1789, 3.4, [1.7, 1.3], b=[board(3, 1.2, 1.15, '#d5d8d6', '#4f6a78', ['PAPER MILL', 'VISITORS TO THE OFFICE'], 0)])
    for x, z, h in ((-2559, -1788, 1.8), (-2549, -1791, 2), (-2552.5, -1788.5, 1.6), (-2553, -1795, 2.1), (-2556, -1792, 1.7)): R.tree(x, z, h, 3, h * .62)
    # round pines on both sides of the footpath and beside the road, then the small ones, then the row further south
    for h, P in ((6.4, ((-2558.1, -1750.6), (-2557.9, -1744), (-2558.1, -1738.5), (-2557, -1734.1), (-2555.9, -1728.6), (-2555.9, -1723.1), (-2555.9, -1717.6), (-2555.5, -1713.2), (-2555.9, -1707.7), (-2554.8, -1702.2), (-2553, -1696.7), (-2550, -1686.8), (-2548.6, -1680.2), (-2544.2, -1669.2), (-2544.2, -1661.5), (-2553, -1766), (-2553.7, -1759.4), (-2550.8, -1751.7), (-2550.4, -1741.8), (-2549.3, -1736.3), (-2549.3, -1729), (-2548.2, -1720.2), (-2546.4, -1713.2), (-2546.7, -1706.6), (-2545.3, -1701.1), (-2544.9, -1695.6), (-2544.5, -1690.1), (-2579, -1691.2), (-2579.4, -1696.7), (-2578.6, -1702.9), (-2574.6, -1715.4), (-2574.6, -1720.9), (-2572, -1725.7), (-2569.5, -1731.9))),
                 (2.4, ((-2564.7, -1764.9), (-2558.5, -1694.5), (-2559.9, -1687.9), (-2563.6, -1683.5), (-2566.2, -1680.2), (-2569.1, -1676.5), (-2570.6, -1671.8), (-2574.2, -1668.1), (-2576.4, -1664.8), (-2562.5, -1669.6), (-2556.6, -1670.7), (-2554.1, -1678), (-2571.3, -1658.6), (-2578.6, -1651.2), (-2581.6, -1645.4), (-2590, -1642.4))), (4.6, ((-2593.3, -1637.7), (-2594, -1632.2), (-2595.3, -1626.3), (-2598.4, -1620.4), (-2596.6, -1614.2), (-2599.9, -1608.7), (-2601, -1602.1), (-2603.9, -1596.6)))):
        for i, (x, z) in enumerate(P): q = round(h * (.9 + .2 * (i * 7 % 10) / 9), 1); R.tree(x, z, q, 3, q * .46)
    R.thing('hframe', -2601.48, -1733.91, -.014, [15, 2.14]); R.thing('hframe', -2624.28, -1613.85, -.13, [15, 1.52])      # round pairs of the city's own poles
    M = roads(R); y, w = lambda x: M.along(x, 1), lambda x: M.along(x, -1)      # the road from the foot of the bluff, now x runs with it to the north
    R.paint(M, -2623, -2566, 'ter', lambda a, b: [9, 0, 10, 3.7, 10, -3.7])
    for l in (-6, 6): R.ground(M, 'X', -2622, -2567, l * .7, l, rs=2)
    R.undrive(M, (-2580, -1700), (-2575, -1720), (-2561.6, -1744))                # grass with the pines on it, between the road and the loop
    R.thing('steelbox', -2596.6, -1714, y(-2590) + math.pi / 2, [24, .9, 3], c='#5f3226')
    for x, z, t in ((-2600.6, -1752, .3), (-2622, -1749, -.1), (-2626, -1748, -.12), (-2630, -1746, -.16)): R.thing('trailer', x, z, t + math.pi / 2, [12.5], c=None if t > 0 else '#bfc0ba')

def launch(R, L):
    "The parking lot at the boat launch and the rocks, the path and the beach behind it, from 39 photos of May 2023."
    r = random.Random(23); top = lambda x: -2627 + (x - 140) * .036; A, B = (221.7, -2623.6), (228.7, -2636)      # the path down to the water
    off = lambda x, z: abs((x - A[0]) * (B[1] - A[1]) - (z - A[1]) * (B[0] - A[0])) / math.dist(A, B) if z > B[1] - 2 else 9
    R.unlawn(L, 62, 392, -34, 40); R.shoreless(L, 62, 388, -46, -8); lot = [v for x in (62, 140, 260, 386) for v in (x, top(x) + 1)]
    R.ground(L, 'D', 62, 388, -13, -48); R.ground(L, 'Y', 62, 388, 4.3, 32); R.ground(L, 'X', 62, 388, -4.6, -20, top=True); R.ground(L, 'X', 62, 388, 4.3, 7, rs=2)
    for i in range(2500):                                                                  # the big rocks, four or five deep
        x, d = r.uniform(62, 388), r.random(); z = top(x) - .8 - d * 13.5; s = .85 + 1.5 * r.random() ** 1.4 * (1 if d > .15 else .7)
        if off(x, z) > 1.5 + s * .7: R.rock(x, z, s)
    for i in range(900): x = r.uniform(165, 245); z = top(x) - r.uniform(9, 19) ; R.rock(x, z, r.uniform(.12, .38) if off(x, z) > 1.3 or r.random() < .2 else .1)       # round stones between them and on the sand
    for i in range(46): x = r.uniform(66, 384); R.log(x, top(x) - r.uniform(3, 17), (r.random() - .5) * .3 % 1, r.uniform(2.5, 6))
    n = math.dist(A, B); u = ((B[0] - A[0]) / n, (B[1] - A[1]) / n); side = lambda t, o: (A[0] + u[0] * t - u[1] * o, A[1] + u[1] * t + u[0] * o)
    R.run('sheet', [*side(.5, 1.75), *side(9.5, 1.75)], h=.22)
    for a, b in ((63, 170), (180, 219), (225, 300), (300, 385)): R.run('weeds', [v for k in range(int((b - a) / 9) + 2) for x in (min(b, a + k * 9),) for v in (x, top(x) + .3)], s=.9, h=.55)
    R.thing('board', 213.9, -2624.5, .04, [1.75, 1.25], b=[board(3.3, 1.25, 1.05, "#59645f", "#3d4845", [])]); R.thing('sign', 213.88, -2624.62, .04 + math.pi, [0], b=[board(3.3, 1.25, 1.05, '#343d3b', '#343d3b', [])])
    R.thing('lid', 173.3, -2620.6, 0, [8.4, 7.2, 2.95], c='#1f3f7a'); R.thing('steelbox', 181.4, -2621.8, 0, [1.2, 1.3, 1.2], c='#c5c7c2')

def spit(R, L):
    "R: the plan being written. L: the middle of the road, from the mill eastward."
    mill(R, L); launch(R, L); at, r = L.at, random.Random(1862); W, E = lambda x: L.along(x, -1), lambda x: L.along(x, 1)            # a board that faces west is read by drivers going out
    # ---- the rock wall: the big ones along the top beside the road, more of them down to the water
    R.rocks(L, *WALL, -7, -9, 1.5, (1.2, 1.9)); R.rocks(L, *WALL, -8.6, -12, 1.8, (1.3, 2.1)); R.rocks(L, *WALL, -11.5, -24, 1.2, (1.2, 2.2)); R.rocks(L, *WALL, -6.4, -7.4, .6, (.4, .9)); R.rocks(L, -200, 60, -16, -26, 1.6, (1.1, 2.2))
    R.shoreless(L, -2215, 60, -30, -5); R.bush(L, ((-2217, 60, -40, -4.5), (-1740, -1600, 4, 40), (-1900, -1870, 6, 20)))
    for a, b in ((-960, -640), (-628, -255)): R.run('sheet', L.path(a, b, -5.75, 12), h=.56)
    # ---- last year's grass between the curb and the rocks, and weeds on the harbour side
    for a, b, h in ((-2212, -1558, 1), (-1502, -1478, .8), (-1424, -1378, .8), (-1242, -1118, .9), (-1012, -978, .9), (-862, -838, .7), (-602, -538, .9)): R.run('reeds', L.path(a, b, -5.3, 12), h=h * 1.02, c='#74695a'); R.run('reeds', L.path(a, b, -6.3, 12), h=h * 1.15, c='#74695a')
    for a, b in ((-1558, -1502), (-1478, -1424), (-1378, -1242), (-1118, -1012), (-978, -862), (-838, -602), (-538, -262)): R.run('weeds', L.path(a, b, -5.2, 12), h=.24, s=.6)
    GAPS = ((-2142, -2108), (-2052, -2018), (-1942, -1903), (-1862, -1852), (-1742, -1612), (-1062, -1000), (-990, -984), (-906, -893), (-332, -316)); x = -2205
    while x < 40:
        e = min(x + 24, 40); cut = [g for g in GAPS if g[0] < e and g[1] > x]
        if cut: e = cut[0][0]
        if e - x > 2:
            R.run('weeds', L.path(x, e, 8.1, 12), h=.3, s=1.3); R.run('weeds', L.path(x, e, 11, 12), h=.42, s=1.6)
        x = cut[0][1] if cut else e
    for a, b, l, h in ((-1916, -1896, 9.6, .8), (-1874, -1856, 10.5, 1.5), (-1874, -1858, 11.8, 1.7), (-1795, -1776, 11, 1), (-1712, -1700, 15, .9), (-128, -96, 11, 1.1), (-245, -140, 11, .7)): R.run('reeds', L.path(a, b, l, 12), h=h, c='#6c6350')
    # ---- driftwood along the harbour side
    for a, b, n in ((-1455, -1379, 9), (-1310, -1290, 3), (-1135, -1000, 17), (-1200, -1180, 2), (-1590, -1540, 5), (-320, -250, 7), (-2095, -2060, 3)):
        for i in range(n): x = a + (b - a) * (i + r.random() * .7) / n; R.log(*at(x, 10.5 + r.random() * 2.6), (L.along(x, 1) / 6.2832 + (r.random() - .5) * .08) % 1, 3 + r.random() * 4)
    # ---- signs
    R.thing('sign', *at(-2204, 6.5), W(-2204), [2.9], b=[limit(35)])
    for x, l, f in ((-2214, 7.4, W), (-329, -5.2, E)): R.thing('sign', *at(x, l), f(x), [3.2, 1 if l > 0 else 0], b=[dia(2.65, ['WATCH FOR', 'WATER AND', 'ROCKS'], .9), board(.75, .32, 1.78, YEL, BLK, ['OVER ROADWAY'], 1)])
    R.thing('sign', *at(-286, -7.5), E(-286), [3.1], b=[dia(2.6, ['NO', 'SHOULDER'], .82)])
    R.thing('sign', *at(-2053, -6.6), E(-2053), [3], b=[dia(2.5, ['15 MPH', 'SPEED ZONE', 'AHEAD'], .82)]); R.thing('sign', *at(-2180, -6.9), E(-2180), [3], b=[dict(dia(2.5, [], .82), f='dia'), board(.38, .48, 2.42, WHT, INK, ['SPEED', 'LIMIT', '15'], 1)])
    R.thing('sign', *at(-533, -5.5), E(-533), [3.1], b=[limit(35, 2.6), board(.45, .45, 1.9, '#1c4e9a', '#f1f4ee', ['TSUNAMI', 'ZONE'], 1)])
    for x in (-964, -807): R.thing('sign', *at(x, 6.2), W(x), [2.7], b=[board(.61, .76, 2.3, WHT, INK, ['DO NOT', 'DRIVE ON', 'SHOULDER'], 1), board(.4, .22, 1.75, WHT, INK, ['BIKES'], 1)])
    for x, l in ((-1641, 6), (-362, 8.6), (-105, 9.2), (-14, 6)): R.thing('sign', *at(x, l), W(x), [2.7], b=[board(.75, .6, 2.35, WHT, INK, ['NO OVERNIGHT', 'PARKING', 'OR CAMPING'], 1), board(.32, .46, 1.75, WHT, INK, ['DAY', 'USE', 'ONLY'], 1)])
    R.thing('panel', *at(-895, 10.8), L.side(-895, -1)); R.thing('post', *at(-432, -8.7), 0, [1.7, .05], c='#dcdcd6')
    # ---- the white shed, the hydrants, the raised bed
    R.thing('shoreshed', *at(-1885, 13.5), L.side(-1885, -1)); R.thing('post', *at(-1902, 27), 0, [7, .13]); R.prop('hydrant', *at(-1918, 8.5), L.side(-1918, -1)); R.prop('hydrant', *at(-2210, 7.4), L.side(-2210, -1))
    R.run('curb', L.path(-1873, -1863, 8.6, 10), h=.3, c='#3b342b'); R.run('curb', L.path(-1866, -1855, 7, 11), h=.34, c='#3b342b'); R.thing('slab', *at(-1857, 12.8), L.side(-1857, -1), [3, 1.3, .7], c='#8c8c86')
    # ---- the picnic place: concrete bars between the parking places, white posts, tables
    for x in (-1763, -1757.5, -1752.5, -1747, -1741.5, -1736): R.thing('bar', *at(x, 8.2), L.along(x, 1))
    for x in (-1711, -1713.6, -1722, -1731.5, -1736, -1743, -1747, -1751): R.thing('post', *at(x, 12.6), 0, [1, .12], c='#d3d3cd')
    R.run('curb', L.path(-1752, -1709, 12.1, 14), h=.2, c='#3f372e')
    for x, l in ((-1736, 19.5), (-1757, 21)): R.prop('trailtable', *at(x, l), L.side(x, -1))
    for x, l in ((-1724, 18.6), (-1747, 18.4)): R.prop('trailbench', *at(x, l), L.side(x, 1))
    R.thing('domecan', *at(-1752.5, 18.2), L.side(-1752, -1), c='#1d1f20')
    # ---- the rowing club's boathouse, in place of the brick block the map had there
    R.thing('boathouse', -1632.2, -2355.0, -2.949)
    # ---- the radio site: two low block huts under a rim of aerials, the lattice tower, a fence with barbed wire
    R.thing('radiohut', -342.4, -2605.1, L.side(-342, -1)); R.thing('radiotower', *at(-338.6, 21.4), .4, [33])
    x0, x1, z0, z1 = -350, -330.5, -2610.6, -2594.5; R.run('link', [x0, z0, x1, z0, x1, z1, x0, z1, x0, z0], h=1.9, s=2)
    for x, l in ((-329, 8.2), (-326.6, 8.8)): R.thing('post', *at(x, l), 0, [1.15, .2], c='#5a5244')
    for x, l, t in ((-319.5, 11.5, .16), (-318.4, 11.9, .24)): R.thing('stick', *at(x, l), L.along(x, 1), [3.2, t])
    R.thing('steelbox', *at(-327.6, 10.4), L.side(-327, -1), [1.4, 1, .8], c='#3a4a40')
    for l in (11.2, 12.6): R.thing('post', *at(-163, l), 0, [1.15, .2], c='#5a5244')
    # ---- paint and ground
    R.paint(L, -2570, 392, 'unc', lambda a, b: [9, 0, 10, 3.7, *([10, -3.7] if a > -300 or b < -2190 else [])])
    for a, b, l0, l1 in ((-905, -893, 3.9, 7.4), (-1108, -1097, 3.9, 6.8), (-2050, -2039, 3.9, 6.8)):
        for i in range(8): x = a + (b - a) * (i + .2) / 8; R.shape(0, [*at(x, l0), *at(x + .65, l0), *at(x + .65 + 1.2, l1), *at(x + 1.2, l1)])
        for l in (l0 - .1, l1): R.shape(0, [*at(a, l), *at(b + 1.2, l), *at(b + 1.2, l + .16), *at(a, l + .16)])
    R.ground(L, 'D', -2215, 62, -10, -28); R.ground(L, 'Y', -2215, -250, -4.5, -10); R.ground(L, 'Y', -2215, 62, 4.3, 30); R.ground(L, 'P', -250, 62, -3, -13.5, top=True); R.ground(L, 'X', -290, -250, -3, -5.4, rs=2)
    R.unlawn(L, -2215, 62, -30, 40); R.ground(L, 'X', -2215, 62, 4.3, 6.6, rs=2)
    for a, b, l in ((-2142, -2108, 15), (-2052, -2018, 14), (-1942, -1903, 13), (-1742, -1612, 16), (-1062, -1000, 9), (-906, -893, 8), (-332, -316, 22)): R.ground(L, 'X', a, b, 6.5, l, rs=2)
    R.unstall(L, -1775, -1595, 4, 40)
