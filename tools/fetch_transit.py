"""Bus routes and timetables for a region, from the transit agency's public GTFS feed. Writes transit.json for the game.

Set REGION (see region.py); the region's file needs a "transit" key:
  "transit": {"gtfs": "<zip url>", "name": "<parody agency name for signs>", "real": "<agency the data comes from>"}

    REGION=pa python tools/fetch_transit.py [--zip feed.zip] [--out public/data-pa/transit.json]

Run it after process.py, which empties the region's output folder.

Only routes that pass through the region (with a small margin) are kept. For each route: its colour, its patterns
(one per distinct path and stop list) and every trip's times at the stops of its pattern. Paths are clipped to the
region but keep their distance along the whole path, so a bus can be placed by interpolating its times.

Local frame as everywhere: x = easting - OX, z = -(northing - OY), metres, UTM 10N."""
import argparse, bisect, csv, io, json, math, os, sys, urllib.request, zipfile
from pyproj import Transformer
from region import NAME, R, W, S, E, N, OX, OY

MARGIN = 300  # metres kept past the region's edge, so buses drive in from off the map instead of popping up at the edge


def main():
    cfg = R.get('transit')
    if not cfg: sys.exit(f'tools/regions/{NAME}.json has no "transit" key')
    a = argparse.ArgumentParser(); a.add_argument('--zip'); a.add_argument('--out', default=os.path.join(R.get('out', f'public/data-{NAME}'), 'transit.json')); o = a.parse_args()
    raw = open(o.zip, 'rb').read() if o.zip else urllib.request.urlopen(cfg['gtfs'], timeout=60).read()
    zf = zipfile.ZipFile(io.BytesIO(raw))
    rd = lambda f: list(csv.DictReader(io.TextIOWrapper(zf.open(f), "utf-8-sig"))) if f in zf.namelist() else []

    T = Transformer.from_crs(4326, 32610, always_xy=True)
    def xz(lon, lat): e, n = T.transform(float(lon), float(lat)); return e - OX, -(n - OY)
    x0, z1 = xz(W, S); x1, z0 = xz(E, N)  # the region in the local frame
    inside = lambda x, z, m=0: x0 - m <= x <= x1 + m and z0 - m <= z <= z1 + m

    # paths: local points and metres along the whole path, plus the feed's own distance units for matching stops
    shp = {}
    for r in rd('shapes.txt'): shp.setdefault(r['shape_id'], []).append((int(r['shape_pt_sequence']), float(r['shape_dist_traveled'] or 'nan'), *xz(r['shape_pt_lon'], r['shape_pt_lat'])))
    paths = {}
    for k, L in shp.items():
        L.sort(); m = [0.0]
        for i in range(1, len(L)): m.append(m[-1] + math.hypot(L[i][2] - L[i - 1][2], L[i][3] - L[i - 1][3]))
        if any(inside(p[2], p[3], MARGIN) for p in L): paths[k] = {'pts': [(p[2], p[3]) for p in L], 'm': m, 'feed': [p[1] for p in L]}

    stops = {r['stop_id']: (r['stop_name'].strip(), *xz(r['stop_lon'], r['stop_lat'])) for r in rd('stops.txt')}
    trips = {t['trip_id']: t for t in rd('trips.txt') if t['shape_id'] in paths}
    st = {}
    for r in rd('stop_times.txt'):
        if r['trip_id'] in trips: st.setdefault(r['trip_id'], []).append(r)

    def secs(h):
        a, b, c = (int(v) for v in h.split(':')); return a * 3600 + b * 60 + c

    def pos(p, m):
        """Local point at metres m along path p."""
        i = min(max(bisect.bisect_left(p['m'], m), 1), len(p['m']) - 1); k = (m - p['m'][i - 1]) / ((p['m'][i] - p['m'][i - 1]) or 1)
        (ax, az), (bx, bz) = p['pts'][i - 1], p['pts'][i]; return ax + (bx - ax) * k, az + (bz - az) * k

    def along(p, x, z, feed, lo):
        """Metres along path p of a stop, never before lo. The feed's own distance when it puts the stop on the path;
        otherwise the first pass within 25 m of the stop, or failing that the nearest point."""
        f = p['feed']
        if feed == feed and not any(v != v for v in f):  # no NaN
            i = min(max(bisect.bisect_left(f, feed), 1), len(f) - 1); k = (feed - f[i - 1]) / ((f[i] - f[i - 1]) or 1)
            m = p['m'][i - 1] + k * (p['m'][i] - p['m'][i - 1]); q = pos(p, m)
            if m >= lo - 1 and math.hypot(q[0] - x, q[1] - z) < 25: return max(m, lo)
        best, bd = lo, 1e18; P = p['pts']
        for i in range(1, len(P)):
            if p['m'][i] < lo: continue
            (ax, az), (bx, bz) = P[i - 1], P[i]; dx, dz = bx - ax, bz - az; l2 = dx * dx + dz * dz or 1
            k = min(max(((x - ax) * dx + (z - az) * dz) / l2, 0), 1); d = math.hypot(ax + dx * k - x, az + dz * k - z)
            m = max(lo, p['m'][i - 1] + k * (p['m'][i] - p['m'][i - 1]))
            if d < bd - 1e-6: bd, best = d, m
            elif bd < 25 and d > 60: break  # left the stop behind after passing close by: keep that first pass
        return best

    # stops on the map get an index; off-map stops are only a distance and a time
    on_map, sidx = [], {}
    def stop_index(sid):
        n, x, z = stops[sid]
        if not inside(x, z): return -1
        if sid not in sidx: sidx[sid] = len(on_map); on_map.append([sid, n, round(x, 1), round(z, 1)])
        return sidx[sid]

    routes = {r['route_id']: r for r in rd('routes.txt')}
    out_routes, pats_by_route = {}, {}
    for tid in sorted(trips, key=lambda t: (trips[t]['route_id'], trips[t]['service_id'], secs(min(st.get(t, [{'departure_time': '99:00:00'}]), key=lambda r: int(r['stop_sequence']))['departure_time']))):
        L = sorted(st.get(tid, []), key=lambda r: int(r['stop_sequence']))
        if len(L) < 2: continue
        t = trips[tid]; key = (t['shape_id'], tuple(r['stop_id'] for r in L))
        P = pats_by_route.setdefault(t['route_id'], {})
        if key not in P:
            p = paths[t['shape_id']]; lo = 0.0; ss = []
            for r in L:
                n, x, z = stops[r['stop_id']]; d = along(p, x, z, float(r['shape_dist_traveled'] or 'nan'), lo); lo = d; ss.append([stop_index(r['stop_id']), round(d, 1)])
            if all(s[0] < 0 for s in ss) and not any(inside(x, z) for x, z in p['pts']): P[key] = None; continue
            P[key] = {'i': len([v for v in P.values() if v]), 'dir': int(t['direction_id'] or 0), 'sign': t['trip_headsign'].strip() or stops[L[-1]['stop_id']][0], 'shape': t['shape_id'], 'stops': ss, 'trips': []}
        if P[key] is None: continue
        times = [secs(r['departure_time'] or r['arrival_time']) for r in L]
        arr = [secs(r['arrival_time'] or r['departure_time']) for r in L]
        P[key]['trips'].append([t['service_id'], times[0], [a - times[0] for a in arr], [d - a for a, d in zip(arr, times)], t.get('block_id', '')])

    for rid, P in pats_by_route.items():
        pats = [v for v in P.values() if v]
        if not pats: continue
        r = routes[rid]; R0 = {'id': rid, 'n': r['route_short_name'].strip(), 'name': r['route_long_name'].strip(), 'color': '#' + (r['route_color'] or '1f4e8c').lower(), 'text': '#' + (r['route_text_color'] or 'ffffff').lower(), 'pats': []}
        for v in sorted(pats, key=lambda v: v['i']):
            p = paths[v['shape']]; runs, cur = [], None
            for (x, z), m in zip(p['pts'], p['m']):
                if inside(x, z, MARGIN):
                    if cur is None: cur = {'s': [], 'p': []}; runs.append(cur)
                    cur['s'].append(round(m, 1)); cur['p'] += [round(x, 1), round(z, 1)]
                else: cur = None
            # one timetable per trip: start time, then offsets (arrival) and waits (departure - arrival) per stop, only when they differ from the first trip
            # a path that stops short of its last stop (the bus bay at a transit centre) is drawn on to the stop
            L0 = p['m'][-1]; sid = v['stops'][-1][0]
            if sid >= 0 and runs and v['stops'][-1][1] >= L0 - 1:
                ex, ez = p['pts'][-1]; sx, sz = on_map[sid][2], on_map[sid][3]; g = math.hypot(sx - ex, sz - ez)
                if g > 5: L0 += g; runs[-1]['s'].append(round(L0, 1)); runs[-1]['p'] += [sx, sz]; v['stops'][-1][1] = round(L0, 1)
            if runs and sid >= 0: runs[-1]['s'][-1] = max(runs[-1]['s'][-1], v['stops'][-1][1])  # rounding never leaves the last stop past the end
            R0['pats'].append({'dir': v['dir'], 'sign': v['sign'], 'len': round(L0, 1), 'runs': runs, 'stops': v['stops'], 'trips': [[s, t0, off, wait, blk] for s, t0, off, wait, blk in v['trips']]})
        out_routes[rid] = R0

    svc = {}
    for c in rd('calendar.txt'): svc[c['service_id']] = {'days': [int(c[d]) for d in ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')], 'from': c['start_date'], 'to': c['end_date'], 'add': [], 'drop': []}
    for c in rd('calendar_dates.txt'):
        s = svc.setdefault(c['service_id'], {'days': [0] * 7, 'from': '99999999', 'to': '00000000', 'add': [], 'drop': []}); s['add' if c['exception_type'] == '1' else 'drop'].append(c['date'])
    used = {t[0] for r in out_routes.values() for p in r['pats'] for t in p['trips']}
    ag = (rd('agency.txt') or [{}])[0]; fi = (rd('feed_info.txt') or [{}])[0]
    doc = {'agency': cfg['name'], 'source': {'agency': cfg.get('real', ag.get('agency_name', '')), 'feed': cfg['gtfs'], 'version': fi.get('feed_version', ''), 'valid': [fi.get('feed_start_date', ''), fi.get('feed_end_date', '')]},
           'tz': ag.get('agency_timezone', 'America/Los_Angeles'), 'services': {k: v for k, v in svc.items() if k in used}, 'stops': on_map,
           'routes': sorted(out_routes.values(), key=lambda r: (len(r['n']), r['n']))}
    os.makedirs(os.path.dirname(o.out) or '.', exist_ok=True)
    json.dump(doc, open(o.out, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
    nt = sum(len(p['trips']) for r in doc['routes'] for p in r['pats'])
    print(f"{o.out}: {len(doc['routes'])} routes, {sum(len(r['pats']) for r in doc['routes'])} patterns, {nt} trips, {len(on_map)} stops on the map, {os.path.getsize(o.out) // 1024} KB")


if __name__ == '__main__':
    main()
