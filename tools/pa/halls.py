"""More churches and halls made of parts, drawn from street photos: the numbers for churches.py, which explains the frame and the walls."""
FRAMES = {116: (-827, 432, .8508, .5255), 11044: (-87, 683, .85, .5268), 4009: (-673, -275, .8517, .524), 1685: (1477, 795, .8536, .5209), 3318: (-720, 559, .8519, .5237), 3745: (-769, 664, .85, .5268), 555: (46, 237, .8529, .5221),
          1343: (-413, 686, .8472, .5313), 1208: (120, 350, .852, .5236), 1372: (-1294, 208, .8497, .5273), 3366: (-968, 748, .8498, .5271), 3586: (-986, 721, .8496, .5274), 269: (-66, -50, .8533, .5214)}
PLASTER_N, PLASTER_S = '#c6c8bb', '#9da096'      # the shaded and the sunny side
PLASTER, ROCK, TOP = '#aeb0a2', '#a8a69c', '#5c5d58'      # 116: grey-green stucco, field stone, dark caps
BOARD, TRIM, SHINGLE = '#a2a095', '#dcdcd6', '#64676a'      # 11044: grey-brown boards, white trim
RIBBED, CLARET, IRON = '#d3d7d8', '#7c2f2d', '#46505a'      # 4009: white ribbed metal, dark red, blue-grey steel
LIME, MOSS = '#d6d6cf', '#5c6158'      # 1685: white boards, dark mossy roof
SMOKE_N, SMOKE_S = '#96968f', '#6c6e72'
SMOKE, NIGHT = '#8a8b8d', '#4d5054'      # 3318: grey boards, dark roof
CHALK, UMBER = '#cfd0ca', '#6b645a'      # 3745: white boards, brown-grey roof
CLINKER, JADE, COAL = '#6e4a3d', '#4b7d75', '#53565b'      # 555: red-brown brick, teal trim
SHELL, STAIN, TILE = '#c9bfb0', '#a39a88', '#4a413d'      # 1343: cream boards, stained stucco, dark brown tiles
SLATS, SOOT, WALLRED = '#57544e', '#3b3a37', '#57443b'      # 1208: brown-grey boards, black trim, brick
VANILLA, ROSE = '#d6d3c8', '#a04a4a'      # 1372: white, dusty red trim
BUTTER, OXBLOOD, KILN = '#bab59f', '#4a2a26', '#5e4238'      # 3366, 3586: cream boards, dark red trim, brick
PLUM, STONEDUST, BRONZE = '#50433f', '#a9a79f', '#6f6a45'      # 269: purple-brown brick, concrete, olive metal
PARTS = {
    116: [(116, -6, 8, -12.6, 12, 9.6, None, '', PLASTER, '#a9aaa5', 'stucco', TOP), (90116, -3, 6, 12, 14.7, 11.1, None, '', PLASTER, '#a9aaa5', 'stucco', TOP), (91116, -6, -3, 12, 14.7, 6.9, None, '', PLASTER, '#6b6d6b', 'stucco', TOP)],
    11044: [(11044, -12.8, -.8, -9, 10.8, 4.45, 5.75, 'v', BOARD, SHINGLE, 'siding', TRIM), (90044, -.8, 15.6, -6, 5.2, 2.6, None, '', BOARD, '#8d9090', 'siding', TRIM)],
    4009: [(4009, -8.4, 10.2, -11.2, 11.4, 4.15, 6.85, 'v', RIBBED, '#c9ccca', 'siding', '#c9ccca')],
    1685: [(1685, -8.2, 4, -8.6, 11.2, 4.5, 9, 'v', LIME, MOSS, 'siding', LIME), (90685, 4, 7, -8.6, -2.9, 4.5, 6.8, 'u', LIME, MOSS, 'siding', LIME)],
    3318: [(3318, -11.8, 6, -4.4, 7, 5.8, 9.4, 'u', SMOKE, NIGHT, 'siding', TRIM), (90318, 6, 29.6, -11.1, 10.2, 3.85, 8.4, 'u', SMOKE, NIGHT, 'siding', TRIM), (92318, 2, 6, 7, 10.2, 3.9, None, 'posts', '#d2d3cf', NIGHT, None, TRIM)],
    3745: [(3745, -10.4, -.8, -15, 12, 4.5, 7.45, 'v', CHALK, UMBER, 'siding', '#4b4a46'), (90745, -.8, 6.8, -.5, 8.5, 3.9, 6.1, 'u', CHALK, UMBER, 'siding', '#4b4a46'), (91745, 6.8, 14, -.4, 7.6, 3.7, 5.4, 'u', CHALK, UMBER, 'siding', '#4b4a46'), (92745, -.8, 3, -4.5, -.5, 3.4, 4.4, 'v', CHALK, UMBER, 'siding', '#4b4a46')],
    555: [(555, -3.6, 9.5, -5.9, 4.5, 3.95, 7, 'u', CLINKER, COAL, 'brick', JADE), (90555, 1.6, 5.7, .4, 4.5, 5.7, 6.7, 'v', CLINKER, COAL, 'siding', JADE), (91555, -2.4, 3.3, 4.5, 7.4, 3.7, 4.7, 'v', CLINKER, COAL, 'brick', JADE)],
    1343: [(1343, -3.2, 5, -17.4, 17.9, 3.85, None, '', SHELL, '#7b7a78', 'siding', TILE)],
    1208: [(1208, -15.6, -6.3, -13.4, 16.8, 2.95, None, '', SLATS, '#6d6c69', 'siding', SOOT), (90208, -6.3, .1, 3, 16.8, 2.75, None, '', SLATS, '#6d6c69', 'siding', SOOT), (91208, -6.3, 22.6, -5.6, 2.9, 3, None, '', SLATS, '#6d6c69', 'siding', SOOT)],
    1372: [(1372, -5.6, 3.7, 1.8, 15.1, 5, 6.25, 'v', VANILLA, '#77766f', 'siding', ROSE), (90372, -5.6, 3.1, -16.5, 1.8, 3, 4.4, 'v', VANILLA, '#85847d', 'siding', VANILLA)],
    3366: [(3366, -10.4, 4.1, -12.2, 7.3, 7.4, None, '', BUTTER, '#b9b8b2', 'stucco', OXBLOOD), (90366, 4.1, 5.7, .8, 5.3, 4.45, None, '', BUTTER, '#b9b8b2', 'stucco', OXBLOOD)],
    3586: [(3586, -22.6, -4, -14.1, 12.1, 8.7, 13.6, 'v', KILN, '#8f9698', 'brick', OXBLOOD), (90586, -4, 3.2, -16.1, 12.1, 5.75, None, '', BUTTER, '#9b9a94', 'siding', OXBLOOD), (91586, 3.2, 13, -8.3, 12.1, 5.75, None, '', BUTTER, '#9b9a94', 'siding', OXBLOOD), (92586, -8.5, 8.4, 12.1, 18.3, 5.75, None, '', BUTTER, '#9b9a94', 'siding', OXBLOOD)],
    269: [(269, -15.3, 15.7, -7.3, 8.1, 12.2, 15.8, 'u', PLUM, '#6f7476', 'brick', '#4a3d39')],
}
SIGNS = {'Ferry Dock Church': (11044, 'N'), 'Otter Lodge': (4009, 'N'), 'Sea Otter Church': (1685, 'S'), 'Barnacle Church': (3318, 'N'), 'Ridge Church': (91745, 'N'), 'Snowcap Church': (3745, 'W'), 'Alder Church': (1343, 'W', 0), 'Otter Kitchen': (1343, 'W', 1), 'Sandpiper Wellness': (1343, 'W', 2), 'Marmot Church': (90372, 'N'), 'Low Tide Church': (92586, 'S'), 'Rainshadow Church': (269, 'E'),
         'Pebble Pet Care': (1208, 'W', 0), 'Pebble Church': (1208, 'W', 1), 'Osprey Nails': (1208, 'W', 2), 'Breakwater Wellness': (1208, 'W', 3), 'Low Tide Martial Arts': (1208, 'S'), 'Sandpiper Automotive': (91208, 'N')}
SHRUBS = {(116, 2): [(5.2, 1.3, 1.5, 1), (9.7, 1.3, 1.6, 1), (13, 1.3, 1.7, 1), (17.8, 1.3, 1.8, 1), (22.5, 1.5, 2.4, 1.4)], (91116, 1): [(.6, 1.2, 1.5, 1)], (11044, 3): [(12.9, 1.6, .8, .9)],
          (1685, 2): [(2.4, 1.6, 1.5, 1.2), (12, 1.5, 1.6, 1.2), (.4, 1.6, 1.7, 1.2)], (1685, 1): [(9.4, 1.7, 1.7, 1.4), (11.6, 1.8, 1.8, 1.4), (2, 1.6, 1.4, 1.2)], (3318, 3): [(8.9, 1.5, .9, .9), (11.4, 1.7, 1.1, 1), (14.6, 1.4, .8, .8)], (3318, 1): [(1, 1.4, 1, .9), (3.4, 1.4, .9, .8), (5.4, 1.3, .9, .8)],
          (3745, 3): [(1.9, 1, 1.2, .9), (5.7, .9, .9, .8), (8.8, 1, 1.4, 1)], (3745, 0): [(2, 1.7, 2.6, 1.4), (5.5, 1.8, 2.4, 1.4), (9, 1.7, 2.7, 1.5), (13, 1.8, 2.2, 1.4), (17, 1.7, 2.5, 1.4)], (555, 3): [(10.8, 1.7, 1.9, 1.3)], (3366, 1): [(-.6, 1.8, 2.8, 1.5), (13.6, 1.8, 2.6, 1.5)], (92586, 1): [(2.6, 1.8, 2.4, 1.6), (10.3, 1.8, 2.6, 1.7), (13, 1.8, 2.7, 1.7), (15.6, 1.8, 2.3, 1.5)]}

