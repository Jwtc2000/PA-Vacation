// The boats a player can steer: where they lie, how they move, the way out to sea, crab pots from a boat, and the orcas.
import fs from 'fs';
import { ground, LAKE, seg, within } from './pa_ground';
import DECKS from '../src/regions/pa/fleet/decks.json';
import { PIERS, SHIPS } from '../src/regions/pa/fleet/berths';
import { BOATS, ahead, berths, clutter, feet, floats, gap as space, inStrait, lie, sail, type Way } from '../src/regions/pa/boats/float';
import { haul, holds, potAt, potPlace } from '../src/regions/pa/trade/sea';
import { mend } from '../src/regions/pa/trade/save';
import { PODS } from '../src/regions/pa/shore/orcas';
import { WIRE } from '../src/vehicles/models';
import { SECRET } from '../server/move.js';

const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
const all = [...clutter(), { ...SHIPS.log, w: 13.6, l: 82 }, { ...SHIPS.tug, w: 4.4, l: 13 }, { ...SHIPS.tanker, w: 20, l: 112 }], gap = (x: number, z: number) => space(x, z, all), boxes = all;

export function every_boat_floats_clear_of_the_docks() {
  ok(berths().filter(q => q.slip).length === 5, 'three empty slips in the marina and two at City Pier');
  for (const q of berths()) { const b = BOATS[q.type], p = lie(q, ground, LAKE); ok(floats(b, p.x, p.z, p.yaw, ground, LAKE), `${q.id} is aground`); for (const [x, z] of feet(b, p.x, p.z, p.yaw)) ok(gap(x, z) > .05, `${q.id} touches something at ${x.toFixed(1)}, ${z.toFixed(1)}: ${gap(x, z).toFixed(2)}`); }
}
/** Spreads out from the open strait over water wide and deep enough for a skiff, 2 m at a time, and has to come by every berth. */
export function every_boat_can_reach_the_strait() {
  const S = 2, X0 = -2000, Z0 = -2760, W = 2300, H = 1390, near = new Uint8Array(W * H), seen = new Uint8Array(W * H); for (const b of boxes) { const r = Math.max(b.w, b.l) + 6; for (let i = Math.floor((b.x - r - X0) / S); i <= (b.x + r - X0) / S; i++) for (let j = Math.floor((b.z - r - Z0) / S); j <= (b.z + r - Z0) / S; j++) if (i >= 0 && j >= 0 && i < W && j < H) near[j * W + i] = 1; }
  // some building outlines stand in the water: those are walls too
  const wall = new Uint8Array(W * H); for (const n of fs.readdirSync('public/data-pa/c')) { const [cx, cz] = n.split(/[_.]/).map(Number); if (cx * 128 > X0 + W * S || cx * 128 + 128 < X0 || cz * 128 > Z0 + H * S || cz * 128 + 128 < Z0) continue; for (const { p } of (JSON.parse(fs.readFileSync(`public/data-pa/c/${n}`, 'utf8')) as { b?: { p: number[] }[] }).b ?? []) { const xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2); for (let i = Math.floor((Math.min(...xs) - 1.2 - X0) / S); i <= (Math.max(...xs) + 1.2 - X0) / S; i++) for (let j = Math.floor((Math.min(...zs) - 1.2 - Z0) / S); j <= (Math.max(...zs) + 1.2 - Z0) / S; j++) { if (i < 0 || j < 0 || i >= W || j >= H) continue; const x = X0 + i * S, z = Z0 + j * S; let d = within(x, z, p) ? 0 : 9; for (let k = 0; k < p.length && d; k += 2) d = Math.min(d, seg(x, z, p[k], p[k + 1], p[(k + 2) % p.length], p[(k + 3) % p.length])); if (d < 1.1) wall[j * W + i] = 1; } } }
  for (const o of [...PIERS.map(p => p.flat()), ...DECKS.map(q => q.p)]) for (let i = 0; i < W; i++) { const x = X0 + i * S; if (x < Math.min(...o.filter((_, k) => k % 2 === 0)) - 3 || x > Math.max(...o.filter((_, k) => k % 2 === 0)) + 3) continue; for (let j = 0; j < H; j++) if (within(x, Z0 + j * S, o)) wall[j * W + i] = 1; }
  const at = berths().map(q => ({ q, ...lie(q, ground, LAKE) })), start = 1000, Q = [start]; seen[start] = 1;
  for (let n = 0; n < Q.length; n++) { const c = Q[n], i = c % W, j = (c - i) / W; for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + d, k = J * W + I; if (I < 0 || J < 0 || I >= W || J >= H || seen[k] || wall[k]) continue; const x = X0 + I * S, z = Z0 + J * S; if (LAKE - ground(x, z) < .48 || near[k] && gap(x, z) < 1.1) continue; seen[k] = 1; Q.push(k); } }
  const lost = at.filter(p => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const i = Math.round((p.x - X0) / S) + a, j = Math.round((p.z - Z0) / S) + b; if (j >= 0 && seen[j * W + i]) return false; } return true; }).map(p => p.q.id); ok(!lost.length, `no way out for ${lost.join(', ')} (${Q.length} cells reached)`);
}
export function they_steer_like_boats() {
  const run = (id: 'skiff' | 'kayak', gas: number, wheel: number, fast: boolean, t: number, s: Way = { yaw: 0, vx: 0, vz: 0, spin: 0 }) => { for (let i = 0; i < t * 60; i++) sail(s, BOATS[id], gas, wheel, fast, 1 / 60); return s; };
  for (const id of ['skiff', 'kayak'] as const) { const b = BOATS[id]; ok(Math.abs(ahead(run(id, 1, 0, false, 20)) - b.top) < .1, id + ' top speed'); ok(Math.abs(ahead(run(id, 1, 0, true, 20)) - b.fast) < .1, id + ' fast'); ok(Math.abs(ahead(run(id, -1, 0, false, 20)) + b.back) < .1, id + ' astern'); ok(run(id, 1, 1, false, 1).yaw < -.2, id + ' turns right'); ok(ahead(run(id, 0, 0, false, 15, run(id, 1, 0, false, 10))) < .1, id + ' drifts to a stop'); }
  ok(Math.abs(run('kayak', 0, 1, false, 3).yaw) > 1.2, 'a kayak turns on the spot'); ok(Math.abs(run('skiff', 0, 1, false, 3).yaw) < .5, 'a skiff hardly does'); const s = run('skiff', 1, 0, true, 8); run('skiff', 1, 1, true, .8, s); ok(Math.abs(s.vx * Math.cos(s.yaw) - s.vz * Math.sin(s.yaw)) > 1, 'a skiff slides in a fast turn');
}
export function pots_from_a_boat_are_kept() {
  const at = potAt(-1234.4, -2050.6); ok(potPlace(at)!.join() === '-1234,-2051', at); ok(potPlace('pier') === null && potPlace('sea:x,1') === null, 'names of spots are not places'); ok(mend({ pots: 2, out: [{ at, t: 5 }] }).out[0].at === at, 'survives the save');
  ok(holds(1) === 6 && holds(5) === 10 && holds(3.4) > 6, 'deep water holds more'); let a = 0, b = 0; for (let s = 1; s < 60; s++) { a += haul(300, s).length; b += haul(300, s, holds(5)).length; } ok(b > a * 1.4, `${a} ${b}`);
}
export function boats_come_last_on_the_wire() { ok(WIRE[SECRET] === 'uwfm', 'the secret car kept its number'); ok(WIRE.slice(-5).join() === 'skiff,kayak,dirtbike,taxi,rentaltruck', WIRE.slice(-5).join()); ok(WIRE.length < 255, 'fits in a byte'); }
export function boats_can_follow_the_outer_pod() { for (const [x, z] of PODS[0].way) { ok(inStrait(x, z), `${x}, ${z}`); ok(LAKE - ground(x, z) > 2, `shallow at ${x}, ${z}`); } }
