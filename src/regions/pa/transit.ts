/** Port Angeles buses: Clam Transit, a parody of Clallam Transit, running the real routes, stops and timetable.
 * The data is public/data-pa/transit.json, built by tools/fetch_transit.py from the agency's GTFS feed. Everything here is
 * plain functions of the data and a clock, with no scene or physics, so every player sees the same bus at the same place
 * (as the UW's route 45 does) and it can be tested on its own. Time is the real time of day in Port Angeles: a bus that
 * leaves Gateway Transit Center at 7:25 in life leaves it at 7:25 in the game, and after the last run the streets are empty.
 * Wiring into the traffic and the bus model waits for the region loader (src/vehicles is shared with the UW map). */

export interface Run { s: number[]; p: number[] }
/** A trip: service, start in seconds after midnight (may pass 24 h), arrival at each stop after the start, wait at each stop, vehicle block. */
export type Trip = [string, number, number[], number[], string];
export interface Pattern { dir: number; sign: string; len: number; runs: Run[]; /** Index into stops (or -1 when off the map) and metres along the path. */ stops: [number, number][]; trips: Trip[] }
export interface Route { id: string; n: string; name: string; color: string; text: string; pats: Pattern[] }
export interface Service { days: number[]; from: string; to: string; add: string[]; drop: string[] }
export interface TransitData { agency: string; source: { agency: string; feed: string; version: string; valid: string[] }; tz: string; services: Record<string, Service>; /** id, name, x, z */ stops: [string, string, number, number][]; routes: Route[] }

/** Clam Transit's look, after the real buses: white body, navy skirt and window band, a light blue stripe. No real logo. */
export const LIVERY = { name: 'Clam Transit', web: 'clamtransit.example', body: '#f4f6f8', navy: '#1f3c88', stripe: '#59b4e3', skirt: '#1a2f66', sign: '#ffb21a' } as const;

/** Where a bus is now. */
export interface Bus { key: string; route: Route; pat: Pattern; x: number; z: number; /** Heading: atan2(dx, dz), as the game's yaw. */ yaw: number; /** Stop it waits at (index into stops), or -1 while moving. */ at: number; /** Next stop on the map, or -1. */ next: number; /** Seconds until it leaves the stop it waits at. */ leaves: number; /** Metres along the path. */ s: number; /** What the front sign says. */ sign: string }

/** Date and time of day where the agency is. */
export function localClock(ms: number, tz: string) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hourCycle: 'h23' }), o: Record<string, string> = {};
  for (const p of f.formatToParts(new Date(ms))) o[p.type] = p.value;
  return { ymd: o.year + o.month + o.day, dow: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(o.weekday), sec: +o.hour * 3600 + +o.minute * 60 + +o.second + (ms % 1000) / 1000 };
}

/** Services running on a date (YYYYMMDD, weekday 0 = Monday). */
export function running(d: TransitData, ymd: string, dow: number) {
  const on = new Set<string>(); for (const [k, s] of Object.entries(d.services)) { if (s.drop.includes(ymd)) continue; if (s.add.includes(ymd) || (s.days[dow] && ymd >= s.from && ymd <= s.to)) on.add(k); } return on;
}

/** Point and heading at metres s along a pattern's path, or null where the path is off the map. */
export function pointAt(p: Pattern, s: number): { x: number; z: number; yaw: number } | null {
  for (const r of p.runs) {
    const S = r.s; if (s < S[0] || s > S[S.length - 1] || S.length < 2) continue;
    let lo = 1, hi = S.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] < s) lo = m + 1; else hi = m; }
    const i = lo, k = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), P = r.p, ax = P[2 * i - 2], az = P[2 * i - 1], bx = P[2 * i], bz = P[2 * i + 1];
    return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, yaw: Math.atan2(bx - ax, bz - az) };
  }
  return null;
}

/** Distance covered between two stops after u of T seconds: speeds up, cruises and slows down, as a bus does. */
function ease(u: number, T: number) { const a = Math.min(.25, 12 / Math.max(T, 1)), k = Math.min(Math.max(u / T, 0), 1); if (k < a) return k * k / (2 * a * (1 - a)); if (k > 1 - a) return 1 - (1 - k) ** 2 / (2 * a * (1 - a)); return (k - a / 2) / (1 - a); }

