/** Boats to steer: skiffs with an outboard and kayaks, lying at the marina, at City Pier (down ladder.ts) and at three beaches, free to borrow. This moves the one the player is in, keeps it off
 *  the bottom and the docks, and puts them ashore again. Crab pots from a boat are pots.ts; keeping the orcas company is company.ts. Movement itself is float.ts.
 *  Each player borrows their own: a boat somebody takes is still at the dock for everybody else. */
import * as THREE from 'three';
import { G, clamp, damp, lerp } from '../../../core/ctx';
import { REGION } from '../../../core/region';
import type { Prompt } from '../../../game/game';
import { WIRE } from '../../../vehicles/models';
import type { Ride } from '../../../vehicles/vehicles';
import { CG, grp } from '../../../world/world';
import { ZONE, inside } from '../../../world/bounds';
import { wake } from '../fleet/harbour';
import type { Mark } from '../town';
import { company } from './company';
import { sitIn, stepOut } from './crew';
import { BOATS, ahead, berths, floats, inStrait, isBoat, lie, sail, type Berth, type BoatId, type Lying, type Way } from './float';
import { moored } from './hulls';
import { ladder } from './ladder';
import { pots } from './pots';

/** Metres: how near to a boat you can board it, how far out one is drawn, and how far off a boat left somewhere has gone back by itself. */
const BOARD = 2.6, SEEN = 320, GONE = 450;
interface Moored { b: Berth; home: Lying; at: Lying; g?: THREE.Group; out: boolean }
const V = THREE.Vector3, UP = { x: 0, y: 1, z: 0 };

class Boating {
  list: Moored[] = []; private mine?: Moored; private way: Way = { yaw: 0, vx: 0, vz: 0, spin: 0 }; private stroke = 0; private pull = 0; private turn = 0; private roll = 0; private pitch = 0; private said = 0; private told = false; private dip = 0; private shore: { x: number; y: number; z: number } | null = null; private look = 0; private wakes: THREE.Mesh[] = [];
  get sea() { return G.world.meta.lake; }
  private ground = (x: number, z: number) => G.world.T.at(x, z);
  /** The boat the player is in. */
  get cur(): Ride | undefined { const c = G.veh?.cur; return c?.kind === 'boat' ? c : undefined; }

  init() { if (REGION.id !== 'pa') return; for (const b of berths()) { const home = lie(b, this.ground, this.sea); this.list.push({ b, home, at: { ...home }, out: false }); } }

  // ---------------- getting in
  /** What the ride key does next to a boat. */
  offer(): { label: string; go: () => void } | null {
    const p = G.player.p; let best = BOARD, m: Moored | undefined; for (const q of this.list) { if (q.out || p.y > this.sea + 2.2) continue; const B = BOATS[q.b.type], dx = p.x - q.at.x, dz = p.z - q.at.z, s = Math.sin(q.at.yaw), c = Math.cos(q.at.yaw), d = Math.hypot(Math.max(0, Math.abs(dx * s + dz * c) - B.L / 2), Math.max(0, Math.abs(dx * c - dz * s) - B.B / 2)); if (d < best) { best = d; m = q; } }
    return m ? { label: `${m.b.type === 'kayak' ? 'Paddle' : 'Take'} the ${BOATS[m.b.type].n}`, go: () => this.board(m!) } : null;
  }
  board(m: Moored) {
    m.out = true; if (m.g) m.g.visible = false; this.mine = m; const { x, z, yaw } = m.at; this.way = { yaw, vx: 0, vz: 0, spin: 0 }; this.stroke = this.pull = this.turn = this.roll = this.pitch = this.look = 0; this.shore = null; G.veh.enter(m.b.type, '#ffffff', x, z, yaw); const r = this.cur; if (!r) return;
    G.player.col.setEnabled(false); G.player.cy = yaw + Math.PI; r.camH = m.b.type === 'skiff' ? 1.5 : 1.05; r.camD = m.b.type === 'skiff' ? 7 : 5.2; r.seat = new V(); G.snd.shore('splash', .12); this.place(r, 0);
    if (!this.told) { this.told = true; G.ui.toast(m.b.type === 'skiff' ? 'Steer as you would a car. Come alongside a dock or a beach to step ashore.' : 'Paddle with the same keys as driving. It turns on the spot. Come alongside a dock or a beach to step ashore.', 'note', m.b.type === 'skiff' ? 'Skiff' : 'Kayak'); }
  }

