/** What stands along US 101 west of the Truck Route, modelled from street photos of April 2026: a roofed stand with two wooden bears, signs under small roofs, a bus shelter of dark glass,
 *  a mast for phones, a gate of logs and rusty steel, a trailer in a yard. Metres, base at 0, front toward +z. */
import { pole } from '../fleet/hull';
import type { Model } from './things';

const STEEL = { c: '#8b9294', m: .5, g: .45 }, BROWN = { c: '#54382a', g: .92 }, TIN = { c: '#6f777a', m: .35, g: .5 }, RUST = { c: '#7a3d24', g: .85, m: .1 }, RUBBER = { c: '#17191a', g: .95 }, DARK = { c: '#1d2c2a', m: .3, g: .55 };
type P2 = [number, number];
/** One half of a sitting bear seen from the front, from the foot up to between the ears. */
const BEAR: P2[] = [[0, 0], [.42, 0], [.52, .12], [.5, .4], [.56, .7], [.52, 1], [.36, 1.2], [.34, 1.3], [.42, 1.42], [.4, 1.56], [.44, 1.68], [.36, 1.8], [.22, 1.74], [.1, 1.8], [0, 1.8]];
export const WEST101: Record<string, Model> = {
  /** A shelter with a low tin roof on four brown posts, and in it two bears sawn from boards, one darker than the other; a blank white board hangs at its left end. */
  bearstand: { make: k => {
    for (const x of [-2.1, 2.1]) for (const z of [-.75, .75]) k.box(.14, 2.35, .14, { p: [x, 1.17, z], ...BROWN }); for (const z of [-.75, .75]) k.box(4.5, .16, .1, { p: [0, 2.3, z], ...BROWN }); k.box(4.3, .22, .12, { p: [0, .32, .7], c: '#6d4230', g: .9 });
    for (const e of [-1, 1]) { k.box(5, .05, 1.2, { p: [0, 2.6, e * .52], r: [e * .3, 0, 0], ...TIN }); for (let i = 0; i < 12; i++) k.box(.04, .03, 1.2, { p: [-2.4 + i * .436, 2.635, e * .52], r: [e * .3, 0, 0], c: '#7f878a', m: .35, g: .5 }); }
    for (const [x, c, d, s] of [[-.95, '#b4532f', '#7c2f1c', 1.02], [.9, '#c9803f', '#8a4a22', .94]] as const) { const o = [...BEAR, ...[...BEAR].reverse().slice(1, -1).map(([a, b]): P2 => [-a, b])].map(([a, b]): P2 => [a * s, b * s]); k.ext(o, .05, { p: [x, .36, .1], c, g: .85 }); for (const e of [-1, 1]) { k.box(.03, .55, .012, { p: [x + e * .27 * s, .36 + .85 * s, .162], r: [0, 0, e * .3], c: d, g: .9 }); k.cyl(.025, .025, .014, { p: [x + e * .1 * s, .36 + 1.6 * s, .162], r: [Math.PI / 2, 0, 0], c: d, g: .9 }, 8); } k.box(.13, .08, .014, { p: [x, .36 + 1.48 * s, .162], c: d, g: .9 }); }
    k.box(.05, 2, .05, { p: [-2.7, 1, .2], ...STEEL }); k.box(1, 1.3, .04, { p: [-2.7, 1.45, .25], r: [0, -.25, 0], c: '#d5d6d0', g: .7 }); k.box(.5, .75, .35, { p: [-2.35, .37, -.9], c: '#b9beb8', g: .7 });
  }, solid: () => [[0, 1.2, 0, 2.2, 1.2, .8], [-2.7, 1, .2, .5, 1, .1]] },
  /** An old timber pole that leans, with the stay that holds it. n: height, how far its top is off to +x. */
  leanpole: { make: (k, [h = 7.5, d = -1.1]) => { pole(k, [0, -.5, 0], [d, h, 0], .13, { c: '#5a4634', g: .95 }, 9); pole(k, [d * .8, h * .8, 0], [2.6, 0, .3], .012, STEEL, 4); }, solid: ([h = 7.5]) => [[0, h / 2, 0, .16, h / 2, .16]] },
  /** A sign between two posts under a little roof of dark green tin; the board is the plan's. n: height of the eaves, half the distance between the posts. */
  roofsign: { make: (k, [h = 2.5, s = .62], t) => { for (const e of [-1, 1]) { k.box(.13, h, .13, { p: [e * s, h / 2, -.09], ...BROWN }); k.box(.05, .05, 1.05, { p: [e * s, h, 0], ...BROWN }); } for (const e of [-1, 1]) k.box(s + .5, .05, 1, { p: [e * (s + .4) / 2, h + .28, -.02], r: [0, 0, -e * .62], c: t.c ?? '#20382f', m: .25, g: .6 }); k.box(s * 2, .12, .3, { p: [0, .62, 0], ...BROWN }); }, solid: ([h = 2.5, s = .62]) => [[0, h / 2, -.09, s + .07, h / 2, .1]] },
  /** A bus shelter: dark green frame, smoked glass on three sides, a flat roof and a bench. */
  darkshelter: { make: k => {
    for (const x of [-1.9, 0, 1.9]) k.box(.09, 2.35, .09, { p: [x, 1.17, -.75], ...DARK }); for (const x of [-1.9, 1.9]) k.box(.09, 2.35, .09, { p: [x, 1.17, .7], ...DARK }); k.box(4.15, .2, 1.8, { p: [0, 2.42, 0], ...DARK }); k.box(4.25, .05, 1.9, { p: [0, 2.53, 0], c: '#2a3b38', m: .3, g: .5 }); for (const y of [.18, 1.15]) k.box(3.8, .07, .06, { p: [0, y, -.75], ...DARK });
    for (const x of [-.95, .95]) k.box(1.78, 1.95, .02, { p: [x, 1.2, -.76], c: '#26302f', g: .12, m: .2 }); for (const x of [-1.9, 1.9]) { k.box(.02, 1.95, 1.3, { p: [x, 1.2, 0], c: '#26302f', g: .12, m: .2 }); k.box(.06, .07, 1.4, { p: [x, .18, 0], ...DARK }); } k.box(3, .06, .4, { p: [0, .48, -.45], c: '#30403d', g: .6 }); for (const x of [-1.2, 1.2]) k.box(.07, .46, .3, { p: [x, .23, -.45], ...DARK }); k.box(4.4, .14, 2.2, { p: [0, .0, 0], c: '#a5a29a', g: .95 });
  }, solid: () => [[0, 1.2, -.75, 1.95, 1.2, .07], [-1.9, 1.2, 0, .07, 1.2, .75], [1.9, 1.2, 0, .07, 1.2, .75]] },
  /** A steel mast that carries the antennas of a phone network on a three-sided frame. n: height. */
  phonemast: { far: true, make: (k, [h = 19]) => {
    k.cyl(.26, .48, h, { p: [0, h / 2, 0], c: '#9aa1a3', m: .35, g: .55 }, 14); k.cyl(.9, .9, .3, { p: [0, .05, 0], c: '#a5a29a', g: .95 }, 14); k.box(2.2, 1.9, 1, { p: [2.6, .95, 0], c: '#bfc3bf', g: .7 });
    for (let i = 0; i < 3; i++) { const a = i * 2.0944, b = a + 2.0944, R = 1.75, A = [Math.sin(a) * R, Math.cos(a) * R], B = [Math.sin(b) * R, Math.cos(b) * R]; for (const y of [h - 1.3, h - .3]) pole(k, [A[0], y, A[1]], [B[0], y, B[1]], .05, STEEL, 6); pole(k, [0, h - .8, 0], [(A[0] + B[0]) / 2, h - .8, (A[1] + B[1]) / 2], .07, STEEL, 6); for (let j = 0; j < 4; j++) { const u = (j + .5) / 4, x = A[0] + (B[0] - A[0]) * u, z = A[1] + (B[1] - A[1]) * u, m = Math.hypot(A[0] + B[0], A[1] + B[1]), n = [(A[0] + B[0]) / m, (A[1] + B[1]) / m]; k.box(.3, 2, .14, { p: [x + n[0] * .14, h - .8, z + n[1] * .14], r: [0, Math.atan2(n[0], n[1]), 0], c: j % 2 ? '#c6cac7' : '#aeb4b3', g: .6 }); } }
    for (const x of [-.2, .2]) k.cyl(.03, .03, h * .9, { p: [x, h * .45, .42], c: '#3a3f40', g: .8 }, 6);
  }, solid: ([h = 19]) => [[0, h / 2, 0, .5, h / 2, .5], [2.6, .95, 0, 1.1, .95, .5]] },
  /** The gate of a yard: two tall logs, and between their tops a rusty beam with a small square frame in its middle. n: width, height. */
  loggate: { make: (k, [w = 4.6, h = 5.8]) => {
    const O = { c: '#8a4a2a', g: .85 }; for (const e of [-1, 1]) { k.cyl(.17, .21, h + .6, { p: [e * w / 2, h / 2 - .3, 0], c: '#5a4030', g: .97 }, 12); k.box(w / 2 - .4, .2, .1, { p: [e * (w / 4 + .2), h - .95, 0], ...O }); k.box(.5, .08, .08, { p: [e * (w / 2 - .3), h - 1.2, 0], r: [0, 0, e * .7], ...O }); }
    for (const x of [-.38, .38]) k.box(.1, .95, .12, { p: [x, h - .95, 0], ...O }); for (const y of [h - 1.4, h - .5]) k.box(.95, .1, .12, { p: [0, y, 0], ...O });
  }, solid: ([w = 4.6, h = 5.8]) => [[-w / 2, h / 2, 0, .2, h / 2, .2], [w / 2, h / 2, 0, .2, h / 2, .2]] },
  /** A small open trailer with high board sides, parked in the grass. n: length. Its hitch is at +x. */
  cart: { make: (k, [l = 2.6], t) => { const c = { c: t.c ?? '#7a2320', g: .8 }; k.box(l, .1, 1.45, { p: [0, .62, 0], ...RUST }); for (const z of [-.72, .72]) k.box(l, .85, .05, { p: [0, 1.08, z], ...c }); for (const x of [-l / 2, l / 2]) k.box(.05, .85, 1.45, { p: [x, 1.08, 0], ...c }); for (const z of [-.86, .86]) { k.cyl(.33, .33, .18, { p: [-.1, .33, z], r: [Math.PI / 2, 0, 0], ...RUBBER }, 14); k.box(.9, .05, .24, { p: [-.1, .74, z], c: '#24282a', g: .6 }); } pole(k, [l / 2, .58, 0], [l / 2 + 1.1, .42, 0], .04, STEEL, 6); }, solid: ([l = 2.6]) => [[0, .8, 0, l / 2, .75, .85]] },
  /** A heap of split fir and boards under the trees. n: length. */
  scrap: { make: (k, [l = 2.4]) => { for (let i = 0; i < 9; i++) k.box(l * (.6 + (i * 7 % 5) * .09), .09, .16, { p: [(i % 3 - 1) * .2, .08 + (i / 3 | 0) * .1, (i % 3 - 1) * .24], r: [0, ((i * 13) % 7 - 3) * .09, 0], c: ['#6d5a45', '#57493a', '#7e6c55'][i % 3], g: .97 }); } },
  /** A motel's sign on two white posts: the plan's boards hang on it. n: height, half the distance between the posts. */
  highsign: { make: (k, [h = 6, s = 1.1]) => { for (const e of [-1, 1]) k.box(.16, h, .16, { p: [e * s, h / 2, -.14], c: '#c9cbc6', m: .2, g: .6 }); k.box(s * 2.8, .5, .4, { p: [0, .25, -.1], c: '#6f6a60', g: .95 }); }, solid: ([h = 6, s = 1.1]) => [[0, h / 2, -.1, s + .1, h / 2, .12]] },
};
