/** Small vector sums on plain tuples, so a step needs no Three.js objects and a state can be kept as it is. */
import type { Quat, Vec3 } from '../contracts';

export const UP: Vec3 = [0, 1, 0];
export const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export const flat = (a: Vec3): Vec3 => [a[0], 0, a[2]];
/** One metre long, or the spare when there is no direction to speak of. */
export const unit = (a: Vec3, spare: Vec3 = [0, 0, 1]): Vec3 => { const l = len(a); return l > 1e-6 ? [a[0] / l, a[1] / l, a[2] / l] : spare; };
/** The part of a that lies in the plane of n. */
export const along = (a: Vec3, n: Vec3): Vec3 => add(a, n, -dot(a, n));
/** a turned by r radians about n, which is one metre long. */
export const turn = (a: Vec3, n: Vec3, r: number): Vec3 => { const c = Math.cos(r), s = Math.sin(r), x = cross(n, a), d = dot(n, a) * (1 - c); return [a[0] * c + x[0] * s + n[0] * d, a[1] * c + x[1] * s + n[1] * d, a[2] * c + x[2] * s + n[2] * d]; };
/** To the right of someone facing f with u overhead. */
export const right = (f: Vec3, u: Vec3 = UP): Vec3 => unit(cross(f, u), [-1, 0, 0]);
/** Moves one direction toward another, k of the way. */
export const lean = (a: Vec3, b: Vec3, k: number): Vec3 => unit(add(mul(a, 1 - k), b, k), b);

/** The turn that takes +z to f and +y to u. */
export function face(f: Vec3, u: Vec3): Quat {
  const y = unit(u, UP), z = unit(along(f, y), unit(along(Math.abs(y[1]) < .9 ? UP : [0, 0, 1], y))), x = cross(y, z), t = x[0] + y[1] + z[2]; let q: [number, number, number, number];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
  return tidy(q);
}
const tidy = (q: Quat): Quat => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
export const times = (a: Quat, b: Quat): Quat => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
/** q, then turned r radians about its own upright. */
export const yawed = (q: Quat, r: number): Quat => times(q, [0, Math.sin(r / 2), 0, Math.cos(r / 2)]);
export function slerp(a: Quat, b: Quat, k: number): Quat {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const g = d < 0 ? -1 : 1; d *= g; if (d > .9995) return tidy([a[0] + (b[0] * g - a[0]) * k, a[1] + (b[1] * g - a[1]) * k, a[2] + (b[2] * g - a[2]) * k, a[3] + (b[3] * g - a[3]) * k]);
  const o = Math.acos(d), s = Math.sin(o), p = Math.sin((1 - k) * o) / s, r = Math.sin(k * o) / s * g; return tidy([a[0] * p + b[0] * r, a[1] * p + b[1] * r, a[2] * p + b[2] * r, a[3] * p + b[3] * r]);
}
/** A direction turned by q. */
export const spun = (q: Quat, v: Vec3): Vec3 => { const u: Vec3 = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, t, q[3]), cross(u, t)); };
