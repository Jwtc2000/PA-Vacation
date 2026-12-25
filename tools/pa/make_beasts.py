"""Makes the four-legged pets: the trail dog, the beagle and the tabby cat. Each is a plain clay model by someone else (CC BY 4.0), given proportions, a skeleton,
a painted coat and a hair length of our own. src/regions/pa/nature/beast.ts moves them.
The clay: "Dog" by Yury Misiyuk and "Cat Low Poly" by lilyjoyhanna on Sketchfab (addresses in public/assets/credits.json), as dog.glb and cat.glb.
usage: python3 -I tools/pa/make_beasts.py <folder with dog.glb and cat.glb>   (needs `pip install bpy`)   Writes public/assets/models/pa/beasts.bin, packed by gzip on the way out.
In metres, y up, looking along +z. Colours are linear."""
import json, os, struct, sys
import bpy
import numpy as np
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/assets/models/pa/beasts.bin')
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x) - a) / (b - a), 0, 1))
def C(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def clay(f, keep=None):
    """Vertices and triangles of a model, in y-up."""
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, f)); bpy.context.view_layer.update(); V, F, n = [], [], 0
    for o in bpy.data.objects:
        if o.type != 'MESH' or keep and o.name not in keep: continue
        M = np.array(o.matrix_world); v = np.array([p.co for p in o.data.vertices]) @ M[:3, :3].T + M[:3, 3]; o.data.calc_loop_triangles(); V.append(np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)); F.append(np.array([t.vertices for t in o.data.loop_triangles]) + n); n += len(v)
    V, F = np.concatenate(V), np.concatenate(F); k, i = np.unique(np.round(V / np.ptp(V) * 20000).astype(int), axis=0, return_inverse=True); W = np.zeros((len(k), 3)); np.add.at(W, i.ravel(), V); W /= np.bincount(i.ravel())[:, None]; F = i.ravel()[F]; return W, F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
def noise(p, f, seed=0):
    """Smooth noise from -1 to 1 at points p, f lumps to the metre."""
    r = np.random.default_rng(seed); g = r.uniform(-1, 1, (32, 32, 32)); q = p * f + 100; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + g[(i[:, 0] + a) % 32, (i[:, 1] + b) % 32, (i[:, 2] + c) % 32] * np.abs(1 - a - t[:, 0]) * np.abs(1 - b - t[:, 1]) * np.abs(1 - c - t[:, 2])
    return o

# ---------- shapes ----------
def dog_shape(v, legs, head, nose, scale):
    """legs: metres added to the legs. head: size of the head. nose: how much longer the muzzle is."""
    v = v.copy(); y = v[:, 1]; v[:, 1] = y + legs * st(.02, .24, y); k = st(.2, .34, v[:, 2]) * st(.33, .47, y); o = np.array([0, .47 + legs, .29]); v = v + (o + (v - o) * head - v) * k[:, None]
    m = np.maximum(0, v[:, 2] - .40) * st(.4, .45, y); v[:, 2] += m * (nose - 1); return v * scale
def joints(J, f): n = list(J); q = f(np.array([J[k][1] for k in n], float)); return {k: (J[k][0], q[i]) for i, k in enumerate(n)}
def legs4(F, H):
    """Front leg points and hind leg points, for both sides."""
    J = {}
    for s, x in (('L', 1), ('R', -1)):
        for tag, up, P in (('F', 'chest', F), ('H', 'hips', H)):
            for n, p in zip(('up', 'lo', 'paw', 'toe'), P): J[n + tag + s] = (up, (p[0] * x, p[1], p[2])); up = n + tag + s
    return J
