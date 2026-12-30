/** The rider: a point that rolls over the world in fixed steps, with one method for each thing it can be doing. It never adds points, it says what happened (docs/pa/SKATE-PLAN.md).
 *  Same space, setup and input give the same ride: nothing here reads a clock, a random number or the screen. */
import { BUFFERING, STEP, TOP_SPEED, bit, may, slopeAt, type Balance, type Body, type ComboSnapshot, type GapData, type GrindSpline, type Hit, type InputFrame, type MakeRider, type Meter, type NewEvent, type Quat, type RampData, type Rider, type RiderSetup, type ScoreRules, type SkateButton, type SkateSpace, type SkaterState, type Stance, type StateKind, type TrickEvent, type Vec3, type Way } from '../contracts';
import { UP, add, along, clamp, dot, face, flat, lean, len, mul, right, slerp, spun, sub, turn, unit, yawed } from './math';
import * as M from './moves';
import { lipAt, vert, type Lip } from './ramps';
import { T } from './tune';

/** A flip, grab or roll in the air. */
interface Air { id: string; kind: 'flip' | 'grab' | 'roll'; t: number; steps: number; first: string; dir: number }
interface Launch { ramp: string; to: string; via: 'back' | 'spine' | 'hip' | 'drop'; t: number; T: number; q0: Quat; q1: Quat }
interface Grind { rail: GrindSpline; s: number; dir: 1 | -1; speed: number; trick: string; from: 1 | -1; side: 'front' | 'back'; post: boolean }
interface Press { at: number; way: Way; taps: number }
const NEVER = -1e9, inside = (b: readonly number[], p: Vec3) => p[0] >= b[0] && p[1] >= b[1] && p[2] >= b[2] && p[0] <= b[3] && p[1] <= b[4] && p[2] <= b[5];

class Board implements Rider {
  state!: SkaterState; combo: ComboSnapshot; balance: Balance | null = null;
  private k: StateKind = 'GroundedRiding'; private pos: Vec3 = [0, 0, 0]; private vel: Vec3 = [0, 0, 0]; private up: Vec3 = UP; /** Where the board points, before spin. */ private fwd: Vec3 = [0, 0, 1];
  private stance: Stance = 'regular'; private since = 0; private tick = 0; private out: TrickEvent[] = []; private i!: InputFrame;
  private crouch = 0; private ramp: string | null = null; private linkUntil = 0; private clean = true; private slide = 0; private landed = NEVER;
  private spin = 0; private roll = 0; private air: Air | null = null; private off = 0; private popped = false; private from: Vec3 = [0, 0, 0]; private side0: 1 | -1 = 1;
  private go: Launch | null = null; private pop: { at: number; v: number } = { at: NEVER, v: 0 };
  private on: Grind | null = null; private trick = ''; private wall: Vec3 = [1, 0, 0]; private lip = 0; private holding = false;
  private why: 'landing' | 'balance' | 'wall' | 'hit' = 'landing'; private upAt = 0; private steam = 0;
  private mem = {} as Record<SkateButton, Press>; private wayAt = { u: NEVER, d: NEVER }; private lastWay: Way = ''; private flick: { trick: string; at: number } = { trick: '', at: NEVER };
  private gaps = new Map<string, GapData>();
  constructor(private space: SkateSpace, private rules: ScoreRules, private set: RiderSetup) { this.combo = rules.fresh(); this.place([0, 0, 0], 0); }

  place(pos: Vec3, yaw: number) {
    const g = this.space.ray(add(pos, UP, .5), [0, -1, 0], 1.5); this.pos = g ? g.point : pos; this.up = g && g.normal[1] > .5 ? g.normal : UP; this.fwd = unit(along([Math.sin(yaw), 0, Math.cos(yaw)], this.up)); this.vel = [0, 0, 0]; this.stance = 'regular'; this.balance = null; this.combo = this.rules.fresh(); this.out = [];
    this.crouch = this.slide = this.linkUntil = 0; this.ramp = g?.ramp ?? null; this.air = this.go = this.on = null; this.holding = false; this.trick = ''; this.gaps.clear(); this.forget(); this.k = 'GroundedRiding'; this.since = this.tick; this.save();
  }
  tell(e: NewEvent) { if (e.k === 'bail') { if (this.k !== 'Bailed' && !this.k.startsWith('Off')) this.fall('hit', true); } else this.emit(e); this.save(); }
  step(i: InputFrame) {
    this.tick = i.tick; this.i = i; this.listen(i); const was = this.pos;
    if (this.has('dismount') && this.k !== 'Bailed' && this.k !== 'OffBoardLocomotion') this.stepOff();
    else switch (this.k) { case 'GroundedRiding': this.ride(); break; case 'Airborne': this.fly(); break; case 'VertLaunch': this.soar(); break; case 'RailGrinding': this.grind(); break; case 'Manualing': this.manual(); break; case 'WallRiding': this.wallride(); break; case 'LipStall': this.stall(); break; case 'Bailed': this.down(); break; default: this.afoot(); }
    if (![...this.pos, ...this.vel].every(Number.isFinite)) { this.pos = was; this.vel = [0, 0, 0]; }
    const h = Math.hypot(this.vel[0], this.vel[2]); if (h > TOP_SPEED) this.vel = [this.vel[0] * TOP_SPEED / h, this.vel[1], this.vel[2] * TOP_SPEED / h];
    this.named(); this.save(); const e = this.out; this.out = []; return e;
  }

  // ---- input
  private listen(i: InputFrame) {
    for (const b of Object.keys(this.mem) as SkateButton[]) if (i.hit & bit(b)) this.mem[b] = { at: i.tick, way: i.way, taps: i.taps[b] ?? 1 };
    if (i.way !== this.lastWay) { const w = i.way; if (w === 'u' || w === 'd') { const o = w === 'u' ? 'd' : 'u'; if (i.tick - this.wayAt[o] <= 24) this.flick = { trick: w === 'd' ? 'manual' : 'nose-manual', at: i.tick }; this.wayAt[w] = i.tick; } this.lastWay = w; }
  }
  private forget() { for (const b of ['pop', 'flip', 'grab', 'grind', 'spinL', 'spinR', 'low', 'flat', 'focus', 'dismount'] as const) this.mem[b] = { at: NEVER, way: '', taps: 1 }; this.flick = { trick: '', at: NEVER }; }
  private held(b: SkateButton) { return (this.i.down & bit(b)) !== 0; }
  /** Pressed lately and not used yet. long: also counts while it is still held. */
  private has(b: SkateButton, long = false) { const m = this.mem[b]; return m.at > NEVER && (this.tick - m.at <= BUFFERING.press || long && this.held(b)); }
  private take(b: SkateButton, long = false) { if (!this.has(b, long)) return null; const m = this.mem[b]; this.mem[b] = { ...m, at: NEVER }; return m; }
  /** Two buttons together, with the special meter full. */
  private both(a: SkateButton, b: SkateButton) { return this.special() && this.has(a) && this.has(b) && Math.abs(this.mem[a].at - this.mem[b].at) <= 10; }
  private special() { return this.set.access.alwaysSpecial || this.combo.special >= 1000; }
  private stat(s: keyof RiderSetup['stats']['set']) { return clamp(this.set.stats.set[s] || 0, 0, 10); }
  private weak() { return this.stance === 'switch' ? T.turned(this.stat('switch')) : 1; }

