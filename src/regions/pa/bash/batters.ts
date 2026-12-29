/** People with bats: the pose of a swing, for the player, other players and the crowd round the van. A swing is a wind-up over the right shoulder, the blow, and the bounce back;
 *  it is set on the bones every frame after the animation, with both hands on the bat. */
import * as THREE from 'three';
import { G, angDiff, clamp, damp } from '../../../core/ctx';
import { Person, type Look } from '../../../npc/chars';
import { grip, lean, limb } from '../../../npc/pose';
import { Kit, KM } from '../../../world/kit';
import { SLOTS, skin, toMap } from '../../../../server/bash.js';
import { wear } from '../outfit';
import { BLUE, LIME, NAVY, ORANGE, SNOW, STEEL } from './colors';

/** Seconds from letting go to the blow, and from there back to ready. */
export const STRIKE = .13, BACK = .34;
const Y = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), F = new THREE.Vector3(), L = new THREE.Vector3(), H = new THREE.Vector3(), D = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), T = new THREE.Vector3(), Q = new THREE.Quaternion();
/** A baseball bat, 84 cm, its knob at the origin and the barrel up. */
function bat(c: string, tape: string) { const k = new Kit(); k.lathe([[0, 0], [.024, .002], [.025, .014], [.013, .026], [.0125, .3], [.02, .45], [.031, .6], [.033, .78], [.027, .825], [.012, .84], [0, .842]], { c, g: .35, m: c === '#c9cfd4' ? .7 : 0 }, 16); k.cyl(.0145, .0145, .24, { p: [0, .15, 0], c: tape, g: .95 }, 12); k.cyl(.0318, .0312, .03, { p: [0, .62, 0], c: tape, g: .5 }, 16); return new THREE.Mesh(k.geo(), KM); }
const BATS: [string, string][] = [['#c59a5f', NAVY], ['#c9cfd4', LIME], [NAVY, LIME], ['#8a5a33', '#1b1b1b'], [LIME, NAVY]];
const BONES = ['spine_01', 'spine_03', 'upperarm_l', 'lowerarm_l', 'upperarm_r', 'lowerarm_r', 'hand_l', 'hand_r', ...['l', 'r'].flatMap(s => ['index', 'middle'].flatMap(f => ['01', '02', '03'].map(i => `${f}_${i}_${s}`)))];
/** How a swing looks at each of its three moments: the hands (to the left, up from the chest, ahead), the bat (the same three ways), and the turn of the body to the right. */
const READY = [-.13, -.02, .27, -.3, .88, -.22, .3], WOUND = [-.24, .2, .06, -.42, .5, -.78, .75], mixTo = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k), ease = (k: number) => k * k * (3 - 2 * k);

