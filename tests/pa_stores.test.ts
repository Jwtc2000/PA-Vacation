import fs from 'fs';
import { PLANS, frame, gaps, levelStores, toWorld, toLocal, within, ceilOf, doorH, atDoor, doorSigns, openCol, openWall, roomWalls, SKIN, strips } from '../src/regions/pa/stores/plans';
import { STORE_NAMES } from '../src/regions/pa/stores/names';
import { viewsOf } from '../src/regions/pa/stores/views';
import { LAYOUTS, half } from '../src/regions/pa/stores/layout';
import { REELS, sceneAt } from '../src/regions/pa/stores/alive';
import { library } from '../src/regions/pa/landmarks/library';
import { sealife } from '../src/regions/pa/landmarks/sealife';
import { LOTS } from '../src/regions/pa/landmarks/lots';
import { temple } from '../src/regions/pa/temple';
import { floorOf, place } from '../src/regions/pa/temple_lot';
import { Geo, Col } from '../src/world/geo';
import { Patch } from '../src/regions/pa/ridge';
import { Terrain, inPoly, type BData, type WorldMeta } from '../src/world/types';
import { readGrid } from '../server/grid.js';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const J = (f: string) => JSON.parse(fs.readFileSync('public/data-pa/' + f, 'utf8'));
const B = new Map<number, BData>(); for (const f of fs.readdirSync('public/data-pa/c')) for (const b of (J('c/' + f).b ?? []) as BData[]) if (PLANS.some(p => p.b === b.i || p.through?.includes(b.i))) B.set(b.i, b);
const land = () => { const m = J('world.json') as WorldMeta; return new Terrain(m, readGrid(fs.readFileSync('public/data-pa/terrain.bin')), new Uint16Array(0), null as never, new Patch(m.ridge!, readGrid(fs.readFileSync('public/data-pa/ridge.bin')))); };
const seg = (x: number, z: number, p: number[]) => { let d = 1e9; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t)); } return d; };

/** Every room lies inside its real building, behind a wall the building really has, under its roof. */
export function storeRoomsFitTheirBuildings() {
  const T = land(), o: string[] = [];
  for (const p of PLANS) {
    const b = B.get(p.b)!, f = frame(p); ok(!!b, `${p.id}: no building ${p.b}`);
    let edge = !!p.shell; if (p.shell) b.p = p.shell; /* a landmark's own walls */ else for (let i = 0; i < b.p.length; i += 2) { const j = (i + 2) % b.p.length, m = (a: number, c: number) => Math.hypot(b.p[a] - p.wall[0], b.p[a + 1] - p.wall[1]) < .1 && Math.hypot(b.p[c] - p.wall[2], b.p[c + 1] - p.wall[3]) < .1; edge ||= m(i, j) || m(j, i); } ok(edge, `${p.id}: the building has no such wall`);
    const parts = [b, ...(p.through ?? []).map(i => B.get(i)!)], inner = (a: BData, i: number) => { const j = (i + 2) % a.p.length; return within(p, ...toLocal(f, (a.p[i] + a.p[j]) / 2, (a.p[i + 1] + a.p[j + 1]) / 2)) > 1; }, near = (x: number, z: number) => Math.min(...parts.flatMap(a => a.p.flatMap((_, i) => i % 2 || p.through && inner(a, i) ? [] : [seg(x, z, [a.p[i], a.p[i + 1], a.p[(i + 2) % a.p.length], a.p[(i + 3) % a.p.length]])])));
    for (let u = -p.left; u <= p.right + .001; u += (p.left + p.right) / 24) for (let v = .3; v <= p.deep + .001; v += (p.deep - .3) / 24) { if (within(p, Math.max(.01 - p.left, Math.min(p.right - .01, u)), Math.min(p.deep - .01, v)) < 0) continue; const [x, z] = toWorld(f, u, v); ok(parts.some(a => inPoly(x, z, a.p) || p.through && seg(x, z, a.p) < .01) && near(x, z) > .15, `${p.id}: the room sticks out of the building at ${u.toFixed(1)}, ${v.toFixed(1)}`); ok(!b.h?.some(h => inPoly(x, z, h)), `${p.id}: a courtyard in the room`); }
    const y = T.at(...toWorld(f, 0, -1.2)), c = ceilOf(p, y, b); for (const a of parts) ok(c <= a.g + a.e - y - .2, `${p.id}: the ceiling at ${c.toFixed(2)} is above the roof of ${a.i} at ${(a.g + a.e - y).toFixed(2)}`); ok(c > 2.7, `${p.id}: ceiling ${c.toFixed(2)} m`); o.push(`${p.id} ${c.toFixed(1)}`);
  }
  for (const p of PLANS) for (const q of PLANS) if (p !== q && p.b === q.b) ok(Math.abs(p.at - q.at) > 40, 'two stores share a floor');
  return 'ceilings ' + o.join(', ');
}