  // ---- events
  private open() { return this.combo.status === 'open'; }
  private emit(n: NewEvent) {
    if (!this.open()) { if (n.k === 'land' || n.k === 'bail' || n.k === 'release' || n.k === 'spin' || n.k === 'off' || n.k === 'on') return; if (this.combo.status !== 'none') this.combo = this.rules.fresh(this.combo); }
    const e = { ...n, seq: this.combo.next, tick: this.tick } as TrickEvent, c = this.rules.add(this.combo, e); if (c.next === this.combo.next) return; this.combo = c; this.out.push(e);
  }
  private did(trick: string, on?: string) { this.emit({ k: 'trick', trick, stance: this.stance, ...on ? { on } : {} }); }
  private hold(trick: string, on?: string, side?: 'front' | 'back') { this.release(); this.trick = trick; this.holding = true; this.emit({ k: 'hold', trick, stance: this.stance, ...on ? { on } : {}, ...side ? { side } : {} }); }
  private release() { if (this.holding) { this.holding = false; this.emit({ k: 'release', trick: this.trick }); } }
  private bank() { this.release(); this.emit({ k: 'land', clean: this.clean }); this.linkUntil = 0; }
  /** Leaves the turn made in this time in the air on the score. */
  private turned() { const q = Math.round(this.spin / (Math.PI / 2)); if (q) this.emit({ k: 'spin', quarters: q }); return q; }
  private named() {
    const loose = this.k === 'Airborne' || this.k === 'VertLaunch' || this.k === 'RailGrinding' || this.k === 'WallRiding'; if (!loose && !this.gaps.size) return;
    const G = this.space.gaps(this.pos); for (const g of G) if (loose && inside(g.from, this.pos)) this.gaps.set(g.id, g); else if (this.gaps.has(g.id) && inside(g.to, this.pos)) { this.gaps.delete(g.id); this.emit({ k: 'gap', gap: g.id }); }
    if (!loose) this.gaps.clear();
  }

  // ---- changes of state
  private to(k: StateKind) { if (this.k !== k) { this.k = k; this.since = this.tick; } }
  private leave(vel: Vec3) { this.release(); this.balance = null; this.on = null; this.go = null; this.vel = vel; this.from = this.pos; this.spin = this.roll = this.off = 0; this.air = null; this.crouch = 0; this.ramp = null; this.popped = true; this.up = lean(this.up, UP, .1); this.fwd = unit(flat(vel), unit(flat(this.fwd))); this.to('Airborne'); }
  private popSpeed(load: number) { return (T.pop(this.stat('ollie')) + load * T.load) * this.weak(); }
  private fall(why: Board['why'], sure = false) {
    if (!sure && this.set.access.noBails) return false;
    this.holding = false; this.emit({ k: 'bail' }); this.balance = null; this.on = this.go = null; this.air = null; this.spin = this.roll = 0; this.linkUntil = 0; this.crouch = this.slide = 0; this.why = why; this.steam = 0; this.fwd = unit(flat(this.fwd), unit(flat(this.vel))); this.up = UP; this.vel = mul(this.vel, .6);
    this.upAt = this.tick + (this.set.access.instantRecovery ? 1 : T.down); this.forget(); this.to('Bailed'); return true;
  }
  private stepOff() { this.release(); if (this.open()) { this.clean = false; this.bank(); } this.balance = null; this.on = this.go = null; this.air = null; this.crouch = 0; this.fwd = unit(flat(this.fwd)); this.up = UP; this.forget(); this.to('OffBoardLocomotion'); }
  /** Walking belongs to the player code. Until it hands the rider back, this only keeps the place. */
  private afoot() { this.vel = [0, 0, 0]; if (this.take('dismount')) { this.linkUntil = 0; this.to('GroundedRiding'); } }

