// PA-Vacation: the server's own record of what a player who is online owns and has done: money, XP, belongings, home, shop and progress. One for each player, shared by both maps.
// The browser shows it and asks for changes ("acts"); nothing it says about its own totals is ever believed, and a save on the player's computer is never read in. Solo play does not come here.
//
// Three sorts of acts:
//  - what the server can work out itself (prices, fish, crab pots, rent, furniture, the shop, beach finds, postcards, skills, the day's jobs): it does, with the game's own formulas (rules.gen.js);
//  - what only the browser saw (a delivery made, a race won, a photo taken): the server takes its word within limits: EARN below, checked against where the player really was;
//  - notes: how far a story is, which places were seen. Kept so that they are there next time, but worth nothing by themselves: whether something was already paid is kept apart, in `_`.
//
// New ways to earn: give G.econ.money and G.econ.xp a source name as their third and second argument, and add a line for it to EARN. Without one they fall under 'other', which is small.
import * as R from './rules.gen.js';
import { ground } from './ground.js';
import { EACH, ELSEWHERE, FIRST, GOODS, HERE, LAST, LOOKS, STANDS, TABLES, cleanHome } from './market.js';
import { SOLO, done, flown, follow, raced } from './trail.js';
import { Bucket, cut, isObj } from './validate.js';
import { FIELD as PAINT } from './paint.js';
import { LOT as BASH } from './bash.js';
import { BOUNTY, TICKET, TICKETS } from './fares.js';

/** What a browser is sent. `_`, the server's own notes on what was paid when, stays here. */
const SHOWN = ['money', 'xp', 'wallet', 'firsts', 'owned', 'worn', 'carPaint', 'kennel', 'pet', 'bag', 'found', 'trade', 'stats'];
/** Progress that pays, and so is only ever counted here. Must match OURS in src/net/book.ts. */
export const OURS = /^(sk|td|bf|gt):|^(homes|shop|catch\$|fished|jigsaws)$/;
/** Most a player's notes may come to, in bytes. Real ones stay under a few thousand, and every change is sent back whole. */
export const NOTES = 32000;
/** Written down within a second: these moved money and things at once, and should not be lost if the server falls over. */
const SOON = new Set(['up', 'down', 'order', 'crate', 'back', 'open', 'rent', 'own', 'week', 'piece', 'rod', 'pot', 'buy', 'paint', 'sell']);
const NEAR = 8, MAX = 1e9, SAVE_MS = 10000, DAY_CASH = 'cash';

/** The townspeople who have a name (src/regions/pa/folk/cast.ts). */
const FOLK = ['hazel', 'bram', 'mabel', 'desmond', 'ines', 'winslow', 'greta', 'rufus', 'yolanda', 'clement', 'bea', 'otto', 'priscilla', 'hollis', 'vera', 'teo', 'simone', 'percy', 'noreen', 'jasper'];
/** The odd things hidden around town (src/regions/pa/eggs/list.ts). */
const ODD = ['duck', 'knock', 'troll', 'phone', 'gnome', 'serpent', 'tall', 'mail', 'chair', 'bell', 'gull', 'snowman'];
/** Where the ice rink and the New Year's dip are (src/regions/pa/events/), and how near someone has to be to be paid for them. */
export const COLD = { ice: [-191.3, -247.5, 60], dip: [151, -173, 60] };
/** The most that one report of something only the browser saw may bring. cash, xp: each time. day: times a day. cashDay: the same for money alone. allDay: money a day from all its names together. gap: seconds between two. once: only ever once. in: the source has a name after the colon, one of these. at: the player has to be there. */
export const EARN = {
  caper: { cash: 250, once: true }, dot: { cash: 50, once: true }, hush: { cash: 60, once: true }, light: { cash: 500, once: true }, tale: { cash: 220, once: true, in: ['hogback', 'strongbox', 'elwha'] }, tales: { cash: 400, once: true, if: b => EARN.tale.in.every(t => b._.once['tale:' + t]) },
  egg: { cash: 40, once: true, in: ODD, at: (m, id) => id === 'gull' ? byWater(m) : R.EGG_AT[id].some(q => near(m, ...q)) }, eggs: { cash: 600, once: true, if: b => ODD.every(id => b._.once['egg:' + id]) },
  whole: { cash: 600, once: true, in: ['hikes', 'animals', 'views', 'orcas', 'pools', 'birds', 'fish'], if: (b, id) => id === 'fish' ? R.ALL_FISH.every(f => b.trade.best[f.id]) : id !== 'birds' || Object.keys(R.ROOSTS).every(k => b._.once['bird:' + k]) },
  bird: { cash: 60, once: true, in: Object.keys(R.ROOSTS), at: (m, id) => R.ROOSTS[id].some(q => near(m, q[0], q[1], 170)) }, ev: { cash: 150, xp: 90, day: 8, cashDay: 7, allDay: 16, gap: 5, in: ['crab', 'fourth', 'salmon', 'snow', 'fair'] }, cold: { cash: 60, xp: 75, day: 6, cashDay: 3, gap: 5, in: Object.keys(COLD), at: (m, id) => near(m, ...COLD[id]) }, crow: { cash: 1, day: 60, gap: 40 }, paint: { cash: 60, xp: 60, day: 12, gap: 100, at: m => near(m, PAINT.x, PAINT.z, 90) },
  guide: { cash: 75, xp: 35, day: 60 }, gull: { xp: 15, day: 12, gap: 60 }, folk: { xp: 10, day: 1, in: FOLK }, present: { cash: 60, once: true, in: FOLK, if: (b, id) => (b._.folk?.[id] ?? 0) >= 4 }, other: { cash: 40, xp: 40, day: 10, gap: 5 },
  bash: { xp: 60, day: 24, gap: 5, at: m => near(m, BASH.x, BASH.z, 60) }, // the van bash (src/regions/pa/bash/): it costs money and pays none
  getaway: { xp: 30, day: 10, gap: 60 }, // shaking off the police (src/regions/pa/police/papd.ts)
};
/** The same for things paid from the tables of first and later times (XP and PAY in econ.data.ts). What is not here belongs to the campus and pays nothing. */
const REWARD = { place: { day: 80 }, trick: { day: 400 }, race: { day: 30, gap: 40 }, raceWin: { day: 30, gap: 40 }, job: { day: 60, gap: 15 }, chessWin: { day: 8, gap: 60 }, chessDraw: { day: 8, gap: 60 }, chessLoss: { day: 8, gap: 30 }, mogWin: { day: 8, gap: 60 }, mogLoss: { day: 8, gap: 30 }, help: { day: 10, gap: 20 } };

