// The planes a player can fly: where they stand, how they take off, fly and land, what other players are sent, and what the server allows.
import fs from 'fs';
import { wall, within } from './pa_ground';
import { ground as land } from '../server/ground.js';
import { FASTEST, FLEET, FLYERS, RUNWAYS, SKY, STANDS, WIRE_BANK, BANK, field, fly, homeward, past, slowest, type Flight, type Ground, type PlaneId, type Stick, type Touch } from '../src/regions/pa/planes/flight';
import { MODES, pack, unpack, type State } from '../src/net/proto';
import { CAPS, TOWN } from '../server/move.js';

/** The ones with wings; helicopters are in pa_copters.test.ts. */
const WINGS = FLEET.filter(id => !FLYERS[id].rotor);
/** The whole map's ground, past the detailed part around the town too. */
const ground = (x: number, z: number) => land('pa').at(x, z) as number;
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const still = (o: Partial<Flight> = {}): Flight => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, bank: 0, path: 0, v: 0, gas: 0, ground: true, ...o }), flat: Ground = () => ({ y: 0, wet: false }), soft: Ground = () => ({ y: 0, wet: false, soft: true });
const run = (f: Flight, id: PlaneId, s: number, c: Partial<Stick>, at: Ground = flat) => { let t: Touch = {}; for (let i = 0; i < s * 60; i++) { t = fly(f, FLYERS[id], { gas: 0, turn: 0, lift: 0, ...c }, at, 1 / 60); if (t.crash || t.down !== undefined) return t; } return t; };
const chunk = (x: number, z: number) => JSON.parse(fs.readFileSync(`public/data-pa/c/${Math.floor(x / 128)}_${Math.floor(z / 128)}.json`, 'utf8')) as { p?: [string, number, number][]; t?: number[]; r?: { p: number[]; w: number }[]; a?: { k: string; p: number[] }[] };

