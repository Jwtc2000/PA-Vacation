/** The steel roofs over the lanes where cars come off the ferry: three bays that each climb to the east, and a low one over the way people walk. Roof heights are from the 2017 lidar;
 *  the dark steel, the posts on low white pads and the pale ceilings are from street photos of 2026 (Mapillary contributors, CC BY-SA 4.0). */
import * as THREE from 'three';
import { Kit, KM } from '../../../world/kit';
import { GLASS, pole, quad } from '../fleet/hull';
import type { Solid } from './yardworks';
type V = [number, number, number];
/** The long axis, starting at the west end, and each bay: from, to, and the roof's height at both. */
export const CANOPY = { x: -103.2, z: -306, dx: .8126, dz: .5828, wide: 11.6, bays: [[-.6, 9, 9.95, 11.6], [9, 16.4, 10.45, 11.65], [16.4, 26, 10.4, 11.9]] } as const;
export const WALKWAY = { a: [-79.6, -296.6], b: [-72.3, -310.2], wide: 3.8, top: 8.4 } as const;
export function canopy(ground: (x: number, z: number) => number, sea: number) {
  const k = new Kit(), solids: Solid[] = [], C = CANOPY, up = (y: number) => y - sea, w = C.wide / 2, at = (s: number, y: number, t: number): V => [C.x + C.dx * s - C.dz * t, up(y), C.z + C.dz * s + C.dx * t], yaw = Math.atan2(-C.dz, C.dx), BLUE = { c: '#3d474c', g: .5 }, ROOF = { c: '#a9adaa', g: .6, m: .1 };
  const g = (s: number, t: number) => { const p = at(s, 0, t); return ground(p[0], p[2]); }, post = (s: number, t: number, top: number) => { const y = g(s, t), p = at(s, 0, t); const h = top - y + .1, m = up(y + h / 2); for (const e of [-.15, .15]) k.box(.3, h, .035, { p: [p[0] + Math.sin(yaw) * e, m, p[2] + Math.cos(yaw) * e], r: [0, yaw, 0], ...BLUE }); k.box(.03, h, .3, { p: [p[0], m, p[2]], r: [0, yaw, 0], ...BLUE }); k.box(.85, .3, .85, { p: [p[0], up(y + .1), p[2]], r: [0, yaw, 0], c: '#b9b8b0', g: .95 }); solids.push({ x: p[0], y: y + 1.5, z: p[2], hx: .3, hy: 1.6, hz: .3, yaw: 0 }); };
  for (const [a, b, ya, yb] of C.bays) {
    quad(k, at(a, ya, -w), at(a, ya, w), at(b, yb, w), at(b, yb, -w), ROOF); quad(k, at(a, ya - .28, w), at(a, ya - .28, -w), at(b, yb - .28, -w), at(b, yb - .28, w), { c: '#b4b2a6', g: .8 });
    for (const t of [w, -w]) { const q: V[] = [at(a, ya - .5, t), at(b, yb - .5, t), at(b, yb + .05, t), at(a, ya + .05, t)]; quad(k, q[0], q[1], q[2], q[3], BLUE); quad(k, q[3], q[2], q[1], q[0], BLUE); } for (const [s, y] of [[a, ya], [b, yb]]) { const p = at(s, y - .22, 0); k.box(.14, .55, C.wide, { p, r: [0, yaw, 0], ...BLUE }); }
    for (let i = 1; i < 6; i++) { const f = i / 6; pole(k, at(a + (b - a) * f, ya + (yb - ya) * f - .35, -w), at(a + (b - a) * f, ya + (yb - ya) * f - .35, w), .07, { c: '#c4c2b6' }, 4); } for (const s of [.32, .68]) { const p = at(a + (b - a) * s, ya + (yb - ya) * s - .42, 0); k.box(.5, .1, .5, { p, r: [0, yaw, 0], c: '#fff3d8', e: 7 }); }
    for (const t of [w - 1.6, 1.6 - w]) for (const s of [a + .7, b - .7]) post(s, t, ya + (yb - ya) * (s - a) / (b - a) - .3);
  }
  for (const s of [9, 16.4]) { const y = g(s, 0), p = at(s, y, 0); k.box(1.5, .18, 6.4, { p: [p[0], p[1] + .07, p[2]], r: [0, yaw, 0], c: '#a9a79d', g: .95 }); k.box(1.25, 2.3, 2.2, { p: [p[0], p[1] + 1.3, p[2]], r: [0, yaw, 0], c: '#8f938e' }); k.box(1.3, .95, 1.9, { p: [p[0], p[1] + 1.75, p[2]], r: [0, yaw, 0], ...GLASS }); k.box(1.6, .12, 2.6, { p: [p[0], p[1] + 2.5, p[2]], r: [0, yaw, 0], ...BLUE }); solids.push({ x: p[0], y: y + 1.2, z: p[2], hx: .65, hy: 1.25, hz: 1.1, yaw }); }
  { const { a, b, wide, top } = WALKWAY, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), r: V = [0, Math.atan2(dx, dz), 0]; k.box(wide, .22, L, { p: [(a[0] + b[0]) / 2, up(top - .11), (a[1] + b[1]) / 2], r, ...ROOF }); k.box(wide + .1, .35, L + .1, { p: [(a[0] + b[0]) / 2, up(top - .35), (a[1] + b[1]) / 2], r, ...BLUE }); for (const f of [.06, .35, .65, .94]) for (const s of [1, -1]) { const x = a[0] + dx * f - dz / L * s * (wide / 2 - .3), z = a[1] + dz * f + dx / L * s * (wide / 2 - .3), y = ground(x, z); pole(k, [x, up(y - .2), z], [x, up(top - .3), z], .09, BLUE, 8); solids.push({ x, y: y + 1.5, z, hx: .12, hy: 1.6, hz: .12, yaw: 0 }); } }
  const m = new THREE.Mesh(k.geo(), KM); m.castShadow = m.receiveShadow = true; return { m, solids };
}
