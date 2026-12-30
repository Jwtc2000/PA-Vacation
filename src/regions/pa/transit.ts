/** Port Angeles buses: Clam Transit, a parody of Clallam Transit, running the real routes, stops and timetable.
 * The data is public/data-pa/transit.json, built by tools/fetch_transit.py from the agency's GTFS feed. Everything here is
 * plain functions of the data and a clock, with no scene or physics, so every player sees the same bus at the same place
 * (as the UW's route 45 does) and it can be tested on its own. Time is the real time of day in Port Angeles: a bus that
 * leaves Gateway Transit Center at 7:25 in life leaves it at 7:25 in the game, and after the last run the streets are empty.
 * The buses and stop boards on the map are drawn by buses.ts. */
import { OURS } from '../../pa/brands';

export interface Run { s: number[]; p: number[] }
/** A trip: service, start in seconds after midnight (may pass 24 h), arrival at each stop after the start, wait at each stop, vehicle block. */
export type Trip = [string, number, number[], number[], string];
export interface Pattern { dir: number; sign: string; len: number; runs: Run[]; /** Index into stops (or -1 when off the map) and metres along the path. */ stops: [number, number][]; trips: Trip[] }
export interface Route { id: string; n: string; name: string; color: string; text: string; pats: Pattern[] }
export interface Service { days: number[]; from: string; to: string; add: string[]; drop: string[] }
export interface TransitData { agency: string; source: { agency: string; feed: string; version: string; valid: string[] }; tz: string; services: Record<string, Service>; /** id, name, x, z */ stops: [string, string, number, number][]; routes: Route[] }

/** Clam Transit's look, after the real buses: white body, navy skirt and window band, a light blue stripe. No real logo. */
export const LIVERY = { name: OURS.transit as string, web: 'clamtransit.example', body: '#f4f6f8', navy: '#1f3c88', stripe: '#59b4e3', skirt: '#1a2f66', sign: '#ffb21a' } as const;

/** Where a bus is now. */
export interface Bus { key: string; route: Route; pat: Pattern; x: number; z: number; /** Heading: atan2(dx, dz), as the game's yaw. */ yaw: number; /** Stop it waits at (index into stops), or -1 while moving. */ at: number; /** Next stop on the map, or -1. */ next: number; /** Seconds until it leaves the stop it waits at. */ leaves: number; /** Metres along the path. */ s: number; /** What the front sign says. */ sign: string; /** Metres to its right, when queue() put it in the next bay. */ off?: number; /** Metres along before queue() held it back. */ raw?: number }

/** Date and time of day where the agency is. Making a formatter is slow, so there is one per time zone. */
const fmt = new Map<string, Intl.DateTimeFormat>(), minute = new Map<string, { at: number; ymd: string; dow: number; sec: number }>();
export function localClock(ms: number, tz: string) {
  const at = Math.floor(ms / 60000); let c = minute.get(tz); // the ferry and the orcas ask every frame, and Intl is slow: once a minute will do, because clocks only ever change on a full one
  if (!c || c.at !== at) {
    let f = fmt.get(tz); if (!f) fmt.set(tz, f = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hourCycle: 'h23' })); const o: Record<string, string> = {};
    for (const p of f.formatToParts(new Date(at * 60000))) o[p.type] = p.value;
    minute.set(tz, c = { at, ymd: o.year + o.month + o.day, dow: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(o.weekday), sec: +o.hour * 3600 + +o.minute * 60 + +o.second });
  }
  return { ymd: c.ymd, dow: c.dow, sec: c.sec + (ms - at * 60000) / 1000 };
}

/** The service day `back` days before the one ms falls on (-1 is tomorrow): its date, weekday, the services running and the moment its
 *  timetable counts from. GTFS times count from noon less 12 hours, so 25:30 is half past one the next morning, and on the night the
 *  clocks change the day is 23 or 25 hours long: counting from that moment keeps every trip at its timetabled wall-clock time. */
