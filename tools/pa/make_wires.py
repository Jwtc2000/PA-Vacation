"""Strings the overhead wires between the utility poles of Port Angeles, from the city's own maps, as public/data-pa/wires.json for
src/regions/pa/wires.ts: 69 kV lines, the 12 kV lines along the alleys with their neutral, the 240 V lines, the drops to houses, the
transformers that hang on poles and the guy wires that hold poles up. Only shapes and types are used, nothing about who is connected.
Run from the repository root after tools/place_city.py has stood the poles (it writes no chunks, so it is safe to repeat):
    python tools/pa/make_wires.py          needs data/raw-pa/city.json, from REGION=pa python ../../tools/fetch_city.py in that folder

The city draws lines as a schematic: they hop over the symbols of other lines and stop short of them, up to about 6 m from the pole.
So a line here is the list of poles it passes, in order, and each wire runs straight from pole to pole."""
import collections, glob, json, math
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree

OUT = 'public/data-pa'; NEAR = 6; ON = 1.2          # how far from its pole a line may be drawn, and how near counts as touching
LONG = {'t': 330, 'p': 160, 's': 75, 'd': 60}   # the longest believable span of each kind, in metres; more than this is a gap in the record
n = collections.Counter(); live = lambda q: (q['t'].get('Status') or q['t'].get('LifeCycleStatus') or 'Active') == 'Active'



