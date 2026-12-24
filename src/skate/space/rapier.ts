/** SkateSpace on the game's physics world. Rapier finds what is hit; the point and normal are worked out from the shape itself, so they mean the same as in MeshSpace. */
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Hit, SkateSpace, Vec3 } from '../contracts';
import type { Solid } from './build';
import { CLEAR, kind } from './mesh';
import { Things } from './things';

/** CHAR, CAR and PROP of CG in src/world/world.ts: things that stand or move about, not the ground or a building. */
const LOOSE = 8 | 16 | 32;
export interface RapierSetup { /** The rider's own body, and whatever else should not be felt. */ skip?: (c: RAPIER.Collider) => boolean; /** Collision groups to ask with, as grp() in src/world/world.ts makes them. */ groups?: number }
const v3 = (p: Vec3) => ({ x: p[0], y: p[1], z: p[2] });

export class RapierSpace extends Things implements SkateSpace {
  private tags = new Map<number, string>(); private balls = new Map<number, RAPIER.Ball>(); private ok: (c: RAPIER.Collider) => boolean; private groups?: number;
  constructor(private R: typeof RAPIER, private w: RAPIER.World, o: RapierSetup = {}) { super(); const skip = o.skip; this.ok = c => !c.isSensor() && !skip?.(c); this.groups = o.groups; }
  /** Makes built things solid. Each ramp gets a collider of its own, which is how a hit knows its ramp. They are felt from the next world step on, or after w.step(). Returns the way to take them out. */
  solids(list: readonly Solid[], groups?: number) {
    const made: RAPIER.Collider[] = []; for (const s of list) { const by = new Map<string | null, number[]>(); for (const f of s.faces) { const l = by.get(f.ramp); if (l) for (const x of f.v) l.push(x); else by.set(f.ramp, [...f.v]); }
      for (const [ramp, v] of by) { const d = this.R.ColliderDesc.trimesh(Float32Array.from(v), Uint32Array.from({ length: v.length / 3 }, (_, i) => i)).setFriction(.9); if (groups !== undefined) d.setCollisionGroups(groups); const c = this.w.createCollider(d); made.push(c); if (ramp !== null) this.tags.set(c.handle, ramp); } }
    return () => { for (const c of made.splice(0)) { this.tags.delete(c.handle); this.w.removeCollider(c, false); } };
  }
  private hit(c: RAPIER.Collider, point: Vec3, normal: Vec3, dist: number): Hit { const ramp = this.tags.get(c.handle) ?? null, g = c.collisionGroups() >>> 16; return { point, normal, dist, ramp, what: ramp === null && g !== 0xffff && g & LOOSE ? 'thing' : kind(normal[1], ramp) }; }

  ray(from: Vec3, dir: Vec3, reach: number): Hit | null {
    const l = Math.hypot(...dir); if (!(l > 0)) return null; const d: Vec3 = [dir[0] / l, dir[1] / l, dir[2] / l], h = this.w.castRayAndGetNormal(new this.R.Ray(v3(from), v3(d)), reach, false, undefined, this.groups, undefined, undefined, this.ok); if (!h) return null;
    const t = h.timeOfImpact, n = h.normal, s = n.x * d[0] + n.y * d[1] + n.z * d[2] > 0 ? -1 : 1; return this.hit(h.collider, [from[0] + d[0] * t, from[1] + d[1] * t, from[2] + d[2] * t], [n.x * s, n.y * s, n.z * s], t);
  }

  ball(from: Vec3, to: Vec3, r: number): Hit | null {
    const D: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], L = Math.hypot(...D), d: Vec3 = L > 1e-9 ? [D[0] / L, D[1] / L, D[2] / L] : [0, 0, 0]; let f = from;
    for (let i = 0; i < 4; i++) { const p = this.w.projectPoint(v3(f), false, undefined, this.groups, undefined, undefined, this.ok); if (!p) break; const c = this.away(f, p.point); if (c.l >= r) break; if (L <= 1e-9 || d[0] * c.n[0] + d[1] * c.n[1] + d[2] * c.n[2] < -1e-3) return this.hit(p.collider, c.p, c.n, 0); const m = r - c.l + CLEAR; f = [f[0] + c.n[0] * m, f[1] + c.n[1] * m, f[2] + c.n[2] * m]; } if (L <= 1e-9) return null;
    let b = this.balls.get(r); if (!b) this.balls.set(r, b = new this.R.Ball(r));
    const on = (t: number): Vec3 => [f[0] + d[0] * t, f[1] + d[1] * t, f[2] + d[2] * t];
    // Rapier stops a few millimetres short. On a glancing path that is far too soon, so the space that is left is closed; and beside a surface the ball only slides along it can be a stop for nothing, so the ball goes on.
    for (let s = 0, n = 0; s < L && n < 16; n++) {
      const h = this.w.castShape(v3(on(s)), { x: 0, y: 0, z: 0, w: 1 }, v3(d), b, 0, L - s, false, undefined, this.groups, undefined, undefined, this.ok); if (!h) return null; let t = s + h.time_of_impact;
      for (let i = 0; ; i++) { const p = h.collider.projectPoint(v3(on(t)), false); if (!p) return null; const q = this.away(on(t), p.point), into = -(d[0] * q.n[0] + d[1] * q.n[1] + d[2] * q.n[2]), left = q.l - r; if (into < .02 && Math.abs(left) < .02) { s = t + .01; break; } if (i === 3 || left < 1e-4 || left > .02) return this.hit(h.collider, q.p, q.n, t); if (t + left / into > L) return null; t += left / into; }
    } return null;
  }
  private away(c: Vec3, p: { x: number; y: number; z: number }): { p: Vec3; n: Vec3; l: number } { const n: Vec3 = [c[0] - p.x, c[1] - p.y, c[2] - p.z], l = Math.hypot(...n); return { p: [p.x, p.y, p.z], n: l > 1e-6 ? [n[0] / l, n[1] / l, n[2] / l] : [0, 1, 0], l }; }
}
