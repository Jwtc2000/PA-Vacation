/** The ice rink's numbers and the way skates glide, for ice.ts and the tests. Local frame: x along West Front Street away from Laurel, z away from the street toward the harbor, both in metres from the middle of the ice.
 *  The lot is the one at the real Winter Ice Village's address, 121 West Front Street. The rink's size is a guess that fits the lot. */
import { angDiff, clamp } from '../../../core/ctx';

const U = [-.8523, -.523], V = [.523, -.8523];
/** The middle of the ice on the map, and the turn of the whole place. */
export const MID: [number, number] = [-210.5 + U[0] * -9 + V[0] * 22, -233.5 + U[1] * -9 + V[1] * 22], TURN = Math.PI - Math.atan2(-U[1], -U[0]);
/** Half the ice each way, and how round its corners are. */
export const HX = 7.3, HZ = 13, ROUND = 3.4;
export const spotAt = (x: number, z: number): [number, number] => [MID[0] + U[0] * x + V[0] * z, MID[1] + U[1] * x + V[1] * z];
export const local = (X: number, Z: number): [number, number] => { const x = X - MID[0], z = Z - MID[1]; return [x * U[0] + z * U[1], x * V[0] + z * V[1]]; };
/** The gate in the boards, and the spot in front of it where skates are handed out. */
export const GATE: [number, number] = [HX, -9], DESK: [number, number] = [HX + 1.7, -9], HUT: [number, number] = [HX + 4.1, -9.6];

/** How far outside the boards a point is (negative inside), and the way out of the ice there. */
export function edge(x: number, z: number, r = 0) {
  const qx = Math.abs(x) - (HX - ROUND), qz = Math.abs(z) - (HZ - ROUND), sx = Math.sign(x) || 1, sz = Math.sign(z) || 1;
  if (qx > 0 && qz > 0) { const l = Math.hypot(qx, qz) || 1; return { d: l - ROUND + r, nx: qx / l * sx, nz: qz / l * sz }; }
  return qx > qz ? { d: qx - ROUND + r, nx: sx, nz: 0 } : { d: qz - ROUND + r, nx: 0, nz: sz };
}
/** Someone on skates: place and speed on the ice, and which way the blades point. */
export interface Skate { x: number; z: number; vx: number; vz: number; yaw: number }
/** Room a skater needs from the boards. */ export const BODY = .38;
export const TOP = 7.2, FAST = 9;
/** One step on the ice. wx, wz: the way the player wants to go, up to 1 long, in the same frame. Gives how hard the boards were hit. Skates hardly slow by themselves, turn wide when fast, and bite sideways. */
export function glide(b: Skate, dt: number, wx: number, wz: number, run = false) {
  const m = Math.min(1, Math.hypot(wx, wz)), v0 = Math.hypot(b.vx, b.vz), top = run ? FAST : TOP;
  if (m > .1) {
    const w = Math.atan2(wx, wz), off = v0 > 1 ? Math.abs(angDiff(Math.atan2(b.vx, b.vz), w)) : 0;
    if (off > 2.2 && v0 > 1.2) { const k = Math.max(0, 1 - 6 * dt / v0); b.vx *= k; b.vz *= k; } // leaning back against the way you go: the brakes
    else { b.yaw += clamp(angDiff(b.yaw, w), -1, 1) * Math.min(1, (6.5 - 3.4 * Math.min(1, v0 / FAST)) * dt); const f = b.vx * Math.sin(b.yaw) + b.vz * Math.cos(b.yaw); if (f < top * m) { const a = (run ? 4.4 : 3.4) * m * dt; b.vx += Math.sin(b.yaw) * a; b.vz += Math.cos(b.yaw) * a; } }
  }
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), f = (b.vx * s + b.vz * c) * Math.exp(-(m > .1 ? .1 : .28) * dt), l = (b.vx * c - b.vz * s) * Math.exp(-4.2 * dt); b.vx = f * s + l * c; b.vz = f * c - l * s;
  b.x += b.vx * dt; b.z += b.vz * dt; const e = edge(b.x, b.z, BODY); if (e.d <= 0) return 0;
  b.x -= e.nx * e.d; b.z -= e.nz * e.d; const hit = b.vx * e.nx + b.vz * e.nz; if (hit > 0) { b.vx -= e.nx * hit * 1.35; b.vz -= e.nz * hit * 1.35; } return Math.max(0, hit);
}
/** The stars of one round, in order: two loops across the ice that cross in the middle. Each is picked up from REACH away. */
export const REACH = 1, STARS: [number, number][] = Array.from({ length: 14 }, (_, i) => { const a = (i + .5) / 14 * Math.PI * 2; return [Math.sin(a * 2) * 4.6, -Math.cos(a) * 10.2]; });
/** Where another skater is after t seconds: around the ice one way, each in a lane of their own. in: metres from the boards. */
export function lane(t: number, v: number, inn: number, from: number) {
  const a = HX - inn, b = HZ - inn, r = Math.max(.6, ROUND - inn * .4), S = [2 * (b - r), 2 * (a - r)], q = Math.PI / 2 * r, L = 2 * (S[0] + S[1] + 2 * q); let s = ((from * L + v * t) % L + L) % L;
  for (let i = 0; i < 4; i++) {
    const l = S[i % 2], P = [[a, -(b - r)], [a - r, b], [-a, b - r], [-(a - r), -b]][i], O = [[a - r, b - r], [-(a - r), b - r], [-(a - r), -(b - r)], [a - r, -(b - r)]][i], D = [[0, 1], [-1, 0], [0, -1], [1, 0]][i];
    if (s < l) return { x: P[0] + D[0] * s, z: P[1] + D[1] * s, yaw: Math.atan2(D[0], D[1]) }; s -= l;
    if (s < q) { const k = s / r, y = Math.atan2(D[0], D[1]) - k, out = y + Math.PI / 2; return { x: O[0] + Math.sin(out) * r, z: O[1] + Math.cos(out) * r, yaw: y }; } s -= q;
  } return { x: a, z: -(b - r), yaw: 0 };
}
