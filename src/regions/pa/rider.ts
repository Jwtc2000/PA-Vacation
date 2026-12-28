/** Riding Clam Transit: get on at a stop while the bus waits, walk the aisle, sit, and get off at any stop on the map. The buses keep the real timetable (transit.ts),
 *  so a ride takes as long as it does in life; on your own you can nap to a later stop instead. buses.ts draws the buses and hands them to this file.
 *  Any stop also takes you straight to any other (hop.ts), at any hour.
 *  It works as the campus bus does (vehicles/transit.ts) and is sent to other players the same way: mode 'transit', a number for the bus, the seat, and the place in the bus. */
import * as THREE from 'three';
import { G, clamp } from '../../core/ctx';
import type { Prompt } from '../../game/game';
import type { State } from '../../net/proto';
import { manifest, Person, type Look } from '../../npc/chars';
import { idle } from '../teleport';
import { inside, ZONE } from '../../world/bounds';
import { DOORS, FLOOR, LAP, SEATS, type BusView } from '../../vehicles/busmodel';
import { AT_STOP, places, ride, stopAt, type Place } from './hop';
import { stopName, type Bus, type Pattern, type TransitData } from './transit';
import { races } from './races';
import { together } from './together';
import { work } from './work';

/** A bus as drawn: its model, and where its timetable has it. */
export interface Drawn { v: BusView; key: string; bus?: Bus; crew?: Rider[] }
interface Rider { p: Person; seat: number }

/** The stops still to come on the map after metres s along a path: index into the timetable's stops. */
export const ahead = (p: Pattern, s: number) => p.stops.filter(([i, at]) => i >= 0 && at > s + .5).map(([i]) => i);
/** A number for a bus that every player works out alike, 0 to 250 (255 is taken: src/game/pizza.ts). Two buses can share one; the nearer is meant. */
export const busNumber = (key: string) => { let n = 7; for (let i = 0; i < key.length; i++) n = (n * 31 + key.charCodeAt(i)) % 65521; return n % 251; };
/** Where someone may stand: the aisle, and the space inside each door. */
export function aisle(x: number, z: number): [number, number] { const wide = z > 4.05 || (z > -.6 && z < .6); return [clamp(x, wide ? -1.02 : -.3, z > 3.95 ? .02 : .3), clamp(z, -4.85, 4.95)]; }

/** Someone at the wheel and a few people on board: made when a bus is first near, then kept with its model. How many ride depends on the bus. */
const look = (l: Look, wears: string): Look => ({ ...l, outfit: Math.max(0, manifest.shapes[l.shape].findIndex(o => o.name === wears)) });
const DRIVERS: [Look, string][] = [[{ shape: 'm1', outfit: 0, hair: 1, skin: 2, hairTint: '#85858c', tint: '#1f3c88', pant: '#1d1f26', h: 1 }, 'Cable Sweater'], [{ shape: 'f1', outfit: 0, hair: 2, skin: 4, hairTint: '#3a2e29', tint: '#1f3c88', pant: '#1d1f26', h: .98 }, 'Cable Sweater']];
const FOLK: [Look, number][] = [[{ shape: 'f0', outfit: 0, hair: 4, skin: 3, hairTint: '#3a2e29', tint: '#7d9a86', h: .97 }, 11], [{ shape: 'm0', outfit: 2, hair: 2, skin: 1, hairTint: '#8f6640', tint: '#b9694a', h: 1 }, 17]];
/** Metres from the door within which the stop's sign counts as beside the bus. */
export const SIGN = 20;
const NEAR = 45, V3 = THREE.Vector3;

export class Riding {
  /** On board: which bus, local x and z, seat or -1. */
  on: { key: string; x: number; z: number; seat: number; yaw: number } | null = null;
  private want = 4.2; private at = -2; private napping = false;
  private all?: Place[]; /** facing: which way the sign of a stop faces, toward its street. */
  constructor(private d: TransitData, private drawn: () => Drawn[], private facing: (stop: number) => number = () => 0) {}

