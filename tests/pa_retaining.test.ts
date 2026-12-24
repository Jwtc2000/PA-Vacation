/** The concrete retaining walls of Port Angeles: level ground on both sides, nothing standing in a street (tools/pa/make_retaining.py, src/regions/pa/retaining.ts). */
import fs from 'node:fs';
import { Geo, Col } from '../src/world/geo';
import { Walls, type WallData } from '../src/regions/pa/retaining';
import { street } from './pa_ground';
const RW = JSON.parse(fs.readFileSync('public/data-pa/world.json', 'utf8')).rw as WallData[], ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };

export function groundIsLevelOnBothSidesOfAWall() {
  const w = new Walls([[1, 0, 0, 10, 13, 10, 0, 10, 13, 20, 0, 11, 13]]), bank = (z: number) => 11.5 + Math.max(-1.5, Math.min(1.5, z * .75));          // the high side is to the right: z above 0
  ok(w.at(5, -1, bank(-1)) === 10 && w.at(5, 1, bank(1)) === 13, 'the bank still shows'); ok(Math.abs(w.at(15, -1.5, 0) - 10.5) < .001, 'the foot does not follow the street'); ok(w.at(5, 6, 99) === 99 && w.at(-3, 1, 99) === 99, 'ground clear of the wall changed');
  const a = w.draw(6, -1.5, 2)!, b = w.draw(6, .5, 2)!; ok(a.z === 0 && Math.abs(b.z - .24) < .001 && a.x === 6, 'the ground mesh does not come up to the wall'); ok(w.draw(6, 9, 2) === null, 'far corners move');
  const g = new Geo(0, 0), c = new Col(); w.build(g, c, () => true, true); ok(c.i.length > 0 && g.idx.length > 0, 'nothing was built');
}
export function wallsStandClearOfStreets() {
  ok(RW?.length > 50, 'no walls on the map: run tools/pa/make_retaining.py'); let m = 0, worst = 9;
  for (const [, ...p] of RW) for (let i = 0; i < p.length; i += 4) { ok(p[i + 3] - p[i + 2] > .3 && p[i + 3] - p[i + 2] < 9, `a wall ${(p[i + 3] - p[i + 2]).toFixed(1)} m high at ${p[i]}, ${p[i + 1]}`); if (i) m += Math.hypot(p[i] - p[i - 4], p[i + 1] - p[i - 3]); }
  for (const [, ...p] of RW) worst = Math.min(worst, street(p[p.length >> 3 << 2], p[(p.length >> 3 << 2) + 1])); ok(worst > -1.2, `a wall stands ${-worst} m inside a street`); return `${RW.length} walls, ${m | 0} m`;
}
export function theWallPhotosShowIsThere() { const w = new Walls(RW); for (const [x, z] of [[-160, 74.5], [-133, -275], [29, -85]]) ok((w.find(x, z)?.d ?? 9) < 4.5, `no wall at ${x}, ${z}`); }
