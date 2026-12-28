"""Shops, offices and apartment houses of the grid south of downtown as street photos show them, piece by piece (src/regions/pa/facades.ts). photo_walls.py calls `walls` with its Wall, then `look` on every building.
Measures are metres from the left corner of a wall, for somebody who faces it, and above the ground in front of it, read off straight-on cuts of the photos; where the camera's place was a little off, a wall has its own start and scale.
Shop names are the game's own: SIGNS says which one hangs where a photo has a sign. No names, house numbers or anything else private is copied."""
import json, math
from shapely.geometry import LineString, Point, Polygon
from shared_lists import save

DARK, WHITE, BLACK, GLASS = '#2b2d2e', '#e4e2db', '#1f2122', '#434d52'
LOOK, SIGNS = {}, {}
SHRUBS = {(4451, 0): ((1.7, 1.2, 2.5, 1.5), (7.4, 1.2, 2.1, 1.3), (12.6, 1.2, 2.5, 1.6)), (1290, 3): ((2.4, 1, 1.1, .8), (4.2, 1, 2, .8)), (1291, 3): ((4.2, 1.2, 2.3, 1), (2.5, .9, .6, .8))}      # bushes: along the wall, out from it, height, half width
LAWN = {11011, 111011, 3254, 3265, 103265, 203265, 3869, 470, 100470, 200470, 300470, 471, 100471, 1692, 3234, 3257, 3258, 17, 100017, 200017, 300017, 181, 204, 227, 237, 251, 1245, 1254, 201254, 1290, 101290, 1291, 1587, 3871, 103871, 203871, 4017, 4018, 4248, 4249, 4254, 104254, 4259, 4810, 104810, *(i + 2195 for i in range(0, 700000, 100000))}      # grass or beds up to the walls
BOARDS = {'siding': 16, 'planks': 1}        # boards as `sd` in src/regions/pa/walls.ts has them: 16 cm high (from 17 up two in five get the joints of shakes), or upright
# One outline where the lidar has parts of different heights, or a canopy on posts: the building, the middle and the direction of its own frame, and for each part its number (0: the building itself), its corners (a number: that corner of the old outline) and what it has of its own.
OCT = lambda u, v, r: [(round(u + r * math.cos(math.radians(a)), 2), round(v + r * math.sin(math.radians(a)), 2)) for a in range(202, -158, -45)]        # an eight-sided tower
PARTS = {
    3170: ((-36, 909), (.8467, .5321), [(0, [0, (-8, -.7), (-8, 10.9), (-.2, 10.9)], dict(e=5.9)), (103170, [(-.2, 9), (9.2, 9), 4, 5, 0], dict(e=5.9)),
        (203170, [(-8, .3), (-9.8, .3), (-9.8, 7.1), (-8, 7.1)], dict(e=2.7, roof=[[-8, 3.7, 7.4, 4.2, 1, 3.6, 0, 2.7]])), (303170, [(.1, -2.7), (-4.5, -2.7), (-4.5, -.7), (.1, -.7)], dict(e=2.7, roof=[[-2.2, -.7, 5.2, 4.6, 0, 3.6, 0, 2.7]]))]),
    2552: ((57, 1052), (.8482, .5297), [(0, [0, (-11.3, -2.4), 6, 7], dict(e=2.83, roof=[[-.6, 4.6, 14.9, 22.4, 1, 6.35, 0, 2.83]])), (102552, [(5.8, -2.4), 2, 3, (-5.6, -2.4)], dict(e=2.7, roof=[[.1, -2.6, 6.4, 12.6, 1, 4.7, 0, 2.7]]))]),
    11021: ((56, 463), (.8503, .5263), [(0, [0, 1, 2, 3, 4, 5, 6, (-1.1, 1.2), (-7.2, 1.2), (-7.2, 11.7), 14, 15], dict(e=4.89, roof=[[5.8, 2.4, 19.8, 13.4, 0, 9.8, 0, 7.9], [4.4, -9, 22, 12.8, 1, 9.75, 0, 8.1], [-3.8, 4.7, 8.4, 14.2, 0, 7.5, 0, 5.2], [7, 9, 8.6, 5.8, 1, 7.6, 0, 6.9], [4.6, 8.6, 19.2, 6.4, 0, 6.3, 0, 5.4]])),
        (111021, [(-4.6, -3.4), (-10, -3.4), (-10, 1.6), (-4.6, 1.6)], dict(s='canopy', e=4.7, roof=[[-7, -.9, 7, 6.6, 0, 6, 0, 4.75]]))]),
    1486: ((14, 1429), (.154, .9881), [(0, [(-5.2, 7), (4.7, 7), 2, 3, 4, 5, 6, 7], dict(e=3.47))]),
    2957: ((-68, 952), (.8479, .5302), [(0, [(17.95, -.6), (-7.3, -.6), (-7.3, 10.9), 7], dict(e=7.3, roof=[[5.8, 5.3, 27, 12.6, 0, 9.3, 0, 7.3]])),
        (102957, [0, 1, 2, 3, 4, 5, 6, (-7.3, 10.9), (-7.3, -.6), (17.95, -.6)], dict(e=3.9, roof=[[8.5, -.6, 19.6, 6.8, 0, 4.95, 0, 4.1], [-4.4, -.6, 15.2, 12.4, 0, 4.95, 1, 3.5], [-7.3, 5, 13, 9.4, 1, 4.95, 0, 3.8]]))]),
    3284: ((-33, 658), (.8466, .5322), [(0, [0, (6, -1.8), (-5.1, -1.8), 3], dict(e=5.9, roof=[[1, 3.3, 11.8, 9, 0, 8, 0, 5.9], [-2.5, 3, 9.8, 5.6, 1, 8.05, 0, 5.9]])), (103284, [(6, -1.8), 1, 2, (-5.1, -1.8)], dict(e=3, roof=[[.45, -1.8, 11.6, 11.2, 0, 4.8, 0, 3]]))]),
    3283: ((-180, 837), (.848, .53), [(0, [0, 1, 2, 3, 4, (-16.35, -3)], dict(e=4.4)), (103283, [(-16.35, -3), 5, 6, 7], dict(e=2.6))]),
    3285: ((-118, 807), (.8481, .5299), [(0, [0, 1, 2, (11.1, 4.4), (-19, 4.4), 13], dict(roof=[[-3, 8.9, 33, 12.8, 0, 7.8, 0, 6.2], [16.1, 1.9, 27.2, 10.8, 1, 7.75, 0, 6.4]])), (103285, [3, 4, 5, (11.1, -4.4)], dict(e=3.5, r={'t': 'f', 'u': []})), (203285, [(-11.6, 4.4), 9, 10, (-15.4, 4.4)], dict(e=3.5, r={'t': 'f', 'u': []}))]),
    11011: ((-152, 783), (.8499, .5269), [(0, [0, 1, (3.8, -3.6), (3.8, 11.7)], dict(e=6.3, roof=[[6.1, 4.05, 15.6, 5, 1, 7.5, 0, 6.3]])), (111011, [(3.8, -3.6), 2, 3, 4, 5, 6, 7, 8, 9, (3.8, 11.7)], dict(e=3.2, roof=[[.15, -7.1, 7.4, 11.3, 1, 5.2, 0, 3.2], [1.5, 3.75, 14.9, 13.8, 1, 5.7, 0, 3.2]]))]),
    1690: ((-424, 358), (.8529, .5221), [(0, [0, (-20.5, -14.5), (-20.5, 4.4), 5, 6, 7, 8, 9, 10, 11, 12, 13], {}), (101690, [1, 2, 3, 4, (-20.5, 4.4), (-20.5, -14.5)], {})]),
    3678: ((-765, 544), (.852, .5235), [(0, [(11.7, -9.8), (-.7, -9.8), (-.7, 6.9), (11.7, 6.9)], {}), (103678, [0, 1, (.5, -9.8), (11.7, -9.8)], {}), (203678, [(11.7, 6.9), (.8, 6.9), 10, 11], {}), (303678, [(-.72, -.3), 5, 6, (-.72, 5.9)], dict(s='canopy', e=4.4, c='#3a3e41', rc='#6d7072', r={'t': 'f', 'u': []}))]),
    1258: ((-647, 545), (.8483, .5295), [(0, [(-29.3, -11.7), (-29.3, 3), (-17, 3), (-17, 7.9), 2, 3, 4, 5, 6, 7, 8], {}), (101258, [0, 1, (-17, 7.9), (-17, 3), (-29.3, 3), (-29.3, -11.7)], dict(roof=[[-29.3, -1.9, 21, 12.4, 1, 5.5, 1, 3.95], [-26, 3, 19.2, 10.6, 0, 5.5, 1, 3.95]])), (201258, [3, 2, (5.6, 9.4), (9, 8.6), (11, 6.3), (11, 3)], dict(roof=[[7.4, 6, 8.6, 7.8, 0, 6.2, 1, 4.65]])), (301258, [(0, 3)] + [(round(.6 + 4.6 * math.cos(math.radians(a)), 2), round(5.4 + 4.6 * math.sin(math.radians(a)), 2)) for a in range(180, 29, -15)] + [(4.9, 7.6)], dict(r={'t': 'f', 'u': []}))]),
    1524: ((-913, 445), (.8549, .5188), [(0, [0, (-2.8, -.1), 8, 9], {}), (101524, [(-3.9, -.1), (-3.9, 4.9), (5.1, 4.9), 7], {}), (201524, [4, 5, 6, (5.1, 4.9)], dict(roof=[[-1.3, 7.65, 13.6, 6.3, 0, 4.5, 0, 2.75]]))]),
    3367: ((-888, 465), (.85, .5268), [(0, [0, 1, (-10.1, -8.65), 9], {}), (103367, [(-10.1, -8.65), 2, 3, 4, 5, 6, 7, 8], dict(keep=[1, 2]))]),
    2195: ((-1637, 530), (.877, .4804), [(0, [5, (-3.1, 1.2), (9.3, 1.2), 4], dict(roof=[[7, -4.5, 11.4, 4.8, 1, 6.35, 1, 3.95], [3.1, -8, 12.4, 4.8, 0, 6.35, 1, 3.95]])), (102195, [(-2, -8), (-2, 1.2), (7, 1.2), (7, -8)], {}), (202195, OCT(2, -8.2, 2.1), dict(roof=[[2, -8.2, 4.4, 4.4, 0, 7.6, 1, 6], [2, -8.2, 1.9, 1.9, 0, 10.2, 1, 6.6]])), (302195, [(-6.6, 1.2), 2, (6.6, 9.9), (6.6, 1.2)], dict(roof=[[0, 7.6, 13.2, 7.6, 0, 6.95, 0, 5.9], [0, 2.6, 13.2, 2.8, 0, 6.2, 2]])), (402195, [(6.6, 6.9), (6.6, 9.9), 3, (9.3, 6.9)], {}), (502195, [(6.6, 1.2), (6.6, 6.9), (9.3, 6.9), (9.3, 1.2)], dict(s='canopy', e=3.4, c='#d9dbdc', rc='#c9cbca', r={'t': 'f', 'u': []})), (602195, OCT(9.2, .3, 1.45), dict(roof=[[9.2, .3, 3.1, 3.1, 0, 6.4, 1, 3.95]]))]),
    4451: ((-768, -271), (.8625, .506), [(0, [2, 3, (-1.3, -2.4), (12.4, -2.4)], {}), (104451, [(12.4, -2.4), (-1.3, -2.4), (-1.3, 12), 1], {}), (204451, [(-3.4, -2.6), 5, 0, (-3.4, 12)], dict(roof=[[-7.4, 4.7, 14.6, 8, 1, 6.8, 0, 4.85]]))]),
    4810: ((-786, -286.06), (-.8512, -.5248), [(0, [0, 1, 2, 3], {}), (104810, [(3.5, 1), (-1.3, 1), (-1.3, 3.9), (3.5, 3.9)], {})]),
    204: ((-740, 168), (.847, .5316), [(0, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], dict(roof=[[-6.1, 5, 17, 6.8, 1, 3.9, 0, 2.65], [1.7, 3.2, 20.8, 8.8, 1, 4.4, 0, 2.65], [8, 3.2, 20.8, 3.8, 1, 3.4, 0, 2.5], [-7.6, -1.1, 5.6, 4.7, 0, 3.95, 0, 2.65]]))]),
    1290: ((-737, 301), (.8481, .5299), [(0, [0, (-1.4, 8.5), (7.8, 8.5), 7], dict(roof=[[3.3, -8, 34, 9.6, 1, 5.5, 1, 3.6]])), (101290, [(-12.2, 4.8), (-12.2, 13.6), (8.1, 13.6), (8.1, 8.5), (-.2, 8.5), (-.2, 4.8)], {})]),
    17: ((-682, 1155), (.8518, .5238), [(0, [*range(12), (12.3, 28.4), *range(16, 40)], dict(roof=[[-39, -3.3, 30.7, 18.5, 0, 7.25, 0, 4.5], [32, -3.3, 29, 18.5, 0, 7.25, 0, 4.5], [-20, -18.5, 21, 9, 1, 7.3, 0, 4.8], [13.7, -18.5, 21, 8.6, 1, 7.4, 0, 4.8], [-3, -24, 34, 8.8, 0, 7.4, 0, 4.7], [-36, -13, 11, 12, 1, 7.2, 0, 5], [29, -13.5, 13, 12, 1, 7.3, 0, 5], [-36, 8, 9, 10, 1, 5.8, 0, 4.4], [29, 8, 9, 10, 1, 6, 0, 4.5]])), (100017, [(-13.1, 6), (-13.1, 33.2), (6.5, 33.2), (6.5, 6)], dict(roof=[[-3.3, 19.6, 27.2, 19.6, 1, 11.1, 0, 8.2]])), (200017, [(-10, -14), (-10, 6), (3.5, 6), (3.5, -14)], dict(roof=[[-3.2, -4, 20, 13.5, 1, 9.6, 1, 8]])), (300017, [(-13.1, 33.2), (-13.1, 45.3), (6.5, 45.3), (6.5, 33.2)], dict(roof=[[-3.3, 39.2, 12.2, 19.6, 1, 8.8, 0, 6]]))]),
    2225: ((-724, -309), (.8472, .5313), [(0, [0, (-2.6, 19.7), (6.6, 19.7), (6.6, 6.9), (20.5, 6.9), 5], {}), (102225, [1, 2, 3, (-2.6, 19.7)], dict(keep=[1])), (202225, [(6.6, 6.9), (6.6, 19.7), 4, (20.5, 6.9)], {})]),
    4254: ((-1329.86, 124.39), (-.5145, .8575), [(0, [0, 1, 2, 3], {}), (104254, [(-4.2, 0), (-4.2, 3.9), (-.3, 3.9), (-.3, 0)], {})]),
    3802: ((-950, 419), (.851, .5251), [(0, [(0, 12.7), 1, 2, (0, -3.6)], {}), (103802, [0, (0, 12.7), 5, 6], {}), (203802, [2, 3, 4, (0, -3.6)], {})]),
    1525: ((-868, 402), (.8621, .5067), [(0, [0, 1, 2, 3], {}), (101525, [(-4, -6.6), (-4, 10.2), (4.3, 10.2), (4.3, -6.6)], dict(roof=[[.15, 1.8, 17.2, 8.9, 1, 8.35, 0, 6.95]]))]),
    3886: ((-569, -270), (.8516, .5242), [(0, [0, 1, 2, 3, (6.3, 7.1)], dict(roof=[[-.8, -4.6, 23.2, 14.2, 1, 15, 0, 12.3]])), (103886, [(6.3, 7.1), 3, 4, 5], {}), (203886, [(8.3, -17.9), (6.3, -17.9), (6.3, -4), (8.3, -4)], {})]),
    4027: ((-614.74, -298.15), (.853, .522), [(0, [0, 1, 2, (9.7, -1.8), (9.7, -9), (6.7, -9), (6.7, -17.7), 5], {}), (104027, [(9.7, -1.8), 3, (14.7, -9), (9.7, -9)], {}), (204027, [(6.7, -9), (14.7, -9), 4, (6.7, -17.7)], {})]),
    1254: ((-612, 295), (.8648, .5022), [(0, [(-1.8, -12), (-10.9, -12), 3, (-9.4, -7.1), (-9.4, 13), 6, 7, 8, (17.4, 12), (-1.8, 12)], {}), (101254, [0, 1, 2, (-10.8, -13.8)], {}), (201254, [(9.3, -3), (-1.8, -3), (-1.8, 3.2), (9.3, 3.2)], {})]),
    3871: ((-637, 352), (.8526, .5226), [(0, [0, 1, 2, 3, (21.1, -5.5), (17.3, -5.5), (17.3, -12.4), (-1.7, -12.4), (-1.7, .3), 13], {}), (103871, [(21.1, -5.5), 4, (17.3, -12.4), (17.3, -5.5)], {}), (203871, [(-5.4, -11.1), 7, 8, (-5.4, 16.2)], {}), (303871, [(-5.4, .3), (-5.4, 4.6), 11, 12], {})]),
    3869: ((-465.71, 447.87), (.8486, .5291), [(0, [(-41.2, 9.9), (-27.4, 9.9), (-27.4, 7.8), (-14.1, 7.8), (-14.1, 9.6), (6.1, 9.3), (6.1, 4.8), (8.5, 4.8), (8.5, 7.7), (28.4, 7.7), (28.4, 9.2), (41.9, 9.2), (41.9, 5.8), (44.5, 5.8), (44.5, -.1), (43.8, -.1), (43.8, -7.5), (30, -7.5), (30, -5.9), (28.4, -5.9), (28.4, -9.1), (8.2, -9), (8.2, -6.8), (5.4, -6.8), (5.4, -5.7), (1.1, -5.7), (1.1, -7.4), (-12.8, -7.3), (-12.8, -5.7), (-13.9, -5.7), (-13.9, -8.8), (-27.7, -8.6), (-27.7, -5.7), (-29.2, -5.7), (-29.2, -7.2), (-42.9, -7.1), (-42.9, .1), (-43.7, .1), (-43.7, 6.5), (-41.2, 6.5)], {})]),
    364: ((-420, -311), (.8424, .5388), [(0, [(-16.9, -14), (16.6, -14), 2, 3], {}), (100364, [0, 1, (16.6, -14), (-16.9, -14)], dict(roof=[[-.15, 3.4, 34.9, 33.5, 1, 7.7, 0, 6.6]])), (200364, [(5, -16), (11.5, -16), (11.5, -19), (5, -19)], {})]),
    456: ((-504, -309), (.8425, .5386), [(0, [0, 1, 2, 3, (17.8, -1.3), (1, -1.3), (1, -10.5), (-4.6, -10.5), 6, 7], {}), (100456, [(1, -1.3), (17.8, -1.3), 4, 5, (-4.6, -10.5), (1, -10.5)], {})]),
    215: ((-408, -32), (.8597, .5108), [(0, [(2.3, 4), (2.3, -15.9), (-11, -15.9), (-11, 4)], {}), (100215, [(7.4, 1.5), (7.4, -15.9), (2.3, -15.9), (2.3, 1.5)], {}), (200215, [(1.5, 5.3), (1.5, 4), (-10, 4), (-10, 5.3)], {}), (300215, [(5.7, 15.8), (5.7, 5.3), (-11, 5.3), (-11, 15.8)], {})]),
    470: ((-467, -19), (.8454, .5342), [(0, [(-4.2, 20.3), (5.4, 20.3), (5.4, -3), (-4.2, -3)], dict(roof=[[.6, 8.65, 23.3, 9.6, 1, 10.8, 0, 9.5]])), (100470, [(-7, -3.1), (0, -3.1), (0, -6), (3.6, -6), (3.6, -13.2), (-7, -13.2)], dict(roof=[[-4.2, -8.15, 10.1, 5.6, 1, 6.3, 0, 5.1], [.5, -9.6, 7.2, 6.2, 1, 6.2, 0, 5]])), (200470, [(5.4, 20), (8.2, 20), (8.2, -.8), (5.4, -.8)], {}), (300470, [(3.6, -6), (8.4, -6), (8.4, -13.2), (3.6, -13.2)], dict(roof=[[6, -9.6, 4.8, 7.2, 0, 4.4, 0, 2.95]]))]),
    471: ((-389, 169), (.8455, .534), [(0, [6, 7, (-5.5, -6.7), (-5.5, -13), 2, 3, 4, 5], dict(roof=[[-6.75, .35, 26.7, 20.5, 1, 7.2, 1, 5.2], [3, -.2, 13, 11.2, 1, 7, 1, 5.2]])), (100471, [0, 1, (-5.5, -13), (-5.5, -6.7)], {})]),
    3265: ((-281, 778), (.8517, .524), [(0, [0, (4.7, 1.9), 6, 7], dict(roof=[[-2.05, -5.55, 15.7, 14.3, 1, 10.4, 0, 6.6]])), (103265, [1, 2, 3, 4, 5, (4.7, 1.9)], dict(e=7.5, roof=[[1.95, 4.65, 14.1, 6.2, 0, 9.3, 0, 7.5]])), (203265, OCT(6.9, 5.9, 2), dict(e=9, roof=[[6.9, 5.9, 4.1, 4.1, 0, 11.9, 1, 9]]))]),
    3251: ((-186, 558), (.8517, .5241), [(0, [0, 1, 2, 3], dict(roof=[[.35, 0, 29.6, 11, 1, 4.9, 1, 3.05], [.4, 0, 18.5, 8.4, 1, 8.3, 1, 6.8]]))]),
    1705: ((-170, 697), (.8481, .5299), [(0, [0, 1, (-4.2, 4.4), 7], dict(e=7.2, roof=[[9.4, -2.8, 27.8, 15, 0, 9.6, 1, 7.2]])), (101705, [2, 3, 4, 5, 6, (-4.2, 4.4), 1], dict(roof=[[-9.9, 2.65, 29.9, 12.5, 1, 5.3, 1, 3.94]]))]),
    3276: ((-213, 751), (.8517, .524), [(0, [0, (5.4, 5.7), 3, 4, 5, 6, 7, 8, 9], {}), (103276, [(5.4, 5.7), 1, 2, 3], dict(s='canopy', e=5.2, c='#a9a79c', rc='#5b8a8c', roof=[[12.2, 2.15, 14.2, 7.8, 0, 6.8, 0, 5.2]]))]),
    3256: ((-218, 817), (.8468, .5319), [(0, [0, 1, *range(6, 22)], dict(roof=[[-2.8, 1.5, 15, 16.4, 1, 8.87, 1, 5.16], [-7, 1.5, 8, 4.65, 0, 8.5, 0, 6.82]])), (103256, [2, 3, 4, 5], dict(s='canopy', e=4.95, c='#2f5a58', rc='#6d7072', r={'t': 'f', 'u': []}))]),
    1692: ((-416, 296), (.8503, .5263), [(0, [0, 1, 2, 3, 4, 5, 6, 7], dict(roof=[[2.6, -1.9, 18, 10.3, 1, 4.9, 0, 3.1], [3.9, -3.5, 7.2, 7.6, 1, 6.7, 0, 5.3], [-2.4, 1.35, 5.4, 6.1, 0, 4.5, 0, 3]]))]),
    3234: ((-378, 650), (.8517, .524), [(0, [0, 1, 2, 3, 4, 5], dict(roof=[[.35, -3.6, 10.5, 7.6, 0, 5.8, 0, 3.6], [2.6, 1, 7.6, 7.8, 1, 6.7, 0, 4.9]]))]),
    3030: ((-394, 769), (.8447, .5353), [(0, [0, 1, (7.7, 6.5), (-7.3, 6.5)], dict(roof=[[.2, 10.45, 7.9, 15, 1, 10.4, 0, 7.2]])), (103030, [(-7.3, 6.5), (7.7, 6.5), (7.7, 0), (-7.3, 0)], dict(roof=[[.2, 3.25, 6.5, 15, 1, 9.8, 0, 6.6]])), (203030, [(-7.3, 0), (7.7, 0), (7.7, -7), (-7.3, -7)], dict(roof=[[.2, -3.5, 7, 15, 1, 9.2, 0, 6]])), (303030, [(-7.3, -7), (7.7, -7), 2, 3], dict(roof=[[.2, -10.5, 7, 15, 1, 8.7, 0, 5.4]]))]),
    227: ((-563, 127), (.8453, .5343), [(0, [0, 1, 2, 3, 4, 5, 6, (-17, 22), (12.4, 22), 9, 10, 11], {}), (100227, [(-17, 22), 7, 8, (12.4, 22)], {})]),
    1268: ((-884, 735), (.8517, .524), [(0, [12, (-8.5, 2.05), (9, 2.05), 9, 10, 11], {}), (101268, [(-4.8, 2.05), 1, 6, (3.6, 2.05)], {}), (201268, [2, 3, 4, 5], {})]),
}


# Trees that are of another kind in the photos (0 broadleaf, 1 evergreen, 3 a round bush), or not there at all: where one stands, then its kind, height and half width
TREES = {(1.5, 1435.5): (), (-8.5, 1433.5): (), (-7.94, 1437.2): (), (22.5, 1011.5): (), (-49.5, 906.5): (), (-60.5, 949.5): (3, 2.4, 1.3), (-172.18, 542.6): (), (-140.5, 701.5): (0, 9.2, 4), (-406.5, -53.5): (), (-458.5, -33.5): (), (-619.09, 247.49): (0, 6.6, 2.6), (-630.4, -331.7): (0, 6.6, 2.2)}


def trees(C):
    for (x, z), new in TREES.items():
        f = f'public/data-pa/c/{math.floor(x / 128)}_{math.floor(z / 128)}.json'; t = C[f]['t']; k = next((k for k in range(0, len(t), 5) if math.dist(t[k:k + 2], (x, z)) < .3), None)
        if k is None: continue      # the tree is gone, or already taken away
        if new: t[k + 2:k + 5] = [new[1], new[0], new[2]]
        else: del t[k:k + 5]
        open(f, 'w', encoding='utf8').write(json.dumps(C[f], separators=(',', ':'), ensure_ascii=False))


def parts(C):
    for c in C.values():
        for b in list(c.get('b', [])):
            if b['i'] not in PARTS or len(PARTS[b['i']][2]) > 1 and any(q['i'] == PARTS[b['i']][2][1][0] for q in c['b']): continue
            O, d, L = PARTS[b['i']]; old = [b['p'][k:k + 2] for k in range(0, len(b['p']), 2)]; base = {k: v for k, v in b.items() if k not in ('i', 'p', 'en', 'bk', 'fa')}; doors = b.pop('en', []); b.pop('bk', None); new = []
            for i, q, own in L:
                p = [old[v] if isinstance(v, int) else [round(O[0] + v[0] * d[0] - v[1] * d[1], 2), round(O[1] + v[0] * d[1] + v[1] * d[0], 2)] for v in q]; t = b if not i else {'i': i, 'p': [], **json.loads(json.dumps(base))}; t.update(p=[v for u in p for v in u], **{k: v for k, v in own.items() if k not in ('roof', 'keep')})
                if 'roof' in own: t['r'] = {'t': 'g', 'r': [[round(O[0] + u * d[0] - v * d[1], 2), round(O[1] + u * d[1] + v * d[0], 2), l, w, round(math.atan2(d[1], d[0]) + a * math.pi / 2, 3), *m] for u, v, l, w, a, *m in own['roof']]}; t['tp'] = max(v[5] for v in own['roof'])
                if 'keep' in own: t['r'] = {'t': 'g', 'r': [t['r']['r'][k] for k in own['keep']]}
                new.append((t, p))
                if i: c['b'].append(t)
            for e in doors:      # a door goes with the wall it was in
                t = min((v for v in new if v[0]['s'] != 'canopy'), key=lambda v: LineString(v[1] + v[1][:1]).distance(Point(e[:2])))[0]; t.setdefault('en', []).append(e)


def carts(C, at):
    """A trash cart a building's new outline would swallow stands beside it instead."""
    B = [Polygon(list(zip(at[i]['p'][::2], at[i]['p'][1::2]))) for a, (_, _, L) in PARTS.items() for i in [a, *(q[0] for q in L if q[0])]]
    for f, c in C.items():
        for t in c.get('p', []):
            if t[0] not in ('cart', 'cartblue', 'cartgreen', 'tub', 'dumpster', 'cabinet', 'cabinet2'): continue
            q = Point(t[1], t[2]); b = next((b for b in B if b.contains(q)), None)
            if not b: continue
            o = b.exterior.interpolate(b.exterior.project(q)); near = [LineString(list(zip(r['p'][::2], r['p'][1::2]))).buffer(r['w'] / 2 + .35) for r in c.get('r', []) if len(r['p']) > 3] + [g.buffer(.45) for g in B] + [Point(v[1], v[2]).buffer(.7) for v in c['p'] if v is not t]
            t[1:3] = next([x, z] for d in range(8, 60) for a in range(0, 360, 15) for x, z in [(round(o.x + d / 10 * math.cos(math.radians(a)), 2), round(o.y + d / 10 * math.sin(math.radians(a)), 2))] if not any(g.contains(Point(x, z)) for g in near)); open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False))


def drops(at):
    """A wire to a building that got a new outline ends on the new one."""
    from shapely.strtree import STRtree
    f = 'public/data-pa/wires.json'; J = json.load(open(f)); D = J['drops']; n = 0; ring = lambda b: LineString([*zip(b['p'][::2], b['p'][1::2]), tuple(b['p'][:2])])
    B = [ring(at[i]) for a, (_, _, L) in PARTS.items() for i in [a, *(q[0] for q in L if q[0])] if at[i].get('s') != 'canopy']; own = STRtree(B); A = [ring(b) for b in at.values()]; every = STRtree(A)
    for k in range(0, len(D), 4):
        q = Point(D[k + 1], D[k + 3]); near = own.query(q.buffer(6))
        if not len(near) or any(A[t].distance(q) < .3 for t in every.query(q.buffer(.3))): continue
        b = min((B[t] for t in near), key=lambda g: g.distance(q))
        if b.distance(q) < 6: o = b.interpolate(b.project(q)); D[k + 1], D[k + 3] = round(o.x, 1), round(o.y, 1); n += 1
    if n: save(f, J)
    return n


def look(b, W):
    """The whole building's colours, materials, height and roof. ridge: height of a pitched roof's ridge above the ground, hip: 1 for slopes on all four sides, 0 for gables. rest: walls no photo shows keep the game's own windows."""
    L = LOOK.get(b['i'])
    if not L: return
    if 'rest' not in L:
        for e in range(len(b['p']) // 2): W[b['i']].setdefault(e, [['-', 0, 0, 0, 0, WHITE]])       # walls no photo shows are plain
    if b.get('bk'): b['bk'] = [e for e in b['bk'] if not any(q[0] == 'S' for q in W[b['i']].get(e, []))]
    for k, v in L.items():
        if k in ('ridge', 'hip', 'turn', 'flat', 'rest'): continue
        if k == 'hips': [q.__setitem__(6, 1) for q in b['r'].get('r', []) if q[6] == 0]; continue      # slopes on all sides in place of tall gable walls
        if k == 'mot': b['mo'].update(v); continue      # a motor court keeps its walkways and stairs, in other colours
        if v is None: b.pop(k, None)
        else: b[k] = v
    if b['i'] in LAWN: b['gr'] = 1
    if b['s'] != 'store': b.pop('bk', None)      # only shops have a back
    if L.get('mt') in BOARDS and b['s'] != 'house': b.pop('mt'); b['sd'] = L.get('sd', BOARDS[L['mt']])
    if 'flat' in L:
        b.pop('ph', None)
        if any(q[0] == 'E' for v in W[b['i']].values() for q in v): b['ph'], b['e'] = .05, round(b['e'] + .65, 2)      # a roof that reaches out over the wall has no wall above it
        b['r'] = {'t': 'f', 'u': []}; b['tp'] = b['e']
    if 'ridge' in L:
        q = list(Polygon(list(zip(b['p'][::2], b['p'][1::2]))).minimum_rotated_rectangle.exterior.coords); d = [math.dist(q[k], q[k + 1]) for k in (0, 1)]; k = int(d[1] > d[0]) ^ L.get('turn', 0); a = math.atan2(q[k + 1][1] - q[k][1], q[k + 1][0] - q[k][0]) % math.pi
        b['r'] = {'t': 'g', 'r': [[round(sum(p[0] for p in q[:4]) / 4, 1), round(sum(p[1] for p in q[:4]) / 4, 1), round(d[k], 1), round(d[1 - k], 1), round(a, 2), L['ridge'], L.get('hip', 0)]]}; b['tp'] = L['ridge']


def signs(pois, at):
    """Hangs each shop's sign where the photo has one: the names of a wall's signs, from the left."""
    for (i, e), names in SIGNS.items():
        p = at[i]['p']; n = len(p) // 2; A, D = p[e * 2:e * 2 + 2], p[(e + 1) % n * 2:(e + 1) % n * 2 + 2]; L = math.dist(A, D); u = [(D[k] - A[k]) / L for k in (0, 1)]; S = sorted((v[1] + v[2]) / 2 for v in at[i]['fa'][e if e in at[i]['fa'] else str(e)] if v[0] == 'S'); assert len(S) == len(names), (i, e, len(S))
        for m, a in zip(names, S):
            s = next(s for s in pois if s['n'] == m and s.get('b', 0) % 100000 == i % 100000); s.update(b=i, x=round(A[0] + u[0] * a, 3), z=round(A[1] + u[1] * a, 3), nx=round(-u[1], 3), nz=round(u[0], 3))


def lit(c, f=1.25):
    """A colour for a wall in the shade, which the game draws darker than the photo has it."""
    return '#' + ''.join(f'{min(255, round(int(c[k:k + 2], 16) * f)):02x}' for k in (1, 3, 5))


def wins(w, lo, hi, L, **k):
    """A row of windows: (left, right, panes)."""
    for a, b, *n in L: w.win(a, b, lo, hi, n[0] if n else 1, n[1] if len(n) > 1 else 1, **k)
    return w


def strut(w, x, lo, hi, out, c=WHITE, t=.16):
    """A slanting brace from the wall out to the edge of a canopy, and the post it stands on."""
    w.put('L', x + .05, x + .1, lo, hi, c, t, out, .1); return w.box(x, x + .15, lo - .25, hi, c, 0, .1)


def lamps(w, L, h, c=BLACK, t=.2, tall=.35):
    for x in L: w.box(x, x + t, h, h + tall, c, 0, .16)
    return w


def walls(Wall):
    eighth(Wall); banks(Wall); school(Wall); cherry(Wall); hill(Wall); flats(Wall); valley(Wall); pine(Wall); laurel(Wall); pool(Wall); civic(Wall); seventh(Wall); vine(Wall); band(Wall); salon(Wall)


def eighth(Wall):
    """The blocks round the car wash on Eighth Street."""
    # ---- 1706: two shops under one flat roof: greige stucco with a dark canopy round the corner, then white painted block with planter boxes
    GREIGE, CANOPY, BLOCK = '#a59d94', '#57534c', '#d3d1cb'; LOOK[1706] = dict(c=GREIGE, tr='#4b4a47'); SIGNS[1706, 4] = ['Otter Sporting Arms']; SIGNS[1706, 3] = ['Kelp Law Office']
    w = Wall(1706, 4, -.1, 0, 1.05).panel(13.9, 24.7, 0, 3.5, BLOCK, 'stucco', .04).box(-.3, 14.3, 2.98, 3.4, CANOPY, 0, 1.1).box(13.9, 16.7, 2.72, 2.95, BLACK, 0, .9).box(20.9, 24.7, 2.72, 2.95, BLACK, 0, .9)
    w.win(2.65, 3.85, 1.35, 2.65, 1, 1, '#c4bfb2', '#5a4a30').win(5.5, 6.05, .95, 2.35, 1, 1, '#c9c6bd').door(6.1, 6.72, .6, 2.3, '#27322f', 1).panel(5.5, 6.72, 2.35, 2.95, '#5a2a24').win(7.3, 8.5, 1.35, 2.85, 1, 1, '#c4bfb2', '#a08c3a').door(10.2, 10.9, .55, 2.9, '#232826', 1).win(11, 12.9, 1.4, 2.85, 4, 2).sign(10.3, 12.7, 3.42, 3.66, .06)
    wins(w, 1.1, 2.1, ((16.5, 18.4), (19.1, 21)), frame=DARK, glass='#87908d').door(21.6, 22.4, .4, 2.1, '#2b2220', 1); lamps(w, (15.2, 18.75), 2.2)
    for a in (16.4, 18.2, 20): w.box(a, a + 1.7, .35, .62, '#c9c6bd', 0, .4).hedge(a + .1, a + 1.6, .6, .8, '#5d5a3e', .08, .34)
    w = Wall(1706, 3, -.5, 0, 1.2).box(4.6, 15.2, 2.85, 3.25, CANOPY, 0, 1.1).win(3.8, 5, 1.55, 2.8, 1, 1, WHITE, '#9aa3a0').door(5.95, 6.8, 1, 2.8, '#27322f', 1).win(7.5, 9, 2.2, 2.72, 1, 1, '#c9c6bd', '#3a3b48').panel(9.05, 10.5, 2.2, 2.72, '#23242a', o=.05).sign(9.1, 10.45, 2.25, 2.68, .09).win(13, 13.95, 1.55, 2.6, 1, 2, WHITE, '#9aa3a0').box(12.5, 12.6, 1, 2.85, '#c9c6bd', 0, .1)
    # ---- 1707: the car wash: white walls and a dark seam roof, open bays, a gable over the tunnel, bare concrete at one end
    WALL, ROOF, STEEL = '#d5d4cf', '#3d4448', '#8a8883'; LOOK[1707] = dict(c=WALL, rc=ROOF, tr='#24282a', sm=1); SIGNS[1707, 1] = ['Lantern Car Rental', 'Heron Car Wash']
    w = Wall(1707, 3).parking(.5, 4.6, 3.9, 6, '#b9b7b0').parking(5.2, 9.1, 3.9, 6, '#b9b7b0').box(9.3, 15.4, 0, 4.62, WALL, 0, .6, 'stucco').gable(9.3, 15.4, 4.6, 5.9, WALL, 12.35, 3, ROOF, '#24282a').panel(10.6, 14, .1, 2.65, '#2a282c', o=.62).win(10.6, 14, 2.65, 3.8, 2, 2, '#6f6a6c', '#7d5b68', o=.63)
    w.door(16, 16.95, .3, 2.55, '#5c6a77').box(17.1, 17.6, 1, 1.9, STEEL, 0, .2).box(16.3, 16.7, 3.8, 4.2, '#4a4c4b', 0, .3).panel(18.4, 28.5, 0, 4.62, '#8d8a83', 'concrete', .05).panel(21.1, 24.7, .1, 3.8, '#5b5852', 'concrete', .07).box(22.85, 23.35, .1, 3.8, '#76726a', 0, .1, 'concrete').win(26.1, 28.1, .5, 4, 1, 6, BLACK, '#4c5457').box(19.2, 26.6, 4.35, 4.62, '#dedcd6', 0, .35)
    for x in (.15, 4.75, 9.2): w.box(x, x + .14, 0, 1.4, WHITE, .3, .44)
    w = Wall(1707, 1, 1.7, 0, 1.03).win(3, 6.75, .6, 3.85, 3, 2, BLACK, '#2e3436').sign(3.1, 6.6, 3.35, 3.82, .1).panel(8.2, 11, .5, 3.4, '#6d6962', 'concrete', .05).panel(9, 11, .7, 3.35, '#575550', 'concrete', .06).box(10.6, 16.2, 4.05, 4.4, '#24282a', 0, 1).box(13.1, 14.3, 3.05, 3.45, BLACK, 0, .12).box(12.9, 14.6, 2.4, 2.95, '#33363a', 0, .06).box(13.2, 13.7, 1.35, 2.2, '#8b8f90', 0, .14).box(12.4, 12.75, 1.55, 2.2, '#a33a30', 0, .06).box(14, 14.5, 1.35, 2.2, '#b9bab6', 0, .08)
    w.panel(16.5, 19.3, .2, 2.7, '#2a282c', o=.05).win(16.5, 19.3, 2.7, 3.35, 2, 1, '#6f6a6c', '#7d5b68').sign(16.7, 19.1, 3.42, 3.85, .1).box(19.7, 20.3, .9, 2.6, '#c9cac6', 0, .08).parking(20.7, 24.7, 3.85, 6, '#b9b7b0').parking(25.5, 28.9, 3.85, 6, '#b9b7b0')
    for x in (2.4, 6.7, 7.2, 11.4, 15.2, 16.1, 24.9, 25.4): w.box(x, x + .15, 0, 1.5, WHITE, .25, .4)
    # ---- 1708: a small burger stand: red boards on a grey base, yellow window frames, a dark hipped metal roof, its trash yard behind a fence
    RED, YEL, BASE = '#96382a', '#c99a38', '#8b8883'; LOOK[1708] = dict(c=RED, rc='#3c4043', tr='#26292b', sm=1, mt='siding', e=3.55, ridge=5, hip=1); SIGNS[1708, 0] = ['Little Kitchen']; SIGNS[1708, 1] = ['Drizzle Burgers']
    w = Wall(1708, 1, 0, 0, 1.1).panel(0, 6.2, 0, 1.02, BASE, 'concrete', .05).win(.5, 1.95, 1.9, 2.95, 1, 1, YEL, '#2b2f36', .07).win(2.2, 3.45, 1.5, 2.95, 2, 1, YEL, '#4a4f50', .07).win(4.45, 5.95, 1.9, 2.95, 1, 1, YEL, '#2b2f36', .07).box(2.5, 3, 1.05, 1.35, '#c9c6bd', 0, .08).sign(2.1, 3.6, 3.02, 3.3, .08); lamps(w, (.6, 3.05, 5.6), 3.3, WHITE, .16, .1)
    w = Wall(1708, 3, .8).door(3.5, 4.85, .1, 2.5, '#2e2826').box(4, 4.5, 2.65, 3, '#c9c6bd', 0, .06).box(1.95, 2.5, 1.6, 2.2, '#6b6763', 0, .2).box(6, 6.5, 1.4, 2.2, '#8b8f90', 0, .25)
    for a, b in ((.9, 2.8), (2.9, 4.6), (5.1, 7.6)): w.box(a, b, .1, 1.95, '#34383a', 1.2, 1.23).box(a, b, 1.93, 1.99, '#8e9294', 1.18, 1.25)
    for x in (.85, 2.8, 4.6, 5.05, 7.5): w.box(x, x + .07, 0, 2.05, '#8e9294', 1.18, 1.26)
    Wall(1708, 0, 1.4).panel(1.4, 12.8, 0, 1.02, BASE, 'concrete', .05).box(5, 6.75, 1.85, 2.35, BLACK, 0, .06).sign(5.1, 6.65, 1.9, 2.3, .1).win(8.55, 9.4, 1.4, 2.4, 1, 1, YEL, o=.07); Wall(1708, 2).panel(0, 11.4, 0, 1.02, BASE, 'concrete', .05)
    # ---- 1709: a hair salon in a low white house with black trim, a deep porch in the gable, a ramp with a black rail
    WALL, TRIM = '#d6d4ce', '#26282a'; LOOK[1709] = dict(c=WALL, mt='siding', rc='#4b5256', tr=TRIM, sm=1); SIGNS[1709, 1] = ['Madrona Salon']
    w = Wall(1709, 1, -1.2, 0, .93).box(-1.2, 10.7, 3.86, 4.06, TRIM, 0, .07).panel(2.7, 6.65, 0, 3.35, '#a3a19b', o=.04).box(2.65, 2.8, 0, 3.4, TRIM, 0, .1).box(6.55, 6.7, 0, 3.4, TRIM, 0, .1).box(2.65, 6.7, 3.3, 3.42, TRIM, 0, .1).door(3.85, 4.72, .55, 2.75, BLACK, 1).door(4.78, 5.65, .55, 2.75, BLACK, 1).sign(3.35, 6, 3.44, 3.84, .08).box(2.85, 6.5, 0, .32, '#8e8b84', 0, 1.2, 'concrete').box(3, 6.4, .32, .55, '#8e8b84', 0, .7, 'concrete')
    for a in (-.75, .42, 7.8, 9): w.win(a, a + 1.02, 1, 2.85, 1, 1, TRIM, '#5b6262').box(a + .08, a + .94, 1.08, 1.13, WHITE, 0, .09)
    w.rail(-1.2, 2.7, .55, 1.55, TRIM, 1.3).rail(6.6, 7.8, .2, 1.6, TRIM, 1.2); lamps(w, (2.05, 7.2), 2.3, BLACK, .16, .5); w.box(-1.2, -1.05, 0, 3.9, TRIM, 0, .05).box(10.55, 10.7, 0, 3.9, TRIM, 0, .05)
    w = Wall(1709, 2, -2.8); wins(w, 3.28, 3.78, ((-1.2, .3), (1.4, 2.9), (3.95, 5.45)), frame=TRIM, glass='#8f9694').win(4.15, 5.3, 1.8, 2.92, 2, 1, TRIM); lamps(w, (.85, 5.95), 2.95, BLACK, .25, .45); w.box(8.85, 9, 0, 3.9, TRIM, 0, .05).box(-2.8, -2.65, 0, 3.9, TRIM, 0, .05)
    w = Wall(1709, 3, .9).box(.9, 11.9, 4.1, 4.28, TRIM, 0, .07).win(1.2, 1.9, 2.6, 3.3, 2, 1, TRIM); wins(w, 3.1, 3.8, ((6.1, 7.75), (9.35, 11)), frame=TRIM, glass='#8f9694').door(4.1, 4.95, .9, 2.95, BLACK, 1).box(2.6, 5.6, 0, .85, '#8e8b84', 0, 1.3, 'concrete').gable(2.4, 5.8, 3.1, 4, WALL, 4.05, .2, '#4b5256', TRIM).box(2.3, 5.9, 3, 3.12, TRIM, 0, 1.4).rail(2.6, 3.8, .85, 1.7, TRIM, 1.3); lamps(w, (9, 11.5), 2.6, BLACK, .14, .45)
    for x in (2.6, 5.45): w.box(x, x + .12, .85, 3, TRIM, 1.2, 1.32)
    w = Wall(1709, 0, 1).rail(3.7, 12.6, .45, 1.4, TRIM, 1.2); lamps(w, (4, 9.6), 2.6, BLACK, .25, .4); w.box(1, 1.15, 0, 3.7, TRIM, 0, .05)
    # ---- 2158: a clinic of grey block with a blue band, a broad white eave on beams, rows of tall windows with tan heads
    BLOCK, BLUE, EAVE, TAN = '#9f9990', '#3f638f', '#dedbd2', '#a5834e'; LOOK[2158] = dict(c=BLOCK, mt='concrete', tr=EAVE, rc='#b9b7b2'); SIGNS[2158, 5] = ['Trillium Clinic']
    w = Wall(2158, 6, .8, 0, 1.1).panel(.8, 14.6, 0, 2.08, BLUE, 'concrete', .04).eave(.8, 14.6, .32, EAVE, .9, .9).box(.8, 14.6, 4.62, 4.72, '#6f6a63', 0, .5)
    for a in (3.1, 8.65): w.win(a, a + 3.85, 2.18, 4.08, 5, 1, WHITE, '#5f7773').win(a, a + 3.85, 4.1, 4.62, 5, 1, TAN, '#5f7773').box(a - .05, a + 3.9, 2.08, 2.18, WHITE, 0, .12)
    for a in (1.6, 7.5, 13.3): w.box(a, a + .45, 2.08, 4.7, BLOCK, 0, .12, 'concrete').box(a, a + .45, 0, 2.08, BLUE, 0, .13, 'concrete')
    w.box(7.12, 7.45, 3.3, 3.62, '#8b8f90', 0, .1).box(2.62, 2.8, 3.1, 3.28, '#a33a30', 0, .1).box(8.5, 8.8, 1.35, 1.5, '#a33a30', 0, .12)
    w = Wall(2158, 5).panel(0, 8.3, 0, 2.25, BLUE, 'concrete', .04).eave(0, 8.3, .32, EAVE, 1.2, .2).box(-.05, 1.95, 2.75, 4.35, BLACK, 0, .08).box(.02, 1.88, 2.82, 4.28, WHITE, 0, .1).sign(.1, 1.8, 3.1, 4, .13).win(6.9, 8.3, 2.3, 4.5, 2, 1, WHITE, '#5f7773').box(6.1, 6.35, 3.5, 3.7, '#a33a30', 0, .1).box(4.1, 5.3, 2.25, 4.8, BLOCK, 0, .1, 'concrete')
    w = Wall(2158, 7).panel(0, 27, 0, 1.5, BLUE, 'concrete', .04).box(0, 29.7, 3.9, 4.2, '#8b857c', 0, .2, 'concrete').win(18.5, 20.1, 1.1, 2.6, 2).win(25.3, 26.5, 1, 2.6, 1); lamps(w, (7.6, 13.6, 19.5), 3.05, DARK, .4, .22)
    for x in (0, 4.8, 10.7, 16.7, 22.7, 27): w.box(x, x + .4, 0, 3.95, '#a8a299', 0, .14, 'concrete').box(x, x + .4, 0, 1.5, BLUE, 0, .15, 'concrete')
    w = Wall(2158, 1, -.7).panel(-.7, 30.1, 0, 1.95, BLUE, 'concrete', .04).eave(-.7, 30.1, .3, EAVE, 1.3, .2).door(1.25, 2.1, .85, 2.85, BLUE).door(5.75, 6.6, .85, 2.85, BLUE).box(9.7, 10.65, 1.75, 2.8, '#8b8f90', 0, .3).box(10.75, 11.3, 1.9, 2.4, '#8b8f90', 0, .2).box(8, 8.3, 2.3, 2.75, '#2f4fa0', 0, .05).box(.2, .45, 2.3, 2.75, WHITE, 0, .05).box(5.1, 5.35, 2.3, 2.75, WHITE, 0, .05); lamps(w, (1.55, 6.05), 2.95, '#c98f4a', .3, .14)
    for a in (15.9, 21.1, 26.4): w.win(a, a + 2.6, 1.95, 3.35, 4, 1, WHITE, '#5f7773')
    for a in (0, 5.1, 10.6, 16.2, 21.8, 27.4): w.box(a, a + 5, 3.62, 4.05, '#2c3032', 0, .05).box(a - .3, a, 3.6, 4.1, EAVE, 0, 1.2)
    w = Wall(2158, 0, 0, 0, 1.1).panel(1.6, 10.8, .1, 3.3, '#262523', o=.04).box(0, 1.6, 0, 3.1, '#a8a299', 0, .06, 'concrete').box(1.6, 10.8, 2.35, 2.5, '#6b655c', 0, .08); wins(w, 3.05, 3.58, ((13.4, 14.9), (15.4, 16.9), (18.4, 19.6), (19.7, 21.8)), glass='#5f7773')
    for x in (5.1, 7.3, 9.6): w.box(x, x + .3, 2.4, 3.4, '#a8a299', 0, .1)
    for x in (12.3, 17.5, 22.6): w.box(x, x + .35, 0, 3.7, '#a8a299', 0, .14, 'concrete')
    w = Wall(2158, 9).box(1.2, 14.5, 2.78, 3.02, '#3f618a', 0, .4).panel(0, 14.5, 3, 3.7, '#46688f', 'metal', .04).door(4.5, 5.45, .1, 2.2, BLUE).panel(10.3, 14.2, 0, 2.7, '#262523', o=.05).box(10.3, 10.42, 0, 2.7, '#a8a299', 0, .1).box(14.05, 14.4, 0, 2.7, '#c9c6bd', 0, .12); lamps(w, (3.4, 7.8), 2.45, '#5a5148', .35, .14)
    for x in (3, 6.05, 9.85): w.box(x, x + .28, 1.5, 1.95, '#dfe3e2', 0, .04)
    for e in (2, 3, 8): Wall(2158, e).panel(0, 12.2, 0, 1.95, BLUE, 'concrete', .04)
    # ---- 1311: two storeys of offices: blue boards over grey stucco, a yellow and white cornice, a white canopy on slanting struts round two sides
    GREY, BLUE, YEL = '#8b8985', '#426788', '#d3a24a'; LOOK[1311] = dict(c=GREY, mt='stucco', tr='#dcd9d0', rc='#a9a8a4'); SIGNS[1311, 3] = ['Tidewater Counseling']
    def two(w, a, b, up=0):
        w.panel(a, b, 3.68, 6.9 + up, BLUE, 'siding', .04).box(a, b, 3.45, 3.7, WHITE, 0, .08).box(a, b, 6.88 + up, 7.05 + up, WHITE, 0, .16).box(a, b, 7.05 + up, 7.26 + up, YEL, 0, .22).box(a, b, 7.26 + up, 7.46 + up, WHITE, 0, .32); return w
    w = two(Wall(1311, 3, 3.2, 0, 1.15), 3.2, 31).box(3, 12.6, 5.85, 6.15, WHITE, 0, 1.9).box(12.6, 14.2, 5.7, 5.98, WHITE, 0, 1.7).box(14.2, 31.2, 5.42, 5.75, WHITE, 0, 1.5).panel(8.1, 9.8, .1, 3.4, '#2f2d2b', o=.05).panel(9.8, 13.6, 0, 3.4, '#6f6d68', o=.04).door(11.3, 12.05, .35, 2.2, WHITE, 1).door(12.1, 12.9, .35, 2.2, WHITE, 1).win(10.4, 11.2, .95, 2.2, 1, 2).win(13, 13.6, .95, 2.2, 1, 2)
    for a, b, n in ((5.3, 6.4, 1), (14.3, 15.4, 1), (15.5, 16.5, 1), (19.1, 20, 2), (20.6, 21.6, 2), (23.8, 24.8, 2), (25.1, 26.1, 2), (27.4, 28.3, 2), (28.7, 29.6, 2)): w.win(a, b, 1.5, 2.55, n)
    for a, b, n in ((5.3, 6.4, 2), (9.7, 10.8, 1), (19.1, 20, 1), (20.6, 21.6, 2), (23.8, 24.8, 1), (25.1, 26.1, 2), (27.4, 28.3, 1), (28.7, 29.6, 1)): w.win(a, b, 3.78, 4.8, n)
    for x in (7.8, 9.2, 12.2, 13.6): strut(w, x, 3.1, 5.85, 1.8)
    for x in (14.7, 16.9, 18.8, 21.7, 23.3, 26.6): strut(w, x, 3.5, 5.42, 1.2)
    w.sign(16.5, 29.1, 6.02, 6.75, .1).box(6.6, 8, .1, .55, '#a09c92', 0, .5, 'concrete')
    w = two(Wall(1311, 0, .5, 0, .985), .5, 44, -.35).box(.5, 44, 5.3, 5.62, WHITE, 0, 1.7).door(28.6, 29.6, .5, 2.5, '#2c5486').door(40.9, 41.9, .5, 2.6, '#2c5486')
    wins(w, 1.4, 2.5, ((3, 4.1, 1), (5.4, 6.4, 2), (10, 11, 1), (12.3, 13.4, 1), (15.9, 17, 2), (31, 32.2, 2), (34.3, 35.5, 2), (37.9, 39, 2))); wins(w, 3.8, 4.9, ((3, 4.1, 2), (6.4, 7.5, 2), (10, 11, 2), (13, 14, 1), (21.8, 22.9, 1), (26.5, 27.2, 1), (31, 32.2, 2), (34.3, 35.5, 2), (37.9, 39, 2)))
    for x in (1.8, 4.1, 6.4, 8.7, 11, 13.3, 15.6, 18, 20.4, 22.8, 25.7, 28.9, 33.2, 36.8, 39.7, 42.8): strut(w, x, 3.2, 5.3, 1.4)
    RIB = '#868c8f'; w = Wall(1311, 1).panel(0, 31.9, 0, 6.9, RIB, 'siding').box(0, 31.9, 6.75, 6.95, '#77736d', 0, .14); wins(w, 3.95, 5.1, ((3.3, 4.4, 2), (7.3, 8.4, 2), (10.3, 11.4, 2), (13.7, 14.8, 2), (20.5, 21.8, 2), (22, 23, 2), (23.7, 25, 2), (30.3, 31.5, 2))); wins(w, 2.1, 2.35, ((3.3, 4.5), (7.3, 8.4), (10.2, 11.4))).win(21.2, 22.4, 1.15, 2.35, 2).door(23.4, 25, .3, 2.6, '#8a857e').box(16.5, 18, 1.8, 2.2, '#a7a9a8', 0, .2).box(19.4, 19.9, 1.5, 2.1, '#8b8f90', 0, .2)
    for x in (1.3, 4.8, 8, 10.4, 12.5, 15): w.box(x, x + .4, 5.8, 6.4, '#6d6963', 0, .06)
    Wall(1311, 2).panel(0, 42.8, 0, 6.9, RIB, 'siding')
    # ---- 3320 and 3319: warm cedar boards with black steel canopies, plain metal and white block behind
    CEDAR, STEEL = '#b07f58', '#26272a'; LOOK[3320] = dict(c='#7f7c7a', mt='stucco', tr=STEEL, mo=None); LOOK[3319] = dict(c='#b2b7b9', mt='siding', tr='#33584a')
    w = Wall(3320, 0, -.2).panel(-.2, 15.7, 0, 7.1, CEDAR, 'siding').box(1.35, 11.65, 3.02, 3.4, STEEL, 0, 1.5).win(3.4, 10.9, .55, 2.75, 8, 1, BLACK, '#30383b').door(7, 7.85, .55, 2.75, BLACK, 1).box(-.2, 15.7, 6.95, 7.12, STEEL, 0, .08); wins(w, 3.95, 5.1, ((3.4, 5.1, 2), (6.2, 7.9, 2), (9, 10.7, 2)), frame=BLACK, glass='#5a7079')
    for x in (2.6, 5.5, 8.45, 11.3): w.box(x, x + .18, 0, 4.7, STEEL, 0, .3)
    w.panel(11.8, 13.35, .5, 2.8, '#6e4527', 'planks', .04).door(12.5, 13.3, .5, 2.4, BLACK, 1).win(14.95, 15.65, 1.75, 2.85, 1, 1, BLACK, '#3f5a5f').rail(13.6, 15.7, .6, 1.55, STEEL, 1.1).box(13.6, 15.7, 0, .5, '#a09c92', 0, 1.2, 'concrete')
    w = Wall(3320, 2).eave(0, 15.7, .5, '#2f3335', .6, .2).door(6.45, 7.6, .2, 2.35, '#2b2826').box(5.25, 6.35, 1.35, 2.35, '#8b8f90', 0, .25).box(5.75, 6.3, 3.5, 3.95, BLACK, 0, .1).box(12.4, 13, 3.5, 3.95, BLACK, 0, .1); wins(w, 4, 5.5, ((3.5, 4.9, 1), (7.05, 8.75, 1), (10.4, 12.1, 1), (13.4, 15.2, 1)), frame=BLACK, glass='#3d5257')
    w = Wall(3319, 0, -3.5, 0, 1.07).panel(-3.5, 10.45, 0, 5.5, CEDAR, 'siding').box(-3.5, 10.45, 5.45, 6.9, CEDAR, -6, .03, 'siding').box(-3.5, 10.45, 6.82, 6.95, STEEL, -6, .1).box(-1.4, 10.2, 3.55, 3.9, STEEL, 0, 1.5).panel(2.1, 4.6, .5, 3, '#1d1e20', 'siding', .05).win(6, 7.4, .6, 2.95, 2, 1, BLACK, '#93a8a3').win(7.95, 9.1, .6, 2.95, 1, 1, BLACK, '#93a8a3').door(8.15, 9.05, .6, 2.55, BLACK, 1).box(7.6, 7.85, 1.8, 2.2, BLACK, 0, .12)
    for x in (.18, 5.15, 9.95): w.box(x, x + .18, 0, 5.1, STEEL, 0, .3)
    w.box(-3.5, 4.6, 0, .5, '#a09c92', 0, 1.3, 'concrete').rail(-3.5, 4.6, .5, 1.45, STEEL, 1.2).box(7.2, 9.6, 0, .28, '#a09c92', 0, 1.4, 'concrete').box(7.2, 9.6, .28, .58, '#a09c92', 0, .9, 'concrete')
    Wall(3319, 3).box(20, 27.8, 2.4, 3.2, '#a9adac', 0, .9).door(20.2, 23.8, 0, 2.4, '#26272a').box(12, 15.5, 3, 3.8, '#a7a9a8', 0, .4).box(26.2, 27, 0, 5.4, '#33584a', 0, .1).box(7.2, 7.8, 0, 5.4, '#33584a', 0, .1).box(0, 40, 5.3, 5.5, '#33584a', 0, .1)
    Wall(3319, 2).panel(0, 14.9, 0, 3.3, '#b6b4af', 'brick').box(0, 14.9, 3.15, 3.35, '#8f9290', 0, .2)
    # ---- 1429: the bowling alley: tan painted block with navy trim, a long low canopy over a strip of small windows
    TAN, NAVY = '#b8a37f', '#2b3350'; LOOK[1429] = dict(c=TAN, mt='concrete', tr=NAVY, rc='#75777a')
    w = Wall(1429, 1, 2.75, 0, 1.03).box(3.1, 21.9, 3.08, 3.38, NAVY, 0, 1.2).panel(4.8, 20.6, .7, 2.85, '#ad9875', 'siding', .04).box(4.5, 4.8, .8, 3.1, NAVY, 0, .3).box(13.35, 13.62, 0, 3.6, NAVY, 0, .5).box(8.35, 9.75, 2.4, 2.85, '#1d2430', 0, .08).door(8.45, 9.05, .8, 2.35, WHITE, 1).door(9.08, 9.7, .8, 2.35, WHITE, 1).door(18.95, 19.55, .75, 2.4, '#cfcbc0', 1)
    wins(w, 2.42, 2.84, ((6.2, 7.4), (7.5, 8.3), (10, 11.1), (11.2, 11.9), (13.7, 14.4), (14.5, 16), (17, 18.1), (18.2, 19.4), (19.8, 20.5, 2)), frame=NAVY, glass='#59604f').rail(18.7, 20.6, .4, 1.4, NAVY, .9)
    Wall(1429, 3).box(0, 5.8, 3, 3.18, NAVY, 0, .1)
    w = Wall(1429, 6, 0, 0, 1.03).box(0, 41.8, 2.96, 3.14, NAVY, 0, .1).box(26.6, 27.2, 2, 2.4, BLACK, 0, .2).box(8.5, 9.5, 1.3, 2.2, '#8b8f90', 0, .25)
    for x in (0, 4.8, 10, 14.7, 19.3, 23, 27.8, 32.5, 37): w.box(x, x + .35, 0, 2.98, '#ad9875', 0, .12, 'concrete')
    Wall(1429, 4).panel(0, 43, 0, 3, '#bfc3c4', 'concrete', .04).box(0, 43, 2.96, 3.14, NAVY, 0, .1)
    w = Wall(1429, 5)
    for x in (0, 5.8, 13.4, 20.6, 28): w.box(x, x + .4, 0, 1.85, '#ad9875', 0, .14, 'concrete')
    for x in range(1, 30, 3): w.box(x, x + .06, 1.85, 3.3, '#8e9294', -.1, -.04)
    w.box(0, 29.9, 3.25, 3.3, '#8e9294', -.1, -.05).box(0, 29.9, 2.5, 2.54, '#8e9294', -.1, -.05)


def banks(Wall):
    """The fire station on Fifth Street, two banks and two fuel stations."""
    # ---- 1690, 101690: the fire station: grey block on a brown base, grey-blue boards above, six red doors between piers; a low wing with a ribbed dark red band and white walls
    BLOCK, BASE, BOARD, BAND, RED, WALL = '#878480', '#7d695f', '#8497a0', '#7c3432', '#bf2f28', '#cdd0d6'; LOOK[1690] = dict(c=BLOCK, mt='concrete', s='industrial', tr=BAND, rc='#a9aaa7', e=7.3, tp=7.3, flat=1); LOOK[101690] = dict(c=WALL, mt='stucco', s='industrial', tr=BAND, rc='#a9aaa7', e=4.1, tp=4.1, flat=1); SIGNS[101690, 1] = ['Fire Station']
    def bay(w, a, b, lo=.25, hi=4.25, m=1.45, n=2.6): return w.panel(a, b, lo, hi, RED, 'siding', .04).win(a + .06, b - .06, m, n, 3, 2, WHITE, '#343b3f', .07)
    w = Wall(1690, 0, .2).panel(0, 31.1, 0, 2.6, BASE, 'concrete').panel(0, 52.5, 4.72, 8.1, BOARD, 'siding', .04).eave(0, 52.5, .2, BAND, .1).box(.2, 31, 4.62, 4.72, '#6f6b66', 0, .08)
    for a, b in ((2.6, 5.65), (7.4, 10.55), (12.05, 15.4), (16.65, 19.95), (21.25, 24.5), (25.95, 28.95)): bay(w, a, b)
    for a, b in ((.7, 1.85), (5.65, 6.75), (10.6, 11.7), (15.45, 16.5), (20.2, 21.2), (24.9, 25.85)): w.box(a, b, 0, 2.7, BASE, 0, .5, 'concrete').box(a + .22, b - .22, 2.7, 2.98, '#6e6a58', 0, .4, 'concrete').box(a + .42, b - .42, 2.98, 3.25, '#6e6a58', 0, .25, 'concrete')
    for a in (3.2, 8.15, 13, 17.75, 22.5, 27.1): w.win(a, a + 1.02, 5.25, 6.25, 2, 2, DARK, '#7c8f98')
    lamps(w, (1.05, 6.1, 11, 15.85, 20.55, 25.25), 4.86, DARK, .3, .16).door(29.85, 30.7, .5, 2.5, RED).box(29.95, 30.1, 1.4, 2.2, '#343b3f', 0, .09)
    for x in (8.65, 16.35, 23.9, 31.25, 33.1, 39.6, 46.1): w.box(x, x + .1, 4.72, 7.95, '#74878f', 0, .07)
    for a in (4.2, 6.1, 11.8, 13.65, 17.4): w.win(31.1 + a, 31.1 + a + 1.28, 5.05, 5.75, 2, 1, DARK, '#8fa3a8')
    Wall(1690, 1).panel(0, 18.9, 0, 8.1, BOARD, 'siding', .04).eave(0, 18.9, .2, BAND, .1).win(12.4, 13.4, 4.9, 5.4, 2, 1, DARK, '#8fa3a8')
    w = Wall(1690, 2, 7.7).panel(7.7, 14, 4.8, 8.1, BOARD, 'siding', .04).box(7.7, 14, 3.35, 4.85, BAND, 0, .28, 'siding').panel(7.7, 14, 0, 3.35, WALL, o=.04).eave(7.7, 14, .2, BAND, .1).win(9.75, 10.75, 4.95, 6.5, 2, 1, DARK, '#a9b7bb').win(8, 9.05, .75, 2.25, 2, 1, BLACK, '#4a4f54').win(10.4, 11.3, .9, 2.25, 1, 1, BLACK, '#4a4f54').win(11.5, 12.6, .9, 2.25, 2, 1, BLACK, '#4a4f54').box(6, 8, 0, .01, BASE)
    for a, b in ((9.35, 10.1), (12.95, 13.6)): w.box(a, b, 0, 3.35, BASE, 0, .22, 'concrete')
    TEAL = '#4d8286'; w = Wall(1690, 3).panel(0, 5.2, 4.85, 7.7, TEAL, 'siding', .04).box(-.1, 5.25, 7.3, 7.55, '#c9cdce', 0, 1.3).panel(0, 2.55, 0, 3.7, WALL, o=.04).panel(2.55, 5.2, 0, 3.7, '#5b3b38', o=.03).box(0, 5.2, 3.7, 4.85, BAND, 0, 1.2, 'siding').rail(0, 5.2, 4.85, 5.7, BLACK, 1.15).win(1.2, 2.25, 1.6, 2.5, 2, 1, BLACK, '#4a4f54').win(.8, 2.35, 5, 6.35, 2, 1, BLACK, '#8fa3a8').win(2.8, 4.4, 5, 6.05, 2, 1, WHITE, '#8fa3a8').win(4.65, 5.15, 5.2, 5.9, 1, 1, WHITE, '#8fa3a8')
    w = Wall(1690, 4).panel(0, 5.55, 4.6, 7.7, TEAL, 'siding', .04).box(-.1, 5.6, 6.25, 6.5, '#c9cdce', 0, 1.3).box(0, 5.55, 3.55, 4.6, BAND, 0, 1.2, 'siding').rail(0, 5.55, 4.6, 5.45, BLACK, 1.15).box(0, 2.8, 0, 3.55, BAND, 0, 1.2, 'siding').panel(2.8, 5.55, 0, 3.55, '#b9bcc2', o=.04).door(3.4, 4.1, .5, 2.4, DARK, 1).win(4.5, 5.4, 1.3, 2.3, 2, 1, DARK).panel(5.55, 7.3, 0, 2.6, BASE, 'concrete').door(6.35, 7.1, .1, 2.15, '#a9b3bd')
    for a, b in ((.1, .65), (.9, 2.45), (2.8, 3.55), (3.75, 4.7)): w.win(a, b, 4.85, 5.55, 2, 1, WHITE, '#8fa3a8')
    w = bay(Wall(1690, 8).panel(-1.3, 6.3, 0, 2.6, BASE, 'concrete'), .3, 3.95, .2, 4.2, 1.4, 2.55).door(4.15, 5.1, .05, 2.2, '#b3bbc4').box(-1.3, 5.3, 5.2, 8.1, BAND, 0, .5, 'siding'); lamps(w, (1.6,), 6.4, WHITE, .2, .3)
    PIPE = '#74868e'; Wall(1690, 9).panel(0, 12.3, 0, 2.3, BASE, 'concrete').box(5.25, 5.5, .1, 6.1, PIPE, 0, .22).box(5.05, 5.7, 6.1, 6.5, PIPE, 0, .3).eave(0, 12.3, .2, BAND, .1)
    Wall(1690, 10).panel(0, 17.8, 0, 2.3, BASE, 'concrete').box(5.5, 5.78, 0, 7.2, PIPE, 0, .22).box(5.3, 6, 7.2, 7.7, PIPE, 0, .3).box(9.7, 9.85, 2.3, 8, PIPE, 0, .12).box(2.65, 2.72, 2.6, 8.1, '#c9c9c4', 0, .08).box(2.8, 2.87, 2.6, 8.1, '#c9c9c4', 0, .08).door(4.1, 5.05, .05, 1.95, '#a9b3bd').panel(6.5, 7.8, .4, 1.7, '#7a4a42', 'siding', .05).box(2, 2.5, 1.2, 2, '#a9b3b6', 0, .2).box(2.65, 3.2, 1.1, 2.1, '#a9b3b6', 0, .2).box(-.55, 1.65, .05, 2.75, '#8fa0a4', 0, .9).eave(0, 17.8, .2, BAND, .1)
    Wall(1690, 11).panel(0, 18.1, 0, 2.15, '#7a625a', 'concrete').panel(0, 18.1, 2.15, 8.1, BOARD, 'siding', .04).eave(0, 18.1, .2, BAND, .1).box(3.6, 4.1, 6, 6.4, WHITE, 0, .3).door(6.4, 7.2, .1, 1.95, '#c9ced2')
    Wall(101690, 0).panel(0, 3.6, 0, 2.6, BASE, 'concrete').panel(0, 3.6, 2.6, 4.7, BLOCK, 'concrete').eave(0, 3.6, .2, BAND, .1)
    w = Wall(101690, 1).panel(0, 3, 0, 3.6, BAND, 'siding', .06).box(-.05, 29, 3.55, 4.9, BAND, 0, .3, 'siding').win(3.45, 10.3, .15, 3.05, 5, 2, BLACK, '#42514a').win(13.65, 16.8, .15, 3.1, 3, 2, BLACK, '#333a3a').win(16.9, 20, .15, 3.1, 4, 2, BLACK, '#333a3a').door(17.05, 18.4, .2, 2.4, '#33302f', 1).door(18.45, 19.8, .2, 2.4, '#33302f', 1).sign(15.6, 16.75, 1.95, 2.3, .1).panel(23.6, 28.55, .2, 3.25, WHITE, o=.04).win(23.7, 28.45, .25, 3.2, 5, 5, WHITE, '#4a575c', .06)
    for a, b in ((12.8, 13.5), (20.6, 21.3), (28.4, 28.9)): w.box(a, b, 0, 3.6, BASE, 0, .22, 'concrete')
    for x in (1.2, 11.35, 22.5): w.box(x, x + .5, 4, 4.35, '#a7aeb2', .3, .55)
    w.box(1.55, 1.75, 0, 4, '#5e2a29', 0, .4)
    w = Wall(101690, 2).box(-.05, 22.75, 3.45, 4.9, BAND, 0, .3, 'siding').panel(1.3, 5.1, .15, 2.95, BLACK, o=.04).win(1.4, 5, .2, 2.9, 4, 5, BLACK, '#5e6f72', .06).win(6.4, 7.7, .25, 2.35, 1, 1, BLACK, '#30363a').win(7.95, 9.2, .25, 2.35, 1, 1, BLACK, '#30363a').door(9.6, 10.5, .2, 2.35, WHITE, 1).win(12.5, 13.3, 1, 2.4, 1, 1, BLACK, '#4a4f54').win(13.4, 14.4, 1, 2.4, 1, 1, BLACK, '#4a4f54').door(15.4, 16.35, .3, 2.35, WHITE).box(21.05, 21.35, 1.3, 1.9, '#a12a24', 0, .12)
    for a in (17.7, 18.85, 19.9): w.win(a, a + .98, 1, 2.45, 2, 1, BLACK, '#7f8b88')
    for x in (6.1, 16.5): w.box(x, x + .22, .1, 4, '#a3adb3', 0, .2).box(x - .1, x + .3, 4, 4.35, '#a7aeb2', .3, .5)
    for a, b in ((.3, 1), (21.6, 22.4)): w.box(a, b, 0, 3.45, BASE, 0, .22, 'concrete')
    w = Wall(101690, 3).box(-.05, 7.75, 3.35, 4.85, BAND, 0, .3, 'siding').win(0, .8, .7, 2.2, 1, 1, BLACK, '#4a4f54').win(.95, 2, .7, 2.2, 1, 1, BLACK, '#4a4f54').door(3.3, 4.3, .1, 2.35, BLACK, 1).win(6.75, 7.7, .75, 2.25, 1, 1, BLACK, '#4a4f54').box(6.15, 6.4, 0, 4, '#a3adb3', 0, .22)
    for a, b in ((2.1, 2.8), (5.7, 6.1)): w.box(a, b, 0, 3.35, BASE, 0, .22, 'concrete')
    # ---- 3678, 103678, 203678 and its canopy 303678: a bank of dark stone and pale ribbed metal under three flat roofs with deep dark eaves
    STONE, RIB, EDGE, FRAME = '#474d52', '#b7bdc1', '#2f3337', '#b9bec0'
    for i, e in ((3678, 4.9), (103678, 3.95), (203678, 3.65)): LOOK[i] = dict(c=STONE, mt='stone', tr=EDGE, rc='#aeb1b0', e=e, tp=e, flat=1)
    SIGNS[103678, 1] = ['Tidewater Credit Union']
    roofs = lambda w, a, b, out, side: w.eave(a, b, .36, EDGE, out, side)
    w = roofs(Wall(103678, 0), 0, 11.2, 1, 1).panel(0, 11.2, 0, 2.05, RIB, 'siding', .04).panel(.2, 11, 2.05, 3.85, FRAME, o=.03).box(-.4, 10.4, 0, .9, '#a5a49c', .9, 1.15, 'concrete').box(-.4, 10.4, 0, .8, '#4d4336', .1, .9).rail(-1, 5.4, .2, 1.1, BLACK, 1.6); wins(w, 2.1, 3.78, ((.9, 3.35, 2), (3.5, 5.95, 2), (6.1, 8.6, 2), (8.75, 10.9, 2)), frame=FRAME, glass='#59645f')
    w.hedge(1, 5.6, .9, 1.75, '#6b4a3e', .2, .85).hedge(5.8, 9.9, .9, 2.35, '#3f4a30', .2, .9)
    w = roofs(Wall(103678, 1), 0, 9.8, 1, 1).panel(.6, 6.6, .1, 1.62, RIB, 'siding', .04).panel(.6, 6.6, 1.62, 3.45, FRAME, o=.03).win(1.5, 4, 1.68, 3.3, 3, 1, FRAME, '#6f7d78').win(4.15, 6.5, 1.68, 3.3, 2, 1, FRAME, '#6f7d78').sign(6.9, 9, 2.4, 3.05, .1).box(1.7, 2.35, 2, 3, '#3f8f82', .05, .07).box(3.1, 3.7, 2, 3, '#7aa14a', .05, .07).box(5.3, 6.1, 1.9, 3, '#3f8a4e', .05, .07)
    w = roofs(Wall(103678, 3, 23.4), 23.4, 33.2, 1, 1).panel(23.9, 33.2, .5, 1.7, RIB, 'siding', .04).panel(23.9, 33.2, 1.7, 3.6, FRAME, o=.03); wins(w, 1.75, 3.5, ((24.5, 26.9, 2), (27.1, 29.6, 2), (29.8, 32.4, 2)), frame=FRAME, glass='#6f7d78').box(25, 25.6, 2, 3.1, '#3f8a4e', .05, .07)
    w = roofs(Wall(3678, 0), 0, 12.4, 1.2, 1.2).panel(0, 12.4, 0, 6, RIB, 'siding', .04)
    w = roofs(Wall(3678, 1), 0, 16.7, 1.3, 1.2).win(0, 1.9, .9, 3.05, 3, 1, FRAME, '#59645f').door(.95, 1.8, .9, 2.95, FRAME, 1).panel(1.95, 9.85, .7, 4.1, RIB, 'siding', .05).win(2, 9.8, 4.1, 4.65, 3, 1, FRAME, '#59645f').panel(9.85, 16.7, 0, 4.65, STONE, 'stone').win(10.5, 12.4, 1.2, 2.3, 2, 1, FRAME, '#59645f', .07).box(10.4, 12.5, 1, 1.2, '#a5a49c', 0, .5)
    w = roofs(Wall(3678, 3, 6.7), 6.7, 23.4, 1.2, 1.2).box(6.95, 8.7, .75, 2.55, RIB, 0, .12, 'siding').box(7.3, 8.3, .8, 2.45, '#3a4046', .1, .3).box(7.45, 8.15, 1.5, 2, '#a9b6bd', .3, .33).box(9.3, 9.8, 1.4, 2.05, '#8b9094', 0, .15).panel(11.2, 17.1, .7, 4.75, FRAME, o=.04)
    for a in (11.35, 12.8, 14.25, 15.7): w.win(a, a + 1.35, .85, 2.9, 1, 1, FRAME, '#6a7a78', .06).win(a, a + 1.35, 2.95, 4.65, 1, 1, FRAME, '#6a7a78', .06)
    for a, c in ((11.7, '#3f9fb0'), (13.1, '#6f9f42'), (14.6, '#4aa0b4'), (16, '#5a9a62')): w.box(a, a + .75, 1.8, 2.8, c, .09, .11)
    w.win(17.2, 20.3, .85, 3.3, 4, 1, FRAME, '#59645f').door(18.1, 19.4, .85, 3, FRAME, 1)
    w = roofs(Wall(203678, 1), 0, 6.8, .35, .3).panel(3.05, 5.95, .1, 2.95, RIB, 'siding', .05).door(3.1, 4, .15, 2, '#7d868b').box(3.3, 3.45, 1, 1.7, '#343b3f', 0, .09); wins(w, 2.1, 2.5, ((3.15, 3.95), (4.15, 5.8)), frame=WHITE)
    w = roofs(Wall(203678, 2), 0, 10.9, .35, .3).panel(0, 1.95, .1, 3.2, RIB, 'siding', .05).win(.2, 1.85, 2.3, 2.7, 1, 1, WHITE).box(4.3, 4.65, 1.6, 2.15, '#a9b3b6', 0, .2).box(8.9, 9.3, 2.5, 2.9, '#8b9094', 0, .15).box(1.4, 3.7, 0, .7, '#8a5a3c', .3, 1.3, 'siding').box(1.5, 3.6, .7, .72, '#4a3a2e', .4, 1.2).hedge(7.8, 10.2, 0, .8, '#4a5a33', .3, 1.4)
    roofs(Wall(203678, 3), 0, 6.7, .35, .3)
    # ---- 1258, 101258, 201258: the bank of beige pebbled concrete: a low west end under a dark seam roof, an upper floor set back behind white louvres, a cut-off corner with the entrance, a drive-through under the south side
    BEIGE, ROOF, GLAZE, POST = '#aa9f8d', '#565c60', '#3c4545', '#3b3a38'; LOOK[1258] = dict(c=BEIGE, mt='stucco', tr='#6b665c', rc='#8f9592', e=6.4, tp=6.4, flat=1); LOOK[101258] = dict(c=BEIGE, mt='stucco', tr='#6b665c', rc=ROOF, sm=1, e=3.95); LOOK[303678] = dict(tr='#4c5154', rest=1); LOOK[301258] = dict(c=BEIGE, mt='stucco', tr='#6b665c', rc='#8f9592', e=6.9, tp=6.9, flat=1); LOOK[201258] = dict(c=BEIGE, mt='stucco', tr='#6b665c', rc=ROOF, sm=1, e=4.65); SIGNS[201258, 2] = ['Low Tide Savings Bank']
    w = Wall(101258, 0).box(-.3, 19.8, 2.7, 3.95, BEIGE, 0, .5, 'stucco').panel(0, 19.5, 0, 2.7, POST, o=.03).panel(.2, 7.5, 0, 1.2, BEIGE); wins(w, 1.25, 2.6, ((.2, 2, 2), (2.2, 5.6, 3), (6, 7.4, 2)), frame=WHITE, glass=GLAZE).win(8.4, 9.4, .5, 2.6, 1, 1, WHITE, GLAZE).win(9.6, 14.4, .8, 2.6, 4, 1, WHITE, GLAZE)
    for x in (7.7, 11.2, 15.3, 18.6): w.box(x, x + .35, 0, 2.7, POST, .15, .45)
    w = Wall(101258, 1).box(-.3, 17.2, 2.7, 3.95, BEIGE, 0, .5, 'stucco').panel(0, 16.6, .9, 2.7, POST, o=.03).win(5.9, 16.4, 1.1, 2.6, 9, 1, WHITE, GLAZE).hedge(7.6, 9.8, .5, 2.6, '#4a5a33', .3, 1.7).hedge(13.3, 16.2, .2, 2.1, '#46552f', .3, 1.8)
    w = Wall(1258, 3, 17.1).box(16.7, 39, 2.75, 4.35, BEIGE, 0, 1.2, 'stucco').box(16.7, 39, 4.35, 4.45, '#5a564e', 0, 1.25).box(16.7, 17.4, -.4, 2.8, BEIGE, 0, 1.2, 'stucco').panel(17.4, 38.8, 0, 2.75, POST, o=.03).box(17.4, 38.8, .3, .75, '#b3a48a', 0, .3).win(17.4, 28.6, .8, 2.7, 6, 1, '#8b9094', GLAZE).win(28.9, 38.6, .8, 2.7, 5, 1, '#8b9094', GLAZE).panel(20.2, 34.8, 4.45, 5.85, POST, o=.04)
    for a, b in ((20.7, 23.9), (24.3, 27.6), (28, 31.3), (31.7, 34.8)):
        w.win(a, b, 4.5, 5.75, 2, 1, POST, '#59645f', .05)
        for h in (4.65, 5.05, 5.45): w.box(a, b, h, h + .1, WHITE, .1, .16)
    for x in (28.7, 34.4): w.box(x, x + .35, 0, 2.75, POST, .8, 1.15)
    GL = '#26384a'; w = Wall(201258, 2)
    for e, L in ((1, 2.4), (2, 3.5), (3, 3.05), (4, 3.3), (0, 2.1)):
        w = Wall(201258, e).box(-.2, L + .2, 3.1, 4.65, BEIGE, 0, .7, 'stucco').panel(0, L, 0, 3.1, POST, o=.03).box(0, .22, 0, 3.1, POST, 0, .5)
        if e == 2: w.door(.55, 1.5, .15, 2.45, WHITE, 1).door(1.55, 2.5, .15, 2.45, WHITE, 1).win(.5, 2.6, 2.5, 3.05, 2, 1, WHITE, GL).sign(.5, 3.2, 3.5, 4.3, .75)
        elif e in (1, 3): w.win(.25, L - .1, .15, 3.05, 2, 3, WHITE, GL)
        elif e == 4: w.panel(.3, 1.9, .1, 1.3, '#8a5a34', 'siding', .06).box(.3, 1.6, 2.2, 2.6, BLACK, 0, .2)
    for e, a in ((6, .6), (7, 0), (8, 1.9)): Wall(1258, e).win(a, a + 1.35, 4.1, 6, 2, 1, WHITE, '#7d8c8c')
    Wall(1258, 8).win(-.6, 1, 4.1, 6.1, 2, 1, WHITE, '#7d8c8c').win(1.9, 3.35, 3.95, 5.7, 2, 1, WHITE, '#7d8c8c').panel(.4, 1, .7, 1.8, '#9a8d76', o=.05)
    w = Wall(1258, 10).parking(0, 9.4, 5.45, 6, '#a99b82').panel(9.4, 17.8, 0, 5.45, BEIGE, o=.04).panel(9.6, 13.4, 0, 3.7, '#84583a', 'siding', .06).box(11.7, 13, .4, 2.3, '#8d9498', 0, .3).box(11.9, 12.8, 1, 1.7, '#2f5f96', .3, .33).panel(13.6, 17.6, 0, 5.3, '#6d6455', o=.05).win(18.5, 34.6, 4.3, 5.95, 7, 1, WHITE, '#8a9a9c').win(39.2, 45, 4.65, 5.85, 5, 1, WHITE, '#7d8c8c').box(18, 34.8, 3.95, 4.1, '#a5977e', 0, .1)
    for x in (4.3, 8.9): w.box(x, x + .45, 0, 5.45, POST, 0, .45)
    w.skirt(27.5, 34.8, 1.75, 3.9, '#aebfc4', 1.7, 27.5, 34.8).box(27.5, 34.8, 1.6, 1.78, WHITE, 1.6, 1.75).panel(27.5, 34.8, 0, 1.7, BEIGE, o=.04)
    for a in range(9): w.bar(27.6 + a * .88, 27.65 + a * .88, 1.78, 3.9, WHITE, .06, 1.7)
    w.box(18.2, 27.4, 0, 2.7, '#2f4a40', 1.5, 1.56, 'siding').box(27.2, 29, 0, 2.7, '#2f4a40', 1.5, 1.56, 'siding'); Wall(101258, 5).win(.4, 5.4, .9, 2.4, 4, 1, WHITE, GLAZE)
    # ---- 1333: a fuel station's shop: cream painted block over a grey-blue base, a brown brick base to the street
    CREAM, BASE = '#c6beb2', '#8f9aa0'; LOOK[1333] = dict(c=CREAM, mt='concrete', tr='#b5aea3', rc='#a09f9b', e=4.05, tp=4.05, flat=1); SIGNS[1333, 7] = ['Two Stripes Gas']
    for e, L in ((0, 9), (1, 3.7), (2, 6.3), (3, 13.9), (4, 12.4), (5, 4.2), (6, 9)): Wall(1333, e).panel(0, L, 0, 1.65, BASE, 'concrete')
    w = Wall(1333, 0); w.panel(0, 9, 0, 1.6, BASE, 'concrete')
    for x in (6.9, 7.15, 7.4, 7.65): w.box(x, x + .06, .5, 6.4, '#c9c6bd', .1, .16)
    w = Wall(1333, 2).panel(0, 6.3, 0, 1.75, BASE, 'concrete').box(.6, 4, .75, 3.35, '#8fa0a4', 0, .08, 'siding').box(.6, 4, .75, 1.25, '#7a4a38', .08, .1).box(5.8, 6.05, 0, 4.7, '#4a3a2e', .3, .55)
    w = Wall(1333, 4).panel(0, 12.4, 0, 1.75, BASE, 'concrete').win(10.2, 11.5, 2.65, 3.6, 1, 1, WHITE, '#343b3f').panel(5.6, 6.8, 2.6, 3.6, '#b5ada1', o=.05)
    Wall(1333, 5).panel(0, 4.2, 0, 1.9, BASE, 'concrete').door(2.55, 3.4, .9, 2.9, '#8b9aa3'); Wall(1333, 6).panel(0, 9, 0, 1.6, BASE, 'concrete').box(5.15, 6.4, .6, 2.55, '#35588a', 0, .7).panel(6.6, 8.2, .6, 2.6, '#4a5358', o=.05).win(6.7, 8.1, .9, 2.8, 2, 1, FRAME, '#59645f').box(3.55, 3.65, .6, 3.9, '#a9a59b', 0, .1)
    w = Wall(1333, 7).panel(0, 18, 0, 1.25, '#6f4a42', 'brick').door(7.3, 8.1, .35, 2.15, FRAME, 1).door(8.15, 8.95, .35, 2.15, FRAME, 1).win(9.05, 9.65, 1.35, 2.2, 1, 1, FRAME).win(10.9, 13.3, 1.4, 2.25, 2, 1, FRAME).win(3, 4.3, 1.4, 2.4, 1, 1, FRAME).win(.6, 2.2, 1.4, 2.4, 1, 1, FRAME).sign(8.6, 11.4, 3.05, 3.7, .1).box(10.1, 10.4, 1.7, 1.95, '#b03a34', 0, .05)
    # ---- 19: a corner shop in warm tan boards with a deep blue band round its flat roof
    TAN, NAVY, SKY = '#c4b189', '#2f466f', '#45a9cc'; LOOK[19] = dict(c=TAN, mt='stucco', tr='#bfae8a', rc='#c5c4bf', e=3.95, tp=3.95, flat=1); SIGNS[19, 0] = ["Sou'wester Mini Mart"]; SIGNS[19, 3] = ['Almost Empty Gas']; SIGNS[19, 4] = ['Sea Otter Chicken']
    w = Wall(19, 0).box(-.4, 13.3, 3.38, 4.4, NAVY, 0, 1.1).box(-.4, 13.3, 3.2, 3.38, SKY, 0, 1.12).box(-.4, 13.3, 4.4, 4.62, '#d6cbb0', 0, 1.1).win(3.1, 4.95, .3, 3.15, 2, 1, BLACK, '#30383b').door(4, 4.85, .35, 2.4, BLACK, 1).panel(8.7, 9.25, 1.75, 2.4, '#c2564a', o=.05).panel(11.2, 12.8, 1, 2.4, '#2f5560', o=.05).box(11.7, 12, 1.3, 2.1, '#5aa04a', .05, .07).box(12.2, 12.5, 1.2, 1.8, '#3f7fb5', .05, .07).sign(5.4, 8.6, 3.55, 4.25, 1.13)
    for x in range(6, 14, 2): w.box(x, x + .05, .1, 3.2, '#ab9973', 0, .05)
    w = Wall(19, 1, 3.2, 0, 1.6).box(4.3, 5.1, 1.2, 4.7, '#b7ab90', 0, .1).box(7.1, 8.1, .9, 2.6, '#cdbf9c', 0, .5).box(3.2, 14.2, 2.85, 2.95, '#cdbf9c', 0, .06)
    w = Wall(19, 3, 2.1).box(1.7, 17, 3.38, 4.4, NAVY, 0, 1.1).box(1.7, 17, 3.2, 3.38, SKY, 0, 1.12).box(1.7, 17, 4.4, 4.62, '#d6cbb0', 0, 1.1).box(2.9, 4.6, 1.1, 2.5, '#e4e2db', 0, .1).box(3, 4.5, 1.65, 2.35, '#6b2f33', .1, .11).panel(2.1, 11.6, .2, 1.45, '#b39a6c', 'stucco', .035).panel(10, 10.7, 1.4, 2.5, '#5a86b0', o=.05).win(11.7, 16.9, .3, 3.2, 4, 1, BLACK, '#30383b').box(13.1, 13.9, 1.7, 2.4, '#b8322e', .06, .09).sign(6.4, 9.6, 3.55, 4.25, 1.13)
    w = Wall(19, 4).box(-1, 6.2, 3.38, 4.4, NAVY, 0, 1.1).box(-1, 6.2, 3.2, 3.38, SKY, 0, 1.12).box(-1, 6.2, 4.4, 4.62, '#d6cbb0', 0, 1.1).win(0, 1.6, .3, 3.2, 1, 1, BLACK, '#30383b').door(1.7, 2.65, .2, 2.5, BLACK, 1).door(2.7, 3.65, .2, 2.5, BLACK, 1).win(1.65, 3.7, 2.55, 3.2, 1, 1, BLACK, '#30383b').win(3.75, 5.2, .3, 3.2, 1, 1, BLACK, '#30383b').sign(1, 4.2, 3.5, 4.35, 1.13)
    # ---- 1703: a small sage bungalow used as a clinic, a gabled porch on white posts, a ramp behind
    SAGE = '#808c7a'; LOOK[1703] = dict(c=SAGE, mt='siding', tr=WHITE, rc='#5b6062', e=3.4, ridge=5.7, hip=0, rest=1, s='house')
    w = Wall(1703, 1).win(1.05, 2.5, 1, 2.5, 3, 1, WHITE).panel(0, 3.5, 0, .75, '#6e7a68', 'siding').rail(0, 3.5, .75, 1.5, WHITE, .5)
    for x in (0, 1.6, 3.1): w.box(x, x + .3, .3, 1.2, WHITE, .4, .75).box(x + .05, x + .25, 1.2, 2.7, WHITE, .47, .67)
    w = Wall(1703, 5).win(.6, 2.2, 1, 2.5, 3, 1, WHITE).panel(0, 3.7, 0, .75, '#6e7a68', 'siding').rail(0, 3.7, .75, 1.5, WHITE, .5)
    for x in (0, 1.6, 3.3): w.box(x, x + .3, .3, 1.2, WHITE, .4, .75).box(x + .05, x + .25, 1.2, 2.7, WHITE, .47, .67)
    Wall(1703, 13).door(.4, 1.35, .85, 2.8, WHITE).win(4.1, 4.7, 1.8, 2.7, 1, 1, WHITE).box(-1.3, .2, 2.95, 3.1, WHITE, 0, .12).box(0, 5.6, 2.95, 3.1, WHITE, 0, .12).rail(1.5, 5.6, .7, 1.7, '#5a6455', 1.3).box(1.5, 5.6, 0, .7, '#6e7a68', 0, 1.3, 'siding')

def school(Wall):
    """Eighth Street west of the bank: a yarn shop, a row of shops, a garage with a flat above it, two houses turned offices, a preschool and a parish school."""
    # ---- 1524, 101524, 201524: a two-storey shop of white boards with grey-blue window frames, a low block behind it and a boarded shed
    WALL, FR = '#c5c6c4', '#93adba'; LOOK[1524] = dict(c=WALL, mt='siding', tr='#77787a', rc='#8c8d89', e=6.6, tp=6.6, flat=1); LOOK[101524] = dict(c='#b9bab8', mt='stucco', tr='#8c8a85', rc='#8c8d89', e=3.1, tp=3.1, flat=1); LOOK[201524] = dict(c='#c3cccf', mt='siding', tr=WHITE, rc='#4b4f53', e=2.75); SIGNS[1524, 3] = ['Starfish Crafts']
    w = Wall(1524, 3, .55, 0, 1.17).sign(3.15, 6.4, 3.32, 3.9, .1).box(3.05, 6.5, 3.26, 3.96, BLACK, 0, .08).box(1.4, 8.1, 3.9, 3.95, '#5a4a40', 0, .06).door(4.35, 5.05, .55, 2.4, '#d5d6d4', 1).box(4.2, 5.2, .5, 2.55, FR, 0, .04).skirt(3.8, 5.5, 2.7, 3.12, '#6d5b40', .9, 3.8, 5.5).box(.6, 8.9, 0, .32, '#8d8b83', 0, 1.4, 'concrete').box(.6, 8.9, 6.95, 7.2, WHITE, 0, .45)
    for a, b in ((1.05, 3.75), (5.65, 8.3)): w.win(a, b, .95, 2.4, 3, 1, FR, '#3f4a4d').win(a, b, 2.42, 3.05, 4, 1, FR, '#4d5a5e')
    wins(w, 4.42, 6.05, ((1.65, 2.35), (2.4, 3.1), (3.15, 3.9), (5.55, 6.25), (6.3, 7), (7.05, 7.8)), frame=FR, glass='#8b979b')
    for x in (.95, 2.9, 4.6, 6.4, 8.3): w.box(x, x + .14, 6.4, 6.95, '#a9acab', 0, .4)
    w = Wall(1524, 0, 3.6, 0, 1.12).box(3.95, 7.9, 3.42, 4.08, WHITE, .08, .1).box(3.85, 8, 3.36, 4.14, BLACK, 0, .08).win(10.45, 12.75, 2.2, 3.1, 2, 1, FR, '#4a5357').win(14.65, 15.4, 2.2, 3.05, 1, 1, FR, '#4a5357').door(15.5, 16.4, .1, 2.45, '#5b6a70', 1).skirt(15.1, 16.9, 2.65, 3.35, '#6a3f38', .9, 15.1, 16.9).box(10.05, 10.2, 0, 4.1, '#3f4143', 0, .12).box(3.6, 17, 6.95, 7.2, WHITE, 0, .4); wins(w, 4.7, 6.05, ((5.4, 6.4), (6.5, 7.5), (12.2, 13), (13.1, 13.9), (14.9, 15.7), (15.8, 16.6)), frame=FR, glass='#5f6b70')
    w = Wall(1524, 2, -2.2, 0, .9); wins(w, 4.5, 5.6, ((-.75, .85, 2), (2.4, 3), (4.1, 5.8, 2), (6.4, 8, 2), (9.1, 10.8, 2), (12.9, 14.3, 3)), frame=WHITE, glass='#5f6b70').win(12.6, 14, 1, 2.95, 2, 1, FR, '#4d5a5e').win(-1.4, -.3, 1.1, 2.3, 1, 1, WHITE).panel(-.2, 1.3, 0, 2.5, '#9fa3a3', o=.05)
    Wall(101524, 0, 2.5, 0, .9).win(3.3, 4.55, 2, 2.9, 2, 1, FR, '#4a5357').box(5.1, 6.7, .05, 2.68, '#8d8f8e', 0, .05).door(5.25, 6.55, .1, 2.6, '#bb9159').rail(3.9, 8, .1, 1, '#8b8f90', 1.1)
    Wall(201524, 3).panel(9.2, 12.4, 0, 2.1, '#a2a4a2', 'siding', .05)
    # ---- 3367, 103367: four shops behind one front of mauve-brown boards between white piers, a workshop behind
    MAUVE, PIER = '#93847c', '#d9d8d3'; LOOK[3367] = dict(c=MAUVE, mt='planks', tr=PIER, rc='#8f908c', e=4.75, tp=4.75, flat=1); LOOK[103367] = dict(c=MAUVE, mt='planks', tr='#4b4644', rc='#5b6066', e=5.2); SIGNS[3367, 0] = ['Buoy Smoke Shop', 'Elk Salon', 'Cedar Nails', 'Drizzle Beauty Studio']
    w = Wall(3367, 0, -1.75, 0, .91).box(-1.75, 32, 5.3, 5.52, PIER, 0, .25).box(-1.75, 32, 2.62, 2.75, PIER, 0, .1); GL = '#2b3634'
    for x in (-1.75, 3.5, 8.65, 11.4, 16.5, 21.5, 26.5, 31.4): w.box(x, x + .5, 0, 5.32, PIER, 0, .2).box(x - .07, x + .57, 0, .35, PIER, 0, .28)
    for a, b in ((-1.2, 3.45), (4.05, 8.6), (11.95, 16.45), (17.05, 21.45)): w.win(a, b, .35, 2.62, 3, 1, PIER, GL)
    for a, b in ((-1.1, 3.3), (4.1, 8.5)): w.box(a, b, .4, 1.35, '#3a8a4c', .05, .07)
    for a, b in ((12, 16.3), (17.1, 21.3)): w.box(a, b, .4, 1.15, '#4a8a78', .05, .07)
    w.sign(4.85, 7.9, 3.5, 4.85, .14).panel(9.2, 11.4, .2, 2.9, '#23211f', o=.04).door(9.9, 10.75, .25, 2.4, '#1f1d1c', 1).arch(9.2, 11.4, 2.95, 4.1, '#2b5a3e', '#2b5a3e', 1.05, .5).sign(12.8, 15.6, 3.3, 4.1, .1).sign(23.1, 26, 3.75, 4.45, .14).sign(28.6, 30.7, 3.8, 4.5, .14)
    for a, b in ((22, 26.5), (27, 31.4)): w.panel(a, b, 0, 2.65, '#c9c6c0', o=.035).skirt(a + .1, b - .1, 2.7, 3.45, '#4b4a4a', .75, a + .6, b - .6)
    w.door(22.15, 22.85, .2, 2.2, WHITE, 1).door(30.3, 31.1, .2, 2.2, WHITE, 1); wins(w, .45, 2.25, ((23.6, 24.4), (24.5, 25.3), (25.4, 26.2), (27.4, 28.6), (28.8, 30)), glass='#9aa9a8').box(12.4, 13.6, -.1, .4, '#7a4a38', .3, .8, 'brick').hedge(12.5, 13.5, .4, .95, '#3f4a2c', .35, .75)
    w = Wall(103367, 3, -.5, 0, .91).box(4, 7.2, -.1, 2.75, MAUVE, 0, .1, 'planks').box(3.9, 7.4, 2.72, 2.84, BLACK, .05, .2).box(9.75, 14.35, 3.1, 3.5, PIER, 0, .06).box(9.8, 14.3, 0, 3.1, '#d3d5d6', 0, .05, 'siding').box(8.1, 8.5, 1.75, 2.3, '#8b9094', 0, .2).box(8.25, 8.31, 2.3, 5, '#8b9094', 0, .08)
    for x in (4, 5.55, 7.1): w.box(x, x + .1, -.1, 2.75, '#7c6e66', .1, .14)
    # ---- 3802, 103802, 203802: a corner garage of white boards with blue trim, a flat above, a roof terrace behind white lattice on the cut-off corner, a low wing
    WALL, BLUE = '#cfcbc2', '#3560a8'; LOOK[3802] = dict(c=WALL, mt='siding', tr=BLUE, rc='#4c5058', e=6.05, tp=6.05, flat=1, s='industrial'); LOOK[103802] = dict(c=WALL, mt='stucco', tr=BLUE, rc='#8f908c', e=3.7, tp=3.7, flat=1, s='industrial'); LOOK[203802] = dict(c=WALL, mt='stucco', tr=WHITE, rc='#9a9b97', e=3.3, tp=3.3, flat=1, s='industrial'); SIGNS[203802, 0] = ['High Tide Automotive']
    w = Wall(3802, 1, .3, .85, 1.45, 1.28).eave(.3, 11.5, .2, BLUE, .6, .5).panel(.3, 11.5, .85, 3.35, WALL, 'stucco', .04).panel(1, 3.15, .9, 3.02, BLUE, 'siding', .06).win(1.05, 3.1, 1.75, 2.95, 2, 3, BLUE, '#2f3a48', .08)
    for a, b in ((3.5, 5.7), (8.7, 10.8)): w.win(a, b, 1.7, 3.02, 2, 2, BLUE, '#26303c', .07)
    w.panel(6.1, 8.3, .85, 3.05, '#26282a', o=.05).box(6.1, 8.3, 2.95, 3.05, '#c9c6bd', .05, .1)
    for a, b, lo, hi in ((.5, 1.68, 4.3, 5.1), (2.82, 3.55, 4.38, 5.1), (6.4, 7.75, 4.05, 5.18), (8.75, 10.55, 4.1, 5.2)): w.win(a, b, lo, hi, 1, 1, BLUE, '#8b989d')
    w = Wall(3802, 0, 9.6, 0, .82).eave(9.6, 21.8, .2, BLUE, .6, .5).panel(9.6, 21.8, 0, 3.3, WALL, 'stucco', .04); wins(w, 4.7, 5.95, ((10.5, 12.6), (16.8, 18.75), (19.1, 20.6)), frame=BLUE, glass='#8b989d').door(13.3, 14.2, 3.4, 5.5, '#4a4744').panel(14, 16, .8, 2.7, WHITE, 'siding', .05).win(19.7, 21.6, 1.8, 2.5, 2, 1, BLUE, '#2f3a48').box(12.9, 16.6, 3.2, 3.4, '#6b3f2a', 0, 1.2).rail(12.9, 16.6, 3.4, 4.3, '#6b3f2a', 1.15).bar(16.6, 20, 3.3, .8, '#6b3f2a', .22, 1).bar(16.6, 20, 4.2, 1.7, '#6b3f2a', .07, 1)
    w = Wall(203802, 0, -.9, 0, 1.18).box(-.9, 6.7, 3.55, 3.85, BLUE, 0, .5).rail(-.9, 6.7, 3.85, 4.75, WHITE, .42).win(-.75, 1.25, .55, 2.45, 2, 1, BLUE, '#2a3138').door(1.75, 2.45, .25, 2, BLUE, 1).win(3, 5.1, .7, 2.55, 1, 1, BLUE, '#2f4a68').sign(-.4, 1, 2.6, 3.2, .1)
    for x in (-.9, .4, 1.7, 3, 4.3, 5.4, 6.55): w.box(x, x + .14, 3.85, 4.85, WHITE, .36, .5)
    for a in range(-9, 40, 2): w.box(a / 10, a / 10 + .05, 4.75, 5.6, WHITE, -.2, -.16)
    for h in (4.95, 5.2, 5.45, 5.6): w.box(-.9, 4, h, h + .05, WHITE, -.2, -.16)
    Wall(203802, 1).box(0, 3.3, 3.55, 3.85, BLUE, 0, .5).rail(0, 3.3, 3.85, 4.75, WHITE, .42); w = Wall(103802, 0).box(0, 9.5, 2.75, 2.92, BLUE, 0, .15).win(2.7, 5.9, 1.6, 2.5, 2, 1, WHITE, '#3a4246').win(7.2, 8.2, 1.6, 2.5, 1, 1, WHITE, '#3a4246').box(8.4, 8.65, 2.9, 4.9, BLUE, 0, .1)
    # ---- 3468: a brown shingled bungalow turned coffee shop, a deep porch in one corner, a long dormer
    LOOK[3468] = dict(c='#746c66', mt='shingle', tr=WHITE, rc='#4a4e54', e=3.8, ridge=7.4, hip=0, turn=1, rest=1, s='house'); SIGNS[3468, 1] = ['Foghorn Espresso']
    w = Wall(3468, 1, 5.2, 0, 1.25).panel(5.2, 9.1, 0, 3, '#5b544f', 'shingle', .035).door(8.75, 9.4, .5, 2.3, WHITE, 1).win(7.1, 8.3, .9, 2.4, 1, 1, WHITE, '#5a656a').win(11.05, 12.5, .55, 2.5, 1, 1, WHITE, '#a5b0ae').box(5.4, 8, -.2, .75, '#8d867f', .9, 1, 'siding').box(5.35, 8.05, .7, .82, WHITE, .85, 1.05).box(5.45, 5.65, .75, 2.95, '#6b635d', .85, 1.05).box(8, 8.2, .75, 2.95, '#6b635d', .85, 1.05).bar(8.1, 9, .9, .3, '#8a2f2a', .06, 1).bar(9.4, 9.4, .3, 1.3, '#8a2f2a', .06, 1).sign(9.2, 10.9, 2.55, 2.95, .1)
    w = Wall(3468, 3, .3, .9).win(1.9, 2.75, 2.1, 3, 1, 1, WHITE).door(3.5, 4.3, .95, 3, '#9a2f2a').win(6, 7.1, 2.1, 3, 2, 1, WHITE).door(8.65, 9.6, 1, 3.05, '#a02c28').box(8.5, 9.75, .95, 3.15, WHITE, 0, .04).bar(1.4, 5.9, .7, 3.9, '#8a4a2e', .25, 1.2).bar(1.4, 5.9, 1.7, 4.9, BLACK, .06, 1.2).box(5.8, 7.2, 3.75, 3.95, '#8a4a2e', 0, 1.3).box(4.1, 6.8, 3.95, 5.7, '#c7b88f', -1, .1, 'planks').box(3.8, 7.6, 5.7, 5.85, WHITE, -1, .5).box(6, 6.7, 4, 5.6, '#e0ddd2', .1, .14)
    # ---- 4038: a small cream office in clapboard, a low hipped roof round the front and an upper storey set back
    LOOK[4038] = dict(c='#d2ccb6', mt='siding', tr=WHITE, rc='#4c5054', rest=1); SIGNS[4038, 2] = ['Timberline Financial']
    w = Wall(4038, 2, 3.5, .5, 1.1).box(3.4, 15.6, 2.3, 2.78, '#dcd6c0', 0, .6).box(3.4, 15.6, 2.76, 2.86, WHITE, 0, .66).door(8.75, 9.3, .7, 2.1, BLACK, 1).door(9.32, 9.87, .7, 2.1, BLACK, 1).box(8.6, 10, .65, 2.2, WHITE, 0, .04).sign(6.6, 11.8, 2.36, 2.72, .62); wins(w, 1.15, 2.15, ((5.05, 6.15), (7.25, 8.35), (10.15, 11.05), (11.6, 12.9)), glass='#8f9a96').hedge(5.2, 7.7, .4, 1.6, '#3a452b', .5, 1.8).hedge(10.1, 12.4, .4, 1.15, '#6a5a58', .5, 1.5)
    Wall(4038, 1).flat()
    # ---- 1525, 101525: a preschool in a long teal hall, a dormer along both sides of its roof, a gabled porch with an arch
    TEAL, DEEP, TAN = '#97b6b1', '#5e8d85', '#a5714a'; LOOK[1525] = dict(c=TEAL, mt='siding', tr=DEEP, rc='#53565b', e=5.15, ridge=8.25, hip=0, turn=0); LOOK[101525] = dict(c=TEAL, mt='siding', tr=DEEP, rc='#53565b', e=6.95); SIGNS[1525, 1] = ['Big Leaf Preschool']
    w = Wall(1525, 0, .9, 0, 1.11).panel(.9, 21.9, 0, 1.95, DEEP, 'siding').door(1.3, 2.15, .1, 2.25, TAN, 1).win(4.35, 5.4, .5, 1.75, 2, 1, WHITE); wins(w, 2.85, 4.25, ((2.05, 3.15), (5.5, 6.65), (8.35, 9.5), (11.25, 12.3), (14.4, 15.5), (19.5, 20.55)), frame=DEEP, glass='#7c8a8a')
    w = Wall(1525, 1, -.2, 0, 1.15); wins(w, 2.8, 4.4, ((.85, 2), (7.3, 8.6)), frame=DEEP, glass='#8b9896').gable(1.4, 7.6, 4.1, 6.3, TEAL, 4.5, .9, '#53565b', DEEP).box(2.4, 6.7, 0, 4.3, TEAL, 0, .8, 'siding').arch(3.5, 5.6, 2.7, 3.8, DEEP, TEAL, 1.05, .84).door(4, 5.05, .3, 2.65, TAN, 1).box(3.95, 5.1, .3, 2.65, TAN, .8, .83).box(4.15, 4.9, 1.5, 2.5, '#3a3f42', .83, .85).win(3.5, 4.5, 5.9, 7, 1, 1, DEEP, '#8b9896').win(4.8, 5.8, 5.9, 7, 1, 1, DEEP, '#8b9896').sign(5.75, 6.65, 2.1, 2.6, .85)
    w = Wall(1525, 2).panel(0, 23.3, 0, 1.95, DEEP, 'siding'); wins(w, .7, 1.75, ((8.1, 9.3), (10.5, 11.4), (12.5, 13.6), (16.3, 17.4), (19.6, 20.6))); wins(w, 2.9, 4.2, ((5.8, 6.9), (8.4, 9.5), (12, 13.1), (15, 16.1), (19.6, 20.7)), frame=DEEP, glass='#7c8a8a').box(6.7, 7.7, 0, 7, '#8a7a70', 0, .5, 'brick')
    w = Wall(1525, 3, 3.4, 0, 1.12).win(6.45, 7.5, 5.6, 6.6, 1, 1, DEEP, '#8b9896').win(7.6, 8.65, 5.6, 6.6, 1, 1, DEEP, '#8b9896').door(9.25, 10, .4, 2.55, TAN, 1).door(11.5, 12.25, .4, 2.55, TAN, 1).box(6.3, 6.45, 1.9, 5.3, '#9cc4be', 0, .1)
    for e in (0, 2): wins(Wall(101525, e), 5.75, 6.5, [(x, x + 1.45, 2) for x in (.4, 2.3, 4.2, 6.1, 8, 9.9, 11.8, 13.7)], frame=DEEP, glass='#8b9896')
    # ---- 1268, 101268, 201268: the parish school: cream stucco, tall windows in threes, ochre canopies, an arched entrance between its two blocks
    CREAM, OCHRE, GL = '#d6cab4', '#c79a45', '#7c8f8f'
    for i, e in ((1268, 10.6), (101268, 5.4), (201268, 8.1)): LOOK[i] = dict(c=CREAM, mt='stucco', tr='#b9ae9c', rc='#b5b4ae', e=e, tp=e, flat=1)
    SIGNS[1268, 0] = ['Elementary School']; w = Wall(1268, 0, .9)
    for lo, hi, n in ((.8, 1.75, 2), (3.4, 5.6, 1), (7.2, 9.2, 1)):
        for a in (2.4, 3.8, 5.2, 6.6, 8, 15.1, 16.5, 17.9, 19.4, 20.9): w.win(a, a + 1.12, lo, hi, 1, 2, WHITE, GL)
        if lo > 2:
            for a, b in ((2.2, 9.3), (14.9, 22.2)): w.box(a, b, lo - .18, lo - .05, '#b5aa98', 0, .12)
    w.panel(10.8, 13.4, .85, 3.25, '#33393b', o=.04).door(11.55, 12.1, .9, 2.8, WHITE, 1).door(12.15, 12.7, .9, 2.8, WHITE, 1).win(10.85, 11.45, .9, 3.2, 2, 4, WHITE).win(12.8, 13.35, .9, 3.2, 2, 4, WHITE).box(10.6, 13.6, 3.25, 4, OCHRE, 0, .7).win(10.9, 11.6, 4.3, 5.75, 1, 1, WHITE, '#6a7577').win(12.65, 13.35, 4.3, 5.75, 1, 1, WHITE, '#6a7577').arch(11.75, 12.5, 4.4, 6.1, '#b5aa98', '#7d7468', .38, .06).box(10.6, 13.6, 0, .85, '#7a6a5c', 0, 1, 'concrete').box(10.4, 13.8, 0, .45, '#7a6a5c', 1, 1.5, 'concrete').box(10, 14.2, 6.75, 6.9, '#96493a', 0, .08).sign(10.5, 13.7, 6.05, 6.55, .1)
    w = Wall(1268, 3)
    for lo, hi in ((1, 1.95), (3.3, 5.45), (6.9, 8.6)): wins(w, lo, hi, ((3.2, 4), (4.4, 5.1), (5.5, 6.3), (6.7, 7.5), (7.8, 8.4)), glass=GL)
    w = Wall(1268, 5); wins(w, 1, 1.95, ((.8, 1.8), (2.1, 2.9), (3.3, 4.2), (4.5, 5.4)), glass=GL).box(2.55, 3.55, 3.95, 4.25, OCHRE, 0, .05).box(2.9, 3.2, 3.6, 4.6, OCHRE, 0, .05)
    w = Wall(101268, 0, -.3, 0, 1.05).box(.5, 4.4, 5.5, 6.55, CREAM, -.3, .1, 'stucco').box(1.1, 3.8, 6.5, 6.8, CREAM, -.3, .1, 'stucco').box(2.55, 2.67, 5.6, 6.5, OCHRE, .1, .16).box(2.35, 2.9, 6.1, 6.22, OCHRE, .1, .16).win(.9, 1.6, 3.2, 4.4, 1, 1, WHITE).door(2.3, 3.1, 3, 4.6, '#4a5a5c', 1).arch(2.15, 3.25, 3, 5.1, WHITE, '#4a5a5c', .5, .05).win(3.9, 4.6, 3.2, 4.4, 1, 1, WHITE).door(3.45, 4.6, .1, 1.75, '#2b2826', 1).box(-.8, 5, 2.75, 2.95, '#b5aa98', 0, 1.1).rail(-.8, .7, 2.95, 3.75, BLACK, 1.05).rail(2.95, 4.9, 2.95, 3.75, BLACK, 1.05)
    for k in range(5): w.box(1, 2.6, 0, 2.9 - k * .55, '#6d655c', 1.1 + k * .17 if k else 0, 1.1 + (k + 1) * .17, 'concrete')
    for x in (.7, 2.75): w.box(x, x + .22, 0, 3.7, CREAM, .95, 1.2, 'stucco').bar(x + .1, x + .11, 3.5, 1.2, CREAM, .22, 1.95, 1.1)
    w = Wall(201268, 0, -.1)
    for a, b in ((.4, 3), (6.4, 9.1)):
        for k in range(3): wins(w, 2.3, 3.6, ((a + k * .92, a + k * .92 + .8),), glass=GL); wins(w, 5.35, 6.55, ((a + k * .92, a + k * .92 + .8),), glass=GL)
        w.win(a + .3, a + 2.5, .6, 1.15, 3, 1, WHITE, GL)
    w.panel(4, 5.6, 1.2, 3.65, '#4a3a33', 'planks', .04).box(3.9, 5.7, 3.6, 4, OCHRE, 0, .35)
    for k in range(4): w.box(3.85, 5.8, 0, 1.2 - k * .3, '#7a5a50', k * .4, k * .4 + .5, 'concrete')
    w = Wall(201268, 1); wins(w, 2.2, 3.45, ((1.2, 2), (3.55, 4.3), (6.65, 7.35), (10, 10.7), (13.1, 13.8)), glass=GL); wins(w, 5.05, 6.2, ((1.05, 1.8), (5.3, 6), (8.8, 9.5), (11.6, 12.3), (14.6, 15.3)), glass=GL).box(.45, .65, 1, 8, '#5a332c', 0, .12)
    w = Wall(201268, 2); wins(w, 5.15, 6.5, ((2.35, 3.15), (5.8, 6.6), (9.6, 10.1)), glass=GL).door(7.75, 8.4, 4.6, 6.35, '#6b3a30').panel(.4, 1.1, 2, 3.8, '#6d6458', o=.05).panel(1.35, 2.25, 1.7, 3.95, '#5b3a30', o=.05).box(2.5, 2.9, 2.9, 3.9, '#a9adac', 0, .2).box(1.1, 3.8, 1.1, 1.25, BLACK, 0, 1.3).rail(1.1, 3.8, 1.25, 2.6, BLACK, 1.25).bar(3.6, 8.9, 1.3, 4.55, BLACK, .25, 1).bar(3.6, 8.9, 2.4, 5.65, BLACK, .06, 1.2).bar(3.6, 8.9, 2, 5.25, BLACK, .04, 1.2).box(8.8, 10.2, 4.4, 4.6, BLACK, 0, 1.3).rail(8.8, 10.2, 4.6, 5.8, BLACK, 1.25).box(8, 8.12, 0, 4.4, BLACK, 1, 1.12).bar(3.9, 7.6, 1.1, -.4, BLACK, .2, 1.2).bar(3.9, 7.6, 2.4, .9, BLACK, .05, 1.2)
    # ---- 1269, 1270: the school's portable classroom and its two-storey garage of cream boards
    BR = '#5b4238'; LOOK[1269] = dict(c='#cdc4b0', mt='planks', tr='#4a2f2c', rc='#77736e'); LOOK[1270] = dict(c='#b9ae9d', mt='siding', tr='#33302e', rc='#4d5258', e=5.5, tp=5.5, flat=1)
    Wall(1269, 0, -.5).win(.55, 2.4, 1.6, 2.9, 2, 1, BR, '#6a6f70').win(5.35, 7.15, 1.6, 2.9, 2, 1, BR, '#6a6f70').box(3.6, 4.7, 1.8, 3.5, '#a5a8a6', 0, .35).box(7.75, 7.95, 2, 2.6, '#8b9094', 0, .15)
    Wall(1269, 2).win(.8, 2.65, 2.1, 2.85, 2, 1, BR, '#6a6f70').win(5.75, 7.65, 2.1, 2.85, 2, 1, BR, '#6a6f70').box(3.3, 4.6, 1.7, 3.5, '#a5a8a6', 0, .35); Wall(1269, 1, 2.4, 0, 1.25).box(2.4, 18.3, 2.9, 3.05, '#5a2f35', 0, .15).box(2.9, 3.1, 1.5, 2.1, '#8b9094', 0, .15)
    Wall(1270, 0).eave(0, 7.8, .2, '#3a3735', .7, .6).win(1.7, 3.45, 4.2, 5.35, 2, 1, BLACK).box(-.1, 7.4, 0, 3.35, '#b9ae9d', 0, 1.2, 'siding').box(.2, 7.1, .05, 3.05, '#c4b9a8', 1.2, 1.23, 'siding').box(0, 7.3, 3.05, 3.13, '#7c7468', 1.2, 1.28).skirt(-.4, 7.7, 3.35, 3.8, '#4d5258', 1.5, -.4, 7.7)
    w = Wall(1270, 1, 0, 0, 1.24, 1.1).eave(0, 8.8, .2, '#3a3735', .7, .6); wins(w, 3.65, 4.65, ((1.4, 2.8, 2), (3.8, 5.25, 2), (6.3, 7.75, 2)), frame=BLACK).win(2, 2.7, 1.75, 2.45, 1, 1, BLACK).win(6.6, 7.3, 1.75, 2.45, 1, 1, BLACK); Wall(1270, 2).eave(0, 7.8, .2, '#3a3735', .7, .6).win(1.15, 1.8, 4.85, 5.7, 1, 2, BLACK).win(5.9, 6.6, 4.85, 5.7, 1, 2, BLACK); Wall(1270, 3).eave(0, 11, .2, '#3a3735', .7, .6)

def cherry(Wall):
    """The west end by the truck route: small shops, a chicken stand, a metal hall, a gym with its workshops, the white apartment houses."""
    # ---- 1375: a tiny white shop with a stepped false front and a wine-red canopy
    WHT, WINE = '#d0d1cf', '#6a3038'; LOOK[1375] = dict(c=WHT, mt='siding', tr=WINE, rc='#4d5157'); SIGNS[1375, 7] = ['Breakwater Pet Grooming']
    w = Wall(1375, 7, -.3).box(-.3, 6.5, 3.2, 3.6, WHT, 0, .1, 'siding').box(.9, 5.4, 3.6, 3.95, WHT, 0, .1, 'siding').box(2, 4.3, 3.95, 4.25, WHT, 0, .1, 'siding').skirt(-.3, 6.5, 2.65, 3.3, WINE, 1, -.3, 6.5).sign(2.2, 4.1, 3.4, 4.1, .14)
    for a, b, h in ((-.3, .9, 3.6), (.9, 2, 3.95), (2, 4.3, 4.25), (4.3, 5.4, 3.95), (5.4, 6.5, 3.6)): w.box(a, b, h, h + .08, WINE, 0, .14)
    w.win(.2, 1.05, 1, 2.55, 1, 1, WHITE, '#6f8a90').win(1.1, 2.15, 1, 2.55, 1, 1, WHITE, '#6f8a90').win(2.4, 3.8, 1.4, 2.6, 1, 1, WHITE, '#8b9ea0').win(3.95, 5.2, 1.4, 2.6, 1, 1, WHITE, '#8b9ea0').door(5.45, 6.3, .75, 2.5, WHITE).box(-.3, -.15, .7, 2.7, WINE, 0, .06).box(6.35, 6.5, .7, 2.7, WINE, 0, .06)
    Wall(1375, 6).win(2.1, 3.2, 1.3, 2.35, 2, 1, WHITE).panel(4.05, 5, .1, 2.35, '#2f3033', o=.05).door(4.2, 4.95, .15, 2.2, '#4a4f55', 1).win(5.1, 6.9, .5, 2.3, 2, 1, WHITE, '#55666b').win(7.5, 8.7, .3, 2.3, 1, 1, WHITE, '#6f8a90').box(1.2, 8.8, 2.95, 3.25, WHITE, 0, .7).box(1.2, 8.8, 3.25, 3.32, WINE, 0, .72)
    # ---- 1376: a flat shop of grey-blue boards with white battens and a deep white roof edge
    BLUE, BAT = '#61758f', '#d2d7da'; LOOK[1376] = dict(c=BLUE, mt='planks', tr=BAT, rc='#8f9496', e=3.35, tp=3.35, flat=1); SIGNS[1376, 3] = ['Lantern Diner']; SIGNS[1376, 1] = ['Drizzle Cannabis']; SIGNS[1376, 2] = ['Foghorn Grill', 'Low Tide Flowers']
    w = Wall(1376, 0, .7, 0, 1.12).eave(.7, 15.6, .32, BAT, .7, .5).box(1.95, 4.65, .9, 3.15, '#586b84', .02, .06, 'planks').box(1.9, 4.7, 3.1, 3.22, BAT, 0, .09).door(5.5, 6.35, .9, 2.95, '#2f5aa0').box(7.6, 12.1, 3.12, 3.24, BAT, 0, .5).box(7.7, 12, .3, 3.12, '#586b84', 0, .06, 'planks').box(9.7, 9.95, 3.2, 5.6, '#a9b3b6', .1, .3)
    for x in (.7, 1.9, 3.05, 4.25, 4.62, 5.4, 6.35, 7.2, 13.1, 15.45): w.box(x, x + .13, .7 if x in (.7, 1.9, 4.62, 5.4, 6.35, 7.2, 15.45) else 3.2, 3.95, BAT, 0, .1)
    wins(w, 1.95, 2.75, ((12, 12.65), (12.7, 13.4), (13.5, 14.35)), glass='#7f9aa3').box(14.65, 14.95, 1.95, 2.45, '#a9b3b6', 0, .15).box(15.05, 15.3, 1.95, 2.45, '#a9b3b6', 0, .15)
    w = Wall(1376, 3, -2.6, 0, .93).eave(-2.6, 19.4, .32, BAT, .7, .5).panel(-2.6, 1.1, -.3, 2.6, '#dcdcd8', o=.04).win(-1.75, -.15, .75, 2.3, 2, 1, WHITE, '#6d8288').win(1.4, 2.75, .3, 2.35, 2, 1, WHITE, '#33393c').door(3.65, 4.35, -.15, 1.9, BLACK, 1).door(4.38, 5.1, -.15, 1.9, BLACK, 1).box(3.5, 5.25, 1.9, 2.05, BAT, 0, .12).win(5.75, 6.25, 1.95, 2.5, 1, 1, WHITE).win(11.45, 12, 1.95, 2.5, 1, 1, WHITE).win(14.25, 16.25, .9, 1.9, 2, 1, WHITE, '#a3a9a6').sign(6.8, 9.6, 1.9, 2.5, .14)
    for x in (2.8, 6.1, 7.3, 8.5, 9.75, 11, 12.2, 13.4, 14.6, 15.8, 17, 18.2, 19.27): w.box(x, x + .14, -.3 if not 14 < x < 16 else 1.95, 2.95, BAT, 0, .1)
    Wall(1376, 1).eave(0, 20.4, .32, BAT, .7, .5).sign(3, 5.6, 2, 2.6, .08); w = Wall(1376, 2).eave(0, 16.7, .32, BAT, .7, .5).panel(0, 16.7, 0, 3.2, '#dcdcd8', o=.03).sign(3, 6, 2.6, 3.15, .08).sign(10.4, 13.6, 2.6, 3.15, .08).door(7.6, 8.5, .1, 2.3, WHITE, 1); wins(w, .7, 2.4, ((1, 3.4, 2), (3.8, 6.8, 3), (9.4, 12, 2), (12.5, 15.4, 3)), glass='#6d8288')
    # ---- 1378: a black chicken stand on a white base, a painted wave on its side, a roofed timber deck at the street end
    TIM = '#5d4536'; LOOK[1378] = dict(c='#3a3b3c', mt='planks', tr='#d8d8d4', rc='#9aa0a2', e=2.75, tp=2.75, flat=1); SIGNS[1378, 2] = ['Otter Chicken']
    w = Wall(1378, 2).box(0, 15.8, 3.25, 3.45, '#d8d8d4', 0, .25).box(2.45, 15.8, -.2, .95, '#d2d3cf', 0, .06, 'stucco').box(2.2, 2.45, -.2, 3.3, WHITE, 0, .08).win(3.6, 4.85, 1.95, 3.1, 2, 1, WHITE).parking(0, 2.15, 3.05, 3, TIM).rail(0, 2.15, .4, 1.45, TIM, .05)
    for a, b, lo, hi, c in ((2.5, 3.5, 1, 2.9, '#4da3b4'), (4.9, 6.3, 1.2, 3.1, '#4da3b4'), (6.3, 7, 1.7, 3, '#7cc3cf'), (7, 7.6, 1.3, 2.3, '#4da3b4'), (2.6, 3.3, 2.3, 3, '#dfe6e6'), (5.2, 6, 2.4, 3, '#dfe6e6')): w.box(a, b, lo, hi, c, .02, .05)
    w.sign(2.6, 5.9, 1.05, 1.85, .08)
    w = Wall(1378, 1).parking(0, 5.3, 3.05, 2.4, '#4a4b4c').rail(1.5, 5.3, .45, 1.5, TIM, .05).box(1.5, 5.3, 0, .45, TIM, 0, .1, 'siding').box(-.2, 5.5, 3.25, 3.45, '#5d7387', 0, .5)
    for x in (1.45, 3.3, 5.1): w.box(x, x + .16, 0, 3.05, TIM, 0, .16)
    for e, L in ((0, 15.8), (3, 5.3)): Wall(1378, e).box(0, L, -.2, .95, '#d2d3cf', 0, .06, 'stucco').box(0, L, 3.25, 3.45, '#d8d8d4', 0, .25)
    # ---- 1373: a white ribbed hall with blue edges on a concrete base, a blue gabled porch above the street
    RIB, BLU, CON = '#b3b8ba', '#336a9c', '#a9a9a3'; LOOK[1373] = dict(c=RIB, mt='planks', tr=BLU, rc='#b5b9ba')
    w = Wall(1373, 3).panel(0, 8.9, 0, 2.35, CON, 'concrete', .05).box(1.8, 4, 2.55, 3.6, '#3b7f7a', 0, .08).box(2, 3.8, 2.6, 2.95, '#4a6a3a', .08, .1).box(2.7, 3.1, 2.7, 3.3, '#7a3f34', .08, .1).box(2.75, 2.95, 4.2, 4.5, BLACK, 0, .15).rail(5, 8.9, 2.3, 3.2, '#5b87ad', .8); lamps(w, (4, 4.8), 5.15, DARK, .3, .25)
    w = Wall(1373, 5).panel(0, 5.7, 0, 2.35, CON, 'concrete', .05).box(.4, 4.7, 2.35, 4.6, '#335a85', 0, .06, 'stucco').win(1.4, 3.3, 3.25, 4.15, 2, 1, WHITE, '#7fb0c0').box(.4, 4.7, 3.15, 3.24, WHITE, .06, .1).gable(-.4, 5.9, 4.7, 5.9, '#335a85', 2.75, 2, '#b5b9ba', BLU)
    w = Wall(1373, 7).panel(0, 5.8, 0, 2.3, CON, 'concrete', .05).door(.05, .85, 2.4, 4.6, '#c9d3d6', 1).rail(.9, 5.8, 2.3, 3.25, '#a9b9c4', 1); lamps(w, (4.2,), 4.1, BLACK, .15, .25)
    w = Wall(1373, 8, 1.6, 0, 1.08).panel(1.6, 17, 0, 2.6, CON, 'concrete', .04).panel(1.6, 17, 2.4, 4.45, '#3a84b0', 'planks', .035).win(9.7, 10.75, 5.5, 6.4, 2, 1, WHITE).win(14, 15.45, 5.6, 6.45, 2, 1, WHITE).rail(1.7, 9, 3.2, 4.3, '#a9b0b3', 1.8); Wall(1373, 9).panel(0, 3.9, 0, 4.3, '#336a9c', 'planks', .04)
    # ---- 1374 and 4410: a gym and workshops in dark grey-green boards with white edges, a pale band over the lower floor
    DARKG, PALE, GAR = '#566268', '#8d9c9e', '#cdd3d6'; LOOK[1374] = dict(c=DARKG, mt='siding', tr=WHITE, rc='#66645f', mo=None, e=5.1); LOOK[4410] = dict(c=DARKG, mt='planks', tr=WHITE, rc='#5b5f62', mo=None)
    Wall(1374, 0).box(-1, 8.8, 4.55, 5.8, PALE, 0, .5, 'siding').win(.3, 3.4, 1.4, 3.4, 2, 1, WHITE, '#4a585c').win(3.7, 6.75, 1.4, 3.4, 2, 1, WHITE, '#4a585c').box(2.3, 3.3, 3.6, 4.4, '#c9ced0', 0, .06).box(2.36, 3.24, 3.66, 4.34, DARKG, .06, .08).box(-.5, 1.5, .95, 1.5, '#a9b3b5', .2, 1.1)
    Wall(1374, 2).panel(0, 24.1, 0, 4.9, '#8b9b9d', 'siding').box(13.1, 13.6, 1.85, 2.15, BLACK, 0, .2).box(23.8, 24.1, 0, 4.7, WHITE, 0, .07)
    Wall(1374, 3, .3, 0, 1.22).win(2.1, 3.8, 1.1, 2, 4, 1, WHITE, '#7f8f94').box(3.72, 3.95, 3.3, 4.6, '#c98f2e', 0, .8).box(.3, .5, .4, 4, WHITE, 0, .06).box(7, 7.2, .4, 3.6, WHITE, 0, .06)
    w = Wall(1374, 4, 1.4, 0, 1.09).door(1.6, 2.65, .2, 2.4, WHITE, 1).win(4.5, 6.35, 1.35, 2.3, 2, 1, WHITE).box(5.1, 5.7, 1, 1.3, WHITE, 0, .04).door(7.1, 8.15, .1, 2.15, WHITE)
    for a, b in ((8.6, 11.5), (12.8, 15.4)):
        w.box(a, b, 0, 3.15, GAR, 0, .05).box(a + .1, b - .2, .05, 3.05, '#4c5c60', .05, .08, 'siding')
        for h in (.35, .8, 1.25, 1.75, 2.25, 2.75): w.box(a + .15, a + 1.15, h, h + .2, '#25292b', .08, .09)
    w = Wall(1374, 5, 0, 0, .97).door(3.4, 4.45, .3, 2.35, WHITE).box(7, 33, 3.35, 4.75, PALE, 0, 1.6, 'siding').box(7, 33, 4.7, 4.85, WHITE, 0, 1.7).box(27, 29.6, 2.85, 4.2, WHITE, 1.6, 1.68).box(27.3, 29.3, 3.1, 3.95, '#3a4a52', 1.68, 1.7).win(26.7, 28.8, -.35, 1.75, 2, 1, WHITE, '#6f8a90').win(29.1, 32, -.35, 1.7, 2, 1, WHITE, '#6f8a90').box(25.6, 26.5, -.4, 1.8, WHITE, 0, .05).door(25.7, 26.4, -.35, 1.65, '#4a585c', 1)
    for a, b, lo, hi in ((5.1, 8.05, .3, 3.2), (9.4, 12.45, 0, 2.8)):
        w.box(a, b, lo, hi, GAR, 0, .06, 'siding')
        for k in range(4 if a < 9 else 3): q = (b - a) / (4 if a < 9 else 3); w.box(a + q * k + .12, a + q * (k + 1) - .08, hi - 1.05, hi - .6, '#2f3538', .06, .08)
    w.box(13.3, 16.3, 0, 2.55, '#546564', 0, .05, 'siding').box(13.3, 16.35, 2.55, 2.8, WHITE, 0, .1).box(8.1, 8.5, 1.6, 2.2, '#c9cdcd', 0, .2)
    w = Wall(4410, 0, -.4, 0, 1.03).box(-.5, 7.9, 3.85, 4.15, '#6f8794', 0, 1).box(-.3, 7.4, 3.5, 3.62, WHITE, 0, .1).door(.1, .95, .7, 2.65, WHITE, 1).door(1, 1.8, .7, 2.65, WHITE, 1).win(.05, 1.8, 2.75, 3.45, 2, 1, WHITE).win(1.85, 6.95, 1.6, 3.45, 4, 1, WHITE, '#5f7f86').box(3.55, 3.7, 5.2, 7.2, '#3a4346', 0, .9)
    Wall(4410, 2, 1.2, 0, 1.1).panel(1.2, 8.9, 0, 5.3, '#6f807d', 'siding').win(4.65, 6.2, .5, 2.2, 1, 1, '#c9cdb8', '#8d9c90').box(2.1, 2.25, 1.2, 4.6, '#a9b3b6', 0, .1).box(2.35, 2.65, 1.4, 1.75, '#c9cdcd', 0, .15)
    # ---- 4970: a white cottage with two gables, a law office's porch cut into the front one
    LOOK[4970] = dict(c='#cfd0cc', mt='siding', tr=WHITE, rc='#4f5358', rest=1); SIGNS[4970, 1] = ['Lantern Law Office']
    w = Wall(4970, 1).win(3.4, 4.65, 1.45, 2.3, 4, 2, WHITE, '#6f7f80').gable(4.8, 11, 2.8, 4.35, '#cfd0cc', 7.9, 1.2, '#4f5358').box(5.1, 10.8, 0, 2.85, '#cfd0cc', 0, 1, 'siding').box(5.25, 6.55, .2, 2.6, '#6b6660', 1, 1.03).box(5.75, 6.4, .3, 2.5, '#8a5130', 1.03, 1.05).box(5.9, 6.25, 1.2, 2.3, '#3a3f42', 1.05, 1.07).rail(5.2, 6.55, -.05, .85, WHITE, 1.1).box(7.9, 9.3, 1.35, 2.4, WHITE, 1, 1.04).box(8, 9.2, 1.45, 2.3, '#6f7f80', 1.04, 1.06).box(8.56, 8.64, 1.45, 2.3, WHITE, 1.06, 1.08).sign(5.3, 7.1, 2.65, 2.95, 1.08)
    wins(Wall(4970, 2), 1.1, 2.2, ((-.0, .35), (3.7, 4.45), (4.95, 5.7)), glass='#4a5055')
    # ---- the apartment houses 4248, 4249, 4254, 4259: white boards, grey hipped roofs, balconies cut into the corners, teal edges
    APT, TEA = '#c9cdcf', '#4f8791'
    for i in (4248, 4249): LOOK[i] = dict(c=APT, mt='siding', tr='#7d8284', rc='#6e706a', mo=None)
    for i in (4249, 4248):
        w = Wall(i, 0, 1.65, 0, 1.13)
        for a, b in ((2.65, 6.1), (13.2, 16.1)):
            w.panel(a, b, .85, 3.05, '#6f7577', o=.05).panel(a, b, 3.55, 5.85, '#6f7577', o=.05).box(a, b, 3.1, 3.55, WHITE, 0, .12).rail(a, b, 3.5, 4.75, WHITE, .1).box(a, b, .6, .85, '#8a8d88', 0, .6).box(a - .1, a, .8, 5.9, TEA, 0, .1).box(b, b + .14, .8, 5.9, WHITE, 0, .1)
            m = a + 1.2; w.win(m, m + 1.4, .95, 2.9, 2, 1, WHITE, '#3f4a4d', .08).win(m, m + 1.4, 3.65, 5.4, 2, 1, WHITE, '#3f4a4d', .08)
        wins(w, 1.6, 2.8, ((7.05, 8.6, 2), (10.5, 12, 2)), glass='#7f949b'); wins(w, 3.85, 5.1, ((7.05, 8.6, 2), (10.5, 12, 2)), glass='#5a6a70')
        for e, L in ((1, ((2.7, 3.8, 2), (5.75, 6.55, 2))), (3, ((.05, .95, 2), (6.95, 7.85, 2), (9.9, 11.1, 2)))): w = Wall(i, e, -.4, 0, 1.16); wins(w, 2.15 if e == 1 else 1, 3.3 if e == 1 else 2.15, L, glass='#6f7c80'); wins(w, 4.8 if e == 1 else 3.55, 5.9 if e == 1 else 4.75, L, glass='#4f5b60')
        w = Wall(i, 2); wins(w, 1.4, 2.6, ((2, 3.5, 2), (5.5, 6.9, 2), (10.5, 11.9, 2), (14, 15.5, 2)), glass='#6f7c80'); wins(w, 3.8, 5, ((2, 3.5, 2), (5.5, 6.9, 2), (10.5, 11.9, 2), (14, 15.5, 2)), glass='#4f5b60')

def hill(Wall):
    """Pine Street and Cherry Hill: the white Victorian house with its tower, the port's sheds, an old hotel and the houses beside it."""
    # ---- 2195 and its parts: a white Victorian house: a dark roof with a flat top, an eight-sided tower with a spire, a round corner bay, a porch under a white lace edge, a plain two-storey wing behind
    V, SH, ROOF, GL = '#ced2d5', '#d9dbdc', '#4b4844', '#5d6a70'
    for i in (2195, 102195, 202195, 302195, 402195, 602195): LOOK[i] = dict(mo=None, c=V, mt='siding', tr=WHITE, rc=ROOF)
    LOOK[2195].update(e=3.95); LOOK[102195].update(e=5.6, tp=5.6, flat=1); LOOK[202195].update(e=6.0); LOOK[302195].update(e=5.9); LOOK[402195].update(e=2.6, tp=2.6, flat=1); LOOK[602195].update(e=3.95); LOOK[502195] = dict(mo=None, tr=WHITE, rc='#c9cbca', c=WHITE, rest=1)
    w = Wall(2195, 2, 8.1, -.35, 1.1).panel(8.1, 18.4, -.3, .3, '#77797a', 'concrete', .03).bay(11.2, 11.42, .9, 3, V, 0, 0.7, V, 'siding').bay(11.42, 13.78, .9, 3, V, 0.7, 0.7, V, 'siding').bay(13.78, 14, .9, 3, V, 0.7, 0, V, 'siding').flat(); wins(w, 1.35, 2.75, ((11.45, 11.75), (11.9, 12.55), (12.65, 13.3), (13.45, 13.75)), glass=GL, o=.74).skirt(11.1, 13.95, 2.95, 3.5, '#c3c7c9', .95, 11.1, 13.95)
    wins(w, 1.4, 2.75, ((14.1, 15.3, 2), (15.75, 17.2, 2)), glass=GL); wins(w, 2.9, 3.5, ((14.1, 15.3), (15.75, 17.2)), glass='#8fa6b0').box(15.4, 15.6, .2, 3.6, WHITE, 0, .1).gable(10.7, 13.1, 4.5, 5.5, WHITE, 11.75, .5, ROOF, WHITE).rail(10.3, 11.3, .15, 1.15, WHITE, 1.7).rail(13.9, 17, .15, 1.15, WHITE, 1.7)
    w = Wall(2195, 3, 1.9, 0, 1.03).panel(1.9, 14, -.1, .55, '#6f7274', 'concrete', .03); wins(w, 1.45, 2.8, ((2.45, 3.15), (3.4, 4.1)), glass=GL); wins(w, 2.95, 3.5, ((2.45, 3.15), (3.4, 4.1)), glass='#8fa6b0').bay(4.15, 4.37, .7, 2.95, V, 0, 0.7, V, 'siding').bay(4.37, 6.78, .7, 2.95, V, 0.7, 0.7, V, 'siding').bay(6.78, 7, .7, 2.95, V, 0.7, 0, V, 'siding').flat()
    wins(w, 1.45, 2.8, ((4.45, 4.75), (5, 5.6), (5.7, 6.3), (6.5, 6.75)), glass=GL, o=.74).skirt(4.2, 6.95, 2.95, 3.45, '#c3c7c9', .95, 4.2, 6.95).gable(5.1, 7, 4.6, 5.5, WHITE, 6, .5, ROOF, WHITE); wins(w, 1.45, 2.8, ((8, 8.55), (8.65, 9.2), (9.65, 10.2)), glass=GL).win(10.75, 11.65, 1.95, 2.5, 2, 1, WHITE, GL).win(12.4, 12.95, 1.95, 2.6, 1, 1, WHITE, GL)
    w = Wall(2195, 0, 0, -.1); wins(w, 1.4, 2.8, ((.1, .7), (.8, 1.3)), glass=GL).win(2.2, 3.6, 1.85, 2.45, 2, 1, WHITE, GL).win(4.9, 5.7, 2, 2.65, 2, 1, WHITE, '#3f484c').win(8.8, 10.1, 2, 2.75, 2, 1, WHITE, '#3f484c').skirt(1.7, 11.4, 2.75, 3.3, '#5b5248', .6, 1.7, 11.4)
    w = Wall(102195, 0, 2.1, -.25); wins(w, 4.5, 5.4, ((3.2, 4.6),), glass='#8d9ba2'); wins(w, 4.85, 5.45, ((5.8, 7.2, 2), (9.7, 10.2)), glass='#8d9ba2')
    for e in range(8):
        w = Wall(202195, e).box(.05, 1.55, 3.95, 4.1, WHITE, 0, .08)
        if e != 7: w.win(.45, 1.15, 4.45, 5.75, 1, 2, WHITE, GL)
        w.gable(.1, 1.5, 5.95, 6.85, WHITE, .8, .4, ROOF, WHITE).box(.74, .86, 6.8, 7.5, WHITE, .25, .37)
        for x in (.02, 1.5): w.box(x, x + .08, 6, 7.1, WHITE, .1, .2)
    for e in range(8):
        w = Wall(602195, e)
        if e in (2, 3, 4, 5): w.win(.25, .85, 1.5, 3, 1, 2, WHITE, GL).box(.2, .9, 3.2, 3.6, '#c3c7c9', 0, .05).box(.2, .9, .7, 1.2, '#c3c7c9', 0, .05)
        else: w.flat()
    w = Wall(302195, 1).door(5.4, 6.25, 3.55, 5.5, '#8f8a84', 1).win(8.55, 9.95, 4, 4.7, 4, 2, WHITE, GL).win(11.6, 12.4, 3.75, 4.55, 2, 1, WHITE, '#4a5258').box(5.1, 7.2, 3.25, 3.42, '#b3b5b5', 0, 1.2).rail(5.1, 7.2, 3.42, 4.35, WHITE, 1.15).bar(7.2, 10.2, 3.3, .8, '#b3b5b5', .22, 1).bar(7.2, 10.2, 4.3, 1.75, WHITE, .08, 1.1).box(5.15, 5.3, 0, 3.25, WHITE, 1, 1.15).box(10.3, 10.9, 1, 1.5, '#b3b5b5', 0, .15).box(10.5, 10.6, 1.5, 5, '#b3b5b5', 0, .12).win(8.6, 9.8, 1.5, 2.2, 2, 1, WHITE, GL)
    w = Wall(302195, 2).win(.8, 2.2, 4.4, 5.15, 2, 1, WHITE, '#4a5258').win(4.9, 5.8, 4.5, 5.2, 1, 1, WHITE, '#4a5258').door(4.95, 5.85, .75, 2.75, '#5a5f63').win(6, 6.95, 1.75, 2.7, 1, 1, WHITE, GL).box(2.95, 3.35, 5.85, 6.35, '#2f3436', 0, .05)
    Wall(302195, 0).win(1, 2.3, 4.4, 5.2, 2, 1, WHITE, '#8d9ba2').win(5.5, 6.6, 4.4, 5.2, 2, 1, WHITE, '#8d9ba2').win(4, 5.2, 1.5, 2.4, 2, 1, WHITE, GL)
    Wall(402195, 0).win(1, 1.6, 1.7, 2.5, 1, 1, WHITE, '#4a5258'); Wall(402195, 1).win(.95, 1.95, 1.75, 2.5, 2, 1, WHITE, '#4a5258')
    w = Wall(502195, 1)
    for k in range(19): w.box(.1 + .3 * k, .22 + .3 * k, 3.5, 4.05, WHITE, -.05, .03).box(.18 + .3 * k, .32 + .3 * k, 3.7, 3.85, WHITE, -.05, .03)
    w.box(-.1, 5.8, 2.9, 3.4, '#d9dbdc', 0, .12).box(-.1, 5.8, 3.4, 3.52, WHITE, 0, .2)
    # ---- 4254: a brown and white bungalow under a wide tin roof, its porch glazed in, a wide dormer to the street
    TIN, WHT, BRN = '#86654f', '#c6cacd', '#4b3a34'; LOOK[4254] = dict(mo=None, c=WHT, mt='siding', tr=BRN, rc=TIN, sm=1, e=4.3, ridge=7.3); LOOK[104254] = dict(mo=None, c=WHT, mt='siding', tr=BRN, rc=TIN, e=5.6, tp=5.6, flat=1)
    w = Wall(4254, 1, 1.4, .7, 1.05).panel(1.4, 19.4, .9, 1.55, '#8d8884', 'concrete', .04).win(1.5, 3.3, 2.55, 3.8, 4, 2, BRN, '#6f7f80').win(4.45, 5.55, 2.65, 3.8, 1, 1, BRN, '#3a4043').win(7.3, 8.15, 2.2, 3.75, 1, 1, BRN, '#6b7a80').win(8.2, 9.15, 2.2, 3.75, 1, 1, BRN, '#8d9ba2').win(9.2, 10.1, 2.2, 3.75, 1, 1, BRN, '#6b7a80')
    Wall(104254, 1).eave(0, 3.9, .18, BRN, .5, .4).win(.45, 1.15, 4.75, 5.75, 1, 1, BRN, '#6b7a80').win(1.2, 1.9, 4.75, 5.75, 1, 1, BRN, '#8d9ba2').win(1.95, 2.65, 4.75, 5.75, 1, 1, BRN, '#6b7a80').win(2.7, 3.4, 4.75, 5.75, 1, 1, BRN, '#8d9ba2')
    w = Wall(4254, 0, -1.95, .5).skirt(-1.95, 8, 3.2, 4.1, TIN, 1.6, -1.95, 8).box(1.9, 7.6, .9, 2, WHT, 1.2, 1.4, 'siding').win(1.95, 4.7, 2.05, 3.2, 5, 2, BRN, '#6f7f80', 1.4).win(4.8, 7.5, 2.05, 3.2, 3, 1, BRN, '#6f7f80', 1.4).door(.95, 1.85, 1.1, 3, WHITE, 1).win(-.6, .7, 1.8, 3, 2, 1, BRN, '#3a4043').win(1.4, 2.4, 4.3, 5.35, 1, 1, BRN, '#7fa0b4').win(2.45, 3.45, 4.3, 5.35, 1, 1, BRN, '#7fa0b4').win(.35, .75, 4.4, 4.9, 1, 1, BRN)
    w = Wall(4254, 2, 4.55, 0).skirt(4.6, 14.4, 3, 3.9, TIN, 1.7, 4.6, 14.4).box(5.8, 13.2, .2, 1.05, WHT, 1.3, 1.5, 'siding').win(5.9, 8.4, 1.1, 2.85, 1, 1, BRN, '#6f7f80', 1.5).win(8.55, 9.8, 1.1, 2.85, 1, 1, BRN, '#8d9ba2', 1.5).win(10, 13.1, 1.1, 2.85, 1, 1, BRN, '#6f7f80', 1.5).box(5.7, 5.9, .2, 3, BRN, 1.35, 1.55).box(8.4, 8.55, 1, 3, BRN, 1.35, 1.55).win(8.5, 9.2, 4.15, 5.3, 1, 1, BRN, '#5d7a78').win(9.25, 9.9, 4.15, 5.3, 1, 1, BRN, '#5d7a78').win(9.95, 10.65, 4.15, 5.3, 1, 1, BRN, '#5d7a78').win(11.7, 12.2, 4.4, 4.9, 1, 1, BRN)
    wins(Wall(4254, 3), 2.2, 3.6, ((2, 3.4, 2), (6, 7, 1), (11, 13, 2)), frame=BRN)
    # ---- 4259: a long two-storey boarding house of grey-beige boards on a stone base, a flat roof with a slanting brown tin edge
    GRG, STN, TRM = '#9a9d9d', '#7f7670', '#d8dad8'; LOOK[4259] = dict(c=GRG, mt='siding', tr=TRM, rc='#6a5a5e', s='panel', e=8.0, tp=8.0, flat=1)
    w = Wall(4259, 0, .5, 0, 1.015).eave(.5, 34.1, .22, TRM, .8, .8).skirt(0, 34.6, 8, 8.5, '#6d5c60', .75, .9, 33.7).panel(.5, 11.4, .2, 1.5, STN, 'brick', .05).panel(11.4, 24.2, -.6, 1.05, STN, 'brick', .05).panel(24.2, 34.1, -.6, .65, STN, 'brick', .05).box(.5, .65, .3, 7.8, TRM, 0, .06).box(33.9, 34.1, -.4, 7.8, TRM, 0, .06)
    wins(w, 5.35, 6.85, ((1.75, 2.65), (5.05, 5.9), (8.5, 10.3, 2), (16, 17.85, 2), (21.75, 22.65), (25.05, 27, 2), (32.25, 33.2)), frame=TRM, glass='#77868d'); wins(w, 5.65, 6.9, ((12.9, 13.75), (19, 19.85), (29.15, 30.15)), frame=TRM, glass='#5c666b')
    wins(w, 1.4, 2.8, ((1.7, 3.25, 2), (11.6, 13.15, 2)), frame=TRM, glass='#77868d'); wins(w, .9, 2.5, ((27.2, 29.2, 2), (31.2, 33.3, 2), (24.35, 25.35, 1, 2)), frame=TRM, glass='#5c666b'); wins(w, 1.05, 2, ((20.35, 21, 1, 2), (21.55, 22.3, 1, 2)), frame=TRM, glass='#8d999d').win(5.65, 6.4, 1.95, 2.75, 1, 2, TRM, '#77868d').win(8.95, 9.75, 2.35, 2.75, 1, 1, TRM).win(14.35, 15.15, 1.8, 2.85, 1, 1, TRM, '#8d999d')
    w.door(7.3, 8.2, .6, 2.75, WHITE, 1).gable(6.3, 8.9, 2.95, 3.6, '#c3beb0', 7.6, 1, '#6d6a66', TRM).box(7, 8.5, .3, .55, '#8d8b86', 0, .8).box(15.7, 18.1, .1, 2.85, TRM, 0, .05).door(16.45, 17.4, .1, 2.2, '#8a8c90').win(15.85, 16.35, 1.3, 2.2, 1, 1, TRM, '#5c666b', .08).win(17.5, 18, 1.3, 2.2, 1, 1, TRM, '#5c666b', .08).win(15.85, 18, 2.3, 2.75, 3, 1, TRM, '#5c666b', .08)
    for a, b in ((18.7, 19.55), (23.15, 24)): w.door(a, b, .1, 2.15, '#8a8c90').box(a - .3, b + .3, -.4, .05, '#8d8b86', 0, .7)
    for x in (9, 12.3, 15.2, 21, 26.1, 29.8, 33.3): w.box(x, x + .35, .25 if x < 16 else -.25, .5 if x < 16 else 0, '#3a3c3c', .05, .07)
    w = Wall(4259, 3, 0, .05, 1.2, 1.14).eave(0, 8.3, .22, TRM, .8, .8).skirt(-.4, 8.7, 7.2, 7.6, '#6d5c60', .75, .3, 8).panel(0, 3.1, .4, 1.4, STN, 'brick', .05).panel(4.8, 8.3, .4, 1.5, STN, 'brick', .05).box(0, .12, .4, 7, TRM, 0, .06).box(8.15, 8.3, .4, 7, TRM, 0, .06)
    wins(w, 1.05, 2.45, ((1, 2.35, 2), (5.65, 7.05, 2)), frame=TRM, glass='#b3aea0').win(1.4, 2.1, 5.45, 6.05, 2, 1, TRM, '#5c666b').win(3.55, 4.2, 4.7, 6.1, 1, 2, TRM, '#77868d').win(6.05, 6.8, 4.8, 6.25, 1, 2, TRM, '#5c666b').box(3.1, 4.8, 2.75, 2.9, TRM, 0, .1).panel(3.15, 4.75, .5, 2.75, '#77736a', o=.03).door(3.5, 4.25, .55, 2.35, '#7f8284').box(4.35, 4.7, 1.7, 2, BLACK, 0, .2).box(3.6, 3.7, 2.9, 4.7, '#8d8b86', 0, .08)
    for e in (1, 2):
        w = Wall(4259, e).eave(0, 34.1 if e == 2 else 10, .22, TRM, .8, .8); L = [(x, x + 1.1) for x in ((1.2, 5, 8.6, 12.6, 16.6, 20.8, 24.6, 28.4, 32) if e == 2 else (1.5, 4.4, 7.6))]; wins(w, 5.3, 6.8, L, frame=TRM, glass='#5c666b'); wins(w, 1.6, 2.9, L, frame=TRM, glass='#5c666b')
        if e == 2: w.door(14.4, 15.3, 3.7, 5.7, '#8a8c90').box(13.8, 16, 3.4, 3.55, WHITE, 0, 1.2).rail(13.8, 16, 3.55, 4.5, WHITE, 1.15).bar(16, 20.2, 3.4, .5, WHITE, .2, 1).bar(16, 20.2, 4.4, 1.5, WHITE, .07, 1)
    # ---- 4260: a long low row of garages under a light blue tin roof, behind a white slatted fence
    SAND, SKY = '#bfae9c', '#7fa9c0'; LOOK[4260] = dict(c=SAND, mt='planks', tr=SKY, rc=SKY, sm=1)
    w = Wall(4260, 0).box(0, 33.6, 2.05, 2.3, '#3f4447', 0, .35)
    for k in range(9): a = 1.3 + 3.55 * k; w.panel(a - .2, a + 2.9, 0, 2.1, '#8a8580', o=.03).box(a, a + 2.6, .02, 2, '#a5a6a4', .02, .07, 'siding')
    # ---- 4261: an old hotel: grey plaster front that steps up in the middle, white cornices, a black canopy over a purple door
    PLA, SIDE = '#898c91', '#7b8086'; LOOK[4261] = dict(mo=None, c=SIDE, mt='siding', tr=WHITE, rc='#6b6d6e', tp=8.6)
    w = Wall(4261, 6, 3.95, .1, 1.35, 1.25).panel(3.95, 15.73, -1, 6.6, PLA, o=.04).box(3.95, 7.7, 5.9, 6.2, PLA, -.25, .04, 'stucco').box(7.7, 11.45, 5.9, 7.4, PLA, -.25, .04, 'stucco').box(11.45, 15.73, 5.9, 6.6, PLA, -.25, .04, 'stucco')
    for a, b, h in ((3.6, 7.7, 5.75), (7.2, 11.8, 7.3), (11.35, 15.9, 6.5)): w.box(a, b, h, h + .2, '#d3d5d6', 0, .45).box(a, b, h + .2, h + .28, '#e3e4e4', 0, .55)
    for a, b, h in ((7.05, 7.7, 5.95), (11.45, 12.1, 6.7)): w.bar(a, b, h, h + .8, WHITE, .12, .05).bar(a, b, h + .8, h, WHITE, .12, .05)
    for a, b, lo, hi in ((5.25, 6.05, 3.4, 4.7), (7.3, 8.1, 3.5, 4.85), (11.45, 12.25, 3.75, 5.1), (13.7, 14.5, 3.9, 5.3)): w.win(a, b, lo, hi, 1, 2, '#e3e4e4', GL).box(a - .15, b + .15, hi, hi + .15, '#e3e4e4', 0, .1)
    for a, b, lo, hi in ((4.8, 6.4, 1, 2.3), (7, 8.7, 1.05, 2.4), (10.95, 12.65, 1.2, 2.6), (13.45, 15.3, 1.35, 2.75)): w.win(a, a + .35, lo, hi, 1, 1, '#e3e4e4', '#8d9ba2').win(a + .4, b - .4, lo, hi, 1, 2, '#e3e4e4', GL).win(b - .35, b, lo, hi, 1, 1, '#e3e4e4', '#8d9ba2').box(a - .15, b + .15, hi, hi + .15, '#e3e4e4', 0, .1)
    w.win(9.35, 9.9, 6.15, 6.7, 1, 1, '#e3e4e4', '#3f484c').skirt(8.15, 10.4, 1.75, 2.6, '#26282a', 1.1, 8.5, 10.05).box(9, 10.55, .55, 1.85, '#e3e4e4', 0, .06).door(9.1, 9.78, .55, 1.75, '#7a5468').door(9.8, 10.45, .55, 1.75, '#7a5468').box(8.3, 8.6, .3, .9, '#8d8b86', 0, 1).box(12.6, 13.25, 1.05, 1.55, '#b9bbbb', .4, .7)
    for e, L in ((7, 18.3), (5, 22.6), (2, 8.5)):
        w = Wall(4261, e, 0, 0); X = [(x, x + .9) for x in ((1.5, 4.6, 7.8, 11, 14.2, 16.6) if L > 10 else (1, 3.8, 6.6))]; wins(w, 5.7, 7.1, [q for q in X if q[1] < L], glass=GL); wins(w, 2.7, 4.1, [q for q in X if q[1] < L], glass=GL)
    # ---- 9522: a low office of beige boards on a brick base, dark red posts, small high windows
    BGE, OXB = '#b3a99b', '#6b2f2c'; LOOK[9522] = dict(c=BGE, mt='siding', tr='#8f867a', rc='#a19c94', bk=None); SIGNS[9522, 2] = ['Low Tide Day Spa']; SIGNS[9522, 7] = ['Timberline Chiropractic']
    w = Wall(9522, 2, -1.4, 1.3, 1.47, 1.47).box(-1.4, 3.7, 3, 3.6, BGE, 0, .5, 'siding').box(-1.4, 3.7, 3.55, 3.65, '#5b4a42', 0, .55).panel(0, 3.6, 1.35, 2.1, '#9c6a58', 'brick', .05).panel(-1.1, -.05, 1.35, 2.95, '#3c3a3a', o=.03).door(-.6, -.1, 1.35, 2.8, '#5a4a44', 1).win(.45, 1.1, 2.6, 2.95, 2, 1, WHITE, '#7f8f94').win(2.7, 3.35, 2.6, 2.95, 2, 1, WHITE, '#7f8f94').sign(1.35, 2.55, 2.5, 2.9, .08)
    for x in (-1.45, 1.13, 3.55): w.box(x, x + .15, 1.35, 3.85 if x != 1.13 else 3.1, OXB, .4, .58)
    w = Wall(9522, 1).box(0, 2.4, 2.5, 3.4, BGE, 0, .5, 'siding').panel(0, 2.4, 0, 1.15, '#9c6a58', 'brick', .05); wins(w, 1.9, 2.45, ((.2, .75), (.95, 1.5), (1.7, 2.25)), glass='#5c666b')
    for x in (.0, .8, 1.55, 2.25): w.box(x, x + .15, 0, 3, OXB, .35, .55)
    w = Wall(9522, 3, 0, .2, 1.5)
    for x in (1.7, 5, 8.35, 11.5): w.box(x, x + .08, .2, 3.2, '#5b4a42', 0, .05)
    Wall(9522, 0).box(-.4, 4.5, 2.95, 3.2, '#c9c5bd', 0, .5).win(1.5, 2.7, 1.3, 2.4, 2, 1, WHITE, '#7f8f94'); Wall(9522, 7).box(0, 13.1, 2.95, 3.2, '#c9c5bd', 0, .5).win(1.5, 3, 1.2, 2.4, 2, 1, WHITE, '#7f8f94').win(9.5, 11, 1.2, 2.4, 2, 1, WHITE, '#7f8f94').door(6, 6.95, .2, 2.3, '#5a4a44', 1).sign(4, 5.7, 2.1, 2.7, .08)
    # ---- 1212: a dark green boat shed: two garage doors to the yard, two windows to the street
    GRN = '#446852'; LOOK[1212] = dict(c=GRN, mt='planks', tr=GRN, rc='#7a807c', e=4.1, tp=4.1, flat=1, s='industrial')
    Wall(1212, 1).eave(0, 7.3, .2, '#5a7a62', .3, .3).box(0, 7.3, 2.55, 2.68, '#5a7a62', 0, .05).box(5.8, 5.95, 1.6, 4.4, '#3a3c3c', 0, .1).box(.7, 1, 2.6, 2.9, BLACK, 0, .15).box(5.4, 5.8, 1.6, 1.9, '#8d9692', 0, .1); Wall(1212, 0).eave(0, 14.7, .2, '#5a7a62', .3, .3)
    w = Wall(1212, 2, -1.3, .3, .95).eave(-1.3, 14.1, .2, '#5a7a62', .3, .3).win(-1.2, .2, .7, 2.5, 1, 2, WHITE, '#4a5258').door(.4, 1.25, .4, 2.5, WHITE).box(2.65, 6, .4, 3.35, WHITE, 0, .06, 'siding').box(9.1, 12.5, .4, 3.65, WHITE, 0, .06, 'siding').box(1.7, 2, 1.8, 2.3, '#3a3c3c', 0, .15).box(13.6, 13.95, 2, 2.5, '#c9cdcd', 0, .15).box(13.6, 14, 3, 3.15, '#c9cdcd', 0, .05)
    for k, h in ((0, 1.4), (1, 1.4), (2, 1.4), (0, 2.05), (1, 2.05), (2, 2.05), (0, 2.65), (1, 2.65), (2, 2.65)):
        if (k, h) != (1, 1.4): w.box(3.05 + .9 * k, 3.8 + .9 * k, h + .05, h + .5, '#3f4a4d', .06, .075)
    w = Wall(1212, 3).eave(0, 7.3, .2, '#5a7a62', .3, .3).win(1.35, 2.85, 1.4, 2.25, 1, 1, '#8d9692', '#7fa0b4').win(3, 4.5, 1.4, 2.25, 1, 1, '#8d9692', '#7fa0b4').box(-.05, .15, 1.7, 2, '#c9cdcd', 0, .15).box(6.4, 6.6, 3.8, 4.1, BLACK, 0, .2)
    # ---- 2225, 102225, 202225: the port's workshops: a tan block building with dark green roof edges, its taller garage, a pale green tin hall with a shutter
    TAN, EDGE, HALL, SHUT = '#a8957a', '#3d544f', '#a3b39a', '#c6cac6'; LOOK[2225] = dict(c=TAN, mt='stucco', tr=EDGE, rc='#8f9492', e=3.2, tp=3.2, flat=1); LOOK[202225] = dict(c=TAN, mt='stucco', tr=EDGE, rc='#8f9492', e=4.1, tp=4.1, flat=1); LOOK[102225] = dict(c=HALL, mt='planks', tr='#8d9a86', rc='#a5aaa6', sm=1, e=5.1)
    w = Wall(2225, 1, 13.5, .3, 1.06).eave(13.5, 22.2, .4, EDGE, .7, .7).box(15.5, 18.45, .35, 2.95, '#c9ccc9', 0, .06, 'siding').door(20.15, 21.05, .4, 2.35, WHITE).box(19.1, 19.35, 3.1, 3.35, DARK, 0, .3).box(21.2, 21.35, .3, 3.4, DARK, 0, .12)
    w = Wall(2225, 4, 13.7, 0, 1.055).eave(13.7, 37.3, .4, EDGE, .8, .8).panel(15, 16.4, 1.45, 2.35, '#8f7f68', 'planks', .05).win(20.2, 24.8, 1.1, 2.6, 4, 1, '#77736a', '#7d7d76').win(25.75, 30.2, 1.1, 2.6, 5, 1, '#77736a', '#8b8a80').box(31.4, 33.15, .75, 2.65, '#4a4e50', 0, .05).door(31.55, 32.3, .75, 2.6, '#6f7678', 1).win(32.35, 33.1, .85, 2.6, 1, 1, '#4a4e50', '#77868d').box(31.5, 33.2, 2.75, 3.3, '#dcdedd', 0, .12).win(34.6, 36.35, 1.55, 2.65, 2, 1, '#77736a', '#8b8a80').box(33.6, 33.85, 1.7, 2.05, '#c9cdcd', 0, .05)
    for x in (17.1, 18.15): w.box(x, x + .55, 1.55, 2.2, '#26282a', 0, .25).box(x + .18, x + .37, 1.75, 2, '#5b6062', .25, .28)
    w = Wall(2225, 5, 0, .1).eave(0, 22.9, .4, '#3f5a66', .8, .8); wins(w, 1, 2.3, ((1, 2.35, 2), (2.45, 3.85, 1), (4.25, 6.95, 2)), frame='#6f6a60', glass='#6f787a'); wins(w, 1.2, 2.4, ((9.05, 10.25, 3), (10.75, 12, 3)), frame='#8d8a80', glass='#5c6467').win(20.65, 21.35, 2.05, 2.55, 2, 1, '#6f6a60', '#5c6467').box(18.65, 19.15, 2.05, 2.85, '#a5aaaa', 0, .25).box(18.68, 18.8, 2.85, 5.3, '#8d9294', .05, .17).box(21.75, 21.9, .5, 3.3, '#6b4a3a', 0, .13).box(10.4, 10.55, 2.6, 3.3, '#3a3c3c', 0, .05).box(13.1, 13.5, 1.6, 1.8, '#8f7f68', 0, .02)
    w = Wall(2225, 0).eave(0, 16, .4, EDGE, .8, .8).box(6.5, 9.3, .4, 1.8, '#5b3a30', .1, .3, 'planks').box(.55, .75, 1.6, 2.2, '#4a4e50', 0, .05)
    w = Wall(202225, 1, 23.1, .3, 1.09).eave(23.1, 35.2, .4, EDGE, .9, .9).box(23.1, 28.4, .35, 4, '#c9ccc9', 0, .06, 'siding').box(28.7, 29.4, .4, 4, '#8d8a80', 0, .05).win(28.75, 29.35, 2.6, 3.9, 1, 1, '#77736a', '#4a5258', .08).box(32.4, 33, 2.35, 2.75, '#7a6a58', 0, .05).box(28.85, 29.3, 1.9, 2.3, '#dcdedd', .05, .07)
    w = Wall(202225, 2, 1.3, 0, 1).eave(1.3, 14.1, .4, EDGE, .9, .9); wins(w, 1.45, 2.65, ((2.55, 5.55, 3), (8.35, 11.25, 3)), frame='#5b564c', glass='#34393b').box(6.1, 6.5, 2, 2.25, '#dcdedd', 0, .04).box(6.2, 6.5, 4, 4.2, DARK, 0, .2); Wall(202225, 0).eave(0, 12.8, .4, EDGE, .9, .9); Wall(202225, 3).eave(0, 13.9, .4, EDGE, .9, .9)
    w = Wall(102225, 0, -1, .2, .97).box(4.55, 12.05, 3.8, 3.95, SHUT, 0, .2).box(4.6, 8.3, .45, 3.8, '#9aaa91', 0, .12, 'planks').box(8.35, 12, .45, 3.8, '#a3b39a', 0, .08, 'planks').door(4.95, 5.85, .5, 2.2, '#4a2826').win(2.45, 3.65, 4.1, 4.5, 2, 1, WHITE, '#4f6a94').box(6.2, 6.5, 4.4, 4.9, DARK, 0, .25)
    for h, a, b in ((2.1, 3.4, 7.1), (2.6, 3.6, 6.9), (2.95, 4.1, 6.4)): w.bar(a, b, h, h, '#39524a', .06, 1.6)
    for x in (3.4, 4.3, 6.2, 7.05): w.box(x, x + .06, .3, 2.1, '#39524a', 1.55, 1.62)
    w = Wall(102225, 2, -1.5, .3, .97).box(4.05, 8.1, .4, 5.05, SHUT, 0, .07, 'siding').door(8.35, 9.15, .5, 2.55, WHITE).win(1.55, 2.75, 3.6, 4.85, 1, 1, WHITE, '#4a5258').win(9.45, 10.7, 3.55, 4.8, 1, 1, WHITE, '#6f7f80').win(1.55, 2.75, 1.75, 2.6, 2, 1, WHITE, '#6f7466').win(9.45, 10.65, 1.75, 2.55, 2, 1, WHITE, '#6f7466')

def flats(Wall):
    """A fuel canopy, sheds and offices along the truck route and Marine Drive, brick and board apartments on the hill, the grade school."""
    CAN, STRIPE = '#d6d8d8', '#2f62ad'
    for e, L in enumerate((11, 10.5, 11, 10.5)):       # ---- 4408: a fuel canopy: two blue sides, two white ones with a blue line, no lettering
        w = Wall(4408, e)
        if e % 2: w.box(-.05, L + .05, 3.95, 4.95, STRIPE, 0, .06).box(-.05, L + .05, 4.95, 5.05, CAN, 0, .08).box(0, 1, 3.95, 4.95, CAN, .06, .08)
        else: w.box(-.05, L + .05, 3.95, 5.05, CAN, 0, .06).box(-.05, L + .05, 3.95, 4.15, STRIPE, .06, .08).box(.6, 1.25, 4.35, 4.85, STRIPE, .06, .09).box(.6, 1.25, 4.35, 4.55, '#b9443c', .09, .1)
    # ---- 4451: a white painted block building with a lower front, a gate and a white board shed with a big sliding door beside it
    PW = '#c6ced1'
    LOOK[4451] = dict(c=PW, mt='stucco', tr='#b3bcc0', rc='#9a9c99', e=2.6, tp=2.6, flat=1, s='industrial'); LOOK[104451] = dict(c=PW, mt='stucco', tr='#b3bcc0', rc='#8f918e', e=4, tp=4, flat=1, s='industrial'); LOOK[204451] = dict(c=PW, mt='siding', tr='#d3d9db', rc='#8a8c80', s='industrial', e=4.85)
    w = Wall(4451, 0)
    for x in (3.2, 6.6, 10): w.box(x, x + .4, 0, 3.1, PW, 0, .12, 'stucco').box(x - .1, x + .5, 2.75, 2.9, '#9aa4a8', .12, .2)
    w.panel(4, 6.3, .5, 1.9, '#9fb0ba', o=.02).box(-.1, 13.8, 3.2, 3.38, '#dfe4e5', 0, .15)
    w = Wall(4451, 1).box(1.1, 1.25, .8, 2.9, '#8d979b', 0, .08).box(2.3, 2.7, 2.5, 2.8, '#6d7579', 0, .06).box(0, 5.2, 3.2, 3.38, '#dfe4e5', 0, .15); Wall(104451, 0).box(0, 13.7, 4.4, 4.75, PW, 0, .05, 'brick')
    w = Wall(204451, 0, 2.95, 0, 1.13).panel(2.95, 9.3, 0, 1.9, '#aab2b0', 'planks', .04).box(4, 6.6, .4, 4.45, '#d3d9db', 0, .14, 'planks')
    for h in (.45, 1.2, 1.9, 2.8, 3.65, 4.35): w.box(4, 6.6, h, h + .1, '#c3cacc', .14, .18)
    for x in (4, 6.5): w.box(x, x + .1, .4, 4.45, '#c3cacc', .14, .18)
    w.box(3.9, 6.75, 4.45, 4.58, '#8d979b', 0, .2).box(.02, 2.9, 3.35, 3.6, '#5b5f60', -.3, .1).box(.02, 2.9, .1, 3.35, '#33383a', -1.4, -1.3).rail(.05, 2.85, .2, 1.9, '#9aa0a2', .05)
    # ---- 4810: a blue-grey shingled apartment house, white frames, a red door under a small roof, a wide dormer
    BG = '#5b7186'; LOOK[4810] = dict(c=BG, mt='siding', sd=14, tr=WHITE, rc='#6f7072', mo=None); LOOK[104810] = dict(c=BG, mt='siding', sd=14, tr=WHITE, rc='#6f7072', mo=None, e=7.75, tp=7.75, flat=1)
    K = dict(frame=WHITE, glass='#8d9aa0')
    w = Wall(4810, 1, .7, .3, 1.25, 1.12); wins(w, 4.45, 5.65, ((2.55, 3.45), (7, 7.9)), **K); wins(w, 1.95, 3.15, ((1.05, 1.95), (2.65, 3.6), (7, 7.9)), **K).box(.7, 9.1, 1.1, 1.25, '#4f6275', 0, .06)
    w = Wall(4810, 2, 3.2, .75, 1.34, 1.33).box(3.2, 14.6, 1.05, 1.17, '#4f6275', 0, .06); wins(w, 4, 5.25, ((4.25, 5.05), (6.25, 7.05), (10.75, 11.5), (12.8, 13.65)), **K); wins(w, 1.8, 2.9, ((4.25, 5.05), (12.8, 13.65)), **K).win(5.95, 7.35, 1.7, 2.95, 1, 1, WHITE, '#8d9aa0').win(10.45, 11.95, 1.8, 2.95, 2, 1, WHITE, '#a9b4b8')
    w.door(8.55, 9.25, 3.55, 5.2, WHITE, 1).rail(8.5, 9.3, 3.55, 4.05, WHITE, .3).box(8.45, 9.35, 3.45, 3.55, WHITE, 0, .35).box(8.05, 8.5, 1.25, 3, WHITE, 0, .1).box(9.3, 9.7, 1.25, 3, WHITE, 0, .1).door(8.6, 9.25, 1.25, 2.95, '#9c3038', 1).skirt(7.5, 10, 3.05, 3.3, '#6f7072', 1, 7.8, 9.7).box(8, 9.45, .75, 1.22, '#3a3d3f', 0, .9).box(8, 9.45, .75, 1, '#3a3d3f', .9, 1.2).rail(7.9, 8, 1.2, 1.95, BG, 1).rail(9.45, 9.55, 1.2, 1.95, BG, 1).hedge(6.2, 7.7, .75, 1.15, '#46523a', .2, 1).hedge(11.5, 14, .75, 1.15, '#46523a', .2, 1)
    wins(Wall(104810, 2).eave(0, 4.8, .2, WHITE, .5, .4), 7.3, 8.1, ((.4, 2, 2), (2.8, 4.4, 2)), **K)
    w = Wall(4810, 3, .6, .4, 1.17, 1.12); wins(w, 4.2, 5.5, ((1.9, 2.95), (6.6, 7.65)), **K); wins(w, 1.5, 2.8, ((1.9, 2.95), (6.6, 7.65)), **K).box(4.7, 5.2, 1.6, 2, '#9aa4a8', 0, .15); w = Wall(4810, 0); wins(w, 4.5, 5.8, ((1.5, 2.5), (5, 6), (9.3, 10.3), (12.8, 13.8)), **K); wins(w, 1.6, 2.9, ((1.5, 2.5), (5, 6), (12.8, 13.8)), **K).door(9.4, 10.3, .3, 2.4, WHITE)
    # ---- 4974: a small blue-grey office with a flat white roof that reaches out over a row of large windows
    BGR = '#74828f'; LOOK[4974] = dict(c=BGR, mt='planks', tr=WHITE, rc='#b9bcbb', e=2.75, tp=2.75, flat=1)
    w = Wall(4974, 2, .6, 0, 1.15).eave(.3, 10.7, .2, WHITE, .8, .4).box(.6, 10.6, 0, .75, '#b9bcb8', 0, .05, 'concrete').box(.6, .75, .7, 3.2, WHITE, 0, .08).box(3.45, 3.6, .7, 3.2, WHITE, 0, .08).box(8.05, 8.2, .7, 3.2, WHITE, 0, .08)
    for a in (3.62, 4.72, 5.85, 6.95): w.win(a, a + 1.05, 1.9, 3.05, 1, 1, WHITE, '#9fb0b8').win(a, a + 1.05, 1.6, 1.85, 1, 1, WHITE, '#6d7f88')
    for x in (3, 6, 8.6): w.box(x, x + .15, 3, 3.25, WHITE, 0, .75)
    w = Wall(4974, 1).eave(0, 8.6, .2, WHITE, .8, .4).win(1.75, 2.75, 2.35, 3, 2, 1, WHITE, '#7f8f94').win(5.55, 6.6, 2.35, 3, 2, 1, WHITE, '#7f8f94').box(0, 7.3, .1, 1.75, '#3a3c3d', .9, .96, 'planks').box(8.45, 8.6, .4, 3.2, WHITE, 0, .08).box(3.9, 4.1, 1.9, 2.2, '#9aa4a8', 0, .12)
    Wall(4974, 3).eave(0, 1.8, .2, WHITE, .8); w = Wall(4974, 4).panel(0, 2.5, .3, 3.1, '#3f4850', o=.03).door(.35, 1.35, .5, 2.6, WHITE).rail(-1, 2.5, .5, 1.4, '#4a5560', 1.1).box(-1, 2.5, .3, .5, '#b9bcb8', 0, 1.1).box(2.4, 2.5, .3, 3.1, WHITE, 0, .08); Wall(4974, 5).eave(0, 6.8, .2, WHITE, .8, .4).box(6.65, 6.8, .4, 3.2, WHITE, 0, .08); Wall(4974, 0).eave(0, 14.1, .2, WHITE, .8, .4).win(2, 3.2, 1.6, 2.7, 2, 1, WHITE).win(8, 9.2, 1.6, 2.7, 2, 1, WHITE)
    # ---- 2224: the bottling hall: ribbed blue steel, white where the trucks load, a white panel with a painted mountain range
    HB, HW, NAVY = '#365f8c', '#c9d2d6', '#24364f'; LOOK[2224] = dict(c=HB, mt='planks', tr='#a9b6be', rc='#b3b6b4', sm=1)
    w = Wall(2224, 0, 2.9)
    for x in (3.35, 23.6, 38.2): w.box(x, x + .15, .2, 6.6, '#2c4c70', 0, .14).box(x - .02, x + .2, .1, .5, '#c9cdcd', .14, .2)
    Wall(2224, 1).panel(3.5, 12.5, 2.2, 7.5, HW, 'planks', .04).box(3.5, 12.5, 1.1, 1.3, '#a9b6be', 0, 1.2).box(4.2, 4.6, 5.3, 5.5, '#4a4e50', 0, .3)
    w = Wall(2224, 2).panel(0, 9.3, 0, 6, NAVY, 'planks', .03).box(0, 9.3, 5.9, 6.1, '#a9b6be', 0, .3).box(2.6, 4.75, 1.4, 4.1, '#c3cbce', 0, .06, 'siding').box(2.9, 3.6, 2.6, 3, '#2f3538', .06, .08).box(3.75, 4.45, 2.6, 3, '#2f3538', .06, .08).door(1.5, 2.35, 1.4, 3.3, '#c3cbce').box(5.9, 9.2, 1, 4.9, '#1d2126', 0, .1).box(5.8, 5.95, .9, 5, '#a9b6be', 0, .2).box(5.9, 9.2, 4.85, 5, '#a9b6be', 0, .2).box(1.4, 2.4, 1.2, 1.4, '#8d9294', 0, .8)
    Wall(2224, 3).panel(0, 12.3, 1.4, 7.4, HW, 'planks', .04)
    w = Wall(2224, 4, 3.2, .4, 1.127, 1.15).panel(3.25, 16.1, .6, 5, HW, 'stucco', .05)
    P = [(6.9, 2.3), (7.5, 2.95), (7.9, 2.85), (8.7, 3.8), (9.2, 3.4), (10.1, 4.25), (10.7, 3.5), (11.4, 3.75), (12.2, 2.9), (13, 2.2)]
    for (a, h), (b, k) in zip(P, P[1:]):
        w.bar(a, b, h, k, NAVY, .14, .07); m = (a + b) / 2; w.bar(m, m + .25, (h + k) / 2 - .15, max(2.1, (h + k) / 2 - .9), NAVY, .1, .07)
    for k in range(14): w.box(7.1 + .43 * k, 7.35 + .43 * k, 2, 2.2 + .1 * (k * 7 % 3), NAVY, .05, .08)
    for k in range(5): a = (.21, .33, .36, .33, .21)[k]; w.box(9.25 - a, 9.25 + a, 3.62 + .144 * k, 3.77 + .144 * k, '#b8483c', .05, .085)
    wins(w, 4.35, 5.4, ((17.25, 18.3, 2), (28.05, 29.5, 2), (31.2, 32.65, 2), (33.75, 35.2, 2)), glass='#5c6b78'); wins(w, 1.45, 2.45, ((22.55, 24.2, 2), (26.95, 28.55, 2), (33.4, 35.1, 2)), glass='#5c6b78').door(31.05, 32, .65, 2.5, WHITE, 1).box(29.4, 30.7, 1.15, 2.2, '#c3cbce', 0, .05).box(15.6, 16.35, .65, 1.9, '#4a5560', 0, .5).box(27.4, 27.9, 1.25, 1.35, WHITE, 0, .05)
    # ---- 4230: a meat packer's low hall of cream boards, dark green frames, a deep grey roof
    CRM, DGR = '#b5afa6', '#3f5650'; LOOK[4230] = dict(c=CRM, mt='planks', tr='#d0d2cf', rc='#6f706c'); SIGNS[4230, 5] = ['Salmonberry Wholesale']
    w = Wall(4230, 5, -.8, .4, 1.01)
    for a in (-.45, 1.25, 4, 5.8, 10.45, 12.25): w.box(a - .1, a + 1.75, 1.9, 2.75, DGR, 0, .05).win(a + .02, a + 1.62, 2.02, 2.63, 1, 1, WHITE, '#7f8d92', .07)
    w.box(8.95, 10.05, .4, 2.8, WHITE, 0, .05).door(9.1, 9.9, .45, 2.65, BLACK, 1).sign(17, 21.8, 2.3, 3.1, .06).box(9.35, 9.6, 3.2, 3.5, DARK, 0, .15).box(24.1, 24.35, .4, 3.8, DGR, 0, .08).box(-.8, -.6, .4, 3.8, DGR, 0, .08).box(2.4, 2.55, 3.4, 3.6, DARK, 0, .15).box(-.8, 24.4, 3.75, 3.92, WHITE, 0, .35)
    Wall(4230, 3).parking(.2, 5.5, 3.7, 5, CRM).box(0, 5.7, 3.7, 3.95, DGR, 0, .1).box(0, .2, 0, 3.7, DGR, 0, .1).box(5.5, 5.7, 0, 3.7, DGR, 0, .1); Wall(4230, 4).panel(0, 11.6, 0, 4, CRM); wins(Wall(4230, 0), 2, 2.8, ((3, 4.8, 1), (13, 14.8, 1)), glass='#7f8d92'); wins(Wall(4230, 1), 2, 2.8, ((4, 5.8), (12, 13.8), (22, 23.8)), glass='#7f8d92')
    # ---- 204: a small brick shop under three low gables, its yard behind a fence of tin and red-brown posts, a tarpaulin garage in the yard
    RB, PGR, POST = '#674741', '#a3b5a3', '#5f3b2e'; LOOK[204] = dict(c=RB, tr='#c9ccc6', rc='#77786a', s='brick', mt=None, e=2.65, tp=4.4); SIGNS[204, 4] = ['Sandpiper Marine & RV']
    w = Wall(204, 4).panel(0, 4.7, 0, 2.55, PGR, 'siding', .03).win(.75, 3.75, .95, 2.2, 1, 1, WHITE, '#7fa39d').sign(1.5, 3, 1.15, 1.95, .1).box(-.1, .05, 0, 2.55, '#c3cfc3', 0, .08).box(4.6, 4.75, 0, 2.55, '#c3cfc3', 0, .08); lamps(w, (.9, 3.3), 2.72, DARK, .2, .15)
    w = Wall(204, 3, 0, 0, 1.08).win(3.25, 4.3, .7, 2.3, 1, 1, WHITE, '#a3a792').door(5.75, 6.85, .15, 2.3, WHITE, 1).box(6.15, 6.45, .7, 1.2, '#27304a', .05, .1); Wall(204, 2).parking(.1, 3.7, 2.4, 4, '#4a4b48').box(0, 3.8, 2.4, 2.6, WHITE, 0, .15).rail(.1, 3.6, .1, 1.3, '#7d8284', .1)
    w = Wall(204, 6).box(0, 12, 2.45, 2.62, WHITE, 0, .2).box(-.9, 9.3, .1, 1.45, '#a3b6ba', 1.2, 1.26, 'metal').box(-.9, 9.3, 1.5, 2.05, '#5b4a40', 1.2, 1.26, 'siding').box(9.4, 10.7, .1, 2.1, '#6b655c', 1.2, 1.26, 'planks')
    for x in (-1.25, 1.35, 4.1, 6.75, 9.25): w.box(x, x + .22, 0, 2.5, POST, 1.15, 1.37)
    w = Wall(204, 7).box(8.1, 18.1, 2, 3.9, '#27332d', .1, .3).box(.75, 20.9, .1, 2, '#574c45', 1.4, 1.46, 'planks')
    for x in (.7, 3.5, 7.1, 10.5, 14, 17.6, 20.8): w.box(x, x + .22, 0, 2.15, POST, 1.35, 1.57)
    # ---- 4017: seven brick homes in a row, each with a green barrel awning over the door and a brown timber balcony; white boards at the back and the ends
    PBR, WSD, BLK, AWN, DECK = '#927f7b', '#c3c5c8', '#2f2e30', '#7fae9c', '#6b3f30'; LOOK[4017] = dict(c=WSD, mt='siding', tr='#3a3a3d', rc='#595d63', mo=None)
    w = Wall(4017, 0, 1.2, .7, 1.055, 1.12).panel(1.2, 37.05, .7, 5.3, PBR, 'brick', .04)
    for k in range(7):
        x = 1.9 + 5.13 * k; w.box(x - .1, x + 2.8, 3.05, 3.25, DECK, 0, 1.3).rail(x - .1, x + 2.8, 3.25, 4.2, DECK, 1.28).box(x, x + .14, .7, 3.05, DECK, 1.1, 1.25).box(x + 2.5, x + 2.64, .7, 3.05, DECK, 1.1, 1.25).win(x + .7, x + 2.2, 3.3, 5.05, 2, 1, WHITE, '#5c666b', .07).win(x + .55, x + 2.25, 1.35, 2.65, 4, 3, WHITE, '#6b757a', .07)
        x += 3.15; w.door(x + .5, x + 1.5, .7, 2.65, '#3a3736').skirt(x, x + 1.75, 2.65, 3.4, AWN, .95, x + .25, x + 1.5).box(x - .35, x - .2, 2.45, 2.65, '#c9a45c', .05, .2).box(x + .4, x + 1.6, .6, .7, '#b3b0a8', 0, .8)
    w = Wall(4017, 2, .3, .35, 1.22, 1.12); wins(w, 3.8, 4.85, [(a, a + 1.35, 2) for a in (2.95, 7.75, 12.4, 16.85, 21.2, 25.35, 29.35)], frame=BLK, glass='#6b757a'); wins(w, 1.45, 2.4, [(a, a + .95, 2) for a in (1.2, 6.1, 10.8, 15.4, 19.75, 23.95, 28)], frame=BLK, glass='#8d979b')
    for x in (4.1, 8.95, 13.55, 18, 22.25, 26.4, 30.35): w.door(x, x + .85, .35, 2.3, '#33363a').box(x - .35, x - .2, 2.1, 2.3, '#c9a45c', .02, .15)
    for x in (12.45, 21.25): w.box(x, x + .7, 1.15, 1.7, '#a9adad', 0, .2)
    w.box(16.35, 16.75, 1.5, 1.85, '#b03a3c', 0, .25)
    Wall(4017, 1).box(0, .16, .1, 5.3, BLK, 0, .06).box(10, 10.16, .1, 5.3, BLK, 0, .06)
    Wall(4017, 3).box(0, .16, .1, 5.3, BLK, 0, .06).box(10, 10.16, .1, 5.3, BLK, 0, .06).box(7.6, 8.9, .3, 1.9, WSD, 0, .5)
    # ---- 1290 with its upper storey 101290, and 1291: long low apartment houses of peach boards, garages with white doors under the brown upper floor
    PCH, BRB, GW = '#b0967f', '#8a6c52', '#c6c6c0'; LOOK[1290] = dict(c=PCH, mt='siding', sd=28, tr='#d6cdbd', rc='#86695a', s='panel', e=3.6); LOOK[1291] = dict(LOOK[1290], e=3.55); LOOK[101290] = dict(LOOK[1290], e=6.1, tp=6.1, flat=1)
    w = Wall(1290, 2, -1.5, .75, 1.21, 1.15).box(-1.5, 26, .5, 1, '#a39c90', 0, .05, 'concrete'); wins(w, 2, 3.15, ((1.3, 2.7, 2), (11, 12.4, 2), (14.4, 15.8, 2), (23.5, 24.8, 2)), glass='#6f7c80'); wins(w, 2.4, 3.15, ((5.6, 6.2, 1, 2), (7.2, 7.75, 1, 2), (18.6, 19.15, 1, 2), (20.1, 20.65, 1, 2)), glass='#5c666b')
    for x in (6.55, 17.35): w.box(x, x + .12, .6, 3.4, BRB, 0, .1)
    Wall(1290, 3, .9, .5, 1.3, 1.15).win(2.45, 3.15, 1.5, 2.65, 1, 1, WHITE, '#a9b8ba').win(5.35, 6.95, 1.5, 2.65, 1, 1, WHITE, '#a9c0c4'); wins(Wall(1290, 0), 1.3, 2.6, ((2.5, 4, 2), (8, 9.2, 2), (13, 14.5, 2), (19, 20.2, 2), (25, 26.5, 2)), glass='#8d9b9e')
    w = Wall(101290, 1, -.5, .75, 1.27, 1.15).eave(-.5, 15.5, .18, '#d6cdbd', .5, .4).box(-.5, 15.5, 2.55, 3.95, BRB, 0, .7, 'siding').panel(-.5, 15.5, 3.95, 5.6, BRB, 'planks', .04).box(-.5, 15.5, .3, 2.5, GW, 0, .06, 'planks').box(2.5, 5.6, .3, 2.5, '#b9b8b0', .06, .1, 'siding').win(3, 3.7, 1.8, 2.25, 3, 2, WHITE, '#4a5258', .12).box(4.3, 5.55, .35, 2.4, GW, .1, .14, 'planks').box(-.5, 15.5, .3, .8, '#a39c90', 0, .08, 'concrete')
    wins(w, 4.25, 5.15, ((.8, 2.2, 2), (6.5, 7.95, 2), (10.3, 11.7, 2), (13.4, 14.7, 2)), glass='#7f8c92', o=.08)
    for x in (-.5, 5.6, 8.6, 13.2, 15.35): w.box(x, x + .14, 2.55, 5.5, '#7a5d46', .02, .74 if 0 < x < 15 else .1)
    w = Wall(101290, 2, .9, .3, 1.2, 1.12).eave(.9, 5.1, .18, '#d6cdbd', .5, .4).door(1.35, 2.2, 3.5, 5.2, WHITE, 1).box(1.2, 3.3, 3.3, 3.5, DECK, 0, 1.4).rail(1.2, 3.3, 3.5, 4.45, DECK, 1.35).bar(3.3, 7.2, 3.35, .9, DECK, .25, 1).bar(3.3, 7.2, 4.4, 1.95, DECK, .08, 1.35).box(1.3, 1.5, 2.6, 3.3, DECK, 0, 1).box(5.8, 5.95, 0, 2.6, DECK, 1, 1.15)
    Wall(101290, 0).eave(0, 8.8, .18, '#d6cdbd', .5, .4); wins(Wall(101290, 5), 4.3, 5.4, ((1.5, 3, 2), (5, 6.4, 2), (9, 10.4, 2)), glass='#7f8c92').eave(0, 12, .18, '#d6cdbd', .5, .4)
    Wall(1291, 1, .15, .7).panel(.15, 9.85, .5, 2.5, GW, 'planks', .05).box(4.9, 5, .8, 2.45, '#8d8c84', .05, .08).box(7, 7.1, .8, 2.45, '#8d8c84', .05, .08); Wall(1291, 3, 3.3, .5, 1.45, 1.2).win(4.2, 5.55, 1.4, 2.5, 2, 1, WHITE, '#6f7c80').win(7.65, 8.3, 1.4, 2.5, 1, 1, WHITE, '#a9c0c4').box(8.3, 8.42, .5, 2.6, '#d6cdbd', .02, .1)
    for e in (0, 2): wins(Wall(1291, e), 1.35, 2.6, ((3, 4.6, 2), (8.4, 9.1), (10.6, 11.3), (15, 16.6, 2), (20, 21.6, 2), (25.6, 26.3), (27.8, 28.5), (33, 34.6, 2)), glass='#6f7c80')
    # ---- 17 with its hall: the grade school of 1920s brick: two gabled wings with arched windows, rows of tall white windows between, the entrance under a white arch
    BRK, WT = '#7f5a4d', '#dcdcd6'; LOOK[17] = dict(c=BRK, tr=WT, rc='#7b7d80', rest=1); SIGNS[17, 31] = ['Elementary School']
    for i in (100017, 200017, 300017): LOOK[i] = dict(c=BRK, tr=WT, rc='#7b7d80')
    LOOK[100017].update(e=8.2); LOOK[200017].update(e=8); LOOK[300017].update(e=6)
    w = Wall(17, 31, 2.2, 0, 1.14, 1.14)
    for a, b, c in ((2.2, 5.7, 9.4), (31.8, 35.35, 38.95)):       # the wings' gables stand up over the roof, with white stones at the shoulders
        for k in range(9): t = k / 9; w.box(a + .7 + (b - a - .7) * t, c - .7 - (c - b - .7) * t, 4.55 + 1.75 * t, 4.55 + 1.75 * (k + 1) / 9, BRK, -.35, .06, 'brick')
        w.bar(a + .7, b, 4.6, 6.38, WT, .14, .1).bar(b, c - .7, 6.38, 4.6, WT, .14, .1).box(a, a + .85, 4.5, 4.95, WT, -.2, .14).box(c - .85, c, 4.5, 4.95, WT, -.2, .14).arch(b - .75, b + .7, 1.4, 3.85, WT, '#7d8589', .7, .05).box(b - .85, b + .8, 1.25, 1.4, WT, 0, .12)
        for h in (2, 2.6, 3.15): w.box(b - .6, b + .55, h, h + .06, WT, .06, .1)
        for x in (-.32, 0, .3): w.box(b + x - .03, b + x + .03, 1.4, 3.7, WT, .06, .1)
    for L in ((11.3, 12.6, 13.9, 15.25, 16.6), (23.3, 24.65, 25.95, 27.3, 28.65)): wins(w, 1.35, 3.6, [(a, a + 1.15, 4, 5) for a in L], frame=WT, glass='#8a9396')
    wins(w, 1.35, 3.6, ((9.75, 10.3, 2, 5), (30.6, 31.15, 2, 5)), frame=WT, glass='#8a9396').box(9.4, 18.6, 3.7, 3.9, '#5b4a42', 0, .75).box(9.4, 18.6, 3.9, 4, WT, 0, .85).box(22.8, 31.8, 3.7, 3.9, '#5b4a42', 0, .75).box(22.8, 31.8, 3.9, 4, WT, 0, .85)
    for x in (10.75, 22.95, 30.1): w.box(x, x + .12, 0, 3.8, WT, 0, .12)
    w.box(18.6, 22.8, 0, 4.6, BRK, 0, .5, 'brick').box(18.4, 19.1, 4.55, 4.85, WT, .4, .65).box(22.3, 23, 4.55, 4.85, WT, .4, .65)
    for k in range(12): t0, t1 = math.pi * k / 12, math.pi * (k + 1) / 12; w.bar(20.7 - 1.75 * math.cos(t0), 20.7 - 1.75 * math.cos(t1), 4.7 + .62 * math.sin(t0), 4.7 + .62 * math.sin(t1), WT, .2, .55).box(20.7 - 1.75 * math.cos(t0) if k < 6 else 20.7 - 1.75 * math.cos(t1) - .46, 20.7 - 1.75 * math.cos(t1) if k >= 6 else 20.7 - 1.75 * math.cos(t0) + .46, 4.55, 4.65 + .58 * math.sin(min(t0, t1) if k < 6 else t1), BRK, -.2, .5, 'brick')
    w.arch(19.6, 21.9, .1, 3.75, '#6f4840', '#33302f', 1.1, .52).sign(19.5, 21.9, 3.95, 4.35, .56).box(20.6, 20.85, 2.55, 2.85, '#e8dcb0', .55, .75)
    w.box(20, 20.74, .15, 2.35, WT, .53, .57).box(20.78, 21.5, .15, 2.35, WT, .53, .57).box(20.12, 20.62, 1.1, 2.2, '#5c666b', .57, .58).box(20.9, 21.38, 1.1, 2.2, '#5c666b', .57, .58)
    # ---- 1587: a cream school building with a deep roof edge and narrow windows, brown steps to the door
    CRE, FAS = '#a9977f', '#b3a288'; LOOK[1587] = dict(c=CRE, mt='siding', tr=FAS, rc='#6f7164', s='panel', e=3.4, tp=3.4, flat=1); G = dict(frame='#8d8472', glass='#8fa3a6')
    w = Wall(1587, 2, 2, .35, 1.24, 1.1).eave(2, 13.1, .55, FAS, 1.2, 1).box(2, 13.1, .35, .9, '#a09c92', 0, .05, 'concrete'); wins(w, 1.65, 3, ((3.2, 3.6), (5.6, 5.95), (9.35, 9.7), (11.6, 11.95)), **G).door(6.5, 7.3, .95, 3, '#4a3c34').box(5.95, 7.6, .35, .95, '#5b4639', 0, 1.3, 'siding').rail(5.95, 7.6, .95, 1.9, '#5b4639', 1.25).bar(7.6, 8.6, .9, .4, '#5b4639', .2, 1).bar(7.6, 8.6, 1.9, 1.2, '#5b4639', .09, 1.2)
    w = Wall(1587, 1, 1.6, .95, 1.13, 1.05).eave(1.6, 14, .55, FAS, 1.2, 1).box(1.6, 14, .7, 1.2, '#a09c92', 0, .05, 'concrete'); wins(w, 2, 3.6, ((4.1, 4.5), (5.8, 6.2), (9.2, 9.6), (10.9, 11.3)), **G)
    w = Wall(1587, 3, -1.8, .35, .98, 1.1).eave(-1.8, 12.5, .55, FAS, 1.2, 1).box(-1.8, 12.5, .35, .85, '#a09c92', 0, .05, 'concrete'); wins(w, 1.65, 3.1, ((-1.35, -1), (-.2, .15), (3.2, 3.6), (4.75, 5.15), (7.95, 8.35), (9.55, 9.95)), **G); wins(Wall(1587, 0).eave(0, 13.8, .55, FAS, 1.2, 1), 1.5, 3, ((2, 2.45), (4.5, 4.95), (9, 9.45), (11.4, 11.85)), **G)


def valley(Wall):
    """The Valley Street end of downtown's south edge, and the apartment blocks on the slope above it."""
    # ---- 3886 and its parts: a tall hall of yellow boards with blue edges, a false front that steps up in the middle, dark brackets under its cornices, a timber porch behind
    YEL, BLUE, PALE, RED = '#c0b28a', '#3d5190', '#86a2c4', '#a83a30'; LOOK[3886] = dict(mo=None, c=YEL, mt='siding', s='panel', sd=28, tr=YEL, rc='#6b6f70', e=12.3); LOOK[203886] = dict(mo=None, c=YEL, mt='siding', s='panel', sd=28, tr=BLUE, rc='#6b6f70', e=11, flat=1); LOOK[103886] = dict(mo=None, c='#6d5a45', mt='siding', s='panel', tr='#4a4036', rc='#54585a', e=7.4, flat=1)
    w = Wall(3886, 0, -.5, -1, 1.154); SIGNS[3886, 0] = ['Madrona Tattoo']
    w.box(-.5, 11.8, 7.7, 9.05, YEL, -.3, .1, 'siding').box(2.8, 8.4, 9, 10.6, YEL, -.3, .1, 'siding')
    for a, b, h in ((-.7, 2.9, 8.95), (8.3, 12, 8.95), (2.6, 8.6, 10.5)):
        w.box(a, b, h + .12, h + .32, '#2c3a5e', -.1, .55).box(a, b, h - .25, h + .12, BLUE, -.1, .2)
        for x in ((a + .15, (a + b) / 2, b - .3) if b - a > 3 else (a + .15, b - .3)): w.box(x, x + .15, h - .3, h + .12, '#2c3a5e', 0, .45)
    w.box(4.6, 6.8, 7.75, 8.95, PALE, 0, .16).box(-.5, 11.8, 3, 3.2, BLUE, 0, .06).box(-.5, -.3, -1, 9, BLUE, 0, .08).box(11.6, 11.8, -1, 9, BLUE, 0, .08).box(-.5, 11.8, -1, -.82, BLUE, 0, .06)
    for a in (1.1, 5.3, 9.4): w.box(a - .13, a + 1.13, 4.15, 6.6, PALE, 0, .05).win(a, a + 1, 4.3, 6.4, 1, 2, '#33405c', '#3f474b', .07).box(a - .2, a + 1.2, 6.55, 6.7, BLUE, 0, .12)
    w.box(.5, 3.9, -.75, .92, BLUE, 0, .05).win(.6, 1.75, -.6, .8, 1, 1, BLUE, '#8b9094', .07).door(1.85, 2.7, -.9, .85, '#7d2f2c', 1).win(2.8, 3.8, -.6, .8, 1, 1, BLUE, '#8b9094', .07)
    w.box(4.2, 5.9, -1, 1.35, BLUE, 0, .05).panel(4.35, 5.75, -1, 1.22, '#3b2f2a', o=.06).door(4.65, 5.45, -.95, 1.1, RED, 1).box(6.2, 9.65, -.5, 1, BLUE, 0, .05).win(6.3, 7.4, -.4, .9, 4, 4, '#b8bcbc', '#6d7780', .07).door(7.5, 8.4, -.95, .95, RED).win(8.5, 9.55, -.4, .9, 4, 4, '#b8bcbc', '#6d7780', .07).sign(10, 11.4, -.2, 1, .06)
    lamps(w, (2.2, 7.9), 1.6, WHITE, .3, .15); w.box(.2, .3, 1.6, 2.6, BLACK, 0, .9).box(.2, .3, 1.7, 2.1, BLACK, .4, .8)
    w = Wall(203886, 0, 0, 0).box(0, 2, 7, 7.5, '#2c3a5e', 0, .5).box(0, 2, 6.9, 7.1, BLUE, 0, .2).box(0, .2, 0, 7, BLUE, 0, .06).box(1.8, 2, 0, 7, BLUE, 0, .06).box(0, 2, 3.9, 4.1, BLUE, 0, .06).panel(.35, 1.75, 0, 3.8, '#4b453a').door(.5, 1.25, .1, 2.2, RED, 1).win(.5, 1.25, 2.4, 3.3, 1, 1, BLUE)
    w = Wall(203886, 3)
    for a in (3.2, 8, 12): w.box(a - .13, a + 1.13, 7.6, 10.1, PALE, 0, .05).win(a, a + 1, 7.8, 9.9, 1, 2, '#33405c', '#3f474b', .07)
    w = Wall(3886, 1).box(0, 25.2, 3.9, 4.1, BLUE, 0, .05).box(0, .2, 0, 12.2, BLUE, 0, .07).box(25, 25.2, 0, 12.2, BLUE, 0, .07)
    for a in (1.6, 5.6, 8.2, 12.4, 15, 19.2, 22.2): w.box(a - .13, a + 1.13, 7.4, 9.6, PALE, 0, .05).win(a, a + 1, 7.55, 9.45, 1, 2, '#33405c', '#3f474b', .07)
    for a in (1.4, 5, 7, 10.5, 12.6, 15.8, 18, 21.5): w.box(a - .12, a + 1.42, 4.6, 6, PALE, 0, .05).win(a, a + 1.3, 4.75, 5.85, 2, 1, WHITE, '#69747a', .07)
    for a in (14, 18.5, 21.5): w.box(a - .12, a + 1.42, 1.5, 2.9, PALE, 0, .05).win(a, a + 1.3, 1.65, 2.75, 2, 1, WHITE, '#69747a', .07)
    w = Wall(3886, 4, 0, 0)
    for a in (1.5, 5.4, 9, 20): w.box(a - .13, a + 1.13, 7.4, 9.6, PALE, 0, .05).win(a, a + 1, 7.55, 9.45, 1, 2, '#33405c', '#3f474b', .07)
    w = Wall(3886, 2, 0, .3).panel(0, 8, -.3, 3.4, '#d6d4ca', 'siding').box(0, 8, 3.4, 3.75, BLUE, 0, .06).box(0, .2, 0, 12, BLUE, 0, .07)
    for a, b, lo, hi in ((1.7, 2.9, 9, 11), (6.3, 7.4, 9, 11), (.9, 1.8, 4.8, 6.3), (4.4, 5.4, 4.8, 6.3)): w.box(a - .13, b + .13, lo - .15, hi + .15, PALE, 0, .05).win(a, b, lo, hi, 1, 2, '#33405c', '#3f474b', .07)
    w.box(1.3, 3.2, .9, 3.2, WHITE, 0, .05).panel(1.4, 3.1, 1, 3.05, '#8a8d8c', 'planks', .06)
    w = Wall(103886, 2).panel(0, 6.2, 0, 7.3, '#4a4037')
    for h in (3.7, 7.2): w.box(0, 6.2, h, h + .25, '#6d5a45', 0, 1.6).rail(0, 6.2, h + .25, h + 1.25, '#6d5a45', 1.55)
    for x in (0, 3, 6): w.box(x, x + .18, 0, 7.3, '#6d5a45', 1.4, 1.58)
    w.bar(.3, 2.9, .2, 3.7, '#6d5a45', .25, 1.2).door(3.6, 4.5, 4, 6, BLUE, 1)
    # ---- 3993: apartments in white stucco: black window frames, a red tile roof edge and yellow doors to the street, three rows of windows behind
    ST, FR, YD, TILE = '#d9dad5', '#1f2224', '#c99a2a', '#9c5138'; LOOK[3993] = dict(mo=None, c=ST, mt='stucco', tr='#8f9390', e=10.5, flat=1); GP = '#7b8488'
    w = Wall(3993, 2, -.8, -1, .957)
    w.box(-1, 15.7, 6.3, 6.5, '#4b3a31', 0, .85).skirt(-1, 15.7, 6.5, 7.35, TILE, .9, -.8, 15.5)
    for a in (-.8, 14.9):
        for k in range(12): w.box(a, a + (.62 if k % 2 else .45), -1 + k * .62, -.45 + k * .62, '#9a9c9a', 0, .05)
    for a in (.6, 4.6, 8.5, 12.5): w.win(a, a + 2.05, 3, 4.8, 2, 2, FR, GP)
    w.win(-.2, 4.8, -.8, 1.5, 4, 2, FR, '#59615f').panel(5.1, 7.7, -1, 1.65, '#8b8d8b', o=.05).door(5.6, 6.35, -.95, 1.2, YD, 1).door(6.45, 7.2, -.95, 1.2, YD, 1).win(8.1, 10.2, -.6, 1.3, 2, 2, FR, '#59615f').door(10.45, 11.3, -.95, 1.2, YD, 1).win(12.7, 14.7, -.5, 1.3, 2, 2, FR, '#59615f'); lamps(w, (5.2, 7.8), 1.75, BLACK, .16, .25)
    w = Wall(3993, 8, 0, .4)
    wins(w, 8.3, 9.8, ((.5, 2.6, 2), (3.6, 5.7, 2), (7.3, 8.4), (9.8, 11.9, 2), (13.1, 15.2, 2)), frame=FR, glass=GP); wins(w, 5, 6.8, ((1, 3, 2), (4.2, 5.4), (7.5, 8.2), (10.3, 11.5), (12.5, 14.5, 2)), frame=FR, glass=GP)
    w.win(1.5, 2.7, 1.7, 3.5, 1, 1, FR, GP).box(8.5, 9.4, 1.4, 2.4, '#8b8f90', 0, .2)
    for a, b in ((4.4, 5.3), (9.55, 10.5), (13, 14)): w.box(a - .1, b + .1, .75, 3.1, FR, 0, .04).door(a, b, .8, 3, YD, 1)
    w = Wall(3993, 7, 0, .5); wins(w, 7.9, 9.6, ((2.4, 4.4, 2), (6.5, 8.4, 2)), frame=FR, glass=GP); wins(w, 4.6, 6.3, ((2.3, 4.2, 2), (6.8, 7.9)), frame=FR, glass=GP).win(1, 2.6, 1.8, 3.3, 2, 1, FR, GP).door(4.8, 5.7, .5, 2.6, YD, 1)
    w = Wall(3993, 9, 0, .8); wins(w, 9, 11, ((.4, 1.8, 2), (7.2, 8.4, 2)), frame=FR, glass=GP); wins(w, 5.2, 7.2, ((.2, 1.1), (3.3, 4.6), (7.3, 8.4, 2)), frame=FR, glass=GP).win(3.3, 4.6, 2, 3.7, 1, 1, FR, GP).door(.3, 1.2, 1, 3.1, YD, 1)
    for e, L in ((1, 8.7), (3, 9.3), (5, 10), (11, 11.1)):
        w = Wall(3993, e); wins(w, 7.6, 9.3, ((1, 2.9, 2), (L - 3, L - 1.1, 2)), frame=FR, glass=GP); wins(w, 4.4, 6.1, ((1, 2.9, 2), (L - 3, L - 1.1, 2)), frame=FR, glass=GP)
    # ---- 3944: a hall of cream-grey ribbed steel on a concrete foot, a blue-grey shutter and a ramp to the street
    CR = '#a2a9ac'; LOOK[3944] = dict(c=CR, mt='planks', s='industrial', tr='#4a5054', rc='#a7a9a6', e=7.2, ridge=7.9, hip=0)
    w = Wall(3944, 1).panel(0, 15.6, 0, 1, '#8f8d86', 'concrete').box(.35, 4.35, 1, 5.55, WHITE, 0, .05).panel(.5, 4.2, 1, 5.4, '#71808c', 'siding', .06).box(0, 7.6, 0, 1, '#9a9890', 0, 1.8, 'concrete').rail(3.4, 7.6, 1, 2, '#c9cac6', 1.75).door(4.9, 5.8, 1.05, 3.2, WHITE).box(6.1, 7, 3, 3.8, '#8b8f90', 0, .25).box(6.5, 6.6, 3.8, 7, '#8b8f90', 0, .1).win(11.6, 12.2, 2.8, 3.4).win(14.1, 14.7, 2.8, 3.4)
    w = Wall(3944, 0).panel(0, 24.9, 0, 1, '#8f8d86', 'concrete'); lamps(w, (6, 19), 6, '#c9c6bd', .3, .25)
    w = Wall(3944, 2).panel(0, 24.9, 0, .6, '#8f8d86', 'concrete').panel(13.8, 17.2, .1, 4.3, '#8a8e90', 'siding').panel(20.9, 24, .1, 4.3, '#8a8e90', 'siding'); lamps(w, (6.7,), 5, '#c9c6bd', .3, .25); Wall(3944, 3).panel(0, 15.6, 0, 1, '#8f8d86', 'concrete')
    # ---- 1441: a blue-grey steel hall with white trim: two garage doors, a row of shop windows and doors on its long side
    LOOK[1441] = dict(c='#49555f', mt='planks', s='industrial', tr=WHITE, rc='#aeb0ae', ro=None); SIGNS[1441, 3] = ['Osprey Fitness']
    w = Wall(1441, 3, -.1, 0, 1.04).box(.05, 5.75, 0, 3.95, WHITE, 0, .05).panel(.2, 5.6, .1, 3.8, '#d2d4d2', 'siding', .06).door(8.4, 9.3, .05, 2.2, WHITE, 1).box(11.95, 17.45, 0, 4.05, WHITE, 0, .05).panel(12.1, 17.3, .05, 3.9, '#d2d4d2', 'siding', .06).sign(18.8, 21.1, 3.1, 4.2, .06)
    w.win(18.2, 19.7, 1.2, 2.4, 2).win(20.3, 21.7, 1.2, 2.4, 2).door(22.3, 23.2, .1, 2.3, WHITE, 1).door(25.2, 26.15, .1, 2.4, WHITE).win(26.9, 28.2, 1.4, 2.6, 2); lamps(w, (10.6, 24.3), 3.3, WHITE, .25, .2)
    w = Wall(1441, 0, -.3).door(10.6, 11.5, 0, 1.95, '#c9cac6').box(2.1, 3, 0, .8, '#b9bbb8', .1, .5); lamps(w, (3.7, 12.8), 3.4, WHITE, .25, .2)
    w = Wall(1441, 2, 1.1).box(1.1, 17.5, 3.6, 4.2, '#d6cfbb', 0, .04).door(10.8, 11.6, .3, 2.2, WHITE).box(12.6, 12.68, 0, 5, '#b9bbb8', 0, .08).box(10.8, 11.3, 5, 6.4, '#a7aaa8', 0, .5); lamps(w, (4.5, 13.5), 3.2, WHITE, .25, .2); Wall(1441, 1).door(4, 4.9, 0, 2.1, WHITE)
    # ---- 384: a dark green-grey shop under a front gable, cream timbers laid over its boards
    GG, CT = '#434d4b', '#c4b391'; LOOK[384] = dict(c=GG, mt='siding', tr=CT, rc='#5e6466'); SIGNS[384, 0] = ['Tidewater Boutique']
    w = Wall(384, 0, 2.1, 1.2, 1.333).box(2.1, 13.8, 3.5, 3.66, CT, 0, .07).box(2.1, 6.5, 1.65, 1.8, CT, 0, .06).box(2.1, 13.8, 4.35, 4.5, CT, 0, .07)
    for x in (2.1, 3.7, 5.6, 6.5, 8.05, 9.6, 11.4, 12.3, 13.66): w.box(x, x + .14, 1.2, 4.4, CT, 0, .065)
    for x in (3.7, 5, 6.5, 8.05, 9.6, 11, 12.3): w.box(x, x + .14, 4.4, 7.85 - abs(x - 7.95) * .41, CT, 0, .065)
    w.win(3.9, 5.5, 1.9, 3.4, 2, 1, CT, '#50595a').win(8.2, 8.8, 1.6, 3.3, 1, 1, CT, '#50595a').win(8.85, 9.5, 2.95, 3.3, 1, 1, CT, '#50595a').door(8.85, 9.5, 1.3, 2.9, '#6d2f2c', 1).win(11.6, 12.2, 1.7, 3.3, 1, 1, CT, '#50595a').sign(6.7, 7.95, 2.3, 3.2, .07)
    w = Wall(384, 1).box(0, .2, 0, 3.2, CT, 0, .06).win(3, 4.6, 1, 2.3, 2, 1, CT).win(9, 10.6, 1, 2.3, 2, 1, CT); lamps(w, (7,), 2.5)
    w = Wall(384, 2)
    for a in (4.4, 8.6, 12.4): w.box(a - .15, a + 1.65, 1.2, 2.75, CT, 0, .05).win(a, a + 1.5, 1.35, 2.6, 2, 1, WHITE, '#5d676a', .07)
    # ---- 4022: offices in tan boards over brick: an upper floor that leans out over a recessed row of windows, cars under the back, a glazed porch to the street
    TAN, BRK, DK = '#94846a', '#775243', '#2c3032'; LOOK[4022] = dict(mo=None, c=TAN, mt='siding', sd=18, s='panel', tr='#3c4648', rc='#90958f', e=10.0, flat=1); SIGNS[4022, 2] = ['Sitka Beauty Studio']; GO = '#7d8d96'
    w = Wall(4022, 0, .1, 1.1, 1.01)
    for a, b in ((1.8, 7), (7.9, 11.5), (14, 19.4), (20.1, 25.6), (26.3, 30.2)): w.parking(a, b, 3.25, 5, '#4a3f38')
    w.box(.1, 33.3, 9.9, 11.8, TAN, 0, .9, 'siding').box(.1, 33.3, 11.72, 11.9, '#3c4648', 0, .95).box(.1, 33.3, 6.85, 8.55, TAN, 0, .65, 'siding').box(.1, 33.3, 3.25, 3.4, '#5a4f42', 0, .1).panel(.1, 33.3, 8.55, 9.9, DK)
    for x in (1.2, 7.15, 13.35, 19.5, 25.7, 32.2): w.box(x, x + .6, 1.1, 6.85, BRK, 0, .5, 'brick')
    for x in (.1, 6.4, 13.05, 19.65, 26.35, 33.05): w.box(x, x + .25, 8.3, 9.95, TAN, 0, .85, 'siding')
    wins(w, 8.6, 9.6, ((1.6, 3.7, 3), (4.1, 6.4, 3), (7.7, 10.1, 3), (10.4, 13, 4), (13.8, 16.5, 4), (16.8, 19.6, 4), (20, 22.8, 4), (23.2, 25.9, 4), (26.7, 29.3, 4), (29.7, 32.1, 4)), frame=DK, glass=GO, o=.07); wins(w, 4.7, 6, ((8, 9.1, 2), (9.8, 11, 2), (12.7, 13.25), (14.05, 14.55), (18.95, 19.45), (20.15, 20.65), (22.8, 23.3), (24.4, 25.5, 2), (31.2, 31.7)), frame='#6b5b48', glass='#59605c')
    w.panel(11.5, 13.3, 1.1, 3.25, BRK, 'brick', .04).door(12.1, 13.2, 1.1, 2.95, DK, 1).box(11, 11.55, 1.6, 2.6, '#c6b795', .3, .6)
    w = Wall(4022, 2, 6.4, 1).box(6.4, 40, 7.9, 9.8, TAN, 0, .8, 'siding').box(6.4, 40, 9.75, 9.95, '#3c4648', 0, .85).box(6.4, 40, 5, 6.55, TAN, 0, .5, 'siding').panel(6.4, 40, 6.55, 7.9, DK).panel(6.4, 40, 1, 5, BRK, 'brick')
    wins(w, 6.65, 7.75, ((8.2, 10.6, 4), (11, 13.7, 4), (14.9, 17, 3), (17.3, 20, 4), (20.4, 22.3, 3), (22.7, 24.1, 2), (35, 37.4, 4), (37.7, 39.6, 3)), frame=DK, glass=GO, o=.07); wins(w, 3, 4.4, ((13.3, 13.85), (14.5, 15), (15.6, 16.1), (17.1, 17.6)), frame=DK, glass='#59605c')
    for x in (7, 13.6, 20.2): w.box(x, x + .25, 6.5, 7.95, TAN, 0, .75, 'siding')
    w.box(25, 34.6, 1, 6.95, TAN, 0, 1.3, 'siding').skirt(24.9, 34.7, 6.95, 9.7, '#b4c3ca', 1.35, 26.4, 33.4).win(26.1, 32, 5.3, 6.9, 9, 1, DK, GO, 1.32).win(32.4, 34.3, 5.3, 6.9, 3, 1, DK, GO, 1.32).win(26.1, 32, 2, 4, 6, 1, DK, '#3a4142', 1.32).panel(32.3, 34.3, 1.6, 4.9, '#3a3630', o=1.32).door(32.8, 33.8, 1.6, 3.9, DK, 1).sign(28, 30.5, 4.25, 5.1, 1.36).box(26.6, 29.8, 8.6, 9.95, BRK, .1, .7, 'brick')
    w = Wall(4022, 3, 1.5, 1, 1.07).box(1.4, 16.9, 6, 9.2, TAN, 0, .6, 'siding').box(1.4, 16.9, 9.1, 9.3, '#3c4648', 0, .65).panel(1.4, 15, 1, 6, BRK, 'brick').box(7.1, 7.5, 1, 4.7, TAN, 0, 1.3, 'siding').box(9.8, 10.2, 1, 4.7, TAN, 0, 1.3, 'siding').panel(7.5, 9.8, 1, 4.5, '#5d5344').door(8.3, 9.3, 1.9, 4, '#4a4238', 1).skirt(7, 10.3, 4.5, 5.6, '#a9b6ba', 1.35, 7.3, 10)
    for k in range(4): w.box(7.5, 9.8, 1, 1.9 - k * .22, '#8f8c85', 0, .4 + k * .3, 'concrete')
    w.box(3.9, 4.7, 6.5, 7.3, '#8e9a9b', .6, .65).box(3.1, 3.3, 8.75, 8.95, BLACK, .6, .75).box(15, 15.2, 8.75, 8.95, BLACK, .6, .75)
    w = Wall(4022, 1).box(0, 16.5, 8.4, 10.7, TAN, 0, .6, 'siding').box(0, 16.5, 10.6, 10.8, '#3c4648', 0, .65).panel(1.5, 15, 0, 5.5, BRK, 'brick')
    # ---- 4027 and its parts: a brick shop, two floors at the back with a timber deck, a cream stucco end, and to the street a low green shop under a deep tin skirt
    BR2, CRM, GRB, GRT = '#7a4636', '#d3cdb6', '#8a9384', '#1f5247'; LOOK[4027] = dict(c=BR2, mt=None, s='brick', tr='#5a5450', e=6.6, flat=1); LOOK[104027] = dict(c=CRM, mt='stucco', s='panel', tr='#4a4a46', e=7.3, flat=1); LOOK[204027] = dict(c=GRB, mt='siding', s='store', tr=GRT, e=6.6, flat=1); SIGNS[204027, 2] = ['Snowcap Fish & Chips', 'Pebble Cafe']
    DECK = '#5b5147'
    def arched(w, a, b, lo, hi): w.box(a - .1, b + .1, lo - .1, hi, WHITE, 0, .05).arch(a - .1, b + .1, hi, hi + .3, WHITE, WHITE, .25).win(a, b, lo, hi - .05, 2 if b - a > 1 else 1, 1, WHITE, '#5d6568', .07)
    w = Wall(4027, 0, 0, .5).panel(0, .85, .5, 3.4, '#8f8d86').door(1, 3.6, .55, 3, '#33363a').panel(3.6, 4.4, .5, 3.4, '#b5b3ab').box(0, 5.6, 3.4, 3.6, DECK, 0, 1.7).rail(0, 5.6, 3.6, 4.65, DECK, 1.65)
    for x in (.05, 4.5): w.box(x, x + .2, .5, 3.4, DECK, 1.45, 1.65)
    arched(w, 1.9, 2.7, 4.6, 5.75); arched(w, 3.7, 5, 5.2, 5.8); lamps(w, (1, 5.3), 6, WHITE, .2, .15)
    w = Wall(4027, 2, 0, .5).box(0, 1.8, 3.4, 3.6, DECK, 0, 1.7).rail(0, 1.8, 3.6, 4.65, DECK, 1.65).bar(-.2, 2.6, 3.5, .6, DECK, .3, 1.3).door(1.2, 2.2, .55, 2.8, '#33363a'); arched(w, 1.1, 1.8, 4.9, 5.8)
    w = Wall(104027, 0, 4, .5).win(5.6, 6.7, 4.6, 5.8, 1, 2, WHITE).box(5.25, 5.5, 4.5, 5.9, WHITE, 0, .06).box(6.8, 7.05, 4.5, 5.9, WHITE, 0, .06).box(3.95, 8.6, 3.35, 3.5, '#b9b39c', 0, .06).door(4.65, 5.5, .55, 2.6, '#4a5054', 1).box(5.7, 7.65, .5, 3.2, WHITE, 0, .05).panel(5.8, 7.55, .5, 3.1, '#3a3f42', o=.06).win(5.8, 7.55, 1.1, 2.1, 2, 1, WHITE, '#a9aea8', .08).box(3.95, 4.4, 1.4, 2.6, '#8b8f90', 0, .25).box(5, 5.25, 6, 6.35, DARK, 0, .1).box(8.35, 8.45, 1, 7.4, '#c9c6b4', 0, .1)
    Wall(4027, 7).win(12.5, 13.6, 4.3, 5.6, 1, 2, WHITE); w = Wall(4027, 6); arched(w, .8, 2.1, 1.2, 2.5); arched(w, 4, 5.3, 1.2, 2.5)
    w = Wall(204027, 2).skirt(-.1, 8.15, 2.35, 3.4, GRT, 1.1, .1, 7.9).box(0, 8, 3.3, 3.5, GRT, 0, .2); Wall(204027, 1).panel(0, 8.7, 0, 9, '#2a5e54', 'planks')
    w.box(1, 2.6, .1, 2.2, WHITE, 0, .05).win(1.05, 1.4, .8, 2.1, o=.07).door(1.5, 2.1, .1, 2.1, WHITE, 1).win(2.2, 2.55, .8, 2.1, o=.07).win(3.6, 5, .9, 2.1, 1, 1, WHITE, '#6f7c78').box(5.4, 6.3, .1, 2.2, WHITE, 0, .05).door(5.5, 6.2, .1, 2.1, WHITE, 1).box(6.8, 7.7, .1, 2.2, WHITE, 0, .05).win(6.9, 7.6, .3, 2.1, 1, 1, WHITE, '#b9c0bd', .07).sign(2.7, 4.5, 2.6, 3.15, 1).sign(5.2, 7, 2.6, 3.15, 1)
    # ---- 4018: apartments above the street in blue-grey shingle: a false front with a curved top, white windows in fours, a porch between two flights of stairs
    GB = '#8a9298'; LOOK[4018] = dict(mo=None, c=GB, mt='shingle', s='house', tr='#5c6566', rc='#929187', e=9.2, flat=1)
    w = Wall(4018, 4, .4, 1.1, 1.02).box(.1, 14.8, 8.9, 9.25, '#55625f', 0, .5).box(.1, 14.8, 9.2, 9.4, '#49544f', 0, .6)
    for k in range(26): w.box(.5 + k * .56, .66 + k * .56, 8.65, 8.95, '#55625f', 0, .4)
    w.gable(4.2, 11.2, 9.4, 9.9, GB, 7.7, .3, '#55625f', '#55625f').box(6.3, 9, 9.4, 10.1, GB, 0, .12).arch(6.9, 8.5, 10.1, 10.55, GB, GB, .4)
    for a, b, lo, hi in ((1.5, 5.4, 6.3, 7.75), (9.9, 13.5, 6.2, 7.65), (1.5, 5.4, 3.5, 5), (9.9, 13.5, 3.5, 4.9)): w.box(a - .12, b + .12, lo - .12, hi + .12, WHITE, 0, .05).win(a, b, lo, hi, 4, 2, WHITE, '#5d676d', .07)
    w.box(6.7, 8.5, 6.15, 7.8, WHITE, 0, .05).win(6.8, 8.4, 6.25, 7.65, 2, 2, WHITE, '#5d676d', .07).box(5.3, 9.3, 5.55, 5.8, '#55625f', 0, 1.7).box(5.5, 5.75, 3.4, 5.6, WHITE, 1.35, 1.6).box(8.85, 9.1, 3.4, 5.6, WHITE, 1.35, 1.6).panel(6.8, 8.4, 3.2, 5.1, '#4a4c4c').door(7.6, 8.25, 3.2, 4.6, '#8b8f90', 1).box(5.3, 9.3, 1.1, 3.2, GB, 0, 1.6, 'shingle').bar(3, 5.4, 1.6, 3.6, WHITE, .1, 1.5).bar(9.2, 11.6, 3.6, 1.6, WHITE, .1, 1.5)
    for a in (9.6, 11.4, 13): w.win(a, a + 1.3, 1.7, 2.9, 2, 1, WHITE, '#5d676d')
    w.rail(9.3, 14.6, 1.1, 2, WHITE, 1.5).box(9.2, 14.8, 3.1, 3.25, '#55625f', 0, .15)
    for e, L in ((0, 12.1), (1, 21.7), (3, 5.3), (5, 27)):
        w = Wall(4018, e).box(0, L, 7.85, 8.15, '#55625f', 0, .3); n = max(1, int(L // 3.6)); wins(w, 5.7, 7, [((k + .5) * L / n - .6, (k + .5) * L / n + .6, 2) for k in range(n)], glass='#5d676d'); wins(w, 2.9, 4.2, [((k + .5) * L / n - .6, (k + .5) * L / n + .6, 2) for k in range(n)], glass='#5d676d'); wins(w, .6, 1.6, [((k + .5) * L / n - .6, (k + .5) * L / n + .6, 2) for k in range(n)], glass='#5d676d')
    # ---- 181: a light blue hall under a low gable, blue doors, a gabled porch, brown ramps with rails
    LB, BL, RW = '#8fb1bd', '#3b719b', '#6b4433'; LOOK[181] = dict(c=LB, mt='siding', s='panel', tr=BL, rc='#6f7577'); SIGNS[181, 7] = ['Otter Fitness Studio']
    Wall(181, 0).rail(0, 5.4, .3, 1.3, RW, 1.2).box(0, 5.4, .15, .35, RW, 0, 1.25)
    w = Wall(181, 1).door(3.05, 4.05, .5, 2.9, BL).skirt(-.3, 6.9, 3.1, 3.4, '#6f7577', .5, 0, 6.6).gable(.1, 5.7, 3.15, 4.3, LB, 2.9, .5, '#6f7577', BL).rail(0, 5, .5, 1.5, RW, 1.3).box(0, 5, .3, .5, RW, 0, 1.35); lamps(w, (2.7,), 2.8, WHITE, .2, .15)
    w = Wall(181, 5).gable(.4, 3.1, 2.55, 4, LB, 1.7, 1.3, '#6f7577', BL).door(1.4, 2.35, .7, 2.6, BL).win(.05, .7, 1.4, 2.9, 1, 1, BL, '#a9b0ae').box(.7, .85, 0, 2.6, BL, 1.15, 1.3).box(2.6, 2.75, 0, 2.6, BL, 1.15, 1.3).rail(.5, .75, .4, 1.3, BL, 1.2).box(.8, 2.6, 0, .7, '#8f8c85', 0, 1, 'concrete')
    w = Wall(181, 7, 0, .1).box(1.05, 5.2, 1.5, 3.5, BL, 0, .05).win(1.2, 5.05, 1.65, 3.35, 3, 1, WHITE, '#a9b0ae', .07).box(1, 1.55, 5.3, 6, '#8fa3aa', 0, .06); lamps(w, (1.2,), 4.9, '#c9c6bd', .2, .2); w.sign(5.5, 7.1, 2, 2.7, .06)
    w = Wall(181, 9).door(.2, 1.25, 1.6, 3.8, BL).box(0, 1.4, 0, 1.6, RW, 0, 1.2, 'siding').rail(0, 1.4, 1.6, 2.5, RW, 1.2).rail(3, 6.7, .5, 1.5, RW, 1.2).box(3, 6.7, .2, .5, RW, 0, 1.25)
    for e, L in ((2, 21.2), (8, 15.8)): wins(Wall(181, e), 1.4, 2.6, [(x, x + 1.5, 2) for x in range(2, int(L) - 2, 5)], frame=BL, glass='#7f8c90')
    # ---- 227: motel-like apartments: grey boards, piled grey stone and white pierced block at the street ends, a walkway with white and black rails along the court
    GY, STN, LAT = '#8d8c82', '#77787b', '#c9cbc9'; LOOK[227] = dict(mo=None, c=GY, mt='planks', s='panel', tr=WHITE, rc='#a5a5a1', e=5.15, flat=1); LOOK[100227] = dict(s='canopy', c=WHITE, rc='#a5a5a1', e=3.2, tp=3.2, flat=1, mt=None, mo=None)
    def lattice(w, a, b, lo, hi):
        w.panel(a, b, lo, hi, '#6f7270', o=.02); n = round((b - a) / .42); m = round((hi - lo) / .42)
        for k in range(n + 1): x = a + (b - a) * k / n; w.box(x - .07, x + .07, lo, hi, LAT, 0, .08)
        for k in range(m + 1): y = lo + (hi - lo) * k / m; w.box(a, b, y - .07, y + .07, LAT, 0, .08)
    for e, L in ((0, 18.6), (1, 4.9), (2, 4.3), (3, 4.9), (5, 13.3), (6, 37), (7, 29.4), (8, 18.6), (9, 3.5), (10, 5), (11, 12.5)): Wall(227, e).eave(0, L, .3, WHITE, .7, .7)
    w = Wall(227, 0).eave(0, 18.6, .3, WHITE, 1.7).panel(0, 18.6, 0, 5.5, '#7b7b72').box(0, 18.6, 2.6, 2.95, '#3a4144', 0, 1.6); wins(w, 3.6, 5.1, ((4.7, 7.4, 3), (8.5, 11.2, 3), (12.1, 13.8, 2), (14.5, 16.1, 2)), glass='#8d9a98'); wins(w, 1.1, 2.4, ((4.7, 7.4, 3), (8.5, 11.2, 3), (12.1, 13.8, 2), (14.5, 16.1, 2)), glass='#8d9a98')
    for a in (1.4, 11.35, 16.6): w.door(a, a + .85, 3, 5, '#3f4644')
    for a in (1.4, 11.35, 16.6): w.door(a, a + .85, .1, 2.2, '#3f4644')
    w.rail(0, 18.6, 2.95, 3.85, '#26282a', 1.6)
    for k in range(18): w.box(.1 + k * 1.03, .75 + k * 1.03, 3.02, 3.75, LAT, 1.62, 1.66)
    w = Wall(227, 11).eave(0, 12.5, .3, WHITE, 1.7).panel(0, 12.5, 0, 5.5, '#7b7b72').box(0, 12.5, 2.6, 2.95, '#3a4144', 0, 1.6).rail(0, 12.5, 2.95, 3.85, '#26282a', 1.6)
    for k in range(12): w.box(.1 + k * 1.03, .75 + k * 1.03, 3.02, 3.75, LAT, 1.62, 1.66)
    for a in (2, 7): w.win(a, a + 2.4, 3.6, 5.1, 3, 1, glass='#8d9a98').win(a, a + 2.4, 1.1, 2.4, 3, 1, glass='#8d9a98').door(a + 2.8, a + 3.6, 3, 5, '#3f4644').door(a + 2.8, a + 3.6, .1, 2.2, '#3f4644')
    w = Wall(227, 1); lattice(w, 0, 1.6, .2, 5.4); w.eave(0, 4.9, .3, WHITE, .7, .7).ledge(1.6, 4.9, 0, 5.5, STN); Wall(227, 2).eave(0, 4.3, .3, WHITE, .7, .7).ledge(0, 4.3, 0, 5.5, STN); w = Wall(227, 3).eave(0, 4.9, .3, WHITE, .7, .7).ledge(0, .45, 0, 5.5, STN); lattice(w, .5, 4.8, .4, 5.3)
    w = Wall(227, 5, 1.6, .2).eave(1.6, 14.9, .3, WHITE, .7, .7).panel(2.7, 5.4, .8, 5.6, WHITE).win(2.75, 5.35, 3.9, 5.2, 3, 1, '#c9cac6', '#8d9a98').win(2.75, 5.35, 1.4, 2.7, 3, 1, '#c9cac6', '#8d9a98').ledge(5.4, 14.8, 0, 5.7, STN)
    w = Wall(227, 8, 7.3, .2, 1.17).panel(14.1, 17, .8, 5.5, WHITE).win(14.2, 16.9, 3.7, 5, 3, 1, '#c9cac6', '#8d9a98').win(14.2, 16.9, 1.2, 2.45, 3, 1, '#c9cac6', '#8d9a98').box(10.1, 12.4, 3.1, 3.9, '#2c2f31', .1, .16); lattice(w, 18.3, 22.4, .5, 5.1); w.ledge(22.4, 23.2, 0, 5.4, STN); w.eave(7.3, 23.2, .3, WHITE, .7, .7); Wall(227, 9).eave(0, 3.5, .3, WHITE, .7, .7).ledge(0, 3.5, 0, 5.6, STN)
    w = Wall(227, 6).eave(0, 37, .3, WHITE, .7, .7)
    for x in range(2, 34, 5): w.win(x, x + 2, 3.8, 5, 2, 1, glass='#8d9a98').win(x, x + 2, 1.2, 2.4, 2, 1, glass='#8d9a98')
    # ---- 237: a low blue-grey pair of homes with bright yellow doors under a small porch
    LOOK[237] = dict(c='#66727e', mt='siding', tr='#3a4046', rc='#5a5f62', e=2.75, ridge=4.4, hip=0)
    w = Wall(237, 2, 2.2, 1, 1.6).win(2.7, 4.4, 1.85, 2.6, 3, 1, BLACK, '#a5aeb0').win(7.8, 9.6, 1.85, 2.6, 3, 1, BLACK, '#4a5258').door(5, 5.7, 1.05, 2.5, '#d8b01e').door(6.4, 7.05, 1.05, 2.5, '#d8b01e').skirt(4.6, 7.8, 2.6, 2.95, '#5a5f62', 1.2, 4.7, 7.7).box(4.6, 7.8, .7, 1, '#8f8c85', 0, 1.1, 'concrete').box(4.75, 4.85, 1, 2.6, WHITE, 1, 1.12).box(7.55, 7.65, 1, 2.6, WHITE, 1, 1.12)
    w = Wall(237, 3).win(3, 4.2, 1, 2, 2, 1, BLACK, '#4a5258').win(8, 9.2, 1, 2, 2, 1, BLACK, '#4a5258'); Wall(237, 1).win(3, 4.2, 1, 2, 2, 1, BLACK, '#4a5258').win(8, 9.2, 1, 2, 2, 1, BLACK, '#4a5258'); Wall(237, 0).win(2, 3.6, 1, 2, 2, 1, BLACK, '#4a5258').win(9, 10.6, 1, 2, 2, 1, BLACK, '#4a5258').door(6, 6.9, .2, 2.2, '#d8b01e')
    # ---- 251: four flats: orange boards over navy ones, cream frames and a cream band between, a porch with a slanting roof
    ORG, NVY, CRE = '#a5532f', '#2e3142', '#d9d3bf'; LOOK[251] = dict(mo=None, c=ORG, mt='siding', sd=28, s='panel', tr=CRE, rc='#817f72', e=5.2, flat=1)
    for e, L in ((0, 8.9), (1, 15.5), (2, 8.9), (3, 15.5)): Wall(251, e).panel(0, L, 0, 2.55, NVY, 'siding').panel(0, L, 0, .15, '#6b665e', 'concrete').box(0, L, 2.5, 2.75, CRE, 0, .06).eave(0, L, .3, CRE, .6, .6)
    def fr(w, a, b, lo, hi, n=2): return w.box(a - .1, b + .1, lo - .1, hi + .1, CRE, 0, .06).win(a, b, lo, hi, n, 1, CRE, '#7f8b88', .08)
    def on(e, *a): w = Wall(251, e, *a); L = (8.9, 15.5)[e % 2]; k = a[2] if len(a) > 2 else 1; x = lambda v: a[0] + v / k; g = a[1]; w.panel(x(0), x(L), g, g + 2.45, NVY, 'siding').panel(x(0), x(L), g, g + .15, '#6b665e', 'concrete').box(x(0), x(L), g + 2.4, g + 2.65, CRE, 0, .06).eave(x(0), x(L), .3, CRE, .6, .6); return w
    w = on(0, 0, .7, 1.17)
    for a, b, lo, hi in ((1.5, 2.2, 4.3, 5.2), (3.05, 3.75, 4.2, 5.2), (5.3, 6.5, 4.1, 5.3), (3.05, 3.75, 1.8, 2.75), (5.3, 6.5, 1.6, 2.8)): fr(w, a, b, lo, hi, 2 if b - a > 1 else 1)
    w.box(4.1, 5, 1.2, 2.25, '#24262e', 0, .25).box(4.5, 4.56, 2.2, 5.3, '#8a3a1c', 0, .06)
    w = on(1, 1.2, .8, 1.23)
    for a, b in ((2.2, 4.6), (10.7, 12.8)): fr(w, a, b, 4.4, 5.6, 3); fr(w, a, b, 2, 3.2, 3)
    w.door(5.6, 6.8, 1.2, 3.3, '#c9ccca').door(7.3, 8.1, 1.2, 3.3, '#7a3a24').door(8.7, 9.6, 1.2, 3.3, ORG).skirt(4.9, 10.6, 3.45, 3.85, '#817f72', 1.6, 5, 10.5).box(5, 10.5, .8, 1.15, '#a7a496', 0, 1.5, 'concrete').rail(5, 7, 1.2, 1.95, CRE, 1.5).rail(8.8, 10.5, 1.2, 1.95, CRE, 1.5)
    for x in (5, 6.95, 8.75, 10.35): w.box(x, x + .12, 1.15, 3.5, CRE, 1.4, 1.52)
    w = on(2, -4, .6)
    for a, b, lo, hi in ((-.25, .8, 4, 5.1), (2.2, 2.85, 4.2, 5.1), (-.25, .8, 1.75, 2.8), (2.2, 2.85, 1.85, 2.8)): fr(w, a, b, lo, hi, 2 if b - a > 1 else 1)
    w = on(3, 0, 0)
    for a in (2, 6.5, 11): fr(w, a, a + 1.8, 3.6, 4.7); fr(w, a, a + 1.8, .9, 2)
    # ---- 1254 and its parts: old brick-red shingled apartments round a court: pale green frames and base, an entrance under a heavy porch, a row of flats along the alley
    BRR, GN = '#844a3f', '#6f8f84'; L1 = dict(c=BRR, mt='siding', sd=28, s='panel', tr=GN, rc='#6b6d6b'); LOOK[1254] = dict(L1, e=7.3, flat=1); LOOK[101254] = dict(L1, e=2.6, flat=1); LOOK[201254] = dict(L1, e=6.6, flat=1)
    def grn(w, a, b, lo, hi, n=2): return w.box(a - .16, b + .16, lo - .16, hi + .18, GN, 0, .06).win(a, b, lo, hi, n, 2, '#c9cfc8', '#7f8a88', .08)
    def row(w, R, lo=1.95, hi=3.1, up=2.9):
        for a, b, n, *m in R:
            z = m[0] if m else lo; grn(w, a, b, z, hi, n); grn(w, a, b, z + up, hi + up, n)
        return w
    def base(e, L, *a, i=1254, g=1.1): w = Wall(i, e, *a); x0, h0, k = (*a, 0, 0, 1)[:3] if len(a) >= 3 else (*a, 0, 0)[:2] + (1,); return w.panel(x0, x0 + L / k, h0, g, '#7b968b', 'concrete', .04).box(x0, x0 + L / k, h0 + 6.45, h0 + 6.7, GN, 0, .3)
    w = row(base(3, 20.1, 0, .3), ((.4, 1.85, 2), (3.5, 4.2, 1, 2.6), (5.8, 7.8, 3), (12.4, 14.4, 3), (16.1, 16.8, 1, 2.5), (18.4, 19.8, 2)))
    w.box(8.1, 11.6, 3.5, 3.9, BRR, 0, 1.6, 'shingle').box(8, 11.7, 3.85, 4, GN, 0, 1.7).box(8.3, 11.4, 4, 4.3, BRR, 0, 1.5, 'shingle').box(8.2, 11.5, 4.28, 4.4, GN, 0, 1.6).panel(8.8, 11, 1, 3.5, '#3b2f2b').door(9.4, 10.3, 1.05, 3.1, '#54352c', 1)
    for x in (8.25, 10.9): w.box(x, x + .55, 1.1, 3.5, BRR, 1, 1.55, 'shingle')
    for x in (7.9, 11): w.box(x, x + .75, .3, 1, '#8f8c85', 0, 1.7, 'concrete')
    for k in range(4): w.box(8.6, 11.1, .3, 1.1 - k * .2, '#8f8c85', 0, .9 + k * .3, 'concrete')
    for a in (12.7, 13.5, 14.2, 18.4, 19.2): w.win(a, a + .5, .45, .75, 1, 1, WHITE, '#4a5258', .06)
    w.arch(8, 11.7, 7.1, 7.5, BRR, BRR, .55, .3).box(8, 11.7, 6.7, 7.1, BRR, -.2, .3).box(8.6, 11.1, 6.75, 7.05, '#6e3d34', 0, .34).panel(8.9, 10.9, 4.6, 6, '#3b2f2b', o=.05).rail(8.9, 10.9, 4.6, 5.3, GN, .12)
    row(base(5, 5.8, 1.5, .4), ((2.7, 4.7, 3),)); row(base(1, 4.9, 6, .4), ((7.9, 9.4, 3),)); row(base(0, 9.1), ((1.4, 2.8, 2), (6, 7.4, 2)), 1.6, 2.8); base(2, 1.5); base(4, 2.3)
    w = row(base(6, 29.2, 0, .3), ((.75, 2.9, 3), (4.4, 5.2, 1, 2.4), (6.4, 8, 2), (10.1, 11.7, 2), (14, 14.8, 1), (16.2, 18.4, 3), (22, 22.9, 1, 2.4), (24.6, 26.2, 2))); w.box(19.1, 20.4, .9, 3.2, GN, 0, .06).door(19.3, 20.2, 1, 3, '#3b3531', 1).box(19, 20.5, .3, 1, '#8f8c85', 0, .9, 'concrete')
    row(base(7, 6.8), ((2.2, 4.2, 2),), 1.6, 2.8); row(base(8, 19.2), ((1.5, 3, 2), (5.5, 7, 2), (9.5, 11, 2), (13.5, 15, 2)), 1.6, 2.8); row(base(9, 24), ((2, 3.5, 2), (6, 7.5, 2), (16.5, 18, 2), (20.5, 22, 2)), 1.6, 2.8)
    for e, L in ((0, 11.1), (2, 11.1), (3, 6.2)): row(base(e, L, i=201254), ((1.5, 3, 2), (L - 3, L - 1.5, 2)), 1.6, 2.8)
    w = Wall(101254, 1).box(0, 28.4, 2.12, 2.3, GN, 0, .1); n = 0
    for x in (2.5, 8.2, 13.9, 19.6, 25.3): w.box(x - .1, x + 1.5, 1, 2.1, GN, 0, .05).win(x, x + 1.4, 1.1, 2, 2, 1, WHITE, '#5d676a', .07).door(x + 1.9, x + 2.75, .05, 2.05, '#c9ccc6').skirt(x + 1.5, x + 3.5, 2.07, 2.32, '#6b6d6b', 1, x + 1.6, x + 3.4).box(x + 1.6, x + 1.7, 0, 2.3, GN, .85, .95).box(x + 3.3, x + 3.4, 0, 2.3, GN, .85, .95)
    Wall(101254, 0, 0, .4).box(0, 5.4, 2.6, 2.8, GN, 0, .1); Wall(101254, 2).box(0, 5.4, 2.12, 2.3, GN, 0, .1); w = Wall(101254, 3).box(0, 28.4, 2.12, 2.3, GN, 0, .1)
    for x in (3, 9, 15, 21, 26): w.box(x - .1, x + 1.1, 1, 2, GN, 0, .05).win(x, x + 1, 1.1, 1.9, 2, 1, WHITE, '#5d676a', .07)
    # ---- 3871 and its parts: apartments in tan boards with blue roof edges and tan balconies: three floors with a glazed top, a two-storey block beside it
    TN, BLU, RL, G2 = '#b39d82', '#235a82', '#c2ad92', '#8da3a3'; L1 = dict(mo=None, c=TN, mt='siding', sd=18, s='panel', tr=BLU, rc='#8b8d8a'); LOOK[3871] = dict(L1, e=9, flat=1); LOOK[103871] = dict(L1, e=7.5, flat=1); LOOK[203871] = dict(L1, e=6.3, flat=1); LOOK[303871] = dict(L1, e=3, flat=1)
    def balc(w, a, b, f, h=2.3, out=1.2):
        """A balcony cut into the wall at floor height f: dark behind, glass doors, a rail of tan slats."""
        w.panel(a, b, f, f + h, '#6d6154', o=.03).win(a + .4, (a + b) / 2 - .15, f + .1, f + 2, 2, 1, WHITE, '#7a8787', .06).win((a + b) / 2 + .15, b - .4, f + .1, f + 2, 2, 1, WHITE, '#7a8787', .06).box(a, b, f - .25, f, RL, 0, out).rail(a, b, f + .05, f + 1.1, RL, out - .05).box(a, b, f + .1, f + .2, RL, out - .08, out - .02); return w
    def pic(w, R, lo, hi):
        for a, b in R: w.box(a - .06, b + .06, lo - .06, hi + .06, WHITE, 0, .05).win(a, b, lo + .4, hi, 1, 1, WHITE, G2, .07).win(a, b, lo, lo + .4, 2, 1, WHITE, '#4a5553', .07)
        return w
    w = Wall(3871, 6, 3.9, .6); pic(w, ((4.3, 5.7), (5.85, 7.25), (8.5, 9.9), (10.05, 11.4), (18.5, 19.9), (20.05, 21.5)), 4.6, 5.95); pic(w, ((4.3, 5.7), (5.85, 7.25), (8.5, 9.9), (10.05, 11.4), (18.5, 19.9), (20.05, 21.5)), 2, 3.3)
    w.box(3.9, 22.9, 6.3, 6.7, BLU, 0, .55).box(3.9, 8.3, 6.7, 7.7, RL, 0, .5, 'siding'); pic(w, ((8.4, 9.8), (9.95, 11.3), (11.8, 13.2), (13.4, 14.8), (15, 16.4), (16.5, 17.8)), 7.1, 8.8); w.eave(3.9, 22.9, .35, BLU, .6, .3); balc(w, 11.5, 18.3, 3.95, 2.1); balc(w, 11.5, 18.3, 1.1, 2.3); w.box(18.4, 22.9, 6.7, 7.7, RL, 0, .5, 'siding')
    for k in range(5): w.box(22 + k * .2, 22.08 + k * .2, 1, 6.2, '#5b4c40', 0, .1)
    w = Wall(103871, 1, 0, .6).box(0, 3.9, 5.9, 6.4, BLU, 0, .45); balc(w, .2, 3.8, 3.95, 1.9); balc(w, .2, 3.8, 1.1, 2.4); w = Wall(103871, 0, 0, .6).box(0, 6.9, 5.9, 6.4, BLU, 0, .45); balc(w, 3.5, 6.8, 3.95, 1.9); balc(w, 3.5, 6.8, 1.1, 2.4); pic(w, ((.6, 1.9),), 4.6, 5.9); pic(w, ((.6, 1.9),), 1.9, 3.2)
    w = Wall(3871, 0, 0, .5).box(0, 3.8, 5.6, 6, BLU, 0, .5).eave(0, 3.8, .35, BLU, .5, .3).win(.4, 3.2, 6.3, 7.9, 5, 1, WHITE, '#8b8a96')
    for x, y in ((.6, 4.4), (1.4, 3.8), (2.2, 3.2), (1, 2), (1.8, 1.4), (2.6, .9), (.25, 2.6)): w.box(x, x + .3, y, y + 1.15, '#26282a', 0, .05)
    w = Wall(3871, 2, 0, .1).box(0, 12.6, 6, 6.4, BLU, 0, .55).eave(0, 12.6, .35, BLU, .5, .3); balc(w, .2, 3.6, 3.65, 2.1); balc(w, .2, 3.6, 1, 2.2); balc(w, 6.2, 9.6, 3.65, 2.1); balc(w, 6.2, 9.6, 1, 2.2); pic(w, ((-0, 1.2), (1.3, 2.5), (2.6, 4)), 7, 8.5); w.panel(6.4, 10.8, 7.8, 8.9, '#4a443d').bar(10.9, 12.5, 4.2, .3, RL, .2, .8)
    w = Wall(3871, 9, 0, .1).box(0, 6.4, 6, 6.4, BLU, 0, .55).eave(0, 6.4, .35, BLU, .5, .3); balc(w, 1.4, 4.8, 3.65, 2.1); balc(w, 1.4, 4.8, 1, 2.2); pic(w, ((1.6, 2.6), (2.7, 3.7), (3.8, 4.8)), 7, 8.5)
    for e, L in ((1, 2.3), (3, 5.9), (7, 12.7)): Wall(3871, e).box(0, L, 5.6, 6, BLU, 0, .5).eave(0, L, .35, BLU, .5, .3)
    w = Wall(3871, 13 - 5, 0, 0).box(0, 5, 5.6, 6, BLU, 0, .5)
    w = Wall(203871, 1, 0, .2).eave(0, 27.3, .4, BLU, .6, .4); P2 = ((4, 5.55), (5.7, 7.2), (8.3, 9.8), (9.95, 11.4), (16.6, 18.1), (18.2, 19.6), (20.7, 22.2), (22.3, 23.8)); pic(w, P2, 4.05, 5.45); pic(w, P2, 1.3, 2.7); balc(w, 11.7, 16.4, 3.4, 2.2); balc(w, 11.7, 16.4, .45, 2.4); balc(w, 0, 3.7, 3.4, 2.2); balc(w, 0, 3.7, .85, 2.2); balc(w, 24.2, 27.2, 3.4, 2.2); balc(w, 24.2, 27.2, .5, 2.4)
    w = Wall(203871, 0, 3.4, .3).eave(3.4, 15.2, .4, BLU, .6, .4).win(4, 6.3, 4.8, 5.6, 3, 1, WHITE, '#4a5258').panel(6.9, 8.2, .6, 6, '#5b4c40').rail(6.8, 8.3, .6, 1.6, RL, 1).box(3.35, 3.55, 1.6, 6, BLU, 0, .08).bar(3.5, 6.4, 1.7, 4.3, RL, .15, .1)
    w = Wall(203871, 2, 0, .2).eave(0, 12, .4, BLU, .6, .4).panel(6.7, 7.8, .5, 2.7, '#6d6154').door(6.9, 7.7, .5, 2.5, '#8a8e8e').rail(6.8, 9, .3, 1.3, RL, .9).box(7, 7.6, 2.75, 3.3, '#c9d2d6', 0, .05).box(2.55, 2.75, .3, 5.6, BLU, 0, .08).bar(8, 11.8, 4.2, 1, RL, .15, .1).panel(6.8, 8, 4.4, 5.4, '#4a443d')
    w = Wall(203871, 3, 0, .2).eave(0, 27.3, .4, BLU, .6, .4)
    for a in (1.6, 6.6, 11.8): balc(w, a, a + 4.4, 3.4, 2.2); balc(w, a, a + 4.4, .5, 2.4)
    w = Wall(303871, 1).eave(0, 2.8, .35, BLU, .4).win(.6, 2.1, 1.7, 2.3, 2, 1, WHITE, '#33393a'); Wall(303871, 0).eave(0, 4.3, .35, BLU, .4)
    # ---- 1245: an L of flats: ledge stone in warm brown to the side street, upright grey boards, two walkways with solid grey fronts round the court
    GR, LED, PST = '#7f7e78', '#9a8067', '#a3a29b'; LOOK[1245] = dict(mo=None, c=GR, mt='planks', s='panel', tr='#c9cac6', rc='#adaca9', e=5.9, flat=1); G3 = '#97a5a8'
    w = Wall(1245, 1, 0, -.2).eave(0, 14.6, .35, '#a5a49c', .8, .8).ledge(0, 8.7, -.2, 5.4, LED).ledge(12.3, 13.8, -.2, 5.4, LED).win(8.8, 12.2, 3.5, 5.1, 3, 1, WHITE, '#6d777a').win(8.8, 12.2, .3, 1.95, 3, 1, WHITE, G3)
    for k in range(5): w.box(13.9 + k * .17, 13.98 + k * .17, .9, 5.2, GR, 0, .15)
    def court(w, L, glass, doors):
        w.eave(0, L, .35, '#a5a49c', 1.75).panel(0, L, 0, 5.6, '#66655f').box(0, L, 2.6, 2.85, PST, 0, 1.6).box(0, L, 2.95, 3.7, PST, 1.5, 1.58).box(0, L, 3.7, 3.78, '#d2d2cc', 1.45, 1.62)
        for a, b in glass: w.win(a, b, 3.75, 4.95, 2, 1, WHITE, G3).win(a, b, 1, 2.3, 2, 1, WHITE, G3)
        for a in doors: w.door(a, a + .85, 2.9, 4.9, '#4f6f82').door(a, a + .85, .1, 2.1, '#4f6f82')
        for x in range(2, int(L), 4): w.box(x, x + .35, 3, 3.65, DARK, 1.575, 1.59)
        return w
    court(Wall(1245, 2), 19.4, ((3.4, 5.1), (5.9, 7.6), (8.5, 11.2), (12.6, 15.4)), (2.3, 7.7, 11.5, 16.4)).ledge(0, 1.7, 0, 5.4, LED); court(Wall(1245, 3), 16, ((1.5, 3.6), (5, 7), (8.4, 10.7), (11.9, 13.8)), (4, 7.3, 11, 15))
    w = Wall(1245, 4, 0, .1).eave(0, 14.4, .35, '#a5a49c', .8, .8).panel(2.9, 13.4, .1, 1.05, '#8b8a84', 'concrete').panel(0, 2.8, .1, 6, '#5d5c57').box(0, 2.8, 3.5, 4.6, PST, 0, .1).box(0, .15, .1, 6, PST, 0, .1); lamps(w, (7.5,), 4.5, '#c9c6bd', .3, .2)
    w = Wall(1245, 5, 1.5, 0, 1.12).eave(1.5, 28.8, .35, '#a5a49c', .8, .8)
    for a, b, lo in ((2.6, 4.2, 5), (6, 7.5, 5), (9, 10.5, 5), (12.2, 13.8, 5), (17.6, 18.3, 4.8), (19.6, 21.1, 4.5), (24, 24.7, 5), (26.3, 27.9, 5)): w.win(a, b, lo, 5.65, 2 if b - a > 1 else 1, 1, WHITE, G3).box(a - .06, a, 3.7, 5.65, WHITE, 0, .05).box(b, b + .06, 3.7, 5.65, WHITE, 0, .05).win(a, b, lo - 2.9, 2.75, 2 if b - a > 1 else 1, 1, WHITE, G3)
    w = Wall(1245, 0).eave(0, 33.9, .35, '#a5a49c', .8, .8)
    for x in range(2, 32, 4): w.win(x, x + 1.4, 4, 5, 2, 1, WHITE, G3).win(x, x + 1.4, 1.2, 2.2, 2, 1, WHITE, G3)
    # ---- 1483: a low dark grey shop under a shake roof, broken stone and cream blinds to the street
    DG = '#4a4d4f'; LOOK[1483] = dict(c=DG, mt='planks', s='store', tr='#3a3230', rc='#5b4a41', e=2.3, ridge=3.6, hip=1)
    w = Wall(1483, 3, 1.7, .1, 1.17).ledge(1.7, 5.9, .1, 2.15, '#b59a83')
    for a, b in ((6.05, 7), (7.1, 8), (9.8, 10.7), (10.85, 11.8), (11.9, 12.7), (13, 13.8), (13.95, 14.8)): w.win(a, b, .9, 2.05, 1, 1, DARK, '#b3ab93')
    Wall(1483, 0).door(4.5, 5.2, .1, 1.8, WHITE); w = Wall(1483, 2, 2.2, .1).panel(9.1, 11, .2, 2, '#54575a').ledge(11, 12.6, .1, 2, '#b59a83')

def pine(Wall):
    """The clinic, the market and the blocks between them, the apartments with the red, green and brown ends, and the small houses with a trade in them to the south."""
    # ---- 3869: three storeys in blocks of orange-red, dark green, brown and yellow boards; dark balconies under deep hoods, white window frames
    RED, GRN, BRN, YEL, DK, TWR, GL = '#a8492d', '#43524b', '#4a3b35', '#c9922e', '#2b2e31', '#3a3d42', '#69757a'; LOOK[3869] = dict(mo=None, c=GRN, mt='siding', sd=20, s='panel', tr=DK, rc='#c7c8c3', e=7.95, flat=1, en=None)
    def block(e, L, c, up=0):
        if 16 <= e <= 34: c = lit(c)      # the street side never sees the sun
        w = Wall(3869, e, 0, 0); w.up = up; w.panel(0, L, 0, 9.4, c, 'siding').eave(0, L, .32, DK, .14); return w
    def bay(w, a, side, wide=4.7, low=1):
        """A stack of two balconies under a hood, a sliding door and a window behind each. side 1: the window right of the door."""
        u = w.up; x = lambda p, q: (a + p, a + q) if side else (a + wide - q, a + wide - p)
        for y in (2.62, 5.15): w.box(a, a + wide, y + u, y + .36 + u, DK, 0, 1.65).rail(a, a + wide, y + .36 + u, y + 1.42 + u, DK, 1.62)
        w.box(a, a + wide, 7.78 + u, 8.1 + u, DK, 0, 1.95).box(a + .1, a + wide - .1, 7.42 + u, 7.78 + u, '#3b3e41', 0, 1)
        d, n = x(.75, 3.05), x(3.45, 4.5)
        for y in (3, 5.55): w.win(*d, y + u, y + 1.85 + u, 2, 1, WHITE, GL).win(*n, y + .75 + u, y + 1.85 + u, 2, 1, WHITE, GL)
        if low: w.win(*d, .98 + u, 2.4 + u, 3, 1, WHITE, GL).win(*n, 1.3 + u, 2.4 + u, 2, 1, WHITE, GL)
        return w
    U = lambda g: .95 - g      # the ground in the middle of a wall against that of the first one measured
    w = block(0, 13.8, RED); bay(w, 1.2, 1); bay(w, 8.6, 0); w = block(2, 13.3, GRN); bay(w, .8, 1, low=0).panel(1.3, 3.4, .3, 2.4, '#8f7f70'); bay(w, 7.7, 0); w = block(4, 20.2, BRN); bay(w, 1.2, 0, 4.5); bay(w, 7.7, 1, 4.5, 0).door(9.8, 10.6, .1, 2.2, '#5d5650', 1).win(8, 9.4, 1, 2.3, 2, 1, WHITE, GL).win(11, 12, 1, 2.3, 2, 1, WHITE, GL); bay(w, 14.4, 0, 4.5)
    w = block(8, 19.9, GRN); bay(w, .8, 1); bay(w, 14.2, 0)
    for a in (8.6, 10.1): w.win(a, a + 1.3, 6.2, 7.5, 2, 1, WHITE, GL).win(a, a + 1.3, 3.75, 5, 2, 1, WHITE, GL)
    w.win(10.1, 11.4, 1.2, 2.4, 2, 1, WHITE, GL).box(5.9, 7.9, .1, 1.9, '#8a9a86', 0, .75).box(6.5, 7.2, .3, 1.5, '#3b423c', .75, .78); w = block(10, 13.5, RED); bay(w, 1.2, 1); bay(w, 8.1, 0)
    for e, L, u, a, b in ((16, 13.8, .6, 1, 8.1), (34, 13.7, .15, .9, 7.4)): w = block(e, L, RED, u); bay(w, a, 1); bay(w, b, 0, 5 if e == 34 else 4.7)
    w = block(20, 20.2, GRN, .7); bay(w, 1.2, 0); bay(w, 7.4, 1); bay(w, 14.3, 0); w = block(26, 13.9, BRN, .75); bay(w, 1, 1, 5); bay(w, 7.9, 0); w = block(30, 13.8, GRN, .55); bay(w, 1.2, 1); bay(w, 8, 0, 5)
    for e, L, c in ((1, 2.1, RED), (3, 1.8, BRN), (7, 2.9, GRN), (9, 1.5, RED), (11, 3.4, RED), (12, 2.6, TWR), (14, .7, TWR), (15, 7.4, RED), (17, 1.6, RED), (19, 3.2, GRN), (21, 2.2, GRN), (25, 1.7, BRN), (27, 1.6, BRN), (29, 3.1, GRN), (31, 2.9, GRN), (33, 1.5, RED), (35, 7.2, RED), (36, .8, TWR), (38, 2.5, TWR), (39, 3.4, RED)): block(e, L, c)
    for e in (18, 28, 32): w = block(e, 1.4, DK); w.win(.3, 1.1, 6.6, 7.6, 1, 1, DK, '#8d9a9c').win(.3, 1.1, 4, 5, 1, 1, DK, '#8d9a9c').door(.3, 1.1, .3, 2.3, DK, 1)
    for e, a in ((13, 3.3), (37, .5)): w = block(e, 6, TWR); w.win(a, a + 1.15, 6.3, 7.6, 1, 2, DK, '#8d9a9c').win(a, a + 1.15, 3.7, 5, 1, 2, DK, '#8d9a9c').panel(a - .1, a + 1.3, .1, 2.35, DK).door(a + .1, a + 1.1, .1, 2.2, DK, 1)
    w = block(5, 4.5, BRN); w.panel(1.7, 4.5, 3.1, 9.4, YEL, 'siding', .05).panel(1.7, 4.5, 0, 3.1, '#37312d'); w = block(6, 2.4, YEL); w.panel(0, 2.4, 0, 3, '#37312d').box(0, 2.4, 3, 3.25, DK, 0, 1.6).door(.7, 1.7, .1, 2.2, DK, 1).win(.6, 1.9, 5.7, 6.6, 2, 1, WHITE, GL).win(.6, 1.9, 3.6, 4.5, 2, 1, WHITE, GL)
    w = block(22, 2.8, YEL); w.win(1.6, 2.6, 6.6, 8.1, 1, 1, '#c9c6b8', GL).win(1.6, 2.6, 3.9, 5.5, 1, 1, '#c9c6b8', GL); block(23, 1.1, YEL); w = block(24, 4.3, YEL)
    for y in (6.5, 3.9): w.win(.15, 1.05, y, y + 1.4, 1, 1, WHITE, GL).win(1.55, 2.35, y, y + 1.4, 1, 3, WHITE, GL)
    w.box(-.6, 4.3, 3.15, 3.7, DK, 0, 1.95).box(.1, .22, 3.7, 5.7, DK, 0, .1).box(4.05, 4.17, 3.7, 5.7, DK, 0, .1).win(-.0, 1.05, 1.15, 2.7, 1, 2, WHITE, GL).door(1.35, 2.35, .85, 3, '#3a3430', 1).box(-.3, 4.3, 0, .85, '#8d8b85', 0, 1, 'concrete').box(2.9, 3.2, 1.8, 2.2, WHITE, 0, .1).box(3.7, 4.2, 1.5, 1.9, '#b9bbb8', 0, .1).rail(2.4, 4.3, .85, 1.8, '#4a4d4f', .95)
    for k in (1, 2, 3): w.box(-.2, 1.9, 0, .85 - k * .21, '#8d8b85', 1, 1 + k * .3, 'concrete')
    # ---- 364: a clinic front of dark brown brick with black windows, a hall of dark ribbed steel behind it, a canopy on slanting struts along the side with panels in blue and orange-red
    BB, ST, BLU, ORG = '#5a4238', '#3b3f42', '#2f4a80', '#b5442c'; LOOK[364] = dict(c=BB, s='brickmod', tr='#3a2c26', e=7.6, flat=1); LOOK[100364] = dict(c=ST, mt='planks', sd=3, s='panel', tr='#2d3032', rc='#8d9193', e=6.6); LOOK[200364] = dict(c='#6a5a50', s='panel', mt='stucco', tr='#3a2c26', e=10.35, flat=1); SIGNS[364, 2] = ["Sou'wester Clinic"]
    w = Wall(364, 2, 11.2).sign(11.8, 14.4, 5.4, 7, .08).box(11.7, 14.5, 5.3, 7.1, BLACK, 0, .07).win(18, 21.8, 6, 7.9, 4, 1, BLACK, '#5a666b').box(11.4, 15.2, 0, .5, '#8f8d86', 0, 1.6, 'concrete').rail(11.4, 15.2, .5, 1.5, '#6d7072', 1.55)
    for x in (15.6, 27.2, 40.6): w.box(x, x + .12, 0, 8, '#8a5a3c', 0, .12)
    for a, b, n in ((18, 21.8, 4), (22.5, 24.3, 2), (24.6, 26.6, 2), (28.6, 32.6, 4), (34.5, 38.3, 4), (39, 40.4, 1)): w.panel(a, b, .9, 2, '#a9aba7', o=.05).win(a, b, 2, 3.9, n, 1, BLACK, '#4c575b')
    w.win(28.6, 32.6, 6, 7.9, 4, 1, BLACK, '#5a666b').win(34.5, 38.3, 6, 7.9, 4, 1, BLACK, '#5a666b').box(11.2, 44.7, 4.6, 4.85, '#4a352d', 0, .06); w = Wall(364, 1).win(1.6, 4.2, 6, 7.9, 3, 1, BLACK, '#5a666b').win(1.6, 4.2, 2, 3.9, 3, 1, BLACK, '#4c575b'); Wall(364, 3).win(1.6, 4.2, 6, 7.9, 3, 1, BLACK, '#5a666b')
    w = Wall(100364, 0).panel(0, 33.5, 0, 7.6, ST, 'siding').box(15.7, 17.4, 4, 5.4, '#6d7173', 0, .06).box(28.6, 29.5, 4.2, 4.9, '#8b8f90', 0, .25)
    for k in range(4): w.box(15.75, 17.35, 4.15 + k * .32, 4.25 + k * .32, '#3a3d3f', .06, .09)
    w = Wall(100364, 1, 0, .2, .93).win(1.3, 3, 3.7, 4.6, 2, 1, BLACK, '#5a666b').box(5, 36, 5.75, 6, '#2d3032', 0, 1.9).panel(31.5, 36, .2, 5.7, '#1f2224').door(33, 34.2, .3, 2.7, BLACK, 1).win(12.5, 13.8, 3.6, 4.4, 1, 1, BLACK, '#5a666b', .08)
    for a, b, c in ((5.7, 7.5, BLU), (9.4, 11, ORG), (11.7, 12.4, ORG), (13.9, 17.2, BLU), (18, 20.5, ORG), (21, 23.5, BLU), (24.4, 28.9, ORG)): w.panel(a, b, 2.4, 4.7, c, 'stucco', .06)
    w.win(14.6, 15.8, 2.6, 4.4, 1, 1, BLACK, '#5a666b', .09).win(19.4, 20.4, 3.5, 4.4, 1, 1, BLACK, '#5a666b', .09)
    for x in (5.5, 11.4, 17.6, 23.9, 30.6): w.put('L', x, x + .05, 1.1, 5.8, '#8a8f91', .16, 1.8, .15)
    # ---- 369: a low white shop with a red band striped black and yellow along its top
    LOOK[369] = dict(c='#c3c6c8', mt='stucco', tr='#a03028', e=5.1, flat=1); w = Wall(369, 2).box(0, 13.5, 3.85, 4.62, '#a03028', 0, .12).box(0, 13.5, 4.05, 4.15, BLACK, .12, .14).box(0, 13.5, 4.2, 4.32, '#d8b430', .12, .14).box(0, 13.5, 3.45, 3.6, '#a9adaf', 0, .35)
    w.win(4, 6, 1.3, 2.1, 2, 1, WHITE).door(6.4, 7.2, .2, 2.1, '#8b8f90', 1).win(7.7, 9.8, 1.2, 2.2, 2, 1, WHITE).win(10.2, 12.3, 1.2, 2.2, 2, 1, WHITE).box(.7, 1.5, 2.4, 2.9, '#c9cbca', 0, .4); Wall(369, 0).box(0, 13.6, 4.3, 5.1, '#a03028', 0, .12).win(1.5, 4.5, 1, 2.8, 3, 1, WHITE).door(6, 6.9, .1, 2.2, '#8b8f90', 1).win(8.5, 11.5, 1, 2.8, 3, 1, WHITE)
    # ---- 456 and its taller part: pebbled grey stucco between white square posts under a deep dark roof edge, a loading dock on the low side
    PB, PO, RE = '#7b7b73', '#cfcfc9', '#4a4038'
    for i, e in ((456, 5.35), (100456, 6.35)): LOOK[i] = dict(c=PB, mt='stucco', s='panel', tr=RE, rc='#a5a5a0', e=e, flat=1, bk=None)
    def posts(i, e, L, X, top): w = Wall(i, e).panel(0, L, 0, .55, '#8d8b84', 'concrete').eave(0, L, .65, RE, .9, .9); [w.box(x, x + .5, 0, top, PO, 0, .4) for x in X]; return w
    w = posts(456, 1, 28.6, (2.3, 5.7, 9.4, 13.2, 17, 21, 25, 28.1), 4.8); wins(w, 2.1, 4.1, ((8.5, 9.2), (12.3, 13), (16.1, 16.8), (24.1, 24.8)), frame=BLACK, glass='#59645f'); w.rail(18, 26.5, .3, 1.3, '#4a4d4f', 1.2)
    w = posts(456, 2, 22.4, (.6, 4.9, 8.3, 11.6, 14.9, 18.4, 21.9), 4.1).panel(2.6, 8.3, .2, 3.4, BLACK).win(2.7, 5, 1.2, 3.3, 3, 2, BLACK, '#5a6668', .07).door(5.2, 6.1, .2, 2.4, BLACK, 1).door(6.15, 7.05, .2, 2.4, BLACK, 1).win(5.2, 7.05, 2.5, 3.3, 2, 1, BLACK, '#5a6668', .07).win(7.2, 8.2, 1.2, 3.3, 1, 2, BLACK, '#5a6668', .07).box(1.3, 2.3, 1.2, 2.1, WHITE, 0, .08).box(1.38, 2.22, 1.28, 2.02, '#6b5a48', .08, .09).box(.6, 11, 3.55, 4.3, RE, .3, 1.5)
    posts(456, 3, 28.5, (0, 3.8, 7.6, 11.4, 15.2, 19, 22.8, 26.6), 4.4); posts(456, 0, 3.6, (.1,), 4.8); posts(456, 7, 4.1, (), 4.8); posts(456, 8, 3.6, (3,), 4.8); posts(456, 9, 5.1, (0, 4.6), 4.8).panel(.6, 4.5, .1, 3.4, BLACK).door(1.6, 2.5, .1, 2.4, BLACK, 1).door(2.6, 3.5, .1, 2.4, BLACK, 1).win(1.6, 3.5, 2.5, 3.3, 2, 1, BLACK, '#5a6668', .07)
    posts(100456, 1, 16.8, (.2, 4, 7.8, 11.6, 15.4), 6.4); posts(100456, 2, 22.4, (.2, 4.5, 8.8, 13.1, 17.4, 21.7), 6.8); posts(100456, 0, 16.8, (), 6); posts(100456, 5, 9.2, (), 6)
    posts(100456, 3, 7.6, (.1, 7), 6.8).box(1, 6.4, 0, 1, '#8d8b84', 0, 1.7, 'concrete').box(1.6, 5.8, 1, 5.5, PO, 0, .05).panel(1.8, 5.6, 1, 5.35, '#b5b8b4', 'siding', .07).box(1, 1.12, .2, .9, BLACK, 1.7, 1.8).box(6.2, 6.32, .2, .9, BLACK, 1.7, 1.8)
    # ---- 22: the market: dark brown below a long green tin awning, taupe above it, a cornice striped green and orange-red; a gallery behind
    TP, BD, GT, OR = '#958a80', '#4a413b', '#2f463b', '#a8492d'; LOOK[22] = dict(c=TP, mt='stucco', tr=GT, rc='#c9c8c3', e=11.15, bk=None)
    def cornice(w, a, b, top): return w.box(a, b, top - .75, top + .1, GT, -.3, .12).box(a, b, top - .42, top - .12, OR, .1, .3).box(a, b, top - .12, top + .12, '#2b2d2c', -.3, .42).box(a, b, top - .62, top - .52, '#5d7264', .1, .2)
    w = Wall(22, 0); cornice(w, 0, 38.1, 8); w.panel(0, 38.1, 0, 3.7, BD).box(0, 38.1, 3.05, 3.2, '#24302b', 0, 1.95).skirt(0, 38.1, 3.15, 4.4, GT, 1.95, 0, 38.1)
    for x in range(1, 38, 1): w.put('L', x, x + .01, 3.2, 4.42, '#3d5a4c', .05, 1.93, .02)
    for a, b in ((2, 5), (12.7, 15.9), (26.6, 29)): w.win(a, b, 1.5, 2.6, 3, 1, '#2f2a27', '#5d5a4c', .06)
    w = Wall(22, 5); cornice(w, 0, 32.5, 8); w.panel(0, 32.5, 0, 3.6, BD).box(0, 32.5, 2.95, 3.1, '#24302b', 0, 1.95).skirt(0, 32.5, 3.05, 4.1, GT, 1.95, 0, 32.5).box(6.8, 8.1, 4.7, 5.4, '#6f665e', 0, .06)
    for k in range(4): w.box(6.85, 8.05, 4.78 + k * .16, 4.84 + k * .16, '#3d3833', .06, .09)
    for x in range(1, 32, 1): w.put('L', x, x + .01, 3.1, 4.12, '#3d5a4c', .05, 1.93, .02)
    w = Wall(22, 6); cornice(w, 0, 14.9, 7.9); w.panel(0, 14.9, 0, 3.4, BD).box(0, 14.9, 2.85, 3, '#24302b', 0, 1.95).skirt(0, 14.9, 2.95, 4.1, GT, 1.95, 0, 14.9).win(5, 9.9, .4, 2.7, 4, 1, BLACK, '#5d6a68', .06)
    w = Wall(22, 1); w.panel(0, 37, 0, 12.2, '#5a504a').box(0, 37, 11.55, 11.85, OR, -.3, .15).box(0, 37, 11.85, 12, '#2b2d2c', -.3, .25).box(20.4, 22.2, 3, 6.6, '#6f655d', 0, .5).win(15.6, 17, 1.4, 2.4, 1, 1, WHITE, '#a9b0ae').box(10.5, 10.75, 5.4, 5.75, WHITE, 0, .3)
    w = Wall(22, 2); w.panel(0, 17.4, 0, 12.2, '#5a504a').box(0, 17.4, 11.55, 11.85, OR, -.3, .15).box(0, 17.4, 7.4, 7.8, OR, 0, 1.9).box(0, 17.4, 5.4, 6.2, '#2f5a4a', 1.75, 1.85).box(0, 17.4, 5.2, 5.4, BD, 0, 1.85).panel(0, 17.4, 5.4, 7.4, '#2f2a27', o=.05)
    for x in (0, 4.3, 8.6, 12.9, 17.2): w.box(x, x + .2, 0, 7.4, BD, 1.65, 1.85)
    for e, L in ((3, 4.6), (4, 32.5)): Wall(22, e).panel(0, L, 0, 12.2, '#5a504a').box(0, L, 8.9, 9.2, OR, 0, .15)
    LOOK[3180198] = dict(c='#8d877b', mt='stucco', s='panel', tr='#a9a59b', rc='#8b8a86', e=4.1, flat=1, bk=None, en=None); Wall(3180198, 0).panel(0, 15.1, 0, 1.4, '#5a4f47'); w = Wall(3180198, 2).box(1.5, 3, 0, 3.7, '#c9c6bb', 0, .3)
    # ---- 215: the new flats: straw-coloured boards, dark window frames; three storeys to the street corner and over the open parking, four between them
    YB, DF, GW = '#b8aa86', '#2a2d2e', '#64727a'; L1 = dict(c=YB, mt='siding', sd=22, s='panel', tr='#a39165', rc='#b5b6b2', en=None, bk=None); LOOK[215] = dict(L1, e=11.5, flat=1); LOOK[100215] = dict(L1, e=8.75, flat=1); LOOK[200215] = dict(L1, c='#8f5a30', e=10.6, flat=1); LOOK[300215] = dict(L1, e=8.75, flat=1)
    def floors(w, L, n, first=0, lo=.95, hi=2.2, up=2.72):
        for k in range(first, n):
            for a, b, *m in L: w.win(a, b, lo + k * up - (m[0] if m else 0), hi + k * up, 2, 1, DF, GW, .06)
        return w
    w = Wall(215, 1, 5.3); [w.panel(a, b, 0, 12.6, '#bdb08d', o=.03) for a, b in ((7.4, 10.2), (10.4, 12.5))]; floors(w, ((5.8, 7.2), (7.7, 9.3, .2), (10.7, 12.1), (12.9, 14.4), (16.4, 17.9, .2)), 4)
    for x in (7.35, 10.25, 12.55): w.box(x, x + .08, 0, 12.1, '#a39165', 0, .07)
    for y in (2.75, 5.5, 8.2): w.box(5.3, 18.6, y, y + .14, '#a39165', 0, .05)
    w = Wall(215, 2, 1); floors(w, ((2, 3.2), (4.3, 5.4), (10.1, 11.9), (12.5, 13.9), (15.6, 16.9), (17.2, 18.7)), 4, 0, 1.2, 2.6).panel(7.4, 9.1, 0, 12.6, '#8f8566', 'siding', .04).box(4.7, 9.7, 3.15, 3.45, '#6b5138', 0, 1.7).panel(7.5, 9, .1, 3.1, DF, o=.06).door(7.7, 8.8, .1, 2.4, DF, 1).win(7.7, 8.8, 5.2, 7.4, 1, 2, DF, GW, .07).win(7.7, 8.8, 8, 10.2, 1, 2, DF, GW, .07)
    floors(Wall(215, 0, 0, .1), ((2, 3.2), (6, 7.4), (10.5, 11.9), (15, 16.4)), 4, 3); floors(Wall(215, 3), ((2.5, 3.7), (9, 10.2)), 4)
    floors(Wall(100215, 1, .2), ((1.5, 2.7), (3.2, 4.6)), 3); floors(Wall(100215, 0), ((1, 2.4, .2), (5.2, 6.3), (9, 10.9, .2), (14.2, 16.2, .2)), 3); floors(Wall(100215, 3), ((.7, 1.8), (2.2, 3.4, .2)), 3)
    w = Wall(200215, 2); [w.win(.3, 1, 1.2 + k * 2.72, 2.6 + k * 2.72, 1, 1, DF, GW, .06) for k in (1, 2, 3)]
    w = Wall(300215, 2).parking(.5, 5, 2.8, 5, '#6d6860').parking(5.6, 10, 2.8, 5, '#6d6860'); floors(w, ((.9, 2.4), (2.9, 4.2), (5.7, 7.4), (7.9, 9.5)), 3, 1, 1.3, 2.75); w.box(0, 10.5, 2.8, 2.95, '#a39165', 0, .05)
    w = Wall(300215, 3).parking(.5, 5.4, 2.8, 5, '#6d6860').parking(6, 10.8, 2.8, 5, '#6d6860').parking(11.4, 16.2, 2.8, 5, '#6d6860'); floors(w, ((2.3, 3.8, .2), (5.4, 6.4), (11.6, 12.6), (14.4, 16, .2)), 3, 1, 1.5, 2.85).panel(8.3, 9.7, 2.9, 9.5, '#5c6442', 'siding', .04).box(0, 16.7, 2.8, 2.95, '#a39165', 0, .05); floors(Wall(300215, 0), ((2, 3.4), (7, 8.4)), 3)
    # ---- 470: a big white house of flats, mint green round its windows: a low front with a porch roof and dormers before three storeys, garages with rooms over them on the alley side
    W0, MINT = '#d3d5d2', '#74a893'; L1 = dict(mo=None, c=W0, mt='siding', sd=16, s='panel', tr='#e4e5e1', rc='#474b4c'); LOOK[470] = dict(L1, e=9.5); LOOK[100470] = dict(L1, e=5); LOOK[200470] = dict(L1, e=3.95, flat=1); LOOK[300470] = dict(L1, e=2.95)
    def mint(w, a, b, lo, hi, n=1, t=.13): return w.box(a - t, b + t, lo - t, hi + t, MINT, 0, .05).win(a, b, lo, hi, n, 2 if n == 1 else 1, WHITE, '#808a8c', .07)
    w = Wall(200470, 1, 4.4, .92, 1.6, 1.73)
    for a in (5.95, 7.7, 12.45, 14, 15.4): mint(w, a, a + .55, 1.95, 2.85, t=.1)
    mint(w, 9.4, 9.95, 1.95, 2.85, t=.1); mint(w, 10.95, 11.5, 1.95, 2.85, t=.1); w.box(10.1, 10.85, 1.3, 3.2, MINT, 0, .06).door(10.22, 10.73, 1.32, 2.5, WHITE).arch(10.2, 10.75, 2.5, 2.72, WHITE, '#5d7a6e', .2).box(9.5, 11.4, .95, 1.3, '#8d8b85', 0, 1.6, 'concrete').skirt(4.3, 17.4, 3.27, 3.55, '#3f4344', .55, 4.3, 17.4).gable(8.6, 12.1, 3.42, 4.12, W0, 10.4, 1.6, '#3f4344', '#e4e5e1').panel(4.4, 17.4, .92, 1.07, '#8d8b85', 'concrete', .04)
    for x in (9.45, 11.2): w.put('L', x, x + .05, 2.7, 3.4, WHITE, .1, 1.4, .1)
    lamps(w, (11.75, 13.3, 14.85, 16.4), 2.75, BLACK, .1, .2); Wall(200470, 0).win(.9, 1.9, 1.7, 3.2, 1, 2, WHITE); Wall(200470, 2).win(.9, 1.9, 1.7, 3.2, 1, 2, WHITE)
    w = Wall(470, 1, 4.9, .92, 1.84, 1.73)
    for a, b, r in ((5.95, 8.75, 7.3), (11.75, 14.2, 13)): w.box(a + .1, b - .1, 3.1, 4.5, W0, 0, 1.6, 'siding').gable(a, b, 4.42, 5.2, W0, r, 1.75, '#3f4344', '#e4e5e1').win(r - .35, r + .4, 4.05, 4.85, 2, 1, WHITE, '#808a8c', 1.64)
    for a in (9.3, 11.25): w.box(a - .06, a + .42, 3.9, 4.7, MINT, 0, .05).arch(a, a + .36, 3.96, 4.5, WHITE, '#808a8c', .14, .08)
    w.box(10.15, 10.75, 4.35, 4.75, MINT, 0, .05).win(10.22, 10.68, 4.42, 4.68, 1, 1, WHITE, '#808a8c', .08)
    for a, b in ((5.9, 6.8), (8.95, 9.8), (10.9, 11.8)): w.win(a, b, 6, 6.6, 2, 1, WHITE, '#5d6a70')
    w.box(13, 17, 5.35, 5.55, WHITE, 0, 1.5).box(13, 17, 5.55, 6.3, W0, 1.4, 1.5, 'siding').box(13, 13.08, 5.55, 6.3, W0, 0, 1.5).panel(13.2, 16.7, 5.6, 6.75, '#6a7174').door(13.7, 14.2, 5.6, 6.6, WHITE, 1).win(14.4, 16.6, 5.8, 6.6, 3, 1, WHITE, '#808a8c').win(14.4, 15.2, 3.95, 4.55, 1, 1, WHITE, '#808a8c').door(15.3, 15.75, 3.65, 4.6, '#c9b98a', 1).win(15.9, 16.5, 3.95, 4.55, 1, 1, WHITE, '#808a8c').win(16.65, 17.4, 3.75, 4.35, 2, 1, WHITE, '#5d6a70')
    for x, y in ((17.0, 1.45), (17.0, 1.65), (17.0, 1.85), (17.2, 1.45), (17.2, 1.65), (17.2, 1.85)): w.box(x, x + .1, y, y + .12, '#8b8f90', 0, .15)
    w = Wall(470, 0); wins(w, 6.9, 8.1, ((1.2, 2.6, 2), (6.4, 7.8, 2))); wins(w, 4, 5.2, ((1.2, 2.6, 2), (6.4, 7.8, 2))); w = Wall(470, 3); wins(w, 6.9, 8.1, [(x, x + 1.5, 2) for x in (2, 7, 12, 17, 20.5)]); wins(w, 4, 5.2, [(x, x + 1.5, 2) for x in (2, 7, 12, 17, 20.5)]); wins(w, 1.2, 2.4, [(x, x + 1.5, 2) for x in (2, 7, 12, 17)]); w = Wall(470, 2); wins(w, 7, 8.2, ((1.5, 2.8, 2), (6, 7.3, 2)))
    for i, a, D in ((100470, 1.5, ((3, 7.6), (8.1, 12.2), (12.8, 15.4))), (300470, -4.9, ((-3.4, .9),))):
        w = Wall(i, 4 if i == 100470 else 2, a, -.8, .75, .75).box(a, a + (14.1 if i == 100470 else 6.4), 2.55, 2.9, MINT, 0, .05).skirt(a, a + (14.1 if i == 100470 else 6.4), 2.95, 3.4, '#3f4344', .5, a, a + (14.1 if i == 100470 else 6.4))
        for p, q in D: w.box(p - .12, q + .12, -.8, 2.5, MINT, 0, .04).panel(p, q, -.8, 2.4, '#e6e7e3', 'stucco', .06); [w.box(p, q, h, h + .04, '#9a9e9c', .06, .08) for h in (-.2, .45, 1.1, 1.75)]
        if i == 100470:
            mint(w, 3.1, 5.2, 4.9, 6.5, 2, .25); mint(w, 11.7, 13.4, 4.7, 6.2, 2, .25); w.box(6.75, 6.85, 3.4, 6, WHITE, 0, .06).box(9.2, 9.3, 3.4, 6, WHITE, 0, .06); lamps(w, (2.6, 7.75, 12.4), 2.2, BLACK, .15, .35)
    w = Wall(300470, 1); mint(w, 4.3, 5.4, 1.4, 2.5, 2); w = Wall(100470, 3); mint(w, 2.5, 3.5, 3.6, 4.7, 2)
    # ---- 471: a funeral parlour in cream boards: a long low wing under a shingled roof, a taller part with a slanting top, white screens to the street
    CW = '#cfcdbf'; L1 = dict(c=CW, mt='siding', sd=16, s='panel', tr='#dedccf', rc='#565d61', bk=None); LOOK[471] = dict(L1, e=5.2, en=None); LOOK[100471] = dict(L1, e=7.55, flat=1)
    w = Wall(471, 0, -1.5, 0, 1.18).panel(-1.5, 9.5, 0, .2, '#8d8b85', 'concrete').box(2.6, 4.8, 2.05, 2.2, '#77756a', 0, .05); lamps(w, (.2,), 2, WHITE, .15, .25)
    w = Wall(100471, 0); w.box(.2, 2.2, 5, 6.1, BLACK, 0, .08).box(0, 3.8, 0, 1.75, CW, 0, .9, 'siding').box(3.9, 6.4, .1, 1.25, WHITE, .8, .9, 'siding').box(6.28, 6.4, .1, 1.3, WHITE, 0, .9).box(0, .9, 3.6, 4.7, '#6b6a5e', 0, .04).win(.1, .8, 3.7, 4.6, 1, 1, WHITE).win(.2, .8, 2, 2.6, 1, 1, WHITE)
    w = Wall(100471, 2).win(1, 4.6, 4.4, 5.8, 4, 1, WHITE, '#808a8c'); w = Wall(100471, 1); wins(w, 4.3, 5.7, ((1, 2.6, 2), (5.6, 7.2, 2))); w.door(4, 4.9, .1, 2.2, '#8b8f90').win(1.2, 2.4, 1.1, 2.2, 2, 1, WHITE)
    w = Wall(471, 3, 0, 0).parking(5.4, 10.8, 2.45, 4.8, '#c9c6b8').panel(.4, 4.8, .1, 2.6, '#b98f5e', 'siding'); [w.box(x, x + .18, 0, 2.6, WHITE, 0, .15) for x in (5.2, 8, 10.9)]
    w = Wall(471, 4); [w.box(x, x + .16, 0, 2.6, WHITE, 1.4, 1.56) for x in (.4, 4.6, 8.8, 13, 17.2, 21.4, 25.6)]; w.box(0, 26.7, 2.55, 2.75, WHITE, 0, 1.6); wins(w, .9, 2.1, ((2, 4, 2), (6, 8, 2), (15, 17, 2), (19, 21, 2), (23, 25, 2)), glass='#6d777a'); w.door(10.3, 11.3, .1, 2.2, '#6d5a4a', 1).door(11.4, 12.4, .1, 2.2, '#6d5a4a', 1)
    w = Wall(471, 5); wins(w, 1, 2.1, ((2, 3.6, 2), (8, 9.6, 2), (14, 15.6, 2))); Wall(471, 7).door(2, 2.9, .1, 2.2, '#6d5a4a')
    # ---- 419: the motor court turned flats: blue and white stripes, open blue slats and tan stone at its street ends, cream between
    CC, BU, TS = '#c5bfa2', '#24446a', '#a08466'; LOOK[419] = dict(c=CC, tr=BU, rest=1, mot=dict(c=CC, t=BU, rail='solid', d='#d6d6d0'))
    def stripes(w, a, b, lo, hi, n): w.panel(a, b, lo, hi, '#d6d6d0'); d = (b - a) / n; [w.box(a + k * d, a + (k + .5) * d, lo, hi, BU, 0, .07) for k in range(n)]
    def slats(w, a, b, lo, hi): w.panel(a, b, lo, hi, '#3a3f42'); [w.box(a + k * .33, a + k * .33 + .1, lo, hi, BU, .1, .45) for k in range(int((b - a) / .33) + 1)]
    w = Wall(419, 0, 0, 0, 1.05).ledge(0, 5, 0, 5.4, TS); stripes(w, 5, 9, .2, 5.4, 8); slats(w, 9, 10.8, .2, 5.3)
    w = Wall(419, 3, 0, .7, 1.12); slats(w, 0, 1.6, .7, 5.9); stripes(w, 1.6, 5.1, .7, 6, 7); w.ledge(5.1, 9.25, .7, 6, TS)
    w = Wall(419, 4, -1, .7, 1.05).panel(-1, 26.3, .7, 1, '#9a9890', 'concrete').ledge(-1, 1.9, .7, 6, TS)
    for a, b in ((2.8, 4.4), (7.1, 8), (8.8, 9.7), (12.2, 13.8)):
        for x in (a - .12, b + .05): w.box(x, x + .07, 1, 6, '#5a5f60', 0, .04)
        w.win(a, b, 4.6, 5.5, 2, 1, WHITE, '#6d777a').win(a, b, 2.1, 3, 2, 1, WHITE, '#6d777a').box(a, b, 4.5, 4.6, BU, 0, .06).box(a, b, 2, 2.1, BU, 0, .06)
    for y in (4.1, 1.5): w.win(19.4, 22, y + .35, y + 1.35, 1, 1, WHITE, '#6d777a').win(19.4, 22, y, y + .33, 3, 1, WHITE, '#6d777a').box(19.3, 22.1, y - .1, y, BU, 0, .06)
    # ---- 1692: an orange bungalow of the 1920s: broad gables with dark red boards and green caps, yellow window frames, flared pillars before its porch
    OG, YF, RB, GC = '#a3562c', '#c39a35', '#7d332e', '#4d6b52'; LOOK[1692] = dict(c=OG, mt='siding', sd=16, s='panel', tr=RB, rc='#565c4c', e=3.1, bk=None, en=None)
    def yel(w, a, b, lo, hi, n=2): return w.box(a - .12, b + .12, lo - .12, hi + .12, YF, 0, .05).win(a, b, lo, hi, n, 1, YF, '#7d8784', .07)
    def rake(w, a, r, b, lo, hi, o=.35): [w.bar(p, q, u, v, c, t, o) for c, t, k in ((RB, .24, 0), (GC, .07, .16)) for p, q, u, v in ((a, r, lo + k, hi + k), (r, b, hi + k, lo + k))]; return w
    w = Wall(1692, 5, 0, .2).gable(-.2, 7.4, 2.75, 4.05, OG, 3.5, 1.5, '#565c4c', RB); rake(w, -.2, 3.5, 7.4, 2.75, 4, 1.55); w.panel(1.4, 5.8, .9, 2.7, '#4a332a').win(1.7, 5.2, 1.4, 2.6, 1, 1, YF, '#8a8f8c', .08).box(1.4, 5.8, .3, .95, OG, 1, 1.2, 'siding').box(.5, 6.6, 2.6, 2.85, RB, 1, 1.3)
    for a in (.7, 5.75): w.box(a - .15, a + .75, .2, .9, OG, .9, 1.4, 'siding').box(a - .05, a + .65, .9, 1.8, OG, .95, 1.37, 'siding').box(a + .03, a + .57, 1.8, 2.65, OG, 1, 1.33, 'siding')
    w = Wall(1692, 0); yel(w, 6.9, 8.8, 1.4, 2.6, 2); yel(w, 2, 3.2, 1.4, 2.6); w = Wall(1692, 2); yel(w, .15, .75, 1.4, 2.7, 1); rake(w, -.4, 3.05, 6.5, 2.75, 4.35, .5); w.box(1.9, 3.7, 0, 3.6, '#6a3a30', 0, .5, 'brick').box(2.2, 3.4, 3.6, 5.6, '#6a3a30', -.1, .5, 'brick').box(2.1, 3.5, 5.6, 5.8, '#7d4a3e', -.2, .6, 'brick'); yel(w, 4.2, 4.9, 1.4, 2.7, 1)
    w = Wall(1692, 3); yel(w, 1.2, 3, 1.4, 2.6, 2); w = Wall(1692, 4); yel(w, .6, 1.9, 1.4, 2.6, 2); w = Wall(1692, 6)
    for a in (2, 6.5, 10.5, 14.5): yel(w, a, a + 1.4, 1.4, 2.6, 2)
    # ---- 3234: a mint green cottage with a steep little gable over an arched brown door and rails of the same green
    MG = '#8cc3a0'; LOOK[3234] = dict(c=MG, mt='siding', sd=16, s='panel', tr=WHITE, rc='#b9bcb7', e=3.6, en=None)
    w = Wall(3234, 3, -1, 0, 1.2).gable(-.9, 2.85, 2.6, 4.75, MG, 1.4, .9, '#b9bcb7', WHITE).box(.85, 1.95, .6, 2.55, WHITE, .0, .07).door(.95, 1.85, .65, 2.45, '#5a3f2f').arch(.95, 1.85, 2.45, 2.8, WHITE, '#5a3f2f', .33, .08).box(2.95, 5.35, 1.2, 2.8, WHITE, 0, .05).win(3.1, 5.2, 1.35, 2.65, 3, 1, WHITE, '#a5aca8', .07).box(-.9, 6, .1, .6, '#6b665e', 0, 1.4, 'concrete').rail(-.9, .7, .6, 1.4, MG, 1.35).rail(2.1, 6, .6, 1.4, MG, 1.35).box(-.9, .7, 1.4, 1.48, WHITE, 1.3, 1.42).box(2.1, 6, 1.4, 1.48, WHITE, 1.3, 1.42)
    for k in range(3): w.box(.7, 2.1, 0, .15 + k * .17, '#6b665e', 0, 1.9 - k * .2, 'concrete')
    w = Wall(3234, 4); [w.box(a - .1, b + .1, lo - .1, hi + .1, WHITE, 0, .05).win(a, b, lo, hi, n, 1, WHITE, '#7d8784', .07) for a, b, lo, hi, n in ((2.4, 3.5, 2.05, 2.8, 2), (7.3, 8.5, 2.1, 2.8, 2), (4.9, 5.6, 3.9, 4.9, 1))]
    w = Wall(3234, 1); [w.box(a - .1, b + .1, lo - .1, hi + .1, WHITE, 0, .05).win(a, b, lo, hi, 1, 2, WHITE, '#7d8784', .07) for a, b, lo, hi in ((3.7, 4.6, 4, 5.1), (5, 5.9, 4, 5.1), (1, 2, 1.5, 2.6))]; w = Wall(3234, 2); wins(w, 1.4, 2.6, ((2, 3.4, 2), (7.5, 9, 2)))
    # ---- 3257: a grey boarded house with white corners, now an insurance office: a gabled porch on white posts, a dark red door, small-paned windows
    GRB = '#666a6c'; LOOK[3257] = dict(c=GRB, mt='siding', sd=16, s='panel', tr=WHITE, rc='#43474b', e=4.6, en=None); SIGNS[3257, 3] = ['Elk Insurance']
    def pane(w, a, b, lo, hi, n=1): m = (lo + hi) / 2; w.box(a - .12, b + .12, lo - .12, hi + .12, WHITE, 0, .05); d = (b - a) / n; [w.win(a + k * d + .03, a + (k + 1) * d - .03, lo, m, 1, 1, WHITE, '#7d8587', .07).win(a + k * d + .03, a + (k + 1) * d - .03, m, hi, 3, 2, WHITE, '#7d8587', .07) for k in range(n)]; return w
    w = Wall(3257, 3).gable(-.3, 3.9, 3.55, 4.85, GRB, 1.8, 1.7, '#43474b', WHITE).sign(.95, 2.65, 3.75, 4.45, 1.74).box(0, 3.6, 0, 1.05, '#8d8b85', 0, 1.55, 'concrete').door(1.35, 2.2, 1.1, 3.05, '#7a2e2a', 1); pane(w, .25, .9, 2.3, 3.2); pane(w, 4.15, 4.95, 2.25, 3.2); pane(w, 4, 5, 4.4, 5.5) if 0 else None
    for x in (0, 1.15, 2.3, 3.45): w.box(x, x + .13, 1.05, 3.6, WHITE, 1.4, 1.53)
    w.rail(0, 1.15, 1.1, 2, WHITE, 1.48).rail(2.4, 3.5, 1.1, 2, WHITE, 1.48); [w.box(1.25, 2.35, 0, 1.05 - k * .26, '#8d8b85', 1.55, 1.95 if k > 1 else 1.7 + k * .15, 'concrete') for k in range(1, 4)]
    w = Wall(3257, 1); pane(w, .5, 2.4, 2, 3.2, 2); w = Wall(3257, 5); pane(w, 1.8, 2.8, 2, 3.2); w = Wall(3257, 6); pane(w, .2, .8, 2.2, 3); pane(w, 1.3, 2.4, 2, 3); pane(w, 3.4, 6.1, 2, 3.05, 3); pane(w, 9, 10, 2, 3); w.box(-.0, .8, .1, .9, '#c9cbca', .1, .5)
    w = Wall(3257, 7); [pane(w, *q) for q in ((.4, 1.3, 1.6, 3.3), (3.1, 3.8, 2.4, 3.3), (5.7, 6.7, 1.6, 3.3), (9.3, 10.3, 1.7, 3.3), (10.8, 11.8, 1.7, 3.3), (2.7, 4.3, 4.7, 5.9, 2))]; w = Wall(3257, 0); [pane(w, *q) for q in ((2, 3.4, 1.9, 3.2, 2), (8, 9.4, 1.9, 3.2, 2))]
    # ---- 3030: four row homes that step down the hill, brown, cream, light grey and sage, each with a gabled front beside a balcony over two doors
    TIM = '#4d3527'
    for k, (i, c, e) in enumerate(((3030, '#8f7b68', 7.2), (103030, '#c2b07d', 6.6), (203030, '#aca69a', 6), (303030, '#8c9179', 5.4))):
        LOOK[i] = dict(mo=None, c=c, mt='siding', sd=20, s='panel', tr=WHITE, rc='#5d6163', e=e, en=None); w = Wall(i, 1, 0, 0, (1.2, 1, 1.077, 1.077)[k]); D = ('#3b5573', '#2f2c2b', '#26282a', '#5a2a28')[k]
        w.box(2.4, 6.3, .15, 5.1, c, 0, .7, 'siding').gable(2.1, 6.55, 4.9, 6.1, '#3a2d28', 4.35, 1.15, '#5d6163', WHITE).box(2.4, 6.3, 4.75, 4.95, WHITE, 0, .75).box(2.4, 2.52, .15, 5, WHITE, 0, .74).box(6.18, 6.3, .15, 5, WHITE, 0, .74)
        w.win(3.7, 5.2, 3.9, 4.9, 2, 1, WHITE, '#7d8b90', .76).box(3.35, 5.55, .75, 2.35, WHITE, .7, .74).win(3.45, 5.45, .85, 2.25, 4, 1, WHITE, '#8d9a98', .76).box(4.25, 4.7, 3.2, 3.35, '#3a322c', .7, .95)
        w.box(-.05, 2.6, 2.4, 2.62, WHITE, 0, 1.5).rail(-.05, 2.6, 2.62, 3.6, WHITE, 1.45).win(.5, 1.05, 4, 4.5, 1, 1, WHITE, '#7d8b90').door(1.5, 2.25, 2.65, 4.6, D, 1).door(.35, 1.1, .1, 2.05, D, 1).door(1.5, 2.25, .1, 2.05, D, 1)
        w.box(-.4, 2.9, 2.15, 2.4, TIM, .9, 1.7).box(-.3, -.12, 0, 2.2, TIM, 1.4, 1.58).box(2.35, 2.53, 0, 2.2, TIM, 1.4, 1.58)
        for x in (-.2, .5, 1.2, 1.9, 2.6): w.box(x, x + .08, 2.4, 2.52, TIM, .2, 1.85)
        w = Wall(i, 3); wins(w, 3.9, 5, ((1, 2.4, 2), (4.4, 5.8, 2)), glass='#7d8b90'); w.win(1, 2.4, 1, 2.2, 2, 1, WHITE, '#7d8b90').door(4.4, 5.9, .1, 2.2, WHITE, 1)
    w = Wall(303030, 2).panel(0, 15, 0, 9.5, '#8f7b68', 'siding').put('Y', 0, 15, 5.5, 8.8, '#8f7b68', 7.5, 'siding', .04, 0).panel(0, 15, 0, .45, '#cfcdc5', 'concrete', .04).box(4.1, 8.2, .3, 5.7, '#8f7b68', 0, .5, 'siding').box(3.7, 8.6, 5.7, 5.85, WHITE, 0, .75).skirt(3.7, 8.6, 5.85, 6.15, '#5d6163', .8, 4, 8.3).box(4.1, 4.22, .3, 5.7, WHITE, 0, .54).box(8.08, 8.2, .3, 5.7, WHITE, 0, .54).box(.65, .8, .3, 5.6, WHITE, 0, .06).box(14.75, 14.9, .3, 5.6, WHITE, 0, .06)
    w.win(4.8, 7.6, 4.1, 5.6, 3, 1, WHITE, '#8d9a98', .55).win(5.1, 7.3, 1.3, 2.8, 2, 2, WHITE, '#8d9a98', .55).win(9.1, 9.7, 4.5, 5.5, 1, 2, WHITE, '#8d9a98').win(9.1, 9.7, 1.8, 2.8, 1, 2, WHITE, '#8d9a98').box(8.05, 8.65, 7.3, 8, WHITE, 0, .05)
    w = Wall(3030, 0); wins(w, 4.2, 5.4, ((3, 4.4, 2), (9.5, 10.9, 2)), glass='#7d8b90'); wins(w, 1.2, 2.4, ((3, 4.4, 2),), glass='#7d8b90')
    # ---- 3258: a low office, dark blue below and light grey above, a ramp to its door
    LG, NB = '#a9a89f', '#27405f'; LOOK[3258] = dict(c=LG, mt='siding', sd=22, s='panel', tr='#c4a877', rc='#5d6368', e=4.05, ridge=5.7, hip=1, en=None)
    def band(e, L, g, t, *a): w = Wall(3258, e, *a); k = a[2]; x = a[0]; return w.panel(x, x + L / k, g, t, NB, 'siding').box(x, x + L / k, t, t + .12, WHITE, 0, .05).panel(x, x + L / k, 0, g, '#b0a68f', 'concrete')
    w = band(0, 19.3, .65, 2, -.2, 0, 1.16)
    for a, b in ((1.4, 2.4), (2.6, 3.6), (3.8, 4.8), (5, 6), (6.9, 7.9), (8, 9.1), (9.2, 10.2), (10.4, 11.4), (11.7, 12.6), (12.8, 13.9)): w.win(a, b, 2.2, 3.1, 1, 2, '#6b5a48', '#6d777a')
    w.box(14.2, 15.4, .2, 1.1, '#c9cbca', .1, .5).box(14.4, 14.5, 1.1, 3.2, WHITE, 0, .1); w = band(1, 13.1, 1.3, 2.3, 0, .4, 1.26).panel(0, 10.4, .4, 1.3, '#a59c85', 'concrete', .04).box(.2, 1.4, 1.35, 3.5, BLACK, 0, .05).door(.32, 1.28, 1.4, 3.4, '#c9cac5')
    for a, b in ((1.5, 2.6), (2.75, 3.9), (7.95, 9.35)): w.win(a, b, 2.6, 3.65, 1, 1, '#6b5a48', '#59645f')
    w.box(6.3, 6.7, 2.45, 3.1, '#8b8f90', 0, .15).box(0, 3, .4, 1.3, '#a59c85', 0, 1.3, 'concrete').rail(0, 3, 1.3, 2.2, '#3a4045', 1.25); w.q.append(['V', 3.78, 12.6, 0, .9, '#a59c85', 'concrete', .05, 1.3, .1]); w.bar(3, 10, 2.2, 1.3, '#3a4045', .06, 1.25); [w.box(x, x + .05, 1.1 - (x - 3) * .1, 2.2 - (x - 3) * .128, '#3a4045', 1.22, 1.28) for x in (4.5, 6, 7.5, 9)]
    w = band(2, 19.3, .7, 2.05, 1, .3, 1.02).win(8.4, 9.8, 2.35, 3.3, 2, 1, '#6b5a48', '#59645f').door(18.4, 19.2, 1.4, 3.1, NB).box(16.8, 16.9, .8, 3.6, WHITE, 0, .1); w = band(3, 13.1, .55, 1.55, 2.9, .3, 1.56).door(5.2, 6, .8, 2.4, NB).box(5, 6.2, .3, .75, '#a59c85', 0, 1.4, 'concrete').box(7.9, 8.8, .35, 1.2, '#c9cbca', .1, .45)
    for a, b in ((6.85, 7.75), (9.5, 10.5)): w.win(a, b, 1.7, 2.6, 1, 2, '#6b5a48', '#8d9a98')


def laurel(Wall):
    # ---- 391: grey panels in squares, the taller middle flush with the street; red window frames, a boarded shop window painted over, a steel stair behind
    DG, MG, LG, RED, ST = '#6c6d73', '#8b8c92', '#a6a7ad', '#7a3434', '#54575b'
    LOOK[391] = dict(c='#77787e', mt='stucco', s='panel', tr='#5d5e63', en=None)
    def joints(w, L, hs=(1.1, 2.2, 3.3)): [w.box(0, L, h, h + .03, '#5c5d62', .03, .045) for h in hs]; return w
    w = Wall(391, 1).panel(0, 26.4, 0, 1.1, DG).panel(0, 7.5, 1.1, 4.2, LG).panel(7.5, 18.6, 1.1, 3.4, MG).panel(7.5, 24.6, 3.4, 4.2, '#74757b').panel(18.6, 24.6, 0, 3.4, '#9a9ba1').panel(24.6, 26.4, 1.1, 4.2, LG); joints(w, 18.6)
    w.win(9.7, 14.7, 1.2, 3.3, 3, 2, RED, '#8d979c').panel(18.9, 23.6, .25, 2.6, '#46a35c', o=.05).box(19.15, 20.4, .6, 2.3, '#f0862c', .05, .07).box(20.6, 22, .45, 2.45, '#f4b6c8', .05, .07).box(20.9, 21.7, .9, 1.9, '#f2f0e8', .07, .09).box(22.3, 23.4, .7, 2.2, '#f0862c', .05, .07).box(19.45, 20.1, 1, 1.75, '#1f1f21', .07, .09).box(22.6, 23.1, 1.1, 1.8, '#1f1f21', .07, .09)
    w.box(21.3, 25.4, 3.35, 4.5, '#e4e2dc', 0, .3).box(24.9, 26.4, 0, .35, '#8d8b85', 0, 1.4, 'concrete').rail(24.9, 26.4, .35, 1.3, WHITE, 1.35).box(25.3, 26.3, .8, 1.6, '#b8975f', 1.36, 1.4)
    for k in range(8): w.box(9.6 + k * 1.8, 10.9 + k * 1.8, 5.2, 5.8, '#2e3136', 0, .04)
    w = Wall(391, 2).panel(0, 13.1, 0, 1.1, DG).panel(0, 13.1, 1.1, 4.2, LG).panel(3.3, 7.2, 1.9, 3.9, '#e0dfda', 'siding', .05).panel(9.9, 12, 1.9, 3.9, '#e0dfda', 'siding', .05); joints(w, 13.1, (1.1, 1.9))
    w = Wall(391, 3).panel(0, 4.2, 0, 1.1, DG).panel(0, 4.2, 1.1, 4.2, LG).panel(0, 4.2, 1.9, 3.9, '#e0dfda', 'siding', .05).panel(4.2, 26.4, 0, 4.2, '#85868c').win(5, 8.2, 2, 3.5, 2, 1, RED, '#5c5f63').box(16.7, 17.5, 3.2, 4.15, RED, 0, .04).panel(18.5, 23.5, 3, 4.15, '#dcdbd6', 'siding', .05)
    w.box(8.5, 12, 4, 4.18, ST, 0, 1.1).rail(8.5, 12, 4.2, 5.15, ST, 1.08).bar(12, 17.6, 4.08, .1, ST, .22, 1.05).bar(12, 17.6, 4.08, .1, ST, .22, .15).bar(12, 17.6, 5.1, 1.1, ST, .06, 1.05)
    for x in (8.5, 11.9): w.box(x, x + .12, 0, 4, ST, .95, 1.07)
    for k in range(12): w.box(12 + k * .46, 12.32 + k * .46, 3.72 - k * .33, 3.78 - k * .33, ST, .15, 1.05)
    w = Wall(391, 0).panel(0, 13.1, 0, 4.2, '#85868c').box(.3, 4.8, 0, 3, '#c5c6c8', 0, .6).win(2.2, 3.1, 1.4, 2.2, 2, 2, '#8d8f92', '#3d4144', .62).panel(4.8, 12.6, 0, 3, '#3c3d40').box(4.8, 12.6, 3, 3.3, '#c9cace', 0, 1.9)
    # ---- 233: a small coffee house, orange-red, with a white false front on white posts
    OR2, FW = '#e2552f', '#ebe9e3'; LOOK[233] = dict(c=OR2, mt='stucco', s='panel', tr='#b8402a', en=None, bk=None); SIGNS[233, 3] = ['Harbor Espresso']
    Wall(233, 0).panel(0, 2.3, 0, 4.2, FW).box(6.2, 7.2, 4.1, 4.85, OR2, -.3, .05); Wall(233, 2).panel(16.3, 18.6, 0, 4.2, FW)
    w = Wall(233, 3).panel(0, 8.8, 0, 2.9, '#24272a').win(.4, 4.3, .4, 2.75, 2, 1, WHITE, '#2c3033').door(4.6, 5.5, .1, 2.6, WHITE, 1).win(5.8, 8.4, .4, 2.75, 2, 1, WHITE, '#2c3033').box(0, 8.8, 2.85, 3.35, FW, 0, 1.2).box(0, 8.8, 3.35, 5.15, FW, 1.05, 1.2).sign(1, 7.8, 3.4, 4.4, 1.22)
    for x in (0, 2.1, 4.25, 6.4, 8.55): w.box(x, x + .25, 0, 2.85, WHITE, 1, 1.2)
    # ---- 292: two storeys of grey-green stucco over shop fronts between brick piers: green awnings, a cream band, a wide roof edge on teal brackets
    SG, BRK, AWN, CRM, RUST, TEAL = '#8a8876', '#6a3d33', '#2c5346', '#ddd2b6', '#b5552e', '#2f8f8c'
    LOOK[292] = dict(c=SG, mt='stucco', s='panel', tr=RUST, en=None, bk=None); SIGNS[292, 3] = ['Fogbank Bikes']
    w = Wall(292, 3, .3, 0, 1.06).panel(.3, 16.7, 0, 3.9, '#d8d4c8').box(.3, 16.7, 3.95, 4.65, CRM, 0, .15).box(.3, 16.7, 3.88, 3.98, RUST, 0, .18).box(.3, 16.7, 4.62, 4.7, RUST, 0, .18).sign(11.6, 14.1, 4.05, 4.6, .17)
    for a, b in ((.3, 1.1), (5.5, 6.2), (10.9, 11.6), (16, 16.7)): w.box(a, b, 0, 3.9, BRK, 0, .12, 'brick')
    for a, b in ((2.6, 5.5), (6.2, 10.9), (11.6, 16)): w.skirt(a, b, 3.2, 3.9, AWN, .9, a, b)
    w.door(1.4, 2.2, .15, 2.5, WHITE, 1).win(2.5, 5.3, .8, 2.9, 3, 1, WHITE, '#9aa39f').win(6.4, 7.2, .8, 2.9, 1, 1, WHITE, '#6f7a78').door(7.3, 8.05, .15, 2.5, WHITE, 1).win(8.2, 10.7, .8, 2.9, 2, 1, WHITE, '#6f7a78').win(11.7, 13.5, .6, 2.9, 2, 1, '#3a3d40', '#2c3033').door(13.8, 14.55, .15, 2.6, '#3a3d40', 1).door(14.6, 15.35, .15, 2.6, '#3a3d40', 1)
    for a in (2.1, 3.8, 7, 8.8, 12.1, 13.8): w.win(a, a + .95, 5.3, 6.7, 1, 2, WHITE, '#8c979c').box(a - .1, a + 1.05, 5.08, 5.2, RUST, 0, .1)
    lamps(w, (.75, 5.85, 10.95, 15.9), 5); w.eave(.3, 16.7, .5, RUST, .9, .3).box(.3, 16.7, 7.5, 7.6, TEAL, 0, .75)
    for x in (.5, 3.2, 5.9, 8.6, 11.3, 14, 16.4): w.put('L', x, x + .05, 7.05, 7.55, TEAL, .08, .75, .05)
    w = Wall(292, 2, -2.5, 0, .86).panel(-2.5, 15.8, 0, 4.4, '#7d5550').box(-2.5, 15.8, 4.4, 4.6, SG, 0, .1).win(-.9, 2.3, 2, 2.7, 2, 1, RUST, '#9aa3a8').win(5.1, 6.9, 2, 2.7, 1, 1, RUST, '#9aa3a8')
    for a, b in ((3.5, 4.5), (7.3, 8.3), (15, 15.8)): w.box(a, b, 0, 4.4, SG, 0, .08)
    for a, b in ((-.3, 1.4), (5, 6.5), (9.8, 11.2), (12.4, 13.8)): w.win(a, b, 5.4, 7, 1, 2, WHITE, '#8c979c')
    Wall(292, 1).panel(0, 17.4, 0, 8.6, '#8d8a78', 'concrete').win(5.6, 6.4, 5.4, 6.6, 1, 2, WHITE, '#6f7a78').win(9.2, 9.9, 5.5, 6.7, 1, 2, WHITE, '#6f7a78').win(4.3, 5, 3.4, 4.4, 1, 1, '#5a5348', '#3d4144').door(13.5, 14.3, 0, 2.1, '#5a5348')
    # ---- 229: a clinic of many short walls under shed roofs: grey-tan boards, a dark strip of windows on each wall with a hood over it
    CL, HD = '#615b51', '#3f4347'; LOOK[229] = dict(c=CL, mt='siding', sd=14, s='panel', tr='#35383b', rc=HD, hips=1, en=None, bk=None)
    def strip(e, a, b, lo=1.5, hi=2.4): return Wall(229, e).win(a, b, lo, hi, max(1, round((b - a) / 1.1)), 1, '#2f3133', '#4a5356').box(a - .3, b + .3, hi + .1, hi + .32, HD, 0, .55)
    for e, L in ((0, 3.9), (1, 5), (6, 4.5), (8, 3.4), (13, 4.1), (15, 4.8), (24, 3.9)): strip(e, .6, L - .6)
    strip(14, 1.1, 2.1, 1.2, 2.3); strip(16, 3.4, 8).box(4.3, 4.7, 1.2, 1.7, WHITE, 0, .04); strip(19, 4.5, 10.5, 1.9, 2.5); Wall(229, 20).panel(5, 6.7, 0, 2.9, '#2c2a29').door(5.3, 6.4, 0, 2.5, '#3a3432')
    # ---- 464: a dental clinic of tan brick under a pale metal hip roof: small-paned white windows, a timber gable over the door, a roof window in a gable
    TB2, MR, TIM = '#7f7566', '#c9cdcc', '#8a6a48'; LOOK[464] = dict(c=TB2, s='brickmod', tr=WHITE, rc=MR, en=None, bk=None)
    def sq(w, *L):
        for a, b, lo, hi, *n in L: w.win(a, b, lo, hi, n[0] if n else 2, 2, WHITE, '#8d979a')
        return w
    w = sq(Wall(464, 3), (1.7, 2.7, 1.9, 2.8), (4.4, 5.1, 1.9, 2.8), (5.2, 5.9, 1.9, 2.8)).panel(8.4, 12.9, .3, 2.9, '#3a3d3e').win(8.6, 11, 1, 2.8, 3, 1, WHITE, '#59636a', .06).gable(3.6, 9.2, 3.3, 4.75, WHITE, 6.4, 3, MR, WHITE).put('Y', 4.5, 8.3, 3.5, 4.4, '#56626a', 6.4, 'plaster', .07)
    for x in (8.2, 11.1): w.box(x, x + .2, 0, 3, WHITE, 0, .12)
    w = sq(Wall(464, 6), (.2, 1.6, 1, 2.7, 2)).door(1.95, 2.9, .15, 2.5, WHITE, 1).gable(-.4, 4.1, 2.95, 4.2, '#a08f7a', 1.85, .9, MR, TIM).box(-.2, 3.9, 2.8, 2.98, TIM, .9, 1.25)
    for x in (-.1, 3.65): w.box(x, x + .16, 0, 2.9, TIM, 1.05, 1.21)
    sq(Wall(464, 0), (2.6, 3.4, 1.9, 2.7)); sq(Wall(464, 2, 0, 0, .86), (6.3, 9, 1.9, 2.45, 4), (17.3, 18.6, 1.6, 2.5)).box(11.7, 12.2, .7, 1.6, '#c9c9c4', 0, .2); Wall(464, 1).gable(3.4, 8.2, 3.3, 4.6, WHITE, 5.8, 3, MR, WHITE).put('Y', 4.3, 7.3, 3.5, 4.3, '#56626a', 5.8, 'plaster', .07)
    # ---- 1696: dark upright boards under a broad roof; a deck with a brown rail, a ramp and steps along the front
    DW, RL = '#40342f', '#6b4030'; LOOK[1696] = dict(c=DW, mt='planks', sd=1, s='panel', tr='#2f2724', rc='#6d6462', en=None, bk=None)
    w = Wall(1696, 1).box(1.5, 13.5, 0, 1.1, '#5a3a2c', 0, 1, 'planks').rail(1.5, 2.2, 1.1, 2, RL, 1).rail(10.9, 13.5, 1.1, 2, RL, 1).door(3.3, 4.2, 1.15, 3, '#b59a78').win(5.5, 7, 1.9, 2.9, 2, 1, '#2f2724', '#3d4447').win(8.6, 10.1, 1.9, 2.9, 2, 1, '#2f2724', '#3d4447').box(4.6, 5.1, 1.9, 2.5, WHITE, 0, .04)
    w.q.append(['V', 2.2, 10.9, 0, 1.1, '#5a3a2c', 'planks', 1, 1.9, .1]); w.bar(2.2, 10.9, 2, 1, RL, .07, 1.88).bar(2.2, 10.9, 1.55, .55, RL, .05, 1.88)
    for k in range(8): x = 2.2 + k * 1.24; w.box(x, x + .08, 1.1 - k * .143, 2 - k * .143, RL, 1.82, 1.9)
    for x in (1.5, 4.5, 7.5, 10.5, 13.4): w.box(x, x + .14, 1.1, 3, DW, .85, .99)
    for k in range(1, 4): w.box(11.2, 13.2, 0, 1.1 - k * .27, '#5a3a2c', 1, 1 + k * .3, 'planks')
    w = Wall(1696, 3).box(6.3, 9.2, 0, .9, '#5a3a2c', 0, 1.2, 'planks').rail(6.3, 7, .9, 1.8, RL, 1.2).rail(8.4, 9.2, .9, 1.8, RL, 1.2).door(7.2, 8.1, .95, 2.9, '#4a3326')
    for k in range(1, 4): w.box(7, 8.4, 0, .9 - k * .22, '#5a3a2c', 1.2, 1.2 + k * .26, 'planks')
    # ---- 3248: plain tan stucco, a board fence at its corner
    LOOK[3248] = dict(c='#d6b39b', mt='stucco', s='panel', tr='#a8917c', en=None, bk=None); Wall(3248, 1).win(16, 16.9, 4, 4.7, 1, 1, '#8d8f92', '#59636a').box(14.6, 17.1, 0, 1.7, '#9a5a3c', .9, 1, 'planks')
    # ---- 1698: a bank of tan stucco and mixed brick, a row of arched openings, a dark hip roof with deep eaves
    TS2, BK2, DKG = '#93876f', '#5a3830', '#2b2e30'; LOOK[1698] = dict(c=TS2, mt='stucco', s='panel', tr='#3d423e', rc='#4f5650', en=None, bk=None)
    def arched(w, a, b, lo=1, top=2.5, o=.05): return w.win(a, b, lo, top - .45, 1, 1, BK2, DKG, o).arch(a, b, top - .45, top, BK2, DKG, .45, o)
    w = Wall(1698, 1).panel(8.6, 19.3, 0, 3.3, BK2, 'brick').box(6.4, 7.6, 1.2, 2.6, '#2d3a4a', 0, .1).box(6.6, 7.4, 1.7, 2.3, '#8fa3ad', .1, .12)
    for a, b in ((9, 10.2), (10.8, 12), (12.8, 14), (14.6, 16), (16.6, 17.8), (18.4, 19.2)): arched(w, a, b)
    w = Wall(1698, 4).box(.9, 2.5, 0, 3.3, BK2, 0, .5, 'brick').box(7.6, 9.3, 0, 3.3, BK2, 0, .5, 'brick').panel(5.3, 7.6, 0, 3.3, BK2, 'brick').door(5.7, 7.3, 0, 2.3, '#3a3632', 1).arch(5.7, 7.3, 2.3, 2.9, BK2, DKG, .6)
    Wall(1698, 7).hedge(0, 6.5, 0, 1.7, '#3f5a36', .7, 1.7).win(1, 2.2, 1.2, 2.6, 1, 1, '#3a3836', '#3d4447').win(3.6, 4.8, 1.2, 2.6, 1, 1, '#3a3836', '#3d4447'); Wall(1698, 0).win(.5, 1.7, 1.1, 2.6, 2, 1, '#3a3836', '#3d4447').box(3.1, 3.7, 1.9, 2.3, WHITE, 0, .04)
    # ---- 3271: apartments, brown shingles flaring out over a tan ground floor, white windows in teal frames, a tall dark stair hall
    BSH, TN3, TL3, GL3 = '#43322d', '#b5a590', '#6a968e', '#6f7b80'; LOOK[3271] = dict(mo=None, c=TN3, mt='stucco', s='panel', tr=TL3, rc='#4a4441', e=5.66, en=None)
    def shingled(e, L): return Wall(3271, e).panel(0, L, 2.6, 5.7, BSH, 'shingle').skirt(0, L, 2.35, 2.8, BSH, .35, 0, L).box(0, L, 2.25, 2.37, TL3, 0, .38)
    def framed(w, lo, hi, *L):
        for a, b in L: w.box(a - .12, b + .12, lo - .12, hi + .12, TL3, 0, .05).win(a, b, lo, hi, 2, 1, WHITE, GL3, .07)
        return w
    w = framed(shingled(2, 28.2), 3.4, 4.9, (1.7, 3.1), (4.5, 5.9), (8.6, 9.9), (11.4, 12.8), (17.7, 19), (22.3, 23.7), (25.1, 26.5)); framed(w, .8, 2.2, (1.7, 3.1), (4.5, 5.9), (8.6, 10), (11.5, 12.8), (17.6, 19), (22.6, 24), (25.1, 26.6))
    w.panel(19.55, 21.75, 0, 5.3, '#33292a', o=.06).box(19.4, 19.55, 0, 5.4, TL3, 0, .12).box(21.75, 21.9, 0, 5.4, TL3, 0, .12).box(19.4, 21.9, 5.28, 5.42, TL3, 0, .12).door(20.2, 21.1, .5, 2.5, '#2d2a28').door(7.2, 8, .1, 2.1, '#3a3330')
    for k in range(3): w.box(20, 21.5, 0, .5 - k * .17, '#8d8b85', 0, .6 + k * .3, 'concrete')
    w = shingled(3, 11.7).door(7.2, 7.9, .2, 2.25, '#8d8f8c').box(6.3, 6.6, .9, 1.5, '#c9c9c4', 0, .15); shingled(1, 11.7)
    w = framed(shingled(0, 28.2), 4.3, 5.3, (1.6, 3), (5, 6.4), (8.5, 9.9), (12, 13.4), (14.8, 16.2), (18.3, 19.7), (21.8, 23.2), (25.2, 26.6))
    # ---- 1526: two storeys of tan ribbed metal over a stone base, a blue roof; glass up the middle of its gable end
    TM, STN, BLU2, GLS = '#a39a84', '#8f7a5c', '#2f4f7c', '#5d6f7a'; LOOK[1526] = dict(c=TM, mt='planks', sd=3, s='panel', tr='#3f5f8a', rc='#4a6a94', en=None, bk=None); SIGNS[1526, 2] = ['Harbor Office Supply']
    w = Wall(1526, 3, 1.2, 0, 1.13).ledge(1.2, 21, 0, 5, STN)
    for a, b, lo, hi in ((7, 10.8, 2.6, 4.4), (11.4, 15.2, 2.6, 4.4), (2.2, 5.4, 2.2, 4.1), (7, 10.8, 5.4, 7.3), (11.4, 15.2, 5.4, 7.3), (16.9, 20, 6.2, 7.3)): w.win(a, b, lo, hi, 3, 1, '#d9d9d4', GLS, .13)
    w.panel(2.1, 5.4, 6.3, 7.3, '#2a2c2e', o=.05).box(16.9, 20, 2.2, 4.1, '#27406b', .1, .14).hedge(6, 18, 0, 1.9, '#2c4a2a', .4, 1.8)
    w.q.append(['V', w.x(7), w.x(10.8), 7.6, 8, GLS, 'plaster', .03, .06, 9]); w.q.append(['V', w.x(11.4), w.x(15.2), 7.6, 9, GLS, 'plaster', .03, .06, 8])
    w = Wall(1526, 2).ledge(8, 27, 0, 1.2, STN).ledge(8, 11, 1.2, 2.5, STN).ledge(29, 34.4, 0, 3.2, STN).panel(30.5, 34.2, 4.3, 5.3, '#2a2c2e').skirt(29.2, 33.2, 2.5, 3.1, BLU2, 1.2, 29.2, 33.2).door(31.5, 32.3, .2, 2.4, '#3a3d40', 1).door(32.3, 33.1, .2, 2.4, '#3a3d40', 1).sign(31.2, 33, 3.25, 4.2, .1)
    for a in (10, 12.3, 17.6, 20, 25.2, 27.8): w.win(a, a + 1.2, 4.3, 5.1, 2, 1, WHITE, '#7d8a8c')
    for a, b in ((20.2, 21.3), (22.5, 23.1), (25.2, 26.3)): w.win(a, b, 1.3, 2.1, 2 if b - a > 1 else 1, 1, WHITE, '#7d8a8c')
    for x in (29.3, 33): w.box(x, x + .12, 0, 2.5, BLU2, 1.05, 1.17)
    w = Wall(1526, 1).door(13.8, 14.7, .2, 3, '#e6e6e2').door(14.7, 15.6, .2, 3, '#e6e6e2').box(4.7, 5.1, 3, 3.4, '#8d8f8c', 0, .06)
    for a, b, lo in ((7.4, 8, 2.1), (12.8, 13.2, 1.8), (17.3, 17.7, 1.9), (19, 19.5, 2)): w.win(a, b, lo, 3, 1, 1, WHITE, '#7d8a8c')
    # ---- 1701: tan panels in a dark frame under a dark roof edge
    TP2, DK2 = '#c2a893', '#2b2928'; LOOK[1701] = dict(c=TP2, mt='stucco', s='panel', tr=DK2, e=4, flat=1, en=None, bk=None)
    w = Wall(1701, 2).eave(0, 29.1, .7, DK2, .5, .5).panel(18.5, 19.9, 0, 3.6, DK2)
    for x in (4.2, 12, 27.6): w.box(x, x + .5, 0, 3.6, DK2, 0, .15)
    for a, b in ((6.3, 8), (10, 11.8), (13.9, 15.7)): w.win(a, b, 1.5, 2.4, 1, 1, '#8a8d88', '#7d8a8c')
    w = Wall(1701, 3, 2.5, 0, 1.14).eave(2.5, 20, .7, DK2, .5, .5).panel(2.5, 12, 0, 3.6, DK2).door(9.3, 10.1, .3, 2.7, DK2, 1).door(10.1, 10.9, .3, 2.7, DK2, 1).box(13.3, 15.5, 1.1, 3.4, TP2, 0, .25).win(12.3, 13.2, 1.9, 3.2, 1, 1, DK2, '#9fb0b8').win(15.6, 18.5, 1.9, 3.2, 2, 1, DK2, '#9fb0b8').win(18.6, 19.8, 1.9, 3.2, 1, 1, DK2, '#9fb0b8')
    for a, b in ((4.7, 5.8), (7, 8.2)): w.box(a, b, 0, 3.6, TP2, 0, .3)
    w = Wall(1701, 1).box(1.3, 4.2, 3.05, 3.2, DK2, 0, 1).door(2.2, 3.7, .2, 2.9, '#c9b29d').box(11.6, 15, 3.05, 3.2, DK2, 0, 1).door(12.3, 13.1, .2, 2.6, DK2).door(18.7, 19.6, .2, 2.5, DK2).box(15.6, 16.8, 1, 2.1, '#9aa0a3', 0, .25)
    Wall(1701, 0).eave(0, 29.1, .7, DK2, .5, .5).win(1, 16.5, 2.2, 3.4, 9, 1, WHITE, '#7d8a8c')
    # ---- 2608: low tan offices round a yard: a covered walk on pale posts, a screen of pierced blocks at the corner
    TO, DO, PP = '#a59a8a', '#4a4744', '#d9cfbd'; LOOK[2608] = dict(c=TO, mt='stucco', s='panel', tr=DO, en=None, bk=None)
    w = Wall(2608, 3).box(0, 14, 3, 3.25, DO, 0, 1.8).rail(.9, 3.8, .2, 1.1, PP, 1.6).rail(4.9, 7.8, .2, 1.1, PP, 1.6).rail(8.9, 11.3, .2, 1.1, PP, 1.6).win(1, 3.6, .9, 2.6, 2, 1, '#3a3836', '#3d4447').door(3.9, 4.8, .1, 2.4, '#3a3836', 1).win(5.2, 7.4, .9, 2.6, 2, 1, '#3a3836', '#3d4447').door(7.9, 8.8, .1, 2.4, '#3a3836', 1).win(9.2, 11.4, .9, 2.6, 2, 1, '#3a3836', '#3d4447')
    for x in (.8, 4.3, 7.8, 11.3): w.box(x, x + .2, 0, 3, PP, 1.5, 1.7)
    w = Wall(2608, 4).win(2, 3.3, 1.2, 2.4, 1, 1, '#d8d4c8', '#59636a').box(9, 10.5, 1.3, 2.3, '#cfcbc0', 0, .05).rail(7, 12.5, .1, 1, PP, 1.2); lamps(w, (8, 11), 2.9, '#b8402a', .25, .2)
    w = Wall(2608, 1).box(.5, 5.5, .4, 3, '#b9b6ae', .6, .8, 'concrete').box(0, 6.4, 3.05, 3.3, DO, 0, 1)
    for k in range(6): w.box(.85 + k * .8, 1.15 + k * .8, .6, 2.85, '#5a5855', .8, .81)
    w = Wall(2608, 2).win(1.2, 2.5, 1.2, 2.5, 1, 1, '#3a3836', '#3d4447').door(3.2, 4.1, .1, 2.3, DO, 1).box(0, 6, 3.1, 3.35, DO, 0, 1.8)
    for x in (.1, 4, 5.8): w.box(x, x + .18, 0, 3.1, PP, 1.55, 1.73)
    # ---- 74: the grocery: tan block with thin red brick stripes, a red brick gable with tall glass over the old entrance, a cream canopy on brick piers
    TB, RS, CRM2, BR4, GL4 = '#b3a48f', '#9a5846', '#d6cfbd', '#8a4a3c', '#7f98a6'; LOOK[74] = dict(c=TB, mt='concrete', tr='#8d8478', bk=None); SIGNS[74, 3] = ['Probablysafe']
    def banded(e, L, hs=(1.2, 2.3, 3.5, 4.6, 5.7), top=7.6): w = Wall(74, e).panel(0, L, 0, top, TB, 'concrete'); [w.box(0, L, h, h + .2, RS, .03, .05) for h in hs]; return w
    w = banded(3, 33).box(9.4, 18, 0, 6.5, BR4, 0, .6, 'brick').gable(9.5, 17.9, 6.45, 8.5, BR4, 13.7, 2, '#5a5d60', CRM2).put('Y', 12.2, 15.3, 6.5, 7.8, GL4, 13.75, 'plaster', .09).win(12, 15.5, 3.9, 6.4, 3, 3, '#b9c4c8', GL4, .62).win(10.2, 11.5, 3.9, 5.5, 1, 2, '#b9c4c8', GL4, .62).win(16, 17.2, 3.9, 5.5, 1, 2, '#b9c4c8', GL4, .62)
    w.box(2, 33, 3.2, 3.9, CRM2, 0, 1.9).win(10.3, 15.7, .3, 2.9, 4, 1, '#8d9396', '#2f3639', .62).sign(21, 27.4, 4.2, 5.7, .06)
    for a, b in ((16.5, 17.5), (21.7, 22.6), (27, 27.9), (32.1, 33)): w.box(a, b, 0, 3.2, BR4, 1.5, 1.9, 'brick')
    w = banded(5, 44).box(0, 9.5, 3.2, 3.9, CRM2, 0, 1.9).box(16.3, 29, 3.5, 4.15, CRM2, 0, 1.9).box(16.3, 29, 4.1, 4.2, '#5a5d60', 0, 1.92).win(18.5, 27, .2, 3, 6, 1, '#8d9396', '#2f3639').hedge(33, 41, 0, 1.6, '#3a5a36', .5, 1.8)
    for a, b in ((16.5, 18), (27.5, 29)): w.box(a, b, 0, 3.5, BR4, 1.2, 1.9, 'brick')
    w = banded(6, 50, (3.8, 4.9, 6, 7)).box(0, 50, 0, 1.4, '#a8a59c', 0, 1.5, 'concrete').rail(0, 46, 1.4, 2.4, '#9aa0a3', 1.45); lamps(w, (8.3, 20.5, 33), 3.6, '#3a3d40')
    banded(7, 12.9, (3.8, 4.9, 6, 7)); banded(8, 10, (3.8, 4.9, 6, 7)).panel(3.5, 10, 0, 7.6, '#8f8676', 'concrete', .06); banded(0, 59.6); banded(9, 97.5, ()); banded(2, 2.5); banded(4, 2)
    # ---- 1272: the thrift store: a glass front under a grey metal roof slope beside white stone, long plain block walls, a blue canopy over the drive-through for donations
    GW2, MS, BL5 = '#9b9b99', '#b5b7b8', '#3f68a6'; LOOK[1272] = dict(c='#c4c4c1', mt='concrete', tr='#3d4f66', bk=None, rest=1)
    w = Wall(1272, 2).panel(0, 10.4, 0, 3.3, '#2c3033').win(.3, 3, .4, 2.9, 2, 1, '#b9bcbc', '#2f3639').door(3.4, 4.2, .1, 2.5, '#b9bcbc', 1).door(4.2, 5, .1, 2.5, '#b9bcbc', 1).win(5.3, 7.9, .4, 2.9, 2, 1, '#b9bcbc', '#2f3639').door(8.3, 9.2, .1, 2.5, '#b9bcbc', 1).door(9.2, 10.1, .1, 2.5, '#b9bcbc', 1).ledge(10.4, 13.5, 0, 3.3, '#b0aea8').skirt(0, 13.5, 3.3, 5.2, MS, 1.2, 0, 13.5)
    w = Wall(1272, 3).panel(0, 47, 0, 4.4, GW2, 'concrete').skirt(0, 7, 2.8, 4.3, MS, 1, 0, 7); lamps(w, (11, 17, 30, 36.5), 3.6, '#3a3d40')
    w = Wall(1272, 4).panel(0, 46.4, 0, 5.4, '#a9a9a6', 'concrete').door(31, 32, 0, 2.6, '#e2e2de').box(31.2, 31.7, 1.5, 2, '#2f5fa8', .08, .1).box(30.2, 30.9, 3.7, 4, '#9a9a96', 0, .06); lamps(w, (9.5, 30, 38), 4.6, '#3a3d40')
    Wall(1272, 5).panel(0, 7.2, 0, 5.4, '#a9a9a6', 'concrete'); Wall(1272, 0).panel(0, 80.3, 0, 5.4, '#a9a9a6', 'concrete'); Wall(1272, 1).panel(0, 1.9, 0, 5.4, '#a9a9a6', 'concrete')
    w = Wall(1272, 6).panel(0, 47.4, 0, 6, '#c9c9c6', 'concrete').box(9, 26.5, 5.6, 5.9, BL5, .03, .06).panel(26.5, 29, 0, 4.6, '#232628').skirt(26.5, 41.5, 4.6, 6.4, BL5, 1.9, 28, 40).box(26.5, 41.5, 4.45, 4.62, BL5, 0, 1.9).door(42.2, 43.1, 1, 3, '#b9bcbc')
    for x in (26.6, 33.8, 41.2): w.box(x, x + .2, 0, 4.5, '#c9c9c6', 1.75, 1.95)
    for k in range(4): w.box(41.5, 43.4, 0, 1 - k * .25, '#8d8b85', 0, 1 + k * .28, 'concrete')


def pool(Wall):
    """The pool, two clinics in old houses, a coffee house, a pet salon and two small offices between Fourth and Ninth Street."""
    # ---- 3254: an old white clapboard house: grey-mauve window frames, a porch under its own roof, a ramp and an outside stair along the yard side
    WC, MV, DKW = '#c9c9c0', '#7d7377', '#5b4a44'; LOOK[3254] = dict(c=WC, mt='siding', s='panel', tr='#d9d9d2', rc='#50534f', en=None, bk=None)
    def mv(w, a, b, lo, hi, n=1, glass='#4d4a45'): return w.box(a - .1, b + .1, lo - .1, hi + .1, MV, 0, .05).win(a, b, lo, hi, n, 2, MV, glass, .07)
    w = Wall(3254, 0); mv(w, 2.1, 3.3, 1.5, 2.45); mv(w, 7, 8.1, 1.5, 3); w.hedge(.2, 8.6, 0, .35, '#5d4a3a', .2, .8)
    w = Wall(3254, 1); [mv(w, a, a + 1, 1.6, 3) for a in (2.9, 4.6, 6.4, 8.3)]; w.door(1.3, 2.2, .9, 3, MV).door(9.7, 10.6, .9, 3, MV).box(1, 11, .65, .85, DKW, 0, 1.5).rail(1, 11, .85, 1.75, DKW, 1.45)
    [w.box(a, a + .12, 0, .7, DKW, 1.35, 1.47) for a in (1, 3.5, 6, 8.5, 10.9)]
    w.box(10.6, 12.8, 2.95, 3.1, DKW, 0, 1.2).rail(10.6, 12.8, 3.1, 4, DKW, 1.15).box(11.2, 12.1, 3.1, 3.8, MV, 0, .06).bar(12.8, 17, 2.95, .1, DKW, .22, 1.1).bar(12.8, 17, 3.9, 1.05, DKW, .08, 1.1); [w.box(a, a + .12, 0, h, DKW, 1.05, 1.17) for a, h in ((10.6, 3), (12.7, 3), (14.8, 1.6))]
    w = Wall(3254, 3); mv(w, 7.3, 8.1, 1.9, 3); w.panel(.6, 6.4, .7, 3.1, '#3c4244').door(3.6, 4.5, .7, 2.8, '#566063').box(.4, 6.6, .5, .7, '#8f8f88', 0, 1.8).skirt(.2, 6.8, 3.15, 4.05, '#6c6d6c', 1.9, .2, 6.8).box(.2, 6.8, 3, 3.15, '#d9d9d2', 0, 1.9)
    [w.box(a, a + .25, .7, 3, '#d9d9d2', 1.5, 1.75) for a in (.5, 3.2, 6.1)]; w.rail(.5, 3.2, .7, 1.5, '#d9d9d2', 1.7).box(3.5, 6, 0, .3, '#9a9a94', 1.75, 1.9)
    w = Wall(3254, 5); mv(w, 1.2, 2.2, 1.7, 3, 1, '#6b5137'); mv(w, 3, 4, 1.7, 3); mv(w, 5.3, 6, 1.7, 3, 1, '#6b5137')

    # ---- 3265: a white two-storey clinic under a green metal roof: a front wing with an eight-sided tower at its corner
    WV, GR, GL = '#d2d2d0', '#3f7f6c', '#3d4648'
    for i, e in ((3265, 6.6), (103265, 7.5), (203265, 9)): LOOK[i] = dict(mo=None, c=WV, mt='siding', s='panel', tr=WHITE, rc='#4d8a78', e=e, en=None, bk=None)
    def ww(w, a, b, lo, hi, n=1, o=.06): return w.win(a, b, lo, hi, n, 2, WHITE, GL, o)
    w = ww(Wall(103265, 1), 1.3, 3.3, 2.7, 4, 2).win(1.9, 2.7, 1.1, 1.45, 2, 1, WHITE, GL).win(5, 6, 1.1, 1.45, 2, 1, WHITE, GL).box(3.75, 3.85, .6, 5.4, WHITE, 0, .12).hedge(0, 8.4, 0, .45, '#4b3a30', .2, 1.2)
    for k in (1, 2, 3, 4): ww(ww(Wall(203265, k), .25, 1.3, 2.7, 4.1), .25, 1.3, 5.4, 6.8)
    Wall(103265, 2).box(0, 4.8, .9, 1.05, '#b9b9b4', 0, 1.8).rail(0, 4.8, 1.05, 2, WHITE, 1.75).box(0, .12, 0, 1, WHITE, 1.65, 1.77).box(4.6, 4.72, 0, 1, WHITE, 1.65, 1.77)
    w = ww(ww(Wall(3265, 0), 1.1, 2.9, 3.3, 4.6, 2), 1.1, 2.8, .2, 1.6, 2)
    w = Wall(3265, 1); [ww(w, a, b, 4, 5, n) for a, b, n in ((1.7, 2.6, 1), (4.6, 5.4, 1), (6.9, 9.3, 3))]; w.box(.7, 7.2, 1.05, 1.2, '#b9b9b4', 0, 1.6).rail(.7, 7.2, 1.2, 2.2, WHITE, 1.55).box(.7, 5.2, 2.25, 2.4, '#b9b9b4', 0, .9).rail(.7, 5.2, 2.4, 3.3, WHITE, .85)
    w = Wall(3265, 2); [ww(w, a, a + 1.2, lo, lo + 1, 2) for a, lo in ((2, 4.4), (6.1, 4.4), (9.3, 4.4), (2, 2.1), (9.3, 2.1))]; w.box(3.7, 3.8, 1, 6, WHITE, 0, .12).box(11.2, 11.3, .3, 6, WHITE, 0, .12)
    w = Wall(3265, 3); [ww(w, a, b, lo, lo + 1, 2) for a, b, lo in ((1.6, 2.5, 4.6), (5.2, 6.4, 4.6), (5.2, 6.2, 2.4))]; w.box(7.6, 9.2, 2.3, 2.45, '#55595a', 0, .9).door(8, 8.9, .2, 2.2, '#8d9292')

    # ---- 1528: a flat-roofed coffee house: pale block walls, dark above them, a yellow picture panel, a shop's glass front round the corner
    ST, FA = '#857f72', '#2c2e2f'; LOOK[1528] = dict(c='#4d4f4c', mt='stucco', s='panel', tr=FA, e=2.6, flat=1, en=None, bk=None); SIGNS[1528, 7] = ['Harbor Coffee']
    w = Wall(1528, 6).eave(0, 18.4, .3, FA, .7, .7).panel(1.4, 2.6, 0, 2.7, '#232526').panel(2.6, 8, 0, 1.75, ST, 'concrete').box(8, 16.3, 0, 2.75, ST, 0, .1, 'concrete').win(4.3, 6, 2, 2.6, 2, 1, FA).win(15.1, 17.6, .3, 2.7, 2, 1, FA, '#56646a', .12)
    w.box(10.3, 12.6, 1.3, 2.35, '#c9a227', .1, .16).bar(10.6, 12.3, 1.82, 1.82, BLACK, .06, .18).bar(11.45, 11.45, 1.4, 2.3, BLACK, .08, .18).bar(10.8, 11.45, 2.2, 1.82, BLACK, .05, .18).bar(11.45, 12.2, 1.82, 2.2, BLACK, .05, .18).box(12.9, 13.5, 1.5, 2.4, BLACK, .1, .16).box(13.7, 14.3, 1.5, 2.4, BLACK, .1, .16)
    w = Wall(1528, 7).eave(0, 16.5, .3, FA, .7, .7).win(1.6, 5, .2, 2.7, 3, 1, WHITE, '#3c4a50').panel(5, 7.3, 0, 2.9, ST, 'concrete').panel(7.3, 12.6, 0, 1.2, ST, 'concrete').win(7.5, 9.9, 1.3, 2.5, 1, 1, FA).win(10.1, 12.5, 1.3, 2.5, 1, 1, FA).box(7.6, 9.8, 2.2, 2.42, '#d9d9d4', .06, .09).box(10.2, 12.4, 2.2, 2.42, '#d9d9d4', .06, .09)
    w.door(12.9, 13.8, .1, 2.6, '#2a2f33', 1).panel(14.2, 16.5, 0, 2.9, ST, 'concrete').hedge(7.5, 9.6, 0, 1, '#35452f', .3, 1.1).hedge(10.4, 12.3, 0, 1, '#35452f', .3, 1.1).hedge(14.5, 16.2, 0, .9, '#35452f', .3, 1.1).sign(9, 11.6, 2.5, 3.05, .75)

    # ---- 2795: a pet salon of grey upright boards with a dark shingled band under the roof
    GB, SH2 = '#7f857f', '#3f4144'; LOOK[2795] = dict(c=GB, mt='planks', s='panel', tr=SH2, rc='#4a4d52', en=None, bk=None); SIGNS[2795, 3] = ['Geoduck Salon']
    w = Wall(2795, 0).box(0, 12.8, 2.75, 3.25, SH2, 0, .12).panel(1.2, 4, 2.15, 2.75, '#3a3c3f').panel(9.3, 11.9, 2.15, 2.75, '#3a3c3f').box(9, 10.1, 1.85, 2.2, '#d9508a', .05, .1).box(9.1, 10, 1, 1.7, '#2b2d2e', .05, .09).door(10.4, 11.3, .1, 2.1, '#7b807b'); lamps(w, (4.4, 8.4, 11.9), 2.45, t=.14, tall=.2)
    w = Wall(2795, 1).box(0, 10, 3, 3.7, SH2, 0, .15).panel(0, 10, 0, .55, '#6b6d6c', 'concrete'); [ww(w, a, a + .75, 2, 2.85) for a in (2.2, 5.4, 8.2)]
    w = Wall(2795, 2).box(0, 12.9, 3.5, 4.2, SH2, 0, .12).panel(0, 12.9, 0, 1.2, '#77797a', 'concrete').door(10.4, 11.2, 1.2, 3.2, WHITE, 1).box(9.2, 12.9, 1.05, 1.2, '#77797a', 0, 1.2).rail(9.2, 12.9, 1.2, 2.1, BLACK, 1.15).box(10.2, 11.4, 3.25, 3.35, '#55585a', 0, .7); [ww(w, a, a + .8, 2.3, 3.1) for a in (5.2, 7.8)]
    w = Wall(2795, 3).box(0, 10, 3.4, 4.1, SH2, 0, .15).box(0, 10, 0, .55, '#a8876a', .1, 1.2, 'brick').box(4.5, 4.6, .5, 2.8, WHITE, .95, 1.05).box(6.2, 6.3, .5, 2.8, WHITE, .95, 1.05).sign(4.6, 6.2, 1.3, 2.8, 1); lamps(w, (4.6, 5.2), 3.7, '#cfcfca', .3, .25)

    # ---- 2182: a low office of grey-tan panels in a red-brown frame, a strip of high windows, a deep doorway
    TG, RD = '#a8a393', '#8c3b30'; LOOK[2182] = dict(c=TG, mt='stucco', s='panel', tr=RD, rc='#8f8d88', e=5, flat=1, en=None, bk=None)
    w = Wall(2182, 3).panel(0, 22.1, 0, .9, '#4a4b4a', 'concrete').box(.1, 22, 3.95, 4.25, RD, 0, .16).panel(4.3, 9.6, .9, 4, '#2e3032').door(5.2, 6.1, .9, 3, '#5a5f60', 1).win(6.3, 9.4, 1, 3.9, 3, 1, '#3a3d3e', '#30383c').win(2.5, 3.9, 2.4, 3.3, 2, 1, WHITE, '#6d7a7c')
    [w.box(a, a + .28, .9, 4.1, RD, 0, .14) for a in (.1, 4.1, 9.6, 12.7, 15.8, 18.9, 21.7)]; [w.win(a, a + 2.75, 2.9, 3.4, 3, 1, WHITE, '#6d7a7c') for a in (9.9, 13, 16.1, 19.2)]
    w.box(4.4, 6.6, 0, .9, '#77787a', .1, 1.6); [w.box(a, a + .08, 0, 1.75, RD, 1.45, 1.53) for a in (4.45, 5.5, 6.5)]; w.hedge(.5, 4, 0, 1.5, '#3b4a35', .3, 1.5).hedge(16.5, 21, 0, 1.2, '#3b4a35', .3, 1.5)

    # ---- 11043: a small cream office under a red metal mansard
    CRM, RDM = '#cfc5a8', '#b3382c'; LOOK[11043] = dict(c=CRM, mt='siding', s='panel', tr=RDM, rc='#5a5a5e', e=2.9, flat=1, en=None, bk=None)
    w = Wall(11043, 1, 1.5, 0, 1.19).skirt(1.5, 10, 2.55, 3.65, RDM, .45, 1.9, 9.6).win(2.7, 6.4, 1.7, 2.5, 4, 1, WHITE, '#5c676a').panel(6.6, 7.2, 1.4, 2.2, '#3a3d3f').win(7.5, 8.4, 1.7, 2.4, 1, 1, WHITE, '#5c676a').panel(9, 9.95, 0, 2.5, '#2c2e30').box(2.5, 3.1, .7, 1.2, '#cfcfca', .1, .4)
    for e, L in ((0, 16), (2, 16), (3, 10.1)): Wall(11043, e).skirt(0, L, 2.55, 3.65, RDM, .45, .4, L - .4)

    # ---- 1274: the pool: dark blue walls, white posts and roof edges, glass, cedar boards over the doors
    NV, WT, CED, GLS = '#27375c', '#deded9', '#7d5636', '#5d7480'; LOOK[1274] = dict(c=NV, mt='stucco', s='panel', tr=WT, rc='#b9b9b4', e=5.4, en=None, bk=None, r={'t': 'g', 'r': [[-219.7, 404.85, 54.13, 43.6, .55, 7.85, 1, 5.4], [-227.47, 414.57, 18.91, 69.28, 2.121, 8.94, 0], [-186.27, 417.55, 16.12, 19.09, .55, 5.5, 2]]})
    w = Wall(1274, 0).box(2.5, 24.6, 3.5, 4, WT, 0, .5).win(7.3, 11.2, .4, 3.4, 3, 1, WT, GLS).win(20.2, 23.5, .3, 3.4, 4, 1, WT, '#3d3a33').box(5, 24.6, 0, .4, '#9a9a95', 0, 1.9, 'concrete').rail(5, 24.6, .4, 1.4, '#b9bcbc', 1.85); [w.box(a, a + .25, 0, 3.5, WT, .1, .5) for a in (7, 11.2, 20, 23.6)]
    w = Wall(1274, 1).panel(0, 9.1, 0, 3.6, '#2f3a40').win(.5, 8.6, .2, 3.5, 6, 1, WT, GLS).door(3.5, 4.4, .1, 2.3, WT, 1).door(4.4, 5.3, .1, 2.3, WT, 1).box(-.5, 9.1, 3.7, 4.1, WT, 0, 1.9).box(0, 9.1, 3.6, 3.7, CED, 0, 1.85).box(8, 8.6, 0, 3.7, WT, 1.3, 1.9).box(.5, 1.1, 0, 3.7, WT, 1.3, 1.9)
    w = Wall(1274, 2).win(7.3, 11, .5, 3.9, 3, 1, WT, GLS).box(4, 12.5, 4.5, 4.9, WT, 0, 1.9).box(9.5, 12.2, 3.6, 4.5, CED, .05, .2).box(11, 11.9, 0, 3.6, '#8c8c88', 0, .4, 'concrete').win(12.2, 14.5, .5, 3.4, 2, 1, '#55585a', GLS).box(12.9, 13.05, 0, 4.4, '#5a5c5d', 1.7, 1.85)
    [w.box(a, a + .3, 0, 4.5, WT, .6, .9) for a in (4.3, 6.8, 8.8, 10.9)]; [w.box(12.6 + k * .45, 12.72 + k * .45, 4.4, 4.52, '#5a5c5d', 0, 1.9) for k in range(10)]
    w = Wall(1274, 3).panel(0, 69.3, 0, 1.3, WT, 'concrete').win(9, 46, 1.4, 2.9, 24, 1, WT, GLS).panel(47, 62, 1.3, 3.6, '#6e7173', 'planks').panel(62, 69.3, 0, 3.6, WT)
    w = Wall(1274, 5).door(5.2, 6.05, .05, 2.3, WT, 1).door(6.05, 6.9, .05, 2.3, WT, 1).win(7, 8.6, .3, 2.3, 1, 1, WT, GLS).box(5.2, 8.8, 2.85, 4.35, CED, .05, .12).box(8.9, 9.3, 0, 4.4, WT, 0, .5).box(1, 8, 0, .45, '#b5b2a8', 1.2, 1.6, 'concrete')
    w = Wall(1274, 6).box(0, 1.8, 2.9, 4.3, CED, .05, .12).box(10.5, 12.5, 2.9, 4.3, CED, .05, .12).door(9.3, 10.2, .1, 2.3, WT, 1).door(10.2, 11.1, .1, 2.3, WT, 1)


def civic(Wall):
    """Apartments and offices between Fifth and Eighth Street, east of Peabody Street."""
    # ---- 1702: two-storey apartments of dark slate boards: pale panels run up between the windows, white roof edge, balconies on the yard side
    DS, PG, GL = '#4a525b', '#8e97a0', '#59636c'; LOOK[1702] = dict(mo=None, c=DS, mt='planks', s='panel', tr=WHITE, rc='#b5b3ad', e=5.65, flat=1, en=None, bk=None)
    def col(w, a, b, up=(3.9, 5), low=(1.2, 2.3)): return w.panel(a, b, .5, 5.5, PG, 'stucco', .04).win(a + .12, b - .12, *up, 2, 1, WHITE, GL, .06).win(a + .12, b - .12, *low, 2, 1, WHITE, GL, .06)
    w = col(Wall(1702, 0, 1.5, 0, 1.25).eave(1.5, 13.8, .3, WHITE, .9, .9), 6.8, 8.3).hedge(4, 8.4, 0, 2.5, '#3d4d33', .4, 1.6).hedge(-1, 2.6, 0, 2.3, '#3d4d33', .4, 1.6)
    w = Wall(1702, 7, 3.5, 0, 1.42).eave(3.5, 15.3, .3, WHITE, .9, .9); [col(w, a, a + 1.6) for a in (4.3, 9.7, 13.2)]; w.hedge(6.2, 9.4, 0, 2.6, '#3d4d33', .4, 1.6).hedge(9.9, 12.8, 0, 2.4, '#3d4d33', .4, 1.6)
    w = Wall(1702, 8, 4.4, 0, 1.24).eave(4.4, 27.6, .3, WHITE, .9, .9).panel(14.3, 18.5, .1, 5.4, '#2b3037').door(15.7, 16.4, .1, 2.3, WHITE, 1).door(16.4, 17.1, .1, 2.3, WHITE, 1).win(14.5, 15.3, 2, 2.5, 1, 1, WHITE, GL).win(17.5, 18.3, 2, 2.5, 1, 1, WHITE, GL).box(14.3, 18.5, 2.9, 3.1, WHITE, 0, .12)
    col(col(w, 11, 12.9), 19.6, 21.6); [w.box(a, a + .1, .1, 5.4, WHITE, 0, .12) for a in (14.25, 18.45, 6.05, 27.3)]
    w = col(Wall(1702, 6, 3.3, 0, 1.2).eave(3.3, 13.9, .3, WHITE, .9, .9), 5, 7).box(10.3, 11.9, 3, 3.15, WHITE, .05, .09).box(12.7, 12.8, 0, 5.4, WHITE, 0, .12)
    w = Wall(1702, 9).eave(0, 38, .3, WHITE, .9, .9); [col(w, a, a + 2) for a in (1.5, 6.3, 11, 15.8, 20.5, 25.3, 30, 34.8)]
    w = Wall(1702, 3, 6, 0, 1.24).eave(6, 19.5, .3, WHITE, 1.5, 1.5).panel(7.3, 19.3, .1, 2.9, '#2b3037').panel(7.3, 19.3, 3.2, 5.5, '#2b3037').box(7, 19.5, 2.95, 3.15, WHITE, 0, 1.4).rail(8.5, 19.3, 3.15, 4.05, '#8f979f', 1.35)
    [w.box(a, a + .1, 0, 5.5, WHITE, 1.25, 1.35) for a in (8.5, 11.1, 13.8, 16.5, 19.2)]; [w.win(a, a + 2.2, lo, lo + 1.95, 2, 1, WHITE, GL, .06) for a, lo in ((8.7, .2), (11.4, .2), (8.7, 3.3), (11.4, 3.3), (15.2, 3.3))]; [w.win(a, a + .8, 1.2, 2.3, 1, 1, WHITE, GL, .06) for a in (16, 17.5)]
    Wall(1702, 2).door(2.1, 2.8, .2, 2.2, WHITE)

    # ---- 3251: a long grey-green office of clapboards with white windows under a brown hip roof, an upper floor in the middle, a gabled porch on stone piers
    GN2, BRN = '#6b857c', '#5b4b47'; LOOK[3251] = dict(c=GN2, mt='siding', s='panel', tr=WHITE, rc=BRN, en=None, bk=None)
    def gw(w, a, b, lo=1.2, hi=2.5, n=2): return w.box(a - .1, b + .1, lo - .1, hi + .1, WHITE, 0, .05).win(a, b, lo, hi, n, 1, WHITE, '#59646a', .07)
    w = Wall(3251, 1).door(2.3, 3.3, .15, 2.4, '#7a2a2c').box(6, 6.8, .9, 2.2, '#9aa09e', 0, .25).box(-.2, 1.2, 0, .9, '#b9bbb6', .4, 1.4); gw(gw(w, 4, 5.6, 1.4, 2.6), 7, 8.6, 1.4, 2.6)
    w = Wall(3251, 2); [gw(w, a, a + 1.4, 1, 2.4) for a in (1.3, 3.3, 6, 19.5, 22, 26)]; gw(gw(w, 10, 10.9, 1, 2.3, 1), 16.8, 17.8, 1, 2.3, 1)
    w.door(12.9, 13.75, .1, 2.2, '#6d3a2e', 1).door(13.75, 14.6, .1, 2.2, '#6d3a2e', 1).gable(10.6, 17.4, 2.6, 3.9, GN2, 14, .9, BRN, WHITE).box(10.6, 17.4, 2.45, 2.62, WHITE, 0, 1.5).box(9, 18, 0, .15, '#a3a39d', 0, 1.6, 'concrete')
    [w.box(a, a + .6, .15, 1.1, '#9a958a', .9, 1.5, 'concrete').box(a + .15, a + .45, 1.1, 2.45, WHITE, 1.05, 1.35) for a in (10.6, 12, 15.2, 16.8)]
    w = gw(gw(Wall(3251, 3), 2.5, 3.6, 1.6, 2.8), 7.6, 8.7, 1.6, 2.8).hedge(.5, 3, 0, .9, '#8a7a2e', .3, 1.3).hedge(5, 9.5, 0, .8, '#4d5a34', .3, 1.2)

    # ---- 1705: cream clapboard offices: a two-storey range and a low wing with tall gabled windows at both ends
    CR, RF, DG = '#bdb9a8', '#5a5550', '#4a4e50'
    for i, e in ((1705, 7.2), (101705, 3.94)): LOOK[i] = dict(c=CR, mt='siding', s='panel', tr=WHITE, rc=RF, e=e, en=None, bk=None)
    SIGNS[1705, 3] = ['Barnacle Travel', "Sou'wester Dental"]
    w = Wall(1705, 0).box(0, 27.2, 3.55, 3.7, WHITE, 0, .06); [w.door(a, a + .8, .3, 2.4, '#8e9190', g) for a, g in ((6.8, 0), (13.4, 1), (18.4, 0), (23, 0), (25, 0))]; w.win(2.8, 4.4, 1.9, 3, 2, 1, WHITE, DG)
    [w.win(a, b, 4.3, 5.7, n, 1, WHITE, DG) for a, b, n in ((3, 3.9, 1), (5.3, 6.2, 1), (12, 13.5, 2), (14.6, 16.1, 2), (21, 22, 1), (24.5, 25.5, 1))]; [w.box(a, a + .9, .3, 1.1, '#b9bbb6', .2, .9) for a in (11.2, 15.2, 20.6)]
    w = Wall(1705, 3).skirt(0, 14.4, 3.2, 3.95, RF, .9, .3, 14.1).box(0, 14.4, 3.1, 3.22, WHITE, 0, .92).win(6.2, 8.2, .4, 3, 2, 2, WHITE, DG).gable(5.7, 8.7, 3.1, 4.5, CR, 7.2, .9, RF, WHITE).sign(1.9, 5.4, 2.6, 3.05, .1).sign(9, 12.5, 2.6, 3.05, .1)
    [w.hedge(a, a + 2, 0, 1.6, '#3f5236', .5, 1.6) for a in (1.2, 4.6, 8.6, 11.4)]; [w.win(a, b, 4.6, 5.9, 2, 1, WHITE, DG) for a, b in ((2.5, 4.2), (10.2, 11.9))]
    SIGNS[1705, 2] = ['Marmot Law Office', 'Fogbank Realty']
    w = Wall(1705, 2).skirt(-1, 27.5, 3.3, 4.3, RF, 1.9, -1, 27.5).box(-1, 27.5, 3.15, 3.3, WHITE, 0, 1.9).box(12.8, 14, 1.6, 2.4, '#d9d9d4', .05, .09).sign(4.9, 6.4, 2.8, 3.12, 1.87).sign(10.2, 11.7, 2.8, 3.12, 1.87)
    [w.box(a, a + .15, 0, 3.15, CR, 1.7, 1.85) for a in (.5, 4.2, 6.8, 9.5, 12.2, 15, 17.6, 20.2, 22.8, 25.4)]; [w.win(a, b, 1.2, 2.7, n, 1, WHITE, DG) for a, b, n in ((4.8, 6.8, 2), (7.3, 9.3, 2), (15, 17, 2), (21, 22, 1), (23.2, 24.6, 2))]; [w.door(a, a + .8, .1, 2.3, WHITE, 1) for a in (11, 19.6, 25.2)]
    [w.win(a, b, 5.2, 6.3, n, 1, WHITE, DG) for a, b, n in ((1.2, 3, 2), (7.5, 9.3, 2), (15, 16.8, 2), (22.7, 24.5, 2), (25.3, 26.6, 1))]
    for a, b in ((4.3, 7), (10.8, 13.5), (17.3, 20.3)): w.box(a, b, 4.4, 6.4, CR, 0, .6, 'siding').win(a + .3, b - .3, 4.9, 6.3, 2, 1, WHITE, DG, .65).gable(a - .3, b + .3, 6.4, 7.3, CR, (a + b) / 2, .6, RF, WHITE)
    w = Wall(101705, 0).door(5, 5.75, .3, 2.3, DG).win(6.5, 8, 1, 3.3, 2, 2, '#5a4a3e', '#3a302a').gable(5.9, 8.6, 3.3, 4.5, CR, 7.25, .9, RF, WHITE).box(3, 3.9, 0, .8, '#b9bbb6', .2, .9)
    w = Wall(101705, 2).win(5.6, 8.4, .8, 3.3, 3, 2, WHITE, DG).gable(5.2, 8.8, 3.3, 4.6, CR, 7, .9, RF, WHITE).win(2.6, 3.6, 1, 2.8, 1, 2, WHITE, DG).win(9.2, 10.2, 1, 2.8, 1, 2, WHITE, DG).hedge(3.8, 5.2, 0, 1.1, '#3f5236', .4, 1.4).hedge(8.8, 10.4, 0, 1.3, '#3f5236', .4, 1.5)
    w = Wall(101705, 3).door(9, 9.7, .3, 2.4, DG).door(10.3, 11, .3, 2.4, DG).win(2, 3.4, 1.2, 2.5, 2, 1, WHITE, DG).win(5.5, 6.9, 1.2, 2.5, 2, 1, WHITE, DG)

    # ---- 3276: the community centre: cream clapboards, teal window frames and doors, teal metal roofs, a roofed drive at its east end
    CC2, TEAL, GSR = '#bdb9a9', '#3f7078', '#9a9a90'; LOOK[3276] = dict(c=CC2, mt='siding', s='panel', tr=TEAL, rc='#5b8a8c', e=7.2, en=None, bk=None, r={'t': 'g', 'r': [[-223.45, 747.63, 28.59, 33.25, .55, 11.46, 0, 7.2], [-221.32, 736.89, 12.71, 19.5, 2.121, 11.64, 0, 7.43]]}); SIGNS[3276, 5] = ['Community Center']
    def tw(w, a, b, lo, hi, n=2): return w.box(a - .12, b + .12, lo - .12, hi + .12, GSR, 0, .05).win(a, b, lo, hi, n, 1, TEAL, '#4d6066', .07)
    w = Wall(3276, 3).box(0, 8, 3.15, 3.27, GSR, 0, .06); [tw(w, a, b, 4.9, 6.1) for a, b in ((1.3, 2.3), (3.4, 4.6), (5.6, 6.8))]; [tw(w, a, b, 1.1, 2.2) for a, b in ((1.2, 2.7), (4.7, 5.7), (6.4, 7.5))]
    w = Wall(3276, 5).box(0, 22.3, 3.15, 3.27, GSR, 0, .06).sign(8.5, 15, 3.3, 4.3, .08); [w.door(a, a + .8, .1, 2.1, TEAL, 1) for a in (8.6, 9.4, 10.5, 11.3)]; [tw(w, a, b, 1, 2, 1) for a, b in ((3.3, 4.4), (5, 6))]; tw(w, 9.5, 12.5, 4.9, 6, 3); [tw(w, a, b, 4.9, 6, 1) for a, b in ((14.5, 15.5), (16.6, 17.8))]
    w = tw(Wall(3276, 6), 15.6, 17.6, 4, 5.2).skirt(14.3, 19, 3.1, 3.5, TEAL, .9, 14.3, 19).box(13.5, 13.65, 3.4, 6.2, TEAL, 0, .1).box(18.75, 18.9, 3.4, 6.2, TEAL, 0, .1).box(27, 33.7, 0, 1.9, '#2b2d2e', .3, .4)
    Wall(3276, 1).door(2.5, 3.4, .1, 2.2, TEAL, 1).door(3.4, 4.3, .1, 2.2, TEAL, 1)

    # ---- 3256: an old teal clapboard house turned shops: a stepped false front with a gable over a porch on posts, white basement
    TL, TR2 = '#507870', '#2f5a58'; LOOK[3256] = dict(c=TL, mt='siding', s='panel', tr=WHITE, rc='#6d7072', en=None, bk=None); SIGNS[3256, 1] = ['Otter Beauty Studio', 'Foghorn Hair Studio']
    def wt(w, a, b, lo, hi, n=1): return w.box(a - .1, b + .1, lo - .1, hi + .1, WHITE, 0, .05).win(a, b, lo, hi, n, 2, WHITE, '#56626a', .07)
    w = Wall(3256, 0).panel(0, 14.4, 0, 1, '#d9d9d4', 'concrete').win(2.5, 3.3, .4, .9, 1, 1, WHITE, '#56626a').win(6.3, 7.2, .4, .9, 1, 1, WHITE, '#56626a'); wt(wt(w, 2.7, 3.7, 2.7, 3.8), 10.4, 11.4, 2.6, 3.7)
    w = Wall(3256, 1).box(5.3, 14.8, .3, 1.1, TR2, 0, .06).door(8.8, 9.7, .3, 2.5, TR2, 1).box(5.8, 8, 3.3, 4.05, TL, 0, .6, 'siding').box(9, 12.6, 3.3, 4, TL, 0, .6, 'siding').put('Y', 9, 12.6, 4, 5, TL, 10.8, 'siding', .6, .6).box(13.2, 15.5, 3.3, 3.9, TL, 0, .6, 'siding')
    [w.win(a, b, 1.2, 2.9, n, 1, TR2, '#3a4a4c') for a, b, n in ((5.5, 6.9, 1), (7.5, 8.5, 1), (10.1, 12.3, 2), (12.8, 14.6, 2))]; [w.box(a, a + .5, 4.15, 4.75, WHITE, .6, .64) for a in (10.2, 10.9)]; [w.box(a + .06, a + .44, 4.2, 4.7, '#56626a', .64, .66) for a in (10.2, 10.9)]
    w.sign(5.6, 8.4, 2.95, 3.25, .08).sign(10.2, 13, 2.95, 3.25, .08)
    w.box(10.65, 10.95, 4.78, 4.96, '#1f2f2f', .6, .64).box(6.75, 7.05, 3.7, 3.9, '#1f2f2f', .6, .64)
    w = Wall(3256, 2).box(4.4, 5.3, 3, 3.6, '#d9d9d4', .05, .09); Wall(3256, 6).win(.8, 2.2, 1.9, 3, 2, 1, WHITE, '#56626a')
    w = Wall(3256, 15).box(1, 7.4, 2.15, 2.3, TR2, 0, 1).rail(1, 7.4, 2.3, 3.1, TR2, .95).door(3.2, 4, 2.3, 4.2, TR2, 1).hedge(0, 7.4, 0, 1.5, '#4a5f2e', 1.2, 1.8); wt(w, 1.7, 2.5, 3, 4.1)


def seventh(Wall):
    """Apartments, offices and a salon between Seventh and Ninth Street, east of Peabody Street."""
    # ---- 3285: two-storey blue apartments in an L: white bands and corner boards, strips of clapboards, brick up the gable ends, open walkways on white posts
    BL, BRK, GL, RG = '#264b7c', '#a17a6c', '#aab1b4', '#6b6e70'; LOOK[3285] = dict(mo=None, c=BL, mt='stucco', s='panel', tr=WHITE, rc=RG, en=None, bk=None)
    for i in (103285, 203285): LOOK[i] = dict(mo=None, c=BRK, mt='brick', s='panel', tr=WHITE, rc='#77797a', en=None, bk=None, ph=.05)
    def strip(w, a, b, top=5.25): return w.panel(a, b, .1, top, BL, 'siding', .04).box(a - .1, a + .02, .1, top, WHITE, 0, .07).box(b - .02, b + .1, .1, top, WHITE, 0, .07)
    w = Wall(3285, 5, 2, 0, 1.117, 1.03).box(2, 37.8, 2.65, 2.85, WHITE, 0, .07).box(2, 37.8, 5.2, 5.42, WHITE, 0, .09); strip(strip(w, 4.2, 6.2), 17.6, 19.5); strip(w, 33, 35, 5.3).box(33, 35, 5.3, 6.6, BL, 0, .04, 'siding')
    [w.win(a, a + 1.15, 4.05, 4.85, 2, 1, WHITE, GL) for a in (2.8, 6.6, 9.5, 13.2, 16.3, 19.8, 22.8, 26, 31.3, 35.3)]; [w.win(a, a + 1.2, 1.7, 2.5, 2, 1, WHITE, GL) for a in (2.7, 6.7, 9.5, 13.2, 16.3, 19.8, 22.8, 26, 31.2)]
    w.win(28.6, 30.1, .2, 2.15, 2, 1, WHITE, '#59646b').box(2, 2.12, .1, 5.3, WHITE, 0, .08).box(37.7, 37.82, .1, 5.3, WHITE, 0, .08).box(29, 29.1, .1, 5.3, WHITE, 0, .1)
    w = Wall(3285, 4).panel(4.2, 6.4, 0, 6, BRK, 'brick').box(4.2, 6.4, 5.9, 7.3, BRK, 0, .05, 'brick').box(0, 4.2, 2.9, 3.1, WHITE, 0, .07).box(6.4, 10.6, 2.9, 3.1, WHITE, 0, .07).box(0, .12, 0, 5.9, WHITE, 0, .08).box(10.48, 10.6, 0, 5.9, WHITE, 0, .08)
    w = Wall(3285, 1, 1.2, 0, 1.15, 1.05).panel(3.3, 5.6, 0, 5.6, BRK, 'brick').box(3.3, 5.6, 5.5, 6.9, BRK, 0, .05, 'brick').box(1.2, 3.3, 2.6, 2.8, WHITE, 0, .07).box(5.6, 9.9, 2.6, 2.8, WHITE, 0, .07).box(1.2, 1.32, 0, 5.6, WHITE, 0, .08).hedge(5.4, 9.6, 0, 2.5, '#3c5230', .5, 1.6).hedge(3.4, 5.6, 0, 1.3, '#4a5a34', .5, 1.5)
    w = Wall(3285, 0).box(0, 26.2, 2.75, 2.95, WHITE, 0, .07).box(0, 26.2, 5.3, 5.5, WHITE, 0, .09)
    # the walkways: a deck at the upper doors with a rail, posts up to the roof edge
    w = Wall(3285, 3).panel(0, 2.2, 0, 5.7, BRK, 'brick').panel(22.7, 26.6, 0, 5.7, BRK, 'brick').box(2.2, 22.7, 2.6, 2.8, WHITE, 0, 1.8).rail(2.2, 22.7, 2.8, 3.7, WHITE, 1.74); [w.box(a, a + .12, 0, 5.6, WHITE, 1.68, 1.8) for a in (2.2, 5.1, 8.05, 10.95, 13.9, 16.8, 19.75, 22.58)]
    for a, c in ((3, WHITE), (8.9, WHITE), (14.7, '#7a3b30'), (20.5, WHITE)):
        for lo in (.1, 2.85): w.door(a, a + .85, lo, lo + 2.05, c).win(a + 1.4, a + 2.6, lo + 1, lo + 1.95, 2, 1, WHITE, GL)
    w.box(26.6, 30.1, 2.75, 2.95, WHITE, 0, .07).win(27.6, 28.9, 3.9, 4.8, 2, 1, WHITE, GL)
    w = Wall(3285, 2).panel(0, 15.6, 2.9, 5.9, BL, 'siding').box(6.8, 15.6, 2.6, 2.8, WHITE, 0, 1.8).rail(6.8, 15.6, 2.8, 3.7, WHITE, 1.74).door(8.6, 9.45, 2.85, 4.9, WHITE).win(10.2, 11.4, 3.85, 4.8, 2, 1, WHITE, GL).door(8.6, 9.45, .1, 2.15, WHITE).win(10.2, 11.4, 1.1, 2.05, 2, 1, WHITE, GL); [w.box(a, a + .12, 0, 5.6, WHITE, 1.68, 1.8) for a in (6.8, 10.5, 14.2)]
    for i, L in ((103285, (5.2, 3.9, 5.2, 3.9)), (203285, (5.5, 3.9, 5.5, 3.9))):
        for e, l in enumerate(L): Wall(i, e).panel(0, l, 0, 3.5, BRK, 'brick').eave(0, l, .2, WHITE, .25, .25)

    # ---- 11011: a grey clapboard office like a big house: a two-storey range behind, a low front with a wide gable to the street, gabled porch and dormers, white trim
    GY, RD2, GW = '#8c9095', '#5c5f62', '#5b666c'
    for i in (11011, 111011): LOOK[i] = dict(c=GY, mt='siding', s='panel', tr=WHITE, rc=RD2, en=None, bk=None)
    def gw(w, a, b, lo, hi, n=2, m=1): return w.box(a - .1, b + .1, lo - .1, hi + .1, WHITE, 0, .05).win(a, b, lo, hi, n, m, WHITE, GW, .07)
    def dormer(w, a, b, lo=3.25, hi=4.2): return w.gable(a, b, lo, hi, GY, (a + b) / 2, .8, RD2, WHITE).win((a + b) / 2 - .55, (a + b) / 2 + .55, lo + .25, lo + .8, 2, 1, WHITE, GW, .85)
    w = gw(gw(Wall(11011, 3), 1.2, 3, 4.4, 5.6), 1, 2.6, 1.3, 2.4)
    w = gw(Wall(111011, 8), 4.1, 5.8, 1.3, 2.4).door(7.3, 8.2, .15, 2.2, WHITE, 1).skirt(6.9, 8.6, 2.5, 3, RD2, .7, 7.1, 8.4).box(2, 3.7, 1.55, 1.95, '#d9d6cc', .05, .1).put('Y', 0, 9.2, 3.2, 6.3, GY, 9.2, 'siding', 0, .06)      # the long roof slope reaches up to the two-storey range
    w = Wall(111011, 2, 1.2, 0, 1.3).door(2.6, 7.2, .1, 2.3, '#a4a8ac').box(2.5, 7.3, 2.3, 2.42, WHITE, 0, .06).hedge(7.4, 9.4, 0, 1.5, '#4c5c33', .4, 1.6)
    w = dormer(gw(Wall(111011, 3), 2.7, 6.9, 1.15, 2.3, 3), 5.2, 7.8).hedge(.3, 2.4, 0, 1, '#586b3a', .4, 1.5).hedge(3, 6.5, 0, .8, '#4c5c33', .4, 1.3)
    w = Wall(111011, 5).door(1.4, 2.05, .3, 2.35, '#2f3336', 1).door(2.05, 2.7, .3, 2.35, '#2f3336', 1).gable(-.3, 4.9, 2.6, 3.8, GY, 2.3, 1.5, RD2, WHITE).box(-.3, 4.9, 2.45, 2.6, WHITE, 0, 1.5).box(-.1, 4.7, 0, .3, '#a8a8a2', 0, 1.6, 'concrete'); [w.box(a, a + .45, .3, 1, WHITE, 1.1, 1.55).box(a + .12, a + .33, 1, 2.45, WHITE, 1.22, 1.43) for a in (0, 4.15)]
    w = dormer(gw(Wall(111011, 7), 2.2, 4.7, 1.1, 2.3, 3), 3.1, 5.6).hedge(1.5, 8, 0, .9, '#4c5c33', .4, 1.4)

    # ---- 2579: a square office of green upright boards under a paler green band of boards round the roof, tall narrow white windows
    GD, GM = '#2f6a58', '#4f8f77'; LOOK[2579] = dict(c=GD, mt='planks', s='panel', tr=WHITE, rc='#5a5e60', e=3.9, flat=1, en=None, bk=None)
    def tall(w, X, lo=1.9, hi=3.1): [w.box(a - .08, a + .93, lo - .08, hi + .08, WHITE, 0, .05).win(a, a + .85, lo, hi, 1, 1, WHITE, '#6f7b7d', .07) for a in X]; return w
    M = {e: Wall(2579, e).box(0, L, 3.2, 4.6, GM, 0, .5, 'siding').box(0, L, 4.6, 4.68, WHITE, 0, .55).box(-.1, .08, 0, 5.1, WHITE, 0, .6).box(L - .08, L + .1, 0, 5.1, WHITE, 0, .6) for e, L in ((0, 16.6), (1, 17.1), (2, 16.6), (3, 17.1))}
    w = tall(M[1], (4.2, 6.9, 9.4, 12, 14.6)).box(.4, .55, 0, 3.2, WHITE, .2, .35).box(1.4, 1.55, 0, 3.2, WHITE, .2, .35).panel(0, 2.2, 0, 3.2, '#22483d').door(.7, 1.5, .1, 2.2, '#d9d9d4', 1).box(2.6, 3.5, 1.9, 2.9, '#d9d6cc', .05, .1).hedge(2.3, 9, 0, 2, '#3b5a33', .4, 1.6).hedge(9, 13.5, 0, 1.5, '#4a6638', .4, 1.5)
    w = tall(M[3], (4.3, 7, 9.6), 1.7, 2.9).door(1.7, 2.5, .1, 2.2, GD).door(12.2, 13, .1, 2.2, GD).box(14, 15, 1.9, 2.4, '#d9d6cc', .05, .1).box(15.7, 15.82, 0, 3.2, WHITE, .35, .47); [w.hedge(a, a + 1.5, 0, 1.6, '#4d6a3a', .4, 1.5) for a in (2.6, 5.4, 8, 10.6, 13.2)]

    # ---- 2660: a salon of tan brick under a dark shingled band: all glass to the street on the north, glass blocks high in the long brick wall, grey-blue boards behind
    TB2, SH, GB, FR = '#a8875f', '#4b4a47', '#6c7a86', '#2c2f31'; LOOK[2660] = dict(c=TB2, mt='brick', s='panel', tr='#3a3c40', rc='#55585c', e=3, flat=1, en=None, bk=None); SIGNS[2660, 5] = ['Buoy Massage']
    M = {e: Wall(2660, e).skirt(0, L, 2.95, 4.35, SH, .45, .45, L - .45) for e, L in enumerate((13, 23.7, 25.8, 8.6, 12.8, 15.2))}
    w = M[0].panel(1.5, 3.1, 0, 3, TB2, 'brick').win(3.2, 6, .5, 2.95, 2, 2, FR, '#5f6c70').door(6.1, 6.85, .2, 2.4, FR, 1).door(6.85, 7.6, .2, 2.4, FR, 1).win(6.1, 7.6, 2.45, 2.95, 1, 1, FR, '#5f6c70').win(7.7, 12.6, .5, 2.95, 3, 2, FR, '#5f6c70').box(1.5, 13, 0, .45, TB2, .5, 1.3, 'brick').box(12.9, 13.1, 0, 2.95, WHITE, 1.2, 1.4)
    w = M[1].win(2, 3.9, .9, 3, 1, 2, WHITE, '#6f7d82').box(0, 23.7, 0, .25, '#b9b4a8', 0, .05, 'concrete').hedge(20, 23.7, 0, 1.9, '#3d5231', .3, 1.6); [w.win(a, a + 1.2, 2.55, 3, 3, 1, '#8d8f8c', '#9fb0b0', .03) for a in (6.2, 9.6, 13, 16.4, 19.8)]
    w = M[2].panel(0, 25.8, 0, 3, GB, 'planks').door(8.3, 9.4, .1, 2.25, WHITE, 1)
    M[3].panel(0, 8.6, 0, 3, GB, 'planks')
    w = M[4].panel(0, 12.8, 0, 3, GB, 'planks').door(8.7, 9.6, .1, 2.3, WHITE, 1); [w.win(a, a + .8, 1.85, 2.7, 1, 1, WHITE, '#4f5a60') for a in (1, 3.3, 6.7)]
    w = M[5].door(5.5, 6.5, .1, 2.3, '#3a3d40').win(7.2, 8, 1.4, 2.3, 1, 1, WHITE, '#4f5a60').sign(9.4, 11.8, 2.15, 2.85, .08).win(13.6, 15.1, .5, 2.95, 1, 2, FR, '#5f6c70')


def vine(Wall):
    """A clinic, two offices and the imaging lab between Seventh and Ninth Street, by Vine Street."""
    # ---- 2844: a low cream clinic behind slatted screens: a dark slate metal band along the street side, a carport through its east end, a bare block wall to the west
    CR, SL, BLK, DK = '#c4bbaa', '#4c5068', '#8a8172', '#25272a'; LOOK[2844] = dict(c=CR, mt='siding', s='panel', tr='#3f4254', rc='#77797c', e=3.7, flat=1, en=None, bk=None)
    def screen(w, X, lo=1.6, hi=3): [w.win(a + .12, b - .12, lo, hi, 1, 7, CR, '#8e887b', .25).box(a - .08, a + .08, .2, hi + .1, CR, .2, .32) for a, b in X]; return w.box(X[-1][1] - .08, X[-1][1] + .08, .2, hi + .1, CR, .2, .32)
    w = Wall(2844, 0, .9, 0, 1.23).skirt(.9, 15.05, 3.1, 4.45, SL, .35, 1.2, 14.75).panel(.9, 7.45, 0, 3.1, DK).box(4.25, 4.4, 0, 3.1, '#d9d6cc', .05, .2).box(.9, 1.1, 0, 3.1, '#3a3d48', 0, .2).box(7.3, 7.5, 0, 3.1, '#3a3d48', 0, .2); screen(w, ((7.7, 10.2), (10.2, 12.6), (12.6, 14.95)))
    w = screen(Wall(2844, 1).panel(3, 16.4, 0, 4.45, BLK, 'concrete').skirt(0, 3, 3.1, 4.45, SL, .35, .3, 3), ((.2, 2.9),))
    w = screen(Wall(2844, 2), ((1.2, 4), (4, 6.9), (6.9, 9.8), (9.8, 12.6)), 1.5, 2.9).door(.2, 1, .1, 2.4, '#8a5a34').panel(14.6, 16.1, 0, 3, DK); [w.box(a, a + .35, 3.85, 4.05, '#e8e6dc', .03, .12) for a in (3, 7.4, 11.6)]
    w = Wall(2844, 3).panel(4.8, 12.6, 0, 3.2, DK).skirt(12.6, 16.4, 3.1, 4.45, SL, .35, 12.6, 16.1).win(13.2, 15.6, 1, 2.6, 2, 1, '#3a3d48', '#4c575c').hedge(5, 12.2, 0, 1.6, '#3f5a34', .4, 1.6)

    # ---- 2922: an office of upright brown boards under a wide grey gable: an entry set back behind posts, tall dark windows, clipped shrubs
    BW, DB, GLZ = '#7c5f4d', '#4b3a30', '#4d5a5e'; LOOK[2922] = dict(c=BW, mt='planks', s='panel', tr=DB, rc='#74756f', en=None, bk=None, tp=6.4, r={'t': 'g', 'r': [[-106.93, 936.56, 12.2, 18.6, .56, 6.4, 0]]}); SIGNS[2922, 2] = ['Barnacle Insurance']
    w = Wall(2922, 5, 1.7, 0, 1).panel(2.2, 7.4, .3, 3.3, '#5c4638').win(4.3, 7, .9, 3.1, 3, 1, '#2e2a27', GLZ).win(10.7, 13, 1, 3.5, 3, 1, '#3a3430', GLZ).win(15, 16.6, 1.2, 3.5, 2, 1, '#3a3430', GLZ).box(2.2, 7.4, 3.3, 3.5, DB, 0, .2).box(1.9, 7.6, .05, .3, '#a8a8a2', 0, 1, 'concrete')
    [w.box(a, a + .14, .3, 3.3, DB, .05, .2) for a in (2.2, 3.2, 7.26)]; w.hedge(7.7, 10.2, 0, 2.9, '#35502f', .4, 1.5).hedge(13.2, 15, 0, 1.4, '#3f5a34', .4, 1.4).hedge(-.5, 1.6, 0, 1.2, '#3f5a34', .4, 1.5)
    w = Wall(2922, 4).win(.8, 7.5, 2.2, 3.2, 5, 1, '#d9d6cc', '#aeb3ae').door(9.3, 10.2, .1, 2.3, '#2e2a27', 1).win(10.25, 10.8, .1, 2.3, 1, 1, '#2e2a27', GLZ).hedge(-.2, 1.6, 0, 2.7, '#35502f', .4, 1.6).hedge(7.3, 9.1, 0, 2.8, '#35502f', .4, 1.6)
    w = Wall(2922, 2).sign(1.7, 4.1, 2.15, 2.75, .08).hedge(1, 4.5, 0, 1.6, '#35502f', .4, 1.5).hedge(4.8, 7.6, 0, 1.7, '#3f5a34', .4, 1.5)
    Wall(2922, 0).win(1, 3.6, 1, 3.4, 2, 1, '#3a3430', GLZ)

    # ---- 3283: pale blue plastered offices on a slope: one storey with a strip of windows under a deep blue-grey roof edge on the upper street, two storeys downhill, a low entrance wing
    PB, FAS, DF = '#96a8bf', '#7f8fa6', '#3a4148'
    for i, e in ((3283, 4.4), (103283, 2.6)): LOOK[i] = dict(c=PB, mt='stucco', s='panel', tr=FAS, rc='#6a6f76', e=e, flat=1, en=None, bk=None)
    SIGNS[3283, 5] = ['Anchor Realty']
    w = Wall(3283, 0, .5, 0, 1, .87).panel(.5, 29.4, 0, 3.4, '#5f7190').box(.5, 29.4, 3.35, 4.02, '#4f6180', 0, .4).panel(21, 22.2, 0, 2.8, DF).door(21.2, 22, 0, 2.6, '#59616a', 1).box(24.6, 26.9, 1.25, 1.9, '#3f7fb0', .04, .09).box(24.7, 26.8, 1.33, 1.82, '#dfe6ec', .09, .1)
    [w.win(a, b, 2.1, 2.8, n, 1, DF, '#46525a') for a, b, n in ((1.6, 4.6, 3), (5.8, 9.6, 3), (12.5, 20.9, 7), (23.3, 28, 4))]
    w = Wall(3283, 5).win(1, 3.1, 1.3, 2.2, 1, 1, WHITE, '#46525a').sign(10.6, 12.3, 2.2, 2.8, .06); [w.win(a, b, 3.1, 3.8, n, 1, DF, '#46525a') for a, b, n in ((4.2, 8.5, 3), (10.7, 12.3, 2), (12.8, 14.1, 1), (14.5, 15.7, 1))]
    w = Wall(3283, 4).door(2.3, 3.3, .1, 2.2, '#dfe1e0').win(15, 15.9, 1.2, 2.5, 1, 1, WHITE, '#46525a').box(5.5, 6.3, .1, 1.2, '#2f3a33', .1, .8).box(6.6, 7.4, .1, 1.2, '#2f3a33', .1, .8)
    w = Wall(103283, 3).panel(.4, 4.2, 0, 2.3, DF).win(.6, 4, .1, 2.1, 4, 1, '#59616a', '#46525a', .06).box(.2, .45, 0, 2.6, '#aab6c6', .05, .3).box(4.15, 4.4, 0, 2.6, '#aab6c6', .05, .3)
    Wall(103283, 1).win(3.6, 6.5, 1.1, 2.2, 1, 1, WHITE, '#6f8f8a'); Wall(103283, 2).box(4, 6.4, 1.6, 2.4, '#cfd3cf', .03, .08)

    # ---- 3102: the imaging lab: grey-beige boards with battens, a red-brown roofed walk and band all round below the top of the wall, strips of small windows under it, a gabled glass entry, a red ramp
    BG, RED, RR, VN = '#a59f92', '#8a4838', '#6f463c', '#c8c4b8'; LOOK[3102] = dict(c=BG, mt='planks', s='panel', tr=RED, rc='#8f8d86', e=4.55, flat=1, en=None, bk=None)
    def lab(e, L, d, out=.8): T = 5.3 - d; return Wall(3102, e).box(0, L, T - 1.25, T - .95, RED, 0, out), T
    def strip(w, T, *R): [w.win(a, b, T - 2, T - 1.6, max(1, round((b - a) / 1.25)), 1, '#4a4d4f', '#59646a') for a, b in R]; return w
    def vent(w, T, *X): [w.box(a, a + .5, T - .75, T - .35, VN, .02, .06) for a in X]; return w
    w, T = lab(1, 11.2, 1.1, 1.6); vent(w, T, 6.4).panel(8, 11.2, .5, 2.7, '#33393d').win(8.1, 11.1, .6, 2.6, 3, 1, '#d9d6cc', '#3f4a50', .05).door(4.3, 5.05, .1, 2.2, '#d9d6cc').win(5.5, 6.3, 1.2, 2.2, 1, 1, '#d9d6cc', '#59646a').rail(0, 4.2, .2, 1.1, '#d9d6cc', 1.5); [w.box(a, a + .25, 0, T - 1.25, '#d9d6cc', 1.3, 1.55) for a in (.1, 4, 7.8, 10.9)]
    w, T = lab(2, 4.2, 1.2, 1.6); w.panel(0, 4.2, .5, 2.6, '#33393d').win(.1, 4.1, .6, 2.5, 3, 1, '#d9d6cc', '#3f4a50', .05); [w.box(a, a + .25, 0, T - 1.25, '#d9d6cc', 1.3, 1.55) for a in (.1, 3.8)]
    w = Wall(3102, 3).gable(1.4, 10.2, 2.9, 4.6, '#62655f', 5.8, 1.7, RR, RED).panel(3, 9, 0, 2.9, '#3a3f42').win(5.1, 6.6, .9, 2.85, 1, 2, '#d9d6cc', '#3f4a50', .06).box(5.1, 6.6, 2.9, 4.3, '#3f4a50', 0, .05).hedge(3.6, 7.7, 0, 1.25, '#6f7a38', .5, 1.7).box(0, 1.4, 2.75, 3.05, RED, 0, .8).box(10.2, 14, 2.75, 3.05, RED, 0, .8); [w.box(a, a + .4, 0, 2.9, '#d9d6cc', 1.3, 1.7) for a in (1.6, 8.4)]
    w, T = lab(4, 3.9, 1.4); w.door(.7, 1.6, .1, 2.3, '#d9d6cc', 1).door(1.6, 2.5, .1, 2.3, '#d9d6cc', 1)
    w, T = lab(5, 9.6, 1.4); w.win(2.2, 3.8, 1.2, 2.2, 2, 1, '#d9d6cc', '#59646a').door(8.6, 9.4, .1, 2.2, '#d9d6cc')
    w, T = lab(6, 11.5, 1.3); vent(strip(w, T, (3.2, 10.6)), T, 3.6, 10.4).door(1.4, 2.25, .2, 2.3, BG)
    lab(7, 1.8, 1.2)
    w, T = lab(8, 16.2, .9); vent(strip(w, T, (1.5, 5.2), (9.3, 15.9)), T, 3.6).box(8.7, 16.2, .2, .45, '#8d8b86', 0, 1.5).rail(8.7, 16.2, .45, 1.45, RED, 1.45)
    w, T = lab(9, 3.9, .8); w.door(1.2, 2.05, .8, 2.9, '#d9d6cc', 1).box(0, 3.9, .2, .8, '#8d8b86', 0, 1.3).rail(0, 3.9, .8, 1.7, RED, 1.25)
    w, T = lab(10, 9.8, .7); vent(w, T, 8.3); [w.win(a, a + .45, 1.2, 2.9, 1, 2, '#4a4d4f', '#59646a') for a in (1.5, 3.2, 8.2)]


def band(Wall):
    """Offices and a coffee cottage round Vine and Oak Street: a two-storey office with a red band, a white one with blue metal roofs, a cream one behind rhododendrons, a grey house."""
    # ---- 4192: cream clapboards in two storeys, a red-edged roof skirt all round between them, a red board along the foot, open stairs at the back
    CB, RD, RF, GL = '#b9b2a1', '#9a3f2e', '#4c4f52', '#5d6a70'; LOOK[4192] = dict(c=CB, mt='siding', s='panel', tr='#5a3a34', rc='#5b6064', en=None, bk=None)
    def belt(w, L, lo=3.05, hi=3.5): return w.skirt(0, L, hi, hi + .35, RF, 1.1, .02, L - .02).box(0, L, lo, hi, RD, 0, 1.1).box(0, L, .3, .62, RD, .02, .07).box(0, L, 0, .3, '#a8a69e', .01, .05)
    M = {e: Wall(4192, e, x0, 0, k, 1.05) for e, x0, k in ((0, .9, 1.08), (1, .7, 1.08), (2, 0, 1), (3, .7, 1.12))}
    belt(wins(wins(M[0], 4.7, 5.7, ((1.9, 3.5, 2), (5.7, 7.2, 2), (9.1, 10.6, 2)), glass=GL), 2, 2.95, ((2.1, 3.6, 2), (5.7, 7.2, 2), (9.1, 10.6, 2)), glass=GL), 13)
    w = belt(wins(wins(M[1], 4.8, 5.7, ((2.2, 3.5, 2), (5.5, 6.9, 2), (8.5, 9.9, 2), (11, 13, 3), (15, 15.9), (17.2, 18.6, 2), (20.2, 21.6, 2)), glass=GL), 1.95, 2.95, ((2.2, 3.5, 2), (5.5, 6.9, 2), (8.5, 9.9, 2), (17.3, 18.6, 2), (20.2, 21.6, 2)), glass=GL), 23.5)
    w.panel(11.2, 16.2, .2, 3, '#4a4a48').door(11.9, 12.9, .2, 2.4, '#d9d6cc', 1).win(13.9, 15.9, 1, 2.6, 2, 1, WHITE, GL, .06).gable(10.6, 16.6, 3.1, 3.9, CB, 13.6, 1.75, RF, RD).box(13.6, 13.95, .1, 3.1, '#e6e3da', 1.45, 1.75).box(16.1, 16.4, .1, 3.1, '#e6e3da', 1.45, 1.75).rail(6.8, 11.4, .3, 1.35, '#8a4a3c', 1.4).box(6.8, 11.4, .05, .3, '#a8a69e', 0, 1.45, 'concrete')
    w = belt(wins(wins(M[2], 4.8, 5.7, ((2.6, 3.4), (8.6, 9.9, 2)), glass=GL), 1.95, 2.95, ((2, 3.4, 2), (8.6, 9.9, 2)), glass=GL), 12.2)
    w.panel(3.8, 8.1, .1, 5.6, '#4b4843', 'stucco', .06); [w.box(a, a + .28, 0, 5.75, '#e2dfd4', 1.6, 1.88) for a in (3.6, 7.95)]; w.box(3.6, 8.25, 5.7, 5.95, RD, 0, 1.89); [w.rail(3.8, 8, a, a + .95, '#e2dfd4', 1.75).box(3.8, 8, a - .2, a, '#e2dfd4', 0, 1.8) for a in (1.55, 3.05, 4.6)]
    w = belt(wins(wins(M[3], 4.9, 5.8, ((2, 3.4, 2), (4.7, 6.1, 2), (8, 8.9), (10.9, 11.7), (13.7, 14.6), (16.6, 18, 2), (19.8, 21.3, 2)), glass=GL), 2, 2.95, ((2, 3.4, 2), (4.7, 6.1, 2), (8, 8.9), (13.7, 14.6), (16.6, 18, 2), (19.8, 21.3, 2)), glass=GL), 22.6)
    w.door(11, 11.8, .7, 2.9, '#7a3a34').box(10.6, 10.9, .1, 3.05, '#e6e3da', .9, 1.15).box(12, 12.3, .1, 3.05, '#e6e3da', .9, 1.15).box(10.5, 12.4, .05, .65, '#a8a69e', 0, 1.15, 'concrete').box(10.55, 12.35, 3, 3.6, '#e6e3da', 1.1, 1.16).box(11.2, 11.65, 4.1, 4.4, '#cfcabd', .02, .06).hedge(4.5, 10.3, 0, 1.75, '#35482d', .5, 1.6).hedge(12.6, 19.5, 0, 1.75, '#35482d', .5, 1.6).hedge(6.6, 7.3, 0, 3.2, '#3d5236', .5, 1.2).hedge(15.4, 16, 0, 2.9, '#3d5236', .5, 1.2)
    SIGNS[4192, 3] = ['Sea Otter Offices']; w.sign(10.7, 12.2, 3.05, 3.55, 1.17)

    # ---- 2957: white clapboards under blue metal roofs, a lower storey that steps out on three sides, blue posts carrying a white lattice over the way in, a gallery along the car park
    WB, BL, LB, GV = '#c9c8c2', '#2f5a80', '#3f86b4', '#5a6e7e'
    for i in (2957, 102957): LOOK[i] = dict(c=WB, mt='siding', s='panel', tr=BL, rc=BL, en=None, bk=None)
    def trims(w, *X, hi=3.3): [w.box(a, a + .1, .1, hi, GV, .02, .08) for a in X]; return w
    w = wins(Wall(2957, 0), 5, 6.15, ((.8, 3.6, 3), (4, 6.6, 3), (7, 9.6, 3), (15.2, 17.9, 3), (18.4, 21, 3), (21.5, 24.2, 3)), frame='#b9c1c4', glass=GL).panel(11, 13.7, 4.4, 6.5, '#4e5a62'); trims(w, 0, 3.75, 6.75, 10.4, 14.5, 18.1, 21.2, 25, hi=6.5)
    w = wins(Wall(2957, 1).panel(0, 11.5, 4, 7.2, WB, 'siding').put('Y', -.1, 11.6, 7.2, 9.15, WB, 5.75, 'siding', .04, .02), 5.1, 6.25, ((.5, 2.4, 2), (2.6, 4.7, 2), (7.6, 9.6, 2), (9.7, 11, 1)), frame='#b9c1c4', glass=GL)
    for a, b, lo, hi in ((.3, 1.7, 6.9, 7.5), (1.7, 2.4, 7.5, 6.95), (2.4, 3.5, 6.95, 8.1), (3.5, 4.4, 8.1, 6.95), (4.4, 5.4, 6.95, 8.8)): w.put('L', a, b, lo, hi, '#e4e6e4', .1, 1); w.put('L', 11.5 - a, 11.5 - b, lo, hi, '#e4e6e4', .1, 1)
    w.box(.2, 11.3, 6.8, 6.95, '#e4e6e4', .85, 1).box(5.3, 6.1, 7.6, 8.3, '#33393d', .02, .06)
    w = wins(Wall(2957, 2, 3, 0, 1), .9, 2.25, ((12.8, 14, 2), (17.2, 18.6, 2), (20.2, 23.2, 5)), frame='#d5d9da', glass=GL).door(19, 19.9, .05, 2.3, '#33393d', 1).door(4.6, 5.5, .05, 2.3, '#e0e0da').win(3.2, 4.3, 1, 2.2, 2, 1, '#d5d9da', GL).panel(9, 11.9, 0, 6.5, '#3f474d').win(6.1, 7.6, .9, 2.25, 2, 1, '#d5d9da', GL)
    wins(w, 3.45, 5.6, ((3.4, 5.2, 2), (6.2, 8, 2), (13, 15, 2), (16.5, 18.5, 2), (20, 23, 3)), frame='#d5d9da', glass=GL).box(3, 28.2, 2.95, 3.25, BL, 0, 1.5).rail(3, 28.2, 3.25, 4.25, '#4f6c84', 1.45); [w.box(a, a + .14, 0, 6.4, GV, 1.3, 1.45) for a in (3.05, 6, 9, 11.9, 15, 18.7, 23.4, 28)]
    w.gable(8.7, 12.2, 6.1, 7.6, '#8ea3b0', 10.45, 1.6, BL, LB); w.put('L', 9.1, 11.8, .1, 3.1, '#4f6c84', .16, 1.2)
    w = wins(Wall(102957, 0), .85, 1.95, ((.4, 3, 3), (6.2, 8.8, 3)), frame='#b9c1c4', glass=GL); trims(w, 0, 9.1, 17.3); w.box(0, 17.4, 3.05, 3.25, BL, 0, 1.2).box(0, 9.1, 0, .2, '#a8a69e', .01, .06).panel(9.4, 17.3, .1, 3.1, '#3c4348').win(9.7, 11.2, .6, 2.6, 1, 1, '#d5d9da', GL, .06).door(12, 13, .1, 2.4, '#59616a', 1).win(14.4, 17, .7, 2.6, 2, 1, '#d5d9da', GL, .06)
    [w.box(a, a + .32, 0, 8.3, LB, 1.5, 1.85) for a in (10.7, 13.7)]; w.box(10.7, 14.02, 5.9, 6.2, LB, 1.55, 1.8).box(10.7, 14.02, 8, 8.3, LB, 1.55, 1.8).box(11.6, 13.2, 2.75, 3.25, '#8fb9d6', 1.6, 1.7).box(9.3, 10.6, 0, 1, '#dcdcd6', 1.3, 1.5).rail(14.1, 15.6, 0, .95, '#e4e6e4', 1.5)
    [w.box(10.3, 14.4, 8.3, 8.42, '#e9ebea', a, a + .1) for a in (0, .45, .9, 1.35, 1.78)]; [w.box(a, a + .1, 8.42, 8.54, '#e9ebea', 0, 1.88) for a in (10.3, 11.1, 11.9, 12.7, 13.5, 14.3)]
    [w.put('L', 10.8 + k, 10.9 + k + 2.7, 3.4, 5.8, '#9fb0bb', .05, 1.6) for k in (0,)]; w.hedge(-1, .3, 0, 1.5, '#4a6238', .4, 1.5); SIGNS[102957, 0] = ['Sandpiper Hearing Center', 'Seastack Fitness']; w.sign(6.7, 8.3, 1.2, 1.65, .1).sign(11.65, 13.15, 2.8, 3.2, 1.72)
    trims(Wall(102957, 1).win(.5, 2.8, .7, 2.6, 2, 1, '#d5d9da', '#4c5a61'), 0, 3.4)
    w = wins(Wall(102957, 2), .7, 2.55, ((.3, 2, 2), (2.2, 4, 2)), frame='#d5d9da', glass='#4c5a61'); trims(w, 0, 2.05, 4.1, 7.3).win(6.2, 7.2, .7, 2.55, 1, 1, '#d5d9da', '#4c5a61').hedge(.4, 3.4, 0, 1.3, '#4a5a34', .5, 1.6); SIGNS[102957, 2] = ['Rain Barrel Salon']; w.sign(2.4, 3.8, 1.95, 2.35, .1)
    Wall(102957, 3).win(.2, 1.7, .7, 2.55, 1, 1, '#d5d9da', '#4c5a61')
    SIGNS[102957, 4] = ['Alder Eye Care']; w = Wall(102957, 4).win(.2, 1.7, .8, 2.7, 2, 1, '#d5d9da', '#4c5a61').sign(.3, 1.6, 1.8, 2.2, .1).box(1.8, 1.9, .1, 3.3, GV, .02, .08).box(4.05, 4.15, .1, 3.3, GV, .02, .08)
    w = wins(Wall(102957, 5), 1.15, 2.45, ((.3, 1.7, 1), (4.3, 6.5, 2), (6.9, 8.9, 2), (9.3, 10.9, 1), (11.3, 13.6, 2)), frame='#b9c1c4', glass=GL); trims(w, 0, 2, 4.1, 6.65, 9.1, 11.1, 13.8, 15.1); w.box(0, 15.2, 3.5, 3.75, BL, 0, 1).hedge(-.5, 2.8, 0, 1.9, '#4f6a3a', .5, 1.6).hedge(4.8, 8.2, 0, 2.3, '#567240', .5, 1.6).hedge(8.6, 10.4, 0, 1.4, '#5d5a3c', .4, 1.4).hedge(11, 14.4, 0, 2.5, '#567240', .5, 1.6)
    trims(Wall(102957, 6).win(.8, 2.8, 1.2, 2.4, 2, 1, '#b9c1c4', '#b7bbb6'), 0, 3.7)

    # ---- 11036: a low cream office under hipped shingle roofs, windows in threes and fours, rhododendrons all along
    CM = '#cfc7a8'; LOOK[11036] = dict(c=CM, mt='siding', s='panel', tr='#d9d6c8', rc='#7d7d78', en=None, bk=None); RH = '#40552f'
    wins(Wall(11036, 6), 1.55, 2.75, ((.6, 1.9, 2), (3, 5.4, 4), (6.9, 7.7), (9.9, 10.6)), glass=GL).hedge(0, 8.9, 0, 1.9, RH, .6, 1.6)
    wins(Wall(11036, 8), 1.4, 2.7, ((1.2, 2.8, 3),), glass=GL).hedge(0, 4.6, 0, 1.5, RH, .5, 1.5)
    wins(Wall(11036, 9), 1.45, 2.8, ((1.2, 3.8, 3), (4.9, 6.2, 2)), glass=GL).hedge(.4, 3.9, 0, 1.5, RH, .5, 1.6).hedge(4.6, 6.6, 0, 1.6, RH, .5, 1.5)
    wins(Wall(11036, 11), 1.45, 2.8, ((.6, 1.6, 2),), glass=GL)
    wins(Wall(11036, 2), 1.5, 2.7, ((1.2, 2.6, 2),), glass=GL); wins(Wall(11036, 0), 1.4, 2.6, ((2, 3.4, 2), (6, 7.4, 2), (13, 14.4, 2), (17, 18.4, 2)), glass=GL).door(9.8, 10.8, .1, 2.2, '#e0dccb')

    # ---- 3084: a white cottage turned coffee house: black trim, a big front window under a gable, a small gabled porch, a deck of orange timber
    WC, BK2, OR = '#d3d3cd', '#26282a', '#a0522c'; LOOK[3084] = dict(c=WC, mt='siding', s='panel', tr=BK2, rc='#5a5650', en=None, bk=None, r={'t': 'g', 'r': [[27.459, 962.166, 12, 8.5, .56, 6.148, 0], [28.447, 955.41, 4, 6.5, 2.131, 5.239, 0], [26.08, 965.49, 6.2, 4.2, 2.131, 5.1, 0, 3.86]]})
    w = Wall(3084, 9).win(.3, 1.6, 1.2, 2.7, 1, 1, BK2, '#39434a').door(3.6, 4.5, .15, 2.4, '#1f2123', 1).box(3.1, 3.3, .1, 2.6, BK2, .9, 1.15).box(-1, 4.9, 2.95, 3.15, OR, 1.55, 1.75).box(0, .2, 0, 2.95, OR, 1.55, 1.75); [w.box(a, a + .1, 3.15, 3.3, OR, 0, 1.88) for a in (.1, .9, 1.7, 2.5)]
    w = Wall(3084, 0).door(.2, 1.1, .15, 2.4, '#1f2123', 1).box(2, 2.2, .1, 2.6, BK2, 1, 1.2)
    w = Wall(3084, 1).win(.45, 2.85, 1.05, 2.4, 1, 1, BK2, '#39434a').box(.1, 3.2, 2.45, 2.65, BK2, 0, .5).box(1.5, 1.75, 3.2, 3.8, '#55585a', .02, .08).box(0, 3.3, .85, 1.05, OR, 1.5, 1.7).box(0, .2, 0, 2.3, OR, 1.5, 1.7).box(3.05, 3.25, 0, 1.25, OR, 1.5, 1.7)
    w = Wall(3084, 3).box(0, 3.7, .85, 1.05, OR, 1.5, 1.7).box(3.5, 3.7, 0, 2.2, OR, 1.5, 1.7).win(1.2, 2.4, 1.2, 2.3, 1, 1, BK2, '#39434a')
    Wall(3084, 5).win(.1, 1.1, 1.7, 2.8, 1, 1, BK2, '#39434a').door(3.4, 4.2, .2, 2.7, BK2).box(4.4, 4.5, .1, 3.2, BK2, .02, .1)
    Wall(3084, 7).win(.9, 1.75, 1.6, 2.9, 1, 2, BK2, '#39434a').box(2.3, 2.5, 3.4, 3.9, '#b9b9b3', .02, .08).box(0, .1, .1, 3.2, BK2, .02, .1).hedge(3.2, 5.8, 0, 3, '#5a6b32', .4, 1.6)
    wins(Wall(3084, 4), 1.4, 2.6, ((2, 3.1, 1), (5.6, 6.7, 1)), frame=BK2, glass='#39434a'); wins(Wall(3084, 8), 1.4, 2.6, ((2.2, 3.4, 1), (8.6, 9.8, 1)), frame=BK2, glass='#39434a')

    # ---- 3284: a grey house of offices: a gable at its west end, a white door with side lights under a small arched roof, a low part behind
    GH = '#66696a'
    for i in (3284, 103284): LOOK[i] = dict(c=GH, mt='siding', s='panel', tr=WHITE, rc='#4a4b4c', en=None, bk=None, mo=None)
    w = Wall(3284, 3).win(.9, 2.2, 1.1, 2.7, 1, 2, WHITE, GL).win(2.55, 3.2, 1.1, 2.7, 1, 2, WHITE, GL).win(1.7, 3, 4.2, 5.5, 2, 2, WHITE, GL).win(4.8, 5.8, 4.7, 5.4, 1, 1, WHITE, GL).win(7.7, 8.6, 4.3, 5.4, 1, 2, WHITE, GL).win(7.5, 8.6, 1.2, 3.1, 1, 2, WHITE, GL)
    w.panel(4.7, 6.65, .15, 2.55, '#e8e8e4').win(4.75, 5.05, .7, 2.4, 1, 5, WHITE, GL, .08).win(6.3, 6.6, .7, 2.4, 1, 5, WHITE, GL, .08).door(5.2, 6.1, .2, 2.4, '#efefec').gable(4.3, 7.05, 2.7, 3.5, GH, 5.67, .95, '#4a4b4c', WHITE).box(4.6, 6.8, 0, .15, '#a8a69e', 0, 1.1, 'concrete').hedge(3.3, 4.5, 0, 1.6, '#4c5e36', .3, 1.2)
    Wall(3284, 2).win(.4, 2.4, 1.6, 2.7, 2, 1, WHITE, GL).win(3.9, 4.9, 4.6, 5.4, 1, 2, WHITE, GL).win(6.4, 7.5, 2, 3.2, 1, 2, WHITE, GL)
    wins(wins(Wall(3284, 0), 1.3, 2.7, ((1.4, 2.4), (5.2, 6.2)), glass=GL), 4.2, 5.4, ((1.4, 2.4), (5.2, 6.2)), glass=GL)


def salon(Wall):
    """Two boarded offices side by side, a dentist, a hair salon, a brewery, a bakery, an old red barn, a timbered office and the brick flats beside it."""
    # ---- 3170: a leaf-green board building with a deep band round the top and lean-to window bays, and a taupe one behind it with a gallery stair
    GL = '#5d6a70'; GN, TP, BR = '#6fa46a', '#9c8f83', '#3b322c'; G2 = '#7d8784'
    for i in (3170, 203170, 303170): LOOK[i] = dict(c=GN, mt='siding', s='panel', tr=BR, rc='#46403b', en=None, bk=None)
    LOOK[3170] |= dict(e=5.9, flat=1); LOOK[103170] = dict(c=TP, mt='siding', s='panel', tr='#5f564e', rc='#8d8a84', e=5.9, flat=1, en=None, bk=None)
    def tall(w, X, lo, hi, cut=.45): [w.win(a, b, lo, lo + cut, 2, 1, WHITE, G2).win(a, b, lo + cut, hi, 1, 1, WHITE, G2) for a, b in X]; return w
    w = Wall(3170, 0, -.3, 0, 1).box(-.3, 7.8, 5.15, 6.6, lit(GN, 1.05), 0, .5, 'siding').box(-.3, 7.8, 4.98, 5.15, BR, 0, .52); wins(w, 4.05, 4.75, ((.4, 1.25), (1.35, 2.4), (2.5, 3.6)), glass=G2); tall(tall(w, ((4.75, 6), (6.1, 6.85)), 3.2, 4.8), ((4.75, 6), (6.1, 6.85)), .9, 2.5); [w.box(a, a + .16, .1, 5, BR, .02, .1) for a in (4.55, 7)]
    w = Wall(3170, 1, 1, 0, 1.06).box(1, 11.95, 5.15, 6.6, lit(GN, 1.05), 0, .5, 'siding').box(1, 11.95, 4.98, 5.15, BR, 0, .52); wins(w, 3.95, 4.9, ((2, 3.4, 2), (3.5, 4.9, 2), (5.2, 6.4, 2), (6.5, 7.9, 2), (8.3, 10.5, 3)), glass=G2).box(9.3, 11.9, 3.35, 3.55, BR, 0, .9).door(9.85, 10.7, .3, 2.4, '#b8402f', 1).win(9.4, 9.8, .3, 2.4, 1, 1, BR, G2); [w.box(a, a + .16, .1, 5, BR, .02, .1) for a in (1.85, 5, 8.1)]
    w = Wall(3170, 2, -.4, 0, .907).box(-.4, 8.2, 5.15, 6.6, lit(GN, .95), 0, .5, 'siding').box(-.4, 8.2, 4.98, 5.15, BR, 0, .52); X = ((1, 2.75), (2.85, 4.5), (4.8, 5.85), (6, 7.95)); tall(tall(w, X, 3.05, 4.85), X, .3, 2.1); w.box(4.58, 4.75, .1, 5, BR, .02, .1).hedge(3.8, 8, 0, 1.1, '#3f5230', .5, 1.6)
    tall(Wall(203170, 1, 2, 0, .93), ((2.15, 3.75), (3.85, 5.45), (5.6, 7.2), (7.3, 8.9)), .45, 2.35).box(2, 9.3, 2.6, 2.75, BR, 0, .1); tall(Wall(203170, 0), ((.3, 1.5),), .5, 2.2); SIGNS[203170, 1] = ['Sea Otter Bakery']; Wall(203170, 2)
    w = tall(Wall(303170, 0, -1.6, 0, .745), ((.2, 1.5), (1.6, 2.9), (3, 4.3)), .45, 2.35).panel(-1.1, 0, .05, 2.35, '#4a332c', 'brick').box(-1.6, 4.6, 2.6, 2.75, BR, 0, .1); SIGNS.pop((203170, 1))
    w = wins(Wall(103170, 1), 4.05, 5.05, ((5.7, 7.5, 1), (9.3, 11.1, 3), (12.7, 14.7, 3), (16, 18.3, 3)), glass=GL).box(0, 19.1, 5.15, 6.6, TP, 0, .6, 'siding').panel(7.9, 18.6, .1, 2.6, '#6b6259').hedge(0, 15.5, 0, 3.6, '#33472c', .6, 1.6); wins(w, 1, 2.4, ((16, 18.3, 3),), glass=GL); [w.box(a, a + .24, 0, 5.15, '#dcd9d0', .1, .34) for a in (7.7, 11.3, 14.9, 18.4)]
    w = Wall(103170, 2, 1, 0, 1.26).box(1, 8.2, 5.05, 6.5, TP, 0, 1.3, 'siding').panel(1.8, 8.1, 3.5, 5.05, '#4d463f').door(4.9, 5.6, 2.95, 4.9, '#d9d6cc').box(4.5, 8.15, 2.75, 2.95, TP, 0, 1.25).box(4.5, 8.15, 2.95, 4, TP, 1.15, 1.25, 'siding').box(8.05, 8.15, 2.95, 4, TP, 0, 1.25, 'siding').box(6.4, 6.75, 1.4, 1.8, '#8b8984', .02, .15)
    w.put('L', 1.2, 4.5, .1, 2.95, '#b3a99b', .22, 1.15).put('L', 1.2, 4.5, 1, 3.85, '#b3a99b', .08, 1.2).put('L', 1.2, 4.5, .6, 3.45, '#b3a99b', .06, 1.2); [w.box(1.4 + k * .5, 1.9 + k * .5, .2 + k * .44, .27 + k * .44, '#a59b8d', .3, 1.1) for k in range(6)]; w.box(1.75, 1.9, 0, 5.05, WHITE, .02, .12).box(8.05, 8.15, 0, 2.8, WHITE, 1.1, 1.22)
    w = wins(Wall(103170, 3).panel(0, 9.4, 0, 6.6, TP, 'siding'), 4.1, 4.95, ((2.9, 4, 2), (5.8, 6.9, 2), (8.1, 9.2, 2)), glass=GL).box(0, 9.4, 6.4, 6.62, '#7d7268', 0, .06).box(.05, .2, .1, 6.4, WHITE, .02, .08)
    w = Wall(103170, 0).box(0, 9.4, 5.15, 6.6, TP, 0, .7, 'siding').panel(2.4, 9.3, .1, 2.7, '#5d554d'); wins(w, 3.75, 5.05, ((3, 4.3, 2), (5, 6.6, 2), (6.8, 8.4, 2)), glass='#3a4146'); wins(w, .9, 2.4, ((5, 6.4, 2), (6.8, 8.4, 2)), glass=GL); [w.box(a, a + .2, 0, 5.15, WHITE, .1, .3) for a in (2.6, 4.6, 9)]
    w.hedge(.2, 2, 0, 3, '#42592f', .5, 1.6).hedge(3, 5.6, 0, 2.6, '#566b35', .5, 1.6); SIGNS[103170, 0] = ['Ferry Dock Scoops']; w.sign(5.9, 8.2, 5.55, 6.15, .72)

    # ---- 2552: the dentist's: pinkish-brown boards under one wide low gable, white barge boards, a glazed gable set before it with a smaller one over the door
    PK, RB = '#918480', '#6e4a42'
    for i in (2552, 102552): LOOK[i] = dict(c=PK, mt='siding', s='panel', tr=WHITE, rc='#56605f', en=None, bk=None)
    w = wins(Wall(2552, 0), 1, 2.4, ((.8, 3.2, 2), (17, 19.6, 2)), glass=G2).box(0, 21, 0, .7, RB, .02, .08, 'brick')
    for a, b, lo, hi in ((5.2, 6.8, 3.75, 4.6), (7.1, 8.8, 4.35, 5.2), (11.4, 13.1, 4.35, 5.2), (13.4, 15, 3.75, 4.6)): w.box(a, b, lo, hi, WHITE, 0, .06).box(a + .1, b - .1, lo + .1, hi - .1, '#3c474c', .06, .08)
    w = Wall(102552, 1).box(0, 11.3, 0, .5, RB, .02, .08, 'brick').panel(2.2, 11, .4, 2.6, '#40392f').win(2.4, 4.7, .9, 2.4, 2, 1, WHITE, '#39434a', .06).win(8.8, 10.9, .9, 2.4, 2, 1, WHITE, '#39434a', .06).gable(4.3, 8.7, 2.55, 3.6, PK, 6.5, 1.2, '#56605f', WHITE).door(5.6, 6.5, .1, 2.4, '#d9d4cc', 1).door(6.5, 7.4, .1, 2.4, '#d9d4cc', 1)
    [w.box(a, a + .2, 0, 2.6, WHITE, .1, .3) for a in (2.15, 4.75, 8.45, 10.85)]; [w.box(a, a + .16, 2.1, 2.35, '#e2b46a', .1, .25) for a in (5.1, 7.7)]; SIGNS[102552, 1] = ['Salmonberry Dental']; w.sign(9.1, 10.6, 1.2, 1.8, .4)
    w = Wall(2552, 1).panel(0, 13.8, 0, 2.8, PK, 'siding').box(0, 13.8, 0, .7, RB, .02, .08, 'brick').win(7.2, 9.4, 1, 2.5, 1, 1, WHITE, '#39434a').door(12.4, 13.4, .05, 2.4, '#b9a49b').box(12.2, 12.35, .05, 2.6, WHITE, .02, .08)
    w = Wall(2552, 2).panel(0, 21.1, 0, 2.85, PK, 'siding').put('Y', -.1, 21.2, 2.8, 6.2, PK, 10.5, 'siding', .04, .02).box(0, .16, .1, 2.8, WHITE, .02, .08).box(20.9, 21.05, .1, 2.8, WHITE, .02, .08).box(12.6, 12.95, 1.2, 2, '#8d8178', .02, .18).box(12.72, 12.8, 2, 5.6, '#8d8178', .02, .08).box(12.72, 12.8, 0, 1.2, '#8d8178', .02, .08).box(0, 21, 0, .3, '#a8a69e', .01, .06); [w.box(a, a + .22, 2.35, 2.7, '#e6e4de', .02, .04) for a in (2.1, 8.1, 14, 19.6)]; [w.box(a, a + .22, 3.7, 3.95, '#3a3c3e', .02, .16) for a in (5.7, 14.7)]

    # ---- 2948: a low grey-blue salon: big windows round both street corners, a flat white roof edge standing far out
    SB = '#7f8b93'; LOOK[2948] = dict(c=SB, mt='planks', s='panel', tr='#d9dad6', rc='#d8d9d5', e=3.45, flat=1, ph=.05, en=None, bk=None)
    M = {e: Wall(2948, e) for e in range(6)}; [M[e].eave(0, L, .22, '#d9dad6', .75, .3) for e, L in ((0, 8.5), (1, 4.4), (2, 6), (3, 13), (4, 14.5), (5, 17.4))]
    w = wins(M[4], .75, 2.5, ((.3, 2.2), (2.35, 4.5), (6.6, 8), (8.15, 10.1), (10.25, 12.2), (12.35, 14.2)), glass=GL).door(4.95, 5.9, .1, 2.35, '#dfe0dc', 1); SIGNS[2948, 4] = ['Barnacle Salon']; w.sign(2.45, 4.4, 1.6, 2.2, .1)
    M[3].win(11.6, 12.8, .75, 2.5, 1, 1, WHITE, GL).win(7, 8.4, 1.5, 2.2, 2, 1, WHITE, '#b9b7ae').door(3.1, 3.9, .1, 2.2, '#dfe0dc'); M[5].win(.2, 1.4, .75, 2.5, 1, 1, WHITE, GL).win(9, 10.2, 1.4, 2.2, 2, 1, WHITE, GL)
    M[2].door(4.4, 5.3, .1, 2.2, '#d9dad6').win(1.2, 2.6, 1.3, 2.2, 2, 1, WHITE, GL)

    # ---- 3796229: the brewery: grey shakes below a bright blue line, dark green boards above, a roof that climbs away from the street, lime window frames, an entry between orange timbers
    SK, GD2, BLU, LM, TB = '#74777a', '#2c463c', '#3b9ac8', '#86b04e', '#a4552a'; LOOK[3796229] = dict(c=GD2, mt='planks', s='panel', tr=LM, rc='#44494c', e=3.3, tp=4.95, flat=1, ph=.05, en=None, bk=None)
    M = {e: Wall(3796229, e) for e in range(4)}
    for e, L in ((0, 15), (1, 12.6), (2, 15), (3, 12.6)): M[e].panel(0, L, 0, 1.55, SK, 'shingle').box(0, L, 1.55, 1.68, BLU, .02, .06).box(0, L, 0, .22, '#a8a8a4', .02, .06)
    M[0].box(0, 15, 3.25, 4.95, GD2, -.25, 0, 'planks').box(-.2, 15.2, 4.85, 5.05, LM, -.3, .5); M[2].box(0, 15, 3.2, 3.42, LM, 0, .5)
    M[1].put('Y', 0, 12.6, 3.2, 4.95, GD2, .02, 'planks', .02, .25).put('L', 0, 12.6, 4.95, 3.3, LM, .2, .3); M[3].put('Y', 0, 12.6, 3.2, 4.95, GD2, 12.58, 'planks', .02, .25).put('L', 0, 12.6, 3.3, 4.95, LM, .2, .3)
    w = M[1]; w.box(3.5, 6.75, .85, 4.45, LM, .02, .08); [w.box(3.6 + k * .8, 4.28 + k * .8, lo, hi, '#39444a', .08, .1) for k in range(4) for lo, hi in ((.95, 2.55), (2.67, 4.33 - .1 * k))]
    w.win(7.9, 9.2, .95, 2.05, 1, 1, LM, '#39444a', .08).win(11.2, 11.65, 1.05, 2.1, 1, 1, LM, '#39444a', .08); SIGNS[3796229, 1] = ['Rainshadow Chicken']; w.sign(7.4, 9.7, 2.4, 3.05, .1)
    w = M[2].win(1.4, 2.9, .75, 2, 1, 1, LM, '#39444a', .08).panel(4.3, 9.7, .1, 3.1, '#5a3b29', 'planks', .07).win(5, 6.1, .7, 2.1, 1, 1, LM, '#39444a', .1).win(7.9, 9.1, .7, 2.1, 1, 1, LM, '#39444a', .1).door(6.4, 7.6, .1, 2.35, '#6b4229', 1); [w.box(a, a + .45, 0, 3.25, TB, .3, .75) for a in (4.2, 9.4)]; w.box(4.2, 9.85, 2.85, 3.2, TB, .35, .7).box(5.4, 8.4, 2.4, 2.8, '#8c9190', .1, .2)
    def disc(w, x, y, r): [w.box(x - q, x + q, y + a * r, y + b * r, '#e4e6e2', .08, .13) for a, b, q in ((-1, -.72, .5 * r), (-.72, -.35, .85 * r), (-.35, .35, r), (.35, .72, .85 * r), (.72, 1, .5 * r))]; [w.box(x - q, x + q, y + a * r, y + b * r, '#5f7f4a', .13, .15) for a, b, q in ((-.4, -.2, .3 * r), (-.2, .2, .42 * r), (.2, .4, .3 * r))]
    disc(M[2], 12.6, 2.25, .72); disc(M[3], 1.6, 2.25, .72); M[3].box(9.7, 10.2, 1, 1.35, '#4a4d4e', .02, .2)

    # ---- 1486: the bakery: tan boards, a red metal porch roof along the front on posts with a rail, a door in the long side
    TN, RM = '#a39776', '#b03a2c'; LOOK[1486] = dict(c=TN, mt='siding', s='panel', tr='#6f6858', rc='#8f8c84', en=None, bk=None)
    w = Wall(1486, 0).skirt(-.1, 9.95, 2.55, 3.35, RM, 1.85, .3, 9.6).box(0, 9.9, 2.4, 2.55, '#857c68', 1.6, 1.8).door(3.9, 4.8, .15, 2.3, '#e2e2dc', 1).win(2.7, 3.6, .8, 2.2, 1, 1, '#8a8172', '#39434a').win(5.1, 6.6, .8, 2.2, 2, 1, '#8a8172', '#39434a').win(.5, 1.6, .8, 2.2, 1, 1, '#8a8172', '#39434a').win(7.6, 9, .8, 2.2, 2, 1, '#8a8172', '#39434a').box(0, 9.9, 0, .14, '#a8a69e', 0, 1.85, 'concrete')
    [w.box(a, a + .15, .14, 2.5, '#857c68', 1.65, 1.8) for a in (.02, 3.3, 6.2, 9.73)]; w.rail(.1, 3.3, .2, 1.05, '#857c68', 1.72).rail(6.3, 9.8, .2, 1.05, '#857c68', 1.72); SIGNS[1486, 0] = ['Rainshadow Bakery']; w.sign(3.6, 5.9, 2.85, 3.6, 1.88)
    w = Wall(1486, 7, 3.4, 0, 1.2).door(6.6, 7.15, .15, 2.3, '#e2e2dc').win(7.25, 8, 1, 2.1, 2, 1, WHITE, GL).box(8.1, 8.45, 2.35, 2.65, '#e2e2dc', .02, .3).win(10.7, 11.7, 1.1, 2.2, 2, 1, '#8a8172', '#39434a').box(10.75, 11.65, .4, .75, '#4f7fa8', .1, .5).skirt(10.4, 13.6, 2.4, 3.3, RM, .9, 10.6, 13.6)
    wins(Wall(1486, 5), 1, 2.1, ((.5, 1.5),), glass=GL); wins(Wall(1486, 3), 1, 2.1, ((2, 2.8), (5, 6), (9.4, 10.4)), glass=GL).door(7.6, 8.4, .1, 2.1, '#cfccc0'); wins(Wall(1486, 1), .8, 2.1, ((.2, 1.1),), glass=GL)

    # ---- 2572: an old barn of weathered red boards
    OB = '#8f6353'; LOOK[2572] = dict(c=OB, mt='siding', s='panel', tr='#5d3a30', rc='#5d6366', en=None, bk=None)
    Wall(2572, 2).panel(3, 3.75, .1, 2, '#8a5a48', 'planks').box(4.3, 4.85, 1.05, 1.25, '#3a2a24', .01, .04).box(.05, .22, .1, 4.6, '#6d4336', .02, .08).box(0, 16.1, 4.55, 4.75, '#4c3a33', 0, .3); Wall(2572, 3).box(7.6, 8.2, 1.7, 2.5, '#2f2622', .01, .05).box(5.8, 6.2, 1.9, 2.4, '#2f2622', .01, .05); Wall(2572, 1).panel(3.4, 6.6, .1, 2.9, '#75483a', 'planks')

    # ---- 11021: a timbered office: painted grey brick, dark roofs, a gabled porch on heavy posts, glass up in the west gable
    PG, TM = '#74736f', '#4a3f37'; LOOK[11021] = dict(c=PG, mt='brick', s='panel', tr='#4d463f', rc='#4a5254', en=None, bk=None); PN = '#46545c'; LOOK[111021] = dict(c='#4a3f37', tr='#3f362f', rc='#4a5254')
    w = Wall(11021, 4, -.3, 0, 1.4).box(4.4, 6.9, 2.1, 4.75, PG, 0, .7, 'brick').box(4.6, 6.3, 3.75, 4.65, '#e2e0d8', .7, .74).box(4.7, 6.2, 3.83, 4.57, '#46545c', .74, .76)
    wins(Wall(11021, 6).panel(3.6, 9.3, .1, 2.7, PN), .2, 2.6, ((3.7, 5), (5.1, 6.4), (7.7, 9.1)), frame=TM, glass=PN).door(6.5, 7.6, .1, 2.4, '#3a3530', 1)
    w = Wall(11021, 8).win(5.2, 8.6, .8, 2.65, 4, 1, '#dcdad2', '#8fa3ad'); [w.box(1.1, 4.3, y, y + .2, '#6a5a4a', .02, .12) for y in (.75, 1.2, 1.65, 2.1)]; w.box(1.5, 3.9, .55, 1.35, '#dfe3e6', .12, .18).box(1.5, 3.9, 1.45, 2.3, '#dfe3e6', .12, .18)
    SIGNS[11021, 8] = ['Breakwater Insurance', 'Timberline Imaging & Lab']; w.sign(1.6, 3.8, 1.65, 2.15, .2).sign(1.6, 3.8, .72, 1.2, .2); wins(Wall(11021, 7), .3, 2.6, ((3, 4.4), (4.5, 5.9)), frame=TM, glass=PN)
    wins(Wall(11021, 9), .5, 2.6, ((.4, 1.6), (1.7, 2.9), (3, 4.2), (4.3, 5.5), (6.4, 7.2), (7.3, 8.1), (8.2, 9), (9.1, 9.9)), frame='#cfccc4', glass='#8fa3ad')

    # ---- 11039: two storeys of tan brick flats under a dark, wide roof edge
    LOOK[11039] = dict(c='#86715c', mt='brick', s='panel', tr='#3f342c', rc='#4b4540', en=None, bk=None, mo=None)
    for e, L in ((0, 41.5), (2, 33), (8, 31.5), (14, 14.5), (20, 32.2)):
        w = Wall(11039, e); n = round(L / 5.3); X = [((k + .5) * L / n - .85, (k + .5) * L / n + .85, 2) for k in range(n)]; wins(wins(w, 3.75, 4.95, X, glass=GL), .95, 2.15, X, glass=GL); [w.box(a - .1, b + .1, y, y + .12, '#6d4f3c', .02, .1) for a, b, _ in X for y in (.82, 3.62)]
    Wall(11039, 5).door(4.2, 5.2, .1, 2, '#3a3d40').box(4.5, 4.9, 3.05, 3.25, '#e8e6dc', .02, .15).box(5.4, 5.6, 1.9, 2.15, '#3a3d40', .02, .2)