# trees the photos do not show (0), or show bare (1), or somewhere else: place
TREES = [(-826.35, 401.73, 0), (51.9, 227.1, 0), (1476.5, 809.5, 1), (45.5, 224.5, (42.2, 224.1)), (114.5, 323.5, 0),
         (761.5, 832.5, 0), (765.5, 825.5, 0), (781.5, 799.5, 0), (815.5, 772.5, 0), (809.5, 773.5, 0), (830.5, 774.5, 0)]      # light poles, netting and the roof's lamps at Civic Field that the lidar took for trees
# street lamps at Civic Field that are its light towers: landmarks/civic.ts draws them
LAMPS = [(732.3, 879.22), (789.08, 783.31), (833.34, 773.02), (860.86, 789.82), (877.75, 868.98), (855.7, 904.57), (786.41, 915.83)]
# a fence that is of wire, not of boards: its first point
# garden walls the map guessed round the Masonic Temple: temple.ts builds the real ones
NO_WALLS = [(-439.17, 558.97), (-432.14, 562.78), (-426.74, 514.34), (-421.66, 517.37)]
WIRE = [(61.45, 232.14)]


def walls(Wall, W, long, up, plain, slab, dot):
    # ---- 116: field stone pillars from the ground to over the roof, tall brown glass between them, a gabled front with a stone doorway
    DARK, AMBER = '#3b3129', '#8a6a35'
    def pillar(w, a, b, hi, out=.32): w.box(a, b, 0, hi, ROCK, -.1, out, 'rubble').box(a - .05, b + .05, hi, hi + .14, TOP, -.15, out + .06)
    for side in 'WE':
        w = W(116, side); L = long(116, side); t = up(116, side, 9.6); w.panel(0, L, 0, 12, PLASTER).box(0, L, t - .1, t + .08, TOP, -.3, .06); step = (L - 1.1) / 5
        for k in range(6): pillar(w, k * step, k * step + 1.1, t + .4)
        for k in range(5): a = k * step + 1.1 + (step - 1.1) / 2; w.win(a - 1.3, a + 1.3, up(116, side, 3.3), up(116, side, 6.4), 4, 2, DARK, AMBER).win(a - 1, a + 1, .25, 1.1, 3, 1, DARK, '#3a3f40')
    w = W(116, 'N'); t = up(116, 'N', 9.6); w.panel(0, 14, 0, 12, PLASTER_N).box(0, 14, t - .1, t + .08, TOP, -.3, .06); pillar(w, 0, 1, t + .4); pillar(w, 13, 14, t + .4)
    w.door(11.15, 12.25, .45, 2.65, '#3d4a48').box(10.5, 13, 0, .22, '#a9a9a2', 0, 1.9, 'concrete').box(10.5, 13, .22, .44, '#a9a9a2', 0, 1.5, 'concrete').rail(10.55, 11.1, .44, 1.35, '#2f3230', 1.45).rail(12.3, 12.95, .44, 1.35, '#2f3230', 1.45)
    for k in range(9): w.box(10.95, 12.45, 2.7 + k * .26, 2.98 + k * .26, '#4c5150', 0, round(1.05 - k * .11, 2), 'shingle')      # the steep little roof over the side door
    w.win(4.9, 7.8, .85, 1.6, 3, 1, DARK, '#a07a34').box(6.1, 6.6, 6.75, 7.1, '#4b463c', 0, .3).box(6.14, 6.56, 6.79, 7.06, '#e8a040', .3, .33).box(1.2, 2, 2.95, 3.2, '#8b8d82', .03, .07).box(9.3, 10.1, 2.95, 3.2, '#8b8d82', .03, .07).box(10.2, 10.75, 2.6, 3.5, '#9fa096', 0, .2)
    w = W(116, 'S'); w.panel(0, 14, 0, 12, PLASTER_S); pillar(w, 12.9, 14, up(116, 'S', 10)); m, L = 5.2, 9
    for s in 'SN':
        w = W(90116, s); lo, hi = up(90116, s, 11), up(90116, s, 12.85); c = m if s == 'S' else L - m; w.panel(0, L, 0, 14, PLASTER_S if s == 'S' else PLASTER_N)
        for a, b, p, q in ((0, 1.7, lo, lo), (1.7, c, lo, hi) if s == 'S' else (1.7, c, lo, hi), (c, L - 1.2, hi, lo), (L - 1.2, L, lo, lo)): slab(w, a, b, lo - .4, p, q, PLASTER_S if s == 'S' else PLASTER_N, 'stucco', -.35, .05); w.q.append(['L', a, b, p + .02, q + .02, TOP, .16, -.1])
    w = W(90116, 'S'); lo = up(90116, 'S', 11); w.box(0, 2.2, 0, lo + .3, ROCK, -.4, .4, 'rubble').box(-.05, 2.25, lo + .3, lo + .44, TOP, -.45, .46).box(7.8, 9, 0, lo - .1, ROCK, -.4, .4, 'rubble').box(7.75, 9.05, lo - .1, lo + .04, TOP, -.45, .46)
    for a, b, p, q in ((3.2, 4.4, 4.4, 5), (4.4, 5.1, 5, 5.9), (5.1, 9, 5.9, 1.7)): slab(w, a, b, 0, p, q, ROCK, 'rubble', 0, .6); w.q.append(['L', a, b, p, q, '#c3c4bd', .12, .62])      # the doorway leans to one side, as in the photo
    w.box(4.35, 6.15, .02, 2.95, '#2e3231', .6, .66).win(4.4, 6.1, 2.2, 2.9, 1, 1, '#2e3231', '#56656a', .67).win(4.4, 5.22, .1, 2.15, 1, 1, '#2e3231', '#56656a', .67).win(5.28, 6.1, .1, 2.15, 1, 1, '#2e3231', '#56656a', .67).box(6.7, 7.45, .8, 2, '#5a6560', .6, .68).box(6.76, 7.39, .86, 1.85, '#c9d0cb', .68, .7)
    w.box(5.05, 5.33, 7.6, 10, '#8b8d87', .03, .14, 'rubble').box(4.5, 5.9, 9, 9.26, '#8b8d87', .03, .14, 'rubble').box(5.15, 5.22, up(90116, 'S', 12.7), up(90116, 'S', 15.6), '#b9bcba', -.3, -.23)
    for s in 'WE': plain(90116, s, PLASTER, 'stucco')
    w = W(91116, 'S'); w.panel(0, 3, 0, 9, PLASTER_S); p, q = up(91116, 'S', 6.9), up(91116, 'S', 8.9); slab(w, 0, 3, p - .3, p, q, PLASTER_S, 'stucco', -2.6, .05); w.q.append(['L', -.1, 3, p + .05, q + .05, '#5c605e', .25, .1]); plain(91116, 'W', PLASTER, 'stucco')

    # ---- 11044: a low wide gable in grey boards with a great dark cross before it, glass doors at the corner, a row of round-headed windows
    WINE, PANE = '#4a3734', '#59686a'; w = W(11044, 'W', 240, 418, .0205, -.0205); L = long(11044, 'W'); t = 418 - up(11044, 'W', 4.4) / .0205; end = 240 + L / .0205; w.panel(240, end, 440, 190, BOARD, 'siding').box(240, 246, 440, t, TRIM, 0, .08).box(240, end, t + 10, t - 2, TRIM, 0, .4)
    w.box(255, 323, 405, 259, TRIM, 0, .07).win(259, 320, 400, 372, frame=TRIM, glass=PANE, o=.09).win(259, 320, 369, 296, frame=TRIM, glass=PANE, o=.09).win(259, 320, 293, 263, frame=TRIM, glass=PANE, o=.09)
    def round_top(a, b, lo, mid, hi, nx):
        w.box(a - 4, b + 4, lo + 4, mid, TRIM, 0, .06).arch(a, b, mid, hi, TRIM, '#4f6f74', mid - hi, .07, 0).win(a, b, lo, mid + 3, nx, 5, TRIM, PANE, .08); m = (a + b) / 2; r = (b - a) / 2
        for k in ((-.62, .75), (0, 1), (.62, .75)) if nx > 3 else ((0, 1),): w.bar(min(m, m + r * k[0]) - .8, max(m, m + r * k[0]) + .8, *((mid - (mid - hi) * k[1], mid) if k[0] < 0 else (mid, mid - (mid - hi) * k[1])), TRIM, .05, .1)
    round_top(412, 450, 361, 266, 239, 3)
    for a in (504, 633, 762): round_top(a, a + 74, 361, 285, 243, 6)
    w.box(473, 479, 425, t, TRIM, 0, .12).box(890, 942, 408, 300, TRIM, 0, .06).box(895, 938, 407, 304, WINE, .06, .1)
    for a in (360, 487, 604, 736): w.box(a, a + 10, t + 24, t + 10, TRIM, 0, .3)
    p = t + 42; w.box(1024, end, 440, p, BOARD, 0, 1.15, 'siding').box(1018, 1028, 440, p, TRIM, 1.15, 1.22).box(end - 7, end, 440, p, TRIM, 1.1, 1.22).box(870, end + 8, p, p - 7, TRIM, 0, 1.5).box(870, end + 8, p - 7, p - 13, SHINGLE, 0, 1.4, 'shingle').box(870, end + 8, p - 13, p - 20, SHINGLE, 0, .8, 'shingle').box(921, 932, 440, p, TRIM, 1.05, 1.22)
    for k in range(3): w.box(905 - k * 4, 1022 + k * 8, 440, 408 + k * 9, '#a7a59b', 0, 1.2 + k * .3, 'concrete')
    w.bar(932, 958, 365, 385, '#2f2d2b', .05, 1.7).box(956, 959, 440, 385, '#2f2d2b', 1.68, 1.74)
    w = W(11044, 'N'); L = 12; e, h = up(11044, 'N', 4.45), up(11044, 'N', 5.75); w.panel(0, L, 0, 8, BOARD, 'siding').box(0, .14, 0, e, TRIM, 0, .08).box(L - .14, L, 0, e, TRIM, 0, .08).box(5.3, 7.35, .15, h - .55, WINE, 0, .07)
    for k in range(3):      # coloured glass beside the cross
        for j in range(5): w.box(5.4 + k * .63, 5.98 + k * .63, round(.3 + j * (h - 1) / 5, 2), round(.22 + (j + 1) * (h - 1) / 5, 2), ('#33405a', '#4a3a42', '#3c4a4c', '#54483c', '#2f3a48', '#5a4a4a')[(k * 2 + j * 5) % 6], .07, .1)
    w.box(7.05, 7.25, 0, 8.3, WINE, .45, .65).box(5.75, 8.55, 7.05, 7.27, WINE, .43, .67).box(5.7, 5.8, 6.98, 7.34, WINE, .43, .67).box(8.5, 8.6, 6.98, 7.34, WINE, .43, .67)
    w.box(7.55, 11.8, .5, 4, TRIM, .02, .1).win(7.7, 8.5, .62, 3.12, 1, 2, TRIM, PANE, .11).win(10.9, 11.65, .62, 3.12, 1, 2, TRIM, PANE, .11).win(7.7, 11.65, 3.2, 3.86, 4, 1, TRIM, PANE, .11).win(8.62, 9.65, .55, 3.05, 1, 2, '#c9ccca', PANE, .12).win(9.72, 10.78, .55, 3.05, 1, 2, '#c9ccca', PANE, .12).box(9.5, 9.72, 4.3, 4.75, '#26282a', 0, .25)
    for k in range(4): w.box(7 - k * .1, 11.9, 0, .5 - k * .12, '#8b9298', 0, 1.1 + k * .28, 'concrete')
    for a in (7.1, 11.85): w.bar(a - .04, a + .04, 1.35, 1.35, WINE, .1, 1.2).box(a - .05, a + .05, 0, 1.4, WINE, 1.8, 1.9).box(a - .05, a + .05, 1.3, 1.4, WINE, .1, 1.9)
    for a in (8, 11.2): w.box(a - .2, a + .2, .5, .95, '#4b4a48', .5, .9).box(a - .28, a + .28, .95, 1.3, '#4c5b35', .42, .98)
    w.box(13, 13.12, 0, 1.75, WINE, 1.6, 1.72).box(15.2, 15.32, 0, 1.75, WINE, 1.6, 1.72).box(13, 15.32, .55, 1.75, '#33302e', 1.62, 1.74).sign(13.15, 15.2, .62, 1.68, 1.76)
    w = W(11044, 'S'); w.panel(0, 12, 0, 8, '#74736b', 'siding').box(0, .14, 0, 4.2, TRIM, 0, .08).box(11.86, 12, 0, 4.2, TRIM, 0, .08).box(1.55, 1.8, 2, 4, TRIM, 0, .12).box(1.05, 2.3, 3.15, 3.4, TRIM, 0, .12); w = W(11044, 'E'); w.panel(0, 20, 0, 8, BOARD, 'siding')
    w = W(90044, 'N'); L = 16.4; t = up(90044, 'N', 3.3); w.panel(0, L, 0, 6, BOARD, 'siding').box(0, L, t - .12, t + .12, TRIM, -.2, .55).door(14.1, 15.2, .1, 2.35, '#4a3a36').box(14, 14.1, .1, 2.45, TRIM, 0, .06).box(15.2, 15.3, .1, 2.45, TRIM, 0, .06).win(10.3, 13.3, .65, 2.35, 3, 2, TRIM, PANE).box(15.75, 16.05, 1.2, 1.6, '#4a6672', 0, .1)
    for a in (.6, 4.7): w.win(a, a + 1.9, 1.15, 2.3, 2, 1, TRIM, PANE)
    for a in (.4, 3.4, 9.4, 12.8, 15.7): w.box(a, a + .16, t - .26, t - .12, '#fff3d0', .3, .46)
    for s in 'SE': w = W(90044, s); L = long(90044, s); t = up(90044, s, 3.3); w.panel(0, L, 0, 6, '#74736b' if s == 'S' else BOARD, 'siding').box(0, L, t - .12, t + .12, TRIM, -.2, .4).win(2, 3.6, 1.1, 2.2, 2, 1, TRIM, PANE).win(7, 8.6, 1.1, 2.2, 2, 1, TRIM, PANE)

    # ---- 4009: a white ribbed hall whose steel roof frames stand out past both ends, red panel and tall glass in the middle
    CLEAR = '#5f707c'
    def ribs(w, a, b, lo, hi, mid=None):      # hi(x) in metres
        n = int((b - a) / .42)
        for k in range(1, n): x = a + (b - a) * k / n; w.q.append(['B', round(x, 2), round(x + .05, 2), lo, round(hi(x), 2), '#b4bbbf', 'stucco', .03, .05])
    for s, mid in (('S', 9.6), ('N', 9.0)):
        w = W(4009, s); L = 18.6; e, h = up(4009, s, 4.1), up(4009, s, 6.8); r = lambda x: e + (h - e) * (1 - abs(x - 9.3) / 9.3); w.panel(0, L, 0, 9, RIBBED); ribs(w, 0, L, 0, lambda x: r(x) - .12); a, b = mid - 2.2, mid + 2.2; top = r(a) - .05
        w.box(a, b, 0, top, CLARET, .04, .08, 'siding'); slab(w, a, mid, top - .2, top, up(4009, s, 7), CLARET, 'siding', -.1, .08); slab(w, mid, b, top - .2, up(4009, s, 7), top, CLARET, 'siding', -.1, .08)
        lo = .95 if s == 'N' else 1.35; w.box(a + .12, b - .12, lo, top - .5, TRIM, .08, .11); tall = top - .5 - lo
        for k in range(3):
            x = a + .3 + k * (4.4 - .5) / 3
            for p, q, n in ((.06, .27, 2), (.31, .6, 3), (.64, .97, 4)):
                if s == 'S' and k == 1 and p < .3: continue
                w.win(x, x + 1.12, round(lo + tall * p, 2), round(lo + tall * q, 2), 1, n, TRIM, CLEAR, .12)
        for k in range(5):      # the frame in front of the gable: two slanting beams, a tie and the bars between, and the beams that carried the roof
            x = 9.3 * k / 4
            for y, z in ((x, 9.3 * (k + 1) / 4), (L - x, L - 9.3 * (k + 1) / 4)):
                w.q.append(['B', round(y - .06, 2), round(y + .06, 2), round(r(y) - .12, 2), round(r(y) + .02, 2), IRON, 'stucco', 0, 1.9])
                if k < 4:
                    p, q = min(y, z), max(y, z); m = (p + q) / 2; w.q.append(['L', round(p, 2), round(q, 2), round(r(p), 2), round(r(q), 2), IRON, .14, 1.75]); base = lambda v: e + .1 + (h - e) * .32 * (1 - abs(v - 9.3) / 9.3)
                    w.q += [['L', round(p, 2), round(q, 2), round(base(p), 2), round(base(q), 2), IRON, .12, 1.75], ['L', round(p, 2), round(m, 2), round(base(p), 2), round(r(m), 2), IRON, .08, 1.75], ['L', round(m, 2), round(q, 2), round(r(m), 2), round(base(q), 2), IRON, .08, 1.75]]
        for y in (-.1, L - .1): w.box(y, y + .2, 0, e + .1, IRON, 1.65, 1.85)
        # the raised strip along the top of the roof, darker than the rest
        p, q = up(4009, s, 7.05), up(4009, s, 7.6); c = mid
        for x0, x1, y0, y1 in ((c - 1.55, c, p, q), (c, c + 1.55, q, p)):
            if s == 'N': slab(w, x0, x1, p - .75, y0, y1, IRON, 'shingle', -21.6, -.9)
            slab(w, x0 + .1 * (x0 < c - 1), x1 - .1 * (x1 > c + 1), p - .75, y0 - .12, y1 - .12, CLARET, 'siding', -.9, -.86)
        if s == 'N': w.door(4.95, 5.7, .05, 2, '#3a3f42', 1).box(4.88, 4.95, 0, 2.08, CLARET, 0, .1).box(5.7, 5.77, 0, 2.08, CLARET, 0, .1).win(5, 5.6, 2.3, 4.6, 1, 2, TRIM, CLEAR).win(5.85, 6.5, 3.6, 5.2, 1, 2, TRIM, CLEAR).win(12.65, 12.95, 1.1, 4.7, 1, 3, '#5a656c', CLEAR).win(.9, 2.1, 1, 2.2, 1, 1, TRIM, CLEAR).win(16.2, 17.4, 1.1, 2.3, 2, 1, TRIM, CLEAR).sign(13.7, 15.5, 1.3, 2.1, .1).box(3.1, 3.35, 2.75, 2.95, '#6b6f6c', 0, .2)
        else: w.door(8.9, 9.9, .05, 2, '#8b3a35', 1).win(1.2, 2.3, 1.1, 2.2, 1, 1, '#4c5256', '#3f464a').box(2.7, 4.4, 1.2, 1.9, '#5b3f5c', .05, .1).rail(5.7, 8.6, .05, 1, '#8b3a35', 1.5).rail(10.1, 10.9, .05, 1, '#8b3a35', 1.5).box(13.4, 14.1, .1, .8, '#c9ccca', .3, .75).box(15.3, 16, .1, .8, '#c9ccca', .3, .75)
    for k in range(4): w.box(-.2, 6.9, 0, .48 - k * .12, '#77766f', 0, round(1.1 + k * .28, 2), 'concrete')
    w.rail(-.2, 1.4, .3, 1.15, '#8b3a35', 1.6)
    w = W(4009, 'W'); L = 22.6; t = up(4009, 'W', 4.15); w.panel(0, L, 0, 6, RIBBED).box(0, L, t - .95, t - .02, '#c4c9c9', 1.15, 1.25).box(0, L, t - .1, t, '#c9ccca', 0, 1.25)
    for k in range(75): w.box(.15 + k * .3, .2 + k * .3, t - .93, t - .05, '#aeb5b8', 1.25, 1.27)
    for k in range(16): a = .25 + k * 1.39; w.win(a, a + 1.2, .95, 2.15, 1, 3 if k % 4 == 1 or k == 5 else 1, TRIM, CLEAR)
    for a in (.05, 5.6, 11.2, 16.9, 22.4): w.box(a, a + .16, 0, t - .1, IRON, .9, 1.06)
    for a, o in ((.2, 1), (.2, .66), (.2, .33)): w.box(0, L, 0, round(.75 * a / .2 * (1.25 - o), 2), '#c2c3ae', 0, round(o * .95, 2))
    for a, b in ((-.6, 1.3), (3.1, 6.8), (10.3, 15.2), (17.3, 20.9)): w.hedge(a, b, 0, 1.55, '#3b3a22', 1.1, 1.8)
    w = W(4009, 'E'); t = up(4009, 'E', 4.15); w.panel(0, L, 0, 7, RIBBED).box(0, L, t - .7, t, '#c4c9c9', .9, 1).box(0, L, t - .08, t + .02, '#c9ccca', 0, 1); f = max(.3, up(4009, 'E', .5)); w.box(0, L, 0, f, '#a3a19a', 0, .5, 'concrete').box(0, L, f, f + .1, '#c9cac4', 0, .58, 'concrete')
    for a, b, n in ((18.2, 21.2, 3), (13.6, 16.4, 3), (4, 7.2, 3)): w.win(a, b, f + .7, f + 1.75, n, 1, TRIM, CLEAR)
    for a in (9, 11): w.win(a, a + .8, f + 1.2, f + 1.6, 1, 1, TRIM, CLEAR)
    for a in (.05, 5.6, 11.2, 16.9, 22.4): w.box(a, a + .16, f, t - .1, IRON, .5, .66)
    for a in (8, 17.3): w.box(a, a + .25, f + 2, f + 2.2, '#f0c878', 0, .25)
    ribs(w, 0, L, f, lambda x: t - .8)

    # ---- 1685: white boards under a steep dark roof, a row of tall narrow windows on each side
    TALL = '#31383c'
    for s, n, a0, st in (('E', 7, 1.7, 1.75), ('W', 8, 2, 2.15)):
        w = W(1685, s); w.panel(0, 19.8, 0, 6, LIME, 'siding'); t = up(1685, s, 4.5)
        for k in range(n): w.win(a0 + k * st, a0 + k * st + .45, .95, min(3.3, t - .45), 1, 3, '#c9cbc6', TALL)
    w = W(1685, 'S'); w.panel(0, 12.2, 0, 10, LIME, 'siding').box(5, 7.2, 0, .5, '#a5a49c', 0, 1.5, 'concrete').box(5, 7.2, 0, .25, '#a5a49c', 1.5, 1.85, 'concrete').box(5.1, 7.1, 2.8, 3, '#c4c6c0', 0, .08).door(5.2, 6.08, .55, 2.75, '#6a3d2c').door(6.12, 7, .55, 2.75, '#6a3d2c').sign(4.6, 7.6, 3.2, 3.9, .1)
    for a in (2.2, 9.55): w.win(a, a + .45, 1.2, 3.5, 1, 3, '#c9cbc6', TALL)
    w = W(1685, 'N'); w.panel(0, 12.2, 0, 10, LIME, 'siding').win(2.4, 3.3, 1.2, 2.5, 1, 2, '#c9cbc6').win(8.8, 9.7, 1.2, 2.5, 1, 2, '#c9cbc6').box(7.6, 8.5, 0, up(1685, 'N', 9.7), '#7d4a3a', -.25, .35, 'brick')
    w = W(90685, 'S'); w.panel(0, 3, 0, 6, LIME, 'siding').win(1.6, 2.1, 1.1, 2.6, 1, 2, '#c9cbc6', TALL); w = W(90685, 'E'); w.panel(0, 5.7, 0, 8, LIME, 'siding').win(1, 1.45, 1.1, 2.6, 1, 2, '#c9cbc6', TALL).win(4.2, 4.65, 1.1, 2.6, 1, 2, '#c9cbc6', TALL); plain(90685, 'N', LIME, 'siding')

    # ---- 3318: grey boards, white trim and gutters, a big cross gable, little gables over the wide windows, doors in the shade of the corners
    MILK = '#a9bdb4'
    def edge(w, q, s, h): L = long(q, s); t = up(q, s, h); w.box(0, L, t - .2, t, TRIM, 0, .3).box(0, .14, 0, t - .2, TRIM, 0, .07).box(L - .14, L, 0, t - .2, TRIM, 0, .07); return t
    w = W(3318, 'N'); w.panel(0, 17.8, 0, 11, SMOKE_N, 'siding'); t = edge(w, 3318, 'N', 5.8); w.box(5.15, 11, 1, 3.6, TRIM, 0, .07).gable(4.9, 11.3, t, t + 1.9, SMOKE_N, 8.1, 3.2, NIGHT, TRIM).box(6.4, 9.8, t + .35, t + .42, TRIM, .04, .07).sign(6.6, 9.6, 3.75, 4.35, .1)
    for k in range(4): w.win(5.3 + k * 1.41, 6.6 + k * 1.41, 1.15, 3.45, 1, 1, TRIM, MILK, .08)
    w.box(0, 3.6, 0, .35, '#a4a39c', 0, 1.9, 'concrete').box(0, 3.6, 3.5, 3.8, TRIM, 0, 1.9).door(1, 1.95, .4, 2.6, '#33403d', 1).door(2, 2.95, .4, 2.6, '#33403d', 1).rail(2.2, 3.6, .35, 1.25, '#c9cbc8', 1.85)
    w = W(3318, 'S'); w.panel(0, 17.8, 0, 11, SMOKE_S, 'siding'); t = edge(w, 3318, 'S', 5.8); w.box(6.05, 11.45, 1, 3.5, TRIM, 0, .07).gable(5.7, 11.8, t, t + 1.9, SMOKE_S, 8.75, 3.2, NIGHT, TRIM).box(7.1, 10.4, t + .35, t + .42, TRIM, .04, .07).box(2.7, 3.6, .1, 2.2, '#808184', .03, .08)
    for k in range(4): w.win(6.2 + k * 1.3, 7.35 + k * 1.3, 1.15, 3.35, 1, 1, TRIM, MILK, .08)
    for a in (11.9, 12.95): w.box(a, a + .85, .1, 1, '#8d9192', .6, 1.3)
    w.door(16, 16.95, .05, 2.4, '#33403d', 1).door(17, 17.8, .05, 2.4, '#33403d', 1)
    w = W(3318, 'W'); w.panel(0, 11.4, 0, 11, SMOKE, 'siding').box(0, .14, 0, 4.6, TRIM, 0, .07).box(11.26, 11.4, 0, 4.6, TRIM, 0, .07).box(4.4, 7, up(3318, 'W', 8.1), up(3318, 'W', 8.2), TRIM, .03, .08)
    w = W(90318, 'N'); L = 23.6; w.panel(0, L, 0, 6, SMOKE_N, 'siding'); edge(w, 90318, 'N', 3.85)
    for a, n in ((2, 2), (7, 2), (11.4, 2)): w.win(a, a + 1.75, 1.1, 2.45, n, 1, TRIM, MILK).box(a - .05, a + 1.8, 2.5, 2.62, TRIM, 0, .1)
    w.box(12.7, 12.8, 0, 3, TRIM, 0, .12)
    for a in (1.5, 5.2, 9.6, 14, 18.5): w.box(a, a + .5, .2, .45, '#4b4c4e', .03, .06)
    p, q = up(90318, 'N', 5.75), up(90318, 'N', 9.5)      # the big cross gable, set back from the wall
    for x0, x1, y0, y1 in ((13.5, 17.7, p, q), (17.7, 21.9, q, p)):
        slab(w, x0 - .3 * (x0 < 14.5), x1 + .3 * (x1 > 18.5), p - 1.6, y0 - .26 * (y0 == p), y1 - .26 * (y1 == p), NIGHT, 'shingle', -18.1, -4.45); slab(w, x0, x1, p - 1.6, y0 - .1, y1 - .1, SMOKE_N, 'siding', -4.7, -4.4); w.q.append(['L', x0 - .3 * (x0 < 14.5), x1 + .3 * (x1 > 18.5), round(y0 - .26 * (y0 == p), 2), round(y1 - .26 * (y1 == p), 2), TRIM, .24, -4.3500000000000005])
    w.box(15.4, 20.0, p + 1.8, p + 1.92, TRIM, -4.4, -4.3500000000000005)
    w = W(90318, 'S'); w.panel(0, L, 0, 6, SMOKE_S, 'siding'); t = edge(w, 90318, 'S', 3.85); w.win(5, 9.1, 1.1, 2.75, 3, 1, TRIM, MILK).box(10.6, 11.2, 1, 2.1, '#a2a6a6', 0, .3).box(11.3, 12.2, .5, 2.1, '#a2a6a6', 0, .45).box(12.6, 12.7, 0, 3, TRIM, 0, .12).box(19.4, 21.3, 0, 3, '#2f3234', .03, .06).door(19.9, 20.8, .05, 2.3, '#4b5254', 1).win(21.9, 23.1, 1.1, 2.3, 2, 1, TRIM, MILK)
    p, q = up(90318, 'S', 5.75), up(90318, 'S', 9.5)      # the big cross gable, set back from the wall
    for x0, x1, y0, y1 in ((1.7, 5.9, p, q), (5.9, 10.1, q, p)):
        slab(w, x0, x1, p - 1.6, y0 - .1, y1 - .1, SMOKE_S, 'siding', -3.3, -3.0); w.q.append(['L', x0 - .3 * (x0 < 2.7), x1 + .3 * (x1 > 6.7), round(y0 - .26 * (y0 == p), 2), round(y1 - .26 * (y1 == p), 2), TRIM, .24, -2.9499999999999997])
    w.box(3.5999999999999996, 8.2, p + 1.8, p + 1.92, TRIM, -3.0, -2.9499999999999997)
    w = W(90318, 'E'); w.panel(0, 21.3, 0, 10, SMOKE, 'siding').win(4, 5.4, 1.1, 2.4, 2, 1, TRIM, MILK).win(15, 16.4, 1.1, 2.4, 2, 1, TRIM, MILK); w = W(90318, 'W'); w.panel(0, 21.3, 0, 10, SMOKE, 'siding')

    # ---- 3745: the front is a wall of field stone with a strip of coloured glass up the middle; white boards behind, stairs to an upper door
    w = W(3745, 'N', 98, 1015, .016, -.0167); h = up(3745, 'N', 7.45); w.panel(98, 698, 1060, 400, '#a7a59c', 'rubble').box(376, 426, 982, 1015 - (h - .35) / .0167, '#4a4e4c', .03, .07); e = 1015 - up(3745, 'N', 4.6) / .0167; g = 1015 - (h - .12) / .0167; slab(w, 98, 398, e + 12, e, g, '#a7a59c', 'rubble', -.1, .035); slab(w, 398, 698, e + 12, g, e, '#a7a59c', 'rubble', -.1, .035); GEM = ('#41574b', '#33365a', '#5e4a3c', '#2e3c78', '#46393a', '#5a4633', '#3b5347'); top = 1015 - (h - .5) / .0167
    for x, k0 in ((380, 0), (403, 28)):
        y, j = 978, 0
        while y > top + 12: z = max(top, y - 57 + (k0 if j == 0 else 0)); w.box(x, x + 19, y, z + 3, GEM[(j * 3 + k0) % 7], .07, .1).box(x - 1, x + 20, z + 3, z, TRIM, .07, .11); y = z; j += 1
    w = W(3745, 'S', 368, 403, .0378, -.0378); w.panel(368, 622, 440, 180, CHALK, 'siding').box(368, 622, 440, 392, '#8e8f8b', 0, .06, 'concrete').box(428, 456, 318, 252, '#b9bab4', .03, .06).door(430, 454, 315, 254, '#c4c6c0').win(479, 510, 283, 253, 2, 1, '#e2e3de', '#46535a').win(516, 548, 283, 253, 2, 1, '#e2e3de', '#46535a').win(394, 445, 359, 330, 2, 1, '#e2e3de', '#46535a').box(488, 498, 226, 213, '#9b9c97', .03, .07)
    w.box(368, 460, 322, 316, '#d0d1cb', 0, 1.6).box(368, 460, 286, 282, '#d8d9d3', 1.55, 1.63).box(446, 470, 404, 377, '#a5a8a6', .2, .8)
    for k in range(24): w.box(369 + k * 3.9, 370.6 + k * 3.9, 318, 284, '#d8d9d3', 1.56, 1.61)
    for a in (370, 474): w.box(a, a + 4, 440, 320 if a < 460 else 333, '#a08a6c', 1.45, 1.6)
    w.bar(460, 568, 322, 404, '#cfd0ca', .25, 1.6).bar(460, 568, 322, 404, '#cfd0ca', .25, .7).bar(460, 568, 284, 368, '#d8d9d3', .09, 1.62).box(566, 570, 440, 366, '#d8d9d3', 1.55, 1.63)
    for k in range(13): x = 464 + k * 8.2; w.box(x, x + 8.4, 325 + k * 6.3, 323 + k * 6.3, '#bfc0ba', .7, 1.6).box(x + 3, x + 4.6, 323 + k * 6.3, 288 + k * 6.35, '#d8d9d3', 1.56, 1.61)
    w = W(3745, 'W'); w.panel(0, 27, 0, 7, CHALK, 'siding').sign(3.2, 6, 2.2, 2.9, .1)
    for a in (8, 13, 18, 23): w.win(a, a + 1.3, 1.2, 2.6, 2, 1, '#e2e3de', '#46535a')
    w = W(3745, 'E'); w.panel(0, 27, 0, 7, CHALK, 'siding').win(18.5, 19.7, 1.2, 2.5, 2, 1, '#e2e3de', '#46535a').win(22, 23.2, 1.2, 2.5, 2, 1, '#e2e3de', '#46535a')
    w = W(90745, 'S', 622, 403, .0425, -.0395); w.panel(622, 801, 440, 280, CHALK, 'siding').box(622, 801, 440, 385, '#6f726f', 0, .05, 'concrete').win(633, 668, 357, 332, 2, 1, '#e2e3de', '#8b9690').box(690, 720, 405, 351, '#4a2622', 0, .06).door(693, 717, 404, 353, '#5a2b27', 1).win(722, 731, 362, 349).win(733, 742, 362, 349)
    w = W(91745, 'S', 776, 403, .0385, -.0395); w.panel(776, 963, 440, 280, CHALK, 'siding').box(776, 963, 440, 385, '#6f726f', 0, .05, 'concrete').box(925, 942, 392, 379, '#c9ccca', 0, .4).win(818, 836, 397, 388, 1, 1).bar(776, 803, 362, 390, CHALK, .16, 1).box(884, 910, 385, 379, '#6a5547', 0, 1.4).rail(884, 910, 379, 355, '#6a4438', 1.35).bar(853, 884, 404, 379, '#6a5547', .2, .9).bar(853, 884, 381, 355, '#6a4438', .07, 1.35).door(885, 905, 379, 331, '#d8d9d3')
    for a, b in ((777, 792), (822, 851), (916, 936)): w.win(a, b, 356, 336, 2, 1, '#e2e3de', '#46535a')
    w = W(91745, 'N'); w.panel(0, 7.2, 0, 6, CHALK, 'siding').win(1, 2.2, 1.2, 2.3, 2, 1, '#e2e3de', '#46535a').win(4.8, 6, 1.2, 2.3, 2, 1, '#e2e3de', '#46535a').sign(2.4, 4.6, 2.45, 3, .08); plain(91745, 'E', CHALK, 'siding')
    w = W(90745, 'N'); w.panel(0, 7.6, 0, 6, CHALK, 'siding').win(1.2, 2.4, 1.2, 2.3, 2, 1, '#e2e3de', '#46535a')
    w = W(92745, 'N'); w.panel(0, 3.8, 0, 6, CHALK, 'siding').door(1.3, 2.3, .35, 2.5, '#5a2b27', 1).box(.4, 3.4, 0, .33, '#6a5547', 0, 1.7).rail(.45, 1.1, .33, 1.25, '#3a332e', 1.6).rail(2.6, 3.35, .33, 1.25, '#3a332e', 1.6); plain(92745, 'WE', CHALK, 'siding')

    # ---- 555: a brick house with teal trim, a gabled porch on round-headed posts, eyebrow windows in the roof, a tall chimney up the side
    NET = '#a9b8b4'; w = W(555, 'N'); L = 13.1; t = up(555, 'N', 3.95); w.panel(0, L, 0, 5, CLINKER, 'brick').box(0, L, t - .16, t + .02, '#c9cbc6', 0, .4)
    for a, b in ((1.7, 3.9), (9.5, 11.5)): w.box(a - .1, b + .1, .85, 2.75, JADE, 0, .06).win(a, b, .95, 2.65, 3 if a > 5 else 2, 1, JADE, NET, .08)
    w.gable(4.9, 8.5, t - .35, t + 1.5, JADE, 6.7, 1.2, COAL, JADE).box(5.3, 8.1, 0, .35, '#8b7a6e', 0, 1.9, 'brick').box(5.6, 7.8, .35, 3.1, '#5a3a30', .03, .06, 'brick').door(6.1, 7.1, .38, 2.6, '#2e2c2a', 1).box(6.6, 6.8, 2.8, 3, '#ffd9a0', .1, .3)
    for a in (5.2, 7.95): w.box(a, a + .28, .35, t - .3, JADE, 1.3, 1.58).box(a - .06, a + .34, t - .4, t - .25, JADE, 1.24, 1.64)
    w.box(5.1, 8.35, t - .3, t - .05, JADE, .3, 1.7)
    slab(w, 5, 6.7, t - .06, t - .05, t + 1.35, JADE, 'siding', .1, 1.55); slab(w, 6.7, 8.4, t - .06, t + 1.35, t - .05, JADE, 'siding', .1, 1.55)
    for a, b, p, q in ((4.75, 6.7, t - .2, t + 1.45), (6.7, 8.65, t + 1.45, t - .2)): w.q.append(['L', a, b, round(p, 2), round(q, 2), JADE, .24, 1.62])
    for c in (2.8, 10.6):      # an eyebrow: a low round window that lifts the roof
        for k in range(9): u = -1 + 2 * (k + .5) / 9; z = .55 * (1 - u * u) ** .5; w.q += [['B', round(c + u - .115, 2), round(c + u + .115, 2), round(t + 1, 2), round(t + 1.05 + z, 2), COAL, 'shingle', -3, -1.75], ['B', round(c + u - .115, 2), round(c + u + .115, 2), round(t + 1.05, 2), round(t + 1 + z * .85, 2), JADE, 'stucco', -1.75, -1.72]]
        w.q.append(['B', c - .6, c + .6, round(t + 1.1, 2), round(t + 1.36, 2), '#3f4a4c', 'stucco', -1.72, -1.69])
    w = W(555, 'W'); h = up(555, 'W', 8.1); w.panel(0, 10.4, 0, up(555, 'W', 3.95), CLINKER, 'brick').box(2.6, 4, 0, h - 2.2, CLINKER, 0, .45, 'brick').box(2.8, 3.8, h - 2.2, h, CLINKER, -.45, .4, 'brick').box(2.72, 3.88, h, h + .14, '#5d3b30', -.5, .46, 'brick').box(5, 6.2, up(555, 'W', 4.7), up(555, 'W', 6), JADE, 0, .07).win(5.1, 6.1, up(555, 'W', 4.8), up(555, 'W', 5.9), 2, 2, JADE, NET, .09).win(1, 2, 1, 2.4, 1, 1, JADE, NET).win(7, 8.4, 1, 2.4, 2, 1, JADE, NET)
    w = W(555, 'E'); w.panel(0, 10.4, 0, up(555, 'E', 3.95), CLINKER, 'brick').win(2, 3.4, 1, 2.4, 2, 1, JADE, NET).win(6.6, 8, 1, 2.4, 2, 1, JADE, NET).win(4.7, 5.7, up(555, 'E', 4.8), up(555, 'E', 5.9), 2, 2, JADE, NET)
    w = W(555, 'S'); w.panel(0, L, 0, 5, CLINKER, 'brick').win(9.6, 11.2, 1, 2.4, 2, 1, JADE, NET); w = W(91555, 'S'); w.panel(0, 5.7, 0, 6, CLINKER, 'brick').win(1, 2.6, 1, 2.3, 2, 1, JADE, NET).door(3.6, 4.5, .1, 2.2, JADE, 1); plain(91555, 'WE', CLINKER, 'brick')
    w = W(90555, 'S'); w.panel(0, 4.1, up(90555, 'S', 4), 8, '#6f8e88', 'siding').win(1.1, 3, up(90555, 'S', 4.7), up(90555, 'S', 5.6), 3, 1, JADE, NET); plain(90555, 'WEN', '#6f8e88', 'siding')

    # ---- 1343: a long low strip of shops under a steep skirt of brown tiles, glass from end to end, cream boards at one end and stained stucco at the other
    FR = '#d9d2c6'; w = W(1343, 'W'); L = 35.3; t = up(1343, 'W', 4.6); w.box(0, L, 0, 2.75, SHELL, 0, 1, 'siding').panel(0, L, 2.7, 6, TILE, 'shingle').skirt(0, L, 2.6, t + .05, TILE, 1.7, 0, L).box(0, L, 2.5, 2.62, '#3a3330', 0, 1.72)
    for a, n in ((1.65, 7), (15, 5), (22, 2), (28, 4)):
        for k in range(n): x = a + k * 1.27; w.win(x, x + 1.12, .72, 2.35, 1, 1, FR, '#3f464a', 1.03)
    w.box(11.4, 14.2, .03, 2.5, '#38302c', 1, 1.03).win(12.2, 13.3, .05, 2.25, 1, 1, '#5a4a40', '#2f3436', 1.05).win(25, 26.05, .05, 2.3, 1, 1, '#eeeae0', '#59646a', 1.03)
    for a, b in ((4, 6.6), (17, 19.6), (29.3, 31.9)): w.sign(a, b, 2.62, 3.12, 1.74)
    w = W(1343, 'N'); t = up(1343, 'N', 4.6); w.panel(0, 8.2, 0, 6, STAIN).box(0, 8.2, 0, .3, '#8d8b84', 0, .06, 'concrete').box(8.2, 9.2, 0, 2.7, SHELL, -.3, .02, 'siding').panel(.75, 2.75, .6, 2.1, '#b9b3a0', o=.05).panel(5.4, 8.1, .5, 2.4, '#b9b3a0', o=.05).box(.5, .75, 4, 4.08, '#d8d8d4', 0, .25).box(3.72, 3.8, 0, 3.6, '#7d8082', .02, .1)
    slab(w, 8.2, 9.8, 2.6, t, 2.72, TILE, 'shingle', -.3, .04)
    for k in range(3): x = 4.02 + k * .42; w.box(x, x + .05, .3, 4.5, '#85888a', .03, .1).box(x - .12, x + .2, 1.35, 2.05, '#8f9496', .03, .2)
    w = W(1343, 'S'); t = up(1343, 'S', 4.6); w.panel(0, 8.2, 0, 6, SHELL, 'siding').box(-1, 0, 0, 2.7, SHELL, -.3, .02, 'siding').box(-1.02, -.9, 0, 2.7, '#8a766a', -.3, .05); slab(w, -1.6, 0, 2.6, 2.72, t, TILE, 'shingle', -.3, .04); plain(1343, 'E', STAIN, 'stucco')

    # ---- 1208: a dark shop strip, brick piers and black frames under a band of brown-grey boards; an open roof for cars on the far side
    w = W(1208, 'W'); L = 30.2; t = up(1208, 'W', 3.85); w.panel(0, L, 0, 5, WALLRED, 'brick').box(0, L, 2.55, t, SLATS, 0, .5).box(0, L, t - .1, t + .02, SOOT, -.2, .56).box(0, L, 2.5, 2.66, SOOT, 0, .55)
    for x in (7.06, 13.9, 21.5, 29.2): w.box(x, x + .95, 0, t + .02, WALLRED, 0, .75, 'brick')
    w.win(.65, 2.7, 1.15, 2.2, 1, 1, SOOT, '#27364a').box(2.75, 3.9, 0, 2.5, '#77736b', 0, .06).door(4, 4.9, .05, 2.2, SOOT, 1).box(5, 7, .2, .35, '#c9c6bd', 0, .3)
    for a, b, d in ((8.1, 11.4, 11.6), (15, 18.3, 19.8), (22.6, 26, 27.6)): w.win(a, b, .5, 2.45, 3, 1, SOOT, '#2d3336').box(a, b, .36, .5, '#c9c6bd', 0, .25).door(d, d + 1, .05, 2.25, SOOT, 1)
    for a in (1.6, 9.6, 16.4, 24): w.sign(a, a + 2.4, 2.72, 3.34, .54)
    w = W(1208, 'N'); t = up(1208, 'N', 3.7); w.panel(0, 9.3, 0, 5, SLATS, 'siding').box(0, 9.3, t - .12, t + .05, SOOT, -.2, .12).box(0, 9.3, t - 1, t - .9, SOOT, 0, .06); plain(1208, 'E', SLATS, 'siding')
    w = W(1208, 'S'); t = up(1208, 'S', 3.7); w.panel(0, 9.3, 0, 5, '#453f3a', 'siding').skirt(0, 9.3, 2.6, t, '#6e5a48', 1.7, 0, 9.3).box(0, 9.3, 2.5, 2.62, SOOT, 0, 1.72).win(1, 3.6, .6, 2.2, 2, 1, SOOT, '#2d3336').door(4.6, 5.5, .05, 2.2, SOOT, 1).sign(5.9, 8.4, 2.64, 3.2, 1.74)
    w = W(90208, 'S'); w.panel(0, 6.4, 0, 5, '#453f3a', 'siding').skirt(0, 6.4, 2.6, up(90208, 'S', 3.5), '#6e5a48', 1.7, 0, 6.4).box(0, 6.4, 2.5, 2.62, SOOT, 0, 1.72).win(1.4, 3.4, 1, 2.1, 2, 1, SOOT, '#2d3336')
    for x in (.1, 6.1): w.box(x, x + .18, 0, 2.55, SOOT, 1.5, 1.68)
    plain(90208, 'E', SLATS, 'siding'); w = W(91208, 'N'); L = 28.9; t = up(91208, 'N', 3.75); w.panel(0, L, 0, 5, '#6b675f', 'siding').box(0, L, t - .15, t + .03, SOOT, -.2, .1).sign(3, 5.4, 2.6, 3.15, .08)
    for k in range(5): x = 25.9 - k * 2.1; w.box(x, x + 1.1, .75, 2.5, '#2f2e2c', 0, .05).box(x - .05, x + 1.15, 2.5, 2.58, '#7d786f', 0, .07)
    w.box(22.4, 23.1, 0, 1.6, '#b9bcba', .3, .38).door(8, 9, .05, 2.2, '#4a463f').door(1, 2, .05, 2.2, '#4a463f'); w = W(91208, 'S'); w.panel(0, L, 0, 5, '#6b675f', 'siding')
    for a in (8.5, 13, 18, 23): w.win(a, a + 1.4, 1.1, 2.2, 2, 1, '#8f8a80', '#3b4144')
    plain(91208, 'E', '#6b675f', 'siding')

    # ---- 1372: a stepped shop front with a dark red skirt roof to the street, behind it a long low hall and a white barn with a great door
    HAZE = '#5d7382'; w = W(90372, 'N'); L = 8.7; w.panel(0, L, 0, 6, '#b9bcba', 'siding')
    for a, b, hi in ((0, 1.3, 3.75), (1.3, 2.4, 4.3), (2.4, 6.3, 5), (6.3, 7.4, 4.3), (7.4, L, 3.75)): w.box(a, b, 3.1, hi, '#b9bcba', -.25, .42, 'siding').box(a - .04, b + .04, hi, hi + .1, OXBLOOD, -.3, .49)
    for a, p, q in ((1.3, 3.75, 4.3), (2.4, 4.3, 5), (6.3, 4.3, 5), (7.4, 3.75, 4.3)): w.box(a - .05, a + .05, p, q + .1, OXBLOOD, -.3, .485)
    w.skirt(-.15, L + .15, 2.6, 3.5, OXBLOOD, 1.15, 0, L).box(-.15, L + .15, 2.54, 2.62, '#3d2523', 0, 1.17).sign(2.65, 6.05, 3.55, 4.75, .47).door(7.4, 8.35, .1, 2.2, '#8fa0a8', 1)
    for a, b, n in ((.4, 2.2, 1), (2.6, 4.6, 2), (5, 7, 2)): w.win(a, b, .75, 2.4, n, 1, '#d9dbd6', HAZE)
    for s in 'WE': w = W(90372, s); w.panel(0, 18.3, 0, 5, VANILLA, 'siding').win(4, 5.2, 1.2, 2.2, 2, 1, '#d9dbd6', HAZE).win(11, 12.2, 1.2, 2.2, 2, 1, '#d9dbd6', HAZE)
    w = W(1372, 'S', 392, 1080, .01545, -.0155); h = 1080 - up(1372, 'S', 6.25) / .0155; e = 1080 - up(1372, 'S', 5) / .0155; m = 392 + 4.65 / .01545; w.panel(392, 994, 1120, 700, '#cfccc0', 'siding').box(392, 398, 1120, e, ROSE, 0, .1).box(988, 994, 1120, e, ROSE, 0, .1).bar(378, m, e + 4, h + 4, ROSE, .2, .12).bar(m, 1008, h + 4, e + 4, ROSE, .2, .12)
    w.box(512, 722, 1120, 877, ROSE, 0, .07).box(520, 715, 1080, 886, '#d9d7cc', .07, .1).box(450, 512, 1120, 945, ROSE, 0, .05).door(453, 510, 1080, 948, '#a9aca8').box(450, 455, 1080, 945, '#7d807d', .04, .08).box(507, 512, 1080, 945, '#7d807d', .04, .08).box(466, 497, 984, 966, '#3a4144', .06, .09).box(386, 512, 943, 934, ROSE, 0, 1.1).box(386, 512, 934, 925, ROSE, 0, .75).box(386, 512, 925, 915, ROSE, 0, .4).win(817, 877, 946, 924, 2, 1, '#b9b3a8', '#6b7276').box(677, 690, 796, 786, '#9b978c', .02, .06)
    for k in range(1, 5): w.box(520, 715, 886 + k * 39, 884.5 + k * 39, '#a9a79c', .1, .115)
    w = W(1372, 'W'); w.panel(0, 13.3, 0, 7, '#c2c4c0', 'siding')
    for k in range(26): w.box(.4 + k * .5, .44 + k * .5, 0, up(1372, 'W', 4.9), '#9fa3a1', .03, .05)
    w = W(1372, 'E'); w.panel(0, 13.3, 0, 7, '#c2c4c0', 'siding')
    for a in (3.6, 6.8): w.win(a, a + .95, 2, 2.6, 2, 1, '#d9dbd6', '#5d666a')
    plain(1372, 'N', VANILLA, 'siding')

    # ---- 3366: a cream house of three floors with a flat roof that stands out, bands of windows and a brick tower beside the entrance
    HUSK, PANEW = '#6b4a3f', '#5d6b74'; w = W(3366, 'S', 397, 1390, .0251, -.0236); w.panel(397, 975, 1430, 1060, BUTTER); t = 1390 - up(3366, 'S', 8.15) / .0236; w.box(380, 992, t + 5, t - 4, OXBLOOD, -.2, .7)
    w.box(585, 702, 1430, t - 22, KILN, 0, .55, 'brick').box(574, 722, t - 18, t - 36, OXBLOOD, -.6, 1).box(615, 652, 1191, 1154, '#d8d3c4', .55, .6).box(631, 636, 1186, 1159, '#2b2725', .6, .63).box(622, 645, 1175, 1170, '#2b2725', .6, .63)
    for lo, hi in ((1174, 1121), (1306, 1249)):
        w.box(435, 547, lo + 2, hi - 2, HUSK, 0, .05).win(437, 460, lo, hi, 1, 1, HUSK, PANEW, .07).win(465, 517, lo, hi, 1, 1, HUSK, PANEW, .07).win(521, 545, lo, hi, 1, 1, HUSK, PANEW, .07).win(719, 775, lo, hi, 2, 1, HUSK, PANEW).win(793, 906, lo, hi, 4, 1, HUSK, PANEW).panel(435, 547, lo + 55, lo + 4, '#bdb89f', 'siding', .045).panel(719, 906, lo + 55, lo + 4, '#bdb89f', 'siding', .045)
    w = W(3366, 'N', 328, 0, .0397, -.0415); t = up(3366, 'N', 8.15); H = lambda y: -(t - (y - 622) * .0415) / .0415; w.panel(328, 693, 0, -400, '#d3ceb8').box(312, 710, H(628), H(616), OXBLOOD, -.2, .7)
    for a, b, lo, hi, n in ((347, 372, 683, 639, 1), (376, 428, 683, 639, 1), (432, 457, 683, 639, 1), (543, 573, 684, 640, 1), (577, 650, 684, 640, 2), (654, 680, 684, 640, 1), (350, 425, 746, 717, 3), (542, 642, 756, 717, 3), (350, 425, 830, 800, 3), (560, 642, 830, 800, 3)): w.win(a, b, H(lo), H(hi), n, 1, HUSK, PANEW)
    w.door(433, 460, H(757), H(717), HUSK, 1).box(480, 484, 0, H(640), '#b5b09b', .02, .1).box(496, 500, 0, H(640), '#b5b09b', .02, .1).door(480, 505, H(up(3366, 'N', 0) * 0 + 622 + t / .0415), H(622 + (t - 2.2) / .0415), HUSK)
    for s in 'WE':
        w = W(3366, s); L = 19.5; t = up(3366, s, 8.15); w.panel(0, L, 0, 12, BUTTER).box(0, L, t - .13, t + .1, OXBLOOD, -.2, .6)
        for a, b, n in ((1.4, 3.2, 2), (5.2, 7, 2), (10.6, 12.4, 2), (15.4, 17.4, 2)):
            for h in ((t - 1.55, t - .4), (t - 4.4, t - 3.1)): w.win(a, b, *h, n, 1, HUSK, PANEW)
    w = W(90366, 'E'); t = up(90366, 'E', 5.2); w.panel(0, 4.5, 0, 7, BUTTER).box(0, 4.5, t - .15, t + .06, OXBLOOD, -.2, .4).door(1.4, 2.3, .05, 2.3, HUSK, 1).door(2.35, 3.25, .05, 2.3, HUSK, 1); plain(90366, 'NS', BUTTER, 'stucco')

    # ---- 3586: a brick gym with a wide gable, low cream wings with dark red edges round it, a deep dark entrance under the flat roof
    for s, x in (('S', 9.3), ('N', 9.3)):
        w = W(3586, s); e, h = up(3586, s, 8.7), up(3586, s, 13.6); w.panel(0, 18.6, 0, 16, KILN, 'brick').box(0, 18.6, 0, .9, '#a5a49c', 0, .08, 'concrete').box(x - .3, x + .3, .9, h - .5, '#543a32', 0, .3, 'brick').bar(-.3, x, e - .05, h, OXBLOOD, .3, .12).bar(x, 18.9, h, e - .05, OXBLOOD, .3, .12)
    w = W(3586, 'W'); L = 26.2; e = up(3586, 'W', 8.7); w.panel(0, L, 0, 12, KILN, 'brick').box(0, L, 0, .9, '#a5a49c', 0, .08, 'concrete').box(0, L, e - .3, e, OXBLOOD, 0, .2)
    for k in range(5): w.box(k * 6.4, k * 6.4 + .55, .9, e - .3, '#543a32', 0, .3, 'brick')
    w = W(3586, 'E'); w.panel(0, L, 0, 12, KILN, 'brick').box(0, L, up(3586, 'E', 8.4), up(3586, 'E', 8.7), OXBLOOD, 0, .2)
    def cream(q, s, red=0): w = W(q, s); L = long(q, s); t = up(q, s, 6.5); w.panel(0, L, 0, 9, BUTTER, 'siding').box(0, L, t - .3, t + .06, OXBLOOD, -.2, .25); red and w.panel(0, L, 0, red, '#6e2a26', 'stucco', .05); return w
    w = cream(90586, 'N', 1.6); w.box(1.79, 5.45, 2.55, 3.7, '#7c332e', 0, .06).box(1.35, 1.72, 1.2, 1.32, '#8d8b84', .05, .08).box(5.75, 6.1, 1.2, 1.32, '#8d8b84', .05, .08)
    for k in range(6): a = 1.9 + k * .575 + (k // 2) * .06; w.win(a, a + .5, 2.65, 3.58, 1, 1, '#5b4a3c', '#5d6b74', .09)
    w = cream(90586, 'E', 1.2); w.door(4.6, 5.5, 1.25, 3.3, '#7c332e').box(3.9, 6, 0, 1.2, '#8f8d86', 0, 1.7, 'concrete').rail(3.95, 5.9, 1.2, 2.2, '#6e2a26', 1.65).box(6.2, 7, 2.5, 3.1, '#c9cbc8', 0, .5); cream(90586, 'S'); cream(90586, 'W')
    w = cream(91586, 'N'); w.win(1.2, 3.2, 2.2, 3.5, 2, 2, '#6b3f33', '#5a4a40').win(6, 7.2, 2.2, 3.5, 2, 2, '#6b3f33', '#5a4a40').rail(0, 9.8, .3, 1.3, '#3b3a38', 1.7).box(0, 9.8, 0, .3, '#a5a49c', 1.6, 1.8, 'concrete')
    w = cream(91586, 'E')
    for a in (2, 5, 13, 16.4): w.win(a, a + 1.9, 1.7, 3, 2, 2, '#6b3f33', '#5a4a40')
    cream(91586, 'S'); w = cream(92586, 'S'); t = up(92586, 'S', 6.5); w.panel(0, 1.85, 0, 7, KILN, 'brick', .05).box(1.85, 4.1, 0, t - .3, '#25211f', .02, .05).box(1.6, 1.85, 0, t - .3, KILN, 0, .5, 'brick').door(2.1, 2.95, .05, 2.3, '#3a302b', 1).door(3, 3.85, .05, 2.3, '#3a302b', 1).box(0, 16.9, t - .28, t + .08, OXBLOOD, 0, 1.2).sign(5.8, 9.2, 1.9, 2.5, .1)
    w.box(13.4, 14.2, 0, t - .3, KILN, 0, 1, 'brick').box(14.2, 16.9, 0, t - .3, '#3a302b', .02, .06).win(14.6, 16.4, .4, 2.3, 2, 1, HUSK, '#2f3638', .09)
    w = cream(92586, 'W'); w.panel(0, 6.2, 0, 7, KILN, 'brick', .05); cream(92586, 'E'); cream(92586, 'N')

    # the three garages behind the cream house
    w = Wall(3424, 1, 135, 937, .0146, -.0147); w.panel(135, 930, 980, 700, BUTTER, 'siding').box(135, 930, 980, 910, '#9c9a92', 0, .05, 'concrete').box(110, 955, 768, 756, '#d9dad6', -.2, .35).box(110, 955, 757, 753, OXBLOOD, -.2, .3)
    for a, b in ((188, 380), (446, 636), (702, 888)):
        w.box(a - 6, b + 6, 980, 787, OXBLOOD, .02, .07).box(a, b, 936, 793, '#d6d8d6', .07, .1)
        for k in (1, 2, 3): w.box(a, b, 936 - k * 36, 934.8 - k * 36, '#b4b7b6', .1, .115)
    for k in (0, 2, 3): Wall(3424, k).panel(0, 13, 0, 4, BUTTER, 'siding')

    # ---- 269: the brick lodge on Lincoln Street of 1913: a front with curved and stepped top, three rows of white windows, an olive metal canopy over the steps, a fire escape down the side
    w = W(269, 'E', 326, 690, .02166, -.0205); PANE4 = '#56666a'; w.panel(326, 1037, 740, -60, PLUM, 'brick'); S = 'brick'
    def top(a, b, p, q): slab(w, a, b, 200, p, q, PLUM, S, -.35, .035); w.bar(a, b, p, q, '#3d3431', .16, .1)
    top(326, 383, 118, 113); top(383, 420, 113, 103); top(420, 455, 103, 88); top(455, 490, 88, 68); top(490, 553, 33, 33); top(553, 590, 33, 14); top(590, 625, 14, 1); top(625, 682, 1, -6); top(682, 740, -6, 1); top(740, 775, 1, 14); top(775, 810, 14, 33); top(810, 873, 33, 33); top(873, 910, 68, 90); top(910, 950, 90, 107); top(950, 985, 107, 117); top(985, 1037, 117, 117)
    w.box(488, 493, 70, 30, '#3d3431', -.35, .1).box(870, 875, 70, 30, '#3d3431', -.35, .1).box(650, 714, 95, 67, '#b5ab8e', .03, .09)
    for lo, hi in ((272, 190), (403, 322)):
        for a, b, n in ((391, 552, 4), (621, 740, 3), (811, 971, 4)):
            w.box(a - 2, b + 2, lo + 2, hi - 2, '#e4e3dc', .03, .06).box(a - 8, b + 8, lo + 10, lo + 2, '#4b3934', 0, .14, S); st = (b - a) / n
            for k in range(n): w.win(a + k * st + 3, a + (k + 1) * st - 3, lo, (lo + hi) / 2, 1, 1, '#e4e3dc', '#3f484b', .08).win(a + k * st + 3, a + (k + 1) * st - 3, (lo + hi) / 2, hi, 3, 3, '#cfd3cf', PANE4, .08)
    w.box(326, 1037, 414, 404, '#4b3934', 0, .16, S).box(326, 1037, 740, 652, STONEDUST, 0, .1, 'concrete')
    for a, b in ((391, 552), (811, 971)):
        w.box(a, b, 616, 470, '#e4e3dc', .03, .07); c = a + (b - a) * (.26 if a < 500 else .34); w.win(a + 4, c, 612, 510 if a < 500 else 474, 1, 1, '#e4e3dc', PANE4, .09).win(c + 4, a + (b - a) * .7, 612, 474, 1, 1, '#e4e3dc', '#7d9088' if a < 500 else PANE4, .09).win(a + (b - a) * .7 + 4, b - 4, 612, 512 if a < 500 else 474, 1, 1, '#e4e3dc', PANE4, .09)
        if a < 500: w.win(a + 4, c, 506, 474, 1, 1, '#e4e3dc', PANE4, .09).box(b - 40, b - 14, 502, 478, '#c9ccc8', .07, .12)
        for k in range(11): x = a + 4 + k * (b - a - 8) / 10; m = (a + b) / 2; w.bar(min(x, x + (x - m) * .22), max(x, x + (x - m) * .22) + .5, *((424, 466) if x < m else (466, 424)), '#54403b', .1, .07)
    w.box(632, 776, 700, 540, '#25211f', .02, .05).box(632, 640, 700, 500, '#d6d6d0', 0, .1).box(768, 776, 700, 500, '#d6d6d0', 0, .1).door(655, 703, 652, 540, '#3b3230', 1).door(705, 753, 652, 540, '#3b3230', 1)
    for k in range(5): w.box(634, 774, 740, 660 + k * 8, STONEDUST, 0, .5 + k * .3, 'concrete')
    w.bar(745, 772, 612, 640, '#2b2a29', .05, 1.6)
    w.skirt(575, 862, 490, 433, BRONZE, 1.8, 648, 790).box(575, 862, 503, 489, '#37332a', 0, 1.82).sign(640, 800, 503, 482, 1.86)
    for a, b, p, q in ((587, 600, 490, 385), (775, 850, 380, 480)): w.bar(a, b, p, q, '#3a3633', .04, .9)
    w = W(269, 'N'); L = 31; w.panel(0, L, 0, 16, '#6c544c', 'brick'); t = up(269, 'N', 12.2); f = t - 9.6; w.box(0, L, 0, f - .4, '#34363a', 0, .06, 'brick').box(0, L, t - .25, t + .02, '#3d3431', 0, .22); SILL = '#e4e3dc'
    def sash(a, lo, wide=.95, high=1.7): w.win(a, a + wide, lo, lo + high, 1, 2, SILL, PANE4).box(a - .1, a + wide + .1, lo - .16, lo, SILL, 0, .14)
    for a in (1.6, 4.6, 8, 12.4, 15.4, 18.6, 21.8, 25, 28.2):
        for lo in (f + 3.3, f + 6.7): sash(a, lo)
    for a in (1.6, 6, 7.6, 9.2, 10.8, 15.4, 18.6, 21.8, 25, 28.2): sash(a, f + .3)
    for a in (3, 6.6, 9.8, 13, 19, 24): w.box(a, a + .9, max(.1, f - 1.5), f - .85, '#c9ccc8', .06, .1)
    IRONRED = '#5e2b27'
    for a, lo in ((9.4, f + 6.6), (15.6, f + 3.2)): w.box(a, a + 3.4, lo - .1, lo, IRONRED, 0, 1.3).rail(a, a + 3.4, lo, lo + 1.05, IRONRED, 1.25)
    w.bar(12.8, 15.7, f + 6.5, f + 3.2, IRONRED, .2, 1).bar(12.8, 15.7, f + 7.4, f + 4.1, IRONRED, .06, 1.2).bar(19, 22, f + 3.1, f - .1, IRONRED, .2, 1).bar(19, 22, f + 4, f + .8, IRONRED, .06, 1.2).box(5.6, 5.75, .2, t - .3, '#3d3431', .02, .12).box(17.6, 17.75, .2, t - .3, '#3d3431', .02, .12)
    w = W(269, 'W'); w.panel(0, 15.4, 0, 18, '#6c544c', 'brick'); f = up(269, 'W', 8.6)
    for a in (2, 5.4, 9, 12.4): sash(a, f)
    plain(269, 'S', '#6c544c', 'brick')
