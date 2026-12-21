import { ASK, fromNws, fromWmo, liveWeather, pollWeather, realClock, sunOn, sunTimes } from '../src/regions/live';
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

/** The clocks change in Port Angeles: 2 am PST becomes 3 am PDT on 8 March 2026, and 2 am PDT becomes 1 am PST on 1 November 2026. */
export function clockFollowsTheNightsTheClocksChange() {
  const at = (ms: number) => { const c = realClock(ms, PA.tz); return `${DAYS[c.day % 7]} ${hm(c.hour)}`; };
  for (const [ms, want] of [[Date.UTC(2026, 2, 8, 9, 59), 'Sunday 1:59'], [Date.UTC(2026, 2, 8, 10, 0), 'Sunday 3:00'], [Date.UTC(2026, 2, 8, 7, 59), 'Saturday 23:59'], [Date.UTC(2026, 2, 9, 6, 59), 'Sunday 23:59'], [Date.UTC(2026, 2, 9, 7, 1), 'Monday 0:01'],
    [Date.UTC(2026, 10, 1, 8, 30), 'Sunday 1:30'], [Date.UTC(2026, 10, 1, 9, 30), 'Sunday 1:30'], [Date.UTC(2026, 10, 1, 10, 30), 'Sunday 2:30'], [Date.UTC(2026, 10, 2, 7, 59), 'Sunday 23:59'], [Date.UTC(2026, 10, 2, 8, 1), 'Monday 0:01']] as [number, string][])
    ok(at(ms) === want, `${new Date(ms).toISOString()}: ${at(ms)}, expected ${want}`);
  const set = (y: number, m: number, d: number) => sunTimes(Date.UTC(y, m, d, 20), PA).set, spring = set(2026, 2, 8) - set(2026, 2, 7), fall = set(2026, 10, 1) - set(2026, 9, 31);
  ok(Math.abs(spring - 1.02) < .03, `sunset moved ${hm(spring)} on 8 March`); ok(Math.abs(fall + 1.03) < .03, `sunset moved ${fall} h on 1 November`);
}

// ---------------- asking for the weather, with fetch stood in for
type Answer = (url: string, init?: RequestInit) => Promise<Response>;
const json = (b: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(b), { status }));
async function withFetch(answer: Answer, run: (urls: string[]) => Promise<void>) {
  const keep = globalThis.fetch, urls: string[] = []; globalThis.fetch = ((u: string, i?: RequestInit) => { urls.push(String(u)); return answer(String(u), i); }) as typeof fetch;
  try { await run(urls); } finally { globalThis.fetch = keep; }
}
/** Each test asks a little more than ten minutes after the last, so the throttle lets it through. */
let T = Date.UTC(2027, 0, 13, 20); const later = () => (T += 11 * 60000);
const station = (t: number, minsAgo: number, o: object) => ({ properties: { timestamp: new Date(t - minsAgo * 60000).toISOString(), textDescription: '', ...o } });
const meteo = (code: number) => ({ current: { weather_code: code } });

export async function weatherComesFromTheStationWhileFresh() {
  const t = later(), seen: string[] = [];
  await withFetch(u => /api\.weather\.gov/.test(u) ? json(station(t, 25, { cloudLayers: [{ amount: 'OVC' }] })) : json(meteo(0)), async urls => {
    await pollWeather(PA, w => seen.push(w), t); ok(urls.length === 1 && urls[0] === 'https://api.weather.gov/stations/KCLM/observations/latest', urls.join()); ok(seen.join() === 'cloudy' && liveWeather() === 'cloudy', seen.join());
  });
}
export async function aStaleOrBrokenStationFallsBackToOpenMeteo() {
  let t = later(); const seen: string[] = [];
  await withFetch(u => /api\.weather\.gov/.test(u) ? json(station(t, 3 * 60, { textDescription: 'Clear', cloudLayers: [{ amount: 'CLR' }] })) : json(meteo(63)), async urls => {
    await pollWeather(PA, w => seen.push(w), t); ok(urls.length === 2 && /^https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=48\.1181&longitude=-123\.4307&current=weather_code$/.test(urls[1]), urls.join()); ok(seen.join() === 'rain', `three hours old: ${seen.join()}`);
  });
  t = later(); await withFetch(u => /api\.weather\.gov/.test(u) ? json({}, 503) : json(meteo(0)), async () => { await pollWeather(PA, w => seen.push(w), t); ok(seen.join() === 'rain,clear', `station down: ${seen.join()}`); });
  t = later(); await withFetch(u => /api\.weather\.gov/.test(u) ? Promise.reject(new TypeError('offline')) : json(meteo(0)), async () => { await pollWeather(PA, w => seen.push(w), t); ok(seen.join() === 'rain,clear' && liveWeather() === 'clear', `no change, no call: ${seen.join()}`); });
}
export async function askingIsThrottled() {
  await withFetch(() => json(meteo(45)), async urls => { ok(pollWeather(PA, () => { }, T + 9 * 60000) === undefined && urls.length === 0, 'asked again within ten minutes'); });
}
export async function aStalledServiceTimesOutAndAskingGoesOn() {
  const keep = ASK.ms, seen: string[] = []; ASK.ms = 40;
  try {
    await withFetch((_u, i) => new Promise((_, no) => i?.signal?.addEventListener('abort', () => no(new DOMException('timed out', 'TimeoutError')))), async urls => {
      const t0 = Date.now(), p = pollWeather(PA, w => seen.push(w), later()); ok(!!p, 'did not ask'); ok(pollWeather(PA, () => { }, later()) === undefined, 'asked twice at once');
      await p; ok(urls.length === 2 && Date.now() - t0 < 2000, `${urls.length} asked, ${Date.now() - t0} ms`); ok(!seen.length && liveWeather() === 'clear', 'nobody answered, so the sky stays');
    });
    const t = later(); await withFetch(() => json(station(t, 5, { textDescription: 'Fog/Mist', visibility: { value: 400 } })), async () => { await pollWeather(PA, w => seen.push(w), t); ok(seen.join() === 'fog', `asking again after a timeout: ${seen.join()}`); });
  } finally { ASK.ms = keep; }
}
