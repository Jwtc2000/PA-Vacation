"""Builds everyone in Port Angeles: six bodies with their own faces, skins and hair, and clothes for a wet coast: rain shells, puffer vests over flannel, canvas work jackets, hi-vis vests, trail shorts with wool socks, deckhand bibs, cable sweaters, rubber boots, beanies, caps and bucket hats.
They take the place of the original game's people here (src/regions/pa/people.ts); the campus keeps its own. Uses the functions of tools/chargen.py on MakeHuman's CC0 body, and garments from the MakeHuman community that are CC0 or CC BY (docs/assets.json, NOTICE.md).
The puffer and hi-vis vests, the work jacket's pockets, the shorts and socks, the bibs' cut and straps, the shell's hood and colours, the crew cut and all hats are made here.
usage: CH=<cache dir> python3 tools/pa/make_people.py [shapes, e.g. m0 f1], then CH=<cache dir>/pa node tools/pa/pack_people.mjs
The packs are large (1.3 GB in all): the first run downloads them into the cache dir. Read a garment's own header before adding one: some files in the CC0 and CC BY packs say AGPL3, and none of those are used.
Writes public/assets/chars/pw_*, c_pw_*, s_pw_* and pa_people.json."""
import os, sys, re, json, zipfile, requests, numpy as np, cv2, trimesh  # and embreex, which trimesh uses to cast rays
from scipy.spatial import cKDTree
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'chargen.py'), encoding='utf8').read()
__file__ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'chargen.py')
exec(compile(SRC.split("OUT = {'m'")[0].replace("'WEIGHTS_0': add(m['w'], 'VEC4', 34962)}", "'WEIGHTS_0': add(m['w'], 'VEC4', 34962), **({'COLOR_0': add(m['c'], 'VEC4', 34962)} if 'c' in m else {})}"), 'chargen.py', 'exec'))
D = os.path.join(C, 'pa'); os.makedirs(D, exist_ok=True); H = BI['Head']; rng = np.random.default_rng(7)
PACK = {'shirts01': 'cc0', 'shirts02': 'ccby', 'suits03': 'cc-by', 'pants02': 'ccby', 'shoes02': 'ccby', 'shoes03': 'ccby', 'hair01': 'cc0', 'hair02': 'ccby', 'hair03': 'ccby', 'glasses01': 'cc0', 'skins01': 'cc0', 'skins02': 'cc0'}
ITEM = {'elvs_hooded_sweat_jacket1': 'shirts02', 'elvs_male_shirt_untucked_bd1': 'shirts02', 'mindfront_knitted_sweater_01': 'shirts02', 'mindfront_knitted_sweater_02': 'shirts02', 'mindfront_lusekofta': 'shirts02', 'elvs_crude_t-shirt_male': 'shirts01', 'joepal_crude_t-shirt_female': 'shirts01',
        'elvs_emt_uniform_jacket_male': 'suits03', 'elvs_emt_uniform_jacket_female': 'suits03', 'elvs_emt_uniform_pants_male': 'suits03', 'elvs_emt_uniform_pants_female': 'suits03', 'elvs_male_coveralls_1': 'suits03', 'punkduck_male_classic_jeans': 'pants02', 'elvs_jeans_straight_leg': 'pants02',
        'punkduck_winter_boots': 'shoes03', 'punkduck_medieval_boots': 'shoes03', 'punkduck_running_shoes_01': 'shoes02', 'spamrakuen_tbm_glasses_frames_01': 'glasses01', 'toigo_round_glasses_leopard': 'glasses01',
        'elvs_maxwell_hair': 'hair02', 'elvs_short_side_do': 'hair02', 'elvs_braided_rows': 'hair02', 'elvs_ashley_may_hair': 'hair02', 'elvs_short_daisy_hair': 'hair02', 'elvs_hazel_hair': 'hair02', 'elvs_micky_afro': 'hair02', 'elvs_lara_hair': 'hair02', 'toigo_curled_under_bob': 'hair01', 'toigo_blunt_bob_with_bangs': 'hair01'}


def item(n):
    """One garment, hair style or skin from the community packs, unpacked into the cache once."""
    d = os.path.join(C, n)
    if not os.path.exists(d) or not os.listdir(d):
        k = ITEM.get(n) or ('skins02' if '_male' in n else 'skins01'); f = os.path.join(C, k + '.zip')
        if not os.path.exists(f):
            with requests.get(f'{P}{k}/{k}_{PACK[k]}.zip', stream=True, timeout=300) as r:
                r.raise_for_status()
                with open(f + '.part', 'wb') as o:
                    for b in r.iter_content(1 << 20): o.write(b)
            os.rename(f + '.part', f)
        z = zipfile.ZipFile(f); os.makedirs(d, exist_ok=True)
        for i in z.namelist():
            b = os.path.basename(i)
            if f'/{n}/' in i and b and 'thumb' not in b: open(os.path.join(d, b), 'wb').write(z.read(i))
    return d


def got(n): item(n); return asset('', n)


# ---------------- bodies: a build and a face each
def both(n, w): return {n.replace('/l-', f'/{s}-'): w for s in 'lr'}
YM, YF = md + 'universal-male-young-', md + 'universal-female-young-'
XU = 'expression/units/caucasian/'
# nobody scowls: a hint of a smile, open eyes and brows at rest, on top of every face
EASE = {XU + 'mouth-corner-puller': .42, **{XU + f'eye-{s}-opened-up': .12 for s in ('left', 'right')}, **{XU + f'eyebrows-{s}-inner-up': .5 for s in ('left', 'right')}, **{XU + f'eyebrows-{s}-up': .2 for s in ('left', 'right')}, 'eyes/l-eye-scale-incr': .25, 'eyes/r-eye-scale-incr': .25}
BODY = {
    'm0': {md + 'caucasian-male-young': .7, md + 'asian-male-young': .3, YM + 'averagemuscle-averageweight': .62, YM + 'averagemuscle-minweight': .38, 'head/head-rectangular': .55, 'eyebrows/eyebrows-angle-up': .4, 'nose/nose-hump-incr': .35, 'nose/nose-width3-decr': .4, 'chin/chin-prominent-incr': .3, 'chin/chin-width-incr': .25, 'mouth/mouth-scale-horiz-incr': .3, **both('cheek/l-cheek-bones-incr', .5), **both('cheek/l-cheek-volume-decr', .4), 'head/head-age-incr': .12},
    'm1': {md + 'african-male-young': .45, md + 'caucasian-male-young': .3, md + 'asian-male-young': .25, YM + 'maxmuscle-averageweight': .4, YM + 'averagemuscle-maxweight': .35, YM + 'averagemuscle-averageweight': .25, 'head/head-square': .6, 'nose/nose-width2-incr': .35, 'nose/nose-point-width-incr': .3, 'chin/chin-width-incr': .5, 'chin/chin-bones-incr': .4, 'neck/neck-scale-horiz-incr': .4, 'forehead/forehead-scale-vert-incr': .2, 'mouth/mouth-lowerlip-volume-incr': .3, **both('cheek/l-cheek-volume-incr', .35), 'head/head-age-incr': .15},
    'm2': {md + 'caucasian-male-old': .6, md + 'asian-male-old': .2, md + 'african-male-old': .2, md + 'universal-male-old-averagemuscle-averageweight': .5, md + 'universal-male-old-averagemuscle-maxweight': .5, 'head/head-oval': .4, 'nose/nose-volume-incr': .45, 'nose/nose-point-down': .35, 'nose/nose-hump-incr': .3, 'chin/chin-jaw-drop-incr': .25, XU + 'mouth-corner-puller': .7, XU + 'eyebrows-left-inner-up': .1, XU + 'eyebrows-right-inner-up': .1, 'mouth/mouth-laugh-lines-in': .2, **both('eyes/l-eye-bag-incr', .2), **both('ears/l-ear-scale-incr', .5)},
    'f0': {md + 'caucasian-female-young': .65, md + 'asian-female-young': .35, YF + 'averagemuscle-averageweight': .7, YF + 'averagemuscle-minweight': .3, 'head/head-oval': .5, 'nose/nose-point-up': .35, 'nose/nose-curve-concave': .3, **both('cheek/l-cheek-bones-incr', .45), 'mouth/mouth-scale-horiz-incr': .3, 'mouth/mouth-angles-up': .25, 'chin/chin-width-decr': .2, **both('eyes/l-eye-corner1-up', .2), 'hip/hip-scale-horiz-incr': .15},
    'f1': {md + 'african-female-young': .45, md + 'caucasian-female-young': .3, md + 'asian-female-young': .25, YF + 'maxmuscle-averageweight': .3, YF + 'averagemuscle-maxweight': .4, YF + 'averagemuscle-averageweight': .3, 'head/head-round': .55, 'nose/nose-width3-incr': .35, 'nose/nose-hump-decr': .3, **both('cheek/l-cheek-volume-incr', .45), 'mouth/mouth-lowerlip-volume-incr': .4, 'mouth/mouth-upperlip-volume-incr': .3, 'chin/chin-height-decr': .25, 'mouth/mouth-dimples-in': .4, 'eyebrows/eyebrows-trans-up': .25},
    'f2': {md + 'caucasian-female-old': .6, md + 'asian-female-old': .2, md + 'african-female-old': .2, md + 'universal-female-old-averagemuscle-averageweight': .6, md + 'universal-female-old-averagemuscle-maxweight': .4, 'head/head-diamond': .4, 'nose/nose-hump-incr': .25, 'nose/nose-point-down': .2, 'mouth/mouth-laugh-lines-in': .4, 'mouth/mouth-angles-up': .3, **both('cheek/l-cheek-bones-incr', .5), 'chin/chin-prominent-incr': .2},
}
# the mouth and the sockets behind the eyes: never seen, 2,000 triangles
_t = BT[BF[:, :, 1]].mean(1); INSIDE = (_t[:, 0] < .15) & (_t[:, 1] > .55) & (_t[:, 1] < .63) & (np.abs(BV[BF[:, 0, 0]][:, 0]) < .5) & (BV[BF[:, 0, 0]][:, 1] > 6) | (_t[:, 0] > .765) & (_t[:, 1] < .14) & (BV[BF[:, :, 0]].mean(1)[:, 2] < 1.27)
# in the order the original uses for skin tones: light, brown, tan, pale, olive, dark. Each sheet is moved to the colour of its tone, so that a tone is the same on every body
TONE = {'light': '#cb987d', 'brown': '#8a5d44', 'tan': '#b27f5f', 'pale': '#d6a792', 'olive': '#bd8b6b', 'dark': '#5f402e'}
SKINS = {'m': ['toigo_light_skin_male_freckles', 'mindfront_skin_male_african_middleage', 'toigo_light_skin_male_bronze', 'toigo_light_skin_male_ginger', 'toigo_light_skin_male_bronze', 'mindfront_skin_male_african_middleage'],
         'f': ['toigo_light_skin_female_freckles', 'cutoff3d_indian_female_enhanced', 'toigo_light_skin_female_bronze', 'toigo_light_skin_female_ginger', 'onlytheghosts_young_eurasian_female', 'cutoff3d_indian_female_enhanced'],
         'm2': ['old_caucasian_male', 'old_african_male', 'old_asian_male', 'old_caucasian_male', 'onlytheghosts_old_eurasian_male', 'old_african_male'], 'f2': ['old_caucasian_female', 'old_african_female', 'old_asian_female', 'old_caucasian_female', 'onlytheghosts_old_eurasian_female', 'old_african_female']}
