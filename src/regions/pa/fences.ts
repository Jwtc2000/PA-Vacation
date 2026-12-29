/** Fences round the back yards of Port Angeles (`w` entries of the chunks, placed by tools/pa/make_fences.py). One length of fence between two posts:
 *  tall cedar boards, chain link, low painted pickets, boards laid flat with gaps between them, posts with rails (and wire, when they are tall), lattice,
 *  boards with a strip of lattice on top, or corrugated metal, in a wooden frame where it has a colour. Far away only a plain panel is left of each, and nothing of bare chain link. */
import type { Geo, V3 } from '../../world/geo';
import { PLAIN, layer } from '../../world/spec';
import { hash } from '../../world/types';

const P = (l: Parameters<typeof layer>[0]) => PLAIN + layer(l);
/** Fresh cedar, stained brown, and the grey that boards weather to. */
const WOOD: V3[] = [[158, 122, 84], [122, 92, 66], [136, 130, 120], [120, 116, 108], [146, 132, 112]], PALE: V3[] = [[226, 224, 216], [214, 212, 204], [150, 138, 118]], WIRE: V3 = [122, 130, 136];

/** Colours read from photos (`t` in the chunk, TONES in tools/pa/read_fences.py): tarred, weathered, brown, white, new cedar, red stain, navy, pale
 *  blue-grey, black, beige, salmon, slate, pale green, sky blue, teal, dark green, honey-coloured new boards. On chain link it is the colour of the slats woven into it, and black means a black fence without slats. */
const TONES: V3[] = [[74, 64, 56], [136, 130, 120], [122, 92, 66], [206, 204, 196], [176, 138, 96], [158, 92, 58], [54, 62, 84], [150, 164, 176], [44, 46, 48], [184, 173, 155], [158, 106, 88], [90, 98, 100], [140, 174, 140], [130, 164, 196], [70, 120, 142], [44, 74, 60], [188, 124, 60]], BLACK = 8;
/** The seed of a fence whose colour is known. A made-up colour comes from a seed that is a place on the map, never this low. */
export const toned = (t: number) => -1e6 * (t + 1);
const tone = (seed: number) => seed <= -1e6 ? Math.round(seed / -1e6) - 1 : -1, wood = (seed: number, made: V3[], r: number) => tone(seed) >= 0 ? TONES[tone(seed)] ?? made[0] : made[(r * made.length) | 0];

/** x, z: the middle of the length. u: along it. s: how long. h: how high. y: the ground at its lower end. seed: the same for the whole fence.
 *  list: gets PANEL numbers for each length that can be hit: x, y, z, ux, uz, s, h, kind, seed, and its first index and how many in the mesh. */
