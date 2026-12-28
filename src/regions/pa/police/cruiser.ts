/** A patrol car in a chase. It keeps to the streets (the router's way there), slows for corners, swerves around what is in the road, and drives straight at the player only when nothing is in between.
 *  It can be shoved like any other car. Local to each player, like all traffic. */
import * as THREE from 'three';
import { G, angDiff, clamp, damp } from '../../../core/ctx';
import { CG, grp } from '../../../world/world';
import { CARS } from '../../../vehicles/models';
import { push, type Box } from '../../../vehicles/hit';
import { weight, type Body } from '../crash';
import { under } from '../decks';
import { ease, under as road } from '../slick';
import { Way } from '../races';
import { Lights } from './siren';

type P2 = [number, number];
/** The way along the streets, begun in front of the car instead of at the junction behind it, and ended beside the goal instead of past it. */
export function tidy(p: P2[], x: number, z: number, yaw: number, gx: number, gz: number): Way | null {
  if (p.length < 2) return null; let w = new Way(p); if (w.L < 4) return null; const a = w.near(x + Math.sin(yaw) * 8, z + Math.cos(yaw) * 8, 9, Math.min(w.L, 160)), from = a.d < 5 ? a.s : 0;
  let to = w.L; for (let s = from; s < w.L; s += 4) { const [u, v] = w.at(s); if (Math.hypot(u - gx, v - gz) < 9) { to = s; break; } } if (to - from < 4) return null; w = w.trim(from, w.L - to); return w;
}
/** The fastest it may go now to make the corners ahead, m/s: tight ones early. */
export function corner(w: Way, s: number, top: number) { let v = top; for (let k = 6; k <= 66; k += 6) { const t = Math.abs(angDiff(w.dir(s + k - 6), w.dir(s + k + 6))); if (t > .12) v = Math.min(v, Math.sqrt(9 * 12 / t + 2 * 6 * Math.max(0, k - 4))); } return v; }

