// The line traffic drives in Port Angeles: src/regions/pa/steer.ts on the real street map.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MIDDLE, Steer, type Driver, type Way } from '../src/regions/pa/steer';
import { graph } from '../src/vehicles/vehicles';

const g = graph(JSON.parse(readFileSync('public/data-pa/nav.json', 'utf8')).car), open = g.e.map((_, i) => i).filter(i => g.e[i].c !== 'ser'), turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
/** Cars that go anywhere they may, all alike each time the test runs. */
function town(seed = 7) {
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; return { rnd, S: new Steer(g, (e, d, _t, only) => {
    const n = d > 0 ? g.e[e].b : g.e[e].a, o = g.adj[n].filter(i => i !== e && (!g.e[i].o || g.e[i].a === n) && g.e[i].c !== 'ser').map(i => [i, g.e[i].a === n ? 1 : -1] as [number, Way]).filter(q => !only || only(...q)); return o.length ? o[(rnd() * o.length) | 0] : g.e[e].o || only ? null : [e, -d as Way];
  }) };
}
/** Drives cars about and calls back after every step. */
function drive(cars: number, seconds: number, each: (c: Driver, S: Steer, was: { x: number; z: number; yaw: number }, dt: number) => void, from = open) {
  const { S, rnd } = town(), dt = 1 / 30, L = from.filter(i => g.e[i].l > 14); for (let i = 0; i < cars; i++) {
    const e = L[(rnd() * L.length) | 0], c: Driver = { type: 'car', e, d: 1, s: rnd() * g.e[e].l, v: 0, p: { x: 0, z: 0 }, yaw: 0 }; S.begin(c, (rnd() * S.of(e, 1).length) | 0);
    for (let t = 0; t < seconds; t += dt) { const v = Math.min(12, S.pace(c)), was = { x: c.p.x, z: c.p.z, yaw: c.yaw }; c.v = v > c.v ? Math.min(v, c.v + 2.4 * dt) : Math.max(v, c.v - 9 * dt); S.mind(c, () => true); S.go(c, c.v * dt, dt); each(c, S, was, dt); if (!S.next(c) && c.s > g.e[c.e].l - 2) break; }
  }
}
export function carsRoundCornersSmoothly() {
  let n = 0, quick = 0, jump = 0, turned = 0; drive(150, 80, (c, _, was, dt) => { n++; const a = turn(was.yaw, c.yaw); turned += a; if (a / dt > 1.05 && !c.legs!.some((l, i, L) => i && l.e === L[i - 1].e)) quick++; /* turning round where a street ends is not a corner */ jump = Math.max(jump, Math.hypot(c.p.x - was.x, c.p.z - was.z) - c.v * dt); });
  assert.ok(turned > 300, 'they do turn'); assert.ok(quick / n < .001, `${(quick / n * 100).toFixed(2)}% of the time a car spins faster than 60 degrees a second`); assert.ok(jump < .04, `a car jumped ${jump.toFixed(2)} m`); return `${n} steps, ${quick} quick`;
}
export function nobodyDrivesAgainstAOneWayStreet() {
  let on = 0; drive(100, 80, c => { if (g.e[c.e].o) { on++; assert.equal(c.d, 1); } }); assert.ok(on > 1000);
  for (const [name, east] of [['1st Street', 1], ['Front Street', -1]] as const) { let n = 0; for (const e of g.e) if (e.o && e.n?.endsWith(name) && Math.abs(e.p.at(-2)! - e.p[0]) > 5) { n++; assert.ok((e.p.at(-2)! - e.p[0]) * east > 0, `${e.n} at ${e.p.slice(0, 2)}`); } assert.ok(n > 60, name); } // eastbound on First, westbound on Front, as the photo cars drove (tools/pa/check_ways.py)
}
export function carsKeepToTheLanes() {
  const used = new Map<number, number>(); let n = 0, off = 0; const front = open.filter(i => g.e[i].n === 'East Front Street' && g.e[i].lf?.length === 2);
  drive(60, 40, (c, S) => { const L = c.legs![c.at!], E = g.e[c.e], a = S.next(c); if (!E.lf || E.p.length > 4 || E.l < 40 || c.s < 16 || c.s > E.l - 16 || !a || L.k0 !== L.k1) return; const dx = (E.p[2] - E.p[0]) / E.l * c.d, dz = (E.p[3] - E.p[1]) / E.l * c.d, at = -(c.p.x - E.p[0]) * dz + (c.p.z - E.p[1]) * dx, want = S.offset(c.e, c.d, L.k1); n++; if (Math.abs(at - want) > .15) off++; if (front.includes(c.e)) used.set(L.k1, (used.get(L.k1) ?? 0) + 1); }, front);
  assert.ok(n > 500 && off / n < .01, `${off} of ${n}`); assert.ok(used.get(0)! > 100 && used.get(1)! > 100, `both lanes of Front Street: ${[...used]}`);
}
export function lanesFitTheStreet() {
  let n = 0; for (const e of open) for (const d of (g.e[e].o ? [1] : [1, -1]) as Way[]) { const l = town().S.of(e, d); assert.ok(l.length); l.forEach((o, i) => { assert.ok(Math.abs(o) + .9 < g.e[e].w / 2 + .01 || g.e[e].w < 5, `${g.e[e].n} ${g.e[e].w} wide, a lane at ${o}`); if (i) assert.ok(o - l[i - 1] > 2.4, `${g.e[e].n}: lanes at ${l}`); }); if (l.length > 1) n++; } assert.ok(n > 200, `${n} streets with more than one lane`);
}
export function turnsStartInTheRightLane() {
  let n = 0, wrong = 0, middle = 0; const last = new WeakMap<Driver, { e: number; d: Way; k: number }>(); drive(300, 80, (c, S) => { const g0 = c.legs![c.at!], was = last.get(c); last.set(c, { e: c.e, d: c.d, k: g0.k1 }); if (!was || was.e === c.e && was.d === c.d) return; const m = S.move(was.e, was.d, c.e, c.d); if (m !== 'L' && m !== 'R') return; n++; if (was.k === MIDDLE) middle++; if (!S.allowed(was.e, was.d, c.e, c.d).includes(was.k)) wrong++; }, open.filter(i => g.e[i].lt !== undefined || g.e[i].n === 'East Front Street'));
  assert.ok(n > 200 && middle > 3, `${n} turns, ${middle} from a turn lane`); assert.ok(wrong / n < .03, `${wrong} of ${n} from the wrong lane`); return `${n} turns, ${middle} from the turn lane, ${wrong} wrong`;
}
export function aKnockedCarEasesBack() {
  const { S } = town(), e = open.find(i => g.e[i].l > 80 && g.e[i].p.length === 4)!, c: Driver = { type: 'car', e, d: 1, s: 20, v: 6, p: { x: 0, z: 0 }, yaw: 0 }; S.begin(c, 0); c.p.x += .8; let last = c.p.x; for (let i = 0; i < 90; i++) { S.go(c, .2, 1 / 30); assert.ok(Math.abs(c.p.x - last) < .3); last = c.p.x; } const b = S.body(c, 0); assert.ok(Math.hypot(c.p.x - b.x, c.p.z - b.z) < .01);
}