EYES = {'brown': '#5a3620', 'hazel': '#7d6334', 'blue': '#5f86a6', 'green': '#66805a'}
HAIR = {'crew': None, 'swept': 'elvs_maxwell_hair', 'sidepart': 'elvs_short_side_do', 'rows': 'elvs_braided_rows', 'waves': 'elvs_ashley_may_hair', 'shoulder': 'elvs_short_daisy_hair', 'long': 'elvs_hazel_hair', 'tidebob': 'toigo_curled_under_bob', 'fringe': 'toigo_blunt_bob_with_bangs', 'plait': 'elvs_lara_hair', 'puffs': 'elvs_micky_afro'}
ORDER = {'m': ['crew', 'swept', 'sidepart', 'rows'], 'f': ['waves', 'tidebob', 'shoulder', 'long', 'fringe', 'plait', 'puffs']}
BROW = {'m0': '001', 'm1': '004', 'm2': '001', 'f0': '001', 'f1': '002', 'f2': '010'}
def lash(sn): return 'eyelashes01' if sn[0] == 'm' or sn == 'f2' else 'eyelashes02'
RIM, TILT = .072, .3  # how far above the head joint the hats' edge sits at the ears, and how much higher it is at the forehead than at the nape


# ---------------- cloth tools. A garment is a dict: V points, T uv, F (triangles, corner, point/uv), W bone weights
def join(*G):
    V, T, F, W, a, b = [], [], [], [], 0, 0
    for g in G: V.append(g['V']); T.append(g['T']); W.append(g['W']); F.append(g['F'] + [a, b]); a += len(g['V']); b += len(g['T'])
    return dict(V=np.concatenate(V), T=np.concatenate(T), F=np.concatenate(F), W=np.concatenate(W))


def normals(g):
    V, F = g['V'], g['F'][:, :, 0]; fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, F[:, k], fn)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)


def cut(g, d, fold=0.):
    """Keeps the part of a garment where d is above 0, along a clean line. fold turns the new edge in by that much, so it looks sewn."""
    V, T, W = list(g['V']), list(g['T']), list(g['W']); F = g['F']; s = d[F[:, :, 0]] > 0; n = s.sum(1); out = [F[n == 3]]; new = {}; seam = []
    def mid(p, q):
        k = (min(p[0], q[0]), max(p[0], q[0])); a, b = (p, q) if p[0] < q[0] else (q, p); t = d[a[0]] / (d[a[0]] - d[b[0]])
        if k not in new: new[k] = len(V); V.append(g['V'][a[0]] * (1 - t) + g['V'][b[0]] * t); W.append(g['W'][a[0]] * (1 - t) + g['W'][b[0]] * t)
        T.append(g['T'][a[1]] * (1 - t) + g['T'][b[1]] * t); return (new[k], len(T) - 1)
    ex = []
    for f, m in zip(F[(n > 0) & (n < 3)], s[(n > 0) & (n < 3)]):
        c = [tuple(x) for x in f]
        if m.sum() == 1: i = int(np.argmax(m)); a, b, e = c[i], c[(i + 1) % 3], c[(i + 2) % 3]; p, q = mid(a, b), mid(a, e); ex.append([a, p, q]); seam.append((p, q))
        else: i = int(np.argmin(m)); e, a, b = c[i], c[(i + 1) % 3], c[(i + 2) % 3]; p, q = mid(a, e), mid(b, e); ex += [[a, b, q], [a, q, p]]; seam.append((q, p))
    if ex: out.append(np.array(ex))
    r = dict(V=np.array(V), T=np.array(T), W=np.array(W), F=np.concatenate(out))
    if fold and seam:
        N = normals(r); V = list(r['V']); W = list(r['W']); inn = {}; ex = []
        for p, q in seam:
            for x in (p, q):
                if x[0] not in inn: inn[x[0]] = len(V); V.append(r['V'][x[0]] - N[x[0]] * fold); W.append(r['W'][x[0]])
            P2, Q2 = (inn[p[0]], p[1]), (inn[q[0]], q[1]); ex += [[q, p, P2], [q, P2, Q2]]
        r = dict(V=np.array(V), T=r['T'], W=np.array(W), F=np.concatenate([r['F'], np.array(ex)]))
    return trim(r)


def trim(g):
    u, i = np.unique(g['F'][:, :, 0], return_inverse=True); return dict(V=g['V'][u], T=g['T'], W=g['W'][u], F=np.stack([i.reshape(-1, 3), g['F'][:, :, 1]], 2))


def finer(g):
    """Every triangle into four."""
    V, T, W, F = list(g['V']), list(g['T']), list(g['W']), []; e, te = {}, {}
    def mid(p, q):
        k = (min(p[0], q[0]), max(p[0], q[0])); t = (min(p[1], q[1]), max(p[1], q[1]))
        if k not in e: e[k] = len(V); V.append((g['V'][p[0]] + g['V'][q[0]]) / 2); W.append((g['W'][p[0]] + g['W'][q[0]]) / 2)
        if t not in te: te[t] = len(T); T.append((g['T'][p[1]] + g['T'][q[1]]) / 2)
        return (e[k], te[t])
    for f in g['F']: a, b, c = [tuple(x) for x in f]; x, y, z = mid(a, b), mid(b, c), mid(c, a); F += [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]
    return dict(V=np.array(V), T=np.array(T), W=np.array(W), F=np.array(F))


def cloud(g): F = g['F'][:, :, 0]; V, N = g['V'], normals(g); m = [(0, 1), (1, 2), (2, 0)]; return np.concatenate([V] + [(V[F[:, a]] + V[F[:, b]]) / 2 for a, b in m] + [V[F].mean(1)]), np.concatenate([N] + [N[F[:, a]] + N[F[:, b]] for a, b in m] + [N[F].mean(1)])


def tuck(q, over, gap=.006, reach=.05):
    """Moves points that lie on or outside a garment to just inside it."""
    P_, N = cloud(over); N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); d, i = cKDTree(P_).query(q, k=6); n = N[i].mean(1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); h = ((q[:, None] - P_[i]) * n[:, None]).sum(2).mean(1); m = (d[:, 0] < reach) & (h > -gap); o = q.copy(); o[m] -= n[m] * (h[m] + gap)[:, None]; return o


def arm(W): return W[:, [BI[b + '_' + s] for b in ('upperarm', 'lowerarm', 'hand') for s in 'lr']].sum(1)
def turn(V): return np.arctan2(V[:, 0], V[:, 2] - .01)


def hem(g, V):
    """The height of a top's lower edge at the angle of each point of V."""
    p = g['V'][arm(g['W']) < .2]; a = turn(p); lo = np.array([p[np.abs((a - t + np.pi) % (2 * np.pi) - np.pi) < .3][:, 1].min() for t in np.linspace(-np.pi, np.pi, 33)]); return np.interp(turn(V), np.linspace(-np.pi, np.pi, 33), lo)


def within(q, top, gap):
    """Draws a waistband in until it is inside a top at every height and angle, however the top's hem is folded."""
    p = top['V'][arm(top['W']) < .2]; p = p[p[:, 1] < q[:, 1].max() + .04]; z = -.01; rp, ap = np.hypot(p[:, 0], p[:, 2] - z), np.arctan2(p[:, 0], p[:, 2] - z); r, a = np.hypot(q[:, 0], q[:, 2] - z), np.arctan2(q[:, 0], q[:, 2] - z); o = q.copy()
    for i in range(len(q)):
        d = (np.abs((ap - a[i] + np.pi) % (2 * np.pi) - np.pi) < .16) & (np.abs(p[:, 1] - q[i, 1]) < .035)
        if d.any(): k = min(1, max(.5, (np.percentile(rp[d], 8) - gap) / r[i])); o[i, [0, 2]] = q[i, 0] * k, z + (q[i, 2] - z) * k
    return o


def push(g, by): return {**g, 'V': g['V'] + normals(g) * by}


def calm(g, k, turns=8):
    """Irons cloth: moves points toward their neighbours by k (0 to 1 for each point) without shrinking the garment. Clothes cut for another body crumple when they are fitted."""
    _, i = np.unique(g['V'].round(5), axis=0, return_inverse=True); i = i.reshape(-1); n = i.max() + 1; F = i[g['F'][:, :, 0]]; e = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); e = e[e[:, 0] != e[:, 1]]; V = np.zeros((n, 3)); V[i] = g['V']; K = np.zeros(n); K[i] = k
    _, c = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0, return_counts=True); u = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0)[c == 1]; rim = np.zeros(n, bool); rim[u] = True
    A = np.concatenate([e, e[:, ::-1]]); ok = ~rim[A[:, 0]] | rim[A[:, 1]]; A = A[ok]; d = np.maximum(np.bincount(A[:, 0], minlength=n), 1)[:, None]
    for _ in range(turns):
        for w in (.6, -.61): s_ = np.zeros((n, 3)); np.add.at(s_, A[:, 0], V[A[:, 1]]); V = V + (s_ / d - V) * w * K[:, None]
    return {**g, 'V': V[i]}


