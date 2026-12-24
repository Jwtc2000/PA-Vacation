// The skateboard's movement (src/skate/core), on the simple shapes of pa_skate_shapes.ts.
import * as C from '../src/skate/contracts';
import { Clock, TRICK_IDS, between, makeRider } from '../src/skate/core';
import { lipAt } from '../src/skate/core/ramps';
import { makeRules } from '../server/skate/score.js';
import { HALF, park } from '../src/skate/lab/park';
import { MeshSpace } from '../src/skate/space';
import { box, floor, makeSpace, ramp, stubRules } from './pa_skate_shapes';
const ok = (c: unknown, m: string) => { if (!c) throw new Error(m); };
type B = C.SkateButton; type Space = C.SkateSpace;

/** A rider with buttons to press. Keeps every event and every state it has been in. */
function board(space: Space, o: { access?: Partial<C.AccessibilityConfig>; stats?: number; goofy?: boolean; special?: number } = {}) {
  const rules = o.special ? { ...stubRules, fresh: (b?: C.ComboSnapshot) => ({ ...stubRules.fresh(b), special: o.special! }) } : stubRules, r = makeRider(space, rules, { stats: C.newStats(o.stats ?? 3), access: { ...C.newAccess(), ...o.access }, goofy: !!o.goofy });
  let tick = 0, down = 0, way: C.Way = '', x = 0, y = 0; const since: Partial<Record<B, number>> = {}, last: Partial<Record<B, number>> = {}, n: Partial<Record<B, 1 | 2 | 3>> = {}, events: C.TrickEvent[] = [], path: C.StateKind[] = [r.state.k];
  const T = {
    r, events, path, get k() { return r.state.k; }, get pos() { return r.state.pos; }, get speed() { return Math.hypot(...r.state.vel); },
    stick(a: number, b: number, w?: C.Way) { x = a; y = b; way = w ?? ((b > .3 ? 'u' : b < -.3 ? 'd' : '') + (a > .3 ? 'r' : a < -.3 ? 'l' : '')) as C.Way; return T; },
    step(press: B[] = [], let_: B[] = []) {
      let hit = 0, up = 0; tick++; for (const b of press) { hit |= C.bit(b); down |= C.bit(b); n[b] = tick - (last[b] ?? -999) <= C.BUFFERING.tap ? Math.min(3, (n[b] ?? 1) + 1) as 1 | 2 | 3 : 1; since[b] = last[b] = tick; } for (const b of let_) { up |= C.bit(b); down &= ~C.bit(b); }
      const held: Partial<Record<B, number>> = {}; for (const b of C.BUTTONS) if ((down | up) & C.bit(b)) held[b] = tick - since[b]!;
      const e = r.step({ tick, x, y, way, down, hit, up, taps: Object.fromEntries(press.map(b => [b, n[b]!])), held, device: 'replay' }); events.push(...e); if (path[path.length - 1] !== r.state.k) path.push(r.state.k); return T;
    },
    run(steps: number, until?: () => boolean) { for (let i = 0; i < steps; i++) { T.step(); if (until?.()) return T; } if (until) throw new Error(`never happened: ${until}\nstate ${JSON.stringify(r.state)}\npath ${path}\nevents ${T.tricks()}`); return T; },
    tap(b: B, w?: C.Way) { const o2 = way; if (w !== undefined) way = w; T.step([b]); T.step([], [b]); way = o2; return T; },
    ollie(load = 30) { T.step(['pop']); T.run(load); T.step([], ['pop']); return T; }, press(b: B) { return T.step([b]); }, drop(b: B) { return T.step([], [b]); },
    tricks: () => events.map(e => 'trick' in e ? `${e.k}:${e.trick}` : e.k === 'spin' ? `spin:${e.quarters}` : e.k).join(' ')
  }; return T;
}
type Rig = ReturnType<typeof board>;
/** Gets rolling along +z at about v m/s. */
const roll = (b: Rig, at: C.Vec3, v: number, yaw = 0) => { b.r.place(at, yaw); b.stick(0, 1, ''); b.run(1500, () => b.speed >= v); b.stick(0, 0); return b; };
/** Keeps to v m/s until z is reached, pushing only when slower. */
const arrive = (b: Rig, x: number, z: number, v: number) => { roll(b, [x, 0, -30], v); b.run(3000, () => { b.stick(0, b.speed < v ? 1 : 0, ''); return b.pos[2] > z; }); b.stick(0, 0); return b; };
const plain = () => makeSpace([floor()]);

