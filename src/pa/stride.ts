/** How the player's body answers to moving: it leans into a turn, tips forward to speed up and back to stop, and the chest and head look where it is going. On top of the clips, which tools/pa/make_moves.py makes. */
import * as THREE from 'three';
import { angDiff, clamp, damp } from '../core/ctx';
import type { Person } from '../npc/chars';
import { lean } from '../npc/pose';

const GAIT = /^(Walk_|Jog_Fwd_Loop$|Sprint_Loop$)/;
/** Walks and runs all start on the left foot, so a change from one to another goes on at the same point of the step. */
export function inStep(was: string, o: THREE.AnimationAction, now: string, a: THREE.AnimationAction) { if (GAIT.test(was) && GAIT.test(now)) a.time = o.time / o.getClip().duration % 1 * a.getClip().duration; }

/** What the body does at a speed (m/s), a turn (radians a second) and a change of speed (m/s each second): roll and pitch of the whole body, and how far the chest and head turn ahead. */
export function answer(speed: number, turn: number, push: number) { const k = Math.min(1, speed / 6.6); return { roll: clamp(-turn * speed * .0085, -.17, .17), pitch: clamp(push * .011, -.075, .1) * (.4 + .6 * k), look: clamp(turn * .075, -.32, .32) * Math.min(1, speed) }; }
export class Stride {
  private yaw = 0; private v = 0; private turn = 0; private push = 0; roll = 0; pitch = 0; look = 0;
  /** The bones this turned: as the clip left them and as this left them. A clip whose bone holds still does not write it again, and the turn would add up. */ private kept = new Map<THREE.Object3D, [THREE.Quaternion, THREE.Quaternion]>();
  /** After the clip has moved the bones. on: on foot, on the ground and upright. Gives back true while the body is bent. */
  step(p: Person, dt: number, yaw: number, speed: number, on: boolean) {
    if (dt <= 0) return false; const t = clamp(angDiff(this.yaw, yaw) / dt, -9, 9), a = clamp((speed - this.v) / dt, -30, 30); this.yaw = yaw; this.v = speed; this.turn += (t - this.turn) * damp(10, dt); this.push += (a - this.push) * damp(9, dt);
    const w = on ? answer(speed, this.turn, this.push) : { roll: 0, pitch: 0, look: 0 }, k = damp(on ? 9 : 16, dt); this.roll += (w.roll - this.roll) * k; this.pitch += (w.pitch - this.pitch) * k; this.look += (w.look - this.look) * k;
    const B = ['spine_02', 'neck_01', 'Head'].map(n => p.bones[n]).filter(Boolean); for (const b of B) { const m = this.kept.get(b); if (m && b.quaternion.equals(m[1])) b.quaternion.copy(m[0]); }
    if (Math.abs(this.roll) + Math.abs(this.pitch) + Math.abs(this.look) < .004) { this.kept.clear(); return false; }
    p.root.rotation.order = 'YXZ'; p.root.rotation.x = this.pitch; p.root.rotation.z = this.roll; p.root.updateMatrixWorld(true); const was = B.map(b => b.quaternion.clone()); lean(p, 'spine_02', 0, this.look * .35); lean(p, 'neck_01', 0, this.look * .3); lean(p, 'Head', 0, this.look * .35, -this.roll * .6); B.forEach((b, i) => this.kept.set(b, [was[i], b.quaternion.clone()])); return true;
  }
}