export interface Goal { x: number; y: number; z: number; /** How fast it moves. */ v: number; /** Metres to keep from it. */ gap: number; /** The way to face there. */ yaw?: number; /** The player can be seen from here. */ clear: boolean }
export class Cruiser {
  p = new THREE.Vector3(); yaw = 0; v = 0; g: THREE.Group; /** Seconds since it was sent home. */ home = 0; /** Officers sitting in it. */ crew = 2; private kick = new THREE.Vector3(); private spin = 0; private free: () => void; private lights: Lights; private way: Way | null = null; private s = 0; private plan = 0; private jam = 0; private back = 0; private roll = 0; private steer = 0; private side = 0;
  constructor(x: number, z: number, yaw: number, v = 0, y = G.world.T.at(x, z)) { const m = G.veh.spare('police', '#ffffff'); this.g = m.g; this.free = m.free; this.lights = new Lights(CARS.police.roof); this.g.add(this.lights.g); this.p.set(x, under(x, z, y), z); this.yaw = yaw; this.v = v; G.scene.add(this.g); this.draw(0); }
  get x() { return this.p.x; } get z() { return this.p.z; }
  get box(): Box { const c = CARS.police; return { x: this.p.x, y: this.p.y, z: this.p.z, yaw: this.yaw, l: c.len / 2, w: c.w / 2 }; }
  drop() { this.lights.free(); this.free(); }
  private ray(a: number, far: number) { const h = G.phys.castRay(new G.R.Ray({ x: this.p.x, y: this.p.y + .8, z: this.p.z }, { x: Math.sin(a), y: 0, z: Math.cos(a) }), far, true, undefined, grp(CG.CHAR, CG.BUILD | CG.PROP | CG.CAR)); return h ? h.timeOfImpact : far; }
  /** Drives on for dt. Returns how hard the player's own car and this one met, in m/s (0 when they did not), and whether the player did the hitting. */
  step(dt: number, goal: Goal | null, top: number, others: Cruiser[]): { v: number; mine: boolean } {
    let want = 0, at: P2 | null = null; const d = goal ? Math.hypot(goal.x - this.p.x, goal.z - this.p.z) : 0; top *= ease(road(this.p.x, this.p.z));
    if (goal) {
      if (goal.clear && d < 38) {
        const f = (goal.x - this.p.x) * Math.sin(this.yaw) + (goal.z - this.p.z) * Math.cos(this.yaw); at = [goal.x, goal.z]; want = clamp(goal.v + ((goal.yaw === undefined ? d : f) - goal.gap) * 1.1, 0, top); if (goal.yaw !== undefined && d < 7) { const o = goal.v > 4 ? 14 : 4; at = [goal.x + Math.sin(goal.yaw) * o, goal.z + Math.cos(goal.yaw) * o]; } /* drawing level: turn along beside the player */ this.way = null; this.plan = 0; }
      else {
        if ((this.plan -= dt) < 0) { this.plan = d > 150 ? 3 : 1.4 + Math.random() * .6; const r = G.game.car.find(this.p.x, this.p.z, goal.x, goal.z); this.way = r && tidy(r.p, this.p.x, this.p.z, this.yaw, goal.x, goal.z); this.s = 0; }
        const w = this.way; if (w) { this.s = w.near(this.p.x, this.p.z, this.s - 4, this.s + 40).s; const a = w.dir(this.s + 8), [x, z] = w.at(this.s + clamp(6 + this.v * .5, 7, 20)), lane = 1.8 + this.side; at = [x - Math.cos(a) * lane, z + Math.sin(a) * lane]; want = corner(w, this.s, top); const left = w.L - this.s; if (left < 25) want = Math.min(want, Math.max(goal.v, left * .7)); if (left < 3) at = null; }
        else if (d < 38 && d > goal.gap) { at = [goal.x, goal.z]; want = 6; }
      }
    }
    if (!at) want = 0; let turn = 0;
    if (at) {
      const a = angDiff(this.yaw, Math.atan2(at[0] - this.p.x, at[1] - this.p.z)), far = 3.4 + Math.max(4, this.v * .9), h = this.ray(this.yaw, far); if (Math.abs(a) > 1) want = Math.min(want, 6);
      if (h < far - .3 && !(goal!.clear && d < h + 4)) { const l = this.ray(this.yaw + .4, far), r = this.ray(this.yaw - .4, far); this.side = clamp(this.side + (l > r ? -1 : 1) * 7 * dt, -5, 3); want = Math.min(want, Math.max(Math.max(l, r) > h + 3 ? 4 : 0, Math.sqrt(14 * Math.max(0, h - 3.4)))); } else this.side *= 1 - damp(.8, dt);
      const lim = Math.min(1.7, Math.max(1.2, 13 / Math.max(1, this.v))) * clamp(this.v / 4, 0, 1); turn = clamp(a * 3.2, -lim, lim);
      // wedged: back out with the wheel the other way, and look for another way round
      if (this.back > 0) { this.back -= dt; want = this.ray(this.yaw + Math.PI, 4.5) < 3.4 ? 0 : -3.5; turn = -Math.sign(a || 1) * .6; if (this.back <= 0) this.plan = 0; } else { this.jam = want > 1 && this.v < .8 || h < 3 && this.v < .8 && d > goal!.gap + 4 ? this.jam + dt : 0; if (this.jam > 1.6) { this.jam = 0; this.back = 1.3; } }
    }
    this.v = want > this.v ? Math.min(want, this.v + 6.5 * dt) : Math.max(want, this.v - 11 * dt); this.steer += (clamp(turn * 1.8 / Math.max(3, Math.abs(this.v)) * 3, -.5, .5) - this.steer) * damp(8, dt); this.yaw += (turn + this.spin) * dt; this.spin *= 1 - damp(4, dt); this.kick.multiplyScalar(1 - damp(2.6, dt));
    let mx = (Math.sin(this.yaw) * this.v + this.kick.x) * dt, mz = (Math.cos(this.yaw) * this.v + this.kick.z) * dt; const l = Math.hypot(mx, mz); if (l > 1e-4) { const a = Math.atan2(mx, mz), room = this.wall(a, l + 2.6) - 2.6; if (room < l - 1e-3) { const k = Math.max(0, room) / l; mx *= k; mz *= k; this.v *= .5; this.kick.multiplyScalar(.3); } }
    this.p.x += mx; this.p.z += mz; for (const o of others) { if (o === this) continue; const q = push(this.box, o.box); if (q) { this.p.x += q.x * .5; this.p.z += q.z * .5; this.v *= 1 - damp(3, dt); } }
    const hit = this.meet(); const y = under(this.p.x, this.p.z, this.p.y); this.p.y += (y - this.p.y) * damp(16, dt); this.draw(dt); return hit;
  }
  private wall(a: number, far: number) { const h = G.phys.castRay(new G.R.Ray({ x: this.p.x, y: this.p.y + .8, z: this.p.z }, { x: Math.sin(a), y: 0, z: Math.cos(a) }), far, true, undefined, grp(CG.CHAR, CG.BUILD)); return h ? h.timeOfImpact : far; }
  /** Bodywork against the player's car: both give way. */
  private meet() {
    const r = G.veh.cur, me = r?.kind === 'car' ? G.veh.solidOf() : null, q = me && push(this.box, me); if (!r || !q) return { v: 0, mine: false }; const nx = q.x / (q.d || 1), nz = q.z / (q.d || 1), rx = Math.sin(r.yaw) * r.speed, rz = Math.cos(r.yaw) * r.speed, cx = Math.sin(this.yaw) * this.v + this.kick.x, cz = Math.cos(this.yaw) * this.v + this.kick.z, a = rx * nx + rz * nz, b = -(cx * nx + cz * nz), v = a + b;
    if (v <= 0 || !G.veh.shove) { this.p.x += q.x; this.p.z += q.z; return { v: 0, mine: false }; } const c = CARS.police, by: Body = { ...this.box, vx: cx, vz: cz, spin: this.spin, m: weight('police', c.len, c.w) }, met = G.veh.shove.rammed(r, by); this.p.x += q.x; this.p.z += q.z; // crash.ts shares the blow out between the two, and spins the player's car when it lands on the rear quarter
    if (met) { const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); this.v = clamp(by.vx * fx + by.vz * fz, -6, this.v); this.kick.set(by.vx - fx * this.v, 0, by.vz - fz * this.v); this.spin = clamp(by.spin, -2, 2); } return { v: met, mine: a > b };
  }
  private draw(dt: number) {
    const f = [Math.sin(this.yaw), Math.cos(this.yaw)], y = (k: number) => under(this.p.x + f[0] * k, this.p.z + f[1] * k, this.p.y); this.g.position.copy(this.p); this.g.rotation.set(-Math.atan2(y(1.6) - y(-1.6), 3.2), this.yaw, 0, 'YXZ'); this.roll += this.v * dt * 3; this.lights.set(!this.home);
    const m = (this.g.children[0] as THREE.InstancedMesh).geometry?.attributes, a = m?.aRoll as THREE.InstancedBufferAttribute | undefined, s = m?.aSteer as THREE.InstancedBufferAttribute | undefined; if (a) { a.array[0] = this.roll % (Math.PI * 10); a.needsUpdate = true; } if (s) { s.array[0] = this.steer; s.needsUpdate = true; }
  }
}
