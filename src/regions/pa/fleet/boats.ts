/** The harbour's other boats, built in code: what ties up at the marina, the tug, the log ship and the tanker. No names, no registrations, no company marks.
 *  Shapes follow freely licensed photographs of Port Angeles on Wikimedia Commons. Each kind is one mesh; `far` is a handful of faces for the distance. */
import { Kit } from '../../../world/kit';
import { deckAt, GLASS, half, house, hull, pole, rails, windows, type Hull } from './hull';

const W = '#eceeea', ALU = '#a9b0b4', WOOD = '#8a6238', BLACK = '#1b1c1f', DECK = '#c9c8bd';
export interface Boat { L: number; B: number; make: () => Kit; far: () => Kit }
const small = (h: Hull, cabin: [number, number, number, number], mast?: [number, number]) => () => { const k = new Kit(); hull(k, h, 5); house(k, h, cabin[0], cabin[1], .5, cabin[2], cabin[3], { c: W }); if (mast) k.box(.16, mast[1], .16, { p: [0, mast[1] / 2, mast[0]], c: '#d6d9da' }); return k; };

function sail(L: number, side: string, cover: string): Boat {
  const h: Hull = { L, B: L * .31, draft: .5, bands: [[.12, '#5f2422'], [.95, side], [1.08, W]], bow: .32, stern: .08, taper: .6, aft: .4, tran: .68, rake: L * .11, deck: DECK, g: .25 }, M = L * 1.28, mz = L * .1;
  return { L, B: h.B, far: small(h, [-L * .2, L * .16, 1, 1.45], [mz, M]), make() {
    const k = new Kit(), w = (z: number) => half(h, z / L + .5, 1); hull(k, h, 14); const c = house(k, h, -L * .18, L * .2, .55, 1, 1.5, { c: W }, [0, -.5]); windows(k, c, -L * .13, L * .12, 1.18, 1.38, .7, .25); k.box(1.2, .06, L * .2, { p: [0, 1.11, -L * .32], c: WOOD }); for (const s of [1, -1]) k.box(.25, .3, L * .22, { p: [s * .85, 1.2, -L * .31], c: W });
    k.cyl(.07, .08, M - 1, { p: [0, 1 + (M - 1) / 2, mz], c: '#d6d9da', g: .35, m: .4 }, 8); pole(k, [0, 2.45, mz], [0, 2.35, -L * .3], .055, { c: '#d6d9da' }); pole(k, [0, 2.6, mz - .1], [0, 2.48, -L * .28], .15, { c: cover }, 8); pole(k, [-1, M * .55, mz], [1, M * .55, mz], .03, { c: '#d6d9da' });
    const bow: [number, number, number] = [0, deckAt(h, L * .48), L * .48]; pole(k, bow, [0, M, mz], .05, { c: cover }, 5); pole(k, [0, 1.1, -L * .49], [0, M, mz], .014, { c: '#777' }, 3); for (const s of [1, -1]) { pole(k, [s * w(mz), 1.1, mz], [s, M * .55, mz], .014, { c: '#777' }, 3); pole(k, [s, M * .55, mz], [0, M, mz], .014, { c: '#777' }, 3); }
    k.tor(.4, .025, { p: [0, 1.85, -L * .36], c: ALU, m: .7, g: .3 }); rails(k, z => w(z) - .08, -L * .46, L * .34, z => deckAt(h, z), .6, '#c5cacc', 2.6); k.box(.9, .5, .06, { p: [0, 1.75, -L * .2], r: [.6, 0, 0], c: cover }); return k; } };
}
function cruiser(L: number, trim: string, fly: boolean): Boat {
  const h: Hull = { L, B: L * .33, draft: .5, bands: [[.12, BLACK], [.95, W], [1.12, trim], [1.42, W]], bow: .55, taper: .5, aft: .1, tran: .92, rake: L * .13, deck: DECK, g: .22 };
  return { L, B: h.B, far: small(h, [-L * .22, L * .2, 1.35, fly ? 3.6 : 3]), make() {
    const k = new Kit(), w = (z: number) => half(h, z / L + .5, 1); hull(k, h, 14); const c = house(k, h, -L * .22, L * .16, .45, 1.35, 2.95, { c: W }, [0, -.7]); windows(k, c, -L * .19, L * .1, 2.05, 2.7, 1.15, .14); const x = c(L * .16) - .12; k.box(x * 2 - .2, .82, .06, { p: [0, 2.35, L * .16 - .38], r: [-.41, 0, 0], ...GLASS }); house(k, h, L * .16, L * .31, .8, 1.35, 1.85, { c: W }, [0, -.9]); house(k, h, -L * .3, L * .13, .3, 2.95, 3.05, { c: W });
    if (fly) { const f = house(k, h, -L * .12, L * .07, .8, 3.05, 3.65, { c: W }, [0, -.25]); k.box(f(0) * 2 - .3, .3, .04, { p: [0, 3.8, L * .06 - .28], r: [-.4, 0, 0], ...GLASS }); k.box(1.4, .4, .5, { p: [0, 3.5, -L * .03], c: '#3e5871' }); } pole(k, [0, 3, -L * .2], [0, fly ? 5.4 : 4.6, -L * .23], .05, { c: W }); k.box(.9, .1, .16, { p: [0, fly ? 5 : 4.2, -L * .22], c: W });
    rails(k, z => w(z) - .08, -L * .05, L * .44, z => deckAt(h, z), .65, '#c5cacc', 1.8); k.box(h.B * .8, .1, .7, { p: [0, .35, -L * .5 - .3], c: WOOD }); return k; } };
}
/** A salmon troller: high bow, wheelhouse forward and two long poles standing up beside the mast. */
function troller(L: number, trim: string): Boat {
  const h: Hull = { L, B: L * .3, draft: .8, bands: [[.2, '#5f2623'], [1.25, W], [1.5, trim], [1.85, W]], bow: 1.25, stern: .15, taper: .48, aft: .22, tran: .8, rake: L * .1, deck: '#8d8f88', rail: .55, g: .5 }, z0 = L * .02, z1 = L * .21;
  return { L, B: h.B, far: small(h, [z0, z1, 1.3, 3.9], [z0, L * .72]), make() {
    const k = new Kit(), w = (z: number) => half(h, z / L + .5, 1); hull(k, h, 14); const c = house(k, h, z0, z1, .55, 1.3, 3.8, { c: W }, [0, .2]); windows(k, c, z0 + .35, z1 - .2, 2.75, 3.45, .62, .16); const x = c(z1); for (const i of [-1, 0, 1]) k.box(x * .58, .72, .06, { p: [i * x * .64, 3.1, z1 + .2], r: [.08, 0, 0], ...GLASS }); house(k, h, z0 - .5, z1 + .5, .4, 3.8, 3.92, { c: trim });
    const M = L * .72; k.cyl(.09, .12, M - 1.3, { p: [0, 1.3 + (M - 1.3) / 2, z0 - .35], c: W }, 8); for (const s of [1, -1]) { pole(k, [s * (w(z0) - .1), 1.7, z0 - .2], [s * (w(z0) + .5), L * .98, z0 - .6], .06, { c: '#c9ccc9' }, 6); pole(k, [0, M * .8, z0 - .35], [s * (w(z0) + .3), M * .8, z0 - .4], .04, { c: W }); pole(k, [0, M, z0 - .35], [s * .1, 1.8, -L * .47], .013, { c: '#555' }, 3); k.cyl(.25, .25, .3, { p: [s * (w(-L * .28) - .2), 1.95, -L * .28], r: [0, 0, Math.PI / 2], c: ALU, m: .6, g: .4 }, 10); }
    pole(k, [0, M * .4, z0 - .4], [0, M * .32, -L * .34], .06, { c: W }); k.box(h.B * .42, .55, L * .15, { p: [0, 1.55, -L * .14], c: '#9da39d' }); k.box(h.B * .5, .5, .9, { p: [0, 1.6, -L * .4], c: '#48617a' }); k.cyl(.09, .09, 1.5, { p: [.6, 4.4, z0 + .4], c: BLACK }, 8); k.box(1.1, .1, .18, { p: [0, 4.6, z1 - .6], c: W }); k.cyl(.05, .05, .8, { p: [0, 4.2, z1 - .6], c: W }, 6); for (const s of [1, -1]) for (const z of [-.3, -.05]) k.sph(.27, { p: [s * (w(z * L) + .16), 1.05, z * L], c: '#d8662c' }, 8); return k; } };
}
/** A purse seiner: house forward, a long boom over the working deck, the net and its corks piled at the stern. */
function seiner(L: number, side: string): Boat {
  const h: Hull = { L, B: L * .32, draft: 1.2, bands: [[.25, '#5f2623'], [1.5, side], [2.1, W]], bow: 1.7, taper: .42, aft: .15, tran: .88, rake: L * .08, deck: '#7e837d', rail: .7, g: .5 }, z0 = L * .02, z1 = L * .27;
  return { L, B: h.B, far: small(h, [z0, z1, 1.4, 5.8], [z0, 10]), make() {
    const k = new Kit(), w = (z: number) => half(h, z / L + .5, 1); hull(k, h, 16); const c = house(k, h, z0, z1, .75, 1.4, 4, { c: W }); windows(k, c, z0 + .6, z1 - .3, 2.8, 3.5, .7, .55); house(k, h, z0 - .6, z1 + .3, .6, 4, 4.15, { c: '#d4d8d2' }); const b = house(k, h, z0 + 1.2, z1 - .7, 1.2, 4.15, 6.1, { c: W }, [0, .25]); windows(k, b, z0 + 1.5, z1 - .9, 5.05, 5.75, .75, .15); const x = b(z1); for (const i of [-1.5, -.5, .5, 1.5]) k.box(x * .42, .7, .06, { p: [i * x * .48, 5.4, z1 - .47], r: [.12, 0, 0], ...GLASS }); house(k, h, z0 + .8, z1 - .2, 1, 6.1, 6.22, { c: side });
    k.cyl(.13, .17, 9, { p: [0, 6.2, z0 - .2], c: '#d9b43c' }, 8); pole(k, [0, 4.4, z0 - .4], [0, 8.6, -L * .34], .13, { c: '#d9b43c' }, 8); pole(k, [0, 10.6, z0 - .2], [0, 8.6, -L * .34], .025, { c: '#444' }, 3); k.tor(.5, .2, { p: [0, 7.9, -L * .34], c: BLACK }); k.box(h.B * .7, .9, L * .15, { p: [0, 1.8, -L * .37], c: '#26343a' }); for (let i = 0; i < 9; i++) k.sph(.3, { p: [-h.B * .3 + i * h.B * .075, 2.35, -L * .36 + (i % 3) * .5], c: '#e0dcc8', s: [1.4, .7, 1] }, 6); k.cyl(.5, .5, 1.4, { p: [0, 1.95, -L * .06], r: [0, 0, Math.PI / 2], c: ALU, m: .6, g: .4 }, 12); k.box(1.4, .12, .2, { p: [0, 7, z1 - 1.6], c: W }); k.cyl(.07, .07, 1, { p: [0, 6.6, z1 - 1.6], c: W }, 6); rails(k, z => half(h, z / L + .5, 1) - .8, z0, z1 - .5, () => 4.15, .8, W, 1.6); void w; return k; } };
}
/** An aluminium fishing boat with an outboard. */
function skiff(L: number): Boat {
  const h: Hull = { L, B: L * .34, draft: .3, bands: [[.55, ALU], [.95, '#c3c9cc']], bow: .35, taper: .5, aft: .1, tran: .92, rake: L * .1, deck: '#848b8e', rail: .5, g: .35 };
  return { L, B: h.B, far: small(h, [-.2, 1.3, .5, 2]), make() { const k = new Kit(); hull(k, h, 10); const c = house(k, h, -.4, 1.2, .2, .5, 2.05, { c: ALU, m: .5, g: .4 }, [0, -.35]); windows(k, c, -.25, .8, 1.35, 1.85, .7, .1); k.box(1.4, .55, .05, { p: [0, 1.6, 1.02], r: [-.22, 0, 0], ...GLASS }); k.rbox(.45, .75, .6, .1, { p: [0, 1.2, -L / 2 - .15], c: '#26282c', g: .3 }); k.box(.16, 1.1, .2, { p: [0, .3, -L / 2 - .2], c: '#26282c' }); return k; } };
}
export const KINDS = { sailWhite: sail(9.8, W, '#24406b'), sailBlue: sail(11.6, '#1f3350', '#7c2a2a'), sailGreen: sail(8.6, '#e4e2d4', '#2d5a48'), cruiser: cruiser(10.4, '#22395c', false), flybridge: cruiser(12.6, '#5f6a72', true), dayboat: cruiser(8.4, '#8a2c2a', false), troller: troller(12.6, '#2b5d8a'), trollerGreen: troller(11.4, '#2f6b4b'), trollerRed: troller(13.8, '#93352c'), seiner: seiner(17.4, '#23385a'), skiff: skiff(6.6) } as const;
export type Kind = keyof typeof KINDS;

