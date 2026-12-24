// Riding Clam Transit (src/regions/pa/rider.ts): where people may stand, where they step off, and how a rider is sent to others.
import fs from 'fs';
import { pack, unpack, type State } from '../src/net/proto';
import { ahead, aisle, busNumber, SIGN } from '../src/regions/pa/rider';
import { busesAt, LANE, pointAt, rightOf, type TransitData } from '../src/regions/pa/transit';
import { DOORS, SEATS } from '../src/vehicles/busmodel';
import { REACH } from '../src/regions/pa/reach';
import { inside } from '../src/world/bounds';
import { ground, LAKE, wall } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D: TransitData = JSON.parse(fs.readFileSync('public/data-pa/transit.json', 'utf8'));

/** At every stop on the map, the sign that people step off beside is close to both doors, or the doors open onto dry ground clear of buildings. */
export function everyStopHasRoomToStepOff() {
  const bad: string[] = []; for (const r of D.routes) for (const p of r.pats) for (const [i, s] of p.stops) {
    if (i < 0) continue; const c = pointAt(p, s); if (!c) continue;
    for (const [, z] of DOORS) { const q = rightOf(c.x + Math.sin(c.yaw) * z, c.z + Math.cos(c.yaw) * z, c.yaw, LANE + 2.4); if (Math.hypot(D.stops[i][2] - q.x, D.stops[i][3] - q.z) > SIGN && (ground(q.x, q.z) < LAKE + .3 || wall(q.x, q.z) < .4)) bad.push(`${r.n} ${D.stops[i][1]} door ${z}: ${wall(q.x, q.z).toFixed(1)} m from a wall, ground ${ground(q.x, q.z).toFixed(1)}`); }
  } ok(!bad.length, [...new Set(bad)].join('\n'));
}
/** A nap ends at the stop's own sign, which also has to be a place to stand. */
export function everyStopSignStandsInTheOpen() { const bad = D.stops.filter(([, , x, z]) => ground(x, z) < LAKE + .3 || wall(x, z) < .3).map(([, n, x, z]) => `${n}: ${wall(x, z).toFixed(1)}`); ok(!bad.length, bad.join(', ')); }
/** Stops ahead shrink to none by the last one on the map, so nobody is carried off it. */
export function stopsAheadRunOut() {
  for (const r of D.routes) for (const p of r.pats) { const all = ahead(p, -1), on = p.stops.filter(([i]) => i >= 0); ok(all.length === on.length, `${r.n}: ${all.length} of ${on.length}`); if (on.length) ok(ahead(p, on.at(-1)![1]).length === 0 && ahead(p, on[0][1]).length === on.length - 1, `${r.n}: wrong stops ahead`); }
}
export function standingStaysInTheAisle() {
  for (let x = -3; x <= 3; x += .2) for (let z = -8; z <= 8; z += .2) { const [a, b] = aisle(x, z); ok(a >= -1.02 && a <= .3 && b >= -4.85 && b <= 4.95, `${a},${b}`); if (b < 3.9 && Math.abs(b) > .6) ok(Math.abs(a) <= .3, `among the seats at ${a},${b}`); }
}
/** Buses out at once seldom share a number, and the number fits the byte it is sent in. */
export function busNumbersFitAByte() {
  let pairs = 0, same = 0; for (let h = 6; h < 22; h++) { const L = busesAt(D, Date.UTC(2027, 0, 13, h + 8, 20)).map(b => busNumber(b.key)); for (const [i, a] of L.entries()) { ok(Number.isInteger(a) && a >= 0 && a < 251, `${a}`); for (const b of L.slice(i + 1)) { pairs++; if (a === b) same++; } } }
  ok(pairs > 50 && same / pairs < .05, `${same} of ${pairs} pairs share a number`);
}
/** Seat, and the place of someone standing, come out of the packet as they went in. */
export function riderSurvivesThePacket() {
  const s = { t: 1000, x: 10, y: 20, z: 30, yaw: 1, clip: 'Idle_Loop', rate: 1, mode: 'transit', ground: true, talk: false, busy: false, away: false, drift: false, flip: 0, push: 0, trick: 0, wall: 0, wn: 0, wd: 0, body: false, car: 250, paint: 255, lean: -1.02 / 2, pitch: 4.95 / 4 } as State;
  const o = unpack(new DataView(pack(s)), 0, 1000); ok(o.mode === 'transit' && o.car === 250 && o.paint === 255 && Math.abs(o.lean * 2 + 1.02) < .02 && Math.abs(o.pitch * 4 - 4.95) < .04, JSON.stringify(o)); ok(SEATS.length < 255, 'too many seats');
}
/** Nearly every stop is inside where players may walk; buses pass the others by for riders, and every route but the two that go straight out of town (Bainbridge and Hurricane Ridge) has two or more to ride between. */
export function ridersStayOnTheMap() {
  const open = (i: number) => i >= 0 && inside(D.stops[i][2], D.stops[i][3], REACH.pa) > 5, shut = D.stops.filter((_, i) => !open(i)).map(s => s[1]); ok(shut.length < D.stops.length / 6, `${shut.length} stops past the edge: ${shut.join(', ')}`);
  const ride = D.routes.filter(r => r.pats.some(p => p.stops.filter(([i]) => open(i)).length > 1)).length; ok(ride >= D.routes.length - 2, `${D.routes.filter(r => !r.pats.some(p => p.stops.filter(([i]) => open(i)).length > 1)).map(r => r.n + ": " + r.pats.map(p => p.stops.filter(([i]) => i >= 0).map(([i]) => D.stops[i][1] + (open(i) ? "" : "*")).join("+")).join(" / "))}`); return `${shut.length} past the edge: ${shut.join(', ')}`;
}
