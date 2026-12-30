"""Makes how people move: public/assets/chars/pa_moves.bin (same layout as the original's anims.bin, read by src/npc/chars.ts).
Walks, idles, folded arms and the phone are recordings of a real actor: the 100STYLE dataset by Ian Mason (CC BY 4.0), in the
GLB copy on Hugging Face (codepawl/100style-glb). Everything else is posed here by keyframes on top of the same actor's idle.
Usage: python3 tools/pa/make_moves.py [folder for the downloads]"""
import os, sys, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from moves_kit import *

HERE = os.path.dirname(os.path.abspath(__file__)); CH = os.path.join(HERE, '../../public/assets/chars'); FPS = 24
CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/100style'; SRC = 'https://huggingface.co/datasets/codepawl/100style-glb/resolve/main/engine/{0}/{0}.glb'
def take(n):
    p = os.path.join(CACHE, n + '.glb')
    if not os.path.exists(p): os.makedirs(CACHE, exist_ok=True); urllib.request.urlretrieve(SRC.format(n), p)
    return read(p)

# ---------- walking
def steps(m, s):
    """Frames where a foot comes down in front."""
    P = m.pos(); f = rot(m.W['pelvis'], Z); f[:, 1] = 0; f = unit(f); z = ((P['foot' + s] - m.pel) * f).sum(-1); k = np.ones(5) / 5; z = np.convolve(z, k, 'same')
    return [i for i in range(8, len(z) - 8) if z[i] == z[i - 8:i + 9].max() and z[i] > .08]
def cycle(m, fast=80):
    """The straightest, best closing step pair of a take, walking on the spot towards +z. Returns it with its own speed."""
    st = steps(m, '_l'); best = None; sp = []
    for a, b in zip(st, st[1:]):
        if 25 < b - a < 150: d = m.pel[b] - m.pel[a]; sp.append(np.hypot(d[0], d[2]) / (b - a) * 60)
    lim = np.percentile(sp, fast); L = m.local()
    for a, b in zip(st, st[1:]):
        if not 25 < b - a < 150: continue
        d = m.pel[b] - m.pel[a]; v = np.hypot(d[0], d[2]) / (b - a) * 60
        if v < lim: continue
        h0 = np.degrees(np.arctan2(d[0], d[2])); c = m.cut(a, b + 1); h = (heading(c) - h0 + 180) % 360 - 180
        gap = sum(1 - abs((L[x][a] * L[x][b]).sum()) for x in BONES if x != 'pelvis' and x != 'root') * 60 + abs(h[-1] - h[0]) * .12 + abs(h.mean()) * .15 + abs(np.log((b - a) / np.median(np.diff(st)))) * 3
        if best is None or gap < best[0]: best = gap, a, b, h0, v
    _, a, b, h0, v = best; c = spin(m.cut(a, b + 1), -h0); n = len(c); t = np.arange(n)[:, None] / (n - 1); c.pel = c.pel - c.pel[0] - (c.pel[-1] - c.pel[0]) * t * [1, 0, 1] + [0, c.pel[0, 1], 0]; c.pel[:, [0, 2]] -= c.pel[:, [0, 2]].mean(0)
    return c, v, (b - a) / 60
def even(m, n): return m.at(np.linspace(0, len(m) - 1, n), FPS)
def walk(name, speed, T, fast=80, lean=0, wide=1.):
    """A recorded walk opened up to a street pace: the actor had a small room and took short steps."""
    c, v, t0 = cycle(take(name), fast); m = close(even(c, round(T * FPS) + 1)); k = speed * T / (v * t0); print(f'  {name}: recorded {v:.2f} m/s, {t0:.2f} s a cycle, steps opened {k:.2f}x')
    P = m.pos(); F = {s: P['foot' + s] - m.pel for s in ('_l', '_r')}; pole = {s: P['calf' + s] * 2 - P['thigh' + s] - P['foot' + s] + np.array([0, 0, .12]) for s in F}; low = np.percentile(m.soles().min(1), 10); up = {s: rot(m.W['foot' + s], Z) for s in F}
    mid = np.mean([F[s][:, 2].mean() for s in F])
    for s in F: F[s] = (F[s] - [0, 0, mid]) * [wide, 1, k] + [0, 0, .015]
    y = m.pel[:, 1] - low; feet = {s: F[s] + np.c_[m.pel[:, 0], y, 0 * y] for s in F}
    for s in F:  # toes lift more before the heel lands and drop more on push off, as steps get longer
        d = up[s]; d[:, 1] *= 1 + (k - 1) * .45; ank = RIG.rest['foot' + s][1]; m.foot(s, d, bend=0)
    reach = (np.linalg.norm(RIG.off['calf_l']) + np.linalg.norm(RIG.off['foot_l'])) * .985; top = np.full(len(m), 9.); hips = m.pos(); 
    for s in F: h = hips['thigh' + s] - m.pel; d = feet[s] - [0, 0, 0] - np.c_[m.pel[:, 0], 0 * y, 0 * y] - h * [1, 0, 1]; top = np.minimum(top, feet[s][:, 1] + np.sqrt(np.maximum(.01, reach**2 - d[:, 0]**2 - d[:, 2]**2)) - h[:, 1])
    y = soft(np.minimum(y, top), 2); m.pel = np.c_[m.pel[:, 0], np.minimum(y, top), np.zeros(len(m))]
    ground(m, feet, pole)
    if lean: m.lean('spine_01', x=lean)
    return hands(m)
def soft(y, k):
    """Smooths a loop."""
    n = len(y) - 1; w = np.hanning(2 * k + 3)[1:-1]; w /= w.sum(); y = y[:n]; o = sum(np.roll(y, i - k) * w[i] for i in range(2 * k + 1)); return np.r_[o, o[0]]
def ground(m, feet, pole):
    """Puts the feet where they belong and never lets a sole sink."""
    for _ in range(2):
        for s in feet: m.limb('thigh' + s, feet[s], pole[s])
        sink = np.minimum(0, m.soles()); feet = {s: feet[s] - np.c_[0 * sink[:, 0], sink[:, i], 0 * sink[:, 0]] for i, s in enumerate(feet)}
    for s in feet: m.limb('thigh' + s, feet[s], pole[s])
def hands(m, l=.22, r=.22): return m.fingers('_l', l).fingers('_r', r)

