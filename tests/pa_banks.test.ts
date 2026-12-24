/** The steep land of Port Angeles against the 2017 lidar survey (USGS 1 m elevation model): bluffs, ravine sides and embankments beside streets keep their real height (tools/grade_roads.py, tools/carve_water.py). */
import fs from 'node:fs';
import { readGrid } from '../server/grid.js';
const O = 'public/data-pa/', M = JSON.parse(fs.readFileSync(O + 'world.json', 'utf8')), T = readGrid(fs.readFileSync(O + 'terrain.bin'));
const at = (x: number, z: number) => { const c = (x - M.x0) / M.cell - .5, r = (z - M.z0) / M.cell - .5, i = c | 0, j = r | 0, a = c - i, b = r - j, k = j * M.w + i; return M.hmin + M.hs * ((T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + M.w] * (1 - a) + T[k + M.w + 1] * a) * b); };
// x, z and the surveyed height, each on a slope that an earlier grading had cut down or filled up by 2 to 9 m
const SURVEY: [string, number, number, number][] = [
  ['hill over a street in the east', 1724, 501, 26.6], ['bank above a street, west', -1624, 1090, 77.4], ['ravine side below the same street', -1604, 1090, 64.3], ['ravine side, far east', 3265, 594, 35.2],
  ['bluff behind the west side', -2698, -1200, 48.4], ['ravine at a dead end', 1663, 1344, 48.2], ['bluff behind downtown', 8, -10, 18.6], ['Peabody Creek ravine under the Lauridsen bridge', 306, 1522, 53]];
export function steepLandKeepsItsSurveyedHeight() {
  const off = SURVEY.map(([n, x, z, y]) => ({ n, d: at(x, z) - y })), bad = off.filter(o => Math.abs(o.d) > .6);
  if (bad.length) throw new Error(bad.map(o => `${o.n}: ${o.d.toFixed(1)} m off`).join('; ')); return `${off.length} slopes within ${Math.max(...off.map(o => Math.abs(o.d))).toFixed(1)} m`;
}