const days = new WeakMap<TransitData, Map<string, { ymd: string; dow: number; on: Set<string>; t0: number }>>();
export function serviceDay(d: TransitData, ms: number, back = 0) {
  let m = days.get(d); if (!m) days.set(d, m = new Map()); const key = `${Math.floor(ms / 60000)} ${back}`, had = m.get(key); if (had) return had; if (m.size > 8) m.clear(); // worked out once a minute: Intl is slow for every frame
  const c = localClock(ms, d.tz), u = Date.UTC(+c.ymd.slice(0, 4), +c.ymd.slice(4, 6) - 1, +c.ymd.slice(6, 8) - back, 12), n = localClock(u, d.tz), ymd = new Date(u).toISOString().slice(0, 10).replace(/-/g, ''), dow = ((c.dow - back) % 7 + 7) % 7;
  const noon = u - (Date.UTC(+n.ymd.slice(0, 4), +n.ymd.slice(4, 6) - 1, +n.ymd.slice(6, 8)) + Math.round(n.sec) * 1000 - u); const v = { ymd, dow, on: running(d, ymd, dow), t0: noon - 43200e3 }; m.set(key, v); return v;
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
  const days = [serviceDay(d, ms), serviceDay(d, ms, 1)], out: Bus[] = []; // today's trips, and yesterday's that run past midnight
  for (const route of d.routes) for (const [pi, pat] of route.pats.entries()) for (const [ti, tr] of pat.trips.entries()) {
    for (const { on, t0 } of days) {
      if (!on.has(tr[0])) continue; const late = stagger(d).get(tr) ?? 0, g = game(pat, tr), go = g[2][0] + g[3][0], t0s = (ms - t0) / 1000 - tr[1], t = t0s <= go ? t0s : Math.max(go, t0s - late), A = tr[2], W = tr[3]; if (t < A[0] - MIN_DWELL || t > A[A.length - 1] + W[W.length - 1]) continue; /* not running now */ const w = tripAt(pat, g, t); if (!w) continue; const q = pointAt(pat, w.s); if (!q) continue; if (t0s > go && t0s < go + late) { w.stop = 0; w.leaves = go + late - t0s; }
      const at = w.stop >= 0 ? pat.stops[w.stop][0] : -1; let next = -1; for (const [i, s] of pat.stops) if (i >= 0 && s > w.s + .5) { next = i; break; }
      out.push({ key: `${route.id}:${pi}:${ti}`, route, pat, x: q.x, z: q.z, yaw: q.yaw, at, next, leaves: w.leaves, s: w.s, sign: signOf(route, pat) });
    }
  }
  return out;
}

/** Seconds a trip waits at its first stop past its timetable, so buses that leave one stop in the same minute (routes 22, 26 and 30 at Gateway at 9:00) go one after another, STAGGER apart, in a fixed order. */
export const STAGGER = 15;
const staggers = new WeakMap<TransitData, Map<Trip, number>>();
export function stagger(d: TransitData): Map<Trip, number> {
  let m = staggers.get(d); if (m) return m; m = new Map(); const groups = new Map<string, [string, Trip][]>();
  for (const route of d.routes) for (const [pi, pat] of route.pats.entries()) { const first = pat.stops[0]?.[0] ?? -1; if (first < 0) continue; for (const [ti, tr] of pat.trips.entries()) { const g = game(pat, tr), k = `${tr[0]}|${first}|${Math.floor((tr[1] + g[2][0] + g[3][0]) / 60)}`; let L = groups.get(k); if (!L) groups.set(k, L = []); L.push([`${route.id}:${pi}:${ti}`, tr]); } }
  for (const L of groups.values()) L.sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([, tr], i) => { if (i) m!.set(tr, Math.min(i, 4) * STAGGER); });
  staggers.set(d, m); return m;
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

/** The next departures from a stop on the map, soonest first: route, sign and seconds from now. Yesterday's trips that run past
 *  midnight count, and after the last bus of the day the board shows tomorrow's first ones. */
export function departures(d: TransitData, stop: number, ms: number, n = 4) {
  const days = [1, 0, -1].map(b => serviceDay(d, ms, b)), L: { route: Route; sign: string; in: number }[] = [];
  for (const route of d.routes) for (const pat of route.pats) pat.stops.forEach(([i], k) => {
    if (i !== stop || k === pat.stops.length - 1) return; // a bus that ends here is not a departure
    for (const tr of pat.trips) for (const { on, t0 } of days) { if (!on.has(tr[0])) continue; const g = game(pat, tr), t = (t0 - ms) / 1000 + tr[1] + g[2][k] + g[3][k]; if (t >= 0) L.push({ route, sign: signOf(route, pat), in: t }); }
  });
  return L.sort((a, b) => a.in - b.in).slice(0, n);
}

