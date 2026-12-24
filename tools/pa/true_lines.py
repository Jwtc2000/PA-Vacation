"""Moves a few streets of Port Angeles onto their real roadbed (tools/regions/pa-street-lines.json), in the chunks and in nav.json. Poles, lamps and trees that would
then stand in the road step off it, and cars that were parked along the old line go. Run once from the repo root; it stops when the streets are there already.
Afterwards run apply_signals.py, paint_lanes.py nav, make_signs.py and road_rules.py. The ground follows with `python tools/pa/true_lines.py ground <ungraded terrain.bin> <commit with the old streets>`:
that grades the survey twice, with the streets of that commit and with those of now, and adds the difference to terrain.bin, so that other work on the ground stays."""
import collections, glob, json, math, os, shutil, subprocess, sys, tempfile
import numpy as np
from shapely.geometry import LineString, Point, Polygon, box

D = 'public/data-pa'; CH = 128; OVER = 13.5; pairs = lambda p: list(zip(p[::2], p[1::2])); line = lambda p: LineString(pairs(p)); FOOT = ('foo', 'pat', 'ste', 'ped', 'cyc')


def ground(survey, before='HEAD'):
    out = []
    for ref in (before, None):
        t = tempfile.mkdtemp(); os.makedirs(f'{t}/{D}/c'); subprocess.run(['cp', '-r', 'tools', t], check=True)
        if ref: subprocess.run(f'git archive {ref} {D}/c {D}/world.json {D}/nav.json | tar x -C {t}', shell=True, check=True)
        else: shutil.copytree(f'{D}/c', f'{t}/{D}/c', dirs_exist_ok=True); [shutil.copy(f'{D}/{q}.json', f'{t}/{D}/{q}.json') for q in ('world', 'nav')]
        M = json.load(open(f'{t}/{D}/world.json', encoding='utf8')); M.pop('graded', None); json.dump(M, open(f'{t}/{D}/world.json', 'w', encoding='utf8')); shutil.copy(survey, f'{t}/{D}/terrain.bin')
        out.append((t, subprocess.Popen([sys.executable, 'tools/grade_roads.py'], cwd=t, env={**os.environ, 'REGION': 'pa', 'REGION_ANY_DIR': '1'}, stdout=subprocess.DEVNULL)))
    a, b = [(p.wait(), np.fromfile(f'{t}/{D}/terrain.bin', '<u2').astype(int))[1] for t, p in out]; assert not any(p.returncode for _, p in out)
    for t, _ in out: shutil.rmtree(t)
    M = json.load(open(f'{D}/world.json', encoding='utf8')); z = np.fromfile(f'{D}/terrain.bin', '<u2').astype(int); d = b - a; near = np.zeros((M['h'], M['w']), bool)
    for s in S['streets']:      # only here: a smoothed road far away may differ by a hair
        q = line(s['p']).bounds; i = [int((v - o) / M['cell']) for v, o in zip((q[0] - 45, q[2] + 45, q[1] - 45, q[3] + 45), (M['x0'], M['x0'], M['z0'], M['z0']))]; near[i[2]:i[3], i[0]:i[1]] = True
    d[~near.ravel()] = 0; (z + d).clip(0, 65535).astype('<u2').tofile(f'{D}/terrain.bin'); print('cells changed', int((d != 0).sum()), 'most', round(abs(d).max() * M['hs'], 2), 'm')


S = json.load(open('tools/regions/pa-street-lines.json', encoding='utf8'))
if sys.argv[1:2] == ['ground']: ground(*sys.argv[2:4]); sys.exit()
nav = json.load(open(f'{D}/nav.json', encoding='utf8')); E = nav['car']['e']; N = nav['car']['n']; by = {(e['a'], e['b']): e for e in E if e.get('n')}
for s in S['streets']: s['e'] = by[tuple(s['edge'])]; s['old'] = list(s['e']['p'])
for s in S['streets']:      # corners that stay keep their exact place
    for k, i in ((s['e']['a'], 0), (s['e']['b'], len(s['p']) - 2)):
        if math.dist(N[2 * k:2 * k + 2], s['p'][i:i + 2]) < .2: s['p'][i:i + 2] = N[2 * k:2 * k + 2]
if all(s['old'] == s['p'] for s in S['streets']): sys.exit('these streets lie on their roadbed already')
n = collections.Counter(); chunks = {f: json.load(open(f, encoding='utf8')) for f in glob.glob(f'{D}/c/*.json')}