def twin(m):
    """Makes left and right do the same, half a cycle apart."""
    L = m.local(); n = len(m) - 1; i = (np.arange(n + 1) + n // 2) % n; other = lambda b: b[:-2] + {'_l': '_r', '_r': '_l'}[b[-2:]] if b[-2:] in ('_l', '_r') else b
    return Move.of({b: nlerp(L[b], L[other(b)][i] * [1, -1, -1, 1], np.full(n + 1, .5)) for b in BONES}, (m.pel + m.pel[i] * [-1, 1, 1]) / 2, m.fps)
def swing(m, k, back=0):
    """Opens the swing of the arms about its own middle; back moves the elbows behind, in degrees."""
    L = m.local(); I = np.array([0, 0, 0, 1.])
    for b in ('upperarm_l', 'upperarm_r', 'clavicle_l', 'clavicle_r'):
        q = smooth(L[b]); a = unit(q.mean(0)); d = mul(q, inv(a)); d = np.where(d[:, 3:] < 0, -d, d); h = np.arccos(np.clip(d[:, 3], -1, 1)) * k; d = np.c_[unit(d[:, :3]) * np.sin(h)[:, None], np.cos(h)]; L[b] = mul(d, a)
    o = Move.of(L, m.pel, m.fps); m.W = o.W
    if back: m.turn('upperarm_l', axis(X, back)); m.turn('upperarm_r', axis(X, back))
def arms(m, back, fwd, bend, out=7, tuck=0, twist=5, gaze=3, curl=.25):
    """Arms that swing from the shoulder against the legs, by the numbers of a gait study: the actor held them nearly still. back and fwd are how far the upper arm goes
    (degrees from hanging), bend the elbow at each end, out how far they stand off the body, tuck how much the hands come in towards the middle in front, twist the turn of the
    chest that goes with it, gaze how far below level the eyes look. The forearm follows the upper arm a little late and the hand follows the forearm."""
    P = m.pos(); n = len(m); t = np.arange(n) / (n - 1) * 2 * np.pi; c = np.fft.rfft((P['foot_r'] - P['foot_l'])[:-1, 2])[1]; wave = lambda late: np.cos(t + np.angle(c) - late)
    w = wave(.12)
    for b, k in (('spine_01', .3), ('spine_02', .4), ('spine_03', .3), ('neck_01', -.6), ('Head', -.4)): m.lean(b, y=-twist * k * w)
    f = rot(m.W['Head'], Z).mean(0); off = np.degrees(np.arctan2(-f[1], np.hypot(f[0], f[2]))) - gaze; m.lean('neck_01', x=-off * .5); m.lean('Head', x=-off * .5); keep = m.local()
    for s, sx in (('_l', 1), ('_r', -1)):
        up = (1 + sx * w) / 2; fl = (1 + sx * wave(.55)) / 2; a = np.radians(back + (fwd - back) * up); e = np.radians(bend[0] + (bend[1] - bend[0]) * fl); o = np.radians(out + 2.5 * (1 - up)); i = np.radians(tuck * (.35 + .65 * fl))
        u = np.c_[sx * np.sin(o), -np.cos(o) * np.cos(a), np.cos(o) * np.sin(a)]; g = a + e; h = np.c_[sx * np.sin(o) * np.cos(e) - sx * np.sin(i) * np.sin(e), -np.cos(g) * np.cos(i), np.sin(g) * np.cos(i)]
        yaw = axis(Y, -twist * .7 * w); u, h = rot(yaw, unit(u)), rot(yaw, unit(h)); hinge = np.cross(u, h); m.W['upperarm' + s] = mul(frame(u, hinge), inv(RIG.fr['upperarm' + s])); m.W['lowerarm' + s] = mul(frame(h, hinge), inv(RIG.fr['lowerarm' + s]))
        m.W['hand' + s] = mul(axis(rot(yaw, X), 7 * sx * wave(1.3) - 4), m.W['lowerarm' + s])
        for b in BONES:
            if b.endswith(s) and b.split('_')[0] in ('thumb', 'index', 'middle'): m.W[b] = mul(m.W[RIG.up[b]], keep[b])
    return hands(m, curl, curl)
def run(name, speed, T, down, height, bounce, lift, lean, arms=1., back=0):
    """Trunk and arms from a recorded run; the legs by the numbers of a runner's stride at this speed: time on the ground, heel lift, knee drive."""
    c, v, t0 = cycle(take(name), 70); n = round(T * FPS / 2) * 2 + 1; m = twin(close(even(c, n))); print(f'  {name}: recorded {v:.2f} m/s, {t0:.2f} s a cycle')
    ph = np.arange(n) / (n - 1); sweep = speed * T * down; m.pel = np.c_[m.pel[:, 0] * .5, height - bounce * np.cos(4 * np.pi * (ph - down / 2)), 0 * ph]
    ankle, ball = RIG.rest['foot_l'][1], RIG.rest['ball_l'] - RIG.rest['foot_l']; toe = np.hypot(ball[0], ball[2]); front = sweep * .36; feet, pole = {}, {}
    for s, o, sx in (('_l', 0, 1), ('_r', .5, -1)):
        q = (ph + o) % 1; Kz, Ky, Kp = {}, {}, {}
        for u in np.linspace(0, 1, 7):  # on the ground: the ball stays where it landed and the heel comes up over it
            p = np.interp(u, [0, .2, .55, 1], [-7, 0, 6, 52]); a = np.radians(p); zb = front + toe - sweep * u; Kz[u * down] = zb - (toe * np.cos(a) + -ball[1] * -np.sin(a) * -1) if p > 0 else zb - toe; Ky[u * down] = ankle + max(0, toe * np.sin(a) - ball[1] * (np.cos(a) - 1)); Kp[u * down] = p
        w = 1 - down
        for u, z, y, p in ((.17, -sweep * .74 - .05, .30 + lift * .45, 82), (.36, -sweep * .38, ankle + .30 + lift, 88), (.58, .10 + lift * .3, ankle + .20 + lift * .8, 40), (.78, front + .16 + lift * .25, ankle + .15 + lift * .35, 2), (.92, front + .10, ankle + .05, -10)): Kz[down + w * u] = z; Ky[down + w * u] = y; Kp[down + w * u] = p
        f = lambda D: np.interp(q, np.linspace(0, 1, 400), keys(400, 1, D, loop=True)); z, y, p = f(Kz), f(Ky), f(Kp); r = np.radians(p); m.foot(s, np.c_[0 * r + sx * .06, -np.sin(r), np.cos(r)], up=np.c_[0 * r, np.cos(r), np.sin(r)], bend=np.where(q < down, np.clip(p, 0, 45), 12) * .8)
        feet[s] = np.c_[0 * z + sx * .085 + m.pel[:, 0] * .4, y, z]; pole[s] = np.array([sx * .12, .15, 1])
    for b, x in (('spine_01', .5), ('spine_02', .3), ('spine_03', .2)): m.lean(b, x=lean * x)
    m.lean('neck_01', x=-lean * .6); swing(m, arms, back)
    ground(m, feet, pole); return hands(m, .55, .55)

# ---------- standing
def idle(name, T, gap=.13, fps=12, turn=0):
    """The calmest stretch of a take that ends as it began, feet nailed down side by side."""
    m = take(name); m = spin(m, -np.median(heading(m))); w = int(T * 60); L = m.local(); S = np.stack([L[b] for b in BONES if b not in ('root',)], 1); best = min((float((1 - np.abs((S[a] * S[a + w]).sum(-1))).sum() * 100 + np.abs(m.pel[a] - m.pel[a + w]).sum() * 4), a) for a in range(30, len(m) - w - 30, 3)); a = best[1]
    c = m.cut(a, a + w + 1); m = close(c.at(np.linspace(0, w, round(T * fps) + 1), fps)); P = m.pos(); mid = (P['foot_l'] + P['foot_r']).mean(0) / 2; m.pel = m.pel - mid * [1, 0, 1]; m.pel[:, 2] += -.022 - (m.pos()['thigh_l'][:, 2] + m.pos()['thigh_r'][:, 2]).mean() / 2; P = m.pos(); feet, pole = {}, {}
    for s, sx in (('_l', 1), ('_r', -1)):
        t = rot(m.W['foot' + s], Z).mean(0); yaw = np.clip(np.degrees(np.arctan2(t[0], t[2])), -22, 22) * .8; g = P['foot' + s].mean(0); feet[s] = np.tile([np.clip(g[0], sx * gap - .02, sx * gap + .02), RIG.rest['foot_l'][1], np.clip(g[2], -.04, .04)], (len(m), 1)); m.foot(s, [np.sin(np.radians(yaw)), 0, np.cos(np.radians(yaw))]); pole[s] = np.array([np.sin(np.radians(yaw)), 0, 1.])
    m.pel[:, 1] += RIG.rest['pelvis'][1] - .004 - m.pel[:, 1].mean(); ground(m, feet, pole); return hands(m, .3, .3)

# ---------- posing by keyframes
UP3 = (('spine_01', .28), ('spine_02', .34), ('spine_03', .38))
class Pose:
    """Keyframes over a base movement. Times in seconds; places in metres with the person at 0, facing +z, left at +x. 0 in a list of places means 'as in the base'."""
    def __init__(self, T, base, fps=FPS, loop=False): self.T, self.loop = T, loop; self.n = round(T * fps) + 1; b = base; self.m = b.at(np.linspace(0, len(b) - 1, self.n) if loop else np.linspace(0, min(len(b) - 1, T * b.fps * .5), self.n) * 0, fps); self.b = self.m.copy(); self.P = self.m.pos()
    def k(self, D): return keys(self.n, self.T, D, self.loop)
    def base(self, bone): return self.P[bone][0]
    def hips(self, move={}, turn={}):
        if turn: self.m.turn('pelvis', euler_f(*self.k(turn).T))
        if move: self.m.pel = self.m.pel + self.k(move)
        return self
    def spine(self, D, bones=UP3):
        v = self.k(D)
        for b, w in bones: self.m.lean(b, *(v * w).T)
        return self
    def head(self, D): return self.spine(D, (('neck_01', .4), ('Head', .6)))
    def legs(self, L=None, R=None, toe={}, pole=None):
        """L, R: {time: ankle}; toe: side to {time: (yaw out, toes down)} in degrees."""
        for s, sx, D in (('_l', 1, L), ('_r', -1, R)):
            t = self.P['foot' + s] if D is None else self.k({k: self.base('foot' + s) if np.ndim(v) == 0 else v for k, v in D.items()}); f = rot(self.b.W['foot' + s], Z)
            if s in toe: y, p = np.radians(self.k(toe[s])).T; f = np.c_[np.sin(y) * sx * np.cos(p), -np.sin(p), np.cos(y) * np.cos(p)]; u = np.c_[np.sin(y) * sx * np.sin(p), np.cos(p), np.cos(y) * np.sin(p)]
            else: u = Y
            self.m.foot(s, f, up=u); pl = np.array([sx * .16, .0, 1.]) if pole is None else pole[s] if not isinstance(pole[s], dict) else self.k(pole[s]); self.m.limb('thigh' + s, t, pl)
        return self
    def arm(self, s, D, elbow=None, fingers=None, thumb=None, curl=None, free=0):
        """D: {time: wrist}; a 0 keeps the base's own wrist, moving with the body. fingers, thumb: {time: direction} of the hand."""
        sx = 1 if s == '_l' else -1; now = self.m.pos(); w = self.k({k: 0. if np.ndim(v) == 0 else 1. for k, v in D.items()}); near = [v for v in D.values() if np.ndim(v)]; full = {k: (min(near, key=lambda q: 0) if np.ndim(v) == 0 else v) for k, v in D.items()}
        ks = sorted(D); full = {k: D[k] if np.ndim(D[k]) else D[min((q for q in ks if np.ndim(D[q])), key=lambda q: abs(q - k))] for k in ks}
        g = self.k(full); t = now['hand' + s] * (1 - w[:, None]) + g * w[:, None]; el = np.array([sx * .75, -.6, -.45]) if elbow is None else elbow if not isinstance(elbow, dict) else self.k(elbow)
        own = unit(now['lowerarm' + s] * 2 - now['upperarm' + s] - now['hand' + s] + [sx * 1e-3, 0, -.02]); el = own * (1 - w[:, None]) + unit(np.asarray(el, float)) * w[:, None]
        L = self.m.local(); keep = {b: L[b] for b in BONES if b.endswith(s) and b.split('_')[0] in ('hand', 'thumb', 'index', 'middle')}; was = {b: self.m.W[b].copy() for b in ('hand' + s,)}
        self.m.limb('upperarm' + s, t, el)
        for b, v in keep.items(): self.m.W[b] = mul(self.m.W[RIG.up[b]], v)
        if fingers:
            f, th = self.k(fingers), self.k(thumb); h = mul(frame(f, th), inv(RIG.fr['hand' + s])); a = nlerp(self.m.W['hand' + s], h, w)
            for b in keep: self.m.W[b] = a if b == 'hand' + s else mul(self.m.W[RIG.up[b]], keep[b])
        if curl is not None: self.m.fingers(s, self.k(curl) if isinstance(curl, dict) else curl)
        return self

def noise(n, seed, loop=True):
    """A slow wander between about -1 and 1 that closes."""
    r = np.random.default_rng(seed); t = np.arange(n) / (n - 1) * 2 * np.pi; return sum(np.sin(t * k + r.uniform(0, 6.3)) / k**.7 for k in (1, 2, 3)) / 1.9

# ---------- the list: one entry for each name the game plays
def make():
    C = {}; print('recorded'); X3 = lambda a, b=0, c=0: (a, b, c)
    C['Walk_Loop'] = arms(walk('Neutral_FW', 1.35, 1.08), -23, 17, (11, 31)); C['Walk_Formal_Loop'] = arms(walk('Proud_FW', 1.35, 1.08), -19, 14, (9, 24), out=6, twist=3, gaze=0); C['Walk_Carry_Loop'] = walk('HandsInPockets_FW', 1.35, 1.12, lean=-7)  # the last name is the original's; nobody carries anything in it
    C['Walk_Easy'] = walk('SwingShoulders_FW', 1.35, 1.1); C['Walk_Back'] = walk('ArmsBehindBack_FW', 1.35, 1.14); C['Walk_Phone'] = walk('OnPhoneRight_FW', 1.35, 1.12)
    C['Jog_Fwd_Loop'] = arms(run('Neutral_FR', 3.3, .74, .34, .875, .032, .16, -3), -50, 9, (78, 106), out=11, tuck=16, twist=9, gaze=4, curl=.5)
    C['Sprint_Loop'] = arms(run('Rushed_FR', 6.4, .6, .23, .885, .03, .30, -4), -64, 34, (72, 104), out=12, tuck=12, twist=12, gaze=5, curl=.35)
    C['Idle_Loop'] = B = idle('Neutral_ID', 6); C['Idle_FoldArms_Loop'] = idle('ArmsFolded_ID', 6); C['Idle_TalkingPhone_Loop'] = idle('OnPhoneRight_ID', 6)
    S = B.cut(0, 1); S = S.at(np.zeros(2), FPS); one = lambda T: Pose(T, S); hl, hr = S.pos()['hand_l'][0], S.pos()['hand_r'][0]; D = np.array
    print('posed')
    # agreeing and refusing
    p = Pose(2.5, B, loop=True); p.head({0: X3(0), .25: X3(-5), .55: X3(15), .85: X3(-3), 1.15: X3(13), 1.45: X3(-2), 1.75: X3(8), 2.1: X3(0)}).spine({0: X3(0), .55: X3(3), 1.15: X3(3), 2.0: X3(0)}); C['Yes'] = p.m
    p = Pose(2.5, B, loop=True); p.head({0: X3(0), .3: X3(4, 20), .7: X3(4, -22), 1.1: X3(4, 18), 1.5: X3(3, -13), 1.9: X3(1, 5), 2.3: X3(0)}).spine({0: X3(0), .3: X3(1, -4), .7: X3(1, 4), 1.1: X3(1, -3), 1.9: X3(0)})
    for s, x in (('_l', 1), ('_r', -1)): p.arm(s, {0: 0, .45: (x * .33, 1.06, .24), .8: (x * .40, 1.08, .22), 1.3: (x * .33, 1.06, .24), 2.1: 0}, fingers={0: (x * .5, .1, 1)}, thumb={0: (x * .8, .6, -.1)}, curl=.2)
    C['Idle_No_Loop'] = p.m
    # talking with the hands, standing and sitting
    def talk(p, y=0, z=0, w=1.):
        q = lambda s, *K: {t: 0 if v is None else (s * v[0], v[1] + y, v[2] + z) for t, v in K}
        p.arm('_r', q(-1, (0, None), (.35, (.24, 1.10, .27)), (.75, (.33, 1.17, .30)), (1.15, (.22, 1.09, .30)), (1.6, (.30, 1.15, .28)), (2.1, (.25, 1.07, .27)), (2.6, None), (5.0, None)), fingers={0: (.1, -.3, 1), .75: (-.45, .1, 1), 1.15: (.3, -.1, 1), 1.6: (-.4, .1, 1), 2.6: (0, -.6, .8), 5: (0, -.6, .8)}, thumb={0: (.3, 1, .2), .75: (-.9, .5, .3), 1.15: (.2, 1, 0), 1.6: (-.8, .7, .2), 2.6: (.4, .7, .6), 5: (.4, .7, .6)}, curl=.28)
        p.arm('_l', q(1, (0, None), (.5, None), (1.2, (.24, 1.06, .26)), (1.6, (.32, 1.12, .28)), (2.4, (.22, 1.07, .28)), (3.0, (.31, 1.13, .29)), (3.5, (.25, 1.05, .27)), (4.2, None), (5.0, None)), fingers={0: (0, -.6, .8), 1.2: (-.2, -.1, 1), 1.6: (.45, .1, 1), 2.4: (-.3, -.1, 1), 3: (.45, .1, 1), 4.2: (0, -.6, .8), 5: (0, -.6, .8)}, thumb={0: (-.4, .7, .6), 1.2: (-.1, 1, 0), 1.6: (.9, .6, .2), 2.4: (-.2, 1, 0), 3: (.9, .6, .2), 4.2: (-.4, .7, .6), 5: (-.4, .7, .6)}, curl=.28)
        return p.head({0: X3(0), .6: X3(4, 4, 2), 1.1: X3(-2, -3), 1.7: X3(5, 2, -2), 2.4: X3(-1, -6, 2), 3.1: X3(5, 0), 3.8: X3(0, 6, -2), 4.6: X3(2, 2)}).spine({0: X3(0), .8: X3(2, 4), 1.7: X3(1, -2), 2.9: X3(3, -5), 4.0: X3(0, 1)})
    C['Idle_Talking_Loop'] = talk(Pose(6, B, loop=True)).m
    # seats: hips and feet where every chair, bench and steering wheel of the game expects them
    def sit(T, base, recline=0, hipz=-.335, loop=True):
        p = Pose(T, base, fps=12 if T > 3 and loop else FPS, loop=loop); d = D([0, .555, hipz]) - D([0, p.m.pel[0, 1], p.m.pel[0, 2]]); p.hips({0: d}, {0: X3(-9 - recline)}).spine({0: X3(4 + recline * .3)})
        return p.legs({0: (.17, .09, .165)}, {0: (-.18, .09, .135)}, toe={'_l': {0: (9, 0)}, '_r': {0: (12, 0)}}, pole={'_l': (.10, .8, .6), '_r': (-.13, .8, .6)})
    lap = lambda p, a=1: p.arm('_l', {0: (.15, .685, -.045)}, elbow=(.8, -.2, -.55), fingers={0: (-.35, -.28, 1)}, thumb={0: (-1, .25, 0)}, curl=.3).arm('_r', {0: (-.16, .685, -.07)}, elbow=(-.8, -.2, -.55), fingers={0: (.3, -.28, 1)}, thumb={0: (1, .25, 0)}, curl=.3)
    p = lap(sit(5, B)); p.head({0: X3(3), 1.2: X3(4, 5), 2.6: X3(2, 2), 3.7: X3(5, -5)}); C['Sitting_Idle_Loop'] = seat = p.m
    p = Pose(6, seat, fps=12, loop=True); C['Sitting_Talking_Loop'] = talk(p, -.13, -.17).m
    p = sit(4, B, 9, -.32).arm('_l', {0: (.165, .945, .02), 1.3: (.165, .955, .02), 2.8: (.165, .938, .02)}, elbow=(.6, -.9, -.2), fingers={0: (-.45, .45, .8)}, thumb={0: (-.8, .6, -.1)}, curl=.72).arm('_r', {0: (-.165, .945, .02), 1.3: (-.165, .936, .02), 2.8: (-.165, .953, .02)}, elbow=(-.6, -.9, -.2), fingers={0: (.45, .45, .8)}, thumb={0: (.8, .6, -.1)}, curl=.72).head({0: X3(8), 1.5: X3(8, 4), 3: X3(8, -3)}); C['Driving_Loop'] = p.m
    # hands at work
    p = one(2.0); p.spine({0: X3(0), .5: X3(8, -10), 1.4: X3(7, -9), 2: X3(0)}).head({0: X3(0), .4: X3(12, 4), 1.4: X3(12, 4), 2: X3(0)}).hips({0: X3(0), .5: (0, -.012, .03), 1.4: (0, -.012, .03), 2: X3(0)}).legs().arm('_l', {0: 0, .45: (.13, 1.20, .47), .75: (.10, 1.23, .50), 1.0: (.15, 1.21, .49), 1.3: (.11, 1.20, .47), 1.9: 0}, fingers={0: (-.2, -.1, 1)}, thumb={0: (-.7, .8, 0), .75: (-.2, 1, 0), 1.0: (-.9, .5, 0), 1.3: (-.3, 1, 0)}, curl={0: .25, .45: .15, .75: .5, 1.3: .5, 1.9: .25}); C['Interact'] = p.m
    p = one(1.0); p.spine({0: X3(0), .3: X3(22, -14), .5: X3(20, -14), 1: X3(0)}).head({0: X3(0), .3: X3(6, 6), 1: X3(0)}).hips({0: X3(0), .3: (0, -.03, -.02), 1: X3(0)}, {0: X3(0), .3: X3(9), 1: X3(0)}).legs().arm('_r', {0: 0, .32: (-.10, .93, .50), .48: (-.09, .92, .49), .72: (-.12, 1.10, .30), .98: 0}, fingers={0: (.1, -.45, 1)}, thumb={0: (.9, .5, .2), .72: (.6, .8, 0)}, curl={0: .25, .25: .08, .48: .7, .8: .6, 1: .25}); C['PickUp_Table'] = p.m
    # a throw over the shoulder: wind up, step through, let go high, follow down
    p = one(1.33); p.hips({0: X3(0), .3: (-.02, -.05, -.05), .5: (0, -.06, .10), .72: (.01, -.09, .16), 1.33: X3(0)}, {0: X3(0), .3: X3(-3, -34), .5: X3(5, 8), .72: X3(12, 26), 1.33: X3(0)}).spine({0: X3(0), .3: X3(-13, -26, 5), .5: X3(2, 12, 0), .72: X3(24, 30, -4), 1.33: X3(0)}).head({0: X3(0), .3: X3(4, 44), .5: X3(0, -8), .72: X3(-14, -34), 1.33: X3(0)})
    p.legs({0: 0, .15: 0, .32: (.12, .17, .10), .48: (.12, .085, .32), .95: (.12, .085, .32), 1.12: (.12, .13, .14), 1.33: 0}, {0: 0, .4: 0, .62: (-.14, .14, -.02), .95: (-.14, .11, -.01), 1.33: 0}, toe={'_l': {0: (12, 0), .3: (8, -12), .48: (4, 0), 1.33: (12, 0)}, '_r': {0: (14, 0), .3: (30, 0), .62: (10, 38), .95: (10, 25), 1.33: (14, 0)}})
    p.arm('_r', {0: 0, .16: (-.40, 1.15, -.22), .32: (-.46, 1.62, -.26), .43: (-.33, 1.80, .06), .52: (-.22, 1.72, .46), .72: (.10, 1.02, .55), .95: (.04, .92, .38), 1.3: 0}, elbow={0: (-.8, -.4, -.5), .32: (-.9, -.3, .1), .43: (-.9, .1, .4), .52: (-.8, -.3, .2), .72: (-.9, .2, 0)}, curl={0: .3, .2: .6, .45: .6, .52: .05, 1.3: .25}).arm('_l', {0: 0, .3: (.24, 1.45, .46), .5: (.36, 1.20, .16), .75: (.36, 1.05, -.12), 1.3: 0}, curl=.2); C['OverhandThrow'] = p.m
    # a quick left, back to a guard
    g = one(.87); guard = lambda p, T: p.hips({0: (0, -.055, 0), T: (0, -.055, 0)}, {0: X3(6, -28), T: X3(6, -28)}).spine({0: X3(9, 2), T: X3(9, 2)}).head({0: X3(-6, 24), T: X3(-6, 24)})
    guard(g, .87).hips({0: X3(0), .2: (0, -.01, .055), .45: (0, 0, .02), .87: X3(0)}).spine({0: X3(0), .2: X3(5, -24), .45: X3(1, -6), .87: X3(0)}).head({0: X3(0), .2: X3(0, 22), .45: X3(0, 6), .87: X3(0)}).legs({0: (.13, .085, .17)}, {0: (-.15, .10, -.24)}, toe={'_l': {0: (-8, 0)}, '_r': {0: (38, 9)}})
    g.arm('_l', {0: (.12, 1.42, .30), .08: (.13, 1.40, .27), .2: (.03, 1.45, .70), .27: (.03, 1.45, .69), .5: (.12, 1.42, .30), .87: (.12, 1.42, .30)}, elbow=(.55, -1, 0), fingers={0: (-.25, .55, 1), .2: (0, 0, 1), .27: (0, 0, 1), .5: (-.25, .55, 1), .87: (-.25, .55, 1)}, thumb={0: (-.3, .4, -1), .2: (-1, 0, 0), .27: (-1, 0, 0), .5: (-.3, .4, -1), .87: (-.3, .4, -1)}, curl=1).arm('_r', {0: (-.13, 1.38, .16)}, elbow=(-.5, -1, -.2), fingers={0: (.3, .8, .7)}, thumb={0: (.3, .4, -1)}, curl=1); C['Punch_Jab'] = g.m
    # startled: rocks back on the heels, hands half up
    p = one(.6); p.hips({0: X3(0), .1: (0, -.02, -.05), .6: X3(0)}).spine({0: X3(0), .1: X3(-11, 5), .3: X3(3, 2), .6: X3(0)}).head({0: X3(0), .1: X3(15), .3: X3(-2), .6: X3(0)}).legs()
    for s, x in (('_l', 1), ('_r', -1)): p.arm(s, {0: 0, .13: (x * .27, 1.17, .27), .28: (x * .27, 1.12, .25), .58: 0}, fingers={0: (x * .2, .7, .7)}, thumb={0: (-x * .6, .6, -.5)}, curl=.12)
    C['Hit_Chest'] = p.m
    # in the air, and coming down
    air = lambda p, T: p.legs({0: (.13, .36, .13), T / 2: (.13, .33, .11), T: (.13, .36, .13)}, {0: (-.13, .24, -.17), T / 2: (-.13, .27, -.15), T: (-.13, .24, -.17)}, toe={'_l': {0: (6, 24)}, '_r': {0: (6, 48)}})
    p = Pose(1.6, S, loop=True); p.hips({0: X3(0), .8: (0, .008, 0)}, {0: X3(5)}).spine({0: X3(5), .8: X3(3, 2)}).head({0: X3(-4)}); air(p, 1.6)
    p.arm('_l', {0: (.50, 1.22, .12), .8: (.52, 1.27, .10)}, elbow=(.5, -.4, -.8), fingers={0: (.8, .1, .6)}, thumb={0: (-.4, .8, .6)}, curl=.18).arm('_r', {0: (-.50, 1.28, .02), .8: (-.52, 1.22, .05)}, elbow=(-.5, -.4, -.8), fingers={0: (-.8, .1, .6)}, thumb={0: (.4, .8, .6)}, curl=.18); C['Jump_Loop'] = p.m
    p = one(1.1); p.hips({0: (0, .02, 0), .1: (0, -.12, -.03), .24: (0, -.34, -.13), .36: (0, -.33, -.13), .75: (0, -.05, -.02), 1.1: X3(0)}, {0: X3(5), .24: X3(24), .75: X3(4), 1.1: X3(0)}).spine({0: X3(4), .26: X3(27), .75: X3(7), 1.1: X3(0)}).head({0: X3(10), .26: X3(-20), .75: X3(-3), 1.1: X3(0)}).legs({0: (.14, .15, .10), .08: (.15, .085, .06), .6: (.15, .085, .06), 1.1: 0}, {0: (-.14, .15, -.02), .08: (-.15, .085, -.03), .6: (-.15, .085, -.03), 1.1: 0}, toe={'_l': {0: (12, 28), .1: (12, 0)}, '_r': {0: (14, 28), .1: (14, 0)}})
    for s, x in (('_l', 1), ('_r', -1)): p.arm(s, {0: (x * .5, 1.22, .10), .24: (x * .36, .72, .30), .4: (x * .34, .72, .32), 1.05: 0}, curl=.2)
    C['Jump_Land'] = p.m
    # on the back: thrown there, crumpled there, and up again from it
    down = lambda h: D(h) - D([0, S.pel[0, 1], S.pel[0, 2]])
    lie = dict(hip=(0, .105, -.25), L=(.17, .09, .60), R=(-.15, .09, .58)); feet_up = {'_l': (28, -72), '_r': (30, -72)}
    p = one(.83); p.hips({0: down((0, .80, -.12)), .12: down((0, .66, -.18)), .3: down((0, .20, -.24)), .42: down((0, .115, -.25)), .83: down(lie['hip'])}, {0: X3(10), .12: X3(-22, 6), .3: X3(-72, 5), .42: X3(-88, 2), .83: X3(-88)}).spine({0: X3(26), .12: X3(18), .3: X3(22), .42: X3(9), .6: X3(4), .83: X3(2)}).head({0: X3(16), .12: X3(12), .3: X3(28), .42: X3(16), .52: X3(-3), .83: X3(0)})
    p.legs({0: 0, .12: (.17, .20, .32), .28: (.17, .52, .55), .45: (.17, .20, .60), .55: lie['L'], .83: lie['L']}, {0: 0, .12: (-.15, .26, .26), .3: (-.15, .45, .56), .48: (-.15, .17, .58), .6: lie['R'], .83: lie['R']}, toe={'_l': {0: (10, 0), .12: (10, -25), .3: (15, -80), .55: feet_up['_l']}, '_r': {0: (10, 0), .12: (10, -25), .3: (15, -80), .6: feet_up['_r']}}, pole={'_l': {0: (.1, 0, 1), .3: (.1, 1, .5), .83: (.25, 1, 0)}, '_r': {0: (-.1, 0, 1), .3: (-.1, 1, .5), .83: (-.25, 1, 0)}})
    for s, x in (('_l', 1), ('_r', -1)): p.arm(s, {0: (x * .25, 1.0, .45), .14: (x * .36, .98, .35), .32: (x * .46, .50, -.15), .42: (x * .46, .10, -.22), .83: (x * .42, .055, -.24)}, elbow={0: (x, -.4, -.2), .32: (x, -.5, -.6), .83: (x, .15, -.3)}, fingers={0: (x * .2, .3, 1), .32: (x * .3, -.2, 1), .83: (x * .25, -.08, 1)}, thumb={0: (-x, .5, 0), .83: (-x, .1, .2)}, curl=.25)
    C['Hit_Knockback'] = p.m
    p = one(2.4); far = (0, .105, -.56); p.hips({0: X3(0), .3: (.02, -.05, .02), .62: (.03, -.26, -.10), .95: down((.03, .33, -.40)), 1.15: down((0, .12, -.55)), 2.4: down(far)}, {0: X3(0), .3: X3(4, 6, 3), .62: X3(-6, 10, 5), .95: X3(-55, 7, 4), 1.18: X3(-90, 3), 2.4: X3(-90)}).spine({0: X3(0), .3: X3(14, 6), .62: X3(20, 8), .95: X3(24, 5), 1.2: X3(9), 1.4: X3(3), 2.4: X3(2)}).head({0: X3(0), .3: X3(18, 8), .62: X3(8, 6), .95: X3(26), 1.2: X3(12), 1.34: X3(-4), 1.7: X3(-2, 10), 2.4: X3(-2, 12)})
    p.legs({0: 0, .8: 0, 1.05: (.17, .16, .16), 1.25: (.18, .13, .22), 2.4: (.20, .09, .30)}, {0: 0, .7: 0, 1.0: (-.16, .20, .10), 1.3: (-.17, .085, .06), 2.4: (-.17, .085, .06)}, toe={'_l': {0: (12, 0), .8: (12, 0), 1.1: (16, -30), 1.4: (28, -62)}, '_r': {0: (14, 0), 1.0: (14, -20), 1.3: (12, 0)}}, pole={'_l': {0: (.1, 0, 1), 1.2: (.3, 1, .2), 2.4: (.5, 1, .1)}, '_r': {0: (-.1, 0, 1), 1.2: (-.1, 1, .2), 2.4: (-.05, 1, .2)}})
    p.arm('_l', {0: 0, .4: (.16, 1.18, .24), .7: (.22, .92, .16), 1.0: (.48, .42, -.55), 1.18: (.52, .10, -.72), 2.4: (.52, .055, -.72)}, elbow={0: (.8, -.6, -.4), .7: (.9, -.5, -.3), 1.18: (.6, .1, -.6)}, fingers={0: (-.4, .3, .8), 1.0: (.7, .1, -.2), 1.18: (.9, -.1, .1)}, thumb={0: (-.3, 1, 0), 1.0: (0, .2, -1), 1.18: (.1, .3, -1)}, curl=.3).arm('_r', {0: 0, .45: (-.12, 1.22, .22), .75: (-.24, .95, .12), 1.05: (-.50, .45, -.80), 1.22: (-.50, .10, -1.02), 2.4: (-.49, .055, -1.04)}, elbow={0: (-.8, -.6, -.4), .75: (-.9, -.5, -.3), 1.22: (-.8, .1, .2)}, fingers={0: (.4, .3, .8), 1.05: (-.3, .1, -.8), 1.22: (-.4, -.1, -.9)}, thumb={0: (.3, 1, 0), 1.05: (1, .2, -.4), 1.22: (.9, .2, -.4)}, curl=.35); C['Death01'] = p.m
    p = one(1.9); p.hips({0: down(lie['hip']), .35: down((.02, .13, -.27)), .75: down((.08, .28, -.24)), 1.1: down((.05, .46, -.12)), 1.5: down((.01, .80, -.07)), 1.9: X3(0)}, {0: X3(-88), .35: X3(-48, 8), .75: X3(4, 26, -14), 1.1: X3(26, 14, -5), 1.5: X3(14, 3), 1.9: X3(0)}).spine({0: X3(2), .35: X3(28, 10), .75: X3(24, 8), 1.1: X3(24, 4), 1.5: X3(14), 1.9: X3(0)}).head({0: X3(0), .35: X3(22), .75: X3(2, -8), 1.1: X3(-18), 1.5: X3(-4), 1.9: X3(0)})
    p.legs({0: lie['L'], .3: (.17, .10, .42), .6: (.17, .085, .20), .9: (.15, .085, .16), 1.6: (.14, .085, .10), 1.9: 0}, {0: lie['R'], .35: (-.17, .10, .40), .7: (-.16, .12, .02), .95: (-.15, .16, -.32), 1.25: (-.15, .16, -.32), 1.65: (-.14, .10, -.08), 1.9: 0}, toe={'_l': {0: feet_up['_l'], .35: (15, -20), .6: (10, 0), 1.9: (12, 0)}, '_r': {0: feet_up['_r'], .35: (15, -15), .7: (8, 25), .95: (5, 62), 1.25: (5, 58), 1.65: (12, 14), 1.9: (14, 0)}}, pole={'_l': {0: (.25, 1, 0), .4: (.2, 1, .4), 1.1: (.15, .3, 1)}, '_r': {0: (-.25, 1, 0), .4: (-.2, 1, .4), .9: (-.15, -.3, 1), 1.4: (-.1, 0, 1)}})
    p.arm('_l', {0: (.42, .055, -.24), .4: (.40, .055, -.42), .75: (.42, .06, -.38), 1.0: (.30, .52, .16), 1.25: (.20, .58, .24), 1.85: 0}, elbow={0: (1, .15, -.3), .4: (.7, .2, -.8), 1.0: (.9, .1, -.4)}, fingers={0: (.25, -.08, 1), .4: (.6, 0, -.6), .8: (.6, 0, -.6), 1.05: (-.3, -.3, 1)}, thumb={0: (-1, .1, .2), .4: (.6, 0, .6), .8: (.6, 0, .6), 1.05: (-1, .2, 0)}, curl=.2).arm('_r', {0: (-.42, .055, -.24), .4: (-.28, .42, .12), .8: (-.20, .50, .30), 1.2: (-.20, .62, .26), 1.8: 0}, elbow={0: (-1, .15, -.3), .5: (-.9, -.3, -.3)}, fingers={0: (-.25, -.08, 1), .5: (.2, -.2, 1)}, thumb={0: (1, .1, .2), .5: (1, .3, 0)}, curl=.25); C['LayToIdle'] = p.m
    # afloat and flying: level with a slow kick, or treading water. The person's place is the water's surface
    p = Pose(1.6, S, loop=True); lev = down((0, -.09, -.11)); st = [0, .4, .8, 1.2]; sway = lambda a, ph=0: {t: a(np.sin(2 * np.pi * (t / 1.6) + ph)) for t in np.linspace(0, 1.4, 8)}
    p.hips({0: lev, .8: lev + [0, .012, 0]}, {0: X3(82, 0, 3), .8: X3(82, 0, -3)}).spine({0: X3(-9), .8: X3(-6)}).head({0: X3(-38), .8: X3(-33)}).legs(sway(lambda v: (.11, -.16 + .11 * v, -.93)), sway(lambda v: (-.11, -.16 + .11 * v, -.93), np.pi), toe={'_l': {0: (6, 145)}, '_r': {0: (6, 145)}}, pole={'_l': (.15, -1, -.1), '_r': (-.15, -1, -.1)})
    for s, x in (('_l', 1), ('_r', -1)): p.arm(s, {0: (x * .13, -.15, .92), .45: (x * .47, -.16, .72), .75: (x * .50, -.24, .34), 1.0: (x * .20, -.27, .24), 1.25: (x * .10, -.22, .50)}, elbow={0: (x, .1, -.2), .75: (x, .35, .1), 1.0: (x, -.3, -.4)}, fingers={0: (0, .05, 1), .45: (x * .5, -.3, .8), .75: (x * .1, -.6, .6), 1.0: (-x * .4, -.1, 1)}, thumb={0: (-x, -.2, 0), .45: (-x * .3, -.8, 0), .75: (-x, .1, .2), 1.0: (-x * .3, 1, .2)}, curl=.1)
    C['Swim_Fwd_Loop'] = p.m
    p = Pose(2.8, S, loop=True); lev = down((0, -.36, -.05)); ring = lambda f: {t: f(2 * np.pi * t / 2.8) for t in np.linspace(0, 2.45, 8)}
    p.hips({0: lev, 1.4: lev - [0, .05, 0]}, {0: X3(8, 3), 1.4: X3(8, -3)}).spine({0: X3(2), 1.4: X3(5)}).head({0: X3(-7), 1.4: X3(-9, 4)}).legs(ring(lambda a: (.20 + .07 * np.cos(a), -1.19 + .05 * np.sin(a), .02 + .20 * np.sin(a))), ring(lambda a: (-.20 - .07 * np.cos(a + 3.1), -1.19 + .05 * np.sin(a + 3.1), .02 + .20 * np.sin(a + 3.1))), toe={'_l': {0: (18, 38)}, '_r': {0: (18, 38)}}, pole={'_l': (.35, 0, 1), '_r': (-.35, 0, 1)})
    for s, x, o in (('_l', 1, 0), ('_r', -1, .4)): p.arm(s, ring(lambda a: (x * (.44 + .13 * np.cos(2 * a + o)), -.04 + .03 * np.sin(4 * a + o), .20 + .07 * np.sin(2 * a + o))), elbow=(x * .7, -.7, -.5), fingers={0: (x * .5, 0, 1)}, thumb={0: (-x, .1, .3), .7: (-x * .8, .5, .3), 1.4: (-x, .1, .3), 2.1: (-x * .8, .5, .3)}, curl=.1)
    C['Swim_Idle_Loop'] = p.m
    # a two-step in place, weight side to side, hands loose in front: 120 beats a minute
    p = Pose(2, S, loop=True); bt = lambda f: {t: f(t) for t in np.linspace(0, 1.75, 8)}; w = lambda t: np.sin(np.pi * t); dn = lambda t: -.028 - .026 * np.cos(4 * np.pi * t)
    p.hips(bt(lambda t: (.085 * w(t), dn(t), 0)), bt(lambda t: (3, 10 * w(t), -5 * w(t)))).spine(bt(lambda t: (6 + 3 * np.cos(4 * np.pi * t), -16 * w(t), 7 * w(t)))).head(bt(lambda t: (-3 + 6 * np.cos(4 * np.pi * t), 7 * w(t), 0)))
    p.legs({0: (.17, .15, .03), .25: (.18, .085, .03), .5: (.18, .085, .03), .85: (.18, .085, .03), 1.05: (.17, .13, .04), 1.3: (.10, .085, .07), 1.6: (.10, .13, .07), 1.8: (.14, .16, .05)}, {.05: (-.17, .13, .04), .3: (-.10, .085, .07), .6: (-.10, .13, .07), .8: (-.14, .16, .05), 1.0: (-.17, .15, .03), 1.25: (-.18, .085, .03), 1.5: (-.18, .085, .03), 1.85: (-.18, .085, .03)}, toe={'_l': {0: (14, 8), .3: (14, 0), .9: (14, 0), 1.3: (16, 14), 1.7: (14, 22)}, '_r': {.3: (16, 14), .7: (14, 22), 1.0: (14, 8), 1.3: (14, 0), 1.9: (14, 0)}})
    p.arm('_l', {0: (.27, 1.10, .27), .5: (.33, 1.27, .30), 1.0: (.27, 1.08, .28), 1.5: (.19, 1.20, .33)}, elbow=(.5, -1, -.35), fingers={0: (-.4, .5, .9)}, thumb={0: (-.5, .8, -.3)}, curl=.6).arm('_r', {0: (-.27, 1.08, .28), .5: (-.19, 1.20, .33), 1.0: (-.27, 1.10, .27), 1.5: (-.33, 1.27, .30)}, elbow=(-.5, -1, -.35), fingers={0: (.4, .5, .9)}, thumb={0: (.5, .8, -.3)}, curl=.6); C['Dance_Loop'] = p.m
    return C

if __name__ == '__main__':
    RIG.load(os.path.join(CH, 'm0_0.glb')); take('Neutral_ID'); calibrate(os.path.join(CACHE, 'Neutral_ID.glb')); C = make(); out = os.path.join(CH, 'pa_moves.bin'); write(out, C)
    for n, m in C.items(): s = m.soles(); print(f'{n:24} {len(m):4} frames {(len(m) - 1) / m.fps:5.2f} s  hips {m.pel[:, 1].min():.2f}..{m.pel[:, 1].max():.2f}  soles {s.min():+.3f}..{s.min(1).max():+.3f}')
    print(os.path.getsize(out), 'bytes')
