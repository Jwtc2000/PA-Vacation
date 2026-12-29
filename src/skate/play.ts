/** Skating in the game: joins the controls, the rider, the town and the scores (docs/pa/SKATE-PLAN.md), and draws the result. Vehicles owns one of these and calls it in place of the old board. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { Baked } from '../core/assets';
import { G, angDiff, clamp, damp, emit, lerp } from '../core/ctx';
import { REGION } from '../core/region';
import { past } from '../regions/pa/past';
import { frame as deck } from '../net/frame';
import { WRAP, type RideState } from '../vehicles/ride';
import type { Ride } from '../vehicles/vehicles';
import { CG, grp } from '../world/world';
import { focus, makeRules, newFocus } from '../../server/skate/score.js';
import { meterOf, trick as trickOf } from '../../server/skate/tricks.js';
import { bit, idle, newAccess, newStats, type AccessibilityConfig, type ComboSnapshot, type Hit, type Rider, type SkaterState, type TrickEvent, type Vec3 } from './contracts';
import { Clock, between, makeRider } from './core';
import { SkateHud } from './hud';
import { SkateInput, buttonName } from './input';
import { fallPose, fallen, flipBoard, placeBoard, pose, wireTrick } from './look';
import { RapierSpace, SkateMap, type Built } from './space';
import { clear, draw } from './space/draw';

type Place = { id: string; x: number; z: number; r: number; make: () => Built };
/** Metres past a hand-made spot's edge: it is built within NEAR and taken away past FAR. */
const NEAR = 170, FAR = 260, /** Seconds over which a catch onto a rail, lip or wall is drawn, since the rider itself moves there in one step. */ CATCH = .1;

/** The town as the rider feels it. Where a map square has not arrived yet, the survey ground holds the rider up. */
class Town extends RapierSpace {
  ray(from: Vec3, dir: Vec3, reach: number): Hit | null {
    const h = super.ray(from, dir, reach); if (h || dir[1] > -.99 * Math.hypot(dir[0], dir[1], dir[2])) return h; const T = G.world.T, [x, y, z] = from, g = T.at(x, z); if (y < g || y - g > reach || G.world.ready(x, z)) return null;
    const nx = T.at(x - .5, z) - T.at(x + .5, z), nz = T.at(x, z - .5) - T.at(x, z + .5), l = Math.hypot(nx, 1, nz); return { point: [x, g, z], normal: [nx / l, 1 / l, nz / l], dist: y - g, ramp: null, what: 'ground' };
  }
}

/** Why the board has to stay under the arm just now, or null. Skating is allowed everywhere else. */
export function noBoard(g: { carrying: boolean; aboard: boolean; royale: boolean; creative: boolean; /** Out of today's town, in 1914. */ past?: boolean }) {
  return g.aboard ? 'The crew ask you to carry your board while the ferry is moving.' : g.royale ? 'No boards in this round.' : g.carrying ? 'Your hands are full. Put that down first.' : g.creative ? 'Land first, then get on your board.' : g.past ? 'Skateboards are half a century away.' : null;
}

export class Play {
  /** The player's own settings, once the settings page has them; the usual ones till then. Read again each time they get on. */ access: AccessibilityConfig = newAccess(); readonly stats = newStats(); /** Points of the named gaps that are standing now. */ private gaps: Record<string, number> = {}; rules = makeRules({ gaps: this.gaps });
  private space?: Town; private map?: SkateMap; private spots: Place[] = []; private built = new Map<string, () => void>(); private asked = false;
  rider?: Rider; private src?: SkateInput; private clock = new Clock(); private a!: SkaterState; private b!: SkaterState; private foc = newFocus(); private hud?: SkateHud; private told = false;
  /** Banked since getting on. */ total = 0; /** Someone who follows what the rider does: the lesson at the skate park. */ watch?: (e: TrickEvent, c: ComboSnapshot) => void; /** Set while the lesson explains the controls, so they are not told twice. */ quiet = false;
  /** What the rider is doing, or null off the board. */ get now(): SkaterState | null { return this.rider ? this.b : null; }
  /** Where the player was put last frame: anyone else moving them restarts the ride there. */ private at = new THREE.Vector3(); private seen = 0; private locked = false;
  private pos = new THREE.Vector3(); private rot = new THREE.Quaternion(); private off = new THREE.Vector3(); private turn = new THREE.Quaternion(); private ease = 0; private kind = '';
  private push = 0; private popT = -1; private land = 0; private lean = 0; private brake = 0; private airT = 0; private roll = 0; private pitch = 0; private yaw = 0;
  get goofy() { return G.set.stance === 'goofy'; }

