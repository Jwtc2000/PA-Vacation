/** People riding dirt bikes on Little River Road, for company: a few at a time, near the player only. They keep to the right, slow down for bends, and give way. */
import * as THREE from 'three';
import { G, clamp, damp, lerp } from '../../../core/ctx';
import { Person, type Look } from '../../../npc/chars';
import { helm } from '../../../vehicles/racer';
import { endPose } from '../../../vehicles/ride';
import { U } from '../../../world/materials';
import { back, type Track } from './roads';
import { dust } from './dust';
import { leans, straddle } from './dirtbike';

const MOST = 3, FROM = 130, TO = 250, GONE = 340, SIDE = 1.35, TOP = 15.5;
const PAINTS = ['#d8481c', '#1f5fb0', '#e0b21c', '#2f8f4a', '#c9202c', '#e8e8e4'];
const LOOKS: Partial<Look>[] = [{ shape: 'm0', tint: '#c9502c', pant: '#24282c' }, { shape: 'f0', tint: '#2a6f9a', pant: '#33363a' }, { shape: 'm1', tint: '#38663f', pant: '#26282b' }, { shape: 'f1', tint: '#7a2f38', pant: '#2c3140' }];
/** How fast someone sensible takes the road from s on, in direction d: what the sharpest bend within reach allows. */
export function pace(t: Track, s: number, d: number, top = TOP): number {
  let v = top; for (let a = 0; a <= 60; a += 6) { const p = t.at(s + d * a), q = t.at(s + d * (a + 9)), turn = Math.abs(Math.atan2(p.dx * q.dz - p.dz * q.dx, p.dx * q.dx + p.dz * q.dz)) / 9; v = Math.min(v, Math.sqrt((3.6 / Math.max(turn, .004)) + 2 * 3.2 * a)); } return Math.max(3.5, v);
}
interface Rider { p: Person; g: THREE.Group; free(): void; s: number; d: 1 | -1; v: number; off: number; yaw: number; roll: number; pitch: number; k: number; wheel: number; y: number; up: number; x: number; z: number; tick: number }
class Riders {
  list: Rider[] = []; private wait = 2; private busy = false; private n = 0;
  /** How many should be about: none at night, in snow or heavy rain. */
  private want() { const c = G.world.sky.cur; return G.world.sky.night > .55 || U.uSnow.value > .25 || c.rain > .6 ? 0 : MOST; }
  private async add(t: Track, near: number) {
    this.busy = true; const d = Math.random() < .5 ? 1 : -1, s = near + (Math.random() < .5 ? 1 : -1) * lerp(FROM, TO, Math.random()); if (s < 60 || s > t.length - 60) { this.busy = false; return; }
    const at = t.at(s), c = G.cam, f = c.getWorldDirection(new THREE.Vector3()), dx = at.x - c.position.x, dz = at.z - c.position.z; if (dx * f.x + dz * f.z > 0 && Math.hypot(dx, dz) < 190) { this.busy = false; return; } // nobody appears in plain sight
    const i = this.n++, L = LOOKS[i % LOOKS.length], p = await Person.make({ shape: 'm0', outfit: i % 4, hair: i % 3, skin: i * 7 % 4, h: 1, ...L }); if (back.gravel !== t) { p.dispose(); this.busy = false; return; }
    const { g, free } = G.veh.spare('dirtbike', PAINTS[i % PAINTS.length]); G.scene.add(g, p.root); p.stands(false); p.play('Sitting_Idle_Loop', 0); p.update(.1); this.list.push({ p, g, free, s, d, v: 8, off: SIDE, yaw: Math.atan2(at.dx * d, at.dz * d), roll: 0, pitch: 0, k: .82 + Math.random() * .3, wheel: 0, y: G.world.T.at(at.x, at.z), up: 0, x: at.x, z: at.z, tick: i }); this.busy = false;
  }
  private drop(r: Rider) { this.list.splice(this.list.indexOf(r), 1); helm(r.p, false); endPose(r.p); r.p.root.removeFromParent(); r.p.dispose(); r.free(); }
  update(dt: number) {
    const t = back.gravel, P = G.player.p; if (!t || dt <= 0) return; const here = t.near(P.x, P.z); if (!here && !this.list.length) return; const want = here ? this.want() : 0;
    if (here && !this.busy && this.list.length < want && (this.wait -= dt) < 0) { this.wait = 1.5 + Math.random() * 5; void this.add(t, here.s); }
    for (const r of [...this.list]) {
      const dist = Math.hypot(r.x - P.x, r.z - P.z); if (dist > GONE || r.s < 15 || r.s > t.length - 15 || !want && dist > 120) { this.drop(r); continue; }
      // what is in the way: the player, on foot or on wheels, and other vehicles. Keep right and slow down; stop short of whatever does not move
      const fx = Math.sin(r.yaw), fz = Math.cos(r.yaw); let top = pace(t, r.s, r.d, TOP * r.k), side = SIDE; const see = (x: number, z: number, fat: number) => { const a = (x - r.x) * fx + (z - r.z) * fz, b = (x - r.x) * fz - (z - r.z) * fx; if (a < 0 || a > 34) return; side = 1.95; if (Math.abs(b) < fat + .5) top = Math.min(top, Math.max(0, (a - 4.5) * .7)); };
      see(P.x, P.z, G.veh.cur?.kind === 'car' ? 1.1 : .4); for (const o of G.veh.solids(r.x + fx * 14, r.z + fz * 14, 20)) see(o.x, o.z, o.w); for (const o of this.list) if (o !== r) see(o.x, o.z, .3);
      r.v += clamp(top - r.v, -7 * dt, 4.5 * dt); r.off += (side - r.off) * damp(1.6, dt); r.s += r.d * r.v * dt; const q = t.at(r.s), n = t.at(r.s + r.d * 5), X = q.x - q.dz * r.d * r.off, Z = q.z + q.dx * r.d * r.off /* the right-hand side of the way they go */, was = r.yaw;
      const want2 = Math.atan2(n.x - q.x, n.z - q.z), dy = Math.atan2(Math.sin(want2 - r.yaw), Math.cos(want2 - r.yaw)); r.yaw += dy * damp(5, dt); const turn = Math.atan2(Math.sin(r.yaw - was), Math.cos(r.yaw - was)) / dt; r.x = X; r.z = Z; const T = G.world.T, y = T.at(X, Z), y1 = T.at(X + fx * .7, Z + fz * .7), y0 = T.at(X - fx * .7, Z - fz * .7); r.y = Math.abs(r.y - y) > 1 ? y : lerp(r.y, y, damp(16, dt)); r.pitch = lerp(r.pitch, -Math.atan2(y1 - y0, 1.4), damp(8, dt)); r.roll = lerp(r.roll, leans(r.v, turn), damp(6, dt)); r.wheel += r.v * dt / .345;
      const back2 = (r.x - G.cam.position.x) * G.cam.matrixWorld.elements[8] + (r.z - G.cam.position.z) * G.cam.matrixWorld.elements[10] > 6, seen = dist < 260 && !(back2 && dist > 20); r.g.visible = r.p.root.visible = seen; r.g.position.set(r.x, r.y, r.z); r.g.rotation.set(r.pitch, r.yaw, -r.roll, 'YXZ'); if (dist < 140) dust.behind(r, r.x - fx * .74, r.y, r.z - fz * .74, r.yaw, .02, r.v, 0, dt * .6); if (!seen) continue;
      const roll = (r.g.children[0] as THREE.InstancedMesh).geometry.attributes.aRoll as THREE.InstancedBufferAttribute; roll.array[0] = r.wheel % (Math.PI * 10); roll.needsUpdate = true; r.up = lerp(r.up, r.v > 11 ? 1 : 0, damp(3, dt)); r.p.setLod(dist < 14 ? 0 : dist < 45 ? 1 : 2); r.p.update(dt); straddle(r.p, r.g, r.up, G.t + r.tick, r.v);
    }
  }
}
export const dirtRiders = new Riders();
