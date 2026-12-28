"""Keeps a region's walkers out of its buildings. A footpath that OpenStreetMap draws through a building (an arcade, a mall
corridor, a covered pier) leaves the walking graph, and a path that runs along a wall is narrowed in the graph so nobody strays
off its line into the wall. The drawn paths are untouched: only nav.json's "ped" changes.
Run from the repository root after process.py, with REGION set; safe to repeat.   REGION=pa python tools/clear_paths.py"""
import json, glob, collections
from shapely.geometry import LineString, Polygon
from shapely.strtree import STRtree
from region import R as REGION
O = REGION['out']; B = {}
for f in glob.glob(O + '/c/*.json'):
    for b in json.load(open(f, encoding='utf8')).get('b', []): B[b['i']] = Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(0)
B = list(B.values()); T = STRtree(B); IN = [b.buffer(-.3) for b in B]
nav = json.load(open(O + '/nav.json', encoding='utf8')); G = nav['ped']; keep = []; n = collections.Counter()
BODY, SIDE = .35, .42  # a walker's half width, and how far off the line (as a share of the path's width) the game lets one walk
for e in G['e']:
    l = LineString(list(zip(e['p'][::2], e['p'][1::2]))); near = T.query(l.buffer(3))
    if 'y' not in e and sum(l.intersection(IN[k]).length for k in near) > 1: n['dropped'] += 1; n['dropped m'] += round(e['l']); continue
    gap = min((l.distance(B[k]) for k in near), default=9)
    if gap < e['w'] * SIDE + BODY:
        w = round(max(.3, (gap - BODY) / SIDE), 1)
        if w < e['w']: e['w'] = w; n['narrowed'] += 1; n['narrowed m'] += round(e['l'])
    keep.append(e)
# what the cut leaves stranded goes too, so nobody paces a dead-end stub
par = list(range(len(G['n']) // 2))
def f(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for e in keep: par[f(e['a'])] = f(e['b'])
big = collections.Counter(f(e['a']) for e in keep).most_common(1)[0][0] if keep else -1
n['stranded'] = sum(f(e['a']) != big for e in keep); G['e'] = [e for e in keep if f(e['a']) == big]
json.dump(nav, open(O + '/nav.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
print(dict(n), 'ped edges', len(G['e']))