def flat(g, k, turns):
    """The same, but pulls tight: for a bib or a knee that must not show what was sewn there before."""
    for _ in range(turns): V = g['V']; _, i = np.unique(V.round(5), axis=0, return_inverse=True); i = i.reshape(-1); F = i[g['F'][:, :, 0]]; n = i.max() + 1; P3 = np.zeros((n, 3)); P3[i] = V; s_ = np.zeros((n, 3)); d = np.zeros(n); [(np.add.at(s_, F[:, a], P3[F[:, b]]), np.add.at(d, F[:, a], 1)) for a, b in ((0, 1), (1, 2), (2, 0), (1, 0), (2, 1), (0, 2))]; g = {**g, 'V': V + ((s_ / np.maximum(d, 1)[:, None])[i] - V) * np.asarray(k).reshape(-1, 1)}
    return g


def parts(g):
    """Which connected piece each point belongs to."""
    p = np.arange(len(g['V']))
    F = g['F'][:, :, 0]
    while True:
        m = p[F].min(1); q = p.copy()
        for k in range(3): np.minimum.at(q, F[:, k], m)
        q = q[q]
        if (q == p).all(): return p
        p = q


def big(g, lo, hi=1e9):
    """Only the connected pieces with this many triangles: leaves out buttons, zips and tabs, which cost more than the cloth."""
    p = parts(g)[g['F'][:, 0, 0]]; n = np.bincount(p); return trim({**g, 'F': g['F'][(n[p] >= lo) & (n[p] <= hi)]})


def edges(g):
    """Points along a garment's open edges: neck, cuffs and hem."""
    _, i = np.unique(g['V'].round(4), axis=0, return_inverse=True); F = i.reshape(-1)[g['F'][:, :, 0]]; e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, n = np.unique(e, axis=0, return_counts=True); m = np.zeros(i.max() + 1, bool); m[u[n == 1]] = True; return g['V'][m[i.reshape(-1)]]


# ---------------- sheets
def sheet(n): im = cv2.imdecode(np.fromfile(asset('', n)['tex'], np.uint8), cv2.IMREAD_UNCHANGED); im = im if im.dtype == np.uint8 else (im / 257).astype(np.uint8); return im if im.ndim == 3 else cv2.cvtColor(im, cv2.COLOR_GRAY2BGR)
def grey(im, s): return cv2.resize(cv2.cvtColor(im[:, :, :3], cv2.COLOR_BGR2GRAY), (s, s), interpolation=cv2.INTER_AREA).astype(float) / 255
def save(name, g, alpha=None, q=82):
    g = np.clip(g, 0, 1) * 255; g = g if g.ndim == 3 else np.repeat(g[..., None], 3, 2)
    if alpha is not None: g = np.dstack([g, np.clip(alpha, 0, 255)])
    cv2.imwrite(f'{O}/{name}.webp', g.astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); return {'f': name, 'a': int(alpha is not None)}


