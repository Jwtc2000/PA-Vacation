/** What stands in the old garage: rental trucks, cars under tarps, boats on trailers, tires, drums, a fuel pump nobody uses, the trusses of the roof. Drawn with a store's own mesh (build.ts). */
import type { Rect } from './art';
import type { Mesh } from './build';
import type { Fixture } from './layout';

type P3 = [number, number, number];
/** Draws x if it is one of these. */
export function garageThing(m: Mesh, x: Fixture, d: [number, number], pic: (n: string) => Rect, dye: P3, ceil: number, text: Rect): boolean {
  const ru = -d[1], rv = d[0], side = x.r % 2 === 1, W = pic('white'), K = pic('black'), M = pic('metal');
  /** t along its length, s toward its front, y up. */
  const P = (t: number, y: number, s: number): number[] => [x.u + ru * t + d[0] * s, y, x.v + rv * t + d[1] * s];
  const B = (t: number, s: number, y: number, l: number, w: number, h: number, q: Rect, k = 1, under = false) => { const p = P(t, 0, s); m.box(p[0], p[2], y, side ? w : l, side ? l : w, h, q, k, undefined, under); };
  const ink = (c: P3) => { m.hue = c; };
  /** A face given by its corners, seen from the side its corners run anticlockwise on. */
  const F = (a: number[], b: number[], c: number[], e: number[], q: Rect, k = 1, k2 = k) => m.quad(a, b, c, e, q, [k, k, k2, k2]);
  /** A wheel standing on its edge, its flat sides to the front and the back. */
  const wheel = (t: number, s: number, r: number, w: number) => { const n = 14, C = (i: number, o: number, q = r) => P(t + Math.cos(i / n * 6.2832) * q, r + Math.sin(i / n * 6.2832) * q, s + o); for (let i = 0; i < n; i++) { for (const [q, a, b] of [[K, r, r * .58], [M, r * .58, 0]] as const) for (const e of [-1, 1]) { const o = e * w / 2 - (q === M ? e * .03 : 0), v = [C(i, o, a), C(i + 1, o, a), C(i + 1, o, b), C(i, o, b)]; if (e < 0) v.reverse(); F(v[0], v[1], v[2], v[3], q, q === K ? 1.1 : .8); } const l = .8 + .3 * Math.sin((i + .5) / n * 6.2832); F(C(i, -w / 2), C(i + 1, -w / 2), C(i + 1, w / 2), C(i, w / 2), K, l); } };
  const k = x.k, L = x.w, D = x.d, H = x.h;
  if (k === 'boxtruck') {
    const c0 = -L / 2, c1 = L / 2 - 1.95, w = D; // the box behind, the cab in front (toward +t)
    ink([1, .98, .92]); B((c0 + c1) / 2, 0, .78, c1 - c0, w, H - .78, W, .98, true); ink([.72, .24, .16]); for (const e of [-1, 1]) { const o = [d[0] * e, d[1] * e] as [number, number], p = P((c0 + c1) / 2, 0, e * (w / 2 + .008)); m.face(p[0], p[2], .95, c1 - c0, .3, o, W, .95); }
    ink([1, 1, 1]); for (const e of [-1, 1]) { const p = P((c0 + c1) / 2, 0, e * (w / 2 + .012)); m.face(p[0], p[2], 1.5, 3.4, .8, [d[0] * e, d[1] * e], text, 1); }
    { const p = P(c0 - .006, 0, 0), o: [number, number] = [-ru, -rv]; ink([.86, .85, .8]); m.face(p[0], p[2], .84, w - .16, H - 1, o, W, .8, .95); ink([1, 1, 1]); for (let i = 1; i < 6; i++) m.face(p[0] - ru * .004, p[2] - rv * .004, .84 + i * (H - 1) / 6, w - .16, .02, o, K, 1.4); }
    B(0, 0, .5, L - .3, .9, .28, K, 1.1, true); const cab = c1 + .1, hood = L / 2 - .85, cw = w - .3; ink([.72, .24, .16]); B((cab + L / 2) / 2, 0, .5, L / 2 - cab, cw, .72, W, .95, true); B((cab + hood) / 2, 0, 1.22, hood - cab, cw, .95, W, 1); // the doors' windows and the windshield
    ink([.3, .36, .4]); for (const e of [-1, 1]) { const p = P((cab + hood) / 2 + .02, 0, e * (cw / 2 + .008)); m.face(p[0], p[2], 1.36, hood - cab - .22, .66, [d[0] * e, d[1] * e], W, .9, 1.4); } { const p = P(hood + .008, 0, 0); m.face(p[0], p[2], 1.34, cw - .2, .7, [ru, rv], W, .9, 1.5); }
    ink([1, 1, 1]); { const p = P(L / 2 + .008, 0, 0); m.face(p[0], p[2], .74, cw - .7, .3, [ru, rv], K, 1.3); for (const e of [-1, 1]) { const q = P(L / 2 + .012, 0, e * (cw / 2 - .2)); m.face(q[0], q[2], .82, .24, .18, [ru, rv], pic('light'), 1); } } B(L / 2 + .03, 0, .46, .12, cw + .06, .2, M, .95, true);
    for (const e of [-1, 1]) { wheel(L / 2 - .85, e * (cw / 2 - .1), .42, .26); wheel(c0 + 1.25, e * (w / 2 - .24), .42, .44); }
  } else if (k === 'shrouded') { // a car under a tarp: its roof and hood show through, the cloth falls to the floor in folds
    const N = 22, prof = (t: number) => { const a = Math.abs(t); return a > .97 ? .55 : t < -.52 ? .66 + .04 * Math.cos(t * 9) : t < -.3 ? .7 + (t + .52) / .22 * .3 : t < .3 ? 1 - .02 * Math.abs(t) : t < .55 ? 1 - (t - .3) / .25 * .24 : .74 - (t - .55) * .18; };
    ink(dye); const row = (i: number) => { const t = i / N * 2 - 1, h = prof(t) * H, z = (i % 2 ? .035 : -.02), w = D / 2; return [P(t * L / 2, 0, -w - z), P(t * L / 2, h * .62, -w * .96), P(t * L / 2, h, -w * .7), P(t * L / 2, h, w * .7), P(t * L / 2, h * .62, w * .96), P(t * L / 2, 0, w + z)]; };
    for (let i = 0; i < N; i++) { const a = row(i), b = row(i + 1), l = i % 2 ? .82 : 1; F(b[0], a[0], a[1], b[1], W, l * .55, l * .8); F(b[1], a[1], a[2], b[2], W, l * .8, l); F(b[2], a[2], a[3], b[3], W, l); F(b[3], a[3], a[4], b[4], W, l, l * .8); F(b[4], a[4], a[5], b[5], W, l * .8, l * .55); }
    for (const e of [0, N]) { const a = row(e), o = a; for (const z of [o, [...o].reverse()]) { F(z[1], z[4], z[3], z[2], W, .85, .95); F(z[0], z[5], z[4], z[1], W, .6, .85); } }
    // the cord that ties it down
    ink([.35, .3, .24]); for (const e of [-1, 1]) for (const t of [-.6, .6]) B(t * L / 2, e * (D / 2 + .01), .3, .03, .03, .02, W, 1, true);
  } else if (k === 'boat') { // a small boat on its trailer, its bow toward +t
    const N = 12, base = .55, sec = (i: number) => { const t = i / N, f = t < .5 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - .5) / .5) ** 2.4)), g = base + .62 + .22 * t * t, w = D / 2 * f; return { T: (t - .5) * L * .9 + .1, w, g, keel: base + .34 * Math.max(0, t - .55) ** 1.5 * 2.6 }; };
    for (let i = 0; i < N; i++) { const a = sec(i), b = sec(i + 1); for (const e of [-1, 1]) { const q = [P(b.T, b.keel, 0), P(a.T, a.keel, 0), P(a.T, a.g, e * a.w), P(b.T, b.g, e * b.w)], z = e < 0 ? q : [q[1], q[0], q[3], q[2]]; ink(dye); F(z[0], z[1], z[2], z[3], W, .6, 1.02); ink([.16, .3, .44]); const o = .006, s = [P(b.T, b.g - .16, e * (b.w * .9 + o)), P(a.T, a.g - .16, e * (a.w * .9 + o)), P(a.T, a.g + .02, e * (a.w + o)), P(b.T, b.g + .02, e * (b.w + o))], y = e < 0 ? s : [s[1], s[0], s[3], s[2]]; F(y[0], y[1], y[2], y[3], W, 1); }
      ink([.62, .66, .66]); F(P(b.T, b.g - .02, -b.w), P(a.T, a.g - .02, -a.w), P(a.T, a.g - .02, a.w), P(b.T, b.g - .02, b.w), W, .9); }
    { const a = sec(0); ink(dye); F(P(a.T, a.g, -a.w), P(a.T, a.keel, 0), P(a.T, a.keel, 0), P(a.T, a.g, a.w), W, .8); F(P(a.T, a.g, a.w), P(a.T, a.keel, 0), P(a.T, a.keel, 0), P(a.T, a.g, -a.w), W, .8); }
    ink([.25, .3, .33]); { const a = P(.5, 1.75, -D * .32), b = P(.5, 1.75, D * .32), c = P(.85, 1.3, D * .36), e = P(.85, 1.3, -D * .36); F(e, c, b, a, W, 1.3); F(c, e, a, b, W, 1); } ink([.2, .2, .22]); B(-L * .45 - .12, 0, 1.0, .34, .38, .62, W, 1, true); B(-L * .45 - .1, 0, .5, .12, .12, .5, W, 1);
    ink([1, 1, 1]); for (const e of [-1, 1]) { B(0, e * D * .28, .4, L * .86, .07, .08, M, .7, true); wheel(-L * .12, e * (D / 2 - .1), .28, .2); } B(L * .46, 0, .4, L * .1, .07, .08, M, .7, true); B(L * .47, 0, 0, .06, .06, .42, M, .7);
  } else if (k === 'tires') { const n = Math.floor(L / .7), h = Math.floor(H / .22); for (let i = 0; i < n; i++) { const t = ((i + .5) / n - .5) * L, c = h - (i * 7 % 3); for (let j = 0; j < c; j++) { const p = P(t + ((i * 5 + j * 3) % 4 - 1.5) * .015, 0, ((i + j) % 3 - 1) * .015); m.tube(p[0], p[2], j * .22 + .01, .3, .33, .1, K, 1.35, 14); m.tube(p[0], p[2], j * .22 + .11, .33, .3, .1, K, 1.15, 14); } const p = P(t, 0, 0); m.tube(p[0], p[2], c * .22 - .012, .17, .17, .016, K, .5, 12); } }
  else if (k === 'drum') { ink(dye); m.tube(x.u, x.v, 0, .28, .28, H, W, 1, 14); ink([dye[0] * .8, dye[1] * .8, dye[2] * .8]); for (const y of [.28, .58]) m.tube(x.u, x.v, y, .295, .295, .03, W, 1.05, 14); ink([1, 1, 1]); m.tube(x.u + .12, x.v, H, .03, .03, .02, M, 1, 8); }
  else if (k === 'pump') { ink([.7, .16, .12]); B(0, 0, 0, L - .06, D - .06, .12, W, .6); B(0, 0, .12, L, D, 1.3, W, 1); ink([.95, .93, .86]); B(0, 0, 1.42, L * .9, D * .9, .14, W, 1); const p = P(0, 0, D / 2 + .008); m.face(p[0], p[2], .84, L * .74, .42, d, W, 1); ink([.12, .12, .13]); for (const y of [.92, 1.08]) m.face(p[0] + d[0] * .004, p[2] + d[1] * .004, y, L * .5, .09, d, W, 1); m.tube(...(P(0, 0, 0).filter((_, i) => i !== 1) as [number, number]), 1.56, .05, .05, .06, W, 1); m.glows = true; ink([1, .97, .86]); const g = P(0, 0, 0); m.tube(g[0], g[2], 1.62, .12, .19, .12, W, .95, 14); m.tube(g[0], g[2], 1.74, .19, .1, .13, W, 1.05, 14); m.glows = false; ink([.1, .1, .11]); B(L / 2 + .02, .02, .5, .04, .05, .75, W, 1, true); }
  else if (k === 'truss') { // a top and a bottom chord with posts and braces between, across the room
    ink(dye); B(0, 0, x.y!, L, D, .2, W, .95, true); const top = Math.min(ceil - .02, x.y! + H), n = Math.round(L / 2.4), y0 = x.y! + .2; B(0, 0, top - .16, L, D, .16, W, .8, true); for (let i = 0; i <= n; i++) { const t = (i / n - .5) * (L - .2); B(t, 0, y0, .12, D * .8, top - .16 - y0, W, .85); if (i < n) { const u = ((i + (i % 2 ? 1 : 0)) / n - .5) * (L - .2), v = ((i + (i % 2 ? 0 : 1)) / n - .5) * (L - .2); for (const e of [-1, 1]) { const a = P(u, y0, e * .05), b = P(v, top - .16, e * .05), w = .07, up = (q: number[], z: number) => [q[0], q[1] + z, q[2]]; const q = (v > u) === (e > 0) ? [a, b, up(b, -w * 2), up(a, w * 2)] : [b, a, up(a, w * 2), up(b, -w * 2)]; F(q[0], q[1], q[2], q[3], W, .75); F(q[1], q[0], q[3], q[2], W, .75); } } }
  } else return false;
  ink([1, 1, 1]); return true;
}
