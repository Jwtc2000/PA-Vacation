// Port Angeles's trees through the year (src/regions/pa/seasons.ts).
import { bare, brush, lawn, season, seasonOn, wear } from '../src/regions/pa/seasons';
import { ground } from '../src/regions/pa/surfaces';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
/** Bare from mid November to the end of March, blossom in April, green to early October, then turning. */
export function theYearGoesRound() { for (const [m, d, s] of [[1, 1, 'winter'], [3, 31, 'winter'], [4, 1, 'spring'], [4, 30, 'spring'], [5, 1, 'summer'], [10, 7, 'summer'], [10, 8, 'autumn'], [11, 14, 'autumn'], [11, 15, 'winter'], [12, 25, 'winter']] as const) ok(seasonOn(m, d) === s, `${m}/${d} is ${seasonOn(m, d)}, not ${s}`); }
/** The campus never changes: it has no season, and no season leaves a tree as it was. Conifers never change either. */
export function campusAndConifersStayGreen() { ok(season(new Date('2026-12-25T20:00:00Z')) === null, 'the campus has a season'); for (const k of [0, 1, 2]) ok(wear(null, k, 0) === null, 'a tree changed without a season'); for (const s of ['winter', 'spring', 'summer', 'autumn'] as const) ok(wear(s, 1, 3) === null, `a conifer changed in ${s}`); ok(wear('summer', 0, 0) === null && !!wear('summer', 2, 5)?.green && wear('spring', 2, 5) === null && !!wear('autumn', 0, 1), 'the wrong trees changed'); }
/** A bare tree is a whole tree of unit height that is not too heavy to draw many of. */
export function bareTreesAreWhole() {
  const out: string[] = []; for (const s of [101, 108, 115, 136]) { const t = bare(s), n = (t.wood.index!.count + t.leaf.index!.count) / 3; for (const g of [t.wood, t.leaf]) { const p = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < p.count; i++) ok([p.getX(i), p.getY(i), p.getZ(i), N.getX(i), N.getY(i), N.getZ(i)].every(Number.isFinite), 'a corner has no place'); g.computeBoundingBox(); }
    const b = t.leaf.boundingBox!; ok(Math.abs(b.max.y - 1) < .001 && b.min.y > .1 && t.wood.boundingBox!.min.y > -.05, `from ${b.min.y.toFixed(2)} to ${b.max.y.toFixed(2)}`); ok(t.cr > .2 && t.cr < .9, `crown ${t.cr.toFixed(2)}`); ok(n < 9000, `${n} triangles`); out.push(`${n} triangles, crown ${t.cr.toFixed(2)}`); } return out.join('; ');
}
/** Lawns dull in winter but stay green, summer changes nothing, and neither does the campus. */
export function lawnsAndShrubsFollow() {
  for (const s of [null, 'spring', 'summer'] as const) ok(lawn(s) === 'vec3(1.)' && brush(s) === null, `${s} changed a lawn or a shrub`);
  const [r, g, b] = lawn('winter').match(/\d?\.\d+/g)!.map(Number); ok(g >= r && g < .9 && b > .4 && !!brush('winter'), `winter lawn ${r} ${g} ${b}`);
  ok(ground({ grass: 'x' } as never, true).grass === 'x' && ground({} as never, false).grass.includes('*vec3('), 'the lawn color is not in the ground');
}
