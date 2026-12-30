/** Single things beside the waterfront's roads and trails, each modelled from street photos. Metres, base at 0, front toward +z. n: the measures that the plan gives. */
import type { Kit } from '../../../world/kit';
import { hash } from '../../../world/types';
import { pole } from '../fleet/hull';
import type { Plate, Thing } from './plan';
import { ANGELES } from './angeles';
import { BEACH } from './beach';
import { ESPLANADE } from './esplanade';
import { AIRPORT } from './airport';
import { CORNER } from './corner';
import { LAURIDSEN } from './lauridsen';
import { MARINE } from './marine';
import { PIER } from './pier';
import { PLAZA } from './plaza';
import { RAILROAD } from './railroad';
import { SPIT } from './spit';
import { TRUCK } from './truck';
import { EAST101 } from './east101';
import { WEST101 } from './west101';

type P3 = [number, number, number];
const GALV = { c: '#7d8586', m: .6, g: .5 }, DARK = { c: '#2a2d2e', m: .4, g: .55 }, CONC = { c: '#a5a29a', g: .95 }, WOOD = { c: '#5d4736', g: .92 };
/** What a player bumps into: middle x, y, z and half sizes. */
export type Box = [number, number, number, number, number, number];
export interface Model { make: (k: Kit, n: number[], t: Thing) => void; solid?: (n: number[]) => Box[]; /** Seen this far, if farther than the rest. */ far?: true }
const post = (r: number, h: number): Box[] => [[0, h / 2, 0, r, h / 2, r]];
export const THINGS: Record<string, Model> = { ...SPIT, ...MARINE, ...PLAZA, ...ESPLANADE, ...PIER, ...BEACH, ...RAILROAD, ...TRUCK, ...WEST101, ...EAST101, ...ANGELES, ...LAURIDSEN, ...AIRPORT, ...CORNER,
  /** A pole with signs. n: height, 1 for a timber post. */
  sign: { make: (k, [h = 2.4, wood = 0]) => { if (h) wood ? k.box(.1, h, .1, { p: [0, h / 2, -.06], ...WOOD }) : k.box(.05, h, .035, { p: [0, h / 2, -.03], ...GALV }); }, solid: ([h = 2.4]) => h ? post(.05, h) : [] },
  /** A board between two posts. n: height, half the distance between the posts. */
  board: { make: (k, [h = 2, s = .6]) => { for (const e of [-1, 1]) k.box(.1, h, .1, { p: [e * s, h / 2, -.07], ...WOOD }); }, solid: ([h = 2, s = .6]) => [[0, h / 2, -.05, s + .05, h / 2, .06]] },
  /** A tilted board with a picture for people to read, on two legs. */
  panel: { make: k => { for (const e of [-1, 1]) k.box(.06, .95, .06, { p: [e * .34, .47, -.1], ...DARK }); k.box(1, .05, .66, { p: [0, 1, 0], r: [.6, 0, 0], ...DARK }); }, solid: () => [[0, .5, 0, .5, .5, .3]] },
  /** Two leaves of a chain-link gate. n: width, height. The wire is drawn by the runs beside it. */
  gate: { make: (k, [w = 5.6, h = 1.9]) => { const o = { c: '#6a7271', m: .5, g: .55 }; for (const e of [-1, 1]) { k.cyl(.07, .07, h + .5, { p: [e * (w / 2 + .1), h / 2 + .2, 0], ...o }, 8); for (const x of [.06, w / 2 - .06]) k.cyl(.03, .03, h, { p: [e * x, h / 2 + .12, 0], ...o }, 6); for (const y of [.16, h * .55, h + .1]) pole(k, [e * .06, y, 0], [e * (w / 2 - .06), y, 0], .026, o); pole(k, [e * .06, .16, 0], [e * (w / 2 - .06), h * .55, 0], .02, o); } }, solid: ([w = 5.6, h = 1.9]) => [[0, h / 2, 0, w / 2, h / 2, .08]] },
  /** The old mill's concrete chimney with its flared, rusty crown. n: height, half its width. */
  stack: { far: true, make: (k, [h = 12.4, r = .75]) => { k.lathe([[r * 1.06, -1], [r, h * .3], [r * .94, h * .74], [r * 1.02, h * .78], [r * 1.45, h * .88], [r * 1.45, h], [r * 1.2, h], [r * 1.1, h * .9], [0, h * .9]], { c: '#8f867b', g: .97 }, 18); k.cyl(r * 1.47, r * 1.47, .5, { p: [0, h - .3, 0], c: '#74412f', g: .95 }, 18); for (let i = 0; i < 9; i++) { const a = hash(i, 3) * 6.28, y = h * (.3 + hash(i, 7) * .5); k.box(.5, 1.1 + hash(i, 5), .04, { p: [Math.sin(a) * r * .97, y, Math.cos(a) * r * .97], r: [0, a, 0], c: i % 2 ? '#a39a8d' : '#7c4a39', g: .97 }); } }, solid: ([h = 12.4, r = .75]) => post(r, h) },
  /** A tall vent pipe with a hook at the top. */
  vent: { make: (k, [h = 3.4]) => { const o = { c: '#b9c1c4', m: .3, g: .5 }; k.cyl(.07, .07, h, { p: [0, h / 2, 0], ...o }, 10); k.tor(.3, .07, { p: [.3, h, 0], ...o }, Math.PI); k.cyl(.07, .07, .4, { p: [.6, h - .2, 0], ...o }, 10); }, solid: () => post(.1, 3) },
  /** A length of concrete culvert lying about. n: half its width, its length. It lies along z. */
  culvert: { make: (k, [r = .8, l = 2.4], t) => { const c = t.c ?? '#3f3a35'; k.lathe([[r * .84, -l / 2], [r, -l / 2], [r, l / 2], [r * .84, l / 2], [r * .84, -l / 2]], { p: [0, r * .92, 0], r: [Math.PI / 2, 0, 0], c, g: .97 }, 20); k.tor(r * .93, .06, { p: [0, r * .92, l / 2], c: '#7b4a35', g: .95 }); }, solid: ([r = .8, l = 2.4]) => [[0, r, 0, r, r, l / 2]] },
  /** A plain steel box taller than a person. n: width, height, depth. */
  steelbox: { make: (k, [w = 3.4, h = 2.7, d = 2], t) => { const c = t.c ?? '#33383d'; k.box(w, h, d, { p: [0, h / 2, 0], c, m: .3, g: .6 }); k.box(w + .05, .06, d + .05, { p: [0, h, 0], c, m: .3, g: .7 }); k.box(w + .01, .03, d + .01, { p: [0, h * .45, 0], c: '#22262a', g: .7 }); }, solid: ([w = 3.4, h = 2.7, d = 2]) => [[0, h / 2, 0, w / 2, h / 2, d / 2]] },
  /** An old timber pile or post. n: height, half its width. */
  post: { make: (k, [h = 1.8, r = .11], t) => { k.cyl(r * .9, r, h + .4, { p: [0, h / 2 - .2, 0], r: [.03, 0, .04], c: t.c ?? '#4f4a43', g: .97 }, 8); }, solid: ([h = 1.8, r = .11]) => post(r, h) },
  /** The two halves of a yellow steel post with a drive gap, as at the end of a car park. */
  yellowpost: { make: (k, [h = 1.05]) => { k.cyl(.09, .09, h, { p: [0, h / 2, 0], c: '#c79a22', g: .75 }, 12); k.sph(.09, { p: [0, h, 0], s: [1, .4, 1], c: '#c79a22', g: .75 }, 8); k.box(.02, .14, .14, { p: [0, h * .75, .09], r: [0, Math.PI / 2, .78], c: '#e3d9b0', g: .5 }); }, solid: ([h = 1.05]) => post(.1, h) },
  /** A flat stone or a slab with a plate on it, in the grass. */
  slab: { make: (k, [w = .6, h = .18, d = .4], t) => { k.rbox(w, h + .1, d, .05, { p: [0, h / 2 - .05, 0], c: t.c ?? '#807b72', g: .95 }); if (!t.c) k.box(w * .6, .012, d * .6, { p: [0, h + .004, 0], c: '#5c4a30', m: .5, g: .5 }); } },
  /** A round lid over a pipe or a hatch in the paving. n: width, depth. */
  hatch: { make: (k, [w = 1.2, d = .8]) => { k.box(w + .16, .05, d + .16, { p: [0, .01, 0], ...CONC }); k.box(w, .03, d, { p: [0, .04, 0], c: '#6f7678', m: .6, g: .5 }); } },
  /** Bags for people with dogs, on a post. */
  dogbags: { make: k => { k.box(.05, 1.5, .05, { p: [0, .75, -.05], ...DARK }); k.box(.26, .46, .12, { p: [0, 1.25, .02], c: '#1f4a35', g: .6 }); k.box(.2, .1, .02, { p: [0, 1.36, .09], c: '#dfe3dc', g: .7 }); k.box(.3, .36, .02, { p: [0, 1.66, 0], c: '#2b6a49', g: .6 }); }, solid: () => post(.08, 1.5) },
  /** A round steel trash can with slats and a black domed lid. */
  domecan: { make: k => { k.cyl(.27, .27, .82, { p: [0, .45, 0], c: '#1f2a3a', g: .6 }, 18); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; k.box(.05, .84, .012, { p: [Math.sin(a) * .285, .45, Math.cos(a) * .285], r: [0, a, 0], c: '#26334a', m: .3, g: .5 }); } k.lathe([[.3, .86], [.31, .92], [.27, 1.08], [.17, 1.2], [0, 1.24]], { c: '#16191b', g: .55 }, 18); k.box(.24, .12, .03, { p: [0, 1.04, .27], r: [-.4, 0, 0], c: '#070809', g: .9 }); }, solid: () => post(.29, 1.2) },
  /** A cobra-head street light on a tall timber pole. */
  polelight: { make: (k, [h = 8]) => { k.cyl(.11, .16, h, { p: [0, h / 2, 0], ...WOOD }, 9); pole(k, [0, h - .5, 0], [0, h + .1, 1.9], .035, GALV); k.rbox(.26, .12, .6, .04, { p: [0, h + .08, 2.1], c: '#8b9294', m: .4, g: .5 }); k.box(.18, .02, .36, { p: [0, h + .01, 2.15], c: '#ffe3b8', e: 6 }); }, solid: ([h = 8]) => post(.16, h) },
  /** A floodlight mast: a white round post on a concrete foot, one square lamp on top. n: height. */
  mast: { make: (k, [h = 8]) => { k.cyl(.3, .32, .5, { p: [0, .1, 0], ...CONC }, 14); k.cyl(.075, .13, h, { p: [0, h / 2, 0], c: '#c3c7c5', g: .5, m: .2 }, 12); k.rbox(.4, .36, .3, .05, { p: [0, h + .12, .1], c: '#6f7577', m: .3, g: .5 }); k.box(.32, .28, .02, { p: [0, h + .12, .26], c: '#ffe9c8', e: 3 }); }, solid: ([h = 8]) => post(.16, h) },
  /** The lookout over the trail at Francis Street: a round concrete terrace in the slope, green railings, and a steel roof on two concrete columns and two green posts. Ridge along z, the sea on the side of +x. */
  lookout: { far: true, make: k => {
    const GRN = { c: '#5d9686', m: .15, g: .55 }, TAN = { c: '#b7a48f', m: .15, g: .6 }, COL = { c: '#8d9ba1', g: .85 }, E = 2.75, R = 4.75, W = 3.15, Z = 4.3, t = Math.atan2(R - E, W), L = Math.hypot(R - E, W);
    k.cyl(3.9, 3.9, 3.6, { p: [-.7, -1.8, 0], ...CONC }, 40); k.cyl(3.98, 3.98, .16, { p: [-.7, -.02, 0], c: '#b0ada5', g: .95 }, 40);
    for (let i = 0, n = 15; i <= n; i++) { const a = -1.45 + 2.9 * i / n, q = (b: number, y: number): P3 => [-.7 + Math.cos(b) * 3.8, y, Math.sin(b) * 3.8]; if (i % 2 === 0 || i === n) pole(k, q(a, 0), q(a, 1.12), .032, GRN, 7); if (i < n) for (let r = 0; r < 7; r++) pole(k, q(a, .16 + r * .16), q(a + 2.9 / n, .16 + r * .16), r === 6 ? .03 : .018, GRN, 5); }
    for (const z of [-2.7, 2.7]) {
      k.cyl(.4, .4, 2.1, { p: [-2.45, 1, z], ...COL }, 20); k.box(.12, .9, .12, { p: [-2.45, 2.4, z], ...GRN }); for (const e of [-.11, .11]) k.box(.08, E + .15, .14, { p: [2.3 + e, E / 2, z], ...GRN });
      for (const d of [-1, 1]) pole(k, [2.3, 1.85, z], [2.3, E + .1, z + d * .95], .05, GRN, 6);                                          // knee braces along the eave
      for (const e of [-1, 1]) { pole(k, [e * W * .93, E + .02, z], [0, R - .22, z], .07, GRN, 6); pole(k, [e * 2.35, E + .2, z], [0, E + .95, z], .06, GRN, 6); for (const [x, y] of [[.5, .8], [1.05, .62], [1.6, .44]]) k.box(.05, (R - E) * (1 - x / W) - y + .32, .05, { p: [e * x, E + y + ((R - E) * (1 - x / W) - y) / 2, z], ...GRN }); }
      k.box(.09, R - E - 1.05, .09, { p: [0, E + .95 + (R - E - 1.05) / 2, z], ...GRN });
    }
    for (const e of [-1, 1]) {                                                                                                               // the roof: ribbed sheet, green edges
      k.box(L, .05, Z * 2, { p: [e * W / 2, (E + R) / 2, 0], r: [0, 0, -e * t], ...TAN }); k.box(L - .04, .02, Z * 2 - .1, { p: [e * W / 2, (E + R) / 2 - .05, 0], r: [0, 0, -e * t], c: '#5f6f68', g: .8 });
      for (let i = 0; i <= 21; i++) k.box(L, .035, .04, { p: [e * (W / 2 + Math.sin(t) * .03), (E + R) / 2 + .035, -Z + i * Z * 2 / 21], r: [0, 0, -e * t], c: '#a8957f', m: .15, g: .6 });
      for (const z of [-Z, Z]) k.box(L, .24, .04, { p: [e * W / 2, (E + R) / 2 - .06, z], r: [0, 0, -e * t], c: '#6f8078', g: .6 }); k.box(.1, .12, Z * 2, { p: [e * W * .95, E + .02, 0], ...GRN }); k.box(.08, .1, Z * 2 - .4, { p: [e * W * .45, E + (R - E) * .55 - .12, 0], ...GRN });
    }
    k.box(.34, .05, Z * 2, { p: [0, R + .04, 0], ...TAN });
  }, solid: () => [[-.7, -1.75, 0, 3.6, 1.75, 2.6], [-.7, -1.75, 0, 2.6, 1.75, 3.6], [-2.45, 1.3, -2.7, .4, 1.3, .4], [-2.45, 1.3, 2.7, .4, 1.3, .4], [2.3, 1.4, -2.7, .15, 1.4, .1], [2.3, 1.4, 2.7, .15, 1.4, .1], [3.1, .55, 0, .06, .55, 1.6], [2.4, .55, 2.5, .3, .55, .5], [2.4, .55, -2.5, .3, .55, .5]] },
};
/** The boards of a thing as flat pictures: where each stands on its own, seen from the front (and its plain back). */
export const plates = (t: Thing): Plate[] => t.b ?? [];
export type { P3 };
