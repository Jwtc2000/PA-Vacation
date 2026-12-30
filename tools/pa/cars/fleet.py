"""Our own cars and trucks, drawn with kit.py. usage: python tools/pa/cars/fleet.py <cache dir> [id ...]   then: node tools/bake_models.mjs <cache dir> <out dir> [id ...]"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from kit import *
ALL = {}; PAINT = MATS['paint']
def car(f): ALL[f.__name__] = f; return f
def rect(a, b, c, d): return [(a, b), (c, b), (c, d), (a, d)]

def pick(c, F=1.86, R=-1.86, r=.41, cab=(1.12, -1.14), nose=2.80, tail=-3.05, W=1.0, hood=1.2, belt=1.29, roof=1.93, bed=1.37, face='bars'):
    wide = curve([(tail, W * .97), (tail + .8, W), (0, W), (F, W), (nose, W * .97)]); sect = curve([(0, .955), (.12, .99), (.45, 1), (.78, .985), (1, .955)])
    body = c.shell('paint', curve([(.4, nose - .05), (.6, nose), (.95, nose), (1.2, nose - .06)]), line([(0, tail)]), line([(tail, bed), (cab[1] - .06, bed), (cab[1] - .04, belt), (cab[0], belt), (nose - .3, hood + .02), (nose, hood - .02)]), wide, sect, .46, .07, .34, .07, .025, n=34, rfil=.03)
    b = belt - .09; top = c.shell('paint', line([(b, cab[0] + .12), (roof, cab[0] - .82)]), line([(b, cab[1]), (roof, cab[1] + .1)]), curve([(cab[1], roof - .03), (-.2, roof), (cab[0], roof - .05)]), lambda y: W * .945, curve([(0, 1), (.3, .985), (1, .83)]), b, .09, .3, .05, .02, n=16)
    c.solid = [body, top]
    # the bed
    c.cut(body, c.box('plastic', (-W + .16, tail + .09, .92), (W - .16, cab[1] - .09, 2)))
    c.arches(body, W - .13, F, R, r, .07, .42, 'black', .055)
    return body, top

@car
def pickup(c):
    F, R, r, W, nose, tail = 1.86, -1.86, .41, 1.0, 2.80, -3.05; pick(c)
    # glass: windscreen, front and rear doors, back window
    c.lay('front', fillet([(-.83, 1.33), (.83, 1.33), (.70, 1.85), (-.70, 1.85)], .07), 'glass', .004, grid=.2)
    c.lay('side', fillet([(.86, 1.33), (.20, 1.83), (-.13, 1.84), (-.13, 1.33)], [.04, .06, .03, .03]), 'glass', grid=.2); c.lay('side', fillet([(-.22, 1.33), (-.22, 1.84), (-.88, 1.82), (-1.0, 1.33)], [.03, .03, .08, .04]), 'glass', grid=.2)
    c.lay('rear', fillet(rect(-.68, 1.42, .68, 1.80), .05), 'glass', grid=.25)
    c.seam('side', [(1.0, 1.30), (-1.06, 1.30)], .022, 'black', .006)
    # door gaps, handles, sills
    for q in ([(1.02, 1.31), (1.06, .95), (1.0, .56), (-.17, .56), (-.17, 1.86)], [(-.17, .56), (-.98, .56), (-1.10, .8), (-1.10, 1.33), (-.96, 1.84)], [(.98, 1.31), (.24, 1.87), (-.95, 1.86)], [(-1.19, 1.35), (-1.19, .50)]): c.seam('side', q)
    for y in (-.02, -.93): c.lay('side', fillet(rect(y, 1.155, y + .2, 1.20), .018), 'black', .028, .03, 1)
    c.lay('side', rect(1.28, .44, -1.28, .50), 'plastic', .02, .06, .4); c.tube('black', [(W + .02, 1.2, .42), (W + .02, -1.15, .42)], .045); c.tube('black', [(-W - .02, 1.2, .42), (-W - .02, -1.15, .42)], .045)
    c.lay('side', [(1.32, .74), (1.32, .78), (-1.3, .78), (-1.3, .74)], 'black', .008, .01, .5)
    # face
    c.lay('front', fillet(rect(-.62, .76, .62, 1.13), .06), 'black', .012, .03, .2)
    for z in (.84, .945, 1.05): c.lay('front', fillet(rect(-.6, z - .022, .6, z + .022), .015), 'chrome', .035, .03, .2)
    c.lay('front', fillet(rect(-.66, .72, .66, 1.17), .07), 'paint', .004, 0, .2)
    for s in (1, -1):
        L = lambda p: [(x * s, z) for x, z in p]
        c.lay('front', fillet(L([(.66, .86), (.94, .88), (.95, 1.13), (.66, 1.13)]), .03), 'black', .01, .02, .08); c.lay('front', fillet(L([(.69, 1.0), (.92, 1.0), (.93, 1.11), (.69, 1.11)]), .02), 'lamp', .018, .01, .08); c.lay('front', fillet(L([(.69, .89), (.91, .9), (.92, .975), (.69, .975)]), .02), 'lamp', .018, .01, .08); c.lay('front', L([(.935, .9), (.96, .92), (.96, 1.09), (.935, 1.09)]), 'amber', .016, .01, .08)
        c.lay('front', fillet(L(rect(.62, .56, .8, .64)), .02), 'lamp', .055, .02, .1)
        c.lay('rear', fillet(L(rect(.80, .92, .955, 1.31)), .02), 'red', .014, .03, .08); c.lay('rear', L(rect(.815, 1.05, .94, 1.13)), 'lamp', .018, .005, .1)
    c.lay('front', fillet([(-.98, .50), (.98, .50), (.98, .70), (-.98, .70)], .03), 'chrome', .05, .08, .12); c.lay('front', fillet(rect(-.45, .53, .45, .60), .02), 'black', .056, .01, .2)
    c.lay('rear', fillet([(-.97, .50), (.97, .50), (.97, .70), (-.97, .70)], .03), 'chrome', .09, .12, .14); c.lay('rear', rect(-.35, .702, .35, .72), 'black', .09, .1, .3)
    c.seam('rear', [(-.79, .74), (-.79, 1.35)]); c.seam('rear', [(.79, .74), (.79, 1.35)]); c.seam('rear', [(-.79, .75), (.79, .75)]); c.lay('rear', fillet(rect(-.12, 1.17, .12, 1.24), .02), 'black', .012, .01, .2); c.plates(.61, .60)
    c.seam('top', [(-.86, 2.62), (-.88, 1.32), (-.6, 1.24), (.6, 1.24), (.88, 1.32), (.86, 2.62)]); c.lay('top', rect(-.7, 1.15, .7, 1.22), 'black', .006, 0, .2)
    c.mirror(.93, 1.36, .93, 1.15, 'black', True); c.wheels(W - .13, F, R, r, .27, .66, 'six'); c.box('gap', (-.8, tail + .3, .32), (.8, nose - .35, .5)); c.tube('steel', [(.6, tail + .5, .36), (.62, tail - .02, .36)], .035)


def clip(poly, y0, y1):
    """The part of an outline between two upright lines."""
    for s, c in ((1, y0), (-1, -y1)):
        out = []
        for a, b in zip(poly, poly[1:] + poly[:1]):
            da, db = s * a[0] - c, s * b[0] - c
            if da >= 0: out.append(a)
            if (da >= 0) != (db >= 0): t = da / (da - db); out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        poly = out
    return poly
def flip(P, s): return [(x * s, z) for x, z in P]

def cabin(c, D, trim=None):
    """The top half of a car, with its glass. D: belt, roof, W, front (y of the windscreen at the belt, at the roof), rear (the same for the back), tum (how much narrower the roof is), posts (where the pillars are), inset."""
    b, z, W = D['belt'], D['roof'], D['W'] * .955; (fb, ft), (rb, rt) = D['front'], D['rear']; z0 = b - .1; tum = D.get('tum', .84); e = lambda p, q: line([(z0, p + (p - q) * .1 / (z - b)), (z, q)]); fr, re = e(fb, ft), e(rb, rt)
    top = c.shell('paint', fr, re, curve([(rb, z - D.get('drop', .05)), ((ft + rt) / 2, z), (fb, z - .035)]), lambda y: W, curve([(0, 1), (.3, .985), (1, tum)]), z0, D.get('fil', .08), D.get('corner', .3), D.get('bow', .06), .02, n=16, rows=6)
    return top
def glass(c, D, back=True, wipe=True):
    b, z, W = D['belt'] + .035, D['roof'], D['W'] * .955; (fb, ft), (rb, rt) = D['front'], D['rear']; tum = D.get('tum', .84); lift = D.get('head', .115); zt = z - lift; H = z - D['belt']; at = lambda p, q, v: p + (q - p) * (v - D['belt']) / H
    fi, ri = D.get('fi', .16), D.get('ri', .16); S = [(at(fb, ft, b) - fi, b), (at(fb, ft, zt) - fi, zt), (at(rb, rt, zt) + ri, zt), (at(rb, rt, b) + ri, b)]; k = D.get('kick', 0); S[3] = (S[3][0], b + k); P = sorted(D['posts'], reverse=True); E = [9] + P + [-9]; g = D.get('post', .035)
    for i in range(len(E) - 1):
        q = clip(S, E[i + 1] + (g if E[i + 1] > -9 else 0), E[i] - (g if E[i] < 9 else 0))
        if len(q) > 2: c.lay('side', fillet(q, .035), D.get('panes', {}).get(i, 'glass'), .004)
    if D.get('dark', True):  # blacked-out pillars, so that the panes read as one band
        for y in P: c.lay('side', clip(S, y - g - .02, y + g + .02), 'black', .0022)
    if D.get('rim'): c.seam('side', S, .022, D['rim'], .006, True)
    w = W * .985; wt = W * tum; v0, v1 = b + .02, z - .085; h = lambda v: (v - D['belt']) / H; X = lambda v: w + (wt - w) * h(v) - D.get('apil', .1)
    c.lay('front', fillet([(-X(v0), v0), (X(v0), v0), (X(v1), v1), (-X(v1), v1)], .06), 'glass', .004, reach=9)
    if back: q0 = b + D.get('rl', .05); c.lay('rear', fillet([(-X(q0) + .03, q0), (X(q0) - .03, q0), (X(v1) - .03, v1 - .02), (-X(v1) + .03, v1 - .02)], .06), 'glass', .004, reach=9)
    if wipe:
        y = fb + .02
        for s in (1, -1): c.seam('front', [(s * .05 + .32 * -s, v0 + .03), (s * .05 + .42 * s, v0 + .07)], .014, 'black', .016, both=False, reach=9)
def doors(c, D, gaps, sill, top=None, fuel=None, handle=.17):
    """gaps: (front, back) of each door at the sill, ahead first."""
    b = D['belt'] + .01; W = D['W']
    for i, (a, e) in enumerate(gaps):
        P = [(a, b), (a + .02, sill + .3), (a - .03, sill), (e + .03 if i == len(gaps) - 1 else e, sill)]; P += [(e - .1, sill + .25), (e - .1, b)] if i == len(gaps) - 1 and D.get('hip', True) else [(e, b)]; c.seam('side', P); back = e - .1 if i == len(gaps) - 1 and D.get('hip', True) else e
        c.lay('side', fillet(rect(back + .06, b - .135, back + .06 + handle, b - .095), .016), D.get('knob', 'paint'), .024, .024)
    if fuel: c.seam('side', fillet(rect(fuel - .08, b - .2, fuel + .08, b - .06), .03), .007, closed=True, both=False)
def under(c, D, F, R, r, nose, tail, x): c.box('gap', (-x + .3, tail + .3, .2), (x - .3, nose - .3, D['base'] + .1)); c.tube('steel', [(x - .35, tail + .5, .27), (x - .35, tail - .01, .27)], .03)
def seal(c, D, body, F, R, r, tread=.21, gap=.05, flare=None, style='five', rim=.68, mat='alloy', inset=.02, fw=.045):
    x = D['W'] - tread / 2 - inset; c.arches(body, x, F, R, r, gap, tread + .14, flare, fw); c.wheels(x, F, R, r, tread, rim, style, mat)
def lamps(c, P, inner=None, mat='lamp', ring='black', up=.006):
    for s in (1, -1):
        if ring: c.lay('front', flip(P, s), ring, up - .003, 0)
        cx = sum(p[0] for p in P) / len(P); cz = sum(p[1] for p in P) / len(P); q = [(cx + (x - cx) * .9, cz + (z - cz) * .84) for x, z in P]; c.lay('front', fillet(flip(q, s), .012), mat, up)
        if inner: c.lay('front', flip(inner, s), 'amber', up + .003, reach=.36)

def modern(c, F, R, r, nose, tail, W, base, hood, cowl, belt, roof, front, rear, deck=None, posts=(0,), gaps=None, sill=None, style='five', tyre=.21, flare=None, lamp=None, grille=None, tl=None, hatch=True, bump='plastic', nround=.42, tround=.34, wedge=.05, rake=.06, rails=None, wheel='alloy', rim=.7, shoulder=.03, plate=(None, None), knob='paint', clad=None, mirrorz=0, **kw):
    """A car of today or of the last thirty years. All the drawing it needs is in the numbers."""
    D = dict(belt=belt, roof=roof, W=W, front=front, rear=rear, posts=posts, base=base, knob=knob, **kw); deck = deck or belt; mid = (F + R) / 2; tr = tail + (.45 if deck < belt - .01 or not hatch else .0)
    wide = curve([(tail, W * .95), (R, W), (mid, W * .985), (F, W), (nose, W * .93)]); sect = curve([(0, .92), (.14, .975), (.42, .99), (.72, 1), (.86, .985), (1, .985 - shoulder)])
    T = [(nose, hood - wedge), (nose - .35, hood), (front[0] + .02, cowl), (front[0] - .35, belt), (rear[0] + .3, belt)] + ([(rear[0] - .02, deck), (tail, deck - .03)] if rear[0] - tail > .15 else [(tail, belt - .02)])
    body = c.shell('paint', curve([(base, nose - .07), (base + .18, nose), ((base + hood) / 2 + .08, nose - .005), (hood, nose - rake)]), curve([(base, tail + .08), (base + .2, tail), (deck - .15, tail + .02), (deck, tail + .05)]), line(T), wide, sect, base, .07, nround, .11, .025, n=32, rfil=.05); top = cabin(c, D); c.solid = [body, top]
    seal(c, D, body, F, R, r, tyre, .045, flare, style, rim, wheel); glass(c, D); sill = sill or base + .09
    gaps = gaps or [(front[0] - .22, posts[0]), (posts[0], posts[1] if len(posts) > 1 and posts[1] > R - .1 else R + r + .16)]; doors(c, D, gaps, sill, fuel=R - .1)
    c.lay('side', rect(R + r + .06, base + .012, F - r - .06, base + .07), clad or 'plastic', .014, .02)
    h = hood - wedge
    if grille: grille(c, h, W, base)
    if lamp: lamp(c, h, W, base)
    hw = W * .8; c.seam('top', [(-hw, nose - .2), (-hw * 1.02, front[0] - .02)], both=False); c.seam('top', [(hw, nose - .2), (hw * 1.02, front[0] - .02)], both=False); c.seam('top', [(-hw, nose - .2), (-hw * .5, nose - .115), (hw * .5, nose - .115), (hw, nose - .2)])
    if tl: tl(c, deck, W, base)
    if hatch: c.seam('rear', [(-W * .72, belt), (-W * .7, base + .33), (W * .7, base + .33), (W * .72, belt)])
    else: c.seam('rear', [(-W * .66, deck - .06), (-W * .64, base + .34), (W * .64, base + .34), (W * .66, deck - .06)]); 
    c.plates(plate[0] or base + .22, plate[1] or (base + deck) / 2 + .02); c.mirror(front[0] - .34, belt + .06 + mirrorz, W * .955 - .02, 1, 'paint' if knob == 'paint' else 'black'); under(c, D, F, R, r, nose, tail, W)
    if rails:
        for s in (1, -1): x = s * W * .955 * (D.get('tum', .84) - .045); c.tube(rails, [(x, front[1] - .12, roof - .03), (x, front[1] - .2, roof + .045), (x, rear[1] + .22, roof + .035), (x, rear[1] + .12, roof - .035)], .017, 5)
    return D, body, top
def slats(z0, z1, w, n, mat='chrome', ring=None, w2=None, r=.03, t=.012):
    def f(c, h, W, base):
        a, b = h + z0, h + z1; P = [(-(w2 or w), a), (w2 or w, a), (w, b), (-w, b)]
        if ring: c.lay('front', fillet([(x * 1.05, z + (.018 if z == b else -.018)) for x, z in P], r), ring, .012, .02)
        c.lay('front', fillet(P, r), 'black', .016, .01)
        for i in range(n): z = a + (b - a) * (i + .5) / n; q = (w2 or w) + (w - (w2 or w)) * (i + .5) / n - .02; c.lay('front', rect(-q, z - t, q, z + t), mat, .026, .012)
    return f
def low(c, base, W, w=.62, z=(.07, .16), fog=.72, mat='black'):
    """The lower intake and fog lamps."""
    c.lay('front', fillet([(-w, base + z[0]), (w, base + z[0]), (w * .9, base + z[1]), (-w * .9, base + z[1])], .025), mat, .006)
    if fog:
        for s in (1, -1): c.lay('front', fillet(flip(rect(fog - .07, base + z[0] + .01, fog + .07, base + z[1]), s), .02), 'black', .006); c.lay('front', fillet(flip(rect(fog - .035, base + z[0] + .025, fog + .035, base + z[1] - .015), s), .02), 'lamp', .009)
def tails(P, rev=None, amb=None, mat='red'):
    def f(c, deck, W, base):
        for s in (1, -1):
            c.lay('rear', fillet(flip([(x * W, deck + z) for x, z in P], s), .018), mat, .010, .012)
            if rev: c.lay('rear', flip([(x * W, deck + z) for x, z in rev], s), 'lamp', .013)
            if amb: c.lay('rear', flip([(x * W, deck + z) for x, z in amb], s), 'amber', .013)
    return f

@car
def car2(c):  # crossover
    def face(c, h, W, b):
        slats(-.30, -.10, .40, 3, 'black', 'chrome', .34)(c, h, W, b); low(c, b, W, .5, (.06, .17), .70); lamps(c, [(.46, h - .19), (.80, h - .15), (.90, h - .03), (.82, h - .025), (.47, h - .115)])
        c.lay('front', rect(-.7, b + .015, .7, b + .05), 'plastic', .012, .01)
    D, body, top = modern(c, 1.33, -1.33, .35, 2.22, -2.18, .92, .26, .98, 1.07, 1.10, 1.66, (.98, .12), (-2.05, -1.62), posts=(-.12, -1.02), style='split', flare='plastic', grille=face, tl=tails([(.52, -.16), (.96, -.20), (.97, -.05), (.52, -.08)], [(.55, -.145), (.66, -.155), (.66, -.09), (.55, -.09)]), rails='black', clad='plastic', kick=.09, fi=.2, ri=.2, tum=.82)
    c.lay('rear', rect(-.66, .30, .66, .44), 'plastic', .006, .0); c.lay('top', fillet(rect(-.42, -.95, .42, -.05), .06), 'glass', .003)


@car
def sedan(c):  # a family sedan of the late nineties
    def face(c, h, W, b): slats(-.17, -.06, .34, 3, 'black', 'chrome')(c, h, W, b); low(c, b, W, .5); lamps(c, [(.42, h - .18), (.80, h - .16), (.86, h - .05), (.42, h - .05)], [(.80, h - .155), (.88, h - .15), (.88, h - .06), (.85, h - .06)])
    D, *_ = modern(c, 1.36, -1.34, .315, 2.33, -2.36, .885, .23, .80, .92, .935, 1.42, (1.0, .22), (-1.62, -1.0), deck=.95, posts=(-.10, -1.02), hatch=False, style='ten', grille=face, tl=tails([(.48, -.20), (.97, -.21), (.97, -.05), (.48, -.04)], [(.50, -.18), (.64, -.18), (.64, -.12), (.50, -.12)], [(.66, -.18), (.93, -.19), (.93, -.13), (.66, -.12)]), hip=True)
    c.lay('side', rect(-.82, .50, .82, .54), 'paint', .012, .012)

@car
def taxi(c):  # the family sedan in the colours of the town's cab company: yellow, a dark band with checks, a lit sign on the roof
    MATS['paint'] = ((.93, .55, .03), .28, .1); sedan(c); d = 'navy'; MATS[d] = ((.008, .032, .045), .3, .1)
    c.lay('side', rect(.92, .60, -.98, .84), d, .0032); [c.lay('side', rect(.90 - k * .115, .845 + (k % 2) * .035, .785 - k * .115, .88 + (k % 2) * .035), 'black', .0032) for k in range(16)]
    c.words('side', (-.04, .72), .17, 'CAB-EZON', '#f6c02c', '#17323b', .006); c.words('rear', (0, .84), .09, 'TAXI', '#081f2b', '#f0a81e', .006)
    MATS['sign'] = ((.95, .42, .04), .15, .1); c.box('black', (-.36, -.42, 1.39), (.36, -.16, 1.45), .01); sign = c.box('sign', (-.33, -.40, 1.45), (.33, -.18, 1.61), .02)
    body, c.solid, c.tree = c.solid, [sign], None; [c.words(v, (0, 1.53), .115, 'TAXI', '#14181a', '#f6b52e', .004, reach=9) for v in ('front', 'rear')]; c.solid, c.tree = body, None

@car
def sedan2(c):  # a big old boxy one
    def face(c, h, W, b):
        slats(-.24, -.04, .34, 5, 'chrome', 'chrome', None, .01, .006)(c, h, W, b); lamps(c, [(.42, h - .20), (.61, h - .20), (.61, h - .06), (.42, h - .06)], None, 'lamp', 'chrome'); lamps(c, [(.63, h - .20), (.82, h - .20), (.82, h - .06), (.63, h - .06)], [(.84, h - .20), (.92, h - .20), (.92, h - .06), (.84, h - .06)], 'lamp', 'chrome')
        c.lay('front', fillet(rect(-.95, b + .10, .95, b + .27), .03), 'chrome', .075, .10); c.lay('front', rect(-.93, b + .17, .93, b + .20), 'black', .081, .006)
    D, *_ = modern(c, 1.50, -1.46, .335, 2.62, -2.72, .97, .24, .86, .94, .945, 1.42, (.86, .22), (-1.72, -1.36), deck=.94, posts=(-.22, -1.10), hatch=False, style='steel', wheel='chrome', rim=.62, grille=face, nround=.12, tround=.12, wedge=.0, rake=.0, knob='chrome', tl=tails([(.36, -.24), (.95, -.24), (.95, -.08), (.36, -.08)], [(.38, -.21), (.50, -.21), (.50, -.11), (.38, -.11)]), ri=.36, tum=.86, dark=False, corner=.12, plate=(None, .44), shoulder=.015)
    c.lay('rear', fillet(rect(-.95, .34, .95, .51), .03), 'chrome', .075, .10); c.lay('rear', rect(-.93, .41, .93, .44), 'black', .081, .006); c.lay('side', rect(2.3, .56, -2.4, .585), 'chrome', .008, .006); c.seam('side', [(.80, .985), (.24, 1.30), (-1.30, 1.30)], .014, 'chrome', .005)

@car
def wagon(c):  # the square wagon every ski hill has
    def face(c, h, W, b):
        slats(-.21, -.05, .33, 7, 'black', 'chrome', None, .01, .005)(c, h, W, b); lamps(c, [(.37, h - .20), (.74, h - .20), (.74, h - .06), (.37, h - .06)], [(.77, h - .20), (.88, h - .20), (.88, h - .06), (.77, h - .06)]); c.lay('front', fillet(rect(-.9, b + .12, .9, b + .27), .03), 'plastic', .06, .09)
    D, *_ = modern(c, 1.42, -1.34, .325, 2.32, -2.42, .87, .25, .86, .95, .955, 1.46, (.90, .28), (-2.38, -2.20), posts=(-.12, -1.02), style='ten', grille=face, nround=.14, tround=.13, wedge=.0, rake=.01, knob='plastic', rails='black', tl=tails([(.70, -.36), (.97, -.36), (.97, -.02), (.70, -.02)], [(.72, -.16), (.94, -.16), (.94, -.10), (.72, -.10)], [(.72, -.09), (.94, -.09), (.94, -.04), (.72, -.04)]), corner=.14, ri=.10, tum=.87, shoulder=.02, plate=(None, .62))
    c.lay('rear', fillet(rect(-.9, .37, .9, .52), .03), 'plastic', .06, .09); c.lay('side', rect(2.0, .56, -2.1, .60), 'plastic', .010, .01)

@car
def hatch(c):  # a small three-door
    def face(c, h, W, b): c.lay('front', fillet(rect(-.30, h - .13, .30, h - .07), .02), 'black', .005); low(c, b, W, .5, (.08, .17), 0); lamps(c, [(.40, h - .19), (.74, h - .16), (.80, h - .05), (.42, h - .08)], [(.75, h - .155), (.82, h - .14), (.84, h - .06), (.80, h - .06)])
    modern(c, 1.20, -1.18, .29, 1.98, -1.86, .84, .22, .78, .90, .92, 1.38, (.92, .20), (-1.72, -1.28), posts=(-.42,), gaps=[(.70, -.44)], style='steel', rim=.62, grille=face, tl=tails([(.66, -.28), (.98, -.28), (.98, -.02), (.72, -.02)], [(.70, -.17), (.92, -.17), (.92, -.12), (.70, -.12)]), hip=False, knob='black', kick=.05, ri=.22, plate=(None, .50))

@car
def hatch2(c):  # a new one
    def face(c, h, W, b): slats(-.33, -.17, .40, 2, 'black', None, .30)(c, h, W, b); low(c, b, W, .42, (.05, .12), .66); lamps(c, [(.42, h - .19), (.76, h - .15), (.88, h - .01), (.80, h - .01), (.44, h - .11)]); c.seam('front', [(-.45, h - .13), (.45, h - .13)], .012, 'chrome', .006)
    modern(c, 1.27, -1.27, .325, 2.06, -1.98, .88, .22, .90, 1.02, 1.03, 1.50, (1.02, .16), (-1.90, -1.42), posts=(-.12, -.98), style='split', grille=face, tl=tails([(.62, -.20), (.97, -.24), (.98, -.02), (.72, -.03)], [(.66, -.16), (.80, -.17), (.80, -.12), (.68, -.11)]), kick=.12, fi=.24, ri=.24, tum=.80, rake=.12, wedge=.09, plate=(None, .66))

@car
def compact(c):  # a small old four-door
    def face(c, h, W, b): slats(-.17, -.07, .36, 3, 'black', None, None, .01, .006)(c, h, W, b); lamps(c, [(.39, h - .18), (.70, h - .18), (.70, h - .06), (.39, h - .06)], [(.72, h - .18), (.84, h - .18), (.84, h - .06), (.72, h - .06)]); c.lay('front', fillet(rect(-.84, b + .10, .84, b + .25), .03), 'black', .05, .08)
    modern(c, 1.22, -1.22, .29, 2.08, -2.12, .82, .23, .80, .90, .91, 1.37, (.88, .24), (-1.50, -1.02), deck=.93, posts=(-.12, -.98), hatch=False, style='steel', rim=.62, grille=face, nround=.16, tround=.16, wedge=.02, rake=.03, knob='black', tl=tails([(.44, -.21), (.96, -.21), (.96, -.06), (.44, -.06)], [(.46, -.19), (.58, -.19), (.58, -.08), (.46, -.08)], [(.80, -.19), (.93, -.19), (.93, -.08), (.80, -.08)]), ri=.22, plate=(None, .50))
    c.lay('rear', fillet(rect(-.84, .33, .84, .47), .03), 'black', .05, .08)

@car
def car0(c):  # an electric city car
    def face(c, h, W, b):
        low(c, b, W, .5, (.05, .15), 0); c.lay('front', fillet(rect(-.70, h - .20, .70, h - .06), .06), 'black', .006); lamps(c, fillet(rect(.44, h - .185, .66, h - .075), .05), None, 'lamp', None, .012); c.seam('front', [(-.42, h - .13), (.42, h - .13)], .014, 'lamp', .012)
    modern(c, 1.24, -1.24, .32, 1.90, -1.86, .86, .24, .94, 1.04, 1.03, 1.56, (1.18, .42), (-1.80, -1.62), posts=(-.05, -.95), style='five', grille=face, tl=tails([(-.0, -.14), (.90, -.14), (.90, -.04), (-.0, -.04)]), kick=.06, fi=.26, ri=.16, tum=.86, nround=.40, tround=.36, rake=.10, plate=(None, .62), clad='plastic')

@car
def car1(c):  # a coupe
    def face(c, h, W, b): slats(-.19, -.10, .30, 1, 'black', None)(c, h, W, b); low(c, b, W, .56, (.06, .18), 0); lamps(c, [(.44, h - .20), (.80, h - .17), (.88, h - .06), (.48, h - .11)])
    modern(c, 1.32, -1.28, .325, 2.22, -2.18, .90, .19, .78, .90, .91, 1.31, (.88, .06), (-1.74, -.86), deck=.96, posts=(-.62,), gaps=[(.62, -.66)], hatch=False, style='split', tyre=.24, grille=face, tl=tails([(.40, -.19), (.96, -.19), (.96, -.08), (.40, -.08)], [(.43, -.165), (.55, -.165), (.55, -.105), (.43, -.105)]), hip=False, ri=.34, fi=.2, tum=.80, rake=.12, wedge=.08, plate=(.32, .50))
    c.box('paint', (-.72, -2.16, 1.03), (.72, -1.96, 1.055), .01); [c.box('paint', (s * .55 - .03, -2.10, .92), (s * .55 + .03, -2.02, 1.04)) for s in (1, -1)]

@car
def car3(c):  # a minivan
    def face(c, h, W, b): slats(-.28, -.12, .36, 3, 'chrome', None, .30)(c, h, W, b); low(c, b, W, .52, (.06, .16), .74); lamps(c, [(.42, h - .24), (.80, h - .20), (.92, h - .02), (.80, h - .02), (.44, h - .13)], [(.86, h - .16), (.93, h - .12), (.94, h - .04), (.90, h - .05)])
    D, *_ = modern(c, 1.55, -1.50, .345, 2.48, -2.60, .98, .22, 1.0, 1.10, 1.10, 1.76, (1.42, .52), (-2.55, -2.34), posts=(.22, -.86), gaps=[(1.12, .22), (.20, -.86)], style='ten', grille=face, tl=tails([(.78, -.34), (.98, -.34), (.98, .02), (.80, .02)], [(.81, -.14), (.95, -.14), (.95, -.07), (.81, -.07)]), hip=False, fi=.26, ri=.12, tum=.86, rake=.14, wedge=.10, rails='black', plate=(None, .72))
    c.seam('side', [(-.90, 1.02), (-2.42, 1.02)], .012, 'gap')

@car
def car4(c):  # a square off-roader
    W, F, R, r = .86, 1.22, -1.22, .40; D = dict(belt=1.18, roof=1.80, W=W, front=(.74, .52), rear=(-1.88, -1.84), posts=(-.12, -.92), base=.44, tum=.92, fil=.05, corner=.08, bow=.02, dark=False, head=.12, fi=.09, ri=.09, post=.045, knob='black')
    body = c.shell('paint', line([(0, 1.86)]), line([(0, -1.90)]), line([(1.86, 1.06), (.80, 1.12), (.76, 1.18), (-1.9, 1.18)]), line([(1.86, .66), (.75, .72), (.70, W), (-1.9, W)]), line([(0, .98), (.3, 1), (1, .99)]), .44, .035, .06, .02, .015, n=26); top = cabin(c, D); c.solid = [body, top]
    c.arches(body, .76, F, R, r, .07, .42, None); c.wheels(.79, F, R, r, .26, .58, 'five'); glass(c, D); doors(c, D, [(.68, -.12), (-.14, -.94)], .52)
    for s in (1, -1):  # square wings over the wheels
        for y in (F, R): c.tube('plastic', [(s * .84, y - .62, .56), (s * .84, y - .42, .88), (s * .84, y + .42, .88), (s * .84, y + .62, .60)], .085, 6)
        c.lay('rear', flip(rect(.70, .74, .82, .98), s), 'red', .03, .03); c.tube('black', [(s * .84, .60, .42), (s * .84, -.60, .42)], .035); c.box('amber', (s * .80 - .05, 1.80, .84), (s * .80 + .05, 1.86, .90))
    c.lay('front', fillet(rect(-.63, .76, .63, 1.02), .04), 'black', .012, .02); [c.lay('front', rect(-.36, z, .36, z + .03), 'steel', .024, .012) for z in (.80, .87, .94)]
    for s in (1, -1): c.lay('front', fillet(flip(rect(.41, .80, .59, .98), s), .03), 'lamp', .022, .01)
    c.box('black', (-.80, 1.92, .50), (.80, 2.06, .66), .02); c.box('black', (-.78, -2.04, .50), (.78, -1.92, .66), .02); c.tube('black', [(-.34, 2.02, .62), (-.30, 2.08, .92), (.30, 2.08, .92), (.34, 2.02, .62)], .025); c.box('gap', (-.5, -1.6, .34), (.5, 1.95, .52)); c.cyl('rubber', (.05, -2.04, .98), .37, .24, 20, 1); c.cyl('steel', (.05, -2.15, .98), .2, .05, 14, 1); c.mirror(.62, 1.26, W - .02, 1, 'black', True); c.plates(None, None); c.seam('top', [(-.66, .82), (.66, .82)], .012); c.lay('front', rect(-.66, 1.24, .66, 1.26), 'black', .01)
    c.tube('black', [(-.55, .50, 1.82), (-.55, -1.7, 1.84)], .018); c.tube('black', [(.55, .50, 1.82), (.55, -1.7, 1.84)], .018)

@car
def car5(c):  # a smaller pickup with a canopy over the bed, for a dog and the camping gear
    F, R, r, W, nose, tail = 1.62, -1.62, .37, .92, 2.44, -2.86; pick(c, F, R, r, (1.02, -.86), nose, tail, W, 1.06, 1.14, 1.72, 1.16)
    D = dict(belt=1.14, roof=1.72, W=W * .99, front=(1.00, .22), rear=(-.86, -.80), posts=(-.10,), fi=.16, ri=.10, tum=.84, knob='black'); glass(c, D, True); doors(c, dict(D, hip=False), [(.92, -.10), (-.12, -.86)], .50)
    can = c.shell('white', line([(1.1, -.98), (1.72, -1.02)]), line([(1.1, tail + .02), (1.72, tail + .22)]), lambda y: 1.73, lambda y: W * .955, line([(0, 1), (1, .88)]), 1.17, .07, .08, .02, .03, n=10, rows=4); c.solid += [can]; c.tree = None
    c.lay('side', fillet(rect(-1.16, 1.28, -2.62, 1.58), .06), 'glass', .006); c.lay('rear', fillet(rect(-.62, 1.28, .62, 1.62), .06), 'glass', .006); c.seam('side', [(-.93, 1.16), (-.93, .5)])
    h = 1.05; slats(-.30, -.10, .50, 4, 'black', 'chrome')(c, h, W, .46); lamps(c, [(.56, h - .28), (.86, h - .26), (.88, h - .09), (.56, h - .09)], [(.80, h - .26), (.89, h - .25), (.90, h - .11), (.82, h - .1)]); c.lay('front', fillet(rect(-.9, .50, .9, .66), .03), 'chrome', .05, .08); c.lay('rear', fillet(rect(-.9, .50, .9, .66), .03), 'chrome', .08, .11)
    for s in (1, -1): c.lay('rear', fillet(flip(rect(.74, .78, .89, 1.12), s), .015), 'red', .012, .02); c.lay('rear', flip(rect(.755, .86, .875, .92), s), 'lamp', .016); c.seam('rear', [(s * .72, .70), (s * .72, 1.14)], both=False)
    c.plates(.58, .58); c.mirror(.80, 1.20, W * .93, 1, 'black'); c.wheels(W - .13, F, R, r, .25, .62, 'six'); c.box('gap', (-.7, tail + .3, .3), (.7, nose - .35, .5)); c.seam('top', [(-.76, 2.3), (-.80, 1.1)], both=False); c.seam('top', [(.76, 2.3), (.80, 1.1)], both=False)

@car
def car6(c):  # a tired sedan: one wing and the bonnet from another car, no hubcaps
    def face(c, h, W, b): slats(-.17, -.06, .30, 3, 'black', None)(c, h, W, b); low(c, b, W, .5, (.07, .16), 0); lamps(c, [(.36, h - .17), (.76, h - .17), (.82, h - .05), (.36, h - .05)], [(.77, h - .16), (.86, h - .15), (.86, h - .06), (.82, h - .06)])
    modern(c, 1.33, -1.33, .305, 2.24, -2.30, .87, .22, .80, .92, .93, 1.41, (.95, .22), (-1.60, -1.02), deck=.95, posts=(-.12, -1.02), hatch=False, style='steel', wheel='steel', rim=.62, grille=face, nround=.3, knob='black', tl=tails([(.52, -.22), (.97, -.22), (.97, -.04), (.56, -.04)], [(.56, -.20), (.68, -.20), (.68, -.14), (.58, -.14)]))
    c.lay('front', [(.10, .24), (.88, .24), (.88, .42), (.16, .42)], 'plastic', .005); c.lay('side', [(-1.7, .30), (-1.75, .52), (-2.05, .50), (-2.2, .32)], 'tan', .003); c.lay('top', [(-.66, 1.15), (.66, 1.15), (.62, 2.0), (-.62, 2.0)], 'steel', .003)

@car
def car7(c):  # a small roadster with its roof down
    F, R, r, W, nose, tail = 1.17, -1.17, .305, .86, 1.98, -1.98
    body = c.shell('paint', curve([(.2, nose - .1), (.38, nose), (.60, nose - .05), (.75, nose - .22)]), curve([(.2, tail + .1), (.4, tail), (.8, tail + .06)]), curve([(nose, .60), (1.5, .72), (.7, .84), (.5, .86), (-.7, .88), (-1.2, .89), (tail, .82)]), curve([(tail, W * .93), (R, W), (0, W * .95), (F, W), (nose, W * .85)]), curve([(0, .90), (.3, .98), (.7, 1), (1, .95)]), .18, .10, .55, .12, .02, n=32); c.solid = [body]
    c.cut(body, c.box('seat', (-.62, -.86, .46), (.62, .42, 1.2), .05)); c.arches(body, W - .12, F, R, r, .045, .34); c.wheels(W - .115, F, R, r, .22, .7, 'five')
    for s in (1, -1):
        c.box('tan', (s * .31 - .22, -.55, .40), (s * .31 + .22, -.02, .56), .06); c.box('tan', (s * .31 - .21, -.80, .5), (s * .31 + .21, -.62, 1.0), .07); c.tube('chrome', [(s * .31 - .15, -.88, .82), (s * .31 - .13, -.90, 1.08), (s * .31 + .13, -.90, 1.08), (s * .31 + .15, -.88, .82)], .02); lamps(c, fillet([(.44, .50), (.74, .53), (.76, .66), (.50, .67)] if s > 0 else [(.44, .50), (.74, .53), (.76, .66), (.50, .67)], .05), None) if s > 0 else None
        c.lay('rear', fillet(flip(rect(.42, .58, .74, .72), s), .06), 'red', .008); c.lay('rear', fillet(flip(rect(.45, .61, .54, .69), s), .02), 'lamp', .012)
    fw = [(-.62, .52, .84), (-.56, .18, 1.16), (.56, .18, 1.16), (.62, .52, .84)]; c.tube('black', fw, .018); bm = bmesh.new(); v = [bm.verts.new(p) for p in fw]; bm.faces.new(v); bm.faces.new([bm.verts.new((x, y - .008, z)) for x, y, z in fw][::-1]); c.add(bm, 'glass'); c.box('black', (-.6, .30, .70), (.6, .46, .86), .04); c.cyl('black', (-.31, .22, .82), .16, .03, 14, 1)
    c.lay('front', fillet([(-.36, .26), (.36, .26), (.30, .40), (-.30, .40)], .05), 'black', .005); c.doors = None; c.seam('side', [(.50, .87), (.46, .30), (-.50, .30), (-.56, .87)]); c.lay('side', fillet(rect(-.48, .70, -.34, .735), .015), 'chrome', .014, .012); c.seam('top', [(-.62, .75), (-.50, 1.62), (.50, 1.62), (.62, .75)]); c.seam('rear', [(-.5, .84), (-.46, .74), (.46, .74), (.5, .84)]); c.plates(.30, .46); c.mirror(.44, .92, W * .9, .8); c.box('gap', (-.5, tail + .3, .15), (.5, nose - .4, .24)); c.tube('chrome', [(.4, -1.7, .24), (.4, -2.0, .24)], .035)

def suv(c, police=False):
    def face(c, h, W, b):
        slats(-.36, -.10, .50, 4, 'black' if police else 'chrome', 'black' if police else 'chrome')(c, h, W, b); low(c, b, W, .60, (.05, .15), .80, 'plastic'); lamps(c, [(.55, h - .30), (.88, h - .28), (.93, h - .10), (.56, h - .10)], None if police else [(.89, h - .27), (.95, h - .26), (.96, h - .12), (.92, h - .11)])
    return modern(c, 1.52, -1.50, .395, 2.45, -2.55, .985, .32, 1.06, 1.16, 1.18, 1.84, (1.12, .38), (-2.48, -2.20), posts=(-.02, -.98), style='steel' if police else 'six', wheel='steel' if police else 'alloy', rim=.62, tyre=.27, flare='black' if police else None, grille=face, tl=tails([(.74, -.36), (.98, -.36), (.98, -.02), (.76, -.02)], [(.78, -.22), (.94, -.22), (.94, -.15), (.78, -.15)]), nround=.26, tround=.24, fi=.18, ri=.14, tum=.87, rake=.07, wedge=.04, rails=None if police else 'chrome', plate=(.50, .80), knob='black' if police else 'paint', shoulder=.02)
@car
def car8(c): suv(c); c.tube('black', [(.99, 1.0, .33), (.99, -1.0, .33)], .035); c.tube('black', [(-.99, 1.0, .33), (-.99, -1.0, .33)], .035)
@car
def police(c):
    MATS['paint'] = ((.80, .81, .82), .28, .15); suv(c, True); d = 'navy'; MATS[d] = ((.012, .03, .08), .3, .1)
    # a dark sash that climbs like the ridge in the game's name, not any department's own marking
    c.lay('side', [(2.30, .62), (.95, .62), (.40, .78), (-.45, .70), (-1.0, 1.02), (-2.35, 1.13), (-2.35, .98), (-1.0, .87), (-.45, .56), (.40, .64), (.95, .46), (2.30, .46)], d, .0032); c.lay('top', [(-.75, 1.05), (.75, 1.05), (.72, 2.28), (-.72, 2.28)], d, .003)
    c.words('side', (-.05, .97), .17, 'POLICE', '#0b1f3f', '#e7e8e9', .005); c.words('rear', (0, 1.08), .12, 'POLICE', '#0b1f3f', '#e7e8e9', .006)
    c.box('black', (-.60, -.10, 1.86), (.60, .14, 1.90), .01); c.box('blue', (.06, -.11, 1.90), (.62, .15, 1.985), .03); c.box('red', (-.62, -.11, 1.90), (-.06, .15, 1.985), .03); c.box('lamp', (-.06, -.09, 1.90), (.06, .13, 1.975), .01)
    for s in (1, -1): c.tube('black', [(s * .34, 2.50, .42), (s * .34, 2.62, .60), (s * .32, 2.62, .98)], .028); c.cyl('chrome', (s * 1.02, .92, 1.30), .06, .05, 12, 1)
    for z in (.62, .94): c.tube('black', [(-.62, 2.58, z), (.62, 2.58, z)], .025)

@car
def car9(c):  # a long estate with a box on the roof
    def face(c, h, W, b): slats(-.25, -.10, .36, 3, 'black', 'chrome', .32)(c, h, W, b); low(c, b, W, .5, (.06, .15), .70); lamps(c, [(.42, h - .22), (.78, h - .19), (.89, h - .05), (.80, h - .04), (.43, h - .10)])
    modern(c, 1.38, -1.36, .33, 2.30, -2.42, .895, .23, .86, .97, .98, 1.47, (1.02, .20), (-2.32, -1.95), posts=(-.12, -1.04), style='six', grille=face, tl=tails([(.62, -.22), (.97, -.25), (.97, -.02), (.70, -.03)], [(.66, -.18), (.78, -.19), (.78, -.13), (.67, -.12)]), kick=.04, ri=.2, tum=.82, flare='plastic', clad='plastic', rails='black', plate=(None, .62))
    c.shell('black', curve([(1.52, .35), (1.70, .12)]), line([(0, -1.55)]), lambda y: 1.80, lambda y: .36, line([(0, .9), (.4, 1), (1, .9)]), 1.55, .08, .3, .05, .02, n=8, rows=3)
    for y in (.0, -1.2): c.box('black', (-.68, y - .03, 1.515), (.68, y + .03, 1.55))

@car
def van(c):  # a tall work van
    W, F, R, r, nose, tail = .99, 1.78, -1.62, .36, 2.70, -2.86; belt, z = 1.28, 2.36
    body = c.shell('paint', curve([(.3, nose - .06), (.5, nose), (.95, nose - .04), (1.22, nose - .34), (1.32, nose - .56), (1.95, nose - 1.22), (2.4, nose - 1.70)]), line([(0, tail), (2.4, tail + .05)]), curve([(nose, z - .1), (nose - 1.6, z), (tail, z - .02)]), curve([(tail, W * .97), (tail + .6, W), (F, W), (nose, W * .92)]), curve([(0, .94), (.1, .985), (.45, 1), (.7, .97), (1, .90)]), .28, .10, .34, .10, .03, n=34, rows=16); c.solid = [body]
    c.arches(body, W - .14, F, R, r, .05, .4, 'plastic'); c.wheels(W - .13, F, R, r, .23, .62, 'steel', 'steel')
    c.lay('front', fillet([(-.86, 1.30), (.86, 1.30), (.76, 2.00), (-.76, 2.00)], .08), 'glass', .004); c.lay('side', fillet([(1.86, 1.30), (1.28, 1.88), (.86, 1.90), (.86, 1.30)], .04), 'glass', .004)
    for q in ([(1.92, 1.28), (1.98, .95), (1.90, .42), (.80, .42), (.80, 1.98), (1.22, 1.96), (1.92, 1.28)], [(.76, .42), (-.62, .42), (-.62, 2.05), (.76, 2.05)]): c.seam('side', q)
    c.seam('side', [(-.62, 1.24), (-2.6, 1.24)], .014, 'black'); c.lay('side', rect(1.25, .56, -1.1, .64), 'plastic', .012, .012); c.lay('side', rect(1.25, .30, -1.08, .38), 'plastic', .012, .02)
    for y in (.86, .56): c.lay('side', fillet(rect(y, 1.08, y + .16, 1.13), .016), 'black', .02, .02)
    slats(-.24, -.06, .46, 2, 'plastic', None)(c, 1.02, W, .28); low(c, .30, W, .6, (.03, .20), .80, 'plastic'); lamps(c, [(.56, .80), (.86, .84), (.92, 1.10), (.82, 1.12), (.58, .98)]); c.seam('front', [(-.80, 1.12), (.80, 1.12)], .008)
    for s in (1, -1): c.lay('rear', fillet(flip(rect(.86, .85, .955, 1.35), s), .02), 'red', .012, .02); c.lay('rear', flip(rect(.87, 1.0, .945, 1.08), s), 'lamp', .016); c.lay('rear', fillet(flip(rect(.12, 1.42, .72, 2.0), s), .05), 'glass', .004)
    c.seam('rear', [(0, .5), (0, 2.2)]); c.seam('rear', [(-.83, .5), (-.83, 2.2), (.83, 2.2), (.83, .5)], closed=True); c.lay('rear', rect(-.9, .30, .9, .46), 'plastic', .04, .06); c.lay('rear', rect(.05, 1.10, .10, 1.32), 'black', .02, .02); c.plates(.50, .74); c.mirror(1.62, 1.46, W - .02, 1.25, 'black', True); c.box('gap', (-.7, tail + .3, .2), (.7, nose - .4, .34))
    for y in (.4, -.8, -2.0): c.tube('steel', [(-.80, y, 2.36), (-.80, y, 2.45), (.80, y, 2.45), (.80, y, 2.36)], .018, 5)
    c.box('steel', (-.55, -2.5, 2.46), (-.47, .7, 2.52)); c.box('steel', (-.17, -2.5, 2.46), (-.09, .7, 2.52)); [c.box('steel', (-.5, y, 2.47), (-.12, y + .035, 2.51)) for y in [-2.3 + .32 * k for k in range(10)]]

def cabover(c, W, F, R, r, nose, cabrear, tail, roof=2.18, mat='paint', dual=True):
    """The front of a medium truck: a short hood and a cab, on a frame."""
    c.box('black', (-.42, tail + .1, .52), (.42, nose - .7, .74)); c.tube('steel', [(-.4, R, r), (.4, R, r)], .1); D = dict(belt=1.42, roof=roof, W=W, front=(nose - .92, nose - 1.42), rear=(cabrear, cabrear + .05), posts=(), base=.5, tum=.88, fi=.18, ri=.12, dark=False, knob='black', hip=False)
    body = c.shell(mat, curve([(.5, nose - .03), (.7, nose), (1.0, nose - .01), (1.22, nose - .08)]), line([(0, cabrear)]), line([(nose, 1.20), (nose - .4, 1.27), (nose - .9, 1.36), (nose - 1.1, 1.42), (cabrear, 1.42)]), curve([(cabrear, W), (F, W), (nose, W * .93)]), curve([(0, .96), (.2, 1), (.8, .99), (1, .96)]), .5, .07, .28, .07, .02, n=26); top = cabin(c, D); c.solid = [body, top]
    c.arches(body, W - .13, F, F, r, .07, .46, 'black'); glass(c, D, False); doors(c, D, [(nose - 1.10, cabrear + .16)], .62); c.mirror(nose - 1.18, 1.62, W - .02, 1.5, 'black', True)
    slats(-.36, -.10, .52, 4, 'chrome', 'black')(c, 1.20, W, .5); lamps(c, [(.60, .88), (.88, .90), (.90, 1.10), (.60, 1.10)], [(.88, .91), (.94, .92), (.94, 1.08), (.90, 1.08)]); c.lay('front', fillet(rect(-.93, .54, .93, .74), .04), 'chrome', .07, .10); c.plates(.64, None)
    c.box('steel', (W - .55, cabrear + .05, .46), (W - .05, F - r - .25, .60), .03); c.box('steel', (-W + .05, cabrear + .05, .46), (-W + .55, F - r - .25, .60), .03); c.wheels(W - .10, F, R, r, .26, .6, 'steel', 'white')
    if dual:
        for s in (1, -1): c.cyl('rubber', (s * (W - .40), R, r), r, .22, 18)
    return D

@car
def boxtruck(c, livery=True):  # a moving truck
    W, F, R, r, nose, tail = 1.0, 2.05, -1.75, .40, 2.95, -3.55; cabover(c, W, F, R, r, nose, .92, tail)
    B = c.box('white', (-1.16, tail + .02, .98), (1.16, .80, 3.02), .03, 1); c.solid = [B]; c.tree = None
    for s in (1, -1):
        for z in (1.0, 2.98): c.tube('steel', [(s * 1.165, tail + .03, z), (s * 1.165, .79, z)], .03, 5)
        for y in (tail + .03, .79): c.tube('steel', [(s * 1.16, y, .98), (s * 1.16, y, 3.0)], .03, 5)
        c.box('black', (s * 1.0 - .13, R - .72, .42), (s * 1.0 + .13, R - .68, .95)); c.box('red', (s * 1.0 - .08, tail - .01, .78), (s * 1.0 + .08, tail + .03, .90)); c.box('amber', (s * 1.12 - .04, .76, 2.86), (s * 1.12 + .04, .83, 2.92))
    if livery: c.lay('side', [(.78, 1.35), (.78, 1.75), (-.6, 2.35), (-1.6, 1.95), (-2.4, 2.2), (-3.4, 1.7), (-3.4, 1.35)], 'paint', .004); c.lay('side', [(.78, 1.22), (.78, 1.30), (-3.4, 1.30), (-3.4, 1.22)], 'sockeye', .004)
    for z in [1.1 + .3 * k for k in range(6)]: c.seam('rear', [(-1.05, z), (1.05, z)], .014)
    c.seam('rear', [(-1.05, 1.02), (-1.05, 2.86), (1.05, 2.86), (1.05, 1.02)], .02, closed=True); c.box('black', (-1.1, tail - .06, .55), (1.1, tail + .04, .68)); c.box('plate', (-.15, tail - .07, .72), (.15, tail - .05, .88)); c.box('chrome', (-.06, tail - .01, 1.14), (.06, tail + .03, 1.2)); c.box('gap', (-1.0, tail + .06, .86), (1.0, .7, .98))

@car
def rentaltruck(c):  # the moving truck in the colours of a rental firm that does not exist: white, with an orange and a blue wedge under its name
    MATS['paint'] = MATS['white']; MATS['ink'] = ((.012, .05, .2), .35, 0); MATS['zest'] = ((.85, .16, .012), .35, 0); boxtruck(c, False)
    c.words('side', (-2.05, 2.52), .44, 'SHOESTRING', '#1c3f86', None, .006, slant=.12); c.lay('side', [(-1.0, 1.62), (-3.2, 1.62), (-3.2, 2.22)], 'zest', .004); c.lay('side', [(-.4, 2.22), (-.4, 1.62), (-.86, 1.62), (-3.06, 2.22)], 'ink', .004)
    c.words('front', (0, 2.72), .24, 'SHOESTRING', '#1c3f86', None, .006, reach=9); c.words('rear', (0, 2.5), .26, 'SHOESTRING', '#1c3f86', None, .006)

@car
def ambulance(c):
    W, F, R, r, nose, tail = 1.0, 1.95, -1.70, .40, 2.85, -3.15; MATS['paint'] = ((.80, .81, .82), .28, .15); cabover(c, W, F, R, r, nose, .84, tail)
    B = c.shell('paint', line([(0, .74)]), line([(0, tail)]), line([(tail, 2.86), (.74, 2.86)]), lambda y: 1.12, line([(0, .99), (.05, 1), (1, .985)]), .58, .07, .06, .01, .01, n=20, rows=10); c.solid = [B]; c.arches(B, 1.0, R, R, r, .07, .5, 'steel'); b = 'sockeye'
    c.lay('side', [(.70, 1.28), (.70, 1.56), (-.9, 1.56), (-1.5, 1.92), (-2.0, 1.66), (-3.1, 1.66), (-3.1, 1.38), (-1.95, 1.38), (-1.5, 1.60), (-1.0, 1.28)], b, .004); c.words('side', (-.95, 2.30), .24, 'AMBULANCE', '#0b2530', '#e7e8e9', .005); c.words('rear', (0, 2.60), .17, 'AMBULANCE', '#0b2530', '#e7e8e9', .005)
    c.seam('side', [(.56, .70), (-.28, .70), (-.28, 2.12), (.56, 2.12)], closed=True); c.lay('side', fillet(rect(.44, 1.68, -.16, 2.0), .05), 'glass', .007); c.seam('side', [(-2.3, .70), (-3.0, .70), (-3.0, 1.26), (-2.3, 1.26)], closed=True); c.seam('side', [(-.45, .70), (-1.02, .70), (-1.02, 1.22), (-.45, 1.22)], closed=True)
    c.seam('rear', [(0, .74), (0, 2.42)]); c.seam('rear', [(-.80, .74), (-.80, 2.42), (.80, 2.42), (.80, .74)], closed=True); c.box('steel', (-1.08, tail - .24, .50), (1.08, tail + .02, .60), .01)
    for s in (1, -1):
        c.lay('rear', fillet(flip(rect(.14, 1.70, .66, 2.2), s), .05), 'glass', .006); c.lay('rear', flip(rect(.88, .84, 1.04, 1.06), s), 'red', .02, .02); c.lay('rear', flip(rect(.88, 1.08, 1.04, 1.18), s), 'lamp', .02, .02); c.lay('rear', flip(rect(.86, 2.50, 1.04, 2.68), s), 'red', .02, .02)
        for y in (.44, -2.86): c.lay('side', rect(y + .12, 2.60, y - .12, 2.74), 'red', .02, .02, both=False) if s > 0 else [c.box('red', (-1.14, y - .12, 2.60), (-1.11, y + .12, 2.74))]
        c.lay('front', flip(rect(.86, 2.60, 1.02, 2.74), s), 'red', .02, .02); c.lay('front', flip(rect(.52, 2.60, .76, 2.74), s), 'red', .02, .02)
    c.lay('front', rect(-.14, 2.60, .14, 2.74), 'lamp', .02, .02); c.box('red', (-.62, 1.10, 2.19), (.62, 1.34, 2.30), .03); c.box('plate', (-.15, tail - .25, .62), (.15, tail - .23, .78))

def stand(c, main, trim, sign, awn):
    """A step van that sells things through its side."""
    W, F, R, r, nose, tail = 1.08, 1.75, -1.55, .38, 2.60, -3.10; b, z = .5, 2.86
    body = c.shell(main, curve([(.4, nose), (1.15, nose - .02), (1.35, nose - .16), (2.4, nose - .52), (2.9, nose - .60)]), line([(0, tail)]), line([(tail, z), (nose, z)]), curve([(tail, W), (F, W), (nose, W * .96)]), line([(0, .99), (.04, 1), (1, .985)]), b, .08, .16, .04, .03, n=28, rows=14); c.solid = [body]
    c.arches(body, W - .13, F, R, r, .06, .44, 'black'); c.wheels(W - .12, F, R, r, .24, .6, 'steel', 'white'); c.lay('front', fillet([(-.92, 1.42), (.92, 1.42), (.90, 2.32), (-.90, 2.32)], .08), 'glass', .004); c.seam('front', [(0, 1.42), (0, 2.32)], .03, 'black', .008)
    lamps(c, [(.72 + .11 * math.cos(k / 14 * math.tau), .98 + .11 * math.sin(k / 14 * math.tau)) for k in range(14)], None, 'lamp', 'chrome', .012); slats(-.28, -.06, .44, 4, 'chrome', None)(c, 1.14, W, b); c.lay('front', fillet(rect(-1.0, .52, 1.0, .72), .03), 'chrome', .08, .11); c.lay('side', rect(2.3, .95, -3.05, 1.10), trim, .004); c.lay('rear', rect(-1.05, .95, 1.05, 1.10), trim, .004)
    c.lay('side', fillet(rect(1.72, 1.46, 1.12, 2.22), .05), 'glass', .004); c.seam('side', [(1.84, .62), (1.02, .62), (1.02, 2.34), (1.84, 2.34)])
    # the counter: an opening on the kerb side, a shelf, an awning, a menu
    o = c.box('seat', (.55, -2.10, 1.28), (1.3, .52, 2.18)); c.cut(body, o); c.tree = None; c.box('steel', (1.06, -2.14, 1.22), (1.42, .56, 1.27), .01); n = 8
    for k in range(n):
        y0, y1 = -2.12 + 2.66 * k / n, -2.12 + 2.66 * (k + 1) / n; bm = bmesh.new(); q = [(1.09, y0, 2.30), (1.09, y1, 2.30), (1.78, y1, 2.10), (1.78, y0, 2.10)]; v = [bm.verts.new(p) for p in q]; e = [bm.verts.new((1.78, y1, 1.99)), bm.verts.new((1.78, y0, 1.99))]; bm.faces.new((v[0], v[3], v[2], v[1])); bm.faces.new((v[2], v[3], e[1], e[0])); w = [bm.verts.new((x, y, h - .012)) for x, y, h in q]; bm.faces.new(w); bm.normal_update(); c.add(bm, awn[k % 2], 30)
    for y in (-1.6, -.8, .0): c.box('steel', (.70, y - .2, 1.28), (1.0, y + .2, 1.62), .02)
    c.box('yellow', (.62, -2.0, 2.08), (.70, .4, 2.12)); c.words('side', (-.8, 2.56), .30, sign[0], sign[1], sign[2], .006); c.words('rear', (0, 2.2), .24, sign[0], sign[1], sign[2], .006); c.lay('rear', fillet(rect(-.42, 1.3, .42, 1.95), .05), 'glass', .004); c.seam('rear', [(-.55, .62), (-.55, 2.05), (.55, 2.05), (.55, .62)], closed=True)
    for s in (1, -1): c.lay('rear', flip(rect(.80, .74, .98, .90), s), 'red', .02, .02)
    c.box('black', (-1.0, tail - .12, .5), (1.0, tail + .02, .62), .01); c.box('steel', (-.4, -1.6, z + .02), (.3, -.9, z + .26), .03); c.cyl('steel', (.5, -.2, z + .15), .16, .3, 12, 2); c.mirror(2.02, 1.72, W - .02, 1.4, 'black', True); c.box('gap', (-.8, tail + .3, .3), (.8, nose - .4, .55)); c.plates(.62, .84)
@car
def foodtruck(c):
    MATS['cream'] = ((.86, .80, .66), .4, 0); MATS['mint'] = ((.22, .58, .52), .4, 0); stand(c, 'cream', 'mint', ('SOFT SERVE', '#e2572f', '#eee6d3'), ('sockeye', 'white'))
    # a cone on the roof
    bm = bmesh.new(); N = 16; prof = [(.02, 2.95), (.42, 3.85), (.50, 3.86), (.52, 3.95)]; R = [[bm.verts.new((q * math.cos(k / N * math.tau) - .1, .9 + q * math.sin(k / N * math.tau), z)) for k in range(N)] for q, z in prof]
    for a, b in zip(R, R[1:]): [bm.faces.new((a[k], a[(k + 1) % N], b[(k + 1) % N], b[k])) for k in range(N)]
    bm.faces.new(R[0][::-1]); c.add(bm, 'tan', 40); bm = bmesh.new(); prev = None
    for j in range(25):  # a swirl
        t = j / 24; q = .50 * (1 - t) ** .7 * (1 + .10 * math.cos(t * 4 * math.tau)); ring = [bm.verts.new((-.1 + q * math.cos(k / N * math.tau) + .03 * math.cos(j), .9 + q * math.sin(k / N * math.tau) + .03 * math.sin(j), 3.92 + t * .95)) for k in range(N)] if j < 24 else [bm.verts.new((-.06, .92, 4.9))] * N
        if prev:
            for k in range(N): f = [prev[k], prev[(k + 1) % N], ring[(k + 1) % N], ring[k]]; bm.faces.new(f if j < 24 else f[:3])
        prev = ring
    c.add(bm, 'white', 80)
@car
def pizzatruck(c):
    MATS['navy'] = ((.02, .10, .15), .35, .05); stand(c, 'navy', 'sockeye', ('SALMON TACOS', '#ffd9a0', '#27596c'), ('sockeye', 'white'))
    # a leaping sockeye on the roof
    bm = bmesh.new(); N = 12; prev = None; pts = [(0, .02, .05), (.12, .16, .2), (.35, .28, .36), (.7, .34, .46), (1.1, .33, .44), (1.5, .25, .33), (1.85, .13, .18), (2.0, .07, .13)]; arc = lambda s: (0, 1.0 - s * .98, 3.02 + 1.0 * math.sin(s / 2.0 * math.pi) * .75 + .28)
    for s, w, h in pts:
        o = Vector(arc(s)); d = (Vector(arc(s + .02)) - Vector(arc(s - .02))).normalized(); up = Vector((1, 0, 0)).cross(d) * -1; ring = [bm.verts.new(o + Vector((1, 0, 0)) * (w * .55 * math.cos(k / N * math.tau)) + up * (h * .55 * math.sin(k / N * math.tau))) for k in range(N)]
        if prev: [bm.faces.new((prev[k], prev[(k + 1) % N], ring[(k + 1) % N], ring[k])) for k in range(N)]
        else: bm.faces.new(ring[::-1])
        prev = ring
    bm.faces.new(prev); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); c.add(bm, 'fish', 60)
    def fin(P, m='fir', w=.03):
        bm = bmesh.new(); A = [bm.verts.new((w, y, z)) for y, z in P]; B = [bm.verts.new((-w, y, z)) for y, z in P]; bm.faces.new(A); bm.faces.new(B[::-1]); [bm.faces.new((A[k - 1], B[k - 1], B[k], A[k])) for k in range(len(P))]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); c.add(bm, m, 30)
    fin([(-.90, 3.40), (-1.32, 3.62), (-1.20, 3.28), (-1.38, 2.96), (-.92, 3.18)]); fin([(.28, 4.18), (-.05, 4.42), (-.22, 4.12)]); 
    for s in (1, -1): c.cyl('white', (s * .11, .80, 3.62), .05, .05, 10); c.cyl('black', (s * .135, .80, 3.62), .025, .03, 8)
    c.tube('steel', [(0, .35, 2.85), (0, .35, 3.75)], .05); c.tube('steel', [(0, -.4, 2.85), (0, -.4, 3.7)], .05)

@car
def bus(c):  # a low-floor town bus
    W, F, R, r, nose, tail = 1.27, 2.95, -2.95, .50, 5.70, -6.10; b, z = .34, 3.02; MATS['ink'] = ((.008, .032, .045), .3, .1)
    body = c.shell('white', curve([(b, nose - .05), (.7, nose), (1.3, nose - .03), (2.9, nose - .30)]), line([(0, tail)]), line([(tail, z), (nose, z)]), lambda y: W, line([(0, .985), (.06, 1), (1, .965)]), b, .14, .30, .10, .03, n=40, rows=12); c.solid = [body]; c.arches(body, W - .15, F, R, r, .07, .5, None); c.wheels(W - .15, F, R, r, .29, .6, 'steel', 'white')
    c.lay('front', fillet([(-1.12, 1.16), (1.12, 1.16), (1.10, 2.42), (-1.10, 2.42)], .10), 'glass', .004, reach=9); c.lay('front', fillet(rect(-1.08, 2.50, 1.08, 2.86), .06), 'black', .004, reach=9); c.words('front', (0, 2.68), .24, 'DOWNTOWN', '#ffb347', '#1c1e20', .008); c.seam('front', [(0, 1.18), (0, 2.42)], .03, 'black', .007, reach=9)
    c.lay('side', fillet(rect(4.0, 1.26, -5.4, 2.42), .08), 'black', .003, both=False)
    for k in range(6): y = 3.86 - k * 1.55; c.lay('side', fillet(rect(y, 1.34, y - 1.47, 2.36), .06), 'glass', .006)
    for y in (5.25, -.28 + .3): c.lay('side', fillet(rect(y, .40, y - 1.15, 2.46), .05), 'black', .009, both=False); [c.lay('side', fillet(rect(y - .06 - j * .54, .48, y - .55 - j * .54, 2.38), .04), 'glass', .012, both=False) for j in (0, 1)]
    c.lay('side', [(5.4, .40), (5.4, .62), (2.0, .62), (.6, 1.02), (-1.6, .70), (-3.4, 1.22), (-6.0, 1.05), (-6.0, .40)], 'ink', .0024); c.lay('side', [(5.4, .64), (2.0, .64), (.6, 1.04), (-1.6, .72), (-3.4, 1.24), (-6.0, 1.07), (-6.0, 1.15), (-3.4, 1.32), (-1.6, .80), (.6, 1.12), (2.0, .72), (5.4, .72)], 'sockeye', .0026)
    c.lay('rear', rect(-1.2, .40, 1.2, 1.10), 'ink', .003); c.lay('rear', fillet(rect(-.9, 1.7, .9, 2.4), .08), 'black', .004); c.lay('front', rect(-1.2, .42, 1.2, .66), 'ink', .003); slats(-.30, -.10, .9, 4, 'black', None)(c, 1.45, W, b) if False else [c.seam('rear', [(-.8, q), (.8, q)], .02, 'black', .006) for q in (1.22, 1.30, 1.38, 1.46)]
    lamps(c, fillet(rect(.76, .74, 1.08, .92), .04), None, 'lamp', 'black', .008)
    for s in (1, -1): c.lay('rear', fillet(flip(rect(1.02, .95, 1.16, 1.5), s), .03), 'red', .012, .02); c.lay('rear', flip(rect(1.03, 1.52, 1.15, 1.64), s), 'amber', .012, .02); c.tube('black', [(s * 1.18, 5.45, 2.5), (s * 1.44, 5.80, 2.42)], .025); c.box('black', (min(s * 1.40, s * 1.62), 5.74, 1.98), (max(s * 1.40, s * 1.62), 5.86, 2.42), .03)
    c.box('steel', (-.9, -5.2, 3.0), (.9, -2.6, 3.24), .06); c.box('steel', (-.7, .4, 3.02), (.7, 2.2, 3.20), .06); c.box('plastic', (-1.15, tail - .05, .38), (1.15, tail + .02, .62), .02); c.box('plastic', (-1.15, nose - .10, .38), (1.15, nose + .06, .60), .03); c.tube('steel', [(-.8, nose + .04, .62), (-.8, nose + .16, .98), (.8, nose + .16, .98), (.8, nose + .04, .62)], .025); c.box('gap', (-1.0, tail + .3, .24), (1.0, nose - .5, .40)); c.plates(.50, .52)

if __name__ == '__main__':
    D, *only = sys.argv[1:]; os.makedirs(D + '/glb', exist_ok=True)
    for k, f in ALL.items():
        if not only or k in only: MATS['paint'] = PAINT; c = Car(k); f(c); c.save(f'{D}/glb/{k}.glb')