export class Swing {
  bat: THREE.Mesh; /** 0 to 1: how far the bat is drawn back. */ wind = 0; private t = 9; private from = READY; private kept = new Map<THREE.Object3D, [THREE.Quaternion, THREE.Quaternion]>(); private aim = new THREE.Vector3(); private then?: () => void; private fast = 1; private now = READY;
  constructor(scene: THREE.Object3D, i: number) { this.bat = bat(...BATS[i % BATS.length]); this.bat.castShadow = true; scene.add(this.bat); this.bat.visible = false; }
  get busy() { return this.t < STRIKE + BACK * .7; }
  /** Swings at a point on the map; then() runs when the bat gets there. */
  go(at: THREE.Vector3, then?: () => void, slow = 1) { this.aim.copy(at); this.from = this.now; this.t = 0; this.then = then; this.fast = 1 / slow; }
  /** After p's animation, every frame. yaw: the way the body looks. */
  pose(p: Person, yaw: number, dt: number) {
    const was = this.t; this.t += dt * this.fast; if (was < STRIKE && this.t >= STRIKE && this.then) { const f = this.then; this.then = undefined; f(); }
    for (const n of BONES) { const b = p.bones[n], m = b && this.kept.get(b); if (m && b.quaternion.equals(m[1])) b.quaternion.copy(m[0]); } p.root.updateMatrixWorld(true); const chest = p.bones.spine_03 ?? p.bones.spine_02; if (!chest) return; const old = BONES.map(n => p.bones[n]?.quaternion.clone()); chest.getWorldPosition(A);
    F.set(Math.sin(yaw), 0, Math.cos(yaw)); L.set(Math.cos(yaw), 0, -Math.sin(yaw)); T.copy(this.aim).sub(A); const up = clamp(T.y, -.95, .75), HITS = [clamp(T.dot(L) * .35, -.2, .25), clamp(up * .55, -.42, .3), .43 + Math.abs(up) * -.1, 0, 0, 0, -.35];
    let k: number[]; if (this.t < STRIKE) { const q = (this.t / STRIKE) ** 1.6; k = mixTo(this.from, HITS, q); const rest = [this.from[3], this.from[4], this.from[5]], to = B.set(T.dot(L) - HITS[0], T.y - HITS[1], Math.max(.3, T.dot(F) - HITS[2])).normalize(); [to.x, to.y, to.z].forEach((v, i) => k[3 + i] = rest[i] + (v - rest[i]) * q); /* over the top, not through the head */ k[4] += Math.sin(q * Math.PI) * .5; }
    else { const ready = mixTo(READY, WOUND, ease(this.wind)); if (this.t < STRIKE + BACK) { const q = ease((this.t - STRIKE) / BACK), to = B.set(T.dot(L) - HITS[0], T.y - HITS[1], Math.max(.3, T.dot(F) - HITS[2])).normalize(); HITS[3] = to.x; HITS[4] = to.y; HITS[5] = to.z; k = mixTo(HITS, ready, q); } else k = ready; } this.now = k;
    const roll = k[6]; lean(p, 'spine_01', this.t < STRIKE + .1 ? .12 : .03, -roll * .45); lean(p, 'spine_03', 0, -roll * .5); chest.getWorldPosition(A); H.copy(A).addScaledVector(L, k[0]).addScaledVector(F, k[2]); H.y += k[1]; D.set(0, k[4], 0).addScaledVector(L, k[3]).addScaledVector(F, k[5]).normalize();
    this.bat.position.copy(H).addScaledVector(D, -.06); this.bat.quaternion.copy(Q.setFromUnitVectors(Y, D)); this.bat.visible = p.root.visible;
    const b = p.bones, arm = (s: 'l' | 'r', at: number) => { const top = b['upperarm_' + s], mid = b['lowerarm_' + s], end = b['hand_' + s]; if (!top || !mid || !end) return; const e = s === 'l' ? 1 : -1; P.copy(H).addScaledVector(D, at).addScaledVector(L, e * .035).addScaledVector(F, -.045); limb(top, mid, end, P, B.set(0, -1, 0).addScaledVector(L, e * .7).addScaledVector(F, -.15)); grip(p, s, 1); }; arm('l', -.0); arm('r', .11);
    BONES.forEach((n, i) => { const q = p.bones[n]; if (q && old[i]) this.kept.set(q, [old[i]!, q.quaternion.clone()]); });
  }
  /** With the eyes of whoever holds it: only the bat, low on the right, and through the middle when it lands. After pose(). */
  first(cam: THREE.Camera) {
    const q = this.t < STRIKE ? (this.t / STRIKE) ** 1.6 : this.t < STRIKE + BACK ? 1 - ease((this.t - STRIKE) / BACK) : 0, w = ease(this.wind), at = (a: number, b: number, c: number) => (a + (b - a) * w) * (1 - q) + c * q; H.set(at(.27, .36, .1), at(-.36, -.24, -.3), -at(.52, .44, .5)); D.set(at(.18, .62, -.12), at(.9, .72, .34), -at(.3, -.12, .95)).normalize();
    this.bat.position.copy(H).applyMatrix4(cam.matrixWorld); this.bat.quaternion.setFromUnitVectors(Y, D).premultiply(cam.getWorldQuaternion(Q)); this.bat.visible = true;
  }
  free() { this.bat.removeFromParent(); this.bat.geometry.dispose(); }
}

type Fan = [shape: string, outfit: string, hair: number, skin: number, tint: string, pant: string, extra: string[], hat: string];
/** Everybody in the lot: blue and green, but for one brave Pony at the back. */
const FANS: Fan[] = [
  ['m0', 'Harbor Hoodie', 0, 1, NAVY, '#2c3f5c', ['beanie', 'beard'], LIME], ['f0', 'Puffer Vest', 2, 0, LIME, '#24282e', ['cap'], NAVY], ['m1', 'Flannel Shirt', 1, 4, '#3f8f3a', '#2c3f5c', ['cap'], NAVY], ['f1', 'Harbor Hoodie', 4, 2, NAVY, '#3a4048', ['beanie'], LIME], ['m2', 'Work Jacket', 2, 0, NAVY, '#4a4436', ['glasses', 'beanie'], NAVY],
  ['f2', 'Rain Shell', 5, 3, LIME, '#24282e', [], ''], ['m1', 'Tee & Jeans', 3, 5, LIME, '#2c3f5c', ['cap'], NAVY], ['f0', 'Nordic Cardigan', 1, 4, NAVY, '#2c3f5c', ['glasses'], ''], ['m0', 'Puffer Vest', 3, 2, NAVY, '#4a4436', ['beanie'], NAVY], ['f1', 'Tee & Jeans', 6, 5, '#5dbb33', '#24282e', ['cap'], LIME],
  ['m2', 'Rain Shell', 0, 3, NAVY, '#3a4048', ['cap', 'beard'], LIME], ['f2', 'Harbor Hoodie', 0, 1, STEEL, NAVY, ['beanie'], LIME], ['m0', 'Cable Sweater', 2, 4, '#4fae30', '#2c3f5c', [], ''], ['f0', 'Work Jacket', 3, 2, NAVY, '#4a4436', ['beanie'], LIME], ['m1', 'Harbor Hoodie', 0, 0, LIME, '#24282e', ['beanie'], NAVY], ['f1', 'Rain Shell', 2, 3, NAVY, '#3a4048', ['cap'], LIME], ['m2', 'Harbor Hoodie', 1, 1, ORANGE, BLUE, ['beanie'], ORANGE],
];
export const fan = (i: number): Look => { const [shape, outfit, hair, skin, tint, pant, x, hat] = FANS[i % FANS.length]; return wear({ shape, hair, skin, tint, pant, hairTint: ['#241c18', '#553a2a', '#b9b4ab', '#8a4b2a'][i % 4], x, hat: hat || SNOW, h: .96 + (i * 7 % 10) * .008 } as Omit<Look, 'outfit'>, outfit); };
/** The brave one's place in the list. */
export const PONY = FANS.length - 1;

