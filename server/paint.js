// PA-Vacation: paintball at Splat Creek, on the gravel by Valley Creek. Two teams, one hit and you are out, first team to win three rounds.
// These are the rules: the field and its bunkers, how a paintball flies, who it hits and who wins. The game runs them itself for a match
// against computer players (src/regions/pa/paint/); nothing here needs a browser, so a server can run the same match between players.

/** The field: its middle, the heading of its long side, and its length and width in metres. */
export const FIELD = { x: -625, z: -484, yaw: 2.88, L: 52, W: 32 };
export const NAME = 'Splat Creek Paintball', TEAMS = ['Sockeye', 'Tide'], COLORS = ['#ff8a66', '#2f8f97'];
/** Metres a second out of the barrel, how fast a ball falls (they are light and slow down, so less than a stone would), shots a second, balls in a hopper, and how long a ball lasts. */
export const SPEED = 62, FALL = 6.5, RATE = 5.5, HOPPER = 60, LIFE = 2.2;
/** Rounds to win, the most a team has, and the clocks: waiting for players, the count, a round, and the rest between rounds. */
export const WINS = 3, SIDE = 3, OPEN_MS = 20000, COUNT_MS = 4000, ROUND_MS = 120000, REST_MS = 5000, SHOW_MS = 9000;
/** A player: how wide, how tall standing and crouched. */
export const WIDE = .36, TALL = 1.78, LOW = 1.18;
/** A net this high stands round the field. */
export const NET = 4.5;

const c = Math.cos(FIELD.yaw), s = Math.sin(FIELD.yaw);
/** Along and across the field to the map, and back. */
export const toWorld = (u, v) => [FIELD.x + u * c - v * s, FIELD.z + u * s + v * c];
export const toField = (x, z) => { const a = x - FIELD.x, b = z - FIELD.z; return [a * c + b * s, -a * s + b * c]; };
/** The heading (as the game counts them: 0 looks along +z) of someone who looks along the field towards +u (way 1) or -u (way -1). */
export const facing = way => Math.atan2(c * way, s * way);

// Bunkers. can: an air-filled drum. wedge: a pyramid. wall: an air-filled block. low: a log to crouch behind. pots: crab pots, stacked. logs: a pile of logs, the middle of the field.
const KIND = { can: { r: .85, h: 1.95 }, wedge: { r: 1.15, h: 1.8 }, wall: { a: 1.6, b: .38, h: 1.65 }, low: { a: 1.7, b: .42, h: .95 }, pots: { a: 1.05, b: .7, h: 1.5 }, logs: { a: 2.6, b: .8, h: 1.55 } };
const HALF = [['can', -20.5, 0, 0], ['wedge', -18.5, -9.5, 0], ['wedge', -18.5, 9.5, 0], ['wall', -13, -3.5, 1.9], ['can', -12.5, 6.5, 0], ['pots', -14.5, 13, .2], ['low', -9.5, -13, 0], ['low', -5.2, -12.6, .12], ['wedge', -7.5, 1.2, 0], ['can', -6.5, -6.5, 0], ['wall', -3.2, 8.2, 2.7], ['low', -2.2, -4.2, 1.45], ['pots', -9, 10.5, 1.2]];
/** Every bunker: kind, place along and across the field, turn, and its measures. The far half is the near half turned about the middle, so neither team has the better side. */
export const BUNKERS = [['logs', 0, 0, 1.5708], ...HALF, ...HALF.map(([k, u, v, t]) => [k, -u, -v, t + Math.PI])].map(([k, u, v, t]) => ({ k, u, v, t, ...KIND[k], cs: Math.cos(t), sn: Math.sin(t) }));
/** Spots behind cover on the home side of each bunker, for those who play without a person steering them. */
export const COVER = BUNKERS.map(b => ({ u: b.u, v: b.v, back: (b.r ?? Math.abs(b.a * b.cs) + Math.abs(b.b * b.sn)) + .6, low: b.h < 1.3 }));