const no = err => ({ ok: false, err }), num = v => Number.isFinite(v), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, r1 = v => Math.round(v * 10) / 10;
const text = (v, n = 60) => typeof v === 'string' ? cut(v.replace(/[<>\p{C}]/gu, ''), n) : '';
const give = (o, k, n) => { const v = (o[k] ?? 0) + n; if (v > 0) o[k] = v; else delete o[k]; };
export const fresh = () => ({ v: 1, money: R.START_MONEY, xp: 0, wallet: [], firsts: [], owned: [], worn: [], carPaint: {}, kennel: [], pet: null, bag: [], found: [], stats: {}, trade: R.mend(), _: { once: {}, day: 0, n: {}, last: {} } });
/** Fills in whatever an older record lacks. */
const whole = o => { const f = fresh(), b = { ...f, ...o, _: { ...f._, ...o._ } }; b.trade = R.mend(b.trade); return b; };
export const dayOf = ms => R.realClock(ms, 'America/Los_Angeles').day;

// ---------------- money, XP and limits
function cash(b, d, why, now) { d = Math.round(d); if (!d) return; b.money = Math.max(0, Math.min(MAX, b.money + d)); b.wallet.unshift({ d, why: text(why), t: now }); b.wallet.length = Math.min(40, b.wallet.length); }
const xp = (b, n) => { b.xp = Math.min(MAX, b.xp + Math.max(0, Math.round(n))); };
const pay = (b, n, why, now) => { if (b.money < n) return false; cash(b, -n, why, now); return true; };
/** Has key k been used less than `day` times today and not within `gap` seconds? Counts it when so. */
function may(b, k, { day = Infinity, gap = 0, once }, now) {
  const L = b._; if (once) { if (L.once[k]) return false; L.once[k] = now; return true; }
  if ((L.n[k] ?? 0) >= day || now - (L.last[k] ?? 0) < gap * 1000 - 250) return false; L.n[k] = (L.n[k] ?? 0) + 1; if (gap) L.last[k] = now; return true;
}
const first = (b, k) => { if (b.firsts.includes(k)) return false; if (b.firsts.length < 3000) b.firsts.push(k); return true; };

// ---------------- skills and the day
/** The day's three jobs, after any swap. */
const three = (b, day) => { const all = R.errands(day), s = (b.stats['td:swap'] ?? 0) - 1; return [0, 1, 2].map(i => i === s ? all[3] : all[i]); };
/** A new day in Port Angeles: fresh jobs, fresh finds on the beach, and the day's limits start again. */
function turn(b, now) {
  const d = dayOf(now), s = b.stats; if (b._.day !== d) { b._.day = d; b._.n = {}; for (const [k, t] of Object.entries(b._.last)) if (now - t > 864e5) delete b._.last[k]; }
  if (s['td:day'] !== d) { for (const k of ['0', '1', '2', 'done', 'swap']) s['td:' + k] = 0; s['td:day'] = d; } if (s['bf:day'] !== d) { s['bf:day'] = d; s['bf:bits'] = 0; } return d;
}
function job(b, i, n, now) {
  const s = b.stats, e = three(b, s['td:day'])[i]; if (!e || (s['td:done'] ?? 0) & 1 << i) return; s['td:' + i] = Math.min(e.need, (s['td:' + i] ?? 0) + n); if (s['td:' + i] < e.need) return;
  s['td:done'] = (s['td:done'] ?? 0) | 1 << i; cash(b, R.EACH.cash, `Today: ${e.t}`, now); xp(b, R.EACH.xp); if (s['td:done'] !== 7) return; s['td:stamps'] = (s['td:stamps'] ?? 0) + 1; if (s['td:stamps'] % R.STAMPS === 0) cash(b, R.CARD, 'A full card of stamps', now);
}
/** Something was done: teaches skills and counts for the day's jobs, as did() in src/regions/pa/life/life.ts. */
function did(b, k, n, now) {
  if (!(n > 0)) return; for (const q of R.SKILLS) if (q.by[k]) {
    const id = 'sk:' + q.id, was = R.levelAt(b.stats[id] ?? 0); b.stats[id] = (b.stats[id] ?? 0) + n * q.by[k]; const l = R.levelAt(b.stats[id]); if (l === was) continue;
    let c = 0; for (let i = was + 1; i <= l; i++) { const p = R.skillPay(i); c += p.cash; xp(b, p.xp); } cash(b, c, `${q.n} level ${l}`, now);
  } three(b, b.stats['td:day']).forEach((e, i) => { if (e.k === k) job(b, i, n, now); });
}

// ---------------- where the player is, from the checked movement (server/move.js)
const at = m => m.state ? [m.state.readFloatLE(0), m.state.readFloatLE(8)] : null, near = (m, x, z, r = NEAR) => { const p = at(m); return !!p && Math.hypot(p[0] - x, p[1] - z) < r; };
/** Water within a few steps of a player in Port Angeles. */
const byWater = m => { const p = at(m), g = ground('pa'); return !!p && [12, 28, 45, R.EGG_WATER].some(r => Array.from({ length: 12 }, (_, i) => i * Math.PI / 6).some(a => g.depth(p[0] + Math.sin(a) * r, p[1] + Math.cos(a) * r) > 0)); };
const DRIVING = 8, HOW = { 0: 'foot', 1: 'ride', 2: 'ride', 3: 'ride', 8: 'drive' }, went = m => m.went ??= { foot: 0, ride: 0, drive: 0, all: 0, from: {} };
/** Counts the metres of an accepted movement. Called before m.state becomes q. */
/** The mode of somebody under a parachute. */ const GLIDE = 6;
export function moved(m, q) { follow(m, q); if (q[16] === GLIDE) m.glided = Date.now(); const p = at(m); if (!p) return; const d = Math.hypot(q.readFloatLE(0) - p[0], q.readFloatLE(8) - p[1]), w = went(m), k = HOW[q[16]]; if (d > 60) return; w.all += d; if (k) w[k] += d; }
/** Metres since this was last asked for k. */
const since = (m, k) => { const w = went(m), d = w.all - (w.from[k] ?? 0); w.from[k] = w.all; return d; };
/** Named places of a map, from its own data: name to spots. Null when the data is not there. */
const places = new Map(); const spots = region => { let p = places.get(region); if (p === undefined) { const L = ground(region).m?.places; places.set(region, p = L ? L.reduce((o, q) => o.set(q.n, [...o.get(q.n) ?? [], q]), new Map()) : null); } return p; };

