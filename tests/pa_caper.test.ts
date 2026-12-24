// The Golden Crab Pot (src/regions/pa/caper.ts): where it happens, the pickup's way, and how a follow is judged.
import { CLUES, DRIVE, FAR, LOST, NEAR, NETTIE, NOTICED, STAND, Tail, WALT, caper, nettieSays } from '../src/regions/pa/caper';
import { off, pace, route } from '../src/regions/pa/races';
import { Router } from '../src/game/route';
import { graph, type NavEdge } from '../src/vehicles/vehicles';
import { LAKE, NAV, ground, street, wall } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const R = new Router(graph({ n: NAV.car.n, e: NAV.car.e as unknown as NavEdge[] })), way = route(DRIVE, (a, b, c, d, o) => R.find(a, b, c, d, o))!;

/** Everyone and everything stands on dry, open ground off the street, and the clues are a walk apart. */
export function everythingStandsInTheOpen() {
  for (const [n, q] of [['Nettie', NETTIE], ['the stand', STAND], ['Walt', WALT], ...CLUES.map(c => [c.n, c] as const)] as [string, { x: number; z: number }][]) ok(ground(q.x, q.z) > LAKE + .5 && wall(q.x, q.z) > 1 && street(q.x, q.z) > .5, `${n}: ${(ground(q.x, q.z) - LAKE).toFixed(1)} m up, ${wall(q.x, q.z).toFixed(1)} m from a wall, ${street(q.x, q.z).toFixed(1)} m from a street`);
  for (const [i, a] of CLUES.entries()) for (const b of CLUES.slice(i + 1)) { const d = Math.hypot(a.x - b.x, a.z - b.z); ok(d > 150 && d < 900, `${a.n} to ${b.n}: ${d.toFixed()} m`); }
}
/** The pickup drives a few minutes of real street and pulls over near where its driver gets out. */
export function thePickupEndsBesideWalt() {
  ok(way.L > 2500 && way.L < 4500, `${way.L} m`); const { v, seconds } = pace(way, DRIVE.top), [x, z] = off(way, way.L, 2), d = Math.hypot(x - WALT.x, z - WALT.z); ok(d > 2.5 && d < 14, `${d.toFixed(1)} m from Walt`); ok(Math.max(...v) <= DRIVE.top && seconds > 150 && seconds < 330, `${seconds} s`);
}
/** Keeping your distance is never noticed; tailgating and dawdling are, in the time they say. */
export function followingIsJudgedFairly() {
  const run = (d: (t: number) => number, T: number) => { const t = new Tail(); for (let i = 0; i < T * 10; i++) { const r = t.step(d(i / 10), .1); if (r) return [r, i / 10] as const; } return ['', T] as const; };
  ok(run(() => 40, 300)[0] === '', 'noticed at 40 m'); const a = run(() => NEAR - 1, 60), b = run(() => FAR + 1, 60); ok(a[0] === 'seen' && Math.abs(a[1] - NOTICED) < .3, a.join()); ok(b[0] === 'lost' && Math.abs(b[1] - LOST) < .3, b.join());
  ok(run(t => t % 10 < 2 ? NEAR - 1 : 40, 200)[0] === '', 'two seconds too close now and then should pass');
}
/** The story goes on from where the save left it, and nothing is on the map once it is over. */
export async function theStoryKeepsItsPlace() {
  const { G } = await import('../src/core/ctx'), q = G as unknown as Record<string, unknown>, was = [q.s, q.player], s = { stats: {} as Record<string, number> }; q.s = s; q.player = { p: { x: 0, y: 0, z: 0 } }; caper.way = way;
  try {
    ok(caper.next()!.n.startsWith('Nettie') && caper.marks().length === 1, 'does not start with Nettie'); s.stats.caper = 1; ok(caper.marks().length === 3, 'three clues'); s.stats.caperSeen = 0b101; ok(caper.left.length === 1 && caper.left[0] === CLUES[1] && caper.next()!.n.includes(CLUES[1].n), 'the clue left over');
    for (const at of [2, 3, 4]) { s.stats.caper = at; ok(caper.marks().length === 1, `step ${at}`); } s.stats.caper = 5; ok(!caper.next() && !caper.marks().length, 'still marked when done');
  } finally { [q.s, q.player] = was; caper.way = null; }
}
/** Nettie has something of her own to say at every step she isn't needed for. */
export function nettieNeverRunsOutOfThingsToSay() { const L = [nettieSays(1), nettieSays(2), nettieSays(5, 1), nettieSays(5, 2)]; ok(new Set(L).size === 4 && L.every(l => l.startsWith('them|')), L.join(' ')); }
