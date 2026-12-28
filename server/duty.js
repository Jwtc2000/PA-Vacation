// Port Angeles, Town Roleplay servers (server/modes.js): jobs players hold in town and what others ask of them: the taxi and the tow truck.
// A passenger calls from the phone, a driver on duty takes the call, stops beside them, and drives them where they asked. Somebody from town can be driven too, for when no player calls.
// A tow is the same ride with the caller's car on the truck, and the caller in it. Somebody from town who has broken down waits beside their car.
// An officer of the PAPD (two at most) catches players who speed: the server sees who is speeding from the positions everybody reports, and writes the ticket once the patrol car has kept close for a few seconds.
// Whoever keeps away for a minute has got away. A ticket is small, there are only so many a day, and nobody is ever stopped or held (book.js pays).
// Everything is judged from the positions players report, which have been past the movement referee (move.js): a browser never sends a distance, a fare or any text. campus.js pays when a ride ends (settled below).
import { TOWN, where } from './crew.js';
import { SPOT } from './gigs.js';
import { AWAY_MS, CATCH, CATCH_MS, FLEE_MS, JOBS, LIMIT, LONG, PATROL_NO, PEACE_MS, price, ROUND, SHORT, STREETS, THERE, TIP, TRUCK_NO } from './fares.js';
import { isObj } from './validate.js';

/** Ms: a call nobody takes, a driver who does not come, the longest ride, how long a finished one is shown, between two calls, and a driver's line gone quiet. */
export const WAIT_MS = 240000, COME_MS = 360000, RIDE_MS = 30 * 60000, SHOW_MS = 9000, AGAIN_MS = 5000, QUIET_MS = 15000;
/** M/s that counts as stopped; ms of it that count as pulling up; and faster than any car, as in crew.js. */
const FIT = { taxi: d => d.kind === 'car' && d.car !== TRUCK_NO && d.car !== PATROL_NO, tow: d => d.kind === 'car' && d.car === TRUCK_NO, police: d => d.kind === 'car' && d.car === PATROL_NO }, /** Ms between two looks at somebody's speed, and ms of speeding before it counts. */ LOOK_MS = 500, FAST_MS = 2500, STILL = 1.5, PULL_MS = 900, FASTEST = 72, JUMP = 60;

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), pick = a => a[Math.floor(Math.random() * a.length)];
/** What to call a place, for the driver: a landmark, or the street of the nearest house. The passenger's own words are never passed on. */
export function placeName(x, z) {
  const p = { x, z }, s = Object.values(SPOT).find(q => gap(q, p) < 60); if (s) return s.n; let best = 250, n = ''; for (const h of TOWN.houses) { const d = Math.hypot(h[0] - x, h[1] - z); if (d < best) { best = d; n = h[4]; } } return n || 'a pin on the map';
}

