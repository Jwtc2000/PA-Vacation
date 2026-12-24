import fs from 'node:fs';
import type { ChunkData } from '../src/world/types';
import { Kit } from '../src/world/kit';
import { PLANES, PLANE_BOX } from '../src/regions/pa/planes';
const ok = (c: unknown, m = 'failed') => { if (!c) throw new Error(m); };
const D = 'public/data-pa/', J = (f: string) => JSON.parse(fs.readFileSync(D + f, 'utf8')), M = J('world.json'), known = new Set((M.chunks as number[][]).map(String)), kept = new Map<string, ChunkData>();
const at = (x: number, z: number) => { const k = `${Math.floor(x / 128)},${Math.floor(z / 128)}`; ok(known.has(k), `square ${k} is not loaded`); let c = kept.get(k); if (!c) kept.set(k, c = J(`c/${k.replace(',', '_')}.json`) as ChunkData); return c; };
const inside = (q: number[], x: number, z: number) => { let c = false; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > z !== q[j + 1] > z && x < (q[j] - q[i]) * (z - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) c = !c; return c; };
/** Both runways of Fairchild airport and the grass strip of Lawson Airpark: [from, to, half width, ground]. */
const STRIPS: [number[], number[], number, string][] = [[[-6008.2, -340.8], [-4139.9, 158.5], 22, 'P'], [[-5500.7, -951.2], [-4975.9, -112.6], 11, 'P'], [[2097.8, 4610.3], [2607, 4084.5], 10, 'L']];
/** Every runway is whole from end to end, with no tree, building, street or thing on it. */
export function stripsAreClear() {
  let n = 0; for (const [a, b, w, k] of STRIPS) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
    for (let s = 3; s < l - 2; s += 12) for (const t of [-w, 0, w]) {
      const x = a[0] + ux * s - uz * t, z = a[1] + uz * s + ux * t, c = at(x, z), here = `${x.toFixed()}, ${z.toFixed()}`; n++;
      ok(c.a?.some(q => q.k === k && inside(q.p, x, z) && !q.h?.some(h => inside(h, x, z))), `not laid at ${here}`); ok(!c.b?.some(q => inside(q.p, x, z)), `building at ${here}`);
      for (const p of c.p ?? []) ok(Math.hypot(p[1] - x, p[2] - z) > 1.5, `${p[0]} at ${here}`); for (let i = 0; i < (c.t?.length ?? 0); i += 5) ok(Math.hypot(c.t![i] - x, c.t![i + 1] - z) > 6, `tree at ${here}`);
      for (const r of c.r ?? []) for (let i = 0; i < r.p.length; i += 2) ok(Math.hypot(r.p[i] - x, r.p[i + 1] - z) > 4, `street at ${here}`);
    } }
  return `${n} places`;
}
/** Every model can be built and stands somewhere, and whoever walks into a plane stops. */
export function planesStand() {
  const n: Record<string, number> = {}; for (const [i, j] of M.chunks as number[][]) if (i < -28 || j > 19) for (const p of (J(`c/${i}_${j}.json`) as ChunkData).p ?? []) n[p[0]] = (n[p[0]] ?? 0) + 1;
  for (const [k, [, f]] of Object.entries(PLANES)) { f(new Kit()); ok(n[k], k); } for (const k of ['plane', 'planeb', 'planec', 'planed']) ok(k in PLANE_BOX, k); return `${n.plane + n.planeb + n.planec + n.planed} planes`;
}
/** A driver can get from downtown to both fields and back. */
export function streetsReachThem() {
  const { n, e } = J('nav.json').car as { n: number[]; e: { a: number; b: number }[] }, N = n.length / 2, go: number[][] = Array.from({ length: N }, () => []); for (const q of e) { go[q.a].push(q.b); go[q.b].push(q.a); }
  const near = (x: number, z: number) => { let b = 0, d = 1e9; for (let i = 0; i < N; i++) { const q = Math.hypot(n[i * 2] - x, n[i * 2 + 1] - z); if (q < d) { d = q; b = i; } } return [b, d]; };
  const seen = new Uint8Array(N), l = [near(0, 0)[0]]; seen[l[0]] = 1; while (l.length) for (const j of go[l.pop()!]) if (!seen[j]) { seen[j] = 1; l.push(j); }
  for (const [x, z] of [[-4640, 230], [2560, 3950]]) { const [i, d] = near(x, z); ok(d < 260 && seen[i], `${x}, ${z}: ${d.toFixed()} m, ${seen[i]}`); } return `${seen.reduce((a, b) => a + b, 0)} of ${N} corners`;
}