/** How much of a topped fence is lattice. */
const TOP = .42;
export const KINDS = ['board', 'link', 'picket', 'slat', 'rail', 'lattice', 'metal', 'topped'] as const, PANEL = 11;
export const isYardFence = (k: string): k is typeof KINDS[number] => (KINDS as readonly string[]).includes(k);
export function yardFence(k: typeof KINDS[number], g: Geo, list: number[] | null, near: boolean, x: number, z: number, ux: number, uz: number, s: number, h: number, y: number, seed: number) {
  const from = g.idx.length, at = (t: number): [number, number] => [x + ux * t, z + uz * t], box = (t: number, lo: number, w: number, tall: number, d: number, o = 0) => { const [a, b] = at(t); g.box(a - uz * o, y + lo, b + ux * o, w, tall, d, ux, uz, true); };
  const r = hash(Math.round(seed * 7) | 0, 3);
  /** Two sets of slanting lines that make diamonds, this far apart and this thick. */
  const cross = (gap: number, thick: number, lo = 0) => {
    const n = Math.round(s / gap), m = Math.max(1, Math.round((h - lo) / gap)), a = (i: number, up: number): V3 => { const [p, q] = at((i / n - .5) * s); return [p, y + lo + .02 + up * (h - lo - .05), q]; };
    for (let i = -m; i < n; i++) for (const way of [0, 1]) { const from = Math.max(0, -i / m), to = Math.min(1, (n - i) / m); if (to <= from) continue; const e = (t: number) => way ? a(n - i - t * m, t) : a(i + t * m, t); g.beam(e(from), e(to), thick); }
  };
  if (k === 'board') {
    const c = wood(seed, WOOD, r), v = .94 + hash(Math.round(x * 5) | 0, Math.round(z * 5) | 0) * .12; g.set(P('planks'), [c[0] * v, c[1] * v, c[2] * v]); box(0, -.3, s, h + .26, .035);
    if (near) { g.set(P('planks'), [c[0] * .8, c[1] * .8, c[2] * .8]); box(-s / 2, -.3, .1, h + .4, .1); box(0, h - .05, s, .04, .13); for (const f of [.28, h - .4]) box(0, f, s, .09, .05, .035); }
  } else if (k === 'picket') {
    const c = wood(seed, PALE, r); g.set(P('plaster'), c); if (!near) { box(0, 0, s, h * .8, .03); } else { box(-s / 2, -.3, .09, h + .36, .09); for (const f of [.2, h - .3]) box(0, f, s, .07, .035, .03); const n = Math.round(s / .19); for (let i = 0; i < n; i++) box(((i + .5) / n - .5) * s, .06, .085, h - .06, .02); }
  } else if (k === 'slat') {
    const c = wood(seed, WOOD, r), n = Math.max(3, Math.round(h / .15)), v = (i: number) => .9 + hash(Math.round(x * 5) + i * 31 | 0, Math.round(z * 5) | 0) * .2; if (!near) { g.set(P('planks'), c); box(0, 0, s, h, .03); }
    else { for (let i = 0; i < n; i++) { g.set(P('plaster'), [c[0] * v(i), c[1] * v(i), c[2] * v(i)]); box(0, .05 + i * h / n, s, h / n - .02, .025); } g.set(P('planks'), [c[0] * .8, c[1] * .8, c[2] * .8]); box(-s / 2, -.3, .1, h + .36, .1); }
  } else if (k === 'rail') {
    const c = wood(seed, WOOD, r), wire = h > 1.25; g.set(P('plaster'), c); if (!near) box(0, h * .7, s, .12, .04); else {
      box(-s / 2, -.3, .11, h + .36, .11); for (const f of wire ? [.12, h - .1] : [h * .38, h - .14]) box(0, f, s, wire ? .09 : .13, .04, .02);
      if (wire) { g.set(P('plaster'), WIRE); const n = Math.round(s / .2), m = Math.round((h - .3) / .2); for (let i = 1; i < n; i++) box((i / n - .5) * s, .15, .008, h - .25, .008); for (let i = 1; i < m; i++) box(0, .15 + i * (h - .25) / m, s, .008, .008); }
    }
  } else if (k === 'lattice') {
    const c = wood(seed, PALE, r); g.set(P('plaster'), c); if (!near) box(0, 0, s, h, .02); else { box(-s / 2, -.3, .09, h + .36, .09); for (const f of [.02, h - .07]) box(0, f, s, .07, .05); cross(.17, .018); }
  } else if (k === 'topped') {
    const c = wood(seed, WOOD, r), v = .94 + hash(Math.round(x * 5) | 0, Math.round(z * 5) | 0) * .12, lo = h - TOP; g.set(P('planks'), [c[0] * v, c[1] * v, c[2] * v]); box(0, -.3, s, (near ? lo : h - .1) + .3, .035);
    if (near) { g.set(P('planks'), [c[0] * .8, c[1] * .8, c[2] * .8]); box(-s / 2, -.3, .1, h + .36, .1); for (const f of [lo, h - .05]) box(0, f, s, .06, .07); g.set(P('plaster'), [c[0] * .9, c[1] * .9, c[2] * .9]); cross(.13, .016, lo); }
  } else if (k === 'metal') {
    const post = tone(seed); g.set(P('metal'), [126, 135, 140]); box(0, -.2, s, h + .2, .03); if (near) { for (let i = 0, n = Math.round(s / .15); i < n; i++) box(((i + .5) / n - .5) * s, 0, .05, h - .04, .05); if (post >= 0) { g.set(P('planks'), TONES[post]); box(-s / 2, -.3, .13, h + .4, .13); for (const f of [.02, h - .06]) box(0, f, s, .11, .08); } else { box(-s / 2, -.3, .07, h + .3, .07); box(0, h - .04, s, .05, .06); } }
  } else {
    const t = tone(seed), dark = t === BLACK; if (t >= 0 && !dark) { g.set(P('planks'), TONES[t]); box(0, .03, s, h - .08, .012); }
    if (near) { g.set(P('plaster'), dark ? TONES[BLACK] : WIRE); box(-s / 2, -.3, .05, h + .33, .05); box(0, h - .03, s, .04, .04); cross(.24, .005); }
  }
  list?.push(x, y, z, ux, uz, s, h, KINDS.indexOf(k), seed, from, g.idx.length - from);
}
