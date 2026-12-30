/** How a rider stands on a skateboard, and how the board turns under a flip trick. The riding itself is src/skate.
 * Stance: the rider stands side-on, feet over the two truck bolts, toes pointing across the board. Regular rides left foot forward, goofy right foot forward.
 * Pushing: the back foot steps off on the toe side, pushes back along the ground and returns to the tail while the front foot turns to point forward. */
import * as THREE from 'three';
import type { Person } from '../npc/chars';
import type { Baked } from '../core/assets';
import { aim, grip, lean, limb } from '../npc/pose';
import { fit, keepPose, unpose, type RideState } from './ride';

const V3 = THREE.Vector3, TAU = Math.PI * 2, mix = (a: number, b: number, t: number) => a + (b - a) * t, ss = (t: number) => t * t * (3 - 2 * t);
const T = new V3(), P = new V3(), S = new V3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), E = new THREE.Euler();
/** Trick names by number, as sent to other players. */
export const TRICKS = ['', 'Kickflip', 'Heelflip', 'Pop shove-it', '360 flip'] as const;
/** Where the feet stand along the board, in metres from its middle. */
const NOSE = .2, TAIL = -.21;

/** The board's own turn under the rider: kickflips roll it along its length, shove-its turn it flat. */
export function boardTrick(m: THREE.Object3D, s: RideState) {
  const p = s.tp ?? 0, k = s.tk ?? 0, F = s.goofy ? 1 : -1, d = .09, roll = k === 1 || k === 4 ? -F * p * TAU : k === 2 ? F * p * TAU : 0, spin = k === 3 ? p * Math.PI : k === 4 ? p * TAU : 0, rise = k ? Math.sin(p * Math.PI) * .14 : 0;
  m.rotation.set(-(s.pop ?? 0), spin, roll, 'YXZ'); m.position.set(Math.sin(roll) * d, d - Math.cos(roll) * d + rise, 0);
}

