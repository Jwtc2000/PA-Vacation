// From one bus stop straight to another (src/regions/pa/hop.ts): which places are offered, and where people step off.
import fs from 'fs';
import { AT_STOP, beside, places, stopAt } from '../src/regions/pa/hop';
import { REACH } from '../src/regions/pa/reach';
import type { TransitData } from '../src/regions/pa/transit';
import { inside } from '../src/world/bounds';
import { ground, LAKE, wall } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D: TransitData = JSON.parse(fs.readFileSync('public/data-pa/transit.json', 'utf8')), open = (i: number) => inside(D.stops[i][2], D.stops[i][3], REACH.pa) > 5, all = places(D, open);

/** Every stop inside the map belongs to exactly one place, no two places share a name, and each says which routes call there. */
export function everyStopIsOffered() {
  const at = all.flatMap(p => p.at.map(s => s.i)), want = D.stops.map((_, i) => i).filter(open); ok(at.length === want.length && new Set(at).size === want.length, `${at.length} of ${want.length} stops`);
  ok(new Set(all.map(p => p.n)).size === all.length, `a name twice: ${all.map(p => p.n).filter((n, i, L) => L.indexOf(n) !== i)}`); ok(all.every(p => p.routes.length > 0), 'a place no route calls at'); return `${all.length} places`;
}
/** Whichever way the sign faces, people step off onto dry, open ground, still at the stop. */
export function steppingOffIsOnOpenGround() {
  const bad: string[] = []; for (const p of all) for (let a = 0; a < 6.28; a += .39) { const [x, z] = beside(p.at[0], a), d = Math.hypot(x - p.at[0].x, z - p.at[0].z); ok(d > .8 && d < AT_STOP, `${d} m from the sign`); if (ground(x, z) < LAKE + .3) bad.push(`${p.n}: in the water`); }
  ok(!bad.length, [...new Set(bad)].join(', ')); const tight = all.filter(p => wall(p.at[0].x, p.at[0].z) < .3).map(p => p.n); ok(!tight.length, `inside a wall: ${tight}`);
}
/** Every bus shelter on the map belongs to a stop, and standing by a sign means that stop even with a shelter near. */
export function everyShelterIsAStop() {
  let n = 0; const lost: string[] = []; for (const f of fs.readdirSync('public/data-pa/c').filter(f => f.endsWith('.json'))) for (const [k, x, z] of (JSON.parse(fs.readFileSync(`public/data-pa/c/${f}`, 'utf8')).p ?? []) as [string, number, number][]) if (k === 'busstop') { n++; if (!stopAt(all, x + 2, z, { x, z })) lost.push(`${x}, ${z}`); }
  ok(n > 5 && !lost.length, `${n} shelters, no stop for: ${lost.join('; ')}`); const [a, b] = all; ok(stopAt(all, a.at[0].x, a.at[0].z, b.at[0]) === a.at[0], 'the shelter won over the sign'); ok(!stopAt(all, 0, -9000), 'a stop where there is none'); return `${n} shelters`;
}
