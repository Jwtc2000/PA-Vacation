import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import type { ChunkData } from '../src/world/types';
import { G } from '../src/core/ctx';
import { Terrain, type WorldMeta } from '../src/world/types';
import { along, onDeck, rise, road, under, type Deck } from '../src/regions/pa/decks';
import { kerbs } from '../src/regions/pa/bridgework';
import { readGrid } from '../server/grid.js';
import { YARD } from '../src/regions/pa/yard';

const D = 'public/data-pa/', C = readdirSync(D + 'c').filter(f => /^-?\d+_-?\d+\.json$/.test(f)).map(f => [f.slice(0, -5), JSON.parse(readFileSync(`${D}c/${f}`, 'utf8')) as ChunkData] as const);
const decks = C.flatMap(([, c]) => c.d ?? []), FOOT = ['foo', 'pat', 'ste', 'ped', 'cyc'], cars = decks.filter(d => !FOOT.includes(d.c));
const T = new Terrain(JSON.parse(readFileSync(D + 'world.json', 'utf8')) as WorldMeta, readGrid(readFileSync(D + 'terrain.bin')), new Uint16Array(), undefined as never);
/** Lauridsen Boulevard over Peabody Creek. */
const LAURIDSEN = cars.find(d => d.c === 'sec' && Math.hypot(d.p[0] - 319, d.p[2] - 1524) < 3)!;
function world() { G.world = { T, chunks: new Map(C.map(([k, data]) => [k, { data }])) } as never; }
const follow = (e: { p: number[]; y?: number[] }, s: number, o: { x: number; z: number; y?: number }) => { for (let i = 0; i + 3 < e.p.length; i += 2) { const l = Math.hypot(e.p[i + 2] - e.p[i], e.p[i + 3] - e.p[i + 1]); if (s <= l) { const t = s / (l || 1); o.x = e.p[i] + (e.p[i + 2] - e.p[i]) * t; o.z = e.p[i + 1] + (e.p[i + 3] - e.p[i + 1]) * t; o.y = e.y![i / 2] + (e.y![i / 2 + 1] - e.y![i / 2]) * t; return true; } s -= l; } return false; };
const each = (d: Deck, f: (x: number, y: number, z: number, dx: number, dz: number) => void) => { for (let i = 0; i + 5 < d.p.length; i += 3) { const [x, y, z, a, b, c] = d.p.slice(i, i + 6), l = Math.hypot(a - x, c - z); for (let s = 0; s < l; s++) f(x + (a - x) * s / l, y + (b - y) * s / l, z + (c - z) * s / l, (a - x) / l, (c - z) / l); } };

