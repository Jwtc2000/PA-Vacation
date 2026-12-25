// PA-Vacation: player accounts. Supabase signs people in (through Google, Discord and others, so the game never sees a password) and keeps
// what a signed-in player should find again on another computer. With no SUPABASE_ settings none of this runs: everyone is a guest.
//
// A browser sends its sign-in token when it opens the line; the server checks the token's signature itself and puts the
// account's id on the socket as data.uid, and server/campus.js copies it to member.uid. It is never sent to other players.
import crypto from 'node:crypto';
import express from 'express';
import { clientIp, network } from './address.js';
import { Bucket, isObj } from './validate.js';
import { REGIONS } from './regions.js';
import { RULES, SIGN_IN } from './rules.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/, SAVE_MAX = 200 * 1024;
/** Sign-in services the game has buttons for. */
export const PROVIDERS = Object.keys(SIGN_IN);
/** Whether a sign-in came through one of them. Supabase also offers accounts with only an email address and a password, and has that switched on in a new project: with it anybody could make themselves new accounts by the hundred. */
const through = d => Array.isArray(d.app_metadata?.providers) && d.app_metadata.providers.some(p => PROVIDERS.includes(p));
export function accountSettings(env = process.env) {
  const list = (env.ACCOUNT_PROVIDERS || 'google,discord').split(',').map(s => s.trim()).filter(p => PROVIDERS.includes(p));
  return { url: (env.SUPABASE_URL || '').replace(/\/+$/, ''), key: env.SUPABASE_PUBLISHABLE_KEY || '', secret: env.SUPABASE_SECRET_KEY || '', providers: list, required: env.ACCOUNTS_REQUIRED === 'true' };
}

export class Accounts {
  constructor(o) {
    this.o = o ?? {}; this.on = !!(this.o.url && this.o.key && this.o.secret); this.keys = new Map(); this.keysAt = 0; /** Open connections of each account. */ this.lines = new Map();
    if (!this.on && (this.o.url || this.o.key || this.o.secret)) console.error('Accounts are off: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY are all needed');
    if (!this.on && this.o.required) console.error('ACCOUNTS_REQUIRED is on but accounts are not set up: nobody can play online');
  }
  /** What a browser may know. */
  get open() { return this.on ? { on: true, url: this.o.url, key: this.o.key, providers: this.o.providers, required: this.o.required } : { on: false, required: !!this.o.required }; }

