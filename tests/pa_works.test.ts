// The working waterfront: src/regions/pa/works/ and the map that tools/pa/make_waterfront.py cleared for it.
import fs from 'fs';
import { readGrid } from '../server/grid.js';
import type { ChunkData } from '../src/world/types';
import { layout, SHEDS } from '../src/regions/pa/fleet/berths';
import { LOG, Logs, sticks } from '../src/regions/pa/works/logs';
import { BARGE, BARGE2, BOOMS, DECKS, DOLPHINS, STACKERS, WALLS, type XZ } from '../src/regions/pa/works/yard';
import PIERS_ from '../src/regions/pa/fleet/decks.json';
import { CUTTERS, MAST, station, WAYS } from '../src/regions/pa/works/station';
import { mill } from '../src/regions/pa/works/mill';
import { BLOCKS, FARM, place, ROOFS, STACKS } from '../src/regions/pa/works/millplan';
import { KINDS } from '../src/regions/pa/fleet/boats';
import { Boatyard } from '../src/regions/pa/works/boatyard';
import { CRANE, DRY, LAMPS, LIGHTER, STACK, TERMINAL, terminalAt } from '../src/regions/pa/works/yardplan';
import { yardworks } from '../src/regions/pa/works/yardworks';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); }, D = 'public/data-pa/', m = JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')), h = readGrid(fs.readFileSync(D + 'terrain.bin')) as Uint16Array;
const at = (x: number, z: number) => m.hmin + h[Math.round((z - m.z0) / m.cell) * m.w + Math.round((x - m.x0) / m.cell)] * m.hs, chunks = () => fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData);
const corners = (q: typeof DECKS[number], e = 0): XZ[] => { const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], L = Math.hypot(dx, dz), X = -dz / L * (q.w / 2 + e), Z = dx / L * (q.w / 2 + e); return [[q.a[0] + X, q.a[1] + Z], [q.a[0] - X, q.a[1] - Z], [q.b[0] - X, q.b[1] - Z], [q.b[0] + X, q.b[1] + Z]]; };
/** Whether two outlines with corners in order overlap (separating axes). */
const cross = (a: XZ[], b: XZ[]) => { for (const p of [a, b]) for (let i = 0; i < p.length; i++) { const [x0, z0] = p[i], [x1, z1] = p[(i + 1) % p.length], nx = z1 - z0, nz = x0 - x1, A = a.map(q => q[0] * nx + q[1] * nz), B = b.map(q => q[0] * nx + q[1] * nz); if (Math.max(...A) <= Math.min(...B) || Math.max(...B) <= Math.min(...A)) return false; } return true; };
const inside = (p: number[], x: number, z: number) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
/** Decks of logs lie on dry, level ground, clear of each other, of buildings, streets and trees. */
export function logsHaveRoom() {
  const C = chunks(); for (const [i, q] of DECKS.entries()) { const c = corners(q), H = c.map(p => at(...p)); ok(Math.min(...H) > m.lake + 1, `deck ${i} stands in the water`); ok(Math.max(...H) - Math.min(...H) < 3, `deck ${i} on a slope of ${Math.max(...H) - Math.min(...H)}`); for (let j = i + 1; j < DECKS.length; j++) ok(!cross(corners(q, -.8), corners(DECKS[j], -.8)), `decks ${i} and ${j} overlap`); }
  for (const d of C) { for (const b of d.b ?? []) for (const [i, q] of DECKS.entries()) for (let k = 0; k < b.p.length; k += 2) ok(!inside(corners(q).flat(), b.p[k], b.p[k + 1]), `building ${b.i} in deck ${i}`); for (let k = 0; k < (d.t ?? []).length; k += 5) for (const [i, q] of DECKS.entries()) ok(!inside(corners(q, 1).flat(), d.t![k], d.t![k + 1]), `a tree in deck ${i}`);
    for (const r of d.r ?? []) if (r.k === 'A') for (let k = 0; k < r.p.length; k += 2) for (const [i, q] of DECKS.entries()) ok(!inside(corners(q, 1).flat(), r.p[k], r.p[k + 1]), `a street through deck ${i}`); }
  for (const [x, z] of STACKERS) { ok(at(x, z) > m.lake + 1, 'a stacker in the sea'); for (const q of DECKS) ok(!inside(corners(q, 3).flat(), x, z), 'a stacker in a deck'); } return `${DECKS.length} decks`;
}
/** As many logs as the drawing has room for, stacked no higher than measured, and one box each to bump into. */
export function logsAreStacked() {
  let n = 0; for (const [i, q] of DECKS.entries()) { const s = sticks(q, i); n += s.length; ok(s.length > 60 && s.length < 1200, `${s.length} logs in deck ${i}`); const top = Math.max(...s.map(l => l.y + l.r)); ok(Math.abs(top - q.h) < .7, `deck ${i} is ${top} high, not ${q.h}`); ok(s.filter(l => l.out).length < 260, 'too many whole logs'); } ok(n > 9000, `${n} logs`);
  { const L = new Logs(DECKS.slice(0, 1), () => 0), p = (L.g.children[0] as unknown as { geometry: { attributes: Record<string, { array: Float32Array }> } }).geometry.attributes, q = DECKS[0], c = [(q.a[0] + q.b[0]) / 2, 1, (q.a[1] + q.b[1]) / 2]; let out = 0, all = 0; for (let i = 0; i < p.position.array.length; i += 9) { all++; if ([0, 1, 2].reduce((s, k) => s + p.normal.array[i + k] * (p.position.array[i + k] - c[k]), 0) > 0) out++; } ok(out === all, `${all - out} of ${all} faces look inwards`); }
  const L = new Logs(DECKS, at), far = L.g.children[0] as unknown as { geometry: { drawRange: { count: number } } }, all = far.geometry.drawRange.count; L.sort(-2290, -1580); const near = L.g.children.slice(1) as unknown as { count: number }[]; ok(near[0].count > 300 && near[1].count > 2000, `${near[0].count} and ${near[1].count} logs drawn`); ok(far.geometry.drawRange.count < all, 'near decks still drawn as blocks'); L.sort(0, 0); ok(!near[0].count && far.geometry.drawRange.count === all, 'logs left over');
  for (const s of L.solids()) ok(s.hz > 1 && s.hy > 1 && [s.x, s.y, s.z].every(Number.isFinite), 'a broken box'); ok(LOG.slope < 1, 'too steep'); return `${n} logs`;
}
/** Booms, dolphins, breakwaters and the barge are in the water, and boats can still get in and out of the marina. */
export function whatFloatsIsAfloat() {
  for (const [n, l] of BOOMS.entries()) { let dry = 0; for (const p of l) if (at(...p) > m.lake + .3) dry++; ok(dry <= 1, `boom ${n} lies on land`); } for (const [x, z] of DOLPHINS) ok(at(x, z) < m.lake, `piles on land at ${x}, ${z}`);
  for (const w of WALLS) { const mid: XZ = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2]; ok(at(...mid) < w.top - .8, 'a breakwater buried in its rocks'); } ok(Math.hypot(WALLS[0].b[0] - WALLS[1].a[0], WALLS[0].b[1] - WALLS[1].a[1]) > 40, 'the marina is shut'); for (const b of [BARGE, BARGE2]) ok(at(b.x, b.z) < m.lake - 1, `the barge is aground at ${b.x}`);
  for (const b of layout().boats) for (const w of WALLS) { const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], t = Math.min(1, Math.max(0, ((b.x - w.a[0]) * dx + (b.z - w.a[1]) * dz) / (dx * dx + dz * dz))); ok(Math.hypot(w.a[0] + dx * t - b.x, w.a[1] + dz * t - b.z) > 8, 'a boat in the breakwater'); }
  ok(SHEDS.length === 44, `${SHEDS.length} boathouses`); const y = yardworks(at, m.lake), n = y.m.geometry.attributes.position.count / 3; ok(n < 60000, `${n} triangles`); ok([...y.m.geometry.attributes.position.array].every(Number.isFinite), 'broken numbers'); return `${n} triangles`;
}
/** Nothing grows out of the harbour or its piers, and the marina's docks are docks. Run tools/pa/make_waterfront.py if this fails. */
export function noTreesAtSea() {
  const C = chunks(), J = C.flatMap(d => (d.a ?? []).filter(a => a.k === 'J').map(a => a.p)); for (const d of C) { for (let k = 0; k < (d.t ?? []).length; k += 5) { const x = d.t![k], z = d.t![k + 1]; if (z > 400 || x < m.x0 + 4) continue; ok(at(x, z) > m.lake - .2, `a tree in the sea at ${x}, ${z}`); for (const p of J) ok(!inside(p, x, z), `a tree on a pier at ${x}, ${z}`); } for (const b of d.b ?? []) ok(![3092426, 3631625].includes(b.i), 'docks are a building again'); }
}
/** The Coast Guard's ships lie in deep enough water, clear of each other, of their floats and of the pier's deck, and the mast stands on land. */
export function stationIsAfloat() {
  const box = (x: number, z: number, yaw: number, w: number, l: number): XZ[] => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [x + u * w / 2 * Math.cos(yaw) + v * l / 2 * Math.sin(yaw), z - u * w / 2 * Math.sin(yaw) + v * l / 2 * Math.cos(yaw)]);
  const S = CUTTERS.map(c => box(c.x, c.z, c.yaw, c.B, c.L)), F = WAYS.map(q => corners({ a: q.a, b: q.b, w: q.w, h: 1 })), P = PIERS_.filter(d => Math.max(...d.p.filter((_, i) => !(i % 2))) > 1000).map(d => d.p);
  for (const [i, s] of S.entries()) { for (const [x, z] of s) ok(at(x, z) < m.lake - .8, `ship ${i} is aground at ${x | 0}, ${z | 0}: ${at(x, z)}`); for (const [j, f] of F.entries()) ok(!cross(s, f), `ship ${i} on footway ${j}`); for (let j = i + 1; j < S.length; j++) ok(!cross(s, S[j]), 'two ships in one place'); for (const p of P) { for (const c of s) ok(!inside(p, ...c), `ship ${i} in a pier`); for (let k = 0; k < p.length; k += 2) ok(!inside(s.flat(), p[k], p[k + 1]), `a pier in ship ${i}`); } }
  ok(at(MAST.x, MAST.z) > m.lake + 1, 'the mast stands in the sea'); const y = station(at, m.lake); let n = 0; for (const q of y.m) { const p = q.geometry.attributes.position; n += p.count / 3; ok([...p.array].every(Number.isFinite), 'broken numbers'); } ok(n < 40000, `${n} triangles`); return `${n} triangles`;
}
/** The mill stands on dry ground, nothing of the map's own is left inside it, and its walls face outwards. */
export function millStandsClear() {
  ok(ROOFS.length === BLOCKS.length, `${ROOFS.length} roofs for ${BLOCKS.length} blocks`); const C = chunks(), box = (b: typeof BLOCKS[number]) => [place(b[0], b[2]), place(b[1], b[2]), place(b[1], b[3]), place(b[0], b[3])].flat(), low = BLOCKS.filter(b => b[6] === undefined);
  for (const b of low) { const p = box(b); for (let i = 0; i < 8; i += 2) ok(at(p[i], p[i + 1]) > m.lake + .8, `a block in the sea at ${p[i] | 0}, ${p[i + 1] | 0}`); for (const d of C) { for (const q of d.b ?? []) for (let i = 0; i < q.p.length; i += 2) ok(!inside(p, q.p[i], q.p[i + 1]), `building ${q.i} in the mill`); for (let i = 0; i < (d.t ?? []).length; i += 5) ok(!inside(p, d.t![i], d.t![i + 1]), 'a tree in the mill'); for (const r of d.r ?? []) if (r.k === 'A') for (let i = 0; i < r.p.length; i += 2) ok(!inside(p, r.p[i], r.p[i + 1]), 'a street through the mill'); } }
  for (const [x, z] of FARM) ok(at(x, z) > m.lake + 1, 'a tank in the sea'); ok(Math.max(...STACKS.map(s => s[3])) === 51, 'the tall stack'); const y = mill(at, m.lake); let n = 0; for (const q of y.m) { const p = q.geometry.attributes.position; n += p.count / 3; ok([...p.array].every(Number.isFinite), 'broken numbers'); } ok(n < 60000, `${n} triangles`); for (const s of y.solids) ok(s.hx > 0 && s.hy > 0 && s.hz > 0, `a broken box at ${s.x}, ${s.z}`); return `${n} triangles, ${y.solids.length} boxes`;
}
/** Boats on the land stand clear of each other, of buildings and of the travel lifts; Terminal 1's deck stands over water at its edges and holds a wheel. */
export function boatyardHasRoom() {
  const box = (x: number, z: number, dx: number, dz: number, w: number, l: number): XZ[] => { const L = Math.hypot(dx, dz), a = dx / L, b = dz / L; return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [x + u * w / 2 * b + v * l / 2 * a, z - u * w / 2 * a + v * l / 2 * b]); };
  const S = DRY.map(b => box(b[0], b[1], b[3], b[4], KINDS[b[5]].B * b[2] / KINDS[b[5]].L * .8, b[2] * .92)), B = chunks().flatMap(d => d.b ?? []);
  for (const [i, s] of S.entries()) { ok(at(DRY[i][0], DRY[i][1]) > m.lake + 1.5, `boat ${i} stands in the water`); for (let j = i + 1; j < S.length; j++) ok(!cross(s, S[j]), `boats ${i} and ${j} touch`); for (const b of B) { for (let k = 0; k < b.p.length; k += 2) ok(!inside(s.flat(), b.p[k], b.p[k + 1]), `building ${b.i} in boat ${i}`); for (const q of s) ok(!inside(b.p, ...q), `boat ${i} in building ${b.i}`); } }
  const T = TERMINAL.p, mid: XZ = [-750, -728]; ok(terminalAt(...mid) === TERMINAL.top && terminalAt(-750, -690) === undefined, 'no deck at the terminal'); ok(at(...mid) > 4 && at(...mid) < TERMINAL.top, 'the ground comes through the deck'); let wet = 0, n = 0; for (let i = 0; i < T.length; i++) { const a = T[i], b = T[(i + 1) % T.length]; for (let t = .1; t < 1; t += .2) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (x < -860) continue; n++; if (at(x, z) < m.lake) wet++; } } ok(wet / n > .9, `${wet} of ${n} points of the edge over water: run tools/pa/make_waterfront.py`);
  for (const [x, z] of [...LAMPS, [CRANE.x, CRANE.z] as XZ, ...STACK.map(s => [s[0], s[1]] as XZ)]) ok(terminalAt(x, z), `something off the deck at ${x}, ${z}`); ok(at(LIGHTER.x, LIGHTER.z) < m.lake - 1, 'the barge is aground'); const y = new Boatyard(at, m.lake); y.sort(-1320, -660); for (const s of y.solids) ok([s.x, s.y, s.z].every(Number.isFinite) && s.hx > 0, 'a broken box'); return `${DRY.length} boats, ${wet} of ${n} over water`;
}
