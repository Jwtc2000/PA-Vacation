// The hand-made landmarks of src/regions/pa/landmarks: each stands where the map has the building it replaces, which world.ts leaves out.
import fs from 'fs';
import { readGrid } from '../server/grid.js';
import { Terrain, type ChunkData, type WorldMeta } from '../src/world/types';
import type { Site } from '../src/regions/pa/landmarks/build';
import { church, Y as QY } from '../src/regions/pa/landmarks/church';
import { civic } from '../src/regions/pa/landmarks/civic';
import { garage } from '../src/regions/pa/landmarks/garage';
import { hall, students, Y as SY } from '../src/regions/pa/landmarks/college';
import { fairstage, grandstand } from '../src/regions/pa/landmarks/fairground';
import { federal, Y as FY } from '../src/regions/pa/landmarks/federal';
import { carnegie, Y as CY } from '../src/regions/pa/landmarks/carnegie';
import { firehouse, Y as HY } from '../src/regions/pa/landmarks/firehouse';
import { harborhall, Y as EY } from '../src/regions/pa/landmarks/harborhall';
import { hotel } from '../src/regions/pa/landmarks/hotel';
import { shingles } from '../src/regions/pa/landmarks/shingles';
import { hotelWing } from '../src/regions/pa/landmarks/hotelwing';
import { over, pavilion, ROOF } from '../src/regions/pa/landmarks/pavilion';
import { hobbyshop, winebar } from '../src/regions/pa/landmarks/quayshops';
import { pumphouse, warehouse } from '../src/regions/pa/landmarks/yardworks';
import { library, Y as LY } from '../src/regions/pa/landmarks/library';
import { roofAt, sealife } from '../src/regions/pa/landmarks/sealife';
import { BRIDGE, transitcenter, Y as TY } from '../src/regions/pa/landmarks/transitcenter';
import { LOTS, paving, place, type Lot } from '../src/regions/pa/landmarks/lots';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, D = 'public/data-pa/';
const T = new Terrain(JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')) as WorldMeta, readGrid(fs.readFileSync(D + 'terrain.bin')), new Uint16Array(), undefined as never);
const inside = (p: number[], x: number, z: number) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
const C = fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData);
/** Each model, the ground it covers in its own frame (x0, z0, x1, z1 boxes), and the triangles it may have. */
const ALL: [string, Lot, () => Site, [number, number, number, number][], number][] = [
  ['Federal Building', LOTS.federal, () => federal(T), [[-15, -13.5, 15, 0], [-9.9, -26, 9.9, -13.5]], 60000],
  ['Carnegie Library', LOTS.carnegie, () => carnegie(T), [[-10.7, -9.5, 10.7, 0], [-4, -14.5, 1.9, -9.5]], 60000],
  ['Old Fire Station', LOTS.firehouse, () => firehouse(T), [[-6.4, -24.8, 6.4, 0]], 60000],
  ['Brick church', LOTS.church, () => church(T), [[-8.4, -7, 5, 25], [-13, -11.4, 9, -3.2]], 60000],
  ['Marine Life Center', LOTS.sealife, () => sealife(T), [[-8, -3.5, 7, 6], [-16, -3.5, -8, 0], [7, 2, 16, 6]], 20000],
  ['Public library', LOTS.library, () => library(T), [[-49, -31, -36, 7], [-34, -19, -12, 1], [-9, -18, 9, 19], [11, -21, 28, 20]], 40000],
  ['College students', LOTS.students, () => students(T), [[-10, -8, 9, 3], [-36, -8, -12, 2]], 40000],
  ['College hall', LOTS.hall, () => hall(T), [[-26, -28, -4, 3], [0, -16, 24, 15]], 40000],
  ['Parking garage', LOTS.garage, () => garage(T), [[-7.5, -43, 6.8, 43]], 40000],
  ['Civic Field grandstand', LOTS.civic, () => civic(T), [[-40, -2, 40, 11]], 40000],
  ['Gateway Transit Center', LOTS.transit, () => transitcenter(T), [[-21, -10, -11, 11], [-11, -7.5, 13, 5]], 40000],
  ['Dark events hall', LOTS.harborhall, () => harborhall(T), [[-10, -14, 10, 14]], 60000],
  ['Open shelter', LOTS.pavilion, () => pavilion(T), [[-5, -4, 4, 4]], 20000],
  ['Pump house', LOTS.pumphouse, () => pumphouse(T), [[-6, -8, 5, 6]], 30000],
  ['Metal warehouse', LOTS.warehouse, () => warehouse(T), [[-10, -8, 10, 8]], 30000],
  ['Yellow craft shop', LOTS.hobbyshop, () => hobbyshop(T), [[-9, -3, 9, 3]], 30000],
  ['Waterfront hotel', LOTS.hotel, () => hotel(T), [[-90, -10, 88, 10]], 95000],
  ['Hotel wing by the bluff', LOTS.hotelWing, () => hotelWing(T), [[0, -9.5, 36, -4.5], [-38, -11.5, -10, -4.5]], 60000],
  ['Shingled restaurant', LOTS.shingles, () => shingles(T), [[-12, -11, 11, 10], [-31, -12, -13, 6]], 30000],
  ['Wine bar', LOTS.winebar, () => winebar(T), [[-3, -7.5, 3, 8]], 40000],
  ['Fairgrounds grandstand', LOTS.grandstand, () => grandstand(T), [[-25, -15, 25, 0]], 60000],
  ['Fairgrounds stage', LOTS.fairstage, () => fairstage(T), [[-4.5, -2, 4.5, 2]], 60000],
];
/** Most of the model lies on the building it stands in for, and no other building, tree or street is in the way. */
export function theirLotsAreClear() {
  const out: string[] = []; for (const [n, l, , boxes] of ALL) { let all = 0, own = 0; const near = (x: number, z: number) => Math.hypot(x - l.x, z - l.z) < 150, B = C.flatMap(c => (c.b ?? []).filter(b => near(b.p[0], b.p[1]))), t = C.flatMap(c => { const o: number[] = [], q = c.t ?? []; for (let i = 0; i < q.length; i += 5) if (near(q[i], q[i + 1])) o.push(q[i], q[i + 1]); return o; });
    for (const [x0, z0, x1, z1] of boxes) for (let x = x0; x <= x1; x += 1.5) for (let z = z0; z <= z1; z += 1.5) { all++; const [X, Z] = place(l, x, z); for (const b of B) if (inside(b.p, X, Z)) { ok(b.i === l.id, `${n}: building ${b.i} at ${x}, ${z}`); own++; } for (let i = 0; i < t.length; i += 2) ok(Math.hypot(t[i] - X, t[i + 1] - Z) > 1, `${n}: a tree at ${x}, ${z}`); }
    ok(own > all * .85, `${n}: ${own} of ${all} spots on building ${l.id}. The buildings may have new numbers: see lots.ts`); out.push(`${n} ${own}/${all}`); } return out.join(', ');
}
export function theyAreSoundAndNotTooHeavy() {
  const out: string[] = []; for (const [n, , f, , most] of ALL) { const s = f(), q = s.k.geo(), t = Math.round(q.attributes.position.count / 3 + s.g.idx.length / 3); ok(t < most, `${n}: ${t} triangles`); ok([...q.attributes.position.array, ...s.g.pos, ...s.g.nor, ...s.g.uv, ...s.col.v].every(Number.isFinite), `${n}: broken numbers`); ok(s.col.i.length > 100, `${n}: hollow`); out.push(`${n} ${t}`); } return out.join(', ') + ' triangles';
}
/** Doorsteps meet the ground: from the sidewalk to the floor in risers a person can take. */
export function theirHeightsAreReal() {
  const at = (l: Lot, x: number, z: number) => T.at(...place(l, x, z)) - l.y; const f = at(LOTS.federal, 0, 3); ok(Math.abs(f) < .35, `Federal Building: sidewalk at ${f}`); ok(Math.abs(LOTS.federal.y + FY.top - 17.2) < .15 && Math.abs(LOTS.federal.y + FY.ridge - 20.1) < .1, 'Federal Building: roof'); ok(FY.floor - f < .75, 'Federal Building: steps');
  const c = at(LOTS.carnegie, 0, 3.4); ok(Math.abs(c) < .25, `Carnegie Library: path at ${c}`); ok(Math.abs(LOTS.carnegie.y + CY.ridge - 28.7) < .15 && Math.abs(LOTS.carnegie.y + CY.eave - 26.35) < .15, 'Carnegie Library: roof'); ok((CY.floor - c) / 6 < .19, 'Carnegie Library: steps');
  for (const x of [-3, 1.2, 4.5]) { const h = at(LOTS.firehouse, x, 1.4); ok(Math.abs(h) < .2, `Old Fire Station: forecourt at ${h}`); } ok(Math.abs(LOTS.firehouse.y + HY.roof - 28.7) < .1 && Math.abs(LOTS.firehouse.y + HY.top - 29.1) < .2, 'Old Fire Station: roof');
  const q = at(LOTS.church, -1, 29); ok(Math.abs(q) < .2, `Church: paving at ${q}`); ok(Math.abs(LOTS.church.y + QY.ridge - 59.25) < .1 && Math.abs(LOTS.church.y + QY.cap - 65.6) < .2, 'Church: roof');
  for (const x of [-3, 9, 21]) { const h = at(LOTS.sealife, x, 11); ok(Math.abs(h) < .2, `Marine Life Center: plaza at ${h}`); } ok(Math.abs(LOTS.sealife.y + roofAt(2.8) - 9.7) < .05 && Math.abs(LOTS.sealife.y + roofAt(9.85) - 7.95) < .05, 'Marine Life Center: roof');
  const w = at(LOTS.library, -5, -36); ok(Math.abs(w) < .3, `Public library: paving at ${w}`); ok(Math.abs(LOTS.library.y + LY.ridge - 80) < .1 && Math.abs(LOTS.library.y + LY.east - 78.7) < .1, 'Public library: roof');
  ok(Math.abs(LOTS.students.y + SY.two - 114.5) < .1 && Math.abs(LOTS.hall.y + SY.low - 111.25) < .1 && Math.abs(LOTS.hall.y + SY.glass - 113.7) < .1, 'College: roofs'); for (const x of [12, 39.8]) { const b = at(LOTS.students, x, 0) - .16; ok(Math.abs(b) < .35, `College: the ground at the end of the footbridge is off by ${b}`); } ok(at(LOTS.students, 26, 0) < -2.5, 'College: no room under the footbridge');
  for (const [x, z] of [[0, 13], [18, 0], [-5, 15]]) { const h = at(LOTS.transit, x, z); ok(Math.abs(h) < .3, `Gateway Transit Center: plaza at ${h}`); } ok(Math.abs(LOTS.transit.y + TY.ridge - 15.9) < .1 && Math.abs(LOTS.transit.y + TY.wing - 10.85) < .05, 'Gateway Transit Center: roofs'); const e = at(LOTS.transit, -19.6, -20); ok(e > -1.4 && e < BRIDGE.y, `Gateway Transit Center: the platform at the end of the footbridge is at ${e}`);
}
/** The new ones by West End Park: a person fits under the shelter's low edge, its roof is where the lidar has it, and the floors lie on the ground. */
export function theParksNeighboursStandRight() { ok(over(ROOF.back + .4) - .5 > 2.3 && Math.abs(LOTS.pavilion.y + ROOF.high - 10.4) < .15, 'Open shelter: roof'); ok(EY.grey < EY.glass && EY.glass < EY.tower, 'Events hall: tops');
  for (const [n, l, p] of [['Open shelter', LOTS.pavilion, [[0, 5], [0, -2]]], ['Events hall', LOTS.harborhall, [[0, 28], [0, -30]]], ['Pump house', LOTS.pumphouse, [[8, 14], [14, 0]]], ['Metal warehouse', LOTS.warehouse, [[0, 14], [14, 0]]]] as const) for (const [x, z] of p) { const h = T.at(...place(l, x, z)) - l.y; ok(h < .4 && h > -1.2, `${n}: the ground at ${x}, ${z} is ${h}`); } }
