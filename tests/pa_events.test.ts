// Port Angeles's seasonal events (src/regions/pa/events/): when they are on, where they stand, and the rules of their games.
import fs from 'fs';
import { EVENTS, moment, ridgeSnow, secondMonday, shift, SHOW, showAt, SNOWLINE, span, when } from '../src/regions/pa/events/calendar';
import { BARGE, program, WATCH } from '../src/regions/pa/events/fireworks';
import { ARCH, GIANT, NET, POT, prize, STAGE, TANK, TENTS, under } from '../src/regions/pa/events/festival';
import { atHill, DOWN, GATE, GATES, lift, LONG, onHill, onRun, RAMPS, spot, TOP, WIDE } from '../src/regions/pa/events/hill';
import { plan, Reach, siteAt, SITES, swim, worth } from '../src/regions/pa/events/salmon';
import { slide, type Body } from '../src/regions/pa/events/sled';
import { BODY, edge, FAST, glide, HX, HZ, lane, MID, REACH, spotAt, STARS, local, type Skate } from '../src/regions/pa/events/rink';
import { COLD } from '../server/book.js';
import { chill, DEEP, DIPS, FIRE, type Cold } from '../src/regions/pa/events/dip';
import { days } from '../src/regions/pa/events';
import { BONUS, worthNow } from '../src/regions/pa/events/common';
import { active, bestHour, ENCORE, showFor, snowAt, visit } from '../src/regions/pa/events/visit';
import { awake } from '../src/regions/pa/nature/critters';
import { along } from '../src/regions/pa/fleet/sailing';
import { layLots } from '../src/regions/pa/ridgelots';
import type { Stream } from '../src/world/streams';
import { ground, LAKE, NAV, seg, street, wall } from './pa_ground';
const chunk = (f: string) => { const p = `public/data-pa/c/${f}.json`; return (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {}) as { t?: number[]; p?: [string, number, number][] }; };
const trees = (...f: string[]) => f.flatMap(q => { const t = chunk(q).t ?? []; return t.flatMap((_, i) => i % 5 ? [] : [[+t[i], +t[i + 1]] as [number, number]]); });
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const H = 3600000, STREAMS = (JSON.parse(fs.readFileSync('public/data-pa/streams.json', 'utf8')) as { s: Stream[] }).s;

/** The festival is on the weekend the real one is: October 9 to 11 in 2026. */
export function crabFestivalIsTheRightWeekend() {
  ok(secondMonday(2026) === 12 && secondMonday(2027) === 11 && secondMonday(2029) === 8, 'second Mondays'); const [a, b] = span('crab', 2026); ok(a === Date.UTC(2026, 9, 9, 7) && b === Date.UTC(2026, 9, 12, 7), 'dates in 2026');
  for (let y = 2026; y < 2046; y++) { const [f, t] = span('crab', y); ok(new Date(f + H).getUTCDay() === 5 && t - f === 72 * H, `year ${y}`); ok(when('crab', f).on && !when('crab', f - 1).on && !when('crab', t).on && when('crab', t - 1).on, `edges in ${y}`); }
}
/** Asking about any moment, in any order, gives the event that is on or the next one. */
export function theNextEventIsAlwaysFound() {
  let q = 5; for (let i = 0; i < 6000; i++) { q = q * 1103515245 + 12345 & 0x7fffffff; const ms = Date.UTC(2026, 0, 1) + q / 0x7fffffff * 4 * 365 * 24 * H; for (const { id } of EVENTS) { const w = when(id, ms), all = [2025, 2026, 2027, 2028, 2029, 2030, 2031].map(y => span(id, y)).find(s => ms < s[1])!; ok(w.from === all[0] && w.to === all[1] && w.on === ms >= all[0], `${id} at ${new Date(ms).toISOString()}`); } }
  ok(days(when('fourth', Date.UTC(2027, 0, 1))) === 'Jul 4, 2027', days(when('fourth', Date.UTC(2027, 0, 1)))); ok(days(when('crab', Date.UTC(2027, 0, 1))) === 'Oct 8 to Oct 10, 2027', days(when('crab', Date.UTC(2027, 0, 1))));
}
/** Moments are Port Angeles wall clock times in summer and winter, and &when moves the clock to one. */
export function wallClockMoments() {
  ok(moment(2027, 7, 4, 22) === Date.UTC(2027, 6, 5, 5) && moment(2026, 12, 25) === Date.UTC(2026, 11, 25, 8), 'moment'); const now = Date.UTC(2026, 11, 24); ok(shift('?region=pa&when=2027-07-04T22:00', now) + now === Date.UTC(2027, 6, 5, 5) && shift('?region=pa', now) === 0 && shift('?when=soon', now) === 0, 'shift');
}
/** Winter snow lies high up in the season and nowhere else. */
export function snowLiesHighInWinter() { const jan = Date.UTC(2027, 0, 15), jul = Date.UTC(2027, 6, 15); ok(ridgeSnow(jan, 1600) === 1 && ridgeSnow(jan, 20) === 0 && ridgeSnow(jul, 1600) === 0, 'where and when'); const m = ridgeSnow(jan, (SNOWLINE[0] + SNOWLINE[1]) / 2); ok(m > .4 && m < .6, `half way ${m}`); ok(when('snow', moment(2026, 11, 28)).on && !when('snow', moment(2026, 11, 27, 23)).on && when('snow', moment(2027, 3, 31, 23)).on && !when('snow', moment(2027, 4, 1)).on, 'season'); }

