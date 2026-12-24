/** The fishing pier south of the ferry dock: a footbridge along the breakwater, then an L of concrete on piles. Its line is OpenStreetMap's; the deck's height, its
 *  width, the rails and the two shelters come from the 2016 lidar. Here everything is in map coordinates. */
import type * as THREE from 'three';
import { Kit } from '../../world/kit';
import type { Solid } from './boat';
import { pole } from '../pa/fleet/hull';
import { rail, strip } from './terminal';
type P3 = [number, number, number];

/** The deck's height, half its width, and its middle line from the footbridge to the far end. */
export const PIER = { y: 5.22, half: 2.9, line: [[-384.5, 246.5], [-406, 220.8], [-505.8, 299]] as [number, number][] };
/** The footbridge to it: x, height, z. */
const WAY: P3[] = [[-287.2, 4.02, 324.3], [-292.6, 3.9, 319.2], [-333.8, 3.85, 280.7], [-348.8, 3.9, 275.5], [-384.6, PIER.y, 246.4]];
export function pier(): { geo: THREE.BufferGeometry; solids: Solid[] } {
  const k = new Kit(), o: Solid[] = [], { y, half: H, line: [A, B, C] } = PIER, CONC = '#aaa79f', DARK = '#6b6862';
  const leg = (a: [number, number], b: [number, number]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, yaw = Math.atan2(dx, dz); /* u along the leg, v to its left */
    return { l, yaw, at: (u: number, v: number, h: number): P3 => [a[0] + dx * u + dz * v, h, a[1] + dz * u - dx * v] }; };
  const box = (L: ReturnType<typeof leg>, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: string, solid = false) => { const p = L.at((u0 + u1) / 2, (v0 + v1) / 2, (y0 + y1) / 2); k.box(v1 - v0, y1 - y0, u1 - u0, { p, r: [0, L.yaw, 0], c, g: .9 }); if (solid) o.push({ p, h: [(v1 - v0) / 2, (y1 - y0) / 2, (u1 - u0) / 2], yaw: L.yaw }); };
  const P = leg(A, B), Q = leg(B, C), wall = (L: typeof P, u0: number, u1: number, v: number) => { rail(k, L.at(u0, v, y + .1), L.at(u1, v, y + .1), '#7f8b8a', .95, 2.2); o.push({ p: L.at((u0 + u1) / 2, v, y + .55), h: [.06, .55, (u1 - u0) / 2], yaw: L.yaw }); };
  box(P, 0, P.l + H, -H, H, y - .5, y, CONC, true); box(Q, -H, Q.l, -H, H, y - .5, y, CONC, true); for (const [L, u0] of [[P, 0], [Q, H]] as const) for (const v of [-H + .12, H - .12]) box(L, u0, L.l, v - .12, v + .12, y, y + .1, '#9a978f');
  // the corner turns left or right: rails run outside it and stop short inside it
  const turn = Math.sin(Q.yaw - P.yaw) > 0 ? 1 : -1; wall(P, 0, P.l + H, -turn * (H - .12)); wall(P, 0, P.l - H, turn * (H - .12)); wall(Q, -H, Q.l, -turn * (H - .12)); wall(Q, H, Q.l, turn * (H - .12)); { const a = Q.at(Q.l - .1, -H, y + .1), b = Q.at(Q.l - .1, H, y + .1); rail(k, a, b, '#7f8b8a', .95, 2.2); o.push({ p: Q.at(Q.l - .1, 0, y + .55), h: [H, .55, .06], yaw: Q.yaw }); }
  // the footbridge from the shore, alongside the breakwater, climbing its last stretch
  for (let i = 0; i < WAY.length - 1; i++) {
    const [ax, ah, az] = WAY[i], [bx, bh, bz] = WAY[i + 1], L = leg([ax, az], [bx, bz]), f = (u: number) => ah + (bh - ah) * u / L.l, w = 1.4, s = Math.hypot(L.l, bh - ah); k.box(w * 2, .35, s + .5, { p: L.at(L.l / 2, 0, (ah + bh) / 2 - .175), r: [-Math.atan2(bh - ah, L.l), L.yaw, 0], c: CONC, g: .9 }); strip(o, L.at(-.2, 0, ah), L.at(L.l + .2, 0, bh), w * 2);
    if (i) for (const v of [-w + .08, w - .08]) { /* the first stretch lies on the ground, open at the sides */ rail(k, L.at(.1, v, f(.1)), L.at(L.l - .1, v, f(L.l - .1)), '#7f8b8a', .95, 2.2); o.push({ p: L.at(L.l / 2, v, (ah + bh) / 2 + .5), h: [.06, .5, s / 2 - .1], yaw: L.yaw, pitch: -Math.atan2(bh - ah, L.l) }); }
    for (let u = 5; u < L.l - 1; u += 8) { box(L, u - .3, u + .3, -w, w, f(u) - .8, f(u) - .3, '#918e86'); k.cyl(.28, .28, 9, { p: L.at(u, 0, f(u) - 5.2), c: DARK, g: .95 }, 8); }
    for (let u = 8; u < L.l; u += 20) { pole(k, L.at(u, w - .1, f(u)), L.at(u, w - .1, f(u) + 3.4), .06, { c: '#5b6163' }, 6); k.box(.3, .1, .6, { p: L.at(u, w - .35, f(u) + 3.42), r: [0, L.yaw + Math.PI / 2, 0], c: '#5b6163' }); k.box(.24, .03, .5, { p: L.at(u, w - .35, f(u) + 3.36), r: [0, L.yaw + Math.PI / 2, 0], c: '#ffe3b0', e: 7 }); }
  }
  for (const v of [-1, 1]) { rail(k, P.at(.1, v * 1.5, y + .1), P.at(.1, v * (H - .12), y + .1), '#7f8b8a', .95, 2.2); o.push({ p: P.at(.1, v * 2.15, y + .55), h: [.65, .55, .06], yaw: P.yaw }); }
  // piles in pairs with a beam across
  for (const L of [P, Q]) for (let u = L === P ? 6 : 4; u < L.l; u += 7.6) { box(L, u - .4, u + .4, -H + .2, H - .2, y - 1.15, y - .5, '#918e86'); for (const v of [-2.1, 2.1]) k.cyl(.3, .3, 10, { p: L.at(u, v, y - 6), c: DARK, g: .95 }, 8); }
  // two shelters, benches, rod holders on the rail, a cleaning table and lamps
  for (const u of [35.5, 95]) { for (const e of [-1.9, 1.9]) for (const v of [-1.1, 1.1]) pole(k, Q.at(u + e, v, y), Q.at(u + e, v, y + 2.25), .07, { c: '#2f5d57' }, 6); box(Q, u - 2.6, u + 2.6, -1.8, 1.8, y + 2.25, y + 2.38, '#2f5d57'); box(Q, u - 1.8, u + 1.8, -.05, .05, y + .5, y + 2.1, '#c9cdca', true); for (const v of [-.4, .4]) box(Q, u - 1.6, u + 1.6, v - .22, v + .22, y + .42, y + .5, '#8a6a48', true); }
  for (const u of [16, 52, 70, 114]) { const v = -turn * 1.9; box(Q, u - 1, u + 1, v - .25, v + .25, y + .42, y + .48, '#8a6a48', true); for (const e of [-.8, .8]) box(Q, u + e - .05, u + e + .05, v - .2, v + .2, y, y + .42, '#4b5052'); }
  box(Q, 60, 61.6, turn * 2.1 - .35, turn * 2.1 + .35, y + .85, y + .92, '#c3c8c8', true); for (const u of [60.2, 61.4]) box(Q, u - .05, u + .05, turn * 2.1 - .3, turn * 2.1 + .3, y, y + .85, '#5b6163');
  for (const [L, U] of [[P, [14]], [Q, [10, 32, 54, 76, 98, 120]]] as const) for (const u of U) { const v = -turn * (H - .15); pole(k, L.at(u, v, y), L.at(u, v, y + 3.6), .06, { c: '#5b6163' }, 6); k.box(.3, .1, .6, { p: L.at(u, v + turn * .25, y + 3.62), r: [0, L.yaw + Math.PI / 2, 0], c: '#5b6163' }); k.box(.24, .03, .5, { p: L.at(u, v + turn * .25, y + 3.56), r: [0, L.yaw + Math.PI / 2, 0], c: '#ffe3b0', e: 7 }); }
  return { geo: k.geo(), solids: o };
}
