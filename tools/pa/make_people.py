"""Builds everyone in Port Angeles: six bodies with their own faces, skins and hair, and clothes for a wet coast: rain shells, puffer vests over flannel, deckhand bibs, cable sweaters, rubber boots, beanies, caps and bucket hats.
They take the place of the original game's people here (src/regions/pa/people.ts); the campus keeps its own. Uses the functions of tools/chargen.py on MakeHuman's CC0 body, and garments from the MakeHuman community that are CC0 or CC BY (docs/assets.json, NOTICE.md).
The vest, the bibs' cut and straps, the shell's hood and colours, the crew cut and all hats are made here.
usage: CH=<cache dir> python3 tools/pa/make_people.py [shapes, e.g. m0 f1], then CH=<cache dir>/pa node tools/pa/pack_people.mjs
The packs are large (1.3 GB in all): the first run downloads them into the cache dir. Read a garment's own header before adding one: some files in the CC0 and CC BY packs say AGPL3, and none of those are used.
Writes public/assets/chars/pw_*, c_pw_*, s_pw_* and pa_people.json."""
import os, sys, re, json, zipfile, requests, numpy as np, cv2
from scipy.spatial import cKDTree
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'chargen.py'), encoding='utf8').read()
__file__ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'chargen.py')
exec(compile(SRC.split("OUT = {'m'")[0], 'chargen.py', 'exec'))
D = os.path.join(C, 'pa'); os.makedirs(D, exist_ok=True); H = BI['Head']; rng = np.random.default_rng(7)
PACK = {'shirts01': 'cc0', 'shirts02': 'ccby', 'suits03': 'cc-by', 'pants02': 'ccby', 'shoes02': 'ccby', 'shoes03': 'ccby', 'hair01': 'cc0', 'hair02': 'ccby', 'hair03': 'ccby', 'glasses01': 'cc0', 'bodyparts06': 'cc-by', 'skins01': 'cc0', 'skins02': 'cc0'}
ITEM = {'elvs_hooded_sweat_jacket1': 'shirts02', 'elvs_male_shirt_untucked_bd1': 'shirts02', 'mindfront_knitted_sweater_01': 'shirts02', 'mindfront_knitted_sweater_02': 'shirts02', 'mindfront_lusekofta': 'shirts02', 'elvs_crude_t-shirt_male': 'shirts01', 'joepal_crude_t-shirt_female': 'shirts01',
        'elvs_emt_uniform_jacket_male': 'suits03', 'elvs_emt_uniform_jacket_female': 'suits03', 'elvs_emt_uniform_pants_male': 'suits03', 'elvs_emt_uniform_pants_female': 'suits03', 'elvs_male_coveralls_1': 'suits03', 'punkduck_male_classic_jeans': 'pants02', 'elvs_jeans_straight_leg': 'pants02',
        'punkduck_winter_boots': 'shoes03', 'punkduck_medieval_boots': 'shoes03', 'punkduck_running_shoes_01': 'shoes02', 'spamrakuen_tbm_glasses_frames_01': 'glasses01', 'toigo_round_glasses_leopard': 'glasses01', 'elvs_scruffy_beard1': 'bodyparts06',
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
BODY = {
    'm0': {md + 'caucasian-male-young': .7, md + 'asian-male-young': .3, YM + 'averagemuscle-averageweight': .62, YM + 'averagemuscle-minweight': .38, 'head/head-rectangular': .55, 'nose/nose-hump-incr': .35, 'nose/nose-width3-decr': .4, 'chin/chin-prominent-incr': .3, 'chin/chin-width-incr': .25, 'mouth/mouth-scale-horiz-incr': .3, 'eyebrows/eyebrows-trans-down': .4, **both('cheek/l-cheek-bones-incr', .5), **both('cheek/l-cheek-volume-decr', .4), 'head/head-age-incr': .12},
    'm1': {md + 'african-male-young': .45, md + 'caucasian-male-young': .3, md + 'asian-male-young': .25, YM + 'maxmuscle-averageweight': .4, YM + 'averagemuscle-maxweight': .35, YM + 'averagemuscle-averageweight': .25, 'head/head-square': .6, 'nose/nose-width2-incr': .35, 'nose/nose-point-width-incr': .3, 'chin/chin-width-incr': .5, 'chin/chin-bones-incr': .4, 'neck/neck-scale-horiz-incr': .4, 'forehead/forehead-scale-vert-incr': .2, 'mouth/mouth-lowerlip-volume-incr': .3, **both('cheek/l-cheek-volume-incr', .35), **both('eyes/l-eye-scale-decr', .25), 'head/head-age-incr': .15},
    'm2': {md + 'caucasian-male-old': .6, md + 'asian-male-old': .2, md + 'african-male-old': .2, md + 'universal-male-old-averagemuscle-averageweight': .5, md + 'universal-male-old-averagemuscle-maxweight': .5, 'head/head-oval': .4, 'nose/nose-volume-incr': .45, 'nose/nose-point-down': .35, 'nose/nose-hump-incr': .3, 'chin/chin-jaw-drop-incr': .25, 'mouth/mouth-laugh-lines-in': .5, **both('eyes/l-eye-bag-incr', .4), **both('ears/l-ear-scale-incr', .5), 'eyebrows/eyebrows-angle-down': .3},
    'f0': {md + 'caucasian-female-young': .65, md + 'asian-female-young': .35, YF + 'averagemuscle-averageweight': .7, YF + 'averagemuscle-minweight': .3, 'head/head-oval': .5, 'nose/nose-point-up': .35, 'nose/nose-curve-concave': .3, **both('cheek/l-cheek-bones-incr', .45), 'mouth/mouth-scale-horiz-incr': .3, 'mouth/mouth-angles-up': .25, 'chin/chin-width-decr': .2, **both('eyes/l-eye-corner1-up', .2), 'hip/hip-scale-horiz-incr': .15},
    'f1': {md + 'african-female-young': .45, md + 'caucasian-female-young': .3, md + 'asian-female-young': .25, YF + 'maxmuscle-averageweight': .3, YF + 'averagemuscle-maxweight': .4, YF + 'averagemuscle-averageweight': .3, 'head/head-round': .55, 'nose/nose-width3-incr': .35, 'nose/nose-hump-decr': .3, **both('cheek/l-cheek-volume-incr', .45), 'mouth/mouth-lowerlip-volume-incr': .4, 'mouth/mouth-upperlip-volume-incr': .3, 'chin/chin-height-decr': .25, 'mouth/mouth-dimples-in': .4, 'eyebrows/eyebrows-trans-up': .25},
    'f2': {md + 'caucasian-female-old': .6, md + 'asian-female-old': .2, md + 'african-female-old': .2, md + 'universal-female-old-averagemuscle-averageweight': .6, md + 'universal-female-old-averagemuscle-maxweight': .4, 'head/head-diamond': .4, 'nose/nose-hump-incr': .25, 'nose/nose-point-down': .2, 'mouth/mouth-laugh-lines-in': .4, 'mouth/mouth-angles-up': .3, **both('cheek/l-cheek-bones-incr', .5), 'chin/chin-prominent-incr': .2},
}
# in the order the original uses for skin tones: light, brown, tan, pale, olive, dark. A name with * is a skin already shipped; a number darkens
SKINS = {'m': [('toigo_light_skin_male_freckles', .9), ('mindfront_skin_male_african_middleage', 1.25), ('toigo_light_skin_male_bronze', .93), ('toigo_light_skin_male_ginger', .95), ('onlytheghosts_old_eurasian_male', .97), ('mindfront_skin_male_african_middleage', .8)],
         'f': [('toigo_light_skin_female_freckles', .9), ('cutoff3d_indian_female_enhanced', .86), ('toigo_light_skin_female_bronze', .93), ('toigo_light_skin_female_ginger', .95), ('onlytheghosts_young_eurasian_female', .95), ('cutoff3d_indian_female_enhanced', .68)],
         'm2': ['*pa_old_caucasian_male', '*pa_old_african_male', '*pa_old_asian_male', '*pa_old_caucasian_male', ('onlytheghosts_old_eurasian_male', .97), '*pa_old_african_male'], 'f2': ['*pa_old_caucasian_female', '*pa_old_african_female', '*pa_old_asian_female', '*pa_old_caucasian_female', ('onlytheghosts_old_eurasian_female', .97), '*pa_old_african_female']}
HAIR = {'crew': None, 'swept': 'elvs_maxwell_hair', 'sidepart': 'elvs_short_side_do', 'rows': 'elvs_braided_rows', 'waves': 'elvs_ashley_may_hair', 'shoulder': 'elvs_short_daisy_hair', 'long': 'elvs_hazel_hair', 'tidebob': 'toigo_curled_under_bob', 'fringe': 'toigo_blunt_bob_with_bangs', 'plait': 'elvs_lara_hair', 'puffs': 'elvs_micky_afro'}
ORDER = {'m': ['crew', 'swept', 'sidepart', 'rows'], 'f': ['waves', 'tidebob', 'shoulder', 'long', 'fringe', 'plait', 'puffs']}
BROW = {'m': 'eyebrow012', 'f': 'eyebrow011'}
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


def sheets():
    s = 512; m = {}; fine = noise(s, 1, .02) + noise(s, 32, .025)
    g = np.full((s, s), .86) + fine * .5; im = grey(sheet('elvs_emt_uniform_jacket_male'), s)  # one flat cloth: the uniform's colour, badge and bands are gone
    x0, x1 = int(s * .52), s; g[int(s * .1):int(s * .16), x0:x1] = .8; g[int(s * .19):int(s * .585), int(s * .57):] = .36 + fine[int(s * .19):int(s * .585), int(s * .57):]; g[:int(s * .08), int(s * .64):] = .25; del im
    m['shell'] = save('c_pw_shell', g)
    y, x = np.mgrid[0:s, 0:s] / s; q = np.abs(((y * QUILT) % 1) - .5) * 2; g = .9 - .42 * np.clip((q - .84) / .16, 0, 1) ** 1.4 + .05 * np.cos(q * np.pi) + noise(s, 8, .02) * (q > .35) + fine * .4; zip_ = np.abs(x - .5); g[zip_ < .011] = .3; g[zip_ < .0035] = .62; m['vest'] = save('c_pw_vest', g)
    w = sheet('elvs_male_shirt_untucked_bd1'); fold = np.clip(neutral('elvs_male_shirt_untucked_bd1', gain=.25) / .8, .7, 1.2)[..., None]
    m['plaid'] = save('c_pw_plaid', plaid(s, 38, ([.98] * 3, [.34] * 3, [.7] * 3)) * fold); m['plaidred'] = save('c_pw_plaidred', plaid(s, 38, ([.2, .2, .62], [.13, .1, .12], [.62, .74, .8])) * fold); del w
    m['hoodie'] = save('c_pw_hoodie', neutral('elvs_hooded_sweat_jacket1', gain=.4) + fine); m['cable'] = save('c_pw_cable', neutral('mindfront_knitted_sweater_02', gain=.9)); m['knit'] = save('c_pw_knit', neutral('mindfront_knitted_sweater_01', gain=1.1)); m['nordic'] = save('c_pw_nordic', neutral('mindfront_lusekofta', 1024, mid=.42, gain=.42, lo=.1), q=76)
    m['tee'] = save('c_pw_tee', .9 + fine); g = .84 + fine * .8 + noise(s, 3, .012); m['bibs'] = save('c_pw_bibs', g); m['coverall'] = save('c_pw_coverall', .8 + fine * 1.3 + .03 * ((np.mgrid[0:s, 0:s].sum(0) // 2) % 2))
    g = neutral('punkduck_male_classic_jeans', gain=1.1); g[int(s * .39):int(s * .5), :int(s * .135)] = .42; m['jeans'] = save('c_pw_jeans', g + noise(s, 24, .03)); g = np.clip(.8 + (grey(sheet('elvs_jeans_straight_leg'), s) - .14) * .9, .3, 1); g[:int(s * .18), int(s * .34):int(s * .8)] = .35; m['jeans2'] = save('c_pw_jeans2', g + noise(s, 24, .03))
    g = .82 + fine * 1.2; g[int(s * .04):int(s * .12), int(s * .44):] = .76; m['hike'] = save('c_pw_hike', g)
    b = cv2.resize(sheet('punkduck_medieval_boots')[:, :, :3], (s, s), interpolation=cv2.INTER_AREA) / 255.; b[:int(s * .23)] = .16; m['boots'] = save('c_pw_boots', b * [.8, .92, 1.05])
    b = np.ones((s, s, 3)) * [.13, .2, .25] + fine[..., None] * .5; b[int(s * .3):int(s * .5)] = [.16, .24, .29]; b[int(s * .8):] = [.5, .62, .68]; m['rubber'] = save('c_pw_rubber', b)  # brown deck boots with a pale sole
    b = cv2.resize(sheet('punkduck_running_shoes_01')[:, :, :3], (s, s), interpolation=cv2.INTER_AREA); m['run'] = save('c_pw_run', b / 255.)
    return m


def fabric(name, knit):
    """A light cloth for hats: ribs for the beanie, a fine twill with stitched panels for the caps."""
    y, x = np.mgrid[0:256, 0:256]; return save(name, .8 + .12 * np.sin(x * 2 * np.pi * 40 / 256) + .05 * np.sin(y * 2 * np.pi * 32 / 256 + np.sin(x * 2 * np.pi * 40 / 256)) if knit else .86 + .03 * np.sin((x + y) * np.pi / 2) - .16 * (np.abs(x % 42.67 - 21) < .9) - .12 * (np.abs(y - 64) < 1.2), q=80)


def strands(n, name):
    """Hair as light strands that take the colour a player picks: even brightness, own transparency."""
    im = sheet(n); a = cv2.resize(im[:, :, 3], (512, 512), interpolation=cv2.INTER_AREA).astype(float) if im.shape[2] == 4 else np.full((512, 512), 255.); g = grey(im, 512); m = a > 128; med, sd = np.median(g[m]), max(g[m].std(), .02); g = np.clip(.39 + (g - med) * min(.13 / sd, 3), .14, .74); return save(name, g, np.clip(a * 1.25, 0, 255) if a.min() < 250 else np.full((512, 512), 255.), 80)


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


LINE = [(0, .106), (.5, .103), (.78, .088), (.95, .06), (1.1, .012), (1.32, .008), (1.45, .07), (1.85, .068), (2.1, .0), (2.6, -.035), (np.pi, -.045)]  # the hairline: turn from the nose, height above the head joint
def crew(v, J):
    """A crew cut: the scalp itself, let out by the length of the hair, short at the sides and longer on top."""
    F = BF[(BW[BF[:, :, 0]][:, :, H] > .6).all(1)]; g = trim(dict(V=v, T=BT, W=BW, F=F)); p = g['V'] - J[H]; az = np.abs(np.arctan2(p[:, 0], p[:, 2] - .02)); d = p[:, 1] - np.interp(az, *np.array(LINE).T); g['d'] = d; g = {**cut({k: g[k] for k in 'VTWF'}, d)}; g = finer(g)
    p = g['V'] - J[H]; az = np.arctan2(p[:, 0], p[:, 2] - .02); d = p[:, 1] - np.interp(np.abs(az), *np.array(LINE).T); top = np.clip((p[:, 1] - .1) / .07, 0, 1); L = np.minimum(.002 + d * .16, .006 + .013 * top); N = normals(g); N[:, 2] += .3 * top; g['V'] = g['V'] + N * L[:, None]
    c = g['F'][:, :, 0]; x = az[c] / (2 * np.pi); x = x - np.round(x - x[:, :1]); t = np.stack([x + .5, 1 - np.clip(d[c] / .22, 0, 1)], 2).reshape(-1, 2); g['T'] = t; g['F'] = np.stack([c, np.arange(c.size).reshape(-1, 3)], 2); g['W'] = head_only(len(g['V'])); return g


def crew_sheet():
    s = 512; g = np.full((s, s), .39)
    for _ in range(9000): x, y = rng.integers(0, s, 2); L = int(rng.integers(8, 26)); cv2.line(g, (int(x), int(y)), (int(x + rng.integers(-4, 5)), int(y + L)), float(rng.uniform(.2, .62)), 1, cv2.LINE_AA)
    y = np.mgrid[0:s, 0:s][0] / s; a = np.clip((y * .22 - .004 + noise(s, 4, .0035)) / .01, 0, 1); return save('c_pw_h_crew', g, a * 255, 80)


# ---------------- the wardrobe
QUILT = 9
def wardrobe(v0, cv_, v, J, g):
    """Every outfit on one body: name, then parts (role, garment, sheet), and the points of the body that are out of sight."""
    def get(n): a = got(n); q, w = fit(a, v0); return dict(V=cv_(q), T=a['obj'][1], F=a['obj'][2], W=w), set(a['dele'])
    sex = 'male' if g == 'm' else 'female'; sh = v[np.unique(BF[:, :, 0])]; neck, chest, waist, crotch = J[BI['neck_01']][1], J[BI['spine_03']][1], J[BI['spine_01']][1], J[BI['pelvis']][1]
    flannel, hf = get('elvs_male_shirt_untucked_bd1'); knit, hk = get('mindfront_knitted_sweater_01'); hood, _ = get('elvs_hooded_sweat_jacket1'); cable, hc = get('mindfront_knitted_sweater_02'); nordic, hn = get('mindfront_lusekofta'); tee, ht = get('elvs_crude_t-shirt_male' if g == 'm' else 'joepal_crude_t-shirt_female')
    shell, hs = get(f'elvs_emt_uniform_jacket_{sex}'); pk = big(shell, 80, 600); shell = join(cut(pk, .24 - np.abs(pk['V'][:, 0])), big(shell, 5000)); hike, hh = get(f'elvs_emt_uniform_pants_{sex}'); hike = big(hike, 80); hike['T'] = np.clip(hike['T'], .002, .998); jeans, hj = get('punkduck_male_classic_jeans'); straight, _ = get('elvs_jeans_straight_leg'); over, ho = get('elvs_male_coveralls_1'); over = big(over, 9000); slack = over; over = {**over, 'V': over['V'] + normals(over) * (.011 * np.clip((over['V'][:, 1] - neck + .2) / .1, 0, 1))[:, None]}
    boots, hb = get('punkduck_medieval_boots'); rubber, hr = get('punkduck_winter_boots'); run, hu = get('punkduck_running_shoes_01'); jn = 'jeans' if g == 'm' else 'jeans2'; J0 = jeans if g == 'm' else straight; feet = {i for i in hj if v[i, 1] < .2}
    hj = hj - feet
    rubber = cut(rubber, .335 - rubber['V'][:, 1], .006)
    def legs(p, top, gap=.008, up=.05): d = hem(top, p['V']) + up - p['V'][:, 1]; o = cut(p, d) if (d < 0).any() else p; hi = o['V'][:, 1] > hem(top, o['V']) - .02; q = within(o['V'], top, gap); o['V'] = np.where(hi[:, None], q, o['V']); return o
    # the hood of the shell is the sweatshirt's, thrown back
    z = hood['V'][:, 2] - J[BI['neck_01']][2]; hd = cut(push(hood, .012), hood['V'][:, 1] - (neck - .13 + .11 * np.clip((z + .09) / .11, 0, 1)) - .3 * np.clip(np.abs(hood['V'][:, 0]) - .1, 0, 1)); hd = big(hd, 400); hd['T'] = np.full_like(hd['T'], .25); shell2 = join(shell, hd)
    # the vest: a jumper without sleeves, padded in rows
    a = arm(knit['W']); vest = cut(knit, np.minimum(.42 - a, 1), 0); low = hem(flannel, vest['V']); vest = finer(finer(vest)); y0, y1 = vest['V'][:, 1].min(), vest['V'][:, 1].max(); t = (vest['V'][:, 1] - y0) / (y1 - y0); q = np.abs(((1 - t) * QUILT) % 1 - .5) * 2; az = turn(vest['V']); edge = np.clip((.42 - arm(vest['W'])) / .12, 0, 1); puff = .009 + .017 * np.sqrt(np.clip(1 - q ** 2.2, 0, 1)) * np.clip(np.abs(az) / .12, .25, 1) * (.35 + .65 * edge); tk = np.clip((t - .86) / .14, 0, 1); N = normals(vest); vest['V'] = vest['V'] + N * (puff * (1 - .45 * tk))[:, None]
    c = vest['F'][:, :, 0]; x = az[c] / (2 * np.pi); x = x - np.round(x - x[:, :1]); vest['T'] = np.stack([x + .5, t[c]], 2).reshape(-1, 2); vest['F'] = np.stack([c, np.arange(c.size).reshape(-1, 3)], 2); vest = cut(vest, np.full(len(vest['V']), 1.))
    f2 = cut(flannel, np.maximum.reduce([arm(flannel['W']) - .22, hem(vest, flannel['V']) + .035 - flannel['V'][:, 1], flannel['V'][:, 1] - (neck - .02)])); f2['V'] = np.where((arm(f2['W']) < .5)[:, None], tuck(f2['V'], vest, .012, .045), f2['V']); del low
    # the bibs: overalls cut down to a bib, with braces over the shoulders
    o = slack; P3 = o['V']; X, Y, Z = np.abs(P3[:, 0]), P3[:, 1], P3[:, 2]; front = Z > J[BI['spine_03']][2] + .01
    top = chest + .14; bib = np.where(front, np.minimum(top - Y, (waist + .06 - Y) + np.clip(.135 - X, 0, 1) * 9), waist + .1 + .05 * np.clip(1 - X / .12, 0, 1) - Y); xs = np.where(front, .088, .03 + .058 * np.clip((Y - waist - .1) / (neck - waist - .12), 0, 1)); strap = np.where(Y > waist, .019 - np.abs(X - xs), -1); strap = np.where(o['W'][:, [BI['neck_01'], H]].sum(1) > .55, -.02, strap)
    bibs = push(cut(o, np.minimum(np.maximum(bib, strap), .3 - arm(o['W'])), .004), .011); inner = cut(knit, np.maximum(knit['V'][:, 1] - waist - .02, arm(knit['W']) - .2)); inner['V'] = np.where((arm(inner['W']) < .5)[:, None], tuck(inner['V'], bibs, .016, .045), inner['V'])
    trunk = {i for i in hk if waist - .04 < v[i, 1] < neck - .12 and arm(BW[i:i + 1])[0] < .3}; tn2 = lambda y: {i for i in ho if v[i, 1] < y}
    tn = lambda y: {i for i in hk if v[i, 1] < y}; hs = hs | tn(neck - .03); bh = {i for i in ho if v[i, 1] < waist + .02 and v[i, 1] > .12}; b1 = {i for i in hb if v[i, 1] < .16}; b2 = {i for i in hr if v[i, 1] < .3}
    def shod(w, leg):
        q = leg['V'][leg['V'][:, 1] < .3]; lo = q[:, 1].min(); up = lo + .05; o = cut(w, up - w['V'][:, 1]) if (w['V'][:, 1] > up).any() else w; t = tuck(o['V'], {**leg, 'F': leg['F'][(leg['V'][leg['F'][:, :, 0]][:, :, 1] < .3).all(1)]}, .013, .04); o = {**o, 'V': np.where((o['V'][:, 1] > lo - .004)[:, None], t, o['V'])}; return o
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
    }
    # the numbers other code gives to outfits keep their meaning: 8 for him and 4 for her is a sweater (the gold hoodie is made from it, see chars.ts)
    no = ['Flannel Shirt', 'Harbor Hoodie', 'Rain Shell', 'Puffer Vest', 'Deckhand Bibs', 'Tee & Jeans', 'Shop Coveralls', 'Nordic Cardigan', 'Cable Sweater'] if g == 'm' else ['Flannel Shirt', 'Harbor Hoodie', 'Rain Shell', 'Puffer Vest', 'Cable Sweater', 'Deckhand Bibs', 'Tee & Jeans', 'Nordic Cardigan', 'Shop Coveralls']; return [(n, *L[n]) for n in no]


def put(name, M, J): glb(f'{D}/out_pw_{name}.glb', M, J)
def m_(g, role): return mesh(g['V'], g['T'], g['F'], g['W'], role)


def skins():
    out, done = {}, {}
    for g, L in SKINS.items():
        out[g] = []
        for s in L:
            if s[0] == '*': out[g].append(s[1:]); continue
            n, k = s; nm = 's_pw_' + n.split('_', 1)[1] + ('' if (n, k) not in done and n not in [a for a, _ in done] else '_deep')
            if (n, k) not in done: d = item(n); im = cv2.imread(os.path.join(d, next(f for f in sorted(os.listdir(d)) if re.search(r'\.(png|jpe?g)$', f, re.I) and not re.search('normal|spec|bump', f, re.I)))); im = cv2.resize(im, (1024, 1024), interpolation=cv2.INTER_AREA) / 255.; save(nm, np.clip(im, 0, 1) ** (1 if k > 1 else 1 / k ** .5) * k); done[(n, k)] = nm
            out[g].append(done[(n, k)])
    return out


if __name__ == '__main__':
    want = [a for a in sys.argv[1:] if a in BODY] or list(BODY)
    for n in ITEM: item(n)
    SHEET = sheets(); KN, TW = fabric('pw_knit', True), fabric('pw_twill', False); HT = {h: crew_sheet() if h == 'crew' else strands(HAIR[h], 'c_pw_h_' + h) for h in HAIR}; got('elvs_scruffy_beard1'); BT_ = strands('elvs_scruffy_beard1', 'c_pw_beard'); BW_ = {g: tex(asset(S1, n)['tex'], 'c_pw_brow_' + g, 256) for g, n in BROW.items()}; GL = save('pw_frames', np.full((8, 8), .9), q=80)
    dye = {}; man = {'shapes': {}, 'hair': {}, 'own': {}, 'skins': skins(), 'extra': {}}; man['skins'].update({s: man['skins'][s[0]] for s in BODY if s[1] != '2'})
    for sn in BODY:
        g = sn[0]; o = g + 'f'[:g == 'm'] + 'm'[:g == 'f']; man['shapes'][sn], man['hair'][sn], ex = [], [], {}; styles = ORDER[g] + ORDER[o[1]]; man['own'][sn] = len(ORDER[g]); build = sn in want
        if build: v0 = shape(BODY[sn]); J1 = joints(v0); foot = v0[np.unique(BF[:, :, 0])][:, 1].min(); k = .95 / (J1[BI['pelvis'], 1] - foot); cv_ = lambda p: (p - [0, foot, 0]) * k; v = cv_(v0); J = cv_(J1); J[0] = 0
        for kind, t in (('beanie', KN), ('cap', TW), ('bucket', TW)):
            if build: V, T, F = dome(v, J, kind); put(f'{sn}_{kind}', [mesh(V, T, F, head_only(len(V)), 'hat')], J)
            ex[kind] = {'glb': f'pw_{sn}_{kind}', 'r': 'hat', **t}
        if build and g == 'm': a = got('elvs_scruffy_beard1'); q, w = fit(a, v0); q = cv_(q); y = J[H][1] - .012; bg = dict(V=q, T=a['obj'][1], F=a['obj'][2], W=head_only(len(q))); full = {**bg, 'V': q.copy()}; m = q[:, 1] < y; full['V'][m, 1] = y + (q[m, 1] - y) * .42; tash = cut(trim({**bg, 'F': bg['F'][(1 - bg['T'][bg['F'][:, :, 1]][:, :, 1]).mean(1) < .16]}), .04 - np.abs(trim({**bg, 'F': bg['F'][(1 - bg['T'][bg['F'][:, :, 1]][:, :, 1]).mean(1) < .16]})['V'][:, 0])); put(f'{sn}_beard', [m_(full, 'beard')], J); put(f'{sn}_moustache', [m_(tash, 'beard')], J)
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
            eyes, brow = asset(S1, 'low-poly'), asset(S1, BROW[g]); face = []
            for p, role in ((eyes, 'eyes'), (brow, 'brow')): q, w = fit(p, v0); face.append(mesh(cv_(q), p['obj'][1], p['obj'][2], w, role))
            W_ = wardrobe(v0, cv_, v, J, g); json.dump([[n, [[r, s] for r, _, s in ps]] for n, ps, _ in W_], open(f'{D}/outfits_{g}.json', 'w'))
            for i, (nm, ps, hide) in enumerate(W_):
                top = [q for r, q, _ in ps if r != 'shoes']; rim = cKDTree(np.concatenate([edges(q) for q in top])); hid = np.zeros(len(v), bool); hid[[x for x in hide if x < len(v)]] = True; near = rim.query(v)[0] < .028; back = hid & near & (v[:, 1] > .5); back &= ~((nm == 'Rain Shell') & (np.abs(v[:, 0]) > .08) & (v[:, 1] > J[BI['spine_03']][1])); hid &= ~back; vb = v.copy()
                for q in top: vb = np.where((near & (v[:, 1] > .5))[:, None], tuck(vb, q, .005, .03), vb)
                keep = BF[~hid[BF[:, :, 0]].any(1)]; put(f'{sn}_{i}', [mesh(vb, BT, keep, BW, 'body')] + face + [m_(q, r) for r, q, _ in ps], J); print(sn, nm, [(r, len(q['F'])) for r, q, _ in ps], len(keep))
        for i, (nm, ps) in enumerate(json.load(open(f'{D}/outfits_{g}.json'))): man['shapes'][sn].append({'name': nm, 'glb': f'pw_{sn}_{i}', 'parts': [{'r': 'eyes'}, {'r': 'brow', **BW_[g]}] + [{'r': r, 'f': SHEET[s]['f']} for r, s in ps]})
    json.dump(man, open(O + '/pa_people.json', 'w'), separators=(',', ':'))
