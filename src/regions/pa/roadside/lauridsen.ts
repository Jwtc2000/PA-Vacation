/** What stands on and round the bridge of Lauridsen Boulevard over Peabody Creek and its crossing with Race Street, modelled from street photos: the concrete parapet with sunken panels under a white railing,
 *  lamps on tall bent poles, a camera over a signal arm, a post with a walk signal, white paint of the lanes. Metres, base at 0, front toward +z. */
import * as THREE from 'three';
import type { Kit } from '../../../world/kit';
import { pole } from '../fleet/hull';
import type { Piece } from './plan';
import { rig } from './runs';
import type { Model } from './things';

type P3 = [number, number, number];
const STONE = { c: '#aca79a', g: .92 }, SHADE = { c: '#8f8a7e', g: .95 }, RAIL = { c: '#b9bfc0', m: .25, g: .5 }, GALV = { c: '#949a9b', m: .5, g: .5 }, DARK = { c: '#1d2123', g: .6 }, WHITE = { c: '#c9c9c2', g: .8 };
export const BRIDGEWORK: Record<'parapet', (k: Kit, q: Piece) => void> = {
  /** A wall of pale concrete with a sunken panel in each length, and on it a tube on many thin bars that bends down where the wall ends. h: how high the wall is; s: which side of the line the street is on (1 is right of the way it runs). */
  parapet: (k, q) => {
    const A = rig(k, q), h = q.r.h ?? .92, s = q.r.s ?? 1, T = h + .5, foot = 1.6, y0 = .1, y1 = h - .14, side = s * .13, U = (m: number) => m / q.l, e0 = q.first ? U(.35) : 0, e1 = q.last ? 1 - U(.35) : 1; A.along(.26, h + foot, 0, (h - foot) / 2, STONE, .02); A.along(.33, .05, 0, h, { c: '#b6b1a4', g: .9 }, .02);
    if (q.l > 1.2) { const a = U(.24), b = 1 - a, w = .035, m = (y0 + y1) / 2; for (const y of [y0 + .1, y1 - .06]) k.box(.012, w, q.l * (b - a), { p: A.at(.5, side, y), r: [0, A.yaw, 0], ...SHADE }); for (const u of [a, b]) A.up(.012, y1 - y0 - .16, w, u, side, m + .02, SHADE); A.up(.012, h - .06, .025, 0, side, h / 2, SHADE); }
    pole(k, A.at(e0, 0, T), A.at(e1, 0, T), .032, RAIL, 8); const n = Math.max(1, Math.round(q.l * (e1 - e0) / .27)); for (let i = 0; i < n; i++) pole(k, A.at(e0 + (e1 - e0) * (i + .5) / n, 0, h), A.at(e0 + (e1 - e0) * (i + .5) / n, 0, T), .0135, RAIL, 5);
    if (q.first) pole(k, A.at(e0, 0, T), A.at(U(.08), 0, h), .032, RAIL, 8); if (q.last) pole(k, A.at(e1, 0, T), A.at(1 - U(.08), 0, h), .032, RAIL, 8);
  },
};
/** A flat stroke of road paint from one place to another, w wide. */
const stroke = (k: Kit, a: [number, number], b: [number, number], w = .14) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.box(w, .008, l, { p: [(a[0] + b[0]) / 2, .012, (a[1] + b[1]) / 2], r: [0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0], ...WHITE }); };
const strokes = (k: Kit, p: [number, number][], w?: number) => { for (let i = 1; i < p.length; i++) stroke(k, p[i - 1], p[i], w); };
export const LAURIDSEN: Record<string, Model> = {
  /** A lamp on a long arc of tube that starts on top of a signal's pole. n: where the arc starts, how high it goes. */
  mastlamp: { far: true, make: (k, [y = 6.1, h = 9.6]) => {
    const n = 9, P = (i: number): P3 => { const t = i / n; return t < .35 ? [0, y + (h - y) * t * 2, 0] : [0, y + (h - y) * (.7 + .3 * Math.sin((t - .35) / .65 * Math.PI / 2)), 2.6 * (1 - Math.cos((t - .35) / .65 * Math.PI / 2))]; }; for (let i = 0; i < n; i++) { pole(k, P(i), P(i + 1), .075 - i * .003, GALV, 9); k.sph(.074 - i * .003, { p: P(i + 1), ...GALV }, 8); }
    k.rbox(.26, .12, .66, .05, { p: [0, h, 2.86], c: '#8b9192', m: .4, g: .5 }); k.box(.18, .02, .36, { p: [0, h - .07, 2.92], c: '#e8e2cf', g: .3 });
  } },
  /** A lamp at the end of a long straight arm that rises slantwise from the top of its pole. */
  slantlamp: { far: true, make: k => { k.cyl(.17, .17, .05, { p: [0, .02, 0], ...GALV }, 12); k.cyl(.09, .13, 6.2, { p: [0, 3.1, 0], ...GALV }, 12); pole(k, [0, 6.15, 0], [0, 6.6, .3], .085, GALV, 9); k.sph(.085, { p: [0, 6.17, 0], ...GALV }, 8); k.sph(.085, { p: [0, 6.6, .3], ...GALV }, 8); pole(k, [0, 6.6, .3], [0, 9.1, 4.2], .06, GALV, 9); k.rbox(.26, .12, .7, .05, { p: [0, 9.15, 4.5], c: '#8b9192', m: .4, g: .5 }); k.box(.18, .02, .36, { p: [0, 9.08, 4.56], c: '#e8e2cf', g: .3 }); }, solid: () => [[0, 1.5, 0, .14, 1.5, .14]] },
  /** A steel post with a walk signal and its push button, for a crossing whose signal stands elsewhere. n: how high the post is. */
  walkpost: { make: (k, [h = 2.75]) => { k.cyl(.055, .06, h, { p: [0, h / 2, 0], ...GALV }, 10); k.rbox(.42, .42, .2, .03, { p: [0, h - .1, .14], ...DARK }); k.box(.3, .3, .01, { p: [0, h - .1, .245], c: '#0d0f10' }); k.box(.46, .02, .16, { p: [0, h + .12, .3], ...DARK }); k.box(.11, .3, .07, { p: [0, 1.12, .09], c: '#23282a', g: .6 }); k.box(.2, .28, .01, { p: [0, 1.48, .07], c: '#cfcfc8', g: .6 }); }, solid: ([h = 2.75]) => [[0, h / 2, 0, .08, h / 2, .08]] },
  /** A camera on a thin rod over a signal's arm, and a small eye beside it. The arm runs toward +z. n: how far out, how high the arm is there. */
  armcam: { make: (k, [z = 3.7, y = 5.8]) => { pole(k, [0, y, z], [0, y + 1.35, z], .018, GALV, 6); k.rbox(.34, .12, .13, .03, { p: [-.05, y + 1.4, z], ...WHITE }); k.box(.03, .22, .03, { p: [0, y + .13, z + .55], ...DARK }); k.rbox(.16, .1, .1, .03, { p: [0, y + .28, z + .55], ...DARK }); } },
  /** An arrow painted on a lane: cars drive toward +z and turn left. */
  leftmark: { make: k => { strokes(k, [[0, -1.5], [0, .2], [.12, .75], [.4, 1.05], [.75, 1.12]], .17); strokes(k, [[.55, .62], [1.15, 1.12], [.62, 1.62]], .2); stroke(k, [.62, .8], [.62, 1.45], .3); } },
  /** ONLY, painted on a lane to be read by someone who drives toward +z. */
  onlymark: { make: k => {
    const H = 1.15, w = .24, L = (x: number, p: [number, number][]) => strokes(k, p.map(([a, b]): [number, number] => [-(x + a * w), b * H]), .1); L(-1.02, [[-1, -1], [-1, 1], [1, 1], [1, -1], [-1, -1]]); L(-.34, [[-1, -1], [-1, 1], [1, -1], [1, 1]]); L(.34, [[-1, 1], [-1, -1], [1, -1]]); L(1.02, [[-1, 1], [0, .1], [1, 1]]); L(1.02, [[0, .1], [0, -1]]);
  } },
  /** A bicycle painted on a lane, seen by someone who rides toward +z. */
  bikemark: { make: k => { for (const x of [-.55, .55]) { const g = new THREE.RingGeometry(.29, .39, 20); g.rotateX(-Math.PI / 2); k.add(g, { p: [x, .018, -.25], ...WHITE }); } strokes(k, [[.55, -.25], [.25, .3], [-.3, .3], [-.55, -.25]], .09); strokes(k, [[.05, -.22], [-.3, .3], [-.42, .5], [-.22, .56]], .08); strokes(k, [[.05, -.22], [.32, .5], [.12, .52]], .09); } },
  /** The low end of a parapet, a wedge of concrete that comes down to the ground toward +z. n: length, height. */
  wedge: { make: (k, [l = 2, h = .92]) => { const v = (x: number, y: number, z: number): P3 => [x, y, z], g = new THREE.BufferGeometry(), q: number[] = [], t = (a: P3, b: P3, c: P3) => q.push(...a, ...b, ...c), w = .15, d = -1.2; for (const e of [1, -1]) { const a = v(e * w, d, 0), b = v(e * w, d, l), c = v(e * w, .12, l), f = v(e * w, h, 0); if (e > 0) { t(a, f, c); t(a, c, b); } else { t(a, c, f); t(a, b, c); } } t(v(-w, h, 0), v(-w, .12, l), v(w, .12, l)); t(v(-w, h, 0), v(w, .12, l), v(w, h, 0)); t(v(-w, .12, l), v(-w, d, l), v(w, d, l)); t(v(-w, .12, l), v(w, d, l), v(w, .12, l)); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); k.add(g, STONE); }, solid: ([l = 2, h = .92]) => [[0, h * .3, l / 2, .15, h * .3, l / 2]] },
};
