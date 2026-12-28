"""What read_openings.py found is checked by eye before it goes into the game: sheets of straightened walls with numbered boxes, and a line of notes for each wall. Steps:
  python tools/pa/review_openings.py sheets west area.json photos.json moves.json [least]     draws data/cache/openings/west/sheets/NNN.jpg, 10 to 25 walls each; can be run again when more walls are found
  python tools/pa/review_openings.py read   west area.json photos.json moves.json             reads data/cache/openings/west/notes/*.txt and writes tools/regions/openings/west.json (for make_openings.py) and
                                                                                               tools/regions/pa-yard-west.json (for make_yard.py)
  python tools/pa/review_openings.py fronts west area.json photos.json moves.json             after `read`: draws fronts/NNN.jpg and fronts/all.txt, the same walls with what the map has as porch (yellow), deck (blue) and door (red dot)
A line of notes: building:edge, then what is wrong or missing, in any order (a building:edge alone: all boxes are right). Metres are read off the ticks of the sheet: along the wall from its left end, up from the ground.
  ?  not to be seen, leave as it was      x  a wall without openings       -N  drop box N      -K  drop all boxes of a kind       N=K  box N is a K       N&M  one opening
  N:2x1  panes across and up       N.red  its colour       s.d  the photo sits d metres too far right (s.1.2, s.-.6; s.6 is .6, s.2 is 2)       h.v  the foot of the wall stands at v in the photo        c.#hex  colour of the wall       f.colour  of its frames
  +K from,to,foot,top[:panes][.colour]   add one: W window, D door, G garage door (.black: open and dark, .lit: a row of windows in it), P glass sliding door, S shutter, C chimney on the wall, R a stretch in another
                                         material or colour (.brick .stone .#hex), B a board; +L along,up a lamp; +K a dish
  *kind[^up] along,foot[.colour][*size]  a thing in the yard (kinds: src/regions/pa/yard.ts), where its foot is seen on the picture; the ray of the camera through that point finds its place. ^up: it stands or hangs that high
  ~words  a remark
Porches: copy fronts/all.txt to data/cache/openings/west/porches.txt, add to each line what the photo shows, and `read` again (it writes them to tools/regions/pa-porches.json for make_porches.py). A line without a word
takes away what the map had made up there. Metres from the wall's left end, * = its end (P *,0: the whole wall).      P from,to,style      D from,to,colour      H along,kind (numbers: see pa-porches.json)      ok  as the map has it
  brick  stucco  up   what the whole house is clad with (up: upright boards)
Never note a face, a name, a number plate, a house number or anything else private. Photos: Mapillary contributors, CC BY-SA 4.0; only measurements are kept."""
import collections, glob, json, math, multiprocessing as mp, os, re, sys, types
import numpy as np, cv2
import read_openings as o, read_walls as r, aim_photos as aim

LEAST = dict(W=.17, D=.2, G=.2, P=.3, L=.25, A=.25, K=.3, V=.3); SURE = dict(W=.2, D=.24, G=.26, P=.34)
INK = dict(W=(0, 255, 255), D=(0, 140, 255), G=(255, 60, 255), P=(255, 255, 0), L=(80, 255, 80), A=(255, 120, 80), K=(180, 180, 255), V=(200, 200, 200))
COLOUR = dict(white='#e6e3da', cream='#e3d8b8', tan='#b99a72', brown='#6b4a34', wood='#8a5f3d', black='#26282b', grey='#8f9294', silver='#b5b8ba', red='#86393a', blue='#4c6585', teal='#3f8a8c', green='#4a6b4c', yellow='#d8b548', orange='#c96f33', purple='#6a4a80', pink='#d790a5', mauve='#a08aa0')


def iou(p, q):
    w = min(p[2], q[2]) - max(p[1], q[1]); h = min(p[4], q[4]) - max(p[3], q[3]); i = max(0, w) * max(0, h); A = (p[2] - p[1]) * (p[4] - p[3]); B = (q[2] - q[1]) * (q[4] - q[3]); return i / (A + B - i + 1e-9), i / (min(A, B) + 1e-9)


