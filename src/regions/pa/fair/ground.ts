/** The Clallam County Fairgrounds as they are all year: which of the map's "buildings" are something else, and what the ground is made of. No three.js here: the ground worker reads this too.
 *  Everything was measured on the county's aerial picture of 2021 and the 2017 USGS lidar. */
import type { AData, ChunkData } from '../../../world/types';

export type P2 = [number, number];
/** Map "buildings" on the paved lot that neither the lidar nor the aerial picture has: the booths of one summer's fair, caught in some other picture. Left out of the map; the fair puts its booths there (plan.ts). */
export const BOOTHS: Record<number, P2> = { 3655072: [-3525, 81], 3114308: [-3519.6, 84.3], 3475996: [-3530.2, 89.9], 3834211: [-3524.5, 93.2], 3094132: [-3518.5, 96.6], 3048779: [-3512.9, 100], 3963632: [-3506.9, 103.3], 3314043: [-3501.2, 106.5], 3040424: [-3533.2, 94.4], 3273846: [-3527.2, 97.8], 3116618: [-3521.5, 101.2], 3803162: [-3515.3, 104.8], 3890688: [-3509.6, 107.9], 3871567: [-3504.1, 111.1], 3523825: [-3526.2, 110.1], 3435751: [-3520.4, 113.4], 3526656: [-3514.5, 116.8] };
/** Barns and halls the map takes for houses. Without this they get porches, windows and front doors. */
export const BARNS = new Set([30, 31, 32, 33, 34, 35, 36, 38, 39, 40, 41, 42, 43, 44, 1607, 11419, 11420]);
/** The concrete of the small amphitheater, with two beds of grass in it. */
export const FAN: AData = { k: 'C', p: [-3528.8, 70.6, -3523.3, 60.6, -3513.2, 51, -3503.1, 49.7, -3493, 54.2, -3483.9, 63.3, -3482.9, 76, -3487.5, 87.8, -3503.1, 87], h: [[-3527, 69.6, -3523.8, 63, -3518.6, 63.6, -3517, 67.2, -3519.8, 72.6], [-3496.6, 80, -3493, 77.4, -3487.4, 78.6, -3486.6, 81.2, -3492.6, 82.4]] };
/** The round pen where horses are shown: middle and radius. */
export const PEN = { x: -3401.5, z: 135, r: 11 };
const here = (p: number[]) => p[0] > -3600 && p[0] < -3240 && p[1] > 90 && p[1] < 275, near = (p: number[]) => p[0] > -3680 && p[0] < -3240 && p[1] > -30 && p[1] < 275;

/** A fence with openings where a road runs through it: the gates of the grounds, which the map does not have. */
export function gates(p: number[], roads: { p: number[]; w: number }[]): number[][] {
  const out: number[][] = []; let run: number[] = [p[0], p[1]]; for (let i = 0; i + 3 < p.length; i += 2) {
    const [x, z, X, Z] = p.slice(i, i + 4), dx = X - x, dz = Z - z, L = Math.hypot(dx, dz) || 1, cut: [number, number][] = [];
    for (const r of roads) for (let k = 0; k + 3 < r.p.length; k += 2) { const a = r.p[k], b = r.p[k + 1], ex = r.p[k + 2] - a, ez = r.p[k + 3] - b, D = dx * ez - dz * ex; if (Math.abs(D) < 1e-6) continue; const t = ((a - x) * ez - (b - z) * ex) / D, u = ((a - x) * dz - (b - z) * dx) / D; if (t < 0 || t > 1 || u < 0 || u > 1) continue; const g = Math.min(9, (r.w / 2 + .6) / Math.max(.2, Math.abs(D) / L / Math.hypot(ex, ez))) / L; cut.push([t - g, t + g]); }
    cut.sort((a, b) => a[0] - b[0]); for (const [t0, t1] of cut) { if (t0 > 0) { run.push(x + dx * t0, z + dz * t0); } if (run.length > 2) out.push(run); run = [x + dx * Math.min(1, t1), z + dz * Math.min(1, t1)]; } run.push(X, Z);
  } if (run.length > 2) out.push(run); return out;
}
/** Lays the fairgrounds' ground into a square of the map: the riding rings are bare dirt, not lawns with lines. */
export function grounds(d: ChunkData, cx: number, cz: number) {
  if (cx === -28 && cz === 0) (d.a ??= []).push(FAN);
  if (cx < -29 || cx > -26 || cz < -1 || cz > 2) return;
  const roads = (d.r ?? []).filter(r => r.w > 3); d.w = d.w?.flatMap(w => w.k === 'fence' && near(w.p) ? gates(w.p, roads).map(p => ({ ...w, p })) : [w]);
  if (!d.b?.some(b => BARNS.has(b.i) || BOOTHS[b.i]) && !d.a?.some(a => a.sp === 'equestrian' && here(a.p))) return;
  d.b = d.b?.filter(b => !BOOTHS[b.i]);
  for (const b of d.b ?? []) if (BARNS.has(b.i)) b.s = 'shed';
  d.a = d.a?.map(a => a.sp === 'equestrian' && here(a.p) ? { ...a, k: 'I', fr: undefined, sp: undefined } as AData : a);
}
