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
/** Homes are as high as they were measured, and a house nothing is known of is not a tall box. */
export function homesHaveTheirMeasuredHeight() {
  const R = (JSON.parse(fs.readFileSync('tools/regions/pa-roofs.json', 'utf8')) as { roofs: Record<string, number[][]> }).roofs; let n = 0, off = 0;
  for (const [i, w] of Object.entries(R)) { const b = B.get(+i); if (!b || b.s !== 'house' || b.mo) continue; n++; if (Math.abs(b.tp - Math.max(...w.map(q => Math.max(q[5], q[7])))) > .6) off++; }
  ok(n > 7000 && off < n * .02, `${off} of ${n} homes are not as high as measured: run tools/pa/make_roofs.py`);
  const box = [...B.values()].filter(b => b.s === 'house' && b.e === 9 && b.r.t === 'f'); ok(box.length < 4, `${box.length} homes are nine metre boxes: ${box.map(b => b.i)}`); return `${n} homes`;
}
/** Greenhouses have a pitched roof at the height on the list, and are not drawn as offices again after another tool ran. */
export function greenhousesAreGreenhouses() {
  const H = (JSON.parse(fs.readFileSync('tools/regions/pa-greenhouses.json', 'utf8')) as { at: Record<string, [number, number]> }).at;
  for (const [i, [e, top]] of Object.entries(H)) { const b = B.get(+i); ok(b?.gh && b.s === 'shed' && b.e === e && b.tp === top && b.r.t === 'g' && b.r.r.length === 1, `building ${i}: run tools/pa/make_greenhouses.py`); }
  return `${Object.keys(H).length} greenhouses`;
}
