/** Roofs of houses that are neither a gable nor a hip: barn roofs with a break in each slope, gables whose tip is clipped by a small slope, and roofs with a single slope (lean-tos at the back, modern houses).
 *  tools/pa/photo_roofs.py finds them in the 2017 lidar. In BData.r.r the seventh number of a wing is then BARN, CLIPPED or ONE; the high side of a single slope is the one that v runs away from. */
import type { BData } from '../../world/types';
import type { Col, Geo, V3 } from '../../world/geo';
import { layer, PLAIN } from '../../world/spec';

export const BARN = 3, CLIPPED = 4, ONE = 5;
/** Where a barn roof breaks: how far out from the ridge, and how far down, as shares of the slope. Where the ends of a clipped gable start to lean in, as a share of its rise. */
export const BREAK = .62, DOWN = .3, CLIP = .55;
/** How high a wing's roof is over a place, from 0 at its eave to 1 at its ridge. u along the ridge from the middle, v across it. */
export function rise(r: number[], u: number, v: number): number {
  const [, , w, l, , , kind] = r, q = Math.abs(v) / (l / 2), t = Math.max(0, 1 - q);
  if (kind === 2) return 0; if (kind === 1) return Math.max(0, Math.min(t, (w / 2 - Math.abs(u)) / Math.min(l / 2, w / 2)));
  if (kind === BARN) return q < BREAK ? 1 - DOWN * q / BREAK : Math.max(0, (1 - DOWN) * (1 - q) / (1 - BREAK));
  if (kind === CLIPPED) return Math.max(0, Math.min(t, CLIP + (w / 2 - Math.abs(u)) / (l / 2)));
  if (kind === ONE) return Math.min(1, Math.max(0, .5 - v / l)); return t;
}
/** How much the roof drops for each metre outwards at the eave. e: the eave. */
export const pitch = (r: number[], e: number) => (r[5] - e) / (r[3] / 2) * (r[6] === BARN ? (1 - DOWN) / (1 - BREAK) : r[6] === ONE ? .5 : 1);