/** Poses a rider on a skateboard. g is the board's group; call after the mixer has run. */
export function skatePose(pr: Person, b: Baked, g: THREE.Object3D, s: RideState) {
  unpose(pr); const f = fit('board', b), B = pr.bones, it = pr.inner, root = pr.root, sc = it.scale.y, F = s.goofy ? 1 : -1, fr = s.goofy ? 'r' : 'l', bk = s.goofy ? 'l' : 'r';
  g.updateWorldMatrix(true, false); root.position.copy(g.position); root.quaternion.copy(g.quaternion); it.rotation.set(0, 0, 0); it.position.set(0, 0, 0); root.updateWorldMatrix(true, true);
  const gq = g.getWorldQuaternion(new THREE.Quaternion()), W = (x: number, y: number, z: number) => g.localToWorld(T.set(x, y, z)), D = (x: number, y: number, z: number) => P.set(x, y, z).normalize().applyQuaternion(gq);
  const flat = { l: B.foot_l.getWorldQuaternion(new THREE.Quaternion()), r: B.foot_r.getWorldQuaternion(new THREE.Quaternion()) }, rootInv = root.getWorldQuaternion(new THREE.Quaternion()).invert();
  // the foot keeps its resting shape, turned by yaw in the board's frame (0: toes to the nose) and tipped by pitch
  const foot = (k: 'l' | 'r', x: number, y: number, z: number, yaw: number, pitch: number, pole: THREE.Vector3) => { limb(B['thigh_' + k], B['calf_' + k], B['foot_' + k], W(x, y + .075, z), pole.clone(), S.set(1, 0, 0).applyQuaternion(it.getWorldQuaternion(q1))); q0.copy(rootInv).multiply(flat[k]); q1.setFromEuler(E.set(pitch, yaw, 0, 'YXZ')); const w = gq.clone().multiply(q1).multiply(q0); B['calf_' + k].getWorldQuaternion(q0); B['foot_' + k].quaternion.copy(q0.invert().multiply(w)); B['foot_' + k].updateWorldMatrix(false, true); };

  const up = s.air > 0 ? ss(Math.min(1, s.air / .12)) : 0, vy = s.vy ?? -5, tp = s.tk ? Math.sin((s.tp ?? 0) * Math.PI) : 0, hit = Math.sin(Math.min(1, s.land ?? 0) ** 1.5 * Math.PI) * .13, kick = s.pop ?? 0, carve = Math.abs(s.lean), quick = Math.min(1, s.speed / 9);
  const ph = s.pushing > 0 && !up ? s.pushing % 1 : 0, pu = ph > 0 ? ss(Math.min(1, Math.min(ph, 1 - ph) / .15)) : 0;
  // knees: a little bent always, more when fast, carving, braking, crouching for a pop, landing, and pulled up at the top of a jump
  const tuck = up * Math.max(.1 + .16 * (1 - Math.min(1, Math.abs(vy) / 4.5)), tp * .3), bend = .1 + quick * .04 + carve * .16 + (s.crouch ?? 0) * .2 + (s.brake ?? 0) * .06 + (s.tuck ?? 0) * .2 + hit + tuck, cr = bend * sc * (1 - pu * .45);
  const face = mix(F * Math.PI / 2, F * .3, pu); it.rotation.y = face;
  // the model's hips sit behind its origin, so the origin moves toward the toes to keep the hips over the board
  it.position.set(F * (.07 - .05 * bend) - s.lean * .09, f.deck - cr + up * .02, mix(-.01, NOSE - .03, pu)); root.updateWorldMatrix(false, true);
  // hips and shoulders side-on, the chest opens a little toward the nose, the head turns to look where the board goes
  const twist = -face; lean(pr, 'pelvis', bend * .3 + pu * .1); lean(pr, 'spine_01', .02 + bend * .15 + pu * .15 + (s.tuck ?? 0) * .14, twist * .08, -s.lean * .22); lean(pr, 'spine_02', .01 + bend * .1 + pu * .08, twist * .1); lean(pr, 'spine_03', .02, twist * .08); lean(pr, 'neck_01', -bend * .3 - pu * .12, twist * .3); lean(pr, 'Head', -.04 - bend * .25 - pu * .15, twist * .32);
  const lift = up * (tuck * .55 + tp * .16), toe = F * Math.PI / 2;
  // front foot: over the front bolts, angled a little toward the nose; it slides up the nose as the tail pops
  foot(fr, -F * .01, f.deck + lift + Math.sin(kick) * .2, NOSE + Math.sin(kick) * .06, mix(toe - F * .4, F * .12, pu), -kick * .45, D(mix(F, F * .25, pu), .15, mix(.35, 1, pu)));
  // back foot: on the tail, square across the board, or out pushing
  let x = 0, y = f.deck + lift - Math.sin(kick) * .1, z = TAIL, yaw = toe - F * .12, pt = 0;
  if (ph > 0) { const out = F * .2; if (ph < .22) { const k = ss(ph / .22); x = out * k; y = mix(f.deck, 0, k) + Math.sin(k * Math.PI) * .08; z = mix(TAIL, .2, k); yaw = mix(toe, F * .1, k); } else if (ph < .62) { const k = (ph - .22) / .4; x = out; y = 0; z = mix(.2, -.55, k); yaw = F * .1; pt = Math.max(0, k - .5) * 1.2; } else { const k = ss((ph - .62) / .38); x = out * (1 - k); y = mix(.02, f.deck, k) + Math.sin(k * Math.PI) * .14; z = mix(-.55, TAIL, k); yaw = mix(F * .1, toe - F * .12, k); pt = .6 * (1 - k); } }
  foot(bk, x, y, z, yaw, pt, D(mix(F, F * .2, pu), .15, mix(-.35, .5, pu)));
  // arms loose at the sides, out for balance when fast, carving or in the air, swinging against the pushing leg
  const open = Math.min(1, quick * .25 + carve * 1.5 + up * .8 + hit * 3), sw = Math.sin((ph - .1) * TAU) * pu, br = Math.sin(s.t * 1.7) * .01;
  for (const [k, n] of [[fr, 1], [bk, -1]] as const) {
    const sh = g.worldToLocal(B['upperarm_' + k].getWorldPosition(T)).clone(), reach = .5 * sc;
    const tx = sh.x + F * mix(.08, .16, open) * (n > 0 ? 1 : .6), ty = sh.y - reach * mix(.92, .55, open) + br, tz = sh.z + n * mix(.06, .3, open) + n * sw * .22;
    limb(B['upperarm_' + k], B['lowerarm_' + k], B['hand_' + k], W(tx, ty, tz), D(-F * .5, -.3, n * .6)); aim(B['hand_' + k], B['middle_01_' + k], D(F * .15, -1, n * .2)); grip(pr, k, .25);
  }
  keepPose(pr);
}
