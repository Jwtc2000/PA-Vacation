// Port Angeles: the player-run tables at the City Pier market, and whose home each player is in. This is what everyone on a server can see.
// What is on a table and in a home comes from the owner's record (server/book.js), never from their browser, and a sale moves the money and the thing between two records.
import { isObj } from './validate.js';

/** What can be sold at a table. w: what a crate costs for each piece (0: only made from your own catch). f: a fair price. home: it goes into the buyer's home. lvl: the stand (STANDS) that can order it. New ones go at the end: the order is part of what sells on which day. */
export const GOODS = {
  smoked: { n: 'Smoked salmon', w: 0, f: 16 }, cakes: { n: 'Crab cakes', w: 0, f: 14 }, chowder: { n: 'Chowder to go', w: 0, f: 9 },
  coffee: { n: 'Rainy day coffee', w: 6, f: 11 }, soap: { n: 'Lavender soap', w: 4, f: 8 }, taffy: { n: 'Saltwater taffy', w: 3, f: 6 }, beanie: { n: 'Knit beanie', w: 9, f: 17 }, candle: { n: 'Beeswax candle', w: 7, f: 13 },
  quilt: { n: 'Patchwork quilt rug', w: 45, f: 75, home: true }, drift: { n: 'Driftwood lamp', w: 38, f: 64, home: true }, print: { n: 'Ferry print', w: 22, f: 38, home: true },
  cocoa: { n: 'Hot cocoa', w: 4, f: 8, lvl: 1 }, pretzel: { n: 'Salted pretzel', w: 5, f: 10, lvl: 1 }, tacos: { n: 'Fish tacos', w: 8, f: 15, lvl: 2 }, roll: { n: 'Crab roll', w: 11, f: 20, lvl: 3 },
};
/** What a shop can be. The first is a table by the day; the others are bought once and belong to the player (src/regions/pa/trade/stand.ts). kinds, most: how many kinds it holds and pieces of each. */
export const STANDS = [{ n: 'Market table', usd: 0, kinds: 4, most: 12 }, { n: 'Push cart', usd: 600, kinds: 5, most: 16 }, { n: 'Food cart', usd: 2400, kinds: 6, most: 20 }, { n: 'Pier stand', usd: 7500, kinds: 8, most: 24 }];
/** Choices for the look of a stand: body color, awning, and what is on the roof. */
export const LOOKS = [8, 8, 6];
/** The middle of each place for a table on the City Pier plaza, and the way it faces. 0 is the pier's own supply stand, 1 to 6 are the tables that always stand there, 7 to 10 go on in the same row, and 11 to 14 look at them from across the plaza. */
export const FACE = Math.atan2(.86, .51), ALWAYS = 6, TABLES = [...Array.from({ length: 7 }, (_, i) => [161.87 + i * 1.836, -249.59 - i * 3.096]), ...Array.from({ length: 4 }, (_, i) => [160.03 - i * 1.836, -246.49 + i * 3.096]), ...Array.from({ length: 4 }, (_, i) => [177 - i * 1.836, -241 + i * 3.096])], facing = i => i > 10 ? FACE + Math.PI : FACE;
/** Metres around the middle of the market that count as being there, and as having gone elsewhere. */
export const HERE = 45, ELSEWHERE = 60;
/** Pieces of one kind that one player can buy from the same shop in a day, so that nobody can empty someone's shelves. */
export const EACH = 6;
/** Metres from which a player can buy, pieces of furniture in a home, and homes there are. */
export const REACH = 8, THINGS = 60, UNITS = 3;
/** A table's name is one word from each list, so there is nothing to moderate. */
export const FIRST = ['Salty', 'Foggy', 'Lucky', 'Rusty', 'Humble', 'Windy', 'Little', 'Golden', 'Sleepy', 'Merry', 'Crooked', 'Patient'], LAST = ['Gull', 'Otter', 'Crab', 'Anchor', 'Heron', 'Barnacle', 'Lantern', 'Cedar', 'Clam', 'Kettle', 'Buoy', 'Salmon'];

const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
/** A home: which one, its colors and what stands where. Kinds of furniture are only names here; a browser that does not know one leaves it out. */
export function cleanHome(v) {
  if (!isObj(v) || !int(v.unit, 0, UNITS - 1) || !int(v.wall, 0, 15) || !int(v.floor, 0, 15) || !Array.isArray(v.items) || v.items.length > THINGS) return null; const items = [];
  for (const q of v.items) { if (!isObj(q) || typeof q.k !== 'string' || !/^[a-z]{1,12}$/.test(q.k) || ![q.x, q.z, q.r].every(Number.isFinite) || Math.abs(q.x) > 20 || Math.abs(q.z) > 20 || Math.abs(q.r) > 10) return null; if (q.c !== undefined && !int(q.c, 0, 15)) return null; items.push({ k: q.k, x: q.x, z: q.z, r: q.r, ...q.c ? { c: q.c } : {} }); }
  return { unit: v.unit, wall: v.wall, floor: v.floor, open: v.open === true, items };
}