// ---------------- the shop on the pier
/** Works out what the town has bought from a table up to now. */
function sold(b, now, boost = 1) { const S = b.trade.shop, L = R.sell(S, now, dayOf(now), boost), n = L.reduce((a, q) => a + q.n, 0), usd = L.reduce((a, q) => a + q.n * q.p, 0); if (n) cash(b, usd, `The ${FIRST[S.name[0]]} ${LAST[S.name[1]]}, ${n} sold`, now); if (R.over(S, now)) S.open = 0; return { n, usd }; }
/** Lays out a table as asked, out of what is really there: anything taken off goes to the back room. */
function shelf(b, d) {
  const S = b.trade.shop, B = b.trade.store, { kinds, most } = STANDS[S.lvl]; if (!Array.isArray(d.name) || !int(d.name[0], 0, FIRST.length - 1) || !int(d.name[1], 0, LAST.length - 1) || !Array.isArray(d.items) || d.items.length > kinds) return false; const seen = new Set();
  for (const q of d.items) { if (!isObj(q) || typeof q.k !== 'string' || !Object.hasOwn(GOODS, q.k) || seen.has(q.k) || !int(q.n, 0, most) || !int(q.p, 1, GOODS[q.k].f * 3)) return false; seen.add(q.k); }
  const was = new Map(S.items.map(q => [q.k, q])); for (const q of S.items) give(B, q.k, q.n); S.name = [d.name[0], d.name[1]]; S.items = d.items.map(q => { const n = Math.min(q.n, B[q.k] ?? 0); give(B, q.k, -n); return { k: q.k, n, p: q.p, c: was.get(q.k)?.c ?? 0 }; }); return true;
}
/** Rearranges a home. Every piece has to come from the room as it was, the storage or the back room. */
function home(b, v) {
  const t = b.trade, h = t.home, w = cleanHome(v); if (!h || !w || w.unit !== h.unit || w.wall >= R.WALLS.length || w.floor >= R.FLOORS.length || w.items.some(q => q.c >= R.DYES.length)) return false; const u = R.HOMES[h.unit], had = {}, want = {}; for (const q of h.items) give(had, q.k, 1); for (const q of w.items) give(want, q.k, 1);
  for (const k in want) if (!Object.hasOwn(R.PIECES, k) || want[k] > (had[k] ?? 0) + (t.have[k] ?? 0) + (t.store[k] ?? 0)) return false;
  if (w.items.some((q, i) => Math.abs(q.x) > u.w / 2 || Math.abs(q.z) > u.d / 2 || !R.fits(u, q, w.items.filter((_, j) => j !== i)))) return false;
  for (const k of new Set([...Object.keys(had), ...Object.keys(want)])) { let n = (want[k] ?? 0) - (had[k] ?? 0); if (n > 0) { const a = Math.min(n, t.have[k] ?? 0); give(t.have, k, -a); give(t.store, k, a - n); } else if (n < 0) give(t.have, k, -n); }
  Object.assign(h, { wall: w.wall, floor: w.floor, open: w.open, items: w.items }); return true;
}

/** Moves into a home, for a week or for good. What stood in the old one goes into storage. */
function move(b, m, d, now, buy) {
  const t = b.trade, u = R.HOMES[d.i], old = t.home; if (!u || old?.unit === d.i && old.until > now) return no('no'); if (!near(m, u.door[0], u.door[1], 12)) return no('far'); if (!pay(b, buy ? u.usd : u.rent, buy ? `Bought ${u.n}` : `A week at ${u.n}`, now)) return no('poor'); if (R.owns(old)) cash(b, Math.round(R.HOMES[old.unit].usd * R.BACK), `Sold ${R.HOMES[old.unit].n}`, now); if (old) for (const q of old.items) give(t.have, q.k, 1);
  t.home = { unit: d.i, until: buy ? R.FOREVER : now + R.WEEK, wall: 0, floor: 0, open: false, items: [] }; if (!b.stats.homes) { xp(b, 80); give(t.have, 'bed', 1); give(t.have, 'chair', 1); } b.stats.homes = (b.stats.homes ?? 0) + 1;
}

