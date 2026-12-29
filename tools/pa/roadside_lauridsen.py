"""Lauridsen Boulevard's bridge over Peabody Creek, its crossing with Race Street, and the way to them, from 35 Mapillary photos taken from cars in autumn 2021 and early spring 2015 (CC BY-SA 4.0, see NOTICE.md).
Places are map metres east (x) and metres to the right of the street's middle for someone who drives east, or left of it (-). Where the paint and the curbs lie was read from the county's aerial picture.
Names of businesses and what is written on private signs are left out."""
import math
from roadside_east101 import GREEN, INK, PALE, WHITE, YELLOW, land
from roadside_kit import Line, Way, board
WAY = ((95.77, 1470.9), (116.49, 1475.91), (140.84, 1481.8), (184.49, 1492.15), (217.16, 1500.7), (244.11, 1507.18), (268.15, 1512.96), (319.1, 1523.72), (328.19, 1526.16), (339.96, 1529.37), (349.24, 1531.77), (371, 1538.24), (381.03, 1541.24), (394.97, 1544.52), (461.46, 1560.22), (523.78, 1574.53))
RACE = ((339.96, 1529.37), (342.86, 1517.58), (356.82, 1463.41), (366.95, 1428.73), (373.82, 1408.59), (380.73, 1395.72))
BRIDGE = ((268.15, 69.54, 1512.96), (319.1, 68.62, 1523.72)); WIDE = 19                                                # the deck: its ends with their heights, and its width with both walks
LANES = (                                                                                                         # from, to, how wide, and the lines with their metres from the middle (lanes.ts)
    (95, 150, 15, (2, -3.7, 1, -5.8, 2, 3.7, 1, 5.8, 7, 0)), (150, 188, 15, (0, -3.7, 0, -5.8, 2, 3.7, 1, 5.8, 7, 0)), (188, 212, 15, (2, -3.7, 1, -5.8, 2, 3.7, 1, 5.8, 7, 0)), (212, 224, 15, (7, 0)),
    (224, 249, 14.5, (2, -5, 2, 4.9, 12, 0)), (249, 259, 14.5, (2, -5.6, 2, 5.2, 12, -.4)), (259, 268.15, 14.5, (2, -5.8, 2, 5.2, 12, -.9, 13, 1.9)), (319.1, 340, 11.5, ()))
EAST = ((340, 354.4, 13, ()), (354.4, 376, 13, (12, .2, 13, -3.3)), (376, 395, 13, (7, 0)))
# the parapet from the bridge round the northwest corner and along Race Street, and round the southwest corner: x, z
NORTH = ((322.4, 1513), (325, 1512.7), (328.6, 1511.2), (332.3, 1508.5), (335.6, 1505), (337.9, 1500), (339.3, 1494.3), (341.8, 1485), (345, 1475), (347.9, 1464.7), (350.3, 1458), (352.7, 1450), (354.9, 1441), (357.7, 1430.4), (360.9, 1424.8))
SOUTH = ((316.9, 1532.8), (319.6, 1534), (322.2, 1535.9), (324.6, 1538.3), (326.6, 1541), (328.2, 1543.6), (329.4, 1546.2))
FENCE, STEEL, ASH = '#6f6a60', '#8d9496', '#8b8d8c'


def line(): return Line(list(WAY))


def shelves():
    """Where the ground behind the curbs is level with the street up to the parapet, for level_lots.py: the lidar's grid blurs the edge of the ravine into the walks there. Corners of the edge, each with a place on the street as high as it."""
    n = [((x + 5.2 * u, z + 5.2 * v), (x, z)) for (x, z), (u, v) in ((p, side(NORTH, i, 1)) for i, p in enumerate(NORTH))]; s = [((x + 5.2 * u, z + 5.2 * v), (x, z)) for (x, z), (u, v) in ((p, side(SOUTH, i, -1)) for i, p in enumerate(SOUTH))]; return n, s


