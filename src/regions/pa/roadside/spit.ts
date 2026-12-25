/** What stands along Ediz Hook Road, each modelled from street photos: the rowing club's boathouse, a white shed, the radio site. Metres, base at 0, front (the road side) toward +z, which leaves +x to the west. */
import type { Kit } from '../../../world/kit';
import { hash } from '../../../world/types';
import { pole, quad } from '../fleet/hull';
import type { Model, P3 } from './things';

const CONC = { c: '#8f8d86', g: .95 }, STEEL = { c: '#8f9799', m: .4, g: .55 }, DARK = { c: '#26292a', g: .7 };
/** An upright wall from a to b with ribs every so often. The outside is on the right of the way from a to b, seen from above with z down. */
function ribbed(k: Kit, a: [number, number], b: [number, number], y0: number, ya: number, yb: number, c: string, rib: string, step: number, out = .035) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, P = (t: number, y: number, o = 0): P3 => [a[0] + dx * t + nx * o, y, a[1] + dz * t + nz * o];
  quad(k, P(1, y0), P(0, y0), P(0, ya), P(1, yb), { c, g: .85 }); quad(k, P(0, y0), P(1, y0), P(1, yb), P(0, ya), { c, g: .85 });
  for (let i = 0, n = Math.max(1, Math.round(L / step)); i < n; i++) { const t = (i + .5) / n, h = ya + (yb - ya) * t; k.box(step * .42, h - y0, out * 2, { p: P(t, (y0 + h) / 2), r: [0, Math.atan2(-dz, dx), 0], c: rib, g: .85 }); }
}
/** A flat roof that slopes one way (along z), with a dark edge. */
function lid(k: Kit, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, c: string, edge: string) {
  const L = Math.hypot(z1 - z0, y1 - y0), r: P3 = [-Math.atan2(y1 - y0, z1 - z0), 0, 0], p: P3 = [(x0 + x1) / 2, (y0 + y1) / 2 + .06, (z0 + z1) / 2]; k.box(x1 - x0, .12, L, { p, r, c: edge, g: .85 }); k.box(x1 - x0 - .1, .02, L - .1, { p: [p[0], p[1] + .065, p[2]], r, c, g: .9 });
}
export const SPIT: Record<string, Model> = {
  /** The boathouse: brown ribbed boards, one slope down to the harbour, a pale roll-up door at its west end and a concrete ramp with a slatted rail. */
  boathouse: { far: true, make: k => {
    const C = '#5d4030', R = '#4e3427', F = .1, S = [13, -12.4, -5.2, 1], N = [11, -12.4, 1, 5.2], top = (z: number) => 3.35 + (z + 5.2) / 10.4 * 1.05;
    k.box(25, .5, 10.2, { p: [.3, F - .2, 0], ...CONC });
    ribbed(k, [N[0], N[3]], [N[1], N[3]], F, top(5.2), top(5.2), C, R, .3); ribbed(k, [N[1], 5.2], [N[1], -5.2], F, top(5.2), top(-5.2), C, R, .3); ribbed(k, [S[1], -5.2], [S[0], -5.2], F, top(-5.2), top(-5.2), C, R, .3);
    ribbed(k, [S[0], -5.2], [S[0], 1], F, top(-5.2), top(1), C, R, .3); ribbed(k, [S[0], 1], [N[0], 1], F, top(1), top(1), C, R, .3); ribbed(k, [N[0], 1], [N[0], 5.2], F, top(1), top(5.2), C, R, .3);
    lid(k, S[1] - .25, S[0] + .3, -5.5, 1, top(-5.5), top(1), '#5d5a54', '#33251c'); lid(k, N[1] - .25, N[0] + .3, 1, 5.5, top(1), top(5.5), '#5d5a54', '#33251c');
    // the west end: the roll-up door in its frame, a board with a picture of water
    k.box(.12, 3, 2.9, { p: [N[0] + .06, 1.5, 3], c: '#3b251a', g: .9 }); k.box(.1, 2.75, 2.55, { p: [N[0] + .1, 1.45, 3], c: '#a9b6bd', g: .6 }); for (let i = 1; i < 9; i++) k.box(.02, .03, 2.55, { p: [N[0] + .155, .1 + i * .3, 3], c: '#93a1a9', g: .6 });
    k.box(.05, .5, 1.2, { p: [S[0] + .07, 2.1, -1.2], c: '#a7b3a6', g: .7 }); k.box(.05, .16, 1.2, { p: [S[0] + .08, 1.95, -1.2], c: '#7d9a94', g: .7 });
    // the road side: a grey door, a white notice board, lamps on the roof
    k.box(.95, 2.05, .1, { p: [2.2, F + 1.02, 5.26], c: '#6d6a66', g: .7 }); k.box(1.1, 1.05, .08, { p: [8.2, 1.65, 5.26], c: '#c9ccc9', g: .7 }); k.box(.9, .8, .02, { p: [8.2, 1.65, 5.31], c: '#a8b4b4', g: .7 });
    for (const [x, z, h] of [[-2, 4.4, 1.7], [4.4, 4.2, 1.9], [10, 3.8, 1.5]] as const) { k.cyl(.03, .03, h, { p: [x, top(z) + h / 2, z], ...STEEL }, 6); k.box(.34, .2, .22, { p: [x + .08, top(z) + h, z + .06], r: [.5, .4, 0], c: '#5e6669', g: .5 }); }
    // the ramp: a slab that falls away to the west, a slatted rail along its harbour half
    k.box(8.5, .5, 5.2, { p: [16.8, -.18, 2.3], r: [0, 0, -.045], c: '#a5a29b', g: .95 }); for (let i = 0; i < 6; i++) k.box(6.4, .13, .05, { p: [16.4, .25 + i * .21 + .12, -.6], r: [0, 0, -.04], c: '#4a2d20', g: .9 }); for (let i = 0; i < 6; i++) k.box(.1, 1.5, .1, { p: [13.4 + i * 1.2, .72 - i * .05, -.68], c: '#402619', g: .9 });
    // a yellow saw-horse beside the corner
    for (const e of [-.9, .9]) for (const s of [-1, 1]) k.box(.09, 1, .05, { p: [12.4 + e, .45, 7 + s * .22], r: [s * .42, 0, 0], c: '#c79a1d', g: .7 }); k.box(2.2, .16, .06, { p: [12.4, .86, 7], c: '#c79a1d', g: .7 });
  }, solid: () => [[.3, 2, -2.1, 12.7, 2, 3.1], [-.7, 2.2, 3.1, 11.7, 2.2, 2.1], [16.4, .8, -.6, 3.3, .8, .1]] },
  /** The white shed: ribbed sheet, its roof rising to the harbour, one dark window in the west end, grey boards toward the road. */
  shoreshed: { make: k => {
    const X = 8, Z = 3.4, lo = 2.75, hi = 3.2, W = '#d2d4d1', R = '#bfc2c0'; k.box(X * 2 + .1, .5, Z * 2 + .1, { p: [0, 0, 0], c: '#b3b3ae', g: .95 });
    ribbed(k, [X, Z], [-X, Z], .2, lo, lo, '#9aa0a2', '#90979a', .5); ribbed(k, [-X, Z], [-X, -Z], .2, lo, hi, W, R, .28); ribbed(k, [-X, -Z], [X, -Z], .2, hi, hi, W, R, .28); ribbed(k, [X, -Z], [X, Z], .2, hi, lo, W, R, .28);
    k.box(X * 2, .5, .06, { p: [0, lo - .75, Z + .05], c: '#c5c8c6', g: .8 }); k.box(.06, .95, 1.1, { p: [X + .05, 1.75, 1.7], c: '#c9ccca', g: .7 }); k.box(.05, .8, .95, { p: [X + .07, 1.75, 1.7], c: '#23292c', g: .25 }); k.box(.03, .05, .95, { p: [X + .1, 1.75, 1.7], c: '#8d9294', g: .6 });
    k.box(.5, 1.3, .1, { p: [-5.4, .85, Z + .06], c: '#2b3033', g: .7 }); k.cyl(.17, .17, .5, { p: [X - .8, 1.2, Z + .3], c: '#dadcd9', g: .5 }, 12); k.box(.22, .1, .1, { p: [X + .1, 2.55, .6], ...DARK }); lid(k, -X - .3, X + .45, -Z - .45, Z + .3, hi + .06, lo - .02, '#77766f', '#6a655b');
  }, solid: () => [[0, 1.5, 0, 8.05, 1.5, 3.5]] },
  /** Two block huts set together, flat roofs with a rim of upright aerials, two blue-grey doors to the east. */
  radiohut: { make: k => {
    const C = '#9d968b'; k.box(9.4, 3, 5.4, { p: [.3, 1.5, 0], c: C, g: .95 }); k.box(9.6, .16, 5.6, { p: [.3, 3.02, 0], c: '#6f6a62', g: .9 }); for (let y = .4; y < 3; y += .4) k.box(9.43, .012, 5.43, { p: [.3, y, 0], c: '#8b8479', g: .95 });
    for (const [z, w] of [[-1.3, 1], [1.4, 1.1]]) { k.box(.08, 2.15, w, { p: [-4.42, 1.1, z], c: '#46606f', g: .6 }); k.box(.03, .3, .3, { p: [-4.47, 1.6, z], r: [.785, 0, 0], c: '#c9a227', g: .6 }); }
    k.box(1.2, 2.1, .06, { p: [-2.6, 1.05, 2.73], c: '#4d6473', g: .6 }); k.box(1, .7, .8, { p: [5.5, .35, 1], c: '#59625f', g: .6 });
    const rim = (x: number, z: number, n: number, dx: number, dz: number) => { const e = (n - 1) / 2; for (const y of [.5, 1.3]) pole(k, [x - dx * e * 1.1, 3 + y, z - dz * e * 1.1], [x + dx * e * 1.1, 3 + y, z + dz * e * 1.1], .035, STEEL, 5); for (let i = 0; i < n; i++) { const X = x + dx * (i - e), Z = z + dz * (i - e), h = 1.5 + hash(i, n) * .5; k.cyl(.03, .03, 1.9, { p: [X, 3.9, Z], ...STEEL }, 5); k.box(.24, h, .16, { p: [X + dz * .14, 3.95, Z + dx * .14], c: '#b9bcb8', g: .5 }); } };
    rim(3.6, 2.4, 4, .75, 0); rim(-2.2, 2.4, 5, .7, 0); rim(4.6, -1.4, 4, 0, .8); rim(-1.6, -2.4, 5, .8, 0); for (const [x, z] of [[-.3, .3], [1, -.6]]) for (let i = 0; i < 3; i++) { const a = i * 2.1; pole(k, [x + Math.cos(a) * .8, 3.05, z + Math.sin(a) * .8], [x, 5, z], .03, STEEL, 4); }
  }, solid: () => [[.3, 1.5, 0, 4.7, 1.5, 2.7]] },
  /** The three-sided lattice tower, with a dish, a few whips and panels low down. n: height. */
  radiotower: { far: true, make: (k, [h = 33]) => {
    const r = .62, c = { c: '#9aa1a3', m: .35, g: .55 }, P = (i: number, y: number): P3 => [Math.cos(i * 2.0944) * r, y, Math.sin(i * 2.0944) * r]; k.cyl(1.1, 1.2, .5, { p: [0, .1, 0], ...CONC }, 12);
    for (let i = 0; i < 3; i++) { pole(k, P(i, 0), P(i, h), .045, c, 5); for (let y = 0, j = 0; y < h - .5; y += 1.05, j++) pole(k, P(i + (j % 2), y), P(i + 1 - (j % 2), Math.min(h, y + 1.05)), .022, c, 3); for (let y = 6; y < h; y += 6) pole(k, P(i, y), P(i + 1, y), .025, c, 3); }
    k.cyl(.02, .03, 4, { p: [0, h + 2, 0], ...c }, 5); k.cyl(.45, .3, .3, { p: [.95, 9.4, .2], r: [0, 0, 1.4], c: '#8b9294', g: .6 }, 16); for (const y of [15, 21, 27]) { pole(k, P(0, y), [r + .8, y, 0], .025, c, 4); k.cyl(.03, .03, 3, { p: [r + .8, y + .9, 0], c: '#c3c6c3', g: .5 }, 5); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047; k.box(.26, 1.7, .14, { p: [Math.cos(a) * 1.25, 4.6 + (i % 2) * .5, Math.sin(a) * 1.25], r: [0, -a + 1.57, 0], c: '#b9bcb8', g: .5 }); pole(k, [Math.cos(a) * .5, 4.6, Math.sin(a) * .5], [Math.cos(a) * 1.2, 4.6, Math.sin(a) * 1.2], .03, c, 4); }
    k.box(.5, 7, .14, { p: [.2, 3.5, .75], c: '#adb1b0', g: .6 });
  }, solid: ([h = 33]) => [[0, h / 2, 0, .7, h / 2, .7]] },
  /** A concrete bar that parts two parking places. It lies along x. */
  bar: { make: k => { k.box(.2, .17, 2.1, { p: [0, .07, 0], c: '#a19d92', g: .95 }); k.box(.13, .03, 2.05, { p: [0, .165, 0], c: '#aeaaa0', g: .95 }); } },
  /** A white marker stick, leaning. n: height, how far. */
  stick: { make: (k, [h = 3.2, a = .2]) => pole(k, [0, 0, 0], [0, h, h * a], .045, { c: '#d3d5d2', g: .6 }, 7) },
  /** The lattice leg under the mill's covered bridge, on two yellow concrete feet. n: height. */
  bridgeleg: { far: true, make: (k, [h = 9]) => {
    const c = { c: '#b1b2a9', g: .7 }, y = { c: '#a08c52', g: .9 }, W = (t: number) => 1.55 - .75 * t, P = (sx: number, sz: number, t: number): P3 => [sx * W(t), .7 + (h - .7) * t, sz * W(t) * .8]; for (const s of [-1, 1]) k.rbox(4.4, 1.3, .95, .08, { p: [0, .25, s * 1.3], ...y });
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], n = 7; for (const [a, b] of C) { pole(k, P(a, b, 0), P(a, b, .22), .1, y, 4); pole(k, P(a, b, .22), P(a, b, 1), .1, c, 4); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const [a, b] = C[j], [d, e] = C[(j + 1) % 4], o = i < 1 ? y : c; pole(k, P(a, b, i / n), P(d, e, i / n), .05, o, 4); pole(k, P(a, b, i / n), P(d, e, (i + 1) / n), .045, o, 4); if (j % 2) pole(k, P(d, e, i / n), P(a, b, (i + 1) / n), .045, o, 4); }
  }, solid: ([h = 9]) => [[0, h / 2, 0, 1.8, h / 2, 1.6]] },
  /** Grey steel beams stacked between two bright red frames. n: length. */
  beams: { make: (k, [l = 5]) => { const S = { c: '#7b8588', g: .6, m: .3 }; for (let i = 0; i < 3; i++) for (const z of [-.6, .6]) { const y = .35 + i * .72; k.box(l, .3, .05, { p: [0, y, z], ...S }); for (const e of [-.15, .15]) k.box(l, .04, .24, { p: [0, y + e, z], ...S }); } for (const x of [-l / 2, l / 2]) { for (const z of [-.85, 0, .85]) k.box(.16, 2.2, .3, { p: [x, 1.1, z], c: '#b3271f', g: .6 }); for (const y of [.25, 1, 1.75]) k.box(.12, .22, 1.9, { p: [x, y, 0], c: '#b3271f', g: .6 }); } }, solid: ([l = 5]) => [[0, 1.1, 0, l / 2 + .1, 1.1, .95]] },
  /** A steel waste container, wider at the top. n: width, height, depth. */
  skip: { make: (k, [w = 6, h = 2.3, d = 2.3], t) => { const c = t.c ?? '#1d2022', o = { c, g: .7, m: .1 }; k.box(w, h, d, { p: [0, h / 2 + .12, 0], ...o }); k.box(w + .14, .14, d + .14, { p: [0, h + .1, 0], ...o }); for (let i = 0; i <= w / .75; i++) for (const s of [-1, 1]) k.box(.09, h - .1, .1, { p: [-w / 2 + .05 + i * .75, h / 2 + .1, s * (d / 2 + .03)], ...o }); k.box(w - .1, .05, d - .1, { p: [0, h + .13, 0], c: '#0f1112', g: .9 }); }, solid: ([w = 6, h = 2.3, d = 2.3]) => [[0, h / 2, 0, w / 2, h / 2, d / 2]] },
  /** A plump yellow tub that keeps trucks off a corner. */
  tub: { make: k => { k.lathe([[.6, 0], [.62, .1], [.55, 1], [.6, 1.06], [.6, 1.16], [0, 1.16]], { c: '#cfb01c', g: .55 }, 24); }, solid: () => [[0, .6, 0, .6, .6, .6]] },
  /** A road cone. */
  cone: { make: k => { k.box(.4, .04, .4, { p: [0, .02, 0], c: '#a93416', g: .7 }); k.lathe([[.15, .04], [.03, .78], [0, .78]], { c: '#c23c18', g: .6 }, 14); for (const [y, r] of [[.42, .095], [.58, .068]]) k.cyl(r - .012, r + .012, .11, { p: [0, y, 0], c: '#dfe0dc', g: .5 }, 14); } },
  /** A folding board, orange, that stands on the road's edge. */
  aframe: { make: (k, _, t) => { for (const s of [-1, 1]) k.box(.62, 1.1, .03, { p: [0, .53, s * .2], r: [-s * .33, 0, 0], c: t.c ?? '#c98a1c', g: .7 }); k.box(.42, .06, .02, { p: [0, .72, .16], r: [-.33, 0, 0], c: '#1c1d1e' }); k.box(.36, .06, .02, { p: [0, .56, .215], r: [-.33, 0, 0], c: '#1c1d1e' }); } },
  /** A striped board, yellow and black, on the end of a wall. n: width, height. */
  stripes: { make: (k, [w = 5, h = 2.4]) => { k.box(w, h, .1, { p: [0, h / 2, 0], c: '#1d1f20', g: .8 }); const n = Math.round(w / .9); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .1) * w / n, q = .42, l = Math.min(.5 * h, w / 2 - x - q); if (l < .1) continue; quad(k, [x, .05, .06], [x + q, .05, .06], [x + q + l, h - .05, .06], [x + l, h - .05, .06], { c: '#b98f1f', g: .7 }); } }, solid: ([w = 5, h = 2.4]) => [[0, h / 2, 0, w / 2, h / 2, .1]] },
  /** Two rows of small white buttons across a lane, in place of a painted stop line. n: how long. */
  buttons: { make: (k, [l = 3.4]) => { for (let i = 0; i < l / .22; i++) for (const z of [-.13, .13]) k.cyl(.045, .055, .025, { p: [-l / 2 + i * .22 + (z > 0 ? .11 : 0), .02, z], c: '#dcdcd6', g: .4 }, 8); } },
  /** A round mirror and two flashing yellow lamps beside the signs at the loading door. */
  mirror: { make: k => { k.cyl(.05, .05, 3.6, { p: [0, 1.8, -.1], ...STEEL }, 7); k.cyl(.52, .52, .06, { p: [-.35, 3.55, .1], r: [Math.PI / 2, 0, 0], c: '#c3cdd2', g: .1, m: .6 }, 28); k.tor(.52, .035, { p: [-.35, 3.55, .13], c: '#8c9396', g: .5 }); for (const [x, on] of [[.85, 1], [-1.05, 0]]) { k.rbox(.34, .34, .26, .04, { p: [x, 2.35, 0], c: '#c08a12', g: .6 }); k.cyl(.12, .12, .04, { p: [x, 2.35, .15], r: [Math.PI / 2, 0, 0], c: on ? '#ffd76a' : '#6a5520', ...(on ? { e: 5 } : {}) }, 16); } k.box(2, .05, .05, { p: [-.1, 2.35, -.1], ...STEEL }); } },
  /** The yellow four-way light that hangs over the crossing, on its cable. n: how far the cable runs to either side. */
  beacon: { make: (k, [a = 10, b = 12]) => { pole(k, [-a, .9, 0], [0, .35, 0], .012, DARK, 4); pole(k, [0, .35, 0], [b, .9, 0], .012, DARK, 4); k.box(.3, .34, .3, { p: [0, 0, 0], c: '#b98412', g: .6 }); k.box(.1, .3, .1, { p: [0, .28, 0], c: '#8c8f8f' }); for (let i = 0; i < 4; i++) { const r = i * Math.PI / 2, x = Math.sin(r), z = Math.cos(r); k.cyl(.11, .11, .03, { p: [x * .17, 0, z * .17], r: [Math.PI / 2, 0, r], c: '#b3221c', e: i % 2 ? 0 : 3 }, 14); k.box(.28, .03, .26, { p: [x * .28, .15, z * .28], r: [0, r, 0], c: '#b98412', g: .6 }); } } },
  /** Two timber poles with cross-braces and a beam that carry the mill's own power lines. n: height, half the distance between them. */
  hframe: { far: true, make: (k, [h = 17, w = 2.3]) => { const c = { c: '#5c564d', g: .95 }; for (const s of [-1, 1]) k.cyl(.17, .24, h, { p: [s * w, h / 2, 0], ...c }, 9); k.box(w * 2 + 3.2, .28, .16, { p: [0, h - 1.6, .16], ...c }); pole(k, [-w, h - 4, 0], [w, h - 8.5, 0], .07, c, 5); pole(k, [w, h - 4, 0], [-w, h - 8.5, 0], .07, c, 5); for (const x of [-w - 1.4, 0, w + 1.4]) k.cyl(.07, .07, .9, { p: [x, h - 2.2, .16], c: '#7c5a45', g: .4 }, 7); }, solid: ([h = 17, w = 2.3]) => [[-w, h / 2, 0, .22, h / 2, .22], [w, h / 2, 0, .22, h / 2, .22]] },
  /** A plain white semi-trailer standing on its legs. n: length. */
  trailer: { make: (k, [l = 13], t) => { k.box(l, 2.75, 2.5, { p: [0, 2.55, 0], c: t.c ?? '#cfd1ce', g: .5 }); for (let i = 1; i < l / 1.2; i++) for (const s of [-1, 1]) k.box(.04, 2.6, .02, { p: [-l / 2 + i * 1.2, 2.55, s * 1.26], c: '#b4b7b5', g: .5 }); k.box(l, .18, 1, { p: [0, 1.08, 0], c: '#33373a', g: .7 }); for (const x of [l / 2 - 1.6, l / 2 - 2.9]) for (const z of [-1.05, 1.05]) k.cyl(.5, .5, .3, { p: [x, .5, z], r: [Math.PI / 2, 0, 0], c: '#191a1b', g: .9 }, 16); for (const z of [-.7, .7]) k.box(.12, 1.1, .12, { p: [-l / 2 + 2.6, .55, z], c: '#4a4f52' }); }, solid: ([l = 13]) => [[0, 2, 0, l / 2, 2, 1.25]] },
  /** The flat roof of a small public building, with a deep coloured edge. n: width, depth, height above the ground. */
  lid: { make: (k, [w = 8, d = 7, h = 3], t) => { k.box(w, .34, d, { p: [0, h + .17, 0], c: t.c ?? '#1f3f7a', g: .6 }); k.box(w - .3, .05, d - .3, { p: [0, h + .36, 0], c: '#8f918e', g: .95 }); for (const [x, z, y] of [[-1.6, .6, .5], [1.4, -.8, .8]]) k.cyl(.06, .06, y, { p: [x, h + .34 + y / 2, z], c: '#3b3f40' }, 7); } },
  /** Yellow steel steps with rails up to a dock. */
  dockstair: { make: k => { const Y = { c: '#c2a224', g: .6 }; for (let i = 0; i < 5; i++) k.box(1.1, .05, .28, { p: [0, .22 + i * .24, .6 - i * .28], ...Y }); for (const s of [-1, 1]) { pole(k, [s * .55, .1, .75], [s * .55, 1.25, -.65], .035, Y, 4); for (const [y0, z] of [[.1, .75], [1.2, -.6]]) pole(k, [s * .55, y0, z], [s * .55, y0 + 1, z], .03, Y, 4); for (const h of [.5, 1]) pole(k, [s * .55, .1 + h, .75], [s * .55, 1.2 + h, -.6], .03, Y, 4); } } },
};