/** Everything stands inside the walls and under the ceiling, nothing runs into anything else, and a person can walk from the door to every till, seat and shelf, and to each member of staff's customers. */
export function storeAislesAreWalkable() {
  const T = land(), o: string[] = [];
  for (const L of LAYOUTS) {
    const p = L.plan, c = ceilOf(p, T.at(...toWorld(frame(p), 0, -1.2)), B.get(p.b)!), S = L.fix.filter(f => f.solid), at = (f: { k: string; u: number; v: number }) => `${p.id}: ${f.k} at ${f.u.toFixed(1)}, ${f.v.toFixed(1)}`;
    for (const f of L.fix) { const [a, b] = half(f); ok(f.u - a >= -p.left && f.u + a <= p.right && f.v - b >= SKIN && f.v + b <= p.deep && [-a, a].every(x => [-b, b].every(y => within(p, f.u + x, f.v + y) > -.001)), at(f) + ' sticks through a wall'); ok((f.y ?? 0) + f.h < c, at(f) + ` goes through the ceiling at ${c.toFixed(2)}`); if (f.k === 'sign' ) ok(f.y! >= 2.2, at(f) + ' hangs at head height'); }
    S.forEach((f, i) => f.y ? 0 : S.slice(i + 1).forEach(g => { const [a, b] = half(f), [d, e] = half(g); ok(Math.abs(f.u - g.u) >= a + d - .01 || Math.abs(f.v - g.v) >= b + e - .01, `${at(f)} runs into ${g.k} at ${g.u}, ${g.v}`); }));
    const Q = .2, R = .36, W = Math.ceil((p.left + p.right) / Q), H = Math.ceil(p.deep / Q), free = (i: number, j: number) => { const u = -p.left + i * Q, v = j * Q; return within(p, u, v) > R && v > SKIN + R && !S.some(f => { const [a, b] = half(f); return Math.abs(u - f.u) < a + R && Math.abs(v - f.v) < b + R; }); };
    const seen = new Uint8Array(W * H), s0 = Math.round(p.left / Q) + Math.round(1 / Q) * W, st = [s0]; ok(free(s0 % W, (s0 / W) | 0), `${p.id}: the door is blocked`); seen[s0] = 1; let n = 0;
    while (st.length) { const k = st.pop()!, i = k % W, j = (k / W) | 0; n++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, q = y * W + x; if (x >= 0 && y >= 0 && x < W && y < H && !seen[q] && free(x, y)) { seen[q] = 1; st.push(q); } } }
    const reach = (u: number, v: number, r: number) => { for (let k = 0; k < seen.length; k++) if (seen[k] && Math.hypot(-p.left + (k % W) * Q - u, ((k / W) | 0) * Q - v) < r) return true; return false; };
    for (const q of L.spots) ok(reach(q.u, q.v, q.does === 'sit' ? 1.1 : .3), `${p.id}: nobody can get to "${q.label}"`);
    for (const q of L.people) { ok((q.anim.startsWith('Sitting') || !S.some(f => { const [a, b] = half(f); return Math.abs(q.u - f.u) < a + .15 && Math.abs(q.v - f.v) < b + .15; })) && within(p, q.u, q.v) > .3, `${p.id}: ${q.id} stands in the furniture`); ok(reach(q.u, q.v, 2.2), `${p.id}: ${q.id} is out of reach`); if (q.to) for (let t = 0; t <= 1; t += .02) { const u = q.u + (q.to[0] - q.u) * t, v = q.v + (q.to[1] - q.v) * t; ok(!S.some(f => { const [a, b] = half(f); return Math.abs(u - f.u) < a + .2 && Math.abs(v - f.v) < b + .2; }), `${p.id}: ${q.id} walks into the shelves`); } }
    ok(L.spots.some(q => q.does === 'pay') && L.people.some(q => q.role === 'staff'), `${p.id}: nowhere to pay`); ok(L.name === STORE_NAMES[p.id].name && !!L.name, 'name'); o.push(`${p.id} ${L.fix.length}`);
  }
  return 'fixtures ' + o.join(', ');
}

