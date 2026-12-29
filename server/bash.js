// PA-Vacation: the van bash, a fundraiser in the parking lot across Lincoln Street from the Masonic Temple. A minivan in the other team's colors, and a crowd with bats.
// It is based on one that a local youth group held in that lot on February 1, 2014 (Peninsula Daily News): two hits for $5, three for $7, the windows by auction, for a program
// that gives bicycles to children who read. The teams, the group and the people here are made up.
// These are the rules: the shape of the van, what a hit does and brings in, and the rounds. The game runs them itself for someone who plays alone, the server for a town of players.

/** The middle of the van, and the way it points: along Lincoln Street, its left side to the temple. */
export const LOT = { x: -386.5, z: 556, yaw: 2.5656 };
export const NAME = 'Van Bash', GOAL = 600, /** What hits cost. */ PRICE = { 2: 5, 3: 7 }, /** A place in the round where everybody swings at once. */ ENTRY = 7;
export const COUNT_MS = 4000, RUN_MS = 60000, END_MS = 9000, DONE_MS = 16000, /** Between two swings of one person. */ SWING_MS = 380;
/** People with bats who are always there, and the most hits that a van remembers. */
export const CROWD = 10, MOST = 900;

const c = Math.cos(LOT.yaw), s = Math.sin(LOT.yaw);
/** The van's own frame (x to its left, z ahead) to the map, and back. */
export const toMap = (x, z) => [LOT.x + x * c + z * s, LOT.z - x * s + z * c];
export const toVan = (x, z) => { const a = x - LOT.x, b = z - LOT.z; return [a * c - b * s, a * s + b * c]; };

// ---- the body: a line over the top from the front valance to the back one, and a cross-section hung from every point of it
/** z, height of the top, half the width. */
const LINE = [[2.13, .4, .8], [2.21, .6, .85], [2.17, .84, .87], [1.45, 1.07, .92], [.6, 1.7, .92], [.2, 1.78, .92], [-1.65, 1.78, .92], [-2.02, 1.7, .91], [-2.19, 1.06, .9], [-2.23, .42, .87]];
const RUN = LINE.map(() => 0); for (let i = 1; i < LINE.length; i++) RUN[i] = RUN[i - 1] + Math.hypot(LINE[i][0] - LINE[i - 1][0], LINE[i][1] - LINE[i - 1][1]);
/** Metres along that line. */
export const LONG = RUN[RUN.length - 1];
/** How far along (0 to 1) each corner of the line is. */
export const KNOT = RUN.map(r => r / LONG);
export const SILL = .34, BELT = 1, /** Where the roof ends and where the belt line is, going from the middle of the roof (0) to a sill (1). */ EDGE = .36, WAIST = .66;
/** A point of the body. a: 0 at the front to 1 at the back, over the top. t: -1 the right sill, 0 the middle, 1 the left sill. */
export function skin(a, t) {
  const r = Math.max(0, Math.min(1, a)) * LONG; let i = 1; while (i < RUN.length - 1 && RUN[i] < r) i++; const k = (r - RUN[i - 1]) / (RUN[i] - RUN[i - 1]), [z, top, w] = LINE[i].map((v, j) => LINE[i - 1][j] + (v - LINE[i - 1][j]) * k);
  const sill = Math.min(SILL, top - .06), belt = Math.max(sill + .02, Math.min(BELT, top - .05)), in_ = w - (top - belt) * .27 - .05, u = Math.abs(t), side = t < 0 ? -1 : 1; let x, y;
  if (u < EDGE) { const q = u / EDGE; x = in_ * q; y = top - .035 * q * q; } else if (u < WAIST) { const q = (u - EDGE) / (WAIST - EDGE), e = Math.sin(q * Math.PI / 2); x = in_ + (w - in_) * (q * .75 + e * .25); y = top - .035 + (belt - top + .035) * (q * .85 + q * q * .15); } else { const q = (u - WAIST) / (1 - WAIST); x = w + Math.sin(q * Math.PI) * .015 - q * q * .05; y = belt + (sill - belt) * q; }
  return [x * side, y, z];
}
/** Along the line for a place z on the hood, the windshield or the roof. */
export function along(z) { for (let i = 3; i < 8; i++) if (z <= LINE[i - 1][0] && z >= LINE[i][0]) return KNOT[i - 1] + (KNOT[i] - KNOT[i - 1]) * (LINE[i - 1][0] - z) / (LINE[i - 1][0] - LINE[i][0]); return z > 0 ? KNOT[2] : KNOT[7]; }
/** The panes: from a0 to a1 along the van, from t0 to t1 across. */
export const WINDOWS = [
  { n: 'the windshield', a0: KNOT[3] + .012, a1: KNOT[4] - .012, t0: -.33, t1: .33 },
  ...[1, -1].flatMap(e => [['front', .93, -.02], ['middle', -.12, -1], ['back', -1.1, -1.9]].map(([n, z0, z1]) => ({ n: `the ${n} window on the ${e > 0 ? 'left' : 'right'}`, a0: along(z0), a1: along(z1), t0: e > 0 ? EDGE + .05 : -WAIST + .02, t1: e > 0 ? WAIST - .02 : -EDGE - .05 }))),
  { n: 'the back window', a0: KNOT[7] + .008, a1: KNOT[8] - .012, t0: -.32, t1: .32 },
];
/** What comes off: where it sits, how near a hit has to be (metres), and how much it takes. */
export const PARTS = [
  { id: 'lampL', a: .055, t: .26, r: .24, hp: .8 }, { id: 'lampR', a: .055, t: -.26, r: .24, hp: .8 }, { id: 'bumperF', a: .02, t: 0, r: .75, hp: 3 }, { id: 'bumperR', a: .97, t: 0, r: .75, hp: 3 },
  { id: 'tailL', a: KNOT[8] + .02, t: .33, r: .24, hp: .8 }, { id: 'tailR', a: KNOT[8] + .02, t: -.33, r: .24, hp: .8 }, { id: 'mirrorL', a: along(.95), t: .62, r: .3, hp: .9 }, { id: 'mirrorR', a: along(.95), t: -.62, r: .3, hp: .9 },
  ...[['capFL', 1.42, 1], ['capFR', 1.42, -1], ['capBL', -1.5, 1], ['capBR', -1.5, -1]].map(([id, z, e]) => ({ id, a: along(z), t: e * .97, r: .36, hp: 1.6 })),
];
/** Where the crowd's people with bats stand, in the van's frame: x, z. The gaps are for players. */
export const SLOTS = [[1.95, 1.35], [-1.95, .55], [1.95, -.35], [-1.95, -1.15], [.55, 3.2], [-.5, -3.25], [1.95, -1.95], [-1.95, 1.95], [-.65, 3.25], [.6, -3.2]];
/** Which way a pane lies: the one at a, t, or -1. */
export const paneAt = (a, t) => WINDOWS.findIndex(w => a > w.a0 && a < w.a1 && t > w.t0 && t < w.t1);
/** Somewhere on the van in front of the person in slot i, and never a pane when `body` is set. */
export function aimFor(i, rnd, body) {
  const [x, z] = SLOTS[i]; for (let n = 0; ; n++) {
    const end = Math.abs(z) > 2.5, a = end ? z > 0 ? rnd() * KNOT[3] : 1 - rnd() * (1 - KNOT[7]) : along(z + (rnd() - .5) * 1.1), t = end ? Math.max(-.34, Math.min(.34, x * .3 + (rnd() - .5) * .4)) : Math.sign(x) * (.42 + rnd() * .5); if (n > 12 || !body || paneAt(a, t) < 0) return [a, t];
  }
}
const cell = (a, t) => (a * 16 | 0) * 32 + ((t + 1) * 8 | 0), r3 = v => Math.round(v * 1000) / 1000;

