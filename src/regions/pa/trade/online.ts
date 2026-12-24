/** The shared half of the economy: which tables are taken at the pier and whose home is open, as last heard from the server (server/market.js). Alone, there is only the player's own. */
import type { Socket } from 'socket.io-client';
import { G } from '../../../core/ctx';
import type { GoodId, HomeView, MarketState } from '../../../../server/market.js';
import { T } from './save';

export interface Sold { k: GoodId; p: number; seq: number; by: string }
type Answer = { ok: boolean; err?: string; slot?: number; seq?: number; k?: GoodId; p?: number; home?: HomeView | null } & Partial<MarketState>;
class Online {
  st: MarketState = { tables: [], homes: [], in: [] }; /** The player's own table there: which (0: none free), and how many sales have been heard of. */ slot = 0; seq = 0; private set = false;
  private sock?: Socket; private seat = ''; private t = 0; private dirty = false; private busy = false; private late = 0; onSold?: (s: Sold) => void; onState?: () => void;
  get on() { return G.net.on && !G.net.lost && G.net.mode === 'hang'; }
  ask(d: Record<string, unknown>): Promise<Answer> { return new Promise(ok => { if (!this.on || !G.net.sock) return ok({ ok: false, err: 'off' }); G.net.sock.timeout(6000).emit('market', d, (e: unknown, r: Answer) => ok(e ? { ok: false, err: 'off' } : r)); }); }
  /** What is on the shelf changed: the server hears of it within a second or two. */
  touch() { this.dirty = true; }
  private hear(s: Socket) { this.sock = s; s.on('market', (d: MarketState) => { this.st = d; this.onState?.(); }); s.on('sold', (d: Sold) => { this.seq = d.seq; this.onSold?.(d); this.dirty = true; }); }
  update(dt: number) {
    const s = G.net.sock; if (s && s !== this.sock) this.hear(s); const seat = this.on ? G.net.code + G.net.pid + (s?.id ?? '') : '';
    if (seat !== this.seat) { this.seat = seat; this.set = false; this.slot = this.seq = 0; this.st = { tables: [], homes: [], in: [] }; this.onState?.(); if (seat) { this.dirty = true; void this.ask({ op: 'state' }).then(r => { if (r.ok && r.tables) { this.st = { tables: r.tables, homes: r.homes ?? [], in: r.in ?? [] }; this.onState?.(); } }); this.home(); } }
    if (!seat || (this.t -= dt) > 0 || !this.dirty || this.busy) return; this.t = 1.2; this.dirty = false; void this.post();
  }
  private async post() {
    const S = T().shop, seat = this.seat; this.busy = true; try {
      if (!S.open) { if (this.set) { this.set = false; this.slot = 0; await this.ask({ op: 'close' }); } return; }
      const r = await this.ask({ op: 'table', name: S.name, seq: this.seq, items: S.items.map(q => ({ k: q.k, n: q.n, p: q.p })) }); if (seat !== this.seat) return;
      if (r.ok) { this.slot = r.slot ?? 0; this.set = true; if (r.seq === 0) this.seq = 0; } else if (r.err === 'full') { if (G.t > this.late) { this.late = G.t + 600; G.ui.toast('Every table at the pier is taken. Your things still sell to the town from the supply stand.', 'note'); } this.t = 20; this.dirty = true; } else if (r.err !== 'bad') { this.t = 2.5; this.dirty = true; } // a sale is on its way here: try again once it has arrived
    } finally { this.busy = false; }
  }
  /** Tells the server about the player's home, so that others can visit when it is open. */
  home() { const h = T().home; if (h && this.on) void this.ask({ op: 'home', home: { unit: h.unit, wall: h.wall, floor: h.floor, open: h.open, items: h.items } }); }
  enter(of: string | null) { return this.ask({ op: 'in', of }); }
  /** Which home someone is in: the pid of its owner, or ''. */
  room(pid: string) { return this.st.in.find(q => q[0] === pid)?.[1] ?? ''; }
}
export const online = new Online();
