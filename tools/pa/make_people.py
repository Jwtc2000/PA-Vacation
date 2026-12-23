"""Builds the people that only Port Angeles has: two older bodies with their clothes, hair and skins; a hoodie, a flannel shirt and a cable sweater over jeans, and beards, beanies, caps
and the hair that shows under them, for every body. Uses the functions of tools/chargen.py on the same MakeHuman CC0 data; the hoodie, shirt and sweaters are CC BY 4.0 (NOTICE.md). The beanie and the cap are drawn here, over the scalp of the CC0 body.
usage: CH=<cache dir> python3 tools/pa/make_people.py, then
  CH=<cache dir>/pa node tools/opt_chars.mjs && mkdir -p <tmp> && cp public/assets/chars/pa_*.glb <tmp> && node tools/tuck_chars.mjs <tmp>
Leave pa_*_{hoodie,flannel,cable}.glb out of the last step: it takes their inner layers for skin and tears holes at the elbows.
The cache dir may hold unpacked items (CH/<item name>/) or they are read out of the asset packs. Writes public/assets/chars/pa_*.webp and pa_people.json."""
import os, json, numpy as np, cv2
SRC = open(os.path.join(os.path.dirname(__file__), '..', 'chargen.py'), encoding='utf8').read()
__file__ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'chargen.py')
exec(compile(SRC.split("OUT = {'m'")[0], 'chargen.py', 'exec'))
D = os.path.join(C, 'pa'); os.makedirs(D, exist_ok=True); H = BI['Head']; BP = 'bodyparts05'
OLD = {
    'm2': {md + 'caucasian-male-old': .75, md + 'asian-male-old': .25, md + 'universal-male-old-averagemuscle-averageweight': .45, md + 'universal-male-old-averagemuscle-maxweight': .55},
    'f2': {md + 'caucasian-female-old': .75, md + 'asian-female-old': .25, md + 'universal-female-old-averagemuscle-averageweight': .55, md + 'universal-female-old-averagemuscle-maxweight': .45},
}
OUTFITS = {'m2': [('Plaid & Denim', 'male_casualsuit01', 'shoes04'), ('Layered', 'male_casualsuit03', 'shoes02'), ('Weekender', 'male_casualsuit05', 'shoes06'), ('Work Clothes', 'male_worksuit01', 'shoes06')], 'f2': [('Easy Layers', 'female_casualsuit01', 'shoes01')]}
SH2 = 'shirts02'; TOPS = {'hoodie': ('Harbor Hoodie', 'elvs_hooded_sweat_jacket1', 'shoes01'), 'flannel': ('Flannel Shirt', 'elvs_male_shirt_untucked_bd1', 'shoes06'), 'cable': ('Cable Sweater', 'mindfront_knitted_sweater_02', 'shoes04')}
JEANS = {'m': ('male_casualsuit01', (.34, 0, .72, 1)), 'f': ('female_casualsuit01', (0, .425, .715, 1))}  # the trousers of an outfit the game already has, by their place on its sheet
HAIRS = {'m': ['short01', 'short02', 'short04'], 'f': ['bob02', 'ponytail01', 'long01']}
UNDER = {'m': 'short04', 'f': 'long01'}
SKINS = {'m2': ['old_caucasian_male', 'old_caucasian_male', 'old_asian_male', 'old_african_male'], 'f2': ['old_caucasian_female', 'old_caucasian_female', 'old_asian_female', 'old_african_female']}
RIM, TILT = .072, .3  # how far above the head joint the hats' edge sits at the ears, and how much higher it is at the forehead than at the nape


def scalp(v, J):
    """How far the skull reaches from its middle in each direction: a function of turn (0 = front) and of height angle."""
    q = v[np.unique(BF[:, :, 0])]; q = q[(BW[np.unique(BF[:, :, 0])][:, H] > .9)]; c = J[H] + [0, .075, .012]; d = q - c; r = np.linalg.norm(d, axis=1); u = d / r[:, None]; ok = u[:, 1] > -.25; u, r = u[ok], r[ok]
    ear = (np.abs(u[:, 0]) > .8) & (u[:, 1] < .15); u, r = u[~ear], r[~ear]
    def f(dirs):
        w = np.exp((dirs @ u.T - 1) / .012); return (w * r).sum(1) / w.sum(1)
    return c, f


