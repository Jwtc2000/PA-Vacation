// Port Angeles: the player-run tables at the City Pier market, and whose home each player is in. The server only knows what is on a table and who is close enough to buy it.
// Everybody's money and belongings stay in their own save, as everywhere in the game: a sale tells the seller's browser, which adds the money there.
import { isObj } from './validate.js';

/** What can be sold at a table. w: what a crate costs for each piece (0: only made from your own catch). f: a fair price. home: it goes into the buyer's home. */
export const GOODS = {
  smoked: { n: 'Smoked salmon', w: 0, f: 16 }, cakes: { n: 'Crab cakes', w: 0, f: 14 }, chowder: { n: 'Chowder to go', w: 0, f: 9 },
  coffee: { n: 'Rainy day coffee', w: 6, f: 11 }, soap: { n: 'Lavender soap', w: 4, f: 8 }, taffy: { n: 'Saltwater taffy', w: 3, f: 6 }, beanie: { n: 'Knit beanie', w: 9, f: 17 }, candle: { n: 'Beeswax candle', w: 7, f: 13 },
  quilt: { n: 'Patchwork quilt rug', w: 45, f: 75, home: true }, drift: { n: 'Driftwood lamp', w: 38, f: 64, home: true }, print: { n: 'Ferry print', w: 22, f: 38, home: true },
};
/** The middle of each table on the City Pier plaza and the way it faces. The first belongs to the pier's own supply stand. */
export const FACE = Math.atan2(.86, .51), TABLES = Array.from({ length: 7 }, (_, i) => [161.87 + i * 1.836, -249.59 - i * 3.096]);
/** Kinds on one table, pieces of each, metres from which a player can buy, pieces of furniture in a home, and homes there are. */
export const KINDS = 4, MOST = 12, REACH = 8, THINGS = 40, UNITS = 3;
/** A table's name is one word from each list, so there is nothing to moderate. */
export const FIRST = ['Salty', 'Foggy', 'Lucky', 'Rusty', 'Humble', 'Windy', 'Little', 'Golden', 'Sleepy', 'Merry', 'Crooked', 'Patient'], LAST = ['Gull', 'Otter', 'Crab', 'Anchor', 'Heron', 'Barnacle', 'Lantern', 'Cedar', 'Clam', 'Kettle', 'Buoy', 'Salmon'];

const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, good = k => typeof k === 'string' && Object.hasOwn(GOODS, k);
/** What a browser says is on its table, or null when any of it is odd. */
export function cleanItems(v) {
  if (!Array.isArray(v) || v.length > KINDS) return null; const o = [], seen = new Set();
  for (const q of v) { if (!isObj(q) || !good(q.k) || seen.has(q.k) || !int(q.n, 0, MOST) || !int(q.p, 1, GOODS[q.k].f * 3)) return null; seen.add(q.k); o.push({ k: q.k, n: q.n, p: q.p }); } return o;
}
/** A home: which one, its colors and what stands where. Kinds of furniture are only names here; a browser that does not know one leaves it out. */
export function cleanHome(v) {
  if (!isObj(v) || !int(v.unit, 0, UNITS - 1) || !int(v.wall, 0, 15) || !int(v.floor, 0, 15) || !Array.isArray(v.items) || v.items.length > THINGS) return null; const items = [];
  for (const q of v.items) { if (!isObj(q) || typeof q.k !== 'string' || !/^[a-z]{1,12}$/.test(q.k) || ![q.x, q.z, q.r].every(Number.isFinite) || Math.abs(q.x) > 20 || Math.abs(q.z) > 20 || Math.abs(q.r) > 10) return null; items.push({ k: q.k, x: q.x, z: q.z, r: q.r }); }
  return { unit: v.unit, wall: v.wall, floor: v.floor, open: v.open === true, items };
}