/** Is the point (along, across, height over the ground) inside a bunker? pad makes them all that much fatter. */
export function inBunker(u, v, y, pad = 0) {
  for (const b of BUNKERS) {
    if (y > b.h + pad || y < -1) continue; const du = u - b.u, dv = v - b.v;
    if (b.r !== undefined) { const r = (b.k === 'wedge' ? b.r * Math.max(0, 1 - Math.max(0, y) / b.h) : b.r) + pad; if (du * du + dv * dv < r * r) return b; }
    else { const a = du * b.cs + dv * b.sn, q = -du * b.sn + dv * b.cs; if (Math.abs(a) < b.a + pad && Math.abs(q) < b.b + pad) return b; }
  } return null;
}
export const inField = (u, v, pad = 0) => Math.abs(u) < FIELD.L / 2 + pad && Math.abs(v) < FIELD.W / 2 + pad;
/** Where the player in a team's slot starts a round, and which way they look: [x, z, yaw]. */
export function spawn(team, slot) { const way = team ? -1 : 1, [x, z] = toWorld(-way * (FIELD.L / 2 - 3.2), ((slot % SIDE) - (SIDE - 1) / 2) * 4.5 * way); return [x, z, facing(way)]; }
/** Where those who are out wait: beside the field, on their own side. */
export function bench(team, slot) { const way = team ? -1 : 1, [x, z] = toWorld(-way * (8 + slot * 1.6), -(FIELD.W / 2 + 3)); return [x, z, facing(way)]; }
/** A ball t seconds after it left: [x, y, z]. */
export const ballAt = (b, t) => [b.o[0] + b.d[0] * SPEED * t, b.o[1] + b.d[1] * SPEED * t - FALL * t * t / 2, b.o[2] + b.d[2] * SPEED * t];
/** Can one point see another, both [x, y, z] with y over the ground? Only bunkers are in the way. */
export function sees(a, b, base = 0) { const n = Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / .3); for (let i = 1; i < n; i++) { const k = i / n, [u, v] = toField(a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k); if (inBunker(u, v, a[1] + (b[1] - a[1]) * k - base)) return false; } return true; }

