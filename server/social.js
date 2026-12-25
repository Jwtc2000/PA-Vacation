// Friends, blocks and reports, and keeping people out who should not be here. One event, 'social', with an op. What must last is in store.js; who a player is on file (their key)
// is never told to other browsers: friends are known by a reference that means nothing to anyone else.
import crypto from 'node:crypto';
import { again, contacts, mild, young } from './filter.js';
import { Bucket, cut, isObj } from './validate.js';

export const WHY = ['underage', 'harassment', 'hate', 'sexual', 'voice', 'cheating', 'other'];
/** Lines of chat remembered for each player while they are here, and sent along with a report. */ const LINES = 10;
const ASK_MS = 10 * 60000, HOUR = 3600000, hash = (...a) => crypto.createHash('sha256').update(a.join('\n')).digest('base64url');
/** The key for a browser without an account, from the random secret it keeps. Null when it sent none. */
export const browserKey = v => typeof v === 'string' && /^[A-Za-z0-9_-]{20,64}$/.test(v) ? 'b:' + hash('browser', v).slice(0, 32) : null;
const line = (v, n) => typeof v === 'string' ? cut(v.normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').trim(), n) : '';

export class Social {
  constructor(lobby, store, cfg) { this.lobby = lobby; this.store = store; this.cfg = cfg; this.asks = new Map(); this.sent = new Map(); /** Reports left to each player and each address. */ this.left = new Map(); this.shut = new Map(); }
  /** Who a member is on file. An account id comes from the accounts (member.uid) when there are any. */
  static key(m) { return m.uid ? 'u:' + m.uid : m.key ?? null; }

  /** The same for a connection without a seat. */
  static of(s) { return s.data.account ? 'u:' + s.data.account.id : s.data.key ?? null; }

  /** The key a browser goes by on this line. One that sends no secret, which ours never does, gets one made up here, so that it can still be blocked, reported and closed. */
  static name(s, bid) { return s.data.key ??= browserKey(bid) ?? browserKey(crypto.randomBytes(24).toString('base64url')); }

  // ---------------- the door
  /** Why this browser may not play online, or ''. d is what it sent to join. */
  async refuse(s, d) {
    if (this.cfg.ageGate !== false && d?.adult !== true && !s.data.account?.adult) return 'age'; Social.name(s, d?.bid);
    const t = this.shut.get(s.data.ip)?.till; if (t > Date.now()) return 'closed'; if (t) this.shut.delete(s.data.ip);
    // When the store cannot be reached the door stays open, as it does for accounts: one outage should not shut everybody out.
    try { for (const k of [s.data.key, Social.of(s)]) if (k && await this.store.closed(k)) return 'closed'; } catch (e) { console.error('closed', e.message); } return '';
  }
  /** Somebody took a seat: fetches whom they have blocked, so nothing passes between them from the first moment on. */
  async arrive(m, c) {
    const k = Social.key(m); m.no ??= new Set(); m.said ??= []; if (!k) return; for (const b of await this.store.blocks(k)) m.no.add(b.key);
    for (const o of c.members.values()) if (o !== m) { const ok = Social.key(o); if (ok && m.no.has(ok)) this.hide(c, m, o, true); if (o.no?.has(k)) this.hide(c, o, m, true); }
  }
  /** Tells m's browser to hide o (or show them), and the voices to keep apart. */
  hide(c, m, o, on) { m.socket?.emit('social', { op: on ? 'hide' : 'show', pid: o.pid }); c.voice?.block?.(m.pid, o.pid, on); if (c.region === 'pa') c.sendMarket(); /* their shops and homes come and go with them */ }
  /** Has either blocked the other? */
  apart(a, b) { const k = Social.key(a), q = Social.key(b); return !!(q && a.no?.has(q) || k && b.no?.has(k)); }

  // ---------------- chat
  /** Passes on a line of chat: to nobody who is apart from its sender, and without swearing to those who asked for that. */
  chat(c, m, t) {
    const now = Date.now(), said = m.said ??= []; if (again(said, t, now)) return; said.push({ t, at: now }); if (said.length > LINES) said.shift();
    if (this.cfg.ageGate !== false && young(t) && now - (m.flagged ?? -Infinity) > 24 * HOUR && !this.sent.has(`game>${Social.key(m)}`) && this.mayFile(`game ${m.from}`, 10)) { m.flagged = now; this.sent.set(`game>${Social.key(m)}`, now); void this.file(c, m, null, 'underage', 'They said so in chat.').catch(e => console.error('report', e)); }
    const open = contacts(t); let soft = null; for (const o of c.members.values()) if (o.socket && (o === m || !this.apart(m, o))) o.socket.emit('chat', { pid: m.pid, t: o.strict ? soft ??= mild(open) : open });
  }

  // ---------------- requests
  async handle(s, d) {
    if (!isObj(d)) return { ok: false }; const m = s.data.member, c = s.data.campus, me = m ? Social.key(m) : Social.of(s);
    if (d.op === 'hello') { Social.name(s, d.bid); const k = Social.of(s); return k ? this.list(k, d.region) : { ok: false }; }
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
    const friends = (await this.store.friends(me)).map(f => { const q = on.get(f.key), c = q?.[1]; return { ref: ref(me, f.key), name: q?.[0].name ?? f.name, on: !!q, pid: q?.[0].pid, code: c?.open && c.mode === 'hang' && c.region === region ? c.code : undefined }; }).sort((a, b) => b.on - a.on || a.name.localeCompare(b.name));
    return { ok: true, friends, blocks: (await this.store.blocks(me)).map(b => ({ ref: ref(me, b.key), name: b.name })) };
  }

  // ---------------- for the owner
  /** Each player can send n reports in a row, then n an hour: a flood of made-up ones would push the real ones out of the owner's list. What the game files by itself counts for the address, since a guest can come back as somebody new. */
  mayFile(k, n) { let b = this.left.get(k); if (!b) this.left.set(k, b = new Bucket(n / 3600, n)); return b.take(); }
  /** Files a report: who, why, and their last lines of chat. by is null when the game noticed by itself. */
  async file(c, o, by, why, note) {
    const heard = by ? c.voice?.heard?.(o.pid, by.pid) : undefined, r = { id: crypto.randomBytes(5).toString('hex'), at: Date.now(), code: c.code, who: Social.key(o), name: o.name, by: by ? Social.key(by) : 'game', why, note, said: (o.said ?? []).map(q => ({ ...q })), ...(heard != null ? { heard } : {}) };
    await this.store.report(r); console.log(`report ${r.id}: ${why} on ${c.code}`); return r;
  }
  /** Closes an account, or a browser that has none, and puts whoever is using it out now. A browser can forget its secret, so for those the address stays shut for a while too. */
  async close(key, why) {
    /* 'age' has the browser remember an answer of under 18, as if it had given one at the age question */ const bye = { why: why === 'underage' ? 'age' : 'closed' };
    await this.store.close(key, why); if (why === 'underage') await this.books?.forget(key); for (const q of [...this.lobby.queue]) if (Social.of(q.socket) === key) { q.socket.emit('bye', bye); q.socket.disconnect(true); }
    for (const [m, c] of [...this.seated()]) if (Social.key(m) === key) { const s = m.socket; if (key.startsWith('b:') && s?.data.ip && this.cfg.shutMs) this.shut.set(s.data.ip, { till: Date.now() + this.cfg.shutMs, key }); c.remove(m); s?.emit('bye', bye); s?.disconnect(true); }
  }
  /** Lets an account back in, and the address it was put out from. */
  async reopen(key) { await this.store.reopen(key); for (const [ip, q] of this.shut) if (q.key === key) this.shut.delete(ip); }
  /** Forgets old requests; the lobby's sweep calls it. */
  sweep(now = Date.now()) { for (const [k, t] of this.asks) if (t < now) this.asks.delete(k); for (const [k, t] of this.sent) if (now - t > HOUR) this.sent.delete(k); for (const [k, q] of this.shut) if (q.till < now) this.shut.delete(k); for (const [k, b] of this.left) if (b.idle) this.left.delete(k); }
}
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
  const run = f => async (q, r) => { try { const a = await f(q.body ?? {}); r.status(a ? 200 : 404).json(a || { error: 'No such report' }); } catch (e) { console.error('owner', e); r.status(500).json({ error: 'Server error' }); } };
  const one = async id => (await social.store.reports()).find(q => q.id === id);
  app.get('/owner/reports', run(async () => ({ reports: await social.store.reports() })));
  app.post('/owner/close', run(async b => { const q = await one(b.id); if (!q?.who) return null; const why = WHY.includes(b.why) ? b.why : q.why; await social.close(q.who, why); await social.store.settle(q.id, `closed: ${why}`); return { ok: true, name: q.name, why, key: q.who }; }));
  app.post('/owner/reopen', run(async b => { const q = await one(b.id), k = q?.who ?? (typeof b.id === 'string' && /^[ub]:[\w-]{1,80}$/.test(b.id) ? b.id : null); if (!k) return null; /* the accounts database lists open reports only, so a key is taken as well */ await social.reopen(k); if (q) await social.store.settle(q.id, 'reopened'); return { ok: true, name: q?.name ?? k }; }));
  app.post('/owner/dismiss', run(async b => { if (!await one(b.id)) return null; await social.store.settle(b.id, 'dismissed'); return { ok: true }; }));
}