/** Every plane stands on level ground, clear of buildings, trees, other planes and streets, and can roll straight out. */
export function every_plane_stands_clear() {
  for (const q of STANDS) {
    if (!FLYERS[q.type].rotor) for (let d = 0; d < 32; d += 2) for (const w of [-5.5, 0, 5.5]) {
      const x = q.x + Math.sin(q.yaw) * d + Math.cos(q.yaw) * w, z = q.z + Math.cos(q.yaw) * d - Math.sin(q.yaw) * w, c = chunk(x, z), at = `${q.id}, ${d} m out at ${x.toFixed()}, ${z.toFixed()}`; ok(wall(x, z) > 2, `building by ${at}`);
      for (const p of c.p ?? []) ok(Math.hypot(p[1] - x, p[2] - z) > (p[0].startsWith('plane') ? 8 : 1.5), `${p[0]} by ${at}`); for (let i = 0; i < (c.t?.length ?? 0); i += 5) ok(Math.hypot(c.t![i] - x, c.t![i + 1] - z) > 3, `tree by ${at}`);
    }
    for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) ok(Math.abs(ground(q.x + a, q.z + b) - ground(q.x, q.z)) < .6, `${q.id} is on a slope`);
    if (q.id !== 'lawson' && q.id !== 'hospital') ok(chunk(q.x, q.z).a?.some(a => a.k === 'P' && within(q.x, q.z, a.p)), `${q.id} is not on pavement`); for (const o of STANDS) ok(o === q || Math.hypot(o.x - q.x, o.z - q.z) > 14, `${q.id} and ${o.id} touch`);
  }
}
/** From a standstill, up in less than half of the shortest runway, on grass too. */
export function they_take_off_from_every_runway() {
  const short = Math.min(...RUNWAYS.map(r => Math.hypot(r.a[0] - r.b[0], r.a[1] - r.b[1]))), L: string[] = [];
  for (const id of WINGS) for (const at of [flat, soft]) { const f = still(); for (let i = 0; i < 60 * 60 && f.y < 15; i++) fly(f, FLYERS[id], { gas: 1, turn: 0, lift: f.v > FLYERS[id].stall ? 1 : 0 }, at, 1 / 60); ok(f.y >= 15 && f.z < short / 2, `${id}: ${f.y.toFixed()} m up after ${f.z.toFixed()} m`); L.push(f.z.toFixed()); } return `${L.join(', ')} m`;
}
export function nobody_takes_off_too_slow() { const f = still({ v: 15 }); run(f, 'redtail', 2, { gas: 0, lift: 1 }); ok(f.ground, 'up at walking pace'); }
export function they_fly_level_when_left_alone() { for (const id of WINGS) { const f = still({ y: 300, v: 45, gas: .7, ground: false, pitch: .3, bank: .8, path: .2 }); run(f, id, 6, {}); const y = f.y; run(f, id, 30, {}); ok(Math.abs(f.y - y) < 4 && Math.abs(f.bank) < .01, `${id} went from ${y.toFixed()} to ${f.y.toFixed()}`); } }
export function they_climb_and_turn() {
  for (const id of WINGS) {
    const f = still({ y: 300, v: 50, gas: 1, ground: false }); run(f, id, 30, { lift: 1 }); ok(f.y > 460, `${id} climbed to ${f.y.toFixed()}`); ok(f.v > slowest(FLYERS[id], 0), `${id} stalled in a climb at ${f.v.toFixed(1)}`);
    const t = still({ y: 300, v: 50, gas: .8, ground: false }); run(t, id, 5, { turn: 1 }); ok(t.yaw < -.7 && t.bank > .8, `${id} turns right: ${t.yaw.toFixed(2)}`); const l = still({ y: 300, v: 50, gas: .8, ground: false }); run(l, id, 5, { turn: -1 }); ok(l.yaw > .7, `${id} turns left`);
    const d = still({ y: 2500, v: 60, gas: 1, ground: false }); run(d, id, 40, { lift: -1 }); ok(d.v <= FASTEST, `${id} dives at ${d.v.toFixed()}`);
  }
}
/** Without power it glides, and touches down softly by itself if the player only waits. */
export function they_glide_down_to_a_landing() {
  for (const id of WINGS) { const f = still({ y: 40, v: 40, ground: false }), t = run(f, id, 90, {}); ok(t.down !== undefined && f.ground, `${id} never landed: ${JSON.stringify(t)} at ${f.y.toFixed(1)}`); ok(t.down! < 5, `${id} came down at ${t.down!.toFixed(1)} m/s`); const z = f.z; run(f, id, 12, { gas: -1 }); ok(f.v < 1 && f.z - z < 250, `${id} rolled ${(f.z - z).toFixed()} m`); }
}
export function a_dive_into_the_ground_or_the_sea_is_a_crash() { ok(run(still({ y: 100, v: 60, ground: false }), 'redtail', 20, { lift: -1 }).crash === 'ground', 'ground'); ok(run(still({ y: 20, v: 40, ground: false }), 'redtail', 60, {}, () => ({ y: 0, wet: true })).crash === 'water', 'water'); ok(run(still({ y: 100, v: 55, ground: false, gas: .8 }), 'redtail', 60, {}, (_x, z) => ({ y: z > 300 ? 200 : 0, wet: false })).crash === 'ground', 'a hillside'); }
export function past_the_edge_they_come_back() { for (const [x, z, yaw] of [[SKY.x0 - 5, 0, -Math.PI / 2], [SKY.x1 + 5, 0, Math.PI / 2], [0, SKY.z0 - 5, Math.PI], [0, SKY.z1 + 5, 0]]) { const f = still({ x, z, yaw, y: 300, v: 55, gas: .8, ground: false }); let far = 0; for (let i = 0; i < 3600 && past(f.x, f.z); i++) { fly(f, FLYERS.redtail, { gas: 0, turn: homeward(f), lift: 0 }, flat, 1 / 60); far = Math.max(far, SKY.x0 - f.x, f.x - SKY.x1, SKY.z0 - f.z, f.z - SKY.z1); } ok(!past(f.x, f.z) && far < 500, `from ${x}, ${z}: ${far.toFixed()} m out`); } }
export function landings_know_their_field() { ok(field(-5000, -71) === 'the airport', 'airport'); ok(field(2352, 4347) === 'Lawson Airpark', 'Lawson'); ok(field(1264, -2548) === 'Ediz Hook', 'the Hook'); ok(!field(0, 0), 'downtown'); }
export function others_see_the_bank_and_the_server_allows_it() {
  const s = { t: 1000, x: 1, y: 300, z: 2, yaw: 1, clip: 'Idle_Loop', rate: 1, mode: 'plane', ground: false, talk: false, busy: false, away: false, drift: false, flip: 0, lean: -BANK * WIRE_BANK, push: .7, trick: 0, pitch: -.3, wall: 0, wn: 0, wd: 0, body: false, car: 2, paint: 0 } as State, r = unpack(new DataView(pack(s)), 0, 1000);
  ok(r.mode === 'plane' && r.car === 2 && Math.abs(-r.lean / WIRE_BANK - BANK) < .02 && Math.abs(r.pitch + .3) < .02 && Math.abs(r.push - .7) < .01, JSON.stringify(r)); const i = MODES.indexOf('plane'); ok(CAPS.length === MODES.length && CAPS[i].n === 'plane' && TOWN.caps[i].h > FASTEST && TOWN.caps[i].air, 'the server knows planes');
}
