// Port Angeles driveways: what tools/pa/make_drives.py lays in the chunks' areas.
import fs from 'fs';
import type { AData, ChunkData } from '../src/world/types';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const D = 'public/data-pa/c/', C = fs.readdirSync(D).map(f => [f, JSON.parse(fs.readFileSync(D + f, 'utf8')) as ChunkData] as const);
const inside = (x: number, z: number, p: number[]) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const on = (a: AData, x: number, z: number) => inside(x, z, a.p) && !a.h?.some(h => inside(x, z, h)), size = (p: number[]) => { let s = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) s += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(s / 2); };
/** There are thousands, each of a known ground and a believable size, in the chunk that draws it. None is a parking lot, which would be painted with stalls. */
export function drivewaysAreLaid() {
  const n: Record<string, number> = {}; for (const [f, c] of C) { const [cx, cz] = f.split(/[_.]/).map(Number); for (const a of c.a ?? []) if (a.dw) { n[a.k] = (n[a.k] ?? 0) + 1; ok('ACD'.includes(a.k), `a driveway of ${a.k}`); ok(a.p.length >= 6 && size(a.p) < 6000, `${f}: ${size(a.p).toFixed()} m2`); ok(a.p.every((v, i) => Number.isFinite(v) && Math.abs(v - (i % 2 ? cz : cx) * 128 - 64) < 66.1), `${f}: a driveway outside its chunk`); } }
  ok(n.A > 3500 && n.D > 2000 && n.C > 200, JSON.stringify(n)); return `asphalt ${n.A}, gravel ${n.D}, concrete ${n.C}`;
}
/** No tree stands in a driveway. A failure means the trees moved: run tools/pa/make_drives.py again. */
export function treesKeepOffDriveways() {
  let bad = 0; for (const [, c] of C) { const d = (c.a ?? []).filter(a => a.dw), t = c.t ?? []; if (d.length) for (let i = 0; i < t.length; i += 5) if (d.some(a => on(a, t[i], t[i + 1]))) bad++; } ok(!bad, `${bad} trees in driveways`);
}
/** Cars parked in driveways (2 as their fourth number) stand on one, apart from each other, and leave most driveways free. */
export function carsStandInDriveways() {
  let n = 0; for (const [f, c] of C) { const v = c.v ?? [], d = (c.a ?? []).filter(a => a.dw); v.forEach(([x, z, r, s], i) => { if (s !== 2) return; n++; ok(d.some(a => on(a, x, z)), `${f}: a car at ${x}, ${z} beside its driveway`); ok(Number.isFinite(r) && v.every((o, j) => j === i || Math.hypot(o[0] - x, o[1] - z) > 2), `${f}: two cars in one place`); }); }
  ok(n > 1500 && n < 4000, `${n} cars`); return `${n} cars`;
}