/** Ten o'clock at night on the fourth, for sixteen minutes, the same for everyone. */
export function theShowStartsAtTen() {
  const t = moment(2027, 7, 4, 22); ok(showAt(t - 1000) === -1 && showAt(t + 5000) === 5 && showAt(t + (SHOW + 60) * 1000) === -1 && showAt(moment(2027, 7, 3, 22, 5)) === -1, 'times'); const L = program(2027); ok(JSON.stringify(L) === JSON.stringify(program(2027)) && JSON.stringify(L) !== JSON.stringify(program(2028)), 'one show a year');
  ok(L.every((s, i) => !i || s.t >= L[i - 1].t - .3) && L[L.length - 1].t < SHOW + 1, 'order'); let most = 0; for (let x = 0; x < SHOW; x += .5) most = Math.max(most, L.filter(s => s.t <= x && s.t + s.up + s.life > x).length); ok(most <= 30, `${most} at once is more than there is room for`); const end = L.filter(s => s.t > SHOW - 75).length; ok(end > 120, `finale of ${end}`); return `${L.length} shells, ${most} at once`;
}
export function theBargeIsInOpenWater() { for (let a = 0; a < 6.28; a += .3) ok(ground(BARGE.x + Math.cos(a) * 45, BARGE.z + Math.sin(a) * 45) < LAKE - .5, 'shallow'); let d = 1e9; for (let s = 0; s < 3000; s += 10) { const p = along(s); d = Math.min(d, Math.hypot(p.x - BARGE.x, p.z - BARGE.z)); } ok(d > 120, `${d.toFixed(0)} m from the ferry's way`); return `${d.toFixed(0)} m from the ferry's way`; }

/** The people watching stand on the plaza and have no tree between them and the barge. */
export function theCrowdCanSeeTheShow() { const L = trees('1_-2', '1_-3', '2_-3', '2_-2'); for (const [x, z] of WATCH) { ok(ground(x, z) > LAKE + 1.5 && wall(x, z) > 1, `${x}, ${z} is no place to stand`); const d = Math.hypot(BARGE.x - x, BARGE.z - z), ux = (BARGE.x - x) / d, uz = (BARGE.z - z) / d; for (const [a, b] of L) { ok(Math.hypot(a - x, b - z) > 1.2, 'in a tree'); if ((a - x) * ux + (b - z) * uz > 0) ok(Math.abs((a - x) * uz - (b - z) * ux) > 6, `a tree at ${a}, ${b} hides the show from ${x}, ${z}`); } } }