export function aCarOnABridgeFollowsTheDeck() {
  world(); let deep = 0, worst = 0; each(LAURIDSEN, (x, y, z, dx, dz) => { deep = Math.max(deep, y - T.at(x, z)); for (const s of [1, -1]) { const r = rise({ x, y, z }, { x: dx * s, z: dz * s }, 2); worst = Math.max(worst, Math.abs(r)); } });
  assert.ok(deep > 10, 'the ravine is deep there'); assert.ok(worst < .6, `${worst.toFixed(2)} m over 4 m`); return `worst ${worst.toFixed(2)} m over 4 m, ravine ${deep.toFixed(0)} m deep`;
}
export function trafficAndBusesStayOnTheDeck() {
  world(); each(LAURIDSEN, (x, y, z, dx, dz) => { const g = Math.max(y + .05, T.at(x, z)); for (const h of [y, y - .3, y + .3]) assert.ok(Math.abs(road(x, z, h) - g) < .01); assert.ok(Math.abs(along(x, z, Math.atan2(dx, dz)) - g) < .01); });
}
export function whatIsUnderABridgeStaysUnder() {
  world(); const [x, , z] = LAURIDSEN.p.slice(18, 21), g = T.at(x, z); assert.equal(under(x, z, g), g); assert.equal(road(x, z, undefined), g); const [dx, dz] = [LAURIDSEN.p[21] - x, LAURIDSEN.p[23] - z]; assert.equal(along(x, z, Math.atan2(-dz, dx)), g);
}
export function aDeckEndsWhereItEnds() {
  const d = { p: [0, 10, 0, 10, 10, 0, 20, 12, 0], w: 8, c: 'sec', k: 'A' } as Deck; assert.equal(onDeck(d, 15, 0)!.y, 11.05); assert.equal(onDeck(d, 15, 5)!.y, 11.05); assert.equal(onDeck(d, 15, 7), undefined); assert.equal(onDeck(d, 21, 0), undefined); assert.equal(onDeck(d, -1, 0), undefined); assert.ok(onDeck(d, 20.4, 0));
}
/** Traffic's own heights on a bridge are rough: every one must still find its deck. */
export function noTrafficFloatsOverABridge() {
  world(); const nav = JSON.parse(readFileSync(D + 'nav.json', 'utf8')).car.e as { p: number[]; y?: number[]; l: number }[], o = { x: 0, z: 0, dx: 0, dz: 0 } as { x: number; z: number; dx: number; dz: number; y?: number }; let n = 0;
  for (const e of nav) if (e.y) for (let s = 0; s <= e.l; s += 2) { o.y = undefined; const i = follow(e, s, o); if (!i) continue; const h = Math.max(...cars.map(d => onDeck(d, o.x, o.z)?.y ?? -1e9)); if (h < 0) continue; n++; assert.ok(Math.abs(road(o.x, o.z, o.y) - Math.max(h, T.at(o.x, o.z))) < .02, `${o.x.toFixed(0)}, ${o.z.toFixed(0)}: ${o.y} over ${h}`); }
  assert.ok(n > 200); return `${n} places`;
}
/** tools/pa/clear_bridges.py */
export function noTreeStandsInABridge() {
  const near = (d: Deck, x: number, z: number) => { let m = 1e9, h = 0; for (let i = 0; i + 5 < d.p.length; i += 3) { const [a, y, c, e, y2, f] = d.p.slice(i, i + 6), dx = e - a, dz = f - c, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - c) * dz) / (dx * dx + dz * dz || 1))), q = Math.hypot(x - a - dx * t, z - c - dz * t); if (q < m) { m = q; h = y + (y2 - y) * t; } } return [m, h]; };
  for (const [, c] of C) for (let i = 0; i < (c.t?.length ?? 0); i += 5) { const [x, z, h] = c.t!.slice(i, i + 3); for (const d of decks) { if (Math.abs(d.p[0] - x) > 300 || Math.abs(d.p[2] - z) > 300) continue; const [m, y] = near(d, x, z); assert.ok(m > d.w / 2 + .7 || T.at(x, z) + h < y, `a tree through the bridge at ${x}, ${z}`); } }
  let n = 0; for (const [, c] of C) for (const p of c.p ?? []) if (p[5] !== undefined && !(p[0] in YARD)) { n++; assert.ok(cars.some(d => { const [m, y] = near(d, p[1], p[2]); return Math.abs(m - d.w / 2) < .3 && Math.abs(p[5]! - y - .9) < .05; }), `a light in the air at ${p[1]}, ${p[2]}`); } assert.ok(n > 8); return `${n} street lights on bridges`;
}
/** One deck, as on the aerial photo, with sidewalks that the paths on both banks lead to. */
export function lauridsenIsOneDeck() {
  const [, c] = C.find(([k]) => k === '2_11')!; assert.equal(LAURIDSEN.w, 19); assert.deepEqual(LAURIDSEN.lm, [2, 6, 2, -5.3, 12, 1, 13, -2]); assert.equal(LAURIDSEN.nr, 1, 'its walls and railings are in the plan'); assert.equal(c.d!.length, 1, 'no footbridges beside it');
  const n = LAURIDSEN.p.length, ends = [[LAURIDSEN.p[0], LAURIDSEN.p[2]], [LAURIDSEN.p[n - 3], LAURIDSEN.p[n - 1]]], met = new Set<string>();
  for (const [, q] of C) for (const r of q.r ?? []) if (r.c === 'foo') for (const i of [0, r.p.length - 2]) ends.forEach((e, k) => { if (Math.abs(Math.hypot(r.p[i] - e[0], r.p[i + 1] - e[1]) - 8.3) < .02) met.add(`${k} ${r.p[i]} ${r.p[i + 1]}`); });
  assert.equal(met.size, 4, 'a sidewalk at each corner'); assert.deepEqual([kerbs(0, 14), kerbs(5, 14), kerbs(12, 14)], [[.03, .16], [.16, .16], [.16, .03]]);
}
/** 47 feet across: two lanes, two bicycle lanes and two sidewalks, with no step in the roadway. */
export function eighthStreetHasSidewalks() {
  const two = cars.filter(d => d.c === 'ter' && d.p.length > 150); assert.equal(two.length, 2);
  for (const d of two) { assert.equal(d.w, 14.7); assert.deepEqual(d.lm, [2, -3.7, 2, 3.7, 3, 0]); for (let i = 3; i < d.p.length; i += 3) assert.ok(Math.abs(d.p[i + 1] - d.p[i - 2]) < .3, 'a step in the deck'); }
}
/** The Truck Route's ramp over the highway is one lane, but 8.2 m between its rails on the county's aerial photo: Jordan found the game's too narrow at 4.2 m. */
export function theTruckRouteRampIsItsRealWidth() {
  const d = cars.find(d => d.c === 'pri' && Math.hypot(d.p[0] + 2381.5, d.p[2] - 1285.4) < 3)!; assert.ok(d, 'no ramp'); assert.equal(d.w, 8.2); assert.deepEqual(d.lm, [1, 2.9, 4, -3.5]);
  const nav = JSON.parse(readFileSync(D + 'nav.json', 'utf8')).car.e as { p: number[]; w: number; o?: number; la?: number }[], e = nav.find(e => Math.hypot(e.p[0] + 2381.5, e.p[1] - 1285.4) < 3 && Math.hypot(e.p[e.p.length - 2] + 2387.1, e.p[e.p.length - 1] - 1250.6) < 3)!;
  assert.equal(e.w, 8.2); assert.equal(e.o, 1, 'one way'); assert.equal(e.la, 1, 'one lane');
}