  // ---------------- under way
  /** One frame at the tiller, instead of a car's. */
  step(r: Ride, dt: number, hold: boolean) {
    if (!isBoat(r.type) || dt <= 0) return; const b = BOATS[r.type], I = G.input, P = G.player, still = P.frozen || hold, a = still ? { x: 0, y: 0 } : I.axis(), gas = still ? 0 : clamp(a.y + I.pad.rt - I.pad.lt, -1, 1), s = this.way, quick = !still && I.held('sprint');
    sail(s, b, gas, a.x, quick, dt); this.advance(r, b, dt); r.yaw = s.yaw; r.speed = ahead(s); const v = Math.hypot(s.vx, s.vz);
    if (r.type === 'skiff') { this.turn = lerp(this.turn, -a.x, damp(6, dt)); const load = Math.abs(gas) * (quick ? 1 : .62); G.snd.engine(1100 + v / b.fast * 3600 + load * 500, load, .7); }
    else { // a stroke for as long as they push or turn; each blade splashes as it goes in
      const w = Math.max(Math.abs(gas), Math.abs(a.x) * .8); this.pull = lerp(this.pull, w > .05 ? 1 : 0, damp(5, dt)); const t0 = this.stroke; if (this.pull > .05) this.stroke += dt * (quick ? 5.4 : 3.9) * this.pull; if (Math.floor((this.stroke + Math.PI / 2) / Math.PI) !== Math.floor((t0 + Math.PI / 2) / Math.PI) && this.pull > .4) G.snd.shore('splash', .05); }
    this.place(r, dt); P.yaw = s.yaw; P.speed = v;
    if ((this.look -= dt) < 0) { this.look = .25; this.shore = v < 3 ? this.landing(r.pos.x, r.pos.z, s.yaw, b) : null; } pots.update(dt);
  }
  /** Puts the hull, the person and the camera's seat where the boat now is, on the swell. */
  private place(r: Ride, dt: number) {
    const P = G.player, s = this.way, u = ahead(s), k = r.type === 'skiff' ? 1 : .8, t = G.t, p = r.pos;
    P.carry(p.x, this.sea, p.z); P.ground = true; p.y = this.sea; this.dip = lerp(this.dip, clamp(u / 9, 0, 1.4), damp(2, dt)); const skiffy = r.type === 'skiff';
    const swell = Math.sin(t * 1.1 + p.x * .11 + p.z * .07) * .035, chop = this.dip * Math.sin(t * 7.3) * .018; this.roll = lerp(this.roll, skiffy ? clamp(s.spin * u * .028, -.3, .3) : Math.sin(this.stroke) * .035 * this.pull, damp(5, dt)); this.pitch = lerp(this.pitch, skiffy ? -this.dip * .075 : 0, damp(3, dt));
    r.group.position.set(p.x, this.sea + swell + chop + (skiffy ? this.dip * .06 : 0), p.z); r.group.rotation.set(this.pitch + Math.sin(t * .9 + p.x * .2) * .014 * k + chop * .5, s.yaw, -this.roll + Math.sin(t * 1.25 + p.z * .2) * .022 * k, 'YXZ');
    P.person.play('Sitting_Idle_Loop', .2); sitIn(P.person, r.type as BoatId, r.group, { t: this.stroke, pull: this.pull, turn: this.turn });
    const head = P.person.bones.Head; if (r.seat && head) { head.getWorldPosition(r.seat); r.seat.y += .1 - .62; r.seat.x += Math.sin(s.yaw) * .1; r.seat.z += Math.cos(s.yaw) * .1; }
  }

  // ---------------- what stops it
  private box = { x: 0, y: 0, z: 0, w: 1 };
  /** Nothing in the way there: no dock, pile, ship or pier over it. */
  private open(b: (typeof BOATS)[BoatId], x: number, z: number, yaw: number) {
    if (!floats(b, x, z, yaw, this.ground, this.sea)) return false; const q = this.box; q.y = Math.sin(yaw / 2); q.w = Math.cos(yaw / 2); const only = grp(CG.CHAR, CG.BUILD);
    return !G.phys.intersectionWithShape({ x, y: this.sea + .62, z }, q, new G.R.Cuboid(b.B * .48, .5, b.L * .48), undefined, only) && !G.phys.castRay(new G.R.Ray({ x, y: this.sea + 1, z }, UP), 40, true, undefined, only);
  }
  /** Moves by its speed, sliding along what it meets. */
  private advance(r: Ride, b: (typeof BOATS)[BoatId], dt: number) {
    const s = this.way, p = r.pos, was = r.yaw, stuck = !this.open(b, p.x, p.z, was);
    if (stuck) { s.vx = clamp(s.vx, -1.5, 1.5); s.vz = clamp(s.vz, -1.5, 1.5); p.x += s.vx * dt; p.z += s.vz * dt; return; } // something came down on top of it: let it out, slowly
    // turning beside a dock pushes the boat off it rather than through it
    if (!this.open(b, p.x, p.z, s.yaw)) { let ok = false; for (let i = 0; i < 8 && !ok; i++) { const a = i / 4 * Math.PI, x = p.x + Math.cos(a) * .07, z = p.z + Math.sin(a) * .07; if (this.open(b, x, z, s.yaw)) { p.x = x; p.z = z; ok = true; } } if (!ok) { s.yaw = was; s.spin *= .5; } }
    const v = Math.hypot(s.vx, s.vz); if (v < 1e-3) return; const n = Math.max(1, Math.ceil(v * dt / .5)), h = dt / n;
    for (let i = 0; i < n; i++) {
      let done = false; for (const a of [0, .6, -.6, 1.2, -1.2]) { const c = Math.cos(a), q = Math.sin(a), vx = (s.vx * c - s.vz * q) * c, vz = (s.vx * q + s.vz * c) * c; if (!this.open(b, p.x + vx * h, p.z + vz * h, s.yaw)) continue; p.x += vx * h; p.z += vz * h; if (a) { this.bump(v * (1 - c)); const keep = Math.exp(-3 * h); s.vx = vx * keep; s.vz = vz * keep; } done = true; break; }
      if (!done) { this.bump(v); s.vx *= -.15; s.vz *= -.15; return; }
    }
  }
  private bump(v: number) { if (v < 1.6 || G.t - this.said < .6) return; this.said = G.t; G.snd.crash(clamp(v / 14, .08, .5)); G.player.shake = Math.max(G.player.shake, clamp(v / 20, .05, .35)); }