/** One of the crowd round the van. They wait two steps back and come up to swing. */
export class Batter {
  p?: Person; swing: Swing; private x: number; private z: number; private yaw = 0; private near = 0; private hold = 0; private gone = false; private queue: { at: THREE.Vector3; then: () => void } | null = null; private away = 1.15 + Math.random() * .5; private tick: number; private v = 0; private ox = 0; private oz = 0;
  constructor(readonly i: number) { this.swing = new Swing(G.scene, i); this.tick = i % 3; const [x, z] = this.spot(0); this.x = x; this.z = z; void Person.make(fan(i)).then(p => { if (this.gone) { p.dispose(); return; } this.p = p; G.scene.add(p.root); p.setLod(1); p.play('Idle_Loop', 0); p.update(Math.random() * 3); }); }
  /** near: 1 at the van, 0 where they wait. */
  private spot(near: number) { const [x, z] = SLOTS[this.i], l = Math.hypot(x, z), end = Math.abs(z) > 2.5, o = (1 - near) * this.away; return toMap(x + (end ? x / l * o * .4 : Math.sign(x) * o), z + (end ? Math.sign(z) * o : 0)); }
  /** Hits a, t; then() when the bat lands. */
  hit(a: number, t: number, then: () => void) { const p = skin(a, t), [x, z] = toMap(p[0], p[2]); this.queue?.then(); this.queue = { at: new THREE.Vector3(x, G.world.T.at(x, z) + p[1], z), then }; this.hold = 1.6; }
  update(dt: number, close: boolean, cheer: boolean) {
    const p = this.p; this.hold -= dt; const want = close || this.hold > 0 ? 1 : 0; this.near += clamp(want - this.near, -dt * 1.1, dt * 2.4); let [x, z] = this.spot(ease(this.near)); { /* makes room for the player */ const u = x - G.player.p.x, w = z - G.player.p.z, l = Math.hypot(u, w) || .01, k = Math.max(0, 1.05 - l) / l; this.ox += (u * k - this.ox) * damp(6, dt); this.oz += (w * k - this.oz) * damp(6, dt); x += this.ox; z += this.oz; } this.v += (Math.hypot(x - this.x, z - this.z) / Math.max(dt, .001) - this.v) * damp(9, dt); this.x = x; this.z = z; const y = G.world.T.at(x, z), d = Math.hypot(x - G.cam.position.x, z - G.cam.position.z), [sx, sz] = SLOTS[this.i], [vx, vz] = toMap(Math.abs(sz) > 2.5 ? sx * .4 : 0, Math.abs(sz) > 2.5 ? 0 : sz);
    const q = this.queue, tx = q ? q.at.x : vx, tz = q ? q.at.z : vz; this.yaw += angDiff(this.yaw, Math.atan2(tx - x, tz - z)) * damp(10, dt); if (q) this.swing.wind += (1 - this.swing.wind) * damp(9, dt); else if (!this.swing.busy) this.swing.wind *= 1 - damp(4, dt);
    if (q && this.near > .92 && this.swing.wind > .8 && !this.swing.busy) { this.queue = null; this.swing.go(q.at, q.then, 1.15); } if (!p) { if (q && this.near > .92) { this.queue = null; q.then(); } return; }
    p.root.position.set(x, y, z); p.root.rotation.y = this.yaw; p.setLod(d < 9 ? 0 : d < 40 ? 1 : 2); p.play(this.v > .5 ? 'Walk_Loop' : cheer ? 'Emote_Hype' : 'Idle_Loop', .2, 1); const sk = d < 22 ? 1 : 3; if (++this.tick % sk === 0) p.update(dt * sk); if (cheer) { this.swing.bat.visible = false; return; } this.swing.pose(p, this.yaw, dt);
  }
  free() { this.gone = true; this.queue?.then(); this.p?.dispose(); this.swing.free(); }
}