  private name(i: number) { return stopName(this.d.stops[i]?.[1] ?? '').replace(/^Port Angeles /, ''); }
  /** Stops still to come, from where the timetable has the bus: it can be drawn a little behind that. */
  private to(b: Bus, s = b.raw ?? b.s) { return ahead(b.pat, s).filter(i => this.open(i)); }
  /** Some stops lie past the edge of where players may walk: buses call there, but nobody gets on or off. */
  private open(i: number) { const q = this.d.stops[i]; return !!q && inside(q[2], q[3], ZONE) > 5; }
  /** Standing at a stop where people get on and off, not still rolling up to it. */
  private stopped(b: Bus) { return b.at >= 0 && Math.abs((b.raw ?? b.s) - b.s) < 1.5 && this.open(b.at); }
  private mine() { return this.on ? this.drawn().find(q => q.key === this.on!.key) : undefined; }
  private world(q: Drawn, x: number, y: number, z: number) { q.v.g.updateMatrix(); return new V3(x, y, z).applyMatrix4(q.v.g.matrix); /* right even before the bus is next drawn */ }

  /** After the buses have moved: the people on them, then the player if on board. */
  update(dt: number) {
    for (const q of this.drawn()) if (q.key) this.crew(q, dt);
    const o = this.on; if (!o) return; const P = G.player, q = this.mine();
    if (P.mode !== 'busy') { this.on = null; P.want = this.want; return; } // something else took hold of the player
    if (!q?.bus) { this.off('This bus has finished its run.'); return; }
    const b = q.bus, last = !this.to(b).length;
    if (b.at !== this.at) { this.at = b.at; if (b.at >= 0 && this.open(b.at)) G.ui.toast(last ? `${this.name(b.at)}. Last stop on this map.` : this.name(b.at), 'note', 'Clam Transit'); }
    if (last && !this.to(b, b.s + 2).length /* drawn there as well */ && (b.at < 0 || b.leaves < 3) && !this.napping) { this.off(); return; }
    if (o.seat < 0) {
      const a = G.input.axis(), sn = Math.sin(P.cy), cs = Math.cos(P.cy), wx = -sn * a.y + cs * a.x, wz = -cs * a.y - sn * a.x, y = q.v.g.rotation.y, cb = Math.cos(y), sb = Math.sin(y), mx = wx * cb - wz * sb, mz = wx * sb + wz * cb, m = Math.hypot(mx, mz);
      if (m > .1) { const v = 1.6 * Math.min(1, m); [o.x, o.z] = aisle(o.x + mx / m * v * dt, o.z + mz / m * v * dt); o.yaw = Math.atan2(mx, mz); }
      P.person.play(m > .1 ? 'Walk_Loop' : 'Idle_Loop', .2);
    } else P.person.play('Sitting_Idle_Loop', .3);
    const [sx, sz] = this.spot(o), w = this.world(q, sx, FLOOR, sz); P.carry(w.x, w.y, w.z); P.yaw = q.v.g.rotation.y + (o.seat >= 0 ? 0 : o.yaw); P.person.root.position.copy(w); P.person.root.rotation.set(0, P.yaw, 0);
  }
  private spot(o: { x: number; z: number; seat: number }): [number, number] { return o.seat >= 0 ? [SEATS[o.seat][0], SEATS[o.seat][1] + LAP] : [o.x, o.z]; }

  private crew(q: Drawn, dt: number) {
    const g = q.v.g, d = Math.hypot(g.position.x - G.player.p.x, g.position.z - G.player.p.z);
    if (!q.crew) { if (d > NEAR) return; const c: Rider[] = q.crew = [], k = busNumber(q.key); for (const [l, seat] of [[look(...DRIVERS[k % 2]), -1] as [Look, number], ...FOLK]) void Person.make(l).then(p => { p.play(seat < 0 ? 'Sitting_Desk_Loop' : 'Sitting_Idle_Loop', 0); const [x, z] = seat < 0 ? [0, 0] : SEATS[seat]; if (seat < 0) p.root.position.copy(q.v.cab); else p.root.position.set(x, FLOOR, z + LAP); g.add(p.root); c.push({ p, seat }); }); return; }
    const n = 1 + busNumber(q.key) % 2; for (const c of q.crew) { c.p.root.visible = d < NEAR + 25 && (c.seat < 0 || FOLK.findIndex(f => f[1] === c.seat) < n); if (c.p.root.visible) { c.p.setLod(d < 14 ? 0 : 1); c.p.update(dt); } }
  }
  private taken(q: Drawn, seat: number) { return !!q.crew?.some(c => c.seat === seat && c.p.root.visible); }