/** Everything at the festival stands on level, open lawn, off the street and clear of walls and trees, and nothing stands in anything else. */
export function theFestivalStandsOnOpenGround() {
  const L: [string, number, number, number][] = [...TENTS.map(t => [t.n, t.x, t.z, 1.75] as [string, number, number, number]), ['tank', TANK.x, TANK.z, 1.6], ['crab', GIANT.x, GIANT.z, 2.8], ['pot', POT.x, POT.z, 1], ['stage', STAGE.x, STAGE.z, 2.2], ['arch', ARCH.x, ARCH.z - 3.4, .3], ['arch', ARCH.x, ARCH.z + 3.4, .3]], ys = L.map(q => ground(q[1], q[2]));
  const T = trees('0_-2', '1_-2'), posts = ['0_-2', '1_-2'].flatMap(f => (chunk(f).p ?? []).map(p => [p[1], p[2]]));
  ok(Math.max(...ys) - Math.min(...ys) < .9, `slope ${Math.min(...ys)} to ${Math.max(...ys)}`); for (const [n, x, z, r] of L) { ok(ground(x, z) > LAKE + 1 && wall(x, z) > r + 1 && street(x, z) > r + 1, `${n} is in the way of something`); for (const [a, b] of T) ok(Math.hypot(a - x, b - z) > r + .4, `${n} is ${Math.hypot(a - x, b - z).toFixed(1)} m from a tree at ${a}, ${b}`); for (const [a, b] of posts) ok(Math.hypot(a - x, b - z) > r + .2, `${n} meets a post at ${a}, ${b}`); }
  for (const [i, a] of L.entries()) for (const b of L.slice(i + 1)) ok(Math.hypot(a[1] - b[1], a[2] - b[2]) > a[3] + b[3] - .1, `${a[0]} and ${b[0]} overlap`);
}
export function theNetCatchesTheNearestCrab() { const c = (x: number, z: number, gone = 0) => ({ x, z, v: 0, dir: 1, gone, lane: z }), L = [c(0, 0), c(.2, 0), c(1, 1), c(-.05, .02, 1)]; ok(under(L, .15, 0) === L[1] && under(L, .05, 0) === L[0] && !under(L, .6, .6) && !under(L, 1 + NET + .01, 1), 'net'); ok(prize(0).cash === 0 && prize(6).cash === 30, 'prize'); }

/** Each count is made at a creek low enough for fish, from dry ground near a road or trail. */
export function salmonAreCountedWhereYouCanStand() {
  const ways = [...NAV.car.e, ...(JSON.parse(fs.readFileSync('public/data-pa/nav.json', 'utf8')) as { ped: { e: { p: number[] }[] } }).ped.e]; return SITES.map(s => { const r = new Reach(STREAMS[s.stretch]), q = siteAt(r, s), [x, z] = q.bank(1.4); ok(STREAMS[s.stretch].n === s.n.split(/ (?:at|on|near) /)[0], `${s.n} is ${STREAMS[s.stretch].n}`); ok(q.d > 4 && r.L - q.d > 4 && q.c.y < 46, `${s.n}: ${q.d} of ${r.L}`); ok(ground(x, z) > q.c.y - .15 && ground(x, z) < q.c.y + 4, `${s.n}: the bank is ${(ground(x, z) - q.c.y).toFixed(1)} m above the water`); ok(wall(x, z) > 1 && street(x, z) > 0, `${s.n} is in a building or a street`);
    let d = 1e9; for (const e of ways) if (Math.abs(e.p[0] - x) < 900 && Math.abs(e.p[1] - z) < 900) for (let i = 0; i + 3 < e.p.length; i += 2) d = Math.min(d, seg(x, z, e.p[i], e.p[i + 1], e.p[i + 2], e.p[i + 3])); ok(d < 30, `${s.n} is ${d.toFixed(0)} m from any way`); return `${s.id} ${d.toFixed(0)} m, bank ${(ground(x, z) - q.c.y).toFixed(1)}`; }).join('; ');
}
/** Fish stay in their stretch, go up it, and jump now and then. */
export function salmonSwimUpAndJump() { let jumps = 0, up = 0; for (let i = 0; i < 40; i++) for (let t = 0; t < 600; t += .25) { const a = swim(120, 3, i, t), b = swim(120, 3, i, t + 20); ok(a.d >= 0 && a.d <= 120 && Math.abs(a.w) <= 1 && a.leap < 1, 'out of the creek'); if (a.leap >= 0) jumps++; if (b.d < a.d || a.d < 25) up++; } ok(up / 96000 > .97, `only ${up / 96000} go up`); ok(jumps / 96000 > .01 && jumps / 96000 < .08, `${jumps / 96000} of the time in the air`); }
export function aCountIsFair() { let q = 1; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 300; i++) { const L = plan(r); ok(L.length >= 7 && L.length <= 14 && L.every((f, j) => f.t > 2.9 && f.t < 58 && (!j || f.t - L[j - 1].t > 1)), 'fish too close or out of time'); } ok(worth(0).cash > worth(1).cash && worth(2).cash > worth(3).cash && worth(20).cash > 0, 'pay'); }