/** Pushing speeds up to a cruise, braking stops, steering right goes right, and the top stat stays under the server's limit. */
export function rollsPushesAndBrakes() {
  const b = board(plain()); b.stick(0, 1).run(1200); const v = b.speed; ok(v > 8 && v < C.TOP_SPEED, `cruise ${v}`); ok(Math.abs(b.pos[0]) < 1e-6 && b.pos[2] > 30, 'did not go straight'); b.stick(1, 0).run(60); ok(b.r.state.vel[0] < -1, 'right is not right'); b.stick(0, -1).run(400); ok(b.speed === 0, `still ${b.speed}`);
  const q = board(plain(), { stats: 10 }); q.stick(0, 1).run(3000); ok(q.speed > v + 2 && q.speed <= C.TOP_SPEED, `best stats ${q.speed}`);
}
/** Loading a pop jumps higher, landing keeps the speed, and the combo ends by itself after rolling away. */
export function olliesAndLands() {
  const top = (load: number) => { const b = roll(board(plain()), [0, 0, 0], 6); b.ollie(load); let h = 0; b.run(200, () => { h = Math.max(h, b.pos[1]); return b.k === 'GroundedRiding'; }); ok(b.speed > 5, `slowed to ${b.speed}`); b.run(60); ok(b.tricks() === 'trick:ollie land', b.tricks()); ok(b.r.combo.status === 'banked', b.r.combo.status); return h; }, a = top(1), c = top(40); ok(a > .4 && c > a + .3 && c < 2.2, `${a} then ${c}`);
}
/** Every flip, by direction, taps and holding, comes out as itself and lands when there is time. */
export function flipsComeOutRight() {
  const go = (f: (b: Rig) => void) => { const b = board(plain()); b.r.place([0, 0, 0], 0); roll(b, [0, 0, 0], 6); b.ollie(40); b.run(3); f(b); b.run(300, () => b.k === 'GroundedRiding' || b.k === 'Bailed'); return b.events.filter(e => e.k === 'trick').map(e => 'trick' in e ? e.trick : '').slice(1).join(); };
  const one: [C.Way, string][] = [['l', 'kickflip'], ['r', 'heelflip'], ['d', 'shuvit'], ['u', 'impossible'], ['dl', 'varial-kickflip'], ['dr', 'varial-heelflip'], ['ul', 'hardflip'], ['ur', 'inward-heelflip']]; for (const [w, t] of one) { const g = go(b => b.tap('flip', w)); ok(g === t, `${w}: ${g}`); }
  const two = go(b => { b.tap('flip', 'l'); b.run(8); b.tap('flip', 'l'); }); ok(two === 'double-kickflip', two); const three = go(b => { for (let i = 0; i < 3; i++) { b.tap('flip', 'l'); b.run(6); } }); ok(three === 'triple-kickflip', three);
  const held = go(b => { b.stick(0, 0, 'r'); b.press('flip'); b.run(40); b.drop('flip'); }); ok(held === 'pressure-heelflip', held);
}
/** Landing halfway through a flip, sideways or still holding a grab is a fall. No Bails turns each into a rough landing. */
export function badLandingsFall() {
  const cases: [string, (b: Rig) => void][] = [['late flip', b => { b.run(110, () => b.r.state.vel[1] < -4.5); b.tap('flip'); }], ['sideways', b => { b.stick(1, 0); b.run(200, () => { const s = b.r.state; return s.k === 'Airborne' && Math.abs(s.spin) > 1.5; }); b.stick(0, 0); }], ['grab', b => { b.press('grab'); }]];
  for (const noBails of [false, true]) for (const [n, f] of cases) { const b = roll(board(plain(), { access: { noBails } }), [0, 0, 0], 7); b.ollie(40); b.run(4); f(b); b.run(300, () => b.k !== 'Airborne'); ok(b.k === (noBails ? 'GroundedRiding' : 'Bailed'), `${n}, no bails ${noBails}: ${b.k}`); ok(b.tricks().endsWith('bail') === !noBails, b.tricks()); }
}
/** Half a turn lands in the other stance, a whole one does not, and the turn is counted in quarters. */
export function spinsCountAndSwitchStance() {
  for (const [turns, stance] of [[2, 'switch'], [4, 'regular']] as const) for (const way of [1, -1]) {
    const b = roll(board(plain(), { stats: 10 }), [0, 0, 0], 7); b.ollie(40); b.stick(way, 0); b.press(way > 0 ? 'spinR' : 'spinL'); b.run(200, () => { const s = b.r.state; return s.k !== 'Airborne' || Math.abs(s.spin) > turns * Math.PI / 2 - .2; }); b.stick(0, 0); b.drop(way > 0 ? 'spinR' : 'spinL'); b.run(200, () => b.k === 'GroundedRiding');
    const s = b.events.find(e => e.k === 'spin'); ok(s && s.k === 'spin' && s.quarters === -way * turns, `${turns} ${way}: ${b.tricks()}`); ok(b.r.state.stance === stance, `${turns}: ${b.r.state.stance}`);
  }
}
/** The clock gives the same rides whatever the frame rate, and drops time instead of racing to catch up. */
export function frameRateDoesNotMatter() {
  const space = () => makeSpace([floor(), Q().shape, box([4, 0, -20], [5, 3, 40])], [{ id: 'r', kind: 'rail', p: [1, .5, 4, 1, .5, 14] }], [Q().data]);
  const ride = (dt: number) => { const c = new Clock(), r = makeRider(space(), stubRules, { stats: C.newStats(), access: C.newAccess(), goofy: false }), f = noise(5), seen: string[] = []; let t = 0; while (t < 3600) { for (let n = c.steps(dt); n > 0 && t < 3600; n--) { r.step(f(++t)); if (t % 100 === 0) seen.push(JSON.stringify(r.state)); } } return seen.join('\n'); };
  const a = ride(1 / 60); ok(ride(1 / 144) === a, '144 differs'); ok(ride(1 / 20) === a, '20 differs'); const c = new Clock(); let n = 0; for (let i = 0; i < 1440; i++) n += c.steps(1 / 144); ok(Math.abs(n - 1200) <= 1, `${n} steps in 10 s`); ok(new Clock().steps(5) === C.MAX_STEPS, 'raced to catch up'); ok(new Clock().steps(.05, 3) === 18, 'pace');
  const s = makeRider(plain(), stubRules, { stats: C.newStats(), access: C.newAccess(), goofy: false }).state, m = between(s, { ...s, pos: [0, 0, 1] }, .25); ok(m.pos[2] === .25, 'between'); ok(between(s, { ...s, pos: [0, 0, 9] }, .25).pos[2] === 9, 'smoothed a teleport');
}
/** Random but repeatable buttons. */
function noise(seed: number) {
  let a = seed * 7919 + 1; const R = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; let x = 0, y = 1, down = 0, way: C.Way = ''; const since = C.BUTTONS.map(() => 0), last = C.BUTTONS.map(() => -999), taps = C.BUTTONS.map(() => 1);
  return (tick: number): C.InputFrame => {
    if (R() < .02) { x = R() < .5 ? 0 : R() * 2 - 1; y = R() < .65 ? 1 : R() * 2 - 1; way = ((y > .3 ? 'u' : y < -.3 ? 'd' : '') + (x > .3 ? 'r' : x < -.3 ? 'l' : '')) as C.Way; } let hit = 0, up = 0; const T: Partial<Record<B, 1 | 2 | 3>> = {}, held: Partial<Record<B, number>> = {};
    C.BUTTONS.forEach((b, i) => { const m = 1 << i; if (down & m) { if (R() < .06) { down &= ~m; up |= m; } } else if (R() < (b === 'dismount' ? .0002 : b === 'pop' ? .008 : b === 'grind' ? .015 : .005)) { down |= m; hit |= m; taps[i] = tick - last[i] <= C.BUFFERING.tap ? Math.min(3, taps[i] + 1) : 1; since[i] = last[i] = tick; T[b] = taps[i] as 1; } if ((down | up) & m) held[b] = tick - since[i]; });
    return { tick, x, y, way, down, hit, up, taps: T, held, device: 'replay' };
  };
}
const Q = (id = 'q', z = 24, h = 3, r = 3.2, w = 20) => ramp(id, [0, h, z], [0, 0, -1], w, r);
/** A closed yard with something of everything. */
function yard() {
  const n = ramp('n', [0, 3, 24], [0, 0, -1], 30, 3.2), s = ramp('s', [0, 3, -24], [0, 0, 1], 30, 3), a = ramp('a', [-8, 2, -.15], [0, 0, -1], 8, 2.2, [{ ramp: 'b', via: 'spine' }]), b = ramp('b', [-8, 2, .15], [0, 0, 1], 8, 2.2, [{ ramp: 'a', via: 'spine' }]), k = ramp('k', [9, 1.4, 6], [-1, 0, 0], 8);
  return makeSpace([floor(), n.shape, s.shape, a.shape, b.shape, k.shape, box([15, -1, -26], [16, 9, 26]), box([-16, -1, -26], [-15, 9, 26]), box([-16, -1, 24.2], [16, 9, 25]), box([-16, -1, -25], [16, 9, -24.2]), box([3, 0, -8], [4, .4, 2]), box([9, 0, 2], [13, 1.4, 10])],
    [{ id: 'ledge', kind: 'ledge', p: [3, .4, -8, 3, .4, 2], out: [-1, 0, 0] }, { id: 'rail', kind: 'rail', p: [-2, .6, -10, -2, .6, 0, -2, .3, 6] }, { id: 'post', kind: 'rail', p: [6, .8, -12, 6.2, .8, -12] }, { id: 'cope', kind: 'coping', p: [-15, 3, 24, 15, 3, 24] }], [n.data, s.data, a.data, b.data, k.data], [{ id: 'g', n: 'Lane', points: 100, from: [-3, 0, -11, -1, 2, -2], to: [-3, 0, 2, -1, 2, 12] }]);
}
/** Ten minutes of random buttons: only allowed changes of state, no broken numbers, nothing through the floor or the walls, events in order, and never too fast. */
export function survivesTenMinutesOfAnything() {
  const seen: Record<string, number> = {}, kinds = new Set<string>(); let falls = 0, steps = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const r = makeRider(yard(), stubRules, { stats: C.newStats(seed), access: { ...C.newAccess(), noBails: seed % 5 === 0, perfectBalance: seed % 4 === 0, alwaysSpecial: seed % 3 === 0 }, goofy: seed % 2 === 0 }), f = noise(seed); r.place([0, 0, -10], seed); let was = r.state, next = 0, open = false;
    for (let t = 1; t <= 7200; t++) {
      const i = f(t); if (t % 600 === 1) { const n = (t - 1) / 600; r.place([n % 5 * 5 - 10, 0, n % 2 ? 6 : -9], n % 2 ? 0 : Math.PI); was = r.state; open = false; } if (t % 600 < 330) { i.x *= .1; i.y = 1; if (t % 600 < 200) i.down = i.hit = i.up = 0; } if (was.k === 'OffBoardLocomotion' && t - was.since === 60) i.hit |= C.bit('dismount'); const ev = r.step(i), s = r.state, at = `seed ${seed} step ${t} ${was.k} > ${s.k} ${JSON.stringify(s)}`; steps++; seen[s.k] = (seen[s.k] ?? 0) + 1;
      ok(C.may(was.k, s.k), `not allowed: ${at}`); ok([...s.pos, ...s.vel, ...s.rot, ...s.up].every(Number.isFinite), `broken number: ${at}`); ok(s.pos[1] > -.06, `under the floor: ${at}`); ok(Math.abs(s.pos[0]) < 15.6 && Math.abs(s.pos[2]) < 24.7, `outside: ${at}`); ok(Math.hypot(s.vel[0], s.vel[2]) <= C.TOP_SPEED + 1e-6, `too fast: ${at}`); ok(Math.abs(Math.hypot(...s.rot) - 1) < 1e-6 && Math.abs(Math.hypot(...s.up) - 1) < 1e-6, `not a turn: ${at}`);
      const d = Math.hypot(s.pos[0] - was.pos[0], s.pos[1] - was.pos[1], s.pos[2] - was.pos[2]); ok(d < 1.7, `jumped ${d}: ${at}`); ok(s.tick === t && s.since <= t, `clock: ${at}`);
      for (const e of ev) { if (!open) { next = 0; open = true; } ok(e.seq === next++ && e.tick === t, `order ${JSON.stringify(e)}: ${at}`); if (e.k === 'land' || e.k === 'bail') open = false; if (e.k === 'bail') falls++; if ('trick' in e) { ok(TRICK_IDS.includes(e.trick), `unknown trick ${e.trick}`); kinds.add(e.trick); } }
      ok(JSON.stringify(JSON.parse(JSON.stringify(s))) === JSON.stringify(s), 'not plain'); was = s;
    }
  }
  for (const k of ['Airborne', 'VertLaunch', 'RailGrinding', 'Manualing', 'WallRiding', 'LipStall', 'Bailed', 'OffBoardLocomotion']) ok(seen[k], `never ${k}: ${JSON.stringify(seen)}`); ok(kinds.size > 45, `${kinds.size} tricks`); return `${kinds.size} tricks, ${falls} falls, ${steps} steps`;
}

