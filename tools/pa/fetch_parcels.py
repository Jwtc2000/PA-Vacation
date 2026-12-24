"""What each piece of land in Port Angeles is used for, by the county assessor: the state's parcel layer (Washington Technology Solutions and
the counties), as parcels.json for land_use.py. Only outlines and the use codes are asked for: no parcel numbers, addresses, owners or values.
Run from data/raw-pa.   REGION=pa python ../../tools/pa/fetch_parcels.py"""
import json, os, sys, time, requests
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from pyproj import Transformer
from region import W, S, E, N, OX, OY

U = 'https://services.arcgis.com/jsIt88o09Q0r1j8h/arcgis/rest/services/Current_Parcels/FeatureServer/0/query'; T = Transformer.from_crs(4326, 32610, always_xy=True)


def ask(**q):
    for k in range(4):
        try:
            j = requests.post(U, data=dict(f='json', **q), timeout=90).json()
            if 'error' not in j: return j
            err = j['error']
        except Exception as e: err = e
        time.sleep(2 * (k + 1))
    raise SystemExit(f'parcels: {err}')


def xy(p): x, y = T.transform(*p[:2]); return [round(x - OX, 2), round(OY - y, 2)]


if __name__ == '__main__':
    box = dict(geometry=f'{W},{S},{E},{N}', geometryType='esriGeometryEnvelope', inSR=4326, spatialRel='esriSpatialRelIntersects', where="FIPS_NR = '009'"); ids = sorted(ask(returnIdsOnly='true', **box).get('objectIds') or []); out = []
    if not ids: raise SystemExit('parcels: none found')
    for i in range(0, len(ids), 500):
        for f in ask(objectIds=','.join(map(str, ids[i:i + 500])), outFields='LANDUSE_CD', outSR=4326)['features']:
            r = (f.get('geometry') or {}).get('rings')
            if r: out.append(dict(u=f['attributes']['LANDUSE_CD'], r=[[xy(p) for p in q] for q in r]))
    json.dump(out, open('parcels.json', 'w')); print('parcels', len(out))