  /** Get on at a stop; on board, sit or stand and get off. True while on board: nothing else is offered then. */
  prompts(L: Prompt[]) {
    const P = G.player, o = this.on;
    if (!o) {
      if (P.mode !== 'foot' || G.veh.cur) return false;
      const here = this.here(); if (here && this.canHop()) { L.push({ label: 'Use the bus stop', go: () => void this.use(here), d: .2 }); return false; }
      for (const q of this.drawn()) { const b = q.bus; if (!q.key || !b || !this.stopped(b) || b.leaves < 2) continue; const d = this.world(q, -1.6, 0, 4.7), [, , x, z] = this.d.stops[b.at], g = q.v.g.position; if (Math.hypot(d.x - P.p.x, d.z - P.p.z) > 3 && (Math.hypot(x - P.p.x, z - P.p.z) > 3.5 || Math.hypot(x - g.x, z - g.z) > SIGN)) continue; /* by the door, or at the stop's sign */ const to = this.to(b); L.push(to.length ? { label: `Board the ${b.sign}`, go: () => this.board(q), d: .2 } : { label: `${b.sign}: leaves the map`, go: () => G.ui.toast('This one goes straight out of town, off the map. Try another bus.', 'note', 'Clam Transit'), d: .25 }); }
      return false;
    }
    const q = this.mine(), b = q?.bus; if (!q || !b || this.napping) return true;
    if (o.seat >= 0) { L.push(this.canNap() ? { label: 'Stand up, or nap to a stop', go: () => void this.nap(q), d: .1 } : { label: 'Stand up', go: () => this.stand(), d: .1 }); return true; }
    let bi = -1, bd = .75; for (const [i, s] of SEATS.entries()) { if (this.taken(q, i)) continue; const d = Math.hypot(o.x - s[0] * .45, o.z - s[1] - .25); if (d < bd) { bd = d; bi = i; } } if (bi >= 0) L.push({ label: 'Sit down', go: () => { o.seat = bi; }, d: .3 });
    if (this.stopped(b) && b.leaves > 1 && DOORS.some(([x, z]) => Math.hypot(o.x - x * .9, o.z - z) < 1.2)) L.push({ label: `Get off at ${this.name(b.at)}`, go: () => this.off(), d: .2 });
    return true;
  }
  /** The open stop the player is at: by its sign, or in its shelter. */
  private here() { const p = G.player.p; return stopAt(this.all ??= places(this.d, i => this.open(i)), p.x, p.z, G.veh.shelterNear(p.x, p.z, AT_STOP)); }
  /** Not in the middle of a job or a race: those are about getting there yourself. */
  private canHop() { return idle() && !work.run && !races.run && !together.busy; }
  /** Straight to another stop, or onto a bus that is waiting at this one. */
  private async use(here: Place['at'][0]) {
    const wait = this.drawn().filter(q => { const b = q.bus; if (!q.key || !b || !this.stopped(b) || b.leaves < 2 || !this.to(b).length) return false; const [, , x, z] = this.d.stops[b.at], g = q.v.g.position; return Math.hypot(x - here.x, z - here.z) < AT_STOP && Math.hypot(x - g.x, z - g.z) <= SIGN; });
    const p = G.player.p, seat = G.crowd.seatNear(p.x, p.z), sit = !!seat && G.others.free(seat.x, seat.z), beside = Math.hypot(here.x - p.x, here.z - p.z) < SIGN ? wait : []; // the bench in the shelter would otherwise be out of reach: one key does both
    if (beside.length || sit) {
      const n = await G.ui.choose('Clam Transit', ['Go straight to another stop', ...beside.map(q => `Board the ${q.bus!.sign}`), ...sit ? ['Sit down and wait'] : []]); if (n < 0) return;
      if (n > beside.length) { G.player.sit(seat!.x, seat!.y, seat!.z, seat!.yaw); return; }
      if (n) { const q = beside[n - 1]; if (q.bus && this.stopped(q.bus) && q.bus.leaves > 1) this.board(q); else G.ui.toast('That bus has just left.', 'note', 'Clam Transit'); return; }
    }
    await ride(this.all!, here, () => this.canHop() && G.player.mode === 'foot' && !G.veh.cur && this.here() === here, this.facing);
  }
  private board(q: Drawn) {
    const P = G.player; if (G.veh.cur || !q.bus) return; if (G.carry.busy) G.carry.drop(false); this.on = { key: q.key, x: -.8, z: 4.4, seat: -1, yaw: Math.PI / 2 }; this.at = q.bus.at; P.mode = 'busy'; P.v.set(0, 0, 0); P.speed = 0; P.col.setEnabled(false); this.want = P.want; P.want = 2.2; G.snd.ui('click');
    const to = this.to(q.bus); G.ui.toast(`Next stop: ${this.name(to[0])}. Sit anywhere, and get off by a door at any stop.`, 'note', 'Clam Transit'); G.s.stats.bus = (G.s.stats.bus ?? 0) + 1;
  }
  private stand() { const o = this.on; if (!o || o.seat < 0) return; [o.x, o.z] = aisle(SEATS[o.seat][0] * .4, SEATS[o.seat][1]); o.seat = -1; }
  /** Off by the nearer door and onto the sidewalk: buses often stand a lane or more out, so by the stop's sign when that is close by. A bus that ends its run
   *  just short of its stop (they can run a little behind) lets people off at the stop. */
  private off(say = '') {
    const o = this.on!, P = G.player, q = this.drawn().find(e => e.key === o.key && e.bus), z = Math.abs(o.z - DOORS[0][1]) < Math.abs(o.z - DOORS[1][1]) ? DOORS[0][1] : DOORS[1][1], w = q ? this.world(q, -2.4, 0, z) : P.p.clone(), gap = ([, , x, z0]: TransitData['stops'][0]) => Math.hypot(w.x - x, w.z - z0);
    const s = q?.bus && q.bus.at >= 0 && this.open(q.bus.at) ? this.d.stops[q.bus.at] : this.d.stops.filter((_, i) => this.open(i)).reduce((a, b) => gap(b) < gap(a) ? b : a), l = gap(s); if (l > 1.5 && l < (q ? SIGN : 80)) w.set(s[2] + (w.x - s[2]) / l * .8, G.world.T.at(s[2], s[3]), s[3] + (w.z - s[3]) / l * .8);
    this.land(w.x, w.y, w.z, (q?.v.g.rotation.y ?? P.yaw) - Math.PI / 2); if (say) G.ui.toast(say, 'note');
  }
  private land(x: number, y: number, z: number, yaw: number) { const P = G.player; this.on = null; this.at = -2; P.mode = 'foot'; P.col.setEnabled(true); P.want = this.want; P.teleport(x, P.floor(x, y + 2, z, 6), z, yaw); P.person.play('Idle_Loop', .2); }

