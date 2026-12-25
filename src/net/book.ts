/** PA-Vacation: money, belongings and progress while playing online. The server keeps the real record (server/book.js) and this shows it: while a seat is held, G.s holds the server's values in place of the
 *  player's own, which wait here and come back when they play alone. So a save edited on this computer changes nothing online, and nothing done online is written into it.
 *  The game goes on as if everything it does works: money pops up at once, a rod is in hand at once. Each of those is also asked of the server (act), and the server's answer replaces the guess.
 *
 *  To pay a player from new code: G.econ.money(n, why, 'source') and G.econ.xp(n, 'source'), and add the source to EARN in server/book.js. Without one the server allows only a little ('other'). */
import { G } from '../core/ctx';
import { saving, type SaveState } from '../core/state';

const KEYS = ['money', 'xp', 'wallet', 'firsts', 'owned', 'worn', 'carPaint', 'kennel', 'pet', 'bag', 'found', 'trade', 'stats'] as const;
/** Progress that only the server counts. Must match OURS in server/book.js. */
export const OURS = /^(sk|td|bf|gt):|^(homes|shop|catch\$|fished|jigsaws)$/;
type Some = Partial<Pick<SaveState, typeof KEYS[number]>>;
type Obj = Record<string, unknown>;
export interface Answer { ok: boolean; err?: string; r?: { f?: string; lb?: number; n?: number; usd?: number; over?: boolean } }
interface Page { p?: Obj; all?: boolean; away?: { n: number; usd: number }; /** What a guest had on this browser is now the account's. */ came?: boolean; off?: boolean }
/** Where money came from: a name the server knows (EARN), or the whole request, or false when the server hears of it another way. */
export type Source = string | false | ({ t: string } & Obj);
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v ?? null)) as T, obj = (v: unknown): v is Obj => !!v && typeof v === 'object';
const blank = (): Some => ({ money: 0, xp: 0, wallet: [], firsts: [], owned: [], worn: [], carPaint: {}, kennel: [], pet: null, bag: [], found: [], stats: {}, trade: undefined });

/** Makes a the same as b without replacing the objects in it, which other code may be holding. */
export function into(a: Obj | unknown[], b: Obj | unknown[]) {
  const x = a as Obj, y = b as Obj; if (Array.isArray(a) && Array.isArray(b)) a.length = b.length; else for (const k of Object.keys(x)) if (!(k in y)) delete x[k];
  for (const k of Object.keys(y)) { const p = x[k], q = y[k]; if (obj(p) && obj(q) && Array.isArray(p) === Array.isArray(q)) into(p, q); else if (p !== q) x[k] = obj(q) ? copy(q) : q; }
}
/** What is in the save that the server has not heard of and that is worth nothing by itself: how far a story is, places seen, what is worn. Null when there is nothing. */
export function notes(s: Some, t: Some): Obj | null {
  const S: Record<string, number | null> = {}, a = s.stats ?? {}, b = t.stats ?? {}; let n = 0; for (const k of Object.keys(a)) if (!OURS.test(k) && a[k] !== b[k] && Number.isFinite(a[k]) && n < 60) { S[k] = a[k]; n++; } for (const k of Object.keys(b)) if (!OURS.test(k) && !(k in a) && n < 60) { S[k] = null; n++; }
  const had = new Set(t.found), f = (s.found ?? []).filter(k => !had.has(k) && !k.startsWith('s:')).slice(0, 60), same = (p: unknown, q: unknown) => JSON.stringify(p ?? []) === JSON.stringify(q ?? []), o: Obj = { ...n ? { s: S } : {}, ...f.length ? { f } : {}, ...same(s.worn, t.worn) ? {} : { worn: s.worn }, ...same(s.bag, t.bag) ? {} : { bag: s.bag }, ...(s.pet?.id ?? null) === (t.pet?.id ?? null) ? {} : { pet: s.pet?.id ?? null } };
  return Object.keys(o).length ? o : null;
}

class Book {
  /** The player's own values, from playing alone, while the server's are shown. */ private own: Some | null = null; /** The server's record, as last heard. */ private truth: Some | null = null;
  private open = 0; private last = 0; private t = 0; private went = 0; private hush = 0; private told = false; private deeds: Record<string, number> = {}; private ready: (() => void)[] = [];
  /** While one of these says so, a change is being made that the server has not been told of yet, and its record is not laid over it. */ readonly busy: (() => boolean)[] = [];
  /** Called when the player's things have been swapped for others: on going online and on leaving. */ readonly swapped: (() => void)[] = [];
  /** Seated with others, so the server decides. */
  get on() { return !!this.own; }

