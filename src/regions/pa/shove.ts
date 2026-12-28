/** Cars that give way when they are hit. The player's car, parked cars and traffic trade momentum (crash.ts): the struck car slides, spins, hits what is behind it and comes to rest.
 *  A parked car stays where it was pushed until nobody is near; traffic waits a moment, then steers back to its lane. Buses on a timetable and walls do not move.
 *  Like all traffic it is local to each player. Used outside the campus only: vehicles.ts makes one there, drive.ts asks it what a hit does to the player's car. */
import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { G, angDiff, clamp, damp, emit, lerp } from '../../core/ctx';
import { CG, grp } from '../../world/world';
import { CARS, PAINT } from '../../vehicles/models';
import { skids } from '../../vehicles/skid';
import { push, type Box } from '../../vehicles/hit';
import type { Ride } from '../../vehicles/vehicles';
import { loose, under } from './slick';
import { HOLD, collide, slide, strike, weight, type Body } from './crash';

export interface Parked { x: number; y: number; z: number; rot: number; type: string; color: number; gone?: boolean; own?: string; col?: RAPIER.Collider; /** Drawn by the bus models (commandeer.ts), not with the parked cars. */ seen?: boolean }
export interface Moving { type: string; color: number; p: THREE.Vector3; yaw: number; pitch: number; tilt?: number; v: number; s: number; roll: number; col?: RAPIER.Collider; loose?: Loose }
export type Solid = Box & { car?: Moving; park?: Parked };
/** What the vehicles hand over: their parked cars by chunk, and how to redraw them; where a car's lane is. */
export interface Host {
  parked: Map<string, Parked[]>; sync(key: string): void; box(type: string, x: number, y: number, z: number, rot: number): RAPIER.Collider; solids(x: number, z: number, r: number, skip?: object): Solid[];
  spare(type: string, color: string): { g: THREE.Group; free: () => void }; /** Lets go of a junction it was crossing. */ unlock(c: Moving): void;
  /** Puts the car at the nearest place along its street, and says where the lane is m metres further on. */ nearest(c: Moving): void; lane(c: Moving, m: number): { x: number; z: number; yaw: number };
}
export interface Loose extends Body { id: string; type: string; car?: Moving; park?: Parked; /** The model of a parked car on the move. */ show?: { g: THREE.Group; free: () => void }; col?: RAPIER.Collider; pitch: number; tilt: number; lean: number; roll: number; /** Seconds at rest, then seconds spent getting back to the lane. */ still: number; back: number; go: number; /** Seconds left of reversing out of a tight spot. */ rev: number; /** Seconds since the last real blow: a driver needs a moment to find the brake. */ since: number }
interface Moved { c: Parked; x: number; y: number; z: number; rot: number; key: string; t: number }

/** The player's car is a little heavier than it looks, so that it is the one doing the pushing. */ const HEFT = 1.35;
/** A car that cannot find its way back in this many seconds stands where it is, like a breakdown, until nobody is looking. */ const GIVE_UP = 14;
/** Seconds before a driver who was hit brakes, and how a car slows until then, m/s². */ const REACT = .6, ROLL = .6; /** A blow that leaves the player's car turning (rad/s) or going sideways (m/s) this much has thrown it: from then on it slides on its tyres until they hold again. */ const THROWN = [1.5, 6]; /** Somebody at the wheel catches a slide better than a car left to itself. */ const KEEN = 1.3; /** Never longer than this, in seconds. */ const LONGEST = 3.5;
const MOST = 14, PAUSE = 1.6, KEEP = 30, FAR = 60, keyOf = (x: number, z: number) => Math.floor(x / 128) + '_' + Math.floor(z / 128);