/** The ground is level under every floor and never above it, untouched away from the stores, and never raised outside a building. */
export function groundIsLevelUnderStores() {
  const T = land(), was = T.d.slice(), tiles = T.p!.d.slice(), feet = new Map([...B].map(([i, b]) => [i, b.p])); levelStores(T, feet); const S = T.m.stores!; let n = 0;
  PLANS.forEach((p, k) => { const f = frame(p); for (let u = -p.left; u <= p.right; u += .5) for (let v = 0; v <= p.deep; v += .5) { if (within(p, u, v) < -.001) continue; const y = T.at(...toWorld(f, u, v)); ok(y < S[k] + .002 && y > S[k] - (p.floor || within(p, u, v) < 2 || p.id === 'donuts' /* nowhere far from its neighbors */ ? 1.5 : p.through && within(p, u, v) < 4.6 ? 1.2 /* next to a lower floor; the store has a floor of its own to stand on */ : .06), `${p.id}: ground ${(y - S[k]).toFixed(2)} from the floor at ${u}, ${v}`); }
    for (let v = -6; v < 0; v += .25) { const a = T.at(...toWorld(f, 0, v)), b = T.at(...toWorld(f, 0, v + .25)); ok(Math.abs(a - b) < .2, `${p.id}: a ${(b - a).toFixed(2)} m step at the door`); } });
  const m = T.m; for (let i = 0; i < was.length; i++) if (was[i] !== T.d[i]) { n++; const x = m.x0 + (i % m.w + .5) * m.cell, z = m.z0 + ((i / m.w | 0) + .5) * m.cell; ok(PLANS.some(p => { const [u, v] = toLocal(frame(p), x, z); return within(p, u, v) >= -(p.reach ?? 4.3) - .1; }), 'ground changed far from a store'); if (T.d[i] > was[i]) ok([...feet.values(), ...PLANS.flatMap(p => p.shell ? [p.shell] : [])].some(q => inPoly(x, z, q)), 'ground raised outside'); }
  const { n: N, cell, k: K } = m.ridge!; let t = 0; for (let i = 0; i < tiles.length; i++) if (tiles[i] !== T.p!.d[i]) { t++; const q = i % (N * N), [cx, cz] = K[(i / N / N) | 0], x = cx * m.chunk + q % N * cell, z = cz * m.chunk + (q / N | 0) * cell; ok(PLANS.some(p => { const [u, v] = toLocal(frame(p), x, z); return within(p, u, v) >= -(p.reach ?? 4.3) - .1; }), 'an outlying tile changed far from a store'); if (T.p!.d[i] > tiles[i]) ok([...feet.values()].some(q => inPoly(x, z, q)), 'an outlying tile raised outside'); }
  ok(t > 300, `${t} points of the outlying tiles levelled`); return `${n} of ${was.length} points, ${t} in outlying tiles`;
}

/** The front wall is open exactly where the door is, in the picture and to walk through, and whole in every other wall and on the campus. */
export function doorwaysAreOpen() {
  const T = land(); levelStores(T, new Map([...B].map(([i, b]) => [i, b.p])));
  PLANS.forEach((p, k) => {
    if (p.shell) return; const b = B.get(p.b)!, q: [number, number][] = []; for (let i = 0; i < b.p.length; i += 2) q.push([b.p[i], b.p[i + 1]]); let walls = 0;
    q.forEach(([ax, az], i) => { const [bx, bz] = q[(i + 1) % q.length], G = gaps(T.m, b, ax, az, bx, bz); const L = Math.hypot(bx - ax, bz - az); if (!G.length) return; if (G.some(e => !e.sill && e.e - e.s < L - .01)) walls++; const lo = b.g - 1.6, hi = b.g + b.e + .75, g = new Geo(), c = new Col(); openWall(g, G, ax, az, bx, bz, lo, hi, 1, 0, b.g); openCol(c, G, ax, az, bx, bz, lo, hi);
      const area = (P: number[], I: number[]) => { let s = 0; for (let t = 0; t < I.length; t += 3) { const v = (n: number, d: number) => P[I[t + n] * 3 + d], e = [0, 1, 2].map(d => v(1, d) - v(0, d)), f = [0, 1, 2].map(d => v(2, d) - v(0, d)); s += Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2; } return s; }, holes = G.reduce((s, e) => s + (e.e - e.s) * (e.hi - e.lo), 0);
      ok(Math.abs(L * (hi - lo) - holes - area(g.pos, g.idx)) < .5, `${p.id}: wall area ${area(g.pos, g.idx)}`); ok(Math.abs(area(c.v, c.i) - area(g.pos, g.idx)) < 6, `${p.id}: the collider and the wall differ`); });
    ok(walls === 1, `${p.id}: ${walls} walls with a door`); const [x, z] = toWorld(frame(p), 0, 0); ok(atDoor(T.m, p.b, x, z) && !atDoor({ ...T.m, stores: undefined }, p.b, x, z), `${p.id}: painted shopfront`); ok(doorSigns(T.m, [{ i: p.b }]).length > 0, 'awnings'); ok(doorH(ceilOf(p, T.m.stores![k], b), p) > 2.2, `${p.id}: low door`);
  });
}

