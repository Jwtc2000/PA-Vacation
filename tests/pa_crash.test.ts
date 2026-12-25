import { HOLD, bite, collide, slide, strike, weight, type Body } from '../src/regions/pa/crash';
import { push } from '../src/vehicles/hit';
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
/** A fire engine, a school bus and a loaded log truck are not cars. */
export function heavyVehiclesAreHeavy() { const car = weight('sedan', 4.6, 1.85); for (const [t, least] of [['logtruck', 15], ['fireengine', 8], ['garbagetruck', 8], ['schoolbus', 5], ['bus', 6], ['flatbed', 4], ['delivery', 2.5], ['boxtruck', 3]] as const) ok(weight(t, 8, 2.4) > car * least, `${t} weighs ${weight(t, 8, 2.4)}`); ok(car > 1200 && car < 1900, `a sedan weighs ${car}`); }
/** A tyre holds more the further it is turned from the way it rolls, up to its limit, and less once it slides: never nothing. */
export function tyresLetGo() { ok(bite(.04, .08) === .5 && bite(.08, .08) === 1 && bite(.2, .08) < 1 && bite(3, .08) === HOLD.sliding, 'bite'); let last = 1; for (let a = .08; a < 1.6; a += .02) { const b = bite(a, .08); ok(b <= last + 1e-9 && b >= HOLD.sliding, `at ${a}: ${b}`); last = b; } }
/** The player's car, a little faster and beside the other one, steers into it. over is how many metres of the two overlap at the tail. Returns how far the struck car has turned once all is still, in degrees. */
function nudge(v: number, faster: number, over: number, stick = 1, heavy = 1600) {
  const b: Body = { x: 0, y: 0, z: 0, yaw: 0, l: 2.4, w: .92, vx: 0, vz: v, spin: 0, m: heavy }, D = 1 / 60; let x = 1.99, z = -(4.7 - over), yaw = 0, sp = v + faster, side = 0, spin = 0, steer = 0, hit = -1, since = 0;
  for (let t = 0; t < 8; t += D) {
    const lim = .6 + (.16 - .6) * Math.min(1, sp / 22), go = hit < 0 || t - hit < .3; steer += (-(go ? stick : 0) * lim - steer) * (1 - Math.exp(-8 * D)); if (go) sp += 7 * (1 - sp / 40) * D; else sp *= 1 - .25 * D; const turn = sp / 2.8 * Math.tan(steer); yaw += turn * D; side *= Math.exp(-5 * D);
    const fx = Math.sin(yaw), fz = Math.cos(yaw), own: Body = { x: x + fx * sp * D, y: 0, z: z + fz * sp * D, yaw, l: 2.3, w: .92, vx: fx * sp + fz * side, vz: fz * sp - fx * side, spin: turn + spin, m: 1700 * 1.35 };
    const k = collide(own, b); if (k && k.v > .05) { if (hit < 0) hit = t; if (k.v > 1) since = 0; sp = own.vx * fx + own.vz * fz; side = own.vx * fz - own.vz * fx; spin = own.spin - turn; } const p = push(own, b); if (p) { b.x -= p.x; b.z -= p.z; }
    x = own.x + fz * side * D; z = own.z - fx * side * D; { const a = spin * D, c = Math.cos(a), s = Math.sin(a), q = sp; yaw += a; sp = q * c + side * s; side = side * c - q * s; } spin *= Math.exp(-4.5 * D);
    since += D; if (hit < 0) b.z += v * D; else if (slide(b, D, 1, since < .6 ? .6 : HOLD.brake)) break; if (hit < 0 && t > 3) return NaN;
  } return b.yaw * 57.3;
}
/** A PIT maneuver: a push on the rear quarter of a moving car brings its tail round, and it ends up facing sideways or backwards. */
export function aNudgeOnTheRearQuarterSpinsIt() { const L: string[] = []; for (const v of [9, 13, 18, 25]) { const a = nudge(v, 2, .6); ok(Math.abs(a) > 75, `at ${v} m/s it only turned ${a}°`); L.push(`${Math.round(Math.abs(a))}°`); } return `turned ${L.join(', ')} at 20, 29, 40 and 56 mph`; }
/** The same push further forward, at the doors, only shoves the car aside, and a light brush is straightened out again. */
export function aPushAtTheDoorsDoesNot() { for (const v of [9, 13, 18, 25]) { const a = nudge(v, 2, 3.4), b = nudge(v, 4, 2, .5); ok(Math.abs(a) < 35, `a push at the doors at ${v} m/s turned it ${a}°`); ok(Math.abs(b) < 20, `a brush at ${v} m/s turned it ${b}°`); } }
/** A log truck does not come round for a car. */
export function aTruckShrugsItOff() { const a = nudge(13, 2, .6, 1, weight('logtruck', 8, 2.4)); ok(Math.abs(a) < 8, `turned ${a}°`); }
/** A car left spinning stops, in a sensible distance, and no speed comes from nowhere. */
export function aSpinEnds() { for (const [vz, vx, spin] of [[20, 0, 3], [10, 6, -4], [0, 0, 5], [30, 2, .5]]) { const b = car(0, 0); b.vz = vz; b.vx = vx; b.spin = spin; let t = 0, e = Infinity; while (!slide(b, 1 / 60) && t < 30) { t += 1 / 60; const n = .5 * (b.vx ** 2 + b.vz ** 2) + .5 * (b.l ** 2 + b.w ** 2) / 3 * b.spin ** 2; ok(n <= e + 1e-6, 'energy was made'); e = n; } ok(t < 12 && Math.hypot(b.x, b.z) < 110, `${t} s, ${Math.hypot(b.x, b.z)} m`); } }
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
