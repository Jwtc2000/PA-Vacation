"""Overture Maps data for the region's box (public, no key), as overture.json for refine_buildings.py: what each business is, how many
addresses stand in a building, and building heights, floors, materials and outlines newer than the lidar.
Places are CDLA-Permissive-2.0, buildings ODbL (OpenStreetMap and Microsoft), addresses are the public-domain National Address Database.
Run from the region's raw folder, like fetch_gis.py. Needs pyarrow.   RELEASE=2026-12-16.0 picks a release, otherwise the newest is used."""
import json, os, re, requests
import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs
from pyproj import Transformer
from shapely import wkb
from region import W, S, E, N, OX, OY

BASE = 'https://overturemaps-us-west-2.s3.amazonaws.com/?list-type=2&delimiter=/&prefix=release/'
rel = os.environ.get('RELEASE') or max(re.findall(r'<Prefix>release/([\d.-]+)/</Prefix>', requests.get(BASE, timeout=60).text))
T = Transformer.from_crs(4326, 32610, always_xy=True); s3 = fs.S3FileSystem(anonymous=True, region='us-west-2')
box = (pc.field('bbox', 'xmin') < E) & (pc.field('bbox', 'xmax') > W) & (pc.field('bbox', 'ymin') < N) & (pc.field('bbox', 'ymax') > S)


def rows(theme, kind, cols):
    d = ds.dataset(f'overturemaps-us-west-2/release/{rel}/theme={theme}/type={kind}/', filesystem=s3, format='parquet')
    return d.to_table(columns=cols + ['geometry'], filter=box).to_pylist()


def xy(lon, lat): x, y = T.transform(lon, lat); return round(x - OX, 2), round(OY - y, 2)


out = {'release': rel, 'places': [], 'addresses': [], 'buildings': []}
for r in rows('places', 'place', ['names', 'confidence', 'operating_status', 'basic_category', 'taxonomy']):
    g = wkb.loads(r['geometry'])
    if r['operating_status'] == 'permanently_closed' or r['confidence'] < .5 or not r['basic_category']: continue
    out['places'].append(dict(p=xy(g.x, g.y), n=(r['names'] or {}).get('primary') or '', c=r['basic_category'], g=((r['taxonomy'] or {}).get('hierarchy') or [''])[0]))
for r in rows('addresses', 'address', ['number', 'street', 'unit']): g = wkb.loads(r['geometry']); out['addresses'].append(xy(g.x, g.y))
KEEP = ('height', 'num_floors', 'class', 'facade_color', 'facade_material', 'roof_shape', 'roof_color')
for r in rows('buildings', 'building', list(KEEP) + ['sources', 'is_underground']):
    g = wkb.loads(r['geometry'])
    if r['is_underground']: continue
    for q in getattr(g, 'geoms', [g]):
        out['buildings'].append(dict({k: r[k] for k in KEEP if r[k] is not None}, src=r['sources'][0]['dataset'], p=[xy(*c[:2]) for c in q.exterior.coords[:-1]]))
json.dump(out, open('overture.json', 'w', encoding='utf8'), ensure_ascii=False)
print('overture', rel, {k: len(v) for k, v in out.items() if k != 'release'})
