"""The bicycle, the skateboard and the kick scooter, drawn with the car kit: python tools/pa/cars/rides.py <cache dir> [id ...]
The rider's hands and feet find the bars, pedals and deck by the shape (fit() in src/vehicles/ride.ts), so keep the grips the widest part of the bars, the saddle within a tenth of the top, and the crank's parts named Pedal and Center-Gear."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
ALL = {}
def ride(f): ALL[f.__name__] = f; return f
def arc(c, r, a, b, n): return [(c[0] + r * math.cos(math.radians(lerp(a, b, k / n))), c[1] + r * math.sin(math.radians(lerp(a, b, k / n)))) for k in range(n + 1)]

def turned(c, mat, at, prof, n=28, node=None, smooth=50):
    """A ring or a hub turned round the wheel's axle. prof: (radius, x), closed."""
    bm = bmesh.new(); R = [[bm.verts.new((at[0] + x, at[1] + q * math.cos(k / n * math.tau), at[2] + q * math.sin(k / n * math.tau))) for k in range(n)] for q, x in prof]
    for a, b in zip(R, R[1:] + R[:1]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return c.add(bm, mat, smooth, node)
def tyre(c, at, r, t, n=28, rim='black', spokes=0, lace='steel', wall=None):
    """at: the axle; r: outer radius; t: half the tyre's width."""
    turned(c, 'rubber', at, [(r - t * 2, -t * .7), (r - t, -t), (r - t * .3, -t * .72), (r, 0), (r - t * .3, t * .72), (r - t, t), (r - t * 2, t * .7)], n)
    turned(c, rim, at, [(r - t * 2 + .004, -t * .72), (r - t * 2 + .004, t * .72), (r - t * 2 - .026, t * .34), (r - t * 2 - .026, -t * .34)], n)
    if wall: turned(c, wall, at, [(r - t * 1.75, -t * .92), (r - t * 1.05, -t * 1.03), (r - t * 1.05, t * 1.03), (r - t * 1.75, t * .92)], n)
    for k in range(spokes): a = k / spokes * math.pi; q = r - t * 2 - .01; s = (-1) ** k * .022; c.tube(lace, [(at[0], at[1] + q * math.cos(a), at[2] + q * math.sin(a)), (at[0] + s, at[1] + .02 * math.cos(a), at[2] + .02 * math.sin(a)), (at[0] + s, at[1] - .02 * math.cos(a), at[2] - .02 * math.sin(a)), (at[0], at[1] - q * math.cos(a), at[2] - q * math.sin(a))], .0022, 3)
def strip(c, mat, line, w, t=.004, bow=.012, x=0):
    """A mudguard: a rounded strip along a line of (y, z) points."""
    bm = bmesh.new(); rows = []; P = [Vector(p) for p in line]
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); n = Vector((d.y, -d.x)); n = n if n.dot(p - Vector((P[0] + P[-1]) / 2)) > 0 else -n
        rows.append([bm.verts.new((x + u * w, *(p + n * (bow * (1 - (u * 2) ** 2) + v)))) for v, us in ((0, (-.5, -.25, .25, .5)), (-t, (.5, .25, -.25, -.5))) for u in us])
    for a, b in zip(rows, rows[1:]):
        for k in range(8): bm.faces.new((a[k], a[(k + 1) % 8], b[(k + 1) % 8], b[k]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); c.add(bm, mat, 50)

@ride
def bikeA(c):  # a steel town bike for gravel and rain: wide tan-walled tyres, mudguards, a rack
    MATS['leather'] = ((.22, .085, .03), .55, 0); r, F, R, z = .345, .55, -.55, .345; bb = (-.065, .285); X = lambda s, *p: (s * p[0], p[1], p[2])
    for y in (F, R): tyre(c, (0, y, z), r, .024, 30, 'alloy', 9, 'chrome', 'tan'); turned(c, 'alloy', (0, y, z), [(.018, -.045), (.018, .045), (.012, .045), (.012, -.045)], 10); turned(c, 'steel', (-.042, y, z), [(.080, -.0015), (.080, .0015), (.058, .0015), (.058, -.0015)], 24)
    p = 'paint'; c.tube(p, [(0, .424, .665), (0, .372, .822)], .021, 10); c.tube(p, [(0, .380, .795), (0, -.212, .728)], .0155, 10); c.tube(p, [(0, .416, .690), (0, bb[0], bb[1])], .019, 10); c.tube(p, [(0, *bb), (0, -.226, .775)], .0165, 10); c.cyl(p, (0, *bb), .026, .075, 14)
    for s in (1, -1):
        c.tube(p, [X(s, .012, -.10, bb[1] + .002), X(s, .034, -.17, .293), X(s, .062, R - .005, z - .004)], .010, 7); c.tube(p, [X(s, .010, -.214, .722), X(s, .036, -.28, .65), X(s, .062, R + .004, z + .012)], .008, 7)
        c.tube(p, [X(s, .010, .428, .652), X(s, .040, .440, .632), X(s, .046, .462, .55), X(s, .058, F - .004, z)], .0115, 7)
        c.box('steel', (min(s * .060, s * .070), R - .022, z - .02), (max(s * .060, s * .070), R + .016, z + .02), .004); 
        for y in (F, R): c.cyl('black', (s * .074, y - .0, z), .011, .014, 8)
    for q in ((0, .424, .665), (0, .372, .822)): c.tube('black', [(q[0], q[1] + .004, q[2] - .010), (q[0], q[1] - .004, q[2] + .010)], .0235, 10)
    c.tube('black', [(0, .374, .815), (0, .355, .872)], .015, 8); c.tube('black', [(0, .360, .866), (0, .425, .905)], .014, 8); c.cyl('black', (0, .428, .906), .021, .045, 10)
    bar = [(0, .428, .906), (.09, .428, .910), (.16, .418, .935), (.215, .385, .955), (.245, .330, .962), (.270, .190, .957)]; c.tube('steel', [(-x, y, h) for x, y, h in bar[::-1]] + bar[1:], .011, 8)
    for s in (1, -1):
        c.tube('leather', [X(s, .250, .302, .961), X(s, .270, .190, .957)], .0165, 8); c.tube('black', [X(s, .222, .375, .950), X(s, .232, .372, .915), X(s, .262, .245, .905)], .005, 5); c.box('black', (min(s * .212, s * .248), .345, .938), (max(s * .212, s * .248), .385, .968), .008)
        c.tube('black', [X(s, .222, .385, .935), X(s, .15, .47, .90), X(s, .04, .475, .80), X(s, .02, .440, .68)], .0028, 4)
    c.tube('steel', [(0, -.226, .775), (0, -.258, .895)], .0135, 8); c.cyl('steel', (0, -.258, .900), .016, .05, 8)
    bm = bmesh.new(); rows = []  # the saddle
    for y, w, h, d in ((-.395, .060, .928, .030), (-.375, .078, .937, .045), (-.33, .078, .938, .050), (-.28, .055, .932, .045), (-.22, .030, .930, .036), (-.15, .019, .932, .028), (-.115, .010, .925, .018)):
        rows.append([bm.verts.new((w * x, y, h + d * k)) for x, k in ((-1, -.9), (-.98, -.25), (-.62, .1), (0, .0), (.62, .1), (.98, -.25), (1, -.9))])
    for a, b in zip(rows, rows[1:]):
        for k in range(6): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
        bm.faces.new((a[6], a[0], b[0], b[6]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); c.add(bm, 'leather', 60)
    for s in (1, -1): c.tube('steel', [X(s, .018, -.36, .900), X(s, .020, -.20, .905)], .004, 5)
    for y, a, b in ((F, 28, 158), (R, 8, 176)): strip(c, 'black', arc((y, z), r + .016, a if y == F else a, b, 14), .060)
    for s in (1, -1):  # stays of the mudguards, and the rack
        for y, a in ((F, 150), (R, 172)): e = arc((y, z), r + .014, a, a, 1)[0]; c.tube('steel', [X(s, .064, y, z + .01), X(s, .030, *e)], .0028, 4)
        c.tube('black', [X(s, .066, R, z + .03), X(s, .068, R - .015, .735)], .0045, 5); c.tube('black', [X(s, .066, R + .01, z + .03), X(s, .068, R + .13, .735)], .0045, 5); c.tube('black', [X(s, .012, -.232, .715), X(s, .055, -.30, .738), X(s, .068, -.36, .738), X(s, .068, -.72, .738), X(s, .03, -.755, .738), (0, -.755, .738)], .0055, 5)
    for y in (-.42, -.52, -.62, -.72): c.tube('black', [(-.068, y, .738), (.068, y, .738)], .0045, 5)
    c.tube('black', [(0, -.36, .742), (0, -.755, .742)], .005, 5); c.box('fish', (-.030, -.772, .700), (.030, -.758, .728), .004); c.box('black', (-.022, .444, .815), (.022, .470, .860), .008); c.cyl('chrome', (0, .473, .838), .020, .008, 14, 1)
    # chain, sprocket and changer on the right; the crank turns on its own
    g = (.052, *bb); turned(c, 'steel', g, [(.088, -.002), (.088, .002), (.070, .002), (.070, -.002)], 30, 'Center-Gear')
    for k in range(5): a = k / 5 * math.tau + .3; c.tube('alloy', [g, (g[0], g[1] + .075 * math.cos(a), g[2] + .075 * math.sin(a))], .006, 5, 'Center-Gear')
    turned(c, 'steel', (.044, R, z), [(.050, -.008), (.036, .010), (.014, .010), (.014, -.008)], 18); c.tube('black', [(.052, bb[0] + .004, bb[1] + .087), (.046, R + .002, z + .046)], .0032, 4); c.tube('black', [(.052, bb[0] - .004, bb[1] - .087), (.046, R + .055, .232), (.046, R + .015, .205), (.046, R - .010, .235), (.046, R - .040, z - .038)], .0032, 4)
    c.box('black', (.040, R + .000, .200), (.054, R + .022, .300), .004); 
    for s, a in ((1, 0), (-1, math.pi)):
        a += .45; e = (bb[0] + .168 * math.cos(a), bb[1] + .168 * math.sin(a)); c.tube('alloy', [(s * .062, *bb), (s * .078, *e)], .0095, 6, 'Pedal'); c.box('black', (min(s * .102, s * .190), e[0] - .045, e[1] - .009), (max(s * .102, s * .190), e[0] + .045, e[1] + .009), .005, 1, 'Pedal'); c.tube('steel', [(s * .072, *e), (s * .104, *e)], .006, 5, 'Pedal')
    d = (.183, .245); q = Vector((0, d[0], d[1])).normalized(); o = Vector((0, .115, .478)); n = Vector((0, -q.z, q.y)) * .058; c.tube('alloy', [o + n - q * .095, o + n + q * .075], .034, 12); c.tube('black', [o + n + q * .075, o + n + q * .100], .020, 10); c.tube('black', [o - n * -.40 - q * .02, o - n * -.40 + q * .02], .020, 6)

def picture(c, name, size, draw, rough=.35):
    """A material from a picture drawn here."""
    from PIL import Image, ImageDraw
    import tempfile
    im = Image.new('RGB', size); draw(ImageDraw.Draw(im), *size); q = os.path.join(tempfile.mkdtemp(), 'p.png'); im.save(q); m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(q); t.image.pack(); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); c.m[name] = m; MATS.setdefault(name, None); return name

@ride
def board(c):  # the underside: the climb to Hurricane Ridge at sundown, with the sound below it
    from PIL import ImageFont
    def art(d, w, h):  # nose at the top
        P = lambda pts, col, o=.09: d.polygon([(x * w, (y + o) * h) for x, y in pts], fill=col); f = ImageFont.truetype(font(), int(w * .31)); f.set_variation_by_axes([800]); d.rectangle((0, 0, w, h), fill='#0b2530')
        for k, col in enumerate(('#e86f55', '#ff8a66', '#ffab7c', '#ffcf96', '#ffe6bb')): d.rectangle((0, h * (.13 + k * .08), w, h * .55), fill=col)
        q = w * .22; d.ellipse((w * .5 - q, h * .43 - q, w * .5 + q, h * .43 + q), fill='#fff3d6')
        P([(0, .47), (.14, .42), (.3, .445), (.5, .375), (.62, .41), (.8, .36), (1, .43), (1, .6), (0, .6)], '#59808c'); P([(.5, .375), (.42, .405), (.5, .40), (.55, .412), (.62, .41)], '#eef3ef'); P([(.8, .36), (.72, .385), (.79, .383), (.88, .398)], '#eef3ef'); P([(0, .50), (.25, .47), (.5, .50), (.75, .465), (1, .49), (1, .62), (0, .62)], '#11596b')
        for k in range(16): x = (k + .3) / 15.5; t = .022 + .014 * ((k * 7) % 5) / 4; P([(x, .53 - t), (x - .035, .56), (x + .035, .56)], '#0b2530')
        d.rectangle((0, h * .645, w, h), fill='#0b2530')
        for k in range(6): y = h * (.665 + k * .02); a = w * (.05 + .06 * k); d.rounded_rectangle((a, y, w - a, y + h * .007), 4, fill='#ff8a66' if k < 3 else '#2c7a8a')
        d.text((w * .5, h * .845), 'STRAIT', font=f, fill='#eef3ef', anchor='mm'); d.text((w * .5, h * .915), 'UP', font=f, fill='#ff8a66', anchor='mm')
    MATS['ply'] = ((.55, .36, .19), .6, 0); MATS['ply2'] = ((.02, .13, .18), .6, 0); MATS['grip'] = ((.018, .018, .020), .97, 0); MATS['uret'] = ((.86, .83, .74), .45, 0); pic = picture(c, 'art', (256, 900), art)
    H, L, W = .098, .40, .102; flat = .215; lift = lambda y: H + (.050 * ((max(0, abs(y) - flat) / (L - flat)) ** 1.45)); half = lambda y: W if abs(y) < L - W else W * math.sqrt(max(0, 1 - ((abs(y) - (L - W)) / W) ** 2)); dish = lambda x, y: .0045 * (x / W) ** 2 * (1 if abs(y) < flat else .4)
    ys = [L * math.sin(math.pi / 2 * k / 15) for k in range(-15, 16)]; ys[0] += .0006; ys[-1] -= .0006; us = (-1, -.75, -.4, 0, .4, .75, 1)
    def sheet(mat, up, inset, flip):
        bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); G = [[bm.verts.new((u * max(.002, half(y) - inset), y * (1 - inset / L), lift(y) + dish(u * half(y), y) + up)) for u in us] for y in ys]
        for a, b in zip(G, G[1:]):
            for k in range(6):
                f = bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]) if not flip else (a[k + 1], a[k], b[k], b[k + 1]))
                for l in f.loops: l[uv].uv = (min(.995, max(.005, .5 + (-1 if flip else 1) * l.vert.co.x / W / 2)), min(.995, max(.005, .5 + l.vert.co.y / L / 2)))
        return c.add(bm, mat, 180)
    sheet('grip', .0115, 0, False); sheet(pic, 0, 0, True)
    for mat, a, b in (('ply', 0, .004), ('ply2', .004, .0075), ('ply', .0075, .0115)):
        bm = bmesh.new(); e = [(half(y), y) for y in ys] + [(-half(y), y) for y in ys[::-1]]; A, B = [[bm.verts.new((x, y, lift(y) + dish(x, y) + h)) for x, y in e] for h in (a, b)]
        for k in range(len(e)): bm.faces.new((A[k - 1], A[k], B[k], B[k - 1]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); c.add(bm, mat, 180)
    for s in (1, -1):
        y = s * .180; c.box('black', (-.027, y - .042, H - .008), (.027, y + .042, H + .0015), .002, 1); c.tube('alloy', [(-.066, y, .040), (.066, y, .040)], .0105, 8); c.box('alloy', (-.030, y - .016, .036), (.030, y + .016, .062), .008); c.box('alloy', (-.022, y - .034, .066), (.022, y + .032, H - .006), .006); c.tube('sockeye', [(0, y + s * .004, .050), (0, y - s * .012, .080)], .015, 10); c.tube('steel', [(0, y + s * .014, .050), (0, y - s * .008, .096)], .005, 6)
        for q in (1, -1):
            turned(c, 'uret', (q * .080, y, .0275), [(.024, -.017), (.0275, -.012), (.0275, .012), (.024, .017), (.010, .017), (.010, -.017)], 18); turned(c, 'steel', (q * .080, y, .0275), [(.0105, -.0155), (.0105, .0155), (.004, .0155), (.004, -.0155)], 12); c.cyl('steel', (q * .0965, y, .0275), .005, .006, 6)
            for u in (.018, -.018): c.cyl('steel', (q * .020, y + u * 1.5, H + .0125), .0035, .0015, 6, 2)

@ride
def scooter(c):  # an electric kick scooter: hoop of a stem brace, wide wooden deck, lamp in the stem
    MATS['ply'] = ((.42, .26, .13), .7, 0); r, F, R = .110, .50, -.52; z = r
    for y in (F, R): tyre(c, (0, y, z), r, .028, 22, 'black', 0); turned(c, 'alloy', (0, y, z), [(.040, -.028), (.040, .028), (.012, .032), (.012, -.032)], 16); c.box('alloy', (-.010, y - .055, z - .008), (.010, y + .055, z + .008), .002, 1); c.box('alloy', (-.010, y - .008, z - .055), (.010, y + .008, z + .055), .002, 1)
    prof = fillet([(-.40, .085), (.235, .085), (.33, .15), (.33, .165), (.235, .150), (-.40, .150)], [.03, .04, .01, .01, .03, .02], 3); bm = bmesh.new(); w = .088; A = [bm.verts.new((w, *q)) for q in prof]; B = [bm.verts.new((-w, *q)) for q in prof]; bm.faces.new(A); bm.faces.new(B[::-1]); [bm.faces.new((A[k - 1], B[k - 1], B[k], A[k])) for k in range(len(prof))]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) < 1e-5], offset=.012, segments=2, profile=.6, affect='EDGES'); c.add(bm, 'paint', 40)
    for k in range(5): x = -.064 + k * .032; c.box('ply', (x - .0145, -.375, .149), (x + .0145, .225, .156), .002, 1)
    c.box('black', (-.090, -.30, .104), (.090, .16, .126), .004, 1)
    c.tube('paint', [(0, .30, .155), (0, .36, .20), (0, .405, .262)], .030, 12); c.tube('black', [(0, .412, .225), (0, .385, .318)], .034, 14); c.tube('paint', [(0, .392, .295), (0, .150 + .06, .93), (0, .183, 1.02)], .0235, 14)
    c.box('black', (-.028, .362, .335), (.028, .402, .395), .008); c.box('sockeye', (-.012, .345, .345), (.012, .368, .385), .004)
    for s in (1, -1): c.tube('black', [(0, .418, .240), (s * .046, .440, .225), (s * .048, F - .004, z + .004)], .012, 8); c.tube('black', [(s * .052, -.36, .118), (s * .052, R, z)], .013, 8); c.cyl('steel', (s * .058, F, z), .012, .014, 8); c.cyl('steel', (s * .062, R, z), .012, .012, 8)
    strip(c, 'black', arc((F, z), r + .014, 50, 175, 8), .066, .005); strip(c, 'black', arc((R, z), r + .014, 15, 150, 10), .066, .005); c.box('red', (-.026, R - .110, z + .058), (.026, R - .094, z + .082), .004)
    bar = [(0, .183, 1.05), (.08, .180, 1.055), (.16, .165, 1.075), (.285, .130, 1.080)]; c.tube('black', [(-a, y, h) for a, y, h in bar[::-1]] + bar[1:], .0125, 8); c.tube('black', [(0, .190, 1.00), (0, .174, 1.06)], .028, 12)
    c.box('black', (-.036, .115, 1.064), (.036, .200, 1.092), .010); c.box('glass', (-.027, .124, 1.0925), (.027, .185, 1.0945), .0005, 1); c.box('black', (-.026, .204, .960), (.026, .240, 1.030), .010); c.cyl('lamp', (0, .243, .995), .021, .008, 16, 1)
    for s in (1, -1): c.tube('rubber', [(s * .165, .164, 1.075), (s * .285, .130, 1.080)], .0175, 10); c.tube('steel', [(s * .125, .185, 1.055), (s * .14, .215, 1.045), (s * .23, .195, 1.040)], .005, 5)
    c.tube('chrome', [(.115, .165, 1.080), (.115, .162, 1.098)], .016, 10); c.tube('black', [(.03, .20, 1.035), (.035, .27, .93), (.026, .32, .60), (.02, .405, .33)], .0035, 4)
    c.tube('steel', [(-.075, -.05, .09), (-.105, -.17, .055)], .007, 6)

if __name__ == '__main__':
    D, *only = sys.argv[1:]; os.makedirs(D + '/glb', exist_ok=True)
    for k, f in ALL.items():
        if not only or k in only: c = Car(k); f(c); c.save(f'{D}/glb/{k}.glb')
