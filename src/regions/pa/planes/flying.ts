/** Small planes to fly, two at the airport and one at Lawson Airpark, and helicopters at the hospital and the airport, free to borrow. This puts the player in one, reads the controls, stops the plane at what it meets, and sets them down again.
 *  How it flies is flight.ts (heli.ts for helicopters), how it looks models.ts, and who rides along riders.ts. Each player borrows their own: a plane somebody takes still stands at the field for everybody else. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, clamp, damp, lerp } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import type { Prompt } from '../../../game/game';
import type { Ride } from '../../../vehicles/vehicles';
import { CG, grp } from '../../../world/world';
import type { Mark } from '../town';
import { FLEET, FLYERS, STANDS, WIRE_BANK, feet, field, fly, homeward, isCopter, isPlane, past, slowest, type Flight, type Ground, type PlaneId, type Stand, type Touch } from './flight';
import { HIT, hover } from './heli';
import { jumping } from './jumping';
import { parked, spin } from './models';
import { SEATS, sitUp } from './riders';

/** Metres: how near to a plane you can board it, how far off one is drawn, how near one is solid, and how far off a plane left somewhere has gone back by itself. */
const BOARD = 2.4, SEEN = 900, SOLID = 120, GONE = 600;
interface Spot { x: number; y: number; z: number; yaw: number }
interface Standing { s: Stand; at: Spot; home: Spot; g?: THREE.Group; col?: RAPIER.Collider; out: boolean }
const V = THREE.Vector3, Q = new THREE.Quaternion(), E = new THREE.Euler();

