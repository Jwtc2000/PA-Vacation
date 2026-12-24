// PA-Vacation: the ferry crossing that players share. One per server on the Edmonds map: when the boat leaves, who is aboard, the jigsaw on the lounge table, and
// the Port Angeles server that everyone aboard goes on to together.
// Whoever is aboard reports positions as if the boat still lay at the dock ("the boat's frame", src/net/frame.ts), so nothing here has to know where the boat is.
import crypto from 'node:crypto';
import { Jigsaw } from './jigsaw.js';

/** ms: from the call to leaving (long enough to walk aboard; short when nobody else is there), between two boats, and the whole crossing. BERTH: the boat's middle at the dock (src/regions/edmonds/dock.ts), NEAR: how far from it counts as aboard. */
export const FERRY = { WAIT: 20000, ALONE: 1200, GAP: 75000, TRIP: 240000, LATE: 30000, BERTH: [-193.46, -24.88], NEAR: 75 };

export class Ferry {
  /** at: when the called boat leaves, or 0. by: who called it. out: boats on the way, [number, time it left]. on: player id to boat number. ends: boat number to the server it lands on. */
  constructor(n = crypto.randomInt(1000)) { this.at = 0; this.by = ''; this.n = 0; this.out = []; this.on = new Map(); this.ends = new Map(); this.jig = new Jigsaw(n); }
  /** Standing on the boat, or within its length on the dock. */
  near(m) { const s = m.state; return !!s && Math.hypot(s.readFloatLE(0) - FERRY.BERTH[0], s.readFloatLE(8) - FERRY.BERTH[1]) < FERRY.NEAR; }
  call(m, now, alone) { if (this.at || m.sail || !this.near(m)) return false; this.at = Math.max(now + (alone ? FERRY.ALONE : FERRY.WAIT), (this.out.at(-1)?.[1] ?? -Infinity) + FERRY.GAP); this.by = m.name; return true; }
  board(m, id, now) { const b = this.out.find(o => o[0] === id); if (!b || m.sail === id || !this.near(m) || m.sail && m.sail !== id) return false; m.sail = id; this.on.set(m.pid, id); return true; }
  /** Went ashore, over the side, or left the game. */
  off(m) { m.sail = 0; return this.on.delete(m.pid); }
  tick(now, members) {
    let ch = this.jig.tick(now); if (this.at && now >= this.at) { this.out.push([++this.n, this.at]); this.at = 0; this.by = ''; ch = true; }
    while (this.out.length && now - this.out[0][1] > FERRY.TRIP + FERRY.LATE) { const [id] = this.out.shift(); this.ends.delete(id); for (const [p, i] of this.on) if (i === id) { this.on.delete(p); const m = members.get(p); if (m) m.sail = 0; } ch = true; }
    return ch;
  }
  state() { return { at: this.at, by: this.by, out: this.out, on: Object.fromEntries(this.on), jig: this.jig.state() }; }
}

/** The Port Angeles server a passenger goes on to: the same one for everyone on that boat. A closed (private) server's players stay out of the open ones: they get a closed server of their own, the same every time. */
export function landing(lobby, c, m, now) {
  const F = c.ferry, id = m.sail, cfg = lobby.cfg; if (!F || !id) return null; const keep = q => { q.emptyAt = Math.max(q.emptyAt, now + 60000); return q; }; // held open while the page changes
  if (!c.open) { let t = lobby.all.get(c.twin); t ??= lobby.create(false, 'hang', 'pa', c.owner); if (!t) return null; c.twin = t.code; return keep(t); }
  const was = lobby.all.get(F.ends.get(id)); if (was && was.size < was.cap) return keep(was);
  let crew = 0; for (const i of F.on.values()) if (i === id) crew++;
  const t = lobby.best(Math.min(cfg.softCap, cfg.hardCap - crew + 1), 'pa') ?? lobby.create(true, 'hang', 'pa') ?? lobby.best(cfg.hardCap, 'pa'); if (!t) return null; F.ends.set(id, t.code); return keep(t);
}

/** What a browser may ask of the ferry (server/sockets.js). */
export function handle(lobby, c, m, d, now) {
  const F = c.ferry; if (!F || !m.state) return { ok: false }; let ch = false;
  if (d.op === 'call') { let n = 0; for (const q of c.members.values()) if (q.socket) n++; ch = F.call(m, now, n < 2); }
  else if (d.op === 'on') ch = F.board(m, d.id, now); else if (d.op === 'off') ch = F.off(m);
  else if (d.op === 'put') ch = (m.sail || F.near(m)) && F.jig.put(m.pid, m.name, d.i, now);
  else if (d.op === 'land') { const t = landing(lobby, c, m, now); return t ? { ok: true, code: t.code } : { ok: false, err: 'max' }; }
  if (ch) { m.activeAt = now; c.sendFerry(); } return { ok: !!ch };
}
/** A piece in someone's hand, as a place on the table from 0 to 1. Goes to the others who are near it. */
export function holding(c, m, d) {
  const F = c.ferry; if (!F || !m.state || !(m.sail || F.near(m))) return; const h = Array.isArray(d) && d.length === 3 && Number.isInteger(d[0]) && d[0] >= 0 && d[0] < 100 && [d[1], d[2]].every(v => Number.isFinite(v) && v >= 0 && v <= 1) ? d : null;
  for (const o of c.members.values()) if (o !== m && o.socket && (o.sail || F.near(o))) o.socket.volatile.emit('ferryh', { from: m.pid, h });
}
