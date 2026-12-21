"""Offline tests for the map tools' region, download and GTFS checks. No network.
Run from anywhere: python3 -I tools/tests/test_fetch_checks.py"""
import io, json, os, subprocess, sys, tempfile

TOOLS = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ROOT = os.path.dirname(TOOLS)
os.environ['REGION_ANY_DIR'] = '1'; os.environ.pop('ALLOW_HOLES', None); os.environ.pop('REGION', None)
sys.path.insert(0, TOOLS)
import region, fetch_checks  # noqa: E402

fails = 0


def check(name, ok):
    global fails
    print('ok   ' if ok else 'FAIL ', name); fails += not ok


def exits(f, *a):
    try: f(*a)
    except SystemExit as e: return e.code not in (None, 0)
    return False


# region folder check
check('uw from data/raw', region.check_dir('/x/data/raw', 'fetch_gis.py') is None)
check('uw refuses data/raw-pa', region.check_dir('/x/data/raw-pa', 'fetch_gis.py') is not None)
check('root script from the project folder', region.check_dir(ROOT, 'make_surround.py') is None)
check('root script refuses a raw folder', region.check_dir('/x/data/raw', 'fetch_transit.py') is not None)


def run(cwd, region_name, any_dir=False):
    env = {k: v for k, v in os.environ.items() if k not in ('REGION_ANY_DIR', 'REGION')}
    if region_name: env['REGION'] = region_name
    if any_dir: env['REGION_ANY_DIR'] = '1'
    return subprocess.run([sys.executable, '-I', '-c', f'import sys; sys.path.insert(0, {TOOLS!r}); import region'], cwd=cwd, env=env, capture_output=True, text=True)


with tempfile.TemporaryDirectory() as d:
    for n in ('raw', 'raw-pa'): os.makedirs(os.path.join(d, n))
    check('import in data/raw with REGION unset', run(os.path.join(d, 'raw'), None).returncode == 0)
    r = run(os.path.join(d, 'raw'), 'pa'); check('REGION=pa in data/raw exits non-zero with a message', r.returncode != 0 and 'raw-pa' in r.stderr)
    check('REGION=pa in data/raw-pa', run(os.path.join(d, 'raw-pa'), 'pa').returncode == 0)
    check('REGION_ANY_DIR=1 skips the check', run(os.path.join(d, 'raw'), 'pa', True).returncode == 0)
    # extent.json
    os.chdir(d); ex = {'x0': 0, 'y0': 0, 'x1': 10, 'y1': 10}
    check('no extent.json is fine', not exits(fetch_checks.check_extent, ex))
    json.dump(ex, open('extent.json', 'w')); check('matching extent.json is fine', not exits(fetch_checks.check_extent, ex))
    check('other extent.json stops', exits(fetch_checks.check_extent, dict(ex, x1=20)))
    os.chdir(ROOT)

# holes
check('no failures', not exits(fetch_checks.holes, 'tiles', []))
check('failures stop', exits(fetch_checks.holes, 'tiles', ['a', 'b']))
os.environ['ALLOW_HOLES'] = '1'; check('ALLOW_HOLES=1 goes on', not exits(fetch_checks.holes, 'tiles', ['a'])); del os.environ['ALLOW_HOLES']

# Overpass remarks
check('overpass ok', fetch_checks.overpass_error({'elements': []}) is None)
check('overpass timeout remark', fetch_checks.overpass_error({'elements': [], 'remark': 'runtime error: Query timed out in "query" at line 1 after 301 seconds.'}) is not None)
check('overpass without elements', fetch_checks.overpass_error({'remark': 'x'}) is not None)


# get_tile with a fake session
class Resp:
    def __init__(s, code, body=b'x'): s.status_code, s.body = code, body
    def raise_for_status(s):
        if s.status_code >= 400: raise RuntimeError(f'HTTP {s.status_code}')
    def iter_content(s, n): yield s.body


class Sess:
    def __init__(s, codes): s.codes = list(codes)
    def get(s, *a, **k): return Resp(s.codes.pop(0))


with tempfile.TemporaryDirectory() as d:
    f = os.path.join(d, 't')
    check('tile 404', fetch_checks.get_tile(Sess([404]), 'u', f, wait=0) == '404')
    check('tile retried then fetched', fetch_checks.get_tile(Sess([503, 200]), 'u', f, wait=0) is None and os.path.exists(f))
    check('tile failing every time', fetch_checks.get_tile(Sess([500] * 4), 'u', f + '2', wait=0) not in (None, '404') and not os.path.exists(f + '2'))

# fetch_transit
try:
    import pyproj  # noqa: F401
    import fetch_transit as ft
except ImportError as e:
    print('skip  fetch_transit tests:', e); ft = None
