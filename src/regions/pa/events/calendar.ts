/** What the year brings to Port Angeles, and when, on the clock there. Plain functions of the time, so everyone online has the same events.
 *  Nothing waits for these dates: every event can be played on any day from the Events page (visit.ts). In season they come by themselves and pay extra.
 *  - Crab festival: Friday to Sunday before the second Monday of October, the weekend the real one is held (runsignup.com/w/DungenessCrabFest).
 *  - Fourth of July: a show over the harbor at 10 PM, as in the town's own (Peninsula Daily News, 2011 and 2018).
 *  - Salmon runs: coho come up the creeks from October to the end of December.
 *  - Snow season at Hurricane Ridge: from 28 November to the end of March, the park's winter season for 2026 (nps.gov, Hurricane Ridge in Winter).
 *  - Winter Ice Village: 20 November to 4 January, its ninth season (runsignup.com/TicketEvent/PortAngelesWinterIceVillage2026).
 *  - New Year's Day dip at Hollywood Beach: 1 January, by long custom at 10 AM (Peninsula Daily News, 2007 to 2022).
 *  - County fair: Thursday to Sunday round the third Friday of August, as the real one was in 2023, 2025 and 2026 (clallamcountywa.gov, Clallam County Fair).
 *  `&when=2027-07-04T22:00` in the address shows any other moment to someone playing alone, in Port Angeles time; the clock runs on from there. Nothing done there is paid or saved. */
import { localClock } from '../transit';

const TZ = 'America/Los_Angeles';
export type EventId = 'crab' | 'fourth' | 'salmon' | 'snow' | 'ice' | 'dip' | 'fair';
export interface TownEvent { id: EventId; n: string; /** One line for the phone. */ t: string; /** Where to go for it. */ at: { x: number; z: number; n: string } }
export const EVENTS: TownEvent[] = [
  { id: 'crab', n: 'Crab Festival', t: 'Tents, a crab feed and the grab-a-crab tank by City Pier.', at: { x: 90, z: -192, n: 'Crab Festival' } },
  { id: 'fourth', n: 'Fourth of July', t: 'Fireworks over the harbor: the big show is on July 4 at 10 PM. City Pier has the best view.', at: { x: 181, z: -262, n: 'City Pier' } },
  { id: 'salmon', n: 'Salmon run', t: 'Coho are heading up the creeks. Help count them.', at: { x: 0, z: 0, n: '' } },
  { id: 'snow', n: 'Ridge snow days', t: 'Hurricane Ridge is white. Grab a sled at the top lot.', at: { x: -4876, z: 16482, n: 'Sledding hill, Hurricane Ridge' } },
  { id: 'ice', n: 'Ice Village', t: 'There is an ice rink on West Front Street. Borrow skates at the gate.', at: { x: -203.7, z: -244.6, n: 'Winter Ice Village' } },
  { id: 'dip', n: 'New Year’s dip', t: 'Everyone is running into the harbor at Hollywood Beach. On purpose.', at: { x: 149, z: -172, n: 'Hollywood Beach' } },
  { id: 'fair', n: 'County Fair', t: 'Rides, fried food, prize goats and a demolition derby at the fairgrounds.', at: { x: -3545, z: 111.4, n: 'County Fairgrounds' } },
];

/** The moment a wall clock in Port Angeles shows this date and time. m is 1 to 12. */
export function moment(y: number, m: number, d: number, h = 0, min = 0): number {
  const w = Date.UTC(y, m - 1, d, h, min); let ms = w; for (let i = 0; i < 2; i++) { const c = localClock(ms, TZ); ms += w - (Date.UTC(+c.ymd.slice(0, 4), +c.ymd.slice(4, 6) - 1, +c.ymd.slice(6, 8)) + Math.floor(c.sec) * 1000); } return ms;
}
/** Second Monday of October. */
export const secondMonday = (y: number) => { const w = new Date(Date.UTC(y, 9, 1)).getUTCDay(); return 1 + (8 - w) % 7 + 7; };

/** Third Friday of August. */
export const thirdFriday = (y: number) => { const w = new Date(Date.UTC(y, 7, 1)).getUTCDay(); return 1 + (12 - w) % 7 + 14; };

/** From when to when an event runs in the year y (the winter that begins in y, for the snow and the ice). */
export function span(id: EventId, y: number): [number, number] {
  if (id === 'crab') { const d = secondMonday(y); return [moment(y, 10, d - 3), moment(y, 10, d)]; }
  if (id === 'fair') { const d = thirdFriday(y); return [moment(y, 8, d - 1), moment(y, 8, d + 3)]; }
  if (id === 'fourth') return [moment(y, 7, 4), moment(y, 7, 5)]; if (id === 'ice') return [moment(y, 11, 20), moment(y + 1, 1, 5)]; if (id === 'dip') return [moment(y, 1, 1), moment(y, 1, 2)]; if (id === 'salmon') return [moment(y, 10, 1), moment(y + 1, 1, 1)]; return [moment(y, 11, 28), moment(y + 1, 4, 1)];
}
export interface When { id: EventId; from: number; to: number; on: boolean; /** The year it is named for: part of what is kept in the save. */ y: number }
const memo = new Map<EventId, When & { /** Since when this has been the answer. */ after: number }>();
/** The one that is on, or else the next. */
export function when(id: EventId, ms: number): When {
  const c = memo.get(id); if (c && ms < c.to && ms >= (c.on ? c.from : c.after) && (c.on || ms < c.from)) return c;
  const y0 = +localClock(ms, TZ).ymd.slice(0, 4); let after = -Infinity; for (let y = y0 - 1; ; y++) { const [from, to] = span(id, y); if (ms < to) { const w = { id, from, to, on: ms >= from, y, after }; memo.set(id, w); return w; } after = to; }
}
/** Hours of the day the festival's people are at their tents. */
export const OPEN: [number, number] = [10, 21];
export const hourAt = (ms: number) => localClock(ms, TZ).sec / 3600;

/** The show starts at ten and lasts this long. */
export const SHOW = 16 * 60;
/** Seconds into the fireworks, or -1 when there are none. */
export function showAt(ms: number) { const w = when('fourth', ms); if (!w.on) return -1; const s = (ms - w.from) / 1000 - 22 * 3600; return s >= 0 && s < SHOW + 12 ? s : -1; }

/** Meters above the sea where winter snow begins to lie, and where it is deep. */
export const SNOWLINE: [number, number] = [700, 1150];
/** How much of the ground is under winter snow at a height, 0 to 1. */
export function ridgeSnow(ms: number, y: number, on = when('snow', ms).on) { if (y <= SNOWLINE[0] || !on) return 0; const k = Math.min(1, (y - SNOWLINE[0]) / (SNOWLINE[1] - SNOWLINE[0])); return k * k * (3 - 2 * k); }

/** How far `&when` moves the clock, in ms. */
export function shift(search: string, now: number) { const m = /^(\d{4})-(\d\d?)-(\d\d?)(?:T(\d\d?):?(\d\d))?$/.exec(new URLSearchParams(search).get('when') ?? ''); return m ? moment(+m[1], +m[2], +m[3], +(m[4] ?? 12), +(m[5] ?? 0)) - now : 0; }
const OFF = typeof location === 'undefined' || new URLSearchParams(location.search).get('region') !== 'pa' ? 0 : shift(location.search, Date.now());
/** Someone is looking at another day with `&when`. */
export const PREVIEW = OFF !== 0;
/** The time for someone playing alone. */
export const soloMs = () => Date.now() + OFF;