DOGJ = {'hips': (None, (0, .335, -.16)), 'loin': ('hips', (0, .345, -.05)), 'chest': ('loin', (0, .345, .07)), 'neck': ('chest', (0, .39, .19)), 'head': ('neck', (0, .485, .30)), 'nose': ('head', (0, .49, .46)),
        'eye': ('head', (.039, .54, .4135)), 'snout': ('head', (0, .506, .482)), 'earL': ('head', (.075, .565, .33)), 'earR': ('head', (-.075, .565, .33)), 'tipL': ('earL', (.088, .47, .335)), 'tipR': ('earR', (-.088, .47, .335)),
        **{f'tail{i}': (f'tail{i - 1}' if i else 'hips', (0, .40 + i * .0285, -.225 - i * .035)) for i in range(5)}, 'tailend': ('tail4', (0, .54, -.40)), **legs4([(.066, .275, .155), (.068, .19, .137), (.062, .075, .15), (.060, .022, .175)], [(.062, .31, -.17), (.066, .205, -.135), (.056, .125, -.262), (.05, .022, -.245)])}
CATJ = {'hips': (None, (0, .175, -.125)), 'loin': ('hips', (0, .18, -.04)), 'chest': ('loin', (0, .175, .045)), 'neck': ('chest', (0, .18, .12)), 'head': ('neck', (0, .19, .175)), 'nose': ('head', (0, .19, .23)),
        'eye': ('head', (.0174, .2088, .2212)), 'snout': ('head', (0, .1935, .2405)), 'earL': ('head', (.028, .225, .195)), 'earR': ('head', (-.028, .225, .195)), 'tipL': ('earL', (.038, .25, .215)), 'tipR': ('earR', (-.038, .25, .215)),
        **{f'tail{i}': (f'tail{i - 1}' if i else 'hips', (0, .215 + i * .0275, -.17 - i * .0235)) for i in range(5)}, 'tailend': ('tail4', (0, .355, -.285)), **legs4([(.033, .125, .105), (.034, .085, .098), (.032, .03, .1), (.032, .008, .118)], [(.036, .15, -.12), (.04, .095, -.095), (.04, .05, -.15), (.04, .008, -.105)])}

# ---------- coats: colour, hair length in metres ----------
def eyes(v, c, L, J, r, dark):
    """Dark rims and short hair round the eyes, and a bare nose."""
    e = J['eye'][1]; d = np.linalg.norm(np.stack([abs(v[:, 0]), v[:, 1], v[:, 2]], 1) - e, axis=1); c = lay(c, dark, st(r * 1.75, r * 1.2, d)); L = L * (.15 + .85 * st(r * 1.3, r * 2.8, d)); q = np.linalg.norm((v - J['snout'][1]) / J['pad'], axis=1); k = st(1.25, 1, q); return lay(c, J['skin'], k), np.where(q < 1.3, 0, L)
def lay(c, col, k): return c + (C(col) - c) * np.clip(k, 0, 1)[:, None]
def trail(v, n, J):
    """Rust with a dark back and dark ears, cream on the muzzle, the chest, the socks and the tip of the tail. Longer hair on the ruff, the thighs and the tail."""
    x, y, z = v.T; ax = abs(x); w = noise(v, 22) * .5 + noise(v, 60, 1) * .3; hd = J['head'][1]; ey = J['eye'][1]
    c = np.tile(C('#9a5122'), (len(v), 1)); c = lay(c, '#4a2411', st(.40, .485, y + w * .03) * st(.36, .18, z)); c = lay(c, '#c98a4c', st(.33, .26, y + w * .04)); c = lay(c, '#e9d3b0', st(-.1, -.75, n[:, 1] + w * .3) * (y > .2) * (y < .36) * (z < .2))
    c = lay(c, '#f0e3cc', st(.35, .8, n[:, 2] - n[:, 1] * .3 + w * .35) * st(.12, .2, z) * (y < hd[1] + .01) * st(.2, .27, y) * st(.095, .07, ax + w * .01)); c = lay(c, '#f0e3cc', st(.125, .095, y + w * .025)); c = lay(c, '#f0e3cc', st(-.345, -.375, z + w * .02) * (y > .4))
    face = z > hd[2] + .03; low = st(ey[1] - .012, ey[1] - .034, y + w * .006); c = lay(c, '#f1e5d0', low * st(hd[2] + .06, hd[2] + .1, z)); c = lay(c, '#f1e5d0', st(.010, .004, ax + w * .004) * face * (y > ey[1] - .04)); c = lay(c, '#5a2c14', st(.012, .02, ax) * st(ey[1] + .012, ey[1] + .04, y) * face * .6)
    ear = J['ears']; c = lay(c, '#3d1e0f', ear * .92); L = .011 + .007 * st(.12, .2, z) * (y < hd[1] + .05) + .005 * st(-.12, -.2, z) * (y > .28) + .012 * st(-.24, -.3, z) * (y > .38); L = L * (1 - .74 * (z > hd[2] + .02)) * (1 - .55 * ear); L = np.where(y < .16, .0035, np.where(y < .26, np.minimum(L, .0065), L)); return eyes(v, c, L, J, .0105, '#1c0f08')