class Found:
    """What the detector saw on every cut of an area."""
    def __init__(s, name):
        s.F = f'{o.D}/{name}'; s.R = {(x['b'], x['e'], x['r']): x for x in json.load(open(s.F + '/cuts.json'))}; s.f = {}
        for f in glob.glob(s.F + '/found_*.jsonl'):
            for l in open(f): v = json.loads(l); s.f[tuple(v[:3])] = v[3]

    def one(s, k):
        """The boxes of one photo, cleaned: [kind, from, to, foot, top, how sure, sashes]."""
        x = s.R[k]; L = x['L']; out = []; opens = 'WDGP'
        for w, sure, a, c, lo, hi in sorted(s.f.get(k, []), key=lambda q: -q[1]):
            t = o.KIND[w]; m, W, H = (a + c) / 2, c - a, hi - lo
            if t in '-N' or sure < LEAST[t] or m < .05 or m > L - .05 or hi > x['top'] + .2 or hi < .3: continue
            if t == 'W' and (W < .25 or H < .25 or W > 6 or H > 3.2) or t == 'D' and (H < 1.5 or W < .5 or W > 2.6 or H > 3.4) or t == 'G' and (W < 1.7 or H < 1.5 or W > 7.5 or H > 4.2) or t == 'P' and (H < 1.6 or W < 1.2 or W > 4): continue
            q = [t, max(0, a), min(L, c), lo, hi, sure, 1]
            if not any((iou(p, q)[0] > .35 or iou(p, q)[1] > .65) if p[0] in opens and t in opens else iou(p, q)[0] > .5 for p in out): out.append(q)      # a window in a door goes with it
        go = True
        while go:       # neighbouring sashes make one window
            go = False
            for i, p in enumerate(out):
                for q in out[i + 1:]:
                    if p[0] == q[0] == 'W' and abs(p[3] - q[3]) < .18 and abs(p[4] - q[4]) < .18 and max(p[1], q[1]) - min(p[2], q[2]) < .14: out.remove(p); out.remove(q); out.append(['W', min(p[1], q[1]), max(p[2], q[2]), (p[3] + q[3]) / 2, (p[4] + q[4]) / 2, max(p[5], q[5]), p[6] + q[6]]); go = True; break
                if go: break
        return out

    def score(s, k): x = s.R[k]; return x['hid'] * 1.2 + abs(x['d'] - 12) / 40 + (1 - x['f']) * .8 - (x['bld'] > .7) * .1

    def merge(s, b, e):
        """The boxes of a wall's best photo, with what the other one adds."""
        ks = sorted((k for k in ((b, e, 0), (b, e, 1)) if k in s.R and s.R[k]['hid'] < .55 and s.R[k]['bld'] > .45 and s.R[k]['f'] > .45 and s.R[k]['d'] < 30 and s.R[k]['L'] >= 2.5), key=s.score)
        if not ks: return None
        A = s.one(ks[0]); L = s.R[ks[0]]['L']
        if len(ks) > 1 and ks[1] in s.f:
            B = s.one(ks[1]); best = (0, 0)
            for d in np.arange(-1.2, 1.21, .1):
                v = sum(max([iou(p, [q[0], q[1] + d, q[2] + d, q[3], q[4]])[0] for q in B if (q[0] in 'WDGP') == (p[0] in 'WDGP')] + [0]) for p in A)
                if v > best[0] + .05: best = (v, d)
            for q in B:
                q = q[:]; q[1] += best[1]; q[2] += best[1]; m = max(A, key=lambda p: iou(p, q)[0], default=None)
                if m and iou(m, q)[0] > .35: m[5] = min(.99, m[5] + q[5] * .6)
                elif q[5] > .3 and not any(iou(p, q)[1] > .3 for p in A) and 0 < (q[1] + q[2]) / 2 < L: q[1] = max(0, q[1]); q[2] = min(L, q[2]); A.append(q)
        A = sorted((p for p in A if p[5] >= SURE.get(p[0], .3)), key=lambda p: p[1]); return dict(r=ks[0][2], seen=len(ks), o=[[p[0]] + [round(v, 2) for v in p[1:6]] + [p[6]] for p in A])


