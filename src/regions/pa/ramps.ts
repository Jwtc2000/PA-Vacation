/** Curb ramps with their yellow bumpy pads, and the raised islands in the middle of Lauridsen Boulevard, both from the city's own lines (tools/pa/make_ramps.py). */
import type { Geo } from '../../world/geo';
import { PLAIN, layer } from '../../world/spec';
import type { ChunkData } from '../../world/types';

type V3 = [number, number, number]; const P = (n: Parameters<typeof layer>[0]) => PLAIN + layer(n), UP: V3 = [0, 1, 0];
export const PAD: V3 = [222, 170, 34], TALL = .16;
/** Ears of an outline that has no holes. */
export function ears(q: number[][]): number[][] {
  const area = q.reduce((s, p, i) => { const o = q[(i + 1) % q.length]; return s + p[0] * o[1] - o[0] * p[1]; }, 0), ix = q.map((_, i) => i), out: number[][] = []; if (area < 0) ix.reverse();
  const x = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = 0; ix.length > 2 && guard < 500; guard++) for (let i = 0; i < ix.length; i++) {
    const a = ix[(i + ix.length - 1) % ix.length], b = ix[i], c = ix[(i + 1) % ix.length]; if (x(q[a], q[b], q[c]) <= 0 && guard < 400) continue;
    if (guard < 400 && ix.some(k => k !== a && k !== b && k !== c && x(q[a], q[b], q[k]) >= 0 && x(q[b], q[c], q[k]) >= 0 && x(q[c], q[a], q[k]) >= 0)) continue; out.push([a, b, c]); ix.splice(i, 1); break;
  } return out;
}
export function ramps(d: ChunkData, g: Geo, at: (x: number, z: number) => number) {
  for (const [x, z, r, pad] of d.cr ?? []) {
    const fx = Math.sin(r), fz = Math.cos(r), p = (a: number, o: number, h: number): V3 => { const X = x + fz * a + fx * o, Z = z - fx * a + fz * o; return [X, at(X, Z) + h, Z]; };
    const flat = (a: number, b: number, o: number, O: number, h: number) => g.quad(p(a, o, h), p(b, o, h), p(b, O, h), p(a, O, h), UP, [0, 0, b - a, 0, b - a, O - o, 0, O - o]);
    g.set(P('concrete'), [178, 176, 169]); flat(-1.15, 1.15, -1.5, .1, .022);
    if (pad) { g.set(P('plaster'), PAD); flat(-.62, .62, -.72, -.08, .034); g.set(P('plaster'), [196, 145, 20]); for (let i = 0; i < 7; i++) flat(-.58, .58, -.68 + i * .087, -.645 + i * .087, .04); }       // rows of bumps
  }
  for (const o of d.ti ?? []) {
    const q: number[][] = []; for (let i = 0; i < o.length; i += 2) q.push([o[i], o[i + 1]]); const area = q.reduce((s, p, i) => { const n = q[(i + 1) % q.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0); if (area > 0) q.reverse();
    const c = [0, 1].map(k => q.reduce((s, p) => s + p[k], 0) / q.length), y = (p: number[]) => at(p[0], p[1]) + TALL, V = (p: number[], h = 0): V3 => [p[0], y(p) + h, p[1]]; let run = 0;
    q.forEach((a, i) => {
      const b = q[(i + 1) % q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n: V3 = [(a[1] - b[1]) / L, 0, (b[0] - a[0]) / L], out = n[0] * ((a[0] + b[0]) / 2 - c[0]) + n[2] * ((a[1] + b[1]) / 2 - c[1]) < 0 ? -1 : 1; n[0] *= out; n[2] *= out;
      const lo = V(a, -TALL - .1), lp = V(b, -TALL - .1), f: [V3, V3] = out > 0 ? [lo, lp] : [lp, lo], t: [V3, V3] = out > 0 ? [V(b), V(a)] : [V(a), V(b)]; g.set(P('plaster'), PAD); g.quad(f[0], f[1], t[0], t[1], n, [run, 0, run + L, 0, run + L, TALL, run, TALL]);
      const I = (p: number[]) => { const D = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return [p[0] - n[0] * .16 + (c[0] - p[0]) / D * .02, p[1] - n[2] * .16 + (c[1] - p[1]) / D * .02]; }, ia = I(a), ib = I(b), e: V3[] = [V(a, .006), V(b, .006), V(ib, .006), V(ia, .006)]; if (out < 0) e.reverse(); g.quad(e[0], e[1], e[2], e[3], UP, [0, 0, L, 0, L, .16, 0, .16]); run += L;
    });
    g.set(P('concrete'), [170, 168, 161]); for (const [i, j, k] of ears(q)) { const a = V(q[i]), b = V(q[j]), e = V(q[k]); g.quad(a, e, b, b, UP, [a[0], a[2], e[0], e[2], b[0], b[2], b[0], b[2]]); }
  }
}
