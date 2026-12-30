// Camping trailers, motorhomes, boats and other trailers: tools/pa/make_trailers.py stands them, src/regions/pa/trailers.ts has the models.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { TRAILERS } from '../src/regions/pa/trailers';
import { propKits } from '../src/world/props';
import { inPoly, type ChunkData } from '../src/world/types';

const D = 'public/data-pa/c/', C = fs.readdirSync(D).map(f => JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData), FOOT = ['foo', 'pat', 'ste', 'ped', 'cyc'];
const all = C.flatMap(c => (c.p ?? []).filter(p => p[0] in TRAILERS).map(p => ({ p, c }))), corners = (p: readonly [string, number, number, number, string?]) => { const [w, , l] = TRAILERS[p[0]], s = Math.sin(p[3]), k = Math.cos(p[3]); return [[-w, -l], [w, -l], [w, l], [-w, l], [0, 0]].map(([a, b]) => [p[1] + s * b + k * a, p[2] + k * b - s * a]); };

/** None stands in a wall, on a pole or in the middle of a street. A failure means one of those moved: run tools/pa/make_trailers.py again. */
export function trailersStandClear() {
  ok(all.length > 180, `${all.length}`);
  for (const { p, c } of all) { const at = `${p[0]} at ${p[1]}, ${p[2]}`, q = corners(p), box = q.slice(0, 4).flat();
    for (const b of c.b ?? []) if (b.s !== 'canopy') ok(!q.some(([x, z]) => inPoly(x, z, b.p)), `${at} stands in building ${b.i}`); for (const o of c.p ?? []) if (o !== p && !['carport', 'widecarport', 'tentopen'].includes(o[0])) ok(!inPoly(o[1], o[2], box), `${at} stands on a ${o[0]}`); for (const v of c.v ?? []) ok(!inPoly(v[0], v[1], box), `${at} stands in a parked car`);
    for (const r of c.r ?? []) if (!FOOT.includes(r.c)) for (let i = 0; i + 3 < r.p.length; i += 2) { const [ax, az, bx, bz] = r.p.slice(i, i + 4), dx = bx - ax, dz = bz - az; for (const [x, z] of q) { const s = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); ok(Math.hypot(ax + dx * s - x, az + dz * s - z) > Math.min(r.w / 2 - 3.1, 2.6), `${at} blocks a street`); } } }
  return Object.keys(TRAILERS).map(k => `${all.filter(a => a.p[0] === k).length} ${k}`).join(', ');
}
/** Each has a model that stands on the ground and fills the box people and cars run into. */
export function trailersHaveModels() {
  const K = propKits(); for (const k in TRAILERS) { const [w, h, l] = TRAILERS[k]; ok(K[k], `no model for ${k}`); const g = K[k].k.geo(); g.computeBoundingBox(); const b = g.boundingBox!; ok(Math.abs(b.min.y) < .06, `${k} floats at ${b.min.y}`); ok(b.max.x > w - .15 && b.max.x < w + .35 && b.max.y > h * 1.7 && b.max.y < h * 4 && b.max.z > l - .1 && b.max.z < l + 1.2 && -b.min.z > l - .6 && -b.min.z < l + .6, `${k}: box ${[w, h, l]}, model ${[b.max.x, b.max.y, b.max.z, b.min.z].map(v => v.toFixed(2))}`); ok(g.attributes.position.count / 3 < 2000, `${k} has ${g.attributes.position.count / 3} triangles`); }
}
