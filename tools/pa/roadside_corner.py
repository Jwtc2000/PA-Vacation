"""Where West 15th Street and West Lauridsen Boulevard run into US 101: the yards, fences, hedges and trees between them, from 40 round Mapillary photos taken from a car in 2026 (CC BY-SA 4.0, see NOTICE.md).
Places are map metres, or metres along West 15th Street from L Street toward the highway (s) and to its right (l, left is -). The photos' own places were put right by the corners of houses in them.
House numbers, names on mailboxes and what is written on private signs are left out."""
import math
from roadside_east101 import WHITE, land
from roadside_kit import Way, board
STREET = ((-1420.77, 1025.62), (-1329.2, 1082.26), (-1292.95, 1104.08), (-1253.66, 1127.73), (-1250.16, 1135.16), (-1249.96, 1146.18)); MIDDLE = ((-1277.7, 1113.25), (-1270.6, 1117.9), (-1263.4, 1123.9), (-1259.3, 1127), (-1256.6, 1129.6), (-1255.4, 1132), (-1254.8, 1135), (-1254.6, 1138.6)); TWIG, DARK, GOLD, JUNIPER = '#6d5b48', '#3c4a2a', '#9a9148', '#4a5a34'


def line(): return Way(STREET, math.dist(*STREET[:2]))