def load(name, area, photos, moves):
    """Buildings, ground, photos by id, moves, and each wall as somebody facing it sees it: left end, way along, outward, length, whether that runs against the outline."""
    B, T = r.buildings(), r.terrain(); W = {}
    for k, a, u, n, L in o.walls_of(B, o.outline(area)): back = u @ np.array([n[1], -n[0]]) < 0; W[k] = (a + u * L, -u, n, L, 1) if back else (a, u, n, L, 0)
    return B, T, {i['id']: i for i in json.load(open(photos))}, json.load(open(moves)), W


def tile(key, w=700, h=345, side=1.8, under=2.4):
    m = Z[key]; b, e = map(int, key.split(':')); x = S.R[b, e, m['r']]; i = I[x['im']]; a, u, n, L, _ = WW[b, e]; bb = B[b]; c = aim.moved(i, MV.get(i['id'])); y = T(c[0], c[1]) + 2.3; g, top = x['g'], x['top'] + .2; cv2.setNumThreads(1)
    q = o.cut(cv2.imread(f'{o.D}/pano/{i["id"]}.jpg'), i, c, y, a, u, L, g, top, side, under); H, W = q.shape[:2]; s = min(w / W, (h - 15) / H, 1.6); q = cv2.resize(q, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); k = W * s / (L + 2 * side)
    X, Y, up = lambda v: int((v + side) * k), lambda v: int((top - v) * k), bb['g'] + bb['e'] - g
    for t in range(int(L) + 1): cv2.line(q, (X(t), Y(0)), (X(t), Y(0) - (9 if t % 5 == 0 else 5)), (255, 255, 255), 1)
    for t in range(1, int(top)): cv2.line(q, (X(0), Y(t)), (X(0) + 6, Y(t)), (255, 255, 255), 1)
    cv2.line(q, (X(0), Y(0)), (X(L), Y(0)), (255, 255, 255), 1); [cv2.line(q, (X(v), Y(0)), (X(v), Y(up)), (60, 60, 255), 1) for v in (0, L)]
    for j, p in enumerate(m['o']): cv2.rectangle(q, (X(p[1]), Y(p[4])), (X(p[2]), Y(p[3])), INK[p[0]], 1); [cv2.putText(q, f'{p[0]}{j}', (X(p[1]) + 2, Y(p[3]) - 3), 0, .42, *v) for v in (((0, 0, 0), 3), (INK[p[0]], 1))]
    q = q[:h - 15, :w]; out = np.full((h, max(230, q.shape[1]), 3), 45, np.uint8); out[15:15 + q.shape[0], :q.shape[1]] = q; cv2.putText(out, f"{key} L{L:.1f} {bb['s']} e{up:.1f} d{x['d']:.0f}{' x2' if m['seen'] > 1 else ''}", (3, 11), 0, .42, (255, 255, 255), 1); out[:14, -34:] = [int(bb['c'][j:j + 2], 16) for j in (5, 3, 1)]; return key, out


