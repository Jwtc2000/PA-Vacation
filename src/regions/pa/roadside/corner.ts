/** What stands where West 15th Street and Lauridsen Boulevard meet US 101, modelled from street photos: a small sun deck with stairs before a teal house, steps through a low garden wall, a dish on a mast, a black mailbox on a fence,
 *  a flat porch roof on white posts and a pair of yellow guards on the stays of a power pole. Metres, base at 0, front toward +z. */
import type { Kit } from '../../../world/kit';
import { hash } from '../../../world/types';
import { pole } from '../fleet/hull';
import { faced, type P6 } from './east101';
import type { Piece } from './plan';
import { rig } from './runs';
import type { Model } from './things';

const WOOD = { c: '#5d4738', g: .96 }, BOARD = { c: '#80604a', g: .96 }, BLACK = { c: '#1b1d1f', g: .55 }, WHITE = { c: '#d3d3cd', g: .75 }, STEEL = { c: '#8d9394', m: .4, g: .5 }, dim = (c: string, f: number) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('');
export const MASONRY: Record<'stacked' | 'longbrick', (k: Kit, q: Piece) => void> = {
  /** A low garden wall of concrete blocks with rough faces, laid without mortar, dark with age. h: how high. */
  stacked: (k, q) => {
    const A = rig(k, q), h = q.r.h ?? .65, c = q.r.c ?? '#4b4a44', n = Math.max(2, Math.round(h / .19)), t = h / n, m = Math.max(1, Math.round(q.l / .4)); A.along(.2, h + .35, 0, h / 2 - .2, { c: dim(c, .5), g: 1 }, .02);
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const f = hash(Math.round(q.a[0] * 9 + q.a[2] * 5) + i, j + 3); k.box(.26 + .03 * f, t - .018, q.l / m - .014, { p: A.at((i + (j % 2 ? 1 : .5)) / m, .012 * f, t * (j + .5)), r: [0, A.yaw, 0], c: dim(c, .8 + .45 * f), g: 1 }); }
    A.along(.3, .07, 0, h + .02, { c: dim(c, 1.12), g: 1 }, .01);
  },
  /** A garden wall of long thin bricks with raked joints, streaked by rain, moss along its top. h: how high. */
  longbrick: (k, q) => {
    const A = rig(k, q), h = q.r.h ?? 2, c = q.r.c ?? '#8d5a48', n = Math.max(3, Math.round(h / .048)), t = h / n; A.along(.24, h + .4, 0, h / 2 - .22, { c: dim(c, .66), g: 1 }, .02);
    const v: number[][] = [[], [], [], []], X = Math.cos(A.yaw), Z = -Math.sin(A.yaw); // only the two faces of a brick can be seen
    for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const f = hash(Math.round(q.a[0] * 9 + q.a[2] * 5) + i * 3, j + 3), e = (j % 3) / 12, u0 = (i ? i / 4 + e : 0) + .004 / q.l, u1 = (i < 3 ? (i + 1) / 4 + e : 1) - .004 / q.l, y0 = t * j + .004, y1 = t * (j + 1) - .004, w = .135 + .006 * f; for (const d of [-1, 1]) { const V = (u: number, y: number): P6 => [...A.at(u, w * d, y), -X * d, 0, -Z * d], a = V(u0, y0), b = V(u1, y0), c = V(u1, y1), g = V(u0, y1); v[j > n - 4 ? 0 : 1 + Math.min(2, f * 3 | 0)].push(...(d < 0 ? [a, c, b, a, g, c] : [a, b, c, a, c, g]).flat()); } }
    v.forEach((p, i) => p.length && faced(k, p, dim(c, [.8, .92, .99, 1.06][i])));
    A.along(.3, .05, 0, h + .02, { c: '#5d5a38', g: 1 }, .01);
    if (h > 1.5 && hash(Math.round(q.a[0] * 3), Math.round(q.a[2] * 3)) < .4) k.cyl(.07, .07, .3, { p: A.at(.5, 0, .3), r: [Math.PI / 2, 0, A.yaw], c: '#2a2624', g: 1 }, 10);
  },
};
export const CORNER: Record<string, Model> = {
  /** A deck against a house: boards before its foot, a railing with balusters at the front and at the right end, stairs down at the left end. n: length, depth, height of the floor. */
  sundeck: { make: (k, [l = 6.4, d = 1.45, h = .8]) => {
    k.box(l, .1, d, { p: [0, h - .05, 0], ...WOOD }); for (let i = 0, n = Math.round(l / .15); i < n; i++) k.box(l / n - .008, h - .1, .025, { p: [-l / 2 + (i + .5) * l / n, (h - .1) / 2, d / 2 - .02 * (i % 2)], c: i % 3 ? '#80604a' : '#74563f', g: .97 }); k.box(.03, h - .1, d, { p: [l / 2, (h - .1) / 2, 0], ...BOARD });
    for (const x of [-l / 2 + .05, -l / 6, l / 6, l / 2 - .05]) k.box(.09, 1, .09, { p: [x, h + .5, d / 2 - .05], ...WOOD }); k.box(l, .05, .13, { p: [0, h + 1, d / 2 - .05], ...WOOD }); k.box(l, .06, .04, { p: [0, h + .12, d / 2 - .05], ...WOOD }); for (let x = -l / 2 + .15; x < l / 2; x += .15) k.box(.035, .85, .035, { p: [x, h + .55, d / 2 - .05], ...WOOD });
    k.box(.13, .05, d, { p: [l / 2 - .05, h + 1, 0], ...WOOD }); for (let z = -d / 2 + .12; z < d / 2; z += .15) k.box(.035, .85, .035, { p: [l / 2 - .05, h + .55, z], ...WOOD });
    const n = Math.max(2, Math.round(h / .19)); for (let i = 1; i < n; i++) k.box(.3, .05, d * .8, { p: [-l / 2 - i * .28 + .13, h - i * h / n, 0], ...WOOD }); for (const z of [d * .4, -d * .4]) { pole(k, [-l / 2, h - .1, z], [-l / 2 - n * .28, 0, z], .05, WOOD, 4); } pole(k, [-l / 2 + .05, h + 1, d * .42], [-l / 2 - n * .28, .95, d * .42], .035, WOOD, 4); k.box(.08, 1, .08, { p: [-l / 2 - n * .28, .48, d * .42], ...WOOD });
    for (let i = 1; i < n; i++) k.box(.03, .85, .03, { p: [-l / 2 - i * .28, h - i * h / n + .5, d * .42], ...WOOD });
  }, solid: ([l = 6.4, d = 1.45, h = .8]) => [[0, h / 2, 0, l / 2, h / 2, d / 2], [0, h + .5, d / 2 - .05, l / 2, .5, .07]] },
  /** Dark steps up through a low wall, with a wooden rail on the left. n: width, height, run. */
  wallsteps: { make: (k, [w = 1.3, h = .65, r = 1]) => { for (let i = 0; i < 4; i++) k.box(w, h * (i + 1) / 4 + .2, r / 4 + .02, { p: [0, h * (i + 1) / 8 - .1, r / 2 - (i + .5) * r / 4], c: i % 2 ? '#56544c' : '#4c4a43', g: .97 }); for (const [z, y] of [[r / 2, 0], [-r / 2, h]]) k.box(.09, .95, .09, { p: [w / 2 + .06, y + .45, z], ...WOOD }); for (const y of [.9, .45]) pole(k, [w / 2 + .06, y, r / 2], [w / 2 + .06, y + h, -r / 2], .035, WOOD, 4); } },
  /** A loose evergreen shrub as tall as a tree that nobody clips: leaves in clumps round many stems, with gaps between them. n: half its width, its height, half its depth, how full it is (1 as it is), 1 for one too thick to look through. The colour is its lightest leaves'. */
  loose: { far: true, make: (k, [w = 1.5, h = 4, d = 0, F = 1, core = 0], t) => {
    const D = d || w, c = t.c ?? '#4d5232', s = (t.x * 13 + t.z * 7) | 0, f = (i: number, j: number) => hash(s + i * 5, j), G = [c, dim(c, .72), dim(c, .5), dim(c, 1.15)], v: number[][] = G.map(() => []), stem = { c: '#3b3229', g: 1 };
    for (let i = 0, N = Math.round(9 + 7 * w * D * F); i < N; i++) { // clumps, the lower ones hang near the ground
      const a = i * 2.4 + f(i, 1), y = (i + .5) / N, q = Math.sqrt(f(i, 2)) * (.45 + .55 * Math.sin(Math.PI * Math.min(1, .28 + y * .78))), R = Math.min(w * .55, .34 + .24 * f(i, 3) + .035 * h), x = Math.cos(a) * q * (w - R * .6), z = Math.sin(a) * q * Math.max(.05, D - R * .6), Y = Math.max(R * .8, h * (.1 + .9 * y) - R * .9); if (core) k.sph(R * .6, { p: [x, Y, z], s: [1, 1.1, 1], c: dim(c, .42), g: 1 }, 6); if (i % 2) pole(k, [x * .25, 0, z * .25], [x * .85, Y, z * .85], .028, stem, 4);
      for (let j = 0, M = Math.round(64 * F * (core ? .6 : 1) * (R / .5) ** 2); j < M; j++) { const u = f(i * 71 + j, 5) * 6.283, b = Math.acos(1 - 2 * f(i * 71 + j, 6)), r = R * (.55 + .5 * f(i * 71 + j, 7)), n: [number, number, number] = [Math.sin(b) * Math.cos(u), Math.cos(b), Math.sin(b) * Math.sin(u)], P = [x + n[0] * r, Math.max(.06, Y + n[1] * r * 1.15), z + n[2] * r], T = f(i * 71 + j, 8) * 6.283, S = (core ? 1.5 : 1) * Math.min(1, .35 + h * .16) * (.045 + .035 *  f(i * 71 + j, 9)), e = [Math.cos(T) * S, .35 * S, Math.sin(T) * S], g = [-Math.sin(T) * S * .55, -.5 * S, Math.cos(T) * S * .55], m = Math.hypot(n[0], n[1] + .6, n[2]) || 1, V = (p: number, o: number): P6 => [P[0] + e[0] * p + g[0] * o, P[1] + e[1] * p + g[1] * o, P[2] + e[2] * p + g[2] * o, n[0] / m, (n[1] + .6) / m, n[2] / m], W = v[(n[1] < -.2 ? 2 : j % 4)]; const A = V(1.6, 0), B = V(-1, 1.2), C = V(-1, -1.2); W.push(...A, ...B, ...C, ...A, ...C, ...B); }
    } v.forEach((q, i) => faced(k, q, G[i]));
  }, solid: ([w = 1.5, h = 4, d = 0]) => [[0, h * .4, 0, w * .6, h * .4, (d || w) * .6]] },
  /** A television dish on a short mast. n: how high the middle of the dish is. */
  dishmast: { make: (k, [h = 3]) => { k.cyl(.025, .025, h, { p: [0, h / 2, 0], ...STEEL }, 8); k.sph(.3, { p: [0, h, .06], s: [1, 1, .22], c: '#73777a', g: .7 }); pole(k, [0, h - .24, .1], [0, h - .05, .48], .012, STEEL, 5); k.box(.07, .06, .09, { p: [0, h - .04, .5], ...STEEL }); } },
  /** A black mailbox with a red flag, screwed to a fence. n: how high it hangs. */
  fencebox: { make: (k, [y = 1.1]) => { k.rbox(.2, .22, .46, .05, { p: [0, y, .18], ...BLACK }); k.box(.012, .05, .2, { p: [.106, y + .05, .2], c: '#b3261f', g: .6 }); } },
  /** A flat porch roof with a pale edge on white posts at its outer corner and halfway along both free sides. n: width, depth, height of its underside. */
  flatporch: { make: (k, [w = 6, d = 6, h = 2.45]) => { k.box(w + .5, .07, d + .5, { p: [.2, h + .19, .2], c: '#7f8280', g: .9 }); k.box(w + .5, .17, .05, { p: [.2, h + .1, d / 2 + .45], ...WHITE }); k.box(.05, .17, d + .5, { p: [w / 2 + .45, h + .1, .2], ...WHITE }); k.box(w, .02, d, { p: [0, h, 0], c: '#a5a59d', g: .9 }); for (const [x, z] of [[w / 2 - .08, d / 2 - .08], [w / 2 - .08, -.1], [-.1, d / 2 - .08], [-w / 2 + .1, d / 2 - .08], [w / 2 - .08, -d / 2 + .1]]) k.box(.11, h, .11, { p: [x, h / 2, z], ...WHITE }); },
    solid: ([w = 6, d = 6, h = 2.45]) => [[w / 2 - .08, h / 2, d / 2 - .08, .08, h / 2, .08]] },
  /** Two yellow guards on the stays that hold a power pole, leaning toward it. n: how far away the pole is, how high the stays reach, 1 for a single one. */
  stays: { make: (k, [d = 5, h = 9, one = 0]) => { for (const x of one ? [0] : [-.18, .18]) { const e = Math.hypot(d, h); pole(k, [x, 0, 0], [0, h, -d], .009, { c: '#6f7476', m: .4, g: .5 }, 4); pole(k, [x, .05, -.03], [x * (1 - 2.6 / e), 2.6 * h / e, -2.6 * d / e], .035, { c: '#c9a227', g: .7 }, 7); } } },
  /** A black iron lamp post by a front door: a fluted shaft on a wide foot, a small glass lantern with a pointed cap. */
  ironlamp: { make: k => { const c = { c: '#1f1f21', g: .5 }; k.cyl(.05, .13, .25, { p: [0, .12, 0], ...c }, 12); k.cyl(.035, .05, 2, { p: [0, 1.2, 0], ...c }, 10); k.cyl(.075, .05, .08, { p: [0, 2.22, 0], ...c }, 10); k.cyl(.1, .07, .3, { p: [0, 2.42, 0], c: '#efe3c4', e: 1.6 }, 6); k.cyl(.012, .14, .16, { p: [0, 2.65, 0], ...c }, 6); k.sph(.025, { p: [0, 2.75, 0], ...c }); }, solid: () => [[0, 1.2, 0, .1, 1.2, .1]] },
  /** A flat roof that reaches out over the walls, its top at the thing's height: a painted edge, brown boards underneath. n: its corners, x and z in turn. */
  flatroof: { make: (k, n, t) => { const p: [number, number][] = []; for (let i = 0; i < n.length; i += 2) p.push([n[i], -n[i + 1]]); k.ext(p, .24, { p: [0, -.24, 0], r: [-Math.PI / 2, 0, 0], c: t.c ?? '#dcdcd8', g: .8 }); k.ext(p, .02, { p: [0, -.265, 0], r: [-Math.PI / 2, 0, 0], c: '#6b4a38', g: .9 }); } },
  /** A wide brick chimney on a roof under an iron grate. n: width, height, depth. */
  brickstack: { make: (k, [w = 1.6, h = 2, d = 1], t) => { const c = t.c ?? '#935f4f', n = Math.round(h / .1); k.box(w, h, d, { p: [0, h / 2, 0], c: dim(c, .8), g: 1 }); for (let i = 0; i < n; i++) k.box(w + .02, h / n - .02, d + .02, { p: [0, (i + .5) * h / n, 0], c: dim(c, .92 + .16 * hash(i, 5)), g: 1 }); k.box(w * .8, .04, d * .8, { p: [0, h + .22, 0], c: '#26262a', g: .6, m: .4 }); for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(.03, .22, .03, { p: [x * w * .36, h + .11, z * d * .36], c: '#26262a', g: .6 }); } },
};
