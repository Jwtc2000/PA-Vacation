/** Commandeering: step in front of a car in traffic, and when it has stopped press the ride key and it is yours. The driver hops out, says a word about it and walks off to the pavement.
 *  A car left standing in a lane holds traffic up behind it, until it is towed once the player is far away. One left anywhere else stays there, also after its part of town was unloaded or the game was closed.
 *  Traffic is local to each player, and so are the drivers; other players see the car being driven like any other. Used outside the campus only: vehicles.ts makes one there.
 *  The buses on Clam Transit's timetable are shared by everybody and are not for taking. */
import * as THREE from 'three';
import { G, angDiff, damp, emit } from '../../core/ctx';
import { CARS, PAINT } from '../../vehicles/models';
import { push } from '../../vehicles/hit';
import { along, type NavGraph } from '../../vehicles/vehicles';
import type { Npc } from '../../npc/crowd';
import type { Moving, Parked } from './shove';
import { under } from './decks';
import type { Pose } from '../../vehicles/citybus';
import type { Ride } from '../../vehicles/vehicles';

/** How near the bodywork the player must stand, and how fast the car may still be rolling. */ export const REACH = 2.4, ROLLING = 4; /** A driver who had to stop for the player waits this many seconds for them to get out of the way, so there is time to walk to the door. */ export const PATIENCE = 7;
/** A car left in a lane is towed after this many seconds, once the player is this far away. */ const TOW = 30, AWAY = 120; /** This many left cars are remembered; then the oldest goes. The player's own cars always stay. */ export const MOST = 30;
/** A left car as the save has it (SaveState.kept). */ export interface Kept { t: string; c: number; x: number; y: number; z: number; r: number; own?: string }
export interface Host {
  traffic: Moving[]; parked: Map<string, Parked[]>; /** Takes a traffic car off the road. */ remove(c: Moving): void; enter(type: string, color: string, x: number, z: number, rot: number, speed: number): void;
  /** Is there a lane within r metres? */ inLane(x: number, z: number, r: number): boolean; unpark(c: Parked): void; /** Redraws the parked cars of a chunk. */ sync(key: string): void; /** Makes sure parked cars of this type can be drawn. */ pool(type: string): void;
}
interface Driver { n: Npc; t: number; car: { x: number; z: number; yaw: number; l: number; w: number }; way: [number, number][] | null }
type Offer = { label: string; go: () => void };

/** Metres from a point to the side of a car (0 inside it). */
export function gap(x: number, z: number, c: { x: number; z: number; yaw: number }, len: number, w: number) { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw); return Math.hypot(Math.max(0, Math.abs(dx * s + dz * k) - len / 2), Math.max(0, Math.abs(dx * k - dz * s) - w / 2)); }
/** Beside the driver's door: left of the car, d metres off its side. */
export function door(c: { x: number; z: number; yaw: number }, w: number, d: number): [number, number] { const o = w / 2 + d; return [c.x + Math.cos(c.yaw) * o, c.z - Math.sin(c.yaw) * o]; }
/** The way on foot from the driver's door to a point: round the back of the car when the point is on its other side. */
export function round(c: { x: number; z: number; yaw: number }, len: number, w: number, to: [number, number]): [number, number][] {
  const s = Math.sin(c.yaw), k = Math.cos(c.yaw), left = (to[0] - c.x) * k - (to[1] - c.z) * s; if (left > w / 2 + .3) return [to];
  const b = len / 2 + .8, o = w / 2 + .7; return [[c.x - s * b + k * o, c.z - k * b - s * o], [c.x - s * b - k * o, c.z - k * b + s * o], to];
}
/** The nearest point of any footpath within 60 m: its edge, how far along it is, and where. */
export function pavement(g: NavGraph, x: number, z: number) {
  const o = { x: 0, z: 0, dx: 0, dz: 0 }; let b: { e: number; s: number; x: number; z: number } | null = null, bd = 60;
  g.e.forEach((E, e) => { if (Math.hypot(E.p[0] - x, E.p[1] - z) > E.l + bd) return; for (let s = 0; s <= E.l; s += 1.5) { along(E, s, o); const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; b = { e, s, x: o.x, z: o.z }; } } }); return b as { e: number; s: number; x: number; z: number } | null;
}
/** Spots along a car for traffic to stop behind: one in the middle of a car, several along a bus. */
export function spots(c: { x: number; z: number; rot: number }, len: number) { const e = Math.max(0, len / 2 - 2.4), n = Math.ceil(e / 2), o: { x: number; z: number }[] = []; for (let i = -n; i <= n; i++) { const m = n ? e * i / n : 0; o.push({ x: c.x + Math.sin(c.rot) * m, z: c.z + Math.cos(c.rot) * m }); } return o; }

