import fs from 'fs';
import { PerspectiveCamera, Vector3 } from 'three';
import { climb, layout, startWords } from '../src/pa/title';
import { ferryPath, titlePath, type Shot } from '../src/pa/titleCam';
import { CLIMB } from '../src/pa/climb';
import { L2, half } from '../src/regions/edmonds/boat';
import { BERTH, local } from '../src/regions/edmonds/dock';
import { readGrid } from '../server/grid.js';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, HEIGHTS = [0, .25, .5, .75, 1], LAP = Math.ceil(2 * Math.PI / .035);
/** Rides a path at five heights and says how close it comes to the ground and how fast it drifts. */
function ride(path: (t: number, up: number) => Shot, dir: string, secs: number, each?: (s: Shot, sea: number) => void) {
  const m = JSON.parse(fs.readFileSync(`public/${dir}/world.json`, 'utf8')), h = readGrid(fs.readFileSync(`public/${dir}/terrain.bin`)); let low = 1e9, fast = 0;
  const T = (x: number, z: number) => m.hmin + h[Math.round((z - m.z0) / m.cell) * m.w + Math.round((x - m.x0) / m.cell)] * m.hs;
  for (const up of HEIGHTS) for (let t = 0; t < secs; t++) { const s = path(t, up), [x, y, z] = s.at, n = path(t + 1, up).at; low = Math.min(low, m.lake + y - T(x, z), y); fast = Math.max(fast, Math.hypot(n[0] - x, n[1] - y, n[2] - z)); each?.(s, m.lake); }
  return { low, fast };
}

/** Port Angeles: clear of the ground at every height, slow, and always facing the town and the mountains with downtown (Conrad Dyar fountain) in view. */
export function theHarbourGlide() {
  const c = new PerspectiveCamera(62, 16 / 9, .1, 3000), d = new Vector3(); let a = 9, b = -9;
  const { low, fast } = ride(titlePath, 'data-pa', LAP, ({ at, to }) => { c.position.set(...at); c.lookAt(...to); c.updateMatrixWorld(); c.getWorldDirection(d); ok(d.z > .5, 'looks away from the mountains'); const x = new Vector3(-214, 10, -63).project(c).x; a = Math.min(a, x); b = Math.max(b, x); });
  ok(low > 25, `only ${low.toFixed(1)} m above the ground`); ok(fast < 12, `${fast.toFixed(1)} m/s is too fast for a backdrop`); ok(a > -1 && b < 1, `downtown sits between ${a.toFixed(2)} and ${b.toFixed(2)} across the screen`); return `at least ${low.toFixed(0)} m up, at most ${fast.toFixed(1)} m/s, downtown ${a.toFixed(2)} to ${b.toFixed(2)}`;
}
/** Edmonds: over the water or the shore, never through the ferry at its berth, and the boat always in the picture. */
export function theViewOfTheFerry() {
  const c = new PerspectiveCamera(62, 16 / 9, .1, 3000); let near = 1e9;
  const { low, fast } = ride(ferryPath, 'data-edmonds', 600, ({ at, to }) => { const [s, t] = local(at[0], at[2]), z = BERTH.s - s, x = t - BERTH.t; near = Math.min(near, Math.abs(z) < L2 ? Math.abs(x) - half(z) : Math.hypot(x, Math.abs(z) - L2)); c.position.set(...at); c.lookAt(...to); c.updateMatrixWorld(); const p = new Vector3(-190, 8, -25).project(c); ok(Math.abs(p.x) < 1 && p.y < .95 && p.y > -.6 && p.z < 1, `the ferry is at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}`); });
  ok(low > 5, `only ${low.toFixed(1)} m above the ground or the water`); ok(near > 30, `${near.toFixed(0)} m from the boat`); ok(fast < 5, `${fast.toFixed(1)} m/s`); return `at least ${low.toFixed(0)} m up and ${near.toFixed(0)} m from the boat, at most ${fast.toFixed(1)} m/s`;
}
/** The line is the climb it says it is: from the sea to the height on the sign at the top. */
export function theLineIsTheRealClimb() { const top = Math.max(...CLIMB) * 3.28084; ok(CLIMB[0] === 0 && Math.abs(top - 5242) < 40, `${top.toFixed(0)} ft`); ok(climb(0) === 0 && climb(1) === 1, 'ends'); return `${top.toFixed(0)} ft`; }
/** On every screen: each choice is on the screen, big enough to press, clear of the others, right by its stop on the line, and higher than the one before. */
export function theMenuFitsEveryScreen() {
  const out: string[] = []; for (const [w, t] of [[1920, 1080], [2560, 1080], [1280, 720], [1024, 768], [844, 390], [740, 360], [390, 844], [360, 640], [768, 1024]]) for (const n of [6, 8, 9]) for (const k of [.85, 1, 1.4]) {
    const P = layout(w, t, n, k), S = P.stops, id = `${w}x${t}, ${n} choices, text ${k}`; S.forEach((s, i) => {
      const [x, y, a, b] = s.box; ok(x >= 0 && y >= 0 && x + a <= w + 1 && y + b <= t + 1, `${id}: choice ${i} leaves the screen`); ok(a >= 60 && b >= 40, `${id}: choice ${i} is ${a.toFixed(0)} by ${b.toFixed(0)}`); const q = P.sun(i); ok(Math.hypot(q[0] - s.x, q[1] - s.y) < .5, `${id}: the sun misses stop ${i}`);
      const p = S[i - 1]; if (p) { ok(s.y <= p.y + (P.up ? -30 : 12), `${id}: choice ${i} is not above the last`); const [px, py, pa] = p.box; ok(P.up ? y + b <= py + 1 : x >= px + pa - 1, `${id}: choices ${i - 1} and ${i} overlap`); }
    }); if (n === 8 && k === 1) out.push(`${w}x${t} ${P.up ? 'up' : 'across'}`);
  } return out.join(', ');
}
/** The opening asks for the press the player can make: a click, a tap or the controller's A. */
export function theOpeningAsksForAPress() {
  const q = [['keys', false], ['keys', true], ['touch', false], ['pad', false], ['pad', true]].map(([m, c]) => startWords(m as string, c as boolean)[0]); ok(q.join() === 'Click to start,Tap to start,Tap to start,Press A to start,Press A to start', q.join()); return q[0];
}
