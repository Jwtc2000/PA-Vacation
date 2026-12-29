/** What stands beside Mount Angeles Road and the start of Hurricane Ridge Road, modelled from street photos: the park's entrance sign between split logs, a message board on a trailer, a striped gate, an empty sign frame,
 *  a red-barked madrona and gray dead trees. Metres, base at 0, front toward +z. */
import * as THREE from 'three';
import type { Kit } from '../../../world/kit';
import { hash } from '../../../world/types';
import { pole } from '../fleet/hull';
import { faced, skin, type P6 } from './east101';
import type { Piece } from './plan';
import { rig } from './runs';
import type { Model } from './things';

type P3 = [number, number, number];
const LOG = ['#7d705a', '#867862', '#6f644f'], BROWN = { c: '#4a3428', g: .85 }, ORANGE = { c: '#b8481c', g: .55, m: .2 }, BLACK = { c: '#141617', g: .6 };
/** A thick upright log with its top edge taken off. */
function stump(k: Kit, x: number, z: number, r: number, h: number, i: number) { k.lathe([[r * 1.04, -.2], [r, h * .5], [r * .98, h - r * .35], [r * .7, h], [0, h + .01]], { p: [x, 0, z], c: LOG[i % 3], g: .95 }, 14); k.cyl(r * .66, r * .66, .015, { p: [x, h + .01, z], c: '#93866b', g: .95 }, 14); }
/** A crooked tube through some places, thinner from one to the next. */
function limb(k: Kit, p: P3[], r0: number, r1: number, c: (t: number) => string) { const n = p.length - 1; for (let i = 0; i < n; i++) { const r = r0 + (r1 - r0) * i / n; pole(k, p[i], p[i + 1], r, { c: c(i / n), g: .85 }, r > .1 ? 9 : 5); k.sph(r * 1.01, { p: p[i + 1], c: c(i / n), g: .85 }, r > .1 ? 9 : 5); } }
export const ANGELES: Record<string, Model> = {
  /** The national park's sign: a dark board held between thick upright logs of different heights, on a low bed of pale cobbles. The words are a board of the plan. n: how large. */
  parkgate: { far: true, make: (k, [m = 1]) => {
    const P = (x: number, y: number, z: number): P3 => [x * m, y * m, z * m]; k.box(2.86 * m, 1.62 * m, .1, { p: P(-.35, 1.36, .02), c: '#2d2422', g: .8 });
    ([[-1.98, .06, .24, 2.02], [-2.3, .16, .25, 1.5], [-2.22, .42, .26, .98], [1.22, -.16, .25, 2.24], [1.56, .04, .3, 2.62], [2.12, .12, .29, 1.72], [1.02, .3, .2, .56], [2.02, .45, .26, .9]] as const).forEach(([x, z, r, h], i) => stump(k, x * m, z * m, r * m, h * m, i));
    k.rbox(6.3 * m, .5, 2.4 * m, .2, { p: P(0, .02, .25), c: '#77746b', g: .97 });
    for (let i = 0; i < 190; i++) { const f = (j: number) => hash(i, j), side = i % 5, u = f(1) * 2 - 1, [x, z] = side < 2 ? [u * 3.12, 1.45] : side < 3 ? [u * 3.12, -.95] : side < 4 ? [Math.sign(u) * 3.12, .25 + (f(2) - .5) * 2.3] : [u * 3, .25 + (f(2) - .5) * 2.2], r = (.09 + .09 * f(3)) * m, g = Math.round(120 + 55 * f(4)); k.sph(r, { p: P(x, side === 4 ? .27 : .04 + .24 * f(5), z), s: [1.25, .75, 1], r: [0, f(6) * 3, 0], c: `rgb(${g},${g - 3},${g - 12})`, g: .95 }, 6); }
  }, solid: ([m = 1]) => [[-.2 * m, 1.1 * m, .05, 2.5 * m, 1.1 * m, .3], [0, .13, .25 * m, 3.2 * m, .14, 1.2 * m]] },
  /** A board for lit messages, dark, on an orange trailer with two wheels and its legs down. */
  msgtrailer: { make: k => {
    const Y = 1.62; k.box(2.62, 1.62, .16, { p: [0, Y, 0], r: [-.04, 0, 0], c: '#0f1112', g: .35 }); k.box(2.7, .05, .2, { p: [0, Y + .83, 0], c: '#8c9294', m: .5, g: .5 }); k.box(2.7, .05, .2, { p: [0, Y - .83, 0], c: '#8c9294', m: .5, g: .5 }); for (const e of [-1, 1]) k.box(.05, 1.7, .2, { p: [e * 1.33, Y, 0], c: '#8c9294', m: .5, g: .5 });
    k.box(.3, .06, .16, { p: [-.05, Y + .9, 0], ...ORANGE }); k.box(.14, .5, .14, { p: [0, .66, -.02], ...ORANGE }); for (const z of [-.42, .42]) k.box(2.4, .1, .09, { p: [0, .47, z], ...ORANGE }); for (const x of [-1.15, 0, 1.15]) k.box(.09, .1, .9, { p: [x, .47, 0], ...ORANGE }); k.box(.6, .28, .5, { p: [.62, .62, -.1], ...ORANGE }); k.box(.4, .24, .4, { p: [-.72, .6, -.1], c: '#2d3033', g: .7 });
    for (const z of [-.62, .62]) { k.cyl(.33, .33, .2, { p: [-.25, .33, z], r: [Math.PI / 2, 0, 0], ...BLACK }, 18); k.cyl(.17, .17, .21, { p: [-.25, .33, z], r: [Math.PI / 2, 0, 0], c: '#a9aeae', m: .5, g: .45 }, 12); k.rbox(.86, .04, .24, .02, { p: [-.25, .72, z], ...ORANGE }); }
    for (const x of [-1.3, 1.3]) for (const z of [-.45, .45]) { k.box(.06, .72, .06, { p: [x, .36, z], ...BLACK }); k.box(.18, .03, .18, { p: [x, .02, z], ...BLACK }); } pole(k, [1.2, .47, 0], [2.3, .42, 0], .045, ORANGE);
  }, solid: () => [[0, .9, 0, 1.35, .9, .5], [0, 2, 0, 1.35, .5, .12]] },
  /** A road gate of steel tube in red and white bands, with two striped plates, between two brown posts. n: width. */
  stripegate: { make: (k, [w = 4.6]) => {
    const R = { c: '#a32a22', g: .6 }, W = { c: '#d3d3cc', g: .6 }, tube = (a: P3, b: P3) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / .4)), at = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0]; for (let i = 0; i < n; i++) pole(k, at(i / n), at((i + 1) / n), .045, i % 2 ? W : R, 7); };
    for (const e of [-1, 1]) k.box(.2, 1.35, .2, { p: [e * (w / 2 + .1), .67, 0], ...BROWN }); const x0 = -w / 2 + .14, x1 = w / 2 - .1; tube([x0, 1, 0], [x1, 1.16, 0]); tube([x0, .28, 0], [x1 - .75, .26, 0]); tube([x0, .28, 0], [x0, 1, 0]); tube([x1 - .75, .26, 0], [x1, 1.16, 0]);
    for (const x of [-w * .2, w * .14]) { k.box(.86, .36, .02, { p: [x, .7, .06], ...W }); k.box(.05, .8, .03, { p: [x, .68, .03], ...W }); const v: number[] = [], N = [0, 0, 1]; for (let i = -2; i < 7; i++) { const a = -.43 + i * .17, q = [[a, -.18], [a + .085, -.18], [a + .085 + .22, .18], [a + .22, .18]].map(([u, y]): [number, number] => [Math.max(-.43, Math.min(.43, u)), y]); for (const j of [0, 1, 2, 0, 2, 3]) v.push(x + q[j][0], .7 + q[j][1], .075, ...N); } faced(k, v, '#a32a22'); }
  }, solid: ([w = 4.6]) => [[0, .65, 0, w / 2 + .2, .65, .1]] },
  /** The frame of a sign that has none in it: two square posts, a beam over them and a rail between. n: height, half the distance between the posts. */
  signframe: { make: (k, [h = 2.95, s = .74]) => { for (const e of [-1, 1]) k.box(.17, h, .17, { p: [e * s, h / 2, 0], ...BROWN }); k.box(s * 2 + .5, .2, .2, { p: [0, h + .1, 0], c: '#503a2d', g: .85 }); k.box(s * 2, .15, .1, { p: [0, h * .64, 0], ...BROWN }); }, solid: ([h = 2.95, s = .74]) => [[-s, h / 2, 0, .1, h / 2, .1], [s, h / 2, 0, .1, h / 2, .1]] },
  /** A madrona: two smooth trunks, gray at the foot and red above, that lean apart, and thin clouds of leaves at their ends. n: height. */
  madrona: { far: true, make: (k, [h = 14], t) => {
    const s = h / 14, bark = (q: number) => q < .3 ? '#5f574d' : q < .6 ? '#6b4a38' : '#7a4833', tips: P3[] = [], S = (p: P3[]) => p.map((q): P3 => [q[0] * s, q[1] * s, q[2] * s]);
    const A = S([[-.1, -.2, 0], [-.35, 1.6, .05], [-1.1, 3.4, .1], [-2.1, 5.2, 0], [-2.6, 6.8, -.2], [-2.5, 8.6, -.1], [-3.2, 10.2, .1], [-4.1, 11.4, .3]]), B = S([[.2, -.2, 0], [.25, 2, -.1], [.1, 4, -.2], [.5, 5.6, -.1], [.2, 7.6, .1], [-.3, 9.2, .2], [-.9, 10.8, 0], [-1.1, 12.2, -.2]]), C = S([[.5, 5.6, -.1], [1.3, 6.8, .2], [1.2, 8.4, .4], [1.7, 9.8, .3], [2.2, 10.6, .1]]);
    limb(k, A, .27 * s, .07 * s, bark); limb(k, B, .29 * s, .07 * s, bark); limb(k, C, .13 * s, .05 * s, () => '#7a4833');
    [A, B, C].forEach((L, a) => L.forEach((p, i) => { if (i < (a === 2 ? 1 : 4)) return; const m = i === L.length - 1 ? 4 : 3; for (let j = 0; j < m; j++) { const f = (q: number) => hash(a * 31 + i * 7 + j, q), w = f(1) * 6.283, l = (1.3 + 1.3 * f(2)) * s, e: P3 = [p[0] + Math.cos(w) * l, p[1] + (.5 + 1.1 * f(3)) * s, p[2] + Math.sin(w) * l]; limb(k, [p, [(p[0] + e[0]) / 2 + .15 * f(4), (p[1] + e[1]) / 2 - .12, (p[2] + e[2]) / 2], e], .045 * s, .015, () => '#6d4632'); tips.push(e); } tips.push([p[0], p[1] + .5 * s, p[2]]); }));
    tips.forEach((p, i) => { const r = (1 + .6 * hash(i, 9)) * s; skin(k, 110, .15, ['#4f5c33', '#43502b', '#666a3c'], t.x + i, (u, v): P6 => { const a = u * 40, b = Math.acos(1 - 2 * v), n: P3 = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], q = r * (.45 + .55 * hash(Math.round(a * 9), i)); return [p[0] + n[0] * q, p[1] + n[1] * q * .62, p[2] + n[2] * q, n[0] * .5, .8, n[2] * .5]; }); });
  }, solid: () => [[0, 2, 0, .4, 2, .3]] },
  /** A small dead conifer, gray, with the stubs of its branches. n: height. */
  snag: { far: true, make: (k, [h = 8], t) => {
    const c = '#85827a', f = (i: number, j: number) => hash((t.x * 3 | 0) + i, j); pole(k, [0, -.2, 0], [.1, h * .5, .05], h * .012, { c, g: .95 }, 7); pole(k, [.1, h * .5, .05], [.02, h, .1], h * .006, { c, g: .95 }, 5);
    for (let i = 0; i < 30; i++) { const y = h * (.16 + .8 * i / 30), a = f(i, 1) * 6.283, l = (1 - y / h * .85) * h * .13 * (.5 + f(i, 2)), x = .1 * Math.min(1, y / h * 2); pole(k, [x, y, .05], [x + Math.cos(a) * l, y - l * .18, .05 + Math.sin(a) * l], .012, { c: '#8f8c84', g: .95 }, 3); }
  }, solid: ([h = 8]) => [[0, h / 2, 0, .1, h / 2, .1]] },
};
/** A wall of big broken rocks that holds a bank back, each row set a little behind the one below. h: how high; s: which side of the line the bank is on (1 is right of the way it runs). */
export const ROCKERY: Record<'rockery', (k: Kit, q: Piece) => void> = {
  rockery: (k, q) => {
    const A = rig(k, q), h = q.r.h ?? 1.5, e = q.r.s ?? 1, f = (i: number, j: number) => hash(Math.round(q.a[0] * 17 + q.a[2] * 7) + i, j), rows = Math.max(2, Math.round(h / .5)), H = h / rows, lean = .2; A.along(.5, h + .3, e * (.5 + h * lean * .6), h / 2 - .3, { c: '#1f1d1a', g: 1 }, .05);
    for (let j = 0; j < rows; j++) { const n = Math.max(2, Math.round(q.l / (.62 + .22 * f(j, 1)))); for (let i = 0; i < n; i++) {
      const m = j * 40 + i, w = q.l / n * (.62 + .16 * f(m, 2)), t = H * (.64 + .22 * f(m, 3)), a = f(m, 4) * 6, G = new THREE.IcosahedronGeometry(1, 0), P = G.attributes.position, p = A.at((i + .5 + (j % 2 ? .25 : -.05) + (f(m, 5) - .5) * .3) / n, e * (.12 + j * H * lean + .12 * f(m, 6)), (j + .45 + (f(m, 7) - .5) * .3) * H), c = Math.sin(A.yaw), d = Math.cos(A.yaw);
      for (let v = 0; v < P.count; v++) { const x = P.getX(v), y = P.getY(v), z = P.getZ(v), r = 1 + .3 * Math.sin(x * 3.1 + a) * Math.cos(z * 2.7 + a * 2) + .14 * Math.sin(y * 4 + a * 3), L = x * w * r, D = z * .36 * r; P.setXYZ(v, c * L - d * D, y * t * r, d * L + c * D); }
      G.computeVertexNormals(); k.add(G, { p, c: ['#4f493f', '#5f574a', '#423d36', '#6b6151', '#574d41'][(f(m, 8) * 5) | 0], g: 1 }); } }
  },
};
