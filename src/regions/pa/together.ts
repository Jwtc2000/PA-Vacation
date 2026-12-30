/** Races, odd jobs and hikes with other players: who has opened what, and the one the player is in, as last heard from the server (server/crew.js), which keeps the clock, the stops and the score.
 *  races.ts, work.ts, planes/errands.ts and nature/outing.ts show them. Without other people here nothing changes: both run on their own as before. */
import type { Socket } from 'socket.io-client';
import type { Crew } from '../../../server/crew.js';
import { FIELD, HIKE, JOBS, type JobId } from '../../../server/gigs.js';
import { G } from '../../core/ctx';
import { AIR, shared } from './planes/jobs';

type Answer = { ok: boolean; err?: string; id?: number; list?: Crew[] };
const WHY: Record<string, string> = { far: 'Get closer to the start first.', kind: 'You need the right wheels for that one.', busy: 'Finish the one you are in first.', full: 'That one is full.', gone: 'Too late, that one has gone.', slow: 'Wait a few seconds and try again.' };
/** How many can be in one. */
const most = (c: Crew) => { const j = c.k === 'air' && AIR.find(q => q.id === c.on); return c.k === 'race' ? FIELD : c.k === 'hike' ? HIKE.most : j ? shared(j).length : JOBS[c.on as JobId]?.most ?? 0; };
/** What races.ts, work.ts and planes/errands.ts each tell of theirs. */
export interface Side { /** Its name, and where it starts. */ about(on: string): { n: string; x: number; z: number } | null; /** What to bring. */ bring(c: Crew): string; /** Busy with one alone. */ busy(): boolean }

class Together {
  list: Crew[] = []; sides: Partial<Record<Crew['k'], Side>> = {}; private sock?: Socket; private seat = ''; private told = new Set<number>(); private asking = false; /** Those the player has left, in case news of them is still on its way here. */ quits = new Set<number>();
  get on() { return G.net?.on && !G.net.lost && G.net.mode !== 'royale'; }
  /** Someone else is here to do things with. */
  get company() { return !!this.on && [...G.net.members.values()].some(m => m.on && m.pid !== G.net.pid && !G.others.blocked.has(m.pid)); }
  /** The one the player is in. */
  get mine() { return this.list.find(c => !this.quits.has(c.id) && c.who.some(m => m.pid === G.net.pid)); }
  me(c: Crew) { return c.who.find(m => m.pid === G.net.pid); }
  name(pid: string) { return pid === G.net.pid ? 'You' : G.net.members.get(pid)?.name ?? 'Someone'; }
  names(c: Crew) { return c.who.map(m => this.name(m.pid)).join(', '); }
  /** Seconds until it begins, below zero once it has. */
  left(c: Crew) { return (c.startAt - G.net.now()) / 1000; }
  about(c: Crew) { return this.sides[c.k]?.about(c.on) ?? null; }
  /** The player can still get into this one. */
  free(c: Crew) { return (!this.me(c) || this.quits.has(c.id)) && (c.phase === 'open' || c.phase === 'run' && c.k !== 'race' && c.on !== 'ride' && !(c.k === 'hike' && this.left(c) < -120)) && c.who.length < most(c); }
  private ask(d: Record<string, unknown>): Promise<Answer> { return new Promise(ok => { if (!this.on || !G.net.sock) return ok({ ok: false, err: 'off' }); G.net.sock.timeout(6000).emit('crew', d, (e: unknown, r: Answer) => ok(e ? { ok: false, err: 'off' } : r)); }); }
  private async tell(d: Record<string, unknown>) { if (this.asking) return false; this.asking = true; const r = await this.ask(d); this.asking = false; if (!r.ok) G.ui.toast(WHY[r.err ?? ''] ?? 'That did not work. Try again.', 'warn'); return r.ok; }
  /** Opens one that others can join for a minute. */
  open(k: Crew['k'], on: string) { return this.tell({ op: 'open', k, on }); }
  async join(c: Crew) {
    if (Object.values(this.sides).some(s => s.busy())) { G.ui.toast(WHY.busy, 'warn'); return; } if (!await this.tell({ op: 'join', id: c.id })) return; this.quits.delete(c.id); const a = this.about(c); if (!a || c.phase !== 'open') return;
    if (c.k === 'race' || c.k === 'hike') G.game.mark(a.x, a.z, a.n); G.ui.toast(`You are in. ${this.sides[c.k]!.bring(c)}`, 'note');
  }
  go() { return this.tell({ op: 'go' }); }
  quit() { if (this.on && this.mine) { this.quits.add(this.mine.id); void this.ask({ op: 'quit' }); } }
  hand(i: number) { return this.ask({ op: 'hand', i }).then(r => r.ok); }
  bump() { void this.ask({ op: 'bump' }); }
  /** In one that isn't over for the player yet. */
  get busy() { const c = this.mine; return c && c.phase !== 'over' && !this.me(c)!.time ? c : undefined; }
  /** The buttons at the start, for whoever opened it and whoever only joined. */
  async wait(c: Crew) { const lead = c.host === G.net.pid && (c.k !== 'race' || c.who.length > 1), i = await G.ui.choose(this.about(c)?.n ?? '', lead ? ['Start now', 'Keep waiting', 'Leave'] : ['Keep waiting', 'Leave']); if (lead && i === 0) void this.go(); else if (i === (lead ? 2 : 1)) this.quit(); }
  /** One line for the box on screen while others can still join. */
  waiting(c: Crew) { const s = Math.max(0, Math.ceil(this.left(c))); return { t: `0:${String(Math.min(59, s)).padStart(2, '0')}`, sub: c.who.length > 1 ? this.names(c) : 'Waiting for others to join' }; }
  private hear(L: Crew[]) {
    this.list = L; for (const c of L) { if (this.told.has(c.id)) continue; this.told.add(c.id); const a = this.about(c); if (!a || c.phase !== 'open' || this.me(c)) continue; G.snd.ui('found'); G.ui.soc.say(null, c.k === 'race' ? `${this.name(c.host)} is starting a race: ${a.n}.` : c.k === 'hike' ? `${this.name(c.host)} is getting people together for a hike: ${a.n}.` : `${this.name(c.host)} wants help with a job: ${a.n}.`, { t: 'Join', go: () => { const q = this.list.find(o => o.id === c.id); if (q) void this.join(q); else G.ui.toast(WHY.gone, 'note'); }, on: () => this.list.some(q => q.id === c.id && this.free(q)) }); }
  }
  /** Called by races.ts each frame, which comes first in the list of things to do. */
  update() {
    const s = G.net?.sock; if (s && s !== this.sock) { this.sock = s; s.on('crew', (L: Crew[]) => { if (this.on) this.hear(L); }); }
    const seat = this.on ? G.net.code + G.net.pid + (s?.id ?? '') : G.net?.on ? this.seat : ''; if (seat === this.seat) return; this.seat = seat; if (!seat) { this.list = []; this.told.clear(); this.quits.clear(); return; } void this.ask({ op: 'state' }).then(r => { if (r.ok && r.list) this.hear(r.list); });
  }
}
export const together = new Together();