  // ---------------- getting out
  /** The nearest spot to stand on within a step of the boat: a dock, a beach, or water to the knees. */
  landing(x: number, z: number, yaw: number, b: (typeof BOATS)[BoatId]) {
    const s = Math.sin(yaw), c = Math.cos(yaw), only = grp(CG.CHAR, CG.BUILD); for (const out of [.45, .9, 1.4, 2]) for (const u of [-.3, 0, .3, .5, -.5]) for (const k of Math.abs(u) === .5 ? [0, 1, -1] : [1, -1]) {
      const f = u * b.L + (Math.abs(u) === .5 && !k ? Math.sign(u) * out : 0), w = k * (b.B / 2 + out), X = x + s * f + c * w, Z = z + c * f - s * w, t = this.ground(X, Z), h = G.phys.castRay(new G.R.Ray({ x: X, y: this.sea + 1.5, z: Z }, { x: 0, y: -1, z: 0 }), 2.2, true, undefined, only), y = Math.max(t, h ? this.sea + 1.5 - h.timeOfImpact : -99);
      if (y < this.sea - .45 || y > this.sea + (h && y > t ? .75 : 1.4)) continue; if (G.phys.intersectionWithShape({ x: X, y: y + 1.05, z: Z }, { x: 0, y: 0, z: 0, w: 1 }, new G.R.Capsule(.5, .3), undefined, only)) continue; return { x: X, y, z: Z };
    } return null;
  }
  /** Before the ride is taken apart: false keeps the player aboard. A forced leave (a teleport, a race) always works. */
  mayLeave(force: boolean) {
    const r = this.cur!, b = BOATS[r.type as BoatId]; this.shore = this.landing(r.pos.x, r.pos.z, this.way.yaw, b); if (this.shore && Math.hypot(this.way.vx, this.way.vz) < 5 || force) return true;
    G.ui.toast(this.shore ? 'Slow down first.' : 'Too far to step. Come alongside a dock or run up on a beach.', 'note'); return false;
  }
  /** After it: the player stands on the dock and the boat waits where it is. */
  ashore(r: Ride, force: boolean) {
    const m = this.mine, P = G.player, at = this.shore; stepOut(P.person); this.mine = undefined; this.shore = null; P.shake = 0; if (m) { m.out = false; m.at = force && !at ? { ...m.home } : { x: r.pos.x, z: r.pos.z, yaw: this.way.yaw }; }
    if (at) { P.teleport(at.x, at.y, at.z, r.yaw); return; } const h = m?.home ?? { x: r.pos.x, z: r.pos.z, yaw: 0 }, q = this.landing(h.x, h.z, h.yaw, BOATS[r.type as BoatId]); /* colliders are only made near the player, so far from the dock this finds nothing: the last place they stood is always dry */ if (q) P.teleport(q.x, q.y, q.z, h.yaw); else P.teleport(G.s.x, Math.max(G.s.y, this.ground(G.s.x, G.s.z)), G.s.z);
  }
  /** Boats have the strait to themselves, out to where the orcas are. */
  free(x: number, z: number) { return !!this.cur && inStrait(x, z); }
  /** Past the edge all the same: turned round and set back inside, still aboard. */
  turnBack() {
    const r = this.cur; if (!r) return false; const p = r.pos, b = BOATS[r.type as BoatId]; let x = p.x, z = p.z; for (let i = 0; i < 400 && (inside(x, z, ZONE) < 25 && !inStrait(x, z) || !floats(b, x, z, r.yaw, this.ground, this.sea)); i++) { const l = Math.hypot(x, z + 1500) || 1; x -= x / l * 5; z -= (z + 1500) / l * 5; }
    this.way = { yaw: Math.atan2(-x, -1500 - z), vx: 0, vz: 0, spin: 0 }; r.yaw = this.way.yaw; p.set(x, this.sea, z); G.player.cy = r.yaw + Math.PI; this.place(r, 0); return true;
  }