// ---------------- what may be asked. b: the record. m: the member. d: the request. Each returns an answer, or nothing for a plain yes.
const spot = (m, d) => { const s = R.SPOTS.find(q => q.id === d.s); return s && near(m, s.x, s.z, 12) ? s : null; }, land = (b, f, lb) => { const t = b.trade, o = t.fish[f.id] ??= { n: 0, lb: 0 }; o.n++; o.lb = r1(o.lb + lb); };
/** Open water a pot can lie in, for someone out there in a boat (src/regions/pa/boats/pots.ts): where, and how many crabs it holds. The buoy is a little way from the boat, and what the server saw is a moment old. */
const SEA_NEAR = R.SEA_POT.reach + 12, sea = (m, d) => { const p = typeof d.s === 'string' ? R.potPlace(d.s) : null; if (!p || m.state?.[16] !== DRIVING || !near(m, ...p, SEA_NEAR)) return null; const deep = ground('pa').depth(...p); return deep !== null && deep >= R.SEA_POT.least - .5 ? { id: d.s, x: p[0], z: p[1], full: R.holds(deep) } : null; };
const PA = {
  /** Metres covered, photos and time in company, as counted by the browser, held to what the server saw. */
  did(b, m, d, now, c) {
    const w = went(m), q = isObj(d.k) ? d.k : {}, sec = Math.min(60, (now - (m.didAt ?? now - 6000)) / 1000 + 1); m.didAt = now;
    for (const k of ['foot', 'ride', 'drive']) if (num(q[k]) && q[k] > 0) { const n = Math.min(q[k], Math.max(0, w[k] * 1.02)); w[k] = Math.max(0, w[k] - n); did(b, k, n, now); }
    if (q.photo > 0 && may(b, 'photo', { day: 120, gap: 3 }, now)) did(b, 'photo', 1, now);
    if (num(q.pals) && q.pals > 0) { const p = at(m), g = R.gathering(now), hi = p && (g.on && near(m, g.p.x, g.p.z, R.GATHER_NEAR + NEAR) || [...c.members.values()].some(o => o !== m && o.socket && near(o, p[0], p[1], 40))); if (hi) did(b, 'pals', Math.min(q.pals, sec), now); }
  },
  /** Dropping by the place the day asks for. */
  today(b, m, d, now) { three(b, b.stats['td:day']).forEach((e, i) => { if (e.at && near(m, e.at.x, e.at.z, 40)) job(b, i, 1, now); }); },
  swap(b, m, d) { const s = b.stats; if (!int(d.i, 0, 2) || s['td:swap'] || (s['td:done'] ?? 0) & 1 << d.i) return no('no'); s['td:swap'] = d.i + 1; s['td:' + d.i] = 0; },
  gather(b, m, d, now) { const g = R.gathering(now), s = b.stats; if (!g.on || s['gt:last'] === g.no || !near(m, g.p.x, g.p.z, R.GATHER_NEAR + NEAR) || m.party?.no !== g.no || m.party.n < R.GATHER_STAY - 20) return no('early'); s['gt:last'] = g.no; s['gt:n'] = (s['gt:n'] ?? 0) + 1; cash(b, R.GATHER_PAY, g.p.n, now); xp(b, R.GATHER_XP); },
  find(b, m, d, now) {
    const s = b.stats, f = R.findsOn(s['bf:day'])[d.i]; if (!f || (s['bf:bits'] ?? 0) & 1 << f.i || !near(m, f.x, f.z)) return no('gone'); const k = R.findKind(s['bf:day'], f.i, R.levelAt(s['sk:beach'] ?? 0)), n = 'bf:n:' + k.id, one = !s[n]; s['bf:bits'] = (s['bf:bits'] ?? 0) | 1 << f.i; s[n] = (s[n] ?? 0) + 1;
    cash(b, R.FIND_PAY[k.r], k.n, now); xp(b, R.FIND_XP[k.r] * (one ? 2 : 1)); did(b, 'find', 1, now); if (one && R.FIND_KINDS.every(q => s['bf:n:' + q.id])) cash(b, R.FIND_SET, 'Every kind of beach find', now);
  },
  sight(b, m, d, now) {
    const s = R.SIGHTS.find(q => q.id === d.id); if (!s || b.found.includes('s:' + s.id) || !near(m, s.x, s.z, 30)) return no('far'); b.found.push('s:' + s.id); if (first(b, 'place:' + s.n)) xp(b, R.XP.place[0]);
    if (R.SIGHTS.every(q => b.found.includes('s:' + q.id))) cash(b, R.SIGHTS_BONUS, 'Every postcard in Port Angeles', now);
  },
  // fishing: the server decides what bites, once the line has been out long enough
  cast(b, m, d, now) { const s = spot(m, d); m.line = s ? { s, at: now } : null; if (!s) return no('far'); },
  bite(b, m, d, now) { const L = m.line; if (!L || L.f || now - L.at < 3000) return no('early'); const month = new Date((dayOf(now) + 4) * 864e5).getUTCMonth() + 1; L.f = R.bite(L.s.w, { month, night: d.n === true }, b.trade.rod); L.lb = R.weigh(L.f); L.at = now; return { ok: true, r: { f: L.f.id, lb: L.lb } }; },
  land(b, m, d, now) { const L = m.line; m.line = null; if (!L?.f || now - L.at < 2000 || !near(m, L.s.x, L.s.z, 14)) return no('gone'); const t = b.trade, one = !t.best[L.f.id]; if (L.lb > (t.best[L.f.id] ?? 0)) t.best[L.f.id] = L.lb; if (L.f.usd) land(b, L.f, L.lb); b.stats.fished = (b.stats.fished ?? 0) + 1; xp(b, one ? 25 : 6); did(b, 'fish', 1, now); },
  sink(b, m, d, now) { const t = b.trade, s = spot(m, d) ?? sea(m, d); if (!s) return no('far'); if (t.out.length >= t.pots || s.full && t.out.some(o => { const p = R.potPlace(o.at); return p && Math.hypot(p[0] - s.x, p[1] - s.z) < R.SEA_POT.apart - 3; })) return no('no'); if (!pay(b, R.POT.bait, 'Crab bait', now)) return no('poor'); t.out.push({ at: s.id, t: now }); },
  haul(b, m, d, now) { const t = b.trade, s = spot(m, d) ?? sea(m, d); if (!s) return no('far'); const up = t.out.filter(o => o.at === s.id && now - o.t >= R.POT.least * 6e4); if (!up.length) return no('early'); t.out = t.out.filter(o => !up.includes(o)); const L = up.flatMap(o => R.haul((now - o.t) / 6e4, Math.floor(o.t / 1000), s.full)); for (const { f, lb } of L) { land(b, f, lb); if (lb > (t.best[f.id] ?? 0)) t.best[f.id] = lb; } xp(b, 4 * L.length); did(b, 'fish', L.length, now); },
  // the pier
  sell(b, m, d, now) { if (!near(m, ...R.BUYER, 12)) return no('far'); const t = b.trade, L = Object.entries(t.fish); if (!L.length) return no('no'); const day = dayOf(now), v = Math.round(L.reduce((a, [id, q]) => a + q.lb * R.price(id, day), 0)), lb = L.reduce((a, [, q]) => a + q.lb, 0); t.fish = {}; cash(b, Math.max(1, v), `Sold ${r1(lb)} lb of catch at City Pier`, now); b.stats.catch$ = (b.stats.catch$ ?? 0) + v; },
  cook(b, m, d) { if (!near(m, ...R.BUYER, 12)) return no('far'); const t = b.trade, ids = Object.keys(t.fish).filter(id => R.kind(id)?.make === d.g), n = ids.length ? R.makes(ids[0], ids.reduce((a, id) => a + t.fish[id].lb, 0))[1] : 0; if (!n) return no('no'); for (const id of ids) delete t.fish[id]; give(t.store, d.g, n); },
  rod(b, m, d, now) { const r = R.RODS[b.trade.rod + 1]; if (!r) return no('no'); if (!near(m, ...TABLES[0], 12)) return no('far'); if (!pay(b, r.usd, r.n, now)) return no('poor'); b.trade.rod++; },
  pot(b, m, d, now) { if (b.trade.pots >= R.POT.own) return no('no'); if (!near(m, ...TABLES[0], 12)) return no('far'); if (!pay(b, R.POT.usd, 'Crab pot', now)) return no('poor'); b.trade.pots++; },
  crate(b, m, d, now) { const g = typeof d.k === 'string' && Object.hasOwn(GOODS, d.k) && GOODS[d.k]; if (!g?.w || (g.lvl ?? 0) > b.trade.shop.lvl) return no('no'); if (!near(m, ...TABLES[0], 12)) return no('far'); const n = R.crate(d.k); if (!pay(b, g.w * n, `Crate of ${g.n.toLowerCase()}`, now)) return no('poor'); give(b.trade.store, d.k, n); },
  /** Hands goods back to the supply stand for what they cost there. */
  back(b, m, d, now) { const g = typeof d.k === 'string' && Object.hasOwn(GOODS, d.k) && GOODS[d.k], S = b.trade.store; if (!g?.w || !int(d.n, 1, 9999)) return no('no'); if (!near(m, ...TABLES[0], 12)) return no('far'); const n = Math.min(d.n, S[d.k] ?? 0); if (!n) return no('no'); give(S, d.k, -n); cash(b, g.w * n, `${n} × ${g.n.toLowerCase()}, handed back`, now); return { ok: true, r: { n } }; },
  shelf(b, m, d) { if (!shelf(b, d)) return no('bad'); },
  open(b, m, d, now) { const S = b.trade.shop; if (S.open) return no('no'); if (!near(m, ...TABLES[3], HERE)) return no('far'); if (!shelf(b, d) || !S.items.some(q => q.n)) return no('no'); if (!S.lvl && !pay(b, R.FEE, 'A table at the pier market', now)) return no('poor'); S.open = S.seen = now; S.sold = S.took = 0; for (const q of S.items) q.c = 0; if (!b.stats.shop) xp(b, 50); b.stats.shop = (b.stats.shop ?? 0) + 1; },
  // a stand of their own (src/regions/pa/trade/stand.ts). Asking twice, because an answer was lost on the way, neither pays nor refunds twice.
  up(b, m, d, now) { const S = b.trade.shop, L = STANDS[d.to]; if (!int(d.to, 1, STANDS.length - 1)) return no('bad'); if (S.lvl >= d.to) return; if (S.lvl !== d.to - 1) return no('no'); if (!near(m, ...TABLES[3], HERE)) return no('far'); if (!pay(b, L.usd, `${L.n}, yours for good`, now)) return no('poor'); R.grow(S, now); },
  down(b, m, d, now) { const S = b.trade.shop; if (!int(d.from, 1, STANDS.length - 1)) return no('bad'); if (S.lvl < d.from) return; if (S.lvl !== d.from) return no('no'); cash(b, R.refund(S, now), `${STANDS[S.lvl].n}, given back`, now); R.shrink(S, b.trade.store); },
  look(b, m, d) { if (!Array.isArray(d.look) || d.look.length !== LOOKS.length || !d.look.every((v, i) => int(v, 0, LOOKS[i] - 1))) return no('bad'); b.trade.shop.look = [...d.look]; },
  /** The day's big order. */
  order(b, m, d, now) { const S = b.trade.shop, day = dayOf(now); if (S.ord === day) return; if (!near(m, ...TABLES[3], HERE)) return no('far'); const o = R.fulfil(S, b.trade.store, day); if (!o) return no('no'); cash(b, o.usd, `Order of ${o.n} × ${GOODS[o.k].n.toLowerCase()}`, now); R.line(S, now, o.k, o.n, Math.round(o.usd / o.n), 2); },
  close(b) { b.trade.shop.open = 0; },
  tick() { /* the sales are worked out before every act */ },
  // home
  rent(b, m, d, now) { return move(b, m, d, now, false); },
  /** To have for good: a new home, or the one the player rents now, from anywhere. */
  own(b, m, d, now) { const h = b.trade.home, u = R.HOMES[d.i]; if (!u || h?.unit !== d.i) return move(b, m, d, now, true); if (R.owns(h)) return no('no'); if (!pay(b, u.usd, `Bought ${u.n}`, now)) return no('poor'); h.until = R.FOREVER; },
  week(b, m, d, now) { const h = b.trade.home; if (!h || R.owns(h)) return no('no'); const from = Math.max(now, h.until), u = R.HOMES[h.unit]; if (from + R.WEEK > now + 4 * R.WEEK + 6e4) return no('no'); if (!pay(b, u.rent, `Rent, ${u.n}`, now)) return no('poor'); h.until = from + R.WEEK; },
  piece(b, m, d, now) { const p = typeof d.k === 'string' && Object.hasOwn(R.PIECES, d.k) && R.PIECES[d.k]; if (!p || p.shop || p.earn) return no('no'); if (!pay(b, p.usd, p.n, now)) return no('poor'); give(b.trade.have, d.k, 1); },
  /** A keepsake, once the counts say it is earned. It cannot be sold, so having it by a trick gains nothing. */
  keep(b, m, d) { const t = b.trade, k = d.k; if (typeof k !== 'string' || !Object.hasOwn(R.PIECES, k) || !R.earned(b.stats, k) || t.have[k] || t.home?.items.some(q => q.k === k)) return no('no'); give(t.have, k, 1); },
  home(b, m, d) { if (!home(b, d.home)) return no('bad'); },
};
const ANY = {
  buy(b, m, d, now) {
    const i = R.SHOP.find(q => q.id === d.id); if (!i || i.secret || !(i.price > 0) || b.owned.includes(i.id)) return no('no'); if (R.levelOf(b.xp) < i.lvl) return no('level'); if (!pay(b, i.price, d.w || i.n, now)) return no('poor'); b.owned.push(i.id);
    const p = R.PETS.find(q => q.shop === i.id); if (p) { b.kennel.push({ id: p.id, name: p.n, tricks: 0 }); b.pet = b.kennel.at(-1); xp(b, 30); }
  },
  paint(b, m, d, now) { const i = R.SHOP.find(q => q.id === d.id); if (!i?.car || !b.owned.includes(i.id) || !int(d.n, 0, 40)) return no('no'); if (!pay(b, R.RESPRAY, `New paint: ${i.n}`, now)) return no('poor'); b.carPaint[i.id] = d.n; },
  learn(b, m, d, now) { const k = b.kennel.find(q => q.id === d.id), p = R.PETS.find(q => q.id === d.id); if (!k || !p || k.tricks >= p.tricks.length || !may(b, 'learn', { gap: 1 }, now)) return no('no'); k.tricks++; if (b.pet?.id === k.id) b.pet = k; xp(b, 10); },
  /** Money gone for something that leaves nothing behind: a snack, a fine, a thief. It is always taken. */
  pay(b, m, d, now) { if (!int(d.n, 1, MAX)) return no('bad'); const n = Math.min(d.n, b.money); cash(b, -n, d.w, now); if (d.s === 'gull') b._.gull = Math.min(n, 60); },
  jig(b, m, d, now, c) { const J = c.ferry?.jig; if (!J?.full || !J.by.has(m.pid) || m.jig === J) return no('no'); if (b._.jig === `${c.code}${J.n}`) return no('no'); b._.jig = `${c.code}${J.n}`; cash(b, 30, d.w, now); xp(b, 40); b.stats.jigsaws = (b.stats.jigsaws ?? 0) + 1; },
  reward(b, m, d, now, c) {
    const k = d.k, id = text(d.id), q = typeof k === 'string' && Object.hasOwn(REWARD, k) && REWARD[k]; if (!q || id !== d.id) return no('no'); const key = `${k}:${id}`, one = !b.firsts.includes(key);
    if (k === 'place') { if (!one) return; if (!id.startsWith('store-')) { const P = spots(c.region); if (P && !P.get(id)?.some(p => near(m, p.x, p.z, 60))) return no('far'); } else if (b.firsts.filter(f => f.startsWith('place:store-')).length > 40) return no('no'); }
    if (k === 'trick' && one && b.firsts.filter(f => f.startsWith('trick:')).length >= 120) return no('no');
    if (k === 'race' || k === 'raceWin') { const r = R.RACES.find(e => 'trial:' + e.id === id), p = r?.via.at(-1); if (!r || !near(m, p[0], p[1], r.cut[1] + 80) || !raced(m, r.id)) return no('far'); }
    if (k === 'job') { const g = id.replace(/^pa:/, ''); if (b._.job === g) b._.job = ''; else if (!one || g !== 'caper' && g !== 'light' && g !== 'guide' /* the tour with Dot */ && !EARN.tale.in.some(t => g === 'tale:' + t)) return no('no'); }
    if (!may(b, k === 'raceWin' ? 'race' : k, q, now)) return no('slow'); if (k === 'race' || k === 'raceWin') raced(m, id.slice(6), true); if (k === 'raceWin') b._.won = id.slice(6); first(b, key); const i = one ? 0 : 1; cash(b, R.PAY[k]?.[i] ?? 0, d.w || k, now); xp(b, R.XP[k][i]);
  },
  earn(b, m, d, now, c) {
    const s = text(d.s, 80), i = s.indexOf(':'), k = i < 0 ? s : s.slice(0, i), id = i < 0 ? '' : s.slice(i + 1), money = d.d !== undefined; if (money ? !int(d.d, 1, MAX) : !int(d.x, 1, MAX)) return no('bad'); const take = n => { if (money) cash(b, Math.min(d.d, n), d.w, now); else xp(b, Math.min(d.x, n)); };
    if (k === 'gull' && money) { const n = b._.gull ?? 0; b._.gull = 0; return n ? take(n) : no('no'); }
    if (k === 'gig') { /* an odd job: with others the server kept count itself, and alone it saw the stops being made (trail.js) */
      const g = Object.hasOwn(SOLO, id) && SOLO[id]; if (!g || !money) return no('no'); const due = c.crews?.wage(m.pid, id) ?? 0, km = done(m, id) / 1000; if (!due && !km) return no('far'); if (!may(b, 'gig', { day: 60, gap: due ? 0 : 20 }, now)) return no('slow'); done(m, id, true);
      b._.job = id; return take(due || Math.round(1.6 * (g.job.each * g.n + g.job.km * Math.min(km * 1.3 + .3, 14))));
    }
    if (k === 'hike') { /* a hike with friends: the server saw everyone walk it */ const due = money ? c.crews?.wage(m.pid, id) ?? 0 : 0; if (!due || !may(b, 'hike', { day: 8 }, now)) return no('far'); return take(due); }
    if (k === 'air') { /* a flying job: paid at its last stop, to somebody who covered most of the way */ const g = R.AIR.find(q => q.id === id), end = g?.legs.at(-1), km = since(m, 'air'), due = g && money ? c.crews?.wage(m.pid, id) ?? 0 : 0; /* done with others: the server kept count itself */ if (due) { flown(m, id, true); if (!may(b, 'air', { day: 20 }, now)) return no('slow'); b._.job = s; return take(due); } if (!g || !money || !near(m, end.x, end.z, 1500) || km < R.airKm(g) * 700 || !flown(m, id) || !may(b, 'air', { day: 20, gap: 90 }, now)) return no('far'); flown(m, id, true); b._.job = s; return take(Math.round(g.pay * 1.6)); }
    if (k === 'jump') { /* a parachute jump that ended on a target, by somebody who was under a canopy just before */ const t = R.JUMPS.find(q => q.id === id); if (!t || !near(m, t.x, t.z, R.JUMP_RINGS.at(-1).r + 15) || !(now - m.glided < 30000)) return no('far'); if (!may(b, money ? 'jump$' : 'jump', { day: 12, gap: 40 }, now)) return no('slow'); return take(R.JUMP_RINGS[0][money ? 'cash' : 'xp']); }
    if (k === 'race') { if (!money || b._.won !== id) return no('no'); b._.won = ''; return take(120); }
    if (k === 'guide') {
      const h = R.HIKES.find(q => q.n === id), f = money ? 'guide$' : 'guide'; if (h) { let n = Infinity; const p = at(m); if (p) for (let j = 0; j < h.p.length; j += 2) n = Math.min(n, Math.hypot(h.p[j] - p[0], h.p[j + 1] - p[1])); if (n > 80) return no('far'); const one = may(b, `${f}:${id}`, { once: true }, now); if (!one && !may(b, `${f}:${id}`, { day: 1 }, now)) return no('slow'); take(money ? one ? R.hikePay(h) : Math.round(R.hikePay(h) / 4) : one ? 40 : 10); }
      else { const left = 900 - (b._.n[DAY_CASH] ?? 0); if (money && left <= 0 || !may(b, f, EARN.guide, now)) return no('slow'); const n = money ? Math.min(EARN.guide.cash, left) : EARN.guide.xp; if (money) b._.n[DAY_CASH] = (b._.n[DAY_CASH] ?? 0) + Math.min(d.d, n); take(n); } if (!money) did(b, 'wild', 1, now); return;
    }
    const q = Object.hasOwn(EARN, k) && k !== 'guide' ? EARN[k] : EARN.other, max = money ? q.cash : q.xp, key = `${q === EARN.other ? 'other' : s}${money ? '$' : ''}`; if (!max || q.in && !q.in.includes(id) || q.if && !q.if(b, id)) return no('no'); if (q.at && !q.at(m, id)) return no('far'); if (!may(b, q.once ? s : key, money && q.cashDay ? { ...q, day: q.cashDay } : q, now) || money && q.allDay && !may(b, `${k}:all$`, { day: q.allDay }, now)) return no('slow'); take(max); if (k === 'folk') give(b._.folk ??= {}, id, 1); // a present comes only after talks on four days
  },
  /** Things worth nothing by themselves. */
  note(b, m, d) {
    if (!(m.notes ??= new Bucket(1.5, 20)).take()) return no('slow'); let ok = true, left = NOTES - Buffer.byteLength(JSON.stringify(b.stats)) - Buffer.byteLength(JSON.stringify(b.found)); const fits = v => (left -= Buffer.byteLength(v) + 24) >= 0;
    if (isObj(d.s)) for (const [k, v] of Object.entries(d.s)) if (OURS.test(k) || !k || k !== text(k) || k === '__proto__' || !(v === null || num(v)) || !Object.hasOwn(b.stats, k) && (Object.keys(b.stats).length >= 1200 || !fits(k))) ok = false; else if (v === null) delete b.stats[k]; else b.stats[k] = v;
    if (Array.isArray(d.f)) for (const v of d.f) if (typeof v !== 'string' || v !== text(v, 80) || v.startsWith('s:') ) ok = false; else if (!b.found.includes(v)) { if (b.found.length < 3000 && fits(v)) b.found.push(v); else ok = false; }
    if (Array.isArray(d.worn)) if (d.worn.length < 13 && d.worn.every(w => b.owned.includes(w))) b.worn = [...new Set(d.worn)]; else ok = false; if (Array.isArray(d.bag)) if (d.bag.length < 21 && d.bag.every(w => typeof w === 'string' && /^[\w-]{1,24}$/.test(w))) b.bag = d.bag; else ok = false;
    if (d.pet !== undefined) { const k = b.kennel.find(q => q.id === d.pet); if (k || d.pet === null) b.pet = k ?? null; else ok = false; } return { ok };
  },
};

