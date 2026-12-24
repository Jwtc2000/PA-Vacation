// The hand-made landmarks of src/regions/pa/landmarks: each stands where the map has the building it replaces, which world.ts leaves out.
import fs from 'fs';
import { readGrid } from '../server/grid.js';
import { Terrain, type ChunkData, type WorldMeta } from '../src/world/types';
import type { Site } from '../src/regions/pa/landmarks/build';
import { federal, Y as FY } from '../src/regions/pa/landmarks/federal';
import { LOTS, paving, place, type Lot } from '../src/regions/pa/landmarks/lots';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, D = 'public/data-pa/';
const T = new Terrain(JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')) as WorldMeta, readGrid(fs.readFileSync(D + 'terrain.bin')), new Uint16Array(), undefined as never);
const inside = (p: number[], x: number, z: number) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
const C = fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData);
/** Each model, the ground it covers in its own frame (x0, z0, x1, z1 boxes), and the triangles it may have. */
const ALL: [string, Lot, () => Site, [number, number, number, number][], number][] = [
  ['Federal Building', LOTS.federal, () => federal(T), [[-15, -13.5, 15, 0], [-9.9, -26, 9.9, -13.5]], 60000],
];
/** Most of the model lies on the building it stands in for, and no other building, tree or street is in the way. */
export function theirLotsAreClear() {
  const out: string[] = []; for (const [n, l, , boxes] of ALL) { let all = 0, own = 0;
    for (const [x0, z0, x1, z1] of boxes) for (let x = x0; x <= x1; x += 1.5) for (let z = z0; z <= z1; z += 1.5) { all++; const [X, Z] = place(l, x, z); for (const c of C) { for (const b of c.b ?? []) if (inside(b.p, X, Z)) { ok(b.i === l.id, `${n}: building ${b.i} at ${x}, ${z}`); own++; } const t = c.t ?? []; for (let i = 0; i < t.length; i += 5) ok(Math.hypot(t[i] - X, t[i + 1] - Z) > 1, `${n}: a tree at ${x}, ${z}`); } }
    ok(own > all * .85, `${n}: ${own} of ${all} spots on building ${l.id}. The buildings may have new numbers: see lots.ts`); out.push(`${n} ${own}/${all}`); } return out.join(', ');
}
export function theyAreSoundAndNotTooHeavy() {
  const out: string[] = []; for (const [n, , f, , most] of ALL) { const s = f(), q = s.k.geo(), t = Math.round(q.attributes.position.count / 3 + s.g.idx.length / 3); ok(t < most, `${n}: ${t} triangles`); ok([...q.attributes.position.array, ...s.g.pos, ...s.g.nor, ...s.g.uv, ...s.col.v].every(Number.isFinite), `${n}: broken numbers`); ok(s.col.i.length > 100, `${n}: hollow`); out.push(`${n} ${t}`); } return out.join(', ') + ' triangles';
}
/** Doorsteps meet the ground: from the sidewalk to the floor in risers a person can take. */
export function theirHeightsAreReal() {
  const at = (l: Lot, x: number, z: number) => T.at(...place(l, x, z)) - l.y; const f = at(LOTS.federal, 0, 3); ok(Math.abs(f) < .35, `Federal Building: sidewalk at ${f}`); ok(Math.abs(LOTS.federal.y + FY.top - 17.2) < .15 && Math.abs(LOTS.federal.y + FY.ridge - 20.1) < .1, 'Federal Building: roof'); ok(FY.floor - f < .75, 'Federal Building: steps');
}
export function noGrassThroughThePaving() { for (const l of [LOTS.federal]) { const p = paving(i => i === l.id); ok(p.length > 0 && inside(p[0].p, ...place(l, 0, 1.4)), 'no paving'); } ok(!paving(() => false).length, 'paving everywhere'); }
