// Points, multiplier, balance, special meter and slow motion (server/skate, docs/pa/SKATE-PLAN.md).
import { spawnSync } from 'child_process';
import { FAMILIES, HZ, LINKS_KEPT, type Balance, type ComboSnapshot, type Meter, type NewEvent, type ScoreRules, type TrickEvent } from '../src/skate/contracts';
import { FOCUS, focus, makeRules, newFocus, rules, tally, TUNE } from '../server/skate/score.js';
import { meterOf, trick, TRICKS } from '../server/skate/tricks.js';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); }, is = (a: unknown, b: unknown, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`);
type Row = [number, NewEvent];
/** Sends events at the given steps, numbered as a rider would, and insists each is taken. */
function play(rows: Row[], c = rules.fresh(), r: ScoreRules = rules) { for (const [tick, e] of rows) { const n = r.add(c, { ...e, seq: c.next, tick } as TrickEvent); ok(n !== c, `refused ${JSON.stringify(e)} at ${tick}`); c = n; } return c; }
const T = (id: string, on?: string, stance: 'regular' | 'switch' = 'regular'): NewEvent => ({ k: 'trick', trick: id, stance, ...(on ? { on } : {}) }), H = (id: string, on?: string): NewEvent => ({ k: 'hold', trick: id, stance: 'regular', ...(on ? { on } : {}) }), R = (id: string): NewEvent => ({ k: 'release', trick: id });
const SPIN = (quarters: number): NewEvent => ({ k: 'spin', quarters }), LAND: NewEvent = { k: 'land', clean: true }, FALL: NewEvent = { k: 'bail' };
const refused = (c: ComboSnapshot, e: unknown, m: string, r = rules) => ok(r.add(c, e as TrickEvent) === c, `took ${m}`);
const full = (r = rules) => ({ ...r.fresh(), special: 1000 });
/** mulberry32: the same numbers every run. */
const dice = (a: number) => () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** Every trick has its own id and name, a known family and whole points, and the plan's own names are used. */
export function theTrickListIsSound() {
  ok(new Set(TRICKS.map(t => t.id)).size === TRICKS.length && new Set(TRICKS.map(t => t.n)).size === TRICKS.length, 'two share an id or a name');
  for (const t of TRICKS) { ok(FAMILIES.includes(t.family), `${t.id}: family`); ok(/^[a-z0-9-]+$/.test(t.id), `${t.id}: id`); for (const n of [t.base, t.hold ?? 0, t.steps ?? 0]) ok(Number.isInteger(n) && n >= 0 && n <= 5000, `${t.id}: ${n}`); ok(trick(t.id) === t && Object.isFrozen(t), t.id); ok((t.family === 'flip') === !!t.steps, `${t.id}: landing time`); }
  for (const f of FAMILIES) ok(TRICKS.some(t => t.family === f), `no ${f}`); for (const [id, n] of [['post-spin', 'Post Spin'], ['palm-slide', 'Palm Slide'], ['wall-slap', 'Wall Slap'], ['steam', 'Blow Off Steam'], ['run-mount', 'Running Mount']]) is(trick(id)?.n, n, id);
  ok(!/natas|bert|sticker|freak|caveman/i.test(JSON.stringify(TRICKS)), 'a name from the brief is left'); ok(trick('__proto__') === undefined && trick('nope') === undefined, 'made a trick up'); is([meterOf('smith'), meterOf('manual'), meterOf('disaster'), meterOf('indy'), meterOf('pivot'), meterOf('nope')], ['grind', 'manual', 'lip', null, null, null], 'meters');
}
/** A line worked out by hand: flip, turn, grind, flip, manual. */
export function aComboAddsUp() {
  let c = play([[100, T('ollie')], [105, T('kickflip')], [150, SPIN(2)], [150, H('fifty', 'a')]]); // 25 + 100 + a quarter of 100 for a half turn + 100
  is([c.base, c.mult, c.total, c.from, c.tick, c.next, c.status], [250, 2, 500, 100, 150, 4, 'open'], 'on the rail'); is(rules.worth(c, 150 + HZ), 700, 'a second in'); is(rules.worth(c, 150 + HZ), 700, 'asked again');
  c = play([[270, R('fifty')], [275, T('heelflip')], [320, H('manual')]], c); // + 100 held, + 100, + 100 and 200 for going from rail to ground on a flip
  is([c.base, c.mult, c.total, c.lastOn], [750, 4, 3000, 'a'], 'in the manual'); is(c.links.map(l => l.points), [25, 125, 200, 100, 300], 'lines'); is(c.links[1].spin, 2, 'turn');
  c = play([[440, LAND]], c); is([c.status, c.base, c.total, c.holding, c.count], ['banked', 830, 3320, null, 5], 'landed'); is(rules.worth(c, 9999), 3320, 'worth after'); refused(c, { ...T('kickflip'), seq: c.next, tick: 500 }, 'an event after the end');
}
/** Every repeat loses 10% of the base, to a floor of 10% from the tenth on, apart for each stance and through the whole run. */
export function repeatsLoseTenPercent() {
  let c = rules.fresh(); const got: number[] = []; for (let i = 0; i < 13; i++) { c = play([[i * 100, T('kickflip')], [i * 100 + 50, i % 3 ? LAND : FALL]], c); got.push(c.links[0].points); c = rules.fresh(c); }
  is(got, [100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 10, 10, 10], 'points'); is(c.done, { 'regular:kickflip': 13 }, 'count'); c = play([[5000, T('kickflip', undefined, 'switch')], [5050, T('heelflip')]], c); is(c.links.map(l => l.points), [100, 100], 'switch is counted apart');
  c = play([[0, H('smith', 'a')], [120, R('smith')], [200, H('smith', 'b')], [320, R('smith')]]); is(c.links.map(l => l.points), [325, Math.floor(175 * .9) + 135], 'held points lose too');
}
/** The multiplier goes up for a trick unlike the two before it, and not for moves that only link. */
export function varietyRaisesTheMultiplier() {
  const m = (...ids: string[]) => play(ids.map((id, i): Row => [i * 50, T(id)])).mult; is([m('ollie'), m('kickflip'), m('kickflip', 'kickflip'), m('kickflip', 'heelflip', 'kickflip'), m('kickflip', 'heelflip', 'shuvit', 'kickflip'), m('kickflip', 'revert', 'heelflip'), m('kickflip', 'ollie', 'kickflip')], [0, 1, 1, 2, 4, 2, 1], 'multiplier');
  is(play([[0, T('ollie')]]).total, 25, 'no multiplier counts as one'); is(play([[0, T('kickflip')], [50, T('kickflip', undefined, 'switch')]]).mult, 2, 'the other stance is another trick');
}
/** Turns count for the last trick in that air, or alone. */
export function turnsCountOnce() {
  let c = play([[0, T('360-flip')], [60, SPIN(-4)]]); is([c.base, c.links[0].points, c.links[0].spin], [525, 525, -4], 'full turn'); c = play([[90, SPIN(4)]], c); is(c.links.map(l => [l.trick, l.points]), [['360-flip', 525], ['spin', 100]], 'the next turn is its own');
  c = play([[0, SPIN(6)]]); is([c.base, c.mult, c.links[0]], [150, 1, { trick: 'spin', stance: 'regular', points: 150, spin: 6 }], 'a turn alone'); refused(rules.fresh(), { ...SPIN(1), seq: 0, tick: 1 }, 'a quarter turn as a combo'); c = play([[0, H('indy')], [60, R('indy')], [70, SPIN(2)]]); is(c.base, 250, 'with a grab');
  c = play([[0, H('fifty', 'a')], [60, R('fifty')], [90, SPIN(1)]]); is([c.count, c.base, c.next], [1, 150, 3], 'a quarter turn in a combo');
}
/** Riding the last rail again pays a quarter and costs a multiplier, even with a manual between. Another rail clears it. */
export function theSameRailTwicePaysLittle() {
  const twice = play([[0, H('fifty', 'a')], [120, R('fifty')], [130, H('manual')], [140, R('manual')], [150, H('smith', 'a')], [270, R('smith')]]), apart = play([[0, H('fifty', 'a')], [120, R('fifty')], [130, H('manual')], [140, R('manual')], [150, H('smith', 'b')], [270, R('smith')]]);
  is([twice.links[2].points, twice.mult], [43 + 37, 1], 'same'); is([apart.links[2].points, apart.mult], [325, 3], 'other'); ok(twice.wear.grind === apart.wear.grind + TUNE.wearSame, 'no extra wear'); const back = play([[300, H('boardslide', 'a')]], apart); is(back.links[3].points, 150, 'back after another');
  is(rules.worth(play([[0, H('fifty', 'a')], [120, R('fifty')], [130, H('smith', 'a')]]), 250), 200 + 43 + 37, 'worth sees it too');
}
/** A held trick pays in full, then less, then nothing more. A special one loses what it made. */
export function holdingTooLongDoesNotPay() {
  const at = (id: string, s: number, c = rules.fresh()) => rules.worth(play([[0, H(id, 'a')]], c), s * HZ); is([1, 10, 14, 60, 600].map(s => at('fifty', s)), [200, 1100, 1200, 2350, 2350], 'grind');
  is([0, 1, 3, 4, 6, 60].map(s => at('log-roll', s, full())), [1200, 1700, 2700, 2200, 1200, 1200], 'special'); is(play([[0, H('log-roll', 'a')], [600, LAND]], full()).total, 1700, 'landed late');
}
/** Three reverts are free. More pay nothing and take the multiplier down. */
export function tooManyRevertsCost() {
  const c = play([[0, T('kickflip')], [50, T('360-flip')], [100, T('hardflip')], ...[1, 2, 3].map((i): Row => [100 + i * 10, T(i % 2 ? 'revert' : 'palm-slide')])]); is([c.mult, c.reverts], [3, 3], 'free'); let d = play([[200, T('revert')]], c); is([d.mult, d.base, d.reverts], [2, c.base, 4], 'fourth'); d = play([[210, T('revert')], [220, T('revert')]], d); is(d.mult, 1, 'never under one');
  is(play([1, 2, 3, 4, 5].map((i): Row => [i, T('revert')])).mult, 0, 'reverts alone');
}
/** Flips from one surface to another earn a bonus. Rolling between them, the same kind of surface, or no flip does not. */
export function quickChangesPay() {
  const last = (...r: NewEvent[]) => play(r.map((e, i): Row => [i, e])).links.at(-1)!.points; const a = [H('fifty', 'a'), R('fifty')];
  is(last(...a, T('kickflip'), H('smith', 'b')), 375, 'rail to rail'); is(last(...a, T('ollie'), T('kickflip'), T('heelflip'), H('axle-stall', 'r')), 300, 'rail to lip'); is(last(...a, T('kickflip'), T('wallride', 'w')), 400, 'rail to wall'); is(last(...a, H('smith', 'b')), 175, 'no flip'); is(last(...a, T('ollie'), H('smith', 'b')), 175, 'only an ollie');
  is(last(...a, T('kickflip'), T('revert'), H('manual')), 100, 'touched down'); is(last(H('manual'), R('manual'), T('kickflip'), H('nose-manual')), 100, 'ground to ground'); is(last(T('kickflip'), H('fifty', 'a')), 100, 'from nowhere'); is(last(T('kickflip'), T('kickflip'), ...a, T('kickflip'), H('manual')), 100 + 160, 'a worn flip gives less');
}
/** Wear stays across ollies and adds up, each meter by itself, and a new combo is fresh. */
export function wearLasts() {
  let c = play([[0, H('fifty', 'a')], [600, R('fifty')]]); is(c.wear, { grind: 30 + 250, manual: 0, lip: 0 }, 'one rail'); c = play([[610, T('kickflip')], [660, H('smith', 'b')], [1260, R('smith')], [1270, H('manual')], [1390, R('manual')]], c); is(c.wear, { grind: 560, manual: 80, lip: 0 }, 'two rails and a manual');
  c = play([[1400, H('fifty', 'c')], [99999, R('fifty')]], c); is(c.wear.grind, 1000, 'full'); is(rules.fresh(play([[100000, LAND]], c)).wear, { grind: 0, manual: 0, lip: 0 }, 'new combo');
}
/** The meter fills with points, opens special moves when full, is spent by them and lost in a fall. */
export function specialIsEarnedAndSpent() {
  let c = play([[0, T('360-flip')]]); is(c.special, 70, 'fills'); refused(c, { ...T('riptide-flip'), seq: 1, tick: 9 }, 'a special move too early'); c = play([[0, T('riptide-flip')]], full()); is([c.special, c.base], [500, 1500], 'spent'); refused(c, { ...T('storm-front'), seq: 1, tick: 9 }, 'two in a row');
  c = play([[0, T('kickflip')], [1, FALL]], full()); is([c.special, c.total, c.status], [0, 0, 'lost'], 'fell'); is(play([[0, FALL]], full()).special, 0, 'fell with no combo'); c = play([[0, T('360-flip')], [60, LAND]]); is([c.special, rules.fresh(c).special], [105, 105], 'clean landing, and carried on');
  const crooked = play([[0, T('360-flip')], [60, { k: 'land', clean: false }]]); is([crooked.total, crooked.special], [315, 70], 'crooked');
}
/** Blowing off steam brings some of the meter back after a fall. It is worth no points and cannot fill it. */
export function steamFillsOnlySome() {
  let c = rules.fresh(play([[0, T('kickflip')], [9, FALL]])); c = play(Array.from({ length: 20 }, (_, i): Row => [10 + i, T('steam')]), c); is([c.special, c.base, c.total, c.mult], [600, 0, 0, 0], 'steam'); is(play([[0, T('steam')]], { ...rules.fresh(), special: 800 }).special, 800, 'takes none away'); refused(play([[0, T('kickflip')]]), { ...T('steam'), seq: 1, tick: 5 }, 'steam in a combo');
}
/** Gaps pay what the spot says, less each time, and can be crossed on a rail. */
export function gapsPay() {
  const r = makeRules({ gaps: { creek: 1000 } }), g: NewEvent = { k: 'gap', gap: 'creek' }; const c = play([[0, H('fifty', 'a')], [5, g], [9, g]], r.fresh(), r); is([c.base, c.mult, c.count, c.holding?.trick], [2000, 1, 1, 'fifty'], 'twice'); for (const gap of ['nope', 'toString', '__proto__', '', 7]) refused(r.fresh(), { k: 'gap', gap, seq: 0, tick: 0 }, `gap ${gap}`, r); is(play([[0, g]]).base, TUNE.gap, 'with no list');
}
/** Off the board the combo waits, tricks on it are refused, and getting back on carries on. */
export function runningKeepsTheCombo() {
  refused(rules.fresh(), { k: 'off', seq: 0, tick: 0 }, 'off with no combo'); let c = play([[0, H('fifty', 'a')], [120, { k: 'off' }]]); is([c.base, c.holding], [200, { trick: 'run-out', since: 120 }], 'off'); for (const e of [T('kickflip'), H('manual'), R('run-out'), LAND, { k: 'off' }, SPIN(2)]) refused(c, { ...e, seq: c.next, tick: 130 }, `${e.k} on foot`);
  c = play([[200, { k: 'on' }], [201, T('run-mount')], [210, T('kickflip')], [250, LAND]], c); is([c.base, c.mult, c.total], [400, 2, 800], 'back on'); refused(play([[0, T('kickflip')]]), { k: 'on', seq: 1, tick: 1 }, 'on while on');
}
/** Anything broken changes nothing and never throws. */
export function brokenEventsChangeNothing() {
  const c = play([[10, T('kickflip')], [50, H('manual')]]), e = { seq: 2, tick: 60, stance: 'regular' };
  const bad: unknown[] = [null, undefined, 7, 'x', [], {}, { ...e }, { ...e, k: 'nope' }, { ...e, k: 'constructor' }, { ...e, k: 'release', trick: 'fifty' }, { ...e, k: 'release' }, { ...e, k: 'hold', trick: 'fifty', on: 'a' }, { ...e, k: 'trick', trick: 'heelflip' }, { ...e, k: 'on' }, { ...e, k: 'land' }, { ...e, k: 'gap' }];
  for (const x of bad) refused(c, x, JSON.stringify(x)); for (const seq of [1, 3, -1, 2.5, NaN, '2', undefined]) refused(c, { k: 'release', trick: 'manual', tick: 60, seq }, `number ${seq}`); for (const tick of [49, -1, 60.5, NaN, Infinity, 2 ** 60, '60', undefined]) refused(c, { k: 'release', trick: 'manual', tick, seq: 2 }, `step ${tick}`);
  const f = rules.fresh(), z = { seq: 0, tick: 0, stance: 'regular' }; for (const x of [{ k: 'trick', trick: 'nope' }, { k: 'trick', trick: '__proto__' }, { k: 'trick', trick: { toString: 1 } }, { k: 'trick', trick: 'fifty', on: 'a' }, { k: 'hold', trick: 'kickflip' }, { k: 'hold', trick: 'fifty' }, { k: 'hold', trick: 'fifty', on: '' }, { k: 'hold', trick: 'fifty', on: 'x'.repeat(121) }, { k: 'trick', trick: 'spin' }, { k: 'trick', trick: 'run-out' }, { k: 'trick', trick: 'kickflip', stance: 'goofy' }, { k: 'spin', quarters: 41 }, { k: 'spin', quarters: 2.5 }, { k: 'spin', quarters: 1e300 }, { k: 'spin' }, { k: 'land', clean: true }]) refused(f, { ...z, ...x }, JSON.stringify(x));
  for (const t of [NaN, -5, 1e300, 0]) ok(rules.worth(c, t) === c.total, `worth at ${t}`); ok(Number.isSafeInteger(rules.worth(c, Number.MAX_SAFE_INTEGER)), 'far future');
}
/** Random rides, good and broken: arguments are never changed, the same list gives the same answer, numbers stay whole, and worth agrees with letting go. */
export function sameEventsSameScore() {
  const freeze = <V>(o: V): V => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
  for (let seed = 1; seed <= 60; seed++) {
    const run = dice(seed), list: TrickEvent[] = []; let c = freeze(rules.fresh()), tick = 0;
    for (let i = 0; i < 400; i++) {
      if (c.status === 'banked' || c.status === 'lost') c = freeze(rules.fresh(c)); tick += Math.floor(run() * 200); const t = TRICKS[Math.floor(run() * TRICKS.length)], q = run(), stance = run() < .3 ? 'switch' : 'regular', on = 'abc'[Math.floor(run() * 3)];
      const n: NewEvent = c.holding && q < .5 ? c.holding.trick === 'run-out' ? { k: 'on' } : R(c.holding.trick) : q < .75 ? { k: t.hold ? 'hold' : 'trick', trick: t.id, stance, on } : q < .85 ? SPIN(Math.floor(run() * 13) - 6) : q < .9 ? { k: 'gap', gap: on } : q < .93 ? { k: 'off' } : q < .96 ? { k: 'land', clean: run() < .5 } : q < .97 ? FALL : T('nope');
      const e = freeze({ ...n, seq: c.next, tick } as TrickEvent), w = rules.worth(c, tick), o = freeze(rules.add(c, e)); is(rules.add(c, e), o, 'second time'); is(rules.add(JSON.parse(JSON.stringify(c)), e), o, 'after being saved'); if (o === c) continue;
      if (e.k === 'release') ok(o.total === w, `worth ${w}, let go ${o.total}`); list.push(e); c = o;
      for (const v of [c.base, c.mult, c.total, c.special, c.count, c.reverts, ...Object.values(c.wear), ...Object.values(c.done), ...c.links.flatMap(l => [l.points, l.spin])]) ok(Number.isSafeInteger(v), `${v} is not whole`);
      ok(c.special >= 0 && c.special <= 1000 && Object.values(c.wear).every(v => v >= 0 && v <= 1000) && c.links.length <= LINKS_KEPT && c.mult >= 0, 'out of range'); if (c.status === 'open') ok(c.total === c.base * Math.max(1, c.mult) && c.links.length === Math.min(LINKS_KEPT, c.count), 'does not add up');
    }
    ok(list.length > 100, `only ${list.length} taken`); is(tally(list)!.last, c, 'tally'); ok(tally([...list.slice(0, 5), ...list.slice(6)]) === null, 'a missing event passed');
  }
}
/** Tricks against the rules earn less than riding well for the same 30 seconds. */
export function exploitsLoseToHonestPlay() {
  const flips = ['kickflip', 'heelflip', 'varial-kickflip', 'hardflip', '360-flip', 'impossible'], grinds = ['fifty', 'smith', 'boardslide', 'crooked', 'five-o', 'feeble'], honest: Row[] = [];
  for (let i = 0; i < 12; i++) { const t = i * 300; honest.push([t, T(flips[i % 6])], [t + 60, i % 3 === 2 ? H(i % 2 ? 'manual' : 'nose-manual') : H(grinds[i % 6], `r${i}`)], [t + 240, R(i % 3 === 2 ? i % 2 ? 'manual' : 'nose-manual' : grinds[i % 6])]); }
  const every = (gap: number, f: (t: number, i: number) => Row[]) => Array.from({ length: Math.floor(3600 / gap) }, (_, i) => f(i * gap, i)).flat(), end = (rows: Row[]) => play([...rows, [3600, LAND]]).total, good = end(honest);
  const cheats = { 'hopping on one rail': every(60, t => [[t, H('fifty', 'a')], [t + 30, R('fifty')]]), 'flips on one rail': every(120, (t, i) => [[t, T(flips[i % 6])], [t + 50, H(grinds[i % 6], 'a')], [t + 100, R(grinds[i % 6])]]), 'endless reverts': every(20, t => [[t, T('revert')]]), 'reverts between flips': every(80, t => [[t, T('kickflip')], [t + 60, T('revert')]]), 'tapping a manual': every(12, t => [[t, H('manual')], [t + 6, R('manual')]]), 'tapping two manuals': every(12, (t, i) => { const m = i % 2 ? 'manual' : 'nose-manual'; return [[t, H(m)], [t + 6, R(m)]]; }), 'one flip over and over': every(50, t => [[t, T('kickflip')]]), 'one long grind': [[0, H('bluntslide', 'a')]] as Row[] };
  for (const [n, rows] of Object.entries(cheats)) { const s = end(rows); ok(s * 3 < good, `${n}: ${s} against ${good}`); } return `honest ${good}`;
}
/** An hour without landing stays exact and small, even at the caps. */
export function anHourLongComboStaysExact() {
  let c = rules.fresh(); const f = TRICKS.filter(t => t.family === 'flip' && !t.special); for (let i = 0; i < 3600 * HZ / 60; i++) c = rules.add(c, { ...T(f[i % f.length].id), seq: c.next, tick: i * 60 } as TrickEvent); ok(c.next === 7200 && c.count === 7200 && Number.isSafeInteger(c.total) && c.links.length === LINKS_KEPT && JSON.stringify(c).length < 6000, `${c.next} ${c.total}`);
  const top = play([[c.tick, T('heelflip')], [c.tick + 1, T('360-flip')]], { ...c, base: TUNE.baseTop - 1, mult: TUNE.multTop }); ok(top.base === TUNE.baseTop && top.mult === TUNE.multTop && Number.isSafeInteger(top.total), 'caps'); ok(play([[c.tick + 2, { k: 'land', clean: false }]], top).total === top.total * .9, 'crooked at the caps');
  let h = play([[0, H('manual')]]); for (let i = 0; i < 100; i++) h = rules.add(h, { ...T(i % 2 ? 'pivot' : 'body-varial'), seq: h.next, tick: i } as TrickEvent); ok(h.links[0].trick === 'manual' && h.links.length === LINKS_KEPT, 'lost the held trick'); ok(play([[240, R('manual')]], h).links[0].points === 260, 'the held trick lost its points');
}
/** Seconds a player who takes `delay` steps to react stays up, or falls in when they do nothing. */
function stays(m: Meter, wear: number, stat: number, delay: number | null, r: ScoreRules = rules) { let b: Balance = { at: 0, drift: 0 }; const seen: Balance[] = []; for (let i = 0; i < 60 * HZ; i++) { seen.push(b); const o = seen[Math.max(0, i - (delay ?? 0))], s = o.at + o.drift * .35; b = r.balance(b, m, delay === null || Math.abs(s) < .04 ? 0 : -Math.sign(s), wear, stat, i); if (Math.abs(b.at) >= 1) return i / HZ; } return 60; }
/** Left alone a rider falls in a second or three. Balancing works, wears out, and is easier with the stat. */
export function balanceIsFairAndTires() {
  for (const m of ['grind', 'manual', 'lip'] as Meter[]) { const idle = stays(m, 0, 3, null); ok(idle > 1 && idle < 3, `${m}: idle ${idle}`); ok(stays(m, 1000, 3, null) < idle, `${m}: wear does nothing`); ok(stays(m, 0, 0, 24) > 8, `${m}: too hard fresh at stat 0: ${stays(m, 0, 0, 24)}`); ok(stays(m, 1000, 3, 30) < 4, `${m}: too easy worn: ${stays(m, 1000, 3, 30)}`); ok(stays(m, 0, 10, 30) > stays(m, 0, 0, 30), `${m}: the stat does nothing`); }
}
/** Balance never leaves its range, whatever it is given, and does not change its arguments. */
export function balanceTakesAnything() {
  const odd = [NaN, Infinity, -Infinity, 1e300, -1, 0, .5, undefined as unknown as number]; for (const a of odd) for (const d of odd) for (const x of odd) { const b = Object.freeze({ at: a, drift: d }), o = rules.balance(b, 'grind', x, x, x, x); ok(Math.abs(o.at) <= 1 && Number.isFinite(o.drift), `${a} ${d} ${x}: ${JSON.stringify(o)}`); is(rules.balance(b, 'grind', x, x, x, x), o, 'second time'); }
}
/** The helping settings do what they say, and leave points alone. */
export function helpingSettings() {
  const r = makeRules({ alwaysSpecial: true, perfectBalance: true }); is(r.balance({ at: .9, drift: 5 }, 'grind', 1, 1000, 0, 9), { at: 0, drift: 0 }, 'perfect balance'); ok(stays('grind', 1000, 0, null, r) === 60, 'fell');
  let c = r.fresh(); ok(c.special === 1000, 'not full'); c = play([[0, T('riptide-flip')], [99, T('storm-front')], [200, FALL]], c, r); ok(c.special === 1000 && r.fresh(c).special === 1000, 'ran out'); const rows: Row[] = [[0, T('kickflip')], [50, H('smith', 'a')], [170, LAND]]; ok(play(rows, r.fresh(), r).total === play(rows).total, 'points differ');
}
/** Slow motion needs a full special meter to start, runs out, eases both ways and fills again. */
export function slowMotionRunsOut() {
  let f = newFocus(); ok(!focus(f, true, 999).on, 'started without the meter'); f = Object.freeze(focus(f, true, 1000)); ok(f.on && f.scale === 1 - FOCUS.ease, 'no start'); let n = 1; while (f.on && n < 9999) { f = focus(f, true, 0); n++; if (n === 100) ok(f.scale === FOCUS.slow, `scale ${f.scale}`); } ok(Math.abs(n - FOCUS.lasts) <= 1, `lasted ${n}`);
  for (let i = 0; i < 60; i++) f = focus(f, true, 1000); ok(!f.on && f.scale === 1, 'flickers when empty'); for (let i = 0; i < FOCUS.fills; i++) f = focus(f, false, 0); is(f, { left: 1000, on: false, scale: 1 }, 'full again');
}
/** The server can run it: plain Node, no build step, nothing from src/. */
export function nodeRunsItAsItIs() {
  const code = "const {rules,tally}=await import('./server/skate/score.js');const e=[{k:'trick',trick:'kickflip',stance:'regular',seq:0,tick:1},{k:'land',clean:true,seq:1,tick:50}];console.log(rules.version,tally(e).score)", r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }); ok(r.stdout.trim() === `${rules.version} 100`, r.stdout + r.stderr);
}
