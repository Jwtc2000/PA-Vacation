/** What the small-town economy keeps in the save: the catch, the crab pots, the shop and the home. One object, so older saves need no change; anything missing or odd is put right on the first look. */
import { G } from '../../../core/ctx';
import { GOODS, KINDS, MOST, THINGS, UNITS, cleanHome, type GoodId, type Placed } from '../../../../server/market.js';

/** One kind on the shelf. c: how far along the next sale is, 0 to 1. */
export interface Shelf { k: GoodId; n: number; p: number; c: number }
export interface Shop { name: [number, number]; /** When it opened, 0 while closed, and up to when its sales are worked out. */ open: number; seen: number; items: Shelf[]; /** Sold and taken since it was last opened, and ever. */ sold: number; took: number; all: number; /** The place at the pier it had last. */ spot: number }
export interface Home { unit: number; /** Paid up to this moment. */ until: number; wall: number; floor: number; open: boolean; items: Placed[] }
export interface Trade {
  /** Caught and not yet sold: how many, and pounds together. */ fish: Record<string, { n: number; lb: number }>; /** The heaviest of each kind, in pounds. */ best: Record<string, number>;
  rod: number; /** Pots owned, and the ones in the water: where and since when. */ pots: number; out: { at: string; t: number }[];
  /** Goods in the back room, by kind. */ store: Partial<Record<GoodId, number>>; shop: Shop; home: Home | null; /** Furniture owned but not standing anywhere. */ have: Record<string, number>;
}
const num = (v: unknown, or = 0, lo = 0, hi = 1e15) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or, obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}) as Record<string, unknown>;
const counts = (v: unknown) => { const o: Record<string, number> = {}; for (const [k, n] of Object.entries(obj(v))) { const q = Math.floor(num(n, 0, 0, 9999)); if (q) o[k] = q; } return o; };
/** Makes a whole one out of whatever the save holds. */
export function mend(v: unknown): Trade {
  const o = obj(v), s = obj(o.shop), h = obj(o.home), fish: Trade['fish'] = {}, best: Trade['best'] = {}, clean = o.home ? cleanHome({ ...h, open: h.open === true, items: Array.isArray(h.items) ? h.items.slice(0, THINGS) : [] }) : null;
  for (const [k, q] of Object.entries(obj(o.fish))) { const n = Math.floor(num(obj(q).n)), lb = num(obj(q).lb); if (n > 0) fish[k] = { n, lb }; } for (const [k, q] of Object.entries(obj(o.best))) best[k] = num(q);
  const items = (Array.isArray(s.items) ? s.items : []).map(obj).filter((q, i, L) => String(q.k) in GOODS && L.findIndex(e => e.k === q.k) === i).slice(0, KINDS).map(q => ({ k: q.k as GoodId, n: Math.floor(num(q.n, 0, 0, MOST)), p: Math.round(num(q.p, GOODS[q.k as GoodId].f, 1, GOODS[q.k as GoodId].f * 3)), c: num(q.c, 0, 0, 1) }));
  const name = (Array.isArray(s.name) ? s.name : [3, 1]).slice(0, 2).map(q => Math.floor(num(q, 0, 0, 11))) as [number, number]; while (name.length < 2) name.push(0);
  return {
    fish, best, rod: Math.floor(num(o.rod, 0, 0, 2)), pots: Math.floor(num(o.pots, 0, 0, 3)), out: (Array.isArray(o.out) ? o.out : []).map(obj).filter(q => typeof q.at === 'string').slice(0, 3).map(q => ({ at: q.at as string, t: num(q.t) })), store: Object.fromEntries(Object.entries(counts(o.store)).filter(([k]) => k in GOODS)),
    shop: { name, open: num(s.open), seen: num(s.seen), items, sold: num(s.sold), took: num(s.took), all: num(s.all), spot: Math.floor(num(s.spot, 0, 0, 99)) }, home: clean && clean.unit < UNITS ? { ...clean, until: num(h.until) } : null, have: counts(o.have),
  };
}
let of: unknown, mine: Trade;
/** The player's own, mended once for each save that is loaded. */
export function T(): Trade { if (of !== G.s || G.s.trade !== mine) { of = G.s; mine = G.s.trade = mend(G.s.trade); } return mine; }
export const give = <K extends string>(o: Partial<Record<K, number>>, k: K, n: number) => { const v = (o[k] ?? 0) + n; if (v > 0) o[k] = v; else delete o[k]; };
