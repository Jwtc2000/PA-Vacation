import fs from 'fs';
import { busesAt, departures, KEEP_UP, localClock, queue, running, serviceDay, stopName, touches, type Drawn, type TransitData } from '../src/regions/pa/transit';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D: TransitData = JSON.parse(fs.readFileSync('public/data-pa/transit.json', 'utf8'));
const GTC = D.stops.findIndex(s => /Gateway Transit Center/.test(s[1]));
/** Wednesday 13 January 2027 in Port Angeles (PST, UTC-8), at h:m:s. */
const wed = (h: number, m: number, s = 0) => Date.UTC(2027, 0, 13, h + 8, m, s);

export function clockIsPortAngelesTime() { const c = localClock(wed(7, 25), D.tz); ok(c.ymd === '20270113' && c.dow === 2 && c.sec === 7 * 3600 + 25 * 60, JSON.stringify(c)); }
export function winterWeekdayRunsOneTimetable() { const on = running(D, '20270113', 2); ok(on.has('Regular_service-Weekday') && !on.has('Seasonal-Weekday'), [...on].join()); }
export function straitShotLeavesGatewayOnTime() {
  ok(GTC >= 0, 'no Gateway Transit Center stop');
  const at = busesAt(D, wed(7, 24, 55)).find(b => b.route.n === '123' && b.at === GTC); ok(!!at, '123 not waiting at Gateway at 7:24:55'); ok(at!.leaves > 0 && at!.leaves <= 5.01, `leaves in ${at!.leaves}`); ok(/^123 Bainbridge/.test(at!.sign), at!.sign);
  const later = busesAt(D, wed(7, 26)).find(b => b.key === at!.key); ok(!!later && later.at < 0 && Math.hypot(later.x - at!.x, later.z - at!.z) > 30, 'did not drive off');
}
export function gatewayBoardShowsNextBuses() { const L = departures(D, GTC, wed(7, 20)); ok(L.length === 4 && L.every((d, i) => d.in >= 0 && (!i || d.in >= L[i - 1].in)), JSON.stringify(L.map(d => [d.sign, d.in]))); ok(L.some(d => d.route.n === '123' && Math.abs(d.in - 300) < 1), 'no 123 at 7:25'); }
export function busesOnlyWhileServiceRuns() {
  ok(busesAt(D, wed(3, 0)).length === 0, 'buses at 3 am'); const noon = busesAt(D, wed(12, 0)); ok(noon.length >= 3 && noon.length < 40, `${noon.length} buses at noon`);
  for (const b of noon) ok(Number.isFinite(b.x + b.z + b.yaw) && Math.abs(b.x) < 4000 && Math.abs(b.z) < 4000, `${b.key} at ${b.x},${b.z}`);
  return `${noon.length} buses at noon: ${[...new Set(noon.map(b => b.route.n))].join(' ')}`;
}

export function gatewayBoardShowsTomorrowsFirstBusesAfterTheLast() { const L = departures(D, GTC, wed(23, 30)); ok(L.length === 4 && L.every(d => d.in > 5 * 3600 && d.in < 10 * 3600), JSON.stringify(L.map(d => [d.sign, d.in]))); }

// ---------------- midnight and the nights the clocks change, on a made-up line: one 20 minute trip from A to B, 1 km east
const EVERY_DAY = [1, 1, 1, 1, 1, 1, 1], SUN = [0, 0, 0, 0, 0, 0, 1], SAT = [0, 0, 0, 0, 0, 1, 0];
const line = (days: number[], start: number): TransitData => ({ agency: 'Test', source: { agency: 'Test', feed: '', version: '', valid: [] }, tz: 'America/Los_Angeles', services: { S: { days, from: '20260101', to: '20271231', add: [], drop: [] } }, stops: [['a', 'A', 0, 0], ['b', 'B', 1000, 0]],
  routes: [{ id: 'r', n: '9', name: 'Night', color: '#000', text: '#fff', pats: [{ dir: 0, sign: 'B', len: 1000, runs: [{ s: [0, 1000], p: [0, 0, 1000, 0] }], stops: [[0, 0], [1, 1000]], trips: [['S', start, [0, 1200], [0, 0], 'x']] }] }] });