def runs(l, b):
    g = l.intersection(b); return [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString' and q.length > .5]


def swap(p, s):
    """A street's piece with the part along the old line replaced by the new one, or None where it does not run there. Pieces end where their chunk does, so an end that is cut off is made anew by the caller."""
    q = pairs(p); o = line(s['old']); on = [o.distance(Point(v)) < .3 for v in q]
    if sum(on) < 2: return None
    i, j = on.index(True), len(on) - 1 - on[::-1].index(True); a, b = (o.project(Point(q[k])) for k in (i, j)); new = pairs(s['p'])
    if a > b: new = new[::-1]
    return q[:i], new, q[j + 1:]


for f, c in chunks.items():
    cx, cz = (int(v) * CH for v in os.path.basename(f)[:-5].split('_')); B = box(cx - OVER, cz - OVER, cx + CH + OVER, cz + CH + OVER); out = []
    for r in c.get('r', []):
        todo = [r] if r['c'] not in FOOT and not r.get('sv') and not r.get('x') and len(r['p']) > 3 else []
        if not todo: out.append(r); continue
        hit = False
        for s in S['streets']:
            if r['c'] != s['e']['c']: continue
            got = swap(todo[0]['p'], s)
            if not got: continue
            hit = True; a, m, b = got; look = {k: s[k] for k in ('c', 'k', 'w') if k in s}; n['pieces of street moved'] += 1
            if look:      # it no longer is one street with what comes before and after
                rest = [v for v in (a + m[:1] if a else [], m[-1:] + b if b else []) if len(v) > 1]; done = [{**r, **look, 'p': [v for q in m for v in q]}]; todo = [{**r, 'p': [v for q in v for v in q]} for v in rest] or [None]
                for q in done: out += [{**q, 'p': [round(v, 2) for w in g.coords for v in w]} for g in runs(line(q['p']), B)]
                if todo[0] is None: break
            else: todo[0] = {**r, 'p': [v for q in a + m + b for v in q]}
        if not hit: out.append(r)
        else: out += [{**q, 'p': [round(v, 2) for w in g.coords for v in w]} for q in todo if q for g in runs(line(q['p']), B)]
    if 'r' in c: c['r'] = out
    # a piece may have ended before the new line leaves the chunk, or the new line may enter a chunk that the old one did not
    for s in S['streets']:
        have = [line(r['p']) for r in c.get('r', []) if len(r['p']) > 3]
        for g in runs(line(s['p']), B):
            miss = g.length - max((g.intersection(h.buffer(.05)).length for h in have), default=0)
            if miss > 2: print('  a gap in', f, s['street'], round(miss, 1), 'm')

T = [(line(s['p']), s.get('w', s['e']['w']) / 2) for s in S['streets']]; O = [line(s['old']) for s in S['streets']]
def off(x, z, gap):
    """Where a post or trunk goes that would stand in a moved street."""
    for l, h in T:
        q = Point(x, z); d = l.distance(q)
        if d < h + gap: a = l.interpolate(l.project(q)); u, v = (x - a.x, z - a.y) if d > .05 else (1, 0); m = math.hypot(u, v); return a.x + u / m * (h + gap), a.y + v / m * (h + gap)
for f, c in chunks.items():
    for p in c.get('p', []):
        q = off(p[1], p[2], .7) if p[0] not in ('manhole', 'cover') else None
        if q and line(S['streets'][2]['p']).distance(Point(p[1], p[2])) > 3.3: p[1:3] = [round(v, 2) for v in q]; n['posts moved'] += 1
    t = c.get('t', [])
    for i in range(0, len(t), 5):
        q = off(t[i], t[i + 1], .9)
        if not q: continue
        if any(Polygon(pairs(a['p'])).buffer(.1).contains(Point(q)) for a in c.get('a', []) if a.get('dw')): t[i] = None; n['trees gone'] += 1; continue      # it would stand in a driveway
        t[i:i + 2] = [round(v, 1) for v in q]; n['trees moved'] += 1
    if None in t: c['t'] = [v for i in range(0, len(t), 5) if t[i] is not None for v in t[i:i + 5]]
    fences = []
    for w in c.get('w', []):
        l = line(w['p']) if w['k'] in ('board', 'link', 'picket') and len(w['p']) > 3 else None
        if l is None or all(q.distance(l) > h + .6 for q, h in T): fences.append(w); continue
        for q, h in T: l = l.difference(q.buffer(h + .6))
        fences += [{**w, 'p': [round(v, 2) for q in g.coords for v in q]} for g in getattr(l, 'geoms', [l]) if g.length > 1]; n['fences cut'] += 1
    if 'w' in c: c['w'] = fences
    if c.get('v'):
        gone = lambda v: len(v) < 4 and min(l.distance(Point(v[:2])) for l in O + [l for l, _ in T]) < 6.5 and not any(l.distance(Point(v[:2])) < 6.5 for l in (O[2],)) and not (Point(v[:2]).distance(Point(10, 183)) > 16 and v[0] < 200)
        k = [v for v in c['v'] if not gone(v)]; n['parked cars taken away'] += len(c['v']) - len(k); c['v'] = k
for s in S['streets']:
    e = s['e']; e['p'] = list(s['p']); e['l'] = round(line(s['p']).length, 1); e.update({k: s[k] for k in ('c', 'w') if k in s})
    for k, q in ((e['a'], s['p'][:2]), (e['b'], s['p'][-2:])): N[2 * k:2 * k + 2] = q
for e in E:      # whatever else meets a corner that moved
    for k, i in (('a', 0), ('b', len(e['p']) - 2)):
        q = N[2 * e[k]:2 * e[k] + 2]
        if math.hypot(e['p'][i] - q[0], e['p'][i + 1] - q[1]) > .02: print('  corner out of place', e.get('n'), e['p'][i:i + 2], q)
for f, c in chunks.items():
    s = json.dumps(c, separators=(',', ':'), ensure_ascii=False)
    if s != open(f, encoding='utf8').read(): open(f, 'w', encoding='utf8').write(s); n['chunks written'] += 1
json.dump(nav, open(f'{D}/nav.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False); print(dict(n))
