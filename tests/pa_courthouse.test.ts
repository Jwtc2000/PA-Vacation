// The Clallam County Courthouse: src/regions/pa/courthouse.ts builds it where tools/pa/split_courthouse.py took a plain box away.
import fs from 'fs';
import type { ChunkData } from '../src/world/types';
import { COURT, courthouse, hands, place, Y } from '../src/regions/pa/courthouse';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, D = 'public/data-pa/';
const inside = (p: number[], x: number, z: number) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
/** No map building, tree or street post stands where the courthouse or its steps do. A failure means building 98 came back: run tools/pa/split_courthouse.py. */
export function theLotIsClear() {
  const C = fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData); let n = 0;
  for (let x = -15; x <= 15; x += 3) for (let z = -19; z <= 5; z += 3) { if (z > 1 && Math.abs(x) > 3) continue; n++; const [X, Z] = place(x, z); for (const c of C) { for (const b of c.b ?? []) ok(!inside(b.p, X, Z), `building ${b.i} at ${X.toFixed(1)}, ${Z.toFixed(1)}`); const t = c.t ?? []; for (let i = 0; i < t.length; i += 5) ok(Math.hypot(t[i] - X, t[i + 1] - Z) > 1.6, 'a tree'); for (const p of c.p ?? []) ok(Math.hypot(p[1] - X, p[2] - Z) > 1.6, p[0]); } }
  return `${n} spots`;
}
/** The size on record: 82 ft from the street to the top of the tower, whose brick shaft is about 16 ft square, and the roof height of the lidar. */
export function itHasItsRealSize() {
  const { k, col, g } = courthouse(0), q = k.geo(); q.computeBoundingBox(); const top = q.boundingBox!.max.y; ok(Math.abs(top + 25.35 - 23.3 - 25) < 1.6, `tower ${top}`); ok(Math.abs(Y.top + 25.35 - 36.96) < .3, 'roof'); ok(q.attributes.position.count / 3 < 40000 && g.idx.length / 3 < 6000, `${q.attributes.position.count / 3} triangles`); ok(col.i.length > 60, 'no collision'); return `${top.toFixed(1)} m, ${Math.round(q.attributes.position.count / 3 + g.idx.length / 3)} triangles`;
}
/** The front looks west to Lincoln Street, and the hands go the right way round. */
export function itFacesTheStreet() {
  const [ax, az] = place(0, 0), [bx] = place(0, 10); ok(bx < ax && Math.hypot(ax - COURT.x, az - COURT.z) < 1e-9, 'faces away'); const [h, m] = hands(15.5); ok(Math.abs(h - 3.5 / 12 * 2 * Math.PI) < 1e-9 && Math.abs(m - Math.PI) < 1e-9, `${h} ${m}`);
}
