"""The corner of Front and Laurel as it stood until the autumn of 2019: a three-storey hotel with a restaurant on the corner, an old garage with a tiled front next to it, a gift shop and an art
gallery on Railroad Avenue and a small truck rental office. All five were torn down for a new hotel that was never built; the lot is gravel today. The game shows the corner before that.
Where and how high: the 2017 lidar, flown while they stood. What they looked like: street photos of March 2015 (Mapillary, CC BY-SA) and, to look at only, the county's 2015 aerial and the
state's 2016 shoreline photo. The hotel's two street walls: newspaper photos of 2019, to look at only. The shop fronts and the garage's front: street views of 2014, 2015 and 2018 on Google Maps, to look at only. Not seen in any photo and guessed: the gift shop's wall on Laurel Street. The names are made up.

`python tools/pa/old_corner.py` clears the lot and lists the five outlines; then tools/pa/make_buildings.py puts them on the map and tools/pa/photo_walls.py gives them their parts and walls
(the numbers below, in the form churches.py explains). Safe to repeat."""
import glob, json, math

O = (-127.4, -182.1, .8497, .5273)      # the frame: the corner of the two sidewalks; u east along Front Street, v towards Front Street (the lot is at v < 0)
HOTEL, GARAGE, GIFTS, GALLERY, HUT, HALL, REAR, DESK, DOUGH = 2019101, 2019102, 2019103, 2019104, 2019105, 2019112, 2019122, 2019115, 2019132
BOXES = {HOTEL: (0, 15.6, -33.2, 0), GARAGE: (15.6, 38.5, -43.3, 0), GIFTS: (-.3, 15.8, -88.4, -55.5), GALLERY: (27.5, 38.8, -88.8, -62.5), HUT: (39, 47.2, -59, -46.5)}
FRAMES = {i: O for i in BOXES}
RED, BAND, CREAM, HAZE, CAP, PINE, LEDGE, TRIM = '#b5643c', '#96918a', '#c4b8a0', '#b3babd', '#6a6b68', '#2c3a33', '#3c6763', '#1f3a38'      # hotel: orange paint, concrete bands, cream side, pale blue back, cap, green canopy, stone blocks painted dark green, the frames between them
OXBLOOD, TILE, BUFF, ZINC, SOOT = '#54292a', '#a33d33', '#9a4238', '#9b9d9c', '#4c382c'      # garage: dark red walls, clay tiles, their caps, grey metal roof, the brown beam over its doorways
ROSE, WINE, IVORY = '#d6a692', '#7d302e', '#e6e7e0'      # its front: pink piers and band, dark red panels under the tiles; the white frames of the shop windows
BARK, SIDING, AWNING = '#5b4a40', '#d8d7cf', '#b3332b'      # gift shop: dark brown boards, white boards to the yard, red awnings
PEACH, UMBER, TEAL, LATH = '#d6a084', '#5b4636', '#3f8d88', '#b08d57'      # gallery: peach side, brown board over the windows, turquoise shop front, wooden lattice
# heights are above each outline's lowest ground (hotel 5.31 m above the sea, garage 4.97, gift shop 4.42, gallery 3.4, office 4.88); the roofs are the lidar's
PARTS = {
    HOTEL: [(HOTEL, 0, 15.6, -33.2, 0, 10.9, None, '', RED, '#3b3d40', 'stucco', CAP)],
    GARAGE: [(GARAGE, 21.4, 38.5, -6.2, 0, 7.4, None, '', OXBLOOD, '#77787a', 'brick', BUFF), (DOUGH, 15.6, 21.4, -6.2, 0, 7.4, None, '', OXBLOOD, '#77787a', 'brick', BUFF), (HALL, 15.6, 38.5, -37.5, -6.2, 6.6, 9.5, 'v', OXBLOOD, ZINC, 'brick', '#7d7f80'), (REAR, 15.6, 38.5, -43.3, -37.5, 6.05, None, '', OXBLOOD, '#8d8e8c', 'siding', '#5a2a27')],
    GIFTS: [(GIFTS, -.3, 15.8, -88.4, -55.5, 5.5, None, '', BARK, '#6f7275', 'siding', '#3a2f29')],
    GALLERY: [(GALLERY, 27.5, 38.8, -88.8, -62.5, 4.5, None, '', UMBER, '#4a4b4c', 'stucco', '#3f3128')],
    HUT: [(HUT, 39, 47.2, -59, -46.5, 4.1, None, '', '#7d2f2b', '#6c6d6e', 'siding', '#e4e3dd'), (DESK, 39.4, 47.2, -55.6, -48.6, 4.9, None, '', '#7d2f2b', '#6c6d6e', 'siding', '#e4e3dd')],
}
NEW = {HOTEL: ('hotel', 10.9, RED, '#3b3d40'), GARAGE: ('industrial', 7.4, OXBLOOD, ZINC), GIFTS: ('store', 5.5, BARK, '#6f7275'), GALLERY: ('store', 4.5, UMBER, '#4a4b4c'), HUT: ('store', 4.1, '#7d2f2b', '#6c6d6e')}
# made-up names: building, where the sign starts out (u, v), which way it faces (u, v)
SHOPS = {'Midtown Hotel': (HOTEL, 15.6, -4, 1, 0), 'Corner Table Restaurant': (HOTEL, 6, 0, 0, 1), 'Corner Table Breakfast & Cocktails': (HOTEL, 0, -3.3, -1, 0), 'The Midtown Hotel': (HOTEL, 0, -2.7, -1, 0), 'Wants & Needs Gifts': (GIFTS, 8, -88.4, 0, -1), 'Tideline Art Gallery': (GALLERY, 33, -88.8, 0, -1), 'Shoestring Truck Rental': (GARAGE, 38.5, -15, 1, 0), 'Crack o’ Dawn Doughnuts': (DOUGH, 18.4, 0, 0, 1)}
SIGNS = {'Midtown Hotel': (HOTEL, 'E'), 'Corner Table Restaurant': (HOTEL, 'S'), 'Corner Table Breakfast & Cocktails': (HOTEL, 'W'), 'The Midtown Hotel': (HOTEL, 'W', 1), 'Wants & Needs Gifts': (GIFTS, 'N'), 'Tideline Art Gallery': (GALLERY, 'N'), 'Shoestring Truck Rental': (HALL, 'E'), 'Crack o’ Dawn Doughnuts': (DOUGH, 'S')}
LOT = ((-1.2, .3), (52.3, .3), (52.3, -91), (-1.2, -91))      # everything inside goes: the trees and cars the map had put on the empty lot
PAVED = [(HOTEL, ((-1.6, -53), (0, -55.5), (15.6, -55.5), (15.6, -33.2), (0, -33.2), (0, -37.6), (-1.6, -37.6))), (HOTEL, ((38.5, -89.4), (52.2, -89.4), (52.2, -.2), (38.5, -.2)))]      # the hotel's car park and the rental yard were asphalt; the low yard between was gravel
CARS = [(4.2, -52.4, 1), (7, -52.4, 1), (12.6, -52.4, 1), (3.6, -36.4, 1), (9.2, -36.4, 1), (41.2, -12, 0), (41.2, -17.6, 0), (41.2, -23.2, 0), (41.2, -34.4, 0), (49.6, -70, 0), (49.6, -75.6, 0), (41.6, -80, 0), (22, -52, 0), (30.5, -47.4, 0)]      # u, v, nose along u (0) or along v (1)


