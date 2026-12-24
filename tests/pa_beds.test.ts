// Lawns and planting beds inside parking lots: tools/pa/make_beds.py puts them in the map data, src/regions/pa/beds.ts draws their curbs.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { HIGH, bedCurbs } from '../src/regions/pa/beds';
import { Geo } from '../src/world/geo';
import { inPoly, type AData, type ChunkData } from '../src/world/types';

const D = 'public/data-pa/c/', C = fs.readdirSync(D).map(f => ({ f, c: JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData })), on = (a: AData, x: number, z: number) => inPoly(x, z, a.p) && !a.h?.some(h => inPoly(x, z, h));
const beds = C.map(({ c }) => (c.a ?? []).filter(a => a.bd));

/** Nobody parks on a lawn, no stall is painted on one, and no street runs over one. A failure means lots or streets moved: run tools/pa/make_beds.py and what comes after it. */
export function lawnsAreClear() {
  const n = new Set(beds.flat().map(a => a.p.join())).size; ok(n > 100, `${n}`);
  C.forEach(({ f, c }, i) => {
    for (const a of beds[i]) { ok('LS'.includes(a.k), a.k);
      for (const v of c.v ?? []) ok(!on(a, v[0], v[1]), `${f}: a car stands on a lawn at ${v[0]}, ${v[1]}`);
      for (const [x, z, r, k] of c.l ?? []) for (let j = 0; j < k; j++) ok(!on(a, x + Math.cos(r) * 2.65 * j, z - Math.sin(r) * 2.65 * j), `${f}: a stall on a lawn at ${x}, ${z}`);
      for (const r of c.r ?? []) if (!r.x) for (let j = 0; j + 1 < r.p.length; j += 2) ok(!on(a, r.p[j], r.p[j + 1]), `${f}: a street or path over a lawn at ${r.p[j]}, ${r.p[j + 1]}`); }
  }); return `${n} lawns and beds`;
}
/** A curb crossing from one chunk to the next is drawn once, and stands as high as a street's. */
export function curbsAreDrawnOnce() {
  const lines = [[0, 0, 10, 0, 10, 6]], len = (mine: (x: number) => boolean) => { const g = new Geo(); bedCurbs(lines, g, () => 5, mine); ok(g.pos.every(Number.isFinite)); const y = g.pos.filter((_, i) => i % 3 === 1); if (y.length) ok(Math.abs(Math.max(...y) - 5 - HIGH) < 1e-6); return g.pos.length; };
  const all = len(() => true); ok(all > 0 && len(x => x < 4) + len(x => x >= 4) === all); return `${C.reduce((s, { c }) => s + (c.ck?.length ?? 0), 0)} curbs`;
}