// ---------------- the books
export class Books {
  constructor(store) { this.store = store; this.all = new Map(); /** What players bought from whom today: the two keys and the kind, to how many. */ this.bought = new Map(); this.boughtOn = 0; this.savedAt = Date.now(); this.tidyAt = 0; }
  /** Somebody took a seat, or got it back: finds their record and sends it. */
  async open(m, c, key) {
    if (c.region === 'uw') return; key ??= 'x:' + m.pid; const was = m.book; let r = this.all.get(key); if (!r) this.all.set(key, r = { key, d: null, users: new Map(), dirty: false, busy: null, tries: 0 }); if (was && was !== r) was.users.delete(m); m.book = r; const u = { c, sent: {} }; r.users.set(m, u);
    if (key.startsWith('u:')) r.guest = m.socket?.data.key; if (!r.d) await this.load(r); if (r.d && r.users.get(m) === u) this.greet(r, m, u); else if (!r.d) m.socket?.emit('book', { off: true });
  }
  /** Reads a record. When it cannot be read, nobody is given a new one: that would wipe the old. It is tried again (sweep). */
  load(r) { return r.busy ??= (async () => { try { const o = await this.store.load(r.key) ?? (r.guest ? await this.adopt(r, r.guest) : null); if (!r.d) { r.d = o ? whole(o) : fresh(); r.dirty = !o; } } catch (e) { console.error('book', e.message); } finally { r.busy = null; } })(); }
  /** Someone who played as a guest signs in for the first time: what they had comes along, and is no longer the browser's. The old record goes only once the new one is known to be there. */
  async adopt(r, guest) { const g = this.all.get(guest); await g?.saving; const d = g?.d ?? await this.store.load(guest); if (!d) return null; await this.store.save(r.key, d); const o = await this.store.load(r.key); if (!o) throw new Error('a guest record could not be moved'); r.came = true; await this.forget(guest); return o; }
  greet(r, m, u) { const now = Date.now(); turn(r.d, now); const away = sold(r.d, now); r.dirty = true; /* so that its date says when it was last used */ u.sent = {}; if (u.c.region === 'pa') { if (r.d.trade.home) u.c.market.home(m.pid, r.d.trade.home); this.table(m, u.c, r.d); u.c.sendMarket(); } this.send(r, m, u, { all: true, ...away.n ? { away } : {}, ...r.came ? { came: true } : {} }); r.came = false; }
  /** Sends a browser whatever changed since it last heard. */
  send(r, m, u, o = {}) { const p = {}; let any = !!o.all; for (const k of SHOWN) { const j = JSON.stringify(r.d[k] ?? null); if (u.sent[k] !== j) { u.sent[k] = j; p[k] = r.d[k] ?? null; any = true; } } if (any) m.socket?.emit('book', { p, ...o }); }
  tell(r) { r.dirty = true; for (const [m, u] of r.users) this.send(r, m, u); }
  /** Puts the player's table in the market as the record has it, or takes it away. A player with two windows open has one table. */
  table(m, c, b) {
    const S = b.trade.shop, M = c.market; if (!S.open) return M.close(m.pid); for (const [o, u] of m.book?.users ?? []) if (o !== m && u.c === c && M.tables.has(o.pid)) return M.close(m.pid);
    const ch = M.set(m.pid, S.name, S.items.map(({ k, n, p }) => ({ k, n, p })), { lvl: S.lvl, look: S.look, stars: R.stars(S), want: S.spot, here: near(m, ...TABLES[3], HERE), away: p => { const o = c.members.get(p); return !o || !near(o, ...TABLES[3], ELSEWHERE); } }); S.spot = M.tables.get(m.pid)?.slot ?? S.spot; return ch;
  }

