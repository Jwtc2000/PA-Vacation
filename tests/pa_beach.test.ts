// Beach finds and town get-togethers in Port Angeles (src/regions/pa/life/finds.ts and gather.ts): where they are, that they are fair, and that they pay once.
import { BEACHES, KINDS, PAY, PER, SET, draw, finds, have, kind } from '../src/regions/pa/life/finds';
import { LONG, PARTIES, PAY as THANKS, RING, STAY, gather, slot } from '../src/regions/pa/life/gather';
import { today } from '../src/regions/pa/life/life';
import { REACH } from '../src/regions/pa/reach';
import { ground, street, wall, within } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const NOON = Date.UTC(2026, 11, 24, 20), DAY = 86400000, HOUR = 3600000;

interface Stage { stats: Record<string, number>; money: number; said: string[]; ms: number; p: { x: number; y: number; z: number } }
async function stage(f: (o: Stage) => void) {
  const { G } = await import('../src/core/ctx'), g = G as unknown as Record<string, unknown>, keys = ['s', 'net', 'econ', 'ui', 'snd', 'game', 'player', 'veh', 'world', 't'], was = keys.map(k => g[k]);
  const o: Stage = { stats: {}, money: 0, said: [], ms: NOON, p: { x: 9e5, y: 0, z: 9e5 } };
  Object.assign(g, {
    s: { stats: o.stats }, net: { on: true, now: () => o.ms }, econ: { money: (n: number) => { o.money += n; }, xp() {} }, snd: { ui() {} }, game: { scene: false, save: async () => true }, player: { p: o.p }, veh: { cur: null }, world: { ready: () => false, T: { at: () => 0 } }, t: 0,
    ui: { toast: (t: string, _k = '', head = '') => o.said.push(`${head}|${t}`), banner: (t: string, s: string) => o.said.push(`${t}|${s}`), redial() {} },
  });
  try { f(o); } finally { keys.forEach((k, i) => { g[k] = was[i]; }); }
}

/** Every spot is dry, just above the water, clear of walls and streets, and inside the part of town a player can reach. */
export function beachSpotsAreOpenShore() {
  for (const B of BEACHES) {
    ok(B.at.length / 2 >= PER * 2, `${B.n} is always the same`);
    for (let i = 0; i < B.at.length; i += 2) {
      const x = B.at[i], z = B.at[i + 1], y = ground(x, z), at = `${B.n} ${x},${z}`; ok(y > 1.1 && y < 2.7, `${at} is at ${y.toFixed(2)} m`);
      ok(wall(x, z) > 3 && street(x, z) > 4, `${at} is in a wall or a street`); ok(within(x, z, REACH.pa.flat()), `${at} is out of reach`);
    }
  }
}
/** Every day has PER on each beach in different spots, the same for everyone, and spots change from day to day. */
export function findsMoveEveryDay() {
  const d = today(NOON), key = (q: number) => draw(q).map(f => `${f.x},${f.z}`).join(' '); let same = 0;
  for (let i = 0; i < 400; i++) { const L = draw(d + i); ok(L.length === BEACHES.length * PER && new Set(L.map(f => `${f.x},${f.z}`)).size === L.length && L.every((f, n) => f.i === n), 'two in one spot'); if (key(d + i) === key(d + i + 1)) same++; }
  ok(same === 0, `${same} days like the one before`);
}
/** Chances come out as described, get better with skill, and skill never makes a find worse. */
export function betterBeachcombersFindMore() {
  const share = (l: number) => { const n = [0, 0, 0]; for (let d = 0; d < 1500; d++) for (let i = 0; i < 12; i++) n[kind(20000 + d, i, l).r]++; return n.map(q => q / 18000); }, a = share(1), z = share(50);
  ok(Math.abs(a[2] - .03) < .01 && Math.abs(a[1] - .236) < .02, `beginner ${a}`); ok(Math.abs(z[2] - .128) < .015 && Math.abs(z[1] - .432) < .02, `level 50 ${z}`);
  const seen = new Set<string>(); for (let d = 0; d < 2000; d++) for (let i = 0; i < 12; i++) { const k = kind(d, i, 1); seen.add(k.id); ok(kind(d, i, 50).r >= k.r, 'worse with skill'); } ok(seen.size === KINDS.length, `only ${seen.size} kinds ever turn up`);
}
/** A find pays once, tomorrow brings new ones, and the full set pays a bonus. */
export async function aFindIsPickedUpOnce() {
  await stage(o => {
    finds.update(1); const f = finds.list[0], k = kind(today(NOON), f.i, 1); finds.take(f); ok(have(k) === 1 && finds.left(f.b) === PER - 1 && o.money === PAY[k.r], `$${o.money}`); finds.take(f); ok(have(k) === 1 && o.money === PAY[k.r], 'picked up twice');
    o.ms += DAY; finds.update(1); ok(finds.left(f.b) === PER && have(k) === 1, 'tomorrow has none, or the collection was lost');
    const n = kind(today(o.ms), finds.list[0].i, 1); for (const q of KINDS) o.stats['bf:n:' + q.id] = q === n ? 0 : 1; o.money = 0; finds.take(finds.list[0]); ok(o.money === PAY[n.r] + SET && o.said.at(-1)!.startsWith('The whole beach'), `the set paid $${o.money}`);
  });
}
/** Get-togethers stand on level, open ground with room for the ring of lights. */
export function getTogethersHaveRoom() {
  for (const p of PARTIES) {
    const y = ground(p.x, p.z); ok(y > 1.4 && wall(p.x, p.z) > RING + 1 && street(p.x, p.z) > RING + 1, `${p.where} is tight`); ok(within(p.x, p.z, REACH.pa.flat()), `${p.where} is out of reach`);
    for (let a = 0; a < 12; a++) ok(Math.abs(ground(p.x + Math.cos(a * .5236) * RING, p.z + Math.sin(a * .5236) * RING) - y) < 1.1, `${p.where} slopes`);
  }
}
/** One an hour for a quarter of an hour, and each hour of the day sees every place in turn. */
export function oneEveryHour() {
  const T = Date.UTC(2026, 11, 24, 21), n = slot(T + LONG); ok(slot(T).on && slot(T + LONG - 1).on && slot(T).to === T + LONG, 'not on at the hour'); ok(!n.on && n.from === T + HOUR && n.p !== slot(T).p, 'the next one');
  ok(new Set(PARTIES.map((_, d) => slot(T + d * DAY).p.id)).size === PARTIES.length, 'some places only ever come at the same hour');
}
/** Staying pays once for each get-together, and passing by does not. */
export async function stayingPaysOnce() {
  await stage(o => {
    o.ms = Date.UTC(2026, 11, 24, 21); const s = slot(o.ms), go = (n: number) => { for (let i = 0; i < n * 2; i++) { gather.update(.51); o.ms += 510; } }; go(1); ok(o.said.length === 1 && o.said[0].startsWith('Get-together|') && gather.marks().length === 1, `told: ${o.said}`);
    o.p.x = s.p.x; o.p.z = s.p.z; go(20); ok(o.money === 0, 'paid at once'); go(STAY); ok(o.money === THANKS, `$${o.money}`); go(STAY * 2); ok(o.money === THANKS, 'paid twice'); o.ms = s.to + 1000; gather.update(1); ok(gather.marks().length === 0, 'still on the map');
  });
}