  // ---- on the ground
  private ride() {
    const i = this.i, g = T.gravity(0), R = this.ramp ? this.space.ramp(this.ramp) : null, V = vert(R); let f = this.fwd, sp = len(this.vel);
    // the end of a combo, once the time to link has passed
    if (this.ramp && this.up[1] < .9 && this.tick <= this.linkUntil) this.linkUntil++; // rolling out of a ramp does not use it up
    if (this.open() && this.tick > this.linkUntil) this.bank();
    if (this.link(sp)) return;
    if (this.slide) { f = turn(f, this.up, Math.PI / 48 * Math.sign(this.slide)); this.slide -= Math.sign(this.slide); }
    else { const r = T.turnSlow + (T.turnFast - T.turnSlow) * clamp(sp / 14, 0, 1); f = turn(f, this.up, -i.x * r * STEP * (this.held('low') ? 1.25 : 1)); }
    // pushing, braking and rolling
    const top = T.cruise(this.stat('speed')); if (i.y > .1 && sp < top && !this.crouch && !this.slide) sp += T.push * i.y * (1 - .6 * sp / top) * STEP; else if (i.y < -.1 && !V) sp = Math.max(0, sp + T.brake * i.y * STEP);
    sp -= (T.roll * sp + Math.max(0, sp - top) * T.over) * STEP; sp = Math.max(0, sp);
    // a slope pulls down it; a tagged ramp also bends the line, as it does for a real rider
    if (this.ramp) { const v = add(mul(f, sp), along([0, -g * STEP, 0], this.up)); sp = len(v); if (sp > .02) f = unit(v, f); } else { sp += -g * f[1] * STEP; if (sp < 0) { if (Math.abs(f[1]) > .06) { f = mul(f, -1); sp = -sp; } else sp = 0; } }
    sp = Math.min(sp, TOP_SPEED);
    // pop
    if (this.held('pop') && !this.crouch && this.mem.pop.at > NEVER) this.crouch = 1e-3; const press = this.has('pop') && !this.held('pop');
    if (this.crouch || press) {
      if (this.held('pop')) this.crouch = Math.min(1, this.crouch + STEP / T.loadTime);
      else if (!press && !(i.up & bit('pop'))) this.crouch = 0; // the button went away without being let go: a window opened
      else { const v = this.popSpeed(this.crouch); this.mem.pop.at = NEVER; this.crouch = 0; if (V && f[1] > .3) this.pop = { at: this.tick, v }; else { const nose = this.held('low') /* forward is also how you push, so it cannot mean the nose */; if (this.open()) this.bank(); this.fwd = f; const n = lean(this.up, UP, .5); this.pos = add(this.pos, this.up, .02); this.leave(add(mul(f, sp), n, v)); this.did(nose ? 'nollie' : 'ollie'); return; } }
    }
    // the wall ahead
    const c = add(this.pos, this.up, .35), W = sp > .05 ? this.space.ball(c, add(c, f, sp * STEP + .02), .22) : null;
    if (W && dot(W.normal, this.up) < .5 && !(W.ramp && this.space.ramp(W.ramp) && dot(W.normal, this.up) > .05)) {
      const n = unit(along(W.normal, this.up), mul(f, -1)), head = -dot(f, n);
      if (head > .5 && this.take('grind')) { f = unit(add(f, n, 2 * head)); sp = Math.max(5, sp * .95); this.fwd = f; this.vel = mul(f, sp); this.did('wall-push', place(W.point)); this.linkUntil = this.tick + T.link; return; }
      if (head > .85 && sp > T.hitRide && this.fall('wall')) return;
      if (head > .97) sp = 0; else if (head > 0) { f = unit(add(f, n, head)); sp *= 1 - head * .5; if (this.space.ball(c, add(c, f, sp * STEP + .02), .22)) sp = 0; }
    }
    let p = add(this.pos, f, sp * STEP); const v = mul(f, sp);
    // out of the top of a ramp
    if (V) { const L = lipAt(R!, p); if (p[1] >= L.p[1] - .01 && L.off < .6 && f[1] > .25 && !L.past) { this.launch(R!, L, v); return; } }
    const G = this.space.ray(add(p, this.up, T.stepUp), mul(this.up, -1), T.stepUp + T.snap); if (!G || dot(G.normal, this.up) < .4 || G.normal[1] < -.05) { if (V && f[1] > .25) { const L = lipAt(R!, p); if (!L.past && L.p[1] - p[1] < .5) { this.launch(R!, L, v); return; } } this.drop(p, v); return; }
    const nf = unit(along(f, G.normal), f), dip = dot(sub(f, nf), UP) * sp;
    if (dip > T.crest && !vert(this.space.ramp(G.ramp ?? ''))) { if (V && f[1] > .25) this.launch(R!, lipAt(R!, p), v); else this.drop(p, v); return; }
    if (dot(nf, f) < .9 && !G.ramp) sp *= Math.max(.6, dot(nf, f));
    p = G.point; this.pos = p; this.up = lean(this.up, G.normal, G.ramp ? .6 : .3); this.fwd = nf; this.vel = mul(nf, sp); this.ramp = G.ramp;
  }
  /** Moves that start on the ground and keep a combo going. True when the state changed. */
  private link(sp: number) {
    if (this.has('grind')) { if (this.rail()) return true; const R = this.ramp ? this.space.ramp(this.ramp) : null; if (vert(R)) { const L = lipAt(R, this.pos); if (!L.past && L.p[1] - this.pos[1] < .45 && L.d < .6) { this.lipOn(R, L); return true; } } }
    if (this.fresh('low')) { const w = this.mem.low.way; if (this.ramp && this.tick - this.landed <= T.link && this.open()) { this.take('low'); this.revert(); } else if ((w.includes('l') || w.includes('r')) && sp > 4 && !this.slide) { this.take('low'); this.slide = w.includes('l') ? 48 : -48; this.did('palm-slide'); this.linkUntil = this.tick + 48 + T.link; } }
    return this.balanceOn(sp);
  }
  private fresh(b: SkateButton) { return this.mem[b].at === this.tick; }
  private revert() { this.did('revert'); this.stance = M.other(this.stance); this.linkUntil = this.tick + T.link; }
  /** Into a manual, from a button or a flick of the stick. */
  private balanceOn(sp: number) {
    if (sp < T.manualMin * 1.5 || this.up[1] < .75) return false; let t = '';
    if (this.both('flat', 'grab')) { this.take('flat'); this.take('grab'); t = M.SPECIAL.manual; } else if (this.has('flat')) t = this.take('flat')!.way.startsWith('u') ? 'nose-manual' : 'manual'; else if (this.tick - this.flick.at <= BUFFERING.press) t = this.flick.trick;
    if (!t) return false; this.flick.at = NEVER; this.slide = 0; this.crouch = 0; this.hold(t); this.start(); this.to('Manualing'); return true;
  }
  private start() { this.balance = { at: 0, drift: this.tick & 1 ? .1 : -.1 }; }
  /** One step of the balance meter. False when it tips over. */
  private steady(m: Meter, push: number) {
    if (this.set.access.perfectBalance) { this.balance = { at: 0, drift: 0 }; return true; }
    const b = this.rules.balance(this.balance!, m, clamp(push, -1, 1), this.combo.wear[m], this.stat('balance'), this.tick - this.since); this.balance = b; if (Math.abs(b.at) < 1) return true;
    if (this.set.access.noBails) { this.balance = { at: Math.sign(b.at) * .5, drift: 0 }; return true; } return false;
  }
  private manual() {
    const i = this.i; let sp = len(this.vel), f = turn(this.fwd, this.up, -i.x * 1.3 * STEP);
    if (this.tick > this.since && this.has('flat')) { const w = this.take('flat')!.way, t = M.flatFor(w); if (!t) { this.settle(); return; } if (t !== this.trick) this.hold(t); }
    if (!this.steady('manual', i.y)) { this.fall('balance'); return; } if (sp < T.manualMin) { this.settle(); return; }
    if (this.has('grind') && this.rail()) return;
    if (this.held('pop') && !this.crouch && this.mem.pop.at > NEVER) this.crouch = 1e-3; if (this.crouch || this.has('pop')) { if (this.held('pop')) this.crouch = Math.min(1, this.crouch + STEP / T.loadTime); else { const v = this.popSpeed(this.crouch); this.mem.pop.at = NEVER; this.pos = add(this.pos, this.up, .02); this.leave(add(mul(f, sp), lean(this.up, UP, .5), v)); this.did('ollie'); return; } }
    sp += (-T.gravity(0) * f[1] - T.manualDrag * sp) * STEP; if (sp <= 0) { this.settle(); return; } sp = Math.min(sp, TOP_SPEED);
    const c = add(this.pos, this.up, .35), W = this.space.ball(c, add(c, f, sp * STEP + .02), .22); if (W && dot(W.normal, this.up) < .5 && !W.ramp) { const n = unit(along(W.normal, this.up), mul(f, -1)), head = -dot(f, n); if (head > .7) { if (sp > T.hitManual && this.fall('wall')) return; this.vel = [0, 0, 0]; this.settle(); return; } if (head > 0) { f = unit(add(f, n, head)); if (this.space.ball(c, add(c, f, sp * STEP + .02), .22)) { this.vel = [0, 0, 0]; this.settle(); return; } } }
    const p = add(this.pos, f, sp * STEP), G = this.space.ray(add(p, this.up, T.stepUp), mul(this.up, -1), T.stepUp + T.snap), nf = G && unit(along(f, G.normal), f), R = this.ramp ? this.space.ramp(this.ramp) : null;
    if (vert(R)) { const L = lipAt(R, p); if (p[1] >= L.p[1] - .01 && L.off < .6 && f[1] > .25 && !L.past) { this.launch(R, L, mul(f, sp)); return; } }
    if (!G || dot(G.normal, this.up) < .4 || G.normal[1] < -.05 || dot(sub(f, nf!), UP) * sp > T.crest && !vert(this.space.ramp(G.ramp ?? ''))) { this.drop(p, mul(f, sp)); return; }
    this.pos = G.point; this.up = lean(this.up, G.normal, G.ramp ? .6 : .3); this.fwd = nf!; this.vel = mul(nf!, sp); this.ramp = G.ramp;
  }
  /** All four wheels down again, with a moment left to link. */
  private settle() { this.release(); this.balance = null; this.crouch = 0; this.clean = true; this.linkUntil = this.tick + T.link; this.to('GroundedRiding'); }
  /** Rolls off an edge without a pop. */
  private drop(p: Vec3, v: Vec3) { const c = this.crouch; this.pos = p; this.leave(v); this.popped = false; this.crouch = c; }

