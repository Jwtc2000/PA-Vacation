// Trash carts, dumpsters and utility boxes from street photos: tools/pa/read_carts.py finds them, make_carts.py stands them, src/world/props.ts has the models.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { propKits } from '../src/world/props';
import { POSTS, shear } from '../src/regions/pa/posts';
import { MASS } from '../server/toss.js';
import type { ChunkData } from '../src/world/types';

const D = 'public/data-pa/c/', C = fs.readdirSync(D).map(f => JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData), CARTS = ['cart', 'cartblue', 'cartgreen'], ALL = [...CARTS, 'tub', 'dumpster', 'cabinet', 'cabinet2'], FOOT = ['foo', 'pat', 'ste', 'ped', 'cyc'];
const things = C.flatMap(c => (c.p ?? []).filter(p => ALL.includes(p[0])).map(p => [p, c] as const));

/** None stands in a street, in a wall or in another. A failure means one of those moved: run tools/pa/make_carts.py again. */
export function cartsStandClear() {
  ok(things.length > 2000, `${things.length}`);
  for (const [p, c] of things) { const [k, x, z] = p, at = `${k} at ${x}, ${z}`; ok(!(c.p ?? []).some(q => q !== p && Math.hypot(q[1] - x, q[2] - z) < .65), `${at} stands in something`);
    for (const r of c.r ?? []) if (!FOOT.includes(r.c)) for (let i = 0; i + 3 < r.p.length; i += 2) { const [ax, az, bx, bz] = r.p.slice(i, i + 4), dx = bx - ax, dz = bz - az, s = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); ok(Math.hypot(ax + dx * s - x, az + dz * s - z) > r.w / 2 + .3, `${at} stands in a street`); }
    for (const b of c.b ?? []) { let inn = false; for (let i = 0, j = b.p.length - 2; i < b.p.length; j = i, i += 2) if (b.p[i + 1] > z !== b.p[j + 1] > z && x < (b.p[j] - b.p[i]) * (z - b.p[i + 1]) / (b.p[j + 1] - b.p[i + 1]) + b.p[i]) inn = !inn; ok(!inn, `${at} stands in building ${b.i}`); } }
  return CARTS.map(k => `${things.filter(t => t[0][0] === k).length} ${k}`).join(', ');
}
export function poleBoxesHangOnPoles() {
  let n = 0; for (const c of C) for (const p of c.p ?? []) if (p[0] === 'polebox') { n++; ok(c.p!.some(q => (q[0] === 'pole' || q[0] === 'polelamp') && q[1] === p[1] && q[2] === p[2]), `no pole at ${p[1]}, ${p[2]}`); } ok(n > 10, `${n}`); return `${n} boxes`;
}
/** Carts have a size, tip over for a car and can be picked up. */
export function cartsGiveWay() {
  const K = propKits(); for (const k of [...ALL, 'polebox']) ok(K[k], `no model for ${k}`);
  for (const k of CARTS) { const g = K[k].k.geo(); g.computeBoundingBox(); const b = g.boundingBox!; ok(b.max.y > 1 && b.max.y < 1.3 && b.min.y > -.05, `${k} is ${b.max.y} m tall`); ok(POSTS[k] && k in MASS, k); const s = shear(k, 0, 1, 12); ok(s.keep > .95 && s.v.z > 3, 'a cart stops a car'); }
}
