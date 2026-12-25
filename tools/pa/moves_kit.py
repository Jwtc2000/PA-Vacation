"""People's movements: reading recorded clips onto our skeleton, bending limbs, keyframes and writing the file.
A Move holds the turn of every bone in the world (quaternions x, y, z, w) and the place of the hips, frame by frame.
Our skeleton rests with every bone unturned, facing +z, the left side at +x. Used by make_moves.py."""
import json, struct
import numpy as np

# ---------- quaternions, all arrays end in 4
def unit(a): return a / np.maximum(1e-12, np.linalg.norm(a, axis=-1, keepdims=True))
def mul(a, b):
    a, b = np.broadcast_arrays(a, b); v = np.cross(a[..., :3], b[..., :3]) + a[..., 3:] * b[..., :3] + b[..., 3:] * a[..., :3]
    return np.concatenate([v, a[..., 3:] * b[..., 3:] - (a[..., :3] * b[..., :3]).sum(-1, keepdims=True)], -1)
def inv(a): return a * np.array([-1, -1, -1, 1.])
def rot(q, v):
    q, v = np.broadcast_arrays(q, np.concatenate([np.broadcast_to(v, np.broadcast_shapes(np.shape(v), q[..., :3].shape)), np.zeros(np.broadcast_shapes(np.shape(v), q[..., :3].shape)[:-1] + (1,))], -1))
    t = 2 * np.cross(q[..., :3], v[..., :3]); return v[..., :3] + q[..., 3:] * t + np.cross(q[..., :3], t)
def axis(ax, deg):
    """Turn about an axis by degrees; deg may be an array over frames."""
    h = np.radians(np.asarray(deg, float))[..., None] / 2; return np.concatenate([np.sin(h) * unit(np.asarray(ax, float)), np.cos(h)], -1)
X, Y, Z = np.eye(3)
def euler(x=0, y=0, z=0): return mul(axis(Y, y), mul(axis(X, x), axis(Z, z)))
def frame(d, h):
    """The turn that takes the plain axes to: x along d, y as near h as it can be."""
    d = unit(np.asarray(d, float)); h = np.asarray(h, float); h = unit(h - d * (h * d).sum(-1, keepdims=True)); d, h = np.broadcast_arrays(d, h)
    return from_matrix(np.stack([d, h, np.cross(d, h)], -1))
def from_matrix(m):
    w = np.sqrt(np.maximum(0, 1 + m[..., 0, 0] + m[..., 1, 1] + m[..., 2, 2])) / 2; x = np.sqrt(np.maximum(0, 1 + m[..., 0, 0] - m[..., 1, 1] - m[..., 2, 2])) / 2
    y = np.sqrt(np.maximum(0, 1 - m[..., 0, 0] + m[..., 1, 1] - m[..., 2, 2])) / 2; z = np.sqrt(np.maximum(0, 1 - m[..., 0, 0] - m[..., 1, 1] + m[..., 2, 2])) / 2
    c = [np.stack([x, (m[..., 0, 1] + m[..., 1, 0]) / 4 / np.maximum(x, 1e-9), (m[..., 0, 2] + m[..., 2, 0]) / 4 / np.maximum(x, 1e-9), (m[..., 2, 1] - m[..., 1, 2]) / 4 / np.maximum(x, 1e-9)], -1),
         np.stack([(m[..., 0, 1] + m[..., 1, 0]) / 4 / np.maximum(y, 1e-9), y, (m[..., 1, 2] + m[..., 2, 1]) / 4 / np.maximum(y, 1e-9), (m[..., 0, 2] - m[..., 2, 0]) / 4 / np.maximum(y, 1e-9)], -1),
         np.stack([(m[..., 0, 2] + m[..., 2, 0]) / 4 / np.maximum(z, 1e-9), (m[..., 1, 2] + m[..., 2, 1]) / 4 / np.maximum(z, 1e-9), z, (m[..., 1, 0] - m[..., 0, 1]) / 4 / np.maximum(z, 1e-9)], -1),
         np.stack([(m[..., 2, 1] - m[..., 1, 2]) / 4 / np.maximum(w, 1e-9), (m[..., 0, 2] - m[..., 2, 0]) / 4 / np.maximum(w, 1e-9), (m[..., 1, 0] - m[..., 0, 1]) / 4 / np.maximum(w, 1e-9), w], -1)]
    k = np.argmax(np.stack([x, y, z, w], -1), -1); return unit(np.take_along_axis(np.stack(c, -2), k[..., None, None], -2)[..., 0, :])