def noise(s, k, a): return cv2.resize(rng.standard_normal((s // k, s // k)), (s, s), interpolation=cv2.INTER_CUBIC) * a
def neutral(n, s=512, mid=.8, gain=.5, lo=.12):
    """A garment's sheet as light neutral cloth, so that the game can dye it."""
    im = sheet(n); g = grey(im, s); al = cv2.resize(im[:, :, 3], (s, s)) > 128 if im.shape[2] == 4 else np.ones((s, s), bool); med = np.median(g[al]); return np.clip(mid + (g - med) / max(med, .2) * gain, lo, 1)


def plaid(s, n, cols):
    """A woven check: broad bars both ways with a thin line between them. cols: ground, bar, line."""
    y, x = np.mgrid[0:s, 0:s] / n; b = lambda t: ((t % 1) < .46).astype(float); l = lambda t: (np.abs((t % 1) - .73) < .045).astype(float); g, c, e = [np.array(q, float) for q in cols]; o = np.zeros((s, s, 3)); wv = (((np.mgrid[0:s, 0:s].sum(0)) // 2) % 2)[..., None]
    for t, w in ((x, wv), (y, 1 - wv)): k = g + (c - g) * b(t)[..., None]; k = k + (e - k) * l(t)[..., None]; o += k * (.35 + .3 * w)
    return o + noise(s, 4, .012)[..., None]


def hemmed(g, u0, u1, v0, v1):
    """Two rows of stitching around a piece of cloth on a sheet, and brass at its top corners."""
    s = len(g); x0, x1, y0, y1 = int(u0 * s), int(u1 * s), int((1 - v1) * s), int((1 - v0) * s)
    for d in (4, 8):
        for a, b in (((x0 + d, y0 + d), (x1 - d, y0 + d)), ((x0 + d, y1 - d), (x1 - d, y1 - d)), ((x0 + d, y0 + d), (x0 + d, y1 - d)), ((x1 - d, y0 + d), (x1 - d, y1 - d))): q = np.zeros_like(g); cv2.line(q, a, b, 1., 1); q *= (np.add.outer(np.arange(s), np.arange(s)) % 5 < 3); g[:] = np.where(q > 0, .62, g)
    g[y0:y0 + 2, x0:x1] = g[y1 - 2:y1, x0:x1] = .6; g[y0:y1, x0:x0 + 2] = g[y0:y1, x1 - 2:x1] = .6


def sheets():
    s = 512; m = {}; fine = noise(s, 1, .02) + noise(s, 32, .025)
    g = np.full((s, s), .86) + fine * .5; im = grey(sheet('elvs_emt_uniform_jacket_male'), s)  # one flat cloth: the uniform's colour, badge and bands are gone
    x0, x1 = int(s * .52), s; g[int(s * .1):int(s * .16), x0:x1] = .8; g[int(s * .19):int(s * .585), int(s * .57):] = .66 + fine[int(s * .19):int(s * .585), int(s * .57):]; g[:int(s * .08), int(s * .64):] = .5; del im
    m['shell'] = save('c_pw_shell', g)
    y, x = np.mgrid[0:s, 0:s] / s; q = np.abs(((y * QUILT) % 1) - .5) * 2; g = .9 - .42 * np.clip((q - .84) / .16, 0, 1) ** 1.4 + .05 * np.cos(q * np.pi) + noise(s, 8, .02) * (q > .35) + fine * .4; zip_ = np.abs(x - .5); g[zip_ < .011] = .3; g[zip_ < .0035] = .62; m['vest'] = save('c_pw_vest', g)
    w = sheet('elvs_male_shirt_untucked_bd1'); fold = np.clip(neutral('elvs_male_shirt_untucked_bd1', gain=.25) / .8, .7, 1.2)[..., None]
    m['plaid'] = save('c_pw_plaid', plaid(s, 38, ([.98] * 3, [.34] * 3, [.7] * 3)) * fold); m['plaidred'] = save('c_pw_plaidred', plaid(s, 38, ([.2, .2, .62], [.13, .1, .12], [.62, .74, .8])) * fold); del w
    m['hoodie'] = save('c_pw_hoodie', neutral('elvs_hooded_sweat_jacket1', gain=.4) + fine); m['cable'] = save('c_pw_cable', neutral('mindfront_knitted_sweater_02', gain=.9)); m['knit'] = save('c_pw_knit', neutral('mindfront_knitted_sweater_01', gain=1.1)); m['nordic'] = save('c_pw_nordic', neutral('mindfront_lusekofta', 1024, mid=.42, gain=.42, lo=.1), q=76)
    m['tee'] = save('c_pw_tee', .9 + fine); g = .84 + fine * .8 + noise(s, 3, .012); hemmed(g, .01, .28, .72, .99); hemmed(g, .01, .14, .56, .7); m['bibs'] = save('c_pw_bibs', g); m['coverall'] = save('c_pw_coverall', .8 + fine * 1.3 + .03 * ((np.mgrid[0:s, 0:s].sum(0) // 2) % 2))
    g = .8 + fine * 1.3 + .035 * ((np.mgrid[0:s, 0:s].sum(0) // 2) % 2); g[int(s * .14):int(s * .315), int(s * .1):int(s * .345)] = .4 + .07 * np.sin(np.mgrid[0:s, 0:s][1] * 1.6)[int(s * .14):int(s * .315), int(s * .1):int(s * .345)]; hemmed(g, .5, .7, .05, .3); hemmed(g, .75, .8, .05, .3); m['duck'] = save('c_pw_duck', g)  # canvas with a corduroy collar and pockets
    y, x = np.mgrid[0:s, 0:s] / s; b = np.ones((s, s, 3)) * [.16, .86, .74] * (1 + fine[..., None]) * (.94 + .06 * (np.mgrid[0:s, 0:s].sum(0) % 3 > 0))[..., None]; az = np.abs((x - .5) * 2 * np.pi); az = np.minimum(az, np.pi - az)
    for d, w in ((np.abs(y - .74), .034), (np.where(y < .74, np.abs(az - .78), 9) * .16, .02)): b[d < w * 1.75] = [.08, .4, .95]; b[d < w] = (.78 + .05 * np.sin((x + y) * 900))[d < w][:, None]
    b[np.abs(x - .5) < .005] = .2; m['hivis'] = save('c_pw_hivis', b)  # lime mesh, orange tape, silver bands
    g = .84 + noise(s, 2, .045) + noise(s, 4, .025); g[int(s * .78):, int(s * .88):] = .3; m['fleece'] = save('c_pw_fleece', g); g = .78 + .07 * np.sin(np.mgrid[0:s, 0:s][1] * 2 * np.pi * 64 / s) + fine; m['sock'] = save('c_pw_sock', g[..., None] * [.72, .82, .88])
    g = neutral('punkduck_male_classic_jeans', gain=1.1); g[int(s * .39):int(s * .5), :int(s * .135)] = .42; m['jeans'] = save('c_pw_jeans', g + noise(s, 24, .03)); g = np.clip(.8 + (grey(sheet('elvs_jeans_straight_leg'), s) - .14) * .9, .3, 1); g[:int(s * .18), int(s * .34):int(s * .8)] = .35; m['jeans2'] = save('c_pw_jeans2', g + noise(s, 24, .03))
    g = .82 + fine * 1.2; g[int(s * .04):int(s * .12), int(s * .44):] = .76; m['hike'] = save('c_pw_hike', g)
    b = cv2.resize(sheet('punkduck_medieval_boots')[:, :, :3], (s, s), interpolation=cv2.INTER_AREA) / 255.; b[:int(s * .23)] = .16; b = b.mean(2, keepdims=True) * [.42, .56, .72] * 1.05 + .02; m['boots'] = save('c_pw_boots', b)  # oiled brown leather
    b = np.ones((s, s, 3)) * [.13, .2, .25] + fine[..., None] * .5; b[int(s * .3):int(s * .5)] = [.16, .24, .29]; b[int(s * .8):] = [.5, .62, .68]; m['rubber'] = save('c_pw_rubber', b)  # brown deck boots with a pale sole
    b = cv2.resize(sheet('punkduck_running_shoes_01')[:, :, :3], (s, s), interpolation=cv2.INTER_AREA); m['run'] = save('c_pw_run', b / 255.)
    return m


def fabric(name, knit):
    """A light cloth for hats: ribs for the beanie, a fine twill with stitched panels for the caps."""
    y, x = np.mgrid[0:256, 0:256]; return save(name, .8 + .12 * np.sin(x * 2 * np.pi * 40 / 256) + .05 * np.sin(y * 2 * np.pi * 32 / 256 + np.sin(x * 2 * np.pi * 40 / 256)) if knit else .86 + .03 * np.sin((x + y) * np.pi / 2) - .16 * (np.abs(x % 42.67 - 21) < .9) - .12 * (np.abs(y - 64) < 1.2), q=80)


def strands(n, name):
    """Hair as light strands that take the colour a player picks: even brightness, own transparency."""
    im = sheet(n); a = cv2.resize(im[:, :, 3], (512, 512), interpolation=cv2.INTER_AREA).astype(float) if im.shape[2] == 4 else np.full((512, 512), 255.); g = grey(im, 512); m = a > 128; med, sd = np.median(g[m]), max(g[m].std(), .02); g = np.clip(.39 + (g - med) * min(.13 / sd, 3), .14, .74); return save(name, g, np.clip(a * 1.25, 0, 255) if a.min() < 250 else np.full((512, 512), 255.), 80)


# ---------------- folds: a height map of creases for each garment, as a normal map
def swirl(p, r, wave, n=5):
    """Creases: ridges that wander, longer than wide. p in metres."""
    h = 0
    for i in range(n): a = r.normal(size=3); a /= np.linalg.norm(a); b = np.cross(a, r.normal(size=3)); b /= np.linalg.norm(b); ph = r.random(3) * 7; t = p @ a / wave * 2 * np.pi * r.uniform(.7, 1.4) + 1.6 * np.sin(p @ b / wave * 2.1 + ph[0]) + ph[1]; h = h + (1 - np.abs(np.sin(t / 2 + ph[2]))) ** 2.2 * (.5 + .5 * np.sin(p @ b / wave * 1.3 + ph[1]))
    return h / n


def folds(name, g, J, amp=.0045, wave=.085, own=None, k=1., s=512):
    """Draws the creases a garment gets where a body bends, on its own sheet. own: a normal map that came with it, laid on top with strength k."""
    r = np.random.default_rng(len(name) * 7 + ord(name[0])); T = g['T'][g['F'][:, :, 1]] * [s, -s] + [0, s]; P3 = g['V'][g['F'][:, :, 0]]; pos = np.zeros((s, s, 3), np.float32); den = np.zeros((s, s), np.float32); hit = np.zeros((s, s), bool)
    at = lambda b: J[BI[b]]; joints_ = [(at('lowerarm_l'), .1, 1.), (at('lowerarm_r'), .1, 1.), (at('upperarm_l') - [.03, .07, 0], .1, 1.1), (at('upperarm_r') - [-.03, .07, 0], .1, 1.1), (at('calf_l'), .12, .8), (at('calf_r'), .12, .8), (at('foot_l') + [0, .06, 0], .1, 1.2), (at('foot_r') + [0, .06, 0], .1, 1.2), (at('thigh_l'), .12, .9), (at('thigh_r'), .12, .9), (at('spine_01'), .13, .8), (at('hand_l'), .09, .9), (at('hand_r'), .09, .9)]
    for t, p in zip(T, P3):
        a = np.floor(t.min(0)).astype(int) - 1; b = np.ceil(t.max(0)).astype(int) + 2; a = np.clip(a, 0, s); b = np.clip(b, 0, s)
        if (b <= a).any(): continue
        x, y = np.meshgrid(np.arange(a[0], b[0]) + .5, np.arange(a[1], b[1]) + .5); d = (t[1, 1] - t[2, 1]) * (t[0, 0] - t[2, 0]) + (t[2, 0] - t[1, 0]) * (t[0, 1] - t[2, 1])
        if abs(d) < 1e-6: continue
        u = ((t[1, 1] - t[2, 1]) * (x - t[2, 0]) + (t[2, 0] - t[1, 0]) * (y - t[2, 1])) / d; v = ((t[2, 1] - t[0, 1]) * (x - t[2, 0]) + (t[0, 0] - t[2, 0]) * (y - t[2, 1])) / d; m = (u > -.05) & (v > -.05) & (u + v < 1.05); q = pos[a[1]:b[1], a[0]:b[0]]; q[m] = (u[..., None] * p[0] + v[..., None] * p[1] + (1 - u - v)[..., None] * p[2])[m]
        hit[a[1]:b[1], a[0]:b[0]] |= m; den[a[1]:b[1], a[0]:b[0]][m] = np.sqrt(abs(d) / max(np.linalg.norm(np.cross(p[1] - p[0], p[2] - p[0])), 1e-9))
    q = pos[hit].astype(float); w = np.full(len(q), .28)
    for c, rad, a in joints_: w = np.maximum(w, a * np.exp(-((q - c) ** 2).sum(1) / rad ** 2 / 1.5))
    h = np.zeros((s, s), np.float32); h[hit] = (swirl(q, r, wave) + .45 * swirl(q, r, wave * .45)) * w * amp; h = cv2.GaussianBlur(h, (0, 0), .8); den = cv2.medianBlur(den, 5); gy, gx = np.gradient(h); den = np.minimum(den, np.median(den[hit]) * 1.4); jump = np.linalg.norm(np.abs(np.gradient(pos, axis=0)) + np.abs(np.gradient(pos, axis=1)), axis=2) * den > 5; solid = cv2.erode((hit & ~jump).astype(np.uint8), np.ones((5, 5))) > 0; solid = cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 1.5); nx, ny = -gx * den * solid * 3.6, gy * den * solid * 3.6
    if own: o = cv2.resize(cv2.imread(own), (s, s), interpolation=cv2.INTER_AREA) / 127.5 - 1; nx = nx.clip(-.6, .6) + o[:, :, 2] * k; ny = ny.clip(-.6, .6) + o[:, :, 1] * k
    nx, ny = np.clip(nx, -.8, .8), np.clip(ny, -.8, .8)
    n = np.dstack([np.ones((s, s)), ny, nx]); n /= np.linalg.norm(n, axis=2, keepdims=True); save('n_pw_' + name, n * .5 + .5, q=80)


# ---------------- heads
def scalp(v, J):
    """How far the skull reaches from its middle in each direction: a function of turn (0 = front) and of height angle."""
    q = v[np.unique(BF[:, :, 0])]; q = q[(BW[np.unique(BF[:, :, 0])][:, H] > .9)]; c = J[H] + [0, .075, .012]; d = q - c; r = np.linalg.norm(d, axis=1); u = d / r[:, None]; ok = u[:, 1] > -.25; u, r = u[ok], r[ok]
    ear = (np.abs(u[:, 0]) > .8) & (u[:, 1] < .15); u, r = u[~ear], r[~ear]
    def f(dirs):
        o = np.empty(len(dirs))
        for i in range(0, len(dirs), 4000): w = np.exp((dirs[i:i + 4000] @ u.T - 1) / .012); o[i:i + 4000] = (w * r).sum(1) / np.maximum(w.sum(1), 1e-30)
        return o
    return c, f


def dome(v, J, kind):
    """A knitted beanie with a folded edge, a cap with a bill, or a bucket hat for the rain."""
    c, f = scalp(v, J); n, m = 32, 9; V, T, F = [], [], []; thick = .017 if kind == 'beanie' else .015
    a = np.linspace(0, 2 * np.pi, n + 1); edge = np.arcsin(np.clip((RIM - .075 + .02 + TILT * .06 * np.cos(a)) / .1, -1, 1))
    if kind == 'beanie': edge = edge - .12
    def ring(t, out):
        e = edge + (np.pi / 2 - edge) * t; d = np.stack([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)], 1); s = f(d) + thick + out
        if kind == 'beanie': s = s + .012 * np.clip((t - .55) / .45, 0, 1) ** 2
        if kind == 'bucket': s = s + .012 * np.exp(-((t - .62) / .16) ** 2) - .006 * np.clip((t - .8) / .2, 0, 1)
        return c + d * s[:, None]
    def strip(rows, v0, v1, u=1.):
        b = len(V)
        for i, R in enumerate(rows): V.extend(R); T.extend([[x * u, v0 + (v1 - v0) * i / (len(rows) - 1)] for x in np.linspace(0, 1, len(R))])
        w = len(rows[0])
        for i in range(len(rows) - 1):
            for j in range(w - 1): p = b + i * w + j; F.extend([[p, p + 1, p + w + 1], [p, p + w + 1, p + w]])
    strip([ring(-.02, -.012)] + [ring(t, 0) for t in np.linspace(0, 1, m)], .98, .3)
    if kind == 'beanie': strip([ring(-.03, -.004), ring(-.035, .006), ring(.0, .0085), ring(.2, .0085), ring(.225, .004)], .98, .72)
    elif kind == 'bucket':
        r0 = ring(0, .001); out = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); rows = [r0 + out * w - np.array([[0, h, 0]]) for w, h in ((0, 0), (.022, .012), (.044, .027), (.06, .042))]; strip(rows, .22, .02); strip([r + [0, -.003, 0] for r in rows[::-1]], .02, .22)
    else:
        k = 13; x = np.linspace(-1.02, 1.02, k); e = np.interp(x % (2 * np.pi), a, edge) + .02; d = np.stack([np.sin(x) * np.cos(e), np.sin(e), np.cos(x) * np.cos(e)], 1); r0 = c + d * (f(d) + thick)[:, None]; rows = []
        for t in (0, .5, 1): o = .1 * t * np.cos(x / 1.02 * np.pi / 2) ** .55; rows.append(r0 + np.stack([np.sin(x) * o * .35, -.018 * t * t - .02 * t * (np.abs(x) / 1.02) ** 2, o], 1))
        strip(rows, .22, .02); strip([r + [0, -.003, 0] for r in rows[::-1]], .02, .22)
        b = len(V); V.extend(c + (np.array([[0, 1, 0]]) * (f(np.array([[0, 1., 0]])) + thick + .003)[:, None]) + np.array([[np.sin(t) * .008, 0, np.cos(t) * .008] for t in np.linspace(0, 2 * np.pi, 9)[:-1]])); T.extend([[.5, .3]] * 8); F.extend([[b, b + i, b + i + 1] for i in range(1, 7)])
    V, T, F = np.array(V), np.array(T), np.array(F); return V, T, np.stack([F, F], 2)


def head_only(n): w = np.zeros((n, len(BN))); w[:, H] = 1; return w


def below(g, v, J):
    """The hair that still shows under a hat: triangles whose corners are all below the hat's edge, pulled in to the head where they pass under it."""
    c, f = scalp(v, J); q, F = g['V'], g['F']; d = q - c; r = np.linalg.norm(d, axis=1); u = d / np.maximum(r, 1e-9)[:, None]; az = np.arctan2(u[:, 0], u[:, 2]); e = np.arcsin(np.clip(u[:, 1], -1, 1)); edge = np.arcsin(np.clip((RIM - .055 + TILT * .06 * np.cos(az)) / .1, -1, 1))
    keep = (e[F[:, :, 0]] < edge[F[:, :, 0]] + .12).all(1); near = np.clip((e - edge + .5) / .5, 0, 1); lim = f(u) + .013; r2 = np.where(r > lim, r + (lim - r) * near, r); return trim({**g, 'V': c + u * r2[:, None], 'F': F[keep]})


LINE = [(0, .106), (.5, .103), (.78, .088), (.95, .06), (1.1, .02), (1.3, .012), (1.43, .07), (1.85, .066), (2.05, .016), (2.3, -.012), (2.7, -.026), (np.pi, -.03)]  # the hairline: turn from the nose, height above the head joint
def crew(v, J):
    """A crew cut: the scalp itself, let out by the length of the hair, short at the sides and longer on top."""
    F = BF[(BW[BF[:, :, 0]][:, :, H] > .12).all(1) & (BV[BF[:, :, 0]][:, :, 1] > 6.3).all(1)]; g = trim(dict(V=v, T=BT, W=BW, F=F)); p = g['V'] - J[H]; az = np.abs(np.arctan2(p[:, 0], p[:, 2] - .02)); d = p[:, 1] - np.interp(az, *np.array(LINE).T); g['d'] = d; g = {**cut({k: g[k] for k in 'VTWF'}, d)}; g = finer(g)
    p = g['V'] - J[H]; az = np.arctan2(p[:, 0], p[:, 2] - .02); d = p[:, 1] - np.interp(np.abs(az), *np.array(LINE).T); top = np.clip((p[:, 1] - .1) / .07, 0, 1); L = np.minimum(.002 + d * .16, .006 + .013 * top); N = normals(g); N[:, 2] += .3 * top; g['V'] = g['V'] + N * L[:, None]
    c = g['F'][:, :, 0]; x = az[c] / (2 * np.pi); x = x - np.round(x - x[:, :1]); t = np.stack([x + .5, 1 - np.clip(d[c] / .22, 0, 1)], 2).reshape(-1, 2); g['T'] = t; g['F'] = np.stack([c, np.arange(c.size).reshape(-1, 3)], 2); g['W'] = head_only(len(g['V'])); return g


def whiskers(v, full):
    """A beard or a moustache: the skin of the face itself, let out by the length of the hair. Drawn on the plain head, whose lips and jaw are always in the same place, so it fits every face."""
    X, Y, Z = np.abs(BV[:, 0]), BV[:, 1], BV[:, 2]; tash = np.minimum.reduce([Y - 6.75 + .12 * np.clip(X - .15, 0, 1), 6.885 - .3 * X ** 1.5 - Y, .4 - X, Z - 1.2]); lips = np.where(Z > 1, np.hypot(X / .34, (Y - 6.665) / .125) - 1, 9) * .13; jaw = np.minimum.reduce([6.74 + np.clip(1.42 - Z, 0, 1.2) * .52 - Y, Y - 6.08, Z - .4, 1.25 - .9 * X + .3 * (Z - .4), lips]); d = (np.maximum(tash, jaw) if full else tash) * .1
    F = BF[(BW[BF[:, :, 0]][:, :, H] > .3).all(1) & ~INSIDE]; g = {**trim(dict(V=np.column_stack([v, d, BV[:, 2]]), T=BT, W=BW, F=F))}; d = g['V'][:, 3]; k = np.zeros((len(d), 1)); g = cut({**g, 'V': np.column_stack([g['V'], k])}, d + .0012); g = finer(g); q = g['V']; d, z = q[:, 3], q[:, 4]; g['V'] = q[:, :3]; N = normals(g); L = np.clip(.0012 + d * .42, 0, .0105 if full else .0055) + (.007 * np.exp(-((g['V'][:, 1] - v[np.abs(BV[:, 1] - 6.4) < .05][:, 1].mean()) / .03) ** 2) * np.clip(z - 1, 0, 1) * np.clip(d / .012, 0, 1) if full else 0); N[:, 1] -= .35; g['V'] = g['V'] + N * L[:, None]
    c = g['F'][:, :, 0]; p = g['V']; t = np.stack([np.arctan2(p[c][:, :, 0], p[c][:, :, 2] + .03) * .7 + .5, 1 - np.clip((d[c] + .0012) / .05, .001, .999)], 2).reshape(-1, 2); return {**g, 'T': t, 'F': np.stack([c, np.arange(c.size).reshape(-1, 3)], 2), 'W': head_only(len(p))}


def crew_sheet():
    s = 512; g = np.full((s, s), .39)
    for _ in range(9000): x, y = rng.integers(0, s, 2); L = int(rng.integers(8, 26)); cv2.line(g, (int(x), int(y)), (int(x + rng.integers(-4, 5)), int(y + L)), float(rng.uniform(.2, .62)), 1, cv2.LINE_AA)
    y = np.mgrid[0:s, 0:s][0] / s; a = np.clip((y * .22 - .004 + noise(s, 4, .0035)) / .01, 0, 1); return save('c_pw_h_crew', g, a * 255, 80)


def beard_sheet():
    """Short curly hairs, denser away from the edge."""
    s = 512; g = np.full((s, s), .42)
    for _ in range(11000): x, y = rng.integers(0, s, 2); L = int(rng.integers(8, 22)); b = int(rng.integers(-7, 8)); cv2.polylines(g, [np.array([[x, y], [x + b, y + L // 2], [x + b // 2, y + L]], np.int32)], False, float(rng.uniform(.2, .66)), 1, cv2.LINE_AA)
    y = np.mgrid[0:s, 0:s][0] / s; a = np.clip((y - .035 + noise(s, 4, .02) + noise(s, 2, .015)) / .05, 0, 1); return save('c_pw_beard', g, a * 255, 80)


# ---------------- the wardrobe
QUILT = 9
def wardrobe(v0, cv_, v, J, g, sn_):
    """Every outfit on one body: name, then parts (role, garment, sheet), and the points of the body that are out of sight."""
    def get(n): a = got(n); q, w = fit(a, v0); return dict(V=cv_(q), T=a['obj'][1], F=a['obj'][2], W=w), set(a['dele'])
    sex = 'male' if g == 'm' else 'female'; sh = v[np.unique(BF[:, :, 0])]; neck, chest, waist, crotch = J[BI['neck_01']][1], J[BI['spine_03']][1], J[BI['spine_01']][1], J[BI['pelvis']][1]
    flannel, hf = get('elvs_male_shirt_untucked_bd1'); knit, hk = get('mindfront_knitted_sweater_01'); hood, _ = get('elvs_hooded_sweat_jacket1'); cable, hc = get('mindfront_knitted_sweater_02'); nordic, hn = get('mindfront_lusekofta'); tee, ht = get('elvs_crude_t-shirt_male' if g == 'm' else 'joepal_crude_t-shirt_female')
    shell, hs = get(f'elvs_emt_uniform_jacket_{sex}'); pk = big(shell, 80, 600); shell = join(cut(pk, .24 - np.abs(pk['V'][:, 0])), big(shell, 5000)); hike, hh = get(f'elvs_emt_uniform_pants_{sex}'); hike = big(hike, 80); hike['T'] = np.clip(hike['T'], .002, .998); jeans, hj = get('punkduck_male_classic_jeans'); straight, _ = get('elvs_jeans_straight_leg'); over, ho = get('elvs_male_coveralls_1'); over = big(over, 9000); over = calm(over, .9, 14 if g == 'f' else 5); hike = calm(hike, .9, 14 if g == 'f' else 6); shell = calm(shell, .8, 5 if g == 'f' else 2); slack = over; zip_ = np.clip((.05 - np.abs(over['V'][:, 0])) / .03, 0, 1) * (over['V'][:, 2] > J[BI['spine_03']][2]) * (over['V'][:, 1] < neck - .06); over = flat(over, zip_ * .8, 10); over = {**over, 'V': over['V'] + normals(over) * (.011 * np.clip((over['V'][:, 1] - neck + .2) / .1, 0, 1))[:, None]}
    if g == 'f': bust = lambda q: flat(q, .55 * np.exp(-((q['V'][:, 1] - J[BI['spine_03']][1] - .04) / .11) ** 2) * (q['V'][:, 2] > .03) * (arm(q['W']) < .3), 5); knit, cable, nordic, tee, flannel, hood = [bust(q) for q in (knit, cable, nordic, tee, flannel, hood)]
    boots, hb = get('punkduck_medieval_boots'); rubber, hr = get('punkduck_winter_boots'); run, hu = get('punkduck_running_shoes_01'); jn = 'jeans' if g == 'm' else 'jeans2'; J0 = jeans if g == 'm' else straight; feet = {i for i in hj if v[i, 1] < .2}
    hj = hj - feet
    rubber = cut(rubber, .335 - rubber['V'][:, 1], .006)
    def legs(p, top, gap=.008, up=.05): d = hem(top, p['V']) + up - p['V'][:, 1]; o = cut(p, d) if (d < 0).any() else p; hi = o['V'][:, 1] > hem(top, o['V']) - .02; q = within(o['V'], top, gap); o['V'] = np.where(hi[:, None], q, o['V']); return o
    # the hood of the shell is the sweatshirt's, thrown back
    z = hood['V'][:, 2] - J[BI['neck_01']][2]; hd = cut(push(hood, .012), hood['V'][:, 1] - (neck - .13 + .11 * np.clip((z + .09) / .11, 0, 1)) - .3 * np.clip(np.abs(hood['V'][:, 0]) - .1, 0, 1)); hd = flat(big(hd, 400), .5, 7); hd['T'] = np.full_like(hd['T'], .25); shell2 = join(shell, hd)
    # the vest: a jumper without sleeves, padded in rows
    a = arm(knit['W']); vest = cut(knit, np.minimum(.42 - a, 1), 0); low = hem(flannel, vest['V']); vest = finer(finer(vest)); y0, y1 = vest['V'][:, 1].min(), vest['V'][:, 1].max(); t = (vest['V'][:, 1] - y0) / (y1 - y0); q = np.abs(((1 - t) * QUILT) % 1 - .5) * 2; az = turn(vest['V']); edge = np.clip((.42 - arm(vest['W'])) / .12, 0, 1); puff = .009 + .017 * np.sqrt(np.clip(1 - q ** 2.2, 0, 1)) * np.clip(np.abs(az) / .12, .25, 1) * (.35 + .65 * edge); tk = np.clip((t - .86) / .14, 0, 1); N = normals(vest); vest['V'] = vest['V'] + N * (puff * (1 - .45 * tk))[:, None]
    c = vest['F'][:, :, 0]; x = az[c] / (2 * np.pi); x = x - np.round(x - x[:, :1]); vest['T'] = np.stack([x + .5, t[c]], 2).reshape(-1, 2); vest['F'] = np.stack([c, np.arange(c.size).reshape(-1, 3)], 2); vest = cut(vest, np.full(len(vest['V']), 1.))
    f2 = cut(flannel, np.maximum.reduce([arm(flannel['W']) - .22, hem(vest, flannel['V']) + .035 - flannel['V'][:, 1], flannel['V'][:, 1] - (neck - .02)])); f2['V'] = np.where((arm(f2['W']) < .5)[:, None], tuck(f2['V'], vest, .012, .045), f2['V']); del low
    # the bibs: overalls cut down to a bib, with braces over the shoulders
    o = slack; P3 = o['V']; mid = np.clip((.075 - np.abs(P3[:, 0])) / .03, 0, 1) * np.clip((P3[:, 1] - crotch + .02) / .05, 0, 1) * (P3[:, 2] > J[BI['spine_03']][2]); belt = np.clip(1 - np.abs(P3[:, 1] - waist) / .1, 0, 1) * .8; o = flat(o, np.maximum(mid, belt) * .9, 24); P3 = o['V']; X, Y, Z = np.abs(P3[:, 0]), P3[:, 1], P3[:, 2]; front = Z > J[BI['spine_03']][2] + .01
    top = chest + .14; bib = np.where(front, np.minimum(top - Y, (waist + .06 - Y) + np.clip(.135 - X, 0, 1) * 9), waist + .1 + .05 * np.clip(1 - X / .12, 0, 1) - Y); xs = np.where(front, .088, .03 + .058 * np.clip((Y - waist - .1) / (neck - waist - .12), 0, 1)); strap = np.where(Y > waist, .019 - np.abs(X - xs), -1); strap = np.where(o['W'][:, [BI['neck_01'], H]].sum(1) > .55, -.02, strap)
    bibs = push(cut(o, np.minimum(np.maximum(bib, strap), .3 - arm(o['W'])), .004), .011); bibs = {**bibs, 'T': bibs['T'] * .7 + [.3, 0]}; BV_[0] = v; w0, w1 = .175, .118; bibs = join(bibs, panel(join(bibs, knit), J, lambda a: w0 + (w1 - w0) * np.clip((a - .1) / .55, 0, 1) if a > .1 else .07 + (w0 - .07) * a / .1, waist - .05, top, .004, (.01, .28, .72, .99)), panel(join(bibs, knit), J, lambda a: .062, top - .15, top - .045, .014, (.01, .14, .56, .7), 7, 7), panel(bibs, J, lambda a: .05, crotch + .05, waist - .04, .007, (.16, .28, .56, .7), 7, 9)); inner = cut(knit, np.maximum(knit['V'][:, 1] - waist - .02, arm(knit['W']) - .2)); inner['V'] = np.where((arm(inner['W']) < .5)[:, None], tuck(inner['V'], bibs, .016, .045), inner['V']); w = np.clip((waist + .24 - inner['V'][:, 1]) / .12, 0, 1) * (arm(inner['W']) < .3); skin_ = np.unique(BF[:, :, 0]); skin_ = skin_[arm(BW[skin_]) < .3]; bn = normals(dict(V=v, F=BF)); j = cKDTree(v[skin_]).query(inner['V'], k=4)[1]; to = v[skin_][j].mean(1) + bn[skin_][j].mean(1) * .008; inner['V'] = inner['V'] * (1 - w[:, None]) + to * w[:, None]; inner['V'] = inner['V'] + normals(inner) * (.007 * np.clip((inner['V'][:, 1] - neck + .03) / .03, 0, 1))[:, None]
    trunk = {i for i in hk if waist - .04 < v[i, 1] < neck - .12 and arm(BW[i:i + 1])[0] < .3}; tn2 = lambda y: {i for i in ho if v[i, 1] < y}
    tn = lambda y: {i for i in hk if v[i, 1] < y}; hs = hs | tn(neck - .03); bh = {i for i in ho if v[i, 1] < waist + .02 and v[i, 1] > .12}; b1 = {i for i in hb if v[i, 1] < .16}; b2 = {i for i in hr if v[i, 1] < .3}
    def shod(w, leg):
        q = leg['V'][leg['V'][:, 1] < .3]; lo = q[:, 1].min(); up = lo + .05; o = cut(w, up - w['V'][:, 1]) if (w['V'][:, 1] > up).any() else w; t = tuck(o['V'], {**leg, 'F': leg['F'][(leg['V'][leg['F'][:, :, 0]][:, :, 1] < .3).all(1)]}, .013, .04); o = {**o, 'V': np.where((o['V'][:, 1] > lo - .004)[:, None], t, o['V'])}; return o
    # a work jacket: the coverall ends at the hip, with patch pockets
    jk = cut(over, over['V'][:, 1] - (crotch + .005), .008); hip = crotch + .03; pk = lambda c, w, y0, y1: panel(jk, J, lambda a: w, y0, y1, .005, (.5, .7, .05, .3), 7, 7, cx=c); lum = waist + .03; jk = join(jk, *[pk(c * .1, .055, hip, lum) for c in (-1, 1)], *[pk(c * .09, .042, chest + .02, chest + .115) for c in (-1, 1)], panel(jk, J, lambda a: .02, hip - .02, neck - .05, .006, (.75, .8, .05, .3), 5, 25))
    # the high-visibility vest of road crews and the docks: the shirt's own body, let out
    F3 = flannel['V']; open_ = np.abs(F3[:, 0]) - .55 * (F3[:, 1] - (neck - .17)) + 3 * np.clip(J[BI['neck_01']][2] - .01 - F3[:, 2], 0, 1); hv = cut(flannel, np.minimum.reduce([.3 - arm(flannel['W']), (neck - .015) - F3[:, 1], F3[:, 1] - hem(flannel, F3) - .07, open_])); hv = push(calm(big(hv, 300), .8, 6), .016); shirt = big(flannel, 100); c = hv['F'][:, :, 0]; x = turn(hv['V'])[c] / (2 * np.pi); x = x - np.round(x - x[:, :1]); y0, y1 = hv['V'][:, 1].min(), hv['V'][:, 1].max(); hv['T'] = np.stack([x + .5, ((hv['V'][:, 1] - y0) / (y1 - y0))[c]], 2).reshape(-1, 2); hv['F'] = np.stack([c, np.arange(c.size).reshape(-1, 3)], 2)
    # for the trails: a fleece, shorts above the knee, wool socks
    fl = cut(knit, neck + .018 - knit['V'][:, 1], .004); fl = join(fl, panel(fl, J, lambda a: .007, chest + .07, neck - .02, .003, (.9, .99, .01, .2), 5, 13)); knee = J[BI['calf_l']][1]; short = cut(hike, hike['V'][:, 1] - (knee + .05), .006); short = push(short, .006); so = BF[((v[BF[:, :, 0]][:, :, 1] < .36) & (v[BF[:, :, 0]][:, :, 1] > .06)).all(1)]; so = trim(dict(V=v, T=BT, W=BW, F=so)); so = cut(so, .29 - so['V'][:, 1], .004); so = cut(so, so['V'][:, 1] - .13); so = push(so, .006); so['V'] = np.where((so['V'][:, 1] < .19)[:, None], tuck(so['V'], boots, .013, .05), so['V']); c = so['F'][:, :, 0]; mid_ = np.array([[np.sign(q) * J[BI['calf_l']][0], 0] for q in so['V'][:, 0]]) + [0, .02]; x = np.arctan2(*(so['V'][:, [0, 2]] - mid_).T)[c] / (2 * np.pi); x = x - np.round(x - x[:, :1]); so['T'] = np.stack([x, so['V'][c][:, :, 1] * 3], 2).reshape(-1, 2); so['F'] = np.stack([c, np.arange(c.size).reshape(-1, 3)], 2)
    if sn_ == 'm0':  # one body is enough: the sheets are shared
        P_ = lambda n, f: os.path.join(C, n, f)
        for n, gm, a, own, k in (('tee', tee, .005, None, 1), ('plaid', flannel, .005, None, 1), ('shell', shell, .0045, None, 1), ('hike', hike, .005, None, 1), ('bibs', bibs, .0055, None, 1), ('coverall', over, .005, P_('elvs_male_coveralls_1', 'normals.png'), .7), ('duck', jk, .0055, None, 1), ('fleece', fl, .004, None, 1), ('jeans', jeans, .0045, P_('punkduck_male_classic_jeans', 'male-classic-jeans-norm.png'), .9), ('jeans2', straight, .0045, None, 1), ('hoodie', hood, .005, P_('elvs_hooded_sweat_jacket1', 'normalshoodie.png'), .8), ('cable', cable, .003, P_('mindfront_knitted_sweater_02', 'Knitted_Sweater_02_NRM.png'), 1), ('knit', knit, .003, P_('mindfront_knitted_sweater_01', 'Knitted_Sweater_01_NRM.png'), 1), ('nordic', nordic, .003, P_('mindfront_lusekofta', 'F_Lusekofta_NRM.png'), 1), ('boots', boots, .002, P_('punkduck_medieval_boots', 'medievalboots_norm.png'), 1)): folds(n, gm, J, a, own=own, k=k)
    def dress(top, sheet, leg, legsheet, shoe, shoesheet, *more): return [('cloth0', top, sheet), ('cloth1', leg, legsheet), *more, ('shoes', shod(shoe, leg), shoesheet)]
    L = {
        'Flannel Shirt': (dress(flannel, 'plaid', legs(J0, flannel), jn, boots, 'boots'), hf | hj | b1),
        'Harbor Hoodie': (dress(hood, 'hoodie', legs(J0, hood), jn, run, 'run'), tn(neck - .15) | hj | hu),
        'Rain Shell': (dress(shell2, 'shell', legs(hike, shell2), 'hike', boots, 'boots'), hs | hh | b1),
        'Puffer Vest': (dress(vest, 'vest', legs(J0, f2), jn, boots, 'boots', ('cloth2', f2, 'plaidred')), hf | hj | b1),
        'Deckhand Bibs': ([('cloth0', bibs, 'bibs'), ('cloth1', inner, 'knit'), ('shoes', shod(rubber, bibs), 'rubber')], hk | bh | b2),
        'Tee & Jeans': (dress(tee, 'tee', legs(J0, tee), jn, run, 'run'), ht | trunk | hj | hu),
        'Shop Coveralls': ([('cloth0', over, 'coverall'), ('shoes', shod(boots, over), 'boots')], {i for i in tn2(neck - .02) if v[i, 1] < neck - .1 or v[i, 2] < J[BI['neck_01']][2] + .02 or abs(v[i, 0]) > .09} | b1),
        'Nordic Cardigan': (dress(nordic, 'nordic', legs(J0, nordic), jn, boots, 'boots'), hn | hj | b1),
        'Cable Sweater': (dress(cable, 'cable', legs(hike, cable), 'hike', run, 'run'), hc | hh | hu),
        'Work Jacket': (dress(jk, 'duck', legs(J0, jk), jn, boots, 'boots'), {i for i in tn2(neck - .02) if v[i, 1] > crotch + .02 and (v[i, 1] < neck - .1 or v[i, 2] < J[BI['neck_01']][2] + .02 or abs(v[i, 0]) > .09)} | hj | b1),
        'Hi-Vis Vest': (dress(shirt, 'plaid', legs(J0, flannel), jn, boots, 'boots', ('cloth2', hv, 'hivis')), hf | hj | b1),
        'Trail Shorts': ([('cloth0', fl, 'fleece'), ('cloth1', legs(short, fl), 'hike'), ('cloth2', so, 'sock'), ('shoes', boots, 'boots')], hk | {i for i in hh if v[i, 1] > knee + .07} | b1 | {i for i in range(len(v)) if v[i, 1] < .22}),
    }
    # the numbers other code gives to outfits keep their meaning: 8 for him and 4 for her is a sweater (the gold hoodie is made from it, see chars.ts)
    more = ['Work Jacket', 'Hi-Vis Vest', 'Trail Shorts']  # new ones go last
    no = ['Flannel Shirt', 'Harbor Hoodie', 'Rain Shell', 'Puffer Vest', 'Deckhand Bibs', 'Tee & Jeans', 'Shop Coveralls', 'Nordic Cardigan', 'Cable Sweater'] if g == 'm' else ['Flannel Shirt', 'Harbor Hoodie', 'Rain Shell', 'Puffer Vest', 'Cable Sweater', 'Deckhand Bibs', 'Tee & Jeans', 'Nordic Cardigan', 'Shop Coveralls']; return [(n, *L[n]) for n in no + more]


def panel(solid, J, half, y0, y1, out, uv, n=17, m=21, soft=1.6, cx=0.):
    """A flat piece of cloth laid over the front of a dressed body: half is its half width at a height from 0 (bottom) to 1, cx how far it sits to the side."""
    t = np.linspace(0, 1, m); x = np.stack([np.linspace(cx - half(a), cx + half(a), n) for a in t]); y = np.repeat(np.linspace(y0, y1, m)[:, None], n, 1); o = np.stack([x, y, np.full_like(x, 1.)], 2).reshape(-1, 3); ray = trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(solid['V'], solid['F'][:, :, 0], process=False)); loc, ri, _ = ray.intersects_location(o, np.tile([0, 0, -1.], (len(o), 1)), multiple_hits=False); z = np.full(len(o), np.nan); z[ri] = loc[:, 2]; z = z.reshape(m, n)
    for row in z: k = np.isnan(row); row[k] = np.interp(np.flatnonzero(k), np.flatnonzero(~k), row[~k]) if (~k).any() else 0
    b = cv2.GaussianBlur(z, (0, 0), soft, borderType=cv2.BORDER_REPLICATE); z = b + max(0, np.percentile(z - b, 97)) + out; pt = np.stack([x, y, z], 2); T = np.stack(np.meshgrid(np.linspace(uv[0], uv[1], n), np.linspace(uv[2], uv[3], m)), 2)
    pt = np.pad(pt, ((1, 1), (1, 1), (0, 0)), 'edge'); pt[[0, -1]] -= [0, 0, .016]; pt[:, [0, -1]] -= [0, 0, .016]; T = np.pad(T, ((1, 1), (1, 1), (0, 0)), 'edge'); m += 2; n += 2; F = np.array([[[a, a + 1, a + n + 1], [a, a + n + 1, a + n]] for a in (i * n + j for i in range(m - 1) for j in range(n - 1))]).reshape(-1, 3); V = pt.reshape(-1, 3); front = BV_[0][:, 2] > J[BI['spine_03']][2]; W = BW[front][cKDTree(BV_[0][front]).query(V - [0, 0, .03])[1]]
    return dict(V=V, T=T.reshape(-1, 2), F=np.stack([F, F], 2), W=W)


BV_ = [None]
def put(name, M, J): glb(f'{D}/out_pw_{name}.glb', M, J)
def m_(g, role): return mesh(g['V'], g['T'], g['F'], g['W'], role)


def lab(im): return cv2.cvtColor(np.clip(im, 0, 1).astype(np.float32), cv2.COLOR_BGR2Lab)
def rgb(h): return np.array([[[int(h[i:i + 2], 16) / 255 for i in (5, 3, 1)]]])
def cover(sel, s):
    """The area of the skin sheet that these triangles of the body use."""
    m = np.zeros((s, s), np.uint8); cv2.fillPoly(m, list((BT[BF[sel][:, :, 1]] * [s, -s] + [0, s]).round().astype(np.int32)), 255); return m > 0


def skin(n, tone, s=1024):
    """A skin sheet in one of the six tones. What clothes always cover is painted over as plain skin: nobody needs to see it and it saves a third of the file."""
    old = n[:4] == 'old_'
    if old: im = cv2.imread(oldskin(n))
    else: d = item(n); im = cv2.imread(os.path.join(d, next(f for f in sorted(os.listdir(d)) if re.search(r'\.(png|jpe?g)$', f, re.I) and not re.search('normal|spec|bump', f, re.I))))
    q = lab(cv2.resize(im, (s, s), interpolation=cv2.INTER_AREA) / 255.); P3 = BV[BF[:, :, 0]].mean(1); all_ = cover(np.ones(len(BF), bool), s); head = cover(BW[BF[:, :, 0]][:, :, H].min(1) > .5, s)
    face = cover((P3[:, 1] > 6.6) & (P3[:, 1] < 7.9) & (P3[:, 2] > 1.1) & (np.abs(P3[:, 0]) < .62), s); med = np.median(q[face], 0); body = cover((P3[:, 1] < 5) & (P3[:, 1] > 1) & (np.abs(P3[:, 0]) < 3), s) & ~head; mb = np.median(q[body], 0)
    t = lab(rgb(TONE[tone]))[0, 0]; keep = np.array([.85, .8, .8]) if tone not in ('dark', 'brown') else np.array([.8, .55, .55]); o = q.copy()
    for m, c in ((head, med), (~head, mb)): o[m] = t + (q[m] - c) * keep
    lo, hi = (t[0] * .45, min(97, t[0] * 1.3)); o[..., 0] = np.where(head, np.clip(o[..., 0], lo * .5, hi), np.clip(o[..., 0], t[0] * .72, hi)); o[~all_] = t
    plain = cover((P3[:, 1] < 5.1) & (P3[:, 1] > -7) & (np.abs(P3[:, 0]) < 2.6), s) & ~head; o[cover((_t[:, 0] > .765) & (_t[:, 1] < .14), s)] *= [.22, .6, .6]; w = cv2.GaussianBlur(plain.astype(np.float32), (0, 0), 7)[..., None]; o = o * (1 - w) + t * w
    return cv2.cvtColor(o.astype(np.float32), cv2.COLOR_Lab2BGR)


def oldskin(n):
    """The older skins come with MakeHuman itself."""
    f = os.path.join(C, n + '.png')
    if not os.path.exists(f):
        z = zf(S1); i = next(i for i in z.namelist() if f'/{n}/' in i and 'diffuse' in i); open(f, 'wb').write(z.read(i))
    return f


def skins():
    out = {}
    for g, L in SKINS.items():
        out[g] = []
        for n, t in zip(L, TONE): nm = f's_pw_{g}_{t}'; save(nm, skin(n, t), q=84); out[g].append(nm)
    return out


def eyes():
    """The iris in four colours, and whites without the grey."""
    im = cv2.imread(O + '/s_eye.webp') / 255.; q = lab(im); s = len(im); sat = np.hypot(q[..., 1], q[..., 2]); iris = cv2.morphologyEx(((sat > 14) & (q[..., 0] < 55) | (q[..., 0] < 30)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5))); iris = cv2.GaussianBlur(cv2.morphologyEx(iris, cv2.MORPH_CLOSE, np.ones((9, 9))).astype(np.float32), (0, 0), .8)[..., None]; pupil = q[..., 0] < 9
    med = np.median(q[(iris[..., 0] > .9) & ~pupil], 0); y, x = np.mgrid[0:s, 0:s] / s
    for n, c in EYES.items():
        t = lab(rgb(c))[0, 0]; o = q.copy(); o[..., 0] = np.where(pupil, 3, np.clip(t[0] + (q[..., 0] - med[0]) * 1.5, 4, 90)); o[..., 1:] = np.where(pupil[..., None], 0, t[1:] + (q[..., 1:] - med[1:]) * .3); w = q.copy(); w[..., 0] = np.clip(w[..., 0] * 1.06, 0, 93); w[..., 1:] *= .7; o = w * (1 - iris) + o * iris; save('s_pw_eye_' + n, cv2.cvtColor(o.astype(np.float32), cv2.COLOR_Lab2BGR), q=86)
    return ['s_pw_eye_' + n for n in EYES]


def brows(sn):
    """Brows (upper half, light, so that they take the hair's colour) and lashes (lower half, dark) on one sheet."""
    a, b = [cv2.resize(cv2.imdecode(np.fromfile(asset(S1, n)['tex'], np.uint8), -1)[:, :, 3], (512, 256), interpolation=cv2.INTER_AREA) for n in ('eyebrow' + BROW[sn], lash(sn))]; al = np.vstack([a, b]).astype(float); al = np.maximum(al, cv2.GaussianBlur(al, (0, 0), 1.1) * 1.15); g = np.full((512, 512), .92); g[256:] = .16; al[256:] *= .8 if sn[0] == 'f' else .62; return save('c_pw_brow_' + sn, g, al, 84)


def shade(parts, floor=.42, far=.22, n=72):
    """How open to the sky each point of a dressed body is, stored as a vertex colour: folds, collars, armpits and eye sockets keep their shadow at no cost while playing."""
    V, F, b = [], [], 0
    for m in parts: V.append(m['p']); F.append(m['i'].reshape(-1, 3) + b); b += len(m['p'])
    ray = trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(np.concatenate(V), np.concatenate(F), process=False)); r = np.random.default_rng(3); u, a = np.sqrt(r.random(n)), r.random(n) * 2 * np.pi; hemi = np.stack([u * np.cos(a), u * np.sin(a), np.sqrt(1 - u * u)], 1)
    for m in parts:
        N = m['n'] / np.maximum(np.linalg.norm(m['n'], axis=1, keepdims=True), 1e-9); up = np.where(np.abs(N[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); X = np.cross(up, N); X /= np.maximum(np.linalg.norm(X, axis=1, keepdims=True), 1e-9); Y = np.cross(N, X); d = hemi[None, :, :1] * X[:, None] + hemi[None, :, 1:2] * Y[:, None] + hemi[None, :, 2:] * N[:, None]; o = np.repeat(m['p'] + N * .008, n, 0); d = d.reshape(-1, 3)
        loc, ri, _ = ray.intersects_location(o, d, multiple_hits=False); h = np.zeros(len(o)); h[ri] = np.clip(1 - np.linalg.norm(loc - o[ri], axis=1) / far, 0, 1) ** .7; k = 1 - h.reshape(-1, n).mean(1); k = floor + (1 - floor) * np.clip(k, 0, 1); m['c'] = np.stack([k, k, k, np.ones(len(k))], 1).astype('<f4')
    return parts


if __name__ == '__main__':
    want = [a for a in sys.argv[1:] if a in BODY] or list(BODY)
    for n in ITEM: item(n)
    SHEET = sheets(); KN, TW = fabric('pw_knit', True), fabric('pw_twill', False); HT = {h: crew_sheet() if h == 'crew' else strands(HAIR[h], 'c_pw_h_' + h) for h in HAIR}; BT_ = beard_sheet(); BW_ = {sn: brows(sn) for sn in BODY}; EY = eyes(); GL = save('pw_frames', np.full((8, 8), .9), q=80)
    dye = {}; man = {'shapes': {}, 'hair': {}, 'own': {}, 'skins': skins(), 'eyes': EY, 'extra': {}}; man['skins'].update({s: man['skins'][s[0]] for s in BODY if s[1] != '2'})
    for sn in BODY:
        g = sn[0]; o = g + 'f'[:g == 'm'] + 'm'[:g == 'f']; man['shapes'][sn], man['hair'][sn], ex = [], [], {}; styles = ORDER[g] + ORDER[o[1]]; man['own'][sn] = len(ORDER[g]); build = sn in want
        if build: v0 = shape({**EASE, **BODY[sn]}); J1 = joints(v0); foot = v0[np.unique(BF[:, :, 0])][:, 1].min(); k = .95 / (J1[BI['pelvis'], 1] - foot); cv_ = lambda p: (p - [0, foot, 0]) * k; v = cv_(v0); J = cv_(J1); J[0] = 0
        for kind, t in (('beanie', KN), ('cap', TW), ('bucket', TW)):
            if build: V, T, F = dome(v, J, kind); put(f'{sn}_{kind}', [mesh(V, T, F, head_only(len(V)), 'hat')], J)
            ex[kind] = {'glb': f'pw_{sn}_{kind}', 'r': 'hat', **t}
        if build and g == 'm':
            for b in ('beard', 'moustache'): put(f'{sn}_{b}', [m_(whiskers(v, b == 'beard'), 'beard')], J)
        for b in ('beard', 'moustache')[:2 if g == 'm' else 0]: ex[b] = {'glb': f'pw_{sn}_{b}', 'r': 'beard', **BT_}
        for n, it in (('glasses', 'spamrakuen_tbm_glasses_frames_01'), ('shades', 'toigo_round_glasses_leopard')):
            if build: a = got(it); q, w = fit(a, v0); put(f'{sn}_{n}', [mesh(cv_(q), a['obj'][1], a['obj'][2], head_only(len(q)), 'glasses')], J)
            ex[n] = {'glb': f'pw_{sn}_{n}', 'r': 'glasses', **GL}
        for h in styles:
            if build:
                if h == 'crew': hg = crew(v, J)
                else: a = got(HAIR[h]); q, w = fit(a, v0); hg = dict(V=cv_(q), T=a['obj'][1], F=a['obj'][2], W=head_only(len(q)))
                put(f'{sn}_h_{h}', [m_(hg, 'hair')], J); put(f'{sn}_u_{h}', [m_(below(hg, v, J), 'hair')], J)
            man['hair'][sn].append({'glb': f'pw_{sn}_h_{h}', 'name': h, **HT[h]}); ex['u_' + h] = {'glb': f'pw_{sn}_u_{h}', 'r': 'hair', **HT[h]}
        ex['under'] = ex['u_' + ('swept' if g == 'm' else 'shoulder')]; man['extra'][sn] = ex
        if build:
            face, bl = [], []
            for p, up in ((asset(S1, 'eyebrow' + BROW[sn]), .5), (asset(S1, lash(sn)), 0)): q, w = fit(p, v0); bl.append(dict(V=cv_(q) + ([0, 0, .0006] if up else 0), T=p['obj'][1] * [1, .5] + [0, up], F=p['obj'][2], W=w))
            p = asset(S1, 'low-poly'); q, w = fit(p, v0); face = [mesh(cv_(q), p['obj'][1], p['obj'][2], w, 'eyes'), m_(join(*bl), 'brow')]
            W_ = wardrobe(v0, cv_, v, J, g, sn); json.dump([[n, [[r, s] for r, _, s in ps]] for n, ps, _ in W_], open(f'{D}/outfits_{g}.json', 'w'))
            for i, (nm, ps, hide) in enumerate(W_):
                top = [q for r, q, _ in ps if r != 'shoes']; rim = cKDTree(np.concatenate([edges(q) for q in top])); hid = np.zeros(len(v), bool); hid[[x for x in hide if x < len(v)]] = True; far = rim.query(v)[0]; near = far < .028; back = hid & near & (v[:, 1] > .5); back &= ~((nm == 'Tee & Jeans') & (arm(BW) < .97) & (np.abs(v[:, 0]) > .1) & (v[:, 1] < J[BI['neck_01']][1] - .06)); back &= ~((nm == 'Rain Shell') & (np.abs(v[:, 0]) > .08) & (v[:, 1] > J[BI['spine_03']][1])); hid &= ~back; vb = v.copy()
                for q in top: vb = np.where(((far < .075) & (v[:, 1] > .5))[:, None], tuck(vb, q, .005, .03), vb)
                keep = BF[~hid[BF[:, :, 0]].any(1) & ~INSIDE]; ms = [mesh(vb, BT, keep, BW, 'body')] + [m_(q, r) for r, q, _ in ps]; shade(ms); put(f'{sn}_{i}', ms[:1] + face + ms[1:], J); print(sn, nm, [(r, len(q['F'])) for r, q, _ in ps], len(keep), flush=True)
        for i, (nm, ps) in enumerate(json.load(open(f'{D}/outfits_{g}.json'))): man['shapes'][sn].append({'name': nm, 'glb': f'pw_{sn}_{i}', 'parts': [{'r': 'eyes'}, {'r': 'brow', **BW_[sn]}] + [{'r': r, 'f': SHEET[s]['f']} for r, s in ps]})
    man['bumps'] = {**{'c_pw_' + n: 'n_pw_' + n for n in ('tee', 'plaid', 'shell', 'hike', 'bibs', 'coverall', 'duck', 'fleece', 'jeans', 'jeans2', 'hoodie', 'cable', 'knit', 'nordic', 'boots')}, 'c_pw_plaidred': 'n_pw_plaid'}
    json.dump(man, open(O + '/pa_people.json', 'w'), separators=(',', ':'))
