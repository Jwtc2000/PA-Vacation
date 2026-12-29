// What a browser may ask for, how often, and what happens then.
import { ACTS } from './pals.js';
import { cleanBeam, cleanMission } from './mission.js';
import { toss } from './toss.js';
import { moved } from './book.js';
import { trade } from './market.js';
import { cleanRegion, offMap } from './regions.js';
import { FIELD } from './paint.js';
import { LOT, inReach } from './bash.js';
import { cleanMode } from './modes.js';
import { onDuty } from './duty.js';
import { together } from './crew.js';
import { handle as ferry, holding } from './ferry.js';
import { clientIp } from './address.js';
import { Social } from './social.js';
import { Bucket, cleanChat, cleanCode, cleanLook, cleanName, cleanPose, cleanState, cleanToken, isObj } from './validate.js';

/** Seats one account, or one browser without an account, can have at once: two windows. */
const SEATS_EACH = 2;

export function registerSockets(io, lobby, cfg, social, accounts, books) {
  // perIp: open connections. dials: how fast one address opens new ones. guesses: wrong campus codes, per address.
  const perIp = new Map(), dials = new Map(), guesses = new Map(), per = (map, ip, mk) => { let b = map.get(ip); if (!b) map.set(ip, b = mk()); return b; };
  const sweep = setInterval(() => { for (const m of [dials, guesses]) for (const [k, b] of m) if (b.idle) m.delete(k); }, 5 * 60000); sweep.unref?.();
  io.use((s, next) => { const ip = clientIp(s.handshake.headers, s.handshake.address, cfg.trustProxy), n = perIp.get(ip) ?? 0; if (n >= cfg.maxPerIp || !per(dials, ip, () => new Bucket(2, 20)).take()) return next(new Error('busy')); s.data.ip = ip; next(); });
  io.on('connection', s => {
    // Counted here and not above: a line that closes while its sign-in is being checked never gets this far, and never says 'disconnect' either, so it would be counted for good.
    perIp.set(s.data.ip, (perIp.get(s.data.ip) ?? 0) + 1); if (s.data.account) accounts?.line(s);
    // Everything one connection sends, whatever it is called: a flood is dropped before any handler runs.
    const all = new Bucket(150, 400); s.use((_p, next) => { if (all.take()) next(); });
    const B = { /* one trip announces itself twice, and move.js counts the trips */ tp: new Bucket(1, 12), join: new Bucket(.5, 6), ask: new Bucket(2, 10), move: new Bucket(cfg.tickRate * 1.6, 40), pose: new Bucket(20, 40), chat: new Bucket(.7, 5), social: new Bucket(1, 12), look: new Bucket(.3, 4), voice: new Bucket(2, 12), vc: new Bucket(18, 24), race: new Bucket(2, 8), pizza: new Bucket(2, 8), barber: new Bucket(2, 8), snip: new Bucket(10, 20), foot: new Bucket(6, 20), kit: new Bucket(10, 30), kitp: new Bucket(24, 48), footin: new Bucket(32, 60), roy: new Bucket(5, 16), duel: new Bucket(8, 24), pal: new Bucket(2, 8), palp: new Bucket(12, 24), mis: new Bucket(10, 24), misb: new Bucket(12, 24), toss: new Bucket(3, 10), market: new Bucket(3, 12), book: new Bucket(12, 60), crew: new Bucket(4, 16), paint: new Bucket(8, 24), bash: new Bucket(5, 12), duty: new Bucket(4, 16), ferry: new Bucket(3, 10), ferryh: new Bucket(12, 24) };
    /** Wraps a handler: rate limit, no exceptions out, and an answer when the browser asked for one. */
    const on = (ev, bucket, fn) => s.on(ev, (...a) => { const ack = typeof a.at(-1) === 'function' ? a.pop() : null; if (!B[bucket].take()) return ack?.({ ok: false, err: 'slow' }); if (offMap(ev, s.data.campus)) return ack?.({ ok: false, err: 'map' }); const no = e => { console.error(ev, e); ack?.({ ok: false, err: 'server' }); }; try { const r = fn(a[0]); if (r instanceof Promise) r.then(q => ack?.(q ?? { ok: true }), no); else ack?.(r ?? { ok: true }); } catch (e) { no(e); } });
    const me = () => s.data.member, here = () => s.data.campus;

    on('servers', 'ask', d => ({ ok: true, list: lobby.list(cleanRegion(d?.region, cfg.campus)), ...lobby.stats() }));
    on('ping2', 'ask', () => ({ ok: true, now: Date.now() }));
    const seat = d => {
      // Each map has its own campuses (server/regions.js): a seat, a quick join or a code only ever leads to a campus on the player's map.
      const o = isObj(d) ? d : {}, no = accounts?.gate(s, o); if (no) return { ok: false, err: no }; const region = cleanRegion(o.region, cfg.campus), t = cleanToken(o.token), back = t && lobby.find(t); if (back && back.campus.region === region && !o.make && (!o.code || cleanCode(o.code) === back.campus.code) && (o.code || o.mode === undefined && back.campus.mode !== 'royale' || o.mode === back.campus.mode)) { if (s.data.member && s.data.member !== back.member) lobby.leave(s); lobby.dequeue(s); const m = back.member; back.campus.seat(m, s); if (o.name) m.name = back.campus.uniqueName(cleanName(o.name), m); if (o.look) m.look = cleanLook(o.look); back.campus.emit('look', { pid: m.pid, name: m.name, look: m.look }, s); return lobby.welcome(back.campus, back.member); }
      // A newcomer cannot get past the player limit by making a campus, using a code or starting a Royale.
      if (lobby.full && !me() && !back && (o.make || o.code || o.mode === 'royale')) return { ok: false, err: 'packed' };
      if (o.mode === 'royale' && region !== 'uw') return { ok: false, err: 'none' }; /* Royale is played on the campus */
      // One person or one address cannot sit on every seat. Seats held for someone who dropped count for the address too, or dropping on purpose would get around it.
      const [near, same] = lobby.seatsOf(s, back?.member, Social.of(s)); if (near >= cfg.maxSeatsPerIp) return { ok: false, err: 'busy' }; if (same >= SEATS_EACH) return { ok: false, err: 'seats' };
      const name = cleanName(o.name), look = cleanLook(o.look); let c; if (o.make) { c = lobby.create(o.make === 'open', cleanMode(o.mode, region), region, s.data.ip); if (!c) return { ok: false, err: 'max' }; } else if (o.code) { /* an address that is out of guesses is told nothing, not even that this one was right: otherwise it could go on guessing. Other addresses never feel it. */ const code = cleanCode(o.code), g = per(guesses, s.data.ip, () => new Bucket(1 / 20, 8)); if (!g.can()) return { ok: false, err: 'slow' }; c = code && lobby.all.get(code); if (!c) { g.take(); return { ok: false, err: 'none' }; } if (c.region !== region) return { ok: false, err: 'region' }; if (c === here()) return lobby.welcome(c, me()); if (c.size >= c.cap) return { ok: false, err: 'full' }; } else if (o.mode === 'royale') { c = lobby.royale(region); if (!c) return { ok: false, err: 'max' }; }
      if (me()) lobby.leave(s); lobby.dequeue(s); if (back) back.campus.remove(back.member); if (!c) { c = lobby.queue.length ? null : lobby.auto(region, cleanMode(o.mode, region)); if (!c) return { ok: false, err: 'queue', pos: lobby.enqueue(s, name, look, region, cleanMode(o.mode, region)) }; } return lobby.welcome(c, c.add(s, name, look));
    };
    // The door: the age question and closed accounts (server/social.js), then a seat.
    on('join', 'join', async d => { const no = await social.refuse(s, isObj(d) ? d : {}); if (no) return { ok: false, err: no, ...(no === 'closed' || no === 'address' ? s.data.out : {}) }; if (!s.connected) return { ok: false, err: 'off' }; s.data.adult = d?.adult === true; const r = seat(d); s.data.strict = d?.strict === true; if (r.ok) settle(s, social, books); return r; });
    on('social', 'social', d => social.handle(s, d));
    on('leave', 'join', () => { lobby.dequeue(s); lobby.leave(s); });
    // Movement goes past the referee first (server/move.js). A bad update is dropped and the browser is told where to go back to.
    on('m', 'move', b => {
      const m = me(), q = cleanState(b); if (!m || !q) return; const now = Date.now();
      if (cfg.moveCheck !== false) {
        const r = m.ref, held = r.tp;
        if (!r.check(q, now)) { if (r.out) { s.emit('bye', { why: 'cheat' }); lobby.leave(s); s.disconnect(true); return; } const h = r.home; if (h && now - m.fixAt > 400) { m.fixAt = now; s.emit('fix', r.why ? { ...h, why: r.why } : h); } return; }
        // A teleport that was used takes the player out of a race.
        if (held && !r.tp && here().race.leave(m.pid)) here().sendRace();
      }
      if (!m.state || q.readFloatLE(0) !== m.state.readFloatLE(0) || q.readFloatLE(8) !== m.state.readFloatLE(8)) m.activeAt = Date.now(); moved(m, q); m.state = q; m.fresh = true;
    });
    on('tp', 'tp', d => { const m = me(); if (m && isObj(d)) m.ref.teleport(Number(d.x), Number(d.y), Number(d.z), Date.now()); });
    // Ragdolls, slips and cutscenes: the full pose goes to people close enough to see it, and is dropped when their line is busy.
    on('pz', 'pose', b => { const m = me(), q = cleanPose(b, Date.now()); if (!m || !q) return; const x = q.readFloatLE(8), z = q.readFloatLE(16); /* a body is drawn where its player is, not across town */ if (here().region !== 'uw' && (!m.state || Math.hypot(m.state.readFloatLE(0) - x, m.state.readFloatLE(8) - z) > 60)) return; for (const o of here().members.values()) if (o !== m && o.socket && o.state && (o.sail || 0) === (m.sail || 0) && Math.hypot(o.state.readFloatLE(0) - x, o.state.readFloatLE(8) - z) < 150) o.socket.volatile.emit('pz', { from: m.pid, b: q }); });
    on('chat', 'chat', d => { const m = me(), t = cleanChat(d?.t); if (!m || !t) return; m.activeAt = Date.now(); social.chat(here(), m, t); });
    on('barber', 'barber', d => { const m = me(); if (!m) return; const c = here(), z = c.barber, now = Date.now(), i = d?.i; if (d?.op === 'sit' ? z.sit(m.pid, i, d.cut, now) : d?.op === 'barb' ? z.barb(m.pid, i, now) : d?.op === 'house' ? z.house(m.pid) : d?.op === 'done' ? z.done(m.pid, now) : d?.op === 'leave' && z.leave(m.pid, now)) c.sendBarber(); });
    on('foot', 'foot', d => { const m = me(); if (!m || here().mode === 'royale') return; const c = here(), f = c.foot, id = m.pid, o = d?.op; if (o === 'open' ? f.open(id, Date.now(), c.size < 2) : o === 'join' ? f.join(id) : o === 'quit' ? f.quit(id) : o === 'wish' ? f.wish(id, d.p) : o === 'vote' ? f.vote(id, d.p, d.who) : o === 'go' ? f.go(id) : o === 'pick' ? f.pick(id, d.p) : o === 'act' ? f.act(id, d.q) : o === 'throw' && f.throwTo(id, d.to)) c.sendFoot(); });
    on('footin', 'footin', d => { const m = me(); if (m && d) here().foot.input(m.pid, d.x, d.y, !!d.s, Date.now()); });
    on('snip', 'snip', d => { const m = me(); if (!m) return; const c = here(), i = c.barber.snip(m.pid, d); if (i >= 0) s.to(c.code).emit('snip', { i, d }); });
    on('kit', 'kit', d => { const m = me(); if (!m || here().mode === 'royale') return; const c = here(), k = c.kit, id = m.pid, o = d?.op, now = Date.now(); if (Number.isFinite(d?.x) && Number.isFinite(d?.z)) k.move(id, d.x, d.z); if (o === 'join' ? k.join(id, d.place) : o === 'leave' ? k.leave(id) : o === 'go' ? k.go(id, now) : o === 'use' ? (k.use(id, d.i, now), true) : o === 'work' && k.work(id, d.i, now)) c.sendKit(); });
    on('kitp', 'kitp', d => { const m = me(); if (m && Array.isArray(d) && d.length === 3 && d.every(Number.isFinite)) here().kitMove(m, d); });
    on('pizza', 'pizza', d => { const m = me(); if (!m || !m.state) return; const c = here(), z = c.pizza, now = Date.now(); if (d?.op === 'start' ? z.start(m.pid, now) : d?.op === 'join' ? z.join(m.pid, d.n) : d?.op === 'land' ? z.land(m.pid, d.x, d.z, m.state.readFloatLE(0), m.state.readFloatLE(8), now) : d?.op === 'quit' && z.quit(m.pid)) c.sendPizza(); });
    on('race', 'race', d => { const m = me(); if (!m) return; const c = here(); if (d?.op === 'join' ? c.race.join(m.pid, Date.now(), typeof d.on === 'string' ? d.on : undefined, m.name) : d?.op === 'use' ? c.race.use(m.pid, Date.now()) : d?.op === 'quit' && c.race.leave(m.pid)) c.sendRace(); });
    // UW Royale. The server keeps the score: solved stones, what each player holds, and the vault code.
    on('roy', 'roy', d => {
      const m = me(), c = here(), R = c?.roy; if (!m || !R || !isObj(d)) return { ok: false }; const now = Date.now();
      if (d.op === 'step') { const st = m.state; if (st && R.step(m.pid, d.n, st.readFloatLE(0), st.readFloatLE(8))) c.sendRoy(); return { ok: true }; }
      if (d.op === 'claim') { const st = m.state; if (st && R.claim(m.pid, d.code, st.readFloatLE(0), st.readFloatLE(8), now)) { c.sendRoy(); return { ok: true }; } return { ok: false }; }
      if (d.op === 'box') { const k = R.box(m.pid, d.i, now); if (k) c.sendRoy(); return { ok: !!k, k }; }
      if (d.op === 'sab') { if (!R.use(m.pid, d.k)) return { ok: false }; const x = Number(d.x), z = Number(d.z); c.emit('sab', { from: m.pid, k: d.k, to: typeof d.to === 'string' && c.members.has(d.to) ? d.to : null, x: Number.isFinite(x) ? x : 0, z: Number.isFinite(z) ? z : 0, id: Math.floor(Math.random() * 1e9) }); c.sendRoy(); return { ok: true }; }
      return { ok: false };
    });
    // Challenges: chess and mog battles between two players. The server passes the messages on and keeps track of who is playing.
    on('duel', 'duel', d => { const m = me(), c = here(); if (!m || !c || !isObj(d)) return { ok: false }; const o = d.op === 'ask' && c.members.get(d.to); if (o && social.apart(m, o)) return { ok: false, err: 'none' }; return c.duels.handle(m, d); });
    // Bob and Husk: who they are with, small things anyone beside them can ask for, and where they are.
    on('pal', 'pal', d => {
      const m = me(), c = here(); if (!m || !c || !isObj(d)) return { ok: false }; const now = Date.now(), st = m.state;
      if (d.op === 'take') { if (!st || !c.pals.take(m.pid, st.readFloatLE(0), st.readFloatLE(8), now)) return { ok: false }; c.sendPals(); return { ok: true }; }
      if (d.op === 'drop') { if (c.pals.drop(m.pid, now)) c.sendPals(); return { ok: true }; }
      if (d.op === 'act' && ACTS.includes(d.a) && c.pals.lead !== null) { c.emit('pala', { from: m.pid, a: d.a }); return { ok: true }; }
      return { ok: false };
    });
    // Side missions. Positions come from the movement updates, so a browser cannot claim to stand somewhere else.
    on('mis', 'mis', d => { const m = me(), c = here(); if (!m || !c || c.roy || !isObj(d)) return { ok: false }; const st = m.state, q = cleanMission(d); m.activeAt = Date.now(); const ok = c.mis.op(m.pid, m.name, q, st ? [st.readFloatLE(0), st.readFloatLE(4), st.readFloatLE(8)] : null, Date.now()); if (ok) c.sendMis(); return { ok }; });
    // Things picked up, carried and thrown (server/toss.js).
    on('toss', 'toss', d => { const m = me(), c = here(); if (!m || !c || c.roy) return; const r = toss(m, d, Date.now(), c.members.values()); if (r?.op === 'taken') s.emit('toss', { from: m.pid, ...r }); else if (r) s.to(c.code).emit('toss', { from: m.pid, ...r }); });
    // Port Angeles: tables at the market, and homes (server/market.js).
    on('market', 'market', d => { const m = me(), c = here(); if (!m || !c || c.roy || c.region !== 'pa') return { ok: false }; m.activeAt = Date.now(); const [r, changed] = trade(c, m, d, (a, b) => social.apart(a, b), books); if (changed) c.sendMarket(); return r; });
    // Port Angeles: races and odd jobs done together (server/crew.js).
    on('crew', 'crew', d => { const m = me(), c = here(); if (!m || !c?.crews) return { ok: false }; m.activeAt = Date.now(); const [r, changed] = together(c, m, d, c.apart, Date.now()); if (changed) c.sendCrews(); return r; });
    const near = w => !!w && Math.hypot(w.x - FIELD.x, w.z - FIELD.z) < 70;
    // Port Angeles: paintball at Splat Creek (server/paint.js). A shot is checked against where the server has the shooter.
    on('paint', 'paint', d => { const m = me(), c = here(), P = c?.paint; if (!m || !P || !isObj(d)) return; const now = Date.now(); m.activeAt = now;
      if (d.op === 'shoot') { if (Array.isArray(d.o) && Array.isArray(d.d) && d.o.length === 3 && d.d.length === 3) P.shoot(m.pid, d.o, d.d, now, c.painter(m.pid)); return; }
      if (d.op === 'low') { m.low = d.v === true; return; }
      if (d.op === 'state') { s.emit('paint', { s: P.state(), ev: [] }); return; }
      if (d.op === 'join' ? near(c.painter(m.pid)) && P.join(m.pid, now, m.name, d.team) : d.op === 'go' ? P.go(m.pid, now) : d.op === 'quit' && P.leave(m.pid)) c.sendPaint(); });
    // Port Angeles: the van bash (server/bash.js). Only somebody on foot beside the van can hit it, and only a place within a bat's reach.
    on('bash', 'bash', d => { const m = me(), c = here(), B = c?.bash; if (!m || !B || !isObj(d)) return { ok: false }; const now = Date.now(), w = c.painter(m.pid); m.activeAt = now;
      if (d.op === 'state') { s.emit('bash', { s: B.state(true), ev: [] }); return { ok: true }; } if (!w || Math.hypot(w.x - LOT.x, w.z - LOT.z) > 25) return { ok: false };
      const ok = d.op === 'hit' ? Number.isFinite(d.a) && Number.isFinite(d.t) && inReach(w.x, w.z, d.a, d.t) && B.hit(m.pid, d.a, d.t, d.p, now) : d.op === 'buy' ? B.buy(m.pid, d.n, m.name) : d.op === 'claim' ? Number.isInteger(d.i) && B.claim(m.pid, d.i, d.d, m.name) : d.op === 'go' && B.go(m.pid, now, m.name); if (ok) c.sendBash(); return { ok }; });
    // Town Roleplay servers: jobs, and what others ask of them (server/duty.js).
    on('duty', 'duty', d => { const m = me(), c = here(); if (!m || !c?.duty) return { ok: false }; m.activeAt = Date.now(); const [r, changed] = onDuty(c, m, d, Date.now()); if (changed) c.sendDuty(); return r; });
    // PA-Vacation: money, belongings and progress (server/book.js).
    on('book', 'book', d => { const m = me(), c = here(); return m && c ? books.act(m, c, d) : { ok: false, err: 'off' }; });
    on('misb', 'misb', d => { const m = me(), c = here(), b = cleanBeam(d); if (m && c && b !== undefined && ['rainier', 'wsu'].includes(c.mis.has(m.pid))) s.to(c.code).volatile.emit('misb', { from: m.pid, b }); });
    on('palp', 'palp', d => { const m = me(), c = here(); if (m && c?.pals.put(m.pid, d)) s.to(c.code).volatile.emit('palp', d); });
    // The ferry from Edmonds (server/ferry.js): calling it, being aboard, the jigsaw, and where everyone aboard goes next.
    on('ferry', 'ferry', d => { const m = me(); return m && isObj(d) ? ferry(lobby, here(), m, d, Date.now()) : { ok: false }; });
    on('ferryh', 'ferryh', d => { const m = me(); if (m) holding(here(), m, d); });
    on('look', 'look', d => { const m = me(); if (!m) return; m.look = cleanLook(d?.look); here().emit('look', { pid: m.pid, look: m.look }, s); });
    // Voice (server/voice.js): turning it on or off, and the sound itself. The server picks the listeners.
    on('voice', 'voice', d => { const m = me(); if (m && d?.on && social.muted(m)) { social.hush(m); return { ok: false, err: 'muted' }; } return m ? here().voice.set(m, d) : { ok: false }; });
    on('vc', 'vc', b => { const m = me(); if (m && !social.muted(m) && here().voice.pass(m, b)) m.activeAt = Date.now(); });
    s.on('disconnect', () => { const n = (perIp.get(s.data.ip) ?? 1) - 1; if (n > 0) perIp.set(s.data.ip, n); else perIp.delete(s.data.ip); lobby.dequeue(s); if (me() && here()) here().drop(me()); });
  });
}
/** Finishes a new seat: who sits there (for blocks and friends), that they passed the age question, and whether they want swearing hidden. Also for a seat that came up in the waiting line (lobby.js drain). */
export function settle(s, social, books) { const m = s.data.member; if (!m) return; s.data.campus.apart = (a, b) => social.apart(a, b); s.data.campus.books = books; m.key = s.data.key; m.ref.trips = social.lobby.tripsOf(s.data.account ? 'u:' + s.data.account.id : s.data.ip); m.adult = !!(s.data.adult || s.data.account?.adult); m.strict = !!s.data.strict; void books?.open(m, s.data.campus, social.constructor.key(m)).catch(e => console.error('book', e)); void social.arrive(m, s.data.campus).catch(e => console.error('arrive', e)); }
