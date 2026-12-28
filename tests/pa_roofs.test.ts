import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { eaveOf, rises } from '../src/regions/pa/wings';
import type { BData, ChunkData } from '../src/world/types';

const D = 'public/data-pa/c/', ALL = [...new Map(fs.readdirSync(D).flatMap(f => (JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).b ?? []).filter(b => !b.bg).map(b => [b.i, b])).values()], B = ALL.filter(b => b.s === 'house');
const R = JSON.parse(fs.readFileSync('tools/regions/pa-roofs.json', 'utf8')).roofs as Record<string, number[][]>;
const high = (b: BData) => b.r.t === 'g' ? b.r.r.filter(r => eaveOf(b, r) > b.e + .25) : [];

/** Houses have the roofs that were measured, and few are flat. */
const PHOTO = JSON.parse(fs.readFileSync('tools/regions/pa-roofs-photos.json', 'utf8')).roofs as Record<string, { r?: unknown }>;      // put right by eye afterwards (tools/pa/make_openings.py)
export function roofsAreMeasured() {
  let n = 0; for (const b of B) { const w = R[b.i]; if (!w || b.mo || PHOTO[b.i]?.r) continue; n++; ok(b.r.t === 'f' ? w.length === 1 && w[0][6] === 2 : b.r.t === 'g' && b.r.r.length - (b.jr ? 1 : 0) <= w.length, `building ${b.i}: run tools/pa/make_roofs.py`); }
  const flat = B.filter(b => b.r.t === 'f').length; ok(n > 7000 && flat < B.length * .06, `${n} measured, ${flat} flat`); return `${n} of ${B.length} measured, ${flat} flat`;
}
/** Doors fit under the lowest eave, ridges are over their eaves, and no roof is steeper than about 55 degrees. */
export function roofsAreSound() {
  for (const b of B) { if (!R[b.i]) continue; ok(b.e >= 2.4, `building ${b.i}: eave at ${b.e}`); if (b.r.t === 'g') for (const r of b.r.r) { const e = eaveOf(b, r); ok(r[5] >= e && r[5] - e <= r[3] * .75 && r[5] <= b.tp + .06, `building ${b.i}: ridge ${r[5]}, eave ${e}, top ${b.tp}`); } }
}
/** A part higher than the rest has walls all the way round, up to its eave, and none of the outline's wall is lost. */
export function highPartsHaveWalls() {
  let n = 0; for (const b of ALL) { const H = high(b), { out, whole } = rises(b); if (!H.length) { ok(!out.length && !whole.size, `building ${b.i}`); continue; } n++;
    for (const i of whole) { const k = b.p.length / 2, j = (i + 1) % k, L = Math.hypot(b.p[j * 2] - b.p[i * 2], b.p[j * 2 + 1] - b.p[i * 2 + 1]), s = out.filter(w => w.edge === i).reduce((s, w) => s + Math.hypot(w.bx - w.ax, w.bz - w.az), 0); ok(Math.abs(s - L) < .15, `building ${b.i} edge ${i}: ${s} of ${L} m`); }
    for (const r of H) { const [cx, cz, w, l, a] = r, e = eaveOf(b, r), c = Math.cos(a), s = Math.sin(a); let on = 0, all = 0;
      for (const [f, g, u, v] of [[1, 0, w, l], [-1, 0, w, l], [0, 1, w, l], [0, -1, w, l]]) for (let t = -.45; t <= .46; t += .1) { const p = f ? f * u / 2 : t * u, q = g ? g * v / 2 : t * v, x = cx + c * p - s * q, z = cz + s * p + c * q; all++;
        if (out.some(o => { const L = Math.hypot(o.bx - o.ax, o.bz - o.az), ux = (o.bx - o.ax) / L, uz = (o.bz - o.az) / L, k = (x - o.ax) * ux + (z - o.az) * uz; return o.hi >= e - .01 && k > -.6 && k < L + .6 && Math.abs((x - o.ax) * uz - (z - o.az) * ux) < .55; })) on++; }
      ok(on >= all * .9, `building ${b.i}: walls round ${on} of ${all} places of the part at ${cx}, ${cz}`); } }
  ok(n > 1500, `${n}`); return `${n} houses`;
}
/** Shops and offices whose measured roof beats a flat one have it; shops with rooms inside keep the height their rooms were built for. */
export function shopRoofsAreMeasured() {
  const S = JSON.parse(fs.readFileSync('tools/regions/pa-roofs.json', 'utf8')).shops as Record<string, number[][]>, made = ALL.filter(b => b.s !== 'house' && S[b.i] && b.r.t === 'g'); ok(made.length > 140, `${made.length}`);
  for (const b of made) if (high(b).length) { ok(b.e >= 2.6, `building ${b.i}: eave at ${b.e}`); if (b.r.t === 'g') for (const r of b.r.r) ok(r[5] >= eaveOf(b, r) && r[5] <= b.tp + .06, `building ${b.i}`); }
  for (const i of [74, 22, 107, 1310, 1001, 1369, 498]) { const b = ALL.find(q => q.i === i)!; ok(!high(b).length, `shop ${i} has rooms inside`); } return `${made.length} buildings`;
}
