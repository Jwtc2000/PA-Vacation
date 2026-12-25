// What is remembered about people between visits: friends, blocks, reports, warnings, mutes and closed accounts. Kept in memory, and in a JSON file when one is named (SOCIAL_FILE).
// Everything is filed under a key: 'u:' and an account id, or 'b:' and a hash for a browser without one (keyOf in social.js). Every method may return a promise in another
// store: social.js awaits them all, so a database can take this class's place (accounts.js store()). Where a method says no it returns false; anything else is a yes.
import fs from 'node:fs';

const DAY = 86400000;
/** Reports are forgotten after this many days, and only the newest are kept, except those on hold for a case. The record of the owner's decisions is kept for logDays. A closed account stays closed. */
export const KEEP = { days: 90, reports: 500, friends: 100, blocks: 500, codes: 5, logDays: 730 };
export class Store {
  /** file: where to keep it all; left out, it is gone when the server stops. */
  constructor(file = '') {
    this.file = file; this.f = new Map(); this.b = new Map(); this.c = new Map(); /** Warnings not yet read, and mutes. */ this.m = new Map(); this.l = []; this.r = []; this.timer = null; if (!file || !fs.existsSync(file)) return;
    // A damaged file must stop the server: starting empty would quietly let every closed account back in.
    const o = JSON.parse(fs.readFileSync(file, 'utf8')); for (const [k, m] of [['friends', this.f], ['blocks', this.b]]) for (const [a, L] of Object.entries(o[k] ?? {})) m.set(a, new Map(L.map(q => [q.key, q]))); for (const [a, q] of Object.entries(o.closed ?? {})) this.c.set(a, q); for (const [a, q] of Object.entries(o.marks ?? {})) this.m.set(a, q); this.l = o.log ?? []; this.r = o.reports ?? [];
  }
  list(m, a) { return [...m.get(a)?.values() ?? []]; }
  put(m, a, o, max) { let q = m.get(a); if (!q) m.set(a, q = new Map()); if (q.size >= max && !q.has(o.key)) return false; q.set(o.key, { key: o.key, name: o.name, at: Date.now() }); return true; }
  cut(m, a, b) { const q = m.get(a); if (!q?.delete(b)) return false; if (!q.size) m.delete(a); return true; }

  friends(key) { return this.list(this.f, key); }
  /** Both or neither. a and b are { key, name }. */
  befriend(a, b) { const full = o => (this.f.get(o.key)?.size ?? 0) >= KEEP.friends; if (full(a) || full(b)) return false; this.put(this.f, a.key, b, KEEP.friends); this.put(this.f, b.key, a, KEEP.friends); this.save(); return true; }
  unfriend(a, b) { this.cut(this.f, a.key, b.key); this.cut(this.f, b.key, a.key); this.save(); }
  blocks(key) { return this.list(this.b, key); }
  block(key, other) { const ok = this.put(this.b, key, other, KEEP.blocks); this.save(); return ok; }
  unblock(key, other) { this.cut(this.b, key, other); this.save(); }

  report(o) { this.prune(); this.r.push(o); this.save(); }
  reports() { this.prune(); return this.r; }
  /** Notes what came of a report. */
  settle(id, outcome) { const q = this.r.find(e => e.id === id); if (!q) return false; q.outcome = outcome; q.settled = Date.now(); this.save(); return true; }
  prune() { const t = Date.now() - KEEP.days * DAY; const now = Date.now(), held = q => q.hold > now, free = this.r.filter(q => q.at > t && !held(q)).slice(-KEEP.reports), keep = new Set(free); this.r = this.r.filter(q => held(q) || keep.has(q)); }
  /** One report, settled or not. */
  find(id) { return this.reports().find(q => q.id === id) ?? null; }
  /** Keeps a report until then, whatever its age. */
  hold(id, till) { const q = this.find(id); if (!q) return false; q.hold = till; this.save(); return true; }

  /** Closes an account: until then, or for good without a time. A closure that ends keeps the friends. */
  close(key, why, till) { this.c.set(key, { why, at: Date.now(), ...(till ? { till } : {}) }); if (till || why === 'check') { this.save(); return; } this.f.delete(key); for (const [k, q] of this.f) if (q.delete(key) && !q.size) this.f.delete(k); this.save(); }
  closed(key) { const q = this.c.get(key); if (q?.till <= Date.now()) { this.c.delete(key); this.save(); return null; } return q ?? null; }
  /** Shuts new accounts out at the addresses a closed player comes from, until then; 0 ends it. Only codes made from the addresses are kept (social.js), with the closure, and they go when it does. */
  shutFor(key, till) { const q = this.closed(key); if (!q) return false; if (till) q.shut = { till, codes: q.shut?.codes ?? [] }; else delete q.shut; this.save(); return true; }
  shutAt(key, code) { const L = this.closed(key)?.shut?.codes; if (!L || L.includes(code)) return; L.push(code); if (L.length > KEEP.codes) L.shift(); this.save(); }
  /** The newest closure that shuts this address: { at }. */
  shutOf(code) { this.tidyShut(); let at = 0; for (const q of this.c.values()) if (q.shut?.codes.includes(code)) at = Math.max(at, q.at); return at ? { at } : null; }
  /** Opens an address again, by the start of its code. */
  unshut(n) { let k = 0; for (const q of this.c.values()) if (q.shut?.codes.some(c => c.startsWith(n))) { delete q.shut; k++; } this.save(); return k; }
  tidyShut(now = Date.now()) { for (const [k, q] of this.c) { if (q.till <= now) { this.c.delete(k); this.save(); } else if (q.shut?.till <= now) { delete q.shut; this.save(); } } }
  reopen(key) { const ok = this.c.delete(key); this.save(); return ok; }

  /** A warning or a mute ('warn' or 'mute'), for the player's next visit. till: when it ends by itself. */
  mark(key, kind, why, till) { this.m.set(key, { ...this.m.get(key), [kind]: { why, at: Date.now(), ...(till ? { till } : {}) } }); this.save(); }
  unmark(key, kind) { const q = this.m.get(key); if (!q?.[kind]) return; delete q[kind]; if (!Object.keys(q).length) this.m.delete(key); this.save(); }
  marks(key) { const q = this.m.get(key); if (q?.mute?.till <= Date.now()) this.unmark(key, 'mute'); return { ...this.m.get(key) }; }

  /** The record of decisions: { who, op, why, report, till }. */
  note(o) { const t = Date.now(); this.l = this.l.filter(q => q.at > t - KEEP.logDays * DAY); this.l.push({ at: t, ...o }); this.save(); }
  log(key) { return this.l.filter(q => !key || q.who === key).slice(-100); }

  /** Writes soon, once, however many changes there were. The new file replaces the old one whole. */
  save() { if (!this.file || this.timer) return; this.timer = setTimeout(() => this.flush(), 500); this.timer.unref?.(); }
  flush() {
    clearTimeout(this.timer); this.timer = null; if (!this.file) return; const all = m => Object.fromEntries([...m].map(([k, q]) => [k, [...q.values()]])), t = this.file + '.tmp';
    try { fs.writeFileSync(t, JSON.stringify({ friends: all(this.f), blocks: all(this.b), closed: Object.fromEntries(this.c), marks: Object.fromEntries(this.m), log: this.l, reports: this.r }), { mode: 0o600 }); fs.renameSync(t, this.file); } catch (e) { console.error('could not save', this.file, e.message); }
  }
}