def nlerp(a, b, t):
    b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); return unit(a + (b - a) * np.asarray(t)[..., None])
def smooth(q):
    """Keeps neighbours on the same side, so that nothing spins the long way round."""
    q = q.copy(); s = np.sign((q[1:] * q[:-1]).sum(-1)); s[s == 0] = 1; q[1:] *= np.cumprod(s, 0)[..., None]; return q

# ---------- our skeleton
BONES = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head'] + [b + s for s in ('_l', '_r') for b in ('clavicle', 'upperarm', 'lowerarm', 'hand', 'thumb_01', 'thumb_02', 'thumb_03', 'index_01', 'index_02', 'index_03', 'middle_01', 'middle_02', 'middle_03', 'thigh', 'calf', 'foot', 'ball')]
def glb(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
class Rig:
    def load(self, path):
        j, _ = glb(path); N = j['nodes']; at = {n.get('name'): i for i, n in enumerate(N)}; up = {c: i for i, n in enumerate(N) for c in n.get('children', [])}
        self.up = {b: N[up[at[b]]].get('name') if b != 'root' else None for b in BONES}; self.off = {b: np.array(N[at[b]].get('translation', [0, 0, 0]), float) for b in BONES}
        self.rest = {}
        for b in BONES: self.rest[b] = self.off[b] + (self.rest[self.up[b]] if self.up[b] else 0)
        self.fr = frames(self.rest)
def frames(P):
    """How each limb bone lies at rest: where it points and which way its joint folds."""
    F = {}
    for s in ('_l', '_r'):
        for a, b, c in (('upperarm', 'lowerarm', 'hand'), ('thigh', 'calf', 'foot')):
            d1, d2 = P[b + s] - P[a + s], P[c + s] - P[b + s]; h = np.cross(d1, d2); F[a + s] = frame(d1, h); F[b + s] = frame(d2, h)
        m = P['middle_01' + s] - P['hand' + s]; F['hand' + s] = frame(m, P['index_01' + s] - P['middle_01' + s])
        t = P['ball' + s] - P['foot' + s]; F['foot' + s] = frame([t[0], 0, t[2]], Y); F['ball' + s] = F['foot' + s]
    return F
RIG = Rig()

# ---------- a movement
class Move:
    def __init__(self, W, pel, fps): self.W, self.pel, self.fps = W, pel, fps
    def __len__(self): return len(self.pel)
    def copy(self): return Move({b: q.copy() for b, q in self.W.items()}, self.pel.copy(), self.fps)
    def cut(self, a, b): return Move({k: q[a:b] for k, q in self.W.items()}, self.pel[a:b], self.fps)
    def at(self, t, fps):
        """Reads the movement at fractional frames t."""
        t = np.clip(t, 0, len(self) - 1); i = np.minimum(t.astype(int), max(0, len(self) - 2)); f = t - i; j = np.minimum(i + 1, len(self) - 1)
        return Move({b: nlerp(q[i], q[j], f) for b, q in self.W.items()}, self.pel[i] + (self.pel[j] - self.pel[i]) * f[:, None], fps)
    def local(self): return {b: self.W[b] if RIG.up[b] is None else mul(inv(self.W[RIG.up[b]]), self.W[b]) for b in BONES}
    @staticmethod
    def of(L, pel, fps):
        W = {}
        for b in BONES: W[b] = L[b] if RIG.up[b] is None else mul(W[RIG.up[b]], L[b])
        return Move(W, pel, fps)
    def pos(self, *names):
        P = {'root': np.zeros_like(self.pel), 'pelvis': self.pel}
        for b in BONES[2:]: P[b] = P[RIG.up[b]] + rot(self.W[RIG.up[b]], RIG.off[b])
        return P if not names else P[names[0]] if len(names) == 1 else [P[n] for n in names]
    def turn(self, bone, q):
        """Turns a bone in the world and everything that hangs on it."""
        kids = {bone}
        for b in BONES:
            if RIG.up[b] in kids: kids.add(b)
        for b in kids: self.W[b] = mul(q, self.W[b])
        return self
    def lean(self, bone, x=0, y=0, z=0):
        """Turns a bone about the person's own axes, which are those of the hips' heading at rest: the world's."""
        return self.turn(bone, euler_f(x, y, z))
    def limb(self, top, target, pole):
        """Bends an arm ('upperarm_l') or leg ('thigh_l') so that its end reaches target; pole is where the elbow or knee points. The hand or foot keeps its turn in the world."""
        s = top[-2:]; mid, end = ('lowerarm' + s, 'hand' + s) if top[0] == 'u' else ('calf' + s, 'foot' + s); l1, l2 = np.linalg.norm(RIG.off[mid]), np.linalg.norm(RIG.off[end])
        a = self.pos(top); d = target - a; L = np.clip(np.linalg.norm(d, axis=-1, keepdims=True), abs(l1 - l2) + .02, (l1 + l2) * .9985); d = unit(d); x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = np.sqrt(np.maximum(0, l1 * l1 - x * x))
        pole = np.broadcast_to(np.asarray(pole, float), d.shape); n = unit(pole - d * (pole * d).sum(-1, keepdims=True)); e = d * x + n * h; f = d * L - e; hinge = np.cross(n, d) * -1
        # the fold axis at rest is (upper x lower); with the joint out at n that is d x n turned round
        hinge = np.cross(e, f); flat = np.linalg.norm(hinge, axis=-1, keepdims=True) < 1e-6; hinge = np.where(flat, -np.cross(n, d) * 1., hinge)
        self.W[top] = mul(frame(e, hinge), inv(RIG.fr[top])); self.W[mid] = mul(frame(f, hinge), inv(RIG.fr[mid])); return self
    def hand(self, s, fingers, thumb):
        """Points the fingers one way and the thumb's side of the hand another."""
        keep = {b: v for b, v in self.local().items() if b.endswith(s) and b.split('_')[0] in ('thumb', 'index', 'middle')}
        F = np.broadcast_to(np.asarray(fingers, float), self.pel.shape); T = np.broadcast_to(np.asarray(thumb, float), self.pel.shape); self.W['hand' + s] = mul(frame(F, T), inv(RIG.fr['hand' + s]))
        for b, v in keep.items(): self.W[b] = mul(self.W[RIG.up[b]], v)
        return self
    def foot(self, s, toes, up=Y, bend=0):
        """Points a foot; bend lifts the toes, in degrees."""
        F = np.broadcast_to(np.asarray(toes, float), self.pel.shape); q = frame(F, np.broadcast_to(np.asarray(up, float), self.pel.shape)); self.W['foot' + s] = mul(q, inv(RIG.fr['foot' + s]))
        side = rot(q, Z); self.W['ball' + s] = mul(axis(side, np.broadcast_to(np.asarray(bend, float), len(self))), self.W['foot' + s]); return self
    def fingers(self, s, curl, thumb=None):
        """Closes a hand: 0 flat, 1 a fist. curl may change over time."""
        R = RIG.rest; f = unit(R['middle_01' + s] - R['hand' + s]); ac = R['index_01' + s] - R['middle_01' + s]; ac = unit(ac - f * (ac @ f)); palm = np.cross(f, ac); palm = palm * np.sign(palm @ (R['thumb_02' + s] - R['hand' + s])); ax = np.cross(f, palm); c = np.broadcast_to(np.asarray(curl, float), len(self)); th = c if thumb is None else np.broadcast_to(np.asarray(thumb, float), len(self))
        for n, k in (('index', .86), ('middle', 1.)):
            for i, d in (('_01', 72), ('_02', 88), ('_03', 60)): b = n + i + s; self.W[b] = mul(self.W[RIG.up[b]], axis(ax, c * d * k))
        tx = unit(np.cross(R['thumb_02' + s] - R['thumb_01' + s], palm * .35 - ac))  # the thumb folds across the palm
        for i, d in (('_01', 22), ('_02', 40), ('_03', 55)): b = 'thumb' + i + s; self.W[b] = mul(self.W[RIG.up[b]], axis(tx, th * d))
        return self
    def soles(self):
        """Height of the lower of heel and toe for each foot, 0 at rest."""
        P = self.pos(); o = []
        for s in ('_l', '_r'):
            ank = RIG.rest['foot' + s][1]; heel = P['foot' + s] + rot(self.W['foot' + s], np.array([0, -ank, -.045])); ball = P['ball' + s] + rot(self.W['ball' + s], np.array([0, -RIG.rest['ball' + s][1], 0])); o.append(np.minimum(heel[:, 1], ball[:, 1]))
        return np.stack(o, 1)
def euler_f(x, y, z):
    x, y, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float), np.asarray(z, float)); return euler(x, y, z)
