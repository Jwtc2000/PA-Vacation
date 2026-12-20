import { fromNws, fromWmo, realClock, sunOn, sunTimes } from '../src/regions/live';
import { regionOf } from '../src/core/region';
import { DAYS } from '../src/game/data';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const PA = regionOf('pa').live!, hm = (h: number) => `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
/** Within two minutes of a reference time (astral, NOAA's method), given as h:mm. */
const near = (h: number, ref: string, what: string) => { const [a, b] = ref.split(':').map(Number); ok(Math.abs(h - (a + b / 60)) < 2 / 60, `${what} ${hm(h)}, expected ${ref}`); };

export function onlyRealPlacesFollowRealLife() { ok(!!PA && PA.tz === 'America/Los_Angeles' && PA.station === 'KCLM', 'Port Angeles has no place'); ok(!regionOf('uw').live, 'the campus should keep its own day'); }
export function clockIsPortAngelesWallClock() {
  const c = realClock(Date.UTC(2027, 0, 13, 15, 25), PA.tz); ok(DAYS[c.day % 7] === 'Wednesday' && Math.abs(c.hour - (7 + 25 / 60)) < 1e-6, `Jan 13, 7:25 am PST: ${DAYS[c.day % 7]} ${c.hour}`);
  const s = realClock(Date.UTC(2027, 6, 4, 3, 30), PA.tz); ok(DAYS[s.day % 7] === 'Saturday' && Math.abs(s.hour - 20.5) < 1e-6, `July 3, 8:30 pm PDT: ${DAYS[s.day % 7]} ${s.hour}`);
}
export function winterSunriseAndSunset() { const t = sunTimes(Date.UTC(2026, 11, 20, 20), PA); near(t.rise, '8:01', 'Dec 20 sunrise'); near(t.set, '16:22', 'Dec 20 sunset'); return `Dec 20: ${hm(t.rise)} to ${hm(t.set)}`; }
export function summerSunriseAndSunsetInDaylightTime() { const t = sunTimes(Date.UTC(2027, 5, 21, 20), PA); near(t.rise, '5:14', 'Jun 21 sunrise'); near(t.set, '21:17', 'Jun 21 sunset'); near(sunOn(Date.UTC(2027, 5, 21, 20), PA).noon, '13:15', 'Jun 21 solar noon'); return `Jun 21: ${hm(t.rise)} to ${hm(t.set)}`; }
export function daylightSavingShiftsTheSun() { near(sunTimes(Date.UTC(2027, 2, 14, 20), PA).set, '19:17', 'Mar 14 sunset'); near(sunTimes(Date.UTC(2027, 2, 20, 20), PA).rise, '7:17', 'Mar 20 sunrise'); }
export function stationReportsBecomeWeather() {
  const c = (a: string) => [{ amount: a }];
  ok(fromNws({ textDescription: 'Clear', cloudLayers: c('CLR') }) === 'clear', 'clear'); ok(fromNws({ textDescription: 'Partly Cloudy', cloudLayers: c('SCT') }) === 'partly', 'partly');
  ok(fromNws({ textDescription: 'Mostly Cloudy', cloudLayers: [{ amount: 'FEW' }, { amount: 'BKN' }] }) === 'cloudy', 'cloudy'); ok(fromNws({ presentWeather: [{ intensity: 'light', weather: 'rain' }], textDescription: 'Light Rain' }) === 'drizzle', 'light rain');
  ok(fromNws({ presentWeather: [{ intensity: null, weather: 'rain' }], textDescription: 'Rain' }) === 'rain', 'rain'); ok(fromNws({ presentWeather: [{ intensity: null, weather: 'fog_mist' }], textDescription: 'Fog/Mist', visibility: { value: 800 } }) === 'fog', 'fog');
  ok(fromNws({ textDescription: 'Light Drizzle' }) === 'drizzle', 'drizzle'); ok(fromNws({}) === null, 'nothing reported');
  ok(fromWmo(0) === 'clear' && fromWmo(2) === 'partly' && fromWmo(3) === 'cloudy' && fromWmo(45) === 'fog' && fromWmo(53) === 'drizzle' && fromWmo(63) === 'rain' && fromWmo(95) === 'rain', 'WMO codes');
}