  // ---- in the air
  private fly() {
    this.off++; const g = T.gravity(this.stat('hangtime'));
    if (!this.popped && this.off <= T.late && !this.held('pop') && (this.crouch || this.has('pop'))) { const v = this.popSpeed(this.crouch); this.mem.pop.at = NEVER; this.crouch = 0; this.popped = true; this.vel = [this.vel[0], Math.max(0, this.vel[1]) + v, this.vel[2]]; if (this.open()) this.bank(); this.did('ollie'); }
    if (!this.popped && this.crouch) this.crouch = Math.min(1, this.crouch + STEP / T.loadTime);
    this.vel = add(this.vel, UP, -g * STEP); this.tricks(); this.up = lean(this.up, UP, .06);
    if (this.has('grind', true) && this.rail()) return; if ((this.has('grind') || this.has('pop')) && this.walls()) return; if (this.has('low') && this.vel[1] < 2 && this.across(null)) return;
    this.sweep();
  }
  /** Moves through the air for one step and lands on what is in the way. */
  private sweep() {
    const lift = .3, c = add(this.pos, UP, lift), d = mul(this.vel, STEP), H = this.space.ball(c, add(c, d), .2), floor = this.space.ray(add(this.pos, UP, .28), [0, -1, 0], .28 + Math.max(0, -d[1]) + .002);
    if (floor && this.vel[1] <= dot(flat(this.vel), slopeOf(floor.normal)) + .01 && floor.normal[1] > .4) { this.pos = add(this.pos, flat(d)); const G = this.space.ray(add(this.pos, UP, .3), [0, -1, 0], .6); this.land(G && G.normal[1] > .4 ? G : floor); return; }
    if (H) {
      const n = H.normal, into = -dot(this.vel, n); if (n[1] > .5 || H.ramp && n[1] > -.05) { if (into > 0) { this.land(H); return; } }
      else if (into > 0) { const head = into / Math.max(1e-6, len(this.vel)); if (n[1] < -.5) this.vel = [this.vel[0], Math.min(0, this.vel[1]), this.vel[2]]; else { if (head > .8 && into > T.hitAir && this.fall('wall')) return; this.vel = add(this.vel, n, into * 1.05); }
        const e = mul(this.vel, STEP); if (!this.space.ball(c, add(c, e), .2)) this.pos = add(this.pos, e); return; }
    }
    this.pos = add(this.pos, d);
  }
  /** Spin, flips, grabs and rolls, the same in any kind of air. */
  private tricks() {
    const i = this.i, k = this.weak(), sh = (this.held('spinL') ? 1 : 0) - (this.held('spinR') ? 1 : 0), w = Math.abs(i.x) > .3 ? -i.x : 0, r = T.spin(this.stat('spin')) * k; let s = w * r; if (sh) s = sh * r * T.shoulder;
    if (s) this.spin += s * STEP; else { const near = Math.round(this.spin / Math.PI) * Math.PI, e = near - this.spin; if (Math.abs(e) < 1) this.spin += clamp(e, -T.settle * STEP, T.settle * STEP); }
    const a = this.air;
    if (a) {
      if (a.kind === 'grab') { if (!this.held('grab') && this.tick - this.mem.grab.at > 6) { this.release(); this.air = null; } else a.t++; }
      else {
        a.t++; if (a.kind === 'flip') { const up = this.has('flip') && this.mem.flip.taps > 1 ? M.more(a.first, this.mem.flip.taps) : a.id; if (up !== a.id && !a.id.startsWith('pressure') && a.id !== M.SPECIAL.flip) { this.take('flip'); this.become(a, up); } else if (i.held.flip === BUFFERING.press2 && a.id === a.first && M.PRESSURE[a.id]) this.become(a, M.PRESSURE[a.id]); }
        if (a.kind === 'roll') this.roll = a.dir * Math.min(1, a.t / a.steps); if (a.t >= a.steps) this.finish();
      }
    }
    if (this.air) return;
    if (this.both('flip', 'grab')) { this.take('flip'); this.take('grab'); this.begin(M.SPECIAL.flip, 'flip'); }
    else if (this.both('flat', 'grab')) { this.take('flat'); this.take('grab'); this.begin(M.SPECIAL.roll, 'roll'); }
    else if (this.has('flip') && this.off > 2) this.begin(M.flipFor(this.take('flip')!.way), 'flip');
    else if (this.has('flat')) { const w2 = this.take('flat')!.way; this.begin(w2.startsWith('u') ? 'front-roll' : 'back-roll', 'roll'); }
    else if (this.has('grab') && this.held('grab') && this.off > 2) { const m = this.mem.grab, sp = this.special() && this.held('low') && this.held('flat'); this.air = { id: sp ? M.SPECIAL.grab : M.grabFor(m.way || i.way, this.held('low')), kind: 'grab', t: 0, steps: 0, first: '', dir: 0 }; this.hold(this.air.id); }
  }
  private need(id: string) { return Math.max(8, Math.round((this.rules.trick(id)?.steps ?? M.stepsFor(id)) * T.flip(this.stat('flip')) / this.weak())); }
  private begin(id: string, kind: 'flip' | 'roll') { this.air = { id, kind, t: 0, steps: this.need(id), first: id, dir: id === 'back-roll' ? -1 : 1 }; }
  private become(a: Air, id: string) { a.id = id; a.steps = this.need(id); }
  private finish() { const a = this.air; this.air = null; if (!a) return; this.roll = 0; this.did(a.id); }
  /** Whether what is going on in the air is far enough along to land. */
  private ready() { const a = this.air; return !a || a.kind !== 'grab' && a.t / a.steps >= T.done; }

  /** Enough of it done, or only a grab, which can be let go of, to catch something in the air. */
  private loose() { return this.air?.kind === 'grab' || this.ready(); }
  private wrap() { const a = this.air; if (!a) return; if (a.kind === 'grab') { this.release(); this.air = null; } else this.finish(); }

