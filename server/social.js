// Friends, blocks and reports, and keeping people out who should not be here. One event, 'social', with an op. What must last is in store.js; who a player is on file (their key)
// is never told to other browsers: friends are known by a reference that means nothing to anyone else.
import crypto from 'node:crypto';
import { again, contacts, mild, young } from './filter.js';
import { Bucket, cut, isObj } from './validate.js';
import { BAN, HOLD, HOUR, LONGEST, MUTE, RULES, SHUT, SHUT_MOST, WHY } from './rules.js';

/** Lines of chat remembered for each player while they are here, and sent along with a report. */ const LINES = 10;
const ASK_MS = 10 * 60000, hash = (...a) => crypto.createHash('sha256').update(a.join('\n')).digest('base64url');
/** The key for a browser without an account, from the random secret it keeps. Null when it sent none. */
export const browserKey = v => typeof v === 'string' && /^[A-Za-z0-9_-]{20,64}$/.test(v) ? 'b:' + hash('browser', v).slice(0, 32) : null;
const line = (v, n) => typeof v === 'string' ? cut(v.normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').trim(), n) : '';

export class Social {
  constructor(lobby, store, cfg) { this.lobby = lobby; this.store = store; this.cfg = cfg; this.asks = new Map(); this.sent = new Map(); /** Reports left to each player and each address. */ this.left = new Map(); this.shut = new Map(); /** Reports the owner has not been told of yet. */ this.news = []; this.toldAt = 0; /** The address codes of players just put out, for an hour, in case the owner shuts their address next. */ this.put = new Map(); this.secret = cfg.addressKey || crypto.randomBytes(32); }
  /** What an address is written down as, or an account somebody signs in with (accounts.js). Without the key nobody can tell which it was, or try them all to find out. */
  code(v, kind = 'address') { return crypto.createHmac('sha256', this.secret).update(kind + '\n' + v).digest('hex').slice(0, 32); }
  /** Who a member is on file. An account id comes from the accounts (member.uid) when there are any. */
  static key(m) { return m.uid ? 'u:' + m.uid : m.key ?? null; }

  /** The same for a connection without a seat. */
  static of(s) { return s.data.account ? 'u:' + s.data.account.id : s.data.key ?? null; }

  /** The key a browser goes by on this line. One that sends no secret, which ours never does, gets one made up here, so that it can still be blocked, reported and closed. */
  static name(s, bid) { return s.data.key ??= browserKey(bid) ?? browserKey(crypto.randomBytes(24).toString('base64url')); }

  // ---------------- the door
  /** Why this browser may not play online, or ''. d is what it sent to join. When the account is closed, s.data.out says what for and until when. */
  async refuse(s, d) {
    if (this.cfg.ageGate !== false && d?.adult !== true && !s.data.account?.adult) return 'age';
    // The browser asks which state somebody is in and only says whether online play is offered there (src/social/gate.ts); the rules have a date, and it has to be the one agreed to.
    if (this.cfg.ageGate !== false && d?.place !== true) return 'place'; if (this.cfg.ageGate !== false && d?.rules !== RULES) return 'rules'; Social.name(s, d?.bid); s.data.out = {}; s.data.marks = {};
    // When the store cannot be reached the door stays open, as it does for accounts: one outage should not shut everybody out.
    try { for (const k of [s.data.key, Social.of(s)]) { const q = k && await this.store.closed(k); if (q) { /* a banned player's address is learned only from the banned player */ if (q.shut) await this.store.shutAt(k, this.code(s.data.ip)); s.data.out = out(q); return 'closed'; } }
      // Other people can share the address: a school, a home, a phone company. Whoever had an account before the ban is let in, and only a new one has to wait.
      const code = this.code(s.data.ip), q = await this.store.shutOf(code); if (q && !(s.data.account?.since < q.at)) { s.data.out = { ref: code.slice(0, 8) }; return 'address'; } s.data.marks = await this.store.marks(Social.of(s)); } catch (e) { console.error('closed', e.message); }
    /* the address comes last: whoever else is behind it is not told what for */ const t = this.shut.get(s.data.ip)?.till; if (t > Date.now()) return 'closed'; if (t) this.shut.delete(s.data.ip); return '';
  }
  /** Somebody took a seat: fetches whom they have blocked, so nothing passes between them from the first moment on. */
  async arrive(m, c) {
    const k = Social.key(m), w = m.socket?.data.marks; m.no ??= new Set(); m.said ??= []; if (w?.warn) m.socket.emit('social', { op: 'warn', why: w.warn.why }); if (this.muted(m)) this.hush(m); if (!k) return; for (const b of await this.store.blocks(k)) m.no.add(b.key);
    for (const o of c.members.values()) if (o !== m) { const ok = Social.key(o); if (ok && m.no.has(ok)) this.hide(c, m, o, true); if (o.no?.has(k)) this.hide(c, o, m, true); }
  }
  /** Tells m's browser to hide o (or show them), and the voices to keep apart. */
  hide(c, m, o, on) { m.socket?.emit('social', { op: on ? 'hide' : 'show', pid: o.pid }); c.voice?.block?.(m.pid, o.pid, on); if (c.region === 'pa') c.sendMarket(); /* their shops and homes come and go with them */ }
  /** Has either blocked the other? */
  apart(a, b) { const k = Social.key(a), q = Social.key(b); return !!(q && a.no?.has(q) || k && b.no?.has(k)); }

  // ---------------- chat
  /** The mute a player is under, if any: { why, till }. It covers chat and voice. */
  muted(m) { const q = m.socket?.data.marks?.mute; return q && q.till > Date.now() ? q : null; }
  /** Tells a muted player so. */
  hush(m) { const q = this.muted(m); m.socket?.emit('social', q ? { op: 'mute', why: q.why, till: q.till } : { op: 'unmute' }); }
  /** Passes on a line of chat: to nobody who is apart from its sender, and without swearing to those who asked for that. */
  chat(c, m, t) {
    if (this.muted(m)) { this.hush(m); return; } const now = Date.now(), said = m.said ??= []; if (again(said, t, now)) return; said.push({ t, at: now }); if (said.length > LINES) said.shift();
    if (this.cfg.ageGate !== false && young(t) && now - (m.flagged ?? -Infinity) > 24 * HOUR && !this.sent.has(`game>${Social.key(m)}`)) { /* past the address's share of reports the line is only dropped */ if (this.mayFile(`game ${m.from}`, 10)) { m.flagged = now; this.sent.set(`game>${Social.key(m)}`, now); void this.pause(c, m).catch(e => console.error('pause', e)); } return; }
    const open = contacts(t); let soft = null; for (const o of c.members.values()) if (o.socket && (o === m || !this.apart(m, o))) o.socket.emit('chat', { pid: m.pid, t: o.strict ? soft ??= mild(open) : open });
  }

  // ---------------- requests
  async handle(s, d) {
    if (!isObj(d)) return { ok: false }; const m = s.data.member, c = s.data.campus, me = m ? Social.key(m) : Social.of(s);
    if (d.op === 'hello') { Social.name(s, d.bid); const k = Social.of(s); return k ? this.list(k, d.region) : { ok: false }; }
    if (d.op === 'read') { if (s.data.marks?.warn) { delete s.data.marks.warn; await this.store.unmark(Social.of(s), 'warn'); } return { ok: true }; }
    if (d.op === 'prefs') { if (m) m.strict = d.strict === true; return { ok: !!m }; }
    if (!me) return { ok: false, err: 'who' }; if (d.op === 'list') { const r = await this.list(me, c?.region ?? d.region); if (m) r.hide = [...c.members.values()].filter(o => o !== m && m.no?.has(Social.key(o))).map(o => o.pid); return r; }
    if (typeof d.ref === 'string') {
      if (d.op === 'unfriend') { const f = (await this.store.friends(me)).find(q => ref(me, q.key) === d.ref); if (!f) return { ok: false }; await this.store.unfriend({ key: me }, f); this.tell(f.key, { op: 'friends' }); return { ok: true }; }
      if (d.op === 'unblock') { const b = (await this.store.blocks(me)).find(q => ref(me, q.key) === d.ref); if (!b) return { ok: false }; await this.free(me, b.key); return { ok: true }; } return { ok: false };
    }
    const o = c && typeof d.pid === 'string' ? c.members.get(d.pid) : null, you = o && Social.key(o); if (!m || !o || o === m) return { ok: false, err: 'gone' };
    if (d.op === 'report') { if (!WHY.includes(d.why)) return { ok: false }; const id = `${me}>${you ?? o.pid}>${d.why}`, now = Date.now(); if (now - (this.sent.get(id) ?? -Infinity) < 10 * 60000) return { ok: true }; if (!this.mayFile('ip ' + s.data.ip, 20) || !this.mayFile(me, 10)) return { ok: false, err: 'slow' }; this.sent.set(id, now); await this.file(c, o, m, d.why, line(d.note, 300)); return { ok: true }; }
    if (!you || you === me) return { ok: false, err: 'who' };
    if (d.op === 'block') { if (await this.store.block(me, { key: you, name: o.name }) === false) return { ok: false, err: 'full' }; await this.store.unfriend({ key: me }, { key: you }); for (const [q, k] of this.seated()) if (Social.key(q) === me) { (q.no ??= new Set()).add(you); for (const w of k.members.values()) if (Social.key(w) === you) this.hide(k, q, w, true); } this.asks.delete(`${you}>${me}`); return { ok: true }; }
    if (d.op === 'unblock') { await this.free(me, you); return { ok: true }; }
    if (d.op === 'friend') {
      if (m.no?.has(you)) return { ok: false, err: 'blocked' }; if ((await this.store.friends(me)).some(q => q.key === you)) return { ok: true, friends: true };
      const now = Date.now(), back = `${you}>${me}`, mine = `${me}>${you}`; if (this.asks.get(back) > now) { this.asks.delete(back); if (await this.store.befriend({ key: me, name: m.name }, { key: you, name: o.name }) === false) return { ok: false, err: 'full' }; o.socket?.emit('social', { op: 'friends', name: m.name }); return { ok: true, friends: true }; }
      // Somebody who blocked the asker never hears of it, and the asker is not told why there is no answer.
      if (!(this.asks.get(mine) > now)) { this.asks.set(mine, now + ASK_MS); if (!this.apart(m, o)) o.socket?.emit('social', { op: 'ask', pid: m.pid, name: m.name }); } return { ok: true, friends: false };
    }
    return { ok: false };
  }
  async free(me, you) { await this.store.unblock(me, you); for (const [q, c] of this.seated()) if (Social.key(q) === me) { q.no?.delete(you); for (const w of c.members.values()) if (Social.key(w) === you) this.hide(c, q, w, false); } }
  /** Everyone seated, with their campus. */
  *seated() { for (const c of this.lobby.all.values()) for (const m of c.members.values()) yield [m, c]; }
  tell(key, d) { for (const [m] of this.seated()) if (m.socket && Social.key(m) === key) m.socket.emit('social', d); }
  /** A player's friends and blocks. A friend on an open server of the same map comes with its code, to join them; one somewhere private is only shown as online. */
  async list(me, region = 'uw') {
    const on = new Map(); for (const [m, c] of this.seated()) if (m.socket) on.set(Social.key(m), [m, c]);
    const friends = (await this.store.friends(me)).map(f => { const q = on.get(f.key), c = q?.[1]; return { ref: ref(me, f.key), name: q?.[0].name ?? f.name, on: !!q, pid: q?.[0].pid, code: c?.open && c.mode !== 'royale' && c.region === region ? c.code : undefined }; }).sort((a, b) => b.on - a.on || a.name.localeCompare(b.name));
    return { ok: true, friends, blocks: (await this.store.blocks(me)).map(b => ({ ref: ref(me, b.key), name: b.name })) };
  }

  // ---------------- for the owner
  /** Each player can send n reports in a row, then n an hour: a flood of made-up ones would push the real ones out of the owner's list. What the game files by itself counts for the address, since a guest can come back as somebody new. */
  mayFile(k, n) { let b = this.left.get(k); if (!b) this.left.set(k, b = new Bucket(n / 3600, n)); return b.take(); }
  /** Files a report: who, why, and their last lines of chat. by is null when the game noticed by itself. */
  async file(c, o, by, why, note) {
    const heard = by ? c.voice?.heard?.(o.pid, by.pid) : undefined, r = { id: crypto.randomBytes(5).toString('hex'), at: Date.now(), code: c.code, who: Social.key(o), name: o.name, by: by ? Social.key(by) : 'game', why, note, said: (o.said ?? []).map(q => ({ ...q })), ...(heard != null ? { heard } : {}) };
    await this.store.report(r); console.log(`report ${r.id}: ${why} on ${c.code}`); this.alert(why); return r;
  }
  /** Tells the owner that there is something to read, at most once a minute (ALERT_WEBHOOK). Only the reasons go out, nothing about anybody. */
  alert(why, now = Date.now()) {
    if (!this.cfg.alertUrl) return; if (why) this.news.push(why); if (!this.news.length || now - this.toldAt < 60000) return; const L = this.news.splice(0), t = `Strait Up: ${L.length} new report${L.length > 1 ? 's' : ''} (${[...new Set(L)].join(', ')}). Read them with server/moderate.js.`; this.toldAt = now;
    fetch(this.cfg.alertUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: t, text: t }), signal: AbortSignal.timeout(5000) }).then(r => { if (!r.ok) console.error('alert', r.status); }, e => console.error('alert', e.message));
  }
  /** Somebody said in chat that they are under 18: a report, and nothing online for them until the owner has read it. */
  async pause(c, m) { const k = Social.key(m), r = await this.file(c, m, null, 'underage', 'They said so in chat.'); if (!k) return; await this.close(k, 'check'); await this.store.note({ who: k, op: 'pause', why: 'underage', report: r.id }); }
  /** A warning: shown now, or at the next visit, until the player has said that they read it. */
  async warn(key, why) { await this.store.mark(key, 'warn', why); for (const [m] of this.seated()) if (m.socket && Social.key(m) === key) { m.socket.data.marks = { ...m.socket.data.marks, warn: { why } }; m.socket.emit('social', { op: 'warn', why }); } }
  /** No chat and no voice for a while. */
  async mute(key, why, till) { await this.store.mark(key, 'mute', why, till); for (const [m] of this.seated()) if (m.socket && Social.key(m) === key) { m.socket.data.marks = { ...m.socket.data.marks, mute: { why, till } }; this.hush(m); } }
  /** Closes an account, or a browser that has none, and puts whoever is using it out now: until then, or for good without a time. A browser can forget its secret, so for those the address stays shut for a while too. */
  async close(key, why, till) {
    /* 'age' has the browser remember an answer of under 18, as if it had given one at the age question */ const bye = why === 'underage' ? { why: 'age' } : { why: 'closed', ...out({ why, till }) };
    for (const [m] of this.seated()) if (Social.key(m) === key && m.socket?.data.ip && why !== 'underage' && why !== 'check') this.put.set(key, { code: this.code(m.socket.data.ip), at: Date.now() });
    await this.store.close(key, why, till); if (why === 'underage') await this.books?.forget(key); for (const q of [...this.lobby.queue]) if (Social.of(q.socket) === key) { q.socket.emit('bye', bye); q.socket.disconnect(true); }
    for (const [m, c] of [...this.seated()]) if (Social.key(m) === key) { const s = m.socket; if (key.startsWith('b:') && s?.data.ip && this.cfg.shutMs) this.shut.set(s.data.ip, { till: Math.min(till ?? Infinity, Date.now() + this.cfg.shutMs), key }); c.remove(m); s?.emit('bye', bye); s?.disconnect(true); }
  }
  /** Lets an account back in, and the address it was put out from, and ends a mute. */
  async reopen(key) { await this.store.reopen(key); await this.store.unmark(key, 'mute'); for (const [m] of this.seated()) if (Social.key(m) === key && this.muted(m)) { delete m.socket.data.marks.mute; this.hush(m); } for (const [ip, q] of this.shut) if (q.key === key) this.shut.delete(ip); }
  /** Shuts new accounts out where a closed player comes from, for the worst cases: at the address they were just put out from, and at those they try again from. Not for good, never longer than the closure, and never for somebody who may be under 18. */
  async shutAddress(key, ms) {
    const q = await this.store.closed(key); if (!q || q.why === 'underage' || q.why === 'check') return 0; const till = ms === 0 ? 0 : Math.min(Date.now() + Math.min(ms > 0 ? ms : SHUT, SHUT_MOST), q.till ?? Infinity);
    await this.store.shutFor(key, till); const p = this.put.get(key); this.put.delete(key); if (till && p) await this.store.shutAt(key, p.code); return till;
  }
  /** Forgets old requests; the lobby's sweep calls it. */
  sweep(now = Date.now()) { this.alert(); this.store.tidyShut?.(now); for (const [k, q] of this.put) if (now - q.at > HOUR) this.put.delete(k); for (const [k, t] of this.asks) if (t < now) this.asks.delete(k); for (const [k, t] of this.sent) if (now - t > HOUR) this.sent.delete(k); for (const [k, q] of this.shut) if (q.till < now) this.shut.delete(k); for (const [k, b] of this.left) if (b.idle) this.left.delete(k); }
}
/** What a closed player is told: what for, and until when. */
const out = q => ({ for: q.why, ...(q.till ? { till: q.till } : {}) });
/** How one player's browser names another they have on file. Each player gets a different name for the same person, so two of them cannot compare. */
const ref = (me, you) => hash('ref', me, you).slice(0, 16);

