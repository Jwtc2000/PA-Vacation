"""Ediz Hook Road from the mill to the end of the photos, measured from 79 Mapillary photos of March 2015 and later (CC BY-SA 4.0, see NOTICE.md).
A ground grid was drawn on every photo, so each thing here is a place along the road (its x) and metres to the side of its middle: below 0 toward the open strait, above 0 toward the harbour."""
import math, random
from roadside_kit import board

YEL, BLK, WHT, INK = '#e0a21b', '#16181a', '#e9eae5', '#1d2326'
MIDDLE = [(-2566.2, -1807.8), (-2563.78, -1819.16), (-2560.53, -1830.44)]                # where the road leaves the bluff; the rest is read out of the map squares
WALL = (-2215, -200)                                                                     # the rock wall runs along the strait side between these

def dia(y, t, s=.75): return dict(board(s, s, y, YEL, BLK, t, 1), f='dia')
def limit(n, y=2.5): return board(.61, .76, y, WHT, INK, ['SPEED', 'LIMIT', str(n)], 1)

def spit(R, L):
    "R: the plan being written. L: the middle of the road, from the mill eastward."
    at, r = L.at, random.Random(1862); W, E = lambda x: L.along(x, -1), lambda x: L.along(x, 1)            # a board that faces west is read by drivers going out
    # ---- the rock wall: the big ones along the top beside the road, more of them down to the water
    R.rocks(L, *WALL, -7, -9, 1.5, (1.2, 1.9)); R.rocks(L, *WALL, -8.6, -12, 1.8, (1.3, 2.1)); R.rocks(L, *WALL, -11.5, -24, 1.2, (1.2, 2.2)); R.rocks(L, *WALL, -6.4, -7.4, .6, (.4, .9)); R.rocks(L, -200, 60, -16, -26, 1.6, (1.1, 2.2))
    R.shoreless(L, -2215, 60, -30, -5); R.bush(L, ((-2217, 60, -40, -4.5), (-1740, -1600, 4, 40), (-1900, -1870, 6, 20)))
    for a, b in ((-960, -640), (-628, -255)): R.run('sheet', L.path(a, b, -5.75, 12), h=.56)
    # ---- last year's grass between the curb and the rocks, and weeds on the harbour side
    for a, b, h in ((-2212, -1705, 1), (-1682, -1558, .95), (-1502, -1478, .8), (-1424, -1378, .8), (-1242, -1118, .9), (-1012, -978, .9), (-862, -838, .7), (-602, -538, .9)): R.run('reeds', L.path(a, b, -5.3, 12), h=h * 1.2, c='#7c6845'); R.run('reeds', L.path(a, b, -6.3, 12), h=h * 1.35, c='#7c6845')
    for a, b in ((-1558, -1502), (-1478, -1424), (-1378, -1242), (-1118, -1012), (-978, -862), (-838, -602), (-538, -262)): R.run('weeds', L.path(a, b, -5.2, 12), h=.24, s=.6)
    GAPS = ((-2142, -2108), (-2052, -2018), (-1942, -1903), (-1862, -1852), (-1742, -1612), (-1062, -1000), (-990, -984), (-906, -893), (-332, -316)); x = -2205
    while x < 40:
        e = min(x + 24, 40); cut = [g for g in GAPS if g[0] < e and g[1] > x]
        if cut: e = cut[0][0]
        if e - x > 2:
            R.run('weeds', L.path(x, e, 8.1, 12), h=.3, s=1.3); R.run('weeds', L.path(x, e, 11, 12), h=.42, s=1.6)
        x = cut[0][1] if cut else e
    for a, b, l, h in ((-1916, -1896, 9.6, .8), (-1874, -1856, 10.5, 1.5), (-1874, -1858, 11.8, 1.7), (-1795, -1776, 11, 1), (-1712, -1700, 15, .9), (-128, -96, 11, 1.1), (-245, -140, 11, .7)): R.run('reeds', L.path(a, b, l, 12), h=h, c='#736741')
    # ---- driftwood along the harbour side
    for a, b, n in ((-1455, -1379, 9), (-1310, -1290, 3), (-1135, -1000, 17), (-1200, -1180, 2), (-1590, -1540, 5), (-320, -250, 7), (-2095, -2060, 3)):
        for i in range(n): x = a + (b - a) * (i + r.random() * .7) / n; R.log(*at(x, 10.5 + r.random() * 2.6), (L.along(x, 1) / 6.2832 + (r.random() - .5) * .08) % 1, 3 + r.random() * 4)
    # ---- signs
    R.thing('sign', *at(-2192, 6.7), W(-2192), [2.9], b=[limit(35)])
    for x, l, f in ((-2205, 7.9, W), (-329, -5.2, E)): R.thing('sign', *at(x, l), f(x), [3.2, 1 if l > 0 else 0], b=[dia(2.65, ['WATCH FOR', 'WATER AND', 'ROCKS'], .9), board(.75, .32, 1.78, YEL, BLK, ['OVER ROADWAY'], 1)])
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
    R.paint(L, -2215, 392, 'unc', lambda a, b: [9, 0, 10, 3.7, *([10, -3.7] if a > -300 else [])])
    for a, b, l0, l1 in ((-905, -893, 3.9, 7.4), (-1108, -1097, 3.9, 6.8), (-2050, -2039, 3.9, 6.8)):
        for i in range(8): x = a + (b - a) * (i + .2) / 8; R.shape(0, [*at(x, l0), *at(x + .65, l0), *at(x + .65 + 1.2, l1), *at(x + 1.2, l1)])
        for l in (l0 - .1, l1): R.shape(0, [*at(a, l), *at(b + 1.2, l), *at(b + 1.2, l + .16), *at(a, l + .16)])
    R.ground(L, 'D', -2215, 62, -10, -28); R.ground(L, 'Y', -2215, -250, -4.5, -10); R.ground(L, 'Y', -2215, 62, 4.3, 30); R.ground(L, 'P', -250, 62, -3, -13.5, top=True); R.ground(L, 'X', -290, -250, -3, -5.4, rs=2)
    R.unlawn(L, -2215, 62, -30, 40); R.ground(L, 'X', -2215, 62, 4.3, 6.6, rs=2)
    for a, b, l in ((-2142, -2108, 15), (-2052, -2018, 14), (-1942, -1903, 13), (-1742, -1612, 16), (-1062, -1000, 9), (-906, -893, 8), (-332, -316, 22)): R.ground(L, 'X', a, b, 6.5, l, rs=2)
    R.unstall(L, -1775, -1595, 4, 40)
