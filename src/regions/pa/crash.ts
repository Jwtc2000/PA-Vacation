/** What two cars do to each other when they collide, on the ground plane: bodies with weight that take a blow where they are touched, so a hit off centre spins them.
 *  Nothing here knows about the game; shove.ts puts it to work and tests/pa_crash.test.ts checks it. Yaw 0 looks along +z and grows toward +x. */
import { push, type Box } from '../../vehicles/hit';

/** A box that moves: velocity in m/s, spin in radians a second, weight in kg (Infinity for something that will not budge). */
export interface Body extends Box { vx: number; vz: number; spin: number; m: number }
export interface Blow { /** The shortest way to move a out of b. */ x: number; z: number; d: number; /** How fast they met, m/s. 0 when they were already parting. */ v: number; /** Where they touch. */ at: [number, number] }

/** What a car weighs, from what it is and its footprint. */
export function weight(type: string, len: number, w: number) {
  if (type === 'bus') return 12000; if (['couch', 'hotdog', 'swan'].includes(type)) return 450; const k = len * w * 180;
  return type.endsWith('truck') || type === 'ambulance' ? k * 1.8 : ['van', 'pickup', 'car5'].includes(type) ? k * 1.25 : k;
}
const inertia = (b: Body) => b.m * (b.l * b.l + b.w * b.w) / 3;
const holds = (b: Box, x: number, z: number) => { const dx = x - b.x, dz = z - b.z, s = Math.sin(b.yaw), c = Math.cos(b.yaw); return Math.abs(dx * s + dz * c) <= b.l + .02 && Math.abs(dx * c - dz * s) <= b.w + .02; };
const corners = (b: Box) => { const s = Math.sin(b.yaw), c = Math.cos(b.yaw); return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => [b.x + s * b.l * i + c * b.w * j, b.z + c * b.l * i - s * b.w * j]); };
/** The middle of where two boxes overlap. */
function touch(a: Box, b: Box): [number, number] {
  const L = [...corners(a).filter(([x, z]) => holds(b, x, z)), ...corners(b).filter(([x, z]) => holds(a, x, z))]; if (!L.length) return [(a.x + b.x) / 2, (a.z + b.z) / 2];
  return [L.reduce((s, p) => s + p[0], 0) / L.length, L.reduce((s, p) => s + p[1], 0) / L.length];
}
/** One blow at a point. n points from b to a; no b is a wall. Returns how fast they met there, 0 when they were already parting. */
export function strike(a: Body, b: Body | null, x: number, z: number, nx: number, nz: number, bounce = .2, grip = .35) {
  const side = (q: Body | null) => { if (!q || !Number.isFinite(q.m)) return { rx: 0, rz: 0, i: 0, j: 0, vx: q?.vx ?? 0, vz: q?.vz ?? 0 }; const rx = x - q.x, rz = z - q.z; return { rx, rz, i: 1 / q.m, j: 1 / inertia(q), vx: q.vx + q.spin * rz, vz: q.vz - q.spin * rx }; };
  const A = side(a), B = side(b), rvx = A.vx - B.vx, rvz = A.vz - B.vz, vn = rvx * nx + rvz * nz; if (vn >= 0) return 0;
  const arm = (o: typeof A, X: number, Z: number) => X * o.rz - Z * o.rx, soft = (X: number, Z: number) => A.i + B.i + arm(A, X, Z) ** 2 * A.j + arm(B, X, Z) ** 2 * B.j, k = soft(nx, nz); if (!k) return 0;
  const j = -(1 + bounce) * vn / k, tx = -nz, tz = nx, vt = rvx * tx + rvz * tz, f = Math.max(-grip * j, Math.min(grip * j, -vt / soft(tx, tz))), px = nx * j + tx * f, pz = nz * j + tz * f;
  if (A.i) { a.vx += px * A.i; a.vz += pz * A.i; a.spin += arm(A, px, pz) * A.j; } if (b && B.i) { b.vx -= px * B.i; b.vz -= pz * B.i; b.spin -= arm(B, px, pz) * B.j; }
  return -vn;
}
/** Two cars: null when they do not touch. Changes their speeds and spins, not their places. */
export function collide(a: Body, b: Body): Blow | null { const p = push(a, b); if (!p) return null; const at = touch(a, b); return { ...p, at, v: strike(a, b, at[0], at[1], p.x / p.d, p.z / p.d) }; }

/** How hard the tyres of a car nobody is steering hold on, m/s²: with the wheels (someone's foot or the handbrake is on), across them, and against spinning (radians/s²). */
export const HOLD = { along: 4.5, across: 8, turn: 4 };
/** Lets a knocked car slide for a moment. k is how much of the hold a slick road leaves. Returns true once it has come to rest. */
export function slide(b: Body, dt: number, k = 1) {
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), less = (v: number, by: number) => Math.sign(v) * Math.max(0, Math.abs(v) - by * k * dt), a = less(b.vx * s + b.vz * c, HOLD.along), o = less(b.vx * c - b.vz * s, HOLD.across);
  b.vx = a * s + o * c; b.vz = a * c - o * s; b.spin = less(b.spin * Math.exp(-.8 * dt), HOLD.turn); b.x += b.vx * dt; b.z += b.vz * dt; b.yaw += b.spin * dt; return !a && !o && !b.spin;
}