def mix(a, b, t, bones=None):
    """Blends two movements of one length bone by bone, in local turns. t may change over time."""
    A, B = a.local(), b.local(); t = np.broadcast_to(np.asarray(t, float), len(a)); return Move.of({k: nlerp(A[k], B[k], t) if bones is None or k in bones else A[k] for k in BONES}, a.pel + (b.pel - a.pel) * t[:, None] if bones is None or 'pelvis' in bones else a.pel, a.fps)
UPPER = [b for b in BONES if b.split('_')[0] in ('spine', 'neck', 'Head', 'clavicle', 'upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle')]
def close(m):
    """Makes the last frame equal the first by spreading the gap over the whole length."""
    n = len(m); t = np.arange(n) / (n - 1); L = m.local(); o = {}
    for b in BONES:
        q = smooth(L[b]); g = mul(q[0], inv(q[-1])); g = np.where(g[3] < 0, -g, g); I = np.array([0, 0, 0, 1.]); o[b] = mul(nlerp(np.broadcast_to(I, (n, 4)), np.broadcast_to(g, (n, 4)), t - .5), q)
        o[b][-1] = o[b][0] if (o[b][-1] @ o[b][0]) > 0 else -o[b][0]
    p = m.pel - (m.pel[-1] - m.pel[0]) * (t - .5)[:, None]; p[-1] = p[0]; return Move.of(o, p, m.fps)