export class Market {
  constructor() { this.tables = new Map(); this.homes = new Map(); /** Who is in whose home. */ this.in = new Map(); }
  slot() { const used = new Set([...this.tables.values()].map(t => t.slot)); for (let i = 1; i < TABLES.length; i++) if (!used.has(i)) return i; return 0; }
  /** Sets up a table, or changes what is on it. seq is how many sales the seller's browser has heard of: a change made before it heard of the last one is refused, so nothing is sold twice. */
  set(pid, d) {
    const items = cleanItems(d.items); if (!items || !Array.isArray(d.name) || !int(d.name[0], 0, FIRST.length - 1) || !int(d.name[1], 0, LAST.length - 1)) return { ok: false, err: 'bad' };
    let t = this.tables.get(pid); if (t && d.seq !== t.seq) return { ok: false, err: 'stale' }; if (!t) { const slot = this.slot(); if (!slot) return { ok: false, err: 'full' }; this.tables.set(pid, t = { pid, slot, seq: 0 }); }
    t.name = [d.name[0], d.name[1]]; t.items = items; return { ok: true, slot: t.slot, seq: t.seq };
  }
  close(pid) { return this.tables.delete(pid); }
  /** Someone at x, z buys one piece at the price they were shown. Returns what was sold, or why not. */
  buy(pid, d, x, z) {
    const t = this.tables.get(d.of); if (!t || t.pid === pid) return { ok: false, err: 'gone' }; const [tx, tz] = TABLES[t.slot]; if (!(Math.hypot(x - tx, z - tz) < REACH)) return { ok: false, err: 'far' };
    const q = t.items.find(i => i.k === d.k); if (!q || q.n < 1) return { ok: false, err: 'out' }; if (q.p !== d.p) return { ok: false, err: 'price' }; q.n--; t.seq++; return { ok: true, k: q.k, p: q.p, seq: t.seq };
  }
  home(pid, v) { const h = cleanHome(v); if (!h) return false; this.homes.set(pid, h); if (!h.open) for (const [a, b] of this.in) if (b === pid && a !== pid) this.in.delete(a); return true; }
  /** Goes into someone's home (or your own), or out of any with null. Only an open one lets others in. */
  enter(pid, of) { if (of === null) { this.in.delete(pid); return null; } const h = this.homes.get(of); if (!h || of !== pid && !h.open) return false; this.in.set(pid, of); return h; }
  gone(pid) { const a = this.tables.delete(pid), b = this.homes.delete(pid), c = this.in.delete(pid); let d = false; for (const [q, of] of this.in) if (of === pid) { this.in.delete(q); d = true; } return a || b || c || d; }
  state() { return { tables: [...this.tables.values()], homes: [...this.homes].filter(([, h]) => h.open).map(([pid, h]) => ({ pid, unit: h.unit })), in: [...this.in] }; }
}
/** One request from member m on campus c. apart(a, b) says whether either has blocked the other. Returns the answer; `changed` tells the caller to send everyone the new state. */
export function trade(c, m, d, apart) {
  const M = c.market, st = m.state; if (!isObj(d)) return [{ ok: false }, false];
  if (d.op === 'state') return [{ ok: true, ...M.state() }, false];
  if (d.op === 'table') { const r = M.set(m.pid, d); return [r, r.ok]; } if (d.op === 'close') return [{ ok: true }, M.close(m.pid)];
  if (d.op === 'buy') {
    const o = typeof d.of === 'string' ? c.members.get(d.of) : null; if (!o?.socket || !st || apart(m, o)) return [{ ok: false, err: 'gone' }, false]; const r = M.buy(m.pid, d, st.readFloatLE(0), st.readFloatLE(8));
    if (r.ok) o.socket.emit('sold', { k: r.k, p: r.p, seq: r.seq, by: m.name }); return [r, r.ok];
  }
  if (d.op === 'home') { const ok = M.home(m.pid, d.home); return [{ ok }, ok]; }
  if (d.op === 'in') { const of = d.of === null ? null : typeof d.of === 'string' ? d.of : '', o = c.members.get(of); if (of !== null && (!o || o !== m && apart(m, o))) return [{ ok: false }, false]; const was = M.in.get(m.pid) ?? null, h = M.enter(m.pid, of); return [h === false ? { ok: false } : { ok: true, home: h }, h !== false && was !== of]; /* asking again to see new furniture moves nobody, so nobody is told */ }
  return [{ ok: false }, false];
}