/** Loads the region's timetable. */
export async function loadTransit(base: string): Promise<TransitData> { const r = await fetch(base + 'transit.json'); if (!r.ok) throw new Error('Missing game data: transit.json'); return r.json(); }
/** Short codes in the feed, spelled out for signs, and stops the feed names after a business or a club. */
const ALIAS: Record<string, string> = { GWTC: 'Gateway Transit Center', NOHN: 'Community Clinic', 'Boys & Girls Club': 'Youth Club', 'Front Street/Farmers': 'Front Street' };
export const stopName = (n: string) => ALIAS[n] ?? n;
/** Buses keep right of the route's centre line by LANE metres, so two going opposite ways pass side by side. */
export const LANE = 1.7;
/** The point `d` metres to the right of a bus heading `yaw` (x east, z south). */
export const rightOf = (x: number, z: number, yaw: number, d: number) => ({ x: x - Math.cos(yaw) * d, z: z + Math.sin(yaw) * d });
/** Where buses would sit inside each other: going the same way (two routes leaving Gateway together), turning across each other, or waiting at one stop whichever way they face.
 *  Each bus is put in its lane. A later one (by key, so the order holds from frame to frame) drops back along its own path by just as much as it must, so it follows
 *  at a steady distance and never jumps. One that would have to drop back past the start of its path (leaving a terminus together) is held at the start, waiting,
 *  until the bus ahead has moved off. Waiting buses take the bay on one side or the other; with both bays taken a bus is left out (not drawn) until it can leave.
 *  x and z come back as drawn; `off` is the bay offset, metres to the right of the lane.
 *  Called every frame with `last` (each bus as drawn, kept by the caller) and dt, a bus held back stays behind the bus ahead instead of hopping past it. Once the way
 *  is clear it catches up with its timetable a quarter faster than the timetable's own pace there (KEEP_UP m/s at least, CATCH_UP at most), so it hurries but does not race. */
export function queue(L: Bus[], gap = 15 /* a 12 m bus and a little room */, bay = 3.6 /* a bus is 2.55 m wide */, last?: Drawn, dt = 0): Bus[] {
  const done: Bus[] = [], hit = (b: Bus) => done.some(o => { const same = Math.abs(Math.atan2(Math.sin(o.yaw - b.yaw), Math.cos(o.yaw - b.yaw))) < .7; const dx = b.x - o.x, dz = b.z - o.z; return Math.abs(dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw)) < (same ? gap : 12.5) && Math.abs(dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw)) < 2.8; });
  const put = (b: Bus, s: number) => { const q = pointAt(b.pat, s); if (!q) return false; b.s = s; Object.assign(b, rightOf(q.x, q.z, b.yaw, LANE)); return true; };
  for (const b of [...L].sort((p, q) => (p.key < q.key ? -1 : 1))) {
    b.raw = b.s; const was = last?.get(b.key); if (was !== undefined && b.s > was.s && b.s - was.s < 2000) { const pace = dt > 0 ? Math.max(0, b.s - was.raw) / dt : 0; put(b, Math.min(b.s, was.s + Math.min(CATCH_UP, Math.max(KEEP_UP, pace * 1.25)) * dt)) || Object.assign(b, rightOf(b.x, b.z, b.yaw, LANE)); } else Object.assign(b, rightOf(b.x, b.z, b.yaw, LANE)); let ok = !hit(b);
    if (!ok) { const s0 = b.s; let good = -1, bad = s0; for (let s = s0 - 1; s >= 0 && s >= s0 - 4 * gap; s -= 1) { if (!put(b, s)) break; if (!hit(b)) { good = s; break; } bad = s; }
      if (good >= 0) { for (let k = 0; k < 8; k++) { const m = (good + bad) / 2; put(b, m); if (hit(b)) bad = m; else good = m; } put(b, good); ok = true; }
      else if (put(b, 0)) { /* held at the start of its path: it waits there until the way is clear */ b.at = b.pat.stops[0]?.[0] ?? b.at; b.leaves = Math.max(b.leaves ?? 0, 1); ok = !hit(b); } else put(b, s0); }
    if (!ok && b.at >= 0) { const x0 = b.x, z0 = b.z; for (const off of [bay, -bay]) { Object.assign(b, rightOf(x0, z0, b.yaw, off)); b.off = off; if (!hit(b)) { ok = true; break; } } if (!ok) { b.x = x0; b.z = z0; b.off = 0; } }
    if (ok) done.push(b);
  } if (last) { last.clear(); for (const b of done) last.set(b.key, { s: b.s, raw: b.raw! }); } return done;
}
/** Each bus as queue() last drew it: s along its path, and where its timetable had it then (raw), which gives the timetable's pace. */
export type Drawn = Map<string, { s: number; raw: number }>;
/** The fastest (m/s) a drawn bus runs along its path, also while getting back on its timetable after being held. */
export const CATCH_UP = 20;
/** A held bus whose timetable has it standing at a stop still drives on to it at this pace (m/s, about 25 mph). */
export const KEEP_UP = 11;
/** True when a bus centred at x, z would be inside the bus drawn at o (12 m long, 2.55 m wide, with a little room), whichever way it faces. */
export const touches = (x: number, z: number, o: { x: number; z: number; yaw: number }) => { const dx = x - o.x, dz = z - o.z; return Math.abs(dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw)) < 12.5 && Math.abs(dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw)) < 2.8; };