def sheets(name, *where):
    """Sheets of the walls that are on none yet, in the order one would walk past them. Numbers of boxes on a sheet never change again: they are kept in boxes.json."""
    global S, Z, B, T, I, MV, WW
    S = Found(name); B, T, I, MV, WW = load(name, *where[:3]); os.makedirs(S.F + '/sheets', exist_ok=True); get = lambda f, d: json.load(open(f)) if os.path.exists(f) else d; Z = get(S.F + '/boxes.json', {}); P = get(S.F + '/sheets.json', []); on = {k for p in P for k in p}; by = collections.defaultdict(list)
    for b, e in sorted({k[:2] for k in S.f}):
        if (b, e) in WW and f'{b}:{e}' not in on and (m := S.merge(b, e)): Z[f'{b}:{e}'] = m; by[b].append(f'{b}:{e}')
    new = [k for v in by.values() for k in v]; at = {b: np.array(B[b]['p']).reshape(-1, 2).mean(0) for b in by}; new.sort(key=lambda k: (lambda p, row: (row, p[0] if row % 2 else -p[0], k))(at[int(k.split(':')[0])], int((at[int(k.split(':')[0])][1] + 9000) // 60))); rows, cur, x = [], [], 0
    def flush():
        im = np.zeros((345 * len(rows), 1960, 3), np.uint8)
        for j, row in enumerate(rows):
            v = 0
            for _, t in row: im[j * 345:j * 345 + 345, v:v + t.shape[1]] = t; v += t.shape[1] + 4
        cv2.imwrite(f'{S.F}/sheets/{len(P):03d}.jpg', im, [1, 88]); P.append([k for row in rows for k, _ in row]); rows.clear()
    with mp.get_context('fork').Pool(3) as p:
        for k, t in p.imap(tile, new, chunksize=4):
            if x + t.shape[1] > 1960: rows.append(cur); cur, x = [], 0
            if len(rows) == 4: flush()
            cur.append((k, t)); x += t.shape[1] + 4
    if cur: rows.append(cur); flush()
    json.dump(Z, open(S.F + '/boxes.json', 'w')); json.dump(P, open(S.F + '/sheets.json', 'w')); print(len(new), 'walls added;', len(P), 'sheets')


NUM = r'-?\d*\.?\d+'; KINDS = 'WDGPLAKVCSRB'


def notes(line, box, tint):
    """One line of notes laid over the boxes of its wall: pieces [kind, from, to, foot, top, colour, across, up], things, colours, the photo's error, or None where nothing is known."""
    P = {j: [q[0], *q[1:5], None, *(([q[6], 1] if q[6] > 1 else [0, 0]))] for j, q in enumerate(box)}; add, yard, drop, out = [], [], [], dict(s=0, h=0); w = line.split('~')[0].split(); i = 0; seen = True
    hue = lambda t: t if t.startswith('#') else COLOUR.get(t, t)
    def tail(t): m = re.fullmatch(rf'({NUM}(?:,{NUM})*)(?::(\d)x(\d))?((?:\.#[0-9a-f]{{6}}|\.[a-z]\w*)*)(?:\*({NUM}))?', t); assert m, f'{line}: {t}'; return [float(v) for v in m[1].split(',')], [int(m[2] or 0), int(m[3] or 0)], [hue(v) for v in m[4].split('.')[1:]], float(m[5]) if m[5] else None
    while i < len(w):
        t = w[i]; i += 1
        if (m := re.match(r'-?(\d+)(?![\d.])', t)) and int(m[1]) not in P or '&' in t and any(int(v) not in P for v in t.split('&')): print('   no such box:', line, '|', t); continue
        if t == '?': seen = False
        elif t == 'x': pass
        elif t[0] == '+': v, n, c, _ = tail(w[i]); i += 1; add.append([t[1], *(v if len(v) == 4 else [v[0], v[0], v[1], v[1]]), '.'.join(c) or None, *n])
        elif t[0] == '*': v, _, c, size = tail(w[i]); i += 1; k, _, up = t[1:].partition('^'); yard.append([k, v[0], v[1], c[0] if c else None, size, float(up) if up else None])
        elif t[0] == '-': drop += [int(t[1:])] if t[1:].isdigit() else [j for j, p in P.items() if p[0] == t[1:]]
        elif m := re.fullmatch(r'(\d+)=([A-Z])', t): P[int(m[1])][0] = m[2]
        elif re.fullmatch(r'\d+(&\d+)+', t): q = [int(v) for v in t.split('&')]; a = P[q[0]]; L = [P[j] for j in q]; a[1:5] = [min(p[1] for p in L), max(p[2] for p in L), min(p[3] for p in L), max(p[4] for p in L)]; a[6:] = [max(2, sum(max(1, p[6]) for p in L)), 1]; drop += q[1:]
        elif m := re.fullmatch(r'(\d+)(?::(\d)x(\d))?((?:\.[#\w]+)*)', t): p = P[int(m[1])]; p[6:] = [int(m[2]), int(m[3])] if m[2] else p[6:]; p[5] = '.'.join(hue(v) for v in m[4].split('.')[1:]) or p[5]
        elif m := re.fullmatch(rf'([sh])\.({NUM})', t): out[m[1]] = float(m[2]) if '.' in m[2] or m[1] == 's' and abs(int(m[2])) < 4 else float('.' + m[2])
        elif m := re.fullmatch(r'([cf])\.(#[0-9a-f]{6}|\w+)', t): tint[m[1]].append(hue(m[2]))
        else: raise SystemExit(f'cannot read {t} in: {line}')
    out['o'] = [p for j, p in sorted(P.items()) if j not in drop] + add if seen or add else None; out['yard'] = yard; return out


def front(k, w=484, h=232, side=1.0, under=1.3):
    """A wall with its length in metres and what the map has there: porch yellow, deck blue, front door red."""
    cv2.setNumThreads(1); b, e = k; x = S.R[b, e, Z[f'{b}:{e}']['r']]; i = I[x['im']]; a, u, n, L, rev = WW[b, e]; bb = B[b]; c = aim.moved(i, MV.get(i['id'])); y = T(c[0], c[1]) + 2.3; g, top = x['g'], min(x['top'], bb['g'] + bb['e'] - x['g'] + 3.2)
    q = o.cut(cv2.imread(f'{o.D}/pano/{i["id"]}.jpg'), i, c, y, a, u, L, g, top, side, under); H, W = q.shape[:2]; s = min(w / W, (h - 14) / H, 1.6); q = cv2.resize(q, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); f = W * s / (L + 2 * side); X = lambda v: int(((L - v if rev else v) + side) * f); Y = int(top * f)
    for t in range(int(L) + 1): z = int((t + side) * f); cv2.line(q, (z, Y), (z, Y - (10 if t % 5 == 0 else 5)), (255, 255, 255), 1)
    cv2.line(q, (X(0), Y), (X(L), Y), (255, 255, 255), 1); [cv2.line(q, (X(bb[v][1]), Y + d), (X(bb[v][2]), Y + d), hue, 3) for v, d, hue in (('po', 4, (0, 255, 255)), ('dk', 8, (255, 120, 0))) if bb.get(v) and bb[v][0] == e]
    d = next((v for v in bb.get('en', []) if v[4]), None)
    if d and abs((np.array(d[:2]) - a) @ n) < .5 and d[2] * n[0] + d[3] * n[1] > .9: z = float((np.array(d[:2]) - a) @ u); cv2.circle(q, (int((z + side) * f), Y + 6), 5, (0, 0, 255), -1)
    q = q[:h - 14, :w]; out = np.full((h, max(200, q.shape[1]), 3), 45, np.uint8); out[14:14 + q.shape[0], :q.shape[1]] = q; cv2.putText(out, ' '.join([f'{b}:{e}'] + [f'{v}{bb[t][4 if t == "po" else 3]}' for v, t in (('P', 'po'), ('D', 'dk')) if bb.get(t) and bb[t][0] == e] + ([f'H{bb["hd"]}'] if bb.get('hd') else [])), (3, 11), 0, .42, (255, 255, 255), 1); return k, out


def fronts(name, area, photos, moves):
    """Sheets of one or two walls of each house, for the porches, after `read`. Houses in pa-porches.json are left out."""
    global S, B, T, I, MV, WW, Z
    B, T, I, MV, WW = load(name, area, photos, moves); S = types.SimpleNamespace(); S.F = f'{o.D}/{name}'; S.R = {(x['b'], x['e'], x['r']): x for x in json.load(open(S.F + '/cuts.json'))}; Z = json.load(open(S.F + '/boxes.json')); seen = set(json.load(open('tools/regions/pa-porches.json'))['seen']); H = collections.defaultdict(dict)
    for k, w in json.load(open(f'tools/regions/openings/{name}.json'))['walls'].items():
        b, e = map(int, k.split(':'))
        if (b, e) in WW and b not in seen and B[b]['s'] == 'house' and not B[b].get('fa') and not B[b].get('mo'): H[b][e] = w
    P = []
    for b, l in H.items():
        d = next((v for v in B[b].get('en', []) if v[4]), None); at = lambda e: (lambda a, u, n, L, _: bool(d) and abs((np.array(d[:2]) - a) @ n) < .4 and d[2] * n[0] + d[3] * n[1] > .9)(*WW[b, e]); best = sorted((e for e in l if WW[b, e][3] > 4), key=lambda e: l[e]['hid'] * 1.5 + l[e]['eye'][1] / 40 - min(WW[b, e][3], 12) / 12); own = [e for e in l if at(e)][:1]; P += [(b, e) for e in own + [e for e in best if e not in own][:1 if own and l[own[0]]['hid'] < .4 else 2]]
    mid = lambda k: np.array(B[k[0]]['p']).reshape(-1, 2).mean(0); P.sort(key=lambda k: (int((mid(k)[1] + 9000) // 60), mid(k)[0], k)); rows, cur, x, N = [], [], 0, 0; os.makedirs(S.F + '/fronts', exist_ok=True)
    def flush(N):
        im = np.zeros((232 * len(rows), 1960, 3), np.uint8)
        for j, r_ in enumerate(rows):
            z = 0
            for t in r_: im[j * 232:j * 232 + 232, z:z + t.shape[1]] = t; z += t.shape[1] + 4
        cv2.imwrite(f'{S.F}/fronts/{N:03d}.jpg', im, [1, 88]); rows.clear()
    with mp.get_context('fork').Pool(3) as p:
        for _, t in p.imap(front, P, chunksize=4):
            if x + t.shape[1] > 1960: rows.append(cur); cur, x = [], 0
            if len(rows) == 6: flush(N); N += 1
            cur.append(t); x += t.shape[1] + 4
    rows.append(cur); flush(N); open(S.F + '/fronts/all.txt', 'w').write(''.join(f'{b}:{e}\n' for b, e in P)); print(len(P), 'walls of', len(H), 'houses on', N + 1, 'sheets')


def porches(path, W, WW, tints):
    """Notes on house fronts into pa-porches.json: what the map made up on a wall that was looked at goes unless it is noted, elsewhere it stays. Returns nothing; brick, stucco and up go into tints as m."""
    F = 'tools/regions/pa-porches.json'; J = json.load(open(F, encoding='utf8')); N = collections.defaultdict(dict)
    for line in open(path, encoding='utf8'):
        if w := line.split('~')[0].split(): b, e = map(int, w[0].split(':')); N[b][e] = w[1:]
    found, r2, lost = [q for q in J['found'] if q[0] not in N], lambda v: round(float(v), 2), 0
    for b, l in sorted(N.items()):
        if b not in W: continue
        B, have = W[b], {}; keep = lambda e: e not in l or 'ok' in l[e]
        if (p := B.get('po')) and keep(p[0]): have['P'] = [b, 'J', p[0]] if B.get('jr') else [b, 'P', p[0], p[1], p[2], p[4]]
        if (p := B.get('dk')) and keep(p[0]): have['D'] = [b, 'D', *p]
        if B.get('hd') and (d := next((v for v in B.get('en', []) if v[4]), None)):
            for e in range(len(B['p']) // 2):
                a = np.array(B['p'][2 * e:2 * e + 2]); u = np.array((B['p'] * 2)[2 * e + 2:2 * e + 4]) - a; L = math.hypot(*u); u = u / L; z = np.array(d[:2]) - a
                if abs(z[0] * u[1] - z[1] * u[0]) < .4 and -.1 < z @ u < L + .1 and keep(e): have['H'] = [b, 'H', e, r2(z @ u), B['hd']]; break
        for e, w in l.items():
            if (b, e) not in WW: continue
            L, rev = WW[b, e][3:]; w = [t for t in w if t != 'ok']
            while w:
                t = w.pop(0)
                if t in ('brick', 'stucco', 'up'): tints.setdefault(str(b), {})['m'] = t; continue
                q = w.pop(0).split(','); v = [0, L, q[1]] if q[0] == '*' else [L if t == '*' else float(t) for t in q]
                have[t] = [b, 'H', e, r2(L - v[0] if rev else v[0]), int(v[1])] if t == 'H' else [b, t, e, *([r2(max(0, L - v[1])), r2(L - v[0])] if rev else [r2(v[0]), r2(min(L, v[1]))]), int(v[2])]
        if 'H' in have and 'P' in have and have['P'][2] != have['H'][2]: del have['P']; lost += 1      # the game has one way in: the door under its little roof, not the covered seat round the corner
        found += have.values()
    row = lambda v: json.dumps(v, separators=(',', ':')); found.sort(key=lambda q: (q[0], 'SDJPH'.index(q[1]))); seen = sorted(set(J['seen']) | set(N)); head = open(F, encoding='utf8').read().split('"seen"')[0]
    open(F, 'w', encoding='utf8').write(head + '"seen":' + row(seen) + ',\n"found":[\n' + ',\n'.join(map(row, found)) + '\n]}\n'); print(len(N), 'house fronts looked at,', collections.Counter(q[1] for q in found if q[0] in N), lost, 'porches away from the door left out')


def read(name, area, photos, moves):
    """All notes of an area as the two lists the map tools take."""
    B, T, I, MV, WW = load(name, area, photos, moves); S = f'{o.D}/{name}'; Z = json.load(open(S + '/boxes.json')); R = {(x['b'], x['e'], x['r']): x for x in json.load(open(S + '/cuts.json'))}; tint = collections.defaultdict(lambda: dict(c=[], f=[])); walls, things, n = {}, [], collections.Counter(); seen = collections.defaultdict(list)
    yard = open('src/regions/pa/yard.ts', encoding='utf8').read(); TINT = {m[1]: m[3] for m in re.finditer(r"^  (\w+): \{( (?:s: (?:\[[^\]]*\]|undefined), )?d: \d+, (t: 1, )?)", yard, re.M)}; bare = dict(bike='#5a6470', rowboat='#d8d6cd', statue='#b9b5aa', potflowers='#8a5a44', arbor='#e6e3da', gardentable='#6a5340', gardenbench='#7a5a3e', gnome='#a33a34', deckbox='#8d8578', trellis='#e6e3da', grillcover='#26282b', birdbath='#a9a59a', whirligig='#c0504a', parasol='#8c2f2c', raisedbed=None)
    for f in sorted(glob.glob(S + '/notes/*.txt')):
        for line in open(f, encoding='utf8'):
            if not line.strip(): continue
            key = line.split()[0]; b, e = map(int, key.split(':'))
            if (b, e) not in WW: n['walls that are gone'] += 1; continue
            had = len(tint[b]['c']); q = notes(line.strip()[len(key):], Z[key]['o'], tint[b]); a, u, nn, L, rev = WW[b, e]; x = R[b, e, Z[key]['r']]; seen[b] += [L * (1.1 - x['hid']) / math.sqrt(max(5, x['d']))] * (len(tint[b]['c']) - had); i = I[x['im']]; c = aim.moved(i, MV.get(i['id'])); y = T(c[0], c[1]) + 2.3; d = np.array(c[:2]) - a; s, v = q['s'], q['h']; eye = [float(d @ u) - s, float(d @ nn), y - x['g'] - v]
            for k, along, foot, col, size, up in q['yard']:       # down the ray from the camera until it meets the ground
                p = a + u * (along - s); h = foot - v; E = a + u * eye[0] + nn * eye[1]; best = None; far = 1.0 if -.5 < along - s < L + .5 else 1.6
                for t in np.arange(.15, far + .005, .01):
                    w = E + (p - E) * t; hh = x['g'] + eye[2] + (h - eye[2]) * t - (up or 0)
                    if hh <= T(*w): best = w; break
                if best is None: best = E + (p - E) * (1 - (.12 if up else .7) / max(3, eye[1]))
                if up and (best - a) @ nn < .1: best = best + nn * (.1 - (best - a) @ nn)
                assert k in TINT, f'{key}: no kind {k}'; col = (col or bare.get(k) or '#8a8a86') if TINT[k] else None; things.append([k, round(float(best[0]), 2), round(float(best[1]), 2), round(math.degrees(math.atan2(nn[0], -nn[1])) % 360), col, size, up]); n['things'] += 1
            if q['o'] is None: n['walls not to be seen'] += 1; continue
            O = []
            for k, p0, p1, lo, hi, col, nw, nh in q['o']:
                p0, p1 = p0 - s, p1 - s
                if k not in 'LK' and not -.2 < (p0 + p1) / 2 < L + .2 or k in 'LK' and not 0 < (p0 + p1) / 2 < L: n['beside the wall'] += 1; continue      # belongs to the next one
                if p1 - p0 < L: m = max(0, -p0) - max(0, p1 - L); p0, p1 = p0 + m, p1 + m
                if rev: p0, p1 = L - p1, L - p0
                if k == 'K': things.append(['dish', *[round(float(v), 2) for v in a + u * ((L - (p0 + p1) / 2 if rev else (p0 + p1) / 2)) + nn * .12], round(math.degrees(math.atan2(nn[0], -nn[1])) % 360), None, None, round(lo - v, 2)]); n['things'] += 1; continue
                O.append([k, round(max(0, p0), 2), round(min(L, p1), 2), round(lo - v, 2), round(hi - v, 2), col] + ([nw, nh] if nw else [])); n[k] += 1
            walls[key] = dict(hid=x['hid'], eye=[round(L - eye[0] if rev else eye[0], 1), round(eye[1], 1), round(eye[2], 1)], o=sorted(O, key=lambda p: p[1])); n['walls'] += 1
    def mid(v, by):      # the middle of nearly the same colours; of a dark and a light one, the wall that shows most of the house
        V = np.array([[int(q[j:j + 2], 16) for j in (1, 3, 5)] for q in v]); far = np.abs(V[:, None] - V[None]).mean(2); return '#' + ''.join(f'{int(t):02x}' for t in (np.median(V, 0) if far.max() < 45 else V[np.argmin(far @ np.array(by))]))
    tints = {str(b): {k: mid(q, seen[b]) if k == 'c' else q[0] for k, q in t.items() if q} for b, t in sorted(tint.items()) if t['c'] or t['f']}
    if os.path.exists(S + '/porches.txt'): porches(S + '/porches.txt', B, WW, tints); tints = dict(sorted(tints.items(), key=lambda t: int(t[0])))
    row = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':')); os.makedirs('tools/regions/openings', exist_ok=True); order = sorted(walls, key=lambda k: tuple(map(int, k.split(':'))))
    open(f'tools/regions/openings/{name}.json', 'w', encoding='utf8').write('{"about":"Openings and colours of house and shed walls, read from street photos (Mapillary contributors, CC BY-SA 4.0) by tools/pa/read_openings.py and checked by eye. By building:edge: hid = how much of it plants and cars hide, eye = where the photo was taken (along the wall, out from it, up), o = [kind, from, to, foot, top, colour, panes across, panes up] in metres along the edge and above the ground there. Kinds: tools/pa/review_openings.py.",\n"colours":{\n' + ',\n'.join(f'"{b}":{row(t)}' for b, t in tints.items()) + '},\n"walls":{\n' + ',\n'.join(f'"{k}":{row(walls[k])}' for k in order) + '}}\n')
    open(f'tools/regions/pa-yard-{name}.json', 'w', encoding='utf8').write('{"things": [\n' + ',\n'.join(row(t) for t in things) + '\n]}\n'); print(dict(n), len(tints), 'buildings with colours')


if __name__ == '__main__': dict(sheets=sheets, read=read, fronts=fronts)[sys.argv[1]](*sys.argv[2:])
