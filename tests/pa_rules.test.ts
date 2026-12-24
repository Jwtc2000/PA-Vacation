// The rules of the road in Port Angeles: tools/pa/road_rules.py writes them, src/regions/pa/rules.ts keeps them. A failure of the first test means streets or signs changed: run the tool again.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { REST, Rules, schoolHours, type Mover, type RuleData, type Ruled } from '../src/regions/pa/rules';
import { graph } from '../src/vehicles/vehicles';

const J = (f: string) => JSON.parse(readFileSync(f, 'utf8')), NAV = J('public/data-pa/nav.json'), g = graph(NAV.car), D = J('public/data-pa/rules.json') as RuleData, make = () => new Rules(D, g.e, g.n), mph = (v: number) => Math.round(v / .44704);
const STOPS = readdirSync('public/data-pa/c').flatMap(f => (J('public/data-pa/c/' + f).p ?? []) as [string, number, number, number][]).filter(p => p[0] === 'stop');
/** Every approach where cars stop has its sign beside it, and hardly a sign is passed by. */
export function carsStopWhereTheSignsAre() {
  assert.equal(D.speed.length, g.e.length, 'the rules are for another street map'); const used = new Set<number>();
  for (const [e, s, m] of D.stop) {
    const E = g.e[e], n = s > 0 ? E.b : E.a, x = g.n[n * 2], z = g.n[n * 2 + 1], at = `${E.n} at ${x}, ${z}`; assert.ok(!(E.o && s < 0), `${at} is one way, away from the sign`); assert.ok(m >= 3 && m < 26 && m < E.l, `${at} stops ${m} m before the corner`); assert.ok(!NAV.sig.some((q: number[]) => q[0] === e && q[1] === s), `${at} has traffic lights`);
    const i = STOPS.findIndex((p, i) => !used.has(i) && Math.hypot(p[1] - x, p[2] - z) < 28 && Math.abs(Math.hypot(p[1] - x, p[2] - z)) < E.w / 2 + 28); assert.ok(i >= 0, `${at} has no stop sign`); used.add(i);
  }
  assert.ok(D.stop.length > STOPS.length * .93, `${D.stop.length} approaches for ${STOPS.length} signs`); return `${D.stop.length} approaches, ${STOPS.length} signs`;
}
/** Limits as posted: 20 downtown, 35 on First and Front further east, 30 on 8th, 25 on Lincoln south of Front, 45 on the highway. */
export function streetsHaveTheirPostedLimits() {
  const R = make(), near = (name: string, x: number, z: number) => mph(R.limit(g.e.map((e, i) => [e.n === name && e.c !== 'ser' ? Math.hypot(e.p[0] - x, e.p[1] - z) : 1e9, i]).sort((a, b) => a[0] - b[0])[0][1]));
  for (const [n, x, z, v] of [['East 1st Street', 1200, 780, 35], ['East Front Street', 1200, 660, 35], ['West 1st Street', -300, -140, 20], ['West 8th Street', -1500, 50, 30], ['South Lincoln Street', -308, 388, 25], ['Tumwater Truck Route', -1500, 600, 40], ['Olympic Highway', -3300, 1400, 45], ['West 7th Street', -2000, -300, 25]] as const) assert.equal(near(n, x, z), v, n);
  for (const v of D.speed) assert.ok([15, 20, 25, 30, 35, 40, 45].includes(v), `${v}`);
}
export function schoolZonesSlowTheTraffic() {
  const R = make(), e = D.school.find(i => D.speed[i] === 30)!, day = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m - 1, d) / 864e5) - 4; assert.ok(D.school.length > 60); assert.equal(mph(R.limit(e)), 30); R.slow = true; assert.equal(mph(R.limit(e)), 20);
  assert.ok(schoolHours(day(2026, 10, 7), 8.2)); assert.ok(schoolHours(day(2026, 10, 7), 15)); assert.ok(!schoolHours(day(2026, 10, 7), 12)); assert.ok(!schoolHours(day(2026, 10, 10), 8.2), 'a Saturday'); assert.ok(!schoolHours(day(2026, 7, 8), 8.2), 'July'); assert.ok(!schoolHours(day(2026, 12, 24), 8.2), 'Christmas Eve');
}
/** A car rolls up, stands still, lets the crossing car by and then goes. */
export function aCarStopsLooksAndGoes() {
  const R = make(), [e, d, m] = D.stop.find(([e, s, m]) => g.e[e].l > 60 && s > 0 && m < 10)!, E = g.e[e], n = E.b, X = g.n[n * 2], Z = g.n[n * 2 + 1], p = E.p, l = Math.hypot(X - p.at(-4)!, Z - p.at(-3)!), fx = (X - p.at(-4)!) / l, fz = (Z - p.at(-3)!) / l;
  const c: Ruled = { e, d, s: E.l - 50, v: 11 }, dt = .05; let stood = 0, went = 0;
  for (let t = 1; t < 40 && !went; t += dt) {
    const by = -60 + (t - 1) * 5, other: Mover = { x: X - fz * by, z: Z + fx * by, fx: -fz, fz: fx, v: 5 }, me = { x: X - fx * (E.l - c.s), z: Z - fz * (E.l - c.s), fx, fz, v: c.v }; const gap = Math.min(110, R.hold(c, me, 2.3, { x: fx, z: fz }, t, () => [other], []));
    const tv = gap < 1.2 ? 0 : Math.min(11, Math.sqrt((gap - 1.2) * 5.2)); c.v = tv > c.v ? Math.min(tv, c.v + 2.4 * dt) : Math.max(tv, c.v - 9 * dt); c.s += c.v * dt; if (c.v < .05) stood += dt; const nose = E.l - c.s - 2.3;
    if (!c.halt?.go) assert.ok(nose > m - .3, `its nose is ${(m - nose).toFixed(1)} m over the line`); else { went = t; assert.ok(by > -5 || by < -25, `it pulled out in front of a car ${-by} m away`); assert.ok(nose < m + 2, `it stopped ${(nose - m).toFixed(1)} m short`); }
  }
  assert.ok(went && stood >= REST, `stood ${stood.toFixed(1)} s, went at ${went}`); return `stood ${stood.toFixed(1)} s`;
}
/** At an all-way stop whoever stood first goes first. */
export function takingTurns() {
  const by = new Map<number, [number, 1 | -1, number][]>(); for (const s of D.stop) { const n = s[1] > 0 ? g.e[s[0]].b : g.e[s[0]].a; by.set(n, [...by.get(n) ?? [], s]); }
  const [a, b] = [...by.values()].find(v => v.length > 1)!, R = make(), at = ([e, d, m]: [number, 1 | -1, number]): Ruled => ({ e, d, s: g.e[e].l - m - 2.4, v: 0 }), A = at(a), B = at(b), me = { x: 0, z: 0, fx: 1, fz: 0, v: 0 }, step = (c: Ruled, t: number) => R.hold(c, me, 2.3, null, t, () => [], [A, B]);
  step(A, 1); step(B, 2); assert.equal(step(B, 4), 0, 'the later one waits'); assert.equal(step(A, 4), Infinity); assert.equal(step(B, 4.1), Infinity, 'then it is its turn');
}
export function forbiddenTurnsAreRefused() { const R = make(); assert.ok(D.ban.length > 0); for (const [e, d, to] of D.ban) { assert.ok(!R.may(e, d, to)); const n = d > 0 ? g.e[e].b : g.e[e].a; assert.ok(g.adj[n].some(i => i !== e && R.may(e, d, i) && !(g.e[i].o && g.e[i].b === n)), `no way on from ${g.e[e].n}`); } }
