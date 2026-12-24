// The hand-made landmarks of src/regions/pa/landmarks: each stands where the map has the building it replaces, which world.ts leaves out.
import fs from 'fs';
import { readGrid } from '../server/grid.js';
import { Terrain, type ChunkData, type WorldMeta } from '../src/world/types';
import type { Site } from '../src/regions/pa/landmarks/build';
import { church, Y as QY } from '../src/regions/pa/landmarks/church';
import { hall, students, Y as SY } from '../src/regions/pa/landmarks/college';
import { federal, Y as FY } from '../src/regions/pa/landmarks/federal';
import { carnegie, Y as CY } from '../src/regions/pa/landmarks/carnegie';
import { firehouse, Y as HY } from '../src/regions/pa/landmarks/firehouse';
import { library, Y as LY } from '../src/regions/pa/landmarks/library';
import { roofAt, sealife } from '../src/regions/pa/landmarks/sealife';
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
}
export function noGrassThroughThePaving() { for (const [l, z] of [[LOTS.federal, 1.4], [LOTS.carnegie, 1.4], [LOTS.firehouse, 1.4], [LOTS.church, 28], [LOTS.sealife, 11], [LOTS.library, -36]] as const) { const [x, y] = place(l, 0, z), C = 128, p = paving(Math.floor(x / C) * C, Math.floor(y / C) * C, C); ok(p.some(q => inside(q.p, x, y)), `no paving at building ${l.id}`); } ok(!paving(5000, 5000, 128).length, 'paving everywhere'); }