def beagle(v, n, J):
    x, y, z = v.T; ax = abs(x); w = noise(v, 26, 3) * .5 + noise(v, 70, 4) * .25; hd = J['head'][1]; c = np.tile(C('#a9622d'), (len(v), 1)); sad = st(.245, .285, y + w * .03) * st(.145, .10, z + w * .03) * st(-.24, -.2, z); c = lay(c, '#15120f', sad)
    c = lay(c, '#f1ece2', np.maximum(st(.235, .205, y + w * .03), st(.1, .6, n[:, 2] - n[:, 1] * .3 + w * .3) * st(.1, .15, z) * (y < hd[1] + .01))); c = lay(c, '#f1ece2', st(-.285, -.31, z + w * .01) * (y > .33)); c = lay(c, '#15120f', st(-.185, -.2, z) * st(-.285, -.27, z) * (y > .325))
    face = z > hd[2] + .03; ey = J['eye'][1]; c = lay(c, '#f5f0e6', np.maximum(st(ey[1] - .008, ey[1] - .026, y + w * .005) * st(hd[2] + .05, hd[2] + .085, z), np.maximum(st(.013, .006, ax + w * .003) * face * (y > ey[1] - .03), st(ey[2] + .035, ey[2] + .055, z)))); ear = J['ears']; c = lay(c, '#8a4a20', ear); L = np.full(len(v), .0042) * (1 - .5 * (z > hd[2] + .02)); L[y < .13] = .002; return eyes(v, c, L, J, .0095, '#1a100a')
def tabby(v, n, J):
    """A brown tabby with a white bib and socks. The stripes run down the flanks, round the legs and round the tail."""
    x, y, z = v.T; ax = abs(x); w = noise(v, 30, 5); w2 = noise(v, 90, 6); hd = J['head'][1]; c = np.tile(C('#8d7355'), (len(v), 1)); c = lay(c, '#b59a78', st(.16, .11, y)); body = (z < .155) & (z > -.175); t = z + .012 * np.sin(y * 42) + w * .006
    s = np.where(body, st(.15, .75, np.sin(t * 2 * np.pi / .032) + w2 * .35) * st(.10, .14, y), 0); s = np.maximum(s, body * st(.010, .004, ax + w2 * .002) * (y > .2)); lg = (y < .115); s = np.where(lg, st(.2, .8, np.sin(y * 2 * np.pi / .021 + z * 18) + w2 * .3), s)
    a, b = J['tail0'][1], J['tailend'][1]; d = (b - a) / np.linalg.norm(b - a); q = (v - a) @ d; tail = z < -.175; s = np.where(tail, st(-.1, .5, np.sin(q * 2 * np.pi / .034) + w2 * .2), s); s = np.maximum(s, tail * st(.15, .165, q)); fc = z > .165; s = np.where(fc & (y > hd[1] + .017), st(.0, .6, np.cos(ax * 2 * np.pi / .0165)) * st(.245, .225, z), s); s = np.where(fc & (y <= hd[1] + .017) & (ax > .024), st(.2, .8, np.sin(y * 2 * np.pi / .014 + ax * 90)) * .8, s)
    c = lay(c, '#2b2119', s * .92); wh = np.maximum(st(.2, .7, n[:, 2] - n[:, 1] * .4 + w * .3) * st(.11, .135, z) * (y < hd[1] - .012), st(.034, .022, y + w * .006)); wh = np.maximum(wh, st(hd[2] + .036, hd[2] + .044, z) * st(hd[1] + .006, hd[1] - .004, y) * (ax < .02)); c = lay(c, '#f0e9dd', wh); ear = J['ears']; c = lay(c, '#4a3a2b', ear * .5); c = lay(c, '#b98476', ear * st(.4, .8, n[:, 2]) * st(.226, .234, y))
    L = np.full(len(v), .0062) + .003 * ((z > .1) & (y < .17) & (y > .09)) + .003 * tail; L = L * (1 - .7 * fc) * (1 - .6 * ear); L[y < .06] = .0022; return eyes(v, c, L, J, .0088, '#241a12')

