// What is remembered about people between visits: friends, blocks, reports and closed accounts. Kept in memory, and in a JSON file when one is named (SOCIAL_FILE).
// Everything is filed under a key: 'u:' and an account id, or 'b:' and a hash for a browser without one (keyOf in social.js). Every method may return a promise in another
// store: social.js awaits them all, so a database can take this class's place (accounts.js store()). Where a method says no it returns false; anything else is a yes.
import fs from 'node:fs';

const DAY = 86400000;
/** Reports are forgotten after this many days, and only the newest are kept. A closed account stays closed. */
export const KEEP = { days: 90, reports: 500, friends: 100, blocks: 500 };
export class Store {
  /** file: where to keep it all; left out, it is gone when the server stops. */
  constructor(file = '') {
    this.file = file; this.f = new Map(); this.b = new Map(); this.c = new Map(); this.r = []; this.timer = null; if (!file || !fs.existsSync(file)) return;
    // A damaged file must stop the server: starting empty would quietly let every closed account back in.
    const o = JSON.parse(fs.readFileSync(file, 'utf8')); for (const [k, m] of [['friends', this.f], ['blocks', this.b]]) for (const [a, L] of Object.entries(o[k] ?? {})) m.set(a, new Map(L.map(q => [q.key, q]))); for (const [a, q] of Object.entries(o.closed ?? {})) this.c.set(a, q); this.r = o.reports ?? [];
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
  prune() { const t = Date.now() - KEEP.days * DAY; this.r = this.r.filter(q => q.at > t).slice(-KEEP.reports); }

  close(key, why) { this.c.set(key, { why, at: Date.now() }); this.f.delete(key); for (const [k, q] of this.f) if (q.delete(key) && !q.size) this.f.delete(k); this.save(); }
  closed(key) { return this.c.get(key) ?? null; }
  reopen(key) { const ok = this.c.delete(key); this.save(); return ok; }

  /** Writes soon, once, however many changes there were. The new file replaces the old one whole. */
  save() { if (!this.file || this.timer) return; this.timer = setTimeout(() => this.flush(), 500); this.timer.unref?.(); }
  flush() {
    clearTimeout(this.timer); this.timer = null; if (!this.file) return; const all = m => Object.fromEntries([...m].map(([k, q]) => [k, [...q.values()]])), t = this.file + '.tmp';
    try { fs.writeFileSync(t, JSON.stringify({ friends: all(this.f), blocks: all(this.b), closed: Object.fromEntries(this.c), reports: this.r }), { mode: 0o600 }); fs.renameSync(t, this.file); } catch (e) { console.error('could not save', this.file, e.message); }
  }
}