/** The mountain's own ground under the hill, from ridge.bin. */
const RIDGE = (() => { const j = (JSON.parse(fs.readFileSync('public/data-pa/world.json', 'utf8')) as { ridge: { n: number; cell: number; b: [number, number][]; k: [number, number][] } }).ridge, b = fs.readFileSync('public/data-pa/ridge.bin'), a = new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); return { j, a, ix: new Map(j.k.map((k, i) => [k.join(), i])) }; })();
const high = (x: number, z: number) => { const { j, a, ix } = RIDGE, cx = Math.floor(x / 128), cz = Math.floor(z / 128), t = ix.get(`${cx},${cz}`); if (t === undefined) throw new Error(`no ground at ${x}, ${z}`); const u = (x - cx * 128) / j.cell, v = (z - cz * 128) / j.cell, i = Math.min(j.n - 2, u | 0), k = Math.min(j.n - 2, v | 0), f = u - i, g = v - k, o = (t * j.n + k) * j.n + i; return j.b[t][0] + j.b[t][1] * ((a[o] * (1 - f) + a[o + 1] * f) * (1 - g) + (a[o + j.n] * (1 - f) + a[o + j.n + 1] * f) * g); };
export function theHillGoesDownhill() { let last = Infinity; for (let s = 0; s <= LONG; s += 10) { const y = high(...spot(s)); ok(y < last + .1, `it climbs ${s} m down`); last = y; } const drop = high(...TOP) - last; ok(drop > 30 && drop < 65, `${drop} m`); for (const [s, l] of [[0, 0], [50, 6], [120, -9]]) { const q = onRun(...spot(s, l)); ok(Math.abs(q.s - s) < 1e-6 && Math.abs(q.l - l) < 1e-6, 'there and back'); } ok(onHill(...spot(80, WIDE)) && !onHill(...spot(80, WIDE + 9)) && Math.abs(Math.atan2(spot(9)[0] - TOP[0], spot(9)[1] - TOP[1]) - DOWN) < 1e-9, 'sides'); ok(RAMPS.every(([s, l, n, w]) => lift(s + n - .01, l) > .8 && lift(s + n + .1, l) === 0 && lift(s, l + w + .1) === 0), 'ramps'); return `${drop.toFixed(0)} m drop over ${LONG.toFixed(0)} m`; }
/** Someone who steers at the gates gets through them all in a sensible time; someone who only holds on still reaches the bottom; the brake stops the sled. */
export function theHillCanBeSledded() {
  const h = (x: number, z: number) => { const q = onRun(x, z); return high(x, z) + lift(q.s, q.l); }, go = (steer: (b: Body, s: number, l: number) => number, push = (_s: number) => .5) => { const [x, z] = spot(-3), b: Body = { x, y: h(x, z), z, vx: 0, vy: 0, vz: 0, yaw: DOWN, air: false }; const at: string[] = []; let t = 0, top = 0, got = 0, air = 0, g = 0, s = 0; for (; t < 90 && s < LONG - 8; t += .02) { const q = onRun(b.x, b.z); s = q.s; if (GATES[g] && s > GATES[g][0]) { if (Math.abs(q.l - GATES[g][1]) < GATE + .3) got++; at.push(q.l.toFixed(1)); g++; } slide(b, .02, steer(b, q.s, q.l), push(s), h); if (b.air) air += .02; top = Math.max(top, Math.hypot(b.vx, b.vz)); } return { t, top, got, air, s, at: at.join() }; };
  const bot = (k: number) => go((b, s, l) => { const g = GATES.find(q => q[0] > s + 1) ?? [LONG, 0], [x, z] = spot(g[0], g[1]); void l; let d = Math.atan2(x - b.x, z - b.z) - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.max(-1, Math.min(1, -d * k)); }), aim = bot(4), easy = bot(2.5), hold = go(() => 0);
  ok(aim.got === GATES.length && aim.t < 40 && aim.t > 12, `steering: ${JSON.stringify(aim)}`); ok(easy.got === GATES.length, `steering gently: ${JSON.stringify(easy)}`); ok(aim.top > 9 && aim.top < 24, `top speed ${aim.top}`); ok(aim.air > .2 && aim.air < 6, `in the air ${aim.air} s`); ok(hold.s >= LONG - 8 || hold.t >= 90 && hold.s > 60, `holding on: ${JSON.stringify(hold)}`);
  const b: Body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 12, yaw: 0, air: false }; for (let i = 0; i < 200; i++) slide(b, .02, 0, -1, () => 0); ok(Math.hypot(b.vx, b.vz) < .05 && b.z < 20, `brake: ${b.z}`); return `${aim.t.toFixed(1)} s, ${(aim.top * 2.237).toFixed(0)} mph, ${aim.air.toFixed(1)} s in the air`;
}
/** The ridge's parked cars and benches leave the start of the hill free. */
export function nobodyParksOnTheHill() { const w = JSON.parse(fs.readFileSync('public/data-pa/roads_wide.json', 'utf8')) as { a: { p: number[] }[]; ridge: { e: number }; e: [unknown, unknown, number[]][] }, L = layLots(w.a.map(a => a.p), w.e.slice(w.ridge.e).map(e => e[2]), () => 0), [x, z] = spot(-10, -8); ok(atHill(x, z) && L.stalls.some(s => s.car), 'nothing to test'); ok(!L.stalls.some(s => s.car && atHill(s.x, s.z)) && !L.props.some(p => atHill(p[1], p[2])), 'something is in the way'); return `${L.stalls.filter(s => atHill(s.x, s.z)).length} stalls kept free`; }

