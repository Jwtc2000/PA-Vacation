import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import type { BData, ChunkData } from '../src/world/types';

const D = 'public/data-pa/c/', B = new Map<number, BData>(fs.readdirSync(D).flatMap(f => (JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData).b ?? []).map(b => [b.i, b]));
const J = JSON.parse(fs.readFileSync('tools/regions/pa-outlines.json', 'utf8')) as { moved: Record<string, [number, number, number, number]>; new: Record<string, { p: number[] }>; shape: Record<string, number[]>; gone: number[] };

/** The buildings stand where the lidar shows their roofs, not where the aerial photos they were traced from put them. */
export function buildingsStandWhereMeasured() {
  let n = 0, far = 0; for (const [i, [x, z, dx, dz]] of Object.entries(J.moved)) { const b = B.get(+i); if (!b) continue; ok(Math.hypot(dx, dz) < 7, `building ${i} went ${Math.hypot(dx, dz)} m`); if (Math.hypot(b.p[0] - x - dx, b.p[1] - z - dz) > .05) far++; else n++; }
  ok(n > 8000 && far < n * .1, `${far} of ${n + far} are not where they were measured: run tools/pa/make_outlines.py`); return `${n} buildings`;
}
/** Roofs and doors went along with their walls. */
export function roofsAndDoorsWentAlong() {
  for (const i of Object.keys(J.moved)) { const b = B.get(+i); if (!b) continue; const xs = b.p.filter((_, k) => !(k & 1)), zs = b.p.filter((_, k) => k & 1), inn = (x: number, z: number, m: number) => x > Math.min(...xs) - m && x < Math.max(...xs) + m && z > Math.min(...zs) - m && z < Math.max(...zs) + m;
    for (const e of b.en ?? []) ok(inn(e[0], e[1], .1), `door of ${i}`); if (b.r.t === 'g') for (const r of b.r.r) ok(inn(r[0], r[1], .1), `roof of ${i}`); }
}
/** The buildings the city's survey has and the map lacked are there, the redrawn ones have their better outline, and the ones that do not stand are gone. */
export function missingBuildingsAreThere() {
  const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, k) => Math.abs(v - b[k]) < .01), N = Object.entries(J.new), S = Object.entries(J.shape);
  ok(!J.gone.some(i => B.has(i)), 'a building that does not stand is back: run tools/pa/make_buildings.py');
  const there = N.filter(([i, v]) => B.has(+i) && same(B.get(+i)!.p, v.p)), redone = S.filter(([i, v]) => B.has(+i) && same(B.get(+i)!.p, v.slice(2)));
  ok(there.length > N.length * .95 && redone.length > S.length * .95, `${there.length} of ${N.length} new and ${redone.length} of ${S.length} redrawn: run tools/pa/make_buildings.py`);
  for (const [i] of there) { const b = B.get(+i)!; ok(b.e >= 2 && b.tp >= b.e - .1 && b.tp < 14 && Number.isFinite(b.g) && b.gm >= b.g, `building ${i}: eave ${b.e}, top ${b.tp}, ground ${b.g}`); }
  return `${there.length} new, ${redone.length} redrawn`;
}
