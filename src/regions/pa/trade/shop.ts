/** How a table at the City Pier market sells to the town, with or without its owner there. Numbers only, so tests can check them. */
import { GOODS, STANDS, type GoodId } from '../../../../server/market.js';
import { roll } from '../life/life';
import type { Shelf, Shop } from './save';
import { book, STARS } from './stand';

/** Dollars to set up, and how long it stays open before it is packed up. A stand of the player's own costs nothing to open and stays open. */
export const FEE = 20, STAY = 8 * 3600e3;
/** Sales a minute of one kind at a fair price, for food and small things and for things for the home. Standing at your own table doubles both. */
const RATE = .12, RATE_HOME = .03; export const TEND = 2;
/** Stars for regulars, and how many more buyers each brings. */
export const stars = (s: Shop) => STARS.filter(n => s.all >= n).length, PULL = .04;
export const IDS = Object.keys(GOODS) as GoodId[];
/** How many of a kind sell in a minute today: some days it is all anyone wants. A price above the fair one drives buyers off quickly. */
export const rate = (k: GoodId, p: number, day: number) => (GOODS[k].home ? RATE_HOME : RATE) * (.7 + .6 * roll(day, 800 + IDS.indexOf(k))) * Math.min(3, (GOODS[k].f / p) ** 2.5);
/** In words, for the app. */
export const mood = (k: GoodId, p: number) => { const q = p / GOODS[k].f; return p < GOODS[k].w ? 'Less than you paid' : q <= .8 ? 'A steal' : q <= 1.15 ? 'Fair' : q <= 1.5 ? 'Pricey' : 'Too much'; };
/** Works out what has sold since the shop was last looked at, up to now, and takes it off the shelf. */
export function sell(s: Shop, now: number, day: number, boost = 1): { k: GoodId; n: number; p: number }[] {
  if (!s.open) return []; if (s.open > now + 6e4) s.open = s.seen = now; // the clock was put back
  const min = Math.max(0, Math.min(now, s.lvl ? Infinity : s.open + STAY) - s.seen) / 6e4, more = boost * (1 + PULL * stars(s)), out: { k: GoodId; n: number; p: number }[] = []; s.seen = Math.max(s.seen, now);
  for (const q of s.items) { if (!q.n) { q.c = 0; continue; } q.c += rate(q.k, q.p, day) * more * min; const n = Math.min(q.n, Math.floor(q.c)); q.c -= Math.floor(q.c); if (n) { q.n -= n; s.sold += n; s.took += n * q.p; s.all += n; s.sum += n * q.p; book(s, now, q.k, n, q.p, 0); out.push({ k: q.k, n, p: q.p }); } }
  return out;
}
export const over = (s: Shop, now: number) => !!s.open && !s.lvl && now >= s.open + STAY;
/** Moves n of a kind from the back room to the shelf, or back with a minus. Returns how many moved. */
export function shelve(s: Shop, store: Partial<Record<GoodId, number>>, k: GoodId, n: number): number {
  const { kinds, most } = STANDS[s.lvl]; let q: Shelf | undefined = s.items.find(e => e.k === k); if (!q) { if (n <= 0 || s.items.length >= kinds) return 0; q = { k, n: 0, p: GOODS[k].f, c: 0 }; }
  const m = n > 0 ? Math.min(n, store[k] ?? 0, most - q.n) : -Math.min(-n, q.n); if (m > 0 && !s.items.includes(q)) s.items.push(q); q.n += m; const left = (store[k] ?? 0) - m; if (left > 0) store[k] = left; else delete store[k];
  if (n < 0 && !q.n) s.items.splice(s.items.indexOf(q), 1); return Math.abs(m);
}