/** Every event can be played at any hour of any day of the year, and stops when asked to; the ridge is either snowy or full of marmots. */
export function everythingPlaysOnAnyDay() {
  try {
    for (let d = 0; d < 366; d += 5) for (const h of [3, 9, 15, 22]) {
      const ms = moment(2027, 1, 1, h) + d * 864e5; for (const e of EVENTS) { visit(null); ok(active(e.id, ms) === when(e.id, ms).on, `${e.id} left to the calendar`); visit(e.id); ok(active(e.id, ms), `${e.id} can't be played on day ${d}`); }
      visit('snow'); ok(snowAt(ms, 1600) === 1 && snowAt(ms, 20) === 0 && !awake(), 'snow'); visit('marmot'); ok(snowAt(ms, 1600) === 0 && !active('snow', ms) && awake(), 'marmots');
    }
    for (const t of ['salmon', 'snow', 'marmot'] as const) ok(bestHour(t, true)! > 9 && bestHour(t, true)! < 16 && bestHour(t, false) === null, `${t} in daylight`); ok(bestHour('fourth', false) === 22 && bestHour('fourth', true) === null && bestHour('crab', true) === null, 'hours');
  } finally { visit(null); }
}
/** A show someone asks for runs four minutes with the finale, at noon in March as well; at ten on the Fourth everyone sees the same one. */
export function theShowStartsWhenAsked() {
  const noon = moment(2027, 3, 3, 12), L = program(2027); ok(showFor(noon, null) === -1 && showFor(noon, 0) === SHOW - ENCORE && showFor(noon, ENCORE + 20) === -1, 'when'); ok(L.filter(s => s.t >= SHOW - ENCORE).length > 200 && L.some(s => s.t < SHOW - ENCORE + 8 && s.t >= SHOW - ENCORE), 'a dull start');
  const real = moment(2027, 7, 4, 22, 5); ok(showFor(real, 10) === showAt(real) && showAt(real) === 300, 'the real one goes first');
}
/** Out of season everything pays its normal rate; in season more. */
export function realDatesOnlyAddABonus() { const a = worthNow('crab', moment(2027, 3, 3), 40, 30), b = worthNow('crab', moment(2027, 10, 9), 40, 30); ok(!a.on && a.cash === 40 && a.xp === 30 && b.on && b.cash === 40 * BONUS && b.xp === 30 * BONUS && BONUS > 1, JSON.stringify([a, b])); }

