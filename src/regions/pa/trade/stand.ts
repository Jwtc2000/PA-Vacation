/** A stand of the player's own at the City Pier market: a push cart that grows into a food cart and then a pier stand. Numbers and rules only, for the game and for the server (src/net/rules.ts).
 *  What must stay true, because people put weeks into it: it is bought once and is theirs, with no rent and no closing time; goods never spoil; regulars never leave; nothing a player missed takes
 *  anything away; and whatever does not fit any more goes to the back room, never away. */
import { GOODS, STANDS, type GoodId } from '../../../../server/market.js';
import { roll } from '../life/life';
import type { Entry, Shop } from './save';
import { IDS } from './shop';

/** Colors of the cart itself and of its awning, and what stands on the roof. All free, and changed as often as one likes. */
export const BODY = ['#1f5f6f', '#b5452c', '#3f7a57', '#c08a1f', '#6a4f8a', '#26343b', '#c96f8a', '#e9e2d0'], BODY_N = ['Harbor blue', 'Buoy red', 'Fir green', 'Mustard', 'Lavender', 'Night', 'Sea pink', 'Driftwood white'];
export const AWNING = ['#2f6f8a', '#c8402c', '#3c8f6a', '#e0a12f', '#7a4fa3', '#26343b', '#d97a96', '#8a5a36'], AWNING_N = ['Blue', 'Red', 'Green', 'Yellow', 'Purple', 'Black', 'Pink', 'Brown'];
export const TOPS = ['Nothing', 'Crab', 'Fish', 'Lighthouse', 'Coffee cup', 'String of lights'];

// ---------------- buying it, and giving it back
/** Milliseconds in which the whole price comes back, and the share of it after that. */
export const UNDO = 3600e3, KEEPS = .75;
export const refund = (s: Shop, now: number) => s.lvl ? Math.round(STANDS[s.lvl].usd * (now - s.since < UNDO ? 1 : KEEPS)) : 0;
/** Puts what is over the limits of the stand back in the back room. */
export function trim(s: Shop, store: Partial<Record<GoodId, number>>) { const L = STANDS[s.lvl], back = (k: GoodId, n: number) => { if (n > 0) store[k] = (store[k] ?? 0) + n; }; for (const q of s.items.splice(L.kinds)) back(q.k, q.n); for (const q of s.items) if (q.n > L.most) { back(q.k, q.n - L.most); q.n = L.most; } }
export function grow(s: Shop, now: number) { s.lvl++; s.since = now; }
/** One size smaller. A shop that is open stays open, unless it is back to a table by the day. */
export function shrink(s: Shop, store: Partial<Record<GoodId, number>>) { s.lvl--; s.since = 0; if (!s.lvl) s.open = 0; trim(s, store); }

// ---------------- regulars
/** Things sold, ever, for each star. A star brings a few more buyers and never goes away. */
export const STARS = [50, 200, 600, 1500, 4000];

// ---------------- the day's big order
export interface Order { k: GoodId; n: number; usd: number }
/** One a day, the same for everyone with a stand of that size. Only of goods the supply stand has, so anybody can fill it. */
export function order(day: number, lvl: number): Order | null {
  if (!lvl) return null; const L = IDS.filter(k => GOODS[k].w && !GOODS[k].home && (GOODS[k].lvl ?? 0) <= lvl), k = L[Math.floor(roll(day, 860 + lvl) * L.length)], n = [0, 6, 12, 18][lvl] + Math.floor(roll(day, 870 + lvl) * 6); return { k, n, usd: Math.round(n * GOODS[k].f * 1.5) };
}
/** Hands the order over, out of the back room first and then off the shelf. Null when there is none left today or not enough of it. */
export function fulfil(s: Shop, store: Partial<Record<GoodId, number>>, day: number): Order | null {
  const o = s.ord === day ? null : order(day, s.lvl), q = o && s.items.find(e => e.k === o.k); if (!o || (store[o.k] ?? 0) + (q?.n ?? 0) < o.n) return null;
  const a = Math.min(o.n, store[o.k] ?? 0), left = (store[o.k] ?? 0) - a; if (left) store[o.k] = left; else delete store[o.k]; if (q) q.n -= o.n - a; s.ord = day; s.all += o.n; s.sum += o.usd; return o;
}
/** Fills the shelf from the back room: every kind that is out, as far as it goes. How many moved. */
export function refill(s: Shop, store: Partial<Record<GoodId, number>>) { let n = 0; for (const q of s.items) { const m = Math.min(STANDS[s.lvl].most - q.n, store[q.k] ?? 0); if (m <= 0) continue; q.n += m; n += m; const left = store[q.k]! - m; if (left) store[q.k] = left; else delete store[q.k]; } return n; }

// ---------------- the sales book
export const LINES = 12;
/** Writes down a sale. Sales of the same thing at the same price within an hour share a line. who: 0 the town, 1 another player, 2 the day's order. */
export function book(s: Shop, now: number, k: GoodId, n: number, p: number, who: Entry['w']) { const e = s.log.find(q => q.k === k && q.p === p && q.w === who && now - q.t < 3600e3); if (e) { e.n += n; return; } s.log.unshift({ t: now, k, n, p, w: who }); s.log.length = Math.min(LINES, s.log.length); }
