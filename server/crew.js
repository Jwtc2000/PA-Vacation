// Port Angeles: races and odd jobs that players do together. The server opens them, picks the stops, keeps the clock and says who passed where.
// Everything is judged from the positions players report, which have been past the movement referee (move.js) already: a browser never sends a time, a place in the race, a stop or any text.
// Money stays in each player's own save, as everywhere in the game; the server says what a share is.
import fs from 'node:fs';
import { isObj } from './validate.js';
import { SECRET } from './move.js';
import { AIR, AIR_TALL, AIR_WIDE, HIKES, airStops, rests } from './rules.gen.js';
import { AFOOT, BAG, COUNT_MS, FIELD, GATE, HIKE, JOBS, OPEN_MS, PACE, RING, SLACK, SPOT, TEAM, pay } from './gigs.js';

/** Made by tools/make_pa_crew.mjs from the game's own roads. courses: each race's checkpoints, GATE metres apart, the start first and the finish last. houses: [x, z, x and z of whoever waits, street]. */
export const TOWN = JSON.parse(fs.readFileSync(new URL('./pa_town.json', import.meta.url), 'utf8'));

/** What a player can race on, by the mode byte of a movement update (MODES in src/net/proto.ts). */
const KIND = { 1: 'board', 2: 'scooter', 3: 'bike', 8: 'car', 10: 'plane' };
/** The flying jobs, in the shape of JOBS. What they pay is for the whole job. Their stops are the legs in src/regions/pa/planes/jobs.ts, less the way home. */
const FLIGHTS = Object.fromEntries(AIR.map(j => [j.id, { at: j.board, each: j.pay, km: 0, need: 'plane', most: airStops(j).length }]));
/** The hikes that friends can walk together, in the shape of JOBS. */
const WALKS = Object.fromEntries(HIKES.map(h => [h.id, { at: [h.p[0], h.p[1]], each: 0, km: 0, need: 'foot', most: HIKE.most, len: h.len }]));
/** What a job of any sort asks for. */
const jobOf = g => (g.k === 'air' ? FLIGHTS : g.k === 'hike' ? WALKS : JOBS)[g.on];
/** For a flying job: how near the board to begin, m/s in the air (the referee's own limit for planes) and to reckon the time limit from, seconds to get into a plane and up, and how near a stop counts: anywhere on its runway, or through its ring with room for lag. A crate takes a while to come down, so for those the plane must have been over the spot, in the air, not long before. */
const BOARD = 80, AIRSPEED = 105, CRUISE = 48, CLIMB = 90, NEAR = { land: 800, ring: AIR_WIDE + 60 }, OVER = 400, FALL_MS = 180000, SEA = .96;
/** Metres from a checkpoint, from the finish and from the start line (when the count begins) that still count. */
export const WIDE = 40, FLAG = 12, LINE = 60;
/** After the first finisher the others have this long; the longest a race or a job can last; how long the result stays; how soon one player can open another; and how many can be going at once. */
export const LINGER_MS = 90000, RACE_MS = 20 * 60000, JOB_MS = 30 * 60000, SHOW_MS = 12000, AGAIN_MS = 8000, MOST = 12;
/** Nobody gets anywhere faster than this on wheels, in m/s: a little over the referee's own limit for a car. Going further than that at once was a teleport. */
const FASTEST = 45, JUMP = 60;

const pick = a => a[Math.floor(Math.random() * a.length)], gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Where a member is and on what, from their last update, or null when that isn't known. y and ground: how high, and whether it stands on something. kind is '' for anything that is neither on foot, nor on one of the four kinds of wheels, nor in a small plane: flying, a bus, swinging on gear, the secret car. */
export function where(m) { const s = m.state; if (!s) return null; const k = s[16]; return { x: s.readFloatLE(0), y: s.readFloatLE(4), z: s.readFloatLE(8), ground: !!(s[17] & 1), car: k === 8 ? s[14] : -1, kind: s[25] & 2 || k === 8 && s[14] === SECRET ? '' : k === 0 ? 'foot' : KIND[k] ?? '' }; }
const fits = (need, kind) => need === 'car' ? kind === 'car' : need === 'foot' ? kind === 'foot' : need === 'plane' ? kind === 'plane' : need === 'wheels' ? !!kind && kind !== 'foot' && kind !== 'plane' : !!kind && kind !== 'plane';