/** The rink lies on its own flat lot, clear of buildings and the street, and nobody leaves the ice however they skate. */
export function theRinkIsOnItsLot() {
  const H: number[] = []; for (let x = -HX; x <= HX; x += 1) for (let z = -HZ; z <= HZ; z += 1) if (edge(x, z).d < 0) { const [X, Z] = spotAt(x, z); H.push(ground(X, Z)); ok(wall(X, Z) > .8, `a building on the ice at ${X}, ${Z}`); ok(street(X, Z, ['ser', 'all']) > 2, 'ice on the street'); const [a, b] = local(X, Z); ok(Math.hypot(a - x, b - z) < .02, 'the frame does not turn back'); }
  ok(Math.max(...H) - Math.min(...H) < .4, `the lot slopes ${Math.max(...H) - Math.min(...H)} m`); ok(Math.hypot(MID[0] + 199, MID[1] + 253) < 12, 'not at 121 West Front Street'); ok(Math.hypot(MID[0] - COLD.ice[0], MID[1] - COLD.ice[1]) < 2 && Math.hypot(FIRE[0] - COLD.dip[0], FIRE[1] - COLD.dip[1]) < 2, 'the server looks for them elsewhere');
  const b: Skate = { x: 0, z: 0, vx: 0, vz: 0, yaw: 0 }; let top = 0; for (let i = 0; i < 6000; i++) { const a = Math.sin(i / 90) * 5 + i / 300; glide(b, .02, Math.sin(a), Math.cos(a), i % 900 < 450); top = Math.max(top, Math.hypot(b.vx, b.vz)); ok(edge(b.x, b.z, BODY).d < .01, 'through the boards'); } ok(top > 5 && top < FAST + 1, `${top} m/s`);
  for (let i = 0; i < 200; i++) { const q = lane(i * .37, 3, 1.3, .2), r = lane(i * .37 + .01, 3, 1.3, .2), d = Math.hypot(r.x - q.x, r.z - q.z); ok(edge(q.x, q.z, .4).d < 0 && d < .05 && Math.abs(Math.atan2(r.x - q.x, r.z - q.z) - q.yaw) % 6.2832 < .1 || Math.abs(Math.abs(Math.atan2(r.x - q.x, r.z - q.z) - q.yaw) - 6.2832) < .1, `another skater jumps at ${i}`); }
}
/** Someone who heads for each star gets them all in good time, and a skater glides on without pushing. */
export function theStarsCanBeSkated() {
  const b: Skate = { x: HX - 1.2, z: -9, vx: 0, vz: 0, yaw: -Math.PI / 2 }; let t = 0, n = 0; while (n < STARS.length && t < 60) { const [x, z] = STARS[n], dx = x - b.x - b.vx * .35, dz = z - b.z - b.vz * .35, l = Math.hypot(dx, dz) || 1; glide(b, .02, dx / l, dz / l); t += .02; if (Math.hypot(b.x - x, b.z - z) < REACH + .2) n++; } ok(n === STARS.length && t > 8 && t < 30, `${n} stars in ${t} s`);
  for (const [x, z] of STARS) ok(edge(x, z, 1).d < 0, 'a star in the boards'); const g: Skate = { x: 0, z: -10, vx: 0, vz: 5, yaw: 0 }; for (let i = 0; i < 100; i++) glide(g, .02, 0, 0); ok(g.vz > 2.5 && g.vz < 4.5, `${g.vz} m/s left after two seconds`); for (let i = 0; i < 50; i++) glide(g, .02, 0, -1); ok(Math.hypot(g.vx, g.vz) < 2.5, 'no brakes');
}
/** Three dips in a row without the fire are too cold; with a moment at it between them they are not. The way to the water is open and shallow. */
export function theColdCanBeBeaten() {
  const round = (rest: number) => { const q: Cold = { c: 0, stiff: false, dips: 0, dry: true }; let stiff = 0; const go = (s: number, d: number, f: boolean) => { for (let i = 0; i < s * 50; i++) if (chill(q, .02, d, f) === 'stiff') stiff++; }; for (let i = 0; i < DIPS; i++) { go(2, 0, false); go(.6, DEEP * .6, false); go(.4, DEEP + .1, false); go(.6, DEEP * .6, false); go(2, 0, false); if (i < 2) go(rest, 0, true); } return { q, stiff }; };
  ok(round(0).stiff > 0 || round(0).q.dips < DIPS, 'the cold does nothing'); const w = round(4); ok(w.stiff === 0 && w.q.dips === DIPS, `${w.q.dips} dips, ${w.stiff} times too cold`); const still: Cold = { c: 0, stiff: false, dips: 0, dry: true }; for (let i = 0; i < 40; i++) chill(still, .02, DEEP + .2, false); ok(still.dips === 1, 'standing in the water counts again');
  let deep = 0; for (let x = FIRE[0]; x < FIRE[0] + 32; x++) { const d = LAKE - ground(x, FIRE[1]); ok(d < 1.15, `too deep at ${x}`); if (d > DEEP) deep++; } ok(deep > 2 && LAKE - ground(...FIRE) < -.3, `no way in: ${deep}, ${LAKE - ground(...FIRE)}`);
}
