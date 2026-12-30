/** The shared half of the economy: which tables are taken at the pier and whose home is open, as last heard from the server (server/market.js). Alone, there is only the player's own. What is on the player's table and in their home the server knows from its own record (src/net/book.ts). */
import type { Socket } from 'socket.io-client';
import { G } from '../../../core/ctx';
import type { GoodId, HomeView, MarketState } from '../../../../server/market.js';
import { book } from '../../../net/book';
import { T } from './save';

export interface Sold { k: GoodId; p: number; by: string }
type Answer = { ok: boolean; err?: string; k?: GoodId; p?: number; home?: HomeView | null } & Partial<MarketState>;
class Online {
  st: MarketState = { tables: [], taken: [], homes: [], in: [] }; private sock?: Socket; private seat = ''; private t = 0; private dirty = false; private late = 0; onSold?: (s: Sold) => void; onState?: () => void;
  constructor() { book.busy.push(() => this.dirty); }
  get on() { return G.net.on && !G.net.lost && G.net.mode !== 'royale'; }
  /** Which table the player has. 0: none was free. */
  get slot() { return this.st.tables.find(t => t.pid === G.net.pid)?.slot ?? 0; }
  ask(d: Record<string, unknown>): Promise<Answer> { return new Promise(ok => { if (!this.on || !G.net.sock) return ok({ ok: false, err: 'off' }); G.net.sock.timeout(6000).emit('market', d, (e: unknown, r: Answer) => ok(e ? { ok: false, err: 'off' } : r)); }); }
  /** The shelf as the server takes it. */
  table() { const S = T().shop; return { name: S.name, items: S.items.map(q => ({ k: q.k, n: q.n, p: q.p })) }; }
  /** What is on the shelf changed: the server hears of it within a second. */
  touch() { this.dirty = book.on; this.t = .6; }
  private hear(s: Socket) { this.sock = s; s.on('market', (d: MarketState) => { this.st = d; this.onState?.(); }); s.on('sold', (d: Sold) => this.onSold?.(d)); }
  update(dt: number) {
    const s = G.net.sock; if (s && s !== this.sock) this.hear(s); const seat = this.on ? G.net.code + G.net.pid + (s?.id ?? '') : '';
    if (seat !== this.seat) { this.seat = seat; this.dirty = false; this.late = G.t + 5; this.st = { tables: [], taken: [], homes: [], in: [] }; this.onState?.(); if (seat) void this.ask({ op: 'state' }).then(r => { if (r.ok && r.tables) { this.st = { tables: r.tables, taken: r.taken ?? [], homes: r.homes ?? [], in: r.in ?? [] }; this.onState?.(); } }); }
    if (!seat || !T().shop.open || this.slot) this.late = Math.max(this.late, G.t + 12); else if (G.t > this.late) { this.late = G.t + 600; G.ui.toast('The market is full, so your shop is out of sight while you are elsewhere. It sells just as well, and gets a place back when you come by.', 'note'); }
    if ((this.t -= dt) > 0 || !this.dirty) return; this.dirty = false; if (seat) void book.act({ t: 'shelf', ...this.table() });
  }
  /** The player's home changed: furniture, walls, or whether others may come in. */
  home() { const h = T().home; if (h) void book.act({ t: 'home', home: { unit: h.unit, wall: h.wall, floor: h.floor, open: h.open, items: h.items } }); }
  enter(of: string | null) { return this.ask({ op: 'in', of }); }
  /** Which home someone is in: the pid of its owner, or ''. */
  room(pid: string) { return this.st.in.find(q => q[0] === pid)?.[1] ?? ''; }
}
export const online = new Online();