class Flying {
  list: Standing[] = []; private mine?: Standing; private f: Flight = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, bank: 0, path: 0, v: 0, gas: 0, ground: true };
  private airT = 0; private soft = false; private softT = 0; private said = new Set<string>(); private down: { n?: string; sink: number } | null = null; private hint = 0; private bumpT = 0; private lookT = 0; private cp = 0; private wide = false; private jump = false;
  /** The paid jobs (errands.ts): what they add to the prompts in a plane, and what they hear of its landings (m/s down) and crashes. */
  job?: { prompts(L: Prompt[]): void; down(sink: number): void; crash(): void };
  private T = (x: number, z: number) => G.world.T.at(x, z);
  private at: Ground = (x, z) => { const y = this.T(x, z), sea = G.world.meta.lake; return y < sea - .05 ? { y: sea, wet: true } : { y, wet: false, soft: this.soft }; };
  /** For a helicopter, which can stand on a flat roof or a pier too. */
  private pad: Ground = (x, z) => { const g = this.at(x, z), y = this.f.y + 1.2; if (y < g.y) return g; const h = G.phys.castRay(new G.R.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 90, true, undefined, grp(CG.CHAR, CG.BUILD)), top = h ? y - h.timeOfImpact : -99; return top > g.y + .3 ? { y: top, wet: false } : g; };
  /** The floor to stand on near a height: the ground, or a roof the helicopter landed on. */
  under(x: number, y: number, z: number) { const g = this.T(x, z), h = y > g + .5 ? G.phys.castRay(new G.R.Ray({ x, y: y + 1.5, z }, { x: 0, y: -1, z: 0 }), 4, true, undefined, grp(CG.CHAR, CG.BUILD)) : null; return h ? Math.max(g, y + 1.5 - h.timeOfImpact) : g; }
  /** The plane the player is in. */
  get cur(): Ride | undefined { const c = G.veh?.cur; return c?.kind === 'plane' ? c : undefined; }
  /** In the air, where nothing on the ground is within reach. */
  get aloft() { return !!this.cur && !this.f.ground; }

  init() { if (REGION.id !== 'pa') return; for (const s of STANDS) { const home = { x: s.x, y: this.T(s.x, s.z), z: s.z, yaw: s.yaw }; this.list.push({ s, home, at: { ...home }, out: false }); } }

  // ---------------- getting in
  /** What the ride key does next to a plane. */
  offer(): { label: string; go: () => void } | null {
    const p = G.player.p; let best = BOARD, m: Standing | undefined; for (const q of this.list) { if (q.out || Math.abs(p.y - q.at.y) > 2.5) continue; const dx = p.x - q.at.x, dz = p.z - q.at.z, s = Math.sin(q.at.yaw), c = Math.cos(q.at.yaw), d = Math.hypot(Math.max(0, Math.abs(dx * s + dz * c) - 3.2), Math.max(0, Math.abs(dx * c - dz * s) - .6)); if (d < best) { best = d; m = q; } }
    return m ? { label: `Fly the ${FLYERS[m.s.type].n}`, go: () => this.board(m!) } : null;
  }
  board(m: Standing) {
    m.out = true; if (m.g) m.g.visible = false; this.solid(m, false); this.mine = m; const { x, z, yaw } = m.at; G.veh.enter(m.s.type, '#ffffff', x, z, yaw); const r = this.cur; if (!r) { m.out = false; this.mine = undefined; return; }
    const copter = isCopter(m.s.type); this.f = { x, y: Math.max(m.at.y, this.T(x, z)), z, yaw, pitch: 0, bank: 0, path: 0, v: 0, gas: 0, ground: true }; this.airT = 0; this.down = null; this.hint = 0; this.wide = false; G.player.col.setEnabled(false); G.player.hideBody = !copter; G.player.cy = yaw + Math.PI; G.player.cp = this.cp = .16; r.camH = 2.1; r.camD = 11.5; r.seat = new V(); G.snd.ui('found'); this.place(r, 0);
    if (copter) this.once('hgo', this.copterKeys(), 'Helicopter'); else this.once('go', this.keys()); }
  private once(k: string, t: string, head = 'Flying') { if (this.said.has(k)) return; this.said.add(k); G.ui.toast(t, 'note', head); }
  /** How to fly, in the words of what the player holds. */
  private keys() {
    const I = G.input, K = (a: Parameters<typeof I.label>[0]) => I.label(a); if (I.mode === 'pad') return 'Right trigger for power, left trigger to slow down. The left stick banks, and pulling it back lifts the nose.'; if (I.mode === 'touch') return 'Gas for power, Brake to slow down. The stick banks, and Up and Down move the nose.';
    return `${K('fwd')} for power, ${K('back')} to slow down and brake, ${K('left')} and ${K('right')} to turn. ${K('jump')} lifts the nose, ${K('crouch')} lowers it. Let go and it flies level.`;
  }

  private copterKeys() {
    const I = G.input, K = (a: Parameters<typeof I.label>[0]) => I.label(a), end = ' Let go and it stops and hangs in the air. Friends can ride along.'; if (I.mode === 'pad') return `Right trigger goes up, left trigger down. The left stick goes ahead, back and round.${end}`; if (I.mode === 'touch') return `Hold Up to lift off, Down to land. Ahead and Back to go, the stick to turn.${end}`;
    return `Hold ${K('jump')} to lift off, ${K('crouch')} to come down. ${K('fwd')} goes ahead, ${K('back')} back, ${K('left')} and ${K('right')} turn.${end}`;
  }

  // ---------------- flying
  /** One frame at the controls, instead of a car's. */
  step(r: Ride, dt: number, hold: boolean) {
    if (!isPlane(r.type) || dt <= 0) return; const f = this.f, p = FLYERS[r.type], I = G.input, P = G.player, off = P.frozen || hold, on = (a: Parameters<typeof I.held>[0]) => !off && I.held(a) ? 1 : 0, was = f.ground;
    const c = { gas: clamp(on('fwd') - on('back') + (off ? 0 : I.pad.rt - I.pad.lt), -1, 1), turn: clamp(on('right') - on('left') + (off ? 0 : I.pad.x), -1, 1), lift: clamp(on('jump') - on('crouch') + (off ? 0 : I.pad.y), -1, 1) }; if (!off) { I.consume('jump'); I.consume('crouch'); }
    if (p.rotor && !off && I.mode !== 'touch') { c.gas = clamp(on('fwd') - on('back') - I.pad.y, -1, 1); c.lift = clamp(on('jump') - on('crouch') + I.pad.rt - I.pad.lt, -1, 1); } // the sticks of a helicopter; on a touch screen the pedals go ahead and back
    if (off && f.ground) c.gas = -1; // nobody at the controls: it stops rather than rolling off, but in the air it flies on
    if (!f.ground && past(f.x, f.z)) { c.turn = homeward(f); if (!this.wide) { this.wide = true; G.ui.toast('That is as far as the map goes. Turning back toward town.', 'note', 'Flying'); } } else if (!past(f.x, f.z)) this.wide = false;
    if (f.ground && (this.softT -= dt) < 0) { this.softT = .3; this.soft = P.surface() !== 'hard'; }
    const n = Math.max(1, Math.ceil(dt / .017)), h = dt / n; let t: Touch = {};
    if (p.rotor) t = this.lift(c, n, h); else for (let i = 0; i < n; i++) { const o = { x: f.x, y: f.y, z: f.z }; t = fly(f, p, c, this.at, h); if (!t.crash && this.hits(p.half, p.L, r.type === 'lowwing')) { if (!f.ground || Math.abs(f.v) > 9) t.crash = 'ground'; else { Object.assign(f, o); this.bump(Math.abs(f.v)); f.v *= -.2; } } if (t.crash || t.down !== undefined) break; }
    r.pos.set(f.x, f.y, f.z); r.yaw = f.yaw; r.speed = f.v; P.yaw = f.yaw; P.speed = Math.abs(f.v); if (t.crash) { this.wreck(r, t.crash); return; }
    if (t.down !== undefined) { P.shake = Math.max(P.shake, clamp(t.down / 8, .06, .5)); G.snd.skid(clamp(.3 + t.down / 8, 0, 1)); if (this.airT > 8) this.down = { n: field(f.x, f.z), sink: t.down }; this.job?.down(t.down); } else G.snd.skid(0);
    if (p.rotor) { if (f.ground) { this.landed(); this.airT = 0; } else { this.airT += dt; if (t.steep) this.once('steep', 'Too steep to land here. Find somewhere flatter.', 'Helicopter'); } }
    else if (!f.ground) { this.airT += dt; if (was) this.once('up', `You are flying. Ease off with ${I.mode === 'pad' ? 'the left trigger' : I.mode === 'touch' ? 'Brake' : I.label('back')} and come in low and slow to land: any runway will do, and so will a flat field.`); if (f.v < slowest(p, f.bank) * 1.04) { P.shake = Math.max(P.shake, .07); if (this.T(f.x, f.z) < f.y - 15) this.once('slow', 'Too slow to stay up. Add power.'); } }
    else { if (f.v < 12) { this.landed(); this.airT = 0; } if (f.v > 4) G.veh.scare(r); if (f.v > p.stall && !this.airT && (this.hint += dt) > .4) this.once('lift', I.mode === 'pad' ? 'Fast enough. Pull the stick back.' : I.mode === 'touch' ? 'Fast enough. Hold Up.' : `Fast enough. Hold ${I.label('jump')}.`); }
    if (p.rotor) G.snd.engine(900 + f.gas * 900, .1 + f.gas * .5, .9); else G.snd.engine(1000 + f.gas * 1500 + f.v * 6, .12 + f.gas * .6, .8); this.look(r, dt); this.place(r, dt);
  }
  /** A helicopter's steps. Slow against a wall it only bumps; fast it is a crash. */
  private lift(c: { gas: number; turn: number; lift: number }, n: number, h: number): Touch {
    const f = this.f; let t: Touch = {}; for (let i = 0; i < n; i++) {
      const o = { ...f }; t = hover(f, c, this.pad, h); if (t.crash) break; if (this.bodyHits() && (f.x !== o.x || f.y !== o.y || f.z !== o.z || f.yaw !== o.yaw)) {
        if (Math.abs(f.go ?? 0) > HIT) { t = { crash: 'ground' }; break; } const v = Math.hypot(f.go ?? 0, f.up ?? 0), now = { ...f }; Object.assign(f, o); if (this.bodyHits()) Object.assign(f, now); /* already in it: let it out */ else { t = {}; this.bump(v); f.go = -(f.go ?? 0) * .25; f.up = (f.up ?? 0) < 0 ? 0 : Math.min(f.up ?? 0, 0); f.spin = 0; if (c.lift < 0 && v < 3) this.once('under', 'Something is in the way down there. Try a clear spot.', 'Helicopter'); } }
      if (t.down !== undefined) break; }
    return t;
  }
  private landed() {
    const d = this.down; if (!d) return; this.down = null; const how = d.sink < 1.3 ? 'Smooth as glass.' : d.sink < 3 ? 'A good one.' : 'Firm, but everybody walks away.'; G.ui.toast(`${how} ${feet(d.sink * 60)} feet a minute at the end.`, 'note', d.n ? `Landed at ${d.n}` : 'Landed');
  }
  /** The camera leans with the nose until the player moves it, and again a while after. */
  private look(r: Ride, dt: number) { const P = G.player; if (Math.abs(P.cp - this.cp) > .004) this.lookT = 1.6; this.lookT -= dt; if (this.lookT < 0 && !G.input.rmb) P.cp = lerp(P.cp, P.first ? -this.f.pitch : .16 - this.f.path * .7, damp(2, dt)); this.cp = P.cp; r.fov = 0; }
  private place(r: Ride, dt: number) {
    const f = this.f, P = G.player, g = r.group; P.carry(f.x, f.y, f.z); P.ground = f.ground; const air = f.ground ? 0 : 1, t = G.t; r.pos.set(f.x, f.y, f.z);
    // on its wheels it follows the slope of the ground
    const s = Math.sin(f.yaw), c = Math.cos(f.yaw), rise = air || f.y > this.T(f.x, f.z) + .3 ? 0 : Math.atan2(this.T(f.x + s * 2, f.z + c * 2) - this.T(f.x - s * 2, f.z - c * 2), 4), jolt = air ? 0 : Math.min(1, Math.abs(f.v) / 20) * (this.soft ? .02 : .006);
    g.position.set(f.x, f.y + Math.abs(Math.sin(t * 31)) * jolt, f.z); g.rotation.set(-f.pitch - rise + Math.sin(t * 1.3) * .006 * air, f.yaw, f.bank + Math.sin(t * .9) * .01 * air, 'YXZ'); g.updateWorldMatrix(true, false); spin(r.type as PlaneId, g, .15 + f.gas * .85, dt);
    if (isCopter(r.type)) sitUp(P.person, g, SEATS[0]);
    if (r.seat) { r.seat.set(...FLYERS[r.type as PlaneId].eye); g.localToWorld(r.seat); r.seat.y -= .62; }
  }

  // ---------------- what stops it
  /** What a helicopter runs into: its cabin and tail anything, its rotor only buildings, so that it fits between trees and lamps. */
  private bodyHits() {
    const f = this.f, all = grp(CG.CHAR, CG.BUILD | CG.PROP | CG.CAR), v = new V(), box = (y: number, z: number, a: number, b: number, c: number, w: number) => { v.set(0, y, z).applyQuaternion(Q); return !!G.phys.intersectionWithShape({ x: f.x + v.x, y: f.y + v.y, z: f.z + v.z }, Q, new G.R.Cuboid(a, b, c), undefined, w); }; Q.setFromEuler(E.set(-f.pitch, f.yaw, f.bank, 'YXZ'));
    return box(1.6, .2, .7, .6, 1.7, all) || box(1.9, -3.4, .15, .25, 1.8, all) || box(3, 0, 3.1, .08, 3.1, grp(CG.CHAR, CG.BUILD)) || this.trees(1.4);
  }
  private trees(r: number) { const f = this.f; if (f.y - this.T(f.x, f.z) > 45) return false; const t = G.world.chunkOf(f.x, f.z)?.data.t; if (t) for (let i = 0; i < t.length; i += 5) if (Math.abs(t[i] - f.x) < r && Math.abs(t[i + 1] - f.z) < r && f.y < this.T(t[i], t[i + 1]) + Math.min(38, t[i + 2]) * .85) return true; return false; }
  private hits(half: number, L: number, low: boolean) {
    const f = this.f, only = grp(CG.CHAR, CG.BUILD | CG.PROP | CG.CAR), at = (y: number, z: number) => { const v = new V(0, y, z).applyQuaternion(Q); return { x: f.x + v.x, y: f.y + v.y, z: f.z + v.z }; }; Q.setFromEuler(E.set(-f.pitch, f.yaw, f.bank, 'YXZ'));
    if (G.phys.intersectionWithShape(at(1.45, -.9), Q, new G.R.Cuboid(.5, .55, L / 2 - .3), undefined, only) || G.phys.intersectionWithShape(at(low ? .95 : 2.28, .4), Q, new G.R.Cuboid(half - .2, .1, .6), undefined, only)) return true;
    return this.trees(1.8);
  }
  private bump(v: number) { if (v < .6 || G.t - this.bumpT < .6) return; this.bumpT = G.t; G.snd.crash(clamp(v / 14, .08, .4)); G.player.shake = Math.max(G.player.shake, .15); }
  /** The end of a flight that went wrong: nobody is hurt, and the plane is back at its field as good as new. */
  private wreck(r: Ride, how: 'water' | 'ground') {
    const m = this.mine; if (how === 'water') G.snd.shore('splash', 1); else G.snd.crash(1); this.down = null; if (m) m.at = { ...m.home }; this.f.ground = false; G.veh.leave(true); G.player.shake = .9;
    G.ui.toast(how === 'water' ? `Planes do not float. Somebody towed you and this one back to ${m?.s.n ?? 'the field'}.` : `That was not a landing. You are fine, and so is the ${isCopter(r.type) ? 'helicopter' : 'plane'}: both of you are back at ${m?.s.n ?? 'the field'}.`, 'warn'); this.job?.crash(); void r;
  }

  /** The server put the player back a little (a slow line, mostly). In the air the plane goes along: dropping them out of it up there would only bring more of the same. */
  moved(x: number, y: number, z: number) { if (!this.aloft) return false; Object.assign(this.f, { x, y, z }); return true; }

  // ---------------- getting out
  /** A clear place to stand beside something that stands at q. null: there is none. */
  beside(q: Spot, W: [number, number][]) { return W.map(([k, b]) => ({ x: q.x + Math.cos(q.yaw) * k + Math.sin(q.yaw) * b, z: q.z - Math.sin(q.yaw) * k + Math.cos(q.yaw) * b })).map(a => ({ ...a, y: this.under(a.x, q.y, a.z) })).find(a => Math.abs(a.y - q.y) < 1.2 && !G.phys.intersectionWithShape({ x: a.x, y: a.y + 1.05, z: a.z }, { x: 0, y: 0, z: 0, w: 1 }, new G.R.Capsule(.5, .3), undefined, grp(CG.CHAR, CG.BUILD | CG.PROP | CG.CAR))) ?? null; }
  /** Before the ride is taken apart: false keeps the player aboard. A forced leave (a teleport, a race) always works. */
  mayLeave(force: boolean) {
    if (force || this.jump) return true; const f = this.f; if (!f.ground) { G.ui.toast('Land first.', 'note'); return false; } if (Math.abs(f.v) > 2) { G.ui.toast('Stop first.', 'note'); return false; }
    if (G.world.outside(f.x, f.z)) { G.ui.toast('There is no way home on foot from here. Fly back toward town.', 'note'); return false; } return true;
  }
  /** Out of the door in the air. The plane flies home by itself. */
  private bail() { this.jump = true; G.veh.leave(); this.jump = false; }
  /** After it: the player stands beside the plane, which waits where it is. Out of the air, both are back at its field. */
  ashore(r: Ride) {
    const m = this.mine, P = G.player, f = this.f; this.mine = undefined; this.down = null; G.snd.skid(0); if (m) { m.out = false; m.at = f.ground && !G.world.outside(f.x, f.z) ? { x: f.x, y: f.y, z: f.z, yaw: f.yaw } : { ...m.home }; } P.person.root.rotation.set(0, f.yaw, 0);
    if (this.jump) { jumping.begin(f.x, f.y, f.z, f.yaw, Math.cos(f.path) * f.v, Math.sin(f.path) * f.v); return; }
    const q = m?.at ?? { x: r.pos.x, y: this.T(r.pos.x, r.pos.z), z: r.pos.z, yaw: r.yaw }, s = this.beside(q, [[1.7, .2], [-1.7, .2], [1.7, -2.5], [-1.7, -2.5], [0, 4.6]]) ?? { x: q.x + Math.cos(q.yaw) * 1.7, y: 0, z: q.z - Math.sin(q.yaw) * 1.7 }; P.teleport(s.x, s.y || (isCopter(r.type) ? this.under(s.x, q.y, s.z) : this.T(s.x, s.z)), s.z, q.yaw);
  }
  /** Over the map's edge a plane keeps flying; it turns itself round further out (homeward). */
  free() { return !!this.cur; }

  // ---------------- every frame
  aboard(L: Prompt[]) { this.job?.prompts(L); if (this.f.ground && Math.abs(this.f.v) < 2) L.push({ label: 'Get out', go: () => G.veh.leave(), d: 9, key: 'ride' }); if (!this.f.ground) jumping.offer(this.f.x, this.f.y, this.f.z, () => this.bail(), L); }
  /** Height and throttle, beside the speed. */
  dial(mph: boolean) { if (!this.cur) return ''; const f = this.f, h = f.y - G.world.meta.lake; return `${f.ground ? '' : ` · ${mph ? `${feet(h).toLocaleString('en-US')} ft` : `${Math.round(h / 5) * 5} m`}`}${isCopter(this.cur.type) ? '' : ` · power ${Math.round(f.gas * 20) * 5}%`}`; }
  private solid(m: Standing, on: boolean) {
    if (on === !!m.col) return; if (!on) { G.phys.removeCollider(m.col!, false); m.col = undefined; return; } const a = m.at.yaw;
    m.col = G.phys.createCollider(G.R.ColliderDesc.cuboid(.6, 1.1, 3.6).setTranslation(m.at.x - Math.sin(a) * .9, m.at.y + 1.1, m.at.z - Math.cos(a) * .9).setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }).setCollisionGroups(grp(CG.PROP, 0xffff)));
  }
  update(_dt: number) {
    if (REGION.id !== 'pa') return; const c = G.cam.position, p = G.player.p; if (this.aloft) jumping.watch();
    for (const m of this.list) {
      const d = Math.hypot(p.x - m.at.x, p.z - m.at.z); if (!m.out && (m.at.x !== m.home.x || m.at.z !== m.home.z) && d > GONE) { this.solid(m, false); m.at = { ...m.home }; continue; }
      this.solid(m, !m.out && d < SOLID && Math.hypot(p.x - m.at.x, p.z - m.at.z) > .1); const near = !m.out && Math.hypot(c.x - m.at.x, c.z - m.at.z) < SEEN; if (!near) { if (m.g) m.g.visible = false; continue; }
      if (!m.g) { m.g = parked(m.s.type); m.g.name = 'plane:' + m.s.id; G.scene.add(m.g); } m.g.visible = true; const s = Math.sin(m.at.yaw), k = Math.cos(m.at.yaw), rise = m.at.y > this.T(m.at.x, m.at.z) + .3 ? 0 : Math.atan2(this.T(m.at.x + s * 2, m.at.z + k * 2) - this.T(m.at.x - s * 2, m.at.z - k * 2), 4); m.g.position.set(m.at.x, m.at.y, m.at.z); m.g.rotation.set(-rise, m.at.yaw, 0, 'YXZ');
    }
  }
  marks(): Mark[] { const seen = new Set<string>(), name = (m: Standing) => `${isCopter(m.s.type) ? 'Helicopter' : 'Planes'} to fly: ${m.s.n}`; return this.list.filter(m => !m.out && !seen.has(name(m)) && seen.add(name(m))).map(m => ({ x: m.home.x, z: m.home.z, n: name(m), c: '#7fd0ff' })); }
  wire(r: Ride) { const g = r.group; return { y: g.position.y, lean: -g.rotation.z * WIRE_BANK, pitch: g.rotation.x, push: this.f.gas, trick: 0, flip: 0, car: Math.max(0, FLEET.indexOf(r.type as PlaneId)), paint: 0 }; }
  /** For tests: how the plane is moving. */
  get going() { return this.f; }
}
export const planes = new Flying();
