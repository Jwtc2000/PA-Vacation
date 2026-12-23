/** Crouching on foot: the player gets shorter, slower and quieter, and fits under things.
 * A tap goes down and the next tap gets up. Holding the button longer than a moment gets up on letting go. Running, jumping and gestures get up too.
 * The two animations are built from poses (the hips and legs of 'crouch' in hero/poses.ts). Other players see them because the animation's name is in every movement update. */
import * as THREE from 'three';
import type { Player } from './player';
import { G, clamp, damp } from '../core/ctx';
import { CG, grp } from '../world/world';
import { fly } from '../creative/fly';
import { addClip, type Person } from '../npc/chars';
import { SPECS, solve, type Spec, type V3 } from '../hero/poses';

/** Capsule half heights and radius: 1.68 m standing, 1.2 m crouched. */
export const STAND = .56, LOW = .32, R = .28;
/** Fastest crouched walk, in m/s, and how far the camera comes down, in metres. */
export const SPEED = 1.9, DIP = .5;
const HOLD = .35, SOLID = CG.TERRAIN | CG.BUILD | CG.PROP | CG.CAR, IDLE = 'Crouch_Idle_Loop', WALK = 'Crouch_Walk_Loop';
/** True for the name of a crouching animation. */
export const crouched = (clip: string) => clip.startsWith('Crouch');

export class Crouch {
  /** Down now. Stays true under something low, even after asking to get up. */ on = false; /** 0 standing to 1 crouched, eased, for the camera. */ k = 0; /** What the player asked for. */ want = false; private t = -1; private low = false;
  /** One press or release of the button. */
  button(pressed: boolean, held: boolean, dt: number) {
    if (pressed) { this.want = !this.want; this.t = this.want ? 0 : -1; }
    if (this.t >= 0) { if (held) this.t += dt; else { if (this.t > HOLD) this.want = false; this.t = -1; } }
  }
  /** Reads the button and decides. Call once a frame, in every mode. */
  step(P: Player, dt: number, free: boolean, up: boolean) {
    const I = G.input; if (P.mode !== 'foot' || P.noclip) { this.want = this.on = false; this.t = -1; }
    else {
      if (free && I.enabled) this.button(P.v.y < 1 && I.consume('crouch') /* not on the way up from a jump; a step or bump that lifts the feet for a frame does not lose the press */, I.held('crouch'), dt); if (up || P.fall > 4 /* really falling: one frame off the ground already counts as 2.5 */ || P.flip.on || P.wr.on || fly.on || G.carry?.busy) { this.want = false; this.t = -1; }
      if (this.want) this.on = true; else if (this.on && this.room(P)) this.on = false;
    }
    this.k += ((this.on ? 1 : 0) - this.k) * damp(12, dt); if (this.k < .002) this.k = 0;
  }
  /** Whether there is room above to stand up. */
  room(P: Player) { const r = R - .04, y = LOW * 2 + R; return !G.phys.castShape({ x: P.p.x, y: P.p.y + y, z: P.p.z }, { x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 1, z: 0 }, new G.R.Ball(r), 0, (STAND + R) * 2 + .02 - r - y, true, undefined, grp(CG.CHAR, SOLID), P.col); }
  /** Makes the capsule the right height, with its foot where it was. Call after moving: the collider follows at the next physics step. */
  fit(col: Player['col']) { if (this.on === this.low) return; this.low = this.on; const h = this.on ? LOW : STAND; col.setHalfHeight(h); col.setTranslationWrtParent({ x: 0, y: h - STAND, z: 0 }); }
  play(p: Person, speed: number) { if (speed < .25) p.play(IDLE, .22); else p.play(WALK, .2, clamp(speed / PACE, .4, 2)); }
}

// ---------------- the animations
const REACH = .26, TIME = .72, /** Speed at which the feet of the walk do not slide. */ PACE = 4 * REACH / TIME;
const C = SPECS.crouch, hand = (s: 1 | -1, z: number): Spec['lh'] => ({ p: [s * .27, .6 + Math.abs(z) * .15, .3 + z], e: [s, -.1, -.9], d: [-s * .15, -.45, 1], n: [-s * .9, -.35, 0], c: .45 });
const body = (y: number, turn = 0): Spec => ({ ...C, pel: [0, C.pel[1] + y, -.1], pr: [.5, turn, 0], s1: [.16, -turn, 0], s2: [.08, -turn * .5, 0], lh: hand(1, 0), rh: hand(-1, 0) });
const idle = (b: number): Spec => ({ ...body(-.008 * b), s3: [.02 * b, 0, 0], lf: { p: [.15, .075, .16], k: [.3, .3, 1], f: [.2, 0, 1] }, rf: { p: [-.15, .115, -.14], k: [-.3, .1, 1], f: [-.1, -.45, .9], u: [0, .9, .45], b: .5 } });
/** Where one foot is at u, 0 to 1 through its step: half on the ground going back, half in the air coming forward. */
export function foot(u: number) { const g = u < .5, q = g ? u * 2 : u * 2 - 1; return { z: g ? REACH * (1 - 2 * q) : -REACH * Math.cos(Math.PI * q), y: g ? 0 : .1 * Math.sin(Math.PI * q), heel: g ? Math.max(0, q - .6) * 1.1 : .44 * (1 - q) }; }
function walk(u: number): Spec {
  const leg = (s: 1 | -1, v: number): Spec['lf'] => { const f = foot(v % 1), a = f.heel; return { p: [s * .12, .075 + f.y + a * .1, f.z], k: [s * .2, .2, 1], f: [s * .08, -Math.sin(a), Math.cos(a)] as V3, u: [0, Math.cos(a), Math.sin(a)] as V3, b: a }; }, w = Math.cos(u * Math.PI * 2);
  return { ...body(-.012 * Math.cos(u * Math.PI * 4), -.1 * w), lf: leg(1, u), rf: leg(-1, u + .5), lh: hand(1, -.09 * w), rh: hand(-1, .09 * w) };
}
/** Builds both clips on one person's skeleton. Every body shares it. */
export function makeCrouch(p: Person) {
  const add = (name: string, time: number, at: (u: number) => Spec, n: number) => {
    const S = Array.from({ length: n + 1 }, (_, i) => solve(p.bones, at(i % n / n))), t = S.map((_, i) => i / n * time);
    addClip(new THREE.AnimationClip(name, time, [...Object.keys(S[0].q).map(b => new THREE.QuaternionKeyframeTrack(b + '.quaternion', t, S.flatMap(s => s.q[b].toArray()))), new THREE.VectorKeyframeTrack('pelvis.position', t, S.flatMap(s => s.pel.toArray()))]));
  };
  add(IDLE, 2.8, u => idle(.5 - .5 * Math.cos(u * Math.PI * 2)), 12); add(WALK, TIME, walk, 16);
}
