// Toys, garden furniture, pots, flags and other things in yards: src/regions/pa/yard.ts has the models, tools/pa/make_yard.py stands them where tools/regions/pa-yard-*.json say.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { YARD, YARD_BOX, YARD_LIGHT } from '../src/regions/pa/yard';
import { POSTS, shear } from '../src/regions/pa/posts';
import { propKits } from '../src/world/props';
import { inPoly, type ChunkData, type Prop } from '../src/world/types';

const D = 'public/data-pa/c/', C = fs.readdirSync(D).map(f => JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData), FOOT = ['foo', 'pat', 'ste', 'ped', 'cyc'];
const things = C.flatMap(c => (c.p ?? []).filter(p => p[0] in YARD).map(p => [p, c] as const)), LISTS = fs.readdirSync('tools/regions').filter(f => /^pa-yard-.*\.json$/.test(f)).map(f => [f, JSON.parse(fs.readFileSync(`tools/regions/${f}`, 'utf8')).things as [string, number, number, number, string?, number?, number?][]] as const);

/** Each has a model that stands on the ground, fills the box people run into and stays small enough to draw by the dozen. */
export function yardThingsHaveModels() {
  const K = propKits(); let most = 0;
  for (const n in YARD) { ok(K[n], `no model for ${n}`); const g = K[n].k.geo(); g.computeBoundingBox(); const b = g.boundingBox!, tris = g.attributes.position.count / 3; most = Math.max(most, tris); ok(tris < 3000, `${n} has ${tris} triangles`); ok(n === 'colourflag' || n === 'quilt' || n === 'boardhoop' || n === 'canoe' || n === 'buoys' || n === 'hoophouse' || n === 'tarp' || Math.abs(b.min.y) < .16, `${n} floats at ${b.min.y}`);
    const s = YARD_BOX[n]; if (s) ok(s[0] < b.max.x + .3 && s[2] < Math.max(b.max.z, -b.min.z) + .3 && s[1] * 2 < b.max.y + .35, `${n}: its box is larger than the model`);
    const c = g.attributes.color, k = g.attributes.aK; let own = 0, tint = 0; for (let i = 0; i < k.count; i++) if (k.getX(i) < 0) own++; else { tint++; ok(c.getX(i) > .7, `${n}: a tinted part is not white`); } ok(!!tint === !!YARD[n].t, `${n}: ${tint} tinted, ${own} not`); }
  return `${Object.keys(YARD).length} kinds, the finest has ${most} triangles`;
}
/** None stands in a street or in a wall. A failure means one of those moved: run tools/pa/make_yard.py again. */
export function yardThingsStandClear() {
  for (const [p, c] of things) { const [k, x, z] = p, at = `${k} at ${x}, ${z}`; ok(!YARD[k].t === !p[4], `${at}: colour ${p[4]}`); ok((p[6] ?? 1) > .3 && (p[6] ?? 1) < 3, `${at}: size ${p[6]}`); if (p[5] != null) continue; // on a porch
    for (const r of c.r ?? []) if (!FOOT.includes(r.c)) for (let i = 0; i + 3 < r.p.length; i += 2) { const [ax, az, bx, bz] = r.p.slice(i, i + 4), dx = bx - ax, dz = bz - az, s = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); ok(Math.hypot(ax + dx * s - x, az + dz * s - z) > r.w / 2, `${at} stands in a street`); }
    for (const b of c.b ?? []) ok(!inPoly(x, z, b.p), `${at} stands in building ${b.i}`); }
  return `${things.length} things`;
}
/** Every line of the lists is well formed, and nearly all of them are in the map. */
export function yardListsAreInTheMap() {
  let n = 0; for (const [f, L] of LISTS) for (const [k, x, z, face, c, s] of L) { n++; ok(YARD[k], `${f}: ${k}`); ok(Number.isFinite(x + z + face), `${f}: ${k} at ${x}, ${z}`); ok(!c || /^#[0-9a-f]{6}$/.test(c), `${f}: ${c}`); ok(s == null || s > .3 && s < 3, `${f}: size ${s}`); }
  ok(things.length >= n * .9 && things.length <= n, `${things.length} of ${n}`); return `${things.length} of ${n}`;
}
/** A car knocks the light ones over and keeps going. */
export function lightYardThingsGiveWay() { for (const n in YARD_LIGHT) { ok(POSTS[n] && YARD_BOX[n], n); const p = POSTS[n], s = shear(n, 0, 1, 12); ok(p.h > .1 && p.r * 2 <= p.h + .001, `${n}: ${p.h} m tall, ${p.r} m round`); ok(s.keep > .92, `${n} stops a car`); } const t: Prop = ['pot', 0, 0, 0, '#a05a3c', null, 1.2]; ok(t[6] === 1.2); return `${Object.keys(YARD_LIGHT).length} kinds`; }