  // ---------------- every frame
  /** On foot: the ladder at City Pier. */
  prompts(L: Prompt[]) { if (REGION.id === 'pa') ladder.prompts(L); }
  /** Prompts while aboard. */
  aboard(L: Prompt[]) { pots.prompts(L); if (this.shore) L.push({ label: 'Step ashore', go: () => G.veh.leave(), d: 9, key: 'ride' }); }
  update(dt: number) {
    if (REGION.id !== 'pa') return; const c = G.cam.position, p = G.player.p; pots.draw(dt); company.update(dt); ladder.update();
    for (const m of this.list) {
      if (!m.out && (m.at.x !== m.home.x || m.at.z !== m.home.z) && Math.hypot(p.x - m.at.x, p.z - m.at.z) > GONE) m.at = { ...m.home };
      const near = !m.out && Math.hypot(c.x - m.at.x, c.z - m.at.z) < SEEN; if (!near) { if (m.g) m.g.visible = false; continue; } if (!m.g) { m.g = moored(m.b.type); m.g.name = 'boat:' + m.b.id; G.scene.add(m.g); }
      const a = m.home.x; m.g.visible = true; m.g.position.set(m.at.x, this.sea + Math.sin(G.t * .8 + a) * .025, m.at.z); m.g.rotation.set(Math.sin(G.t * .9 + a) * .01, m.at.yaw, Math.sin(G.t * 1.15 + a) * .02, 'YXZ');
    }
    this.trails();
  }
  /** White water behind the player's boat and the nearest others under way. */
  private trails() {
    const L: { x: number; z: number; yaw: number; v: number; id: BoatId; d: number }[] = [], r = this.cur; if (r) L.push({ x: r.pos.x, z: r.pos.z, yaw: this.way.yaw, v: Math.abs(r.speed), id: r.type as BoatId, d: 0 });
    for (const o of this.others()) L.push(o); L.sort((a, b) => a.d - b.d); let n = 0;
    for (const o of L) { if (o.v < .8 || o.d > 400 || n > 3) continue; const w = this.wakes[n] ??= this.newWake(); n++; const skiffy = o.id === 'skiff', b = BOATS[o.id], back = b.L * (skiffy ? .4 : .1); w.visible = true; w.position.set(o.x - Math.sin(o.yaw) * back, this.sea + .15 /* the sea is one huge sheet and its depth is a few cm off: any lower and the wake blinks */, o.z - Math.cos(o.yaw) * back); w.rotation.y = o.yaw; w.scale.set(skiffy ? .1 : .035, 1, skiffy ? .05 + o.v * .011 : .02); (w.material as THREE.ShaderMaterial).uniforms.k.value = skiffy ? Math.min(1, o.v / 7) : Math.min(.35, o.v / 9); }
    for (let i = n; i < this.wakes.length; i++) this.wakes[i].visible = false;
  }
  private newWake() { const w = wake(); w.visible = false; w.frustumCulled = false; G.scene.add(w); return w; }
  /** Other players' boats: where, and how fast. */
  others(): { x: number; z: number; yaw: number; v: number; id: BoatId; d: number }[] { if (!G.net?.on) return []; const c = G.cam.position; return [...G.others.map.values()].flatMap(o => { const s = o.s, id = s?.mode === 'car' ? WIRE[s.car ?? 0] : ''; return s && isBoat(id) ? [{ x: o.x, z: o.z, yaw: s.yaw, v: o.sp, id, d: Math.hypot(o.x - c.x, o.z - c.z) }] : []; }); }
  wire(r: Ride) { return { y: r.group.position.y, lean: -r.group.rotation.z, pitch: r.group.rotation.x, push: 0, trick: 0, flip: 0, car: Math.max(0, WIRE.indexOf(r.type)), paint: 0 }; }
  marks(): Mark[] { const seen = new Set<string>(), L = this.list.filter(m => !m.out && !seen.has(m.b.n) && seen.add(m.b.n)).map(m => ({ x: m.home.x, z: m.home.z, n: `Boats to borrow: ${m.b.n}`, c: '#7fd0ff' })); return [...L, ...pots.marks()]; }
  /** For tests: how the boat is moving. */
  get going() { return this.way; }
}
export const boats = new Boating();