  /** Touches down on H. vert: how the turn is measured when the rider went straight up. */
  private land(H: Hit, fwd: Vec3 | null = null, keep = 0) {
    const was = this.k, n = H.normal, hit = -dot(this.vel, n), vt = along(this.vel, n), sp0 = keep || (H.ramp ? Math.max(len(vt), len(this.vel) * .92) : len(vt)), dir = fwd ?? (len(vt) > .3 ? unit(vt) : unit(along(this.fwd, n), [0, 0, 1])); let sp = Math.min(sp0, TOP_SPEED);
    let off = this.spin; if (!fwd && sp > 1) { const b = unit(along(turn(this.fwd, UP, this.spin), n), dir); off = Math.acos(clamp(dot(b, dir), -1, 1)); } const half = Math.round(off / Math.PI), err = Math.abs(off - half * Math.PI), ok = this.ready() && err <= T.crooked && hit < T.slam;
    this.pos = H.point; this.up = n; this.ramp = H.ramp;
    if (!ok) { if (this.fall('landing')) return; if (this.air?.kind === 'grab') this.release(); this.air = null; sp *= .7; }
    if (this.air) this.finish(); this.release(); this.turned(); if (half & 1) this.stance = M.other(this.stance); this.clean = ok && err <= T.clean; if (this.clean === false) sp *= .92;
    const L = this.go; if (L && L.via !== 'back') this.did(L.via === 'spine' ? 'spine-transfer' : L.via === 'hip' ? 'hip-transfer' : 'bank-drop', L.to);
    this.go = null; this.fwd = unit(along(dir, n), dir); this.vel = mul(this.fwd, sp); this.spin = this.roll = 0; this.crouch = 0; this.linkUntil = this.tick + T.link; this.landed = this.tick; this.to('GroundedRiding');
    if (this.ramp && this.open() && this.take('low')) this.revert(); if (may(was, 'Manualing')) this.balanceOn(sp);
  }

  // ---- straight up out of a ramp
  private launch(r: RampData, L: Lip, v: Vec3) {
    if (this.has('grind') && this.lipOrCoping(r, L, v)) return;
    const a = dot(v, L.t), p = this.tick - this.pop.at <= 30 ? this.pop.v : this.crouch ? this.popSpeed(this.crouch) : 0; this.pop.at = NEVER; if (this.crouch) this.mem.pop.at = NEVER; const vy = Math.sqrt(Math.max(.25, dot(v, v) - a * a)) * T.vert(this.stat('air')) + p; if (p) { if (this.open()) this.bank(); }
    this.release(); this.balance = null; this.crouch = 0; this.pos = [L.p[0] + L.out[0] * .06, L.p[1], L.p[2] + L.out[2] * .06]; this.from = this.pos; this.vel = add(mul(L.t, a), UP, vy); this.spin = this.roll = 0; this.off = 0; this.popped = true; this.air = null; this.ramp = null; this.aim(r.id, r, 'back', L, L); this.to('VertLaunch'); if (p) this.did('ollie');
  }
  private time(y: number) { const g = T.gravity(this.stat('hangtime')), h = this.pos[1] - y, d = this.vel[1] ** 2 + 2 * g * h; return d < 0 ? 0 : (this.vel[1] + Math.sqrt(d)) / g; }
  private aim(from: string, to: RampData, via: Launch['via'], L0: Lip, L: Lip) { const t = Math.max(1, this.time(L.p[1]) / STEP), q0 = this.k === 'VertLaunch' && this.go ? this.pose() : face(this.k === 'Airborne' ? this.fwd : add(mul(L0.t, dot(this.vel, L0.t)), UP, this.vel[1]), this.k === 'Airborne' ? this.up : L0.out), steep = to.kind === 'bank' ? unit(add(L.out, UP, 1)) : L.out; this.go = { ramp: from, to: to.id, via, t: 0, T: t, q0, q1: face(add(mul(L.t, dot(this.vel, L.t)), UP, -6), steep) }; }
  private pose() { const L = this.go!, k = clamp(L.t / L.T, 0, 1); return slerp(L.q0, L.q1, k * k * (3 - 2 * k)); }
  private soar() {
    const G = this.go!, to = this.space.ramp(G.to); this.off++; G.t++; if (!to) { this.go = null; this.to('Airborne'); this.fly(); return; }
    this.vel = add(this.vel, UP, -T.gravity(this.stat('hangtime')) * STEP); this.tricks();
    if (G.via === 'back' && this.has('low') && this.time(lipAt(to, this.pos).p[1]) / STEP > T.transfer && this.across(to)) return;
    const was = this.pos; let p = add(this.pos, this.vel, STEP), L = lipAt(to, p);
    if (G.via === 'back') {
      // held to the plane of the lip, and stopped at its ends unless another lip carries on from there
      if (L.past) { const N = this.space.ramps(L.p, 1).find(r => r.id !== to.id && vert(r) && lipAt(r, p).d < .6 && !lipAt(r, p).past); if (N) { const M2 = lipAt(N, p), sp = dot(this.vel, L.t), s = Math.sign(dot(L.t, M2.t)) || 1; this.vel = add(mul(M2.t, sp * s), UP, this.vel[1]); G.to = N.id; G.q1 = face(add(mul(M2.t, sp * s), UP, -6), M2.out); L = M2; } else this.vel = [0, this.vel[1], 0]; }
      p = [L.p[0] + L.out[0] * .06, p[1], L.p[2] + L.out[2] * .06];
    }
    const near = p[1] - L.p[1]; if (near > .5) { const o = mul(G.via === 'back' ? L.out : UP, .3), H = this.space.ball(add(was, o), add(p, o), .2); if (H && !H.ramp) { this.pos = was; this.fwd = unit(flat(this.vel), L.out); this.up = UP; this.go = null; this.to('Airborne'); this.sweep(); return; } }
    this.pos = p; if (Math.abs(near) < T.lipReach && this.has('grind') && this.loose() && this.lipOrCoping(to, L, this.vel)) return;
    if (this.vel[1] < 0 && near <= 0) this.enter(to, L);
  }
  /** Comes back onto the face of a ramp just under its lip. */
  private enter(r: RampData, L: Lip) {
    const y = L.p[1] - .12, a = dot(this.vel, L.t), far = add([L.p[0], y, L.p[2]], L.out, 1.2), H = this.space.ray(far, mul(L.out, -1), 1.8) ?? this.space.ray(add([L.p[0], L.p[1] + .3, L.p[2]], L.out, .2), [0, -1, 0], 1.5);
    if (!H) { this.pos = add(this.pos, L.out, .25); this.fwd = L.out; this.up = UP; this.go = null; this.to('Airborne'); return; }
    const v = this.vel, down = unit(along([0, -1, 0], H.normal), L.out), sp = Math.sqrt(v[1] * v[1] + a * a), dir = unit(add(mul(L.t, a), down, Math.max(1, Math.abs(v[1])))); this.vel = mul(dir, sp); this.land({ ...H, ramp: H.ramp ?? r.id }, dir, Math.max(2, sp));
  }
  /** Looks for another ramp to come down on: the far side of a spine or hip, or a bank below. */
  private across(own: RampData | null) {
    const g = T.gravity(this.stat('hangtime')), h = unit(flat(this.vel), this.fwd); let best: { r: RampData; via: Launch['via']; v: Vec3; L: Lip; d: number } | null = null;
    const look = (r: RampData | null, via: Launch['via']) => {
      if (!r || r.id === own?.id) return; const L = lipAt(r, this.pos), drop = via === 'drop', p = add(L.p, L.out, .08), y = this.pos[1] - p[1]; if (L.past && L.d > 3) return; if (drop && (y < .4 || y > T.dropDeep)) return;
      const d2 = this.vel[1] ** 2 + 2 * g * y; if (d2 < 0) return; const t = (this.vel[1] + Math.sqrt(d2)) / g; if (t < .06) return; const v: Vec3 = [(p[0] - this.pos[0]) / t, this.vel[1], (p[2] - this.pos[2]) / t], sp = Math.hypot(v[0], v[2]);
      if (sp > (drop ? Math.max(T.dropFar, Math.hypot(this.vel[0], this.vel[2]) + 3) : T.far)) return; if (drop && !own && sp > .5 && dot(flat(v), h) < 0) return; const run = own ? dot(this.vel, L.t) : 0; if (!best || L.d < best.d) best = { r, via, v: own && !L.past && t * Math.abs(run) < 20 ? add(v, L.t, inLip(r, L, run, t) ? run : 0) : v, L, d: L.d };
    };
    if (own) for (const o of own.to ?? []) look(this.space.ramp(o.ramp), o.via); if (!best) for (const r of this.space.ramps(this.pos, T.dropDeep)) look(r, 'drop');
    const b = best as { r: RampData; via: Launch['via']; v: Vec3; L: Lip } | null; if (!b) return false; this.take('low'); const L0 = own ? lipAt(own, this.pos) : b.L, from = own?.id ?? b.r.id; this.vel = b.v; this.aim(from, b.r, b.via, L0, b.L); this.to('VertLaunch'); return true;
  }