  /** One request from member m on campus c. */
  act(m, c, d) {
    const r = m.book, b = r?.d; if (!b || !isObj(d) || typeof d.t !== 'string') return no(b ? 'bad' : 'off'); const f = Object.hasOwn(ANY, d.t) ? ANY[d.t] : c.region === 'pa' && Object.hasOwn(PA, d.t) ? PA[d.t] : null; if (!f) return no('no'); const now = Date.now(); m.activeAt = now;
    turn(b, now); const S = b.trade.shop, was = !!S.open, slot = S.open && c.market?.tables.get(m.pid)?.slot; const got = sold(b, now, slot && near(m, ...TABLES[slot], 7) ? R.TEND : 1); const a = f(b, m, d, now, c) ?? { ok: true }; if (a.ok && SOON.has(d.t)) r.soon = true; if (d.t === 'tick') a.r = { ...got, over: was && !S.open };
    if (c.region === 'pa') { const h = b.trade.home; let ch = this.table(m, c, b); if (a.ok && (d.t === 'home' || d.t === 'rent' || d.t === 'own') && h) ch = c.market.home(m.pid, h) || ch; if (ch) c.sendMarket(); } this.tell(r); return a;
  }
  /** An officer caught a speeder (server/duty.js). The speeder pays the ticket, or what they have, for the first few of a day; after that it is a warning. The money goes to nobody. The town pays the officer the same for every stop, a warning too, up to 40 a day, so nothing is gained by ticketing a friend. */
  fine(o, p) {
    const x = o?.book, y = p?.book, a = x?.d, b = y?.d, now = Date.now(); let paid = 0, got = 0; if (!b || x === y) return { paid, got }; turn(b, now); if (may(b, 'ticket', { day: TICKETS }, now)) { paid = Math.min(b.money, TICKET); if (paid) { cash(b, -paid, 'Speeding ticket', now); y.soon = true; this.tell(y); } }
    if (a) { turn(a, now); if (may(a, 'police', { day: 40 }, now)) { got = BOUNTY; cash(a, got, 'PAPD pay', now); xp(a, 20); x.soon = true; this.tell(x); } } return { paid, got };
  }
  /** m buys one piece from o's table: the money and the thing change hands together or not at all. */
  deal(m, o, k, p) {
    const x = m.book, y = o.book, a = x?.d, b = y?.d, now = Date.now(); if (!a || !b || x === y) return no('gone'); const S = b.trade.shop, q = S.open && S.items.find(i => i.k === k); if (!q || q.n < 1) return no('out'); if (q.p !== p) return no('price'); const day = dayOf(now), mine = `${x.key}>${y.key}:${k}`; if (this.boughtOn !== day) { this.boughtOn = day; this.bought.clear(); } const had = this.bought.get(mine) ?? 0; if (had >= EACH) return no('many'); if (!pay(a, p, `${GOODS[k].n} from The ${FIRST[S.name[0]]} ${LAST[S.name[1]]}`, now)) return no('poor');
    this.bought.set(mine, had + 1); x.soon = y.soon = true; q.n--; S.sold++; S.all++; S.took += p; S.sum += p; R.line(S, now, k, 1, p, 1); cash(b, p, `${GOODS[k].n}, sold to another player`, now); give(GOODS[k].home ? a.trade.have : a.trade.store, k, 1); this.tell(x); this.tell(y); return { ok: true, k, p };
  }

