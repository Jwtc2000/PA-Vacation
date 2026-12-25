"""Shops, offices and apartment houses of the grid south of downtown as street photos show them, piece by piece (src/regions/pa/facades.ts). photo_walls.py calls `walls` with its Wall, then `look` on every building.
Measures are metres from the left corner of a wall, for somebody who faces it, and above the ground in front of it, read off straight-on cuts of the photos; where the camera's place was a little off, a wall has its own start and scale.
Shop names are the game's own: SIGNS says which one hangs where a photo has a sign. No names, house numbers or anything else private is copied."""
import math
from shapely.geometry import Polygon

DARK, WHITE, BLACK, GLASS = '#2b2d2e', '#e4e2db', '#1f2122', '#434d52'
LOOK, SIGNS, SHRUBS = {}, {}, {}


def look(b, W):
    """The whole building's colours, materials, height and roof. ridge: height of a pitched roof's ridge above the ground, hip: 1 for slopes on all four sides, 0 for gables."""
    L = LOOK.get(b['i'])
    if not L: return
    for e in range(len(b['p']) // 2): W[b['i']].setdefault(e, [['-', 0, 0, 0, 0, WHITE]])       # walls no photo shows are plain
    if b.get('bk'): b['bk'] = [e for e in b['bk'] if not any(q[0] == 'S' for q in W[b['i']][e])]
    for k, v in L.items():
        if k in ('ridge', 'hip', 'turn', 'flat'): continue
        if v is None: b.pop(k, None)
        else: b[k] = v
    if 'flat' in L: b['r'] = {'t': 'f', 'u': []}; b['tp'] = b['e']
    if 'ridge' in L:
        q = list(Polygon(list(zip(b['p'][::2], b['p'][1::2]))).minimum_rotated_rectangle.exterior.coords); d = [math.dist(q[k], q[k + 1]) for k in (0, 1)]; k = int(d[1] > d[0]) ^ L.get('turn', 0); a = math.atan2(q[k + 1][1] - q[k][1], q[k + 1][0] - q[k][0]) % math.pi
        b['r'] = {'t': 'g', 'r': [[round(sum(p[0] for p in q[:4]) / 4, 1), round(sum(p[1] for p in q[:4]) / 4, 1), round(d[k], 1), round(d[1 - k], 1), round(a, 2), L['ridge'], L.get('hip', 0)]]}; b['tp'] = L['ridge']


def signs(pois, at):
    """Hangs each shop's sign where the photo has one: the names of a wall's signs, from the left."""
    for (i, e), names in SIGNS.items():
        p = at[i]['p']; n = len(p) // 2; A, D = p[e * 2:e * 2 + 2], p[(e + 1) % n * 2:(e + 1) % n * 2 + 2]; L = math.dist(A, D); u = [(D[k] - A[k]) / L for k in (0, 1)]; S = sorted((v[1] + v[2]) / 2 for v in at[i]['fa'][e if e in at[i]['fa'] else str(e)] if v[0] == 'S'); assert len(S) == len(names), (i, e, len(S))
        for m, a in zip(names, S):
            s = next(s for s in pois if s['n'] == m and s.get('b') == i); s.update(x=round(A[0] + u[0] * a, 3), z=round(A[1] + u[1] * a, 3), nx=round(-u[1], 3), nz=round(u[0], 3))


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
    eighth(Wall)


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