  async ask(path, method = 'GET', body) {
    const r = await fetch(this.o.url + path, { method, signal: AbortSignal.timeout(5000), headers: { apikey: this.o.secret, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    const t = await r.text(); if (!r.ok) { let code; try { code = JSON.parse(t).code; } catch { /* not JSON */ } throw Object.assign(new Error(`Supabase answered ${r.status} to ${path.split('?')[0]}`), { status: r.status, code }); }
    return t ? JSON.parse(t) : null;
  }
  rpc(fn, args = {}) { return this.ask('/rest/v1/rpc/' + fn, 'POST', args); }

  /** Supabase's public signing keys, read again after ten minutes, or sooner for a key not seen before. */
  async signer(kid) {
    const age = Date.now() - this.keysAt;
    if (age > 600000 || !this.keys.has(kid) && age > 30000) this.loading ??= this.ask('/auth/v1/.well-known/jwks.json').then(d => { this.keysAt = Date.now(); this.keys = new Map((d.keys ?? []).filter(k => k.kty === 'EC' && k.crv === 'P-256' || k.kty === 'RSA').map(k => [k.kid, { alg: k.kty === 'EC' ? 'ES256' : 'RS256', key: crypto.createPublicKey({ key: k, format: 'jwk' }) }])); }).finally(() => { this.loading = null; });
    if (this.loading) await this.loading.catch(e => { if (!this.keys.size) throw e; }); return this.keys.get(kid);
  }
  /** The account id a sign-in token stands for, or null when it is forged, expired or not for this project. */
  async verify(token) {
    if (!this.on || typeof token !== 'string' || token.length > 8000) return null; const p = token.split('.'); if (p.length !== 3) return null;
    let head, d; try { [head, d] = p.slice(0, 2).map(s => JSON.parse(Buffer.from(s, 'base64url').toString())); } catch { return null; }
    if (!isObj(head) || !isObj(d) || typeof head.kid !== 'string') return null; const k = await this.signer(head.kid); if (!k || head.alg !== k.alg) return null;
    if (!crypto.verify('sha256', Buffer.from(p[0] + '.' + p[1]), k.alg === 'ES256' ? { key: k.key, dsaEncoding: 'ieee-p1363' } : k.key, Buffer.from(p[2], 'base64url'))) return null;
    return d.iss === this.o.url + '/auth/v1' && d.aud === 'authenticated' && d.role === 'authenticated' && !d.is_anonymous && through(d) && Number.isFinite(d.exp) && d.exp * 1000 > Date.now() && UUID.test(d.sub) ? d.sub : null;
  }
  /** Checks a token and opens the account behind it: { id, adult, closed }. Null for a guest, or for an account that was deleted. */
  async enter(token) {
    const id = await this.verify(token); if (!id) return null;
    try { const { ids, ...a } = await this.rpc('pa_enter', { p_id: id }), codes = this.codes(ids); if (codes.length) a.closed = await this.rpc('pa_back', { p_id: id, p_codes: codes }); return { id, ...a }; } catch (e) { if (e.code === '23503') return null; /* the database is out of reach: they are still who they say */ console.error('account', e.message); return { id, adult: false, closed: null }; }
  }
  /** What the accounts somebody signs in with ([['google', '1234']]) are written down as. Without the server's key nobody can tell which they were. */
  codes(ids) { return this.code ? (ids ?? []).map(([by, n]) => this.code('account', by + '\n' + n)) : []; }
  /** Why this connection may not play online: 'closed', 'signin', or null when it may. o is what the browser sent with join. */
  gate(s, o) {
    const a = s.data.account; if (a?.closed && !(a.closed.till <= Date.now())) return 'closed'; if (!a && this.o.required) return 'signin';
    if (a && o?.adult === true && !a.adult) { a.adult = true; void this.rpc('pa_adult', { p_id: a.id }).catch(e => console.error('account', e.message)); }
    if (a && o?.rules === RULES && a.rules !== RULES) { a.rules = RULES; void this.rpc('pa_agree', { p_id: a.id, p_rules: RULES }).catch(e => console.error('account', e.message)); } return null;
  }
  save(id, region) { return this.rpc('pa_save_get', { p_id: id, p_region: region }); }
  putSave(id, region, data, at) { return this.rpc('pa_save_put', { p_id: id, p_region: region, p_data: data, p_at: at }); }
  /** Remembers a connection for as long as it is open. */
  line(s) { const id = s.data.account.id; let L = this.lines.get(id); if (!L) this.lines.set(id, L = new Set()); L.add(s); s.on('disconnect', () => { L.delete(s); if (!L.size && this.lines.get(id) === L) this.lines.delete(id); }); }
  /** Deletes the account and everything kept with it. Whoever is still playing on it is put out first, or what they did next (a friend, a block, a report) would be written down again under an account that is gone. */
  async forget(id) { for (const s of [...this.lines.get(id) ?? []]) { if (s.data.member) s.data.campus.remove(s.data.member); s.emit('bye', { why: 'gone' }); s.disconnect(true); } await this.kept?.forget('u:' + id);
    /* somebody reported whose report is still undecided: the report keeps a code, so that they cannot get out of it by starting over */ const codes = this.codes(await this.rpc('pa_leaving', { p_id: id })); if (codes.length) await this.rpc('pa_leave', { p_id: id, p_codes: codes });
    await this.rpc('pa_forget', { p_id: id }); await this.dropSignIn(id); }
  /** Deletes the sign-in itself at Supabase: the email address, name and picture it holds. The account's row, saved games and record here go with it. */
  dropSignIn(id) { return this.ask('/auth/v1/admin/users/' + id, 'DELETE').catch(e => { if (e.status !== 404) throw e; }); }

  /** The database behind money, belongings and progress (server/book.js), by the same keys as below. */
  books() { return { load: k => this.rpc('pa_book_get', { p_key: k }), save: (k, d) => this.rpc('pa_book_put', { p_key: k, p_data: d }), drop: k => this.rpc('pa_book_drop', { p_key: k }), tidy: () => this.rpc('pa_book_tidy', {}) }; }
  /** The database behind friends, blocks, reports and closed accounts. Players are named by key: 'u:' and the account id, or 'b:' for a guest's browser. */
  store() {
    const q = (f, a) => this.rpc(f, a);
    return {
      friends: k => q('pa_friends_of', { p_key: k }), befriend: (a, b) => q('pa_befriend', { p_a: a.key, p_a_name: a.name, p_b: b.key, p_b_name: b.name }), unfriend: (a, b) => q('pa_unfriend', { p_a: a.key, p_b: b.key }),
      blocks: k => q('pa_blocks_of', { p_key: k }), block: (k, o) => q('pa_block', { p_key: k, p_other: o.key, p_name: o.name }), unblock: (k, o) => q('pa_unblock', { p_key: k, p_other: o }),
      report: r => q('pa_report', { p_body: r }), reports: () => q('pa_reports_open'), find: id => q('pa_report_of', { p_id: id }), hold: (id, till) => q('pa_hold', { p_id: id, p_till: till }), settle: (id, outcome) => q('pa_settle', { p_id: id, p_outcome: outcome }),
      // Someone found to be under 18 keeps nothing here, so their sign-in goes too. When Supabase does not answer, the watch below tries again.
      close: async (k, why, till) => { await q('pa_close', { p_key: k, p_why: why, p_till: till ?? null }); if (why === 'underage' && k.startsWith('u:')) await this.dropSignIn(k.slice(2)).catch(e => console.error('account', e.message)); },
      closed: k => q('pa_closed_of', { p_key: k }), reopen: k => q('pa_reopen', { p_key: k }),
      shutFor: (k, till) => q('pa_shut_for', { p_key: k, p_till: till }), shutAt: (k, code) => q('pa_shut_at', { p_key: k, p_code: code }), shutOf: code => q('pa_shut_of', { p_code: code }), unshut: n => q('pa_unshut', { p_ref: n }),
      mark: (k, kind, why, till) => q('pa_mark', { p_key: k, p_kind: kind, p_why: why, p_till: till ?? null }), unmark: (k, kind) => q('pa_unmark', { p_key: k, p_kind: kind }), marks: k => q('pa_marks_of', { p_key: k }),
      note: o => q('pa_note', { p_key: o.who ?? null, p_op: o.op, p_why: o.why ?? null, p_report: o.report ?? null, p_till: o.till ?? null }), log: k => q('pa_log_of', { p_key: k ?? null }),
    };
  }
}

/** How often one address may have a sign-in checked: each check asks the database. */
const checks = () => { const M = new Map(), sweep = setInterval(() => { for (const [k, b] of M) if (b.idle) M.delete(k); }, 5 * 60000); sweep.unref(); return ip => { let b = M.get(ip); if (!b) M.set(ip, b = new Bucket(2, 40)); return b.take(); }; };
/** Puts the account on every new connection. Call it before registerSockets, so a slow check never holds one of an address's counted lines. */
export function accountSockets(io, accounts, trustProxy) {
  const may = checks();
  io.use(async (s, next) => { const t = s.handshake.auth?.token; if (accounts.on && t && !may(clientIp(s.handshake.headers, s.handshake.address, trustProxy))) return next(new Error('busy')); if (accounts.on && t) try { const a = await accounts.enter(t); if (a) { s.data.account = a; s.data.uid = a.id; } } catch (e) { console.error('account', e.message); } next(); });
}
/** Every few minutes: puts out anyone whose account was closed by hand in the dashboard. It also keeps a free Supabase project from being paused as unused. */
export function watchClosed(accounts, lobby, every = 5 * 60000) {
  if (!accounts.on) return () => { };
  const look = async () => {
    try { for (const { key, why, till } of await accounts.rpc('pa_closed_since', { p_seconds: Math.ceil(every / 1000) + 120 })) for (const c of lobby.all.values()) for (const m of [...c.members.values()]) if (m.uid && 'u:' + m.uid === key) { const s = m.socket; if (s?.data.account) s.data.account.closed = { why, till }; c.remove(m); s?.emit('bye', why === 'underage' ? { why: 'age' } : { why: 'closed', for: why, till }); s?.disconnect(true); } } catch (e) { console.error('account', e.message); }
    // Accounts closed as underage whose sign-in is still at Supabase: closed by hand in the dashboard, or Supabase did not answer at the time.
    try { for (const id of await accounts.rpc('pa_underage_left')) await accounts.dropSignIn(id); } catch (e) { console.error('account', e.message); }
    try { await accounts.rpc('pa_shut_tidy'); } catch (e) { console.error('account', e.message); }
    // Accounts nobody has used for 24 months.
    try { for (const id of await accounts.rpc('pa_unused')) await accounts.forget(id); } catch (e) { console.error('account', e.message); }
  };
  const t = setInterval(look, every); t.unref(); return () => clearInterval(t);
}

/** /api/account: what the sign-in screen needs, the saved progress, and deleting the account. */
export function accountRoutes(app, accounts) {
  const r = express.Router(), rate = new Map(), sweep = setInterval(() => { for (const [k, b] of rate) if (b.idle) rate.delete(k); }, 5 * 60000); sweep.unref();
  r.use((_q, a, next) => { a.setHeader('Cache-Control', 'no-store'); next(); });
  r.get('/', (_q, a) => a.json(accounts.open));
  if (accounts.on) {
    const may = checks();
    r.use(async (q, a, next) => {
      const t = /^Bearer (\S+)$/.exec(q.headers.authorization ?? '')?.[1]; if (t && !may(network(q.ip ?? ''))) return a.status(429).json({ error: 'slow' }); const me = t && await accounts.enter(t); if (!me) return a.status(401).json({ error: 'signin' }); if (me.closed) return a.status(403).json({ error: 'closed' });
      let b = rate.get(me.id); if (!b) rate.set(me.id, b = new Bucket(.1, 12)); if (!b.take()) return a.status(429).json({ error: 'slow' }); q.uid = me.id; next();
    });
    r.use('/save', (q, a, next) => REGIONS.includes(q.query.region) ? next() : a.status(400).json({ error: 'region' }));
    r.get('/save', async (q, a) => a.json(await accounts.save(q.uid, q.query.region)));
    r.put('/save', express.json({ limit: SAVE_MAX }), async (q, a) => {
      const d = q.body, at = d?.savedAt; if (!isObj(d) || typeof d.name !== 'string' || !isObj(d.look) || !Number.isSafeInteger(at) || at <= 0 || at > Date.now() + 864e5) return a.status(400).json({ error: 'save' });
      await accounts.putSave(q.uid, q.query.region, d, at); a.json({ ok: true });
    });
    r.delete('/', async (q, a) => { await accounts.forget(q.uid); a.json({ ok: true }); });
  }
  r.use((e, _q, a, next) => { if (e.type === 'entity.too.large') return a.status(413).json({ error: 'big' }); if (e.type === 'entity.parse.failed') return a.status(400).json({ error: 'save' }); if (a.headersSent) return next(e); console.error('account', e.message); a.status(503).json({ error: 'off' }); });
  app.use('/api/account', r);
}
