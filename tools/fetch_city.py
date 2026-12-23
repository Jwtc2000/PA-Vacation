"""The City of Port Angeles's own map layers (public ArcGIS server), as city.json for place_city.py: buildings, sidewalks,
kerb lines, street surfaces, street lights and utility poles. Only shapes and the few type fields below are asked for: no names, addresses,
meters, accounts or notes. Layers the city publishes without their shapes (hydrants, fences) are left alone. Run from the region's raw folder, like fetch_gis.py. The server and layers come from the region file's `city` entry."""
import json, concurrent.futures as cf, time, requests
from pyproj import Transformer
from region import W, S, E, N, OX, OY, R

C = R['city']; DX, DZ = R.get('lidar_shift', (0, 0)); s = requests.Session(); s.headers['User-Agent'] = 'uw-sim-data-fetch/0.1'
T = Transformer.from_crs(4326, 26910, always_xy=True); a, b = T.transform(W, S), T.transform(E, N)
inside = lambda g: any(a[0] < p[0] < b[0] and a[1] < p[1] < b[1] for p in ([(g['x'], g['y'])] if 'x' in g else [p for r in g.get('rings') or g.get('paths') or [] for p in r]))   # some layers answer nothing to a box
xy = lambda p: [round(p[0] - OX - DX, 2), round(OY - p[1] - DZ, 2)]   # NAD83, as the lidar is, into the map's own frame


def ask(u, **q):
    for k in range(4):
        try:
            j = s.post(u, data=dict(f='json', **q), timeout=60).json()
            if 'error' not in j: return j
            err = j['error']
        except Exception as e: err = e
        time.sleep(2 * (k + 1))
    raise SystemExit(f'{u}: {err}')


def layer(kv):
    name, (path, fields) = kv; u = f"{C['server']}/{path}/query"; ids = sorted(ask(u, where='1=1', returnIdsOnly='true').get('objectIds') or []); out = []
    for i in range(0, len(ids), 1000):
        for f in ask(u, objectIds=','.join(map(str, ids[i:i + 1000])), outFields=','.join(fields) or 'OBJECTID', outSR=26910)['features']:
            g = f.get('geometry') or {}; t = {k: f['attributes'].get(k) for k in fields}
            if g.get('x', 0) in (None, 'NaN') or not inside(g): continue
            if 'x' in g: out.append(dict(t=t, p=[xy((g['x'], g['y']))]))
            elif 'rings' in g: out.append(dict(t=t, r=[[xy(p) for p in r] for r in g['rings']]))
            elif 'paths' in g: out += [dict(t=t, p=[xy(p) for p in r]) for r in g['paths'] if len(r) > 1]
    return name, out


if __name__ == '__main__':
    with cf.ThreadPoolExecutor(3) as p: D = dict(p.map(layer, C['layers'].items()))
    json.dump(D, open('city.json', 'w')); print('city', {k: len(v) for k, v in D.items()})