/** A harbour tug, all fenders and wheelhouse. */
export function tug() {
  const h: Hull = { L: 28, B: 9.4, draft: 2.4, bands: [[.3, '#57231f'], [2, BLACK], [2.5, '#c8a03a']], bow: 1.8, taper: .38, aft: .24, tran: .72, rake: 1.6, deck: '#5b2f2a', rail: .6, g: .6 }, k = new Kit(), w = (z: number) => half(h, z / 28 + .5, 1); hull(k, h, 18);
  const a = house(k, h, -4, 8.2, 1.6, 1.9, 4.9, { c: W }); windows(k, a, -3, 7.4, 3.4, 4.2, .8, 1); house(k, h, -4.4, 8.6, 1.3, 4.9, 5.05, { c: '#2c5a4a' }); const b = house(k, h, 1, 7.4, 2, 5.05, 7.6, { c: W }); windows(k, b, 1.6, 7, 6.1, 6.9, .8, .7); k.box(5.4, 2.4, 4.4, { p: [0, 8.8, 4.2], c: W }); for (const s of [1, -1]) { k.box(.06, 1.1, 3.8, { p: [s * 2.72, 9.1, 4.2], ...GLASS }); k.box(4.8, 1.1, .06, { p: [0, 9.1, 4.2 + s * 2.22], ...GLASS }); k.cyl(.75, .85, 4.4, { p: [s * 2, 7.2, -2.2], c: '#2c5a4a' }, 14); k.cyl(.78, .78, .7, { p: [s * 2, 9.5, -2.2], c: BLACK }, 14); for (let i = 0; i < 9; i++) k.tor(.55, .22, { p: [s * (w(-11 + i * 2.6) + .16), 1.3, -11 + i * 2.6], r: [0, Math.PI / 2, 0], c: '#101113' }); } k.box(5.9, .2, 5, { p: [0, 10.1, 4.2], c: '#2c5a4a' });
  pole(k, [0, 10, 3], [0, 16.5, 2.4], .14, { c: W }); k.box(2.2, .2, .25, { p: [0, 12.6, 2.8], c: W }); k.cyl(1, 1, 2.6, { p: [0, 2.9, -7], r: [0, 0, Math.PI / 2], c: '#777d7b', m: .5, g: .5 }, 14); k.sph(1.2, { p: [0, 3, 13.2], s: [2.2, .8, .7], c: '#141416' }, 10); rails(k, z => w(z) - 1.5, -4, 0, () => 5.05, 1, W, 2); return k.geo();
}
/** Both big ships: a long hull with the house and funnel right aft. */
function ship(L: number, B: number, side: string, boot: string, D: number, deck: string) {
  const h: Hull = { L, B, draft: 5, bands: [[D * .28, boot], [D, side]], bow: D * .3, taper: .16, aft: .12, tran: .7, rake: L * .03, deck, g: .55 }, k = new Kit(), w = (z: number) => half(h, z / L + .5, 1), z0 = -L * .465, z1 = z0 + 15; hull(k, h, 26);
  for (let i = 0; i < 5; i++) { const y = D + i * 3, o = 1.5 + i * .9, c = house(k, h, z0 + (i ? 3 : 0), z1, o, y, y + 3, { c: W }); windows(k, c, z0 + 4, z1 - 1, y + 1.3, y + 2.2, .9, 1.3); const x = c(z1) - 1; for (let j = 0; j < 8; j++) k.box(.9, .9, .06, { p: [-x + j * x * 2 / 7, y + 1.75, z1 + .03], ...GLASS }); }
  const y = D + 15; k.box(B + 1, 3, 6, { p: [0, y + 1.5, z1 - 3.4], c: W }); k.box(B + .4, 1.3, .1, { p: [0, y + 1.9, z1 - .37], ...GLASS }); k.box(B + 1.4, .3, 7, { p: [0, y + 3.1, z1 - 3.4], c: '#cfd3ce' }); k.box(5, 8, 5, { p: [0, y + 1, z0 + 3], c: side }); k.box(5.1, 2, 5.1, { p: [0, y + 3.4, z0 + 3], c: boot }); pole(k, [0, y + 3, z1 - 4], [0, y + 12, z1 - 4], .25, { c: W }); k.box(4, .3, .4, { p: [0, y + 7, z1 - 4], c: W }); for (const s of [1, -1]) { k.rbox(2.4, 2.4, 7, 1, { p: [s * (B / 2 - 1), D + 8, z0 + 9], c: '#d5591f' }); }
  pole(k, [0, D + 2, L * .455], [0, D + 17, L * .455], .3, { c: W }); for (const s of [1, -1]) { k.cyl(1, 1, 2.4, { p: [s * 3, D + 3.4, L * .43], r: [0, 0, Math.PI / 2], c: '#5b6264' }, 10); k.box(.4, 2.6, 2, { p: [s * (w(L * .44) + .15), D * .85, L * .44], c: '#2a2d30' }); } return { k, h, w, z1 };
}
/** A handysize log carrier: four cranes, and logs stacked on deck between steel stanchions. */
export function logShip() {
  const L = 176, B = 28, D = 9.5, { k, z1 } = ship(L, B, '#1d2738', '#74362b', D, '#7c4136'), a = z1 + 6, b = L * .39, n = 5, step = (b - a) / n; let q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const c = a + (i + .5) * step, l = step - 7; k.box(B * .72, 1.8, l, { p: [0, D + .9, c], c: '#8d9490' }); const bark = ['#6e4a2e', '#7f5a3a', '#5c4029', '#8f6a45'];
    for (let y = 0; y < 5; y++) { const m = 15 - (y % 2); for (let x = 0; x < m; x++) if (y === 4 || x === 0 || x === m - 1) k.cyl(.82, .82, l - r() * 1.4, { p: [(x - (m - 1) / 2) * 1.66, D + 2.6 + y * 1.45, c + (r() - .5) * 1.2], r: [Math.PI / 2, 0, 0], c: bark[(r() * 4) | 0], g: .95 }, 7); } k.box(22, 5.6, l - 2.4, { p: [0, D + 4.8, c], c: '#a88157', g: .95 });
    for (const s of [1, -1]) for (let j = 0; j < 5; j++) k.box(.4, 9, .4, { p: [s * 13.1, D + 4.5, c - l / 2 + 1 + j * (l - 2) / 4], c: '#8d9490' });
    if (i < n - 1) { const z = c + step / 2; k.box(3, 13, 3, { p: [0, D + 6.5, z], c: '#aeb4b2' }); k.box(4.4, 4.4, 4.6, { p: [0, D + 14.6, z], c: '#c3c8c5' }); for (const s of [1, -1]) pole(k, [s * 1.4, D + 13.6, z + 2], [s * .5, D + 24, z + 20], .35, { c: '#d3b13a' }); for (let j = 1; j < 7; j++) k.box(2.8 - j * .25, .2, .2, { p: [0, D + 13.6 + j * 1.5, z + 2 + j * 2.57], c: '#d3b13a' }); pole(k, [0, D + 17, z], [0, D + 24, z + 20], .09, { c: '#333' }, 4); }
  } return k.geo();
}
/** A crude oil tanker riding at anchor. */
export function tanker() {
  const L = 244, B = 42, D = 12, { k, z1 } = ship(L, B, '#1b1d20', '#6b2c25', D, '#8a3a2e'), a = z1 + 6, b = L * .42; for (const x of [-4, -2.6, -1.2, 1.2, 2.6, 4]) k.cyl(.42, .42, b - a, { p: [x, D + 2, (a + b) / 2], r: [Math.PI / 2, 0, 0], c: '#9b4a3b' }, 8); for (let i = 0; i < 14; i++) k.box(11, .5, .5, { p: [0, D + 1.3, a + 5 + i * (b - a - 10) / 13], c: '#7b3428' }); const m = (a + b) / 2;
  for (let i = 0; i < 4; i++) k.cyl(.5, .5, B * .82, { p: [0, D + 2.6, m - 6 + i * 4], r: [0, 0, Math.PI / 2], c: '#a4aaa7' }, 8); for (const s of [1, -1]) { k.cyl(.7, .9, 13, { p: [s * 9, D + 6.5, m], c: W }, 10); pole(k, [s * 9, D + 12.6, m], [s * 9, D + 17, m + 17], .4, { c: W }); for (let i = 0; i < 9; i++) k.cyl(.8, .8, 1.3, { p: [s * 13, D + .8, a + 8 + i * (b - a - 16) / 8], c: '#a34a39' }, 10); } return k.geo();
}
