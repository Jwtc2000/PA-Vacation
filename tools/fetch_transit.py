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
from local_names import localize

MARGIN = 300  # metres kept past the region's edge, so buses drive in from off the map instead of popping up at the edge


def box(xz, w, s, e, n):
    """x0, z0, x1, z1 around the region in the local frame. UTM's grid is turned against north, so the box takes all four corners."""
    c = [xz(lon, lat) for lon in (w, e) for lat in (s, n)]
    return min(p[0] for p in c), min(p[1] for p in c), max(p[0] for p in c), max(p[1] for p in c)


def secs(h):
    """Seconds after midnight of a GTFS time (hours may pass 24), or None when it is empty."""
    h = (h or '').strip()
    if not h: return None
    a, b, c = (int(v) for v in h.split(':')); return a * 3600 + b * 60 + c


def fill(v, dist=None):
    """Fill the gaps (None) in a trip's times, as GTFS allows at stops that are not timepoints: linearly between the timed stops
    either side, by distance along the path where it grows across the gap, else by stop order. Ends past the last timed stop
    keep its time."""
    k = [i for i, t in enumerate(v) if t is not None]
    if not k: raise ValueError('a trip with no times')
    o = list(v)
    for a, b in zip(k, k[1:]):
        for i in range(a + 1, b):
            f = (dist[i] - dist[a]) / (dist[b] - dist[a]) if dist and dist[b] > dist[a] else (i - a) / (b - a)
            o[i] = round(v[a] + (v[b] - v[a]) * min(max(f, 0), 1))
    for i in range(k[0]): o[i] = v[k[0]]
    for i in range(k[-1] + 1, len(v)): o[i] = v[k[-1]]
    return o


def trip_times(L, dist=None):
    """Arrival and departure seconds at each stop of a trip's stop_times rows (in stop order), gaps filled."""
    a = [secs(r.get('arrival_time')) for r in L]; d = [secs(r.get('departure_time')) for r in L]
    arr = fill([x if x is not None else y for x, y in zip(a, d)], dist); dep = fill([y if y is not None else x for x, y in zip(a, d)], dist)
    return arr, [max(x, y) for x, y in zip(arr, dep)]


def first_time(L):
    """The first time a trip's rows give, for ordering trips; trips without any go last."""
    for r in sorted(L, key=lambda r: int(r['stop_sequence'])):
        for k in ('departure_time', 'arrival_time'):
            if secs(r.get(k)) is not None: return secs(r.get(k))
    return 99 * 3600


def num(v):
    """A float from an optional GTFS field, NaN when it is missing or empty."""
    return float(v) if (v or '').strip() else float('nan')


CAR = ('pri', 'sec', 'ter', 'res', 'ser', 'tru')  # road classes in the map's chunks that buses and cars drive


def roads(out, cache={}):
    """The map's drivable street segments, from the region's built chunks beside transit.json (process.py's c/*.json), or [] before the map is built."""
    d = os.path.dirname(out) or '.'
    if d not in cache:
        L = []; c = os.path.join(d, 'c')
        for f in (os.listdir(c) if os.path.isdir(c) else []):
            for r in json.load(open(os.path.join(c, f), encoding='utf8')).get('r', []):
                if r.get('c') in CAR: p = r['p']; L += [((p[i - 2], p[i - 1]), (p[i], p[i + 1])) for i in range(2, len(p), 2)]
        cache[d] = L
    return cache[d]


