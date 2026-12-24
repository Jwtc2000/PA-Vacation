/** Dormers: the small windowed gables and lean-tos that stand on a sloping roof, and low gables over a porch or an entry. Where they are and how big comes from the 2017 lidar
 *  (tools/pa/read_dormers.py, make_dormers.py). */
import type { BData } from '../../world/types';
import type { Col, Geo, V3 } from '../../world/geo';
import { GLASS, layer, PLAIN } from '../../world/spec';
import { eaveOf } from './wings';

const PLASTER = PLAIN + layer('plaster'), TRIM: V3 = [232, 229, 220];
/** One dormer: which wing of BData.r.r, which side of its ridge, how far along, how wide, how far from the ridge its front stands, 0 gable or 1 lean-to, how steep, and its highest point above b.g at the front. */
export type Dormer = [number, 1 | -1, number, number, number, 0 | 1, number, number];

/** wall and shingle: set the house's own siding and roofing. near: with its window and trim. */
export function dormers(b: BData, i: number, g: Geo, col: Col | null | undefined, near: boolean, wall: () => void, shingle: () => void) {
  if (b.r.t !== 'g') return;
  for (const [wing, s, u, w, d, lean, k, h] of b.dm ?? []) {
    if (wing !== i) continue;
    const [cx, cz, , l, a, rh] = b.r.r[i], ux = Math.cos(a), uz = Math.sin(a), nx = -uz * s, nz = ux * s, sl = (rh - eaveOf(b, b.r.r[i])) / (l / 2), roof = (t: number) => b.g + rh - sl * t;
    const p = (o: number, t: number, y: number): V3 => [cx + ux * (u + o) + nx * t, y, cz + uz * (u + o) + nz * t], top = b.g + h, run = lean ? Math.max(0, Math.min(k, sl - .15, (rh - h) / d)) : k;
    const back = (y: number, at = d) => Math.max(0, lean ? (roof(0) - y - at * run) / (sl - run) : (roof(0) - y) / sl), H = w / 2, eave = lean ? top : top - H * run, over = .24, len = Math.hypot(1, run), foot = roof(d) - .06;
    wall(); g.quad(p(-H, d, foot), p(H, d, foot), p(H, d, eave), p(-H, d, eave), [nx, 0, nz], [0, 0, w, 0, w, eave - foot, 0, eave - foot]); if (!lean) g.tri(p(-H, d, eave), p(H, d, eave), p(0, d, top), [nx, 0, nz], [0, 0, w, 0, H, top - eave]);
    for (const e of [-1, 1]) g.tri(p(e * H, d, foot), p(e * H, d, eave), p(e * H, back(eave), eave + (lean ? (d - back(eave)) * run : 0)), [ux * e, 0, uz * e], [0, 0, 0, eave - foot, d, eave - foot]);
    col?.quad(p(-H, d, foot), p(H, d, foot), p(H, d, eave), p(-H, d, eave)); shingle();
    const E = H + (lean ? .15 : over), f = d + over, low = lean ? top - over * run : top - E * run;
    if (lean) { const t = back(top), y = top + (d - t) * run, A = p(-E, f, low), B = p(E, f, low), C = p(E, t, y), D = p(-E, t, y); g.quad(A, B, C, D, [nx * run / len, 1 / len, nz * run / len], [0, 0, E * 2, 0, E * 2, (f - t) * len, 0, (f - t) * len]); col?.quad(A, B, C, D); }
    else for (const e of [-1, 1]) { const A = p(e * E, f, low), B = p(0, f, top), C = p(0, back(top), top), D = p(e * E, Math.min(f, back(low)), low), n: V3 = [ux * e * run / len, 1 / len, uz * e * run / len]; g.quad(A, B, C, D, n, [f, 0, f, E * len, back(top), E * len, back(low), 0]); col?.quad(A, B, C, D); }
    if (!near) continue;
    g.set(PLASTER, TRIM); const lid = (A: V3, B: V3) => g.quad(A, B, [B[0], B[1] - .16, B[2]], [A[0], A[1] - .16, A[2]], [nx, 0, nz], [0, 0, E, 0, E, .16, 0, .16]), under = (A: V3, B: V3, C: V3, D: V3) => { const v = (q: V3): V3 => [q[0], q[1] - .05, q[2]]; g.quad(v(A), v(B), v(C), v(D), [0, -1, 0], [0, 0, E, 0, E, 1, 0, 1]); };
    if (lean) { lid(p(-E, f, low), p(E, f, low)); under(p(-E, f, low), p(E, f, low), p(E, d, top), p(-E, d, top)); } else for (const e of [-1, 1]) { lid(p(e * E, f, low), p(0, f, top)); under(p(e * E, f, low), p(0, f, top), p(0, d, top), p(e * E, d, low)); }
    // windows: one, or a row in a wide lean-to; a low gable over a porch has none
    const sill = foot + .3, tall = Math.min(1.25, (lean ? eave - .22 : Math.min(top - .35 - .55 * run, eave + .25)) - sill); if (tall < .5 || (!lean && d > .45 * l && top - foot < 2.1)) continue;
    const n = Math.max(1, Math.min(5, Math.round((w - .6) / 1.9))), W = Math.min(1.25, (w - .5) / n - .25); if (W < .45) continue;
    for (let q = 0; q < n; q++) { const o = ((q + .5) / n - .5) * (w - .5), M = p(o, d, sill), L = p(o - W / 2, d + .05, sill), R = p(o + W / 2, d + .05, sill); g.set(PLASTER, TRIM); g.box(M[0], sill - .1, M[2], W + .2, tall + .2, .08, ux, uz, true); g.set(GLASS, [54, 60, 64], W, tall, 1.7); g.wall(L[0], L[2], R[0], R[2], sill, sill + tall, nx, nz, sill); g.set(PLASTER, TRIM); g.box(M[0], sill + tall / 2 - .025, M[2], W, .05, .13, ux, uz, true); }
  }
}
