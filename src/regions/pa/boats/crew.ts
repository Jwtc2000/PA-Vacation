/** How people sit in the boats: a hand on the skiff's tiller, or paddling the kayak. The same for the player and for everybody else, from nothing but how the boat moves. */
import * as THREE from 'three';
import type { Person } from '../../../npc/chars';
import { aim, grip, lean, limb } from '../../../npc/pose';
import { endPose, keepPose, unpose } from '../../../vehicles/ride';
import { isBoat, type BoatId } from './float';
import { FLOOR, GRASP, SEAT_AT, TILLER, gear } from './hulls';

/** t: how far along the stroke, in radians. pull: how hard they paddle, 0 to 1. turn: the tiller, positive for the bow going left. */
export interface Crew { t: number; pull: number; turn: number }
const V = THREE.Vector3, q = new THREE.Quaternion();
/** Height of the hips over the soles in the sitting clip. */
const HIPS = .47;
/** Sits someone in a boat's group. Call after their clip has run. */
export function sitIn(p: Person, type: BoatId, g: THREE.Object3D, c: Crew) {
  const m = gear(type, g), at = type === 'skiff' ? [SEAT_AT[0], FLOOR, SEAT_AT[2]] : [0, .07 - HIPS, 0], W = (x: number, y: number, z: number, o: THREE.Object3D = g) => o.localToWorld(new V(x, y, z)), D = (x: number, y: number, z: number) => new V(x, y, z).applyQuaternion(q);
  if (type === 'skiff') m.rotation.set(0, c.turn * .5, 0);
  else { // the paddle swings from side to side in front of the chest, one blade down at a time
    const s = Math.sin(c.t), k = c.pull, reach = Math.cos(c.t) /* the blade in the water goes from the bow towards the stern */; m.position.set(s * .05 * k, .5 + .04 * k * Math.abs(s), .3); m.rotation.set(0, reach * .5 * k, s * .5 * k + (1 - k) * .04, 'YXZ'); }
  g.updateWorldMatrix(true, true); g.getWorldQuaternion(q); unpose(p); p.inner.rotation.set(0, 0, 0); p.inner.position.set(0, 0, 0); p.root.position.copy(W(at[0], at[1], at[2])); p.root.quaternion.copy(q); p.root.updateWorldMatrix(true, true); const B = p.bones;
  const hand = (s: 'l' | 'r', to: THREE.Vector3, out: number) => { const i = s === 'l' ? 1 : -1; limb(B['upperarm_' + s], B['lowerarm_' + s], B['hand_' + s], to, D(out * i, -1, -.25)); aim(B['hand_' + s], B['middle_01_' + s], D(0, -.45, 1)); grip(p, s, 1.1); };
  if (type === 'skiff') { lean(p, 'spine_01', .08, -c.turn * .06); lean(p, 'spine_02', .06, .1); hand('l', W(TILLER[0], TILLER[1] + .05, TILLER[2] - .06, m), .9); }
  else {
    const side = D(1, 0, 0); for (const [s, i] of [['l', 1], ['r', -1]] as const) limb(B['thigh_' + s], B['calf_' + s], B['foot_' + s], W(i * .11, .02, .86), D(i * .15, 1, 0), side);
    lean(p, 'spine_01', .1, Math.sin(c.t) * -.16 * c.pull); lean(p, 'spine_02', .06, Math.sin(c.t) * -.14 * c.pull); for (const [s, i] of [['l', 1], ['r', -1]] as const) hand(s, W(i * GRASP, 0, 0, m).add(D(0, .05, -.075)), .8);
  }
  keepPose(p);
}
export const stepOut = (p: Person) => { endPose(p); p.inner.rotation.set(0, 0, 0); p.inner.position.set(0, 0, 0); };

/** Somebody else's boat: what they do with their hands is worked out from how it moves. */
const theirs = new WeakMap<THREE.Object3D, { yaw: number; t: number; pull: number; turn: number }>();
export function theirCrew(p: Person, type: string, g: THREE.Object3D, speed: number, dt: number) {
  if (!isBoat(type)) return false; let c = theirs.get(g); if (!c) theirs.set(g, c = { yaw: g.rotation.y, t: 0, pull: 0, turn: 0 }); const d = Math.atan2(Math.sin(g.rotation.y - c.yaw), Math.cos(g.rotation.y - c.yaw)) / Math.max(dt, .004), k = 1 - Math.exp(-5 * dt); c.yaw = g.rotation.y; c.turn += (Math.max(-1, Math.min(1, d)) - c.turn) * k; c.pull += (Math.min(1, speed / 1.6 + Math.abs(d)) - c.pull) * k; c.t += dt * (2.2 + speed * .9) * Math.min(1, c.pull * 2);
  p.play('Sitting_Idle_Loop', .2); p.update(dt); sitIn(p, type, g, c); return true;
}
