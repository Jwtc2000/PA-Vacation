"""Finds the pavement of Fairchild airport in the echo strength of the 2017 lidar (USGS 3DEP, public domain), in which asphalt is dark and dry grass bright, and takes the taxiways'
centre lines from OpenStreetMap (ODbL, through Overture Maps). Writes tools/regions/pa-airports.json for make_airports.py, along with what the FAA's records say of each field.
Run from the repository root; downloads about 1.5 GB of lidar into data/cache/air the first time. Needs laspy[lazrs], pyarrow, opencv, scipy.   python3 tools/pa/read_airports.py"""
import io, json, math, os, re, sys
import cv2, numpy as np
from scipy import ndimage as ndi
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union

REG = json.load(open('tools/regions/pa.json')); L = REG['lidar']; (OX, OY), (DX, DZ) = REG['origin'], REG['lidar_shift']; C = .5; BOX = (-6400, -1250, -3450, 750); CACHE = 'data/cache/air/clm.npz'
# the airfield and the paved yards beside it: roads outside are streets of the map already
FIELD = Polygon([(-6300, -490), (-6015, -390), (-5110, -180), (-5545, -893), (-5515, -1000), (-5437, -986), (-4890, -132), (-4786, -256), (-4537, -140), (-4430, -170), (-4400, -110), (-4120, -50), (-4025, 130), (-4025, 330), (-4060, 352), (-4640, 215), (-4995, 135), (-5010, 262), (-5290, 210), (-5300, 40), (-5400, -10), (-6245, -178)])
FIELDS = [  # FAA airport records: identifier, name, use, longest runway in feet and what it is made of, and whether this game's land reaches it
    ('CLM', 'William R. Fairchild International', 'public', 6347, 'asphalt', 1), ('NOW', 'Port Angeles Coast Guard Air Station', 'private', 4500, 'asphalt', 1), ('26WA', 'Olympic Medical Center helipad', 'private', 75, 'asphalt', 1), ('WN21', 'Lawson Airpark', 'private', 2400, 'turf', 1),
    ('7WA1', 'Eclipse Heliport', 'private', 140, 'asphalt', 0), ('WN37', 'McLaughlin Heliport', 'private', 100, 'turf', 0), ('7WA0', 'Big Andy', 'private', 1400, 'turf', 0), ('W28', 'Sequim Valley', 'public', 3500, 'asphalt', 0), ('2WA1', 'Diamond Point', 'private', None, None, 0), ('WN29', 'Blue Ribbon', 'private', 1961, 'turf', 0), ('WN23', 'Grand View International', 'private', 1700, 'turf', 0), ('WN49', 'Blue Heron Field', 'private', 3000, 'turf', 0), ('WA59', "Rake's Glen", 'private', 1600, 'asphalt', 0), ('0WN0', "Rucilla's Roost", 'private', 1050, 'turf', 0), ('3WA9', 'Sequim hospital helipad', 'private', 40, 'concrete', 0), ('11S', 'Sekiu', 'public', 2997, 'asphalt', 0), ('S18', 'Forks', 'public', 2400, 'asphalt', 0), ('UIL', 'Quillayute', 'public', 4211, 'concrete', 0), ('53WT', 'Forks hospital helipad', 'private', 40, 'asphalt', 0)]


def grids():
    """Echo strength of the ground, and how high whatever stands on it is, on a half-metre grid."""
    if not os.path.exists(CACHE):
        import laspy, requests
        x0, z0, x1, z1 = BOX; W, H = int((x1 - x0) / C), int((z1 - z0) / C); top, lo, s, n = np.full(H * W, -np.inf), np.full(H * W, np.inf), np.zeros(H * W), np.zeros(H * W)
        for row in requests.get(L['base'] + L['index'], timeout=120).text.splitlines()[1:]:
            f, rest = row.split(',', 1); v = [float(q) for q in re.findall(r'-?\d+\.?\d*', rest.replace('np.float64', ''))]
            if not (v[0] < x1 + OX + 2 and v[1] > x0 + OX and v[2] < OY - z0 and v[3] > OY - z1 - 2): continue
            r = requests.get(L['base'] + f.strip(), timeout=600); r.raise_for_status(); q = laspy.read(io.BytesIO(r.content)); print(f, flush=True)
            x, z, y, c = np.asarray(q.x) - OX - DX, OY - np.asarray(q.y) - DZ, np.asarray(q.z), np.asarray(q.classification); m = (x >= x0) & (x < x1) & (z >= z0) & (z < z1) & ~np.isin(c, (7, 18)) & (y < 400); o = ((z[m] - z0) / C).astype(np.int64) * W + ((x[m] - x0) / C).astype(np.int64); g = c[m] == 2
            np.maximum.at(top, o, y[m]); np.minimum.at(lo, o[g], y[m][g]); s += np.bincount(o[g], np.asarray(q.intensity, float)[m][g], H * W); n += np.bincount(o[g], minlength=H * W)
        f = lambda v: np.where(np.isfinite(v), v, np.nan).astype(np.float32).reshape(H, W); os.makedirs(os.path.dirname(CACHE), exist_ok=True)
        with np.errstate(all='ignore'): np.savez(CACHE, top=f(top), lo=f(lo), i=f(s / n))
    g = np.load(CACHE); return g['i'], g['top'], g['lo']


