/** The connection to the game server: getting a seat, keeping it through dropouts, and sending where the player is. */
import type { TossMsg } from '../../server/toss.js';
import { io, type Socket } from 'socket.io-client';
import { G } from '../core/ctx';
import { REGION } from '../core/region';
import type { Look } from '../npc/chars';
import { pack, unpack, SIZE, type State } from './proto';
import { packPose, puppet } from './puppet';
import type { FootMsg, FootState } from '../../server/football.js';
import type { BarberMsg, Seat as Chair } from '../../server/barber.js';
import type { PizzaMsg, Run } from '../../server/pizza.js';
import type { KitchenRow, KitchenView } from '../../server/kitchen.js';
import type { RaceState } from '../../server/race.js';
import type { PalState } from '../../server/pals.js';
import type { MissionOp, MissionState } from '../../server/mission.js';
import type { RoyaleState, Sab } from '../../server/royale.js';
import type { FerryState } from '../../server/ferry.js';
import type { ModeId } from '../../server/modes.js';
import { frame } from './frame';
import { WORDS } from '../regions/words';
import { agreed, answer, place, secret, setAnswer } from '../social/me';
import { addressText, shutText, type Shut } from '../social/penalty';
import { friends } from '../social/friends';
import { token } from '../account/account';
import { book } from './book';
import { planes } from '../regions/pa/planes/flying';
import { jumping } from '../regions/pa/planes/jumping';
import { riders } from '../regions/pa/planes/riders';

export interface Info { pid: string; slot: number; name: string; look: Look; on: boolean }
interface Seat { ok: true; code: string; open: boolean; pid: string; token: string; name: string; max: number; tick: number; now: number; voice?: boolean; members: Info[]; snap: ArrayBuffer; race: RaceState; pizza?: Run[]; barber?: Chair[]; kits?: KitchenRow[]; foot?: FootState | null; pals?: PalState; mis?: MissionState; mode?: ModeId | 'royale'; roy?: RoyaleState | null; ferry?: FerryState | null }
type No = { ok: false; err: string; pos?: number } & Shut;
export interface Row { code: string; n: number; max: number; mode?: ModeId }
export interface Want { code?: string; make?: 'open' | 'private'; mode?: ModeId | 'royale' }
/** Where the server lives. Empty means the same place the page came from. */
const HOST = (import.meta.env.VITE_SERVER_URL as string | undefined) ?? '', KEY = 'uwsim.seat';
const WHY: Record<string, string> = { none: 'Code not found', full: `${WORDS.One} full`, max: `All ${WORDS.many} full`, slow: 'Too many tries', off: 'Server unreachable', server: 'Server error', busy: 'Too many connections from this network.', packed: 'The game is full right now. Try again soon.', region: 'That game is on another map. Open its invite link to join.', age: 'Online play is not available to you. You can still play alone.', place: 'Online play is not available to you. You can still play alone.', rules: 'The player rules have changed. Reload the page to read them.', signin: 'Sign in to play with others', seats: 'You are already playing in two other windows.' };
/** Times the server is asked for the seat back after a dropout. */ const TRIES = 6;
/** What the server last said about a closed account. */ let shut: Shut = {};
export const why = (e: string) => e === 'closed' ? shutText(shut) : e === 'address' ? addressText(shut) : WHY[e] ?? WHY.server;

