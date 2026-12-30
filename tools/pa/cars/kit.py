"""A kit for modelling vehicles from drawings, run inside Blender (pip install bpy).
A car is two shells, body and cabin, each given by its outline from the side, its width and how round it is. Everything else, from glass to door gaps, is drawn in 2D on a side, front, rear or top view and laid on the shells.
Metres; x is right, y is ahead, z is up; y = 0 is halfway between the axles."""
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon

# Lamps are the glassy things (.12 to .15) with a tenth of metal: src/pa/models.ts lights them after dark.
# name: colour (linear), roughness, metalness. A name starting with "paint" takes the colour of the car, one with "glass" is glass.
MATS = {'paint': ((.9, .9, .9), .28, .15), 'glass': ((.012, .016, .018), .06, .3), 'black': ((.012, .013, .014), .55, 0), 'gap': ((.006, .006, .007), .9, 0), 'plastic': ((.03, .032, .034), .7, 0), 'rubber': ((.014, .014, .015), .92, 0),
        'chrome': ((.62, .64, .66), .16, .9), 'alloy': ((.42, .43, .45), .35, .8), 'steel': ((.2, .21, .22), .5, .6), 'lamp': ((.82, .86, .9), .13, .1), 'red': ((.42, .012, .01), .15, .1), 'amber': ((.8, .24, .02), .25, 0), 'plate': ((.75, .78, .8), .5, 0),
        'white': ((.8, .81, .8), .35, 0), 'seat': ((.06, .06, .06), .9, 0), 'blue': ((.01, .05, .5), .15, .1), 'fish': ((.42, .012, .01), .3, 0), 'accent': ((.02, .13, .18), .35, .1), 'sockeye': ((1., .26, .13), .35, 0), 'yellow': ((.85, .5, .03), .4, 0), 'tan': ((.5, .36, .2), .7, 0), 'fir': ((.03, .12, .08), .4, 0)}

def lerp(a, b, t): return a + (b - a) * t
def curve(pts):
    """A smooth line through (at, value) points that never overshoots them (monotone cubic)."""
    P = sorted(pts); X = [p[0] for p in P]; Y = [p[1] for p in P]; n = len(P); d = [(Y[i + 1] - Y[i]) / (X[i + 1] - X[i]) for i in range(n - 1)]
    m = [d[0] if d else 0] + [0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, n - 1)] + [d[-1] if d else 0]
    def f(x):
        if x <= X[0]: return Y[0]
        if x >= X[-1]: return Y[-1]
        i = next(i for i in range(n - 1) if x <= X[i + 1]); h = X[i + 1] - X[i]; t = (x - X[i]) / h; u = 1 - t
        return (1 + 2 * t) * u * u * Y[i] + t * u * u * h * m[i] + t * t * (3 - 2 * t) * Y[i + 1] - t * t * u * h * m[i + 1]
    return f
def line(pts):
    P = sorted(pts)
    def f(x):
        if x <= P[0][0]: return P[0][1]
        for a, b in zip(P, P[1:]):
            if x <= b[0]: return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]))
        return P[-1][1]
    return f
def fillet(poly, r, n=4):
    """Rounds the corners of an outline. r is one radius or one for each corner."""
    out = []; N = len(poly)
    for i, p in enumerate(poly):
        q = r[i] if isinstance(r, (list, tuple)) else r; p = Vector(p); a = Vector(poly[i - 1]) - p; b = Vector(poly[(i + 1) % N]) - p; la, lb = a.length, b.length; c = max(-1, min(1, a.dot(b) / (la * lb))); ang = math.acos(c)
        if q <= 0 or ang > 3.05: out.append(tuple(p)); continue
        t = min(q / math.tan(ang / 2), la * .48, lb * .48); s, e = p + a * (t / la), p + b * (t / lb)
        for k in range(n + 1): u = k / n; out.append(tuple(s * (1 - u) ** 2 + p * (2 * u * (1 - u)) + e * u * u))
    return out