  private ready() {
    if (this.space) return this.space; const P = G.player; this.space = new Town(G.R, G.phys, { skip: (c: RAPIER.Collider) => c === P.col || !!c.parent()?.isDynamic(), groups: grp(CG.CHAR, CG.TERRAIN | CG.BUILD | CG.PROP | CG.CAR) }); this.map = new SkateMap(this.space, REGION.data + 'skate/'); void this.map.init(); return this.space;
  }
  /** Every frame, riding or not: the hand-made spots stand there for anyone walking by. */
  stream() {
    if (!this.asked) { this.asked = true; if (REGION.id === 'pa') void import('../regions/pa/skate').then(m => { this.spots = m.SPOTS; }); else if (REGION.id === 'edmonds') void import('../regions/edmonds/skate').then(m => { this.spots = m.SPOTS; }); }
    const p = G.player.p; if (this.under) { const s = this.under; this.under = null; if (Math.hypot(s.x - p.x, s.z - p.z) < s.r) { const h = this.space!.ray([p.x, p.y + 6, p.z], [0, -1, 0], 6); if (h && h.point[1] > p.y + .15) G.player.teleport(p.x, h.point[1], p.z); } }
    for (const s of this.spots) { const d = Math.hypot(s.x - p.x, s.z - p.z) - s.r, on = this.built.get(s.id); if (!on && d < NEAR) this.raise(s); else if (on && d > FAR) { on(); this.built.delete(s.id); } }
  }
  /** A spot that rose around someone who had just arrived there lifts them onto it, once the physics knows it. */ private under: Place | null = null;
  private raise(s: Place) {
    this.under = s;
    const S = this.ready(), b = s.make(), off = S.solids(b.solids, grp(CG.BUILD, 0xffff)), g = b.solids.length || b.bars.length ? draw(b) : null, name = 'spot/' + s.id; if (g) G.scene.add(g); S.put(name, b.set); for (const q of b.set.gaps) this.gaps[q.id] = q.points;
    this.built.set(s.id, () => { off(); if (g) clear(g); S.drop(name); for (const q of b.set.gaps) delete this.gaps[q.id]; });
  }
  /** Says why not, and returns true, when something going on keeps the board away. */
  refused() { const why = noBoard({ carrying: !!G.carry?.kind, aboard: deck.here().some(v => v !== 0), royale: !!G.royale?.on, creative: G.player.noclip, past: past.on }); if (why) G.ui.toast(why); return !!why; }

  start(r: Ride) {
    this.access = { ...newAccess(), ...(G.set as { skate?: Partial<AccessibilityConfig> }).skate }; this.rules = makeRules({ ...this.access, gaps: this.gaps });
    this.rider = makeRider(this.ready(), this.rules, { stats: this.stats, access: this.access, goofy: this.goofy }); this.src ??= new SkateInput(G.input); this.src.theirs = a => a === 'use' && this.b?.k === 'GroundedRiding' && G.game.prompts.some(p => p.key !== 'ride'); this.clock = new Clock(); this.foc = newFocus(); this.total = 0; this.place(r); r.camH = 1.35; r.camD = 4.6;
    this.hud ??= new SkateHud(G.ui.root); if (!this.told && !this.quiet) { this.told = true; const n = (b: Parameters<typeof buttonName>[0]) => buttonName(b, G.input); G.ui.toast(`Hold and let go of ${n('pop')} to ollie. In the air: ${n('flip')} flips, ${n('grab')} grabs, ${n('grind')} grinds a rail, curb or wall. Down then up quickly for a manual.`, 'note', 'Skating'); }
  }
  private place(r: Ride) {
    const P = G.player, R = this.rider!; R.place([P.p.x, P.p.y, P.p.z], P.yaw); this.src!.reset(); this.a = this.b = R.state; this.pos.set(...R.state.pos); this.rot.set(...R.state.rot); this.at.copy(P.p); r.pos.copy(this.pos); r.yaw = P.yaw; r.slip = 0; this.ease = 0; this.kind = R.state.k; this.push = this.land = this.lean = this.brake = this.airT = 0; this.popT = -1; this.yaw = P.yaw;
  }
  /** Off the board, for whatever reason. */
  stop() { this.hud?.remove(); this.hud = undefined; this.rider = undefined; G.snd.roll('board', 0, false); }

