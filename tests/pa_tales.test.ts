// The three town stories (src/regions/pa/tales): where they happen, the hunt, the count, and that they keep their place.
import fs from 'fs';
import { CREEK, HOLES, REACH, SPREAD, SWIM, WOODS, answers, reach } from '../src/regions/pa/tales/elwha';
import { ARC, FOOT, LIMIT, OPAL, SIGNS, SOAK } from '../src/regions/pa/tales/hogback';
import { ARRIVE, C, CLODS, CREW, CURB, EDGE, FRONT, FT, NOZZLE, RAISED, SIGHTS, STAND, TOWN, at, back, first, inRidge, land, up } from '../src/regions/pa/tales/town1914';
import { DIG, GUS, HEAR, HUNTS, strength, ticks } from '../src/regions/pa/tales/strongbox';
import { TALES, elwha, hogback, strongbox, taleRows } from '../src/regions/pa/tales/tales';
import { LAKE, ground, street, wall } from './pa_ground';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
type P = { x: number; z: number }; const gap = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z);

/** Everyone, and everywhere you must stand, is dry open ground off the street. */
export function everythingIsInTheOpen() {
  const L: [string, P][] = [['Opal', OPAL], ['Opal at the bluff', FOOT], ['Gus', GUS], ['June', WOODS], ['June at the creek', CREEK], ...SIGNS.map((s): [string, P] => [s.n, s]), ...HOLES.map((h, i): [string, P] => [`seedling ${i}`, h]), ...HUNTS.flat().map((h, i): [string, P] => [`dig ${i}`, h])];
  for (const [n, q] of L) ok(ground(q.x, q.z) > LAKE + .9 && wall(q.x, q.z) > 1 && street(q.x, q.z) > .5, `${n}: ${(ground(q.x, q.z) - LAKE).toFixed(1)} m up, ${wall(q.x, q.z).toFixed(1)} m from a wall, ${street(q.x, q.z).toFixed(1)} m from a street`);
}
/** The lumps are on the ridge, in reach of the hose and in plain sight of the camera behind the player, and there is time to wash them all down. */
export function theHoseReachesTheRidge() {
  const y0 = land(NOZZLE.X, NOZZLE.Y) * FT + 1.4, d2 = (a: number, b: number, c: number, d: number) => Math.hypot(a - c, b - d) * FT; ok(CLODS.length * SOAK < LIMIT * .4, 'too little time'); ok(CLODS.length === RAISED - FRONT, 'a foot of street for each lump');
  for (const [X, Y] of CLODS) {
    const d = d2(X, Y, NOZZLE.X, NOZZLE.Y), h = land(X, Y) * FT; ok(inRidge(X, Y) > 5 && h > y0 && d > 8 && d < 50, `${X},${Y}: ${d.toFixed()} m off, ${(h - y0).toFixed(1)} m up`);
    for (let u = .1; u < .95; u += .05) { const g = land(NOZZLE.X + (X - NOZZLE.X) * u, NOZZLE.Y + (Y - NOZZLE.Y) * u) * FT, w = y0 + (h + .8 - y0) * u + d * ARC * u * (1 - u); ok(w > g - .3, `${X},${Y}: the slope is ${(g - w).toFixed(1)} m in the way`); }
    const r = Math.hypot(X - STAND.X, Y - STAND.Y), ex = STAND.X + (STAND.X - X) / r * 13, ey = STAND.Y + (STAND.Y - Y) / r * 13, eh = land(STAND.X, STAND.Y) * FT + 2.1; for (let u = 0; u < .94; u += .03) ok(eh + (h + 1 - eh) * u > land(ex + (X - ex) * u, ey + (Y - ey) * u) * FT + .2, `${X},${Y} is hidden by the slope`);
  }
}
/** 1914: no two buildings share ground, none stands in a street, the places to stand are open, and the whole of it is over deep water with nothing of today around it. */
export function theOldTownHoldsTogether() {
  TOWN.forEach((a, i) => { ok(a.x1 > a.x0 && a.y1 > a.y0 && a.h > 8, `building ${i}`); TOWN.slice(i + 1).forEach((b, k) => { const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), d = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); ok(!(w > .5 && d > .5), `${a.sign || i} and ${b.sign || i + 1 + k} overlap by ${w} x ${d} ft`); });
    ok(a.y1 <= -40 || a.y0 >= 40, `${a.sign} stands in Front`); ok(a.x1 <= -33 || a.x0 >= 33, `${a.sign} stands in Laurel`); ok(a.y1 <= 340 || a.y0 >= 420, `${a.sign} stands in First`); });
  const inside = (X: number, Y: number) => TOWN.some(b => X > b.x0 - 2 && X < b.x1 + 2 && Y > b.y0 - 2 && Y < b.y1 + 2); for (const [n, q] of [['the start', ARRIVE], ['the hose', STAND], ['the nozzle', NOZZLE], ['the crew', CREW], ...SIGHTS.map(s => [s.n, s] as const)] as [string, { X: number; Y: number }][]) ok(!inside(q.X, q.Y) && !inRidge(q.X, q.Y) && q.X > EDGE.x0 && q.X < EDGE.x1, `${n} is in the way`);
  for (const [X, Y] of [[0, 0], [-540, 430], [490, 430], [0, -300]]) { const q = at(X, Y), [a, b] = back(q.x, q.z); ok(Math.hypot(a - X, b - Y) < 1e-6, 'there and back'); ok(ground(q.x, q.z) < LAKE - 2, `${X},${Y} is not over water`); }
  ok(CURB < 40 && up(FRONT) > LAKE + 1 && land(0, -170) < 7 && first(-566) === 20 && first(0) === 30 && first(516) === 50 && land(0, 0) === 18, 'the heights on the map'); ok(Math.hypot(C.x, C.z) > 2000, 'too near today');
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
