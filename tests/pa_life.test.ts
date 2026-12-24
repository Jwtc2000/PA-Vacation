// Port Angeles's skills and its three things a day (src/regions/pa/life/).
import { JOBS, STAMPS, CARD, EACH, draw, daily, three, done, swap, canSwap, stamps } from '../src/regions/pa/life/today';
import { SKILLS, STEPS, TOP, levelAt, learn, level, pay, points, rank, skills } from '../src/regions/pa/life/skills';
import { roll, today } from '../src/regions/pa/life/life';
import { REGION } from '../src/core/region';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const NOON = Date.UTC(2026, 11, 24, 20), DAY = 86400000;

interface Stage { stats: Record<string, number>; money: number; xp: number; said: string[]; ms: number; p: { x: number; z: number } }
/** A stand-in for the game: a save, a purse and somewhere to say things. */
async function stage(f: (o: Stage) => void) {
  const { G } = await import('../src/core/ctx'), g = G as unknown as Record<string, unknown>, keys = ['s', 'net', 'econ', 'ui', 'snd', 'game', 'player'], was = keys.map(k => g[k]), stops = REGION.stops;
  const o: Stage = { stats: {}, money: 0, xp: 0, said: [], ms: NOON, p: { x: 9e5, z: 9e5 } };
  Object.assign(g, {
    s: { stats: o.stats }, net: { on: true, now: () => o.ms }, econ: { money: (n: number) => { o.money += n; }, xp: (n: number) => { o.xp += n; } }, snd: { ui() {} }, game: { scene: false, save: async () => true }, player: { p: o.p },
    ui: { toast: (t: string, _k = '', head = '') => o.said.push(`${head}|${t}`), banner: (t: string, s: string) => o.said.push(`${t}|${s}`), redial() {} },
  });
  REGION.stops = [{ x: 0, z: 0, n: 'Start' }, { x: 500, z: 0, n: 'Pier' }, { x: 0, z: 500, n: 'Park' }];
  try { f(o); } finally { keys.forEach((k, i) => { g[k] = was[i]; }); REGION.stops = stops; }
}

/** The day turns at midnight in Port Angeles, and chance is even and the same for everyone. */
export function theDayTurnsAtMidnightThere() {
  const d = today(NOON); ok(today(Date.UTC(2026, 11, 25, 7, 59)) === d && today(Date.UTC(2026, 11, 25, 8, 0)) === d + 1, 'the day does not turn at midnight Pacific time');
  let sum = 0; for (let i = 0; i < 4000; i++) { const r = roll(d + i, i % 7); ok(r >= 0 && r < 1 && r === roll(d + i, i % 7), 'roll out of range'); sum += r; }
  ok(Math.abs(sum / 4000 - .5) < .03, `average ${sum / 4000}`);
}

/** Every day for four years has three different errands and a spare, and over time every job and place comes up. */
export async function everyDayHasThreeErrands() {
  await stage(() => {
    const seen = new Set<string>();
    for (let d = 20000; d < 21460; d++) {
      const L = draw(d); ok(L.length === 4 && new Set(L.map(e => e.t)).size === 4, `day ${d}: ${L.map(e => e.t)}`);
      for (const e of L) { ok(e.need > 0 && e.t.length < 60, e.t); seen.add(e.at?.n ?? e.k!); }
      ok(L.map(e => e.t).join() === draw(d).map(e => e.t).join(), 'not the same for everyone');
    }
    ok(['Pier', 'Park', ...JOBS.map(j => j.k)].every(k => seen.has(k)) && !seen.has('Start'), `came up: ${[...seen]}`);
  });
}

/** Doing all three pays once each and gives one stamp; a missed month costs nothing; the seventh stamp pays the bonus; the swap works once a day. */
export async function stampsSurviveDaysAway() {
  await stage(o => {
    const look = () => daily.update!(2);
    const fill = () => { look(); for (const e of three()) if (e.at) { o.p.x = e.at.x; o.p.z = e.at.z; look(); o.p.x = o.p.z = 9e5; } else daily.did!(e.k!, e.need); };
    look(); ok(o.said.length === 1 && o.said[0].startsWith('Three things to do today|'), `greeting: ${o.said}`);
    const t = three()[0].t; ok(canSwap(0), 'cannot swap'); swap(0); ok(three()[0].t !== t && !canSwap(0) && !canSwap(1), 'the swap did not happen, or can happen twice');
    fill(); ok([0, 1, 2].every(done) && stamps() === 1 && o.money === EACH.cash * 3 && o.xp === EACH.xp * 3, `stamps ${stamps()}, $${o.money}, ${o.xp} XP`);
    fill(); ok(stamps() === 1 && o.money === EACH.cash * 3, 'paid twice for one day');
    o.said.length = 0; o.ms = NOON + 30 * DAY; look(); ok(stamps() === 1 && ![0, 1, 2].some(done) && o.said[0].startsWith(`Welcome back|Your card still has 1 of ${STAMPS} stamps.`), `after a month: ${o.said}`);
    for (let d = 30; d < 36; d++) { o.ms = NOON + d * DAY; fill(); }
    ok(stamps() === STAMPS && o.money === EACH.cash * 3 * STAMPS + CARD, `after ${STAMPS} days: ${stamps()} stamps, $${o.money}`);
  });
}

/** Skills climb from 1 to 50 and stop, never go down, and pay for each level passed. */
export async function skillsGrowByDoing() {
  ok(STEPS.length === TOP && STEPS[0] === 0 && STEPS.every((s, i) => !i || s > STEPS[i - 1]) && levelAt(0) === 1 && levelAt(1e9) === TOP && rank(1) === 'Visitor' && rank(TOP) !== rank(TOP - 1), 'levels');
  await stage(o => {
    skills.did!('foot', 400); ok(level('foot') === 2 && points('foot') === 40 && o.money === pay(2).cash && level('drive') === 1, `walking ${level('foot')}`);
    const s = SKILLS[0]; learn(s, -50); ok(points('foot') === 40, 'went down');
    learn(s, STEPS[4] - 40); ok(level('foot') === 5 && o.money === [2, 3, 4, 5].reduce((a, l) => a + pay(l).cash, 0) && o.said.at(-1)!.includes('Regular'), `jumped to ${level('foot')}, $${o.money}, ${o.said.at(-1)}`);
    learn(s, 1e9); ok(level('foot') === TOP, 'past the top');
  });
}
