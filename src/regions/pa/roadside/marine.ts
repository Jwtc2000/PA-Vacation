/** What stands along Marine Drive and its trail, each modelled from street photos: the warning siren on its pole, the roofed notice board at the head of the marina's pier. Metres, base at 0, front toward +z. */
import { pole } from '../fleet/hull';
import type { Model } from './things';

const STEEL = { c: '#9aa1a2', m: .45, g: .5 }, WOOD = { c: '#5a4636', g: .92 };
export const MARINE: Record<string, Model> = {
  /** The tsunami siren: a tall grey steel pole, a stack of eight flat horns round its top, a small box and a dish lower down. n: height. */
  siren: { far: true, make: (k, [h = 13.5]) => {
    k.cyl(.11, .19, h, { p: [0, h / 2, 0], ...STEEL }, 12); for (let i = 0; i < 8; i++) { const y = h - .35 - i * .3; k.cyl(.52, .5, .05, { p: [0, y + .09, 0], c: '#b9bdbb', m: .3, g: .55 }, 20); k.cyl(.2, .36, .16, { p: [0, y - .02, 0], c: '#8d9494', m: .3, g: .6 }, 16); }
    k.cyl(.07, .07, .5, { p: [0, h + .2, 0], ...STEEL }, 8); k.box(.5, .7, .3, { p: [0, 3.2, .26], c: '#b3b8b6', m: .3, g: .6 }); k.box(.36, .5, .22, { p: [0, 4.3, -.24], c: '#a8adab', m: .3, g: .6 }); pole(k, [0, h - 3.4, 0], [.5, h - 3.2, 0], .025, STEEL, 5); k.cyl(.02, .02, 1.1, { p: [.5, h - 2.7, 0], ...STEEL }, 5);
  }, solid: ([h = 13.5]) => [[0, h / 2, 0, .19, h / 2, .19]] },
  /** A notice board under a small shingled roof on two timber posts. n: width. */
  kiosk: { make: (k, [w = 2.2]) => {
    for (const e of [-1, 1]) { k.box(.16, 2.5, .16, { p: [e * w / 2, 1.25, 0], ...WOOD }); k.box(.1, .1, 1.3, { p: [e * w / 2, 2.45, 0], ...WOOD }); for (const s of [-1, 1]) k.box(w + .7, .06, .85, { p: [0, 2.72, s * .36], r: [s * .55, 0, 0], c: e < 0 ? '#4a443e' : '#544d45', g: .95 }); }
    k.box(w - .2, 1.2, .07, { p: [0, 1.55, 0], c: '#6a5441', g: .9 }); for (const s of [-1, 1]) k.box(w - .4, 1, .012, { p: [0, 1.55, s * .042], c: '#d9d6c8', g: .8 }); k.box(w + .1, .09, .12, { p: [0, 2.82, 0], c: '#3d3833', g: .95 });
  }, solid: ([w = 2.2]) => [[0, 1.3, 0, w / 2 + .1, 1.3, .12]] },
};