/** e: height of the eave above b.g. wall, roofed and board set the siding, the roofing and the paint of the trim. */
export function oddRoof(b: BData, r: number[], e: number, g: Geo, col: Col | null | undefined, near: boolean, wall: () => void, roofed: () => void, board: () => void) {
  const [cx, cz, w, l, a, rh, kind] = r, ux = Math.cos(a), uz = Math.sin(a), vx = -uz, vz = ux, top = b.g + e, h = rh - e, over = b.s === 'house' ? .45 : .22, end = over * .8, hw = w / 2, hl = l / 2, sl = pitch(r, e);
  const p = (s: number, t: number, y: number): V3 => [cx + ux * s + vx * t, top + y, cz + uz * s + vz * t], O = hw + end;
  /** The line of the roof from one side to the other, with its overhang. */
  const line: [number, number][] = kind === ONE ? [[-hl - over * .6, h + sl * over * .6], [hl + over, -sl * over]] : kind === BARN ? [[-hl - over, -sl * over], [-hl * BREAK, h * (1 - DOWN)], [0, h], [hl * BREAK, h * (1 - DOWN)], [hl + over, -sl * over]] : [[-hl - over, -sl * over], [0, h], [hl + over, -sl * over]];
  const cut = kind === CLIPPED ? hl * (1 - CLIP) : 0, c = cut + end;      // how far the ridge ends before the end wall, and before the end of the roof
  const strip = (s0: number, s1: number, [t0, y0]: [number, number], [t1, y1]: [number, number]) => {
    const L = Math.hypot(t1 - t0, y1 - y0), up = (t1 - t0) / L, out = -(y1 - y0) / L, n: V3 = [vx * out, up, vz * out], A = p(-s0, t0, y0), B = p(s0, t0, y0), C = p(s1, t1, y1), D = p(-s1, t1, y1);
    const flip = t0 < 0 ? [0, L] : [L, 0]; g.quad(A, B, C, D, n, [-s0, flip[0], s0, flip[0], s1, flip[1], -s1, flip[1]]); col?.quad(A, B, C, D);
  };
  roofed();
  if (cut) { // each slope is a rectangle below and narrows above, where the ends lean in
    const y = h * (1 - c / hl);
    for (const s of [-1, 1]) { const lo: [number, number] = [s * (hl + over), -sl * over], mid: [number, number] = [s * c, y], hi: [number, number] = [0, h]; if (s < 0) { strip(O, O, lo, mid); strip(O, O - c, mid, hi); } else { strip(O, O, mid, lo); strip(O - c, O, hi, mid); } }
    for (const s of [-1, 1]) { const run = Math.hypot(c, h - y), A = p(s * O, -c, y), B = p(s * O, c, y), C = p(s * (O - c), 0, h); g.tri(A, B, C, [ux * s * (h - y) / run, c / run, uz * s * (h - y) / run], [-c, 0, c, 0, 0, run]); col?.tri(A, B, C); }
  } else for (let i = 0; i + 1 < line.length; i++) strip(O, O, line[i], line[i + 1]);
  // the end walls up to the roof, and the wall under the high side of a single slope
  wall(); const at = (t: number) => { const v = h * rise(r, hw, t); return Math.max(0, v - .05); }, T = kind === ONE ? [-hl, hl] : kind === BARN ? [-hl, -hl * BREAK, 0, hl * BREAK, hl] : [-hl, -cut, cut, hl];
  for (const s of [-1, 1]) for (let i = 0; i + 1 < T.length; i++) { const t0 = T[i], t1 = T[i + 1], y0 = at(t0), y1 = at(t1); if (Math.max(y0, y1) < .01) continue; g.quad(p(s * hw, t0, -.05), p(s * hw, t1, -.05), p(s * hw, t1, y1), p(s * hw, t0, y0), [ux * s, 0, uz * s], [t0, 0, t1, 0, t1, y1, t0, y0]); }
  if (kind === ONE) { g.quad(p(-hw, -hl, -.05), p(hw, -hl, -.05), p(hw, -hl, h), p(-hw, -hl, h), [-vx, 0, -vz], [0, 0, w, 0, w, h, 0, h]); col?.quad(p(-hw, -hl, -.05), p(hw, -hl, -.05), p(hw, -hl, h), p(-hw, -hl, h)); }
  if (!near) return;
  // boards along the ends and the edges, and the underside of what reaches out
  board(); const tall = .2, flat = (A: V3, B: V3, n: V3) => { const L = Math.hypot(B[0] - A[0], B[2] - A[2]); g.quad([A[0], A[1] - .14, A[2]], [B[0], B[1] - .14, B[2]], [B[0], B[1] + tall - .14, B[2]], [A[0], A[1] + tall - .14, A[2]], n, [0, 0, L, 0, L, tall, 0, tall]); };
  const rim: [number, number][] = cut ? [line[0], [-c, h * (1 - c / hl)], [c, h * (1 - c / hl)], line[2]] : line;
  for (const s of [-1, 1]) for (let i = 0; i + 1 < rim.length; i++) flat(p(s * (O + .02), ...rim[i]), p(s * (O + .02), ...rim[i + 1]), [ux * s, 0, uz * s]);
  for (const [t, y] of [line[0], line[line.length - 1]]) { const s = Math.sign(t); flat(p(-O, t + s * .02, y), p(O, t + s * .02, y), [vx * s, 0, vz * s]); }
  g.set(PLAIN + layer('siding'), [214, 210, 200]); const under = (A: V3, B: V3, C: V3, D: V3) => { const v = (q: V3): V3 => [q[0], q[1] - .04, q[2]]; g.quad(v(A), v(B), v(C), v(D), [0, -1, 0], [0, 0, 1, 0, 1, 1, 0, 1]); };
  for (let i = 0; i + 1 < rim.length; i++) for (const s of [-1, 1]) under(p(s * hw, ...rim[i]), p(s * O, ...rim[i]), p(s * O, ...rim[i + 1]), p(s * hw, ...rim[i + 1]));
  for (const [t, y] of [line[0], line[line.length - 1]]) { const s = Math.sign(t), back = s * hl, yb = kind === ONE && s < 0 ? h : 0; under(p(-hw, t, y), p(hw, t, y), p(hw, back, yb), p(-hw, back, yb)); }
}