  /** A taxi ride ended (server/duty.js). The passenger pays as much of the fare as they have, the town the rest and the tip; past 60 rides a day, the town adds nothing. Nobody pays a driver who has left. d: the driver, p: the passenger, or undefined for somebody from town. */
  fare(d, p, sum, tip) {
    const x = d?.book, y = p?.book, a = x?.d, b = y?.d, now = Date.now(); if (sum <= 0 || !a || x === y) return { paid: 0, got: 0 }; const paid = b ? Math.min(b.money, sum) : 0; if (paid) { cash(b, -paid, 'Taxi ride', now); y.soon = true; this.tell(y); }
    turn(a, now); const town = may(a, 'taxi', { day: 60 }, now), got = paid + (town ? sum - paid + tip : 0); cash(a, got, 'Taxi fare', now); if (town) xp(a, 20); x.soon = true; this.tell(x); return { paid, got };
  }

  /** Once a second: time at a get-together, players who have gone, saving, and records that could not be read. */
  sweep(now = Date.now()) {
    const g = R.gathering(now), save = now - this.savedAt > SAVE_MS; if (save) this.savedAt = now;
    if (now - this.tidyAt > 864e5) { this.tidyAt = now; void (async () => { try { await this.store.tidy?.(); } catch (e) { console.error('book', e.message); } })(); } // once a day: guests who have not played for a year
    for (const r of this.all.values()) {
      for (const [m, u] of r.users) if (u.c.members.get(m.pid) !== m) r.users.delete(m); else if (g.on && u.c.region === 'pa' && near(m, g.p.x, g.p.z, R.GATHER_NEAR + NEAR)) { if (m.party?.no !== g.no) m.party = { no: g.no, n: 0 }; m.party.n++; }
      if (!r.d) { if (!r.users.size && !r.busy) this.all.delete(r.key); else if (r.users.size && !r.busy && ++r.tries % 5 === 0) void this.load(r).then(() => { if (r.d) for (const [m, u] of r.users) this.greet(r, m, u); }); continue; }
      if (r.dirty && !r.saving && (save || r.soon || !r.users.size && !(r.late > now))) void this.save(r); else if (!r.dirty && !r.users.size && !r.saving) this.all.delete(r.key);
    }
  }
  save(r) { if (r.gone || r.key.startsWith('x:')) { r.dirty = false; return Promise.resolve(); } r.dirty = r.soon = false; return r.saving = (async () => { try { await this.store.save(r.key, r.d); r.late = 0; } catch (e) { r.dirty = true; r.late = Date.now() + SAVE_MS; console.error('book', e.message); } finally { r.saving = null; } })(); }
  /** Before the server stops. */
  async flush() { await Promise.all([...this.all.values()].filter(r => r.d && (r.dirty || r.saving)).map(async r => { await r.saving; if (r.dirty) await this.save(r); })); }
  /** Someone's record is to be deleted. */
  async forget(key) { const r = this.all.get(key); if (r) { await r.saving; r.gone = true; r.dirty = false; this.all.delete(key); for (const m of r.users.keys()) if (m.book === r) m.book = null; } await this.store.drop(key); }
}