/** The stops of a job for n people. ground: something with at(x, z). */
export function stops(on, n, ground) {
  const f = AIR.find(j => j.id === on); if (f) return airStops(f).map(l => ({ ...l }));
  if (on === 'flowers') return [SPOT.veterans, SPOT.court, SPOT.salmon, ...n > 3 ? [SPOT.otter] : []]; if (on === 'parts') return [SPOT.sail, SPOT.hook]; if (on === 'ride') return mix([SPOT.court, SPOT.college, SPOT.park, SPOT.salmon]).slice(0, n);
  if (on === 'beach') {
    const L = [], sea = ground?.m?.lake ?? .96; for (let i = 0; i < 6000 && L.length < Math.min(24, 6 + n * 6); i++) { const x = 112 + Math.random() * 53, z = -182 + Math.random() * 46, y = ground?.at(x, z); if (y != null && y > sea + .35 && y < sea + 2.7 && !L.some(q => gap(q, { x, z }) < 4.5)) L.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, n: 'litter' }); } return L;
  }
  const L = [], H = mix(TOWN.houses), want = 1 + n * 2; for (const [x, z, wx, wz, st] of H) { if (L.length >= want) break; const s = { x, z, n: `a house on ${st}`, who: [wx, wz] }; if (!L.some(q => q.n === s.n || gap(q, s) < 150)) L.push(s); }
  const out = []; let at = { x: JOBS.pizza.at[0], z: JOBS.pizza.at[1] }; while (L.length) { L.sort((a, b) => gap(a, at) - gap(b, at)); at = L.shift(); out.push(at); } return out;
}

