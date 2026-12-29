/** Where the legs of a long bridge stand, as street photos show them, instead of one pair every 22 m from its end: round columns in pairs under a cap beam.
 *  The Eighth Street bridge over the Tumwater Truck Route: one pair just past the road on the creek's side, one up the other bank, 45 metres apart, and the rest at the same distance. Halfway between two pairs its sidewalks widen to a place to stand and look, and a high fence with a wavy top runs along both sides.
 *  The bridge that carries a street over US 101 has no legs: six dark beams reach from one bank to the other, onto a block of concrete in each, and a row of thin steel bars stands on its low walls. */
import type { V3 } from '../../world/geo';

const AT: [number, number][] = [[-1447.8, 82.9], [-1485.8, 59.6], [-1523.7, 36.3], [-1561.6, 13], [-1599.6, -10.3]];
/** How far the sidewalk of the bridge reaches out past its edge at a place: 1.6 m over 6 m of length, tapering off on both sides. */
const bay = (x: number, z: number) => AT.reduce((m, a, i) => i ? Math.max(m, Math.min(1, (8 - Math.hypot(x - (a[0] + AT[i - 1][0]) / 2, z - (a[1] + AT[i - 1][1]) / 2)) / 5)) : m, 0) * 1.6;
const OVER = [-1740.8, 1185.5];
/** A bridge of beams from bank to bank: its set of legs holds only this. */
export const BEAMS = -1;
/** Which points of a deck's line have legs, or undefined where the photos do not say. */
export function bents(q: V3[]): Set<number> | undefined {
  if (q.some(p => Math.hypot(p[0] - OVER[0], p[2] - OVER[1]) < 5)) return new Set([BEAMS]);
  const s = new Set<number>(); for (const [x, z] of AT) { let b = -1, d = 3.2; q.forEach((p, i) => { const e = Math.hypot(p[0] - x, p[2] - z); if (e < d) { d = e; b = i; } }); if (b > 0) s.add(b); } return s.size ? s : undefined;
}
type G = { box: (x: number, y: number, z: number, l: number, h: number, w: number, dx: number, dz: number) => void; quad: (a: V3, b: V3, c: V3, d: V3, n: V3, uv: [number, number, number, number, number, number, number, number]) => void; beam: (a: V3, b: V3, t: number) => void };
/** A round column with its middle at x, z between two heights. */
function column(g: G, x: number, z: number, y0: number, y1: number, r = .78, n = 14) {
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, P = (t: number, y: number): V3 => [x + Math.cos(t) * r, y, z + Math.sin(t) * r], m = (a + b) / 2, w = r * 6.283 / n; g.quad(P(b, y0), P(a, y0), P(a, y1), P(b, y1), [Math.cos(m), 0, Math.sin(m)], [w * (i + 1), y0, w * i, y0, w * i, y1, w * (i + 1), y1]); }
}
/** One piece of the bridge of beams, between its two ends in the banks; `th` is how thick its slab is. The bars on its walls run along all of it. */
function beams(g: G, q: V3[], i: number, ground: number, th: number, hw: number, e: (i: number, s: number, y?: number) => V3, paint: (c: V3) => void) {
  const [a, b] = [q[i], q[i + 1]], L = Math.hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L, y = Math.min(a[1], b[1]) - th, D = 1.15, open = a[1] - ground > 1.7;
  paint([198, 196, 176]); for (const s of [-1, 1]) { const A = e(i, s * (hw - .12)), B = e(i + 1, s * (hw - .12)), n = Math.max(1, Math.round(L / .32)); for (const h of [.93, 1.34]) g.beam([A[0], A[1] + h, A[2]], [B[0], B[1] + h, B[2]], .045); for (let k = 0; k < n; k++) { const t = k / n, x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t, v = A[1] + (B[1] - A[1]) * t; g.beam([x, v + .85, z], [x, v + 1.34, z], k % 6 ? .016 : .05); } }
  if (!open) return; for (let k = 0; k < 6; k++) { paint(k % 5 ? [74, 77, 78] : [108, 114, 116]); const s = (k / 2.5 - 1) * (hw - .55), P = (j: number, o: number, h: number) => e(j, s + o, h - th), uv: [number, number, number, number, number, number, number, number] = [0, 0, L, 0, L, D, 0, D]; for (const o of [-.21, .21]) { const m = P(i, o, 0), c = P(i, 0, 0), N: V3 = [(m[0] - c[0]) / .21, 0, (m[2] - c[2]) / .21]; g.quad(P(i, o, -D), P(i + 1, o, -D), P(i + 1, o, .02), P(i, o, .02), N, uv); g.quad(P(i + 1, o, -D), P(i, o, -D), P(i, o, .02), P(i + 1, o, .02), N, uv); } g.quad(P(i, -.21, -D), P(i + 1, -.21, -D), P(i + 1, .21, -D), P(i, .21, -D), [0, -1, 0], uv); g.quad(P(i + 1, -.21, -D), P(i, -.21, -D), P(i, .21, -D), P(i + 1, .21, -D), [0, -1, 0], uv); }
  if (a[1] - ground < 3.4) { paint([112, 114, 110]); g.box(a[0], ground - 1.5, a[2], .9, y - ground + 1.5, hw * 2 + .4, dx, dz); }
}
/** What carries one piece of such a deck: five dark beams between two of pale concrete, the places to look from with the high fence, and at a bent the cap beam on its two round columns. `e` gives a place on the deck by point and metres from the middle. */
export function underDeck(g: G, col: { box: (x: number, y: number, z: number, w: number, h: number, d: number) => void } | null, q: V3[], i: number, legs: Set<number>, ground: number, th: number, hw: number, e: (i: number, s: number, y?: number) => V3, paint: (c: V3) => void) {
  if (legs.has(BEAMS)) return beams(g, q, i, ground, th, hw, e, paint);
  const y = q[i][1] - th; if (y - ground < 2.5) return; const [a, b] = [q[i], q[i + 1]], L = Math.hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L;
  paint([52, 49, 46]); for (const s of [-.8, -.4, 0, .4, .8]) { const A = e(i, s * hw), B = e(i + 1, s * hw); g.box((A[0] + B[0]) / 2, Math.min(a[1], b[1]) - th - 1.5, (A[2] + B[2]) / 2, L + .05, 1.6, .5, dx, dz); }
  paint([176, 165, 152]); for (const s of [-1, 1]) { const A = e(i, s * (hw - .45)), B = e(i + 1, s * (hw - .45)); g.box((A[0] + B[0]) / 2, Math.min(a[1], b[1]) - th - 1.5, (A[2] + B[2]) / 2, L + .05, 1.62, .6, dx, dz); }
  for (const s of [-1, 1]) { // the bay, piece by piece, then the fence on the parapet or around the bay
    const N = Math.max(1, Math.round(L / 1.2)), P = (t: number, o: number, y: number): V3 => { const u = e(i, s * (hw + o)), v = e(i + 1, s * (hw + o)); return [u[0] + (v[0] - u[0]) * t, a[1] + (b[1] - a[1]) * t + y, u[2] + (v[2] - u[2]) * t]; }, out = (t: number) => { const m = P(t, -hw, 0); return bay(m[0], m[2]); };
    for (let k = 0; k < N; k++) {
      const t0 = k / N, t1 = (k + 1) / N, o0 = out(t0), o1 = out(t1); if (o0 + o1 > .02) { const [A, B, C, D] = [P(t0, 0, .16), P(t1, 0, .16), P(t1, o1, .16), P(t0, o0, .16)], dn = (v: V3, h: number): V3 => [v[0], v[1] - h, v[2]]; paint([180, 172, 160]);
        const up = (p: V3, q: V3, r: V3, w: V3, n: V3) => (s > 0 ? g.quad(p, q, r, w, n, [0, 0, 1, 0, 1, 1, 0, 1]) : g.quad(q, p, w, r, n, [0, 0, 1, 0, 1, 1, 0, 1])), side: V3 = [D[0] - A[0] + C[0] - B[0], 0, D[2] - A[2] + C[2] - B[2]], sl = Math.hypot(side[0], side[2]) || 1, n: V3 = [side[0] / sl, 0, side[2] / sl];
        up(B, A, D, C, [0, 1, 0]); up(dn(A, .5), dn(B, .5), dn(C, .5), dn(D, .5), [0, -1, 0]); const H = (v: V3, h: number): V3 => [v[0], v[1] + h, v[2]]; up(H(C, .75), H(D, .75), dn(D, .5), dn(C, .5), n); up(H(D, .75), H(C, .75), dn(C, .16), dn(D, .16), [-n[0], 0, -n[2]]); }
      const wave = (t: number) => { const m = P(t, 0, 0); return 2.75 + .4 * Math.sin((m[0] * .85 + m[2] * -.52) * .42); }, u = P(t0, o0 - .1, 0), v = P(t1, o1 - .1, 0), h0 = wave(t0), h1 = wave(t1); paint([150, 158, 162]);
      if (k % 2 === 0) g.beam([u[0], u[1] + .8, u[2]], [u[0], u[1] + h0, u[2]], .06); g.beam([u[0], u[1] + h0, u[2]], [v[0], v[1] + h1, v[2]], .06); for (const f of [.2, .4, .6, .8]) g.beam([u[0], u[1] + .84 + (h0 - .84) * f, u[2]], [v[0], v[1] + .84 + (h1 - .84) * f, v[2]], .014);
    }
  }
  if (!legs.has(i)) return; paint([172, 163, 152]); for (const s of [-.52, .52]) { const c = e(i, s * hw); column(g, c[0], c[2], ground - 2.5, y - 1.7); col?.box(c[0], ground - 2, c[2], 1.4, y - ground + 2, 1.4); }
  const A = e(i, -hw * .9), B = e(i, hw * .9), W = Math.hypot(B[0] - A[0], B[2] - A[2]); g.box((A[0] + B[0]) / 2, y - 2.1, (A[2] + B[2]) / 2, W, 2.1, 2, (B[0] - A[0]) / W, (B[2] - A[2]) / W);
}
