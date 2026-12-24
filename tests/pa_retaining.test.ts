/** The concrete retaining walls of Port Angeles: level ground on both sides, nothing standing in a street (tools/pa/make_retaining.py, src/regions/pa/retaining.ts). */
import fs from 'node:fs';
import { Geo, Col } from '../src/world/geo';
import { Walls, type WallData } from '../src/regions/pa/retaining';
import { street } from './pa_ground';
const RW = JSON.parse(fs.readFileSync('public/data-pa/world.json', 'utf8')).rw as WallData[], ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };

export function groundIsLevelOnBothSidesOfAWall() {
  const w = new Walls([[1, 0, 0, 10, 13, 10, 0, 10, 13, 20, 0, 11, 13]]), bank = (z: number) => 11.5 + Math.max(-1.5, Math.min(1.5, z * .75));          // the high side is to the right: z above 0
  ok(w.at(5, -1, bank(-1)) === 10 && w.at(5, 1, bank(1)) === 13, 'the bank still shows'); ok(Math.abs(w.at(15, -1.5, 0) - 10.5) < .001, 'the foot does not follow the street'); ok(w.at(5, 6, 99) === 99 && w.at(-3, 1, 99) === 99, 'ground clear of the wall changed');
  const T = { at: (x: number, z: number) => w.at(x, z, bank(z)), normal: (_x: number, _z: number, o: number[]) => { o[0] = 0; o[1] = 1; o[2] = 0; return o; } }, n = 8, m = n + 3, idx: number[] = [], pos = new Float32Array(m * m * 3);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const x = Math.min(Math.max(i - 1, 0), n) * 2, z = Math.min(Math.max(j - 1, 0), n) * 2; pos.set([x, T.at(x, z), z], (j * m + i) * 3); if (i < m - 1 && j < m - 1) { const a = j * m + i; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } }
  const f = w.refine({ pos, nor: new Float32Array(m * m * 3), idx: new Uint32Array(idx) }, 0, 0, n, 2, T); ok(f.idx.length > idx.length, 'the ground mesh is as coarse as before');
  for (let k = 0; k < f.idx.length; k += 3) { const v = [0, 1, 2].map(e => f.idx[k + e] * 3), y = v.map(e => f.pos[e + 1]), z = v.map(e => f.pos[e + 2]), x = v.map(e => f.pos[e]); if (Math.max(...y) - Math.min(...y) > 1.6 && Math.min(...x) > 2 && Math.max(...x) < 15.9) ok(Math.min(...z) >= 0 && Math.max(...z) < .6, `the step shows in front of the wall at ${x[0]}, ${z}`); }
  const g = new Geo(0, 0), c = new Col(); w.build(g, c, () => true, true, () => 10); ok(c.i.length > 0 && g.idx.length > 0, 'nothing was built');
}
export function wallsStandClearOfStreets() {
  ok(RW?.length > 50, 'no walls on the map: run tools/pa/make_retaining.py'); let m = 0, worst = 9;
  for (const [, ...p] of RW) for (let i = 0; i < p.length; i += 4) { ok(p[i + 3] - p[i + 2] > .3 && p[i + 3] - p[i + 2] < 9, `a wall ${(p[i + 3] - p[i + 2]).toFixed(1)} m high at ${p[i]}, ${p[i + 1]}`); if (i) m += Math.hypot(p[i] - p[i - 4], p[i + 1] - p[i - 3]); }
  for (const [, ...p] of RW) worst = Math.min(worst, street(p[p.length >> 3 << 2], p[(p.length >> 3 << 2) + 1], ['ser'])); ok(worst > -1.2, `a wall stands ${-worst} m inside a street`); return `${RW.length} walls, ${m | 0} m`;
}
export function theWallPhotosShowIsThere() { const w = new Walls(RW); for (const [x, z] of [[-160, 74.5], [-133, -275], [29, -85]]) ok((w.find(x, z)?.d ?? 9) < 4.5, `no wall at ${x}, ${z}`); }