const PDT = (m: number, d: number, h: number, mi: number) => Date.UTC(2026, m - 1, d, h + 7, mi), PST = (m: number, d: number, h: number, mi: number) => Date.UTC(2026, m - 1, d, h + 8, mi);
/** The one bus on the line: how far east it is, or -1 when there is none. */
const east = (L: TransitData, ms: number) => { const b = busesAt(L, ms); ok(b.length <= 1, `${b.length} buses`); return b.length ? b[0].x : -1; };
const halfway = (x: number, what: string) => ok(x > 350 && x < 650, `${what}: bus at ${x}`);

export function yesterdaysTripsRunPastMidnight() { const L = line(EVERY_DAY, 24 * 3600 + 600); halfway(east(L, wed(0, 20)), 'Wednesday 0:20, on Tuesday\'s 24:10 trip'); ok(east(L, wed(0, 5)) < 0 && east(L, wed(0, 40)) < 0, 'only while it runs'); }
export function theDayAfterTheClocksSpringForward() {
  ok(serviceDay(line(SUN, 0), PDT(3, 9, 0, 30), 1).ymd === '20260308', 'yesterday of Monday 9 March, 12:30 am, is Sunday 8 March');
  halfway(east(line(SUN, 24 * 3600 + 20 * 60), PDT(3, 9, 0, 30)), 'Sunday 8 March\'s 24:20 trip, at 12:30 am on Monday');
  halfway(east(line(SUN, 3 * 3600), PDT(3, 8, 3, 10)), 'a 3:00 trip on the morning the clocks go forward, at 3:10 PDT'); ok(east(line(SUN, 3 * 3600), PST(3, 8, 1, 10)) < 0, 'not an hour early');
}
export function theNightTheClocksFallBack() {
  ok(serviceDay(line(SUN, 0), PST(11, 1, 23, 30), 1).ymd === '20261031', 'yesterday of Sunday 1 November, 11:30 pm, is Saturday 31 October');
  halfway(east(line(SAT, 24 * 3600 + 20 * 60), PDT(11, 1, 0, 30)), 'Saturday\'s 24:20 trip, at 12:30 am on Sunday'); halfway(east(line(SUN, 23 * 3600 + 20 * 60), PST(11, 1, 23, 30)), 'Sunday\'s 23:20 trip, at 11:30 pm PST');
  halfway(east(line(SUN, 3600 + 30 * 60), PST(11, 1, 1, 40)), 'a 1:30 trip leaves at the second 1:30, as GTFS counts from noon less 12 hours'); ok(east(line(SUN, 3600 + 30 * 60), PDT(11, 1, 1, 40)) < 0, 'not at the first 1:30');
}
export function boardCountsYesterdaysLateTripsAndTomorrowsFirst() {
  const late = departures(line(EVERY_DAY, 24 * 3600 + 600), 0, wed(0, 5)); ok(late.length >= 1 && Math.abs(late[0].in - 300) < 1, `Tuesday's 24:10 trip leaves in ${late[0]?.in} s`);
  const first = departures(line(SUN, 8 * 3600), 0, PST(11, 7, 23, 0)); ok(first.length === 1 && Math.abs(first[0].in - 9 * 3600) < 1, `Saturday 11 pm: Sunday's 8:00 bus in ${first[0]?.in} s`);
  ok(departures(line(SUN, 8 * 3600), 1, PST(11, 7, 23, 0)).length === 0, 'a bus that ends at a stop does not leave from it');
}