def pavement():
    I, top, lo = grids(); H, W = I.shape; ok = np.isfinite(I)
    near = ndi.distance_transform_edt(~ok, return_distances=False, return_indices=True); full = I[tuple(near)]; v = cv2.medianBlur((full / 256).clip(0, 255).astype(np.uint8), 5); v = cv2.medianBlur(v, 5)
    built = ndi.uniform_filter(ok.astype(np.float32), 9) < .25      # no ground echo: a roof, or black new asphalt, which hardly answers
    g = ndi.gaussian_filter(((v < 158) | built).astype(np.float32), 1.6) > .5; m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round((np.array(FIELD.exterior.coords) - BOX[:2]) / C).astype(np.int32)], 1); g &= m > 0
    g = ndi.binary_opening(g, iterations=4); g = ndi.binary_closing(g, iterations=4); cs, hi = cv2.findContours(g.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); out = []
    P = lambda c: Polygon((c[:, 0].astype(float) + .5) * C + BOX[:2]).buffer(0)
    for k, c in enumerate(cs):
        if hi[0][k][3] >= 0 or len(c) < 20: continue
        q = P(c); h = hi[0][k][2]
        while h >= 0:
            if len(cs[h]) > 20 and P(cs[h]).area > 60: q = q.difference(P(cs[h]))
            h = hi[0][h][0]
        if q.area > 120: out.append(q.simplify(.7))
    return unary_union(out)


def taxiways():
    import pyarrow.dataset as ds, pyarrow.fs as fs, shapely
    from pyproj import Transformer
    T = Transformer.from_crs(4326, 32610, always_xy=True); b = (-123.525, 48.108, -123.478, 48.131); f = lambda k: ds.field('bbox', k)
    d = ds.dataset(f'overturemaps-us-west-2/release/{os.environ.get("RELEASE", "2026-12-16.0")}/theme=base/type=infrastructure/', filesystem=fs.S3FileSystem(anonymous=True, region='us-west-2'), format='parquet'); out = []
    for r in d.to_table(filter=(f('xmin') < b[2]) & (f('xmax') > b[0]) & (f('ymin') < b[3]) & (f('ymax') > b[1]), columns=['class', 'surface', 'geometry']).to_pylist():
        g = shapely.from_wkb(r['geometry'])
        if r['class'] == 'taxiway' and g.geom_type == 'LineString' and r['surface'] != 'gravel': e, n = T.transform(*g.xy); out.append(LineString([(x - OX, OY - y) for x, y in zip(e, n)]))
    return out


def works():
    """Hangars (1) and factories or warehouses (0) round the field: x, z and which, from the building tags and industrial land of OpenStreetMap (data/raw-pa-west, by osm_from_overture.py)."""
    from pyproj import Transformer
    T = Transformer.from_crs(4326, 32610, always_xy=True); raw = [json.load(open(f'data/raw-pa-west/osm_{k}.json'))['elements'] for k in ('buildings', 'ways')]; out = []; at = [{n['id']: (n['lon'], n['lat']) for n in e if n['type'] == 'node'} for e in raw]
    def shape(w, n): e, q = T.transform(*zip(*(n[i] for i in w['nodes']))); return Polygon([(x - OX, OY - y) for x, y in zip(e, q)]).buffer(0)
    land = unary_union([shape(w, at[1]) for w in raw[1] if w.get('tags', {}).get('landuse') == 'industrial' and len(w['nodes']) > 3])
    for w in raw[0]:
        k = w.get('tags', {}); k, name = k.get('building'), k.get('name', '')
        if not k or w['type'] != 'way' or len(w['nodes']) < 4: continue
        g = shape(w, at[0]); c = g.centroid
        if k == 'hangar' or 'Hangar' in name: out.append([round(c.x), round(c.y), 1])
        elif 'Terminal' not in name and (k == 'industrial' or g.area > 250 and land.contains(c)): out.append([round(c.x), round(c.y), 0])
    return out + [[-5095, 211, 1], [-5070, 218, 1]]      # untagged, but in the row of hangars in the aerial photograph


if __name__ == '__main__':
    if '--works' in sys.argv: d = json.load(open('tools/regions/pa-airports.json')); d['works'] = works(); json.dump(d, open('tools/regions/pa-airports.json', 'w'), separators=(',', ':')); sys.exit(print(len(d['works']), 'hangars and works'))
    p = pavement(); t = taxiways(); r = lambda c: [round(v, 1) for q in c for v in q]
    json.dump({'fields': FIELDS, 'works': works(), 'paved': [[r(q.exterior.coords[:-1]), *[r(h.coords[:-1]) for h in q.interiors]] for q in getattr(p, 'geoms', [p])], 'taxi': [r(l.simplify(.15).coords) for l in t]}, open('tools/regions/pa-airports.json', 'w'), separators=(',', ':'))
    print('paved', round(p.area), 'm2 in', len(getattr(p, 'geoms', [p])), 'pieces;', len(t), 'taxiway lines;', os.path.getsize('tools/regions/pa-airports.json'), 'bytes')