  // ---- lips
  private lipOrCoping(r: RampData, L: Lip, v: Vec3) { if (Math.abs(dot(v, L.t)) > 2.5 && this.rail()) return true; if (Math.abs(v[1]) > T.lipFast + 1.5 || L.past || L.d > T.lipReach) return false; this.lipOn(r, L); return true; }
  private lipOn(r: RampData, L: Lip) {
    const star = this.both('grind', 'grab'), m = this.take('grind')!, hand = this.held('grab'); this.wrap(); if (this.k !== 'GroundedRiding') this.turned(); if (Math.round(this.spin / Math.PI) & 1) this.stance = M.other(this.stance); this.go = null; this.spin = this.roll = 0; this.crouch = 0; this.pos = L.p; this.vel = [0, 0, 0]; this.up = UP; this.fwd = mul(L.out, -1); this.ramp = r.id; this.lip = L.s; this.hold(star ? M.SPECIAL.lip : M.lipFor(m.way, hand), r.id); this.start(); this.to('LipStall');
  }
  private stall() {
    const r = this.space.ramp(this.ramp ?? ''); if (!r) { this.leave([0, 0, 0]); return; } const L = lipAt(r, this.pos), t = this.tick - this.since;
    if (!this.steady('lip', this.i.x)) { this.fall('balance'); return; }
    if (t > 6 && this.has('pop') && !this.held('pop')) { this.mem.pop.at = this.mem.grind.at = NEVER; /* or the launch would catch the same lip again */ this.release(); this.balance = null; this.vel = [0, 0, 0]; this.launch(r, L, [0, this.popSpeed(0), 0]); this.did('ollie'); return; }
    if (t > T.lipMin && !this.held('grind')) { this.release(); this.balance = null; this.vel = [0, -T.dropIn, 0]; this.spin = 0; this.enter(r, L); }
  }

