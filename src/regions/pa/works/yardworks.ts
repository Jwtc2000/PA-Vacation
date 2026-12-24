/** What else belongs to the log yards: booms and dolphins in the water, the marina's breakwaters, the loader with its belt, tower and barge, and the log stackers. */
import * as THREE from 'three';
import { Kit, KM } from '../../../world/kit';
import { hash } from '../../../world/types';
import { GLASS, pole, quad } from '../fleet/hull';
import { LIGHTER } from './yardplan';
import { ARM, BARGE, BARGE2, BELT, BOOMS, DOLPHINS, STACKERS, TOWER, WALLS } from './yard';

export interface Solid { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw: number; pitch?: number }
type V = [number, number, number];
const BLUE = { c: '#9fc3d3', g: .6, m: .1 }, PALE = { c: '#bcd3dc', g: .6 }, STEEL = { c: '#7f98a4', g: .6, m: .2 }, TIMBER = { c: '#4a3a2d', g: .95 }, RUST = { c: '#6d4030', g: .85 };
/** A square lattice gallery from a to b: four long members, crosses on its sides and a roof. */
function gallery(k: Kit, a: V, b: V, wide: number, high: number, roof: boolean) {
  const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), X = -dz / L * wide / 2, Z = dx / L * wide / 2, n = Math.max(2, Math.round(L / 5)), P = (t: number, s: number, h: number): V => [a[0] + dx * t + X * s, a[1] + (b[1] - a[1]) * t + h, a[2] + dz * t + Z * s];
  for (const s of [1, -1]) { for (const h of [0, high]) pole(k, P(0, s, h), P(1, s, h), .13, BLUE, 5); for (let i = 0; i <= n; i++) { pole(k, P(i / n, s, 0), P(i / n, s, high), .08, BLUE, 4); if (i < n) pole(k, P(i / n, s, i % 2 ? high : 0), P((i + 1) / n, s, i % 2 ? 0 : high), .06, BLUE, 4); } }
  for (let i = 0; i <= n; i++) for (const h of [0, high]) pole(k, P(i / n, 1, h), P(i / n, -1, h), .07, BLUE, 4);
  quad(k, P(0, .8, .5), P(1, .8, .5), P(1, -.8, .5), P(0, -.8, .5), { c: '#2c2c2b', g: .9 }); quad(k, P(0, -.8, .46), P(1, -.8, .46), P(1, .8, .46), P(0, .8, .46), STEEL);
  if (roof) for (const s of [1, -1]) { const q: V[] = [P(0, s * 1.1, high - .1), P(1, s * 1.1, high - .1), P(1, 0, high + .65), P(0, 0, high + .65)]; if (s > 0) { quad(k, q[0], q[1], q[2], q[3], PALE); quad(k, q[3], q[2], q[1], q[0], STEEL); } else { quad(k, q[3], q[2], q[1], q[0], PALE); quad(k, q[0], q[1], q[2], q[3], STEEL); } }
}
/** Seven piles leaning together, bound at the head. */
function dolphin(k: Kit, x: number, z: number, top: number) { for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI * 2, o = i ? 1 : 0; pole(k, [x + Math.cos(a) * 1.15 * o, -4, z + Math.sin(a) * 1.15 * o], [x + Math.cos(a) * .42 * o, top + hash(i, x | 0) * .4, z + Math.sin(a) * .42 * o], .19, { ...TIMBER, c: i % 2 ? '#3c2f25' : '#4a3a2d' }, 7); } k.cyl(.68, .7, .3, { p: [x, top - .5, z], c: '#77797a', m: .5, g: .5 }, 12); }
/** Everything but the logs. Heights are above the water; `sea` is the water's own height on the map. */
export function yardworks(ground: (x: number, z: number) => number, sea: number) {
  const k = new Kit(), solids: Solid[] = [], up = (y: number) => y - sea;
  for (const [n, l] of BOOMS.entries()) for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / 15)); for (let j = 0; j < m; j++) { const at = (t: number): V => { const s = (j + t) / m; return [a[0] + (b[0] - a[0]) * s, .1, a[1] + (b[1] - a[1]) * s]; }, h = hash(i + n * 9, j); pole(k, at(.02), at(.965), .3 + h * .08, { c: h < .5 ? '#6b5a48' : '#7b6a56', g: .95 }, 8); } }
  for (const [x, z] of DOLPHINS) { dolphin(k, x, z, 3); solids.push({ x, y: sea + 1, z, hx: .8, hy: 2.5, hz: .8, yaw: 0 }); }
  for (const { a, b, top } of WALLS) { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), n = Math.round(L / 2.4), T = up(top); solids.push({ x: (a[0] + b[0]) / 2, y: top / 2 - 1.5, z: (a[1] + b[1]) / 2, hx: .35, hy: top / 2 + 1.5, hz: L / 2, yaw });
    for (let i = 0; i <= n; i++) { const x = a[0] + dx * i / n, z = a[1] + dz * i / n, s = i % 2 ? .3 : -.3; k.cyl(.17, .19, T + 5.4, { p: [x + dz / L * s, T / 2 - 2.4 + hash(i, 3) * .3, z - dx / L * s], c: hash(i, 1) < .5 ? '#4b3c2f' : '#584738', g: .95 }, 7); if (i < n) k.box(.12, T + 3 - hash(i, 7) * .12, L / n - .05, { p: [x + dx / n / 2, T / 2 - 1.7, z + dz / n / 2], r: [0, yaw, 0], c: ['#5d4c3c', '#665443', '#544536'][(hash(i, 5) * 3) | 0], g: 1 }); } k.box(.5, .22, L, { p: [(a[0] + b[0]) / 2, T - .25, (a[1] + b[1]) / 2], r: [0, yaw, 0], c: '#6f5d4a', g: .95 }); }

  // the loader
  { const [ax, az, ay] = BELT.a, [bx, bz, by] = BELT.b, t0 = TOWER; gallery(k, [ax, up(ay) - 2.6, az], [bx, up(by) - 2.6, bz], BELT.wide, 2.6, true);
    const base = ground(ax, az); k.box(5, 3.4, 5.5, { p: [ax - 1.5, up(base) + 1.6, az], c: '#8ea9b4', g: .7 }); quad(k, [ax - 6, up(base) + 5.2, az - 3.4], [ax - 6, up(base) + 5.2, az + 3.4], [ax - 2, up(base) + 2.4, az + 1.4], [ax - 2, up(base) + 2.4, az - 1.4], STEEL); quad(k, [ax - 2, up(base) + 2.4, az - 1.4], [ax - 2, up(base) + 2.4, az + 1.4], [ax - 6, up(base) + 5.2, az + 3.4], [ax - 6, up(base) + 5.2, az - 3.4], STEEL); solids.push({ x: ax - 1.5, y: base + 1.6, z: az, hx: 2.5, hy: 1.8, hz: 2.75, yaw: 0 });
    for (const [x, z] of BELT.legs) { const t = (x - ax) / (bx - ax), y = up(ay + (by - ay) * t) - 2.6; for (const s of [1, -1]) { pole(k, [x, -5, z + s * 3], [x, y, z + s * 1.5], .28, STEEL, 8); solids.push({ x, y: 2, z: z + s * 2.9, hx: .35, hy: 4, hz: .35, yaw: 0 }); } for (let h = 3; h + 3 < y; h += 5) { pole(k, [x, h, z + 2.6], [x, Math.min(y, h + 5), z - 1.9], .1, STEEL, 5); pole(k, [x, h, z - 2.6], [x, Math.min(y, h + 5), z + 1.9], .1, STEEL, 5); } }
    const c = Math.cos(t0.yaw), s = Math.sin(t0.yaw), at = (u: number, y: number, v: number): V => [t0.x + u * c + v * s, y, t0.z - u * s + v * c], w = t0.w / 2, l = t0.l / 2, d = up(t0.deck), F = [d, d + 7, d + 14, up(t0.belt) - 3];
    for (const u of [w, -w]) for (const v of [l, -l]) { pole(k, at(u, -5, v), at(u, up(t0.belt), v), .26, BLUE, 8); const q = at(u, 0, v); solids.push({ x: q[0], y: 5, z: q[2], hx: .32, hy: 7, hz: .32, yaw: 0 }); }
    for (let i = 0; i + 1 < F.length; i++) { const y0 = F[i], y1 = F[i + 1]; for (const u of [w, -w]) { pole(k, at(u, y0, l), at(u, y1, -l), .11, BLUE, 5); pole(k, at(u, y0, -l), at(u, y1, l), .11, BLUE, 5); } for (const v of [l, -l]) pole(k, at(w, i % 2 ? y0 : y1, v), at(-w, i % 2 ? y1 : y0, v), .11, BLUE, 5); for (const [p, q] of [[at(w, y1, l), at(w, y1, -l)], [at(-w, y1, l), at(-w, y1, -l)], [at(w, y1, l), at(-w, y1, l)], [at(w, y1, -l), at(-w, y1, -l)]]) pole(k, p, q, .15, BLUE, 5); k.box(t0.w - .2, .1, 3, { p: at(0, y1, 0), r: [0, t0.yaw, 0], ...STEEL }); }
    const y = up(t0.belt) - 3, H = up(t0.top) - y; k.box(t0.w + .4, H, t0.l * .62, { p: at(0, y + H / 2, l * .3), r: [0, t0.yaw, 0], c: '#a9c8d6', g: .65 }); for (let i = -3; i <= 3; i++) for (const e of [1, -1]) k.box(.08, H, .1, { p: at(e * (w + .22), y + H / 2, l * .3 + i * 1.15), r: [0, t0.yaw, 0], c: '#8fb1c0', g: .65 }); k.box(t0.w + .9, .2, t0.l * .62 + .5, { p: at(0, y + H + .1, l * .3), r: [0, t0.yaw, 0], ...PALE });
    k.box(2.6, 2.6, 2.4, { p: at(-w + 1.2, d + 15.4, -l + 1.2), r: [0, t0.yaw, 0], c: '#d8dedf', g: .6 }); k.box(2.2, .9, .06, { p: at(-w + 1.2, d + 15.8, -l - .02), r: [0, t0.yaw, 0], ...GLASS });
    const m = at(w - 1, up(t0.top), 0); pole(k, m, [m[0], up(t0.mast), m[2]], .16, BLUE, 6); k.sph(.22, { p: [m[0], up(t0.mast), m[2]], c: '#ff3b28', e: 9 }, 8);
    const [p0, p1] = [ARM.a, ARM.b]; gallery(k, [p0[0], up(p0[2]) - 1.8, p0[1]], [p1[0], up(p1[2]) - 1.8, p1[1]], 2.2, 1.8, true); for (const e of [.45, .95]) pole(k, [m[0], up(t0.mast) - 5, m[2]], [p0[0] + (p1[0] - p0[0]) * e, up(p0[2] + (p1[2] - p0[2]) * e), p0[1] + (p1[1] - p0[1]) * e], .05, { c: '#3b4246' }, 4); pole(k, [p1[0], up(p1[2]) - 1.6, p1[1]], [p1[0] + .5, up(p1[2]) - 6, p1[1] + .3], .5, STEEL, 10); }

  // the barges, low in the water with nothing aboard but their gear
  for (const B of [BARGE, BARGE2, LIGHTER]) { const c = Math.cos(B.yaw), s = Math.sin(B.yaw), at = (u: number, y: number, v: number): V => [B.x + u * c + v * s, y, B.z - u * s + v * c], r: V = [0, B.yaw, 0], h = B.L / 2, w = B.B / 2; k.box(B.B, B.deck + 1, B.L - 12, { p: at(0, B.deck / 2 - .5, 0), r, ...RUST });
    for (const e of [1, -1]) { quad(k, at(w, -1, e * (h - 6)), at(w * e * e, B.deck, e * h), at(-w, B.deck, e * h), at(-w, -1, e * (h - 6)), RUST); quad(k, at(-w, -1, e * (h - 6)), at(-w, B.deck, e * h), at(w, B.deck, e * h), at(w, -1, e * (h - 6)), RUST); for (const u of [w, -w]) { const q: V[] = [at(u, -1, e * (h - 6)), at(u, B.deck, e * (h - 6)), at(u, B.deck, e * h)]; quad(k, q[0], q[1], q[2], q[2], RUST); quad(k, q[2], q[1], q[0], q[0], RUST); } }
    k.box(B.B, .12, B.L, { p: at(0, B.deck, 0), r, c: '#7d6a5c', g: .95 }); for (const u of [w - .15, -w + .15]) k.box(.3, .5, B.L - .4, { p: at(u, B.deck + .25, 0), r, ...RUST }); k.box(B.B - 6, 2.6, 5, { p: at(0, B.deck + 1.3, -h + 7), r, c: '#d9d7cd', g: .8 }); k.box(1.4, .8, .06, { p: at(1, B.deck + 1.7, -h + 9.53), r, ...GLASS });
    for (const [u, v, a, b] of [[3, -8, 2.4, 6], [-3.5, 2, 2.4, 4], [-2.5, 7, 2, 3.4], [4, 12, 2.4, 6]]) k.box(a, 1.9, b, { p: at(u, B.deck + 1, v), r, c: u > 0 ? '#54707c' : '#8a7f6b', g: .8 }); for (const u of [w - 1, -w + 1]) for (const v of [-h + 2, 0, h - 2]) k.cyl(.28, .32, .8, { p: at(u, B.deck + .4, v), c: '#33302c' }, 8); solids.push({ x: B.x, y: sea + B.deck / 2, z: B.z, hx: w, hy: B.deck / 2 + .06, hz: h, yaw: B.yaw }); }

  // log stackers: big wheel loaders with a grapple
  for (const [x, z, yaw] of STACKERS) { const g = up(ground(x, z)), c = Math.cos(yaw), s = Math.sin(yaw), at = (u: number, y: number, v: number): V => [x + u * c + v * s, g + y, z - u * s + v * c], r: V = [0, yaw, 0], Y = { c: '#d9a11f', g: .55 }, K = { c: '#232425', g: .8 };
    for (const u of [1.45, -1.45]) for (const v of [2, -2]) { k.cyl(1.05, 1.05, .75, { p: at(u, 1.05, v), r: [0, yaw, Math.PI / 2], c: '#1b1b1c', g: .95 }, 18); k.cyl(.5, .5, .78, { p: at(u, 1.05, v), r: [0, yaw, Math.PI / 2], ...Y }, 12); }
    k.box(2, .9, 6.4, { p: at(0, 1.5, 0), r, ...Y }); k.box(2.3, 1.5, 3, { p: at(0, 2.6, -2.1), r, ...Y }); k.box(2, .9, .08, { p: at(0, 2.6, -3.62), r, ...K }); k.box(1.7, 1.75, 1.7, { p: at(0, 3.2, .3), r, ...GLASS }); k.box(1.9, .14, 1.9, { p: at(0, 4.12, .3), r, ...Y }); for (const u of [.85, -.85]) for (const v of [-.5, 1.1]) k.box(.12, 1.8, .12, { p: at(u, 3.2, v), r, ...K });
    for (const u of [.75, -.75]) { pole(k, at(u, 2.3, 1.4), at(u, 3.1, 4), .2, Y, 6); pole(k, at(u, 3.1, 4), at(u, 1.2, 5.2), .18, Y, 6); pole(k, at(u, 1.6, 1.6), at(u, 2.6, 3.5), .1, { c: '#c8cccd', m: .7, g: .3 }, 6); pole(k, at(u, .5, 5.2), at(u, .35, 7.2), .11, K, 6); pole(k, at(u, 2.7, 5), at(u, 2.3, 6.6), .11, K, 6); pole(k, at(u, 2.3, 6.6), at(u, 1.4, 7.2), .1, K, 6); } k.box(2.4, 2.3, .22, { p: at(0, 1.55, 5.15), r, ...K }); solids.push({ x, y: ground(x, z) + 2, z, hx: 1.8, hy: 2.1, hz: 3.7, yaw }); }

  const m = new THREE.Mesh(k.geo(), KM); m.castShadow = m.receiveShadow = true; return { m, solids };
}
