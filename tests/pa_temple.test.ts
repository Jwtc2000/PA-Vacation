// The Masonic Temple: src/regions/pa/temple.ts builds it where the map has a plain house, building 1275, which world.ts leaves out.
import fs from 'fs';
import type { ChunkData } from '../src/world/types';
import { COLS, LONG, temple, Y } from '../src/regions/pa/temple';
import { place, STEPS, TEMPLE, underSteps } from '../src/regions/pa/temple_lot';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, D = 'public/data-pa/';
const inside = (p: number[], x: number, z: number) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
const chunks = () => fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData), slope = (_: number, z: number) => z < 6 ? -.8 : z > 9 ? -2.3 : -.8 - (z - 6) / 2;
/** The house it stands in for is still where it was, and nothing else is in the way. A failure means the map's buildings were numbered anew: find the one at Lincoln and 7th again. */
export function theLotIsClear() {
  const C = chunks(); let n = 0, own = 0;
  for (let x = -12; x <= 12; x += 3) for (let z = -30; z <= STEPS.z1; z += 3) { if (z > 0 && Math.abs(x) > 8) continue; n++; const [X, Z] = place(x, z); for (const c of C) { for (const b of c.b ?? []) if (inside(b.p, X, Z)) { ok(b.i === TEMPLE.id, `building ${b.i} at ${X.toFixed(1)}, ${Z.toFixed(1)}`); own++; } const t = c.t ?? []; for (let i = 0; i < t.length; i += 5) ok(Math.hypot(t[i] - X, t[i + 1] - Z) > 1.6, 'a tree'); for (const p of c.p ?? []) ok(Math.hypot(p[1] - X, p[2] - Z) > 1.1, `${p[0]} at ${x}, ${z}`); } }
  ok(own > n * .7, `${own} of ${n} spots on building ${TEMPLE.id}`); return `${n} spots`;
}
/** The roof of the 2017 lidar: eaves 46.05 m and the flat top 49.6 m above the sea, over a portico floor at 34.5 m; and a model that is not too heavy. */
export function itHasItsRealSize() {
  const { k, col, g } = temple(0, slope), q = k.geo(); q.computeBoundingBox(); const b = q.boundingBox!; ok(Math.abs(Y.eaves + 34.5 - 46.05) < .2 && Math.abs(Y.deck + 34.5 - 49.6) < .1, 'roof'); ok(Math.abs(b.min.z + 31.2) < .3 && Math.abs(b.max.z - STEPS.z1) < .4, `from ${b.min.z} to ${b.max.z}`);
  const t = q.attributes.position.count / 3 + g.idx.length / 3; ok(t < 60000, `${t} triangles`); ok([...q.attributes.position.array].every(Number.isFinite) && col.i.length > 100 && col.v.every(Number.isFinite), 'broken numbers'); return `${Math.round(t)} triangles`;
}
/** The front looks north-east to Lincoln Street, and the steps end before the street does, in risers a person can take. */
export function itFacesTheStreet() {
  const [ax, az] = place(0, 0), [bx, bz] = place(0, 10); ok(bx > ax && bz > az && Math.abs(Math.hypot(bx - ax, bz - az) - 10) < .01, 'faces away'); const rise = 2.3 / STEPS.n; ok(rise > .1 && rise < .2, `risers of ${rise}`);
  const R = chunks().flatMap(c => c.r ?? []).filter(r => r.k === 'A'); for (const c of COLS) { const [X, Z] = place(TEMPLE.mid + c, STEPS.z1); for (const r of R) for (let i = 0; i + 3 < r.p.length; i += 2) { const [x0, z0, x1, z1] = r.p.slice(i, i + 4), l = (x1 - x0) ** 2 + (z1 - z0) ** 2 || 1, t = Math.max(0, Math.min(1, ((X - x0) * (x1 - x0) + (Z - z0) * (z1 - z0)) / l)); ok(Math.hypot(X - x0 - t * (x1 - x0), Z - z0 - t * (z1 - z0)) > r.w / 2 + 1.2, `no sidewalk left before the steps at ${c}`); } }
}
/** Windows keep to their wall and clear of each other, and the ground under the steps is concrete. */
export function theWindowsFit() {
  for (const s of Object.values(LONG)) for (const row of [s.up.map(([t, w]) => [t, w + .72]), s.low.map(([t, w]) => [t, w + .74])]) for (let i = 0; i < row.length; i++) { const [t, w] = row[i]; ok(t - w / 2 > .3 && t + w / 2 < TEMPLE.deep - .3, `a window at ${t}`); if (i) ok(t - w / 2 > row[i - 1][0] + row[i - 1][1] / 2, `windows meet at ${t}`); }
  const [x, z] = place(TEMPLE.mid, STEPS.z1 - 1); ok(underSteps().some(a => inside(a.p, x, z)), 'grass under the steps');
}
