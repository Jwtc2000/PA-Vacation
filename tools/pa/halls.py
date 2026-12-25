"""More churches and halls made of parts, drawn from street photos: the numbers for churches.py, which explains the frame and the walls."""
FRAMES = {116: (-827, 432, .8508, .5255), 11044: (-87, 683, .85, .5268), 4009: (-673, -275, .8517, .524), 1685: (1477, 795, .8536, .5209), 3318: (-720, 559, .8519, .5237), 3745: (-769, 664, .85, .5268), 555: (46, 237, .8529, .5221)}
PLASTER_N, PLASTER_S = '#c6c8bb', '#9da096'      # the shaded and the sunny side
PLASTER, ROCK, TOP = '#aeb0a2', '#a8a69c', '#5c5d58'      # 116: grey-green stucco, field stone, dark caps
BOARD, TRIM, SHINGLE = '#a2a095', '#dcdcd6', '#64676a'      # 11044: grey-brown boards, white trim
RIBBED, CLARET, IRON = '#d3d7d8', '#7c2f2d', '#46505a'      # 4009: white ribbed metal, dark red, blue-grey steel
LIME, MOSS = '#d6d6cf', '#5c6158'      # 1685: white boards, dark mossy roof
SMOKE_N, SMOKE_S = '#96968f', '#6c6e72'
SMOKE, NIGHT = '#8a8b8d', '#4d5054'      # 3318: grey boards, dark roof
CHALK, UMBER = '#cfd0ca', '#6b645a'      # 3745: white boards, brown-grey roof
CLINKER, JADE, COAL = '#6e4a3d', '#4b7d75', '#53565b'      # 555: red-brown brick, teal trim
PARTS = {
    116: [(116, -6, 8, -12.6, 12, 9.6, None, '', PLASTER, '#a9aaa5', 'stucco', TOP), (90116, -3, 6, 12, 14.7, 11.1, None, '', PLASTER, '#a9aaa5', 'stucco', TOP), (91116, -6, -3, 12, 14.7, 6.9, None, '', PLASTER, '#6b6d6b', 'stucco', TOP)],
    11044: [(11044, -12.8, -.8, -9, 10.8, 4.45, 5.75, 'v', BOARD, SHINGLE, 'siding', TRIM), (90044, -.8, 15.6, -6, 5.2, 3.3, None, '', BOARD, '#8d9090', 'siding', TRIM)],
    4009: [(4009, -8.4, 10.2, -11.2, 11.4, 4.15, 6.85, 'v', RIBBED, '#c9ccca', 'siding', '#c9ccca')],
    1685: [(1685, -8.2, 4, -8.6, 11.2, 4.5, 9, 'v', LIME, MOSS, 'siding', LIME), (90685, 4, 7, -8.6, -2.9, 4.5, 6.8, 'u', LIME, MOSS, 'siding', LIME)],
    3318: [(3318, -11.8, 6, -4.4, 7, 5.8, 9.4, 'u', SMOKE, NIGHT, 'siding', TRIM), (90318, 6, 29.6, -11.1, 10.2, 3.85, 8.4, 'u', SMOKE, NIGHT, 'siding', TRIM), (92318, 2, 6, 7, 10.2, 3.9, None, 'posts', '#d2d3cf', NIGHT, None, TRIM)],
    3745: [(3745, -10.4, -.8, -15, 12, 4.5, 7.45, 'v', CHALK, UMBER, 'siding', '#4b4a46'), (90745, -.8, 6.8, -.5, 8.5, 3.9, 6.1, 'u', CHALK, UMBER, 'siding', '#4b4a46'), (91745, 6.8, 14, -.4, 7.6, 3.7, 5.4, 'u', CHALK, UMBER, 'siding', '#4b4a46'), (92745, -.8, 3, -4.5, -.5, 3.4, 4.4, 'v', CHALK, UMBER, 'siding', '#4b4a46')],
    555: [(555, -3.6, 9.5, -5.9, 4.5, 3.95, 7, 'u', CLINKER, COAL, 'brick', JADE), (90555, 1.6, 5.7, .4, 4.5, 5.7, 6.7, 'v', CLINKER, COAL, 'siding', JADE), (91555, -2.4, 3.3, 4.5, 7.4, 3.7, 4.7, 'v', CLINKER, COAL, 'brick', JADE)],
}
SIGNS = {'Ferry Dock Church': (11044, 'N'), 'Otter Lodge': (4009, 'N'), 'Sea Otter Church': (1685, 'S'), 'Barnacle Church': (3318, 'N'), 'Ridge Church': (91745, 'N'), 'Snowcap Church': (3745, 'W')}
SHRUBS = {(116, 2): [(5.2, 1.3, 1.5, 1), (9.7, 1.3, 1.6, 1), (13, 1.3, 1.7, 1), (17.8, 1.3, 1.8, 1), (22.5, 1.5, 2.4, 1.4)], (91116, 1): [(.6, 1.2, 1.5, 1)], (11044, 3): [(12.9, 1.6, .8, .9)],
          (1685, 2): [(2.4, 1.6, 1.5, 1.2), (12, 1.5, 1.6, 1.2), (.4, 1.6, 1.7, 1.2)], (1685, 1): [(9.4, 1.7, 1.7, 1.4), (11.6, 1.8, 1.8, 1.4), (2, 1.6, 1.4, 1.2)], (3318, 3): [(8.9, 1.5, .9, .9), (11.4, 1.7, 1.1, 1), (14.6, 1.4, .8, .8)], (3318, 1): [(1, 1.4, 1, .9), (3.4, 1.4, .9, .8), (5.4, 1.3, .9, .8)],
          (3745, 3): [(1.9, 1, 1.2, .9), (5.7, .9, .9, .8), (8.8, 1, 1.4, 1)], (3745, 0): [(2, 1.7, 2.6, 1.4), (5.5, 1.8, 2.4, 1.4), (9, 1.7, 2.7, 1.5), (13, 1.8, 2.2, 1.4), (17, 1.7, 2.5, 1.4)], (555, 3): [(10.8, 1.7, 1.9, 1.3)]}

# trees the photos do not show (0), or show bare (1), or somewhere else: place
TREES = [(-826.35, 401.73, 0), (51.9, 227.1, 0), (1476.5, 809.5, 1), (45.5, 224.5, (42.2, 224.1))]
# a fence that is of wire, not of boards: its first point
WIRE = [(61.45, 232.14)]


def walls(W, long, up, plain, slab, dot):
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
