/** Where a rider is along the lip of a tagged ramp. */
import type { RampData, Vec3 } from '../contracts';
import { add, dot, unit } from './math';

export interface Lip { /** Nearest point on the lip. */ p: Vec3; /** Level, along it, from left to right. */ t: Vec3; /** Level, square to it, toward the bottom. */ out: Vec3; /** Metres along. */ s: number; /** Level distance from the lip line, toward the bottom positive. */ off: number; /** Past one of the ends. */ past: boolean; /** Metres to the nearest lip point, level. */ d: number }
export function lipAt(r: RampData, at: Vec3): Lip {
  const L = r.lip; let best: Lip | null = null, run = 0, bd = Infinity;
  for (let i = 0; i + 5 < L.length; i += 3) {
    const a: Vec3 = [L[i], L[i + 1], L[i + 2]], dx = L[i + 3] - a[0], dz = L[i + 5] - a[2], n = Math.hypot(dx, dz); if (n < 1e-6) continue; const t: Vec3 = [dx / n, 0, dz / n], raw = (at[0] - a[0]) * t[0] + (at[2] - a[2]) * t[2], k = Math.min(n, Math.max(0, raw)), p: Vec3 = [a[0] + t[0] * k, a[1] + (L[i + 4] - a[1]) * k / n, a[2] + t[2] * k], d = Math.hypot(at[0] - p[0], at[2] - p[2]);
    if (d < bd - 1e-9) { bd = d; const out = unit(add(r.out, t, -dot(r.out, t)), r.out), last = i + 8 >= L.length; best = { p, t, out, s: run + k, off: (at[0] - p[0]) * out[0] + (at[2] - p[2]) * out[2], past: i === 0 && raw < 0 || last && raw > n, d }; } run += n;
  }
  return best ?? { p: [L[0], L[1], L[2]], t: [1, 0, 0], out: r.out, s: 0, off: 0, past: true, d: Math.hypot(at[0] - L[0], at[2] - L[2]) };
}
/** Ramps that throw a rider straight up. The others are left like any other slope. */
export const vert = (r: RampData | null): r is RampData => !!r && (r.kind === 'quarter' || r.kind === 'bowl');