export class Duty {
  /** ground: something with at(x, z) and depth(x, z). */
  constructor(ground) { this.g = ground; this.on = new Map(); this.all = new Map(); this.n = 0; this.called = new Map(); /** Finished rides that are still to be paid. */ this.due = []; /** Speeding: where everybody was a moment ago, who the police are after, who is left in peace until when, tickets to be paid and tickets just written. */ this.trail = new Map(); this.wanted = new Map(); this.calm = new Map(); this.fines = []; this.tix = []; }
  count(job) { let n = 0; for (const d of this.on.values()) if (d.job === job) n++; return n; }
  /** The ride someone is in, or waits for, or drives. */
  mine(pid) { for (const r of this.all.values()) if (r.phase !== 'over' && (r.who === pid || r.by === pid)) return r; return null; }
  start(pid, job) { if (typeof job !== 'string' || !Object.hasOwn(JOBS, job)) return { ok: false, err: 'bad' }; if (this.on.has(pid)) return { ok: true }; if (this.mine(pid)) return { ok: false, err: 'busy' }; if (this.count(job) >= JOBS[job].most) return { ok: false, err: 'full' }; this.on.set(pid, { job, at: null, v: 0, still: 0 }); return { ok: true }; }
  stop(pid, now) { if (!this.on.has(pid)) return false; this.away(pid, now); this.on.delete(pid); return true; }
  /** The driver of a ride is no longer there for it. */
  away(pid, now) { const r = this.mine(pid); if (!r || r.by !== pid) return; if (r.phase === 'ride') this.finish(r, now, false); else if (!r.who) this.all.delete(r.id); else { r.by = ''; r.phase = 'wait'; r.at = now; r.not.push(pid); } }
  /** Where a ride may go: known, dry ground, not too near and not too far. */
  goal(p, x, z) { if (![x, z].every(Number.isFinite) || this.g.at(x, z) == null || this.g.depth(x, z) > .5) return { err: 'where' }; const d = gap(p, { x, z }); return d < SHORT ? { err: 'near' } : d > LONG ? { err: 'where' } : { x, z, n: placeName(x, z) }; }
  /** p is where() of the caller, and says which job they need: on foot a taxi, in a car a tow. */
  call(pid, p, x, z, now) {
    const job = p?.kind === 'car' ? 'tow' : 'taxi';
    if (this.on.has(pid) || this.mine(pid)) return { ok: false, err: 'busy' }; if (p?.kind !== JOBS[job].needs || p.car === TRUCK_NO) return { ok: false, err: 'foot' }; if (!this.count(job)) return { ok: false, err: 'none' }; if (now - (this.called.get(pid) ?? -Infinity) < AGAIN_MS) return { ok: false, err: 'slow' };
    const to = this.goal(p, x, z); if (to.err) return { ok: false, err: to.err }; this.called.set(pid, now); return { ok: true, id: this.add(job, pid, { x: p.x, z: p.z }, to, now).id };
  }
  add(job, who, from, to, now) { const r = { id: ++this.n, job, who, by: '', not: [], phase: 'wait', at: now, from: { ...from, n: placeName(from.x, from.z) }, to, m: 0, start: null, bumps: 0, res: null }; this.all.set(r.id, r); return r; }
  take(pid, id, now) { const d = this.on.get(pid), r = this.all.get(id); if (!d) return { ok: false, err: 'bad' }; if (this.mine(pid)) return { ok: false, err: 'busy' }; if (r?.phase !== 'wait' || r.job !== d.job) return { ok: false, err: 'gone' }; r.by = pid; r.phase = 'come'; r.at = now; return { ok: true }; }
  /** Somebody from town for a driver without a call: waiting on a street not far off, going to a landmark or another street. */
  town(pid, now) {
    const d = this.on.get(pid), p = d?.at; if (!d) return { ok: false, err: 'bad' }; if (this.mine(pid)) return { ok: false, err: 'busy' }; if (!p || !FIT[d.job](d)) return { ok: false, err: d.job === 'tow' ? 'truck' : d.job === 'police' ? 'patrol' : 'car' };
    const ways = TOWN.houses.map(h => ({ x: h[0], z: h[1], w: [h[2], h[3]], n: h[4] })), by = (lo, hi, o) => ways.filter(h => { const q = gap(h, o); return q > lo && q < hi; }); let near = []; for (const hi of [900, 2500, 8000, LONG]) if ((near = by(120, hi, p)).length) break; if (!near.length) return { ok: false, err: 'where' };
    const a = pick(near); if (d.job === 'police') { const r = this.add('police', '', a, { x: a.x, z: a.z, n: a.n }, now); r.wait = a.w; r.by = pid; r.phase = 'come'; return { ok: true, id: r.id }; } const far = [...Object.values(SPOT), ...by(600, 3500, a)].filter(s => { const q = gap(s, a); return q > 600 && q < 5000; }); if (!far.length) return { ok: false, err: 'where' }; const b = Math.random() < .5 ? pick(far) : far.find(s => Object.values(SPOT).includes(s)) ?? pick(far);
    const r = this.add(d.job, '', a, { x: b.x, z: b.z, n: b.n }, now); r.wait = a.w; r.off = b.who ?? b.w; r.by = pid; r.phase = 'come'; return { ok: true, id: r.id };
  }
  /** Anybody's update while an officer is on duty. p is where() of them. True when somebody new is speeding. Looked at twice a second, so one late packet is no burst of speed. */
  watch(pid, p, now) {
    const t = this.trail.get(pid); if (t && now - t.t < LOOK_MS) return false; const q = { x: p.x, z: p.z, t: now, fast: 0 }; this.trail.set(pid, q); if (!t || p.kind !== 'car' || this.on.get(pid)?.job === 'police') return false;
    const dt = (now - t.t) / 1000, far = gap(t, p); if (dt > 2 || far > FASTEST * dt + 5 || far / dt <= LIMIT) return false; q.fast = t.fast + dt * 1000; if (q.fast < FAST_MS || this.wanted.has(pid) || now < (this.calm.get(pid) ?? 0)) return false;
    this.wanted.set(pid, { until: now + FLEE_MS, by: new Map() }); return true;
  }
  /** Who the police are after: those who got away or left are let go, and whoever a patrol car has kept close to gets a ticket. */
  chase(now, seen, apart) {
    let ch = false; if (!this.count('police')) { if (this.wanted.size || this.trail.size) { ch = this.wanted.size > 0; this.wanted.clear(); this.trail.clear(); } }
    for (const [pid, w] of [...this.wanted]) {
      const p = seen(pid); if (!p || now > w.until) { this.wanted.delete(pid); this.calm.set(pid, now + AWAY_MS); ch = true; continue; }
      for (const [o, d] of this.on) { if (d.job !== 'police') continue; if (!d.at || !FIT.police(d) || now - d.at.t > QUIET_MS || gap(d.at, p) > CATCH || apart(o, pid)) { w.by.delete(o); continue; } if (!w.by.has(o)) w.by.set(o, now); else if (now - w.by.get(o) >= CATCH_MS) { this.wanted.delete(pid); this.calm.set(pid, now + PEACE_MS); this.fines.push({ who: pid, by: o, at: now, paid: 0, got: 0 }); ch = true; break; } }
    }
    const n = this.tix.length; this.tix = this.tix.filter(f => now - f.at < SHOW_MS); for (const [p, t] of this.calm) if (now > t) this.calm.delete(p); return ch || this.tix.length !== n;
  }
  /** The passenger gets in, or has their car loaded: beside it, while it stands. */
  hop(pid, p, now) { const r = this.mine(pid), d = r && this.on.get(r.by); if (!r || r.who !== pid || r.phase !== 'come' || !d?.at) return { ok: false, err: 'gone' }; const j = JOBS[r.job]; if (p?.kind !== j.needs || !FIT[r.job](d) || d.v > STILL || gap(p, d.at) > j.hop) return { ok: false, err: 'far' }; this.board(r, d, now); return { ok: true }; }
  board(r, d, now) { r.phase = 'ride'; r.at = now; r.start = { x: d.at.x, z: d.at.z }; r.m = 0; d.still = 0; }
  /** Called off before it began, or the passenger wants out here. */
  quit(pid, now) { const r = this.mine(pid); if (!r) return { ok: false, err: 'gone' }; if (r.phase === 'ride') { const d = this.on.get(r.by); if (r.who === pid && d?.v > 4) return { ok: false, err: 'moving' }; this.finish(r, now, r.who === pid && !!d?.at && gap(d.at, r.to) < THERE * 2); } else if (r.who === pid) this.all.delete(r.id); else this.away(pid, now); return { ok: true }; }
  bump(pid) { const r = this.mine(pid); if (!r || r.by !== pid || r.phase !== 'ride') return false; if (r.bumps < 20) r.bumps++; return true; }
  /** done: got there. Otherwise the way so far is paid and there is no tip. */
  finish(r, now, done) {
    const d = this.on.get(r.by), end = d?.at ?? r.start, m = Math.min(r.m, gap(r.start, end) * ROUND), fare = m < 50 ? 0 : price(m, r.job); r.res = { fare, tip: done ? Math.round(fare * TIP * .75 ** r.bumps) : 0, paid: 0, got: 0, done }; r.phase = 'over'; r.at = now; this.due.push(r);
  }
  /** A driver's update. p is where() of them. True when the others should hear of it. */
  move(pid, p, now) {
    const d = this.on.get(pid); if (!d || !p) return false; const was = d.at, dt = was ? Math.max(.02, (now - was.t) / 1000) : 1, far = was ? gap(was, p) : 0; d.at = { x: p.x, z: p.z, t: now }; d.kind = p.kind; d.car = p.car; d.v = was ? far / dt : 0; if (d.v > STILL) d.still = 0; else d.still ||= now;
    const r = this.mine(pid); if (!r || r.by !== pid || r.phase !== 'ride') return false;
    const fit = FIT[r.job](d); if (!fit || far > JUMP + FASTEST * dt) { d.at = !fit ? d.at : was; this.finish(r, now, false); d.at = { x: p.x, z: p.z, t: now }; return true; } // got out, or was somewhere else at once: that part does not count
    r.m += far; return false;
  }
  /** Moves everything on by the clock. seen(pid) gives where() of a player, apart(a, b) whether one has blocked the other. True when something changed. */
  tick(now, seen, apart = () => false) {
    let ch = this.chase(now, seen, apart); for (const r of [...this.all.values()]) {
      const d = this.on.get(r.by), age = now - r.at; if (r.phase === 'over') { if (age > SHOW_MS) { this.all.delete(r.id); ch = true; } continue; } if (r.who && r.by && apart(r.who, r.by)) { ch = true; if (r.phase === 'ride') this.finish(r, now, false); else this.away(r.by, now); continue; }
      const p = r.who && r.phase !== 'ride' ? seen(r.who) : null; if (p && gap(p, r.from) > 12) { r.from = { x: p.x, z: p.z, n: placeName(p.x, p.z) }; ch = true; } // whoever waits may walk on
      if (r.phase === 'wait') { if (age > WAIT_MS || !this.count(r.job)) { this.all.delete(r.id); ch = true; } }
      else if (r.phase === 'come') { if (age > COME_MS) { this.away(r.by, now); ch = true; } else if (!r.who && this.pulled(r, d, r.from, JOBS[r.job].hop, now)) { if (r.job === 'police') { r.res = { fare: JOBS.police.base, tip: 0, paid: 0, got: 0, done: true }; r.phase = 'over'; r.at = now; this.due.push(r); } /* a call from town: being there is the job */ else this.board(r, d, now); ch = true; } }
      else if (this.pulled(r, d, r.to, THERE, now)) { this.finish(r, now, true); ch = true; } else if (age > RIDE_MS || !d?.at || now - d.at.t > QUIET_MS) { this.finish(r, now, false); ch = true; }
    } return ch;
  }
  /** The driver of a ride standing in the right vehicle within m metres of a place. */
  pulled(r, d, at, m, now) { return !!d?.at && FIT[r.job](d) && !!d.still && now - d.still >= PULL_MS && gap(d.at, at) < m; }
  gone(pid, now) { this.called.delete(pid); this.trail.delete(pid); if (this.wanted.delete(pid)) this.calm.set(pid, now + AWAY_MS); const had = this.stop(pid, now), r = this.mine(pid); if (r) { if (r.phase === 'ride') this.finish(r, now, false); else this.all.delete(r.id); } return had || !!r; }
  /** What one player is told: their job, how many hold each, their own ride, and for a free driver the calls to choose from. shut(pid): someone they are apart from. */
  view(pid, shut = () => false) {
    const job = this.on.get(pid)?.job ?? '', free = !!job && !this.mine(pid), n = { taxi: 0, tow: 0, police: 0 }; for (const [p, d] of this.on) if (p === pid || !shut(p)) n[d.job]++;
    return { job, n, wanted: job === 'police' ? [...this.wanted.keys()].filter(p => !shut(p)) : [], chase: this.wanted.get(pid)?.until ?? 0, tix: this.tix.filter(f => f.who === pid || f.by === pid), up: [...this.all.values()].filter(r => r.job === 'tow' && r.phase === 'ride' && r.who).map(r => [r.who, r.by]), rides: [...this.all.values()].filter(r => r.who === pid || r.by === pid || free && r.job === job && r.phase === 'wait' && !r.not.includes(pid) && !shut(r.who)).map(({ id, job, who, by, phase, at, from, to, wait, off, res }) => ({ id, job, who, by, phase, at, from, to, wait, off, res, est: price(gap(from, to) * STREETS, job) })) };
  }
}
/** One request from member m on server c. Returns the answer, and whether everyone should hear the new state. */
export function onDuty(c, m, d, now) {
  const D = c.duty, no = [{ ok: false, err: 'bad' }, false], ans = r => [r, r.ok]; if (!isObj(d)) return no; const shut = p => { const o = c.members.get(p); return !!o && o !== m && c.apart(m, o); };
  if (d.op === 'state') return [{ ok: true, view: D.view(m.pid, shut) }, false]; if (d.op === 'start') return ans(D.start(m.pid, d.job)); if (d.op === 'stop') return [{ ok: true }, D.stop(m.pid, now)];
  if (d.op === 'call') return ans(![...D.on].some(([p, o]) => !shut(p) && o.job === (where(m)?.kind === 'car' ? 'tow' : 'taxi')) ? { ok: false, err: 'none' } : D.call(m.pid, where(m), d.x, d.z, now)); if (d.op === 'take') { const r = Number.isInteger(d.id) && D.all.get(d.id); return !r || shut(r.who) ? [{ ok: false, err: 'gone' }, false] : ans(D.take(m.pid, d.id, now)); }
  if (d.op === 'town') return ans(D.town(m.pid, now)); if (d.op === 'hop') return ans(D.hop(m.pid, where(m), now)); if (d.op === 'quit') return ans(D.quit(m.pid, now)); if (d.op === 'bump') return [{ ok: D.bump(m.pid) }, false];
  return no;
}