  /** One frame. True when the rider wants to walk. */
  step(r: Ride, dt: number, baked: Baked, mesh: THREE.InstancedMesh | undefined, hold: boolean): boolean {
    const P = G.player, S = this.src!, R = this.rider; if (!R) return true;
    if (P.p.distanceTo(this.at) > .05) this.place(r); if (G.t - this.seen > .5) S.reset(); this.seen = G.t; void this.map?.update(P.p.x, P.p.z);
    // While a window is open or a race is being counted down the board rolls on without anyone steering it
    const locked = P.frozen || hold; if (locked !== this.locked) { this.locked = locked; S.reset(); } if (hold && this.b.k === 'GroundedRiding' && Math.hypot(...this.b.vel) > .3) this.place(r);
    S.air = this.b.k === 'Airborne' || this.b.k === 'VertLaunch'; if (!locked) S.frame();
    const alone = !G.net?.on, n = this.clock.steps(dt, alone ? this.access.pace * this.foc.scale : 1); let x = 0, y = 0;
    for (let i = 0; i < n; i++) {
      const t = this.clock.tick++, f = locked ? idle(t) : S.step(t); x = f.x; y = f.y; this.a = this.b; const ev = R.step(f); this.b = R.state; for (const e of ev) this.heard(e);
      if (alone) this.foc = focus(this.foc, (f.down & bit('focus')) !== 0, R.combo.special); if (this.b.k === 'OffBoardLocomotion') return true;
    }
    if (this.lost()) { this.show(r, dt, baked, mesh, x, y); return true; } this.show(r, dt, baked, mesh, x, y);
    { const c = R.combo; this.hud?.update(dt, c, this.rules.worth(c, this.b.tick), this.rules, R.balance, 'trick' in this.b && this.b.trick ? meterOf(this.b.trick) : null, this.foc, this.access.hud, P.frozen || G.ui.photoMode); }
    { const s = Math.hypot(this.b.vel[0], this.b.vel[2]), f = new THREE.Vector3(Math.sin(r.yaw), 0, Math.cos(r.yaw)); if (this.b.k !== 'Bailed' && G.rag.ram(P.p, f, s)) emit('crime', { k: 'ram', x: P.p.x, z: P.p.z }); G.s.stats.rolled = (G.s.stats.rolled ?? 0) + s * dt; }
    return false;
  }
  /** Under the ground or in the water. The first is put right here, as Player.unsink does; the second is left to the walking code, which brings people ashore. */
  private lost() { const [x, y, z] = this.b.pos, ty = G.world.T.at(x, z), lake = G.world.meta.lake; if (y < lake - .6) return true; if (y < ty - .35 && y > ty - 4 && ty > lake - .5 && this.b.k !== 'RailGrinding') { this.rider!.place([x, ty + .02, z], this.yaw); this.a = this.b = this.rider!.state; } return y < ty - 60; }

  private heard(e: TrickEvent) {
    const c = this.rider!.combo; this.watch?.(e, c); if (e.k === 'trick') { if (e.trick === 'ollie' || e.trick === 'nollie') { this.popT = 0; G.snd.foot('jump', 1); } else if (trickOf(e.trick)?.family === 'wall') G.snd.foot('land', .6); }
    else if (e.k === 'hold') { if (trickOf(e.trick)?.family !== 'grab') G.snd.foot('land', .7); }
    else if (e.k === 'gap') { const g = this.space!.gaps(this.rider!.state.pos).find(q => q.id === e.gap); if (g) G.ui.toast(g.n, 'note', 'Gap'); }
    else if (e.k === 'bail') { G.snd.crash(.35); G.snd.foot('land', 1); G.player.shake = .35; }
    else if (e.k === 'land') { this.total += c.total; const did = c.links.filter(l => { const f = trickOf(l.trick)?.family; return f && f !== 'link' && f !== 'foot'; }); if (did.length) { G.game.trick(did.length); for (const id of new Set(did.map(l => l.trick))) G.econ.reward('trick', trickOf(id)!.n); } }
  }