# ---------- keyframes
def keys(n, T, K, loop=False):
    """A smooth curve through {time: value} read at n even steps over T seconds. It never swings past a key."""
    ks = sorted(K); v = np.array([np.asarray(K[k], float) for k in ks]); one = v.ndim == 1; v = v[:, None] if one else v; ks = np.array(ks, float)
    if loop: ks = np.r_[ks[-1] - T, ks, ks[0] + T] if len(ks) else ks; v = np.r_[v[-1:], v, v[:1]]
    d = np.diff(v, axis=0) / np.maximum(1e-6, np.diff(ks))[:, None]; m = np.zeros_like(v)
    if len(ks) > 2: a, b = d[:-1], d[1:]; m[1:-1] = np.where(a * b > 0, 2 * a * b / np.where(np.abs(a + b) < 1e-9, 1, a + b), 0)
    t = np.linspace(0, T, n); i = np.clip(np.searchsorted(ks, t, 'right') - 1, 0, max(0, len(ks) - 2)); h = (ks[np.minimum(i + 1, len(ks) - 1)] - ks[i]); u = np.clip((t - ks[i]) / np.maximum(h, 1e-6), 0, 1)[:, None]; h = h[:, None]; j = np.minimum(i + 1, len(ks) - 1)
    o = v[i] * (2 * u**3 - 3 * u**2 + 1) + m[i] * h * (u**3 - 2 * u**2 + u) + v[j] * (3 * u**2 - 2 * u**3) + m[j] * h * (u**3 - u**2); return o[:, 0] if one else o

# ---------- recorded clips
STAND = {'pelvis': 1, 'spine_01': 2, 'spine_02': 1, 'spine_03': 1, 'neck_01': 5, 'Head': 2, 'clavicle_l': 0, 'clavicle_r': 0}
CAL = {}
def calibrate(path):
    """The recording's skeleton stands differently from ours. A take of the actor just standing says how each bone of the trunk maps to an upright stance (STAND, degrees of forward bend)."""
    CAL.clear(); m = read(path); m = spin(m, -heading(m).mean())
    for b, d in STAND.items(): a = smooth(m.W[b]); CAL[b] = mul(inv(unit(a.mean(0))), axis(X, d))
    for t in ('_l', '_r'): CAL['hand' + t] = inv(unit(smooth(mul(inv(m.W['lowerarm' + t]), m.W['hand' + t])).mean(0)))  # hanging hands lie straight below the forearm, as at rest
