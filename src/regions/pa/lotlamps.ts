/** Street lights and parking lot lights as Port Angeles has them: tall curved arms along US 101, square heads on dark poles in the lots, round discs by the offices, floodlight masts.
 *  tools/pa/make_lamps.py stands them where street photos show them. Each is modelled in metres with its base at 0 and its light toward +z. */
import type { Kit } from '../../world/kit';

const GREY = { c: '#a3a9ab', m: .6, g: .45 }, DARK = { c: '#33312f', m: .5, g: .5 }, GLOW = '#ffe9cf';
/** A straight tube from (y, z) to (y, z). */
const tube = (k: Kit, r: number, y0: number, z0: number, y1: number, z1: number, o: object) => k.cyl(r, r, Math.hypot(y1 - y0, z1 - z0), { p: [0, (y0 + y1) / 2, (z0 + z1) / 2], r: [Math.atan2(z1 - z0, y1 - y0), 0, 0], ...o });
const base = (k: Kit) => k.cyl(.26, .28, .7, { p: [0, .35, 0], c: '#b4b1a8', g: .95 });
/** The curved arm and its lamp, out to one side. */
const arm = (k: Kit, s: number, y: number) => {
  const P = [[0, 0], [.75, .22], [1.2, .8], [1.4, 1.6], [1.42, 2.3]]; for (let i = 1; i < P.length; i++) tube(k, .05, y + P[i - 1][0], s * P[i - 1][1], y + P[i][0], s * P[i][1], GREY);
  k.rbox(.32, .14, .78, .05, { p: [0, y + 1.42, s * 2.6], c: '#7d8385', m: .5 }); k.box(.24, .02, .5, { p: [0, y + 1.34, s * 2.65], c: GLOW, e: 7 });
};
/** A flat square head on a short bracket, turned a little down. */
const head = (k: Kit, s: number, y: number) => { k.box(.08, .08, .4, { p: [0, y, s * .2], ...DARK }); k.box(.42, .16, .6, { p: [0, y + .02, s * .62], ...DARK }); k.box(.34, .02, .5, { p: [0, y - .07, s * .62], c: GLOW, e: 7 }); };

export const LAMPS: Record<string, (k: Kit) => void> = {
  arclamp: k => { k.cyl(.07, .12, 8.6, { p: [0, 4.3, 0], ...GREY }); k.cyl(.16, .2, .3, { p: [0, .15, 0], ...GREY }); arm(k, 1, 8.6); },
  arclamp2: k => { k.cyl(.07, .12, 7.2, { p: [0, 3.6, 0], ...GREY }); base(k); arm(k, 1, 7.2); arm(k, -1, 7.2); },
  lotlamp: k => { base(k); k.box(.13, 7.4, .13, { p: [0, 4.3, 0], ...DARK }); head(k, 1, 7.9); },
  lotlamp2: k => { base(k); k.box(.14, 8.6, .14, { p: [0, 4.9, 0], ...DARK }); head(k, 1, 9.1); head(k, -1, 9.1); },
  lotdisc: k => { base(k); k.cyl(.06, .08, 7.6, { p: [0, 4.4, 0], ...GREY }); k.cyl(.12, .34, .34, { p: [0, 8.36, 0], ...DARK }); k.cyl(.34, .34, .05, { p: [0, 8.17, 0], c: GLOW, e: 6 }); k.cyl(.36, .2, .12, { p: [0, 8.09, 0], ...DARK }); },
  mastlamp: k => { base(k); k.cyl(.08, .15, 11, { p: [0, 6.1, 0], ...DARK }); for (const s of [-1, 1]) head(k, s, 11.4); k.box(.7, .07, .07, { p: [0, 11.4, 0], ...DARK }); for (const x of [-.55, .55]) { k.box(.5, .16, .42, { p: [x, 11.42, 0], ...DARK }); k.box(.42, .02, .34, { p: [x, 11.33, 0], c: GLOW, e: 7 }); } },
};
