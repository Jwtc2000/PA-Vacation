"""Swaps painted centre lines in Port Angeles for the small raised markers that some streets have, and paves alleys that street photos show paved.
Run from the repo root after paint_lanes.py (not needed after `paint_lanes.py nav`). Reads tools/regions/pa-markers.json; writes `lm` (lines) and `k` (surface)
on the roads in the chunks. src/regions/pa/lanes.ts draws the markers. Safe to run again."""
import glob, json
from shapely.geometry import LineString, Point

DASH, DOUBLE, DOTS, WHITE_DOTS = 0, 3, 7, 8      # as in src/regions/pa/lanes.ts
S = json.load(open('tools/regions/pa-markers.json', encoding='utf8')); line = lambda p: LineString(list(zip(p[::2], p[1::2])))
for k in ('yellow', 'white', 'paved'):
    for q in S[k]: q['l'] = line(q['on']); q['hit'] = set()


def along(p, q, far=3.5):
    """Whether a piece of street lies on a stretch for at least half of its length."""
    l = line(p); return l.length > 0 and sum(q['l'].distance(l.interpolate(t / 20, normalized=True)) < far for t in range(1, 20)) >= 10


def split(r, q):
    """Cuts a piece where the stretch begins or ends at one of its corners, so that the rest keeps its surface."""
    for end in (q['on'][:2], q['on'][-2:]):
        for i in range(2, len(r['p']) - 2, 2):
            if Point(end).distance(Point(r['p'][i:i + 2])) < 1: return [{**r, 'p': r['p'][:i + 2]}, {**r, 'p': r['p'][i:]}]
    return [r]


for f in sorted(glob.glob('public/data-pa/c/*.json')):
    c = json.load(open(f, encoding='utf8')); was = json.dumps(c.get('r'))
    if not c.get('r'): continue
    for q in S['paved']:
        c['r'] = [s for r in c['r'] for s in (split(r, q) if r['k'] == 'G' and line(r['p']).distance(q['l']) < 2 else [r])]
        for r in c['r']:
            if r['k'] == 'G' and r['c'] == 'ser' and along(r['p'], q): r['k'] = 'A'
            if r['k'] == 'A' and r.get('sv') == 'all' and along(r['p'], q): q['hit'].add(tuple(r['p']))
    for r in c['r']:
        if r.get('sv') or r['k'] != 'A': continue
        for q in S['yellow']:
            if r['c'] == q['c'] and not r.get('o') and along(r['p'], q): r['lm'] = [v for i in range(0, len(r.get('lm', [])), 2) if r['lm'][i] not in (DOUBLE, DOTS) and not q.get('bare') for v in r['lm'][i:i + 2]] + [DOTS, 0.0]; q['hit'].add(tuple(r['p']))
        for q in S['white']:
            if r['c'] == q['c'] and r.get('o') and along(r['p'], q): r['lm'] = [WHITE_DOTS if not i % 2 and v == DASH else v for i, v in enumerate(r['lm'])]; q['hit'].add(tuple(r['p']))
    if json.dumps(c['r']) != was: json.dump(c, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
for k in ('yellow', 'white', 'paved'):
    for q in S[k]:
        print(k, q['street'], len(q['hit']), 'pieces'); assert q['hit'], 'nothing on the map there'