def side(p, i, k):
    "The way to the right (1) or left (-1) of a row of corners, at one of them."
    a, b = p[max(0, i - 1)], p[min(len(p) - 1, i + 1)]; l = math.dist(a, b); return -(b[1] - a[1]) / l * k, (b[0] - a[0]) / l * k


def road(R, L):
    Q = L.at; C = Way(RACE); E = lambda x, k=1: L.along(x, k); D = lambda s, k=1: (lambda t: round(math.atan2(t[0] * k, t[1] * k), 3))(C.dir(s)); S = L.s_of; G = land(R.D)     # E: the heading along Lauridsen (1 east, -1 west), D: along Race (1 north, -1 south)
    sign = lambda x, z, yaw, n, *b, y=None: R.thing('sign', x, z, yaw, n, b=list(b), y=y); pic = lambda f, w, h, y, *t: dict(board(w, h, y, WHITE, INK, list(t)), f=f); plate = lambda w, h, y, c, i, *t: board(w, h, y, c, i, list(t), 1); back = lambda w, h, y: board(w, h, y, ASH, INK, [])
    paint = lambda *p, w=.5, c='#c9c7bd', y=None: R.run('paint', p, s=w, c=c, h=.03, y=y)
    # ---- the lanes: single raised markers in the middle, pairs of them near the crossing, and room to turn left
    R.relane(L, 'sec', [(S(a), S(b), w, m) for a, b, w, m in LANES], 0); R.relane(L, 'ter', [(S(a), S(b), w, m) for a, b, w, m in EAST], 0)
    R.relane(C, 'sec', ((0, 18, 15, ()), (18, 52, 15, (12, 1.7, 13, -2.2)), (52, 66, 15, (12, .9)), (66, 115, 15, (12, 0))), 0)
    for x, z in ((126.12, 1483.13), (128.35, 1473.89), (253.43, 1514.31), (255.65, 1505.07)): R.unmark(x, z, .1)                      # painted twice
    R.redeck(BRIDGE[0][0], BRIDGE[0][2], WIDE, (2, 6, 2, -5.3, 12, 1, 13, -2))
    deck = lambda x, l, up=0: (lambda q: (q[0], q[1], round(BRIDGE[0][1] + (BRIDGE[1][1] - BRIDGE[0][1]) * (x - 268.15) / 50.95 + .055 + up, 3)))(Q(x, l))
    for x, k in ((285, 'leftmark'), (297.5, 'onlymark'), (309.5, 'leftmark')): a, b, y = deck(x, .5); R.thing(k, a, b, E(x), y=y)
    for x, z, k in ((264, 1513, 'leftmark'), (351.3, 1485.3, None), (348.4, 1495.5, None), (356.1, 1532.2, None), (366.4, 1534.9, None)):
        if k: R.thing(k, x, z, E(x))
        else: R.thing('leftmark', x, z, D(40, -1) if z < 1500 else E(x, -1))
    R.thing('onlymark', 360.6, 1533.7, E(360, -1)); R.thing('onlymark', 352.9, 1478.6, D(50, -1))
    # ---- crosswalks of thick bars on all four sides, stop lines, and the green place where bicycles wait
    R.unmark(344, 1513.17, .5); R.unmark(349.66, 1531.9, .5)
    for a, b, n, u, l in (((332.8, 1511.7), (327.4, 1534.7), 15, (.972, .235), 2.3), ((329.7, 1537.8), (346.3, 1539.7), 11, (.17, -.985), 2.4), ((334.9, 1511.1), (349.6, 1519.4), 10, (.25, -.968), 2.4), ((351.8, 1520.5), (349.9, 1539), 13, (.968, .25), 2.3)):
        for i in range(n): x, z = (a[j] + (b[j] - a[j]) * i / (n - 1) for j in (0, 1)); paint(x - u[0] * l / 2, z - u[1] * l / 2, x + u[0] * l / 2, z + u[1] * l / 2, w=.62)
    paint(336.3, 1509, 339, 1510.2); paint(343.7, 1507, 347, 1507.7); paint(355, 1525.9, 353.6, 1533.7)
    paint(326, 1524.9, 325.2, 1530, 324.4, 1534.6, w=3.3, c='#3f8a4c'); paint(313.6, 1530, 318.6, 1531.2, 323, 1533.3, w=1.45, c='#3f8a4c'); paint(324.1, 1524.7, 322.6, 1531.8, w=.42); R.thing('bikemark', 325.5, 1528.6, E(326), y=round(G(325.5, 1528.6) + .03, 3)); paint(315.8, 1529.4, 319.5, 1530.3, 322.4, 1531.6, w=.22)
    # ---- the corners: asphalt out to the curbs, walks behind them, walls round the ravine's edge
    R.patch('A', (319, 1514.6, 322, 1515, 326, 1514.3, 329.6, 1512.9, 332.8, 1510.6, 335.4, 1507.9, 337.4, 1504.8, 338.9, 1501.2, 340, 1497.4, 344, 1497.4, 340, 1524, 319, 1524)); R.patch('A', (318.4, 1524, 338, 1524, 336, 1546, 330.8, 1546, 330.2, 1543.6, 328.7, 1540.4, 326.6, 1537.6, 324, 1535.2, 321.2, 1533.2, 318.4, 1531.9, 316.4, 1531.8)); R.patch('C', (321, 1533.4, 324, 1535.3, 326.6, 1537.7, 328.7, 1540.5, 330.2, 1543.7, 330.8, 1546, 330.4, 1547.4, 329.2, 1546.4, 328, 1543.7, 326.4, 1541.1, 324.4, 1538.4, 322, 1536, 319.4, 1534.1))
    R.run('curb', (319.3, 1515.2, 322, 1514.9, 326, 1514.2, 329.6, 1512.8, 332.8, 1510.5, 335.4, 1507.8, 337.4, 1504.7, 338.9, 1501.1, 340, 1497.3), h=.13); R.run('curb', (318.4, 1532, 321.2, 1533.3, 324, 1535.3, 326.6, 1537.7, 328.7, 1540.5, 330.2, 1543.7, 330.8, 1546), h=.13)
    ne = (350.7, 1513.5, 351.4, 1516, 351.3, 1518, 351.6, 1520, 352.3, 1522, 353.6, 1524, 355.2, 1525.6, 358, 1527.2, 360, 1527.9, 362, 1528.4); se = (343.7, 1544, 345.3, 1541.9, 347, 1540.8, 348.5, 1540.1, 350, 1539.7, 351.5, 1539.6, 353, 1539.8, 355.4, 1540.5)
    R.patch('A', (*ne, 362, 1532, 344, 1527)); R.patch('A', (*se, 356, 1536, 342, 1532, 340, 1544)); R.run('curb', ne, h=.13); R.run('curb', se, h=.13)
    h = lambda p, k: [round(G(x + 5.2 * u, z + 5.2 * v) + .08, 2) for i, (x, z) in enumerate(p) for u, v in [side(p, i, k)]]; n, s = (deck(268.15, k * (WIDE / 2 - .13), .1) for k in (-1, 1)); n1, s1 = (deck(319.1, k * (WIDE / 2 - .13), .1) for k in (-1, 1)); flat = lambda *p: [v for q in p for v in q[:2]]
    R.run('parapet', flat((265.7, 1502.5), n, n1, *NORTH), h=.92, s=1, y=[69.72, n[2], n1[2], *h(NORTH, 1)]); R.run('parapet', flat((261, 1520.3), s, s1, *SOUTH), h=.92, s=-1, y=[69.74, s[2], s1[2], *h(SOUTH, -1)])
    R.thing('wedge', 360.9, 1424.8, D(110), [2.2, .92], y=round(G(364, 1426.5) + .08, 2))
    R.run('guard', (250.8, 1498.7, 256, 1500, 261, 1501.2, 265.7, 1502.3), s=-1); R.run('guard', (241.4, 1515.2, 247, 1516.6, 254, 1518.4, 261, 1520.2), s=1)
    for x, z, k in ((250.5, 1498.6, []), (241, 1515.3, ['r'])): sign(x, z, E(x, -1), [1.35], dict(board(.3, .92, .95, YELLOW, INK, k), f='stripes'))
    R.fell((324, 1508, 336, 1508, 336, 1518, 324, 1518)); R.strip((262, 1495, 330, 1500, 330, 1537, 262, 1530), ('streetlamp', 'polelamp')); R.strip((321, 1530, 326, 1530, 326, 1535, 321, 1535), ('polelamp',))
    R.patch('C', (*Q(257, 7.3), *Q(268.6, 7.3), *Q(268.6, 9.3), *Q(261, 9.3))); R.cut(L, 'W', 312, 336, 4, 15.2)
    # ---- signals on mast arms where they stand, with what hangs on their arms
    for k, was, (x, z), a, name in ((8, (333.03, 1519.83), (322.7, 1513.6), -.25, 'S Race St'), (9, (329.77, 1535.21), (329.7, 1545.1), 1.33, 'E Lauridsen Blvd'), (10, (346.86, 1538.57), (351.2, 1541.2), 2.9, 'S Race St'), (11, (349.9, 1523.29), (354.5, 1518.5), -1.79, 'E Lauridsen Blvd')):
        R.restand('signal', was, (x, z)); at = lambda d, f=.16: (round(x + math.sin(a) * d + math.cos(a) * f, 2), round(z + math.cos(a) * d - math.sin(a) * f, 2)); yaw = round(a + math.pi / 2, 3); y = round(G(x, z), 2)
        sign(*at(1.28 if len(name) < 12 else 1.36), yaw, [0], plate(1.35 if len(name) < 12 else 1.8, .34, 5.5, '#1f8a72', WHITE, name), y=y); sign(*at(3.75), yaw, [0], pic('greenball', .62, .8, 5.45), y=y); R.thing('armcam', x, z, a, [3.75, 5.78], y=y)
    R.thing('mastlamp', 351.2, 1541.2, -.3); R.prop('streetlamp', 333.5, 1509.1, .35, 1); R.thing('walkpost', 333.9, 1509.5, .9, [2.7]); sign(322.95, 1513.55, E(323), [0], pic('bikelane', .55, .72, 2.95), y=round(G(322.7, 1513.6), 2)); R.strip((325, 1530, 336, 1530, 336, 1550, 325, 1550), ('nameplate',))
    R.thing('walkpost', 323.5, 1537.7, 1.2, [2.8], y=round(G(324.5, 1536.6), 2)); sign(320.9, 1535.4, E(321, -1), [3.1], pic('stophere', .62, .92, 2.25), board(.72, .4, 2.95, '#4a2a26', PALE, ['ARTS CENTER', '\u2191'], 1)); sign(318.1, 1533.75, D(10), [0], board(.4, .5, 1.25, '#c2559a', INK, []))
    # ---- signs on the way to the bridge and behind its walls
    R.resign((), (247.9, 1517.7, E(248, -1), 's20'), (222.3, 1511.5, E(222, -1), 'np'), (360.5, 1422.4, D(110), 's20')); sign(247.82, 1517.66, E(248, -1), [2.75], plate(.62, .22, 2.62, '#c6d42a', INK, 'SCHOOL')); sign(360.55, 1422.35, D(110), [2.75], plate(.62, .22, 2.62, '#c6d42a', INK, 'SCHOOL'))
    sign(243.6, 1516.8, E(243, -1), [2.8], pic('hospital', .76, .76, 2.4), plate(.76, .22, 1.88, '#2456a0', WHITE, '\u2190')); sign(258.4, 1521.6, E(258, -1), [2.6, 1], pic('park', 1.75, 1.1, 2, '>Olympic', '>National Park', '-', '>Visitor Center', '>Hurricane Ridge'))
    y = 69.3; sign(279.5, 1526, E(279, -1), [3.6], pic('toward', .66, 1.05, 3.05, 'TO', '101'), plate(.86, .62, 2.18, GREEN, WHITE, 'Peninsula', 'College', '\u2191'), y=y); sign(276, 1504.7, E(276), [3.1], back(.76, .92, 2.6), y=y)
    R.thing('slantlamp', 263.6, 1501, .24); R.restand('pole', (258.82, 1496.3), (259, 1498.7)); R.restand('nameplate', (210.67, 1508.82), (219.9, 1511.5))
    up = lambda x, z, l=3.2: round(G(*C.on(C.where(x, z)[0], -l)), 2); sign(352.3, 1448.4, 2.28, [2.9], pic('both', 1.15, .85, 2.35), y=up(352, 1448)); sign(349.3, 1457.4, D(70), [3.3], plate(1.15, .72, 2.95, GREEN, WHITE, 'PENINSULA', 'COLLEGE', '\u2190'), plate(1.1, .72, 2.18, '#4f2a24', WHITE, 'FINE ART', 'CENTER', '\u2190'), y=up(350, 1457))
    sign(344.3, 1474.9, D(56), [3.3], pic('library', .8, .82, 2.95), plate(.8, .34, 2.34, GREEN, WHITE, 'LIBRARY'), plate(.8, .2, 2.05, GREEN, WHITE, '\u2192'), y=up(345, 1475)); R.thing('post', 349.4, 1453.9, 0, [8.4, .14], c='#6e665b')
    # ---- the southeast corner: a wall of dark rocks round it, tall evergreens and a wire fence on top; the northeast corner: a grass bank with the signals' cabinet between pale rocks
    P = (344.5, 1552.6, 345, 1548.6, 346.3, 1545.4, 348.8, 1543.3, 352, 1542.9, 358.4, 1542.4, 366, 1544.4, 372.5, 1546, 378.6, 1548.2); R.run('rockery', P, h=1.6, s=1, y=[round(G(P[i] - 1.6 * u, P[i + 1] - 1.6 * v) + .02, 2) for i in range(0, len(P), 2) for u, v in [side(list(zip(P[::2], P[1::2])), i // 2, 1)]])
    R.unpole((344.17, 1545.19), (359.62, 1548.84)); R.restand('polelamp', (359.62, 1548.84), (364.2, 1545.2)); R.run('link', (358, 1543.7, 366, 1545.7, 372.3, 1547.3, 378, 1549.3), h=1.15)
    for i, (x, z) in enumerate(((345.9, 1550.6), (346.3, 1549), (346.9, 1547.5), (347.9, 1546.3), (349.2, 1545.5), (350.6, 1545.1), (352, 1545), (353.4, 1544.8), (354.8, 1544.7), (356.1, 1544.6), (347.9, 1548.4), (349.2, 1547.1), (350.9, 1546.7), (352.7, 1546.5), (354.4, 1546.3))): R.thing('cypress', x, z, i * 1.3, [(4.4, 5.1, 4.7, 5.4, 4.9)[i % 5] - (.9 if i in (0, 8, 9) else 0), 1.5])
    R.fell((345, 1544, 358, 1543.6, 358, 1549, 345, 1552.5))
    R.prop('hydrant', 354.6, 1541.2, 0, 2); R.thing('steelbox', 348.7, 1541.9, 0, [.42, .75, .36], c='#767b79')
    R.fell((360, 1519, 372, 1519, 372, 1526, 360, 1526)); R.thing('steelbox', 362.3, 1525.6, E(360, -1), [1.5, 1.45, .75], c='#8f9493'); [R.rock(x, z, s) for x, z, s in ((360.6, 1525.4, .8), (361, 1524.4, .7), (360.2, 1524.5, .6), (363.9, 1524.9, .7))]
    for x, z, w, h, c in ((360.2, 1517.6, 2.4, 2.2, '#6f4a22'), (362.4, 1519.3, 2.2, 2, '#7a4a20'), (368.4, 1518.5, 2.6, 1.9, '#4a5a2c'), (365.6, 1520.6, 1.8, 1.3, '#3f5228')): R.thing('dome', x, z, 0, [w, h], c=c)
    R.run('planks', (363.2, 1482.8, 361, 1489, 358.6, 1499, 356.7, 1508.6), h=1.65, c=FENCE); R.run('rockery', (359.6, 1492, 357.8, 1499.4, 355.9, 1508.8), h=.55, s=-1); R.thing('steelbox', 388.6, 1535.2, E(388), [.6, 1.05, .62], c='#2a4a7a')
    # ---- west of the bridge: board fences at Lauridsen Court, a low wall under a dry bank
    R.run('planks', (218.9, 1521.4, 219, 1517.5, 221.2, 1515.1, 230.4, 1517.6), h=1.8, c=FENCE); R.run('planks', (243.6, 1521.2, 250, 1523, 256.4, 1524.9), h=1.8, c=FENCE); R.run('wall', (186, 1504.4, 198, 1507.4, 203.6, 1508.75), h=.42, c='#8f8b81'); R.run('wall', (205.2, 1509.1, 206.8, 1509.5), h=.42, c='#8f8b81'); R.patch('h', (186, 1504.6, 198, 1507.6, 209.4, 1510.4, 208.6, 1514, 197, 1511.6, 185.4, 1508.6))
    R.fell((160, 1470, 171, 1470, 171, 1479, 160, 1479)); R.fell((203, 1481, 210, 1481, 210, 1488, 203, 1488)); R.fell((250, 1516, 255, 1516, 255, 1521, 250, 1521)); R.fell((259, 1495, 266, 1495, 266, 1500, 259, 1500)); R.fell((278, 1499, 285, 1499, 285, 1505, 278, 1505))      # the lidar took poles for firs
    R.retree((262, 1460, 320, 1460, 320, 1506, 262, 1506), (1,), 0, .75, .27); R.tree(172.6, 1471.6, 5.6, 0, 2.6); R.tree(176, 1475, 5, 0, 2)
    for x, z, w, h in ((198.3, 1481.4, 1.3, 1.7), (195.4, 1508.4, 1.9, 1.7), (209, 1489, .8, 1)): R.thing('dome', x, z, 0, [w, h], c='#46582f')
    R.run('link', (187, 1509.6, 200, 1512.7, 208.2, 1514.5), h=1.15); R.prop('hydrant', 207.5, 1511, 0, 2)
    R.patch('C', (203.9, 1508.9, 205, 1509.3, 202.6, 1512.7, 201.4, 1512.3)); R.run('wall', (203.7, 1509, 201.3, 1512.2), h=.5, c='#8f8b81'); R.run('wall', (205.1, 1509.5, 202.8, 1512.7), h=.5, c='#8f8b81')      # the ramp up the bank to the house
    R.run('planks', (389.8, 1531.6, 391, 1534, 395, 1536, 399.6, 1536.9), h=1.5, c=FENCE); [R.thing('dome', x, z, i, [2.3, .65], c='#33452a') for i, (x, z) in enumerate(((377.6, 1527.4), (379.6, 1528), (381.6, 1528.6), (383.6, 1529.3)))]
    for E2, k in ((((265.7, 1502.5), n[:2], n1[:2], *NORTH), 1), (((261, 1520.3), s[:2], s1[:2], *SOUTH), -1)):      # no leaves through the walls
        q = [(p[0] - side(E2, i, k)[0] * d, p[1] - side(E2, i, k)[1] * d) for d, o in ((-1.3, 1), (2.4, -1)) for i, p in list(enumerate(E2))[::o]]; R.prune(flat(*q)); R.mown(flat(*q))