export class Shove {
  private loose: Loose[] = []; private moved: Moved[] = []; private n = 0; private quiet = 0; private ride?: Ride; /** How fast the player's car goes sideways: thrown by a blow, or sliding on a slick road (slick.ts, which also lets the tyres catch it). */ side = 0; private spin = 0; /** Seconds the player's car has been out of control after a blow, 0 when it drives as usual. */ private out = 0; private had = 0; private was = 0; /** How hard a patrol car was hit (police/papd.ts). */ private cop = 0;
  constructor(private h: Host) {}
  /** Cars pushed out of their spaces, for traffic to stop behind. */
  get strewn(): readonly { x: number; z: number }[] { return [...this.loose.filter(b => b.park), ...this.moved.filter(m => !m.c.gone).map(m => m.c)]; }
  /** Is the player's car out of control after a blow? */ get thrown() { return this.out > 0; }
  /** Settles every car at once: the secret car is about to send them flying. */
  settle() { for (const b of [...this.loose]) if (b.park) this.rest(b); }

  // ---------------- the player's car
  /** Drives the player's car into whatever is in its way. Takes the cars that can be pushed out of near, changes the ride's speed and heading, and returns how far it goes along its nose and how far it is thrown sideways. */
  ram(r: Ride, me: Box, f: THREE.Vector3, go: number, turn: number, near: Solid[], dt: number) {
    if (this.ride !== r) { this.ride = r; this.side = this.spin = this.out = 0; } if (this.out) { turn = this.whirl(r, turn, f, dt); me.yaw = r.yaw; }
    const own: Body = { ...me, vx: f.x * r.speed + f.z * this.side, vz: f.z * r.speed - f.x * this.side, spin: turn + this.spin, m: weight(r.type, me.l * 2, me.w * 2) * HEFT }, L: { o: Solid; b?: Loose }[] = [];
    for (let i = near.length - 1; i >= 0; i--) { const o = near[i]; if (o.car || o.park) { L.push({ o, b: o.car?.loose }); near.splice(i, 1); } } for (const b of this.loose) if (b.park && Math.abs(b.x - me.x) < 16 && Math.abs(b.z - me.z) < 16) L.push({ o: b, b });
    const n = Math.max(1, Math.ceil(Math.abs(go) / .25)), room = Math.abs(go), out = { x: 0, z: 0 }; let at = 0, hard = 0, hx = 0, hz = 0, hit = false;
    for (let i = 0; i < n; i++) {
      at = clamp(at + (hit ? (own.vx * f.x + own.vz * f.z) * dt : go) / n, -room, room); own.x = me.x + f.x * at; own.z = me.z + f.z * at;
      for (const q of L) { if (!push(own, q.b ?? q.o)) continue; const b = q.b ?? this.body(q.o), k = collide(own, b); if (!k || k.v < .05) continue; hit = true; q.b ??= this.wake(q.o, b); if (q.b) { q.b.vx = b.vx; q.b.vz = b.vz; q.b.spin = b.spin; this.jolt(q.b, k.x / k.d * k.v, k.z / k.d * k.v); } if (q.o.car?.type === 'police' && k.v > 1) this.cop = Math.max(this.cop, k.v); if (k.v > hard) { hard = k.v; [hx, hz] = k.at; } }
    }
    // whatever still overlaps is moved out: the pushed car if it has room, otherwise the player's
    for (const q of L) { const p = push(q.b ?? q.o, own); if (!p) continue; const k = q.b ? this.nudge(q.b, p.x, p.z) : 0; out.x -= p.x * (1 - k); out.z -= p.z * (1 - k); }
    if (hit) this.struck(r, own, f, turn);
    out.x += f.z * this.side * dt; out.z -= f.x * this.side * dt; if (!this.out) { this.swing(r, this.spin * dt); this.spin *= 1 - damp(4.5, dt); } this.had = r.speed; this.was = this.side;
    if (this.cop && dt) { emit('crime', { k: this.cop > 4 ? 'smash' : 'tap', x: me.x, z: me.z }); this.cop = 0; }
    if (hard > 1.5) { this.bang(hx, me.y, hz, hard, true); G.player.shake = Math.max(G.player.shake, Math.min(.6, hard / 25)); }
    return { go: at, out, slip: Math.hypot(out.x, out.z) };
  }
  /** What a blow leaves the player's car with. */
  private struck(r: Ride, own: Body, f: { x: number; z: number }, turn: number) {
    r.speed = own.vx * f.x + own.vz * f.z; const side = own.vx * f.z - own.vz * f.x, spin = own.spin - turn, most = this.out ? 30 : 9; this.side = clamp(side, -most, most); this.spin = clamp(spin, -4.5, 4.5);
    if (!this.out && Math.hypot(r.speed, side) > 4 && (Math.abs(spin) > THROWN[0] || Math.abs(side) > THROWN[1])) this.out = 1e-3; else if (!this.out) this.spin = clamp(spin, -2.6, 2.6);
  }
  /** Turns the nose without turning the way the car is going. */
  private swing(r: Ride, a: number) { const c = Math.cos(a), s = Math.sin(a), v = r.speed; r.yaw += a; r.speed = v * c + this.side * s; this.side = this.side * c - v * s; }
  /** The player's car while it is thrown: its tyres, and the front wheels where the player holds them, bring it back. The pedals do nothing but brake. Returns how fast it turns by its wheels alone: not at all. */
  private whirl(r: Ride, turn: number, f: THREE.Vector3, dt: number) {
    const c = CARS[r.type], wall = Math.abs(this.had) > 3 && Math.abs(r.speed) < Math.abs(this.had) * .5; this.out += dt; if (wall || !G.player.ground || this.out > LONGEST) { this.out = 0; return turn; }
    const v = Math.abs(r.speed), braked = Math.abs(this.had) - v > 9 * dt, wheel = v > 1 ? clamp(Math.atan(turn * Math.max(2, c.len * .6) / r.speed), -.5, .5) : 0, b: Body = { x: 0, y: 0, z: 0, yaw: r.yaw - turn * dt, l: c.len / 2, w: c.w / 2, vx: f.x * this.had + f.z * this.was, vz: f.z * this.had - f.x * this.was, spin: this.spin, m: weight(r.type, c.len, c.w) };
    const n = Math.max(1, Math.ceil(dt * 60)), k = loose(under(r.pos.x, r.pos.z)); for (let i = 0; i < n; i++) slide(b, dt / n, k * KEEN, braked ? HOLD.brake * 1.5 : 1.2, wheel);
    r.yaw = b.yaw; f.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)); r.speed = b.vx * f.x + b.vz * f.z; this.side = b.vx * f.z - b.vz * f.x; this.spin = b.spin; if (Math.abs(this.spin) < .45 && Math.abs(this.side) < 1.2) { this.out = 0; this.spin = 0; } return 0;
  }
  /** Another car that moves by its own rules, a patrol car in a chase, runs into the player's car. Changes both and returns how fast they met, 0 when they do not touch or part already. */
  rammed(r: Ride, by: Body): number {
    const c = CARS[r.type]; if (this.ride !== r) { this.ride = r; this.side = this.spin = this.out = 0; } const f = { x: Math.sin(r.yaw), z: Math.cos(r.yaw) }, own: Body = { x: r.pos.x, y: r.pos.y, z: r.pos.z, yaw: r.yaw, l: c.len / 2, w: c.w / 2, vx: f.x * r.speed + f.z * this.side, vz: f.z * r.speed - f.x * this.side, spin: this.spin, m: weight(r.type, c.len, c.w) }, k = collide(own, by); if (!k || !k.v) return 0;
    this.struck(r, own, f, 0); this.had = r.speed; this.was = this.side; if (k.v > 1.5) { this.bang(k.at[0], r.pos.y, k.at[1], k.v, true); G.player.shake = Math.max(G.player.shake, Math.min(.6, k.v / 25)); } return k.v;
  }
  /** The player's car slid sideways into a wall that pushed it back by this much. */
  scrape(back: number) { const v = Math.abs(this.side); if (v < 1 || back * this.side >= 0) return; this.side *= -.2; if (v > 1.5) { this.bang(G.player.p.x, G.player.p.y, G.player.p.z, v, true); G.player.shake = Math.max(G.player.shake, Math.min(.4, v / 25)); } }
  private bang(x: number, y: number, z: number, v: number, mine = false) {
    if (this.quiet > 0 && !mine || this.quiet > .1) return; this.quiet = .25; const P = G.player.p, d = mine ? 0 : Math.hypot(x - P.x, z - P.z); if (d < 70) G.snd.crash(clamp(v / 15, .12, 1) * (1 - d / 70));
    const k = clamp((v - 3) / 22, 0, .7); if (k > 0) { G.veh.smash.burst(x, y + .6, z, new THREE.Vector3(), v * .6, k); if (v > 6) G.crowd.scare(x, z, 6, 0); }
  }

  // ---------------- cars on the loose
  private body(o: Solid): Body { const c = o.car, type = c?.type ?? o.park!.type, s = CARS[type], v = c ? c.v : 0; return { x: o.x, y: o.y, z: o.z, yaw: o.yaw, l: s.len / 2, w: s.w / 2, vx: Math.sin(o.yaw) * v, vz: Math.cos(o.yaw) * v, spin: 0, m: weight(type, s.len, s.w) }; }
  /** Takes a struck car out of its lane or its space. */
  private wake(o: Solid, b: Body): Loose | undefined {
    if (this.loose.length >= MOST) { const i = this.loose.findIndex(q => q.park); if (i < 0) return undefined; this.rest(this.loose[i]); }
    const c = o.car, p = o.park, q: Loose = { ...b, id: 'shove' + this.n++, type: c?.type ?? p!.type, car: c, park: p, pitch: c?.pitch ?? 0, tilt: 0, lean: 0, roll: c?.roll ?? 0, still: 0, back: 0, go: 0, rev: 0, since: 0 };
    if (c) { c.loose = q; c.v = 0; this.h.unlock(c); if (Math.random() < .5) G.snd.hornAt(c.p.x, c.p.y, c.p.z); }
    else if (p) { if (!this.moved.some(m => m.c === p)) this.moved.push({ c: p, x: p.x, y: p.y, z: p.z, rot: p.rot, key: this.home(p) ?? keyOf(p.x, p.z), t: 0 }); p.gone = true; q.col = p.col; p.col = undefined; const k = this.home(p); if (k) this.h.sync(k); q.show = this.h.spare(p.type, CARS[p.type].paint ? PAINT[p.color] ?? PAINT[0] : '#ffffff'); G.scene.add(q.show.g); }
    this.loose.push(q); return q;
  }
  /** Rocks the body on its springs, away from the blow. */
  private jolt(b: Loose, x: number, z: number) { b.still = b.back = b.go = b.rev = 0; if (Math.hypot(x, z) > 1) b.since = 0; b.lean = clamp(b.lean + (x * Math.cos(b.yaw) - z * Math.sin(b.yaw)) * .12, -1.6, 1.6); }
  private home(p: Parked) { for (const [k, l] of this.h.parked) if (l.includes(p)) return k; return undefined; }
  private ray(x: number, y: number, z: number, dx: number, dz: number, far: number) { return G.phys.castRayAndGetNormal(new G.R.Ray({ x, y, z }, { x: dx, y: 0, z: dz }), far, true, undefined, grp(CG.CHAR, CG.BUILD | CG.PROP), G.player.col); }
  /** How far a box reaches in a direction. */
  private reach(b: Box, x: number, z: number) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw); return b.l * Math.abs(x * s + z * c) + b.w * Math.abs(x * c - z * s); }
  /** Moves a car aside unless a wall is in the way. Returns the share of the way it went. */
  private nudge(b: Loose, x: number, z: number) { const d = Math.hypot(x, z); if (d < 1e-5) return 1; const dx = x / d, dz = z / d, e = this.reach(b, dx, dz), h = this.ray(b.x, b.y + .8, b.z, dx, dz, e + d), k = h ? clamp((h.timeOfImpact - e) / d, 0, 1) : 1; b.x += x * k; b.z += z * k; return k; }
  /** Stops a sliding car at walls, posts and trees. */
  private walls(b: Loose, dt: number) {
    const v = Math.hypot(b.vx, b.vz); if (v < .05) return; const dx = b.vx / v, dz = b.vz / v, e = this.reach(b, dx, dz), w = this.reach(b, dz, -dx) * .8;
    for (const k of [-1, 0, 1]) { const x = b.x + dz * w * k, z = b.z - dx * w * k, h = this.ray(x, b.y + .8, z, dx, dz, e + v * dt); if (!h || h.timeOfImpact < .01) continue; const l = Math.hypot(h.normal.x, h.normal.z); if (l < .5) continue; const hx = x + dx * h.timeOfImpact, hz = z + dz * h.timeOfImpact, hit = strike(b, null, hx, hz, h.normal.x / l, h.normal.z / l); if (hit > 1.5) this.bang(hx, b.y, hz, hit); if (b.vx * h.normal.x + b.vz * h.normal.z < 0) b.vx = b.vz = 0; return; }
  }
  /** A sliding car against the others. The one it hits goes loose too. */
  private others(b: Loose) {
    for (const o of this.h.solids(b.x, b.z, 14, b.car)) {
      const q = o.car?.loose; if (!push(b, q ?? o)) continue; if (!o.car && !o.park) { const wall: Body = { ...o, vx: 0, vz: 0, spin: 0, m: Infinity }, k = collide(b, wall); if (k) { this.nudge(b, k.x, k.z); if (k.v > 1.5) this.bang(k.at[0], b.y, k.at[1], k.v); } continue; }
      this.pair(b, q ?? this.body(o), q ? undefined : o);
    }
    for (const q of this.loose) if (q.park && q !== b) this.pair(b, q);
  }
  private pair(b: Loose, q: Body, o?: Solid) {
    const k = collide(b, q); if (!k) return; const w = o ? k.v > .3 ? this.wake(o, q) : undefined : q as Loose; if (k.v > .3 && w) this.jolt(w, k.x / k.d * k.v, k.z / k.d * k.v); if (k.v > 1.5) this.bang(k.at[0], b.y, k.at[1], k.v);
    if (w) { this.nudge(b, k.x / 2, k.z / 2); this.nudge(w, -k.x / 2, -k.z / 2); } else this.nudge(b, k.x, k.z);
  }
  update(dt: number) {
    this.quiet -= dt;
    for (const b of [...this.loose]) {
      if (!this.loose.includes(b)) continue; const n = Math.max(1, Math.ceil(dt * 60)); let done = false; const k = loose(under(b.x, b.z)) /* knocked cars slide further on snow */, speed = Math.hypot(b.vx, b.vz);
      if (b.back) this.drive(b, dt); else { for (let i = 0; i < n; i++) { this.walls(b, dt / n); b.since += dt / n; done = slide(b, dt / n, k, b.car && b.since < REACT ? ROLL : HOLD.brake); if (!done) this.others(b); } if (b.car) { b.still = done ? b.still + dt : 0; if (b.still > PAUSE) { b.back = 1e-3; this.h.nearest(b.car); } } }
      if (!this.loose.includes(b)) continue; const across = Math.abs(b.vx * Math.cos(b.yaw) - b.vz * Math.sin(b.yaw));
      for (const e of [1, -1]) if (across > 1.2 || !b.back && speed > 5) skids.wheels(b.id + e, b.x + Math.sin(b.yaw) * b.l * .62 * e, b.y, b.z + Math.cos(b.yaw) * b.l * .62 * e, b.yaw + Math.PI / 2); else skids.lift(b.id + e);
      this.place(b, dt); if (done && b.park && Math.abs(b.tilt) + Math.abs(b.lean) < .03) this.rest(b);
    }
    const P = G.player.p; for (let i = this.moved.length - 1; i >= 0; i--) { const m = this.moved[i], c = m.c; if (this.loose.some(b => b.park === c)) continue; if (c.gone || c.own) { this.moved.splice(i, 1); continue; } m.t += dt; if (m.t > KEEP && Math.hypot(c.x - P.x, c.z - P.z) > FAR && Math.hypot(m.x - P.x, m.z - P.z) > FAR) { this.restore(m); this.moved.splice(i, 1); } }
  }
  /** Sets the car on the ground where it is now, and shows it there. */
  private place(b: Loose, dt: number) {
    const f = G.player.floor.bind(G.player), sx = Math.sin(b.yaw) * 1.6, sz = Math.cos(b.yaw) * 1.6, y0 = b.y + 1.2, ya = f(b.x + sx, y0, b.z + sz), yb = f(b.x - sx, y0, b.z - sz), y = Math.max(f(b.x, y0, b.z), (ya + yb) / 2) + .03, g = CARS[b.type];
    b.y = lerp(b.y, y, damp(12, dt)); b.pitch = lerp(b.pitch, clamp(Math.atan2(yb - ya, 3.2), -.4, .4), damp(8, dt)); b.lean += (-120 * b.tilt - 9 * b.lean) * dt; b.tilt = clamp(b.tilt + b.lean * dt, -.16, .16);
    b.roll += (b.back ? b.go : b.vx * Math.sin(b.yaw) + b.vz * Math.cos(b.yaw)) * dt / (g.b.ax?.[2] ?? .32); const c = b.car; if (c) { c.p.set(b.x, b.y, b.z); c.yaw = b.yaw; c.pitch = b.pitch; c.tilt = b.tilt; c.roll = b.roll; c.v = Math.max(0, b.go); }
    if (b.show) { b.show.g.position.set(b.x, b.y, b.z); b.show.g.rotation.set(b.pitch, b.yaw, b.tilt, 'YXZ'); const a = (b.show.g.children[0] as THREE.Mesh).geometry.attributes.aRoll as THREE.InstancedBufferAttribute; a.array[0] = b.roll % 6.28318; a.needsUpdate = true; }
    if (c && !c.col) c.col = G.phys.createCollider(G.R.ColliderDesc.cuboid(b.w, g.roof / 2 - .1, b.l).setCollisionGroups(grp(CG.CAR, CG.CHAR | CG.CAR))); const col = c ? c.col : b.col ??= this.h.box(b.type, b.x, b.y, b.z, b.yaw);
    col!.setTranslation({ x: b.x, y: b.y + g.roof / 2, z: b.z }); col!.setRotation({ x: 0, y: Math.sin(b.yaw / 2), z: 0, w: Math.cos(b.yaw / 2) });
  }
  /** A knocked traffic car finds its way back to its lane, slowly, backing up when something is in front of it. */
  private drive(b: Loose, dt: number) {
    const c = b.car!; b.back += dt; if (b.back > GIVE_UP) { b.go = 0; return; } const at = this.h.lane(c, 0), to = this.h.lane(c, 7), off = Math.hypot(at.x - b.x, at.z - b.z), err = angDiff(b.yaw, Math.atan2(to.x - b.x, to.z - b.z));
    if (off < .9 && Math.abs(angDiff(b.yaw, at.yaw)) < .35) { c.v = Math.max(0, b.go); c.tilt = 0; this.free(b); return; }
    const want = b.rev > 0 ? -2.2 : 4.5 * clamp(1.3 - Math.abs(err) * .6, .4, 1), g = Math.sign(want), t = { ...b, x: b.x + Math.sin(b.yaw) * g * 1.4, z: b.z + Math.cos(b.yaw) * g * 1.4 }, cur = G.veh.cur, P = G.player.p;
    const shut = this.h.solids(b.x, b.z, 14, c).some(o => push(t, o) && !push(b, o)) || this.loose.some(o => o.park && push(t, o)) || !!cur && cur.kind === 'car' && !!push(t, { x: cur.pos.x, y: cur.pos.y, z: cur.pos.z, yaw: cur.yaw, l: CARS[cur.type].len / 2, w: CARS[cur.type].w / 2 }) || !cur && !!push(t, { x: P.x, y: P.y, z: P.z, yaw: 0, l: .5, w: .5 }) || !!this.ray(b.x, b.y + .8, b.z, Math.sin(b.yaw) * g, Math.cos(b.yaw) * g, b.l + 1.4);
    if (shut) { b.go = 0; b.still += dt; if (b.still > 1.2) { b.still = 0; b.rev = b.rev > 0 ? 0 : 1.6; } } else { b.still = 0; b.rev = Math.max(0, b.rev - dt); if (!b.rev && Math.abs(err) > 2.2) b.rev = 1.6; b.go += clamp(want - b.go, -8 * dt, 2.5 * dt); }
    b.yaw += clamp(err * 2, -.75, .75) * Math.min(1, Math.abs(b.go) / 2) * dt; b.x += Math.sin(b.yaw) * b.go * dt; b.z += Math.cos(b.yaw) * b.go * dt; this.h.nearest(c);
  }
  /** Gave up getting back: traffic may take it off the street once nobody is looking. */
  lost(c: Moving) { const b = c.loose; if (!b || b.back < GIVE_UP) return false; const v = G.cam.getWorldDirection(new THREE.Vector3()), dx = b.x - G.cam.position.x, dz = b.z - G.cam.position.z; return Math.hypot(dx, dz) > 25 && (dx * v.x + dz * v.z < 0 || Math.hypot(dx, dz) > 120); }
  /** Forgets a car that is back in its lane or gone. */
  free(b: Loose) { skids.lift(b.id + 1); skids.lift(b.id + -1); const i = this.loose.indexOf(b); if (i >= 0) this.loose.splice(i, 1); if (b.car) b.car.loose = undefined; if (b.show) { b.show.g.removeFromParent(); b.show.free(); } if (b.col) G.phys.removeCollider(b.col, false); b.col = undefined; }
  drop(c: Moving) { if (c.loose) this.free(c.loose); }
  /** A parked car stays where it came to rest, and can be driven from there. */
  private rest(b: Loose) {
    const p = b.park!, m = this.moved.find(q => q.c === p), from = this.home(p), to = keyOf(b.x, b.z); this.free(b); if (!from) { this.moved = this.moved.filter(q => q !== m); return; } // its part of town was unloaded meanwhile
    if (!this.h.parked.has(to)) { if (m) { this.restore(m); this.moved = this.moved.filter(q => q !== m); } return; }
    p.x = b.x; p.y = b.y - .03; p.z = b.z; p.rot = b.yaw; if (m) m.t = 0; this.put(p, from, to);
  }
  private put(p: Parked, from: string, to: string) { if (p.col) G.phys.removeCollider(p.col, false); p.gone = false; p.col = this.h.box(p.type, p.x, p.y, p.z, p.rot); if (from !== to) { const l = this.h.parked.get(from)!; l.splice(l.indexOf(p), 1); this.h.parked.get(to)!.push(p); this.h.sync(from); } this.h.sync(to); }
  /** Back in the space it was pushed out of, unless that part of town was loaded afresh and has the car already. */
  private restore(m: Moved) {
    const from = this.home(m.c); if (!from) return; const l = this.h.parked.get(m.key); if (l && !l.some(q => q !== m.c && Math.hypot(q.x - m.x, q.z - m.z) < .5)) { m.c.x = m.x; m.c.y = m.y; m.c.z = m.z; m.c.rot = m.rot; this.put(m.c, from, m.key); return; }
    const h = this.h.parked.get(from)!; h.splice(h.indexOf(m.c), 1); if (m.c.col) G.phys.removeCollider(m.c.col, false); this.h.sync(from);
  }
}