/** The owner's side over the web, for moderate.js. Off unless OWNER_TOKEN is set. */
export function ownerRoutes(app, social, cfg, json) {
  if (!cfg.ownerToken) return; if (cfg.ownerToken.length < 24) { console.error('OWNER_TOKEN is shorter than 24 characters, so the owner tools stay off'); return; }
  const want = crypto.createHash('sha256').update(cfg.ownerToken).digest(); let bad = 0, since = 0;
  app.use('/owner', (q, r, next) => {
    const now = Date.now(); if (now - since > 60000) { since = now; bad = 0; } r.setHeader('Cache-Control', 'no-store');
    const got = crypto.createHash('sha256').update((q.headers.authorization ?? '').replace(/^Bearer /, '')).digest(); /* the right token always works: strangers sending wrong ones must not lock the owner out */ if (!crypto.timingSafeEqual(got, want)) { if (++bad > 20) return r.status(429).json({ error: 'Too many wrong tokens. Wait a minute.' }); return r.status(401).json({ error: 'Wrong token' }); } next();
  }, json);
  const run = f => async (q, r) => { try { const a = await f(q.body ?? {}); r.status(a?.error ? 409 : a ? 200 : 404).json(a || { error: 'No such report' }); } catch (e) { console.error('owner', e); r.status(500).json({ error: 'Server error' }); } };
  // A report's id, or a player's key ('u:' or 'b:'): the owner may act on somebody nobody reported.
  const S = social.store, find = async id => { if (typeof id !== 'string') return null; if (/^[ub]:[\w-]{1,80}$/.test(id)) return { who: id, name: id }; const q = await S.find(id); return q?.who ? { ...q, id } : null; };
  const span = (v, d) => Number.isFinite(v) && v > 0 ? Date.now() + Math.min(v, LONGEST) : Date.now() + d;
  /** Everything the owner decides goes through here: it is done, written down, and the report is settled. */
  const act = (op, words, f) => app.post('/owner/' + op, run(async b => {
    const q = await find(b.id); if (!q) return null; const why = WHY.includes(b.why) ? b.why : q.why ?? 'other', was = await S.closed(q.who), till = await f(q.who, why, b) ?? undefined;
    /* a player who was paused until the owner had read the report comes back with any decision that does not close the account */ if (was?.why === 'check' && !['ban', 'close', 'reopen'].includes(op)) await social.reopen(q.who);
    await S.note({ who: q.who, op, why: ['dismiss', 'reopen'].includes(op) ? undefined : why, report: q.id, till }); if (q.id) await S.settle(q.id, words(why)); return { ok: true, name: q.name, why, till, key: q.who };
  }));
  act('warn', w => `warned: ${w}`, (k, why) => social.warn(k, why));
  act('mute', w => `muted: ${w}`, async (k, why, b) => { const t = span(b.ms, MUTE); await social.mute(k, why, t); return t; });
  act('ban', w => `closed for a while: ${w}`, async (k, why, b) => { const t = span(b.ms, BAN); await social.close(k, why, t); return t; });
  act('close', w => `closed: ${w}`, (k, why) => social.close(k, why));
  act('reopen', () => 'reopened', k => social.reopen(k));
  act('dismiss', () => 'dismissed', () => { });
  app.post('/owner/shut', run(async b => {
    const q = await find(b.id); if (!q) return null; const till = await social.shutAddress(q.who, b.ms); if (!till && b.ms !== 0) return { error: 'Close or ban that account first. The address of somebody closed as under 18, or paused for it, is never kept.' };
    await S.note({ who: q.who, op: till ? 'shut' : 'unshut', report: q.id, till: till || undefined }); return { ok: true, name: q.name, till, key: q.who };
  }));
  app.post('/owner/open', run(async b => { if (typeof b.id !== 'string' || !/^[0-9a-f]{8}$/.test(b.id)) return { error: 'That takes the eight letters and digits the player was shown.' }; const n = await S.unshut(b.id); if (!n) return { error: 'No address is shut under that number.' }; await S.note({ op: 'unshut' }); return { ok: true, name: 'that address' }; }));
  app.get('/owner/reports', run(async () => ({ reports: await Promise.all((await S.reports()).map(async q => ({ ...q, before: q.who && !q.outcome ? (await S.log(q.who)).filter(e => e.report !== q.id) : [] }))) })));
  app.get('/owner/log', run(async () => ({ log: await S.log() })));
  // A report that has gone to the police or to the CyberTipline must outlive its 90 days.
  app.post('/owner/hold', run(async b => { const q = typeof b.id === 'string' && await S.find(b.id); if (!q) return null; const till = b.ms === 0 ? 0 : span(b.ms, HOLD); await S.hold(b.id, till); await S.note({ who: q.who, op: till ? 'hold' : 'release', report: b.id, till: till || undefined }); return { ok: true, name: q.name, till }; }));
}