/** Rooms with corners cut out: the strips and the walls round them both add up to the room. */
export function oddRoomsAreClosed() {
  for (const p of PLANS) {
    let n = 0; for (let u = -p.left + .05; u < p.right; u += .1) for (let v = .05; v < p.deep; v += .1) if (within(p, u, v) > 0) n++; const area = strips(p).reduce((s, e) => s + (e.b - e.a) * (e.v1 - e.v0), 0); ok(Math.abs(area - n / 100) < area * .02, `${p.id}: strips cover ${area.toFixed(0)} of ${(n / 100).toFixed(0)} square metres`);
    // the area again, from the walls that look right and left
    const W = roomWalls(p), side = (r: number, k: number) => W.filter(w => w.r === r).reduce((s, w) => s + k * w.at * (w.b - w.a), 0); ok(Math.abs(side(3, 1) + side(1, -1) - area) < .01 && Math.abs(side(0, 1) + side(2, -1) - area) < .01, `${p.id}: a gap in the walls`);
  }
}
/** The landmarks leave their way in open: nothing solid stands in the doorway, and there is something on both sides of it. */
export function landmarkDoorsAreOpen() {
  const T = land(), gy = floorOf(T); for (const [id, col, lot] of [['library', library(T).col, LOTS.library], ['sealife', sealife(T).col, LOTS.sealife], ['temple', temple(gy, (x, z) => T.at(...place(x, z)) - gy).col, { y: gy }]] as const) {
    const f = frame(PLANS.find(p => p.id === id)!), hit = (u: number, y: number) => { const [x0, z0] = toWorld(f, u, -.4), [x1, z1] = toWorld(f, u, .4), o = [x0, lot.y + y, z0], d = [x1 - x0, 0, z1 - z0]; for (let t = 0; t < col.i.length; t += 3) { const P = [0, 1, 2].map(n => [0, 1, 2].map(k => col.v[col.i[t + n] * 3 + k])), s = (a: number[], b: number[]) => a.map((e, k) => e - b[k]), x = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], e1 = s(P[1], P[0]), e2 = s(P[2], P[0]), h = x(d, e2), a = dot(e1, h); if (Math.abs(a) < 1e-9) continue; const q = s(o, P[0]), m = dot(q, h) / a, r = x(q, e1), n = dot(d, r) / a, l = dot(e2, r) / a; if (m >= 0 && n >= 0 && m + n <= 1 && l >= 0 && l <= 1) return true; } return false; };
    for (const u of [-.9, -.4, 0, .4, .9]) for (const y of [.3, 1.1, 2]) ok(!hit(u, y), `${id}: something blocks the door at ${u}, ${y}`); for (const u of [-1.5, 1.5]) ok(hit(u, 1), `${id}: no wall beside the door`); ok(hit(0, 2.6), `${id}: no wall over the door`);
  }
}
/** Every moment of the film has a scene, and it comes round again. */
export function theFilmRuns() { const seen = new Set(); let t = 0; for (; t < 200; t += .5) { const [s, k] = sceneAt(t); ok(k >= 0 && k <= 1, 'time'); seen.add(s); } ok(seen.size === REELS.length, `${seen.size} of ${REELS.length} scenes`); return `${REELS.reduce((s, e) => s + e.s, 0)} s`; }

/** Every other way out of a room (Plan.outs) is a hole in one of its walls, wide enough to walk through: the wall is drawn whole where a hole runs past its end. */
export function waysOutAreOpen() {
  let n = 0; for (const p of PLANS) for (const v of viewsOf(p)) if (v.open) { n++; ok(roomWalls(p).some(w => w.r === v.r && v.a >= w.a - .001 && v.b <= w.b + .001) && v.b - v.a > .8 && v.lo === 0 && v.hi > 2.1, `${p.id}: the way out at ${v.a.toFixed(2)} to ${v.b.toFixed(2)} is walled up`); }
  ok(n === 2, `${n} ways out`); return `${n} ways out`;
}
