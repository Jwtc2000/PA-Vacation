"""Rounds the corners of the mountain road in roads_wide.json. OpenStreetMap draws a bend as a few straight pieces, and at the wheel each joint shows as a kink in
the tarmac and its painted lines. Every corner becomes a short curve that stays within OFF meters of the old line, so it keeps to the ground make_ridge.py leveled for it.
make_ridge.py calls this itself. To round a file made before it did (only once: "ridge" in the file notes that it is done): REGION=pa python tools/round_bends.py"""
import json, math
OFF, STEP, REACH = .6, 7, 14  # meters off the old line at most, degrees a joint may turn, meters of curve on each side of a corner at most

def rounded(p):
    """p: [(x, z), ...]. The two ends stay where they are."""
    o = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        u, v = (a[0] - b[0], a[1] - b[1]), (c[0] - b[0], c[1] - b[1]); lu, lv = math.hypot(*u), math.hypot(*v)
        turn = abs(math.pi - math.acos(max(-1, min(1, (u[0] * v[0] + u[1] * v[1]) / (lu * lv or 1)))))
        if turn < math.radians(2.5): o.append(b); continue
        t = min(lu * .48, lv * .48, REACH, 2 * OFF / math.sin(turn / 2)); n = max(2, math.ceil(math.degrees(turn) / STEP))  # half way round, the curve is t/2*sin(turn/2) from the corner
        A, B = (b[0] + u[0] / lu * t, b[1] + u[1] / lu * t), (b[0] + v[0] / lv * t, b[1] + v[1] / lv * t)
        for i in range(n + 1): k = i / n; o.append(tuple((1 - k) ** 2 * A[j] + 2 * k * (1 - k) * b[j] + k * k * B[j] for j in (0, 1)))
    return o + [p[-1]]

if __name__ == '__main__':
    from region import R
    f = f"{R['out']}/roads_wide.json"; w = json.load(open(f)); r = w['ridge']
    if r.get('round'): raise SystemExit('already rounded')
    for e in w['e'][r['e']:]:
        if e[5] == 'ser': continue
        q = e[2]; s = rounded(list(zip(q[::2], q[1::2]))); e[2] = [round(v, 2) for p in s for v in p]; e[3] = round(sum(math.dist(a, b) for a, b in zip(s, s[1:])), 1); print(len(q) // 2, 'to', len(s), 'points,', e[3], 'm')
    r['round'] = 1; json.dump(w, open(f, 'w'), separators=(',', ':'))