  // ---- rails
  private rail() {
    const m = this.mem.grind, ground = this.k === 'GroundedRiding' || this.k === 'Manualing', v = flat(this.vel), h = len(v); if (!ground && !this.loose()) return false; if (m.at === NEVER) return false;
    let best: { g: GrindSpline; s: number; p: Vec3; t: Vec3; d: number } | null = null;
    for (const g of this.space.rails(this.pos, 1.3)) {
      const N = nearest(g, this.pos), o = sub(this.pos, N.p), wide = Math.hypot(o[0], o[2]); if (wide > T.railWide || o[1] > (ground ? .1 : T.railOver) || o[1] < -T.railUnder) continue; if (!ground && this.vel[1] > 3 && o[1] > .1) continue;
      if (g.length >= T.post && !g.curve.closed && (N.s <= 0 && dot(v, N.t) < 0 || N.s >= g.length && dot(v, N.t) > 0)) continue;
      if (g.out && dot(flat(sub(this.from, N.p)), g.out) < -.12 && dot(flat(o), g.out) < .05 && !ground || g.out && ground && dot(flat(o), g.out) < -.05) continue; if (g.length >= T.post && h > .5 && Math.abs(dot(v, N.t)) / h < .2 && ground) continue;
      const d = Math.hypot(wide, o[1]); if (!best || d < best.d) best = { g, ...N, d };
    }
    if (!best || h < .4 && best.g.length >= T.post) return false;
    const { g, s, p, t } = best, dir: 1 | -1 = dot(v, t) >= 0 ? 1 : -1, r = right(unit(flat(t), v)), post = g.length < T.post;
    // the side the rider came from: where the wheels left the ground, then which way they are drifting, then where they are now
    const a = dot(flat(sub(this.from, p)), r), b = dot(v, r), c = dot(flat(sub(this.pos, p)), r), from: 1 | -1 = !ground && Math.abs(a) > .06 ? a > 0 ? 1 : -1 : Math.abs(b) > .25 ? b > 0 ? -1 : 1 : Math.abs(c) > .02 ? c > 0 ? 1 : -1 : this.side0;
    const where: 1 | -1 = from * dir > 0 ? -1 : 1, side = M.sideOf(this.stance, this.set.goofy, where), M0 = this.mem.grind, sp = post ? 0 : clamp(h * (.65 + .35 * Math.abs(dot(unit(v), unit(flat(t))))), T.railMin, TOP_SPEED), special = !post && this.both('grind', 'grab'), trick = post ? 'post-spin' : special ? M.SPECIAL.grind : M.grindFor(M0.way, where, M0.taps > 1 || this.held('low'));
    this.take('grind', true); if (special) this.take('grab'); this.wrap(); if (!ground) { this.turned(); if (Math.round(Math.trunc(this.spin / (Math.PI / 2) + Math.sign(this.spin) * .5) / 2 - 1e-9 * Math.sign(this.spin)) & 1) this.stance = M.other(this.stance); }
    this.side0 = from; this.go = null; this.spin = this.roll = 0; this.crouch = 0; this.slide = 0; this.pos = p; this.on = { rail: g, s, dir, speed: sp, trick, from, side, post }; this.hold(trick, g.id, side); this.start(); this.fwd = unit(mul(t, dir)); this.up = unit(along(UP, this.fwd), UP); this.vel = mul(this.fwd, sp); this.ramp = null; this.to('RailGrinding'); return true;
  }
  private grind() {
    const o = this.on!, i = this.i; if (!this.steady('grind', i.x)) { this.fall('balance'); return; }
    // another press with another direction changes the grind
    if (!o.post && this.has('grind') && this.mem.grind.at > this.since) { const m = this.take('grind')!, w = o.from * o.dir > 0 ? -1 : 1, t = M.grindFor(m.way, w, m.taps > 1 || this.held('low')); if (t !== o.trick) { o.trick = t; this.hold(t, o.rail.id, o.side); } }
    if (this.held('pop') && !this.crouch && this.mem.pop.at > this.since) this.crouch = 1e-3;
    if (this.crouch || this.has('pop') && this.mem.pop.at > this.since) { if (this.held('pop')) this.crouch = Math.min(1, this.crouch + STEP / T.loadTime); else { const r = right(this.fwd), v = this.popSpeed(this.crouch * .7), s = Math.abs(i.x) > .3 ? i.x * 2 : 0; this.mem.pop.at = NEVER; this.pos = add(this.pos, UP, .03); this.leave(add(add(o.post ? mul(this.fwd, 3) : this.vel, r, s), UP, v)); this.did('ollie'); return; } }
    if (o.post) { this.fwd = turn(this.fwd, UP, -(Math.abs(i.x) > .1 ? Math.sign(i.x) : 1) * 9 * STEP); this.vel = [0, 0, 0]; if (this.tick - this.since > 360) { this.leave(mul(this.fwd, 2)); } return; }
    o.speed += (-T.gravity(0) * Math.sin(slopeAt(o.rail, o.s, o.dir)) - T.railDrag * o.speed) * STEP; o.speed = Math.min(o.speed, TOP_SPEED); if (o.speed < .5) { const r = right(this.fwd); this.leave(add(mul(r, o.from * o.dir * 1.2), UP, .5)); return; }
    o.s += o.speed * o.dir * STEP; const g = o.rail;
    if (o.s > g.length || o.s < 0) {
      if (g.curve.closed) o.s = (o.s + g.length) % g.length;
      else { const end = tuple(g.curve.getPointAt(o.s < 0 ? 0 : 1)), N = this.joined(end); if (N) { o.rail = N.g; o.s = N.s; o.dir = N.dir; } else { const t = this.fwd; this.pos = add(end, UP, .03); this.leave(mul(t, o.speed)); return; } }
    }
    const u = clamp(o.s / o.rail.length, 0, 1), p = tuple(o.rail.curve.getPointAt(u)), t = mul(tuple(o.rail.curve.getTangentAt(u)), o.dir), c = add(this.pos, UP, .4), H = this.space.ball(c, add(add(p, UP, .4), t, .05), .15);
    if (H && !H.ramp && H.normal[1] < .4 && dot(H.normal, t) < -.6) { if (o.speed > T.hitRail && this.fall('wall')) return; this.leave(add(mul(H.normal, 1), UP, .5)); return; }
    this.pos = p; this.fwd = unit(t); this.up = unit(along(UP, this.fwd), UP); this.vel = mul(this.fwd, o.speed);
  }
  /** The rail that carries on from the end of this one, as when a curb crosses from one map square to the next. */
  private joined(end: Vec3) {
    for (const g of this.space.rails(end, T.railJoin)) { if (g.id === this.on!.rail.id || g.length < T.post || g.curve.closed) continue; for (const [u, dir] of [[0, 1], [1, -1]] as const) { const p = tuple(g.curve.getPointAt(u)), t = mul(tuple(g.curve.getTangentAt(u)), dir); if (len(sub(p, end)) <= T.railJoin && dot(t, this.fwd) > Math.cos(T.joinBend)) return { g, s: u * g.length, dir }; } } return null;
  }

  // ---- walls
  private walls() {
    const c = add(this.pos, UP, .5), v = flat(this.vel), h = len(v), f = unit(v, this.fwd), r = right(f); let W: Hit | null = null;
    for (const d of [f, r, mul(r, -1), unit(add(f, r)), unit(sub(f, r))]) { const H = this.space.ray(c, d, T.wall); if (H && H.what !== 'ground' && !H.ramp && Math.abs(H.normal[1]) < .3 && (!W || H.dist < W.dist)) W = H; } if (!W) return false;
    const n = unit(flat(W.normal)), head = -dot(f, n), on = place(W.point);
    if (this.has('pop') && (head > .4 || h < 1)) { this.take('pop'); if (!this.loose()) return false; this.wrap(); this.turned(); this.bounce(n, T.plant + .1 * this.stat('ollie'), Math.max(3, h * .85)); this.did('wallplant', on); return true; }
    if (!this.has('grind') || !this.loose()) return false;
    if (head > .75) { this.take('grind'); this.wrap(); this.turned(); this.bounce(n, 3.2, Math.max(3, h * .8)); this.did('wall-slap', on); return true; }
    const t = along(v, n); if (len(t) < T.wallMin || head < -.35) return false; this.take('grind'); this.wrap(); this.turned(); if (Math.round(this.spin / Math.PI) & 1) this.stance = M.other(this.stance); this.spin = this.roll = 0; this.wall = n; this.pos = add(add(W.point, n, .02), UP, -.3); this.fwd = unit(t); this.up = lean(n, UP, .3); this.vel = add(mul(this.fwd, Math.max(h * .97, len(t))), UP, clamp(this.vel[1], 1.2, 4)); this.off = 0;
    this.trick = 'wallride'; this.emit({ k: 'trick', trick: 'wallride', stance: this.stance, on, side: this.wallSide() }); this.to('WallRiding'); return true;
  }
  private wallSide() { return M.sideOf(this.stance, this.set.goofy, dot(this.wall, right(this.fwd)) > 0 ? -1 : 1); }
  /** Off a wall, still in the air. */
  private bounce(n: Vec3, up: number, sp: number) { const v = flat(this.vel), d = -dot(v, n), away = unit(d > 0 ? add(v, n, 2 * d) : add(v, n, 1), n); this.vel = add(mul(away, sp), UP, Math.max(up, this.vel[1])); if (Math.round(this.spin / Math.PI) & 1) this.stance = M.other(this.stance); this.fwd = away; this.spin = this.roll = 0; this.from = this.pos; this.popped = true; }
  private wallride() {
    this.vel = add(this.vel, UP, -T.gravity(0) * T.wallGravity * STEP); const n = this.wall, off = (v: Vec3) => { this.pos = add(this.pos, n, .3); this.leave(v); };
    if (this.has('pop') && !this.held('pop') && this.mem.pop.at >= this.since) { this.mem.pop.at = NEVER; off(add(add(this.vel, n, 3.4), UP, Math.max(0, -this.vel[1]) + this.popSpeed(0) * .85)); this.did('ollie'); return; }
    if (this.tick - this.since > T.wallTime) { off(add(this.vel, n, 1)); return; } const c = add(add(this.pos, n, .3), UP, .3), p = add(this.pos, this.vel, STEP), W = this.space.ray(add(c, this.vel, STEP), mul(n, -1), .7);
    if (this.space.ball(c, add(c, this.vel, STEP), .2)) { off(add(mul(n, 1.5), UP, Math.min(0, this.vel[1]))); return; } if (!W || W.ramp || dot(W.normal, n) < .7) { off(add(this.vel, n, .6)); return; }
    this.wall = unit(flat(W.normal), n); this.pos = [W.point[0] + this.wall[0] * .02, p[1], W.point[2] + this.wall[2] * .02]; const y = this.vel[1], h = Math.hypot(this.vel[0], this.vel[2]); this.fwd = unit(along(flat(this.vel), this.wall), this.fwd); this.vel = add(mul(this.fwd, h), UP, y);
    const F = this.space.ray(add(this.pos, this.wall, .25), [0, -1, 0], .06 + Math.max(0, -y * STEP)); if (F && y < 0 && F.normal[1] > .5) { this.spin = 0; this.land(F); }
  }