/** Over a whole weekday, no two drawn buses sit inside each other: same way, opposite ways (each keeps right) or waiting at one stop (routes 26 and 30 leave Gateway together), and the queue only ever moves a bus back along its own path. */
export function busesQueueInsteadOfOverlapping() {
  let moved = 0, wide = 0; for (let t = 6 * 60 * 4; t < 21 * 60 * 4; t += 1) { /* every 15 s */ const raw = busesAt(D, wed(Math.floor(t / 240), Math.floor(t / 4) % 60, (t % 4) * 15)), before = new Map(raw.map(b => [b.key, b.s])), L = queue(raw);
    for (const b of L) { const s0 = before.get(b.key)!; ok(b.s <= s0 + 1e-9, `${b.key} moved forward`); if (b.s < s0 || b.off) moved++; wide = Math.max(wide, Math.abs(b.off ?? 0)); }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], same = true /* any two buses: same way, opposite ways or waiting */, dx = b.x - a.x, dz = b.z - a.z, along = Math.abs(dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)), across = Math.abs(dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw)); /* two 12 m by 2.55 m buses side by side or nose to tail */ if (same && along < 12 && across < 2.6) ok(false, `${a.key} and ${b.key} ${along.toFixed(1)} m along, ${across.toFixed(1)} m across at ${t / 4} min`); } }
  ok(moved > 0, 'nothing ever queued'); ok(wide <= 3.6 + 1e-9 /* one bay each side */, `a bus ${wide} m to the side`); return `${moved} bus-moments queued, at most ${wide} m to the side`;
}
export function gwtcIsSpelledOut() { ok(stopName('GWTC') === 'Gateway Transit Center' && stopName('Lincoln & 8th') === 'Lincoln & 8th', stopName('GWTC')); }
/** Leaving Gateway together (9:00 Monday, the 13:15 pulse), every drawn bus moves at most CATCH_UP × 0.2 s along its path per 0.2 s (no hops, even past a bus ahead), and no bus is ever inside another. */
export function busesLeaveGatewayInTurn() {
  const worst: string[] = []; let big = 0;
  for (const [h, m0] of [[9, -1], [13, 14]] as const) { let last = new Map<string, number>(); const drawn: Drawn = new Map(); for (let t = 0; t < 90 * 5; t++) { const ms = wed(h, 0, 0) + (m0 * 60 + 45) * 1000 * (m0 < 0 ? 0 : 1) - (m0 < 0 ? 15000 : 0) + t * 200, L = queue(busesAt(D, ms), 15, 3.6, drawn, .2), now = new Map(L.map(b => [b.key, b.s]));
    for (const [k, s] of now) { const p = last.get(k); if (p !== undefined && Math.abs(s - p) > big) { big = Math.abs(s - p); if (big > 4.01) worst.push(`${k} s ${p.toFixed(1)}→${s.toFixed(1)} at ${h}:${m0} +${(t / 5).toFixed(1)} s`); } }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dz = b.z - a.z; ok(!(Math.abs(dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)) < 12 && Math.abs(dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw)) < 2.6), `${a.key} and ${b.key} overlap at ${h}:${m0} +${(t / 5).toFixed(1)} s`); }
    last = now; } }
  ok(!worst.length, worst.slice(0, 4).join('; ')); return `largest step ${big.toFixed(2)} m in 0.2 s`;
}
/** A bus held behind another (route 14 behind 24 after the 13:15 pulse) gets back on its timetable a quarter faster than the timetable's pace, or at KEEP_UP
 *  where the timetable has it standing at a stop: it hurries, it does not race. */
export function heldBusesHurryButDoNotRace() {
  const drawn: Drawn = new Map(); let most = 0, who = '', fast = '';
  for (let t = 0; t < 200 * 5; t++) { const ms = wed(13, 14, 40) + t * 200, was = new Map([...drawn].map(([k, v]) => [k, { ...v }])), L = queue(busesAt(D, ms), 15, 3.6, drawn, .2);
    for (const b of L) { const p = was.get(b.key); if (!p || p.s >= p.raw - 1 || b.raw! < p.raw || b.raw! - p.raw > 400) continue; const v = (b.s - p.s) / .2, pace = (b.raw! - p.raw) / .2; if (p.raw - p.s > most) { most = p.raw - p.s; who = b.key; }
      if (v > Math.max(KEEP_UP, pace * 1.25) + .01 && !fast) fast = `${b.key} ran ${v.toFixed(1)} m/s with its timetable at ${pace.toFixed(1)} m/s, ${(p.raw - p.s).toFixed(0)} m behind, at 13:14:40 +${(t / 5).toFixed(1)} s`; } }
  ok(most > 50, `no bus was held back (most ${most.toFixed(0)} m)`); ok(!fast, fast); return `most behind: ${who.split(':')[0]} by ${most.toFixed(0)} m`;
}
/** A bus coming into view waits while another is still drawn where it would be: 2.4 m behind and 1.8 m aside touches, a bay away (3.6 m) does not. */
export function aBusDoesNotAppearInsideAnother() { const o = { x: 0, z: 0, yaw: 0 }; ok(touches(1.8, -2.4, o) && !touches(3.6, -2.4, o) && !touches(0, 13, o) && touches(-2.4, 1.8, { x: 0, z: 0, yaw: Math.PI / 2 }), 'touches'); }
