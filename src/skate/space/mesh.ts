/** SkateSpace on plain triangles, with no physics engine: the same answers on every machine, for tests, for the test park and for replays.
 *  RapierSpace (rapier.ts) answers the same questions in the game, and tests/pa_skate_space.test.ts holds the two together. */
import type { Hit, SkateSpace, Vec3 } from '../contracts';
import type { Solid } from './build';
import { Things } from './things';

/** Steeper than this a surface is a wall: about 60 degrees. A tagged ramp is always ground, up to its lip. */
export const FLAT = .5;
export const kind = (up: number, ramp: string | null): Hit['what'] => ramp !== null || up >= FLAT ? 'ground' : 'wall';
/** A ball that touches something it is not moving into is first set this far clear of it, or the joins between triangles would catch it. */
export const CLEAR = 5e-4;
const CELL = 4, dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The point of triangle t (x, y, z of three corners, from o on) nearest to p. */
function nearest(t: Float64Array, o: number, p: Vec3): Vec3 {
  const ax = t[o], ay = t[o + 1], az = t[o + 2], ux = t[o + 3] - ax, uy = t[o + 4] - ay, uz = t[o + 5] - az, vx = t[o + 6] - ax, vy = t[o + 7] - ay, vz = t[o + 8] - az, px = p[0] - ax, py = p[1] - ay, pz = p[2] - az;
  const d1 = ux * px + uy * py + uz * pz, d2 = vx * px + vy * py + vz * pz; if (d1 <= 0 && d2 <= 0) return [ax, ay, az];
  const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, d3 = d1 - uu, d4 = d2 - uv; if (d3 >= 0 && d4 <= d3) return [t[o + 3], t[o + 4], t[o + 5]];
  const at = (a: number, b: number): Vec3 => [ax + ux * a + vx * b, ay + uy * a + vy * b, az + uz * a + vz * b], c = d1 * d4 - d3 * d2; if (c <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const d5 = d1 - uv, d6 = d2 - vv; if (d6 >= 0 && d5 <= d6) return [t[o + 6], t[o + 7], t[o + 8]];
  const b = d5 * d2 - d1 * d6; if (b <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const a = d3 * d6 - d5 * d4; if (a <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return at(1 - w, w); }
  const s = 1 / (a + b + c); return at(b * s, c * s);
}

export class MeshSpace extends Things implements SkateSpace {
  private t = new Float64Array(0); private n = new Float64Array(0); private tag: (string | null)[] = []; private cells = new Map<number, number[]>(); private seen = new Uint32Array(0); private stamp = 0;
  constructor(solids: readonly Solid[] = []) { super(); this.build(solids); }
  private build(solids: readonly Solid[]) {
    const v: number[] = []; for (const s of solids) for (const f of s.faces) { for (let i = 0; i < f.v.length; i += 9) this.tag.push(f.ramp); for (const x of f.v) v.push(x); } this.t = Float64Array.from(v); const N = v.length / 9; this.n = new Float64Array(N * 3); this.seen = new Uint32Array(N);
    for (let k = 0; k < N; k++) { const o = k * 9, t = this.t, a = [t[o + 3] - t[o], t[o + 4] - t[o + 1], t[o + 5] - t[o + 2]], b = [t[o + 6] - t[o], t[o + 7] - t[o + 1], t[o + 8] - t[o + 2]], c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c) || 1; this.n.set(c.map(q => q / l), k * 3);
      const X = [t[o], t[o + 3], t[o + 6]], Z = [t[o + 2], t[o + 5], t[o + 8]]; for (let i = Math.floor(Math.min(...X) / CELL); i <= Math.floor(Math.max(...X) / CELL); i++) for (let j = Math.floor(Math.min(...Z) / CELL); j <= Math.floor(Math.max(...Z) / CELL); j++) { const q = i * 65536 + j, l = this.cells.get(q); if (l) l.push(k); else this.cells.set(q, [k]); } }
  }
  /** Triangles that could lie within r of a line. */
  private along(a: Vec3, b: Vec3, r: number, each: (k: number) => void) {
    const id = ++this.stamp, dx = b[0] - a[0], dz = b[2] - a[2], i0 = Math.floor((Math.min(a[0], b[0]) - r) / CELL), i1 = Math.floor((Math.max(a[0], b[0]) + r) / CELL);
    for (let i = i0; i <= i1; i++) { let u = 0, v = 1; if (Math.abs(dx) > 1e-9) { const p = (i * CELL - r - a[0]) / dx, q = ((i + 1) * CELL + r - a[0]) / dx; u = Math.max(0, Math.min(p, q)); v = Math.min(1, Math.max(p, q)); if (u > v) continue; }
      const z0 = a[2] + dz * u, z1 = a[2] + dz * v; for (let j = Math.floor((Math.min(z0, z1) - r) / CELL); j <= Math.floor((Math.max(z0, z1) + r) / CELL); j++) for (const k of this.cells.get(i * 65536 + j) ?? []) if (this.seen[k] !== id) { this.seen[k] = id; each(k); } }
  }
  private hit(k: number, point: Vec3, normal: Vec3, dist: number): Hit { const ramp = this.tag[k]; return { point, normal, dist, ramp, what: kind(normal[1], ramp) }; }

  ray(from: Vec3, dir: Vec3, reach: number): Hit | null {
    const l = Math.hypot(...dir); if (!(l > 0)) return null; const d: Vec3 = [dir[0] / l, dir[1] / l, dir[2] / l], t = this.t, to: Vec3 = [from[0] + d[0] * reach, from[1] + d[1] * reach, from[2] + d[2] * reach]; let best = reach, bk = -1;
    this.along(from, to, 0, k => { // Moeller and Trumbore, from either side
      const o = k * 9, ux = t[o + 3] - t[o], uy = t[o + 4] - t[o + 1], uz = t[o + 5] - t[o + 2], vx = t[o + 6] - t[o], vy = t[o + 7] - t[o + 1], vz = t[o + 8] - t[o + 2], px = d[1] * vz - d[2] * vy, py = d[2] * vx - d[0] * vz, pz = d[0] * vy - d[1] * vx, e = ux * px + uy * py + uz * pz; if (Math.abs(e) < 1e-12) return;
      const sx = from[0] - t[o], sy = from[1] - t[o + 1], sz = from[2] - t[o + 2], a = (sx * px + sy * py + sz * pz) / e; if (a < -1e-7 || a > 1 + 1e-7) return; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, b = (d[0] * qx + d[1] * qy + d[2] * qz) / e; if (b < -1e-7 || a + b > 1 + 1e-7) return;
      const w = (vx * qx + vy * qy + vz * qz) / e; if (w >= 0 && w < best) { best = w; bk = k; } });
    if (bk < 0) return null; const n = this.n, s = n[bk * 3] * d[0] + n[bk * 3 + 1] * d[1] + n[bk * 3 + 2] * d[2] > 0 ? -1 : 1; return this.hit(bk, [from[0] + d[0] * best, from[1] + d[1] * best, from[2] + d[2] * best], [n[bk * 3] * s, n[bk * 3 + 1] * s, n[bk * 3 + 2] * s], best);
  }

  /** For tests: at a point on a surface, 1 when going this way comes out of a solid and -1 when it goes into one. */
  side(at: Vec3, dir: Vec3) { let s = 0; this.along(at, at, .001, k => { const p = nearest(this.t, k * 9, at); if (!s && Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]) < 1e-6) s = this.n[k * 3] * dir[0] + this.n[k * 3 + 1] * dir[1] + this.n[k * 3 + 2] * dir[2] > 0 ? 1 : -1; }); return s; }

  /** The nearest surface within r. */
  private close(at: Vec3, r: number) { let l = r, k0 = -1, p0: Vec3 = at; this.along(at, at, r, k => { const p = nearest(this.t, k * 9, at), q = Math.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]); if (q < l) { l = q; k0 = k; p0 = p; } }); if (k0 < 0) return null; const n = this.n, o = k0 * 3; return { k: k0, p: p0, l, n: (l > 1e-9 ? [(at[0] - p0[0]) / l, (at[1] - p0[1]) / l, (at[2] - p0[2]) / l] : [n[o], n[o + 1], n[o + 2]]) as Vec3 }; }
  /** What the ball already touches only counts when it moves further in, so a ball can roll along the ground and leave a wall. */
  ball(from: Vec3, to: Vec3, r: number): Hit | null {
    const D: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], L = Math.hypot(...D), d: Vec3 = L > 1e-9 ? [D[0] / L, D[1] / L, D[2] / L] : [0, 0, 0]; let f = from;
    for (let i = 0; i < 4; i++) { const c = this.close(f, r); if (!c) break; if (L <= 1e-9 || dot(d, c.n) < -1e-6) return this.hit(c.k, c.p, c.n, 0); const m = r - c.l + CLEAR; f = [f[0] + c.n[0] * m, f[1] + c.n[1] * m, f[2] + c.n[2] * m]; } if (L <= 1e-9) return null;
    let best = L, bk = -1; this.along(f, [f[0] + D[0], f[1] + D[1], f[2] + D[2]], r, k => { const w = this.sweep(k * 9, k * 3, f, d, r, best); if (w < best) { best = w; bk = k; } });
    if (bk < 0) return null; const c: Vec3 = [f[0] + d[0] * best, f[1] + d[1] * best, f[2] + d[2] * best], p = nearest(this.t, bk * 9, c), q = Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]); return this.hit(bk, p, [(c[0] - p[0]) / q, (c[1] - p[1]) / q, (c[2] - p[2]) / q], best);
  }
  /** How far a ball goes before it touches one triangle it does not touch yet, or max. */
  private sweep(o: number, m: number, f: Vec3, d: Vec3, r: number, max: number) {
    const t = this.t, n = this.n, h = (f[0] - t[o]) * n[m] + (f[1] - t[o + 1]) * n[m + 1] + (f[2] - t[o + 2]) * n[m + 2], v = d[0] * n[m] + d[1] * n[m + 1] + d[2] * n[m + 2]; if (Math.abs(h) > r) { // the flat of it
      const s = Math.sign(h); if (v * s >= 0) return max; const w = (Math.abs(h) - r) / -(v * s); if (w >= max) return max; const c: Vec3 = [f[0] + d[0] * w, f[1] + d[1] * w, f[2] + d[2] * w], p = nearest(t, o, c); if (Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]) <= r * (1 + 1e-9) + 1e-9) return w; }
    let best = max; for (let i = 0; i < 9; i += 3) { // its sides, as bars with round ends
      const a = o + i, b = o + (i + 3) % 9, ex = t[b] - t[a], ey = t[b + 1] - t[a + 1], ez = t[b + 2] - t[a + 2], e = ex * ex + ey * ey + ez * ez, sx = f[0] - t[a], sy = f[1] - t[a + 1], sz = f[2] - t[a + 2], de = d[0] * ex + d[1] * ey + d[2] * ez, se = sx * ex + sy * ey + sz * ez, sd = sx * d[0] + sy * d[1] + sz * d[2], ss = sx * sx + sy * sy + sz * sz - r * r;
      const A = e - de * de, B = e * sd - de * se, C = e * ss - se * se; if (A > 1e-12 * e) { const q = B * B - A * C; if (q >= 0) { const w = (-B - Math.sqrt(q)) / A, u = se + w * de; if (w >= 0 && w < best && u >= 0 && u <= e) best = w; } }
      const q = sd * sd - ss; if (q >= 0) { const w = -sd - Math.sqrt(q); if (w >= 0 && w < best) best = w; } } return best;
  }
}