def corner(R, L):
    P = L.on; G = land(R.D); T = lambda k, x, z, yaw=0, n=None, c=None, y=None: R.thing(k, round(x, 2), round(z, 2), yaw, n, c=c, y=y); row = lambda *q: [v for s, l in q for v in P(s, l)]; rect = lambda x0, z0, x1, z1: (x0, z0, x1, z0, x1, z1, x0, z1); NE = L.side(0, -1); SW = L.side(0, 1); SE = L.along(0, 1)      # headings: to the street from its south side, to it from the north side, down it to the highway
    twigs = lambda x, z, r, h, c=TWIG, b=0, t=0: T('twigs', x, z, round(x % 6, 2), [r, h, b, t], c); dome = lambda x, z, w, h, c=DARK, d=0, yaw=0: T('dome', x, z, yaw, [w, h, d], c); leafed = lambda x, z, w, h, c='#5b6330', d=0, yaw=0: T('leafed', x, z, yaw, [w, h, d], c); flame = lambda x, z, h, r: T('cypress', x, z, 0, [h, r]); loose = lambda x, z, w, h, c='#4d5232', d=0, yaw=0, f=1, up=0, core=0: T('loose', x, z, yaw, [w, h, d, f, core] if core else [w, h, d, f], c, round(G(x, z) + up, 2) if up else None);
    # ---- the mouth: one sheet of asphalt from the street's curbs to the highway, with a rounded corner on its north side
    north = (-1253, 1124.5, -1247.6, 1127.6, -1243, 1130.8, -1238.4, 1134.4, -1234, 1138.5, -1231, 1143)
    R.patch('A', (*north, -1231, 1149, -1246, 1147, -1262, 1141, -1264, 1133, -1271, 1126, -1276.5, 1121, -1280, 1117, -1270, 1112.5)); R.run('curb', north, h=.13, c='#6f6d66')
    R.relane(L, 'res', [(42.31, 62, 7, (7, 0)), (62, 107, 7, ())]); M = Way(MIDDLE)                     # pairs of yellow markers lead from the street's middle round to the highway
    for i in range(int(M.l.length / 1.35) + 1):
        for l in (-.13, .13): d = i * 1.35; a, b = M.on(d, l), M.on(d + .1, l); R.run('paint', (*a, *b), s=.11, c='#d39a1e', h=.03)
    # ---- the blue house on L Street: stop sign, bed of dark boulders, a low dark wall with steps in it, a brown fence with lattice, a deck with stairs
    R.strip(rect(-1329, 1089, -1325, 1092), ('stop', 'gardentable')); R.prop('stop', -1328.9, 1092.8, -.55, 1); R.unfenced(rect(-1326, 1098, -1290, 1118))
    R.strip(rect(-1330, 1088, -1324, 1094), ('boulder',))
    leafed(-1327, 1091.4, 1.7, .4, '#4a4a30', 1.1, NE); R.thing('sign', -1328.93, 1092.75, -.55, [0], b=[board(.46, .16, 1.62, '#b3261f', WHITE, [])])
    STONE = '#3f3e39'; R.run('stacked', row((38, 9), (32, 9), (26.4, 9)), h=.65, c=STONE); R.run('stacked', row((24.4, 9), (18, 9), (12, 9), (9.4, 9.5), (7.6, 10.7), (7, 12), (7.4, 13)), h=.65, c=STONE); R.run('stacked', row((7.6, 13), (7.7, 15.6)), h=.22, c=STONE); T('wallsteps', *P(25.4, 9), NE, [1.9, .6, 1.1])
    BROWN = '#5f4636'; R.run('latticed', row((38, 10.2), (31, 10.2), (24.8, 10.3)), h=1.9, c=BROWN); R.run('latticed', row((11.1, 10.5), (8.5, 12.1), (8.3, 15.2)), h=1.9, c=BROWN); T('fencebox', *P(8.35, 12.05), SW - .85, [1.05]); T('steelbox', *P(8, 13.6), SW - 1.57, [1, .24, .34], '#c9c9c1'); T('steelbox', *P(23.2, 10.3), NE, [.7, .3, .35], '#b9b9b1')
    T('sundeck', *P(15.3, 10.6), NE, [8.4, 1.45, .95]); T('dishmast', *P(23.2, 11.2), NE, [.75], y=75.5); T('stays', *P(7.7, 14.7), 2.17, [5.8, 9])
    for s, w, h, c in ((10.4, .8, .8, '#4e2e2a'), (12, .8, .75, '#5f3830'), (13.4, .7, .7, '#6b4236'), (15.2, .5, .5, '#9aa5a0'), (16.4, .35, .4, '#9a7f63'), (17.6, .6, .55, '#a5afaa'), (19.6, .8, .95, '#8a6e55'), (28.6, .7, .5, '#5a5a34'), (32.6, .9, .7, '#5a4a34'), (36, .9, .8, '#4a5630')): x, z = P(s, 9.62); loose(x, z, w * .75, h, c, .4, NE, 1.6, .52)
    R.relot((-1346, 1098, -1332.6, 1098, -1332.6, 1121, -1346, 1121), [], [(-1336.3, 1105, 1.03, 1, 'sedan', 3), (-1338.5, 1112, 1.03, 1, 'sedan', 1), (-1340, 1117.6, 1.03, 1, 'pickup', 1)]); R.relot(row((3, -4.3), (62, -4.3), (62, 4.3), (3, 4.3)), [], [])
    # ---- a golden board fence and a dark laurel between it and the brown one; tall firs with bare trunks on the bank above the highway, low alders where the map has firs
    R.run('planks', row((39, 8.4), (49, 8.4)), h=1.8, c='#94794c'); [dome(x, z, w, h, '#33431f') for x, z, w, h in ((*P(34.4, 12), 3, 3.2), (*P(36.6, 12.6), 3.2, 3.6), (*P(38.4, 11.4), 2.4, 2.8))]
    R.fell(rect(-1290.5, 1111, -1286, 1116)); [R.tree(x, z, h, k, c) for x, z, h, k, c in ((-1285.3, 1117.4, 19, 7, 3.2), (-1287.2, 1115.3, 19.6, 7, 3.4), (-1289, 1114.7, 18.4, 7, 3), (-1289, 1113.3, 17.5, 1, 3.2), (-1282, 1120.7, 18, 7, 3), (-1284.1, 1123.4, 18.8, 7, 3.2), (-1326, 1157, 17, 3, 4))]
    R.fell(rect(-1327, 1116, -1294, 1125)); R.fell(rect(-1334.5, 1114.5, -1332.5, 1116.5)); R.fell(rect(-1327, 1151.5, -1324, 1153.5)); R.fell(rect(-1294, 1118, -1283, 1122)); R.fell(rect(-1285, 1119, -1252, 1137)); [twigs(x, z, r, h, c, 0, t) for x, z, r, h, c, t in ((-1314.5, 1119.5, 2, 5.4, '#5f4d3f', .8), (-1305.5, 1120.6, 2.2, 6, '#6b5a4a', 1), (-1297.5, 1121.5, 1.9, 5, '#64523f', .6), (-1324, 1117.6, 1.8, 4.6, '#6b5a4a', .5))]
    # ---- north side: a bare tree in a bed between two drives, a blue spruce and a golden cedar, a brown fence with lattice, a dark hedge
    bed = (-1293.3, 1097.6, -1292.6, 1095.4, -1290.4, 1095.4, -1289, 1097, -1289.2, 1099, -1290.9, 1100, -1292.6, 1099.2); strip = (-1291, 1093.9, -1287.6, 1095.2, -1285.2, 1092.2, -1282, 1087.4, -1283.2, 1086.1, -1286.5, 1089.4)
    R.patch('A', row((27.6, -3.8), (27.6, -8.8), (38.6, -8.8), (38.6, -3.8))); R.patch('C', (-1298.8, 1090.4, -1291, 1095.2, -1289.6, 1093.2, -1286.4, 1089.6, -1283.2, 1086.2, -1286.4, 1085.2, -1292.6, 1085.4, -1296.4, 1083.6)); R.patch('C', (-1289.2, 1100.2, -1288.6, 1096.6, -1287.4, 1095.2, -1285, 1092.2, -1281.8, 1087.2, -1279.4, 1086.4, -1284.5, 1096.6, -1284.9, 1102.6))
    R.patch('L', bed); R.patch('O', strip); R.run('curb', bed[-2:] + bed[-4:-2] + bed[-6:-4], h=.1, c='#5b5a54'); twigs(-1291.4, 1097.2, 2.1, 5.2, '#584a3f', 0, 1.1); leafed(-1290.6, 1098.4, 1, .3, '#665f35', .5, .4); R.tree(-1288.6, 1091.6, 7.6, 1, 2.3); R.fell(rect(-1290.4, 1092, -1288.8, 1093.4)); T('cedar', -1287.9, 1094.2, 1, [.95, 4.3, 0, 0], '#74713f')
    loose(-1289.4, 1092.9, 1.4, 2, '#3f4c2b', core=1); leafed(-1290.3, 1093.9, .9, .7, '#4a4a30', .6, .5); loose(-1286.2, 1091.2, 1, 2.4, '#3d4a2c'); loose(-1284.6, 1088.8, .9, 2.8, '#38442a')
    R.fell(rect(-1301.5, 1090.5, -1299.5, 1092.5)); R.unbush(rect(-1301, 1080, -1296, 1089)); loose(-1300.9, 1091.4, 1.9, 6.6, '#4f5030', f=.8, core=1); dome(-1301.6, 1088.6, 1.9, 3.5, '#2f3d20', 1.6, NE)
    R.unfenced(rect(-1285, 1094, -1275, 1100)); R.unfenced(rect(-1277, 1096.5, -1275, 1101)); R.run('latticed', (-1274.1, 1103.6, -1280, 1100.2, -1286.2, 1096.9), h=1.85, c='#64503f'); R.run('latticed', (-1286.2, 1096.9, -1283.4, 1092.4, -1280.2, 1087.6), h=1.85, c='#64503f')
    R.patch('S', row((65.3, -4.7), (66.7, -4.7), (66.9, -9), (65.4, -9))); R.patch('S', (-1249.4, 1127.4, -1248.4, 1126.8, -1245.6, 1123.4, -1246.6, 1122.9))
    R.prune(row((66.6, -14.2), (87, -14.2), (87, -9.9), (66.6, -9.9))); R.bush(L, [(row((66.6, -14.2), (87, -14.2), (87, -9.9), (66.6, -9.9)),)])
    R.unbush(rect(-1257, 1106, -1245, 1112))
    for s, h, r in ((67.3, 3.3, .55), (68.5, 5.4, .65)): flame(*P(s, -10.8), h, r)
    leafed(*P(71.4, -11), 1.5, 1.1, JUNIPER, 1, NE); leafed(*P(73.6, -10.9), 1.3, .8, JUNIPER, .9, NE)
    for i in range(8): flame(*P(70.4 + 1.1 * i, -12.4), 3 + .3 * (i % 2), .85)
    for i in range(5): flame(*P(80.6 + 1.1 * i, -11.4), 3 + .2 * (i % 2), .85)
    R.patch('C', row((78.8, -9.2), (79.8, -9.2), (79.8, -14.6), (78.8, -14.6)))
    x, z, f = -1264.79, 1115.55, .43; R.thing('sign', round(x + .06 * math.sin(f), 2), round(z + .06 * math.cos(f), 2), f, [0], b=[board(.3, .46, 1.35, WHITE, '#b3261f', ['NO', 'PARKING', 'ANY TIME'])])
    # ---- the gray house: path to its steps, an old fruit tree and two crooked ones
    R.bush(L, [((-1257, 1121, -1251, 1118, -1246, 1113, -1236, 1110, -1222, 1118, -1204, 1142, -1206, 1147, -1232, 1144, -1246, 1131, -1254, 1126),)]); R.prune((-1251, 1120, -1246, 1113, -1236, 1111, -1222, 1118, -1204, 1142, -1206, 1147, -1232, 1144, -1246, 1130)); R.fell(rect(-1246, 1113, -1228, 1140)); R.fell(rect(-1228, 1123, -1222.6, 1132)); twigs(-1244.7, 1115.7, 4.6, 9.5, '#4c4238', 0, 1.6); twigs(-1236.5, 1115.5, 1.7, 3.8, '#67564a', 0, 1.1); twigs(-1232.8, 1116.8, 1.8, 4, '#67564a', 0, 1.2)
    # ---- the point between the street and the highway: two firs, bare maples in their own leaves, a hydrant, a blank white sign
    R.tree(-1235.6, 1123.2, 21, 1, 6.4); R.tree(-1233.4, 1119.6, 15, 7, 4.4); R.tree(-1235, 1118.4, 14, 7, 3.8); twigs(-1222.4, 1121.9, 5, 17, '#4f443a', 0, 3.4); twigs(-1216.4, 1124.6, 4.8, 18, '#57493f', 0, 4); twigs(-1214.8, 1128.8, 4.3, 15, '#4f443a', 0, 3)
    R.patch('f', (-1236.4, 1133.4, -1233, 1128, -1228, 1124, -1218, 1121.6, -1212, 1125.4, -1210.4, 1131, -1211.6, 1141.6, -1217, 1143.4, -1224, 1142.4, -1231.4, 1139.4)); R.prop('hydrant', -1230, 1135, -.6, 1); R.strip(rect(-1240, 1139, -1234, 1142), ('mailblack',)); T('squarepost', -1245.4, 1123.4, 0, [.9, .05], '#d8d8d2')
    R.thing('sign', -1227.3, 1140.5, .24, [2.35], b=[board(.61, .76, 2.3, WHITE, '#3b4a63', ['NEIGHBORHOOD', 'CRIME WATCH']), board(.3, .46, 1.6, WHITE, '#b3261f', ['NO', 'PARKING', 'ANY TIME'])])
    # ---- a tall row of arborvitae with a gap for a path, golden bushes, and a dark hedge of photinia to the corner
    R.fell(rect(-1222, 1139, -1180, 1147)); R.fell(rect(-1191, 1147, -1188, 1150)); R.fell(rect(-1178, 1150, -1175, 1153)); screen = ((-1223.6, 1131.4), (-1222.4, 1135.4), (-1206, 1143.6)); Q = Way(screen); n = 18
    for i in range(n):
        x, z = Q.on(Q.l.length * i / (n - 1), 0)
        if abs(x + 1219) > 1: flame(x, z, 7 + 2.4 * ((i * 7) % 5) / 4, 1.25)
    loose(-1225, 1133.6, 1.3, 2.2, '#2f3a26'); R.patch('C', (-1218.4, 1137, -1219.5, 1137.6, -1220.6, 1141.6, -1219.4, 1142)); loose(-1212.8, 1145, 1.3, 3.4, '#a8a064'); loose(-1209.6, 1145.5, 1.7, 5.2, '#a0985a')
    hedge = (-1206, 1143.6, -1181, 1149, -1180.2, 1152.6, -1205, 1147.4); R.prune(hedge); R.bush(L, [(hedge,)]); [loose(-1206.4 + 2.9 * i, 1145.6 + .62 * i, 1.9, 4.8 + .5 * (i % 3) / 2, ('#38331f', '#343a22', '#40301f')[i % 3], 1.4, .22, .75, 0, 1) for i in range(8)]; loose(-1181.9, 1151.2, 2.2, 5.6, '#33361e', f=.8, core=1); T('squarepost', -1178, 1152, 0, [1.2, .2], '#55564a')
    # ---- the dark house on West Lauridsen: a porch in its corner, a dark board fence with a gate, a blue spruce and other evergreens
    T('flatporch', -1178.5, 1131.84, -.553, [6.05, 6.05, 2.4]); R.unfenced(rect(-1184, 1146, -1178, 1150)); R.unfenced(rect(-1178, 1136, -1174, 1140)); FENCE = '#4a322a'; [R.run('planks', p, h=1.8, c=FENCE) for p in ((-1186, 1150, -1181.2, 1147.8), (-1178.9, 1143.6, -1172.6, 1133.2), (-1172.6, 1133.2, -1168.4, 1126.4), (-1168.4, 1126.4, -1166.8, 1123.6))]
    R.run('planks', (-1181.2, 1147.8, -1180.08, 1145.74), h=1.72, c='#523a30'); R.run('planks', (-1180.02, 1145.66, -1178.9, 1143.6), h=1.72, c='#523a30'); R.strip(rect(-1178, 1150.5, -1176, 1152.5), ('pole',))
    R.fell(rect(-1172, 1131, -1169, 1134)); R.tree(-1176.4, 1138.6, 13.5, 7, 4.2); R.tree(-1174.2, 1133.3, 14.5, 7, 4.6); R.tree(-1186.6, 1146.4, 6.5, 1, 1.8); R.bush(L, [((-1190, 1139, -1178, 1139, -1178, 1150, -1190, 1147),)]); R.prune((-1190, 1139, -1178, 1139, -1178, 1150, -1190, 1147)); R.tree(-1165, 1124.4, 5.5, 1, 1.5); loose(-1167.5, 1132.5, 1.9, 4.4, '#55592f'); leafed(-1163.5, 1129.5, 2.2, 1.6, JUNIPER, 1.5, .5)
    west(R, L, P, T, loose, leafed, row, rect, NE, SE)


