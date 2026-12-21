import { collide, slide, strike, weight, type Body } from '../src/regions/pa/crash';
import { KEEP, TURN, Mix, kindOf } from '../src/regions/pa/traffic';
import { graph } from '../src/vehicles/vehicles';
import fs from 'node:fs';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const car = (x: number, z: number, yaw = 0, v = 0, m = 1400): Body => ({ x, y: 0, z, yaw, l: 2.2, w: .9, vx: Math.sin(yaw) * v, vz: Math.cos(yaw) * v, spin: 0, m });
const sum = (L: Body[], f: (b: Body) => number) => L.reduce((s, b) => s + b.m * f(b), 0);
/** Hitting a standing car square from behind sends it off faster than the car that hit it, and no momentum is made or lost. */
export function aHitPushesTheOtherCar() {
  const a = car(0, 0, 0, 15), b = car(0, 4.3), before = sum([a, b], q => q.vz), k = collide(a, b)!; ok(Math.abs(k.v - 15) < 1e-6, `met at ${k.v}`); ok(b.vz > 7.5 && a.vz > 0 && a.vz < b.vz, `${a.vz} and ${b.vz}`); ok(Math.abs(sum([a, b], q => q.vz) - before) < 1e-6 * before, 'momentum changed'); ok(Math.abs(b.spin) < 1e-9, 'a square hit should not spin it'); ok(collide(a, b)!.v === 0, 'cars that part hit again');
}
/** Clipping a corner turns the struck car, and no energy appears. */
export function anOffCentreHitSpinsIt() {
  const a = car(0, 0, 0, 15), b = car(1.9, 2.6, Math.PI / 2), e = (q: Body) => .5 * q.m * (q.vx ** 2 + q.vz ** 2) + .5 * q.m * (q.l ** 2 + q.w ** 2) / 3 * q.spin ** 2, was = e(a) + e(b); collide(a, b); ok(Math.abs(b.spin) > .5, `spin ${b.spin}`); ok(b.vz > 1, `pushed ${b.vz}`); ok(e(a) + e(b) <= was * 1.0001, 'energy was made');
}
/** A bus hardly notices a car; the joke cars hardly move one. */
export function weightMatters() { const a = car(0, 0, 0, 15), b = car(0, 4.3, 0, 0, weight('bus', 12, 2.6)); collide(a, b); ok(b.vz < 2.2, `bus at ${b.vz}`); ok(weight('couch', 2, 1) < weight('hatch', 4, 1.8) && weight('boxtruck', 7, 2.4) > 2 * weight('car1', 4.4, 1.9), 'weights'); }
/** A car hit at 15 m/s comes to rest within a few car lengths; a harder hit goes further. */
export function aPushedCarComesToRest() {
  const go = (v: number, across: boolean) => { const b = car(0, 0, across ? Math.PI / 2 : 0); b.vz = v; b.spin = 1; let t = 0; while (!slide(b, 1 / 60) && t < 20) t += 1 / 60; return [Math.hypot(b.x, b.z), t]; }, [d, t] = go(8, false), [d2] = go(16, false), [d3] = go(8, true); ok(d > 3 && d < 9 && t < 4, `${d} m in ${t} s`); ok(d2 > d * 2, 'twice the speed should go more than twice as far'); ok(d3 < d, 'sideways should stop sooner');
}
export function wallsStopIt() { const b = car(0, 0, 0, 10); strike(b, null, 0, 2.2, 0, -1); ok(b.vz < 0 && b.vz > -4, `bounced at ${b.vz}`); ok(strike(b, null, 0, 2.2, 0, -1) === 0, 'hit the wall twice'); }

const E = [{ c: 'pri' }, { c: 'ter', n: 'South Peabody Street' }, { c: 'res' }];
/** Feeders and side streets lose the share they should. */
export function sideStreetsAreQuieter() {
  const m = new Mix(() => E), near = [0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 2, 2], q = m.quota(near, 36); ok(Math.abs(q[0] - 9 * KEEP[0]) < 1e-9 && Math.abs(q[1] - 9 * KEEP[1]) < 1e-9 && Math.abs(q[2] - 18 * KEEP[2]) < 1e-9, String(q));
  ok(TURN[0] === 1 && KEEP[1] < KEEP[0] && KEEP[2] < KEEP[1] && TURN[2] < 1, String(KEEP)); const full = Array.from({ length: 4 }, () => ({ e: 2 })); ok(JSON.stringify(m.room(near, 36, full)) === '[true,true,false]', 'a full side street has room'); ok(m.room(near, 36, Array.from({ length: 30 }, () => ({ e: 0 }))) === null, 'more cars than before');
}
/** The streets Port Angeles drives across town on count as arterials whatever the map calls them. */
export function arterialsOfPortAngeles() {
  const g = graph(JSON.parse(fs.readFileSync('public/data-pa/nav.json', 'utf8')).car), of = (n: string) => new Set(g.e.filter(e => e.n === n && e.c !== 'ser').map(e => kindOf(e))); for (const n of ['East 8th Street', 'East Front Street', 'East 1st Street', 'South Lincoln Street', 'Olympic Highway', 'Lauridsen Boulevard']) ok(of(n).has(0) && !of(n).has(1), `${n}: ${[...of(n)]}`); // a street's quiet far end may still be a side street
  ok(of('South Peabody Street').has(1) && of('South Cedar Street').has(2) && !of('South Cedar Street').has(0), 'feeders and side streets');
}
