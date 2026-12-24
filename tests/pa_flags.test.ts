// Banners, feather flags and the gateway tower: src/regions/pa/flags.ts and gateway.ts, from data tools/pa/make_flags.py writes.
import fs from 'node:fs';
import { ok } from 'node:assert/strict';
import { build, cells, COLS, type Flags, LOW } from '../src/regions/pa/flags';
import { BOLLARDS, GATE, solids, tower } from '../src/regions/pa/gateway';
import type { ChunkData } from '../src/world/types';

const D = 'public/data-pa/', C = fs.readdirSync(D + 'c').map(f => JSON.parse(fs.readFileSync(D + 'c/' + f, 'utf8')) as ChunkData), F = JSON.parse(fs.readFileSync(D + 'flags.json', 'utf8')) as Flags;
/** Every banner hangs on a lamp post that is there. A failure means posts moved: run tools/pa/make_flags.py. */
export function bannersHangOnPosts() {
  const P = C.flatMap(c => c.p ?? []).filter(p => p[0] === 'streetlamp' || p[0] === 'polelamp'); for (const [x, z, r] of F.lamps) ok(P.some(p => Math.hypot(p[1] - x, p[2] - z) < .05 && Math.abs(p[3]! - r) < .02), `no post at ${x}, ${z}`); ok(F.lamps.length > 12 && LOW > 4.2); return `${F.lamps.length} banners`;
}
export function flagsKeepOffTheRoad() {
  const R = C.flatMap(c => c.r ?? []).filter(r => r.w > 3); for (const [x, z, , say] of F.feathers) for (const r of R) for (let i = 0; i + 3 < r.p.length; i += 2) { const [a, b, c, d] = r.p.slice(i, i + 4), l = (c - a) ** 2 + (d - b) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); ok(Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) > r.w / 2 + .3, `${say} stands in a street`); }
}
/** Each face turns the way its normal says, and every corner has a place on the sheet. */
export function theClothIsSound() {
  const q = build(F, () => 0), v = (a: number[], i: number) => a.slice(i * 3, i * 3 + 3); ok(q.rows * COLS > cells(F).length); ok([...q.pos, ...q.uv, ...q.blow].every(Number.isFinite)); ok(q.uv.every(u => u >= 0 && u <= 1));
  for (let i = 0; i < q.ix.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => v(q.pos, q.ix[i + k])), n = v(q.nor, q.ix[i]), e = b.map((t, k) => t - a[k]), d = c.map((t, k) => t - a[k]), x = [e[1] * d[2] - e[2] * d[1], e[2] * d[0] - e[0] * d[2], e[0] * d[1] - e[1] * d[0]], L = Math.hypot(...x); if (L > 1e-5) ok((x[0] * n[0] + x[1] * n[1] + x[2] * n[2]) / L > .7, `corner ${i} faces away`); }
  ok(q.ix.length / 3 < 6000); return `${q.ix.length / 3} triangles`;
}
/** The tower and its bollards stand on the island, not in the street. */
export function theGatewayStandsOnItsIsland() {
  const T = C.flatMap(c => c.ti ?? []), inside = (p: number[], x: number, z: number) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
  for (const [x, z, r] of [[GATE.x, GATE.z, .85], ...BOLLARDS.map(b => [...b, .2])]) for (let a = 0; a < 6.28; a += .4) ok(T.some(t => inside(t, x + Math.cos(a) * r, z + Math.sin(a) * r)), `${x}, ${z} is off the island`);
  const g = tower().geo(); g.computeBoundingBox(); ok(Math.abs(g.boundingBox!.max.y - GATE.h) < .4, `${g.boundingBox!.max.y} m`); return `${g.boundingBox!.max.y.toFixed(1)} m tall`;
}
/** The legs stand inside one solid post, or a truck leaning on them slips between. */
export function noTruckGetsThroughTheTower() {
  const S = solids({ at: () => 0 }); ok(S.length === 1 + BOLLARDS.length); const [x, , z, h, r] = S[0]; ok(x === GATE.x && z === GATE.z && h > 3 && r >= .7 + .085);
}