def font():
    """The game's heading font (National Park, OFL), unpacked for the lettering."""
    import os, tempfile; from fontTools.ttLib import TTFont
    out = os.path.join(tempfile.gettempdir(), 'national-park.ttf')
    if not os.path.exists(out): f = TTFont(os.path.join(os.path.dirname(__file__), '../../../node_modules/@fontsource-variable/national-park/files/national-park-latin-wght-normal.woff2')); f.flavor = None; f.save(out)
    return out

class Car:
    def __init__(self, name):
        bpy.ops.wm.read_factory_settings(use_empty=True); self.name = name; self.parts = []; self.tree = None; self.m = {}
    def mat(self, n):
        if n not in self.m:
            c, r, me = MATS[n]; m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = me; m.use_backface_culling = True; self.m[n] = m
        return self.m[n]
    def add(self, bm, mat, smooth=35, node=None):
        me = bpy.data.meshes.new(node or mat); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(node or mat, me); bpy.context.collection.objects.link(o)
        for x in ([mat] if isinstance(mat, str) else mat): me.materials.append(self.mat(x))
        me.shade_smooth()
        if smooth < 180: me.set_sharp_from_angle(angle=math.radians(smooth))
        self.parts.append(o); return o

    def shell(self, mat, front, rear, top, wide, sect, base, fil=.08, corner=.35, bow=.06, crown=.03, rows=9, n=22, sharp=2.4, rfil=None, floor=True):
        """front, rear: y of each end at height z. top: height at y. wide: half the width at y. sect: how much of the width at 0 (bottom) to 1 (top of the side). corner: how far from an end the plan starts to turn in; bow: how far the middle of each end stands out."""
        bm = bmesh.new(); F, R = front(base), rear(base); hi = max(top(lerp(R, F, k / 8)) for k in range(9)); mid = max(lerp(R, F, .2), min(lerp(R, F, .8), (front(hi) + rear(hi)) / 2)); ys = []  # each end leans back towards the middle of the roof
        for k in range(n + 1):  # stations close together at the ends
            t = k / n; ys.append(lerp(R, F, .5 - .5 * math.cos(math.pi * t) if n < 14 else lerp(t, .5 - .5 * math.cos(math.pi * t), .8)))
        def plan(y): d = min(y - R, F - y); s = min(1, max(0, d / corner)); return 1 - (1 - s) ** sharp * self_in
        self_in = .16; rings = []; fr = rfil or fil
        def place(y, x, z):
            e = front(z) if y > mid else rear(z); E = F if y > mid else R; q = (y - mid) / (E - mid); w = max(0, (q - .15) / .85) ** 1.5 if abs(e - E) * 1.95 < abs(E - mid) else q; yy = y + (e - E) * w; b = max(0, (q - .72) / .28); return Vector((x, yy + (1 if y > mid else -1) * bow * b * b * (1 - (x / (wide(y) + 1e-6)) ** 2), z))
        for y in ys:
            w = wide(y) * plan(y); zt = top(y); d = min(y - R, F - y); f = fil if y > mid else fr; row = []; h = zt - f - base
            for i in range(rows + 1): u = i / rows; row.append((w * sect(u), base + h * u))
            wt = w * sect(1); 
            for k in range(1, 4): a = k / 4 * math.pi / 2; row.append((wt - f * (1 - math.cos(a)), zt - f + f * math.sin(a)))
            for q in (1, .66, .33): x = (wt - f) * q; row.append((x, zt + crown * (1 - q * q)))
            row = row + [(0, zt + crown)] + [(-x, z) for x, z in reversed(row)]; rings.append([bm.verts.new(place(y, x, z)) for x, z in row])
        for a, b in zip(rings, rings[1:]):
            for i in range(len(a) - 1): bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
        for ring, s in ((rings[0], 1), (rings[-1], -1)):  # ends: rows across, bowed like the rest
            M = len(ring) - 1; H = M // 2; prev = None; y = ys[0] if s > 0 else ys[-1]; C = 6
            for i in range(H + 1):
                l, r = ring[i], ring[M - i]
                if i == H: cur = [l]
                else: cur = [l] + [bm.verts.new(place(y, lerp(l.co.x, r.co.x, k / C), l.co.z)) for k in range(1, C)] + [r]
                if prev:
                    if len(cur) == 1: fs = [(prev[k], prev[k + 1], cur[0]) for k in range(C)]
                    else: fs = [(prev[k], prev[k + 1], cur[k + 1], cur[k]) for k in range(C)]
                    for f in fs: bm.faces.new(f if s < 0 else f[::-1])
                prev = cur
        if floor:
            for a, b in zip(rings, rings[1:]): bm.faces.new((a[0], a[-1], b[-1], b[0]))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); self.tree = None; return self.add(bm, mat)

    def cut(self, o, solid, inner='gap'):
        """Takes a solid (an object) out of a part; the cut faces get the solid's material."""
        m = o.modifiers.new('c', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = solid; m.material_mode = 'TRANSFER'; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='c')
        self.parts.remove(solid); bpy.data.objects.remove(solid); o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(35)); self.tree = None
    def box(self, mat, lo, hi, bevel=0, seg=2, node=None):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector([lerp(lo[i], hi[i], v.co[i] + .5) for i in range(3)])
        if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, profile=.6, affect='EDGES')
        return self.add(bm, mat, 40, node)
    def tube(self, mat, pts, r, n=6, node=None):
        """A bar along a line of points."""
        bm = bmesh.new(); P = [Vector(p) for p in pts]; rings = []
        for i, p in enumerate(P):
            d = ((P[min(i + 1, len(P) - 1)] - p).normalized() if i < len(P) - 1 else Vector()) + ((p - P[i - 1]).normalized() if i else Vector()); d.normalize(); a = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); b = d.cross(a); rings.append([bm.verts.new(p + (a * math.cos(k / n * math.tau) + b * math.sin(k / n * math.tau)) * r) for k in range(n)])
        for a, b in zip(rings, rings[1:]):
            for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
        bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return self.add(bm, mat, 50, node)
    def cyl(self, mat, c, r, w, n=24, axis=0):
        bm = bmesh.new(); A = [[c[i] + (w / 2 * s if i == axis else 0) for i in range(3)] for s in (-1, 1)]; u, v = [i for i in range(3) if i != axis]; R = []
        for q in A: R.append([bm.verts.new([q[i] + (r * math.cos(k / n * math.tau) if i == u else r * math.sin(k / n * math.tau) if i == v else 0) for i in range(3)]) for k in range(n)])
        for k in range(n): bm.faces.new((R[0][k], R[0][(k + 1) % n], R[1][(k + 1) % n], R[1][k]))
        bm.faces.new(R[0]); bm.faces.new(R[1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return self.add(bm, mat)

    def faces(self):
        """The skin of the shells: faces with their corners and smooth normals, and a tree to ask what is in front."""
        if self.tree: return
        self.skin = []; bm = bmesh.new()
        for o in self.solid:
            bm.from_mesh(o.data); me = o.data
            for f in me.polygons:
                if me.materials[f.material_index].name == 'gap': continue
                self.skin.append([(me.vertices[me.loops[l].vertex_index].co.copy(), me.corner_normals[l].vector.copy()) for l in f.loop_indices])
        self.tree = BVHTree.FromBMesh(bm); bm.free()
    def lay(self, view, poly, mat, up=.004, thick=0, grid=0, both=None, r=0, smooth=60, node=None, reach=.40):
        """Lays an outline drawn on one view onto the car, by cutting it out of the skin. reach: how far round the corner it may go, on the front and rear views. up: how far it stands off. thick: gives it an edge that goes back that far. both: also on the other side (always for "side")."""
        if r: poly = fillet(poly, r)
        self.faces(); both = view == 'side' if both is None else both; D = {'side': Vector((1, 0, 0)), 'front': Vector((0, 1, 0)), 'rear': Vector((0, -1, 0)), 'top': Vector((0, 0, 1))}[view]; A, B = {'side': (1, 2), 'front': (0, 2), 'rear': (0, 2), 'top': (0, 1)}[view]
        area = sum(poly[i - 1][0] * p[1] - p[0] * poly[i - 1][1] for i, p in enumerate(poly)); poly = poly if area > 0 else poly[::-1]; N = len(poly)
        bend = [(Vector(poly[i]) - Vector(poly[i - 1])).to_3d().cross((Vector(poly[(i + 1) % N]) - Vector(poly[i])).to_3d()).z for i in range(N)]
        shapes = [poly] if min(bend) > -1e-7 else [[poly[k] for k in t] for t in tessellate_polygon([[Vector((*p, 0)) for p in poly]])]; out = []; ends = [v.y for f in self.skin for v, _ in f]; edge = None if view not in ('front', 'rear') or max(p[1] for p in poly) > 1.25 else (1, max(ends) - reach) if view == 'front' else (-1, -(min(ends) + reach))
        for sh in shapes:
            if sum(sh[i - 1][0] * p[1] - p[0] * sh[i - 1][1] for i, p in enumerate(sh)) < 0: sh = sh[::-1]
            lo = [min(p[k] for p in sh) for k in (0, 1)]; hi = [max(p[k] for p in sh) for k in (0, 1)]
            for f in self.skin:
                if any(max(v[A if k == 0 else B] for v, _ in f) < lo[k] or min(v[A if k == 0 else B] for v, _ in f) > hi[k] for k in (0, 1)): continue
                if sum((n for _, n in f), Vector()).dot(D) < .04 * len(f): continue
                g = f
                for i in range(-1 if edge else 0, len(sh)):  # one straight cut for each side of the outline, and one for the reach
                    if i < 0: d = [edge[0] * v.y - edge[1] for v, _ in g]
                    else: p, q = sh[i - 1], sh[i]; ex, ey = q[0] - p[0], q[1] - p[1]; d = [ex * (v[B] - p[1]) - ey * (v[A] - p[0]) for v, _ in g]
                    h = []
                    for k in range(len(g)):
                        (v0, n0), (v1, n1), d0, d1 = g[k - 1], g[k], d[k - 1], d[k]
                        if (d0 >= 0) != (d1 >= 0): t = d0 / (d0 - d1); h.append((v0.lerp(v1, t), n0.lerp(n1, t)))
                        if d1 >= 0: h.append((v1, n1))
                    g = h
                    if len(g) < 3: break
                if len(g) < 3: continue
                c = sum((v for v, _ in g), Vector()) / len(g); q = self.tree.ray_cast(c + D * 20, -D)[0]
                if q is not None and (q - c).length < .03: out.append(g)
        if not out and mat == 'gap': return  # a gap that runs off into a wheel housing
        if not out: raise ValueError(f'{self.name}: {mat} on {view} misses the car at {poly[0]}')
        for sgn in ((1, -1) if both else (1,)):
            bm = bmesh.new(); at = {}
            for g in out:
                vs = []
                for v, n in g:
                    k = tuple(round(x * 1500) for x in v)
                    if k not in at: n = n.normalized(); n = n if n.dot(D) > .15 or thick == 0 else (n + D).normalized(); at[k] = bm.verts.new(v + n * up)
                    if at[k] not in vs: vs.append(at[k])
                if len(vs) > 2:
                    try: bm.faces.new(vs)
                    except ValueError: pass
            bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1.2), verts=bm.verts, edges=bm.edges)
            if thick:
                e = bmesh.ops.extrude_edge_only(bm, edges=[e for e in bm.edges if e.is_boundary])
                for v in [x for x in e['geom'] if isinstance(x, bmesh.types.BMVert)]: v.co -= D * thick
            bm.normal_update(); f = max(bm.faces, key=lambda q: q.calc_area() if abs(q.normal.dot(D)) > .2 else 0)
            if f.normal.dot(D) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
            if sgn < 0:
                for v in bm.verts: v.co.x *= -1
                bmesh.ops.reverse_faces(bm, faces=bm.faces)
            self.add(bm, mat, smooth, node)
    def words(self, view, at, h, text, fg, bg=None, up=.006, pad=.25, both=None, slant=0, reach=.40):
        """Lettering on the car: a small picture, laid like everything else. at: its middle; h: its height."""
        from PIL import Image, ImageDraw, ImageFont
        import tempfile, os
        px = 96; f = ImageFont.truetype(font(), int(px * .78)); f.set_variation_by_axes([800]); w = int(f.getlength(text) + px * pad * 2); im = Image.new('RGB', (w, px), bg or '#ffffff'); ImageDraw.Draw(im).text((w / 2, px * .5), text, font=f, fill=fg, anchor='mm'); W = h * w / px; n = f'words {text} {fg}'
        if n not in self.m:
            q = os.path.join(tempfile.mkdtemp(), 'w.png'); im.save(q); m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(q); t.image.pack(); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .4; m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); self.m[n] = m; MATS.setdefault(n, None)
        a, z = at; k = len(self.parts); self.lay(view, [(a - W / 2, z - h / 2), (a + W / 2, z - h / 2), (a + W / 2, z + h / 2), (a - W / 2, z + h / 2)], n, up, both=both, reach=reach); A, B = {'side': (1, 2), 'front': (0, 2), 'rear': (0, 2), 'top': (0, 1)}[view]
        for j, o in enumerate(self.parts[k:]):
            uv = o.data.uv_layers.new(name='UVMap'); left = view == 'front' or (view == 'side' and j == 1)  # which way the words run as seen from outside
            for l in o.data.loops: v = o.data.vertices[l.vertex_index].co; u = (v[A] - a) / W + .5; uv.data[l.index].uv = (min(.995, max(.005, 1 - u if left else u)), min(.995, max(.005, (v[B] - z) / h + .5)))
    def seam(self, view, pts, w=.009, mat='gap', up=.002, closed=False, grid=.16, both=None, reach=.40):
        """A thin line, such as the gap round a door."""
        P = [Vector(p) for p in pts] + ([Vector(pts[0])] if closed else []); L, R = [], []
        for i, p in enumerate(P):
            a = P[i - 1] if i else (P[-2] if closed else None); b = P[i + 1] if i < len(P) - 1 else (P[1] if closed else None); d1 = (p - a).normalized() if a is not None else None; d2 = (b - p).normalized() if b is not None else None
            t = ((d1 or d2) + (d2 or d1)).normalized(); n = Vector((-t.y, t.x)); k = 1 / max(.45, n.dot(Vector((-(d2 or d1).y, (d2 or d1).x)))); L.append(p + n * w / 2 * k); R.append(p - n * w / 2 * k)
        for i in range(len(P) - 1): self.lay(view, [L[i], L[i + 1], R[i + 1], R[i]], mat, up, 0, grid, both, reach=reach)
    def mirror(self, y, z, x, s=1, mat='paint', tall=False):
        for q in (1, -1):
            w, h, d = (.10 * s, .11 * s, .05 * s) if tall else (.115 * s, .075 * s, .06 * s); X = lambda a: (x + a) * q
            lo, hi = sorted((X(.03), X(.03 + w * 1.7))); self.box(mat, (lo, y - d, z - h), (hi, y + d, z + h), .03 * s); g = .012; self.box('chrome', (lo + g, y - d - .004, z - h + g), (hi - g, y - d + .01, z + h - g)); a, b = sorted((X(-.06), X(.06))); self.box('black', (a, y - .02, z - h * .7), (b, y + .035, z - h * .25))
    def wheels(self, x, front, rear, r, w=.24, rim=.68, style='five', mat='alloy', cap='alloy'):
        """Four wheels: tyre, rim and spokes. They are baked as turning parts by tools/bake_models.mjs."""
        for y in (front, rear):
            for s in (1, -1):
                bm = bmesh.new(); N = 20; R = r * rim; prof = [(R, -.5, 1), (r * .95, -.5, 0), (r, -.36, 0), (r, .36, 0), (r * .95, .5, 0), (R + .012, .5, 0), (R, .47, 1), (R * .91, .1, 1)]; rings = []
                for q, a, _ in prof: rings.append([bm.verts.new((x * s + a * w * s, y + q * math.cos(k / N * math.tau), r + q * math.sin(k / N * math.tau))) for k in range(N)])
                for j, (a, b) in enumerate(zip(rings, rings[1:])):
                    for k in range(N): f = bm.faces.new((a[k], a[(k + 1) % N], b[(k + 1) % N], b[k])); f.material_index = 1 if j >= 5 else 0
                f = bm.faces.new(rings[-1]); f.material_index = 2; f = bm.faces.new(rings[0]); f.material_index = 2
                X = lambda a: x * s + a * w * s
                def slab(pts, a, b, mi):  # a flat piece of the wheel's face, from depth a to b
                    A = [bm.verts.new((X(b), y + p[0], r + p[1])) for p in pts]; B = [bm.verts.new((X(a), y + p[0] * 1.03, r + p[1] * 1.03)) for p in pts]; bm.faces.new(A).material_index = mi
                    for k in range(len(pts)): bm.faces.new((A[k], A[(k + 1) % len(pts)], B[(k + 1) % len(pts)], B[k])).material_index = mi
                pol = lambda q, t: (q * math.cos(t), q * math.sin(t)); I = R * .93
                if style in ('five', 'six', 'split', 'ten'):
                    n = {'five': 5, 'six': 6, 'split': 5, 'ten': 10}[style]
                    for k in range(n):
                        t = k / n * math.tau + .3; a, b = {'five': (.2, .17), 'six': (.17, .15), 'split': (.16, .3), 'ten': (.09, .07)}[style]
                        if style == 'split':
                            for q in (-1, 1): slab([pol(I * .2, t - .25), pol(I, t + q * .27 - .075), pol(I, t + q * .27 + .075), pol(I * .2, t + .25)], .12, .34, 1)
                        else: slab([pol(I * .2, t - 1.2 * a * 2), pol(I, t - b), pol(I, t + b), pol(I * .2, t + 1.2 * a * 2)], .12, .36, 1)
                else:  # steel wheel with round holes, for work trucks
                    slab([pol(I * .97, k / 20 * math.tau) for k in range(20)], .05, .16, 1)
                    for k in range(8): t = k / 8 * math.tau; slab([(pol(I * .72, t)[0] + pol(I * .11, j / 6 * math.tau)[0], pol(I * .72, t)[1] + pol(I * .11, j / 6 * math.tau)[1]) for j in range(6)], .15, .17, 2)
                    slab([pol(I * .42, k / 12 * math.tau) for k in range(12)], .15, .36, 1)
                slab([pol(I * .24, k / 10 * math.tau) for k in range(10)], .2, .4, 1); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
                self.add(bm, ['rubber', mat, 'black'], 40, 'wheel')
    def arches(self, body, x, front, rear, r, gap=.055, w=.34, flare=None, fw=.055, top=None):
        """Cuts the wheel housings and, with flare, lays a lip round each."""
        for y in (front, rear):
            for s in (1, -1): self.cut(body, self.cyl('gap', (s * (x + .02), y, r + .01), r + gap, w, 28))
        self.solid = [o for o in self.solid if o.name in bpy.data.objects]
        if flare:
            for y in (front, rear):
                R = r + gap; lo = min(v.co.z for v in body.data.vertices) + .012 - r; t0 = math.asin(max(-.3, min(.6, lo / R))); A = [t0 + (math.pi - 2 * t0) * k / 16 for k in range(17)]; P = lambda q, a: (y + q * math.cos(a), r + .01 + q * math.sin(a))
                for a, b in zip(A, A[1:]): self.lay('side', [P(R + .003, a), P(R + fw, a), P(R + fw, b), P(R + .003, b)], flare, .016, .03, 1)
    def plates(self, front, rear):
        if front: self.lay('front', [(-.155, front - .08), (.155, front - .08), (.155, front + .08), (-.155, front + .08)], 'plate', .012, .02, 1)
        if rear: self.lay('rear', [(-.155, rear - .08), (.155, rear - .08), (.155, rear + .08), (-.155, rear + .08)], 'plate', .012, .02, 1)
    def save(self, path):
        t = 0
        for o in self.parts: o.data.calc_loop_triangles(); t += len(o.data.loop_triangles)
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=True, export_image_format='AUTO'); print(self.name, t, 'triangles'); return t