  // ---------------- going online and back
  /** A seat was taken, or got back after a dropout. */
  begin() { if (this.own) return; this.own = {}; for (const k of KEYS) (this.own as Obj)[k] = G.s[k]; Object.assign(G.s, blank()); this.deeds = {}; this.open = 0; this.lay(); this.refresh(); }
  /** The seat is gone for good: the player's own things come back. */
  end() { this.truth = null; if (!this.own) return; Object.assign(G.s, this.own); this.own = null; this.deeds = {}; this.told = false; this.refresh(); }
  /** What belongs in this computer's save: never the server's values. */
  view(s: SaveState): SaveState { return this.own && s === G.s ? { ...s, ...this.own } : s; }
  private refresh() { if (!G.playing) return; for (const f of this.swapped) f(); void G.pets?.out(G.s.pet?.id as 'dog' | undefined); G.gear?.apply(true); G.ui?.redial('trade'); }
  /** The server's record, or changes to it. The first one may come before the seat does. */
  hear(d: Page) {
    if (d.off) { if (!this.told) G.ui?.toast('Your online progress could not be loaded yet. Trying again.', 'warn'); this.told = true; for (const f of this.ready.splice(0)) f(); return; }
    const first = !this.truth, late = first && !!this.own; if (d.all) this.truth = { ...blank() }; if (!this.truth || !d.p) return; Object.assign(this.truth, d.p); for (const f of this.ready.splice(0)) f(); this.told = false;
    if (d.all) { this.lay(); if (late) this.refresh(); } if (d.came) G.ui?.toast('What you had as a guest on this browser now belongs to your account.', 'note', 'Welcome back'); if (d.away && G.playing) G.ui.toast(`Your table sold ${d.away.n} things. +$${d.away.usd}`, 'note', 'While you were away');
  }
  /** Waits for the record, a little while. */
  async loaded() { if (!this.truth) await new Promise<void>(ok => { this.ready.push(ok); setTimeout(ok, 3000); }); }
  /** Lays the server's record over what the game shows. all: also what is told to the server by notes, which may have moved on since. */
  private lay(skills = true, all = true) {
    const T = this.truth, s = G.s; if (!T || !this.own) return; for (const k of KEYS) {
      const v = T[k] as unknown; if (k === 'pet' || !all && (k === 'worn' || k === 'bag' || k === 'found')) continue; if (k === 'stats' && !(skills && all)) { const a = copy(T.stats!) as Record<string, number>, b = s.stats; for (const q of new Set([...Object.keys(a), ...Object.keys(b)])) if (!skills && /^(sk|td):/.test(q) || !all && !OURS.test(q)) if (q in b) a[q] = b[q]; else delete a[q]; into(b, a); continue; }
      if (obj(v) && obj(s[k])) into(s[k] as Obj, v); else (s as unknown as Obj)[k] = obj(v) ? copy(v) : v ?? undefined;
    } if (all) s.pet = T.pet ? s.kennel?.find(q => q.id === T.pet!.id) ?? null : null;
  }

  // ---------------- asking
  /** Asks the server for one thing. What was guessed is put right when the answer is no. */
  act(d: { t: string } & Obj): Promise<Answer> {
    if (!this.own) return Promise.resolve({ ok: false, err: 'off' }); if (d.t !== 'did') this.flush(); this.open++; this.last = performance.now();
    return new Promise(ok => { const end = (r: Answer) => { this.open = Math.max(0, this.open - 1); if (!r.ok && !['note', 'did', 'earn', 'reward', 'today', 'tick', 'gather', 'shelf'].includes(d.t)) G.ui?.toast(r.err === 'off' ? 'The server is not answering, so that did not count.' : 'The server did not allow that.', 'warn'); ok(r); }; const s = G.net.sock; if (!s?.connected) { queueMicrotask(() => end({ ok: false, err: 'off' })); return; } s.timeout(6000).emit('book', d, (e: unknown, r: Answer) => end(e ? { ok: false, err: 'off' } : r)); });
  }
  /** Money came or went (d) or XP was earned (x). Called by Econ. */
  paid(k: 'd' | 'x', n: number, w: string, src?: Source) { if (!this.own || this.hush || src === false || !n) return; if (typeof src === 'object') void this.act(src); else if (n < 0) void this.act({ t: 'pay', n: -n, w, s: src }); else void this.act({ t: 'earn', s: src ?? 'other', [k]: n, ...k === 'd' ? { w } : {} }); }
  /** A first or later time of something in the pay tables. */
  reward(k: string, id: string, w: string) { if (this.own && !this.hush) void this.act({ t: 'reward', k, id, w }); }
  /** Runs f, whose pay the server works out for itself. */
  quietly(f: () => void) { this.hush++; try { f(); } finally { this.hush--; } }
  /** Metres covered, photographs, time in company: counted up and sent every few seconds. The rest of what life.ts watches the server sees for itself. */
  did(k: string, n: number) { if (this.own && ['foot', 'ride', 'drive', 'photo', 'pals'].includes(k)) this.deeds[k] = (this.deeds[k] ?? 0) + n; }
  private flush() { const k = this.deeds; if (!Object.keys(k).length) return; this.deeds = {}; this.went = 5; void this.act({ t: 'did', k }).then(() => { if (this.still()) this.lay(); }); }
  private still() { return this.open === 0 && !this.busy.some(f => f()); }
  update(dt: number) {
    if (!this.own || G.net.lost) return; if ((this.went -= dt) < 0) { this.went = 5; this.flush(); } if ((this.t -= dt) > 0) return; this.t = 1; if (!this.truth || !this.still() || performance.now() - this.last < 250) return;
    const n = notes(G.s, this.truth); if (n) void this.act({ t: 'note', ...n }).then(r => { if (r.err !== 'off' && this.still()) this.lay(!Object.keys(this.deeds).length, !r.ok); }); else this.lay(!Object.keys(this.deeds).length);
  }
}
export const book = new Book();
saving.view = s => book.view(s);
