/** Garden steps of Port Angeles: a few concrete steps up the bank between the sidewalk and a front yard, where street photos show them (tools/pa/make_garden_steps.py writes `gs`). */
import type { Col, Geo, V3 } from '../../world/geo';
import { PLAIN, layer } from '../../world/spec';

/** x and z of the foot, the way up as a unit vector, how far they run, how wide they are, concrete cheeks beside them (1), and a handrail: 0 none, 1 a pipe on the left, 2 on the right, 3 on both sides, 4 white boards on both sides, and the house whose front door they lead to (0: none). */
export type GardenSteps = [number, number, number, number, number, number, 0 | 1, 0 | 1 | 2 | 3 | 4, number];
const RISER = .17, LOW = .085, TREAD = .48, CHEEK = .16, RAIL = .88, P = (n: Parameters<typeof layer>[0]) => PLAIN + layer(n);
type Ground = (x: number, z: number) => number;

/** The height of each step, from the lowest up: they climb evenly, and the ground never comes through one. */
export function treads([x, z, ux, uz, run, w]: GardenSteps, ground: Ground): number[] {
  const y0 = ground(x, z), rise = ground(x + ux * run, z + uz * run) - y0, n = Math.max(2, Math.min(Math.round(run / .26), Math.max(Math.round(rise / RISER), Math.min(Math.round(run / TREAD), Math.floor(rise / LOW))))), out: number[] = []; let last = y0;
  for (let k = 0; k < n; k++) {
    let y = Math.max(last + .02, y0 + rise * (k + 1) / n + .015); for (const a of [0, .5, 1]) for (const s of [-.5, 0, .5]) { const u = run * (k + a) / n; y = Math.max(y, ground(x + ux * u - uz * s * w, z + uz * u + ux * s * w) + .02); }
    out.push(y); last = y;
  } return out;
}
export function gardenSteps(list: GardenSteps[], g: Geo, col: Col | null, ground: Ground) {
  for (const q of list) {
    const [x, z, ux, uz, run, w, cheek, rail] = q, T = treads(q, ground), n = T.length, t = run / n, at = (u: number, s: number, y: number): V3 => [x + ux * u - uz * s, y, z + uz * u + ux * s];
    const box = (u0: number, u1: number, s: number, wide: number, y: number, low: number) => { const [cx, , cz] = at((u0 + u1) / 2, s, 0); g.box(cx, low, cz, u1 - u0, y - low, wide, ux, uz); }, foot = ground(x, z), low = foot - .35;
    for (let k = 0; k < n; k++) { const v = 146 - (k * 7 + Math.abs(Math.round(x))) % 5 * 3; g.set(P('concrete'), [v, v - 3, v - 11]); box(k * t, (k + 1) * t + (k < n - 1 ? .02 : 0), 0, w, T[k], low + (T[k] - T[0]) * .7); }
    // the cheeks run up beside the steps, level at their foot
    if (cheek) { g.set(P('concrete'), [134, 131, 121]); for (const s of [-1, 1]) for (let k = 0; k < n; k++) box(k * t - (k ? 0 : .12), (k + 1) * t, s * (w + CHEEK) / 2, CHEEK, T[k] + .13, low + (T[k] - T[0]) * .7); }
    if (col) { // what feet find: a slope along the edges of the steps, closed at its sides
      const e = w / 2, edge: [number, number][] = [[-.12, foot - .02], ...T.map((y, k): [number, number] => [(k + 1) * t, y])];
      for (let k = 0; k + 1 < edge.length; k++) { const [a, ya] = edge[k], [b, yb] = edge[k + 1]; col.quad(at(a, -e, ya), at(a, e, ya), at(b, e, yb), at(b, -e, yb)); for (const s of [-e, e]) col.quad(at(a, s, ya - .4), at(b, s, yb - .4), at(b, s, yb), at(a, s, ya)); }
    }
    if (!rail) continue;
    const wood = rail === 4, sides = rail === 1 ? [-1] : rail === 2 ? [1] : [-1, 1], r = wood ? .09 : .045, y0 = T[0], y1 = T[n - 1], up = (u: number) => y0 + (y1 - y0) * Math.min(1, Math.max(0, (u - t / 2) / Math.max(.1, run - t)));
    g.set(P(wood ? 'plaster' : 'metal'), wood ? [228, 226, 218] : [44, 46, 48]);
    for (const s of sides) {
      const o = s * (w / 2 - (cheek ? -CHEEK / 2 : .06)), posts = Math.max(2, Math.round(run / (wood ? 1.1 : 1.6)) + 1);
      for (let i = 0; i < posts; i++) { const u = t / 2 + (run - t) * i / (posts - 1), [px, , pz] = at(u, o, 0); g.box(px, up(u) - .1, pz, r, RAIL + .1, r, ux, uz); }
      const bar = (h: number, d: number, k: number) => { const a = t / 2 - .1, b = run - t / 2 + .1, ya = up(t / 2) + h, yb = up(run - t / 2) + h, L = Math.hypot(b - a, yb - ya); for (const [p, N] of [[-k / 2, [uz, 0, -ux]], [k / 2, [-uz, 0, ux]]] as [number, V3][]) g.quad(at(a, o + p, ya - d), at(b, o + p, yb - d), at(b, o + p, yb), at(a, o + p, ya), N, [0, 0, L, 0, L, d, 0, d]);
        const l = Math.hypot(b - a, yb - ya), N: V3 = [-ux * (yb - ya) / l, (b - a) / l, -uz * (yb - ya) / l]; g.quad(at(a, o - k / 2, ya), at(b, o - k / 2, yb), at(b, o + k / 2, yb), at(a, o + k / 2, ya), N, [0, 0, L, 0, L, k, 0, k]); };
      bar(RAIL, r, wood ? .1 : r); if (wood) bar(RAIL * .5, .09, .04);
    }
  }
}
