"""The three OpenStreetMap files process.py reads, rebuilt from Overture Maps' public copy instead of asked from Overpass:
osm_buildings.json, osm_ways.json and osm_nodes.json. For when Overpass cannot be reached; fetch_osm.py stays the first choice.
Overture keeps OpenStreetMap's own tags on its base themes (source_tags); roads, railways and buildings are given back the tags process.py looks for.
Run from the region's raw folder, like fetch_osm.py. Files that already exist are kept. Needs pyarrow.   RELEASE=2026-12-16.0 picks a release.
OpenStreetMap contributors, ODbL, through Overture Maps Foundation."""
import json, os, re, requests
import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs
from concurrent.futures import ThreadPoolExecutor
from shapely import wkb
from region import W, S, E, N

BASE = 'https://overturemaps-us-west-2.s3.amazonaws.com/?list-type=2&delimiter=/&prefix=release/'
rel = os.environ.get('RELEASE') or max(re.findall(r'<Prefix>release/([\d.-]+)/</Prefix>', requests.get(BASE, timeout=60).text))
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2')
box = (pc.field('bbox', 'xmin') < E) & (pc.field('bbox', 'xmax') > W) & (pc.field('bbox', 'ymin') < N) & (pc.field('bbox', 'ymax') > S)


def rows(k):
    d = ds.dataset(f'overturemaps-us-west-2/release/{rel}/theme={k[0]}/type={k[1]}/', filesystem=s3, format='parquet')
    return d.to_table(filter=box).to_pylist()


KINDS = [('transportation', 'segment'), ('base', 'infrastructure'), ('base', 'land'), ('base', 'land_use'), ('base', 'water'), ('buildings', 'building')]
with ThreadPoolExecutor(6) as p: D = dict(zip([k[1] for k in KINDS], p.map(rows, KINDS)))
ids = {}   # one node for each place, so that ways meeting there share it


class Out:
    def __init__(s): s.el = []; s.used = {}; s.n = 0
    def node(s, c):
        k = (round(c[0], 7), round(c[1], 7)); i = ids.setdefault(k, len(ids) + 1); s.used[i] = k; return i
    def way(s, cs, tags): s.n += 1; i = s.n + 10 ** 9; s.el.append(dict(type='way', id=i, nodes=[s.node(c) for c in cs], tags=tags)); return i
    def shape(s, g, tags):
        for q in getattr(g, 'geoms', [g]):
            if q.geom_type == 'LineString': s.way(q.coords, tags)
            elif q.geom_type == 'Polygon' and not q.interiors: s.way(q.exterior.coords, tags)
            elif q.geom_type == 'Polygon':
                m = [dict(type='way', ref=s.way(q.exterior.coords, {}), role='outer')] + [dict(type='way', ref=s.way(r.coords, {}), role='inner') for r in q.interiors]
                s.n += 1; s.el.append(dict(type='relation', id=s.n + 10 ** 9, members=m, tags=dict(tags, type='multipolygon')))
    def save(s, f):
        el = s.el + [dict(type='node', id=i, lon=k[0], lat=k[1]) for i, k in s.used.items()]
        if os.path.exists(f): print('kept', f); return
        json.dump(dict(elements=el, source='Overture ' + rel), open(f, 'w', encoding='utf8'), ensure_ascii=False); print(f, len(el))


def name(r): return (r.get('names') or {}).get('primary')
def first(v, k, d=None): return next((q[k] for q in v or [] if q.get(k) is not None), d)


ways, nodes, blds = Out(), [], Out()
for r in D['segment']:
    g = wkb.loads(r['geometry']); c = r['class']; t = {}
    if r['subtype'] == 'rail': t['railway'] = 'rail' if c in (None, 'standard_gauge', 'unknown') else c
    elif r['subtype'] == 'water': t['route'] = 'ferry'
    else:
        sub = r.get('subclass')
        t['highway'] = c + '_link' if sub == 'link' else {'unknown': 'service', 'sidewalk': 'footway', 'crosswalk': 'footway'}.get(c, c)
        if sub in ('sidewalk', 'crosswalk'): t['footway'] = {'crosswalk': 'crossing'}.get(sub, sub)
        if sub in ('parking_aisle', 'driveway', 'alley'): t['service'] = sub
        ref = next((q.get('ref') for q in r.get('routes') or [] if q.get('ref')), None)
        if ref: t['ref'] = ref
        for a in r.get('access_restrictions') or []:   # closed to one heading for everyone: a one-way street
            w = a.get('when') or {}
            if a['access_type'] == 'denied' and w.get('heading') and not w.get('mode') and not w.get('during'): t['oneway'] = 'yes' if w['heading'] == 'backward' else '-1'
        sf = first(r.get('road_surface'), 'value')
        if sf: t['surface'] = {'unknown': ''}.get(sf, sf)
        wd = first(r.get('width_rules'), 'value')
        if wd: t['width'] = str(wd)
    fl = [(q['values'], q.get('between')) for q in (r.get('road_flags') or []) + (r.get('rail_flags') or [])]
    if name(r): t['name'] = name(r)
    # a bridge or tunnel on only part of a segment is cut out, as OpenStreetMap has it
    cs = list(g.coords); from shapely.ops import substring
    cuts = sorted({0., 1.} | {x for v, b in fl if b and ({'is_bridge', 'is_tunnel'} & set(v)) for x in b})
    for a, b in zip(cuts, cuts[1:]):
        if b - a < 1e-6: continue
        q = dict(t); m = (a + b) / 2
        for v, bt in fl:
            if not bt or bt[0] <= m <= bt[1]:
                if 'is_bridge' in v: q['bridge'] = 'yes'; q['layer'] = '1'
                if 'is_tunnel' in v: q['tunnel'] = 'yes'
        if t.get('oneway') == '-1': q['oneway'] = 'yes'
        pc_ = cs if (a, b) == (0., 1.) else list(substring(g, a, b, normalized=True).coords)
        ways.way(pc_[::-1] if t.get('oneway') == '-1' else pc_, q)
for k in ('infrastructure', 'land', 'land_use', 'water'):
    for r in D[k]:
        g = wkb.loads(r['geometry']); t = dict(r.get('source_tags') or [])
        if name(r): t.setdefault('name', name(r))
        if 'building' in t or not t: continue
        if g.geom_type == 'Point': nodes.append(dict(type='node', id=2 * 10 ** 9 + len(nodes), lon=g.x, lat=g.y, tags=t))
        elif 'highway' not in t and 'railway' not in t or g.geom_type.endswith('Polygon'): ways.shape(g, t)
for r in D['building']:
    if r['is_underground'] or r['sources'][0]['dataset'] != 'OpenStreetMap': continue   # the others come in with refine_buildings.py
    t = {'building': r['class'] or 'yes'}
    if name(r): t['name'] = name(r)
    if r['height']: t['height'] = str(round(r['height'], 2))
    if r['num_floors']: t['building:levels'] = str(r['num_floors'])
    for a, b in (('roof_shape', 'roof:shape'), ('roof_color', 'roof:colour'), ('facade_color', 'building:colour'), ('facade_material', 'building:material')):
        if r.get(a): t[b] = str(r[a])
    blds.shape(wkb.loads(r['geometry']), t)
blds.save('osm_buildings.json'); ways.save('osm_ways.json')
if not os.path.exists('osm_nodes.json'): json.dump(dict(elements=nodes, source='Overture ' + rel), open('osm_nodes.json', 'w', encoding='utf8'), ensure_ascii=False); print('osm_nodes.json', len(nodes))