const SAYS = ['Hey! That is my car!', 'I just had it washed!', 'My groceries are in there!', 'Fine. It pulls to the left.', 'Not again.', 'I had four payments left!', 'You could have asked!', 'Watch the clutch!', 'Hey! I have a ferry to catch!', 'The heater is stuck on. Good luck.'];
const SAY: Record<string, string[]> = { police: ['That is a police car!', 'Dispatch? You will not believe this.', 'You are in so much trouble.'], ambulance: ['We need that!', 'Bring it back with gas in it!'], foodtruck: ['The ice cream will melt!'], pizzatruck: ['Those pizzas are for table nine!'], logtruck: ['That load is going to the port!', 'It does not stop like a car!'], schoolbus: ['No standing while the bus is moving!'], garbagetruck: ['It is only Tuesday\'s trash!'], taxi: ['The meter is still running!', 'Dispatch, I am walking home.', 'Tell the radio I quit!', 'Five stars? Not for you.'], flatbed: ['Who is going to tow the tow truck?'], fireengine: ['That is for fires!'], bus: ['This is not your stop!', 'I have a schedule to keep!'] };
const keyOf = (x: number, z: number) => Math.floor(x / 128) + '_' + Math.floor(z / 128);
const pick = <T>(l: T[]) => l[(Math.random() * l.length) | 0];