def heading(m, bone='pelvis'):
    f = rot(m.W[bone], Z); return np.degrees(np.unwrap(np.arctan2(f[:, 0], f[:, 2])))
def read(path):
    """A 100STYLE clip (GLB, one take) on our skeleton, 60 frames a second, hips free in the world."""
    j, b = glb(path); N = j['nodes']; up = {c: i for i, n in enumerate(N) for c in n.get('children', [])}; name = {i: n.get('name') for i, n in enumerate(N)}; ids = {v: k for k, v in name.items()}
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; assert a['componentType'] == 5126; return np.frombuffer(b, '<f4', a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k).astype(float)
    an = j['animations'][0]; Q, T, n = {}, {}, 0
    for c in an['channels']:
        v = acc(an['samplers'][c['sampler']]['output']); n = len(v); (Q if c['target']['path'] == 'rotation' else T)[c['target']['node']] = v
    def world(anim):
        W, P = {}, {}
        def go(i):
            if i in W: return
            q = np.array(N[i].get('rotation', [0, 0, 0, 1.])); t = np.array(N[i].get('translation', [0, 0, 0.])); k = n if anim else 1; q = Q[i] if anim and i in Q else np.broadcast_to(q, (k, 4)); t = T[i] if anim and i in T else np.broadcast_to(t, (k, 3))
            if i in up: go(up[i]); W[i] = mul(W[up[i]], q); P[i] = P[up[i]] + rot(W[up[i]], t)
            else: W[i] = q; P[i] = t
        for i in ids.values(): go(i)
        return W, P
    W0, P0 = world(False); W1, P1 = world(True); F = frames({b: P0[ids[b]][0] for b in BONES if b in ids}); out = {}
    for b in BONES:
        if b == 'root': out[b] = np.tile([0, 0, 0, 1.], (n, 1)); continue
        d = mul(W1[ids[b]], inv(W0[ids[b]])); out[b] = mul(d, mul(F[b], inv(RIG.fr[b]))) if b in F else mul(d, CAL[b]) if b in CAL else d
    for t in ('_l', '_r'):
        if 'hand' + t in CAL: out['hand' + t] = mul(out['hand' + t], CAL['hand' + t])
    hips = (P1[ids['thigh_l']] + P1[ids['thigh_r']]) / 2; mid = (RIG.off['thigh_l'] + RIG.off['thigh_r']) / 2; m = Move(out, hips - rot(out['pelvis'], mid), 60); fwd = rot(out['pelvis'], Z)
    for s in ('_l', '_r'): m.limb('thigh' + s, P1[ids['foot' + s]] * [1, 1, 1] + [0, RIG.rest['foot' + s][1] - P0[ids['foot' + s]][0][1], 0], P1[ids['calf' + s]] * 2 - P1[ids['thigh' + s]] - P1[ids['foot' + s]] + fwd * .05)
    return m
def spin(m, deg, at=None):
    """Turns the whole person about the vertical; deg may change over time."""
    q = axis(Y, np.broadcast_to(np.asarray(deg, float), len(m))); o = 0 if at is None else at; return Move({b: v if b == 'root' else mul(q, v) for b, v in m.W.items()}, rot(q, m.pel - o) + o, m.fps)

# ---------- writing
def write(path, clips, fps=24):
    head, body = {'fps': fps, 'bones': BONES_OUT, 'clips': []}, b''
    for n, m in clips.items():
        L = m.local(); q = np.stack([smooth(L[b]) for b in BONES_OUT], 1); raw = np.round(np.clip(q, -1, 1) * 32767).astype('<i2').tobytes() + m.pel.astype('<f4').tobytes(); head['clips'].append({'n': n, 'f': len(m), 'd': round((len(m) - 1) / m.fps, 5), 'o': len(body)}); body += raw
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-(4 + len(h)) % 4); open(path, 'wb').write(struct.pack('<I', len(h)) + h + body)
BONES_OUT = BONES