def blender(V, F, tris):
    """A mesh object with about so many triangles."""
    m = bpy.data.meshes.new('b'); m.from_pydata([(x, -z, y) for x, y, z in V], [], F.tolist()); m.update(); o = bpy.data.objects.new('b', m); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if len(F) > tris: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris / len(F); bpy.ops.object.modifier_apply(modifier='d')
    m.calc_loop_triangles(); return o, np.array([(p.co.x, p.co.z, -p.co.y) for p in m.vertices]), np.array([t.vertices for t in m.loop_triangles])
def finer(V, F):
    """Every triangle in four, rounded off."""
    m = bpy.data.meshes.new('s'); m.from_pydata(V.tolist(), [], F.tolist()); o = bpy.data.objects.new('s', m); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; d = o.modifiers.new('s', 'SUBSURF'); d.levels = 1; d.subdivision_type = 'CATMULL_CLARK'; bpy.ops.object.modifier_apply(modifier='s'); m.calc_loop_triangles(); return np.array([p.co for p in m.vertices]), np.array([t.vertices for t in m.loop_triangles])
def normals(V, F): n = np.zeros_like(V); f = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); [np.add.at(n, F[:, i], f) for i in range(3)]; return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
def weigh(o, J):
    """Blender works out how much each bone pulls at each vertex, from heat that spreads out of the bones."""
    names = [n for n in J if n not in ('nose', 'tailend', 'eye', 'snout')]; A = bpy.data.armatures.new('a'); r = bpy.data.objects.new('a', A); bpy.context.collection.objects.link(r); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = r; bpy.ops.object.mode_set(mode='EDIT'); K = {}; P = lambda p: (p[0], -p[2], p[1]); tail = {'hips': 'loin', 'loin': 'chest', 'chest': 'neck', 'neck': 'head', 'head': 'nose', 'tail4': 'tailend', 'earL': 'tipL', 'earR': 'tipR'}
    for n in names:
        b = A.edit_bones.new(n); b.head = P(J[n][1]); kid = tail.get(n) or next((k for k in J if J[k][0] == n), None); e = J[kid][1] if kid else J[n][1] + (np.array([0, -.035, 0]) if n[:3] == 'tip' else np.array([0, -.004, .03])) * (J['head'][1][1] / .5); b.tail = P(e); K[n] = b
    for n in names:
        if J[n][0]: K[n].parent = K[J[n][0]]
    bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); r.select_set(True); bpy.context.view_layer.objects.active = r; bpy.ops.object.parent_set(type='ARMATURE_AUTO'); W = np.zeros((len(o.data.vertices), len(names))); G = {g.index: names.index(g.name) for g in o.vertex_groups}
    for v in o.data.vertices:
        for g in v.groups: W[v.index, G[g.group]] = g.weight
    bad = W.sum(1) < 1e-6
    if bad.any(): co = np.array([v.co for v in o.data.vertices]); good = np.where(~bad)[0]; W[bad] = W[good[np.argmin(((co[bad][:, None] - co[good][None]) ** 2).sum(-1), 1)]]; print('  without heat', bad.sum())
    return names, W