export class Commandeer {
  private out: Driver[] = []; private left: { c: Parked; t: number; pose?: Pose }[] = []; private mine?: Pose; private read = false; private stop: { x: number; z: number }[] = []; private tick = 0;
  constructor(private h: Host) {}
  /** Where cars left in a lane stand, for traffic to stop behind. */
  get blocking(): readonly { x: number; z: number }[] { return this.stop; }
  /** The parked car whose bodywork is nearest, within reach. The middle of a log truck or a bus is out of reach from its own cab door. */
  beside(): Parked | null { const p = G.player.p; let best = REACH, b: Parked | null = null; for (const l of this.h.parked.values()) for (const c of l) { if (c.gone || Math.abs(c.y - p.y) > 2.2 || Math.abs(c.x - p.x) + Math.abs(c.z - p.z) > 14) continue; const s = CARS[c.type], d = gap(p.x, p.z, { x: c.x, z: c.z, yaw: c.rot }, s.len, s.w); if (d < best) { best = d; b = c; } } return b; }
  /** The nearest car in traffic the player could take. has is what is on offer already, by a parked car if there is one: the nearer of the two wins. */
  offer(has: Offer | null, by: Parked | null): Offer | null {
    if (has && !by) return has; const p = G.player.p; let best = REACH, c: Moving | null = null; if (has && by) best = Math.min(best, gap(p.x, p.z, { x: by.x, z: by.z, yaw: by.rot }, CARS[by.type].len, CARS[by.type].w));
    for (const q of this.h.traffic) { if (q.v > ROLLING || Math.abs(q.p.y - p.y) > 2.2 || q.loose && Math.hypot(q.loose.vx, q.loose.vz) > ROLLING) continue; const s = CARS[q.type], d = gap(p.x, p.z, { x: q.p.x, z: q.p.z, yaw: q.yaw }, s.len, s.w); if (d < best) { best = d; c = q; } }
    if (!c) return has; const q = c; return { label: `Commandeer the ${CARS[q.type].name}`, go: () => this.take(q) };
  }
  /** Takes a car off the road, for a patrol car that joins a chase (police/papd.ts). */
  off(c: Moving) { this.h.remove(c); }
  private wary = new WeakMap<Moving, number>();
  /** Should this car stay put? True for a while after it stopped for the player on foot, as long as they stay close to it. */
  waits(c: Moving, dt: number) {
    const P = G.player; if (P.mode !== 'foot' || c.v > 1.5 || Math.abs(c.p.x - P.p.x) + Math.abs(c.p.z - P.p.z) > 20) return false; const s = CARS[c.type], dx = P.p.x - c.p.x, dz = P.p.z - c.p.z, a = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw) - s.len / 2, b = Math.abs(dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw));
    if (a > 0 && a < 4 && b < s.w / 2 + .6) { this.wary.set(c, PATIENCE); return false; /* it has stopped already */ } const t = (this.wary.get(c) ?? 0) - dt; if (t <= 0 || gap(P.p.x, P.p.z, { x: c.p.x, z: c.p.z, yaw: c.yaw }, s.len, s.w) > 3.5) return false; this.wary.set(c, t); return true;
  }
  private take(c: Moving) {
    const s = CARS[c.type], at = { x: c.p.x, z: c.p.z, yaw: c.yaw, l: s.len, w: s.w }, y = c.p.y, v = c.loose ? 0 : c.v; this.h.remove(c); this.h.enter(c.type, s.paint ? PAINT[c.color] : '#ffffff', at.x, at.z, at.yaw, v);
    this.eject(c.type, at, y); emit('crime', { k: c.type === 'police' ? 'patrol' : 'steal', x: at.x, z: at.z });
  }
  /** Puts the driver out on the street. */
  private eject(type: string, car: Driver['car'], y: number) {
    const [x, z] = door(car, car.w, .45), n = G.crowd.appear(x, y, z, car.yaw + Math.PI / 2 + Math.PI); if (!n) return; if (type === 'police') n.p.tint('#1d2a44', '#1a1d24');
    n.p.play('Idle_No_Loop', 0); n.p.once('Hit_Chest', undefined, .9); this.out.push({ n, t: 0, car, way: null }); G.crowd.bark(n, pick(SAY[type] ?? SAYS));
  }
  /** The player got out and left a car here. */
  parked(c: Parked) { this.left = this.left.filter(q => q.c !== c && !(q.c.gone && !q.c.own)); this.left.push({ c, t: 0 }); this.tick = 0; const o = this.left.filter(q => !q.c.own); if (o.length > MOST) { this.left = this.left.filter(q => q !== o[0]); this.h.unpark(o[0].c); } }
  /** A part of town was loaded: puts the cars left there back among its parked cars l, in place of any that stands in the same spot. */
  arrive(key: string, l: Parked[]) {
    if (!this.read) { this.read = true; for (const k of G.s.kept ?? []) if (k && CARS[k.t] && [k.c, k.x, k.y, k.z, k.r].every(Number.isFinite)) this.left.push({ c: { type: k.t, color: k.c, x: k.x, y: k.y, z: k.z, rot: k.r, own: k.own }, t: 0 }); }
    for (const { c } of this.left) {
      if (c.gone || l.includes(c) || keyOf(c.x, c.z) !== key) continue; const box = (q: Parked) => ({ x: q.x, y: q.y, z: q.z, yaw: q.rot, l: CARS[q.type].len / 2, w: CARS[q.type].w / 2 });
      for (let i = l.length - 1; i >= 0; i--) if (!l[i].own && !this.left.some(q => q.c === l[i]) && push(box(c), box(l[i]))) { if (l[i].col) G.phys.removeCollider(l[i].col!, false); l.splice(i, 1); }
      c.col = undefined; c.seen = false; this.h.pool(c.type); l.push(c);
    }
  }
  /** The player's own car is fetched from where it was left, near or far. True if there was one. */
  forget(own: string) { const n = this.left.length; this.left = this.left.filter(q => q.c.own !== own); return this.left.length < n; }
  /** Taken city buses keep the detailed model that traffic's buses have near the player (vehicles/citybus.ts): the one being driven, and those left standing. */
  buses(r: Ride | undefined, roll: number): Pose[] {
    const o: Pose[] = []; if (r?.type === 'bus') { const m = this.mine ??= { p: r.group.position, yaw: 0, pitch: 0, roll: 0 }; m.p = r.group.position; m.yaw = r.yaw; m.pitch = r.group.rotation.x; m.roll = roll; o.push(m); } else this.mine = undefined;
    for (const q of this.left) if (q.c.type === 'bus' && !q.c.gone) { const m = q.pose ??= { p: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, empty: true }, s = Math.sin(q.c.rot) * 4, k = Math.cos(q.c.rot) * 4; m.p.set(q.c.x, q.c.y, q.c.z); m.yaw = q.c.rot; m.pitch = Math.atan2(under(q.c.x - s, q.c.z - k, q.c.y) - under(q.c.x + s, q.c.z + k, q.c.y), 8); o.push(m); } return o;
  }
  /** Hides the plain model of every bus that was drawn in detail. */
  drawn(took: Set<Pose>, r: Ride | undefined) {
    if (r?.type === 'bus' && r.group.children[0]) r.group.children[0].visible = !this.mine || !took.has(this.mine);
    for (const q of this.left) { const seen = !!q.pose && !q.c.gone && took.has(q.pose); if (seen === !!q.c.seen) continue; q.c.seen = seen; for (const [k, l] of this.h.parked) if (l.includes(q.c)) this.h.sync(k); }
  }
  update(dt: number) {
    for (let i = this.out.length - 1; i >= 0; i--) if (!this.walk(this.out[i], dt)) this.out.splice(i, 1);
    if ((this.tick -= dt) > 0) return; this.tick = .5; const P = G.player.p; this.stop = [];
    this.left = this.left.filter(q => {
      const { c } = q, here = [...this.h.parked.values()].some(l => l.includes(c)); q.t += .5; if (c.gone) return here && q.t < 600; // pushed and still sliding, or driven off again
      const s = CARS[c.type]; if (!this.h.inLane(c.x, c.z, s.w / 2 + 1)) return true; if (!here) return !!c.own; if (!c.own && q.t > TOW && Math.hypot(c.x - P.x, c.z - P.z) > AWAY) { this.h.unpark(c); return false; } this.stop.push(...spots(c, s.len)); return true;
    });
    if (this.read) G.s.kept = this.left.filter(({ c }) => !c.gone && (c.own || !this.h.inLane(c.x, c.z, CARS[c.type].w / 2 + 1))).map(({ c }) => ({ t: c.type, c: c.color, x: c.x, y: c.y, z: c.z, r: c.rot, own: c.own }));
  }
  /** A driver without a car: a step back, a few words, then off to the nearest pavement and into the crowd. False when done. */
  private walk(d: Driver, dt: number) {
    const n = d.n; if (!n.on || n.actor || n.act !== 'spot' || G.rag.has(n)) return false; if (G.game.scene) return true; d.t += dt; const go = (yaw: number, v: number) => { n.yaw += angDiff(n.yaw, yaw) * damp(9, dt); n.x += Math.sin(yaw) * v * dt; n.z += Math.cos(yaw) * v * dt; };
    if (d.t < .45) { const a = d.car.yaw + Math.PI / 2; n.x += Math.sin(a) * 1.7 * dt; n.z += Math.cos(a) * 1.7 * dt; }
    else if (d.t < 3) { const c = G.veh.cur?.pos ?? d.car; n.yaw += angDiff(n.yaw, Math.atan2(c.x - n.x, c.z - n.z)) * damp(5, dt); }
    else if (!d.way) {
      const at = pavement(G.crowd.graph, n.x, n.z); if (!at) { n.act = 'flee'; n.v = 3.3; n.yaw = d.car.yaw + Math.PI / 2; n.until = G.t + 12; n.p.play('Jog_Fwd_Loop', .2); return false; } // nowhere to walk near here: off into the fields
      n.e = at.e; n.s = at.s; n.d = 1; n.off = 0; d.way = round(d.car, d.car.l, d.car.w, [at.x, at.z]); n.p.play('Jog_Fwd_Loop', .25);
    } else { const [x, z] = d.way[0], far = Math.hypot(x - n.x, z - n.z); if (far < .35) { d.way.shift(); if (!d.way.length) { n.act = 'walk'; n.v = 1.4; n.until = G.t + 60; n.p.play('Walk_Loop', .3, 1.4 / 1.35); return false; } } else go(Math.atan2(x - n.x, z - n.z), Math.min(3.3, far / dt)); if (d.t > 40) { n.act = 'walk'; return false; } }
    n.y = G.player.floor(n.x, n.y + 1, n.z, 4); return true;
  }
}