  // ---- falls
  private down() {
    const i = this.i, t = this.tick - this.since;
    if (i.hit & ~bit('grab') && !this.set.access.instantRecovery) this.upAt = Math.max(this.since + T.soonest, this.upAt - T.mash);
    if (i.hit & bit('grab') && this.steam < T.steam && t > 6) { this.steam++; this.did('steam'); }
    const G = this.space.ray(add(this.pos, UP, .3), [0, -1, 0], .3 + Math.max(.03, -this.vel[1] * STEP + .01));
    if (G && this.vel[1] <= .01 + Math.max(0, dot(flat(this.vel), slopeOf(G.normal)))) { this.pos = G.point; let v = along(this.vel, G.normal); if (G.normal[1] < .8) v = add(v, along([0, -13.5 * STEP, 0], G.normal)); v = mul(v, 1 - 2.6 * STEP); const s = len(v); this.vel = s < .1 && G.normal[1] >= .8 ? [0, 0, 0] : v; this.creep(G.normal); if (this.tick >= this.upAt && (G.normal[1] > .7 || t > 600)) { this.vel = [0, 0, 0]; this.clean = false; if (this.open()) this.bank(); this.up = G.normal; this.fwd = unit(along(this.fwd, this.up)); this.ramp = G.ramp; this.linkUntil = 0; this.forget(); this.to('GroundedRiding'); } }
    else { this.vel = add(this.vel, UP, -13.5 * STEP); this.creep(UP); }
  }
  /** Slides without going through anything. */
  private creep(n: Vec3) { const c = add(this.pos, n, .22), d = mul(this.vel, STEP), H = len(d) > 1e-5 ? this.space.ball(c, add(c, d), .2) : null; if (H && -dot(this.vel, H.normal) > 0) { this.vel = add(this.vel, H.normal, -dot(this.vel, H.normal)); const e = mul(this.vel, STEP); if (this.space.ball(c, add(c, e), .2)) { this.vel = H.normal[1] > .3 ? [0, 0, 0] : [0, Math.min(0, this.vel[1]), 0]; return; } this.pos = add(this.pos, e); } else this.pos = add(this.pos, d); }

  /** The state as others see it: plain numbers, a new object each step. */
  private save() {
    const k = this.k, a = this.air, part = a ? a.kind === 'grab' ? 1 : clamp(a.t / a.steps, 0, 1) : 0; let rot = this.go && k === 'VertLaunch' ? this.pose() : face(this.fwd, this.up), up = this.up;
    if (k === 'VertLaunch') up = spun(rot, UP); if (k === 'Airborne' || k === 'VertLaunch') rot = yawed(rot, this.spin); if (this.on && k === 'RailGrinding') rot = yawed(rot, (M.ANGLE[this.on.trick] ?? 0) * (this.on.from * this.on.dir > 0 ? 1 : -1));
    const B: Body = { pos: this.pos, vel: this.vel, rot, up, stance: this.stance, since: this.since, tick: this.tick }, trick = a?.id ?? null;
    switch (k) {
      case 'GroundedRiding': this.state = { ...B, k, crouch: this.crouch, ramp: this.ramp, linkUntil: this.linkUntil }; break;
      case 'Airborne': this.state = { ...B, k, spin: this.spin, trick, part, roll: this.roll, off: this.off }; break;
      case 'VertLaunch': this.state = { ...B, k, ramp: this.go!.ramp, spin: this.spin, trick, part, to: this.go!.to, via: this.go!.via }; break;
      case 'RailGrinding': { const o = this.on!; this.state = { ...B, k, rail: o.rail.id, s: o.s, dir: o.dir, trick: o.trick, side: o.side, from: o.from }; break; }
      case 'Manualing': this.state = { ...B, k, trick: this.trick, end: M.endOf(this.trick) }; break;
      case 'WallRiding': this.state = { ...B, k, normal: this.wall, side: this.wallSide() }; break;
      case 'LipStall': this.state = { ...B, k, ramp: this.ramp!, s: this.lip, trick: this.trick }; break;
      case 'Bailed': this.state = { ...B, k, why: this.why, upAt: this.upAt }; break;
      default: this.state = { ...B, k: 'OffBoardLocomotion', ground: true, runOut: null };
    }
  }
}
const tuple = (v: { x: number; y: number; z: number }): Vec3 => [v.x, v.y, v.z];
/** How steeply a surface climbs, as a level vector: dot it with a level speed to get the climb. */
const slopeOf = (n: Vec3): Vec3 => n[1] > .05 ? [-n[0] / n[1], 0, -n[2] / n[1]] : [0, 0, 0];
/** Walls have no id, so a trick on one names the 4 m patch it was done on. */
const place = (p: Vec3) => `wall:${Math.round(p[0] / 4)}:${Math.round(p[2] / 4)}`;
const inLip = (r: RampData, L: Lip, v: number, t: number) => { let n = 0; for (let i = 0; i + 5 < r.lip.length; i += 3) n += Math.hypot(r.lip[i + 3] - r.lip[i], r.lip[i + 5] - r.lip[i + 2]); const s = L.s + v * t; return s > .2 && s < n - .2; };
/** The closest place on a rail, by its points first and then between them. */
function nearest(g: GrindSpline, at: Vec3) {
  const n = Math.max(8, Math.min(120, Math.ceil(g.length / .5))); let bu = 0, bd = Infinity; const D = (u: number) => { const p = g.curve.getPointAt(clamp(u, 0, 1)); return (p.x - at[0]) ** 2 + (p.y - at[1]) ** 2 + (p.z - at[2]) ** 2; };
  for (let i = 0; i <= n; i++) { const d = D(i / n); if (d < bd) { bd = d; bu = i / n; } } let w = 1 / n; for (let i = 0; i < 12; i++) { w /= 2; for (const u of [bu - w, bu + w]) if (u >= 0 && u <= 1) { const d = D(u); if (d < bd) { bd = d; bu = u; } } }
  return { s: bu * g.length, p: tuple(g.curve.getPointAt(bu)), t: tuple(g.curve.getTangentAt(bu)) };
}
export const makeRider: MakeRider = (space, rules, setup) => new Board(space, rules, setup);