const STEP = .004;
export class Paint {
  /** ground(x, z): height of the ground there. */
  constructor(ground) { this.ground = ground; this.ids = 0; this.ev = []; this.reset(); }
  reset() { this.phase = 'idle'; this.who = new Map(); this.score = [0, 0]; this.round = 0; this.startAt = this.endAt = 0; this.balls = []; this.host = ''; this.won = -1; this.last = -1; }
  /** Joins the smaller team, or the one asked for if it has room. */
  join(id, now, name = '', team) {
    if (this.phase === 'over') this.reset(); if (this.phase === 'idle') { this.phase = 'open'; this.startAt = now + OPEN_MS; this.host = id; }
    if (this.phase !== 'open' || this.who.has(id)) return false; const n = [0, 1].map(t => [...this.who.values()].filter(p => p.team === t).length);
    if (team !== 0 && team !== 1 || n[team] >= SIDE) team = n[0] <= n[1] ? 0 : 1; if (n[team] >= SIDE) return false;
    const used = new Set([...this.who.values()].filter(p => p.team === team).map(p => p.slot)); let slot = 0; while (used.has(slot)) slot++;
    this.who.set(id, { id, name, team, slot, out: false, balls: HOPPER, shotAt: 0, hits: 0 }); return true;
  }
  leave(id) { if (!this.who.delete(id)) return false; if (this.host === id) this.host = this.who.keys().next().value ?? ''; if (!this.who.size) this.reset(); return true; }
  /** Whoever opened it starts the count. Both teams need somebody. */
  go(id, now) { if (this.phase !== 'open' || id !== this.host || !this.sides()) return false; this.startAt = now; return true; }
  sides() { const L = [...this.who.values()]; return L.some(p => p.team === 0) && L.some(p => p.team === 1); }
  alive(team) { return [...this.who.values()].filter(p => p.team === team && !p.out).length; }
  /** A shot from o along d (a direction of length 1). p: where the shooter is, feet on the ground. False when the rules do not allow it. */
  shoot(id, o, d, now, p) {
    const w = this.who.get(id); if (this.phase !== 'run' || !w || w.out || w.balls <= 0 || now - w.shotAt < 1000 / RATE - 15 || !p) return false;
    if (![...o, ...d].every(Number.isFinite) || Math.abs(Math.hypot(...d) - 1) > .01 || Math.hypot(o[0] - p.x, o[2] - p.z) > 1.4 || o[1] < p.y + .3 || o[1] > p.y + 2.1) return false;
    w.shotAt = now; w.balls--; const b = { id: ++this.ids, by: id, team: w.team, o: [...o], d: [...d], t0: now, t: 0 }; this.balls.push(b); this.ev.push({ k: 'shot', id: b.id, by: id, team: w.team, o: b.o, d: b.d, t0: now }); return true;
  }
  out(w, by) { if (w.out) return; w.out = true; const s = by && this.who.get(by); if (s) s.hits++; this.ev.push({ k: 'out', id: w.id, by: by ?? '' }); }
  /** Moves every ball on to `now` in small steps. seen(id): where a player is ({ x, y, z, low }) or null. */
  fly(now, seen) {
    const P = [...this.who.values()].filter(w => !w.out).map(w => ({ w, p: seen(w.id) })).filter(q => q.p);
    this.balls = this.balls.filter(b => {
      const t1 = (now - b.t0) / 1000; for (let t = b.t + STEP; ; t += STEP) {
        if (t > t1) { b.t = t1; return true; } const [x, y, z] = ballAt(b, t), [u, v] = toField(x, z), g = this.ground(x, z) ?? 0; let on = '';
        const hit = P.find(q => q.w.team !== b.team && !q.w.out && Math.hypot(q.p.x - x, q.p.z - z) < WIDE && y > q.p.y && y < q.p.y + (q.p.low ? LOW : TALL));
        if (hit) { on = 'player'; this.out(hit.w, b.by); } else if (y <= g) on = 'ground'; else if (!inField(u, v) && y < g + NET) on = 'net'; else if (inBunker(u, v, y - g)) on = 'bunker'; else if (t > LIFE) on = 'gone';
        if (on) { this.ev.push({ k: 'splat', id: b.id, team: b.team, on, p: [x, y, z], d: b.d, who: hit?.w.id }); return false; }
      }
    });
  }
  begin(now) { this.round++; this.phase = 'run'; this.startAt = now; this.endAt = now + ROUND_MS; this.balls = []; for (const w of this.who.values()) { w.out = false; w.balls = HOPPER; w.shotAt = 0; } this.ev.push({ k: 'go', round: this.round }); }
  /** Moves the match on. True when the phase changed. */
  tick(now, seen) {
    const was = this.phase;
    if (this.phase === 'open' && now >= this.startAt) { if (this.sides()) { this.phase = 'count'; this.startAt = now + COUNT_MS; for (const w of this.who.values()) w.out = false; this.ev.push({ k: 'count' }); } else this.startAt = now + OPEN_MS; }
    else if (this.phase === 'count' && now >= this.startAt) this.begin(now);
    else if (this.phase === 'run') {
      this.fly(now, seen); for (const w of this.who.values()) { const p = !w.out && seen(w.id); if (p && !inField(...toField(p.x, p.z), 1.5)) this.out(w); } // stepping off the field is stepping out of the round
      const a = this.alive(0), b = this.alive(1), late = now >= this.endAt;
      if (!this.sides()) { this.won = this.who.size ? [...this.who.values()][0].team : -1; this.phase = 'over'; this.endAt = now + SHOW_MS; this.ev.push({ k: 'end', win: this.won }); }
      else if (!a || !b || late) { const win = a === b ? -1 : a > b ? 0 : 1; this.last = win; if (win >= 0) this.score[win]++; this.balls = []; this.ev.push({ k: 'round', win, late: late && !!a && !!b });
        if (win >= 0 && this.score[win] >= WINS) { this.won = win; this.phase = 'over'; this.endAt = now + SHOW_MS; this.ev.push({ k: 'end', win }); } else { this.phase = 'rest'; this.startAt = now + REST_MS; } }
    }
    else if (this.phase === 'rest' && now >= this.startAt) { this.phase = 'count'; this.startAt = now + COUNT_MS; for (const w of this.who.values()) w.out = false; this.ev.push({ k: 'count' }); }
    else if (this.phase === 'over' && now >= this.endAt) this.reset();
    return was !== this.phase;
  }
  state() { return { phase: this.phase, round: this.round, score: [...this.score], startAt: this.startAt, endAt: this.endAt, host: this.host, won: this.won, who: [...this.who.values()].map(({ id, name, team, slot, out, balls, hits }) => ({ id, name, team, slot, out, balls, hits })) }; }
  /** What happened since this was last asked. */
  take() { return this.ev.splice(0); }
}
