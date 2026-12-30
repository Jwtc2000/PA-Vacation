import fs from 'node:fs';
import { type BData, type ChunkData, inPoly } from '../src/world/types';
import DECKS from '../src/regions/pa/fleet/decks.json';
import { DECK, TOWER, towerSolids } from '../src/regions/pa/fleet/tower';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** City Pier and the pier of The Landing have decks, at a height people can reach from the shore. */
export function thePiersAreThere() {
  for (const [n, x, z] of [['City Pier', 220, -296], ['The Landing', 85, -350]] as const) ok(DECKS.some(d => inPoly(x, z, d.p)), 'no deck at ' + n);
  for (const d of DECKS) ok(d.top > 2.5 && d.top < 5.5 && d.p.length >= 6, 'odd deck near ' + d.p.slice(0, 2));
}
/** Buildings on a pier stand on its deck, not in the water below. */
export function buildingsStandOnTheirPier() {
  let n = 0; for (const f of fs.readdirSync('public/data-pa/c')) for (const b of (JSON.parse(fs.readFileSync('public/data-pa/c/' + f, 'utf8')) as ChunkData).b ?? [] as BData[]) {
    const d = DECKS.find(q => b.p.every((_, i) => i % 2 || inPoly(b.p[i], b.p[i + 1], q.p))); if (!d) continue; n++; ok(b.g > d.top - .35, `building ${b.i} is ${(d.top - b.g).toFixed(1)} m under its deck: run tools/pa/make_piers.py`);
  } ok(n >= 2, `only ${n} buildings on piers`);
}
/** The lookout tower stands on City Pier's deck, its stairs are low enough to climb and reach both floors, and the plain shed it replaces is gone. */
export function theTowerCanBeClimbed() {
  const d = DECKS.find(q => inPoly(TOWER.x, TOWER.z, q.p)); ok(!!d && Math.abs(d.top - TOWER.top) < .01, 'the tower is not on its deck');
  const s = towerSolids(), top = (b: typeof s[number], u: number) => b.tilt ? b.h + b.hh / Math.cos(b.tilt) + (u - b.u) * Math.tan(b.tilt) : b.h + b.hh, at = (u: number, v: number, h: number) => Math.max(0, ...s.filter(b => Math.abs(u - b.u) <= b.hu * Math.cos(b.tilt ?? 0) && Math.abs(v - b.v) <= b.hv && top(b, u) <= h + .1).map(b => top(b, u)));
  let h = 0; for (const [u0, u1, v] of [[-2, 1.7, -.62], [1.7, -1.7, .62], [-1.7, 1.7, -.62], [1.7, -2, .62]]) for (let i = 0; i <= 200; i++) h = at(u0 + (u1 - u0) * i / 200, v, h); ok(Math.abs(h - DECK) < .01, `the stairs end at ${h.toFixed(1)} m`);
  ok(!(JSON.parse(fs.readFileSync('public/data-pa/c/2_-3.json', 'utf8')) as ChunkData).b?.some(b => b.i === 3341610), 'the old shed is back inside the tower: run tools/pa/make_piers.py');
}