export class Market {
  constructor() { this.tables = new Map(); this.homes = new Map(); /** Who is in whose home. */ this.in = new Map(); }
  /** A free place: the one asked for if it is, else the first. 0: none. */
  slot(want) { const used = new Set([...this.tables.values()].map(t => t.slot)), free = i => i > 0 && i < TABLES.length && !used.has(i); if (free(want)) return want; for (let i = 1; i < TABLES.length; i++) if (free(i)) return i; return 0; }
  /** Sets up a table, or changes what is on it. True when anybody would see a difference. With every place taken there is none, and the shop sells all the same, unseen.
   *  o.want: the place it had last. o.here: its owner is at the market. o.away(pid): is that owner elsewhere? An owner who is there gets the place of one who is not. */
  set(pid, name, items, o = {}) { let t = this.tables.get(pid); if (!t) { let slot = this.slot(o.want); if (!slot && o.here) { const q = [...this.tables.values()].find(e => o.away?.(e.pid)); if (q) { this.tables.delete(q.pid); slot = q.slot; } } if (!slot) return false; this.tables.set(pid, t = { pid, slot }); } const was = JSON.stringify(t); t.name = name; t.items = items; t.lvl = o.lvl ?? 0; t.look = o.look ?? [0, 0, 0]; t.stars = o.stars ?? 0; return JSON.stringify(t) !== was; }
  close(pid) { return this.tables.delete(pid); }
  home(pid, v) { const h = cleanHome(v); if (!h) return false; this.homes.set(pid, h); if (!h.open) for (const [a, b] of this.in) if (b === pid && a !== pid) this.in.delete(a); return true; }
  /** Goes into someone's home (or your own), or out of any with null. Only an open one lets others in. */
  enter(pid, of) { if (of === null) { this.in.delete(pid); return null; } const h = this.homes.get(of); if (!h || of !== pid && !h.open) return false; this.in.set(pid, of); return h; }
  gone(pid) { const a = this.tables.delete(pid), b = this.homes.delete(pid), c = this.in.delete(pid); let d = false; for (const [q, of] of this.in) if (of === pid) { this.in.delete(q); d = true; } return a || b || c || d; }
  /** What one player hears of. apart(pid): those two have nothing to do with each other, so of that shop there is only a place that is taken. */
  view(apart = () => false) { const T = [...this.tables.values()]; return { tables: T.filter(t => !apart(t.pid)), taken: T.filter(t => apart(t.pid)).map(t => t.slot), homes: [...this.homes].filter(([pid, h]) => h.open && !apart(pid)).map(([pid, h]) => ({ pid, unit: h.unit })), in: [...this.in] }; }
}
/** One request from member m on campus c. apart(a, b) says whether either has blocked the other. Returns the answer; `changed` tells the caller to send everyone the new state. */
export function trade(c, m, d, apart, books) {
  const M = c.market, st = m.state; if (!isObj(d)) return [{ ok: false }, false];
  if (d.op === 'state') return [{ ok: true, ...c.marketFor(m) }, false];
  if (d.op === 'buy') {
    const o = typeof d.of === 'string' ? c.members.get(d.of) : null, t = o && M.tables.get(o.pid); if (!o?.socket || o === m || !t || !st || apart(m, o)) return [{ ok: false, err: 'gone' }, false];
    const [x, z] = TABLES[t.slot]; if (!(Math.hypot(st.readFloatLE(0) - x, st.readFloatLE(8) - z) < REACH)) return [{ ok: false, err: 'far' }, false];
    const r = books.deal(m, o, d.k, d.p); if (r.ok) { books.table(o, c, o.book.d); o.socket.emit('sold', { k: r.k, p: r.p, by: m.name }); } return [r, r.ok];
  }
  if (d.op === 'in') { const of = d.of === null ? null : typeof d.of === 'string' ? d.of : '', o = c.members.get(of); if (of !== null && (!o || o !== m && apart(m, o))) return [{ ok: false }, false]; const was = M.in.get(m.pid) ?? null, h = M.enter(m.pid, of); return [h === false ? { ok: false } : { ok: true, home: h }, h !== false && was !== of]; /* asking again to see new furniture moves nobody, so nobody is told */ }
  return [{ ok: false }, false];
}
