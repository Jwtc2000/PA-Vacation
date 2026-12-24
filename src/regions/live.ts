/** Real time, real daylight and real weather for a region that has a place on Earth (Region.live).
 *  The clock is the wall clock where the region is, the sun stands where it really stands on today's date, and the sky shows
 *  what the nearest weather station last reported. The campus keeps its own 24 minute day and made-up forecast.
 *  Weather: the National Weather Service's latest observation at the region's airport station (public domain, api.weather.gov),
 *  falling back to Open-Meteo's current conditions (CC BY 4.0, open-meteo.com) when the station is silent or stale. */
import { localClock } from './pa/transit';
import type { Region } from '../core/region';
import type { Weather } from '../world/sky';

/** Where the region is: latitude and longitude in degrees, its time zone and the NWS station that reports its weather. */
export interface Place { lat: number; lon: number; tz: string; station: string }

const D2R = Math.PI / 180, DAY = 86400000;

/** The region's date and how far its wall clock is ahead of UTC, worked out once a minute (Intl is slow for every frame). */
const cal = new Map<string, { k: number; y: number; m: number; d: number; off: number }>();
function calendar(ms: number, tz: string) {
  const k = Math.floor(ms / 60000), o = cal.get(tz); if (o && o.k === k) return o;
  const c = localClock(k * 60000, tz), y = +c.ymd.slice(0, 4), m = +c.ymd.slice(4, 6), d = +c.ymd.slice(6, 8), n = { k, y, m, d, off: Date.UTC(y, m - 1, d) + Math.round(c.sec) * 1000 - k * 60000 };
  cal.set(tz, n); return n;
}

/** Game day and hour from the region's wall clock. Day 0 is Monday 5 January 1970, so DAYS[day % 7] is today's real weekday. */
export function realClock(ms: number, tz: string) {
  const w = ms + calendar(ms, tz).off; return { day: Math.floor(w / DAY) - 4, hour: (w % DAY) / 3600000 };
}

/** The sun on that date: latitude and declination (radians) and the wall-clock hour of solar noon there (NOAA's approximations). */
export function sunOn(ms: number, p: Place) {
  const { y, m, d, off } = calendar(ms, p.tz), doy = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / DAY), g = 2 * Math.PI / 365 * doy /* at midday */,
    eot = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g)),
    decl = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  return { lat: p.lat * D2R, decl, noon: (720 - 4 * p.lon - eot) / 60 + off / 3600000 };
}

/** Sunrise and sunset as wall-clock hours, where the sun's top edge meets a level horizon (-0.833°). */
export function sunTimes(ms: number, p: Place) {
  const s = sunOn(ms, p), h0 = Math.acos((Math.sin(-.833 * D2R) - Math.sin(s.lat) * Math.sin(s.decl)) / (Math.cos(s.lat) * Math.cos(s.decl))) / D2R / 15;
  return { rise: s.noon - h0, set: s.noon + h0 };
}

/** NWS latest observation (properties of api.weather.gov/stations/X/observations/latest) to the game's weather. */
export function fromNws(o: { textDescription?: string; presentWeather?: { intensity?: string | null; weather?: string }[]; cloudLayers?: { amount?: string }[]; visibility?: { value?: number | null } }): Weather | null {
  const wx = (o.presentWeather ?? []).map(w => `${w.intensity ?? ''} ${w.weather ?? ''}`).join(' ') + ' ' + (o.textDescription ?? ''), t = wx.toLowerCase(), vis = o.visibility?.value;
  if (/snow|sleet|ice.pellets|wintry/.test(t)) return 'snow';
  if (/thunder|heavy|rain|shower|hail/.test(t)) return /light/.test(t) && !/thunder|heavy/.test(t) ? 'drizzle' : 'rain';
  if (/drizzle/.test(t)) return 'drizzle';
  if (/fog/.test(t) || (vis != null && vis < 1600)) return 'fog';
  const amt = (o.cloudLayers ?? []).map(l => ['CLR', 'SKC', 'FEW', 'SCT', 'BKN', 'OVC', 'VV'].indexOf(l.amount ?? '')).reduce((a, b) => Math.max(a, b), -1);
  if (amt >= 4) return 'cloudy'; if (amt === 3) return 'partly'; if (amt >= 0) return 'clear';
  if (/overcast|mostly cloudy|cloudy/.test(t)) return /partly|mostly clear/.test(t) ? 'partly' : 'cloudy'; if (/partly|few clouds/.test(t)) return 'partly'; if (/clear|fair|sunny/.test(t)) return 'clear';
  return null;
}

/** WMO weather code (Open-Meteo's weather_code) to the game's weather. */
export function fromWmo(c: number): Weather | null {
  if (!Number.isFinite(c)) return null; if (c <= 1) return 'clear'; if (c === 2) return 'partly'; if (c === 3) return 'cloudy'; if (c === 45 || c === 48) return 'fog';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
  if (c >= 51 && c <= 57) return 'drizzle'; if (c === 61 || c === 80) return 'drizzle'; return 'rain';
}

const FRESH = 2 * 3600000, EVERY = 10 * 60000;
/** How long to wait for a weather service before giving up on it (ms). */
export const ASK = { ms: 10000 };
let now: Weather | null = null, at = -Infinity, busy = false, shared = false;
/** What the sky is really doing, once it has been heard; null before then or when nobody answers. */
export const liveWeather = () => now;
/** A signal that gives up after ASK.ms, so a stalled answer cannot leave `busy` set for the rest of the session. */
function deadline() { if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ASK.ms); const c = new AbortController(); setTimeout(() => c.abort(), ASK.ms); return c.signal; }

/** Asks for the weather now and then; calls back when the answer changes. ms is the time now; reports older than FRESH are not believed. */
export function pollWeather(p: Place, changed: (w: Weather) => void, ms = Date.now()): Promise<void> | undefined {
  if (busy || ms - at < EVERY) return; busy = true; at = ms;
  return (async () => {
    let w: Weather | null = null;
    try {
      try {
        const r = await fetch(`https://api.weather.gov/stations/${p.station}/observations/latest`, { headers: { Accept: 'application/geo+json' }, signal: deadline() });
        if (r.ok) { const o = (await r.json()).properties; if (o && ms - Date.parse(o.timestamp) < FRESH) w = fromNws(o); }
      } catch { /* the station or the network is down or slow: try the other source */ }
      if (!w) try {
        const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=weather_code`, { signal: deadline() });
        if (r.ok) w = fromWmo((await r.json()).current?.weather_code);
      } catch { /* offline: the made-up forecast stays */ }
    } finally { busy = false; }
    if (w && w !== now) { now = w; changed(w); }
  })();
}

/** Players sharing a campus online must see the same sky, and each browser hears the weather on its own and at its own moment,
 *  so online the sky is the made-up forecast for the real day and hour, which every player works out alike from the server's clock.
 *  Playing alone it is the real weather. Returns true when that has just changed, so the sky is set again. */
export function sharedSky(online: boolean) { const c = online !== shared; shared = online; return c; }

/** The real-world place to follow, if this region has one and the player has not turned it off. */
export const livePlace = (r: Region, on: boolean): Place | null => (on && r.live) || null;
