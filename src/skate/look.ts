/** How a skater looks: the rider's state (contracts/state.ts) drawn as a tilted, flipping board and a posed person. Only for show, nothing here is felt or scored. */
import * as THREE from 'three';
import type { Person } from '../npc/chars';
import type { Baked } from '../core/assets';
import { lean, limb } from '../npc/pose';
import { fit, keepPose, unpose, type RideState } from '../vehicles/ride';
import { skatePose } from '../vehicles/skate';
import { trick as trickOf } from '../../server/skate/tricks.js';
import { HZ, type SkaterState } from './contracts';

const V3 = THREE.Vector3, TAU = Math.PI * 2, X = new V3(1, 0, 0), clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), ss = (t: number) => t * t * (3 - 2 * t);
/** Turns the board makes in a flip: along its length (heelflips are negative), flat, and nose over tail. */
export interface Turns { roll: number; flat: number; over: number }
export function turnsOf(id: string | null): Turns | null {
  if (!id || trickOf(id)?.family !== 'flip') return null; const n = /^triple/.test(id) ? 3 : /^(double|laser)/.test(id) ? 2 : 1, heel = /heel|laser/.test(id) ? -1 : 1;
  if (id === 'riptide-flip') return { roll: 3, flat: 1, over: 0 }; if (id === 'storm-front') return { roll: -2, flat: 1.5, over: 1 };
  if (/impossible/.test(id)) return { roll: 0, flat: 0, over: n }; if (/shuvit/.test(id)) return { roll: 0, flat: id.startsWith('540') ? 1.5 : id.startsWith('360') ? 1 : .5, over: 0 };
  if (/^(360|laser)/.test(id)) return { roll: heel, flat: /hard|inward/.test(id) ? -1 : 1, over: 0 }; if (/varial/.test(id)) return { roll: heel, flat: .5, over: 0 }; if (/hardflip|inward/.test(id)) return { roll: heel, flat: -.5, over: 0 }; return { roll: heel * n, flat: 0, over: 0 };
}
/** What the server and the old drawing on other players' screens know: 1 kickflip, 2 heelflip, 3 shove-it, 4 360 flip (TRICKS in src/vehicles/skate.ts). */
export function wireTrick(id: string | null) { const t = turnsOf(id); return !t ? 0 : t.over ? 3 : !t.roll ? 3 : t.roll < 0 ? 2 : t.flat ? 4 : 1; }

/** Tips the nose up (positive) for a trick held on the ground, a rail or a lip, and moves the board along itself so that the right part touches. */
const TIP: Record<string, [tip: number, shift?: number]> = {
  manual: [.32], 'one-foot': [.32], 'nose-manual': [-.32], spacewalk: [.3], 'crab-walk': [.4], casper: [.25], 'anti-casper': [-.25], pogo: [-1.35], truckstand: [1.35],
  'five-o': [.28], nosegrind: [-.28], smith: [-.2], feeble: [.2], crooked: [-.24], overcrook: [-.24], noseslide: [.1, -.3], tailslide: [-.1, .3], bluntslide: [.75, .28], nosebluntslide: [-.75, -.28], 'king-tide': [.3],
  'nose-stall': [-.3], 'tail-stall': [.3], 'blunt-stall': [.8], 'nose-blunt-stall': [-.8], disaster: [.05],
};
export const tipOf = (id: string) => TIP[id] ?? [0];
/** Tricks done with the board the wrong way up. */
const OVER = new Set(['darkslide', 'casper', 'anti-casper']);

const q0 = new THREE.Quaternion(), p0 = new V3(), p1 = new V3();
/** Places the board's group: pos and rot from the rider, then the tip, lean and somersault of the state. */
export function placeBoard(g: THREE.Object3D, pos: THREE.Vector3, rot: THREE.Quaternion, s: SkaterState, carve: number, wobble: number) {
  g.position.copy(pos); g.quaternion.copy(rot);
  if (s.k === 'GroundedRiding' && carve) g.quaternion.multiply(q0.setFromAxisAngle(p0.set(0, 0, 1), -carve));
  const held = s.k === 'Manualing' || s.k === 'RailGrinding' || s.k === 'LipStall' ? s.trick : ''; if (held) {
    const [tip, shift = 0] = tipOf(held), up = tip + (s.k === 'Manualing' ? wobble * .12 : 0); if (shift) g.position.add(p0.set(0, 0, shift).applyQuaternion(g.quaternion));
    // turned about the wheels that stay down
    if (up) { const z = up > 0 ? -.2 : .2; p0.set(0, 0, z).applyQuaternion(g.quaternion); g.quaternion.multiply(q0.setFromAxisAngle(X, -up)); g.position.add(p0).sub(p1.set(0, 0, z).applyQuaternion(g.quaternion)); }
    if (s.k !== 'Manualing') g.quaternion.multiply(q0.setFromAxisAngle(p0.set(0, 0, 1), wobble * .25));
    if (held === 'handplant') { g.position.y += 1.7; g.quaternion.multiply(q0.setFromAxisAngle(p0.set(0, 0, 1), Math.PI)); }
  }
  // head over heels, about the middle of the body and not the board
  if (s.k === 'Airborne' && s.roll) { p0.set(0, .8, 0).applyQuaternion(g.quaternion); g.quaternion.multiply(q0.setFromAxisAngle(X, s.roll * TAU)); g.position.add(p0).sub(p1.set(0, .8, 0).applyQuaternion(g.quaternion)); }
}
/** The board's own turn under the feet. F is -1 for a rider with the left foot in front, 1 for the right. */
export function flipBoard(m: THREE.Object3D, s: SkaterState, F: number, pop: number) {
  const air = s.k === 'Airborne' || s.k === 'VertLaunch', t = air ? turnsOf(s.trick) : null, p = air ? s.part : 0, d = .09, over = (s.k === 'RailGrinding' || s.k === 'Manualing') && OVER.has(s.trick) ? Math.PI : 0;
  const roll = over + (t ? F * -t.roll * p * TAU : 0); m.rotation.set(-pop - (t ? t.over * p * TAU : 0), t ? t.flat * p * TAU : 0, roll, 'YXZ'); m.position.set(Math.sin(roll) * d, d - Math.cos(roll) * d + (t ? Math.sin(p * Math.PI) * .16 : 0), 0);
}

