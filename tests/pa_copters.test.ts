// The helicopters a player can fly: where they stand, how they lift off, hang, fly and land, and the seats of those who ride along.
import fs from 'fs';
import { wall } from './pa_ground';
import { ground as land } from '../server/ground.js';
import { CEILING, FLEET, FLYERS, STANDS, type Flight, type Ground, type Stick, type Touch } from '../src/regions/pa/planes/flight';
import { CLIMB, HIT, OVER_SEA, TOP, hover } from '../src/regions/pa/planes/heli';
import { INSIDE } from '../src/regions/pa/duty';
import { REACH } from '../src/regions/pa/planes/copter';
import { SEATS, seat } from '../src/regions/pa/planes/riders';
import { pack, unpack, type State } from '../src/net/proto';
import { TOWN } from '../server/move.js';

const ground = (x: number, z: number) => land('pa').at(x, z) as number, ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const still = (o: Partial<Flight> = {}): Flight => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, bank: 0, path: 0, v: 0, gas: 0, ground: true, ...o }), flat: Ground = () => ({ y: 0, wet: false }), sea: Ground = () => ({ y: 0, wet: true });
const run = (f: Flight, s: number, c: Partial<Stick> = {}, at: Ground = flat) => { let t: Touch = {}; for (let i = 0; i < s * 60; i++) { t = hover(f, { gas: 0, turn: 0, lift: 0, ...c }, at, 1 / 60); if (t.crash || t.down !== undefined) return t; } return t; };

export function they_stand_clear_and_level() {
  const L = STANDS.filter(s => FLYERS[s.type].rotor); ok(L.length === 2, `${L.length} helicopters`); for (const q of L) {
    ok(wall(q.x, q.z) > REACH + 2, `${q.id} is by a building`); const c = JSON.parse(fs.readFileSync(`public/data-pa/c/${Math.floor(q.x / 128)}_${Math.floor(q.z / 128)}.json`, 'utf8')) as { p?: [string, number, number][]; t?: number[] };
    for (const p of c.p ?? []) ok(Math.hypot(p[1] - q.x, p[2] - q.z) > REACH + 1.5, `${p[0]} by ${q.id}`); for (let i = 0; i < (c.t?.length ?? 0); i += 5) ok(Math.hypot(c.t![i] - q.x, c.t![i + 1] - q.z) > REACH + 1.5, `tree by ${q.id}`);
    for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) ok(Math.abs(ground(q.x + a, q.z + b) - ground(q.x, q.z)) < .4, `${q.id} is on a slope`);
  }
}
export function up_and_then_it_hangs() {
  const f = still(); run(f, 5); ok(f.ground, 'up by itself'); run(f, 5, { lift: 1 }); ok(!f.ground && f.y > 15 && Math.hypot(f.x, f.z) < .1, `${f.y.toFixed(1)} m up`); run(f, 3); const y = f.y; run(f, 60); ok(Math.abs(f.y - y) < .2 && Math.abs(f.v) < .05, `drifted ${(f.y - y).toFixed(2)} m`);
}
export function it_goes_turns_and_stops() {
  const f = still({ y: 100, ground: false }); run(f, 25, { gas: 1 }); ok(f.v > TOP * .95 && f.v <= TOP + 1, `${f.v.toFixed()} m/s`); ok(Math.abs(f.y - 100) < 1, 'height kept'); const z = f.z; run(f, 12); ok(Math.abs(f.v) < .5 && f.z - z < 350, `stops in ${(f.z - z).toFixed()} m`);
  run(f, 2, { turn: 1 }); ok(f.yaw < -1.5, 'turns right on the spot'); run(f, 5, { gas: -1 }); ok(f.v < -8, 'backwards'); const h = still({ y: CEILING - 20, ground: false }); run(h, 30, { lift: 1 }); ok(h.y <= CEILING, `${h.y.toFixed()} m`);
}
/** Down held all the way is a good landing, from any height. */
export function holding_down_lands_softly() { for (const y of [3, 40, 400]) { const f = still({ y, ground: false }), t = run(f, 90, { lift: -1 }); ok(t.down !== undefined && t.down < 1.6 && f.ground, `from ${y} m: ${JSON.stringify(t)}`); } }
export function it_does_not_go_into_the_water() { const f = still({ y: 30, ground: false }); ok(!run(f, 30, { lift: -1 }, sea).crash && Math.abs(f.y - OVER_SEA) < .05 && !f.ground, `${f.y.toFixed(2)} m`); }
export function it_rises_over_the_hills_ahead() {
  const hill: Ground = (_x, z) => ({ y: Math.max(0, Math.min(500, (z - 400) * .35)), wet: false }), f = still({ y: 30, ground: false }); let low = 99; for (let i = 0; i < 60 * 45; i++) { ok(!hover(f, { gas: 1, turn: 0, lift: 0 }, hill, 1 / 60).crash, `into the hill at ${f.z.toFixed()}`); low = Math.min(low, f.y - hill(f.x, f.z).y); } ok(low > 1 && f.y > 480, `${low.toFixed(1)} m over it`); return `${low.toFixed(1)} m clear`;
}
/** Straight up the real mountains from town, hands on nothing but the way ahead. */
export function it_crosses_the_real_mountains() { const a = Math.atan2(-5110, 16430), f = still({ x: 0, z: 600, y: 120, yaw: a, ground: false }), at: Ground = (x, z) => ({ y: ground(x, z), wet: false }); for (let i = 0; i < 60 * 240; i++) ok(!hover(f, { gas: 1, turn: 0, lift: 0 }, at, 1 / 60).crash, `hit the ground at ${f.x.toFixed()}, ${f.z.toFixed()}`); return `${Math.hypot(f.x, f.z - 600).toFixed()} m`; }
export function steep_ground_is_no_place_to_stand() { const f = still({ y: 10, ground: false }); let steep = false; for (let i = 0; i < 900; i++) steep = !!hover(f, { gas: 0, turn: 0, lift: -1 }, (x) => ({ y: x, wet: false }), 1 / 60).steep || steep; ok(steep && !f.ground, 'stood on a cliff'); const v = still({ y: 2, ground: false, go: HIT + 20 }); ok(run(v, 5, { gas: 1, lift: -1 }, (_x, z) => ({ y: z > 20 ? 30 : 0, wet: false })).crash === 'ground', 'a cliff at speed'); }
export function the_server_allows_it_and_seats_fit() {
  const plane = TOWN.caps.find((c: { n: string }) => c.n === 'plane')!; ok(plane.h > TOP && plane.up > Math.max(CLIMB, 30), 'too fast for the server'); for (const id of FLEET) if (FLYERS[id].rotor) ok(FLEET.indexOf(id) > 2, 'the planes keep their numbers');
  ok(FLEET.length < INSIDE, 'numbers'); const s = { t: 1000, x: 1, y: 300, z: 2, yaw: 1, clip: 'Idle_Loop', rate: 1, mode: 'plane', ground: false, talk: false, busy: false, away: false, drift: false, flip: 0, lean: 0, push: 0, trick: 0, pitch: 0, wall: 0, wn: 0, wd: 0, body: false, car: INSIDE, paint: 3 } as State, r = unpack(new DataView(pack(s)), 0, 1000); ok(r.mode === 'plane' && r.car === INSIDE && r.paint === 3, 'the seat is sent');
  ok(SEATS.length === 4 && seat([]) === 1 && seat([1, 3]) === 2 && seat([1, 2, 3]) === 0, 'seats');
}
