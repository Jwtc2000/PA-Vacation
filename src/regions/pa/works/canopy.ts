/** The steel roofs over the lanes where cars come off the ferry: three bays that each climb to the east. Roof heights are from the 2017 lidar;
 *  the dark steel, the posts on low white pads and the pale ceilings are from street photos of 2026 (Mapillary contributors, CC BY-SA 4.0). */
import * as THREE from 'three';
import { Kit, KM } from '../../../world/kit';
import { pole, quad } from '../fleet/hull';
import type { Solid } from './yardworks';
type V = [number, number, number];
/** The long axis, starting at the west end, and each bay: from, to, and the roof's height at both. */
export const CANOPY = { x: -103.2, z: -306, dx: .8126, dz: .5828, wide: 11.6, bays: [[-.6, 9, 9.95, 11.6], [9, 16.4, 10.45, 11.65], [16.4, 26, 10.4, 11.9]] } as const;
export function canopy(ground: (x: number, z: number) => number, sea: number) {
  const k = new Kit(), solids: Solid[] = [], C = CANOPY, up = (y: number) => y - sea, w = C.wide / 2, at = (s: number, y: number, t: number): V => [C.x + C.dx * s - C.dz * t, up(y), C.z + C.dz * s + C.dx * t], yaw = Math.atan2(-C.dz, C.dx), BLUE = { c: '#3d474c', g: .5 }, ROOF = { c: '#a9adaa', g: .6, m: .1 };
  const g = (s: number, t: number) => { const p = at(s, 0, t); return ground(p[0], p[2]); }, post = (s: number, t: number, top: number) => { const y = g(s, t), p = at(s, 0, t); const h = top - y + .1, m = up(y + h / 2); for (const e of [-.15, .15]) k.box(.3, h, .035, { p: [p[0] + Math.sin(yaw) * e, m, p[2] + Math.cos(yaw) * e], r: [0, yaw, 0], ...BLUE }); k.box(.03, h, .3, { p: [p[0], m, p[2]], r: [0, yaw, 0], ...BLUE }); k.box(.85, .3, .85, { p: [p[0], up(y + .1), p[2]], r: [0, yaw, 0], c: '#b9b8b0', g: .95 }); solids.push({ x: p[0], y: y + 1.5, z: p[2], hx: .3, hy: 1.6, hz: .3, yaw: 0 }); };
  for (const [a, b, ya, yb] of C.bays) {
    quad(k, at(a, ya, -w), at(a, ya, w), at(b, yb, w), at(b, yb, -w), ROOF); quad(k, at(a, ya - .28, w), at(a, ya - .28, -w), at(b, yb - .28, -w), at(b, yb - .28, w), { c: '#b4b2a6', g: .8 });
    for (const t of [w, -w]) { const q: V[] = [at(a, ya - .5, t), at(b, yb - .5, t), at(b, yb + .05, t), at(a, ya + .05, t)]; quad(k, q[0], q[1], q[2], q[3], BLUE); quad(k, q[3], q[2], q[1], q[0], BLUE); } for (const [s, y] of [[a, ya], [b, yb]]) { const p = at(s, y - .22, 0); k.box(.14, .55, C.wide, { p, r: [0, yaw, 0], ...BLUE }); }
    for (const s of [.32, .68]) { const p = at(a + (b - a) * s, ya + (yb - ya) * s - .42, 0); k.box(.5, .1, .5, { p, r: [0, yaw, 0], c: '#fff3d8', e: 7 }); }
  }
  // four posts on each side: red boards on the ones by the street; round mirrors, small white notices and low tables on the ones by the lanes
  for (const [s, y] of [[.3, 9.75], [9.2, 10.2], [17.1, 10.2], [25.3, 11.4]]) for (const t of [w - 1.6, 1.6 - w]) {
    post(s, t, y); const e = t > 0 ? 1 : -1, r = yaw + (e > 0 ? 0 : Math.PI), h = g(s, t), q = (a: number, v: number, o: number): V => at(s + a, h + v, t + o); if (e > 0) { if (s < 20) { k.box(.62, .5, .02, { p: q(0, 2.05, .2), r: [0, r, 0], c: '#b9b2ac', g: .6 }); k.box(.56, .44, .02, { p: q(0, 2.05, .21), r: [0, r, 0], c: '#a5343c', g: .6 }); for (const v of [.09, -.09]) k.box(.44, .1, .01, { p: q(0, 2.05 + v, .225), r: [0, r, 0], c: '#d8d2cc', g: .6 }); } }
    else if (s < 20) { k.sph(.3, { p: q(.36, 2.45, .1), s: [1, 1, .6], c: '#8f9796', m: .8, g: .12 }, 14); pole(k, q(.1, 2.62, 0), q(.34, 2.5, 0), .02, BLUE, 5); k.box(.3, .4, .02, { p: q(0, 1.6, .2), r: [0, yaw, 0], c: '#c9ccc4', g: .6 }); k.box(1.7, .05, .65, { p: q(-.2, .78, .75), r: [0, yaw, 0], c: '#6f7576', m: .4, g: .5 }); for (const a of [-.95, .55]) for (const o of [.48, 1.02]) k.box(.05, .78, .05, { p: q(a, .39, o), r: [0, yaw, 0], c: '#5b6162', m: .4, g: .5 }); }
  }
  const m = new THREE.Mesh(k.geo(), KM); m.castShadow = m.receiveShadow = true; return { m, solids };
}
