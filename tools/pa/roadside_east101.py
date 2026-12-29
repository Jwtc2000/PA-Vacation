"""US 101 from the ramp of the Tumwater Truck Route down through the cut in the bluff and up to the first houses of Lauridsen Boulevard, from 100 Mapillary photos taken from a car in autumn (CC BY-SA 4.0, see NOTICE.md).
Places are metres along the road's middle from the west and metres to the right (or left, -) of it. The photos' own places lag 8 to 17 m behind the road, by what the county's aerial picture shows of the same rails, streets and poles; `q` puts that right.
Names of businesses and what is written on private signs are left out."""
import json, math, os, random
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from roadside_kit import Line, board
WAY = ((-2597.08, 1298.91), (-2513.78, 1286.99), (-2419.41, 1273.77), (-2381.43, 1268.44), (-2291.65, 1255.86), (-2190.92, 1240.91), (-2036, 1220), (-1908, 1202), (-1780, 1184), (-1676.05, 1169.38), (-1652.5, 1166.06), (-1643.35, 1164.87), (-1615.33, 1160.1), (-1562.24, 1152.51), (-1548.35, 1150.62), (-1524.4, 1147.36), (-1458.15, 1138.36), (-1430.52, 1133.92), (-1420.65, 1133.17), (-1396.8, 1131.35), (-1376.56, 1129.81), (-1331.21, 1130.89), (-1293.72, 1136.2), (-1269.87, 1141.6), (-1249.96, 1146.18), (-1182.16, 1162.45), (-1164.66, 1166.68), (-1140.53, 1172.59))
def line(): return Line(WAY)
LAG = ((0, 11), (800, 11), (850, 12), (985, 17), (1010, 17), (1173, 12), (1350, 10), (1500, 8))
def q(s): a, b = next((a, b) for a, b in zip(LAG, LAG[1:]) if s <= b[0]); return s + a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0])
SHOULDER, RAIL = '#5c5850', '#7b8083'
WHITE, INK, GREEN, YELLOW, BLUE, BACK, PALE = '#d9dad4', '#1d1f20', '#0f7a4d', '#d3a51c', '#24508f', '#a3a8a8', '#e9ebe6'
TAN = ('#6b513a', '#5b4531', '#7a5f43')
LANES = (                                                                                                        # from, to, how wide, and the lines with their metres from the middle (lanes.ts), read from the county's aerial picture
    (214, 447, 11, (10, -3.8, 11, 0, 10, 3.8)), (447, 1268, 11, (10, -3.8, 3, 0, 10, 3.8)), (1268, 1296, 11.6, (10, -4.4, 3, -.7, 10, 3.9)), (1296, 1346, 14, (10, -5.3, 3, -1.8, 10, 1.3, 10, 5.6)),
    (1346, 1368, 15.5, ()), (1368, 1393, 15.5, (10, -1.9, 3, 1.9)), (1393, 1412, 15.5, (3, 1.9)), (1412, 1472, 15.5, (5, -2, 6, 2)))
EDGES = ((214, 3.8, 3.8), (1268, 3.8, 3.8), (1296, 4.8, 4.8), (1312, 5.3, 5.6), (1346, 5.3, 5.6), (1368, 5.6, 5.8), (1480, 5.6, 5.8))      # metres along, the white edge left and right
def edge(s, k): a, b = next((a, b) for a, b in zip(EDGES, EDGES[1:]) if s <= b[0]); return a[k] + (b[k] - a[k]) * (s - a[0]) / (b[0] - a[0])
BRUSH = (                                                                                                        # ferns, brambles, salal and young maples: from, to, metres from the middle, height
    (214, 245, 9, 22, 1.4), (278, 465, 8, 20, 1), (465, 570, 7.4, 22, 1.3), (570, 660, 8.2, 22, 1.1), (660, 856, 7.2, 24, 1.4), (872, 972, 7.2, 24, 1.4), (972, 990, 9, 22, 1.2), (990, 1130, 9.4, 20, 1), (1130, 1226, 7, 22, 2), (1226, 1318, 6.8, 16, 2.4),
    (214, 316, -24, -13, .8), (368, 640, -22, -8.6, 1), (640, 850, -24, -11.6, .9), (872, 966, -24, -11, .9), (1010, 1146, -20, -8.6, 1), (1146, 1300, -18, -8.6, 2))


