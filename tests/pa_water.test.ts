import fs from 'fs';
import { regionOf } from '../src/core/region';
import { readGrid } from '../server/grid.js';
import { ribbon, type Stream } from '../src/world/streams';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', m = JSON.parse(fs.readFileSync(D + 'world.json', 'utf8')), S: Stream[] = JSON.parse(fs.readFileSync(D + 'streams.json', 'utf8')).s;
type G = { x0: number; z0: number; w: number; h: number; cell: number; hmin: number; hs: number };
const grid = (g: G, f: string) => { const h = readGrid(fs.readFileSync(D + f)); return (x: number, z: number) => g.hmin + h[Math.floor((z - g.z0) / g.cell) * g.w + Math.floor((x - g.x0) / g.cell)] * g.hs; };
const near = grid(m, 'terrain.bin'), outer = grid(m.outer, 'outer.bin');

/** Lidar flown at another tide left these as a dry shelf: the shore either side of the Ennis Creek mouth, and the strait past the map's edges. */
export function theSeaIsWater() {
  for (const [x, z] of [[2000, 100], [2500, 260], [3300, 290], [3640, 300], [0, -1500], [-3000, -2500]]) ok(near(x, z) < m.lake - .2, `${x}, ${z} is dry (${near(x, z).toFixed(2)} m)`);
  for (const [x, z] of [[-6000, -3000], [4500, 0], [5300, 200]]) ok(outer(x, z) < m.lake - .2, `outside the map ${x}, ${z} is dry (${outer(x, z).toFixed(2)} m)`);
}
/** Water runs downhill inside its bed, and Ennis Creek reaches the sea. */
export function creeksRunDownhillToTheSea() {
  ok(!!regionOf('pa').streams && !regionOf('uw').streams, 'only Port Angeles has streams.json');
  const names = new Set(S.map(s => s.n)); for (const n of ['Ennis Creek', 'White Creek', 'Peabody Creek', 'Valley Creek', 'Tumwater Creek', 'Lees Creek']) ok(names.has(n), `no ${n}`);
  let over = 0, all = 0; for (const s of S) for (let i = 0; i < s.p.length; i += 3) { all++; if (i) ok(s.p[i + 1] <= s.p[i - 2] + .011, `${s.n} climbs at ${s.p[i]}, ${s.p[i + 2]}`); if (near(s.p[i], s.p[i + 2]) > s.p[i + 1] + .05) over++; }
  ok(over / all < .06, `${over} of ${all} points are under the ground`);
  const e = S.filter(s => s.n === 'Ennis Creek').pop()!.p; ok(e[e.length - 2] < m.lake + .5 && near(e[e.length - 3], e[e.length - 1]) < m.lake + .1, 'Ennis Creek stops short of the sea');
  return `${S.length} stretches, ${over} of ${all} points under ground`;
}
export function ribbonFollowsTheLine() {
  const r = ribbon({ n: 'x', w: 4, p: [0, 5, 0, 10, 4, 0, 20, 4, 0] }); ok(r.pos.length === 18 && r.ix.length === 12, 'size'); ok(Math.abs(Math.abs(r.pos[2] - r.pos[5]) - 5.4) < .01, 'width'); ok(r.q[12] === 20 && r.q[2] > 0, 'distance and fall');
}
