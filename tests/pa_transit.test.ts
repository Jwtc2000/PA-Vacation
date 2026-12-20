import fs from 'fs';
import { busesAt, departures, localClock, running, type TransitData } from '../src/regions/pa/transit';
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