export function noGrassThroughThePaving() { for (const [l, z] of [[LOTS.federal, 1.4], [LOTS.carnegie, 1.4], [LOTS.firehouse, 1.4], [LOTS.church, 28], [LOTS.sealife, 11], [LOTS.library, -36]] as const) { const [x, y] = place(l, 0, z), C = 128, p = paving(Math.floor(x / C) * C, Math.floor(y / C) * C, C); ok(p.some(q => inside(q.p, x, y)), `no paving at building ${l.id}`); } ok(!paving(5000, 5000, 128).length, 'paving everywhere'); }
/** A person can walk from the street corner past the clock tower, under the pavilion, through the arcade and over the footbridge to the buses, without a high step or a wall in the way. */
export function theTransitCenterIsOpen() {
  const l = LOTS.transit, s = transitcenter(T), { v, i } = s.col as unknown as { v: number[]; i: number[] }, P = (k: number) => [v[i[k] * 3], v[i[k] * 3 + 1], v[i[k] * 3 + 2]], sub = (a: number[], b: number[]) => a.map((q, j) => q - b[j]), dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /** How far along d a ray from o meets something solid. */
  const ray = (o: number[], d: number[], most: number) => { let best = most; for (let k = 0; k < i.length; k += 3) { const a = P(k), e = sub(P(k + 1), a), f = sub(P(k + 2), a), p = cross(d, f), m = dot(e, p); if (Math.abs(m) < 1e-9) continue; const t = sub(o, a), u = dot(t, p) / m, q = cross(t, e), w = dot(d, q) / m, r = dot(f, q) / m; if (u >= 0 && w >= 0 && u + w <= 1 && r > 0 && r < best) best = r; } return best; };
  const walk = (n: string, way: [number, number][]) => { let y = NaN, last: number[] | undefined; for (let j = 0; j + 1 < way.length; j++) { const [a, b] = [way[j], way[j + 1]], c = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .4); for (let q = 0; q <= c; q++) { const x = a[0] + (b[0] - a[0]) * q / c, z = a[1] + (b[1] - a[1]) * q / c, [X, Z] = place(l, x, z), g = T.at(X, Z), top = (Number.isNaN(y) ? g : y) + 1.2, h = Math.max(g, top - ray([X, top, Z], [0, -1, 0], 6)); if (last) { ok(Math.abs(h - y) < .4, `${n}: a step of ${(h - y).toFixed(2)} at ${x.toFixed(1)}, ${z.toFixed(1)}`); for (const up of [.6, 1.6]) { const o = [last[0], y + up, last[1]], d = [X - o[0], h - y, Z - o[2]], L = Math.hypot(...d); if (L > .01) ok(ray(o, d.map(e => e / L), L + .3) > L + .29, `${n}: something in the way at ${x.toFixed(1)}, ${z.toFixed(1)}`); } } y = h; last = [X, Z]; } } };
  walk('corner to the buses', [[13, 14], [12.3, 9], [11.4, 4], [7, 1], [-5.8, -4], [-7, -9], [-13.4, -19.4], [-17, -20.3], [-21, -20.3]]); walk('arcade', [[-12.9, 14], [-12.9, 9], [-19.9, 8], [-24, 7.8]]); walk('portico', [[-5.6, 13], [-5.6, 5], [0, 1]]); walk('along Lincoln Street', [[18, 5], [11, 2], [-6, 0]]);
}