def main():
    M = json.load(open(OUT + '/world.json', encoding='utf8')); H = np.fromfile(OUT + '/terrain.bin', '<u2').reshape(M['h'], M['w'])
    ground = lambda x, z: float(H[min(max(int((z - M['z0']) / M['cell']), 0), M['h'] - 1), min(max(int((x - M['x0']) / M['cell']), 0), M['w'] - 1)]) * M['hs'] + M['hmin']
    out = M['outer']; HO = np.fromfile(OUT + '/outer.bin', '<u2').reshape(out['h'], out['w']); fine = ground
    def ground(x, z):      # the districts of join_districts.py lie outside the town's own ground
        if M['x0'] < x < M['x0'] + M['w'] * M['cell'] and M['z0'] < z < M['z0'] + M['h'] * M['cell']: return fine(x, z)
        return float(HO[min(max(int((z - out['z0']) / out['cell']), 0), out['h'] - 1), min(max(int((x - out['x0']) / out['cell']), 0), out['w'] - 1)]) * out['hs'] + out['hmin']
    D = json.load(open('data/raw-pa/city.json', encoding='utf8'))
    for f in sorted(glob.glob('data/raw-pa-*/city.json')):
        for k, l in json.load(open(f, encoding='utf8')).items(): seen = {json.dumps(q) for q in D[k]}; D[k] += [q for q in l if json.dumps(q) not in seen]
    P = []; B = {}; tar = []
    for f in sorted(glob.glob(OUT + '/c/*.json')):
        c = json.load(open(f, encoding='utf8')); P += [(p[1], p[2], p[3], p[0] == 'polelamp') for p in c.get('p', []) if p[0] in ('pole', 'polelamp')]
        for b in c.get('b', []): B[b['i']] = b
        tar += [LineString(list(zip(r['p'][::2], r['p'][1::2]))).buffer(r['w'] / 2) for r in c.get('r', []) if r['c'] not in ('foo', 'pat', 'ste', 'ped', 'cyc')]
    P = sorted(set(P)); G = [Point(p[:2]) for p in P]; TG = STRtree(G); TR = STRtree(tar); B = list(B.values()); S = [Polygon(list(zip(b['p'][::2], b['p'][1::2]))).buffer(0) for b in B]; TS = STRtree(S)

    # where the city has each pole, and which of ours it became: place_city.py moves some to the kerb and leaves out those with no room
    raw = [Point(q['p']) for q in D['pole']]; pairs = sorted((G[j].distance(r), i, int(j)) for i, r in enumerate(raw) for j in TG.query(r.buffer(5))); ours = {}; taken = set()
    for d, i, j in pairs:
        if i not in ours and j not in taken and d <= 5: ours[i] = j; taken.add(j)
    n['poles with no room here, wires go past'] = sum(i not in ours for i in range(len(raw))); G += [raw[i] for i in range(len(raw)) if i not in ours]; k = len(P)
    for i in range(len(raw)):
        if i not in ours: ours[i] = k; k += 1        # numbers past our own poles: taken out again below
    R = raw; T = STRtree(R); game = lambda k: ours[k]

    def run(l):
        """The poles a drawn line passes, in order: those on it, those inside one of its hops, and the one each end stops short of."""
        o = {}
        for k in T.query(l.buffer(NEAR), predicate='intersects'):
            s = l.project(R[k]); hop = LineString([l.interpolate(max(s - 8, 0)), l.interpolate(min(s + 8, l.length))])
            if min(l.distance(R[k]), hop.distance(R[k])) < ON: o[int(k)] = s
        for s in (0, l.length):
            p = l.interpolate(s); k = int(T.nearest(p))
            if R[k].distance(p) <= NEAR and not any(R[j].distance(p) <= NEAR for j in o): o[k] = s
        return [game(k) for k in sorted(o, key=o.get)]

    E = {}      # wires between two poles: which kinds hang there
    def join(a, b, kind, v):
        d = G[a].distance(G[b])
        if a == b or d < 1.5: return
        if d > LONG[kind]: n['too long: ' + kind] += 1; return
        e = E.setdefault((min(a, b), max(a, b)), {}); e[kind] = max(e.get(kind, 0), v)
    for name, kind in (('line69', 't'), ('line12', 'p')):
        for q in D[name]:
            if not live(q) or q['t'].get('OhUg') == 'U/G': continue
            r = run(LineString(q['p'])); v = 3 if kind == 't' or q['t'].get('Phasing') in ('2', '3') else 1
            for a, b in zip(r, r[1:]): join(a, b, kind, v)
    drops = {}; gone = lambda j: j >= len(P)
    for q in D['line240']:
        if not live(q) or q['t'].get('OhUg') != 'O/H': continue
        l = LineString(q['p']); r = run(l)
        for a, b in zip(r, r[1:]): join(a, b, 's', 1)
        if not r: n['240 V line with no pole'] += 1; continue
        for end, j in [] if gone(r[0]) or gone(r[-1]) else ((l.coords[0], r[0]), (l.coords[-1], r[-1])):
            p = Point(end)
            if R[T.nearest(p)].distance(p) <= NEAR: continue
            k = int(TS.nearest(p)); b = B[k]
            if S[k].distance(p) > 3 or S[k].distance(G[j]) < 2: n['drop to no building'] += 1; continue
            w = LineString([G[j], S[k].representative_point() if S[k].distance(p) > 0 else p]).intersection(S[k].exterior)
            if w.is_empty: continue
            c = min(getattr(w, 'geoms', [w]), key=lambda g: g.distance(G[j])).coords[0]; d = G[j].distance(Point(c)); y = b['g'] + min(max(b['e'] - .15, 2.9), 7.2)
            if d > LONG['d']: n['too long: d'] += 1; continue
            s = LineString([G[j], c])
            if any(i != k and S[i].intersection(s).length > .5 and B[i]['g'] + B[i]['tp'] > y + 1 for i in TS.query(s)): n['drop through another building'] += 1; continue
            drops[(j, k)] = (j, c[0], y, c[1])
    # a wire that met at a pole we have no room for runs on to the next one, as straight as it can
    for x in sorted({i for e in E for i in e if gone(i)}):
        N = {(a if b == x else b): E.pop((a, b)) for a, b in [e for e in E if x in e]}
        for kind in 'tps':
            v = [i for i in N if kind in N[i]]; turn = lambda a, b: ((G[a].x - G[x].x) * (G[b].x - G[x].x) + (G[a].y - G[x].y) * (G[b].y - G[x].y)) / (G[a].distance(G[x]) * G[b].distance(G[x]))
            while len(v) > 1:
                t, a, b = min((turn(a, b), a, b) for a in v for b in v if a < b)
                if t > -.5: break
                join(a, b, kind, min(N[a][kind], N[b][kind])); v = [i for i in v if i not in (a, b)]
    for (a, b), e in list(E.items()):      # a building the record is older than, or one drawn a little too big
        s = LineString([G[a], G[b]]); hang = min(ground(*P[a][:2]), ground(*P[b][:2])) + (14 if set(e) == {'t'} else 8)
        if any(S[i].intersection(s).length > .3 and B[i]['g'] + B[i]['tp'] > hang for i in TS.query(s)): del E[(a, b)]; n['span through a building'] += 1
    cans = {}
    for q in D['transformer']:
        p = Point(q['p']); k = int(T.nearest(p))
        if live(q) and R[k].distance(p) < 1 and not gone(game(k)): cans[game(k)] = 3 if cans.get(game(k)) or q['t']['Phasing'] == '3' else 1
    guys = []
    for q in D['guy']:
        if not live(q) or q['t']['SubType'] != 0: continue
        a, b = Point(q['p'][0]), Point(q['p'][-1]); k, m = int(T.nearest(a)), int(T.nearest(b))
        if R[k].distance(a) > R[m].distance(b): a, b, k = b, a, m
        j = game(k); d = a.distance(b)
        if R[k].distance(a) > 1.5 or not 1.5 < d or gone(j): n['guy with no pole'] += 1; continue
        t = min(d, 7) / d; x, z = G[j].x + (b.x - a.x) * t, G[j].y + (b.y - a.y) * t; o = Point(x, z)     # drawn long so they can be seen on the map
        if any(tar[i].distance(o) < .5 for i in TR.query(o.buffer(.5))) or any(S[i].distance(o) < .4 for i in TS.query(o.buffer(.4))): n['guy with no room'] += 1; continue
        guys.append((j, x, z))

    use = sorted({i for e in E for i in e} | {d[0] for d in drops.values()} | set(cans) | {g[0] for g in guys}); at = {j: i for i, j in enumerate(use)}; r2 = lambda v: round(v, 2)
    J = dict(
        poles=[v for j in use for v in (r2(P[j][0]), r2(P[j][1]))],
        lines=[v for (a, b), e in sorted(E.items()) for v in (at[a], at[b], (4 if e.get('t') else 0) + {0: 0, 1: 1, 3: 2}[e.get('p', 0)] + (8 if e.get('s') else 0))],
        drops=[v for j, x, y, z in sorted(drops.values()) for v in (at[j], round(x, 1), round(y, 1), round(z, 1))],
        cans=[v for j, c in sorted(cans.items()) for v in (at[j], c, r2(P[j][2]))],
        guys=[v for j, x, z in sorted(guys) for v in (at[j], round(x, 1), round(z, 1))])
    json.dump(J, open(OUT + '/wires.json', 'w'), separators=(',', ':'))
    n.update({'poles with wires': len(use), 'of poles': len(P), 'spans': len(E), 'drops': len(drops), 'poles with transformers': len(cans), 'guy wires': len(guys)})
    for q in 'tps': n['km ' + q] = round(sum(G[a].distance(G[b]) for (a, b), e in E.items() if q in e) / 1000)
    for k, v in n.items(): print('  ', k, v)


if __name__ == '__main__': main()