export class Crews {
  /** ground: heights, for litter on dry sand. */
  constructor(ground) { this.ground = ground; this.all = new Map(); this.ids = 0; /** Who is in which one, and when each player last opened one. */ this.of = new Map(); this.opened = new Map(); }
  mine(pid) { return this.all.get(this.of.get(pid)); }
  /** Someone begins a race or a job, which others can join for a while. p is where() of them. */
  open(pid, k, on, p, now) {
    const c = k === 'race' ? typeof on === 'string' && Object.hasOwn(TOWN.courses, on) && TOWN.courses[on] : k === 'job' && typeof on === 'string' && Object.hasOwn(JOBS, on) ? JOBS[on] : k === 'air' && typeof on === 'string' && Object.hasOwn(FLIGHTS, on) ? FLIGHTS[on] : k === 'hike' && typeof on === 'string' && Object.hasOwn(WALKS, on) && WALKS[on]; if (!c) return { ok: false, err: 'bad' };
    if (this.busy(pid)) return { ok: false, err: 'busy' }; if (!p) return { ok: false, err: 'far' }; const [x, z] = k === 'race' ? c[0] : c.at; if (!(Math.hypot(p.x - x, p.z - z) < (k === 'air' ? BOARD : 25))) return { ok: false, err: 'far' };
    if (k === 'race' ? !fits(AFOOT.includes(on) ? 'foot' : 'wheels', p.kind) : !(k === 'air' && p.kind === 'foot') && !fits(c.need, p.kind)) return { ok: false, err: 'kind' }; if (this.all.size >= MOST || now - (this.opened.get(pid) ?? -1e9) < AGAIN_MS) return { ok: false, err: 'slow' };
    this.leave(pid, now); this.opened.set(pid, now); const g = { id: ++this.ids, k, on, kind: k === 'race' ? p.kind : '', host: pid, phase: 'open', startAt: now + OPEN_MS, endAt: 0, n: 0, who: new Map(), stops: [], T: 0, km: 0, res: null }; this.all.set(g.id, g); this.put(g, pid); return { ok: true, id: g.id };
  }
  /** In something that isn't over yet. */
  busy(pid) { const g = this.mine(pid), r = g?.who.get(pid); return !!g && g.phase !== 'over' && !(g.k === 'race' && r.time); }
  put(g, pid) { const used = new Set([...g.who.values()].map(r => r.slot)); let slot = 0; while (used.has(slot)) slot++; g.who.set(pid, { slot, gate: 0, time: 0, done: 0, bumps: 0, at: null, v: 0, from: null }); this.of.set(pid, g.id); }
  /** A race can be joined until the count, a job for as long as it lasts, except the ride, where everybody has a passenger from the start. */
  join(pid, id, p, now) {
    const g = this.all.get(id); if (!g || !(g.phase === 'open' || g.phase === 'run' && g.k !== 'race' && g.on !== 'ride' && !(g.k === 'hike' && g.stops[1]?.done))) return { ok: false, err: 'gone' }; if (this.busy(pid)) return { ok: false, err: 'busy' }; if (g.who.size >= (g.k === 'race' ? FIELD : jobOf(g).most)) return { ok: false, err: 'full' };
    this.leave(pid, now); this.put(g, pid); if (g.phase === 'run') g.who.get(pid).from = p && { ...p, t: now }; return { ok: true, id: g.id };
  }
  /** Whoever opened it need not wait for the clock. A race needs someone to race against. */
  go(pid, now) { const g = this.mine(pid); if (!g || g.phase !== 'open' || g.host !== pid || g.k === 'race' && g.who.size < 2) return false; g.startAt = now; return true; }
  /** Out of it. True when there was something to leave. */
  leave(pid, now) {
    const g = this.mine(pid); if (!g) return false; const r = g.who.get(pid); this.of.delete(pid); g.who.delete(pid); if (g.host === pid) g.host = g.who.keys().next().value ?? '';
    if (!g.who.size) { this.all.delete(g.id); return true; } if (g.phase !== 'run' || g.k === 'race') return true; if (g.k === 'hike') { this.gather(g, now); return true; }
    g.helped += r.done ? 1 : 0; g.stops = g.stops.filter(s => s.done || s.by !== pid); if (g.stops.every(s => s.done)) this.settle(g, now); return true;
  }
  gone(pid, now) { this.opened.delete(pid); return this.leave(pid, now); }
  /** The stops are done: what each of those who helped is paid. An equal share, whoever did the most, plus a little for doing it together. */
  settle(g, now) {
    const L = [...g.who.values()], helpers = L.filter(r => r.done).length + g.helped, J = jobOf(g), bumps = L.reduce((a, r) => a + r.bumps, 0) / Math.max(1, helpers); const { base, tip } = pay(J.each, g.k === 'air' ? 1 : g.stops.length, J.km, g.km, (now - g.startAt) / 1000, g.T, bumps), share = helpers > 1 ? (1 + TEAM) / helpers : 1;
    g.res = { base: Math.round(base * share), tip: Math.round(tip * share), n: helpers, late: now - g.startAt > g.T * 1000 }; g.phase = 'over'; g.endAt = now + SHOW_MS;
  }
  /** A hike: the next place counts when everybody is there, or when most are and the others are taking very long. Whoever is there then has made it. The last one ends the hike. */
  gather(g, now) {
    const i = g.stops.findIndex(s => !s.done), s = g.stops[i]; if (!s) return false; const L = [...g.who.values()], in_ = L.filter(r => r.here === i), all = in_.length === L.length; if (!in_.length) { s.since = 0; return false; }
    s.since ||= now; if (!all && !(in_.length * 2 >= L.length && now - s.since > HIKE.wait * 1000)) return false; s.done = 'all'; for (const r of in_) r.done++;
    if (i === g.stops.length - 1) { const J = jobOf(g), base = HIKE.base + HIKE.km * J.len / 1000; g.res = { base: Math.round(base), tip: L.length > 1 ? Math.round(base * TEAM) : 0, n: L.length, late: false }; for (const r of L) if (r.done * 2 < g.stops.length) r.done = 0; g.phase = 'over'; g.endAt = now + SHOW_MS; } return true;
  }
  /** What a member has coming for the shared job they just did, once: exactly what settle() worked out. 0 without a share. For server/book.js. */
  wage(pid, on) { const g = this.mine(pid), r = g?.who.get(pid); if (!g?.res || g.on !== on || !r.done || r.paid) return 0; r.paid = true; return g.res.base + g.res.tip; }
  /** The count is over, or the wait for a job. seen(pid) gives where() of a member. */
  begin(g, now, seen) {
    g.phase = 'run'; g.n = g.who.size; g.helped = 0; for (const [pid, r] of g.who) { const p = seen(pid); r.at = p && { ...p, t: now }; r.from = p && { ...p, t: now }; } if (g.k === 'race') { g.startAt = Math.min(g.startAt, now); g.endAt = g.startAt + RACE_MS; return; }
    if (g.k === 'hike') { g.startAt = now; g.endAt = now + HIKE.ms; g.stops = rests(g.on, HIKE.rests).map((q, i) => ({ ...q, n: `Stop ${i} of ${HIKE.rests - 1}`, k: 'rest', done: i ? '' : 'all', by: '' })); return; } g.startAt = now; g.endAt = now + JOB_MS; const J = jobOf(g), who = [...g.who.keys()]; g.stops = stops(g.on, g.n, this.ground).map((s, i) => ({ ...s, done: '', by: g.on === 'ride' ? who[i] : '' })); if (!g.stops.length) { this.end(g); return; }
    if (g.k === 'air') { const b = { x: J.at[0], z: J.at[1] }; let l = 0, q = b; for (const s of g.stops) { l += gap(q, s); q = s; } g.km = l / 1000; g.T = Math.round(Math.max(l / CRUISE / g.n, ...g.stops.map(s => gap(s, b) / CRUISE + (s.wait ?? 0))) + CLIMB + g.stops.length * 30); return; }
    // the time limit: the way along all the stops shared out, or the way to the furthest, at the pace of the slowest of them
    const at = { x: J.at[0], z: J.at[1] }, far = Math.max(...g.stops.map(s => gap(s, at))) * 1.4; let l = 0, q = at; for (const s of g.stops) { l += gap(q, s) * (J.need === 'foot' ? 1 : 1.4); q = g.on === 'ride' ? at : s; } g.km = l / 1000;
    const pace = J.need === 'foot' ? 3 : Math.min(...who.map(p => PACE[seen(p)?.kind] ?? PACE.foot)); g.T = Math.round(Math.max(l / g.n, far) / pace + SLACK + g.stops.length * 5);
  }
  end(g) { for (const p of g.who.keys()) this.of.delete(p); this.all.delete(g.id); }
  /** A member's update. True when they passed a checkpoint, finished or are out. */
  move(pid, p, now) {
    const g = this.mine(pid); if (!g || g.phase !== 'run') return false; const r = g.who.get(pid), was = r.at, dt = was ? Math.max(0, now - was.t) / 1000 : 0, d = was ? gap(was, p) : 0; r.at = { ...p, t: now }; if (was) r.v = d / Math.max(.05, dt); if (g.k === 'air' && p.kind === 'plane' && !p.ground) g.stops.forEach((s, i) => { if (s.k === 'drop' && gap(p, s) < OVER) (r.over ??= {})[i] = now; }); if (g.k === 'hike') {
      // on foot and at the next place, without having jumped there
      if (was && d > JUMP + 12 * dt) r.lost = now; const i = g.stops.findIndex(q => !q.done), s = g.stops[i], old = r.here; r.here = s && p.kind === 'foot' && gap(p, s) < HIKE.near && now - (r.lost ?? -1e9) > 20000 ? i : -1; return this.gather(g, now) || r.here !== old;
    }
    if (g.k !== 'race' || r.time) return false;
    // getting off, changing wheels or a teleport takes the player out
    if (p.kind !== g.kind || was && d > JUMP + FASTEST * dt) { this.leave(pid, now); return true; }
    // checkpoints count in order. Only after a gap in the updates (lag) may some be missing, no more than could have been driven past in that time
    const C = TOWN.courses[g.on], miss = Math.floor(dt * FASTEST / GATE); for (let k = 0; k <= miss; k++) { const i = r.gate + 1 + k, c = C[i]; if (!c) break; if (Math.hypot(p.x - c[0], p.z - c[1]) > (i === C.length - 1 ? FLAG : WIDE)) continue; r.gate = i; if (i === C.length - 1) { r.time = now - g.startAt; g.endAt = Math.min(g.endAt, now + LINGER_MS); } return true; } return false;
  }
  /** Someone says they are done at stop i. Their last known place must be there, standing still, on what the job asks for, and they must have had the time to get there from the last place that counted. */
  hand(pid, i, now) {
    const g = this.mine(pid); if (!g || g.k === 'race' || g.k === 'hike' || g.phase !== 'run' || !Number.isInteger(i)) return false; const s = g.stops[i], r = g.who.get(pid), p = r.at, J = jobOf(g); if (!s || s.done || s.by && s.by !== pid || !p || !fits(J.need, p.kind)) return false; const bag = g.on === 'beach';
    if (g.k === 'air') { if (s.k === 'drop' ? !(now - r.over?.[i] < FALL_MS) : gap(p, s) > NEAR[s.k] || s.k === 'land' && (!p.ground || r.v > 5) || s.k === 'ring' && (p.ground || Math.abs(p.y - SEA - s.h) > AIR_TALL + 40)) return false; } else if (gap(p, s) > (bag ? BAG + 2.5 : RING + 3) || !bag && r.v > 5) return false;
    r.from ??= { ...p, t: now }; if (gap(r.from, p) > JUMP + (g.k === 'air' ? AIRSPEED : FASTEST) * (now - r.from.t) / 1000) return false;
    r.from = { ...p, t: now }; s.done = pid; r.done++; if (g.stops.every(q => q.done)) this.settle(g, now); return true;
  }
  /** The passenger felt that. Only ever costs the tip. */
  bump(pid) { const g = this.mine(pid); if (!g || g.on !== 'ride' && g.k !== 'air' || g.phase !== 'run') return false; const r = g.who.get(pid); if (r.bumps < 20) r.bumps++; return true; }
  /** Moves everything on by the clock. seen(pid) gives where() of a member. True when something changed. */
  tick(now, seen) {
    let changed = false; for (const g of [...this.all.values()]) {
      if (g.phase === 'open' && now >= g.startAt) {
        changed = true; if (g.k !== 'race') { this.begin(g, now, seen); continue; }
        // only those at the line on the right wheels race; the rest are left behind, and one alone has no race
        const [x, z] = TOWN.courses[g.on][0]; for (const pid of [...g.who.keys()]) { const p = seen(pid); if (!p || p.kind !== g.kind || Math.hypot(p.x - x, p.z - z) > LINE) this.leave(pid, now); }
        if (g.who.size < 2) { this.end(g); continue; } [...g.who.values()].sort((a, b) => a.slot - b.slot).forEach((r, i) => { r.slot = i; }); g.phase = 'count'; g.startAt = now + COUNT_MS;
      } else if (g.phase === 'count' && now >= g.startAt) { changed = true; this.begin(g, now, seen); }
      else if (g.phase === 'run' && g.k === 'hike' && this.gather(g, now)) changed = true;
      else if (g.phase === 'run' && (now >= g.endAt || g.k === 'race' && [...g.who.values()].every(r => r.time))) { changed = true; g.phase = 'over'; g.endAt = now + SHOW_MS; }
      else if (g.phase === 'over' && now >= g.endAt) { changed = true; this.end(g); }
    } return changed;
  }
  /** What one player is told: their own, and the others that nobody they are apart from is in. shut(pid) says who that is. */
  view(pid, shut = () => false) {
    const own = this.of.get(pid); return [...this.all.values()].filter(g => g.id === own || ![...g.who.keys()].some(shut)).map(g => ({ id: g.id, k: g.k, on: g.on, kind: g.kind, host: g.host, phase: g.phase, startAt: g.startAt, n: g.n, T: g.T, res: g.res, who: [...g.who].map(([p, r]) => ({ pid: p, slot: r.slot, gate: r.gate, time: r.time, done: r.done, ...g.k === 'hike' ? { here: r.here >= 0 && r.here === g.stops.findIndex(s => !s.done) } : {} })), stops: g.id === own ? g.stops : [] }));
  }
}
/** One request from member m on room c. apart(a, b) says whether either has blocked the other. Returns the answer; `changed` tells the caller to send everyone the new state. */
export function together(c, m, d, apart, now) {
  const C = c.crews; if (!isObj(d)) return [{ ok: false }, false]; const no = [{ ok: false }, false], ans = r => [r, r.ok];
  if (d.op === 'state') return [{ ok: true, list: C.view(m.pid, p => { const o = c.members.get(p); return !!o && o !== m && apart(m, o); }) }, false];
  if (d.op === 'open') return ans(C.open(m.pid, d.k, d.on, where(m), now));
  if (d.op === 'join') { const g = Number.isInteger(d.id) && C.all.get(d.id); if (!g || [...g.who.keys()].some(p => { const o = c.members.get(p); return o && apart(m, o); })) return [{ ok: false, err: 'gone' }, false]; return ans(C.join(m.pid, d.id, where(m), now)); }
  if (d.op === 'go') { const ok = C.go(m.pid, now); return [{ ok }, ok]; } if (d.op === 'quit') return [{ ok: true }, C.leave(m.pid, now)];
  if (d.op === 'hand') { const ok = C.hand(m.pid, d.i, now); return [{ ok }, ok]; } if (d.op === 'bump') return [{ ok: C.bump(m.pid) }, false];
  return no;
}
