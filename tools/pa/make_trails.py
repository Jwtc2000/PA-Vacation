"""The hikes of the Field Guide: src/regions/pa/nature/routes.ts, the walking lines of real trails in and above Port Angeles.
The lines are OpenStreetMap's (ODbL), read from the Overture Maps transportation release (public, no key). Coordinates are the game's: metres east of the region's
origin, and metres south of it. Points that do not bend the line by more than 40 cm are left out.
Run from the repository root:   python tools/pa/make_trails.py   (needs pyarrow, pyproj and shapely; RELEASE=2026-12-16.0 picks another release)"""
import json, math, os
import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs
from pyproj import Transformer
from shapely import wkb
from shapely.geometry import LineString
from shapely.ops import substring, unary_union

REL = os.environ.get('RELEASE', '2026-12-16.0'); OX, OY = json.load(open('tools/regions/pa.json'))['origin']
W, S, E, N = -123.56, 47.94, -123.36, 48.15; T = Transformer.from_crs(4326, 32610, always_xy=True)
# id, OpenStreetMap ways in walking order (a minus sign turns one round), where to stop in metres (None: the whole way)
HIKES = [
    ('cirque', ['36738133'], None), ('high', ['36742116', '720390688', '720390687'], None), ('hill', ['843175208'], None), ('switch', ['-891198893'], None),
    ('forest', ['291407920'], None), ('creek', ['890077658'], None), ('living', ['1312959556'], None), ('shore', ['-140166367'], 2900),
]
box = (pc.field('bbox', 'xmin') < E) & (pc.field('bbox', 'xmax') > W) & (pc.field('bbox', 'ymin') < N) & (pc.field('bbox', 'ymax') > S)
d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme=transportation/type=segment/', filesystem=fs.S3FileSystem(anonymous=True, region='us-west-2'), format='parquet')
ways = {}
for r in d.to_table(columns=['sources', 'geometry'], filter=box & pc.field('class').isin(['path', 'footway', 'cycleway'])).to_pylist():
    k = (r['sources'] or [{}])[0].get('record_id') or ''; p = [T.transform(*c[:2]) for c in wkb.loads(r['geometry']).coords]
    ways.setdefault(k[1:].split('@')[0], []).append([(x - OX, OY - y) for x, y in p])
D = 'public/data-pa/'; w = json.load(open(D + 'roads_wide.json')); near = lambda p: list(zip(p[::2], p[1::2]))
ROADS = unary_union([LineString(near(e[2])).buffer(e[4] / 2 + 2) for e in w['e'][w['ridge']['e']:]] + [LineString(near(e['p'])).buffer(e['w'] / 2 + 2) for e in json.load(open(D + 'nav.json'))['car']['e'] if e['c'] != 'ser'])
out = {}
for i, ids, stop in HIKES:
    line = []
    for w in ids:
        parts = max(ways[w.strip('-')], key=len); parts = parts[::-1] if w[0] == '-' else parts
        if line and math.dist(line[-1], parts[0]) > 3: raise SystemExit(f'{i}: {w} starts {math.dist(line[-1], parts[0]):.0f} m from the end of the way before it')
        line += parts[1:] if line else parts
    g = LineString(line)
    if stop: g = substring(g, 0, stop)
    a, b = 0, g.length # mappers join trails to the middle of the road: start and end them 2 m from its edge
    while ROADS.contains(g.interpolate(a)): a += .5
    while ROADS.contains(g.interpolate(b)): b -= .5
    g = substring(g, a, b)
    s = g.simplify(.4); out[i] = [round(v, 1) for c in s.coords for v in c]; print(i, round(g.length), 'm', len(line), '->', len(s.coords), 'points', out[i][:2], out[i][-2:])
open('src/regions/pa/nature/routes.ts', 'w').write('// Made by tools/pa/make_trails.py from OpenStreetMap (ODbL). Do not edit by hand. Each hike\'s line as x, z pairs, from its trailhead.\nexport const ROUTES: Record<string, number[]> = {\n' + ''.join(f'  {k}: {json.dumps(v, separators=(",", ":"))},\n' for k, v in out.items()) + '};\n')