def world(u, v): x, z, a, b = O; return round(x + u * a - v * b, 2), round(z + u * b + v * a, 2)


def walls(Wall, W, long, up, plain, slab, dot):
    # ---- the hotel, after newspaper photos of March, June and October 2019 (to look at only): orange panels in a frame of grey concrete, narrow windows in threes on top, below them wide ones round the corner and
    # long low ones down Laurel Street. The wall on Laurel Street starts .31 m lower than the front, so the same line has two heights. Under the canopy both sides are green stone.
    def frame(w, L, cols, q, top):
        w.panel(0, L, 0, 12, RED, 'stucco').box(0, L, top + .36, top + .62, CAP, -.3, .16)
        for lo, hi in ((6.07, 6.9), (9.26, 9.96)): w.box(0, L, lo + q, hi + q, BAND, 0, .1, 'concrete')
        for a, b, foot in cols: w.box(a, b, foot, top + .36, BAND, 0, .13, 'concrete')
    t = up(HOTEL, 'S', 10.9); w = W(HOTEL, 'S'); L = 15.6; q = -.31; frame(w, L, [(a, b, 3.64) for a, b in ((0, .8), (5.9, 6.7), (8.5, 9.1), (14.9, L))], q, t)
    for m in (1.6, 3.2, 4.85, 7.7, 10.65, 12.4, 14.2): w.win(m - .375, m + .375, 7.57 + q, 9.28 + q, 1, 2, '#d5d7d2', '#3d464b', .07)
    for a, b, n in ((1, 5.1, 5), (6.95, 8.05, 1), (9.3, 12.9, 4)): w.win(a, b, 4.85 + q, 6.1 + q, n, 1, '#d9dcd8', '#6d7b80', .06)
    w.box(0, L, 0, 3.64, LEDGE, 0, .06, 'stone').box(-1.9, L, 3.64, 3.86, PINE, 0, 1.9).box(-1.8, L - .1, 3.61, 3.64, '#c4c5ba', .15, 1.8)      # the shop front of green stone and its canopy with pale sheets, which goes round the corner
    for a, b, n in ((.94, 2.89, 1), (4.9, 6.17, 1), (7.15, 8.55, 1), (9.5, 12.9, 2)): w.win(a, b, .6, 2.55, n, 1, TRIM if n == 1 and a > 7 else IVORY, '#39444a', .08)
    w.door(3.3, 4.18, 0, 2.2, IVORY, 1).win(4.25, 4.67, .1, 2.2, 1, 1, IVORY, '#39444a', .06).box(13.42, 14.76, 0, 2.6, '#2a2420', .06, .08, 'stucco').door(13.55, 14.4, 0, 2.2, '#3a2e28', 1).win(14.45, 14.72, .1, 2.2, 1, 1, '#3a2e28', '#39444a', .09).sign(.05, 13.2, 2.62, 3.4, .2)
    w.win(13.83, 14.26, 5.06 + q + .31, 5.7 + q + .31, 1, 1, '#e9ebe7', '#6d7b80', .06)      # the small one over the stairs
    for x in (12.93, 14.85): w.box(x, x + .42, 0, .42, '#3b3f40', .3, .72).hedge(x - .04, x + .46, .42, .95, '#5a6b38', .26, .76)      # two round shrubs in pots by the hotel door
    for a, c in ((.15, '#1f2224'), (.68, '#2c62a0')): w.box(a, a + .46, .25, 1.15, c, .9, 1.32).box(a + .1, a + .36, 0, .25, c, 1, 1.2)      # newspaper boxes
    dot(w, 14.75, 3.05, .42, '#e3d9bd', .3, .38); dot(w, 14.75, 3.05, .2, '#a33a2c', .38, .41, 7); w.box(14.2, 14.3, 3.4, 3.48, '#3a3d3f', .1, .8)      # the lounge's round sign on its bracket
    t = up(HOTEL, 'W', 10.9); w = W(HOTEL, 'W'); L = 33.2; d = 5.383; frame(w, L, [(k * d, k * d + .9, 0 if k < 5 else 3.95) for k in range(7)], 0, t)
    for k in range(6):
        for m in (1.85, 3.22, 4.6): w.win(k * d + m - .4, k * d + m + .4, 7.57, 9.28, 1, 2, '#d5d7d2', '#3d464b', .07)
    for a, b, n in ((1.2, 5.3, 6), (d + 1, 2 * d - .05, 7), (2 * d + 1, 3 * d - .05, 7), (3 * d + 1.1, 3 * d + 3.65, 3), (3 * d + 4.2, 4 * d - .1, 2), (4 * d + .97, 4 * d + 2.2, 2), (4 * d + 2.9, 5 * d - .05, 3)): w.win(a, b, 5.35, 6.05, n, 1, '#d9dcd8', '#6d7b80', .06)
    w.win(5 * d + 1.05, 6 * d - .15, 4.85, 6.05, 6, 1, '#d9dcd8', '#6d7b80', .06)
    for k in range(1, 5):
        w.box(k * d, (k + 1) * d, 1.71, 2.56, BAND, 0, .1, 'concrete')
        if k > 1: w.box(k * d, (k + 1) * d, 0, .87, BAND, 0, .1, 'concrete')
    for k in (1, 3): w.win(k * d + 1, k * d + d - .05, 2.9, 3.62, 5, 1, '#d9dcd8', '#48525a', .06)      # high windows of the back rooms
    # the restaurant's end: two windows over planters of the same stone with a white glass door between them, its sign above, the hotel's board on top
    w.box(5 * d, L, 0, 3.95, LEDGE, 0, .06, 'stone').box(L - 7.8, L + 1.9, 3.95, 4.17, PINE, 0, 1.9).box(L - 7.7, L + 1.8, 3.92, 3.95, '#c4c5ba', .15, 1.8)
    w.win(L - 5.1, L - 3.6, .75, 2.75, 1, 1, TRIM, '#39444a', .08).win(L - 2.4, L - .9, .75, 2.75, 1, 1, TRIM, '#39444a', .08).box(L - 3.6, L - 2.4, 2.45, 2.85, TRIM, .06, .08).door(L - 3.45, L - 2.55, 0, 2.3, '#e4e5e1', 1).sign(L - 6.1, L - .5, 2.95, 3.75, .3).sign(L - 5.3, L - .1, 9.3, 9.95, .16)
    for a, b in ((5.2, 3.6), (2.4, .8)): w.box(L - a, L - b, 0, .72, LEDGE, .15, .6, 'stone').hedge(L - a + .2, L - b - .3, .72, 1.05, '#5d6b3c', .25, .55)
    w = W(HOTEL, 'E'); t = up(HOTEL, 'E', 10.9); w.panel(0, 33.2, 0, 12, CREAM).box(0, 33.2, t - .12, t + .04, CAP, -.3, .1).box(1.3, 7.3, t - 1.75, t - .5, '#414b40', .03, .06).sign(1.5, 7.1, t - 1.65, t - .6, .07)      # the painted HOTEL over the garage roof
    # the back, after street views of 2015 and 2018: four narrow windows and a wide one over the iron stair, two below, a barred one, the kitchen's vent shelf, meters and cooler. The way in at its corner is the restaurant's (stores/plans.ts, backramp.ts)
    w = W(HOTEL, 'N'); t = up(HOTEL, 'N', 10.9); IRON, TAN = '#8d8878', '#a8a294'; w.panel(0, 15.6, 0, 12, TAN).box(0, 15.6, t - .12, t + .04, CAP, -.3, .1).box(10.3, 14.9, t - 1.5, t - .85, '#2c5a48', .03, .07)
    for m in (1.2, 2.6, 3.95, 5.3): w.win(m - .375, m + .375, t - 3.4, t - 2, 1, 2, '#dcdfdd', '#48525a', .06)
    w.win(5.97, 6.93, t - 3.4, t - 2, 2, 1, '#dcdfdd', '#48525a', .06)
    for m in (1.4, 2.9): w.win(m - .375, m + .375, t - 6.6, t - 5.2, 1, 2, '#dcdfdd', '#48525a', .06)
    w.win(7.45, 8.35, t - 6.4, t - 5, 6, 1, IRON, '#4a4d4b', .08)
    w.box(4.5, 8.4, t - 4.15, t - 4, IRON, 0, 1.1).rail(4.5, 8.4, t - 4, t - 3, IRON, 1.1).bar(1, 4.5, .1, t - 4.1, IRON, .2, .75).bar(1, 4.5, 1, t - 3.1, IRON, .05, 1.08).bar(8.15, 8.15 + .05, t - 4, t + .4, IRON, .05, .3).bar(7.75, 7.8, t - 4, t + .4, IRON, .05, .3)
    for a in (4.7, 8.1): w.bar(a, a + .06, t - 5, t - 4.15, IRON, .08, .4)
    w.box(11.7, 13.3, 2.95, 3.1, '#8a8474', 0, .75).box(12, 13, 3.1, 4.2, '#b9bab4', .05, .65)      # the kitchen's fan on its shelf
    for a in (11.85, 13.05): w.box(a, a + .1, 2.3, 2.95, '#8a8474', 0, .5)
    for a in (8.9, 9.45, 10): w.box(a, a + .28, 1.5, 1.9, '#86897f', .03, .2).box(a + .11, a + .16, 1.9, 5.2 if a < 9 else 3.1, '#8f8b7d', .03, .08)
    w.box(9.4, 13.9, 3.06, 3.12, '#8f8b7d', .03, .08).box(10.1, 11.2, .05, 1.1, '#9a9c94', .35, 1.25).box(10.2, 11.1, 1.1, 1.14, '#4b4e4c', .45, 1.15)      # its big cooler on the ground
    w.box(8.2, 9.5, .38, .44, '#26282a', .25, .7).box(8.2, 9.5, .44, .85, '#26282a', .22, .27)      # an iron bench
    for a in (8.25, 9.35): w.box(a, a + .06, 0, .38, '#26282a', .28, .66)
    # ---- the garage: a front with clay-tile eaves between piers and a stepped gable in the middle, three wide doorways, dark red side walls
    def roofline(w, tiles, piers):      # tiled eaves, stepped back as they rise, over a dark red panel, between pink piers with peaked caps
        for a, b in tiles:
            w.box(a, b, 4.85, 5.7, WINE, .02, .06, 'stucco')
            for k, (lo, hi, o) in enumerate(((5.7, 6.05, .62), (6.05, 6.4, .47), (6.4, 6.75, .32), (6.75, 7.1, .17))): w.box(a - .05, b + .05, lo, hi, TILE if k % 2 else '#b04a3f', 0, o, 'stucco')
        for a, b in piers: w.box(a, b, 0, 7.15, ROSE, 0, .22, 'stucco').box(a - .06, b + .06, 7.15, 7.3, BUFF, 0, .3, 'stucco').box((a * 3 + b) / 4, (a + b * 3) / 4, 7.3, 7.45, BUFF, 0, .28, 'stucco')
    w = W(DOUGH, 'S'); L = 5.8; w.panel(0, L, 0, 12, ROSE, 'stucco'); roofline(w, [(.85, 4.95)], [(0, .85), (4.95, L)])      # the doughnut shop: a wide arch of small panes over its door and windows, red curtains, a brown foot
    w.box(.85, 4.95, 0, 4.15, SOOT, .02, .05, 'stucco').arch(.98, 4.86, 3.3, 4.1, '#cfd2b8', '#2e3a33', .7, .1).box(.95, 4.9, 3.2, 3.32, '#e4e4d6', .05, .14)
    for k in range(1, 9): x = .98 + 3.88 * k / 9; w.box(x - .025, x + .025, 3.3, 3.42 + .66 * (1 - (2 * k / 9 - 1) ** 2) ** .5, '#cfd2b8', .1, .13)
    w.box(.95, 2.7, .95, 3.2, '#d9d6c4', .05, .09).box(1.02, 2.64, 1.02, 3.13, '#23282a', .09, .1).box(1.02, 2.64, 2.75, 3.13, '#efede4', .1, .13).box(1.02, 1.4, 1.02, 2.75, '#8f2f33', .1, .12).box(2.3, 2.64, 1.02, 2.75, '#8f2f33', .1, .12).box(1.82, 1.86, 1.02, 3.13, '#d9d6c4', .1, .14)
    w.box(4.47, 4.9, .95, 3.2, '#d9d6c4', .05, .09).box(4.52, 4.85, 1.02, 3.13, '#8f2f33', .09, .11).box(4.52, 4.85, 2.75, 3.13, '#efede4', .11, .13).box(2.7, 4.47, 2.3, 3.2, '#d9d6c4', .05, .08).box(2.8, 4.37, 2.42, 3.1, '#2e3a33', .08, .1)
    for a, b in ((.85, 2.7), (4.47, 4.95)): w.box(a, b, 0, .5, '#4b2c26', 0, .14, 'stucco').box(a, b, .5, .95, '#5e3a30', 0, .1, 'stucco')
    w.door(3.1, 4, 0, 2.2, '#8f2f33', 1).sign(1.05, 4.7, 4.22, 4.8, .1)
    dot(w, 5.4, 3.35, .5, '#a5262a', .62, .72); dot(w, 5.4, 3.35, .44, '#efe3b8', .72, .75); dot(w, 5.4, 3.35, .24, '#c3282c', .75, .78, 7); w.box(5.36, 5.44, 3.87, 3.95, '#3a3d3f', .2, .8)      # its round sign on a bracket
    w = W(GARAGE, 'S'); L = 17.1; w.panel(0, L, 0, 12, ROSE, 'stucco'); roofline(w, [(.1, 5), (11.3, 16)], [(-.05, .5), (16, L)])
    for a in (5, 10.5): w.box(a, a + .85, 4.85, 7.15, ROSE, 0, .22, 'stucco').box(a - .06, a + .91, 7.15, 7.3, BUFF, 0, .3, 'stucco')
    w.box(5.85, 10.5, 4.85, 6.2, WINE, .02, .06, 'stucco').box(0, L, 4.78, 4.85, '#b9b5ae', .05, .12)      # a low gable in the middle and a pipe along the band
    for a, b, hi in ((5.85, 10.5, 6.75), (6.5, 9.85, 7.05), (7.2, 9.15, 7.35)): w.box(a, b, hi - .6, hi, ROSE, -.3, .12, 'stucco').box(a - .06, b + .06, hi, hi + .12, BUFF, -.3, .2, 'stucco')
    w = W(GARAGE, 'E'); w.panel(0, 6.2, 0, 12, OXBLOOD, 'brick').door(3.4, 4.4, 0, 2.15, '#2b2422').box(.4, .9, 4.5, 4.8, '#5a5e60', .05, .3)
    w = W(HALL, 'E'); t = up(HALL, 'E', 6.6); w.panel(0, 31.3, 0, 12, OXBLOOD, 'brick').box(0, 31.3, t - .2, t + .04, '#7d7f80', -.3, .2).box(7.6, 13.4, 2.1, 4.75, '#e9e8e2', .04, .1).box(7.6, 13.4, 4.1, 4.75, '#b5302a', .1, .13).box(7.6, 13.4, 2.1, 2.75, '#2f4f93', .1, .13).sign(7.9, 13.1, 2.85, 4, .14)
    w.door(22.5, 25.9, 0, 3.3, '#55504c').box(22.3, 26.1, 3.3, 3.5, '#3c2a26', 0, .1)
    plain(HALL, 'W', '#7d7a70', 'concrete'); plain(HALL, 'N', OXBLOOD, 'brick'); plain(DOUGH, 'WN', OXBLOOD, 'brick'); plain(GARAGE, 'W', OXBLOOD, 'brick'); plain(REAR, 'E', OXBLOOD, 'siding')
    w = W(REAR, 'W'); w.panel(0, 5.8, 0, 12, '#7d7a70', 'concrete').box(.3, 2.2, .05, 1.35, '#2f7f78', .25, 1.5).box(.3, 2.2, 1.35, 1.45, '#256a64', .2, 1.55).box(2.7, 4.3, 1.75, 2.55, '#e9e8e2', .02, .05).box(2.7, 4.3, 2.55, 2.85, '#a5262a', .02, .05)      # the bare concrete side toward the hotel's car park: a bin, a sign, gas bottles
    for a in (2.75, 3.4, 4.05): w.box(a, a + .5, .05, 1.05, '#e6e8e6', .3, .8).box(a + .13, a + .37, 1.05, 1.2, '#d3d6d4', .43, .67)
    w = W(REAR, 'N'); t = up(REAR, 'N', 6.05); w.panel(0, 22.9, 0, 12, OXBLOOD, 'siding').box(0, 22.9, t - .16, t + .04, '#5a2a27', -.3, .14).box(0, 22.9, 3.25, 3.4, '#5a2a27', 0, .06)      # the back: two storeys over the low yard, an outside stair
    for a, b in ((1.4, 3.8), (11.8, 14.2), (17.2, 20)): w.win(a, b, 4.5, 5.7, 2, 2, '#d8d6cf', '#48525a', .06)
    for a, b in ((11.6, 14.4), (17, 20.2)): w.win(a, b, .9, 2.3, 3, 2, '#d8d6cf', '#48525a', .06)
    w.door(6, 7, 3.4, 5.5, '#dcdad3').box(.8, 8.6, 3.25, 3.4, '#8a7a66', 0, 1.2).rail(.8, 8.6, 3.4, 4.4, '#8a7a66', 1.2).bar(8.6, 13.4, 3.3, .1, '#8a7a66', .18, .7)
    w.box(7.2, 15.6, t + .5, t + 2.1, '#d9c56a', -5.75, -5.69, 'stucco')      # the painted banner on the gable above the back roof
    # ---- the gift shop: dark boards, two tall piers either side of a hipped red awning at the east end of the Railroad Avenue front, two flat awnings beside it; white boards to the yard
    w = W(GIFTS, 'N'); L = 16.1; t = up(GIFTS, 'N', 5.5); w.panel(0, L, 0, 12, BARK, 'siding').box(0, L, t - .14, t + .04, '#3a2f29', -.3, .12)
    for a in (.25, 5.75): w.box(a, a + .95, 0, t + .9, '#3d312a', 0, .3, 'siding').box(a - .06, a + 1.01, t + .9, t + 1.02, '#2e2622', 0, .36)
    for k, (lo, hi, o) in enumerate(((2.6, 2.95, 1.9), (2.95, 3.3, 1.5), (3.3, 3.65, 1.05), (3.65, 4, .6), (4, 4.3, .2))): w.box(1.2 + k * .22, 5.75 - k * .22, lo, hi, AWNING, 0, o)
    w.box(1.2, 5.75, 0, 2.6, '#1f2325', .02, .05, 'stucco').door(2.9, 4, 0, 2.2, '#2b2f31', 1).win(1.4, 2.7, .7, 2.3, 1, 1, '#2f3437', '#3d484d', .07).win(4.2, 5.55, .7, 2.3, 1, 1, '#2f3437', '#3d484d', .07)
    for a, b in ((7.3, 10.4), (12, 15.4)): w.win(a + .1, b - .1, .7, 2.5, 2, 1, '#2f3437', '#3d484d', .07).box(a, b, 2.6, 2.85, AWNING, 0, 1).box(a, b, 2.85, 3.2, '#a02c26', 0, .55)
    w.box(10.75, 11.6, 1.9, 4.3, '#e6e2d8', .03, .07).box(10.85, 11.5, 2.5, 3.7, '#6d4f8a', .07, .09).sign(7.4, 15.3, t - 1.25, t - .45, .08)
    w = W(GIFTS, 'E'); t = up(GIFTS, 'E', 5.5); w.panel(0, 32.9, 0, 12, SIDING, 'siding').box(0, 32.9, 0, 1.3, '#8f8f89', 0, .06, 'concrete').box(0, 32.9, t - .14, t + .04, '#77787a', -.3, .12)
    for x in (24.6, 27.4): w.win(x, x + 1.3, t - 3, t - 1.9, 2, 2, '#f0efe9', '#5a6468', .05)
    w = W(GIFTS, 'W'); t = up(GIFTS, 'W', 5.5); w.panel(0, 32.9, 0, 12, BARK, 'siding').box(0, 32.9, t - .14, t + .04, '#3a2f29', -.3, .12)      # no photo shows this side: shop windows like the front's, then a plain wall
    for a, b in ((1, 4.4), (5.6, 9), (10.4, 13.8)): w.win(a + .1, b - .1, .7, 2.5, 2, 1, '#2f3437', '#3d484d', .07).box(a, b, 2.6, 2.85, AWNING, 0, 1).box(a, b, 2.85, 3.2, '#a02c26', 0, .55)
    w.door(15.2, 16.2, 0, 2.15, '#2b2f31'); w = W(GIFTS, 'S'); t = up(GIFTS, 'S', 5.5); q = t - 5.5; w.panel(0, 16.1, 0, 12, '#c9b08c', 'stucco').box(0, 16.1, t - .14, t + .04, '#54463c', -.3, .12)      # toward the hotel's lot: tan, with small dark red windows (street views of 2015)
    for a, b in ((5, 6.3), (7.7, 9.3), (10.7, 12), (13.3, 14.6)): w.box(a - .12, b + .12, q + 1.35, q + 2.75, '#7d2a2c', 0, .06).win(a, b, q + 1.47, q + 2.63, 2, 1, '#7d2a2c', '#48525a', .08)
    # ---- the gallery: a turquoise shop front under a wide brown board, a porch with a lattice fence beside it; peach stucco to the car park
    w = W(GALLERY, 'N'); L = 11.3; t = up(GALLERY, 'N', 4.5); T = t + 1.1; w.panel(0, L, 0, 12, UMBER, 'stucco').box(0, L, 2.75, T, UMBER, 0, .32, 'siding').box(0, L, T, T + .1, '#3f3128', -.2, .4).sign(.6, 5.6, 3.05, T - .35, .34)
    w.box(.2, 5.2, 0, 2.75, TEAL, .02, .08, 'stucco').win(.5, 3.2, .8, 2.45, 2, 1, '#2d6f6b', '#3a474b', .1).door(3.6, 4.7, 0, 2.2, '#2d6f6b', 1).box(.2, 5.2, 2.3, 2.75, '#c9b23f', .08, .11)
    w.box(5.5, L - .1, 0, 2.7, '#1f2022', .02, .05, 'stucco').box(5.5, L, 0, 1.05, LATH, 1.5, 1.56, 'siding').box(5.5, L, 2.5, 2.75, UMBER, 0, 1.6, 'siding')
    for a in (5.5, 8.3, L - .16): w.box(a, a + .16, 0, 2.5, '#4a392d', 1.42, 1.58)
    w = W(GALLERY, 'E'); t = up(GALLERY, 'E', 4.5); w.panel(0, 25.9, 0, 12, PEACH, 'stucco').box(0, 25.9, t + .9, t + 1.1, '#3f3128', -.3, .1).box(0, 25.9, t - .1, t + .9, PEACH, -.3, .02, 'stucco').box(24.6, 25.5, 0, 1.5, '#9aa39a', 0, .45)
    plain(GALLERY, 'WS', UMBER, 'stucco')
    # ---- the truck rental office: a small red box with white edges and its sign board on the roof
    w = W(HUT, 'S'); t = up(HUT, 'S', 4.1); w.panel(0, 8.2, 0, 12, '#7d2f2b', 'siding').box(0, 8.2, t - .16, t + .04, '#e4e3dd', -.3, .1).door(1.2, 2.2, 0, 2.1, '#e4e3dd', 1).win(3.2, 6.6, .9, 2.2, 3, 1, '#e4e3dd', '#48525a', .06)
    w = W(HUT, 'E'); w.panel(0, 12.5, 0, 12, '#7d2f2b', 'siding').win(4.4, 6.4, .9, 2.2, 2, 1, '#e4e3dd', '#48525a', .06); plain(HUT, 'WN', '#7d2f2b', 'siding'); plain(DESK, 'WSEN', '#7d2f2b', 'siding')
    w = W(DESK, 'N'); t = up(DESK, 'N', 4.9); w.panel(0, 7.8, 0, 12, '#7d2f2b', 'siding').box(.6, 7.2, t + .1, t + 1.3, '#ecebe6', -.5, -.38).box(.6, 7.2, t + .95, t + 1.3, '#d4622a', -.38, -.35)


