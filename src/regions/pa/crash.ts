/** What two cars do to each other when they collide, on the ground plane: bodies with weight that take a blow where they are touched, so a hit off centre spins them.
 *  Nothing here knows about the game; shove.ts puts it to work and tests/pa_crash.test.ts checks it. Yaw 0 looks along +z and grows toward +x. */
import { push, type Box } from '../../vehicles/hit';

/** A box that moves: velocity in m/s, spin in radians a second, weight in kg (Infinity for something that will not budge). */
export interface Body extends Box { vx: number; vz: number; spin: number; m: number }
export interface Blow { /** The shortest way to move a out of b. */ x: number; z: number; d: number; /** How fast they met, m/s. 0 when they were already parting. */ v: number; /** Where they touch. */ at: [number, number] }

/** Loaded weights in kg of the vehicles that a car's footprint would get wrong. */
const KG: Record<string, number> = { bus: 13000, schoolbus: 11000, logtruck: 29000, fireengine: 17000, garbagetruck: 16000, flatbed: 8000, boxtruck: 6500, rentaltruck: 6500, delivery: 5000, servicetruck: 5500, foodtruck: 4500, pizzatruck: 4500, ambulance: 4600, police: 2000, couch: 450, hotdog: 450, swan: 450 };
/** What a car weighs, from what it is and its footprint. */
export function weight(type: string, len: number, w: number) { const k = len * w * 180; return KG[type] ?? (['van', 'pickup', 'lifted', 'car5', 'car8'].includes(type) ? k * 1.25 : k); }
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

/** The tyres of a knocked car, in m/s²: what they hold at most, what is left of it once they slide, and how hard the driver brakes (or the parked car's locked wheels do).
 *  slip is how far, in radians, the front and the rear tyres may be turned from the way they roll before they let go. The rear ones let go first, so a car nudged at its tail comes round,
 *  while one that is only brushed straightens up again: that is all there is to a PIT maneuver. */
export const HOLD = { most: 8, sliding: .65, brake: 4.5, slip: [.2, .08] } as const;
/** Braking leans a car on its front wheels, which leaves the rear ones less to hold with. */ const FRONT = .56;
/** The share of its hold a tyre gives when it is turned this far from the way it rolls: more and more up to its limit, then less as it slides. */
export function bite(turned: number, limit: number) { const q = turned / limit; return q <= 1 ? q : 1 - (1 - HOLD.sliding) * Math.min(1, (q - 1) / 2.5); }
/** One axle of a sliding car, z metres ahead of its middle, which carries this share of it. hold is in m/s², brake is what its wheels are asked to slow the car by, wheel how far they are steered. */
export function axle(b: Body, z: number, share: number, limit: number, hold: number, brake: number, dt: number, wheel = 0) {
  const s = Math.sin(b.yaw + wheel), c = Math.cos(b.yaw + wheel), k = Math.cos(wheel), n = Math.sin(wheel), on = b.vx * s + b.vz * c + b.spin * z * n, out = b.vx * c - b.vz * s + b.spin * z * k, most = hold * share * dt, j = b.m / inertia(b);
  const drag = Math.sign(on) * Math.min(Math.abs(on) * share, brake * share * dt, most), left = Math.sqrt(Math.max(0, most * most - drag * drag)), grip = Math.sign(out) * Math.min(Math.abs(out) / (1 + (z * k) ** 2 * j), Math.max(left, most * .5) * bite(Math.atan2(Math.abs(out), Math.abs(on)), limit));
  b.vx -= drag * s + grip * c; b.vz -= drag * c - grip * s; b.spin -= (grip * k + drag * n) * z * j;
}
/** Lets a knocked car slide on its four tyres for a moment. k is how much of the hold a slick road leaves, brake how hard it is being slowed, wheel how far the front wheels are steered. Returns true once it has come to rest. */
export function slide(b: Body, dt: number, k = 1, brake: number = HOLD.brake, wheel = 0) {
  const a = b.l * .6; axle(b, a, FRONT, HOLD.slip[0], HOLD.most * k, brake * k, dt, wheel); axle(b, -a, 1 - FRONT, HOLD.slip[1], HOLD.most * k, brake * k, dt);
  b.x += b.vx * dt; b.z += b.vz * dt; b.yaw += b.spin * dt; if (Math.hypot(b.vx, b.vz) > .08 || Math.abs(b.spin) > .06) return false; b.vx = b.vz = b.spin = 0; return true;
}