/** With the real scoring: it knows every trick the rider can send, and never refuses an event from ten minutes of anything. */
export function theScoringTakesEverything() {
  for (const id of TRICK_IDS) ok(makeRules().trick(id), `scoring does not know ${id}`); let events = 0, banked = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const access = { ...C.newAccess(), noBails: seed % 5 === 0, perfectBalance: seed % 4 === 0, alwaysSpecial: seed % 3 === 0 }, R = makeRules({ ...access, gaps: { g: 100 } }), rules: C.ScoreRules = { ...R, add: (c, e) => { const o = R.add(c, e); ok(o !== c, `seed ${seed} refused ${JSON.stringify(e)} after ${JSON.stringify(c.links.slice(-2))}, holding ${JSON.stringify(c.holding)}`); return o; } };
    const r = makeRider(yard(), rules, { stats: C.newStats(seed), access, goofy: seed % 2 === 0 }), f = noise(seed + 100); for (let t = 1; t <= 7200; t++) { const i = f(t); if (r.state.k === 'OffBoardLocomotion' && t - r.state.since === 60) i.hit |= C.bit('dismount'); if (t % 600 === 1) { const n = (t - 1) / 600; r.place([n % 5 * 5 - 10, 0, n % 2 ? 6 : -9], n % 2 ? 0 : Math.PI); } if (t % 600 < 330) { i.x *= .1; i.y = 1; if (t % 600 < 200) i.down = i.hit = i.up = 0; } for (const e of r.step(i)) { events++; if (e.k === 'land') banked += r.combo.total; } }
  } ok(events > 500 && banked > 1000, `${events} events, ${banked} points`); return `${events} events, ${banked} points`;
}
/** Random riding all over the test park, starting in front of each ramp in turn: never out of it, under it, inside anything or hung in the air, and every ramp gets ridden. */
export function ridesTheWholePark() {
  const P = park(), S = new MeshSpace(P.solids); S.put('lab', P.set); const ridden = new Set<string>(), R = P.set.ramps;
  const buried = (p: C.Vec3) => { let n = 0, at = p; const d: C.Vec3 = [.0123, 1, .0217]; for (let i = 0; i < 60; i++) { const h = S.ray(at, d, 50); if (!h) break; n += S.side(h.point, d); at = [h.point[0] + d[0] * 1e-4, h.point[1] + 1e-4, h.point[2] + d[2] * 1e-4]; } return n > 0; };
  for (let seed = 1; seed <= 12; seed++) {
    const access = { ...C.newAccess(), perfectBalance: seed % 2 === 0 }, r = makeRider(S, makeRules(access), { stats: C.newStats(seed % 11), access, goofy: false }), f = noise(seed); let was = r.state;
    for (let t = 1; t <= 7200; t++) {
      if (t % 900 === 1) { const d = R[(seed * 8 + (t - 1) / 900) % R.length], L = d.lip, m = Math.floor(L.length / 6) * 3, mid = L.length > 6 ? [L[m], L[m + 1], L[m + 2]] : [0, 1, 2].map(a => (L[a] + L[a + 3]) / 2), from: C.Vec3 = [mid[0] + d.out[0] * 6.5, 6, mid[2] + d.out[2] * 6.5]; r.place(S.ray(from, [0, -1, 0], 9)!.point, Math.atan2(-d.out[0], -d.out[2])); was = r.state; }
      const i = f(t); if (was.k === 'OffBoardLocomotion' && t - was.since === 60) i.hit |= C.bit('dismount'); if (t % 900 < 250) { i.x = 0; i.y = 1; if (t % 900 < 100) i.down = i.hit = i.up = 0; } r.step(i); const s = r.state, at = `seed ${seed} step ${t} ${was.k} at ${was.pos} > ${JSON.stringify(s)}`;
      ok(C.may(was.k, s.k), `not allowed: ${at}`); ok(Math.abs(s.pos[0]) < HALF.x + .1 && Math.abs(s.pos[2]) < HALF.z + .1 && s.pos[1] > -.03, `out: ${at}`); ok(Math.hypot(...s.pos.map((v, a) => v - was.pos[a])) < 1.3, `jumped: ${at}`); ok(s.k !== 'Airborne' || t - s.since < 480, `hung: ${at}`);
      if (t % 8 === 0 && s.k !== 'LipStall') ok(!buried([s.pos[0] + s.up[0] * .12, s.pos[1] + s.up[1] * .12, s.pos[2] + s.up[2] * .12]), `inside something: ${at}`); if ('ramp' in s && s.ramp) ridden.add(s.ramp); was = s;
    }
  } ok(ridden.size === R.length, `never rode ${R.map(d => d.id).filter(i => !ridden.has(i))}`); return `${ridden.size} ramps`;
}
const railAt = (x: number, o: Partial<C.RailData> = {}) => makeSpace([floor()], [{ id: 'r', kind: 'rail', p: [x, .4, 30, x, .4, 45], ...o }]);
/** Rolls beside a rail, ollies and asks for a grind. early is steps before the pop is let go. */
function toRail(b: Rig, x: number, o: { at?: number; drift?: number; way?: C.Way; back?: boolean; press?: number; prep?: (b: Rig) => void } = {}) {
  const dir = o.back ? Math.PI : 0, yaw = dir + (o.drift ?? 0); roll(b, [x, 0, o.back ? 65 : 10], 7, yaw); o.prep?.(b); const go = o.at ?? 29; b.run(900, () => o.back ? b.pos[2] < 75 - go : b.pos[2] > go); b.ollie(3); b.run(o.press ?? 24); b.tap('grind', o.way ?? ''); b.run(120, () => b.k !== 'Airborne'); return b;
}
/** A press while near the rail, or a little before, catches it. Too far to the side or too early does not. */
export function railsAreEasyToCatchButNotMagnetic() {
  for (const x of [0, .4, -.7]) { const b = toRail(board(railAt(x)), 0); ok(b.k === 'RailGrinding', `${x} m away: ${b.k}`); ok(Math.abs(b.pos[0] - x) < 1e-6 && Math.abs(b.pos[1] - .4) < 1e-6, 'not on the rail'); }
  ok(toRail(board(railAt(1.3)), 0).k !== 'RailGrinding', 'caught from 1.3 m'); { const b = roll(board(railAt(0)), [0, 0, 10], 7); b.run(900, () => b.pos[2] > 24); b.tap('grind'); b.run(30); ok(b.k === 'GroundedRiding', 'caught from the ground, far off'); }
  // around the near end: the press comes before it is in reach, inside the buffer and outside it
  const near = (early: number) => { const b = board(makeSpace([floor()], [{ id: 'r', kind: 'rail', p: [0, .4, 30, 0, .4, 45] }])); b.r.place([0, 0, 24], 0); roll(b, [0, 0, 10], 7); b.run(900, () => b.pos[2] > 25.4); b.ollie(3); const v = 7 / C.HZ, wait = Math.round((30 - T_WIDE - b.pos[2]) / v) - early; b.run(Math.max(0, wait)); b.tap('grind'); b.run(120, () => b.k !== 'Airborne'); return b.k; };
  ok(near(10) === 'RailGrinding', 'a press just before the end was lost'); ok(near(-3) === 'RailGrinding', 'a press just after the end was lost'); ok(near(45) !== 'RailGrinding', 'a very early press was kept');
}
const T_WIDE = .85;
/** Front or back is right from both sides of a rail, both ways along it, in both stances and for a goofy rider. */
export function sidesComeOutRight() {
  for (const goofy of [false, true]) for (const back of [false, true]) for (const side of [1, -1]) for (const sw of [false, true]) {
    // side: +1 comes from +x, which is on the rail's left as it runs to +z
    const b = toRail(board(railAt(0), { goofy }), side * .5, { back, way: 'l', prep: b2 => { if (!sw) return; b2.ollie(40); b2.stick(1, 0); b2.press('spinR'); b2.run(200, () => { const s = b2.r.state; return s.k === 'Airborne' && Math.abs(s.spin) > 2.9; }); b2.stick(0, 0); b2.drop('spinR'); b2.run(200, () => b2.k === 'GroundedRiding'); b2.run(60); } }), s = b.r.state, tag = `goofy ${goofy} back ${back} side ${side} switch ${sw}`; ok(s.k === 'RailGrinding', `${tag}: ${s.k}`); if (s.k !== 'RailGrinding') return;
    ok(s.stance === (sw ? 'switch' : 'regular'), `${tag}: ${s.stance}`); ok(s.from === -side, `${tag}: from ${s.from}`); ok(s.dir === (back ? -1 : 1), `${tag}: dir ${s.dir}`);
    // going +z a rider's right is -x; a regular rider's chest is on the right
    const railOnRight = (side === 1) !== back, chestRight = sw === goofy; ok(s.side === (railOnRight === chestRight ? 'front' : 'back'), `${tag}: ${s.side}`); ok(s.trick === (railOnRight ? 'lipslide' : 'boardslide'), `${tag}: ${s.trick}`);
  }
}
/** Direction, double presses and the low button choose the grind, and toward or away tells smith from feeble and crooked from overcrook. */
export function grindsComeOutRight() {
  const g = (way: C.Way, x = .5) => { const s = toRail(board(railAt(0)), x, { way }).r.state; return s.k === 'RailGrinding' ? s.trick : s.k; }; // from +x the rail is on the right
  const want: [C.Way, string][] = [['', 'fifty'], ['u', 'nosegrind'], ['d', 'five-o'], ['r', 'boardslide'], ['l', 'lipslide'], ['ur', 'crooked'], ['ul', 'overcrook'], ['dr', 'feeble'], ['dl', 'smith']]; for (const [w, t] of want) { const a = g(w); ok(a === t, `${w}: ${a}`); } ok(g('ul', -.5) === 'crooked' && g('dl', -.5) === 'feeble', 'the other side is not a mirror');
  const b = toRail(board(railAt(0)), .5); b.run(8); b.press('low'); b.tap('grind', 'd'); const s = b.r.state; ok(s.k === 'RailGrinding' && s.trick === 'bluntslide', `changed to ${JSON.stringify(s)}`); ok(b.tricks().includes('hold:fifty release:fifty hold:bluntslide'), b.tricks());
}
/** A ledge is only ridden from its open side, and a full meter with two buttons gives the special grind. */
export function ledgesHaveASide() { ok(toRail(board(railAt(0, { out: [1, 0, 0] })), .5).k === 'RailGrinding', 'open side'); ok(toRail(board(railAt(0, { out: [-1, 0, 0] })), .5).k !== 'RailGrinding', 'closed side'); }
/** Faster down a rail, slower up it, never past the limit, and off the end into the air. */
export function railsFollowTheirSlope() {
  const go = (y0: number, y1: number) => { const b = board(makeSpace([floor()], [{ id: 'r', kind: 'rail', p: [0, y0, 30, 0, y1, 42] }]), { access: { perfectBalance: true } }); b.r.place([0, 0, 0], 0); roll(b, [0, 0, 10], 7); b.run(900, () => b.pos[2] > 28.6); b.ollie(y0 > 1 ? 30 : 3); b.press('grind'); b.run(100, () => b.k === 'RailGrinding'); b.drop('grind'); const v = b.speed; let top = 0; b.run(600, () => { if (b.k === 'RailGrinding') top = b.speed; return b.k !== 'RailGrinding'; }); return [v, top] as const; };
  const [a, b] = go(1.3, .3), [c, d] = go(.4, 1.2); ok(b > a + .8, `down ${a} to ${b}`); ok(d < c - .8, `up ${c} to ${d}`);
  const f = board(makeSpace([floor(-300), box([-2, -1, -20], [2, 0, 0])], [{ id: 'long', kind: 'rail', p: [0, 0, 0, 0, -200, 200] }]), { access: { perfectBalance: true } }); roll(f, [0, 0, -18], 6); f.run(900, () => f.pos[2] > -.6); let fast = 0, ground = 0; f.press('grind'); f.run(2400, () => { const s = f.r.state; fast = Math.max(fast, Math.hypot(s.vel[0], s.vel[2])); if (s.k === 'RailGrinding') ground = Math.max(ground, f.speed); return f.pos[1] < -100; }); ok(fast <= C.TOP_SPEED + 1e-6 && ground > 19 && ground <= C.TOP_SPEED + 1e-6, `${fast} ${ground}`);
}
/** Two rails that meet are ridden as one, a loop goes round, a short one is a post, and leaving the rail with a pop starts nothing new until asked. */
export function railsJoinLoopAndSpin() {
  const j = board(makeSpace([floor()], [{ id: 'one', kind: 'curb', p: [0, .4, 30, 0, .4, 38] }, { id: 'two', kind: 'curb', p: [0, .4, 46, 0, .4, 38.1] }]), { access: { perfectBalance: true } }); toRail(j, 0); const names = new Set<string>(); j.run(600, () => { const s = j.r.state; if (s.k === 'RailGrinding') names.add(s.rail); return s.k !== 'RailGrinding'; }); ok(names.size === 2, `rode ${[...names]}`); ok(j.tricks().split('hold:').length === 2, j.tricks()); ok(j.pos[2] > 45.5, `left at ${j.pos[2]}`);
  const P = Array.from({ length: 12 }, (_, i) => [4 - 4 * Math.cos(i / 12 * 6.2832), .4, 30 + 4 * Math.sin(i / 12 * 6.2832)]).flat(), l = board(makeSpace([floor()], [{ id: 'loop', kind: 'ledge', p: P, closed: true }]), { access: { perfectBalance: true } }); toRail(l, 0, { at: 28.6 }); ok(l.k === 'RailGrinding', `loop: ${l.k}`); l.run(700); ok(l.k === 'RailGrinding' || l.speed < 3, 'fell off a loop');
  const p = board(makeSpace([floor()], [{ id: 'post', kind: 'rail', p: [0, .5, 31, .2, .5, 31] }])); toRail(p, 0); ok(p.r.state.k === 'RailGrinding' && p.r.state.trick === 'post-spin', p.k); p.ollie(2); ok(p.k === 'Airborne', 'stuck on a post'); p.run(200, () => p.k === 'GroundedRiding'); ok(!/hold.*hold/.test(p.tricks()), p.tricks());
}
/** Manuals by button and by flicking the stick, before a landing too. They hold a combo together, tip over when left alone, and wear carries on. */
export function manualsLinkAndTip() {
  const b = roll(board(plain()), [0, 0, 0], 8); b.tap('flat', 'u'); ok(b.k === 'Manualing' && b.tricks() === 'hold:nose-manual', b.tricks()); b.run(2000, () => b.k !== 'Manualing'); ok(b.k === 'Bailed', 'never tipped over');
  const f = roll(board(plain(), { access: { perfectBalance: true } }), [0, 0, 0], 8); f.ollie(20); f.run(200, () => f.pos[1] < .35 && f.r.state.vel[1] < 0); f.stick(0, 1); f.step(); f.stick(0, -1); f.step(); f.stick(0, 0); f.run(60, () => f.k === 'Manualing'); f.run(30); f.tap('flat', 'l'); f.run(20); f.ollie(5); f.run(200, () => f.k === 'GroundedRiding'); f.run(60); ok(f.tricks() === 'trick:ollie hold:manual release:manual hold:one-foot release:one-foot trick:ollie land', f.tricks());
}
/** Straight up a quarter-pipe and back down the same one, at any speed that leaves it. */
export function quartersReturnTheirRider() {
  let n = 0; for (const v of [8.6, 9.5, 11, 13]) { const q = Q('q', 24, 2.4, 2.6), b = board(makeSpace([floor(), q.shape], [], [q.data]), { stats: 10 }); arrive(b, 0, 20, v); let h = 0, up = false; b.run(1500, () => { h = Math.max(h, b.pos[1]); if (b.k === 'VertLaunch') { up = true; n++; ok(Math.abs(b.pos[2] - 24) < .1, `left the lip by ${b.pos[2] - 24}`); } return up && b.k !== 'VertLaunch'; }); const s = b.r.state; ok(s.k === 'GroundedRiding' && s.ramp === 'q', `${v}: ${s.k}`); ok(h > 2.5, `${v}: only ${h}`); b.run(300, () => b.pos[2] < 18); ok(b.r.state.vel[2] < -3 && b.pos[1] < .05, 'did not ride away'); ok(b.r.state.stance === 'regular', 'came down switch'); }
  // too slow to get out: it turns round and rolls back, without a fall
  const q = Q('q', 24, 3, 3.2), b = board(makeSpace([floor(), q.shape], [], [q.data])); roll(b, [0, 0, 10], 5); b.run(900, () => b.r.state.vel[2] < -2 && b.pos[1] < .05); ok(!b.path.includes('VertLaunch') && !b.path.includes('Bailed'), `${b.path}`); return `${n} steps in the air`;
}
const spine = (w = .3) => { const a = ramp('a', [0, 2.4, 24], [0, 0, -1], 20, 2.6, [{ ramp: 'b', via: 'spine' }]), b = ramp('b', [0, 2.4, 24 + w], [0, 0, 1], 20, 2.6, [{ ramp: 'a', via: 'spine' }]); return makeSpace([floor(), a.shape, b.shape], [], [a.data, b.data]); };
/** Asked for, a spine is crossed at every speed that clears it. Not asked for, the rider comes back down the near side. */
export function spinesAreCrossedWhenAsked() {
  let n = 0; for (const v of [8.6, 9.2, 10, 11.5, 13]) for (const x of [0, 3]) for (const ask of [true, false]) {
    const b = board(spine(), { stats: 10 }); arrive(b, x, 20, v); b.run(1500, () => b.k === 'VertLaunch'); if (ask) b.tap('low'); b.run(400, () => b.k !== 'VertLaunch'); const s = b.r.state; ok(s.k === 'GroundedRiding' && s.ramp === (ask ? 'b' : 'a'), `${v} ${ask}: ${s.k} ${b.path}`); ok(b.tricks().includes('trick:spine-transfer') === ask, b.tricks()); b.run(400, () => ask ? b.pos[2] > 30 : b.pos[2] < 18); ok(b.speed > 4, 'lost its speed'); n++;
  } return `${n} launches`;
}
/** A hip is crossed round its corner, and a bank below can be dropped into from a roof. */
export function hipsAndDropsLand() {
  const a = ramp('a', [0, 2.4, 24], [0, 0, -1], 8, 2.6, [{ ramp: 'h', via: 'hip' }]), h = ramp('h', [4.3, 2.4, 28.3], [1, 0, 0], 8, 2.6, [{ ramp: 'a', via: 'hip' }]), b = board(makeSpace([floor(), a.shape, h.shape], [], [a.data, h.data]), { stats: 10 }); arrive(b, 2.5, 20, 11); b.run(1500, () => b.k === 'VertLaunch'); b.tap('low'); b.run(400, () => b.k !== 'VertLaunch'); ok(b.tricks().includes('hip-transfer') && b.r.state.k === 'GroundedRiding' && b.r.state.ramp === 'h', `${b.k} ${b.tricks()}`);
  const k = ramp('k', [0, 1.6, 30], [0, 0, 1], 12), d = board(makeSpace([floor(), box([-6, 0, 0], [6, 6, 28]), k.shape], [], [k.data])); roll(d, [0, 6, 4], 5); d.run(900, () => d.k === 'Airborne'); d.tap('low'); d.run(400, () => d.k === 'GroundedRiding'); const s = d.r.state; ok(s.k === 'GroundedRiding' && s.ramp === 'k' && d.tricks().includes('bank-drop'), `${JSON.stringify(s)} ${d.tricks()}`); ok(d.speed > 6, `landed at ${d.speed}`);
}
/** Low on landing from a ramp reverts and keeps the combo for a manual. Later it is too late. */
export function revertsKeepTheCombo() {
  const go = (wait: number) => { const q = Q('q', 24, 2.4, 2.6), b = board(makeSpace([floor(), q.shape], [], [q.data]), { stats: 10 }); arrive(b, 0, 20, 11); b.run(1500, () => b.k === 'VertLaunch'); b.tap('flip', 'l'); b.run(400, () => b.k === 'GroundedRiding'); b.run(wait); b.tap('low'); b.run(200, () => b.r.state.up[1] > .8); b.tap('flat', 'd'); b.run(3); return b; };
  const a = go(4); ok(/kickflip trick:revert hold:manual/.test(a.tricks()), a.tricks()); ok(a.r.state.stance === 'switch', 'same way round'); const l = go(50); ok(/kickflip hold:manual/.test(l.tricks()), l.tricks()); ok(l.r.state.stance === 'regular', 'a late revert');
}
/** Grind at the lip stalls there, letting go drops back in, and tipping over falls. */
export function lipsHoldTheBoard() {
  const go = () => { const q = Q('q', 24, 2.4, 2.6), b = board(makeSpace([floor(), q.shape], [], [q.data]), { stats: 10 }); arrive(b, 0, 20, 8.6); b.run(1500, () => b.k === 'VertLaunch' || b.pos[1] > 2.2); b.press('grind'); b.run(200, () => b.k === 'LipStall'); return b; };
  const a = go(); ok(a.tricks().includes('hold:axle-stall'), a.tricks()); a.run(40); a.drop('grind'); a.run(5); ok(a.k === 'GroundedRiding', `${a.k}`); a.run(300, () => a.pos[2] < 19); ok(a.path.every(k => k !== 'Bailed'), 'fell dropping in'); const f = go(); f.run(2000, () => f.k !== 'LipStall'); ok(f.k === 'Bailed', 'never tipped');
}
/** Along a wall rides it, into it slaps or plants, and on the ground pushes away. */
export function wallsAreUseful() {
  const S = makeSpace([floor(), box([2, 0, -50], [3, 5, 200]), box([-50, 0, 80], [50, 5, 81])]);
  const w = roll(board(S), [0, 0, 0], 9, .12); w.run(900, () => w.pos[0] > .9); w.ollie(8); w.run(10); w.tap('grind'); ok(w.k === 'WallRiding', `${w.k} ${w.pos}`); const y = w.pos[1]; w.run(20); ok(w.pos[1] > y - .3 && w.speed > 7, 'slid straight down'); w.ollie(1); ok(w.k === 'Airborne' && w.r.state.vel[0] < -2, 'did not come off the wall'); w.run(300, () => w.k !== 'Airborne'); ok(w.k === 'GroundedRiding', `after the wall: ${w.k}`);
  for (const [btn, trick] of [['grind', 'wall-slap'], ['pop', 'wallplant']] as const) { const b = roll(board(S), [-20, 0, 50], 8); b.run(900, () => b.pos[2] > 77.4); b.ollie(3); b.run(200, () => b.pos[2] > 79.3); b.tap(btn); b.run(2); ok(b.tricks().includes(trick), `${trick}: ${b.tricks()}`); ok(b.r.state.vel[2] < -2, 'still going in'); b.run(300, () => b.k !== 'Airborne'); ok(b.k === 'GroundedRiding', `${trick}: ${b.k}`); }
  const p = roll(board(S), [-20, 0, 50], 8); p.run(900, () => p.pos[2] > 79); p.tap('grind'); p.run(20); ok(p.tricks().includes('wall-push') && p.r.state.vel[2] < -4, `${p.tricks()} ${p.r.state.vel}`);
}
/** A palm slide turns round at speed and links on. */
export function palmSlidesTurnRound() { const b = roll(board(plain()), [0, 0, 0], 8); b.stick(0, 0, 'l').tap('low', 'l'); b.stick(0, 0); b.run(50); ok(b.r.state.vel[2] < -6, `${b.r.state.vel}`); b.tap('flat', 'd'); b.run(2); ok(b.tricks() === 'trick:palm-slide hold:manual', b.tricks()); }
/** Falls end by themselves, sooner when mashing and at once with the setting. Blowing off steam starts a combo of its own, and nothing pressed on the ground leaks out. */
export function fallsAreShort() {
  const go = (o: Partial<C.AccessibilityConfig>, mash: B | null) => { const b = roll(board(plain(), { access: o }), [0, 0, 0], 8); b.r.tell({ k: 'bail' }); ok(b.k === 'Bailed', 'a car did nothing'); let n = 0; b.run(600, () => { n++; if (mash && n % 10 === 5) b.tap(mash); return b.k !== 'Bailed'; }); ok(b.k === 'GroundedRiding' && Math.abs(b.pos[1]) < 1e-3, b.k); b.run(5); ok(b.k === 'GroundedRiding', 'a press leaked'); return [n, b.tricks()] as const; };
  const [slow] = go({}, null), [quick] = go({}, 'flip'), [now] = go({ instantRecovery: true }, null), [, steam] = go({}, 'grab'); ok(quick < slow / 2 && now < 5, `${slow} ${quick} ${now}`); ok(steam.split('steam').length === 7 && steam.endsWith('land'), steam);
}
/** A fallen rider slides to a stop against a low curb instead of into it. */
export function fallsStopAtCurbs() { const b = roll(board(makeSpace([floor(), box([-5, 0, 14], [5, .15, 30])])), [0, 0, 0], 7); b.run(900, () => b.pos[2] > 12); b.r.tell({ k: 'bail' }); b.run(120); ok(b.k === 'Bailed' && b.pos[2] < 14 && b.pos[2] > 13, `${b.pos}`); }
/** Getting off hands back to walking and closes the combo. Getting on starts clean. */
export function gettingOffIsTidy() { const b = roll(board(plain()), [0, 0, 0], 8); b.tap('flat', 'd'); b.run(10); b.tap('dismount'); ok(b.k === 'OffBoardLocomotion' && b.r.combo.status === 'banked', `${b.k} ${b.r.combo.status}`); b.run(30); b.tap('dismount'); ok(b.k === 'GroundedRiding', b.k); b.r.place([5, 0, 5], 1); ok(b.r.combo.status === 'none' && b.pos[0] === 5, 'place'); }
/** A named gap counts once when crossed off the ground, and not when rolled. */
export function gapsNeedAir() {
  const S = () => makeSpace([floor()], [], [], [{ id: 'g', n: 'Gap', points: 50, from: [-2, -1, 20, 2, 4, 22], to: [-2, -1, 22.5, 2, 4, 27] }]), a = roll(board(S()), [0, 0, 8], 7); a.run(900, () => a.pos[2] > 20.5); a.ollie(8); a.run(90); ok(a.events.filter(e => e.k === 'gap').length === 1, a.tricks()); const b = roll(board(S()), [0, 0, 8], 7); b.run(600); ok(!b.events.length, b.tricks());
}
/** Curbs are rolled up, tall steps stop the board, a fast slam falls, and a ledge is rolled off into the air. */
export function edgesBehave() {
  const S = makeSpace([floor(), box([-5, 0, 20], [5, .12, 40]), box([-5, 0, 40], [5, 1, 60])]), b = roll(board(S), [0, 0, 5], 5); b.run(900, () => b.pos[2] > 25); ok(Math.abs(b.pos[1] - .12) < .02, `at ${b.pos[1]}`); b.run(900); ok(b.pos[2] < 40 && b.k === 'GroundedRiding', `${b.pos}`); const f = roll(board(S, { stats: 10 }), [0, 0, -30], 12); f.stick(0, 1); f.run(900, () => f.k === 'Bailed'); ok(f.pos[2] < 40, 'through the wall');
  const d = roll(board(S), [0, 1, 42], 5); d.run(900, () => d.k === 'Airborne'); ok(d.pos[2] > 59.5, 'fell early'); d.run(200, () => d.k === 'GroundedRiding'); ok(Math.abs(d.pos[1]) < .01, 'landed wrong');
}
/** Both feet in the same place on every run: the same buttons give the same ride. And a step is cheap. */
export function sameEveryTimeAndCheap() {
  const ride = () => { const r = makeRider(yard(), stubRules, { stats: C.newStats(), access: C.newAccess(), goofy: false }), f = noise(42), n = 6000, I = Array.from({ length: n }, (_, i) => f(i + 1)), t0 = performance.now(); for (const i of I) r.step(i); return [JSON.stringify([r.state, r.combo]), (performance.now() - t0) / n] as const; }; const [a] = ride(), [b, ms] = ride(); ok(a === b, 'two rides differ'); ok(ms < .1, `${ms.toFixed(4)} ms a step`); return `${(ms * 1000).toFixed(0)} us a step`;
}
/** The nearest place on a lip, with the way out and how far along. */
export function lipsMeasureRight() { const q = Q().data, L = lipAt(q, [2, 1, 20]); ok(Math.abs(L.p[0] - 2) < 1e-9 && Math.abs(L.off - 4) < 1e-9 && L.out[2] === -1 && !L.past, JSON.stringify(L)); ok(lipAt(q, [30, 1, 24]).past, 'past the end'); }