def main():
    """Clears the lot, gives it its asphalt, cars and shops, and lists the five outlines for make_buildings.py."""
    from shapely.geometry import Point, Polygon
    from shared_lists import save
    J = 'tools/regions/pa-outlines.json'; D = json.load(open(J, encoding='utf8')); lot = Polygon([world(*q) for q in LOT]); n = 0; moved = []
    for i, (u0, u1, v0, v1) in BOXES.items(): s, e, c, rc = NEW[i]; D['new'][str(i)] = {'s': s, 'e': e, 'c': c, 'rc': rc, 'p': [v for q in ((u0, v0), (u0, v1), (u1, v1), (u1, v0)) for v in world(*q)]}
    open(J, 'w', encoding='utf8').write('{\n' + ',\n'.join(json.dumps(k) + ':' + ('{\n' + ',\n'.join(f'"{i}":' + json.dumps(v, separators=(',', ':')) for i, v in x.items()) + '}' if isinstance(x, dict) else json.dumps(x, separators=(',', ':'))) for k, x in D.items()) + '}\n')      # the same layout as read_buildings.py writes
    a, b = O[2:]; cars = [[*world(u, v), round((math.atan2(b, -a) if way else math.atan2(a, b)) + (.03 if k % 2 else -.02), 2)] for k, (u, v, way) in enumerate(CARS)]
    for f in sorted(glob.glob('public/data-pa/c/*.json')):
        cx, cz = (int(v) for v in f.replace('\\', '/').split('/')[-1][:-5].split('_'))
        if not lot.intersects(Polygon([(cx * 128, cz * 128), (cx * 128 + 128, cz * 128), (cx * 128 + 128, cz * 128 + 128), (cx * 128, cz * 128 + 128)])): continue
        c = json.load(open(f, encoding='utf8')); was = json.dumps(c); here = lambda x, z: math.floor(x / 128) == cx and math.floor(z / 128) == cz; t = c.get('t', [])
        c['t'] = [v for k in range(0, len(t), 5) if not lot.contains(Point(t[k], t[k + 1])) for v in t[k:k + 5]]; c['v'] = [q for q in c.get('v', []) if not lot.contains(Point(q[0], q[1]))] + [q for q in cars if here(*q[:2])]
        for q in c.get('p', []):      # a street sign the map had just inside the hotel's wall goes back out on the sidewalk
            u, v = (q[1] - O[0]) * a + (q[2] - O[1]) * b, -(q[1] - O[0]) * b + (q[2] - O[1]) * a
            if 0 <= u < 3 and -33.2 < v < 0: was_at = q[1:3]; q[1:3] = [round(w, 1) for w in world(-3.7, v)]; moved.append((was_at, q[1:3]))
        if json.dumps(c) != was: open(f, 'w', encoding='utf8').write(json.dumps(c, separators=(',', ':'), ensure_ascii=False)); n += 1
    if moved:      # its plates are listed by the post's place
        G = 'public/data-pa/signs.json'; sg = json.load(open(G, encoding='utf8'))
        for was_at, now in moved:
            for q in sg['at']:
                if q[:2] == was_at: q[:2] = now
        open(G, 'w', encoding='utf8').write(json.dumps(sg, separators=(',', ':'), ensure_ascii=False))
    P = 'public/data-pa/pois.json'; S = json.load(open(P, encoding='utf8')); have = {s['n'] for s in S}
    for name, (i, u, v, du, dv) in SHOPS.items():
        if name not in have: x, z = world(u, v); S.append({'n': name, 'k': 'trade', 'b': i, 'x': x, 'z': z, 'nx': round(du * a - dv * b, 3), 'nz': round(du * b + dv * a, 3), 'uw': 0})
    save(P, S); print(n, 'chunks cleared,', len(SHOPS), 'shops')


if __name__ == '__main__': main()
