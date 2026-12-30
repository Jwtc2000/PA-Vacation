/** The way out at the back of the lost corner building at Front and Laurel (stores/plans.ts, `corner`): a covered corner with two green posts, and a concrete ramp between green board rails down to the small parking lot behind it,
 *  as street views of 2015 and 2018 show it. Numbers are metres from the building's corner at Front Street: U along Front Street, V toward the water. Built in the chunk worker. */
import type { Col, Geo, V3 } from '../../world/geo';
import { PLAIN, layer } from '../../world/spec';

type Ground = (x: number, z: number) => number;
/** Where the ramp starts and ends, how wide it is, how high the beam over the way in is. */
export const RAMP = { v0: 33.2, v1: 37.4, w: 1.5, beam: 2.55, post: .11 };
const P = (n: Parameters<typeof layer>[0]) => PLAIN + layer(n), at = (u: number, v: number, y: number): V3 => [-127.4 + u * .8497 + v * .5273, y, -182.1 + u * .5273 - v * .8497];

export function backRamp(g: Geo, col: Col | null, floor: number, ground: Ground) {
  const { v0, v1, w, beam, post } = RAMP, foot = at(w / 2, v1, 0), low = ground(foot[0], foot[2]) + .015, Y = (v: number) => floor + (low - floor) * Math.max(0, Math.min(1, (v - v0 - .1) / (v1 - v0 - .1)));
  const both = (a: V3, b: V3, c: V3, d: V3, n: V3) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), uv: [number, number, number, number, number, number, number, number] = [0, 0, l, 0, l, h, 0, h]; g.quad(a, b, c, d, n, uv); g.quad(b, a, d, c, n, uv); };
  /** A beam from one end to the other: d thick, h high, its foot at the heights given. */
  const plank = (u0: number, a: number, y0: number, u1: number, b: number, y1: number, d: number, h: number) => {
    const L = Math.hypot(u1 - u0, b - a), nu = -(b - a) / L * d / 2, nv = (u1 - u0) / L * d / 2, q = (e: number, s: number, t: number): V3 => at((e ? u1 : u0) + nu * s, (e ? b : a) + nv * s, (e ? y1 : y0) + h * t), o0 = at(0, 0, 0), o1 = at(nu, nv, 0), k = d / 2, n: V3 = [(o1[0] - o0[0]) / k, 0, (o1[2] - o0[2]) / k];
    both(q(0, 1, 0), q(1, 1, 0), q(1, 1, 1), q(0, 1, 1), n); both(q(0, -1, 0), q(1, -1, 0), q(1, -1, 1), q(0, -1, 1), [-n[0], 0, -n[2]]); both(q(0, -1, 1), q(1, -1, 1), q(1, 1, 1), q(0, 1, 1), [0, 1, 0]); both(q(0, -1, 0), q(1, -1, 0), q(1, 1, 0), q(0, 1, 0), [0, -1, 0]);
  }, pole = (u: number, v: number, y0: number, y1: number, t = post) => { const c = at(u, v, 0); g.box(c[0], y0, c[2], t, y1 - y0, t, .8497, .5273); };
  // the slab: level across the threshold, then down to the asphalt
  g.set(P('concrete'), [142, 139, 130]); const cut = [v0 - .16, v0 + .1, (v0 + v1) / 2, v1];
  for (let i = 0; i + 1 < cut.length; i++) { const [a, b] = [cut[i], cut[i + 1]], A = Y(a) + .004, B = Y(b) + .004; both(at(0, a, A), at(w, a, A), at(w, b, B), at(0, b, B), [0, 1, 0]); for (const u of [0, w]) both(at(u, a, low - .5), at(u, b, low - .5), at(u, b, B), at(u, a, A), u ? [.8497, 0, .5273] : [-.8497, 0, -.5273]); if (col) { col.quad(at(0, a, A), at(w, a, A), at(w, b, B), at(0, b, B)); for (const u of [0, w]) col.quad(at(u, a, low - .5), at(u, b, low - .5), at(u, b, B), at(u, a, A)); } }
  // its rails: three boards on posts, on both sides; on the street side they run on across the covered corner
  g.set(P('plaster'), [54, 100, 92]); const s0 = .05, s1 = w - .05, p0 = v0 - .1, pw = 32.1;
  for (const [u, a] of [[s0, p0], [s1, v0 + .12]] as const) { const n = [a, (a + v1) / 2, v1 - .08]; n.forEach((v, i) => { if (u === s0 && !i) return; pole(u, v, Y(v) - .1, Y(v) + 1.02); }); for (const h of [.2, .52, .84]) plank(u + (u === s0 ? -.05 : .05), a, Y(a) + h, u + (u === s0 ? -.05 : .05), v1, Y(v1) + h, .04, .15); if (col) { const A = at(u, a, 0), B = at(u, v1, 0); col.quad([A[0], Y(a), A[2]], [B[0], Y(v1), B[2]], [B[0], Y(v1) + 1, B[2]], [A[0], Y(a) + 1, A[2]]); } }
  for (const v of [p0, pw]) pole(s0 + .02, v, floor - .1, floor + beam, .14); for (const h of [.2, .52, .84]) plank(s0 - .05, pw, floor + h, s0 - .05, p0, floor + h, .04, .15); if (col) { const A = at(s0, pw - .1, 0), B = at(s0, p0 + .1, 0); col.wall(A[0], A[2], B[0], B[2], floor, floor + 1); }
  // one more box of newspapers beside the two the town has on this corner
  { const u = 1.02; const p = at(u, -.42, 0), y = ground(p[0], p[2]); g.set(P('plaster'), [58, 58, 56]); for (const s of [-.16, .16]) { const q = at(u + s, -.42, 0); g.box(q[0], y, q[2], .04, .42, .3, .8497, .5273); } g.set(P('plaster'), [150, 52, 40]); g.box(p[0], y + .4, p[2], .46, .66, .4, .8497, .5273, true); const f = at(u, -.63, 0); g.set(P('plaster'), [222, 218, 205]); g.box(f[0], y + .66, f[2], .36, .3, .02, .8497, .5273, true); g.set(P('plaster'), [70, 70, 70]); const t = at(u, -.645, 0); for (const h of [.72, .78, .88]) g.box(t[0], y + h, t[2], .28, h > .8 ? .05 : .02, .01, .8497, .5273); col?.box(p[0], y, p[2], .46, 1.06, .4, .8497, .5273); }
  plank(s0 - .03, 31.85, floor + beam, s0 - .03, 33.45, floor + beam, .12, .2); plank(-.05, v0 + .06, floor + beam, w + .05, v0 + .06, floor + beam, .12, .2);
}
