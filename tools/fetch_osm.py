"""OpenStreetMap for the region's box from Overpass (ODbL), as the three files process.py reads:
osm_buildings.json (buildings with their nodes), osm_ways.json (every other way and relation with their nodes) and osm_nodes.json (tagged nodes: trees, shops, entrances, signals, benches).
Run from the region's raw folder, like fetch_gis.py. Files that already exist are kept."""
import requests, json, os, time
from region import W, S, E, N
from fetch_checks import overpass_error

s = requests.Session(); s.headers['User-Agent'] = 'uw-sim-data-fetch/0.1'
U = 'https://overpass-api.de/api/interpreter'; BB = f'{S},{W},{N},{E}'
Q = {
    'osm_buildings.json': f'(way["building"]({BB});relation["building"]({BB}););out body;>;out skel qt;',
    'osm_ways.json': f'(way[!"building"]({BB});relation[!"building"]({BB}););out body;>;out skel qt;',
    'osm_nodes.json': f'node({BB})(if:count_tags()>0);out body;',
}
for f, q in Q.items():
    if os.path.exists(f): continue
    for k in range(5):
        try:
            r = s.post(U, data={'data': '[out:json][timeout:300];' + q}, timeout=400)
            if r.ok:
                j = r.json(); bad = overpass_error(j)
                if not bad: break
                print('overpass', bad, 'retrying', flush=True)
            else: print('overpass', r.status_code, 'retrying', flush=True)
        except Exception as e: print('retry', e, flush=True)
        time.sleep(30 * (k + 1))
    else: raise SystemExit('failed ' + f + ', nothing saved')
    json.dump(j, open(f + '.tmp', 'w', encoding='utf8'), ensure_ascii=False); os.replace(f + '.tmp', f)
    print(f, len(j['elements']), flush=True)
