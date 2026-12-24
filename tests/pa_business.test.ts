// What tools/place_business.py makes of the town's businesses: fuel stations, parking lots, repair shops and signs.
import fs from 'fs';
import { inPoly, type ChunkData, type Poi } from '../src/world/types';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', C = fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData), B = C.flatMap(c => c.b ?? []), S = JSON.parse(fs.readFileSync(D + 'pois.json', 'utf8')) as Poi[];
const FUEL = ['Shevron', 'Probablysafe Fuel', 'Taxico', 'Clam Fuel', 'Arko-ish', 'Saurus Gas', 'Immobil', 'Card Fuel', '77', 'Gas & Go'];

/** Every fuel station is an open canopy tall enough to drive under, with a price sign in reach. */
export function stationsHavePumps() {
  const f = B.filter(b => b.fu), signs = C.flatMap(c => c.p ?? []).filter(p => p[0] === 'gassign'); ok(f.length >= 10, `${f.length} stations`);
  for (const b of f) { ok(b.s === 'canopy' && !b.en && b.r.t === 'f' && b.g + b.e - b.gm > 3.4, `station ${b.i} is no canopy`); ok(signs.some(p => Math.hypot(p[1] - b.p[0], p[2] - b.p[1]) < 60), `no price sign at ${b.i}`); }
  ok(S.filter(p => FUEL.includes(p.n)).length >= 9, 'station shops have no name'); return `${f.length} stations`;
}
/** Nobody hangs a shop sign on a canopy. */
export function signsAreOnWalls() { const c = new Set(B.filter(b => b.s === 'canopy').map(b => b.i)); ok(!S.some(p => c.has(p.b)), 'a sign on a canopy'); }
/** Painted stalls lie on tarmac, not in a building, and the cars placed in them are there. */
export function stallsAreInLots() {
  let n = 0, bad = 0, cars = 0; for (const c of C) { const P = (c.a ?? []).filter(a => a.k === 'P'); cars += (c.v ?? []).filter(v => v[3]).length;
    for (const [x, z, , k] of c.l ?? []) { n += k; if (B.length && (c.b ?? []).some(b => b.s !== 'canopy' && inPoly(x, z, b.p))) bad++; if (P.length && !P.some(a => inPoly(x, z, a.p))) bad += .001; } }
  ok(n > 9000, `${n} stalls`); ok(bad < 1, `${bad} rows in a building`); ok(cars > 2500, `${cars} cars in stalls`); return `${n} stalls, ${cars} cars`;
}
/** Fire stations and repair shops are there, and the public ones say what they are. */
export function publicPlacesAreNamed() { const n = (s: string) => S.filter(p => p.n === s).length; ok(B.filter(b => b.s === 'firehall').length >= 2 && B.filter(b => b.s === 'workshop').length >= 15, 'no roll-up doors'); ok(n('Fire Station') >= 2 && n('Public Library') === 1 && n('Police') >= 1, 'public places have no sign'); }
