/** Street furniture of the waterfront that stands in many places, drawn with the other props of the streets (src/world/props.ts). Modelled from street photos. Metres, base at 0, front toward +z. */
import type { Kit } from '../../../world/kit';
import { pole } from '../fleet/hull';

type P3 = [number, number, number];
const POST = { c: '#6f6a61', g: .9 }, BELL = { c: '#33695c', m: .25, g: .5 }, DARK = { c: '#2c3b38', m: .4, g: .5 }, WHITE = { c: '#c9c6bc', g: .95 }, SLAT = { c: '#2b2f2d', g: .75 }, LEG = { c: '#4d524f', g: .85 };
const bar = (k: Kit, a: P3, b: P3, r: number, o: object, n = 8) => { const l = Math.hypot(b[1] - a[1], b[2] - a[2]); k.cyl(r, r, l, { p: [a[0], (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: [Math.atan2(b[2] - a[2], b[1] - a[1]), 0, 0], ...o }, n); };
/** A hooked arm out over the path with a bell-shaped lamp hanging from it. */
const bell = (k: Kit, y: number) => {
  const A: P3[] = [[0, y - .1, 0], [0, y + .14, .1], [0, y + .24, .3], [0, y + .2, .52], [0, y + .06, .62]]; for (let i = 1; i < 5; i++) bar(k, A[i - 1], A[i], .032, BELL, 8);
  k.lathe([[.045, .12], [.06, .06], [.09, .02], [.12, -.08], [.2, -.2], [.27, -.28], [.27, -.31], [.21, -.29]], { p: [0, y, .62], ...BELL }, 16); k.sph(.13, { p: [0, y - .29, .62], s: [1, .75, 1], c: '#ffe4bd', g: .3, e: 6 }, 10);
};
export const STREET: Record<string, [number, number, (k: Kit) => void]> = {
  /** The lamp of the waterfront trail: a grey post behind two whitewashed concrete blocks set end to end, a red reflector on the end of one. */
  traillamp: [420, 60, k => {
    k.cyl(.075, .13, 5.4, { p: [0, 2.7, 0], ...POST }, 8); bell(k, 5.3);
    for (const x of [1.12, -.16]) { k.box(1.2, .56, .56, { p: [x, .22, .5], ...WHITE }); k.box(1.02, .1, .38, { p: [x, .54, .5], ...WHITE }); for (const e of [-1, 1]) k.box(1.02, .012, .14, { p: [x, .545, .5 + e * .23], r: [e * .62, 0, 0], ...WHITE }); }
    k.cyl(.055, .055, .012, { p: [1.726, .4, .5], r: [0, 0, Math.PI / 2], c: '#a3121c', g: .3 }, 14); k.box(.12, .2, .02, { p: [0, 1.1, .12], c: '#8d9294', m: .6, g: .5 });
  }],
  /** The same lamp on a plain steel post, by the hotel and downtown. */
  hooklamp: [420, 60, k => { k.cyl(.055, .075, 5.4, { p: [0, 2.7, 0], ...DARK }, 12); k.cyl(.12, .14, .5, { p: [0, .25, 0], ...DARK }, 12); bell(k, 5.3); }],
  /** The lamp of Railroad Avenue by the ferry terminal: a tall dark blue post on a ribbed foot, its neck bent over so that an acorn of milky glass hangs from it. */
  swanlamp: [420, 60, k => { const N = { c: '#1f2b40', m: .3, g: .5 }; k.lathe([[.19, 0], [.19, .1], [.14, .16], [.13, .62], [.17, .66], [.17, .74], [.1, .82], [.07, 1], [.055, 4.7]], N, 14); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; k.box(.025, .44, .025, { p: [Math.sin(a) * .137, .4, Math.cos(a) * .137], r: [0, a, 0], ...N }); } k.cyl(.075, .075, .06, { p: [0, 3.1, 0], ...N }, 12); const A: P3[] = [[0, 4.68, 0], [0, 5.02, .04], [0, 5.24, .17], [0, 5.3, .33], [0, 5.2, .5], [0, 4.98, .58], [0, 4.72, .58]]; for (let i = 1; i < A.length; i++) bar(k, A[i - 1], A[i], .034, N, 8); k.lathe([[.03, .34], [.05, .26], [.1, .22], [.12, .12], [.19, .04], [.2, 0], [.16, -.01]], { p: [0, 4.42, .58], ...N }, 16); k.lathe([[.18, 0], [.205, -.1], [.19, -.24], [.12, -.38], [.03, -.45], [0, -.46]], { p: [0, 4.42, .58], c: '#ffe4bd', g: .3, e: 5 }, 16); }],
  /** The same bell on a gray concrete pole, by the beach. */
  belllamp: [420, 60, k => { k.cyl(.07, .13, 5.5, { p: [0, 2.7, 0], c: '#77766f', g: .95 }, 8); bell(k, 5.3); }],
  /** The lamp of West End Park: a tall pale steel pole on a flared foot, a ribbed glass drum under a wide flat disc. */
  disclamp: [420, 60, k => { const P = { c: '#b9bebf', m: .35, g: .45 }; k.lathe([[.27, 0], [.27, .05], [.2, .09], [.18, .17], [.11, .22]], P, 18); k.cyl(.07, .105, 5.9, { p: [0, 3.1, 0], ...P }, 14); for (const y of [6.02, 6.12, 6.22]) k.cyl(.15, .13, .055, { p: [0, y, 0], ...P }, 16); k.cyl(.16, .12, .26, { p: [0, 6.42, 0], c: '#ffeccb', g: .3, e: 5 }, 16); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.box(.018, .34, .018, { p: [Math.cos(a) * .17, 6.42, Math.sin(a) * .17], ...P }); } k.lathe([[0, 6.68], [.2, 6.66], [.44, 6.6], [.44, 6.57], [.2, 6.58], [0, 6.58]], P, 26); k.cyl(.05, .09, .07, { p: [0, 6.7, 0], ...P }, 12); }],
  /** The street light of Railroad Avenue: a tapered steel pole, a straight arm toward the street with a flat round lamp, and two thin rods for banners. */
  armlamp: [420, 60, k => { const P = { c: '#aeb3b3', m: .45, g: .45 }; k.box(.42, .05, .42, { p: [0, .025, 0], ...P }); k.cyl(.075, .13, 8.6, { p: [0, 4.3, 0], ...P }, 14); bar(k, [0, 8.5, 0], [0, 8.6, 1.75], .038, P); k.cyl(.09, .09, .12, { p: [0, 8.62, 0], ...P }, 14); k.lathe([[.06, .1], [.1, .05], [.34, 0], [.36, -.05], [.3, -.06]], { p: [0, 8.62, 1.95], ...P }, 20); k.cyl(.27, .27, .03, { p: [0, 8.57, 1.95], c: '#ffe9c6', g: .3, e: 6 }, 18); for (const y of [4.6, 6.1]) k.cyl(.014, .014, .8, { p: [-.48, y, 0], r: [0, 0, Math.PI / 2], ...P }, 6); }],
  /** The bench of the esplanade's lookouts: weathered slats slung between two cast loops that are feet, sides and arms in one. */
  slingbench: [220, 40, k => { const CAST = { c: '#8b8d80', m: .25, g: .6 }, WOOD = { c: '#5b5346', g: .95 }; for (const x of [-.78, .78]) { const p: P3[] = [[x, .02, .42], [x, .02, -.3], [x, .4, -.16], [x, .86, -.36]], q: P3[] = [[x, .02, .42], [x, .3, .3], [x, .6, .42], [x, .66, .3], [x, .62, -.02], [x, .5, -.2]]; for (const L of [p, q]) for (let i = 1; i < L.length; i++) pole(k, L[i - 1], L[i], .024, CAST, 7); pole(k, [x, .4, -.16], [x, .44, .3], .022, CAST, 7); } for (let i = 0; i < 5; i++) k.rbox(1.6, .035, .085, .008, { p: [0, .425 + i * .008, -.13 + i * .1], ...WOOD }); for (let i = 0; i < 4; i++) k.rbox(1.6, .085, .035, .008, { p: [0, .52 + i * .1, -.205 - i * .043], r: [-.41, 0, 0], ...WOOD }); for (const x of [-.27, .27]) k.box(.03, .42, .02, { p: [x, .67, -.3], r: [-.41, 0, 0], ...CAST }); }],
  /** The park's bench: pale painted slats on two steel legs. */
  parkbench: [180, 60, k => { const W = { c: '#cfd0ca', g: .6 }, F = { c: '#8d9394', m: .4, g: .5 }; for (const x of [-.68, .68]) { k.box(.06, .42, .07, { p: [x, .21, .02], ...F }); k.box(.07, .03, .42, { p: [x, .015, 0], ...F }); k.box(.05, .05, .46, { p: [x, .42, 0], ...F }); bar(k, [x, .42, -.2], [x, .86, -.3], .026, F); } for (let i = 0; i < 4; i++) k.rbox(1.95, .04, .095, .01, { p: [0, .465, -.15 + i * .115], ...W }); for (let i = 0; i < 2; i++) k.rbox(1.95, .13, .04, .01, { p: [0, .62 + i * .17, -.235 - i * .038], r: [-.22, 0, 0], ...W }); }],
  /** The two blocks where the lamp is gone. */
  trailblocks: [160, 40, k => { for (const x of [.64, -.64]) { k.box(1.2, .56, .56, { p: [x, .22, 0], ...WHITE }); k.box(1.02, .1, .38, { p: [x, .54, 0], ...WHITE }); } }],
  /** The trail's bench: dark boards on two grey legs that curve up behind the back. */
  trailbench: [180, 60, k => {
    for (const x of [-.72, .72]) { k.box(.09, .08, .56, { p: [x, .04, 0], ...LEG }); bar(k, [x, .06, -.2], [x, .42, .06], .045, LEG); bar(k, [x, .06, .2], [x, .4, .12], .045, LEG); k.box(.08, .07, .46, { p: [x, .41, .02], ...LEG }); bar(k, [x, .4, -.18], [x, .9, -.33], .04, LEG); }
    for (let i = 0; i < 4; i++) k.rbox(1.85, .045, .1, .01, { p: [0, .465, -.14 + i * .115], ...SLAT }); for (let i = 0; i < 3; i++) k.rbox(1.85, .13, .045, .01, { p: [0, .6 + i * .15, -.225 - i * .045], r: [-.29, 0, 0], ...SLAT }); k.box(.16, .06, .01, { p: [0, .77, -.24], r: [-.29, 0, 0], c: '#8a7440', m: .7, g: .4 });
  }],
  /** The plaza's table: a square top of brown steel mesh on one post, four short seats on arms. */
  plazatable: [220, 30, k => { const S = { c: '#4a3f38', m: .25, g: .6 }; k.cyl(.07, .07, .74, { p: [0, .37, 0], ...S }, 10); k.box(.5, .02, .5, { p: [0, .012, 0], ...S }); k.rbox(1.15, .045, 1.15, .02, { p: [0, .755, 0], ...S }); for (let a = 0; a < 4; a++) { const s = Math.sin(a * Math.PI / 2), c = Math.cos(a * Math.PI / 2); bar(k, [0, .3, 0], [s * .82, .41, c * .82], .028, S); k.rbox(.95, .04, .28, .015, { p: [s * .84, .45, c * .84], r: [0, a * Math.PI / 2, 0], ...S }); } }],
  /** A picnic table of dark recycled boards on one leg at each end. */
  trailtable: [180, 30, k => { for (let i = 0; i < 5; i++) k.rbox(2.1, .05, .145, .01, { p: [0, .76, (i - 2) * .155], ...SLAT }); for (const z of [-.72, .72]) for (const e of [-1, 1]) k.rbox(2.1, .05, .14, .01, { p: [0, .45, z + e * .075], ...SLAT }); for (const x of [-.7, .7]) { k.box(.12, .74, .3, { p: [x, .37, 0], ...LEG }); k.box(.1, .08, 1.5, { p: [x, .39, 0], ...LEG }); k.box(.12, .06, .9, { p: [x, .03, 0], ...LEG }); } }],
};