def west(R, L, P, T, loose, leafed, row, rect, NE, SE):
    "West of L Street: the long brick house in its brick garden walls, and the lane that runs on along the bank from the street's end."
    # ---- garden walls of long thin brick: a tall one along West 15th Street, a low one round a bed by the brick walk, one that bends along the lane
    R.unfenced(row((-68, 5), (-34, 5), (-34, 14), (-68, 14))); R.unfenced(rect(-1353.5, 1090, -1348, 1099)); WALL, TAN, G = '#ab7d6e', '#93694c', land(R.D); mass = lambda x, z, w, h, c, up=0, f=.9: T('loose', x, z, 0, [w, h, 0, f, 1], c, round(G(x, z) + up, 2) if up else None)
    R.run('longbrick', row((-35.4, 10.6), (-35.4, 8.4), (-45, 8.4), (-54, 8.4), (-62.8, 8.4)), h=2.1, c=WALL); R.run('longbrick', row((-35.2, 8.4), (-32.7, 8.4), (-31.4, 13.6), (-30.4, 18.6)), h=.85, c=WALL); R.run('longbrick', row((-66.4, 8.4), (-67.8, 8.4)), h=1.2, c=WALL); R.run('longbrick', (-1349.6, 1092.2, -1352.1, 1097, -1353.8, 1101, -1357.6, 1105, -1362.6, 1105.7), h=1.95, c=TAN); R.run('stacked', row((-69.5, 9.2), (-78, 9.2), (-86, 9.2)), h=.42, c='#93664a')
    R.patch('B', (*P(-32.4, 8.7), -1359.6, 1074, -1360.4, 1078.5, -1361.6, 1083, -1362.8, 1088.2, -1364.3, 1088, -1364.9, 1083.2, *P(-30.2, 18.6))); R.patch('O', row((-34.9, 8.7), (-32.9, 8.7), (-31.6, 13.6), (-30.6, 18.4), (-34.2, 18.4))); loose(*P(-64.6, 8.7), 1.9, 1.9, '#3a5230', .9, NE, 1.7)
    beds = row((-63, 9), (-35, 9), (-34, 15), (-63, 15)); R.bush(L, [(beds,)]); R.prune(beds); R.unbush(rect(-1382, 1066, -1342, 1099)); R.prune(rect(-1352, 1086, -1342, 1098)); R.fell(rect(-1359, 1090, -1356, 1093)); T('twigs', -1357.5, 1091.5, 1, [3.6, 6.8, 0, 1.4], '#4c4238'); T('twigs', *P(-37.6, 10.8), 2, [2.7, 7.2, 0, 2], '#574b40'); [mass(*P(s, l), w, h, c, .55) for s, l, w, h, c in ((-31.3, 17, .8, .9, '#5a6a2c'), (-31.9, 15, .9, 1.05, '#5f7030'), (-33, 13.2, 1.1, 1.3, '#4f6430'), (-33.5, 11.2, .65, .9, '#2f3d24'), (-34.2, 9.7, .8, .9, '#444326'))]; [loose(*P(s, l), w, h, c, 0, 0, 1.5) for s, l, w, h, c in ((-43.4, 11, 1.2, 4.1, '#7c8234'), (-47.1, 11, 1.4, 4.1, '#66702f'))]
    # ---- the bed between the sidewalk and the drive, mulch along the curb, bins by the wall, one parked car
    R.patch('O', row((-8, 8.3), (-24.4, 8.3), (-24, 10.4), (-19, 12.6), (-9, 12.4))); R.patch('O', row((-7.5, 4.5), (-20, 4.5), (-20, 6.4), (-7.5, 6.4))); mass(*P(-19.1, 11.4), 1.35, 4.4, '#2f3d26', 0, 1.4); [mass(*P(s, l), w, h, c) for s, l, w, h, c in ((-20.8, 10, 1.1, 1.3, '#3a3f28'), (-22.9, 9.4, 1.2, 1.1, '#4d5f2a'), (-18.2, 9.6, 1.2, .9, '#3f5228'), (-15.6, 10, 1.6, 1.2, '#38482a'), (-11.6, 9.9, 1.4, 2, '#28331f'))]
    [leafed(*P(s, l), w, .3, '#4a5a30', d, NE) for s, l, w, d in ((-9.6, 9.6, 1, .8), (-13.4, 11.4, 1, .8), (-22, 8.9, 1.6, .5))]; [T('dome', x, z, 0, [w, h, 0], '#2f3a22') for x, z, w, h in ((-1348.7, 1090.6, 1, 1.3), (-1347.9, 1091.9, .85, .95), (-1349, 1094.4, .45, .7))]
    [R.prop(k, x, z, 2.6, 1) for k, x, z in (('cartblue', -1357.4, 1088.6), ('cart', -1358.4, 1088.1), ('cart', -1359.3, 1087.6))]; R.relot(row((-7, 4.4), (-7, -1), (-80, -1), (-80, 4.4)), [], [(*P(-70.5, 3.1), 1.03, 1, 'compact', 0)])
    # ---- the street's end: a lane of worn asphalt along the bank, a curb round the corner of the lawn, (its guard rail is in src/regions/pa/rails.ts) three yellow guards on the stays of the power pole
    R.patch('L', (-1343, 1096.6, -1349.8, 1092.6, -1352.2, 1097.2, -1353.9, 1101.2, -1357.6, 1105.2, -1361, 1105.8, -1361, 1107.5, -1356, 1107, -1350.5, 1106.1, -1347.3, 1104.9, -1345.4, 1102.6)); EDGE = (-1347.6, 1103.5, -1349.2, 1105.3, -1351.6, 1106.4, -1356, 1107.3, -1361, 1107.8); R.patch('O', (-1349.2, 1092.3, -1351.6, 1097.2, -1353.3, 1101.2, -1357.2, 1105.4, -1361, 1106, -1361, 1106.7, -1357, 1106.2, -1352.4, 1101.6, -1350.8, 1097.6, -1348.4, 1092.7)); R.run('curb', EDGE, h=.13, c='#6f6d66')
    R.patch('A', (*EDGE, -1372, 1108, -1384, 1106.5, -1393, 1104.8, -1400, 1101.9, -1400.4, 1105.8, -1395, 1107.9, -1385, 1109.8, -1367, 1111.4, -1357.4, 1111.4, -1351.2, 1110, -1343, 1113, -1338, 1112, -1338.6, 1103)); lane = (-1400, 1101.6, -1384, 1105, -1372, 1106.4, -1362, 1105.4, -1353, 1096, -1343, 1096, -1338, 1103, -1339, 1113, -1350, 1111.4, -1358, 1112.6, -1368, 1112.8, -1385, 1111, -1400, 1107.6)
    R.bush(L, [(lane,)]); R.prune(lane); R.fell(lane);
    for x, z in ((-1350.3, 1113.9), (-1352.4, 1113), (-1355.6, 1112.8)): d = math.dist((x, z), (-1342.29, 1113.7)); T('stays', x, z, round(math.atan2(x + 1342.29, z - 1113.7), 3), [round(d, 1), 9.5, 1])
    bank = (-1343, 1114.4, -1346.5, 1112.9, -1352, 1110.9, -1358, 1113, -1368, 1113.2, -1369, 1118, -1344, 1120); R.bush(L, [(bank,)]); R.prune(bank); R.patch('Y', bank); [T('leafed', x, z, .4, [1.5, h, 1.1], c) for x, z, h, c in ((-1351.6, 1115, .7, '#3d4c24'), (-1348.6, 1116.2, .8, '#455426'), (-1354.4, 1114.8, .9, '#3f4d25'), (-1345.6, 1117.2, .9, '#3a4823'), (-1354.6, 1117.4, 1.2, '#434f28'))]
    R.relot(rect(-1341, 1109, -1335, 1115), [], []); R.relot(rect(-1346, 1086, -1328, 1104), [], [])
    for x, z, w, h, c in ((-1353.6, 1099.6, 1.5, 4.6, '#66712f'), (-1355.6, 1102, 1.9, 5.8, '#4b5a28'), (-1358.6, 1103.4, 2, 6.2, '#54632b'), (-1361.8, 1103.8, 1.8, 5.6, '#46552a'), (-1357.8, 1114, 2, 5.2, '#5a6a29'), (-1361.4, 1114.8, 2.3, 7, '#4f6027'), (-1365.8, 1114.6, 2.2, 6, '#5d6d2b')): mass(x, z, w, h, c)
    R.fell((-1369, 1110, -1344, 1110, -1344, 1119, -1369, 1119)); R.fell(rect(-1360, 1118, -1357, 1121)); R.tree(-1350.3, 1121.6, 17, 1, 2.6)
    # ---- the tall firs beside West 15th Street keep their branches above the wall; an iron lamp post by the front door
    R.retree(rect(-1396, 1050, -1378, 1073), (1,), 7); R.strip(rect(-1360, 1079, -1357, 1082), ('cartgreen',)); R.strip(rect(-1330, 1092.4, -1329.2, 1093.4), ('cartblue',)); T('ironlamp', -1363.6, 1087.1, .6)
    # ---- the flat roofs reach out over the front door and the windows; a brick chimney with an iron cap
    for y, p in ((75.95, (-1363.6, 1081.9, -1369.3, 1079.2, -1370.2, 1080.7, -1366.6, 1088.3, -1363.9, 1088)), (76.9, (-1368.3, 1078.8, -1377.7, 1072.8, -1384.5, 1072.8, -1384.5, 1074.2, -1378, 1074.5, -1370.2, 1080.4))):
        x, z = p[0], p[1]; T('flatroof', x, z, 0, [round(v - (z if i % 2 else x), 2) for i, v in enumerate(p)], '#dcdcd8', y)
    T('brickstack', -1373.9, 1087.9, .53, [1.7, 2.5, 1.1], '#935f4f', 75.5)
