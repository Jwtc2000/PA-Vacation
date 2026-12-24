// The three town stories (src/regions/pa/tales): where they happen, the hunt, the count, and that they keep their place.
import fs from 'fs';
import { CREEK, HOLES, REACH, SPREAD, SWIM, WOODS, answers, reach } from '../src/regions/pa/tales/elwha';
import { ARC, CLODS, FOOT, LIMIT, NOZZLE, OPAL, SIGNS, SOAK, STAND } from '../src/regions/pa/tales/hogback';
import { DIG, GUS, HEAR, HUNTS, strength, ticks } from '../src/regions/pa/tales/strongbox';
import { TALES, elwha, hogback, strongbox, taleRows } from '../src/regions/pa/tales/tales';
import { LAKE, ground, street, wall } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
type P = { x: number; z: number }; const gap = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z);

/** Everyone, and everywhere you must stand, is dry open ground off the street. */
export function everythingIsInTheOpen() {
  const L: [string, P][] = [['Opal', OPAL], ['Opal at the bluff', FOOT], ['the hose', STAND], ['Gus', GUS], ['June', WOODS], ['June at the creek', CREEK], ...SIGNS.map((s): [string, P] => [s.n, s]), ...HOLES.map((h, i): [string, P] => [`seedling ${i}`, h]), ...HUNTS.flat().map((h, i): [string, P] => [`dig ${i}`, h])];
  for (const [n, q] of L) ok(ground(q.x, q.z) > LAKE + .9 && wall(q.x, q.z) > 1 && street(q.x, q.z) > .5, `${n}: ${(ground(q.x, q.z) - LAKE).toFixed(1)} m up, ${wall(q.x, q.z).toFixed(1)} m from a wall, ${street(q.x, q.z).toFixed(1)} m from a street`);
}
/** The hill is up the bluff from the hose, in reach of it and in plain sight of the camera behind the player, and there is time to wash it all down. */
export function theHoseReachesTheHill() {
  const y0 = ground(NOZZLE.x, NOZZLE.z) + 1.4; ok(CLODS.length * SOAK < LIMIT * .4, 'too little time');
  for (const [x, z] of CLODS) { const d = gap({ x, z }, NOZZLE), h = ground(x, z); ok(h > y0 && d > 8 && d < 50 && wall(x, z) > 2, `${x},${z}: ${d.toFixed()} m off, ${(h - y0).toFixed(1)} m up`); for (let u = .1; u < .95; u += .05) { const gy = ground(NOZZLE.x + (x - NOZZLE.x) * u, NOZZLE.z + (z - NOZZLE.z) * u), wy = y0 + (h + .8 - y0) * u + d * ARC * u * (1 - u); ok(wy > gy - .3, `${x},${z}: the slope is ${(gy - wy).toFixed(1)} m in the way`); }
    const r = gap({ x, z }, STAND), ex = STAND.x + (STAND.x - x) / r * 4, ez = STAND.z + (STAND.z - z) / r * 4, ey = ground(STAND.x, STAND.z) + 2.1; for (let u = 0; u < .96; u += .03) ok(ey + (h + .8 - ey) * u > ground(ex + (x - ex) * u, ez + (z - ez) * u) + .4, `${x},${z} is hidden by the slope`); }
}
/** The next thing to dig is always a walk away, and the detector ticks faster and reads higher the nearer you are. */
export function theDetectorLeadsYouThere() {
  for (const h of HUNTS) { ok(h.length === 3, 'three to dig'); [GUS, ...h].slice(1).forEach((q, i) => { const from = i ? h[i - 1] : GUS; ok(gap(from, q) > 12 && gap(GUS, q) < 80, `${gap(from, q).toFixed()} m on, ${gap(GUS, q).toFixed()} m from Gus`); }); }
  for (let d = 1; d < HEAR; d++) ok(ticks(d) <= ticks(d + 1), `slower at ${d} m`); ok(strength(HEAR + 1) === 'Nothing' && strength(DIG) === 'Right here' && ticks(DIG) < .2, 'the ends of the scale');
}
/** The fish have a real stretch of creek to swim, past where June stands, and one answer in three is right. */
export function theFishGoPastJune() {
  const w = reach(JSON.parse(fs.readFileSync('public/data-pa/streams.json', 'utf8')).s); let l = 0; for (let i = 1; i < w.length; i++) { const s = w[i].distanceTo(w[i - 1]); ok(s < 8, `a ${s.toFixed()} m jump`); ok(w[i].y >= w[i - 1].y - .05, 'downhill'); l += s; }
  ok(l > 40 && l / SWIM + SPREAD < 90, `${l.toFixed()} m of creek`); ok(Math.min(...w.map(q => gap(q, CREEK))) < 14 && REACH[0] < CREEK.z && REACH[1] > CREEK.z, 'June is not beside it');
  for (let i = 0; i < 200; i++) { const n = 7 + i % 6, a = answers(n); ok(a.length === 3 && a.filter(q => q === n).length === 1 && a[0] < a[1] && a[1] < a[2] && a[0] > 0, a.join()); }
}
/** Each story goes on from where the save left it, and leaves the map when it is over. */
export async function theStoriesKeepTheirPlace() {
  const { G } = await import('../src/core/ctx'), q = G as unknown as Record<string, unknown>, was = [q.s, q.player], s = { stats: {} as Record<string, number> }; q.s = s; q.player = { p: { x: 0, y: 0, z: 0 } };
  try {
    ok(TALES.every(t => t.marks().length === 1) && taleRows().every(r => r.to), 'each starts with one person'); Object.assign(s.stats, { 'tale:hogback': 1, 'tale:hogback:seen': 0b010 }); ok(hogback.marks().length === 2 && !hogback.left.includes(SIGNS[1]), 'two places left');
    Object.assign(s.stats, { 'tale:strongbox': 1, 'tale:strongbox:hunt': 1, 'tale:strongbox:dug': 2 }); ok(strongbox.goal === HUNTS[1][2], 'the third dig of the second hunt'); Object.assign(s.stats, { 'tale:elwha': 2, 'tale:elwha:dug': 0b1111 }); ok(elwha.marks().length === 4, 'four seedlings left');
    for (const t of TALES) for (let i = 0; i < t.done; i++) { s.stats['tale:' + t.id] = i; ok(!!t.next() && t.marks().length > 0, `${t.id} step ${i} leads nowhere`); } for (const t of TALES) s.stats['tale:' + t.id] = t.done; ok(TALES.every(t => t.over && !t.next() && !t.marks().length) && taleRows().every(r => !r.to && r.t.startsWith('Done')), 'still on the map when done');
  } finally { [q.s, q.player] = was; }
}
