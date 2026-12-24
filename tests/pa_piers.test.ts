import fs from 'node:fs';
import { type BData, type ChunkData, inPoly } from '../src/world/types';
import DECKS from '../src/regions/pa/fleet/decks.json';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };

/** City Pier and the pier of The Landing have decks, at a height people can reach from the shore. */
export function thePiersAreThere() {
  for (const [n, x, z] of [['City Pier', 220, -296], ['The Landing', 85, -350]] as const) ok(DECKS.some(d => inPoly(x, z, d.p)), 'no deck at ' + n);
  for (const d of DECKS) ok(d.top > 2.5 && d.top < 5 && d.p.length >= 6, 'odd deck near ' + d.p.slice(0, 2));
}
/** Buildings on a pier stand on its deck, not in the water below. */
export function buildingsStandOnTheirPier() {
  let n = 0; for (const f of fs.readdirSync('public/data-pa/c')) for (const b of (JSON.parse(fs.readFileSync('public/data-pa/c/' + f, 'utf8')) as ChunkData).b ?? [] as BData[]) {
    const m = b.p.length / 2; let x = 0, z = 0; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i] / m; z += b.p[i + 1] / m; } const d = DECKS.find(q => inPoly(x, z, q.p)); if (!d) continue; n++; ok(b.g > d.top - .35, `building ${b.i} is ${(d.top - b.g).toFixed(1)} m under its deck: run tools/pa/make_piers.py`);
  } ok(n >= 8, `only ${n} buildings on piers`);
}