  /** A nap skips the ride: only alone, since everyone online shares one clock, and not while a job or a race is timed. */
  private canNap() { return !G.net.on && !work.run && !G.trials.run; }
  private async nap(q: Drawn) {
    const b = q.bus; if (!b) return; const to = this.to(b).slice(0, 7), n = await G.ui.choose('Clam Transit', ['Stand up', ...to.map(i => `Nap to ${this.name(i)}`)]); if (!this.on || n < 0) return; if (n === 0) { this.stand(); return; }
    const [, , x, z] = this.d.stops[to[n - 1]]; this.napping = true; await G.ui.fade(true);
    try { if (this.on) { const T = G.world.T; this.land(x, T.at(x, z), z, G.player.yaw); await G.ui.wait(() => G.world.ready(x, z), 6000); G.player.teleport(x, G.player.floor(x, T.at(x, z) + 2, z, 6), z, G.player.yaw); G.ui.toast(`${this.name(to[n - 1])}. You woke up just in time.`, 'note', 'Clam Transit'); } } finally { this.napping = false; await G.ui.fade(false); }
  }

  /** For this player's packet: the bus, the seat (255 when standing) and the place in the bus, in fields a rider has no other use for. */
  wire() { const o = this.on; if (!o) return null; return { car: busNumber(o.key), paint: o.seat < 0 ? 255 : o.seat, lean: clamp(o.x / 2, -.6, .6), pitch: o.z / 4 }; }
  /** Another rider, on this copy of the bus. Without the bus (not drawn yet), where their packet says. */
  remote(s: State): { p: THREE.Vector3; yaw: number } {
    let q: Drawn | null = null, best = 60; for (const e of this.drawn()) { if (!e.key || busNumber(e.key) !== s.car) continue; const d = Math.hypot(e.v.g.position.x - s.x, e.v.g.position.z - s.z); if (d < best) { best = d; q = e; } }
    if (!q) return { p: new V3(s.x, s.y, s.z), yaw: s.yaw }; const [x, z] = this.spot({ x: s.lean * 2, z: s.pitch * 4, seat: s.paint !== undefined && s.paint < SEATS.length ? s.paint : -1 }); return { p: this.world(q, x, FLOOR, z), yaw: s.yaw };
  }
}
