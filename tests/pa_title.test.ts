import fs from 'fs';
import { PerspectiveCamera, Vector3 } from 'three';
import { titleCamera, titlePath } from '../src/pa/titleCam';
import { readGrid } from '../server/grid.js';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const LAP = 2 * Math.PI / .035;

/** The Port Angeles title camera stays off the shore side of the harbour, clear of the ground, and moves smoothly, all the way round its path. */
export function titleCameraGlidesClearOfTheGround() {
  const m = JSON.parse(fs.readFileSync('public/data-pa/world.json', 'utf8')), h = readGrid(fs.readFileSync('public/data-pa/terrain.bin')); let low = 1e9, fast = 0;
  const T = (x: number, z: number) => m.hmin + h[Math.round((z - m.z0) / m.cell) * m.w + Math.round((x - m.x0) / m.cell)] * m.hs;
  for (let t = 0; t < LAP; t++) { const { at: [x, y, z] } = titlePath(t), n = titlePath(t + 1).at; low = Math.min(low, m.lake + y - T(x, z)); fast = Math.max(fast, Math.hypot(n[0] - x, n[1] - y, n[2] - z)); }
  ok(low > 40, `only ${low.toFixed(1)} m above the ground`); ok(fast < 12, `${fast.toFixed(1)} m/s is too fast for a backdrop`); const a = titlePath(0).at, b = titlePath(LAP).at; ok(Math.hypot(...a.map((v, i) => v - b[i])) < .01, 'the path does not close');
  return `at least ${low.toFixed(0)} m up, at most ${fast.toFixed(1)} m/s`;
}
/** It always faces the town and the mountains, and downtown (Conrad Dyar fountain) stays in view, clear of the menu on the right. */
export function titleCameraKeepsDowntownBesideTheMenu() {
  const c = new PerspectiveCamera(62, 16 / 9, .1, 3000), d = new Vector3(); let a = 9, b = -9;
  for (let t = 0; t < LAP; t++) { titleCamera(c, t, .96); c.updateMatrixWorld(); c.getWorldDirection(d); ok(d.z > .5, `looks away from the mountains at ${t} s`); const x = new Vector3(-214, 10, -63).project(c).x; a = Math.min(a, x); b = Math.max(b, x); }
  ok(a > -1 && b < .5, `downtown sits between ${a.toFixed(2)} and ${b.toFixed(2)} across the screen`); return `${a.toFixed(2)} to ${b.toFixed(2)}`;
}