if ft:
    from pyproj import Transformer
    T = Transformer.from_crs(4326, 32610, always_xy=True); OX, OY = 0, 0
    def xz(lon, lat): e, n = T.transform(lon, lat); return e - OX, -(n - OY)
    w, s, e, n = -123.47, 48.10, -123.40, 48.13
    x0, z0, x1, z1 = ft.box(xz, w, s, e, n)
    corners = [xz(a, b) for a in (w, e) for b in (s, n)]
    check('box holds all four corners', all(x0 <= x <= x1 and z0 <= z <= z1 for x, z in corners))
    # the old two-corner box cut off a strip at an edge west of the zone's central meridian
    ox0, oz1 = xz(w, s); ox1, oz0 = xz(e, n)
    check('box wider than the two-corner one', z0 < oz0 or z1 > oz1 or x0 < ox0 or x1 > ox1)
    check('secs', ft.secs('25:01:02') == 90062 and ft.secs('') is None and ft.secs(None) is None and ft.secs(' 8:00:00') == 28800)
    check('fill by order', ft.fill([0, None, None, 300]) == [0, 100, 200, 300])
    check('fill by distance', ft.fill([0, None, 400], [0, 300, 400]) == [0, 300, 400])
    check('fill ends', ft.fill([None, 60, None]) == [60, 60, 60])
    check('fill flat distance falls back to order', ft.fill([0, None, 100], [5, 5, 5]) == [0, 50, 100])
    rows = [{'stop_sequence': '1', 'arrival_time': '08:00:00', 'departure_time': '08:00:00'},
            {'stop_sequence': '2', 'arrival_time': '', 'departure_time': ''},
            {'stop_sequence': '3', 'arrival_time': '08:10:00', 'departure_time': '08:11:00'},
            {'stop_sequence': '4', 'departure_time': '08:20:00'}]
    arr, dep = ft.trip_times(rows, [0, 500, 1000, 2000])
    check('trip times with an untimed stop', arr == [28800, 29100, 29400, 30000] and dep == [28800, 29130, 29460, 30000])
    check('first time skips empty rows', ft.first_time([{'stop_sequence': '2', 'departure_time': '09:00:00'}, {'stop_sequence': '1', 'departure_time': '', 'arrival_time': '08:59:00'}]) == 8 * 3600 + 59 * 60)
    check('num', ft.num(None) != ft.num(None) and ft.num('') != ft.num('') and ft.num('1.5') == 1.5)

    # a whole feed without the optional columns, and a stop with no times, through main() from the project folder
    import zipfile
    def csvs(rows): return '\n'.join(','.join(r) for r in rows) + '\n'
    feed = {'stops.txt': [['stop_id', 'stop_name', 'stop_lat', 'stop_lon'], ['A', 'First', '48.115', '-123.44'], ['B', 'Middle', '48.115', '-123.43'], ['C', 'Last', '48.115', '-123.42']],
            'routes.txt': [['route_id', 'route_short_name', 'route_long_name', 'route_type'], ['r1', '10', 'Test', '3']],
            'trips.txt': [['route_id', 'service_id', 'trip_id', 'shape_id'], ['r1', 'wk', 't1', 's1']],
            'shapes.txt': [['shape_id', 'shape_pt_lat', 'shape_pt_lon', 'shape_pt_sequence'], ['s1', '48.115', '-123.44', '1'], ['s1', '48.115', '-123.42', '2']],
            'stop_times.txt': [['trip_id', 'arrival_time', 'departure_time', 'stop_id', 'stop_sequence'], ['t1', '08:00:00', '08:00:00', 'A', '1'], ['t1', '', '', 'B', '2'], ['t1', '08:10:00', '08:10:00', 'C', '3']],
            'calendar.txt': [['service_id', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'start_date', 'end_date'], ['wk', '1', '1', '1', '1', '1', '0', '0', '20260101', '20261231']]}
    with tempfile.TemporaryDirectory() as d:
        z = os.path.join(d, 'feed.zip'); out = os.path.join(d, 'transit.json')
        with zipfile.ZipFile(z, 'w') as q:
            for k, v in feed.items(): q.writestr(k, csvs(v))
        env = {k: v for k, v in os.environ.items() if k != 'REGION_ANY_DIR'}; env['REGION'] = 'pa'
        r = subprocess.run([sys.executable, os.path.join(TOOLS, 'fetch_transit.py'), '--zip', z, '--out', out], cwd=ROOT, env=env, capture_output=True, text=True)
        ok = r.returncode == 0
        if ok:
            j = json.load(open(out)); t = j['routes'][0]['pats'][0]['trips'][0]
            ok = len(j['stops']) == 3 and t[1] == 28800 and abs(t[2][1] - 300) < 15 and t[2][2] == 600 and j['routes'][0]['pats'][0]['dir'] == 0
        check('fetch_transit on a feed without optional columns', ok)
        if not ok: print(r.stdout, r.stderr)

print('failed' if fails else 'all passed', fails or '')
sys.exit(1 if fails else 0)