export class Net {
  sock?: Socket; /** Seated on a shared campus. */ on = false; /** Seated, but the line is down. */ lost = false; pid = ''; code = ''; open = true; max = 24; name = ''; ping = 0; /** This server has voice chat. */ voice = false; members = new Map<string, Info>(); /** The barbershop chairs, as last heard. */ barber: Chair[] = []; /** What kind of server it is (server/modes.js), or 'royale' on a UW Royale campus. */ mode: ModeId | 'royale' = 'hang'; /** The UW Royale match there, as last heard. */ roy: RoyaleState | null = null; /** The shared ferry crossing, in Edmonds (src/regions/edmonds/crossing.ts). */ ferry: FerryState | null = null; /** Somebody's hand over the jigsaw there. */ onHand: (d: { from: string; h: [number, number, number] | null }) => void = () => { }; /** Place in line, 0 when not waiting. */ queue = 0; giveUp = () => { };
  /** Bob and Husk as last heard, for when they load after the seat was taken. */ pals: PalState | null = null; /** Side missions as last heard, for the same reason. */ mis: MissionState | null = null;
  /** Races, pizza runs, the football match and the kitchens as last heard. The seat is taken while the game is still loading, so whatever arrives before those exist is kept here and handed over by caughtUp(). */ private held: { race?: RaceState; runs?: Run[]; foot?: FootState | null; kits?: KitchenRow[] } = {};
  private skew = 0; private skewSet = false; private every = 1 / 12; private sendT = 0; private pingT = 0; private still = 0; private last = ''; private poseT = 0; private token = ''; private waiting?: (s: Seat) => void; private onQueue?: (pos: number) => void;
  /** The server's clock in ms. */
  now() { return Date.now() + this.skew; }
  /** A link such as /ABCD, or ?join=ABCD, asks for a certain campus. */
  static invite() { const m = location.pathname.match(/\/([A-Za-z]{6}|[A-Za-z]{4})$/) ?? location.search.match(/[?&]join=([A-Za-z]{6}|[A-Za-z]{4})\b/); return m ? m[1].toUpperCase() : ''; }
  /** Outside the campus the link keeps the map, so a friend lands on the same one. */
  link() { return `${HOST || location.origin}/${this.code}?region=${REGION.id}`; }
  private dial(): Promise<boolean> {
    if (this.sock?.connected) return Promise.resolve(true); if (!this.sock) { this.sock = io(HOST || undefined, { transports: ['websocket', 'polling'], reconnectionDelay: 600, reconnectionDelayMax: 4000, timeout: 8000, auth: ok => void token().then(t => ok(t ? { token: t } : {})) }); this.wire(this.sock); } else this.sock.connect();
    const s = this.sock; return new Promise(ok => { let n = 0; const end = (r: boolean) => { s.off('connect', yes); s.off('connect_error', no); clearTimeout(t); if (!r && !this.on) s.disconnect(); ok(r); }, yes = () => end(true), no = () => { if (++n > 1) end(false); }, t = setTimeout(() => end(false), 9000); s.on('connect', yes); s.on('connect_error', no); });
  }
  private ask<T>(ev: string, d?: unknown): Promise<T | No> { return new Promise(ok => { if (!this.sock?.connected) return ok({ ok: false, err: 'off' }); this.sock.timeout(6000).emit(ev, d, (e: unknown, r: T) => ok(e ? { ok: false, err: 'off' } : r)); }); }
  async servers(): Promise<{ list: Row[]; players: number } | null> { if (!await this.dial()) return null; const r = await this.ask<{ ok: true; list: Row[]; players: number }>('servers', { region: REGION.id }); return r.ok ? r : null; }
  /** Asks for a seat. Resolves to null once seated, or to the reason why not. While in line, wait(position) is called and the promise stays open until a seat comes up. */
  async join(name: string, look: Look, want: Want = {}, wait?: (pos: number) => void): Promise<string | null> {
    if (!await this.dial()) return 'off'; const r = await this.ask<Seat>('join', { name, look, ...want, ...this.papers(), region: REGION.id, token: this.saved(want) }); if (r.ok) { this.seat(r); await book.loaded(); return null; } if (r.err === 'closed' || r.err === 'address') shut = r; if (r.err !== 'queue') return r.err; if (this.on) this.drop();
    this.queue = r.pos ?? 1; this.onQueue = wait; wait?.(this.queue); return new Promise(ok => { this.waiting = s => { this.waiting = undefined; this.queue = 0; this.seat(s); ok(null); }; this.giveUp = () => { this.waiting = undefined; this.queue = 0; this.sock?.emit('leave'); ok('left'); }; });
  }
  /** What the server's door asks to see (server/social.js). */
  private papers() { return { adult: answer() === 'yes', place: place() === 'yes', rules: agreed(), bid: secret(), strict: G.set.mild }; }
  /** Friends, blocks and reports. */
  async social(d: Record<string, unknown>): Promise<{ ok: boolean; err?: string; friends?: unknown }> { return this.on ? this.ask<{ ok: boolean; err?: string }>('social', d) : { ok: false, err: 'off' }; }
  /** The friends list before a seat is taken. */
  async hello(): Promise<{ ok: boolean }> { return await this.dial() ? this.ask<{ ok: boolean }>('social', { op: 'hello', bid: secret(), region: REGION.id }) : { ok: false }; }
  /** Leaves for good and carries on alone. */
  leave() { this.sock?.emit('leave'); this.drop(); this.forget(); this.sock?.disconnect(); }
  /** Hangs up when no seat is held, so someone playing alone does not keep a line open. */
  rest() { if (!this.on && !this.queue) this.sock?.disconnect(); }
  private saved(w: Want) { if (w.make) return undefined; try { const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { t: string; c: string } | null; return s && (!w.code || w.code === s.c) ? s.t : undefined; } catch { return undefined; } }
  private forget() { this.token = ''; try { sessionStorage.removeItem(KEY); } catch { /* storage blocked */ } }
  private seat(s: Seat) {
    const moved = this.code !== s.code || this.pid !== s.pid; if (moved) { G.others?.clear(); G.voice?.reset(); } Object.assign(this, { on: true, lost: false, pid: s.pid, code: s.code, open: s.open, max: s.max, name: s.name, voice: !!s.voice, token: s.token, every: 1 / s.tick, last: '' }); this.sync(s.now, 0); try { sessionStorage.setItem(KEY, JSON.stringify({ t: s.token, c: s.code })); } catch { /* storage blocked: a reload gets a new seat */ }
    book.begin(); this.members = new Map(s.members.map(m => [m.pid, m])); G.others?.sync(); G.voice?.tell(); this.snap(s.snap); this.held = { race: s.race, runs: s.pizza, foot: s.foot, kits: s.kits }; this.caughtUp(); this.barber = s.barber ?? []; G.barber?.sync({ ch: this.barber }); this.pals = s.pals ?? null; G.pals?.sync(this.pals); this.mis = s.mis ?? null; G.mission?.sync(this.mis); this.mode = s.mode ?? 'hang'; this.roy = s.roy ?? null; this.ferry = s.ferry ?? null; if (G.royale) { if (this.mode === 'royale' && !G.royale.on && G.playing) G.royale.begin('online'); else G.royale.sync(this.roy); } G.ui?.netChanged(); if (G.playing) G.game.weather(); friends.seated();
  }
  /** Gives the game the state it may have missed while loading. */
  caughtUp() { const h = this.held; if (!this.on) return; if (h.race) G.race?.sync(h.race); G.pizza?.sync({ runs: h.runs ?? [] }); G.foot?.sync({ g: h.foot ?? null }); G.kitchen?.reset(h.kits ?? []); }
  private drop() { book.end(); G.duel?.lost(); this.on = this.lost = false; this.code = this.pid = ''; this.members.clear(); G.others?.clear(); G.voice?.reset(); G.race?.sync(null); G.pizza?.sync(null); G.barber?.sync(null); G.foot?.sync(null); G.kitchen?.reset([]); G.pals?.sync(null); this.mis = null; G.mission?.sync(null); this.mode = 'hang'; this.roy = this.ferry = null; G.royale?.sync(null); G.ui?.netChanged(); }
  private sync(now: number, rtt: number) { const k = now + rtt / 2 - Date.now(); this.skew = this.skewSet ? this.skew + (k - this.skew) * .3 : k; this.skewSet = true; }
  private wire(s: Socket) {
    s.on('disconnect', () => { if (this.waiting) this.giveUp(); if (!this.on) return; this.lost = true; G.duel?.lost(); G.ui?.toast('Connection lost. Getting your seat back…', 'warn'); G.ui?.netChanged(); });
    s.on('connect', () => void this.back());
    s.on('seat', (d: Seat) => this.waiting?.(d)); s.on('fix', (p: { x: number; y: number; z: number; why?: string }) => { if (p.why === 'trips') G.ui?.toast('Too many trips in a row. Try again in a few seconds.', 'note'); const [fx, fz] = frame.here(); if (planes.moved(p.x + fx, p.y, p.z + fz) || riders.inside || jumping.moved(p.x + fx, p.y, p.z + fz)) return; if (G.veh?.cur) G.veh.leave(true); G.player?.teleport(p.x + fx, p.y, p.z + fz); }); s.on('queue', (d: { pos: number }) => { this.queue = d.pos; this.onQueue?.(d.pos); });
    s.on('bye', (d: { why: string } & Shut) => { if (d.why === 'restart') { G.ui?.toast('Server restarting', 'warn'); return; } /* put out as under 18: this browser now answers the age question that way, and like that answer it is not told why */ if (d.why === 'age') setAnswer(false); if (d.why === 'closed') shut = d; this.forget(); this.drop(); G.ui?.toast(d.why === 'idle' ? 'Removed for inactivity' : d.why === 'closed' ? why('closed') : d.why === 'age' ? WHY.age : d.why === 'gone' ? 'This account was deleted' : d.why === 'cheat' ? 'Removed: movement the game does not allow' : 'Joined from another window', 'warn'); s.disconnect(); });
    s.on('in', (m: Info) => { const was = this.members.get(m.pid); this.members.set(m.pid, m); G.others?.sync(); if (!was) G.ui?.say(null, `${m.name} is here.`); G.ui?.netChanged(); });
    s.on('off', (d: { pid: string }) => { const m = this.members.get(d.pid); if (m) { m.on = false; G.others?.sync(); G.voice?.gone(d.pid); G.ui?.netChanged(); } });
    s.on('out', (d: { pid: string }) => { const m = this.members.get(d.pid); this.members.delete(d.pid); G.others?.sync(); G.voice?.gone(d.pid); if (m) G.ui?.say(null, `${m.name} left.`); G.ui?.netChanged(); });
    s.on('look', (d: { pid: string; look: Look; name?: string }) => { const m = this.members.get(d.pid); if (m) { m.look = d.look; m.name = d.name ?? m.name; G.others?.relook(m); } });
    s.on('chat', (d: { pid: string; t: string }) => { const m = this.members.get(d.pid); if (!m || G.others?.blocked.has(d.pid)) return; G.ui?.say(m, d.t); G.others?.bubble(d.pid, d.t); });
    s.on('social', (d: Parameters<typeof friends.recv>[0]) => friends.recv(d)); s.on('toss', (d: TossMsg) => G.carry?.recv(d)); s.on('foot', (d: FootMsg) => { this.held.foot = d.g; G.foot?.sync(d); }); s.on('fs', (d: ArrayBuffer) => G.foot?.snap(d)); s.on('kit', (d: KitchenView) => G.kitchen?.sync(d)); s.on('kits', (d: KitchenRow[]) => { this.held.kits = d; if (G.kitchen) G.kitchen.rows = d; }); s.on('kitp', (d: { p: string; m: number[] }) => G.kitchen?.moved(d)); s.on('barber', (d: BarberMsg) => { this.barber = d.ch; G.barber?.sync(d); }); s.on('snip', (d: { i: number; d: ArrayBuffer }) => G.barber?.snips(d)); s.on('pizza', (d: PizzaMsg) => { this.held.runs = d.runs; G.pizza?.sync(d); }); s.on('race', (d: RaceState) => { this.held.race = d; G.race?.sync(d); }); s.on('pals', (d: PalState) => { this.pals = d; G.pals?.sync(d); }); s.on('mis', (d: MissionState) => { this.mis = d; G.mission?.sync(d); }); s.on('misb', (d: { from: string; b: [number, number, number] | null }) => G.mission?.beamOf(d.from, d.b)); s.on('palp', (d: number[]) => G.pals?.recv(d)); s.on('pala', (d: { from: string; a: string }) => G.pals?.acted(d.a, d.from)); s.on('duel', (d: { op: string; id: string }) => G.duel?.recv(d));
    s.on('book', (d: Parameters<typeof book.hear>[0]) => book.hear(d)); s.on('ferry', (d: FerryState) => { this.ferry = d; }); s.on('ferryh', (d: Parameters<Net['onHand']>[0]) => this.onHand(d));
    s.on('roy', (d: RoyaleState) => { this.roy = d; G.royale?.sync(d); }); s.on('sab', (d: { from: string; k: Sab; to: string | null; x: number; z: number }) => G.royale?.onSab(d));
    s.on('pz', (d: { from: string; b: ArrayBuffer }) => G.others?.map.get(d.from)?.puppet.feed(d.b)); s.on('s', (b: ArrayBuffer) => this.snap(b)); s.on('vn', (d: { can: string[] }) => G.voice?.near(d.can)); s.on('vc', (b: ArrayBuffer) => G.voice?.recv(b));
  }
  /** The line is up again: asks for the seat that was held, or another when that one has gone. A server that is only busy is asked again, up to TRIES times; any other no ends the visit, and the player carries on alone. */
  private async back() {
    for (let n = 1; this.lost && this.sock?.connected; n++) {
      const s = this.sock, id = s.id, go = (code?: string) => this.ask<Seat>('join', { name: G.s.name, look: G.s.look, ...this.papers(), region: REGION.id, token: this.token || undefined, code }); let r = await go(this.code); if (!r.ok && ['none', 'full', 'packed'].includes(r.err)) r = await go();
      if (!this.lost || s.id !== id) return; // left meanwhile, or the line went down again and the next one asks for itself
      if (r.ok) { this.seat(r); G.ui?.toast('You are back.'); return; } if (r.err === 'queue') { this.waiting = q => { this.waiting = undefined; this.queue = 0; this.seat(q); }; G.ui?.toast('The game is full. You are in line for a seat.', 'warn'); return; }
      if (n < TRIES && ['off', 'slow', 'busy', 'server'].includes(r.err)) { await new Promise(ok => setTimeout(ok, this.pause * n)); if (this.sock?.id !== id) return; continue; }
      if (r.err === 'closed' || r.err === 'address') shut = r; this.drop(); this.forget(); G.ui?.toast(`${why(r.err)}. You are playing alone now.`.replace('..', '.'), 'warn'); s.disconnect(); return;
    }
  }
  /** Milliseconds to wait after the first no, and longer after each. */ private pause = 2000;
  private snap(b: ArrayBuffer) {
    if (!this.on || !b || !G.others) return; const v = new DataView(b), t = v.getFloat64(0, true), by = new Map([...this.members.values()].map(m => [m.slot, m.pid]));
    for (let o = 8; o + SIZE < v.byteLength; o += SIZE + 1) { const p = by.get(v.getUint8(o)); if (p && p !== this.pid) G.others.feed(p, unpack(v, o + 1, t)); }
  }
  /** A UW Royale move the server checks: a solved stone, a box, a prank, the vault. */
  async royal(d: Record<string, unknown>): Promise<{ ok: boolean; k?: string }> { const r = await this.ask<{ ok: boolean; k?: string }>('roy', d); return r.ok ? r : { ok: false }; }
  /** A challenge to another player, or the answer to one. */
  async duel(d: Record<string, unknown>): Promise<{ ok: boolean; id?: string; err?: string }> { return this.ask<{ ok: boolean; id?: string; err?: string }>('duel', d); }
  /** Bob and Husk: take them along, let them go, or ask for something small. */
  async mission(d: MissionOp): Promise<boolean> { const r = await this.ask<{ ok: boolean }>('mis', d); return !!r.ok; }
  async pal(d: Record<string, unknown>): Promise<boolean> { const r = await this.ask<{ ok: boolean }>('pal', d); return !!r.ok; }
  /** Turns voice on or off at the server. Null when that worked, otherwise why not. */
  async speak(d: { on: boolean; mute: string[] }): Promise<string | null> { const r = await this.ask<{ ok: true }>('voice', d); return r.ok ? null : r.err; }
  /** Something asked of the shared ferry. */
  async sail(d: { op: 'call' | 'on' | 'off' | 'land' | 'put'; id?: number; i?: number }): Promise<{ ok: boolean; code?: string; err?: string }> { return this.on ? this.ask<{ ok: boolean; code?: string }>('ferry', d) : { ok: false, err: 'off' }; }
  chat(t: string) { t = t.trim(); if (t && this.on) this.sock?.emit('chat', { t }); }
  look(l: Look) { if (this.on) this.sock?.emit('look', { look: l }); }
  /** Tells the server about a teleport before it happens, so the jump is not taken for cheating. */
  tp(x: number, y: number, z: number) { if (!this.on || this.lost) return; const [fx, fz] = frame.at(x, y, z); this.sock?.emit('tp', { x: x - fx, y, z: z - fz }); }
  emit(ev: string, d: unknown) { if (this.on && !this.lost) this.sock?.emit(ev, d); }
  /** Sends the player's state a dozen times a second, or once a second while nothing changes. */
  update(dt: number, read: () => State) {
    book.update(dt);
    if (!this.on || this.lost) return; this.pingT -= dt; if (this.pingT < 0) { this.pingT = 5; const t = performance.now(); void this.ask<{ ok: true; now: number }>('ping2').then(r => { if (r.ok) { this.ping = performance.now() - t; this.sync(r.now, this.ping); } }); }
    if ((this.poseT -= dt) <= 0 && this.members.size > 1 && puppet()) { this.poseT = 1 / 15; this.sock!.volatile.emit('pz', packPose(G.player.person, this.now())); }
    this.sendT -= dt; this.still += dt; if (this.sendT > 0) return; this.sendT = Math.max(0, this.sendT + this.every); const b = pack(read()), k = new Uint8Array(b, 0, 26).join(); if (k === this.last && this.still < 1) return; this.last = k; this.still = 0; this.sock!.volatile.emit('m', b);
  }
  /** One last update when the tab goes to the background, so others see "away" instead of a frozen walk. */
  flush(s: State) { if (this.on && !this.lost) this.sock!.emit('m', pack(s)); }
}