/** Where a trip is t seconds after its start: metres along, the stop it waits at, seconds until it leaves, or null before it starts or after it ends. */
export function tripAt(p: Pattern, tr: Trip, t: number) {
  const [, , arr, wait] = tr, n = arr.length; if (t < arr[0] || t > arr[n - 1] + wait[n - 1]) return null;
  for (let k = 0; k < n; k++) {
    if (t <= arr[k] + wait[k]) { if (t >= arr[k]) return { s: p.stops[k][1], stop: k, leaves: arr[k] + wait[k] - t }; const a = k - 1, T = arr[k] - (arr[a] + wait[a]); return { s: p.stops[a][1] + (p.stops[k][1] - p.stops[a][1]) * ease(t - arr[a] - wait[a], T), stop: -1, leaves: 0 }; }
  }
  return null;
}

/** Real buses dwell for the timetable's few seconds; in the game a bus waits at least this long at a stop on the map so players can get on. */
export const MIN_DWELL = 15;

/** Every bus on the map at a moment (ms since 1970). */
export function busesAt(d: TransitData, ms: number): Bus[] {
  const c = localClock(ms, d.tz), today = running(d, c.ymd, c.dow), y = localClock(ms - 86400e3, d.tz), yday = running(d, y.ymd, y.dow), out: Bus[] = [];
  for (const route of d.routes) for (const [pi, pat] of route.pats.entries()) for (const [ti, tr] of pat.trips.entries()) {
    for (const [on, t] of [[today, c.sec - tr[1]], [yday, c.sec + 86400 - tr[1]]] as const) {
      if (!on.has(tr[0])) continue; const w = tripAt(pat, game(pat, tr), t); if (!w) continue; const q = pointAt(pat, w.s); if (!q) continue;
      const at = w.stop >= 0 ? pat.stops[w.stop][0] : -1; let next = -1; for (const [i, s] of pat.stops) if (i >= 0 && s > w.s + .5) { next = i; break; }
      out.push({ key: `${route.id}:${pi}:${ti}`, route, pat, x: q.x, z: q.z, yaw: q.yaw, at, next, leaves: w.leaves, s: w.s, sign: signOf(route, pat) });
    }
  }
  return out;
}

const played = new WeakMap<Trip, Trip>();
/** A trip with its waits at stops on the map stretched to MIN_DWELL, taken from the time between stops so it still keeps the timetable. */
function game(p: Pattern, tr: Trip): Trip {
  let g = played.get(tr); if (g) return g; const arr = tr[2].slice(), wait = tr[3].slice();
  for (let k = 0; k < arr.length; k++) { if (p.stops[k][0] < 0 || wait[k] >= MIN_DWELL) continue; const want = MIN_DWELL - wait[k], room = k > 0 ? Math.max(0, (arr[k] - arr[k - 1] - wait[k - 1]) * .5) : want, take = Math.min(want, room); arr[k] -= take; wait[k] += take; }
  played.set(tr, g = [tr[0], tr[1], arr, wait, tr[4]]); return g;
}

/** What the destination sign shows: route number and where it goes, as on the real signs ("123 Bainbridge Ferry Terminal"). */
export function signOf(r: Route, p: Pattern) { const s = p.sign.replace(new RegExp(`^${r.n}\\s+`), ''); return /^\d/.test(r.n) ? `${r.n} ${s}` : s; }

/** The next departures from a stop on the map, soonest first: route, sign and seconds from now. */
export function departures(d: TransitData, stop: number, ms: number, n = 4) {
  const c = localClock(ms, d.tz), today = running(d, c.ymd, c.dow), L: { route: Route; sign: string; in: number }[] = [];
  for (const route of d.routes) for (const pat of route.pats) pat.stops.forEach(([i], k) => {
    if (i !== stop || k === pat.stops.length - 1) return; // a bus that ends here is not a departure
    for (const tr of pat.trips) { if (!today.has(tr[0])) continue; const g = game(pat, tr), t = tr[1] + g[2][k] + g[3][k] - c.sec; if (t >= 0) L.push({ route, sign: signOf(route, pat), in: t }); }
  });
  return L.sort((a, b) => a.in - b.in).slice(0, n);
}

/** Loads the region's timetable. */
export async function loadTransit(base = 'data-pa/'): Promise<TransitData> { const r = await fetch(base + 'transit.json'); if (!r.ok) throw new Error('Missing game data: transit.json'); return r.json(); }