export class Bash {
  constructor(rnd = Math.random) { this.rnd = rnd; this.ev = []; this.who = new Map(); this.van = 0; this.fresh(); }
  /** Another van, and the count from nothing. */
  fresh() { this.van++; this.phase = 'open'; this.at = 0; this.raised = 0; this.hits = []; this.panes = WINDOWS.map(() => 0); this.parts = PARTS.map(() => 0); this.seen = new Map(); this.next = 0; this.gift = 0; this.turn = SLOTS.map(() => 0); this.ev.push({ k: 'van' }); }
  person(id, name = '') { let w = this.who.get(id); if (!w) this.who.set(id, w = { id, name, credit: 0, claim: -1, in: false, cash: 0, hits: 0, last: 0 }); if (name) w.name = name; return w; }
  leave(id) { return this.who.delete(id); }
  /** Money for the bikes. */
  give(d, by) { this.raised += d; this.ev.push({ k: 'cash', d, by }); }
  /** Two hits or three. */
  buy(id, n, name) { if (this.phase !== 'open' || n !== 2 && n !== 3) return false; const w = this.person(id, name); if (w.credit > 6) return false; w.credit += n; this.give(PRICE[n], id); return true; }
  /** A pane won at the auction: it is that person's to break. */
  claim(id, i, paid, name) { if (this.phase !== 'open' || !WINDOWS[i] || this.panes[i] === 2 || !Number.isFinite(paid)) return false; for (const o of this.who.values()) if (o.claim === i) return false; const w = this.person(id, name); if (w.claim >= 0) return false; w.claim = i; this.give(Math.max(5, Math.min(60, Math.round(paid))), id); return true; }
  /** Starts the round in which everybody swings, or joins it. */
  go(id, now, name) {
    if (this.phase === 'open') { for (const w of this.who.values()) { w.in = false; w.cash = w.hits = 0; } this.phase = 'count'; this.at = now + COUNT_MS; this.ev.push({ k: 'count' }); } else if (this.phase !== 'count' && this.phase !== 'run') return false;
    const w = this.person(id, name); if (w.in) return false; w.in = true; w.cash = w.hits = 0; this.give(ENTRY, id); return true;
  }
  /** May this person swing now? */
  may(id) { const w = this.who.get(id); return !!w && (this.phase === 'run' ? w.in : this.phase === 'open' && (w.credit > 0 || w.claim >= 0)); }
  /** A player's bat lands at a, t with power p (0 to 1). */
  hit(id, a, t, p, now) {
    const w = this.who.get(id); if (!w || !this.may(id) || ![a, t, p].every(Number.isFinite) || a < 0 || a > 1 || Math.abs(t) > 1 || now - w.last < SWING_MS - 60) return false; w.last = now; p = Math.max(.1, Math.min(1, p));
    if (this.phase === 'run') { const d = this.land(id, a, t, p, true); w.hits++; w.cash += d; this.raised += d; return true; }
    const own = w.claim >= 0 && paneAt(a, t) === w.claim; if (own) { w.claim = -1; this.land(id, a, t, 1, true); } else if (w.credit > 0) { w.credit--; this.land(id, a, t, p, false); } else return false; return true;
  }
  /** What a hit does. smash: panes may break. Returns what the crowd pledges for it. */
  land(by, a, t, p, smash, n) {
    a = r3(a); t = r3(t); p = r3(p); const e = { k: 'hit', by, a, t, p }, k = cell(a, t), was = this.seen.get(k) ?? 0; if (n !== undefined) e.n = n; this.seen.set(k, was + 1); let d = Math.max(1, Math.round((1 + 3 * p) * .72 ** was)); if (this.hits.length < MOST) this.hits.push([a, t, p]);
    const i = paneAt(a, t); if (i >= 0 && this.panes[i] < 2) { this.panes[i] = smash && (p > .5 || this.panes[i] === 1) ? 2 : 1; e.w = i; e.s = this.panes[i]; if (e.s === 2) d += 10; }
    const [x, y, z] = skin(a, t); PARTS.forEach((q, j) => { if (this.parts[j] >= q.hp) return; const [u, v, w] = skin(q.a, q.t); if (Math.hypot(u - x, v - y, w - z) > q.r) return; this.parts[j] += p; if (this.parts[j] >= q.hp) { (e.q ??= []).push(j); d += 5; } }); e.d = d; this.ev.push(e); return d;
  }
  /** Moves everything on. Call it only while somebody is there to see. */
  tick(now) {
    const { rnd } = this;
    if (this.phase === 'open') {
      if (this.raised >= GOAL) { this.finish(now); return; } if (!this.next) { this.next = now + 1500; this.gift = now + 5000; }
      if (now >= this.next) { this.next = now + 1700 + rnd() * 1700; const i = rnd() * CROWD | 0; this.land('', ...aimFor(i, rnd, true), .2 + rnd() * .35, false, i); }
      if (now >= this.gift) { this.gift = now + 7000 + rnd() * 6000; this.give(rnd() < .5 ? 5 : 7, ''); }
    } else if (this.phase === 'count') { if (now >= this.at) { this.phase = 'run'; this.at = now + RUN_MS; this.gift = now + 2000; this.turn = SLOTS.map(() => now + 200 + rnd() * 1500); this.ev.push({ k: 'go' }); } }
    else if (this.phase === 'run') {
      const late = this.at - now < RUN_MS / 2; for (let i = 0; i < CROWD; i++) if (now >= this.turn[i]) { this.turn[i] = now + 1300 + rnd() * 1100; const smash = late && rnd() < .2; this.land('', ...aimFor(i, rnd, !late), .25 + rnd() * .45, smash, i); }
      if (now >= this.gift) { this.gift = now + 2000; this.give(4 + (rnd() * 3 | 0), ''); }
      if (now >= this.at) { this.phase = 'end'; this.at = now + END_MS; this.ev.push({ k: 'end', top: [...this.who.values()].filter(w => w.in).sort((p, q) => q.cash - p.cash).slice(0, 5).map(w => [w.id, w.name, w.cash, w.hits]) }); for (const w of this.who.values()) w.in = false; }
    } else if (this.phase === 'end') { if (now >= this.at) { if (this.raised >= GOAL) this.finish(now); else { this.phase = 'open'; this.next = 0; } } }
    else if (now >= this.at) { for (const w of this.who.values()) { w.claim = -1; w.credit = 0; } this.fresh(); }
  }
  finish(now) { this.phase = 'done'; this.at = now + DONE_MS; this.ev.push({ k: 'done', d: this.raised }); }
  /** What everybody is told. all: with every hit so far, for somebody who just came. */
  state(all) { return { phase: this.phase, at: this.at, van: this.van, raised: this.raised, who: [...this.who.values()].map(({ id, name, credit, claim, in: on, cash, hits }) => ({ id, name, credit, claim, in: on, cash, hits })), ...all ? { hits: this.hits, panes: this.panes, parts: this.parts.map((v, i) => +(v >= PARTS[i].hp)) } : {} }; }
  take() { const L = this.ev; this.ev = []; return L; }
}
/** Is x, z (on the map) near enough to the van for a hit at a, t? */
export function inReach(x, z, a, t) { const [u, v] = toVan(x, z), [p, , q] = skin(a, t); return Math.hypot(u - p, v - q) < 2.6; }