def dome(v, J, kind):
    """A knitted beanie with a folded edge, or a cap with a bill."""
    c, f = scalp(v, J); n, m = 32, 9; V, T, F = [], [], []; thick = .017 if kind == 'beanie' else .015
    a = np.linspace(0, 2 * np.pi, n + 1); edge = np.arcsin(np.clip((RIM - .075 + .02 + TILT * .06 * np.cos(a)) / .1, -1, 1))
    if kind == 'beanie': edge = edge - .12
    def ring(t, out):
        e = edge + (np.pi / 2 - edge) * t; d = np.stack([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)], 1); s = f(d) + thick + out
        if kind == 'beanie': s = s + .012 * np.clip((t - .55) / .45, 0, 1) ** 2
        return c + d * s[:, None]
    def strip(rows, v0, v1, u=1.):
        b = len(V)
        for i, R in enumerate(rows): V.extend(R); T.extend([[x * u, v0 + (v1 - v0) * i / (len(rows) - 1)] for x in np.linspace(0, 1, len(R))])
        w = len(rows[0])
        for i in range(len(rows) - 1):
            for j in range(w - 1): p = b + i * w + j; F.extend([[p, p + 1, p + w + 1], [p, p + w + 1, p + w]])
    strip([ring(-.02, -.012)] + [ring(t, 0) for t in np.linspace(0, 1, m)], .98, .3)
    if kind == 'beanie': strip([ring(-.03, -.004), ring(-.035, .006), ring(.0, .0085), ring(.2, .0085), ring(.225, .004)], .98, .72)
    else:
        k = 13; x = np.linspace(-1.02, 1.02, k); e = np.interp(x % (2 * np.pi), a, edge) + .02; d = np.stack([np.sin(x) * np.cos(e), np.sin(e), np.cos(x) * np.cos(e)], 1); r0 = c + d * (f(d) + thick)[:, None]; rows = []
        for t in (0, .5, 1): o = .1 * t * np.cos(x / 1.02 * np.pi / 2) ** .55; rows.append(r0 + np.stack([np.sin(x) * o * .35, -.018 * t * t - .02 * t * (np.abs(x) / 1.02) ** 2, o], 1))
        strip(rows, .22, .02); strip([r + [0, -.003, 0] for r in rows[::-1]], .02, .22)
        b = len(V); V.extend(c + (np.array([[0, 1, 0]]) * (f(np.array([[0, 1., 0]])) + thick + .003)[:, None]) + np.array([[np.sin(t) * .008, 0, np.cos(t) * .008] for t in np.linspace(0, 2 * np.pi, 9)[:-1]])); T.extend([[.5, .3]] * 8); F.extend([[b, b + i, b + i + 1] for i in range(1, 7)])
    V, T, F = np.array(V), np.array(T), np.array(F); return V, T, np.stack([F, F], 2)


def head_only(n): w = np.zeros((n, len(BN))); w[:, H] = 1; return w


def below(a, q, v, J):
    """The hair that still shows under a hat: triangles whose corners are all below the hat's edge, pulled in to the head where they pass under it."""
    c, f = scalp(v, J); d = q - c; r = np.linalg.norm(d, axis=1); u = d / np.maximum(r, 1e-9)[:, None]; az = np.arctan2(u[:, 0], u[:, 2]); e = np.arcsin(np.clip(u[:, 1], -1, 1)); edge = np.arcsin(np.clip((RIM - .055 + TILT * .06 * np.cos(az)) / .1, -1, 1))
    F = a['obj'][2]; keep = (e[F[:, :, 0]] < edge[F[:, :, 0]] + .12).all(1); near = np.clip((e - edge + .5) / .5, 0, 1); lim = f(u) + .013; r2 = np.where(r > lim, r + (lim - r) * near, r); return c + u * r2[:, None], F[keep]


def beard(a, q, J):
    """The full beard was made for a viking: half of the length below the chin is taken off. It is also let out a little, since it lies partly under these faces."""
    y = J[H][1] - .005; o = q.copy(); m = o[:, 1] < y; o[m, 1] = y + (o[m, 1] - y) * .45; return let_out(o, J, .016)


def let_out(q, J, by): d = (q - J[H]) * [1, 0, 1]; return q + d / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6) * by