def land(d):
    "The height of the game's ground at a place, between the middles of its cells."
    m = json.load(open(os.path.join(d, 'world.json'), encoding='utf8')); H = np.fromfile(os.path.join(d, 'terrain.bin'), '<u2')[:m['w'] * m['h']].reshape(m['h'], m['w']); c = m['cell']
    def at(x, z): u, v = (x - m['x0']) / c - .5, (z - m['z0']) / c - .5; i, j = int(u), int(v); f, g = u - i, v - j; h = H[j:j + 2, i:i + 2] * m['hs'] + m['hmin']; return float((h[0, 0] * (1 - f) + h[0, 1] * f) * (1 - g) + (h[1, 0] * (1 - f) + h[1, 1] * f) * g)
    return at


def highway(R, L):
    r = random.Random(1012); Q, D = L.on, (lambda s, k=1: (lambda t: round(math.atan2(t[0] * k, t[1] * k), 3))(L.dir(s))); E = lambda s, k=1: L.side(L.on(s, 0)[0], k)
    row = lambda a, b, l, n=10: [v for i in range(max(1, math.ceil(abs(b - a) / n)) + 1) for v in L.on(a + (b - a) * i / max(1, math.ceil(abs(b - a) / n)), l)]
    def area(a, b, l0, l1): p = row(b, a, l1, 12); return (*row(a, b, l0, 12), *p)
    def ground(k, a, b, l0, l1): n = max(1, round((b - a) / 48)); [R.patch(k, area(a + (b - a) * i / n, a + (b - a) * (i + 1) / n, l0, l1)) for i in range(n)]
    X = lambda s: L.on(s, 0)[0]; sign = lambda x, z, yaw, n, *b: R.thing('sign', x, z, yaw, n, b=list(b)); pic = lambda f, w, h, y, *t: dict(board(w, h, y, WHITE, INK, list(t)), f=f); back = lambda w, h, y, c=BACK: board(w, h, y, c, INK, []); dia = lambda y, w=.76: dict(board(w, w, y, YELLOW, INK, []), f='dia')
    line = lambda *p, c='#c9c7bd', w=.12: R.run('paint', p, s=w, c=c, h=.03)
    # ---- the road: paved shoulders on both sides, wet leaves and dirt, then a strip of grass before the brush. The creek runs in a pipe under it, so its bridge on the map is plain road
    R.culvert(-2196, 1230, -2162, 1246); R.relane(L, 'pri', LANES, 0); R.clear(L, ('streetlamp',), X(430), X(800), 9); R.unbroken((-1614.7, 1160))
    for a, b in ((214, 318), (362, 972), (1006, 1322), (1408, 1430), (1446, 1468)):                                  # left: paved to 5.9 m, dirt, dry grass
        n = max(1, round((b - a) / 24)); t = [a + (b - a) * i / n for i in range(n + 1)]; w = 1.9 if b < 1320 else 2.4; b > 1346 or R.run('paint', [v for s in t for v in L.on(s, -edge(s, 1) - .14 - w / 2)], s=w, c=SHOULDER)
        for u, v in zip(t, t[1:]): e = edge((u + v) / 2, 1) + w; R.patch('P', area(u, v, -e - .2, -e + 2)); R.patch('f', area(u, v, -e - 1.1, -e - .1)); R.patch('h', area(u, v, -e - 6, -e - 1))
    for a, b in ((214, 247), (274, 966), (986, 1346), (1368, 1424), (1457, 1468)):                                    # right
        n = max(1, round((b - a) / 24)); t = [a + (b - a) * i / n for i in range(n + 1)]; w = 1.9 if b < 1300 else 1.6 if b < 1350 else 2.4; b > 1346 or R.run('paint', [v for s in t for v in L.on(s, edge(s, 2) + .14 + w / 2)], s=w, c=SHOULDER)
        for u, v in zip(t, t[1:]): e = edge((u + v) / 2, 2) + w; R.patch('P', area(u, v, e - 2, e + .2)); R.patch('h', area(u, v, e + .1, e + 1)); R.patch('h', area(u, v, e + .9, e + 3)) if v < 1322 else None
    for a, b, l0, l1 in ((214, 318, -26, -11), (368, 640, -26, -7), (640, 972, -26, -11), (1008, 1146, -26, -7), (1146, 1318, -26, -7.6), (214, 247, 8, 26), (276, 848, 8.6, 26), (876, 1326, 8.6, 24)): ground('f', a, b, l0, l1)      # last year's leaves on the banks
    ground('h', 846, 876, 7.4, 30); ground('h', 838, 880, -30, -7); ground('h', 640, 838, -12, -7); ground('h', 880, 972, -12, -7); ground('h', 214, 318, -13, -7); ground('h', 1318, 1336, -30, -7)
    R.patch('P', (*Q(316, -5), *Q(364, -5), *Q(366, -8), *Q(357, -13), *Q(349, -21), *Q(341, -21), *Q(333, -12), *Q(320, -8)))                                      # the mouth of the gravel road on the left
    R.patch('P', (*Q(972, -5), *Q(1008, -5), *Q(1008, -7.6), *Q(1000, -11), *Q(995, -20), *Q(985, -20), *Q(981, -12), *Q(972, -7)))
    R.patch('X', (*Q(250, 5.6), *Q(278, 5.6), *Q(279, 9), *Q(276, 12.4), *Q(268, 11.4), *Q(261, 8.6), *Q(252, 7))); R.cut(L, 'D', X(950), X(1002), 5, 34); R.patch('X', (*Q(966, 5.6), *Q(990, 5.6), *Q(986, 8), *Q(970, 8)))      # places to pull over
    line(-2278.6, 1245, -2276.6, 1245.8, w=.4); line(-1623, 1151.4, -1619, 1152.5, w=.4); line(*Q(1331, 6.2), *Q(1346, 6), w=.1)
    line(-1250, 1154.8, -1246.4, 1155.7, w=.4); line(-1257.9, 1135, -1252, 1136.4, w=.4); line(-1174.4, 1155.5, -1170.6, 1156.7, w=.4); line(-1621.5, 1140, -1620.8, 1146, *Q(985, -9), *Q(977, -5.4), *Q(968, -4)); line(-1609.6, 1140, -1608, 1146, -1604, 1150.6, *Q(1009, -4.6), *Q(1016, -3.8))
    for x, z, k, y in ((-1268, 1142, 'L', 1), (-1228, 1151.5, 'L', -1), (-1181.5, 1163, 'L', 1), (-1176, 1164, 'L', -1)): s = L.where(x, z)[0]; R.mark(k, x, z, D(s, y), 0)
    for a, b, l0, l1 in ((200, 278, 3, 8.8), (278, 465, 3, 7.6), (465, 570, 3, 7), (570, 660, 3, 7.8), (660, 972, 3, 6.8), (972, 990, 3, 8.6), (990, 1130, 3, 9), (1130, 1322, 3, 6.6), (200, 1330, -8.4, -3), (214, 318, -12, -5), (640, 838, -11, -5), (880, 972, -11, -5), (856, 872, -24, 24), (838, 880, -12, -5), (318, 364, -26, -5), (968, 1008, -26, -5), (246, 274, 5, 12), (1318, 1468, 3, 30), (1300, 1412, -12, -3)): R.mown(area(a, b, l0, l1))
    # ---- guard rails: steel beams with flared ends
    G = land(R.D); level = lambda s, l: round(sum(G(*Q(s + d, math.copysign(3, l))) for d in (-6, -3, 0, 3, 6)) / 5 if abs(l) < 6.7 else G(*Q(s, l)), 2)      # beside the road a rail keeps the road's own even height, wherever the ground's edge dips under it
    rail = lambda *p, s=1, c=RAIL: R.run('guard', [v for u in p for v in Q(*u)], s=s, c=c, y=[level(*u) for u in p]); long = lambda a, b, l: [(a + (b - a) * i / math.ceil((b - a) / 12), l) for i in range(math.ceil((b - a) / 12) + 1)]
    rail((214, 6.6), (221, 6.6)); rail((q(258), 12.3), (q(266), 9), (q(276), 7), *long(q(290), q(455), 6.5)); rail(*long(q(564), q(650), 6.5)); rail((988.6, 7.8), (994, 6.6), *long(1002, q(1108), 6.5), (q(1118), 8)); R.run('weeds', row(990, 1128, 8.3, 12), h=1, s=.9, c='#9c8a63')
    rail(*long(q(356), q(612), -6.5), (q(623), -8.4), s=-1); rail((1004, -10), (1010, -7.5), *long(1018, 1132, -6.5), (1142, -7.6), s=-1); R.run('guard', (-1275.5, 1131.8, -1268.6, 1133, -1262, 1134.3), s=-1, c='#d9dad4')
    # ---- signs. The map's own were read from the same photos and stand short of their places
    R.clear(L, ('signpost',), X(780), X(790), 8); R.clear(L, ('signpost',), X(1307), X(1314), 9)
    sign(*Q(796.6, 7), D(797, -1), [2.1], pic('tee', .92, .92, 2.55, 'l'), board(.95, .2, 1.92, YELLOW, INK, ['Pine St']), board(.6, .6, 1.5, YELLOW, INK, ['30 MPH']))
    sign(*Q(665, 7), D(q(659), -1), [2.2], pic('ahead', .95, .95, 2.4, '', '', '35')); sign(*Q(1220.2, 7.4), D(q(1208), -1), [2.2], pic('ahead', .95, .95, 2.4, '', '', '25'))
    R.clear(L, ('signpost',), X(936), X(944), 8); sign(*Q(942, 6.7), D(q(926), -1), [2.9, 1], board(.62, .78, 2.7, WHITE, INK, ['SPEED', 'LIMIT', '35'], 1)); sign(-1288.8, 1144.7, D(1322, -1), [2.7], board(.62, .78, 2.5, WHITE, INK, ['SPEED', 'LIMIT', '25'], 1))
    sign(*Q(990.5, 8.6), D(990, -1), [2.9], board(.9, .24, 2.8, GREEN, PALE, ['Pine St']), board(.5, .5, 2.35, BLUE, PALE, ['H']), board(.5, .2, 1.95, BLUE, PALE, [])); sign(*Q(990.52, 8.6), E(990, -1), [0], board(.7, .22, 3.05, GREEN, PALE, []))
    for s, l, h in ((656.4, 7.6, 1.05), (976.6, 7.3, .85), (1221.6, 8.1, .8)): R.thing('squarepost', *Q(s, l), D(s), [h, .055], c='#2f8d6a'); R.thing('squarepost', *Q(s - .02, l), D(s), [h - .16, .045], c='#d7dad3' if s < 1000 else '#2f8d6a')
    for s, l in ((636, -7.7), (795, -6.8), (957, -7.2), (1192, -7)): R.thing('guidepost', *Q(q(s), l), D(s))
    R.thing('steelbox', *Q(q(251.2), 11), E(262, -1), [.7, 1.1, .45], c='#a58d66'); [R.thing('squarepost', *Q(q(251.2) + d, 10.9), D(262), [1.35, .14], c='#4b3d31') for d in (-.7, .7)]
    sign(*Q(q(261.2), 12.6), D(272, -1) + .35, [0], board(.55, .8, 1.35, '#c9cac4', INK, []), board(.45, .2, 1.1, INK, INK, [])); R.thing('squarepost', *Q(q(261.2), 12.8), D(272), [1.7, .1], c='#4b3d31'); R.thing('squarepost', *Q(q(262.3), 12.5), D(272), [.8, .13], c='#5d5043')
    R.log(*Q(q(560), 9.6), .5, 1.3)
    R.prop('stop', *Q(q(313.5), -9.4), D(325, 1) - 1.2, 1); sign(*Q(q(313.5) - .9, -9.7), D(325, 1), [2.6], board(.8, .2, 2.5, GREEN, PALE, []))
    sign(*Q(q(1124.7), -7.6), D(q(1125)), [2.5], back(.6, .75, 2.3), back(.6, .3, 1.7)); sign(*Q(962, -9), D(962), [2.6], back(1.25, 1.5, 2.5, '#6f7576')); sign(-1283.8, 1127.7, D(1322), [2.6], back(.75, .95, 2.4, '#c4c9c9')); R.clear(L, ('signpost',), -1286, -1283, 9); sign(-1259.6, 1130.6, D(1340, -1), [2.9], board(.8, .2, 2.8, GREEN, PALE, [])); sign(*Q(1001, -10.5), D(998, -1), [2.7], board(.95, .22, 2.6, GREEN, PALE, ['Pine St']))
    # ---- the town's edge: a steep mown bank under a row of cypresses, a chain-link fence, a car waiting at the corner, the city's sign, lawns
    ground('h', 1318, 1354, 6.4, 13); R.unlawn(L, X(1318), X(1468), 5, 34); R.patch('h', (*Q(1368, 8), *Q(1390, 8), *Q(1428, 8), *Q(1429, 26), *Q(1400, 34), *Q(1384, 34), *Q(1377, 12), *Q(1369, 12))); R.patch('h', (*Q(1457, 8), *Q(1468, 8), *Q(1468, 30), *Q(1460, 30))); R.patch('h', (*Q(1428, 8), *Q(1457, 8), *Q(1458, 17), *Q(1428, 17)))
    for i in range(13): R.thing('cypress', round(-1282.4 + 20 * i / 12, 2), round(1150.4 + 5 * i / 12, 2), i, [[5.4, 4.9, 5.2, 4.4, 3.9, 4.8, 4.2, 4.5, 3.8, 4.3, 3.4, 3.7, 3.5][i], .62])
    [R.thing('dome', x, z, 0, [w, h], c='#434f28') for x, z, w, h in ((-1284.5, 1149.4, 1.1, 1.3), (-1277, 1150.6, .9, 1.1), (-1272.2, 1151.6, 1, 1.2), (-1266.4, 1153, .9, 1))]
    R.run('link', (-1286.6, 1151.4, -1264.4, 1157.1, -1264.8, 1166), h=1.9); R.run('weeds', row(1300, 1326, -7.6, 8), h=.9, s=1.6, c='#a8966c')
    R.restand('pole', (-1344.17, 1137.53), (-1317.5, 1149.4)); R.restand('stop', (-1244.2, 1156.1), (-1244.1, 1160.4)); R.restand('nameplate', (-1257.06, 1151.73), (-1243.3, 1160.8)); R.unsign((-1263.7, 1159), (-1221.3, 1164.8), (-1167.1, 1180.9))
    R.relot((-1262, 1150, -1240, 1153, -1243, 1182, -1263, 1180), [], [(-1248.9, 1156.3, 3.14 - .12, 1, 'sedan', 10), (-1246.4, 1175, -1.5, 1, 'pickup', 5), (-1259.6, 1163.4, 3.2, 1, 'compact', 5)]); R.relot((-1230, 1162, -1183, 1166, -1183, 1178, -1230, 1176), [], [(-1220.3, 1169.2, -2.9, 1, 'car8', 2)]); R.relot((-1630, 1137, -1600, 1137, -1600, 1156, -1630, 1156), [], [])
    R.thing('flue', -1242.7, 1167, -1.47, [6.3, 2.4]); R.run('slats', (-1243.6, 1172.4, -1244.6, 1180.4), h=1.1, c='#5a3b33'); [R.thing('dome', x, z, 0, [w, h], c=c) for x, z, w, h, c in ((-1239.6, 1163.6, 1.2, 1.5, '#45522a'), (-1235.4, 1164, 1, 1.7, None), (-1243.9, 1164.2, .6, .8, '#45522a'))]
    sign(-1223.8, 1162.2, D(1390, -1), [3.3], pic('city', 1.25, 1.05, 3.1, 'PORT', 'ANGELES'), board(1, .36, 2.35, WHITE, BLUE, []), board(.62, .66, 1.8, BLUE, PALE, []))
    sign(-1200.4, 1168.2, D(1414, -1), [2.6], pic('middle', .75, 1.25, 2.3)); R.run('rope', (-1211.2, 1171.6, -1201, 1174.2, -1190.7, 1177, -1184.4, 1180.2), h=1.25, c='#23201d', s=.5); R.rock(-1192.5, 1183, 1.1); R.rock(-1187.2, 1186.4, 1.2); R.rock(-1209, 1178.5, .7)
    # the lot of an old house that serves dinners: pale concrete behind clipped hedges, a board for notices under a roof, a wooden sign on one post over a mound of ivy
    R.cut(L, 'CD', -1192, -1157, 7, 22); R.patch('C', (-1174.2, 1171.6, -1165.6, 1173.7, -1166.2, 1181.4, -1159, 1183.6, -1159.6, 1199, -1180.6, 1194, -1181.2, 1181.6, -1175.2, 1180.2))
    R.thing('kiosk', -1179.4, 1182.4, D(1438, -1), [3]); R.thing('globes', -1180.4, 1191, 0, [3]); [R.thing('dome', x, z, 0, [w, h], c=c) for x, z, w, h, c in (
        (-1177.6, 1174.4, 1.7, 1.45, None), (-1173.4, 1175.3, 1, 1.05, None), (-1180.6, 1178.4, 1.1, 1, '#45522a'), (-1177.6, 1179.2, 1, .9, '#4d5a2f'), (-1183.4, 1179, .8, .8, '#45522a'), 
        (-1161.6, 1182.8, 1.6, 1.5, '#3a4a26'), (-1159.6, 1183.6, 1.7, 1.7, '#36462a'), (-1184.6, 1188, 1.3, 1.6, '#4c3a2c'), (-1184, 1192, 1.2, 1.4, None), (-1188.4, 1184.8, .8, .8, '#4d5a2f'))]
    R.thing('dome', -1161.6, 1177.8, round(D(1453) - math.pi / 2, 3), [2.6, 1.2, .8])
    sign(-1159.2, 1183.4, D(1457, -1), [0], pic('oval', 2.6, 1.75, 5.3)); R.thing('squarepost', *Q(1457.5, 15.6), D(1457), [6.3, .12], c='#3d2b24'); sign(-1163.1, 1180.6, D(1452, -1), [0], board(.95, .4, .75, PALE, INK, [])); R.clear(L, ('signpost',), -1150.6, -1147, 12); sign(-1150, 1179.6, D(1466, -1), [2.4], dia(2.6, .92))
    # ---- trees: nothing hangs into the road; where the photos show maples and alders over the brush the map's round trees are those, and firs stand where they stand out
    R.fell(area(200, 1326, 2, 8.4)); R.fell(area(200, 1326, -9, -2)); R.fell(area(836, 882, -14, 14)); R.fell(area(214, 318, -13, -5)); R.fell(area(640, 972, -11.5, -5)); R.fell(area(316, 366, -24, -5)); R.fell(area(1322, 1352, 5, 15)); R.fell(area(1366, 1468, 5, 12))
    [R.retree((x - 1, z - 1, x + 1, z - 1, x + 1, z + 1, x - 1, z + 1), (1,), 0, .42, .3) for x, z in ((-1189.5, 1148.5), (-1259.5, 1131.5), (-1238.5, 1136.5), (-1179.5, 1114.5), (-1236.9, 1130.8), (-1162.5, 1155.7))]; R.retree(area(1346, 1470, -48, -8.5), (1,), 1, .5, .13, 8)      # low firs, green in winter photos too, and alders between them
    R.retree((-1245, 1197, -1235, 1197, -1235, 1208, -1245, 1208), (0,), 1, .85, .17)                                 # the tall fir behind the cypresses
    R.retree(area(276, 470, 6, 16), (1,), 0, .62, .15)                                                       # maples and alders stand along the rail, no firs
    ways, walls = [], []
    for i in range(-20, -8):
        for j in range(8, 11):
            c = R.chunk(i, j) or {}; ways += [LineString(list(zip(p['p'][::2], p['p'][1::2]))).buffer(p['w'] / 2 + 1.4) for p in c.get('r', []) if len(p['p']) > 3 and p['c'] not in ('foo', 'pat')]; walls += [Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(2.4) for b in c.get('b', [])] + [Polygon(list(zip(a['p'][::2], a['p'][1::2]))).buffer(.8) for a in c.get('a', []) if a.get('dw') and len(a['p']) > 5]
    T = STRtree(ways + walls); free = lambda p: not len(T.query(p, predicate='intersects')); near = []
    def tree(s, l, h, kind, w, gap=2.6):
        x, z = Q(s, l)
        if any(math.dist(v, (x, z)) < gap for v in near) or not free(Point(x, z)): return
        near.append((x, z)); R.tree(x, z, h, kind, max(1, w), 2.4)
    for s, l, h, k in ((322, 15, 22, 1), (437, -13, 24, 1), (446, -12, 22, 1), (460, -13.5, 25, 1), (755, 15, 22, 1), (905, 16, 22, 1), (912, 18, 24, 1), (1236, 13, 24, 1), (1240, 15, 21, 1), (1262, 14, 20, 1), (1287, 11, 9, 0), (1304, 10.5, 8, 4), (1311, 10, 10, 0), (1317, 11, 7, 0), (878, 13, 15, 3), (883, 14.5, 16, 3), (888, 13.5, 15, 3), (886, 20, 18, 1), (848, 14.5, 13, 0), (899, -9.5, 15, 4), (902, -10.5, 14, 4), (896, 16, 13, 1), (851, -9, 7, 0), (862, -17, 14, 1), (1378, -42, 14, 1), (1346, 32, 14, 1), (873, 17, 12, 0), (880, 14.5, 11, 4), (884, 18, 13, 0), (890, 15, 12, 4), (895, 19, 14, 0), (902, 15.5, 12, 0)):
        tree(s, l, h, k, h * .15)
    for a, b, l0, l1, each, h0, h1, mix in ((214, 247, 10, 26, 3, 14, 20, '004'), (276, 466, 9.6, 24, 3, 13, 20, '0044'), (466, 660, 9.8, 26, 3.2, 14, 21, '00441'), (660, 842, 11, 28, 2.6, 13, 20, '00441'), (876, 966, 11, 28, 2.6, 14, 21, '00441'), (966, 990, 14, 26, 4, 14, 20, '004'), (990, 1140, 9.8, 24, 3, 13, 20, '0044'), (1140, 1240, 11, 24, 3.2, 14, 21, '0044'), (1240, 1318, 9.6, 20, 3, 10, 15, '044'),
        (214, 316, -26, -13.6, 4, 11, 17, '0044'), (368, 640, -24, -9.8, 3.2, 12, 20, '00441'), (640, 836, -26, -12.4, 4, 9, 15, '0044'), (882, 972, -26, -12.4, 3.4, 12, 18, '0044'), (1010, 1146, -24, -9.8, 3.2, 9, 14, '044'), (1146, 1196, -22, -10.4, 4, 9, 13, '04'), (1196, 1312, -20, -11, 6, 4, 6, '4')):
        for _ in range(round((b - a) / each)): l = l0 + (l1 - l0) * r.random() ** (1.2 if l0 > 0 else .85); h, k = h0 + (h1 - h0) * r.random(), int(r.choice(mix)); k = 0 if k == 1 and abs(l) < 16 else k; tree(a + (b - a) * r.random(), l, h, k, h * (.21 if k == 0 else .19 if k == 4 else .15))
    R.thicket(L, tuple((h, area(a, b, l0, l1)) for a, b, l0, l1, h in BRUSH) + ((1.4, (*Q(245, 8.6), *Q(257, 9), *Q(263, 13), *Q(270, 16), *Q(272, 24), *Q(245, 24))),))
    for a, b, l0, l1, n in ((214, 246, 8, 16, 30), (276, 660, 7.6, 12, 170), (660, 852, 7, 15, 300), (876, 966, 7, 15, 150), (988, 1130, 9.4, 12, 40), (1130, 1300, 7, 13, 220)):
        for _ in range(n): x, z = Q(a + (b - a) * r.random(), l0 + (l1 - l0) * r.random()); free(Point(x, z)) and R.thing('fern', x, z, round(6 * r.random(), 1), [round(.7 + .7 * r.random(), 2)], c=r.choice(TAN) if r.random() < .12 else None)