/** Which hand goes where on the board for a grab: front or back hand, across (toward the toes) and along (toward the nose). */
const GRAB: Record<string, [hand: 'f' | 'b', x: number, z: number]> = { indy: ['b', 1, 0], melon: ['f', -1, 0], mute: ['f', 1, .05], stalefish: ['b', -1, -.05], method: ['f', -1, .05], nosegrab: ['f', 0, .4], tailgrab: ['b', 0, -.4], crail: ['b', .5, .36], rocket: ['f', .5, .38], japan: ['f', 1, .1], crossbone: ['b', -1, .05], airwalk: ['f', .2, .4], 'crab-grab': ['b', 1, 0] };
/** Poses the person on the board. st is what the old pose needs, filled by play.ts. */
export function pose(pr: Person, b: Baked, g: THREE.Object3D, s: SkaterState, st: RideState) {
  skatePose(pr, b, g, st); const id = s.k === 'Airborne' || s.k === 'VertLaunch' ? s.trick : s.k === 'LipStall' && s.trick === 'handplant' ? 'handplant' : null, F = st.goofy ? 1 : -1, B = pr.bones, k = (f: 'f' | 'b') => (f === 'f') === !!st.goofy ? 'r' : 'l';
  if (id === 'handplant') { const h = k('b'), t = B['upperarm_' + h].getWorldPosition(new V3()); limb(B['upperarm_' + h], B['lowerarm_' + h], B['hand_' + h], t.clone().setY(t.y - .8), new V3(0, 0, 1)); keepPose(pr); return; }
  const to = id && GRAB[id]; if (!to) return; const h = k(to[0]), deck = fit('board', b).deck;
  limb(B['upperarm_' + h], B['lowerarm_' + h], B['hand_' + h], g.localToWorld(new V3(F * to[1] * .12, deck + .03, to[2])), new V3(-F * .4, .3, to[0] === 'f' ? .6 : -.6).applyQuaternion(g.quaternion)); keepPose(pr);
}

/** 0 standing, 1 lying: how far through a fall. */
export const fallen = (s: SkaterState) => s.k !== 'Bailed' ? 0 : ss(clamp(Math.min((s.tick - s.since) / HZ / .22, (s.upAt - s.tick) / HZ / .4), 0, 1));
/** A set fall: forward onto the hands, a slide on the side, and up again. at is under the body. */
export function fallPose(pr: Person, at: THREE.Vector3, yaw: number, k: number, slide: number) {
  unpose(pr); const it = pr.inner, r = pr.root; it.rotation.set(0, 0, 0); it.position.set(0, 0, 0); r.position.copy(at); r.position.y += .16 * k; r.position.x -= Math.sin(yaw) * .75 * k; r.position.z -= Math.cos(yaw) * .75 * k; r.rotation.set(1.42 * k, yaw, .3 * k * Math.min(1, slide / 4), 'YXZ'); r.updateWorldMatrix(true, true);
  lean(pr, 'spine_01', -.12 * k); lean(pr, 'Head', -.5 * k); const B = pr.bones, f = new V3(0, 0, 1).applyQuaternion(r.quaternion), down = new V3(0, 1, 0).applyQuaternion(r.quaternion);
  for (const [h, n] of [['l', 1], ['r', -1]] as const) { const sh = B['upperarm_' + h].getWorldPosition(new V3()), side = new V3(n, 0, 0).applyQuaternion(r.quaternion); limb(B['upperarm_' + h], B['lowerarm_' + h], B['hand_' + h], sh.clone().addScaledVector(side, .12 + .1 * k).addScaledVector(down, -.45 + .75 * k).addScaledVector(f, .1 * (1 - k)), side); }
  keepPose(pr);
}
