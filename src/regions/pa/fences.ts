/** Fences round the back yards of Port Angeles (`w` entries of the chunks, placed by tools/pa/make_fences.py). One length of fence between two posts:
 *  tall cedar boards, chain link, or low painted pickets. Far away only the boards and pickets are drawn, as plain panels. */
import type { Geo, V3 } from '../../world/geo';
import { PLAIN, layer } from '../../world/spec';
import { hash } from '../../world/types';

const P = (l: Parameters<typeof layer>[0]) => PLAIN + layer(l);
/** Fresh cedar, stained brown, and the grey that boards weather to. */
const WOOD: V3[] = [[158, 122, 84], [122, 92, 66], [136, 130, 120], [120, 116, 108], [146, 132, 112]], PALE: V3[] = [[226, 224, 216], [214, 212, 204], [150, 138, 118]], WIRE: V3 = [122, 130, 136];

/** Colours read from photos (`t` in the chunk, TONES in tools/pa/read_fences.py): tarred, weathered, brown, white, new cedar, red stain. */
const TONES: V3[] = [[74, 64, 56], [136, 130, 120], [122, 92, 66], [206, 204, 196], [176, 138, 96], [158, 92, 58]];
/** The seed of a fence whose colour is known. A made-up colour comes from a seed that is a place on the map, never this low. */
export const toned = (t: number) => -1e6 * (t + 1);
const wood = (seed: number, made: V3[], r: number) => seed <= -1e6 ? TONES[Math.round(seed / -1e6) - 1] ?? made[0] : made[(r * made.length) | 0];

/** x, z: the middle of the length. u: along it. s: how long. h: how high. y: the ground at its lower end. seed: the same for the whole fence.
 *  list: gets PANEL numbers for each length that can be hit: x, y, z, ux, uz, s, h, kind, seed, and its first index and how many in the mesh. */
export const KINDS = ['board', 'link', 'picket'] as const, PANEL = 11;
export function yardFence(k: typeof KINDS[number], g: Geo, list: number[] | null, near: boolean, x: number, z: number, ux: number, uz: number, s: number, h: number, y: number, seed: number) {
  const from = g.idx.length, at = (t: number): [number, number] => [x + ux * t, z + uz * t], box = (t: number, lo: number, w: number, tall: number, d: number, o = 0) => { const [a, b] = at(t); g.box(a - uz * o, y + lo, b + ux * o, w, tall, d, ux, uz, true); };
  const r = hash(Math.round(seed * 7) | 0, 3);
  if (k === 'board') {
    const c = wood(seed, WOOD, r), v = .94 + hash(Math.round(x * 5) | 0, Math.round(z * 5) | 0) * .12; g.set(P('planks'), [c[0] * v, c[1] * v, c[2] * v]); box(0, -.3, s, h + .26, .035);
    if (near) { g.set(P('planks'), [c[0] * .8, c[1] * .8, c[2] * .8]); box(-s / 2, -.3, .1, h + .4, .1); box(0, h - .05, s, .04, .13); for (const f of [.28, h - .4]) box(0, f, s, .09, .05, .035); }
  } else if (k === 'picket') {
    const c = wood(seed, PALE, r); g.set(P('plaster'), c); if (!near) { box(0, 0, s, h * .8, .03); } else { box(-s / 2, -.3, .09, h + .36, .09); for (const f of [.2, h - .3]) box(0, f, s, .07, .035, .03); const n = Math.round(s / .19); for (let i = 0; i < n; i++) box(((i + .5) / n - .5) * s, .06, .085, h - .06, .02); }
  } else if (near) {
    g.set(P('plaster'), WIRE); box(-s / 2, -.3, .05, h + .33, .05); box(0, h - .03, s, .04, .04); const n = Math.round(s / .24), m = Math.round(h / .24), a = (i: number, up: number): V3 => { const [p, q] = at((i / n - .5) * s); return [p, y + .02 + up * (h - .05), q]; };
    for (let i = -m; i < n; i++) for (const way of [0, 1]) { const from = Math.max(0, -i / m), to = Math.min(1, (n - i) / m); if (to <= from) continue; const e = (t: number) => way ? a(n - i - t * m, t) : a(i + t * m, t); g.beam(e(from), e(to), .005); }
  }
  list?.push(x, y, z, ux, uz, s, h, KINDS.indexOf(k), seed, from, g.idx.length - from);
}
