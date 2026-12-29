/** The rules of the road for Port Angeles' traffic: the posted speed limits, school zones, stop signs and turns that are not allowed.
 *  tools/pa/road_rules.py writes them to rules.json by the numbers streets have in nav.json. vehicles.ts asks here how fast a car may go, how far it may roll, and where it may turn. */
import { REGION } from '../../core/region';

type Way = 1 | -1;
/** speed: miles per hour for every street. school: the streets of school zones. stop: street, 1 if the sign is at its far end, metres before the corner. ban: street, end, and the street it must not lead to. */
export interface RuleData { speed: number[]; school: number[]; stop: [number, Way, number][]; ban: [number, Way, number][] }
interface Street { a: number; b: number; l: number; c: string; n?: string }
/** Anything that moves on the streets: its middle, the way it goes (a unit vector), and its speed. */
export interface Mover { x: number; z: number; fx: number; fz: number; v: number }
/** What the rules keep about a car. `halt` is the stop sign it stands at, since when (0 while it still rolls up to it), and whether it may go. */
export interface Ruled { e: number; d: Way; s: number; v: number; /** How this driver takes the limit: .9 a little under it, 1.08 a little over. */ zeal?: number; halt?: { k: number; node: number; t: number; go?: boolean } }

const MPH = .44704, SCHOOL = 20;
/** How long a car stands at a stop sign at least; how many seconds away others must be before it goes; and how long it waits for that before a smaller gap will do. */
export const REST = 1.1, SPARE = 5, PATIENCE = 14;

/** School zones count on school days, as children come and go. The zones are the city's; the hours and the holidays are a guess. day is G.s.day, counted from Monday 5 January 1970. */
export function schoolHours(day: number, hour: number) {
  if (day % 7 > 4 || !(hour >= 7.75 && hour < 9.25 || hour >= 14.25 && hour < 15.75)) return false; const t = new Date((day + 4) * 864e5), m = t.getUTCMonth() + 1, d = m * 100 + t.getUTCDate(); return d > 102 && d < 1220 && !(d > 615 && d < 902);
}

export class Rules {
  private school: Set<number>; private stops = new Map<number, number>(); private bans = new Set<string>(); private signed = new Set<number>(); /** School zones are in force. */ slow = false; /** How fast people drive for the weather, as a share of the usual (slick.ts). */ ease = 1;
  constructor(readonly d: RuleData, private E: readonly Street[], private N: readonly number[]) {
    this.school = new Set(d.school); for (const [e, s, m] of d.stop) { this.stops.set(this.key(e, s), m); this.signed.add(this.node(e, s)); } for (const b of d.ban) this.bans.add(b.join());
  }
  private key(e: number, d: Way) { return e * 2 + (d > 0 ? 1 : 0); }
  private node(e: number, d: Way) { return d > 0 ? this.E[e].b : this.E[e].a; }
  /** Metres a second. */
  limit(e: number) { return MPH * Math.min(this.d.speed[e] ?? ({ pri: 45, mot: 45, sec: 45, unc: 25 }[this.E[e].c] ?? 35) /* the roads out of town, a guess */, this.slow && this.school.has(e) ? SCHOOL : 99); }
  /** How fast a car goes now on its way to the limit: down to a lower one gently, not at once. */
  pace(c: Ruled, dt: number) { const l = this.limit(c.e) * (c.zeal ?? 1) * this.ease; return c.v > l ? Math.max(l, c.v - 1.8 * dt) : l; }
  /** Is this turn allowed? */
  may(e: number, d: Way, to: number) { return !this.bans.has(`${e},${d},${to}`); }
  /** True on a street that runs on past a corner where others have to stop. */
  first(e: number, d: Way) { return this.signed.has(this.node(e, d)) && !this.stops.has(this.key(e, d)); }
  /** Metres before the corner where cars stop, or 0. */
  line(e: number, d: Way) { return this.stops.get(this.key(e, d)) ?? 0; }
  /** How far a car may still roll because of a stop sign: Infinity when none holds it. half is half its length, out the way it leaves the corner, t the time in seconds.
   *  me is the car as others see it, others lists what else moves nearby, cars the rest of the traffic. */
  hold(c: Ruled, me: Mover, half: number, out: { x: number; z: number } | null, t: number, others: () => Iterable<Mover>, cars: readonly Ruled[]): number {
    const at = this.line(c.e, c.d); if (!at) { c.halt = undefined; return Infinity; } const E = this.E[c.e], rem = E.l - c.s, k = this.key(c.e, c.d), node = this.node(c.e, c.d); if (rem > 70) return Infinity;
    if (c.halt?.k !== k) c.halt = rem - half < at - 2 ? { k, node, t, go: true } : { k, node, t: 0 }; // one that starts out past the line drives on
    const h = c.halt, left = rem - half - at; if (h.go) return Infinity; if (!h.t) { if (c.v < .35 && left < 1.5) h.t = t; return left + 1.1; } // the driver stops with 1.2 m to spare: with the bumper just short of the line
    const wait = t - h.t; if (wait < REST) return 0;
    for (const o of cars) if (o !== c && o.halt && o.halt.node === node && o.halt.k !== k && o.halt.t && !o.halt.go && o.halt.t < h.t && wait < PATIENCE) return 0; // whoever stopped first goes first
    if (wait < PATIENCE * 2 && !this.clear(me, node, out, wait > PATIENCE ? SPARE * .55 : SPARE, others())) return 0; h.go = true; return Infinity;
  }
  /** Is nothing on its way through the corner? */
  private clear(c: Mover, node: number, out: { x: number; z: number } | null, spare: number, others: Iterable<Mover>) {
    const X = this.N[node * 2], Z = this.N[node * 2 + 1], right = out ? c.fx * out.z - c.fz * out.x > .5 : false;
    for (const o of others) {
      if (o.v < .8) continue; const dx = X - o.x, dz = Z - o.z, far = dx * o.fx + dz * o.fz; if (far < -5 || far > o.v * spare + 5 || Math.abs(dx * o.fz - dz * o.fx) > 9) continue;
      if (o.fx * c.fx + o.fz * c.fz > .8 && (o.x - c.x) * c.fx + (o.z - c.z) * c.fz < 3) continue; // behind it, or beside it, going the same way
      if (right && out && o.fx * out.x + o.fz * out.z < .3 && far > 4) continue; return false; // turning right only the side it joins matters
    } return true;
  }
}
/** Loads the rules of a region that has them. */
export async function rules(g: { n: number[]; e: Street[] }) {
  if (REGION.id !== 'pa') return undefined; const r = await fetch(REGION.data + 'rules.json'); if (!r.ok) throw new Error('Missing game data: rules.json'); return new Rules(await r.json() as RuleData, g.e, g.n);
}
