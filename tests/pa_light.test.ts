// The Homecoming Light (src/regions/pa/light): where it happens, the radio, the way in past the log rafts, what is said, and that it keeps its place.
import { bearing, clampAngle, compass, DOT_HERE, EARS, ENOUGH, HANDS, HOME, JOSIE_HERE, LAMP, MOOR, PACES, RAFTS, SEES, START, signal, TRUE, Tug, WALT_HERE, WALT_THERE } from '../src/regions/pa/light/plan';
import { CHEERS, PARTS, SAY } from '../src/regions/pa/light/words';
import { light, lightRow, ring } from '../src/regions/pa/light/light';
import { NETTIE } from '../src/regions/pa/caper';
import { GUS } from '../src/regions/pa/tales/strongbox';
import { LAKE, ground, street, wall } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
type P = { x: number; z: number }; const gap = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z);

/** Everyone, and everywhere you must stand, is dry open ground off the street. */
export function everythingIsInTheOpen() {
  const L: [string, P][] = [['the lamp', LAMP], ['your place at it', HANDS], ['Walt at the lamp', WALT_HERE], ['Josie', JOSIE_HERE], ['Walt', WALT_THERE], ['Dot', DOT_HERE], ['the crank', { x: GUS.x - PACES.west, z: GUS.z - PACES.north }], ...EARS.map((e): [string, P] => [e.n, e]), ...CHEERS.map(([n], i): [string, P] => [n, ring(i)])];
  for (const [n, q] of L) ok(ground(q.x, q.z) > LAKE + .5 && wall(q.x, q.z) > 1 && street(q.x, q.z) > .5, `${n}: ${(ground(q.x, q.z) - LAKE).toFixed(1)} m up, ${wall(q.x, q.z).toFixed(1)} m from a wall, ${street(q.x, q.z).toFixed(1)} m from a street`);
  const here = [HANDS, WALT_HERE, JOSIE_HERE, ...CHEERS.map((_, i) => ring(i))]; here.forEach((a, i) => { ok(gap(a, LAMP) > 1, `someone stands in the post`); here.slice(i + 1).forEach(b => ok(gap(a, b) > 1.1, `two people share a spot: ${a.x},${a.z}`)); });
}
/** The loudest direction is always the true one, the echo can be marked but never passes for it, and north reads as north. */
export function theRadioPointsAtTheBox() {
  for (const e of EARS) { let best = 0; for (let a = -180; a < 180; a++) if (signal(a, e.echo) > signal(best, e.echo)) best = a; ok(best === 0, `${e.n} is loudest ${best} degrees off`); ok(signal(e.echo, e.echo) > ENOUGH && signal(e.echo, e.echo) < .7 && Math.abs(e.echo) > 60, `${e.n}: the echo`); ok(signal(TRUE, e.echo) > .85 && signal(140 * -Math.sign(e.echo), e.echo) < .1, `${e.n}: too flat or too sharp`); ok(gap(e, LAMP) < 3200, 'too far'); }
  ok(compass(bearing({ x: 0, z: 0 }, { x: 0, z: -9 })) === 0 && compass(bearing({ x: 0, z: 0 }, { x: 9, z: 0 })) === 90 && compass(bearing({ x: 0, z: 0 }, { x: -9, z: 0 })) === 270, 'the compass');
}
/** Deep water all over the ground she can be led across, and room between the rafts for her. */
export function theHarborIsDeepEnough() {
  for (let d = 90; d <= 560; d += 10) for (let a = 30; a <= 72; a += 3) { const x = LAMP.x + Math.sin(a / 57.3) * d, z = LAMP.z + Math.cos(a / 57.3) * d; if (d > 200 || a < 60) ok(ground(x, z) < LAKE - 1.4, `${a} degrees, ${d} m: ${(LAKE - ground(x, z)).toFixed(1)} m deep`); }
  ok(ground(MOOR.x, MOOR.z) < LAKE - 1.4, `the mooring is ${(LAKE - ground(MOOR.x, MOOR.z)).toFixed(1)} m deep`); RAFTS.forEach((a, i) => { ok(gap(a, START) > 60 && gap(a, MOOR) > 40, `raft ${i} is in the way at an end`); RAFTS.slice(i + 1).forEach(b => ok(gap(a, b) - a.r - b.r > 16, `${gap(a, b) - a.r - b.r} m between two rafts`)); });
}
/** Plays the way in with a rule for where to point the lamp. */
function sail(point: (t: Tug) => number, T = 400) { const t = new Tug(); let beam = bearing(LAMP, t), hits = 0; for (let i = 0; i < T * 20; i++) { const d = clampAngle(point(t) - beam); beam += Math.max(-.08, Math.min(.08, d)); const e = t.step(beam, .05); if (e === 'hit' || e === 'lost') hits++; if (e === 'home' || e === 'lost') return { e, hits, s: i / 20 }; } return { e: 'still out', hits, s: T }; }
/** Someone who leads her toward the clear side brings her in untouched in a couple of minutes; holding the light on her runs her into the logs; and looking away never ends it. */
export function aCarefulHandBringsHerIn() {
  const lead = (t: Tug) => {
    const b = bearing(LAMP, t), r = gap(t, LAMP); let best = b, score = 1e9; for (let k = -10; k <= 10; k++) { const a = b + k * SEES / 11; let s = Math.abs(k) * .3 + Math.abs(clampAngle(a - .84)) * 4; const to = { x: LAMP.x + Math.sin(a) * Math.max(r - 60, 0), z: LAMP.z + Math.cos(a) * Math.max(r - 60, 0) }; for (const q of RAFTS) for (let u = 0; u <= 1.8; u += .1) { const m = gap({ x: t.x + (to.x - t.x) * u, z: t.z + (to.z - t.z) * u }, q) - q.r - 6; if (m < 10) s += (10 - m) * 2; } if (s < score) { score = s; best = a; } } return best;
  }, good = sail(lead), lazy = sail(t => bearing(LAMP, t)), gone = sail(t => bearing(LAMP, t) + 2);
  ok(good.e === 'home' && good.hits === 0 && good.s > 60 && good.s < 200, `led: ${JSON.stringify(good)}`); ok(lazy.hits > 0, `straight in: ${JSON.stringify(lazy)}`); ok(gone.e === 'still out' && gone.hits === 0, `ignored: ${JSON.stringify(gone)}`); ok(HOME < 30, 'too easy'); return `led in ${good.s} s; straight in: ${lazy.e}, ${lazy.hits} knocks`;
}
/** Every line has a speaker, fits the box, and keeps to the game's plain words. */
export function everyLineIsSpokenBySomeone() {
  const L = Object.entries(SAY).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).map(t => [k, t] as const)).filter(([k, t]) => t && !/Asks$/.test(k)); for (const [k, t] of L) { const i = t.indexOf('|'); ok(i > 0 && /^(them|me|\*|Radio|[A-Z][a-z]+ [A-Z][a-z]+)$/.test(t.slice(0, i)), `${k}: ${t}`); ok(t.length < 215, `${k} is ${t.length} long`); ok(!/—|'/.test(t), `${k}: ${t}`); } ok(PARTS.length === 6, 'six parts');
}
/** The story waits for the crab pot, goes on from where the save left it, and leaves the map when it is over. */
export async function theStoryKeepsItsPlace() {
  const { G } = await import('../src/core/ctx'), q = G as unknown as Record<string, unknown>, was = [q.s, q.player, q.crowd], s = { stats: {} as Record<string, number> }; q.s = s; q.player = { p: { x: 0, y: 0, z: 0 } }; const crowd = { actors: [] as { id: string; name: string; x: number; z: number }[] }; q.crowd = crowd;
  try {
    ok(!light.marks().length && /Golden Crab Pot/.test(lightRow().t), 'open too early'); s.stats.caper = 5; ok(light.marks().length === 1 && gap(light.next()!, NETTIE) === 0, 'does not start with Nettie');
    s.stats.light = 1; ok(light.marks().length === 3, 'three places to listen'); s.stats['light:ears'] = 0b101; ok(light.left.length === 1 && light.next()!.n.includes(EARS[1].n) && light.marks().filter(m => !m.n).length > 20, 'two bearings drawn'); s.stats.light = 2; ok(light.marks().some(m => m.x === LAMP.x && !!m.n), 'the crossing');
    s.stats.light = 4; ok(light.marks().length === 3 && gap(light.dotAt(), DOT_HERE) === 0, 'three people with brass'); crowd.actors.push({ id: 'guide', name: 'Dot Lindgren', x: 5, z: 6 }); ok(light.dotAt().x === 5, 'the Dot who is already in town'); s.stats['light:brass'] = 5; ok(light.marks().length === 1 && light.next()!.n.startsWith('Opal'), 'only Opal left');
    for (const at of [3, 5, 6, 7, 8]) { s.stats.light = at; ok(!!light.next() && light.marks().length === 1, `step ${at} leads nowhere`); } s.stats.light = 9; ok(!light.next() && !light.marks().length && lightRow().t.startsWith('Done'), 'still on the map when done');
  } finally { [q.s, q.player, q.crowd] = was; }
}