def smooth(W, F, n):
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); d = np.bincount(e[:, 0], minlength=len(W))[:, None]
    for _ in range(n): s = np.zeros_like(W); np.add.at(s, e[:, 0], W[e[:, 1]]); W = W * .4 + s / np.maximum(d, 1) * .6
    return W
def crisp(W, names, a, b):
    """Heat leaks from the ears into the forehead. Hand the faint part of it back to the head."""
    k = [i for i, n in enumerate(names) if n[:3] in ('ear', 'tip')]; e = W[:, k].sum(1); keep = np.where(e > 1e-6, st(a, b, e) / np.maximum(e, 1e-6), 1); W = W.copy(); lost = e * (1 - keep); W[:, k] *= keep[:, None]; W[:, names.index('head')] += np.maximum(lost, 0); return W / W.sum(1, keepdims=True)
def ears(V, W, names): k = [i for i, n in enumerate(names) if n[:3] in ('ear', 'tip')]; return st(.35, .8, W[:, k].sum(1))
PADS = {'dog': {'pad': np.array([.021, .017, .026]), 'skin': '#0c0908'}, 'beagle': {'pad': np.array([.0175, .0145, .021]), 'skin': '#0c0908'}, 'cat': {'pad': np.array([.0058, .0045, .007]), 'skin': '#b06a60'}}
def pack(kind, V, F, J, coat, skin, fur):
    out = {'bones': None, 'parts': []}; blob = b''
    for tris in (skin, fur):
        o, v, f = blender(V, F, tris); names, W = weigh(o, J); W = crisp(smooth(W, f, 2), names, *((.6, .98) if kind == 'cat' else (.25, .85))); n = normals(v, f); c, L = coat(v, n, {**J, 'ears': ears(v, W, names), **PADS[kind]}); i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w = np.round(w / w.sum(1, keepdims=True) * 255); w[:, 0] += 255 - w.sum(1)
        out['parts'].append({'v': len(v), 'i': f.size}); blob += (v / .7 * 32767).astype('<i2').tobytes() + np.round(n * 127).astype('i1').tobytes() + np.round(np.clip(c, 0, 1) ** .5 * 255).astype('u1').tobytes() + np.clip(np.round(L / .03 * 255), 0, 255).astype('u1').tobytes() + i.astype('u1').tobytes() + w.astype('u1').tobytes(); blob += b'\0' * (-len(blob) % 4); blob += f.astype('<u2').tobytes(); blob += b'\0' * (-len(blob) % 4); print(kind, len(v), len(f))
    out['bones'] = [[n, J[n][0] or '', *np.round(J[n][1], 4).tolist()] for n in names]; out['eye'], out['nose'] = ([round(float(x), 4) for x in J[k][1]] for k in ('eye', 'snout')); return out, blob
def main():
    H, B = {}, b''; d, df = clay('dog.glb'); d = np.stack([d[:, 2], d[:, 1], -d[:, 0]], 1) / 24.26 * .6
    c, cf = clay('cat.glb', ['Object_2']); c = c / 36.6 * .36; c, cf = finer(c, cf)
    long, short = (lambda v: dog_shape(v, .075, .9, 1.12, 1)), (lambda v: dog_shape(v, .0, .98, 1.05, .8))
    for k, V, F, J, coat, a, b in (('dog', long(d), df, joints(DOGJ, long), trail, 12000, 6000), ('beagle', short(d), df, joints(DOGJ, short), beagle, 12000, 5000), ('cat', c, cf, joints(CATJ, lambda v: v), tabby, 14000, 6000)):
        h, b_ = pack(k, V, F, J, coat, a, b); h['at'] = len(B); B += b_; H[k] = h
    j = json.dumps(H, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(OUT, 'wb').write(struct.pack('<I', len(j)) + j + B); print(os.path.getsize(OUT) >> 10, 'KB')
if __name__ == '__main__': main()