  private show(r: Ride, dt: number, baked: Baked, mesh: THREE.InstancedMesh | undefined, x: number, y: number) {
    const P = G.player, s = this.b, [vx, vy, vz] = s.vel, sp = Math.hypot(vx, vz), air = s.k === 'Airborne' || s.k === 'VertLaunch', d = this.a.k === s.k ? between(this.a, s, this.clock.part) : s, to = new THREE.Vector3(...d.pos), rot = new THREE.Quaternion(...d.rot);
    // where the board is drawn trails a sudden change of state for a moment
    if (this.kind !== s.k) { const c = to.distanceTo(this.pos); if (c < 1.6) { this.off.copy(this.pos).sub(to).add(new THREE.Vector3(vx, vy, vz).multiplyScalar(dt)); this.turn.copy(this.rot).multiply(rot.clone().invert()); if (this.turn.angleTo(new THREE.Quaternion()) > 1.9) this.turn.identity(); /* landed backwards: the rider is now switch, which looks the same */ this.ease = 1; } this.kind = s.k; if (!air && this.airT > .25 && s.k !== 'Bailed') { this.land = 1; G.snd.foot('land', .8); P.shake = Math.max(P.shake, .1); } if (!air) this.airT = 0; }
    this.ease = Math.max(0, this.ease - dt / CATCH); const e = this.ease * this.ease * (3 - 2 * this.ease); this.pos.copy(to).addScaledVector(this.off, e); this.rot.identity().slerp(this.turn, e).multiply(rot);
    if (air) this.airT += dt; if (this.popT >= 0 && (this.popT += dt) > .34) this.popT = -1; this.land = Math.max(0, this.land - dt / .4);

    // the way it goes steers the camera; the way it points is only drawn
    const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(this.rot), was = this.yaw, go = sp > .8 && s.k !== 'VertLaunch' ? Math.atan2(vx, vz) : s.k === 'VertLaunch' || air ? this.yaw : Math.atan2(nose.x, nose.z); this.yaw += angDiff(this.yaw, go) * damp(18, dt);
    const ground = s.k === 'GroundedRiding', spin = angDiff(was, this.yaw) / Math.max(dt, 1e-3); this.lean = lerp(this.lean, ground ? clamp(spin * sp * .05, -.4, .4) : 0, damp(7, dt)); this.brake = lerp(this.brake, ground && y < -.1 && sp > .5 ? 1 : 0, damp(8, dt)); if (!ground || s.crouch || s.ramp) this.push = 0; else if (this.push || y > .1 && sp < 9.5) { this.push += dt / .95; if (this.push >= 1) this.push = y > .1 && sp < 9.5 ? .001 : 0; }

    const g = r.group, board = g.children[0], F = this.goofy !== (s.stance === 'switch'), pop = this.popT >= 0 ? .55 * Math.sin((this.popT / .34) ** .7 * Math.PI) : 0, down = fallen(s), bal = this.rider!.balance?.at ?? 0; placeBoard(g, this.pos, this.rot, s, this.lean, bal);
    P.person.play('Idle_Loop', .2); this.roll += sp * dt / (baked.ax?.[2] ?? .06) * (s.k === 'RailGrinding' ? .2 : 1); if (mesh) { const t = mesh.geometry.attributes.aRoll as THREE.InstancedBufferAttribute; t.array[0] = this.roll % WRAP; t.needsUpdate = true; }
    if (s.k === 'Bailed') { fallPose(P.person, this.pos, this.yaw, down, sp); g.position.add(new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).multiplyScalar(.75 * down)); board.rotation.set(0, 0, 0); board.position.set(0, 0, 0); }
    else {
      const grab = air && s.trick && trickOf(s.trick)?.family === 'grab', flip = air ? wireTrick(s.trick) : 0, st: RideState = { roll: this.roll, lean: this.lean, speed: sp, pushing: this.push, air: air ? Math.max(.01, this.airT) : 0, trick: 0, t: G.t, vy, land: this.land, pop, crouch: ground ? s.crouch : grab ? 1 : s.k === 'RailGrinding' || s.k === 'WallRiding' ? .55 : s.k === 'LipStall' ? .4 : 0, brake: this.brake, tuck: grab ? 1 : 0, tk: flip, tp: flip && air ? s.part : 0, goofy: F };
      flipBoard(board, s, F ? 1 : -1, pop); pose(P.person, baked, g, s, st);
    }
    const E = new THREE.Euler().setFromQuaternion(this.rot, 'YXZ'); this.pitch = clamp(E.x, -1.5, 1.5); r.pos.copy(this.pos); r.yaw = this.yaw; r.slip = angDiff(this.yaw, E.y); r.speed = sp; r.camD = lerp(r.camD, s.k === 'VertLaunch' ? 6.4 : s.k === 'RailGrinding' ? 5.2 : 4.6, damp(3, dt)); r.fov = this.access.fov;
    P.carry(this.pos.x, this.pos.y, this.pos.z); P.yaw = this.yaw; P.speed = sp; P.ground = !air; this.at.copy(P.p); void x;
    G.snd.roll('board', sp, ground || s.k === 'Manualing' || s.k === 'WallRiding'); G.snd.skid(s.k === 'RailGrinding' ? clamp(sp / 10, .25, .7) : this.brake > .5 && sp > 2 ? clamp(sp / 9, .3, .8) : 0);
  }
  /** What goes out to other players, in the old board's form. */
  wire() { const s = this.b, air = s && (s.k === 'Airborne' || s.k === 'VertLaunch'), tk = air ? wireTrick(s.trick) : 0; return { lean: this.lean, pitch: this.pitch, push: this.push % 1, trick: tk && air ? s.part * Math.PI * 2 : 0, tk, goofy: this.goofy !== (s?.stance === 'switch') }; }
}