def whiskers(a, name):
    """The beard's own sheet as light strands that take the hair's colour."""
    im = cv2.imdecode(np.fromfile(a['tex'], np.uint8), cv2.IMREAD_UNCHANGED); im = cv2.resize(im, (512, 512), interpolation=cv2.INTER_AREA); g = cv2.cvtColor(im[:, :, :3], cv2.COLOR_BGR2GRAY).astype(float); al = im[:, :, 3]; g = np.clip(g / max(np.median(g[al > 128]), 1) * 175, 60, 255).astype(np.uint8); cv2.imwrite(f'{O}/pa_{name}.webp', np.dstack([g, g, g, np.clip(al.astype(float) * 1.6, 0, 255).astype(np.uint8)]), [cv2.IMWRITE_WEBP_QUALITY, 80]); return {'f': 'pa_' + name, 'a': 1}


def trousers(a, box):
    """Only the triangles of an outfit that lie in its trouser area."""
    V, VT, F = a['obj']; uv = VT[F[:, :, 1]].mean(1); v = 1 - uv[:, 1]; return F[(uv[:, 0] > box[0]) & (uv[:, 0] < box[2]) & (v > box[1]) & (v < box[3])]


def cloth(it, name):
    """The garment's own sheet as light neutral cloth, so that the game can dye it; the shirt also gets a checked weave."""
    im = cv2.imdecode(np.fromfile(asset(SH2, it)['tex'], np.uint8), cv2.IMREAD_UNCHANGED); im = im if im.dtype == np.uint8 else (im / 257).astype(np.uint8); g = cv2.resize(cv2.cvtColor(im[:, :, :3], cv2.COLOR_BGR2GRAY), (512, 512), interpolation=cv2.INTER_AREA).astype(float) / 255; ink = g[g < .93]; med = np.median(ink if ink.size > 999 else g); g = np.clip(.8 + (g - med) / max(med, .2) * .4, .3, 1)
    if name == 'flannel': y, x = np.mgrid[0:512, 0:512]; a, b = (x // 13) % 2, (y // 13) % 2; g = g * (1.08 - .42 * a - .42 * b)
    cv2.imwrite(f'{O}/c_pa_{name}.webp', np.repeat((np.clip(g, .06, 1) * 255).astype(np.uint8)[..., None], 3, 2), [cv2.IMWRITE_WEBP_QUALITY, 82]); return {'f': 'c_pa_' + name}


def put(name, M, J): glb(f'{D}/out_pa_{name}.glb', M, J)


def fabric(name, knit):
    """A light cloth, dyed in the game: ribs for the beanie, a fine twill with a stitched edge for the cap."""
    y, x = np.mgrid[0:256, 0:256]; g = .8 + .12 * np.sin(x * 2 * np.pi * 40 / 256) + .05 * np.sin(y * 2 * np.pi * 32 / 256 + np.sin(x * 2 * np.pi * 40 / 256)) if knit else .86 + .03 * np.sin((x + y) * np.pi / 2) - .16 * (np.abs(x % 42.67 - 21) < .9) - .12 * (np.abs(y - 64) < 1.2)
    cv2.imwrite(f'{O}/{name}.webp', np.repeat((np.clip(g, 0, 1) * 255).astype(np.uint8)[..., None], 3, 2), [cv2.IMWRITE_WEBP_QUALITY, 80]); return {'f': name, 'a': 0}


man = {'shapes': {}, 'hair': {}, 'skins': {}, 'extra': {}}; KN, TW = fabric('pa_knit', True), fabric('pa_twill', False); ALL = {**SHAPES, **OLD}; SHEET = {t: cloth(TOPS[t][1], t) for t in TOPS}
for sn, mix in ALL.items():
    v0 = shape(mix); g = sn[0]; J = joints(v0); foot = v0[np.unique(BF[:, :, 0])][:, 1].min(); k = .95 / (J[BI['pelvis'], 1] - foot); cv_ = lambda p: (p - [0, foot, 0]) * k; v = cv_(v0); J2 = cv_(J); J2[0] = 0; ex = {}
    for kind, t in (('beanie', KN), ('cap', TW)): V, T, F = dome(v, J2, kind); put(f'{sn}_{kind}', [mesh(V, T, F, head_only(len(V)), 'hat')], J2); ex[kind] = {'glb': f'pa_{sn}_{kind}', 'r': 'hat', **t}
    a = asset(S1, UNDER[g]); q, w = fit(a, v0); q, F = below(a, cv_(q), v, J2); put(f'{sn}_under', [mesh(q, a['obj'][1], F, head_only(len(q)), 'hair')], J2); ex['under'] = {'glb': f'pa_{sn}_under', 'r': 'hair', 'f': 'c_' + UNDER[g], 'a': 1}
    if g == 'm':
        for n, it in (('beard', 'rehmanpolanski_beard_viking'), ('moustache', 'rehmanpolanski_moustache_viking')):
            a = asset(BP, it); q, w = fit(a, v0); q = cv_(q); q = beard(a, q, J2) if n == 'beard' else let_out(q, J2, .003); put(f'{sn}_{n}', [mesh(q, a['obj'][1], a['obj'][2], head_only(len(q)), 'beard')], J2); ex[n] = {'glb': f'pa_{sn}_{n}', 'r': 'beard', **whiskers(a, n)}
    man['extra'][sn] = ex
    eyes = asset(S1, 'low-poly'); brow = asset(S1, 'eyebrow001' if g == 'm' else 'eyebrow010'); lst = []; jn, box = JEANS[g]; jeans = asset(S1, jn); jf = trousers(jeans, box)
    for i, (nm, cl, shoe) in enumerate(OUTFITS.get(sn, []) + list(TOPS.values())):
        new = next((t for t in TOPS if TOPS[t][1] == cl), None); ps = [asset(SH2 if new else S1, cl)] + ([jeans] if new else []) + [asset(S1, shoe)]; dele = set().union(*[p['dele'] for p in ps]); keep = np.array([f for f in BF if not any(int(x) in dele for x in f[:, 0])]); M = [mesh(v, BT, keep, BW, 'body')]; pt = []
        for p, role in [(eyes, 'eyes'), (brow, 'brow'), (ps[0], 'cloth0')] + ([(jeans, 'cloth1')] if new else []) + [(ps[-1], 'shoes')]:
            q, w = fit(p, v0); q = cv_(q); F = jf if role == 'cloth1' else p['obj'][2]
            if role == 'cloth1': hem = q[np.unique(jf[:, :, 0])][:, 1].min()
            if new and role == 'shoes': F = F[(q[F[:, :, 0]][:, :, 1] < hem + .025).any(1)]  # a sock would poke through the trouser leg over it
            M.append(mesh(q, p['obj'][1], F, w, role, .004 if new and role == 'cloth0' else 0)); pt.append({'r': role, **({} if role == 'eyes' else SHEET[new] if new and role == 'cloth0' else {'f': 'c_' + p['n']})})
        id = new or i; put(f'{sn}_{id}', M, J2); lst.append({'name': nm, 'glb': f'pa_{sn}_{id}', 'parts': pt}); print(sn, nm, [(m['name'], len(m['i']) // 3) for m in M])
    man['shapes'][sn] = lst
    if sn not in OLD: continue
    man['hair'][sn] = []
    for h in HAIRS[g]: a = asset(S1, h); q, w = fit(a, v0); put(f'{sn}_h_{h}', [mesh(cv_(q), a['obj'][1], a['obj'][2], head_only(len(q)), 'hair')], J2); man['hair'][sn].append({'glb': f'pa_{sn}_h_{h}', 'name': h, 'f': 'c_' + h, 'a': 1})
    z = None; man['skins'][sn] = []
    for n in SKINS[sn]:
        f = os.path.join(C, n + '.png')
        if not os.path.exists(f): z = z or zf(S1); open(f, 'wb').write(z.read(next(i for i in z.namelist() if f'/{n}/' in i and i.endswith('.png'))))
        man['skins'][sn].append(tex(f, 'pa_' + n, 1024)['f'])
# what the shipped manifest says about a shared texture (see-through or not) counts here too
had = json.load(open(O + '/chars.json')); al = {p['f']: p.get('a', 0) for s in had['shapes'].values() for o in s for p in o['parts'] if 'f' in p}; al.update({h['f']: h['a'] for l in had['hair'].values() for h in l})
for p in [p for s in man['shapes'].values() for o in s for p in o['parts']] + [h for l in man['hair'].values() for h in l] + [e for s in man['extra'].values() for e in s.values()]:
    if p.get('f') in al: p['a'] = al[p['f']]
json.dump(man, open(O + '/pa_people.json', 'w'), separators=(',', ':')); print('extras', {s: list(e) for s, e in man['extra'].items()})