def lead_in(segs, a, b, reach=30):
    """The way along the streets from beside point a (a stop) to point b (where the path starts): a list of points, or None when either is
    more than reach metres from a street or the streets do not join up."""
    near = [sg for sg in segs if min(sg[0][0], sg[1][0]) < max(a[0], b[0]) + 400 and max(sg[0][0], sg[1][0]) > min(a[0], b[0]) - 400 and min(sg[0][1], sg[1][1]) < max(a[1], b[1]) + 400 and max(sg[0][1], sg[1][1]) > min(a[1], b[1]) - 400]
    def foot(p):
        best = None
        for i, ((ax, az), (bx, bz)) in enumerate(near):
            dx, dz = bx - ax, bz - az; k = min(max(((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz or 1), 0), 1); q = (ax + dx * k, az + dz * k); d = math.hypot(q[0] - p[0], q[1] - p[1])
            if best is None or d < best[0]: best = (d, i, q)
        return best if best and best[0] <= reach else None
    fa, fb = foot(a), foot(b)
    if not fa or not fb: return None
    key = lambda p: (round(p[0], 1), round(p[1], 1)); G = {}
    def edge(p, q): w = math.hypot(p[0] - q[0], p[1] - q[1]); G.setdefault(key(p), []).append((key(q), w)); G.setdefault(key(q), []).append((key(p), w))
    for i, (p, q) in enumerate(near):
        if i == fa[1] or i == fb[1]:
            cut = sorted([f[2] for f in (fa, fb) if f[1] == i], key=lambda r: math.hypot(r[0] - p[0], r[1] - p[1])); P = [p, *cut, q]
            for j in range(1, len(P)): edge(P[j - 1], P[j])
        else: edge(p, q)
    import heapq
    s, t = key(fa[2]), key(fb[2]); dist, prev, h = {s: 0.0}, {}, [(0.0, s)]
    while h:
        d, u = heapq.heappop(h)
        if u == t: break
        if d > dist.get(u, 1e18): continue
        for w, c in G.get(u, []):
            if d + c < dist.get(w, 1e18): dist[w] = d + c; prev[w] = u; heapq.heappush(h, (d + c, w))
    if t not in dist: return None
    L = [t]
    while L[-1] != s: L.append(prev[L[-1]])
    L.reverse()
    if math.hypot(b[0] - L[-1][0], b[1] - L[-1][1]) > .5: L.append(b)
    else: L[-1] = b
    L = [p for i, p in enumerate(L) if i == 0 or math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > .05]
    # a street mapped as two close ways (a split carriageway) can send the way down one and back up the other: drop any point it turns back at
    i = 1
    while i < len(L) - 1:
        (ax, az), (px, pz), (qx, qz) = L[i - 1], L[i], L[i + 1]; u, w = (px - ax, pz - az), (qx - px, qz - pz)
        if u[0] * w[0] + u[1] * w[1] < -.5 * math.hypot(*u) * math.hypot(*w): L.pop(i); i = max(1, i - 1)
        else: i += 1
    return L


def main():
    cfg = R.get('transit')
    if not cfg: sys.exit(f'tools/regions/{NAME}.json has no "transit" key')
    a = argparse.ArgumentParser(); a.add_argument('--zip'); a.add_argument('--out', default=os.path.join(R.get('out', f'public/data-{NAME}'), 'transit.json')); o = a.parse_args()
    raw = open(o.zip, 'rb').read() if o.zip else urllib.request.urlopen(cfg['gtfs'], timeout=60).read()
    zf = zipfile.ZipFile(io.BytesIO(raw))
    rd = lambda f: list(csv.DictReader(io.TextIOWrapper(zf.open(f), "utf-8-sig"))) if f in zf.namelist() else []

    T = Transformer.from_crs(4326, 32610, always_xy=True)
    def xz(lon, lat): e, n = T.transform(float(lon), float(lat)); return e - OX, -(n - OY)
    x0, z0, x1, z1 = box(xz, W, S, E, N)  # the region in the local frame
    inside = lambda x, z, m=0: x0 - m <= x <= x1 + m and z0 - m <= z <= z1 + m

    # paths: local points and metres along the whole path, plus the feed's own distance units for matching stops
    shp = {}
    for r in rd('shapes.txt'): shp.setdefault(r['shape_id'], []).append((int(r['shape_pt_sequence']), num(r.get('shape_dist_traveled')), *xz(r['shape_pt_lon'], r['shape_pt_lat'])))
    paths = {}
    for k, L in shp.items():
        L.sort(); m = [0.0]
        for i in range(1, len(L)): m.append(m[-1] + math.hypot(L[i][2] - L[i - 1][2], L[i][3] - L[i - 1][3]))
        if any(inside(p[2], p[3], MARGIN) for p in L): paths[k] = {'pts': [(p[2], p[3]) for p in L], 'm': m, 'feed': [p[1] for p in L]}

    stops = {r['stop_id']: (r['stop_name'].strip(), *xz(r['stop_lon'], r['stop_lat'])) for r in rd('stops.txt')}
    trips = {t['trip_id']: t for t in rd('trips.txt') if t.get('shape_id') in paths}
    st = {}
    for r in rd('stop_times.txt'):
        if r['trip_id'] in trips: st.setdefault(r['trip_id'], []).append(r)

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
    for tid in sorted(trips, key=lambda t: (trips[t]['route_id'], trips[t]['service_id'], first_time(st.get(t, [])))):
        L = sorted(st.get(tid, []), key=lambda r: int(r['stop_sequence']))
        if len(L) < 2: continue
        t = trips[tid]; key = (t['shape_id'], tuple(r['stop_id'] for r in L))
        P = pats_by_route.setdefault(t['route_id'], {})
        if key not in P:
            p = paths[t['shape_id']]; lo = 0.0; ss = []
            for r in L:
                n, x, z = stops[r['stop_id']]; d = along(p, x, z, num(r.get('shape_dist_traveled')), lo); lo = d; ss.append([stop_index(r['stop_id']), round(d, 1)])
            if all(s[0] < 0 for s in ss) and not any(inside(x, z) for x, z in p['pts']): P[key] = None; continue
            P[key] = {'i': len([v for v in P.values() if v]), 'dir': int(t.get('direction_id') or 0), 'sign': (t.get('trip_headsign') or '').strip() or stops[L[-1]['stop_id']][0], 'shape': t['shape_id'], 'stops': ss, 'trips': []}
        if P[key] is None: continue
        try: arr, times = trip_times(L, [v[1] for v in P[key]['stops']])
        except ValueError: print('skipping trip', tid, 'with no times'); continue
        P[key]['trips'].append([t['service_id'], times[0], [a - times[0] for a in arr], [d - a for a, d in zip(arr, times)], t.get('block_id', '')])

    for rid, P in pats_by_route.items():
        pats = [v for v in P.values() if v]
        if not pats: continue
        r = routes[rid]; R0 = {'id': rid, 'n': (r.get('route_short_name') or '').strip(), 'name': localize((r.get('route_long_name') or '').strip()), 'color': '#' + (r.get('route_color') or '1f4e8c').strip().lower(), 'text': '#' + (r.get('route_text_color') or 'ffffff').strip().lower(), 'pats': []}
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
            # and a path that starts short of its first stop (route 26's short West Side trips: the shape starts at West 16th, the first stop is
            # Lauridsen & C, 137 m north) is drawn back along the map's streets to beside the stop, so the bus waits at its flag; every distance on it
            # moves along by the lead-in. Within 25 m (along()'s own "at the stop") the bus already waits at the stop, as at Gateway's bays.
            fid = v['stops'][0][0]
            if fid >= 0 and runs and v['stops'][0][1] <= 1 and runs[0]['s'][0] <= 1:
                b = (runs[0]['p'][0], runs[0]['p'][1]); sx, sz = on_map[fid][2], on_map[fid][3]
                if math.hypot(sx - b[0], sz - b[1]) > 25:
                    lead = lead_in(roads(o.out), (sx, sz), b) or [(sx, sz), b]; g = 0.0; SS = [0.0]
                    for i in range(1, len(lead)): g += math.hypot(lead[i][0] - lead[i - 1][0], lead[i][1] - lead[i - 1][1]); SS.append(round(g, 1))
                    g = round(g, 1)
                    for r in runs: r['s'] = [round(q + g, 1) for q in r['s']]
                    runs[0]['s'][:1] = SS; runs[0]['p'][:2] = [round(c, 1) for p in lead for c in p]; L0 += g
                    for q in v['stops'][1:]: q[1] = round(q[1] + g, 1)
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
