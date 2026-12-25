"""The waterfront trail from the hotel east to the end of the photos, measured from 226 Mapillary photos taken 15 m apart in April 2026 (CC BY-SA 4.0, see NOTICE.md).
A ground grid was drawn on every photo, so each thing here is a place along the trail (its x) and metres to the side of the trail's middle: below 0 toward the sea, above 0 toward the bluff."""
import math, random
from roadside_kit import Line, board

def trail(R, L):
    "R: the plan being written. L: the middle of the trail."
    at, r = L.at, random.Random(1914)
    # ---- lamps: every 30 m or so on the bluff side, their hooked arm out over the trail
    for x in (300, 327.5, 354, 382, 407, 430, 458, 490, 518, 548, 578, 607, 639, 669, 699, 729, 760, 790, 820, 850, 880, 910, 940, 971, 1010, 1060, 1088, 1117, 1146, 1174, 1206, 1235, 1263, 1292): R.prop('traillamp', *at(x, 2.6), L.side(x, -1))
    R.prop('hooklamp', *at(121.6, 2.2), L.side(121.6, -1)); R.prop('trailblocks', *at(1028, 2.3), L.side(1028, -1))
    # ---- seats and small things in the grass
    for x, l in ((119, -4), (526, -3.6), (548, -4.4), (561, -4.4), (574, -4.5), (611, -3.4), (737.5, -2.9), (1068, -4.2), (1079, -4)): R.prop('trailbench', *at(x, l), L.side(x, -1))
    R.prop('trailtable', *at(511, -6), L.side(511, 1))
    for x, l in ((568, -3.6), (601, -3.1), (633, -3.3), (647, -3.7), (741, -3.4)): R.thing('slab', *at(x, l), L.side(x, 1), [.62, .16, .42])
    for x, l in ((675, -4.2), (720, -4.4), (802, -2.9), (864, -3.1), (893, -3.3), (1012, -3.2)): R.thing('hatch', *at(x, l), L.side(x, 1), [1.5, .9])
    R.thing('domecan', *at(299.5, -3.6), L.side(299, 1)); R.thing('dogbags', *at(301.6, -3.4), L.side(301, 1)); R.thing('post', *at(304, -2.9), 0, [.9, .09]); R.thing('yellowpost', *at(113.5, -2.7), L.side(113, 1))
    for x, l in ((908, -3.4), (910, -3)): R.thing('post', *at(x, l), 0, [.5, .13], c='#2b2a27')
    R.thing('steelbox', *at(453, 4.4), L.side(453, -1), [3.6, 2.7, 2.2])
    # ---- boards
    R.thing('sign', *at(121.6, 2.05), L.along(121.6, -1), [0], b=[board(.45, .5, 2.55, '#eceee9', '#1d2326', ['PEDESTRIANS', 'AND CYCLES', 'KEEP RIGHT'], 1), board(.45, .3, 2.08, '#eceee9', '#1d2326', ['DOGS ON', 'LEASH'], 1)])
    R.thing('sign', *at(430, 2.44), L.along(430, -1), [0], b=[board(.62, .34, 3.1, '#0f6a4a', '#f1f4ee', ['WATERFRONT', 'TRAIL'], 1)]); R.thing('sign', *at(1060, 2.44), L.along(1060, -1), [0], b=[board(.45, .6, 2.2, '#eceee9', '#1d2326', ['TRAIL', 'RULES'], 1), board(.3, .3, 1.2, '#1f6b52', '#f1f4ee', ['P'], 1)])
    R.thing('sign', *at(1010.5, -7), L.along(1010, -1), [2.1], b=[board(.5, .22, 1.95, '#0f6a4a', '#f1f4ee', ['BEACH ACCESS'], 1), board(.4, .5, 1.5, '#eceee9', '#a3202c', ['NO', 'FIRES'], 1)])
    R.thing('sign', *at(1547, -2.6), L.side(1547, 1), [2.4], b=[board(.3, .75, 1.3, '#eceee9', '#1d2326', ['TRAIL', 'NARROWS', 'AHEAD'])]); R.thing('sign', *at(1545, 4.4), L.along(1545, -1), [2.6], b=[board(.62, .5, 2.2, '#1c4e9a', '#f1f4ee', ['TRAIL', '<  >'], 1)])
    for x, l, w, h, t in ((1511, -2.85, .42, 1.5, ['OLD MILL', 'SITE', 'CLEANUP', 'IN', 'PROGRESS']), (1697, -4.35, 1.15, 1.5, ['NOTICE', 'CLEANUP SITE', 'KEEP OUT', 'NO DIGGING']), (1833, -4.2, .8, 1.1, ['NOTICE', 'NO ACCESS', 'TO BEACH']), (1990, -3.1, 1.1, .8, ['CLEANUP', 'SITE']), (2060, -3.3, .45, .4, ['KEEP OUT']), (2283, -3.1, .4, .5, ['KEEP', 'OUT']), (2331, -3, .34, .42, ['KEEP', 'OUT'])):
        old = w < .5 and h < .6; R.thing('sign', *at(x, l), L.side(x, 1), [0], b=[board(w, h, 1.45, '#6e6a48' if old else '#d9dbd5', '#2a2c20' if old else '#1d2326', t)])
    R.thing('sign', *at(1918, 3.35), L.side(1918, -1), [0], b=[board(.42, .95, 1.5, '#e4e6e1', '#1d2326', ['PRIVATE', 'ROAD'])]); R.thing('panel', *at(2392.5, 3.4), L.along(2392, -1))
    R.thing('sign', *at(2418, 5.4), L.along(2418, -1), [2.1], b=[board(.5, .32, 1.9, '#1c4e9a', '#f1f4ee', ['TRAIL'], 1), board(.38, .3, 1.5, '#e4e6e1', '#1f6b52', ['SHARE', 'THE PATH'], 1)])
    for x in (2905.4, 3610.4): R.thing('sign', *at(x, -2.75), L.along(x, -1), [0], b=[dict(board(.62, .3, .62, '#e2e2dc', '#c9750f', []), f='dots')])
    # ---- below Francis Street: a steel light mast, the meter and the transformer in their grey and green boxes, old footings in the water
    R.thing('mast', *at(957.6, 2.8), L.side(957, -1), [7.4]); R.thing('lookout', 967.4, 158, .571, y=11.75); R.thing('steelbox', *at(972.9, 3.6), L.side(972, -1), [.3, 1.35, .25], c='#878d8f'); R.thing('steelbox', *at(974.3, 4.4), L.side(974, -1) - .3, [1.1, 1.6, .7], c='#7f8688'); R.thing('steelbox', *at(976.2, 5), L.side(976, -1), [1.2, .95, 1.1], c='#2d3d33')
    for x, l, q in ((978, 5.8, .8), (979.4, 6.6, .7), (977.4, 7, .9), (980.4, 7.4, .6), (979, 8, .9)): R.rock(*at(x, l), q)
    for x, l, w in ((973, -13, 2.4), (981, -12, 2), (984, -10, 3)): R.thing('slab', *at(x, l), L.side(x, 1) + .2, [w, 1.5, .8], c='#2c2b27', y=.2)
    # ---- the hotel's edge: river stones in a strip, then a row of boulders
    R.rocks(L, 96, 137, 1.95, 3.1, 5, (.16, .34)); R.rocks(L, 96, 137, 3.2, 4.8, 1.5, (.55, 1.05))
    # ---- the old water main on the bluff side
    R.run('pipe', L.path(298, 446, 4.7, 6), h=.56)
    # ---- the two timber bridges and the one by the creek, the green bridge to the old mill
    for a, b in ((306, 325.5), (479.5, 490.5), (3151.5, 3169)):
        c = '#4f4d33' if a > 3000 else None
        for s in (-1, 1): R.run('timber', L.path(a, b - (4 if c and s > 0 else 0), s * 1.85, 40), s=s, c=c, y=R.deck(L, a, b))
    for s in (-1, 1): R.run('lattice', L.path(1836.6, 1873.6, s * 3.3, 60), s=s, h=1.45, y=R.deck(L, 1836.6, 1873.6))
    RAMP = (1798, 5.42, 1836.45, 7.66); R.ramp(L, *RAMP); up = lambda a, b, l: [round(RAMP[1] + (RAMP[3] - RAMP[1]) * (x - RAMP[0]) / (RAMP[2] - RAMP[0]) + .03, 2) for x in (a, b)]                       # the way up to the bridge
    for a, l in ((1809, -3.2), (1799, 3.2)): R.run('guard', L.path(a, 1836, l, 99), s=1 if l > 0 else -1, y=up(a, 1836, l)); R.run('wall', L.path(1799, 1836, l, 99), h=2.5, c='#4a4733', y=[v - 2.6 for v in up(1799, 1836, l)])
    for a, b, l in ((1874.5, 1889, -3.35), (1874.5, 1899, 3.35)): R.run('guard', L.path(a, b, l, 8), s=1 if l > 0 else -1)
    # ---- the fences of the old mill
    K = dict(h=2.25); R.run('link', L.path(1326, 1546, -2.95, 12), **K); R.run('link', [*at(1326, -2.95), *at(1325, -3.6)], **K); R.run('link', [*at(1324.4, -9.4), *at(1323.6, -24)], **K); x, z = at(1324.7, -6.5); R.thing('gate', x, z, L.along(1324, 1), [5.6, 1.95])
    R.run('link', [*at(1546, -2.95), *at(1549, -14)], **K); R.run('link', [*at(1590, -16), *at(1596, -4.6)], **K); R.run('link', L.path(1596, 1771, -4.65, 12), **K); x, z = at(1774.5, -4.7); R.thing('gate', x, z, L.side(1774, 1), [6, 1.95]); R.run('link', L.path(1778, 1836, -4.9, 12), **K)
    R.run('link', L.path(1744, 1759, 6, 8) + L.path(1762, 1764, 3.9, 8), **K); x, z = at(1768.5, 4); R.thing('gate', x, z, L.side(1768, -1), [7, 2.1]); R.run('link', L.path(1773, 1836, 4.6, 12), **K)
    R.run('link', L.path(1874, 1986, -4.2, 12), **K); R.run('link', L.path(1874, 1912, 4.6, 12), **K); x, z = at(1915.5, 3.7); R.thing('gate', x, z, L.side(1915, -1), [6, 2]); R.run('link', L.path(1919, 1986, 3.6, 12) + [*at(1992, 2.4)] + [*at(1994, 9)], **K); R.run('link', L.path(1986, 2200, -3.2, 14) + L.path(2214, 2300, -4.9, 14) + L.path(2314, 2388, -3.2, 14), **K); R.run('link', [*at(2396, 3.9), *at(2399, 11)], h=2.3, c='#6a5548')
    R.run('link', [*at(3157, 2.4), *at(3158, 8)], h=1.9); R.run('link', [*at(3171.5, 2.2), *at(3176, 3.4), *at(3177, 9)], h=2)
    for x in (2391.5, 2394): R.thing('post', *at(x, 3.7), 0, [1.55, .12], c='#6e3f28')
    # ---- the old mill's chimney, a vent, a street light, pipes left lying
    R.thing('stack', *at(1406, -9.4), 0, [12.4, .75]); R.thing('vent', *at(1393, -6), L.along(1393, 1), [3.4]); R.thing('polelight', *at(1660, -22), L.along(1633, 1), [8]); R.thing('post', *at(1643, 5.4), 0, [7.4, .15], c='#5b564c'); R.thing('post', *at(1643.6, 5.7), 0, [4.6, .1], c='#4c483f')
    for x, l, t, q in ((2424, -11.6, .1, .82), (2427.4, -12.4, .1, .8), (2430.6, -12, -.1, .8), (2433.6, -12.8, .05, .84), (2436.6, -13, .15, .8), (2426, -14.8, .3, .7), (2431, -15.4, 0, .75)): R.thing('culvert', *at(x, l), L.along(x, -1) + t, [q, 2.6], c='#6b3b28' if x > 2433 else '#3b3733')
    # ---- sea walls of old concrete blocks, and rocks between them
    for a, b, l in ((2906, 2930, -2.55), (2955, 3005, -2.6), (3511, 3534.5, -2.6), (3572, 3590, -2.6), (3611, 3622, -2.75)): R.run('blocks', L.path(a, b, l, 6), h=1.02)
    for a, b, l0, l1, d in ((328, 441, -6.2, -3.3, 1.3), (455, 479, -6, -3.2, 1.3), (1014, 1048, -7, -4.2, .9), (2930, 2954, -5.4, -2.6, 1.5), (3385, 3420, -4.4, -2.8, 1.2), (3462, 3510, -5, -2.9, 1.1), (3535, 3548, -4.6, -2.7, 1), (3553, 3571, -4.4, -2.5, 2), (3591, 3610, -5, -2.3, 2.6), (3623, 3650, -5.2, -2.4, 2.6)): R.rocks(L, a, b, l0, l1, d, (.6, 1.45))
    R.rocks(L, 1022, 1052, 4.6, 7.4, 2.2, (.8, 1.5)); R.rocks(L, 3553, 3660, -2.7, -1.8, 5, (.12, .3))
    for x, l, s in ((2757, -9, 3.2), (3266, -5, 2.4), (3278, -4.9, 2.6), (2610, -12, 1.8), (3258, -7, 1.3)): R.rock(*at(x, l), s)
    R.thing('post', *at(3039, -4.6), .4, [2, .14]); R.thing('post', *at(3437, -6), 1, [1.4, .07]); R.run('wall', L.path(1024, 1052, 8.4, 10), h=.7)
    for x, l, t in ((2902.5, -3.6, .3), (2903.6, -3.2, .5), (2900.5, -4.2, .15), (2790, -6, .4), (3090, -6, .7)): R.log(*at(x, l), t)                                                                     # drift logs thrown up on the bank
    for a, b, l, h in ((150, 226, -3.8, .9), (226, 292, -3.6, 1.5), (226, 292, -5, 1.5), (330, 470, -3, .5), (858, 884, -5.4, .8), (2690, 2745, -4, 1.1), (2866, 2903, -4.6, 1.5), (2876, 2900, -3.2, .7), (2914, 2927, -3.9, 1.5), (2990, 3090, -4.6, .7), (3200, 3262, -4, .7), (3436, 3475, -4.4, 1), (1600, 1745, -4, .5), (1905, 1986, -3.4, .7), (1990, 2386, -2.7, .5), (2060, 2380, 3, .5), (2400, 2890, 2.6, .5), (2930, 3700, 2.6, .5)): R.run('reeds', L.path(a, b, l, 12), h=h, c=None if h > .6 else '#6f8a3a')
    for l in (-2.6, -4.2, -5.8): R.run('daisies', L.path(1086, 1200, l, 12))
    for a, b, l in ((404, 446, 3), (404, 446, 4.2), (975, 1000, 3), (975, 1000, 5), (948, 962, -2.6)): R.run('daisies', L.path(a, b, l, 12), c='#d9b11c' if l != 5 else None)
    # ---- trees by the water: cherries, young maples, alders. x, side, height, kind (0 broadleaf, 1 conifer, 2 cherry, 4 the bluff's thin leaning alder), crown
    for x, l, h, k, c in ((444, -5, 7, 0, 2.6), (452, -5.4, 6, 4, 2.2), (457.5, -4.6, 8, 0, 2.8), (524.5, -4.4, 6, 2, 3), (539, -3.4, 5.6, 2, 3), (548.5, -5.8, 7, 0, 3), (555.5, -4, 8, 0, 3.8), (559, -3, 4.4, 2, 2), (591.5, -3.2, 5, 2, 2.6), (596, -3.4, 5.6, 2, 3), (607.5, -3, 5, 2, 2.6), (618.5, -3.9, 8.4, 0, 2.9), (625, -3.2, 5, 2, 2.6), (638.5, -3, 4.4, 2, 2.4), (645.5, -4, 8, 0, 3), (743, -3, 5, 2, 2.6), (747, -2.9, 5, 2, 2.6), (751.5, -3.1, 6, 2, 3.4), (792, -3.2, 2.8, 4, 1.6), (814, -3, 5.4, 2, 2.8), (820, -2.9, 5, 2, 2), (850, -3.5, 5.4, 2, 2.8), (868.5, -3, 4.4, 2, 2.2), (889.5, -3.9, 5, 2, 2.5), (926, -3.5, 3.6, 2, 1.6),
        (1076.5, -5.6, 3.6, 4, 1.4), (1191, -7.4, 4, 4, 2.2), (1187, 3.6, 13, 0, 5.4), (1268, -12, 3.4, 0, 2.4), (1320, -13, 7, 0, 2.6), (1401, -8, 9, 0, 3.6), (1431, -8, 8, 0, 3.4), (1475, -4.6, 9, 4, 2), (1478, -4.8, 10, 4, 2), (1481, -5, 9.6, 4, 2), (1461, -4.4, 9, 4, 2.6), (1778, -7, 4.4, 0, 1.8), (1790, 5.6, 5, 0, 1.8), (1955, -5, 4.6, 0, 1.6), (2031, -5.2, 5, 4, 1.8), (2052, -4.6, 6, 4, 2.2), (2072, -4.8, 7.4, 4, 2), (2076, -5, 8, 4, 2), (2080, -4.6, 8, 4, 2.4), (2087, -5, 6, 0, 2.6),
        (2407, -16, 6, 0, 2.6), (2428, -19, 7, 0, 2.6), (2545, -5.4, 11, 1, 3), (2551, -6, 9, 4, 2), (2555, -6.4, 10, 4, 2), (2558, -5, 10, 4, 2.2), (2562, -5.6, 9.6, 4, 2), (2577, -4.4, 11, 4, 2.6), (2586, -5, 9, 0, 3), (2592, -5.4, 7, 4, 2.4), (2621, -4.2, 5.6, 4, 2.2), (3037, -4, 10, 4, 2.8), (3040, -3.8, 9.6, 4, 2.4), (3057, -3.3, 9, 4, 2.8), (3103, -5, 5, 0, 2.6), (3108, -4.6, 5.4, 0, 2.4), (3113, -4.4, 6, 0, 2.6), (3118, -4.6, 6, 4, 2.4), (3134, -5.8, 11, 4, 2.6), (3138, -4.4, 11, 4, 2.4), (3143, -5.6, 12, 4, 2.6), (3148, -4.2, 11, 4, 2.2), (3152, -7, 12, 4, 2.4), (3157, -5.4, 11, 4, 2.4), (3161, -7.4, 11, 4, 2.2), (3193, -7.4, 9.6, 4, 2.6), (3208, -3.6, 9.6, 4, 2.6), (3343, -7, 11, 4, 2), (3346, -8, 11.6, 4, 2), (3350, -6, 11, 4, 2.2), (3354, -7.4, 11, 4, 2), (3364, -5, 10, 4, 2), (3367, -5.4, 9.6, 4, 1.8), (3443, -4.2, 5, 0, 1.6), (3459, -4.4, 5.6, 0, 1.9)): R.tree(*at(x, l), h, k, c)
    R.tree(296, -29.4, 13, 0, 5); [R.tree(*at(x, l), h, 3, c) for x, l, h, c in ((580, 4.4, 9, 1.7), (648, 4, 9, 1.8), (757, 4.4, 10, 1.9), (816, 4.6, 9, 1.7), (842, 5, 8, 1.7))]                                                             # trunks grown over with ivy
    R.cut(L, 'D', 137.6, 140.4, -1.6, -6.8); R.tree(*at(139, -5.4), 4, 1, 1.5); [R.tree(*at(x, l), h, 3, c) for x, l, h, c in ((1014, 5, 6, 3), (1019, 7, 6.4, 3), (1012, 9, 6.6, 3))]
    # ---- the bluff's foot is alder and maple, not fir: the firs the lidar guessed here become alders, and alders fill the gaps
    R.only(L, ((292, 1312), (2400, 2700), (2990, 3700)), -14, -1.6); R.leafy(L, 300, 3700, -30, 26, but=((2545, -5.4), (139, -5.4), (1014, 5), (1019, 7), (1012, 9)))
    for a, b, gap in ((520, 940, 7), (1040, 1300, 6), (1430, 1545, 4), (1560, 1735, 6), (1990, 2180, 4), (2250, 2410, 5), (2420, 3700, 4.4)):
        x = a
        while x < b: R.tree(*at(x, r.uniform(3.6, 9)), r.uniform(10.5, 15.5), 4, r.uniform(2.4, 3.2), room=2.4); x += gap * r.uniform(.7, 1.35)
    # ---- brush the lidar saw where the photos show lawn, rocks, a wall or the pipe
    R.bush(L, ((112, 292, -7, -1.4), (292, 1010, -14, -1.4), (1010, 1312, -5, -1.4), (296, 448, 1.4, 6.4), (448, 1262, 1.4, 3), (1316, 2400, -5.4, 0), (1316, 1900, 0, 3.8), (2388, 2400, 0, 5), (2700, 3720, -7, -1.4), (2400, 3720, 1.4, 2.9), (1018, 1052, 1.4, 8), (3151, 3172, -3, 3)))
    # ---- what the trail is made of
    R.pave(L, ((101, 1262, 'V', 3.4), (1262, 1552, 'E', 3.5), (1552, 1986, 'V', 6.6), (1986, 2356, 'E', 3.6), (2356, 3720, 'V', 3.3))); R.wide(1836, 1875, 6.6)
